import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  CheckCircle2,
  Play,
  Sliders,
  Sparkles,
  Trash2,
  UploadCloud,
} from 'lucide-react';
import {
  AnalysisConfig,
  AnalysisRun,
  LogFileFormat,
  PipelineStage,
} from '../types/tracemind';
import {
  DEFAULT_ANALYSIS_CONFIG,
  SAMPLE_TELEMETRY_CSV,
  formatFriendlyError,
  parseEventLogContent,
  validateUploadFile,
} from '../utils/analysisEngine';

interface UploadAnalyzeViewProps {
  onRunAnalysis: (params: {
    datasetName: string;
    rawContent: string;
    file?: File | null;
    formatHint?: LogFileFormat;
    config: AnalysisConfig;
  }) => Promise<AnalysisRun>;
  onAnalysisCompleted: (run: AnalysisRun) => void;
}

const SENSITIVITY_PRESETS = [
  { id: 'strict', label: 'Strict', desc: 'Flags only the rarest ~5% of events', contamination: 0.05 },
  { id: 'balanced', label: 'Balanced (Recommended)', desc: 'Flags ~12% unusual activity', contamination: 0.12 },
  { id: 'sensitive', label: 'Sensitive', desc: 'Flags up to ~25% potential anomalies', contamination: 0.25 },
] as const;

const PIPELINE_STEPS: { id: PipelineStage; label: string; detail: string }[] = [
  {
    id: 'validating',
    label: '1. Check your file',
    detail: 'Verifies format, file size (under 25 MB), and readable log rows before uploading.',
  },
  {
    id: 'submitting',
    label: '2. Spot unusual events & plan next steps',
    detail:
      'Compares every row against normal behavior, ranks severity, and selects safe read-only checks.',
  },
  {
    id: 'completed',
    label: '3. Save & open your summary',
    detail: 'Saves the report to your private History and opens the plain-English Overview.',
  },
];

