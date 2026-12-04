import React, { lazy, Suspense, useState } from 'react';
import { motion, useReducedMotion } from 'motion/react';
import {
  Activity,
  AlertTriangle,
  ArrowUpRight,
  BookOpen,
  CheckCircle2,
  Database,
  RefreshCw,
  ScanSearch,
  ServerCrash,
  ShieldCheck,
  UploadCloud,
  Waves,
} from 'lucide-react';
import { AnalysisRun, EvaluatedEventRecord } from '../types/tracemind';
import { humanizeMetricName } from '../utils/analysisEngine';
import { NavTabId } from './Header';

const LandingPageSection = lazy(() =>
  import('./LandingPageSection').then((m) => ({ default: m.LandingPageSection }))
);

interface OverviewViewProps {
  run: AnalysisRun | null;
  isLoading: boolean;
  backendReachable: boolean;
  loadError: string | null;
  onRetry: () => void;
  onNavigate: (tab: NavTabId) => void;
  onInspectEvent: (event: EvaluatedEventRecord) => void;
}

export const OverviewView: React.FC<OverviewViewProps> = ({
  run,
  isLoading,
  backendReachable,
  loadError,
  onRetry,
  onNavigate,
  onInspectEvent,
}) => {
  const reduceMotion = useReducedMotion();
  const [showTechnicalGuide, setShowTechnicalGuide] = useState(false);

  const enter = reduceMotion
    ? {}
    : {
        initial: { opacity: 0, y: 12 },
        animate: { opacity: 1, y: 0 },
        transition: { duration: 0.35, ease: [0.22, 1, 0.36, 1] as const },
      };

  if (isLoading && !run) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8">
        <div
          className="min-h-[45vh] animate-pulse rounded-3xl bg-[#e8e6dc] grid place-items-center p-6"
          aria-busy="true"
          aria-label="Loading analysis overview"
        >
          <span className="font-heading text-xs font-medium text-[#5c5a54]">
            Loading your analysis overview…
          </span>
        </div>
      </div>
    );
  }

  if (!run) {
    return (
      <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-8 space-y-8">
        {!backendReachable && (
          <div
            role="alert"
            className="rounded-2xl border border-[#d97757]/40 bg-[#d97757]/10 p-4 flex flex-wrap items-center justify-between gap-4 text-xs text-[#7f3921]"
          >
            <div className="flex items-start gap-2.5">
              <ServerCrash className="w-4 h-4 text-[#d97757] shrink-0 mt-0.5" aria-hidden="true" />
              <div>
                <div className="font-heading font-bold text-[#141413]">Analysis service is currently offline</div>
                <p className="mt-0.5">
                  {loadError || 'Make sure the local TraceMind backend server is running, then retry.'}
                </p>
              </div>
            </div>
            <button type="button" onClick={onRetry} className="tm-btn-secondary px-3 py-1.5 text-xs">
              <RefreshCw className="w-3.5 h-3.5" aria-hidden="true" />
              Retry Connection
            </button>
          </div>
        )}

        <motion.section
          {...enter}
          aria-labelledby="quickstart-heading"
          className="tm-overview-shell overflow-hidden rounded-[2rem]"
        >
          <div className="tm-overview-grid relative px-6 py-10 sm:px-10 sm:py-12">
            <div className="max-w-3xl">
              <span className="inline-flex items-center gap-2 rounded-full border border-[#d97757]/35 bg-[#d97757]/15 px-3 py-1 font-heading text-xs font-semibold text-[#d97757]">
                <ShieldCheck className="w-3.5 h-3.5" aria-hidden="true" />
                Safe, Read-Only Log Health Check
              </span>
              <h1
                id="quickstart-heading"
                className="mt-4 text-3xl sm:text-5xl font-bold tracking-tight text-[#faf9f5] leading-[1.08]"
              >
                Stop Hunting Needles in Log Stacks
              </h1>
              <p className="mt-4 text-sm sm:text-base text-[#b0aea5] leading-relaxed max-w-2xl">
                Upload any server log or CSV spreadsheet. TraceMind automatically highlights unusual
                events, ranks what needs attention first, and suggests safe read-only next steps — no
                machine-learning setup required.
              </p>

              <div className="mt-7 flex flex-wrap items-center gap-3">
                <button
                  type="button"
                  onClick={() => onNavigate('analyze')}
                  className="tm-overview-cta cursor-pointer"
                >
                  <UploadCloud className="w-4 h-4" aria-hidden="true" />
                  Start Your First Analysis
                </button>
                <button
                  type="button"
                  onClick={() => setShowTechnicalGuide((prev) => !prev)}
                  aria-expanded={showTechnicalGuide}
                  className="inline-flex items-center gap-2 rounded-xl border border-[#b0aea5]/35 bg-[#faf9f5]/[0.06] px-4 py-2.5 font-heading text-xs font-semibold text-[#faf9f5] hover:bg-[#faf9f5]/[0.12] transition-colors cursor-pointer"
                >
                  <BookOpen className="w-4 h-4 text-[#6a9bcc]" aria-hidden="true" />
                  {showTechnicalGuide ? 'Hide Technical Guide' : 'How TraceMind Works (Interactive Guide)'}
                </button>
              </div>
            </div>

            {/* 3 Simple Onboarding Steps */}
            <div className="mt-10 grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-[#b0aea5]/20 pt-8">
              <div className="rounded-2xl border border-[#b0aea5]/20 bg-[#faf9f5]/[0.04] p-5">
                <span className="font-mono text-xs font-bold text-[#d97757]">STEP 1</span>
                <h2 className="mt-1.5 text-sm font-bold text-[#faf9f5]">Upload or paste logs</h2>
                <p className="mt-1 text-xs text-[#b0aea5] leading-relaxed">
                  Drop a CSV, JSON, JSONL, or plain .log/.txt file (up to 25 MB), or load the built-in
                  sample dataset in one click.
                </p>
              </div>
              <div className="rounded-2xl border border-[#b0aea5]/20 bg-[#faf9f5]/[0.04] p-5">
                <span className="font-mono text-xs font-bold text-[#6a9bcc]">STEP 2</span>
                <h2 className="mt-1.5 text-sm font-bold text-[#faf9f5]">Spot what looks unusual</h2>
                <p className="mt-1 text-xs text-[#b0aea5] leading-relaxed">
                  TraceMind compares every row against normal patterns and labels items as Critical,
                  Medium, or Normal.
                </p>
              </div>
              <div className="rounded-2xl border border-[#b0aea5]/20 bg-[#faf9f5]/[0.04] p-5">
                <span className="font-mono text-xs font-bold text-[#788c5d]">STEP 3</span>
                <h2 className="mt-1.5 text-sm font-bold text-[#faf9f5]">Follow safe next steps</h2>
                <p className="mt-1 text-xs text-[#b0aea5] leading-relaxed">
                  Get a plain-English checklist of what to inspect first. TraceMind is strictly
                  read-only and never changes your servers.
                </p>
              </div>
            </div>
          </div>
        </motion.section>

        {showTechnicalGuide && (
          <Suspense
            fallback={
              <div
                className="min-h-[40vh] animate-pulse rounded-3xl bg-[#e8e6dc]"
                aria-busy="true"
                aria-label="Loading technical guide"
              />
            }
          >
            <LandingPageSection
              onNavigate={onNavigate}
              backendReachable={backendReachable}
              loadError={loadError}
              onRetry={onRetry}
            />
          </Suspense>
        )}
      </div>
    );
  }

  const anomalies = run.events
    .filter((e) => e.is_anomaly)
    .sort((a, b) => b.anomaly_score - a.anomaly_score);
  const action = run.pso_optimization.selected_action;
  const distribution = run.isolation_forest.score_distribution;
  const peak = Math.max(1, ...distribution.map((b) => b.normal_count + b.anomaly_count));
  const affected = run.agent_recommendation.affected_services;
  const topDriver = humanizeMetricName(anomalies[0]?.primary_driver);
  const criticalCount = run.severity_classification?.counts.critical ?? 0;
  const mediumCount = run.severity_classification?.counts.medium ?? 0;
  const normalCount =
    run.severity_classification?.counts.normal ?? run.isolation_forest.normal_events_count;
  const hasProblems = run.isolation_forest.anomalous_events_count > 0;

  return (
    <div className="max-w-[1440px] mx-auto px-4 sm:px-6 py-6 sm:py-8 space-y-8">
      <section className="tm-overview-shell overflow-hidden rounded-[2rem]" aria-labelledby="overview-title">
        <div className="tm-overview-grid relative px-5 py-7 sm:px-8 sm:py-9 lg:px-12 lg:py-11">
          <motion.div {...enter} className="relative z-10">
            {/* Top Status & Quick Action Bar */}
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3">
                {hasProblems ? (
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#d97757]/45 bg-[#d97757]/18 px-3.5 py-1.5 font-heading text-xs font-semibold text-[#faf9f5]">
                    <AlertTriangle className="h-3.5 w-3.5 text-[#d97757]" aria-hidden="true" />
                    Attention needed: {run.isolation_forest.anomalous_events_count} unusual{' '}
                    {run.isolation_forest.anomalous_events_count === 1 ? 'event' : 'events'} found
                    {criticalCount > 0 ? ` (${criticalCount} Critical)` : ''}
                  </span>
                ) : (
                  <span className="inline-flex items-center gap-2 rounded-full border border-[#788c5d]/45 bg-[#788c5d]/18 px-3.5 py-1.5 font-heading text-xs font-semibold text-[#faf9f5]">
                    <CheckCircle2 className="h-3.5 w-3.5 text-[#788c5d]" aria-hidden="true" />
                    All clear: No major issues detected
                  </span>
                )}
                <span className="text-xs text-[#b0aea5]">
                  Analyzed {new Date(run.created_at).toLocaleString()}
                </span>
              </div>

              <button
                type="button"
                onClick={() => onNavigate('analyze')}
                className="tm-overview-cta !py-2.5 cursor-pointer"
              >
                <UploadCloud className="h-4 w-4" aria-hidden="true" />
                Analyze Another File
              </button>
            </div>

            {/* Dataset Headline + Activity Distribution Visual */}
            <div className="mt-8 grid items-end gap-8 xl:grid-cols-[1.1fr_.9fr]">
              <div>
                <p className="flex items-center gap-2 font-heading text-xs text-[#d97757]">
                  <Activity className="h-4 w-4" aria-hidden="true" />
                  Log Health Summary · {run.file_format}
                </p>
                <h1
                  id="overview-title"
                  className="mt-3 max-w-3xl break-words text-3xl font-semibold leading-[1.08] tracking-[-.03em] text-[#faf9f5] sm:text-5xl"
                >
                  {run.dataset_name}
                </h1>
                <p className="mt-4 max-w-xl text-sm leading-6 text-[#b0aea5]">
                  {run.agent_recommendation.summary_headline}
                </p>
              </div>
              <ScoreChart
                distribution={distribution}
                peak={peak}
                reduceMotion={Boolean(reduceMotion)}
              />
            </div>

            {/* 4 Plain-English Key Numbers */}
            <div className="mt-8 grid grid-cols-2 border-y border-[#b0aea5]/20 lg:grid-cols-4">
              <Metric
                label="Logs checked"
                value={run.isolation_forest.total_events.toLocaleString()}
                note="Total valid rows reviewed"
                icon={<Waves />}
              />
              <Metric
                label="Unusual events"
                value={run.isolation_forest.anomalous_events_count.toLocaleString()}
                note={`${run.isolation_forest.anomaly_rate_pct}% stood out from normal`}
                icon={<ScanSearch />}
                alert={hasProblems}
              />
              <Metric
                label="Affected areas"
                value={affected.length}
                note={affected.slice(0, 2).join(', ') || 'No areas flagged'}
                icon={<Database />}
              />
              <Metric
                label="Analysis time"
                value={`${run.duration_ms} ms`}
                note="Saved automatically to History"
                icon={<Activity />}
              />
            </div>

            {/* Event Priority Breakdown (Plain English with Optional Model Disclosure) */}
            {run.severity_classification && (
              <div className="mt-7 rounded-2xl border border-[#6a9bcc]/30 bg-[#6a9bcc]/10 p-5">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div>
                    <h2 className="text-sm font-semibold text-[#faf9f5]">
                      How Serious Are These Events?
                    </h2>
                    <p className="text-xs text-[#b0aea5] mt-0.5">
                      Every row is sorted into three priority levels so you know what to review first.
                    </p>
                  </div>
                </div>

                <div className="mt-4 grid grid-cols-1 sm:grid-cols-3 gap-3">
                  <div className="rounded-xl border border-[#d97757]/35 bg-[#d97757]/12 p-3.5">
                    <div className="flex items-baseline justify-between">
                      <span className="font-heading text-xs font-semibold text-[#d97757] uppercase tracking-wider">
                        Critical
                      </span>
                      <span className="font-mono text-2xl font-bold text-[#faf9f5]">
                        {criticalCount.toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#b0aea5]">
                      Needs immediate check — strong error or spike signs
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#6a9bcc]/35 bg-[#6a9bcc]/12 p-3.5">
                    <div className="flex items-baseline justify-between">
                      <span className="font-heading text-xs font-semibold text-[#6a9bcc] uppercase tracking-wider">
                        Medium
                      </span>
                      <span className="font-mono text-2xl font-bold text-[#faf9f5]">
                        {mediumCount.toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#b0aea5]">
                      Worth watching — warning signals or mild deviation
                    </p>
                  </div>
                  <div className="rounded-xl border border-[#788c5d]/35 bg-[#788c5d]/14 p-3.5">
                    <div className="flex items-baseline justify-between">
                      <span className="font-heading text-xs font-semibold text-[#788c5d] uppercase tracking-wider">
                        Normal
                      </span>
                      <span className="font-mono text-2xl font-bold text-[#faf9f5]">
                        {normalCount.toLocaleString()}
                      </span>
                    </div>
                    <p className="mt-1 text-[11px] text-[#b0aea5]">
                      Expected activity — consistent with typical behavior
                    </p>
                  </div>
                </div>

                <details className="mt-3 text-[11px] text-[#b0aea5]">
                  <summary className="cursor-pointer font-heading text-[#faf9f5]/80 hover:text-[#faf9f5]">
                    How priority was assigned (Model Details)
                  </summary>
                  <p className="mt-1.5 leading-relaxed">
                    Assigned by <strong className="text-[#faf9f5]">{run.severity_classification.model}</strong> (
                    {run.severity_classification.algorithm}) with{' '}
                    <strong className="font-mono text-[#faf9f5]">
                      {((run.severity_classification.mean_confidence ?? 0) * 100).toFixed(1)}%
                    </strong>{' '}
                    average confidence.
                    {run.severity_classification.labels_note
                      ? ` ${run.severity_classification.labels_note}`
                      : ''}
                  </p>
                </details>
              </div>
            )}

            {/* Recommended First Check + Top Flagged Rows */}
            <div className="grid gap-8 py-8 lg:grid-cols-[1fr_.85fr]">
              <section aria-labelledby="next-step-title">
                <p className="font-heading text-xs text-[#788c5d] font-semibold">
                  What to check first (read-only guidance)
                </p>
                <h2
                  id="next-step-title"
                  className="mt-2.5 max-w-xl text-2xl font-medium tracking-tight text-[#faf9f5]"
                >
                  {action.title}
                </h2>
                <p className="mt-3 max-w-2xl text-sm leading-6 text-[#b0aea5]">
                  {run.agent_recommendation.why_action_selected}
                </p>
                <div className="mt-5 flex flex-wrap gap-x-7 gap-y-2.5 text-xs">
                  <span>
                    <span className="text-[#b0aea5]">Main unusual clue:</span>
                    <strong className="ml-2 text-[#d97757]">{topDriver}</strong>
                  </span>
                  <span>
                    <span className="text-[#b0aea5]">Safety:</span>
                    <strong className="ml-2 font-heading text-[#788c5d]">
                      Read-only · No automatic changes
                    </strong>
                  </span>
                </div>
                <div className="mt-6 flex flex-wrap items-center gap-4">
                  <button
                    type="button"
                    onClick={() => onNavigate('investigate')}
                    className="tm-overview-cta !py-2.5 cursor-pointer"
                  >
                    Inspect Flagged Events &amp; Next Steps
                    <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
                  </button>
                </div>
              </section>

              <section
                aria-labelledby="priority-events-title"
                className="border-t border-[#b0aea5]/20 pt-5 lg:border-l lg:border-t-0 lg:pl-7 lg:pt-0"
              >
                <div className="flex items-center justify-between">
                  <h2 id="priority-events-title" className="text-sm font-semibold text-[#faf9f5]">
                    Top Issues to Look At
                  </h2>
                  <span className="font-mono text-[11px] text-[#b0aea5]">
                    {anomalies.length > 0 ? `TOP ${Math.min(5, anomalies.length)}` : 'NONE'}
                  </span>
                </div>
                <p className="mt-1 text-xs text-[#b0aea5]">
                  Click any item to see the original log line and why it stood out.
                </p>
                {anomalies.length === 0 ? (
                  <p className="mt-5 text-sm text-[#b0aea5]">
                    No unusual events were found in this file — everything looks consistent.
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-[#b0aea5]/15">
                    {anomalies.slice(0, 5).map((event, index) => (
                      <li key={event.event_id}>
                        <button
                          type="button"
                          onClick={() => onInspectEvent(event)}
                          className="group flex w-full items-center gap-3 py-3 text-left focus-visible:outline focus-visible:outline-2 focus-visible:outline-[#d97757] cursor-pointer"
                        >
                          <span className="font-mono text-[11px] text-[#b0aea5]">0{index + 1}</span>
                          <span className="min-w-0 flex-1">
                            <strong className="block truncate text-xs text-[#faf9f5]">
                              {event.service}
                              <span className="ml-2 font-mono font-normal text-[#b0aea5]">
                                {event.event_id}
                              </span>
                            </strong>
                            <span className="mt-0.5 block text-[11px] text-[#b0aea5] truncate">
                              Unusual {humanizeMetricName(event.primary_driver).toLowerCase()}
                            </span>
                          </span>
                          <span className="font-mono text-xs text-[#d97757]" title="Unusualness score (0 to 1)">
                            {event.anomaly_score.toFixed(2)}
                          </span>
                          <ArrowUpRight className="h-3.5 w-3.5 text-[#b0aea5] transition group-hover:-translate-y-0.5 group-hover:translate-x-0.5 group-hover:text-[#d97757]" />
                        </button>
                      </li>
                    ))}
                  </ul>
                )}
              </section>
            </div>

            {/* Progressive Disclosure: Run & Model Technical Metadata */}
            <details className="border-t border-[#b0aea5]/20 pt-4 text-xs text-[#b0aea5]">
              <summary className="cursor-pointer font-heading font-medium text-[#faf9f5]/80 hover:text-[#faf9f5]">
                Run &amp; Model Technical Metadata
              </summary>
              <div className="mt-3 flex flex-wrap gap-x-6 gap-y-2 font-mono text-[11px]">
                <span>Run ID: {run.run_id}</span>
                <span>Format: {run.file_format}</span>
                <span>
                  Detector: {run.isolation_forest.algorithm} ({run.isolation_forest.n_estimators} trees)
                </span>
                <span>Optimizer: {run.pso_optimization.algorithm}</span>
                <span>Agent: {run.agent_recommendation.agent_version}</span>
                <span>
                  Data clarity:{' '}
                  {run.agent_recommendation.evidence_coverage_pct ??
                    run.agent_recommendation.confidence_score_pct}
                  %
                </span>
              </div>
            </details>
          </motion.div>
        </div>
      </section>
    </div>
  );
};

function ScoreChart({
  distribution,
  peak,
  reduceMotion,
}: {
  distribution: AnalysisRun['isolation_forest']['score_distribution'];
  peak: number;
  reduceMotion: boolean;
}) {
  const width = 560;
  const height = 165;
  const pad = 12;
  const points = distribution.map((bin, i) => ({
    x: pad + (i * (width - pad * 2)) / Math.max(1, distribution.length - 1),
    y: height - pad - ((bin.normal_count + bin.anomaly_count) / peak) * (height - pad * 2),
    anomaly: bin.anomaly_count,
  }));
  const line = points.map((p, i) => `${i ? 'L' : 'M'} ${p.x} ${p.y}`).join(' ');
  const area = `${line} L ${points.at(-1)?.x ?? width} ${height} L ${points[0]?.x ?? 0} ${height} Z`;

  return (
    <div className="border-l border-[#b0aea5]/20 pl-5" aria-label="Activity score distribution">
      <div className="mb-3 flex items-center justify-between gap-2">
        <div>
          <p className="font-heading text-xs text-[#faf9f5]">How unusual your events look</p>
          <p className="mt-0.5 text-[11px] text-[#b0aea5]">
            Left = normal activity · Right = unusual events (orange dots)
          </p>
        </div>
      </div>
      <svg
        viewBox={`0 0 ${width} ${height}`}
        role="img"
        aria-label="Distribution of normal and unusual events"
        className="w-full overflow-visible"
      >
        <defs>
          <linearGradient id="overviewFill" x1="0" x2="0" y1="0" y2="1">
            <stop offset="0%" stopColor="#6a9bcc" stopOpacity=".32" />
            <stop offset="100%" stopColor="#6a9bcc" stopOpacity="0" />
          </linearGradient>
        </defs>
        {[0.25, 0.5, 0.75].map((v) => (
          <line
            key={v}
            x1="0"
            x2={width}
            y1={height * v}
            y2={height * v}
            stroke="#b0aea5"
            strokeOpacity=".16"
            strokeDasharray="3 7"
          />
        ))}
        <path d={area} fill="url(#overviewFill)" />
        <motion.path
          d={line}
          fill="none"
          stroke="#6a9bcc"
          strokeWidth="2.5"
          strokeLinecap="round"
          initial={reduceMotion ? false : { pathLength: 0, opacity: 0.4 }}
          animate={{ pathLength: 1, opacity: 1 }}
          transition={{ duration: 0.9, ease: 'easeOut' }}
        />
        {points
          .filter((p) => p.anomaly > 0)
          .map((p, i) => (
            <circle
              key={`${p.x}-${i}`}
              cx={p.x}
              cy={p.y}
              r="4.5"
              fill="#d97757"
              stroke="#141413"
              strokeWidth="2"
            />
          ))}
        <text x="0" y={height} fill="#b0aea5" fontSize="9">
          Normal (0.0)
        </text>
        <text x={width} y={height} textAnchor="end" fill="#b0aea5" fontSize="9">
          Most unusual (1.0)
        </text>
      </svg>
    </div>
  );
}

function Metric({
  label,
  value,
  note,
  icon,
  alert = false,
}: {
  label: string;
  value: number | string;
  note: string;
  icon: React.ReactNode;
  alert?: boolean;
}) {
  return (
    <div className="min-w-0 border-r border-[#b0aea5]/15 py-5 pr-4 first:border-0 first:pr-0 sm:px-4">
      <div className="flex items-center gap-2 text-[#b0aea5]">
        <span className="tm-overview-metric-icon text-[#6a9bcc]">{icon}</span>
        <span className="truncate font-heading text-xs">{label}</span>
      </div>
      <p
        className={`mt-3 font-mono text-2xl tracking-tight sm:text-3xl ${
          alert ? 'text-[#d97757]' : 'text-[#faf9f5]'
        }`}
      >
        {value}
      </p>
      <p className="mt-1 truncate text-[11px] text-[#b0aea5]">{note}</p>
    </div>
  );
}