export const UploadAnalyzeView: React.FC<UploadAnalyzeViewProps> = ({
  onRunAnalysis,
  onAnalysisCompleted,
}) => {
  const [datasetName, setDatasetName] = useState<string>('');
  const [rawContent, setRawContent] = useState<string>('');
  const [selectedFile, setSelectedFile] = useState<File | null>(null);
  const [formatHint, setFormatHint] = useState<LogFileFormat | undefined>(undefined);
  const [config, setConfig] = useState<AnalysisConfig>(DEFAULT_ANALYSIS_CONFIG);
  const [isDraggingFile, setIsDraggingFile] = useState<boolean>(false);

  const [pipelineStage, setPipelineStage] = useState<PipelineStage>('idle');
  const [errorState, setErrorState] = useState<{ message: string; detail: string | null } | null>(null);
  const [validationPreview, setValidationPreview] = useState<{
    recordCount: number;
    format: LogFileFormat;
    services: string[];
  } | null>(null);

  const handleLoadSampleData = () => {
    handleContentChange(SAMPLE_TELEMETRY_CSV, 'CSV', 'sample-telemetry.csv', null);
  };

  const handleContentChange = (
    newText: string,
    hint?: LogFileFormat,
    name?: string,
    fileObj?: File | null
  ) => {
    setRawContent(newText);
    if (hint !== undefined) setFormatHint(hint);
    if (name !== undefined) setDatasetName(name);
    if (fileObj !== undefined) setSelectedFile(fileObj);
    setErrorState(null);

    if (!newText.trim()) {
      setValidationPreview(null);
      return;
    }

    try {
      const { records, detectedFormat } = parseEventLogContent(newText, hint);
      setValidationPreview({
        recordCount: records.length,
        format: detectedFormat,
        services: Array.from(new Set(records.map((r) => r.service))),
      });
    } catch {
      setValidationPreview(null);
    }
  };

  const loadSelectedFile = (file: File) => {
    const fileValidation = validateUploadFile(file);
    if (!fileValidation.valid) {
      setErrorState(formatFriendlyError(fileValidation.error || 'Unsupported file.'));
      setSelectedFile(null);
      return;
    }

    const reader = new FileReader();
    reader.onload = (event) => {
      const text = String(event.target?.result || '');
      handleContentChange(text, fileValidation.detectedFormat, file.name, file);
    };
    reader.onerror = () => {
      setErrorState({
        message: 'Could not read that file from your device. Please try selecting it again.',
        detail: null,
      });
    };
    reader.readAsText(file);
  };

  const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;
    loadSelectedFile(file);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setIsDraggingFile(false);
    const file = e.dataTransfer.files?.[0];
    if (!file) return;
    loadSelectedFile(file);
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (pipelineStage === 'validating' || pipelineStage === 'submitting') {
      return;
    }

    setErrorState(null);
    const contentToAnalyze = rawContent.trim();
    if (!contentToAnalyze) {
      setPipelineStage('failed');
      setErrorState({
        message:
          'Please upload a log file, paste log lines below, or click "Load Sample Data" to try an example first.',
        detail: null,
      });
      return;
    }

    setPipelineStage('validating');
    const effectiveDatasetName =
      datasetName.trim() || selectedFile?.name || 'uploaded-log-analysis';

    try {
      parseEventLogContent(contentToAnalyze, formatHint);
    } catch (err) {
      setErrorState(formatFriendlyError(err));
      setPipelineStage('failed');
      return;
    }

    try {
      setPipelineStage('submitting');
      const resultRun = await onRunAnalysis({
        datasetName: effectiveDatasetName,
        rawContent: contentToAnalyze,
        file: selectedFile,
        formatHint,
        config,
      });

      setPipelineStage('completed');
      onAnalysisCompleted(resultRun);
    } catch (err) {
      setPipelineStage('failed');
      setErrorState(formatFriendlyError(err));
    }
  };

  const isProcessing = pipelineStage === 'validating' || pipelineStage === 'submitting';

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-8"
    >
      <div className="border-b border-[#e8e6dc] pb-5">
        <div className="text-xs font-semibold text-[#d97757] font-mono tracking-wide uppercase mb-1">
          Analyze Logs
        </div>
        <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#141413]">
          Upload &amp; Check Your Logs
        </h1>
        <p className="text-sm text-[#5c5a54] mt-1 max-w-3xl">
          Choose any log file up to 25 MB, paste log lines directly, or try our{' '}
          <strong className="text-[#141413]">Sample Data</strong>. TraceMind highlights unusual activity
          and recommends safe read-only next steps.
        </p>
      </div>

      {errorState && (
        <div
          role="alert"
          data-testid="upload-error-banner"
          className="bg-[#d97757]/12 border border-[#d97757]/40 rounded-xl p-4 text-sm text-[#7f3921] flex items-start justify-between gap-4"
        >
          <div className="space-y-1.5">
            <div className="font-heading font-bold text-[#141413]">Could Not Start Analysis</div>
            <p className="text-xs text-[#7f3921]">{errorState.message}</p>
            {!rawContent.trim() && (
              <button
                type="button"
                onClick={handleLoadSampleData}
                className="inline-flex items-center gap-1.5 mt-1 text-xs font-semibold text-[#2d547c] underline cursor-pointer"
              >
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Load Sample Data instead
              </button>
            )}
            {errorState.detail && errorState.detail !== errorState.message && (
              <details className="pt-1 text-[11px] text-[#5c5a54]">
                <summary className="cursor-pointer font-medium">Technical error details</summary>
                <pre className="mt-1 whitespace-pre-wrap break-words font-mono text-[10px]">
                  {errorState.detail}
                </pre>
              </details>
            )}
          </div>
          <button
            type="button"
            onClick={() => setErrorState(null)}
            className="text-xs font-semibold text-[#a54e31] hover:text-[#141413] underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      <form onSubmit={handleSubmit} className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
        {/* Left 7 Columns: File Upload & Raw Log Editor */}
        <div className="lg:col-span-7 space-y-6">
          <div className="tm-card p-6 space-y-5">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#e8e6dc]">
              <div>
                <h2 className="text-base font-bold text-[#141413]">1. Add Your Log File or Text</h2>
                <p className="text-xs text-[#5c5a54] mt-0.5">
                  Works with CSV, JSON, JSONL/NDJSON, and plain text logs (.log, .txt, .out, .syslog, .trace).
                </p>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleLoadSampleData}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 text-xs font-semibold text-[#2d547c] bg-[#6a9bcc]/15 hover:bg-[#6a9bcc]/25 border border-[#6a9bcc]/40 rounded-lg transition-colors cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                  Load Sample Data
                </button>
                {(rawContent || datasetName || selectedFile) && (
                  <button
                    type="button"
                    onClick={() => handleContentChange('', undefined, '', null)}
                    className="inline-flex items-center gap-1 px-2.5 py-1.5 text-xs font-medium text-[#5c5a54] hover:text-[#a54e31] transition-colors cursor-pointer whitespace-nowrap shrink-0"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Clear
                  </button>
                )}
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="dataset-name-input"
                  className="block font-heading text-xs font-semibold text-[#141413] mb-1.5"
                >
                  Name This Analysis
                </label>
                <input
                  id="dataset-name-input"
                  type="text"
                  value={datasetName}
                  onChange={(e) => setDatasetName(e.target.value)}
                  placeholder="e.g., checkout-errors-today.log"
                  className="tm-input w-full px-3 py-2 text-sm text-[#141413]"
                />
              </div>

              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDraggingFile(true);
                }}
                onDragLeave={() => setIsDraggingFile(false)}
                onDrop={handleDrop}
                className={`rounded-lg border border-dashed p-2.5 transition-colors ${
                  isDraggingFile
                    ? 'border-[#d97757] bg-[#d97757]/10'
                    : 'border-[#b0aea5] bg-[#e8e6dc]/45 hover:border-[#141413]'
                }`}
              >
                <label
                  htmlFor="event-log-file-input"
                  className="flex items-center gap-1.5 font-heading text-xs font-semibold text-[#141413] mb-1 cursor-pointer"
                >
                  <UploadCloud className="w-3.5 h-3.5 text-[#d97757]" aria-hidden="true" />
                  Upload a Log File (max 25 MB)
                </label>
                <input
                  id="event-log-file-input"
                  type="file"
                  accept=".csv,.json,.jsonl,.ndjson,.log,.txt,.out,.syslog,.trace,text/csv,application/json,text/plain"
                  onChange={handleFileUpload}
                  className="w-full text-xs text-[#5c5a54] file:mr-2.5 file:py-1 file:px-2.5 file:rounded-md file:border file:border-[#b0aea5] file:text-xs file:font-semibold file:bg-[#faf9f5] file:text-[#141413] hover:file:bg-[#e8e6dc] cursor-pointer"
                />
              </div>
            </div>

            {/* Raw Log Editor */}
            <div>
              <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                <label
                  htmlFor="raw-log-textarea"
                  className="font-heading text-xs font-semibold text-[#141413]"
                >
                  Log Content (Upload Above or Paste Here)
                </label>
                {validationPreview ? (
                  <span className="inline-flex items-center gap-1 text-xs text-[#4f5f3a] font-mono font-medium">
                    <CheckCircle2 className="w-3.5 h-3.5 text-[#788c5d]" aria-hidden="true" />
                    Validated: {validationPreview.recordCount} {validationPreview.format} records (
                    {validationPreview.services.length}{' '}
                    {validationPreview.services.length === 1 ? 'source' : 'sources'})
                  </span>
                ) : (
                  <span className="text-xs text-[#5c5a54]">
                    At least 2 log rows needed to compare normal vs unusual activity
                  </span>
                )}
              </div>
              <textarea
                id="raw-log-textarea"
                rows={13}
                value={rawContent}
                onChange={(e) => handleContentChange(e.target.value)}
                placeholder="Upload a file above, click Load Sample Data, or paste CSV, JSON, JSONL, or plain server log lines..."
                className="w-full p-3.5 text-xs font-mono bg-[#141413] text-[#faf9f5] placeholder:text-[#b0aea5] rounded-xl border border-[#b0aea5]/50 leading-relaxed focus:outline-2 focus:outline-[#d97757] shadow-inner"
              />
            </div>

            <details className="text-xs text-[#5c5a54] border-t border-[#e8e6dc] pt-3">
              <summary className="cursor-pointer font-heading font-semibold text-[#141413]">
                Supported formats &amp; column guidelines
              </summary>
              <ul className="mt-2 space-y-1.5 list-disc pl-5 leading-relaxed">
                <li>
                  <strong className="text-[#141413]">Plain logs (.log, .txt, .out, .syslog, .trace)</strong>: Any
                  standard server, Spark, Apache, or ISO-timestamped text log works automatically.
                </li>
                <li>
                  <strong className="text-[#141413]">Structured telemetry (.csv, .json, .jsonl)</strong>: Include
                  columns <code className="font-mono">event_id, timestamp, service, latency_ms, error_rate, cpu_pct, memory_mb, payload_bytes, status_code</code>{' '}
                  for full metric attribution, or standard log columns (<code className="font-mono">timestamp, level, service, message</code>).
                </li>
              </ul>
            </details>
          </div>
        </div>

        {/* Right 5 Columns: Run Button, Progress Tracker & Optional Settings */}
        <div className="lg:col-span-5 space-y-6">
          <button
            type="submit"
            disabled={isProcessing}
            className="tm-btn-primary w-full py-3 px-4 text-sm disabled:opacity-60"
          >
            <Play className="w-4 h-4 fill-current" aria-hidden="true" />
            {isProcessing ? 'Analyzing Your Logs...' : 'Analyze Logs'}
          </button>

          {/* Pipeline Progress Tracker */}
          <div className="tm-card p-6">
            <h3 className="text-sm font-bold text-[#141413] mb-3.5">What Happens Next</h3>
            <div className="space-y-3">
              {PIPELINE_STEPS.map((step) => {
                const isActive = pipelineStage === step.id;
                const isDone = pipelineStage === 'completed';

                return (
                  <div
                    key={step.id}
                    className={`p-3.5 rounded-xl border text-xs transition-all ${
                      isActive
                        ? 'bg-[#6a9bcc]/14 border-[#6a9bcc]/50 text-[#141413]'
                        : isDone
                        ? 'bg-[#788c5d]/14 border-[#788c5d]/45 text-[#141413]'
                        : 'bg-[#e8e6dc]/45 border-[#e8e6dc] text-[#5c5a54]'
                    }`}
                  >
                    <div className="flex items-center justify-between font-heading font-bold">
                      <span>{step.label}</span>
                      <span
                        className={`font-mono text-[11px] ${
                          isActive
                            ? 'text-[#3a648f]'
                            : isDone
                            ? 'text-[#4f5f3a]'
                            : 'text-[#5c5a54]'
                        }`}
                      >
                        {isActive ? 'IN PROGRESS' : isDone ? 'DONE' : 'READY'}
                      </span>
                    </div>
                    <p className="mt-1 text-[#5c5a54] leading-relaxed">{step.detail}</p>
                  </div>
                );
              })}
            </div>
          </div>

          {/* Progressive Disclosure: Sensitivity Presets + Raw Model Parameters */}
          <details className="tm-card p-6 group" aria-label="Advanced analysis settings">
            <summary className="flex cursor-pointer list-none items-start justify-between gap-3 [&::-webkit-details-marker]:hidden">
              <div>
                <h2 className="text-sm font-bold text-[#141413]">
                  Advanced Analysis Settings (Optional)
                </h2>
                <p className="text-xs text-[#5c5a54] mt-0.5">
                  Defaults work great for most logs. Adjust alert sensitivity or fine-tune ML/PSO controls here.
                </p>
              </div>
              <div className="p-2 rounded-lg bg-[#e8e6dc] text-[#141413]">
                <Sliders className="w-4 h-4" aria-hidden="true" />
              </div>
            </summary>

            <div className="mt-5 space-y-5 border-t border-[#e8e6dc] pt-5">
              {/* Simple Sensitivity Presets */}
              <div>
                <div className="font-heading text-xs font-semibold text-[#141413] mb-2">
                  Alert Sensitivity
                </div>
                <div className="grid grid-cols-1 gap-2">
                  {SENSITIVITY_PRESETS.map((preset) => {
                    const active = Math.abs(config.contamination - preset.contamination) < 0.005;
                    return (
                      <button
                        key={preset.id}
                        type="button"
                        onClick={() => setConfig({ ...config, contamination: preset.contamination })}
                        className={`text-left p-2.5 rounded-lg border text-xs transition-colors cursor-pointer ${
                          active
                            ? 'bg-[#6a9bcc]/15 border-[#6a9bcc] text-[#141413]'
                            : 'bg-[#faf9f5] border-[#e8e6dc] text-[#5c5a54] hover:border-[#b0aea5]'
                        }`}
                      >
                        <div className="font-heading font-semibold text-[#141413]">{preset.label}</div>
                        <div className="text-[11px] text-[#5c5a54]">{preset.desc}</div>
                      </button>
                    );
                  })}
                </div>
              </div>

              {/* Nested Technical Parameters */}
              <details className="border-t border-[#e8e6dc] pt-4">
                <summary className="cursor-pointer font-heading text-xs font-semibold text-[#5c5a54] hover:text-[#141413]">
                  Fine-tune Isolation Forest &amp; Binary PSO parameters
                </summary>
                <div className="mt-4 grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contamination-input"
                      className="block font-heading text-xs font-semibold text-[#141413] mb-1"
                    >
                      IForest Contamination (0.02–0.40)
                    </label>
                    <input
                      id="contamination-input"
                      type="number"
                      step="0.01"
                      min="0.02"
                      max="0.40"
                      value={config.contamination}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          contamination: Number(e.target.value) || 0.12,
                        })
                      }
                      className="tm-input w-full px-3 py-2 text-sm font-mono"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="estimators-input"
                      className="block font-heading text-xs font-semibold text-[#141413] mb-1"
                    >
                      Isolation Trees (n_estimators)
                    </label>
                    <input
                      id="estimators-input"
                      type="number"
                      step="1"
                      min="25"
                      max="500"
                      value={config.n_estimators}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          n_estimators: Number(e.target.value) || 100,
                        })
                      }
                      className="tm-input w-full px-3 py-2 text-sm font-mono"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="swarm-size-input"
                      className="block font-heading text-xs font-semibold text-[#141413] mb-1"
                    >
                      PSO Swarm Size (Particles)
                    </label>
                    <input
                      id="swarm-size-input"
                      type="number"
                      step="5"
                      min="10"
                      max="100"
                      value={config.swarm_size}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          swarm_size: Number(e.target.value) || 30,
                        })
                      }
                      className="tm-input w-full px-3 py-2 text-sm font-mono"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="max-iter-input"
                      className="block font-heading text-xs font-semibold text-[#141413] mb-1"
                    >
                      PSO Max Iterations
                    </label>
                    <input
                      id="max-iter-input"
                      type="number"
                      step="5"
                      min="10"
                      max="60"
                      value={config.max_iterations}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          max_iterations: Number(e.target.value) || 25,
                        })
                      }
                      className="tm-input w-full px-3 py-2 text-sm font-mono"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="inertia-input"
                      className="block font-heading text-xs font-semibold text-[#141413] mb-1"
                    >
                      Inertia Weight (w)
                    </label>
                    <input
                      id="inertia-input"
                      type="number"
                      step="any"
                      min="0.2"
                      max="1.2"
                      value={config.inertia_weight}
                      onChange={(e) =>
                        setConfig({
                          ...config,
                          inertia_weight: Number(e.target.value) || 0.72,
                        })
                      }
                      className="tm-input w-full px-3 py-2 text-sm font-mono"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="cognitive-input"
                      className="block font-heading text-xs font-semibold text-[#141413] mb-1"
                    >
                      Cognitive / Social (c1, c2)
                    </label>
                    <input
                      id="cognitive-input"
                      type="number"
                      step="any"
                      min="0.5"
                      max="2.5"
                      value={config.cognitive_coeff}
                      onChange={(e) => {
                        const val = Number(e.target.value) || 1.49;
                        setConfig({
                          ...config,
                          cognitive_coeff: val,
                          social_coeff: val,
                        });
                      }}
                      className="tm-input w-full px-3 py-2 text-sm font-mono"
                    />
                  </div>
                </div>
              </details>
            </div>
          </details>
        </div>
      </form>
    </motion.div>
  );
};
