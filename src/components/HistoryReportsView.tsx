import React, { useEffect, useMemo, useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  Database,
  Download,
  FolderOpen,
  RefreshCw,
  Search,
  ServerCrash,
  Trash2,
  Upload,
} from 'lucide-react';
import { AnalysisRun } from '../types/tracemind';
import { exportEventsToCsv, formatFriendlyError } from '../utils/analysisEngine';
import { NavTabId } from './Header';

interface HistoryReportsViewProps {
  runs: AnalysisRun[];
  activeRunId: string;
  isLoading: boolean;
  backendReachable: boolean;
  errorMessage: string | null;
  onSelectRun: (runId: string) => void;
  onEnsureRunLoaded: (runId: string) => Promise<AnalysisRun | null>;
  onDeleteRun: (runId: string) => Promise<void>;
  onClearHistory?: () => Promise<void>;
  onRefreshHistory: () => void;
  onNavigate: (tab: NavTabId) => void;
}

export const HistoryReportsView: React.FC<HistoryReportsViewProps> = ({
  runs,
  activeRunId,
  isLoading,
  backendReachable,
  errorMessage,
  onSelectRun,
  onEnsureRunLoaded,
  onDeleteRun,
  onClearHistory,
  onRefreshHistory,
  onNavigate,
}) => {
  const [searchQuery, setSearchQuery] = useState('');
  const [formatFilter, setFormatFilter] = useState<string>('ALL');
  const [actionError, setActionError] = useState<string | null>(null);
  const [deletingRunId, setDeletingRunId] = useState<string | null>(null);
  const [pendingDeleteRun, setPendingDeleteRun] = useState<AnalysisRun | null>(null);
  const [confirmClearAll, setConfirmClearAll] = useState(false);
  const [isClearingAll, setIsClearingAll] = useState(false);
  const [exportingRunId, setExportingRunId] = useState<string | null>(null);

  useEffect(() => {
    if (!pendingDeleteRun && !confirmClearAll) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        if (pendingDeleteRun && deletingRunId !== pendingDeleteRun.run_id) {
          setPendingDeleteRun(null);
        }
        if (confirmClearAll && !isClearingAll) {
          setConfirmClearAll(false);
        }
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [pendingDeleteRun, deletingRunId, confirmClearAll, isClearingAll]);

  const availableFormats = useMemo(
    () => Array.from(new Set(runs.map((r) => r.file_format.toUpperCase()))).sort(),
    [runs]
  );

  const filteredRuns = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();
    return runs.filter((run) => {
      if (formatFilter !== 'ALL' && run.file_format.toUpperCase() !== formatFilter) {
        return false;
      }
      if (!q) return true;
      const haystack = `${run.dataset_name} ${run.run_id} ${run.file_format} ${run.pso_optimization.selected_action.title} ${run.pso_optimization.selected_action.action_id}`.toLowerCase();
      return haystack.includes(q);
    });
  }, [runs, searchQuery, formatFilter]);

  const handleExportJson = async (run: AnalysisRun) => {
    setActionError(null);
    setExportingRunId(run.run_id);
    try {
      const fullRun = (await onEnsureRunLoaded(run.run_id)) || run;
      const jsonStr = JSON.stringify(fullRun, null, 2);
      const blob = new Blob([jsonStr], { type: 'application/json' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fullRun.run_id}-tracemind-report.json`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(formatFriendlyError(err).message);
    } finally {
      setExportingRunId(null);
    }
  };

  const handleExportCsv = async (run: AnalysisRun) => {
    setActionError(null);
    setExportingRunId(run.run_id);
    try {
      const fullRun = (await onEnsureRunLoaded(run.run_id)) || run;
      const csvStr = exportEventsToCsv(fullRun.events);
      const blob = new Blob([csvStr], { type: 'text/csv;charset=utf-8;' });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `${fullRun.run_id}-evaluated-events.csv`;
      a.click();
      URL.revokeObjectURL(url);
    } catch (err) {
      setActionError(formatFriendlyError(err).message);
    } finally {
      setExportingRunId(null);
    }
  };

  const handleConfirmDelete = async () => {
    if (!pendingDeleteRun) return;
    const runId = pendingDeleteRun.run_id;
    setActionError(null);
    setDeletingRunId(runId);
    try {
      await onDeleteRun(runId);
      setPendingDeleteRun(null);
    } catch (err) {
      setActionError(formatFriendlyError(err).message);
    } finally {
      setDeletingRunId(null);
    }
  };

  const handleConfirmClearAll = async () => {
    if (!onClearHistory) return;
    setActionError(null);
    setIsClearingAll(true);
    try {
      await onClearHistory();
      setConfirmClearAll(false);
    } catch (err) {
      setActionError(formatFriendlyError(err).message);
    } finally {
      setIsClearingAll(false);
    }
  };

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#e8e6dc] pb-5">
        <div>
          <div className="text-xs font-semibold text-[#d97757] font-mono tracking-wide uppercase mb-1">
            Past Analyses · Saved to Your Account
          </div>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#141413]">
            Saved Analysis History
          </h1>
          <p className="text-sm text-[#5c5a54] mt-1">
            Reopen any previous log check, download full CSV or JSON reports, or remove old runs.
          </p>
        </div>

        <div className="flex items-center gap-3">
          {onClearHistory && runs.length > 0 && (
            <button
              type="button"
              onClick={() => setConfirmClearAll(true)}
              disabled={isLoading || isClearingAll}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#d97757]/45 bg-[#faf9f5] hover:bg-white text-[#a54e31] hover:text-[#141413] px-3.5 py-2 text-xs font-medium whitespace-nowrap shrink-0 transition-colors cursor-pointer disabled:opacity-50"
            >
              <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
              Clear Cache
            </button>
          )}
          <button
            type="button"
            onClick={onRefreshHistory}
            disabled={isLoading}
            className="tm-btn-secondary px-3.5 py-2 text-xs whitespace-nowrap shrink-0 disabled:opacity-50"
          >
            <RefreshCw
              className={`w-3.5 h-3.5 text-[#5c5a54] ${isLoading ? 'animate-spin' : ''}`}
              aria-hidden="true"
            />
            Refresh Past Runs
          </button>
        </div>
      </div>

      {/* Search & Format Filter Bar */}
      {runs.length > 0 && (
        <div className="tm-card p-4 flex flex-wrap items-center justify-between gap-3">
          <div className="relative min-w-[240px] flex-1 max-w-md">
            <label htmlFor="history-search-input" className="sr-only">
              Filter past runs by name, format, or recommended action
            </label>
            <Search
              className="w-3.5 h-3.5 text-[#5c5a54] absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
              aria-hidden="true"
            />
            <input
              id="history-search-input"
              type="search"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              placeholder="Search past runs by file name or action..."
              className="tm-input w-full pl-8 pr-3 py-1.5 text-xs text-[#141413]"
            />
          </div>

          <div className="flex flex-wrap items-center gap-1.5">
            {['ALL', ...availableFormats].map((fmt) => (
              <button
                key={fmt}
                type="button"
                onClick={() => setFormatFilter(fmt)}
                className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer ${
                  formatFilter === fmt
                    ? 'bg-[#141413] text-[#faf9f5]'
                    : 'bg-[#e8e6dc]/60 text-[#5c5a54] hover:bg-[#e8e6dc] hover:text-[#141413]'
                }`}
              >
                {fmt === 'ALL' ? `All (${runs.length})` : fmt}
              </button>
            ))}
          </div>
        </div>
      )}

      {actionError && (
        <div
          role="alert"
          className="p-4 rounded-xl bg-[#d97757]/12 border border-[#d97757]/40 text-xs text-[#7f3921] flex items-start justify-between gap-3"
        >
          <div className="flex items-start gap-2.5">
            <AlertCircle className="w-4 h-4 text-[#d97757] shrink-0 mt-0.5" aria-hidden="true" />
            <div>
              <div className="font-heading font-bold text-[#141413]">Action Could Not Be Completed</div>
              <p className="mt-0.5">{actionError}</p>
            </div>
          </div>
          <button
            type="button"
            onClick={() => setActionError(null)}
            className="text-xs font-semibold text-[#a54e31] underline cursor-pointer shrink-0"
          >
            Dismiss
          </button>
        </div>
      )}

      <div className="tm-card overflow-hidden">
        {isLoading ? (
          <div className="p-8 space-y-3" aria-busy="true">
            {[1, 2, 3].map((i) => (
              <div key={i} className="h-12 bg-[#e8e6dc] rounded animate-pulse" />
            ))}
          </div>
        ) : runs.length === 0 ? (
          <div className="p-12 text-center max-w-2xl mx-auto">
            <div className="w-11 h-11 rounded-xl bg-[#e8e6dc] text-[#141413] flex items-center justify-center mx-auto mb-3">
              {!backendReachable ? (
                <ServerCrash className="w-5 h-5 text-[#d97757]" aria-hidden="true" />
              ) : (
                <Database className="w-5 h-5 text-[#6a9bcc]" aria-hidden="true" />
              )}
            </div>
            <h2 className="text-base font-bold text-[#141413]">
              {!backendReachable ? 'Analysis service is offline' : 'No saved analyses yet'}
            </h2>
            <p className="text-xs text-[#5c5a54] mt-1.5 leading-relaxed">
              {errorMessage
                ? formatFriendlyError(errorMessage).message
                : 'Upload your first log or CSV file and TraceMind will automatically save the results here.'}
            </p>
            <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
              <button
                type="button"
                onClick={onRefreshHistory}
                className="tm-btn-secondary px-4 py-2 text-xs"
              >
                <RefreshCw className="w-3.5 h-3.5 text-[#5c5a54]" aria-hidden="true" />
                Refresh List
              </button>
              <button
                type="button"
                onClick={() => onNavigate('analyze')}
                className="tm-btn-primary px-4 py-2 text-xs"
              >
                <Upload className="w-3.5 h-3.5" aria-hidden="true" />
                Analyze Logs
              </button>
            </div>
          </div>
        ) : filteredRuns.length === 0 ? (
          <div className="p-10 text-center text-xs text-[#5c5a54]">
            No past runs match your current search filter.{' '}
            <button
              type="button"
              onClick={() => {
                setSearchQuery('');
                setFormatFilter('ALL');
              }}
              className="text-[#3a648f] underline font-semibold cursor-pointer"
            >
              Reset filters
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="block md:table w-full text-left border-collapse">
              <thead className="hidden md:table-header-group">
                <tr className="border-b border-[#e8e6dc] bg-[#e8e6dc]/55 text-xs font-semibold text-[#5c5a54]">
                  <th className="py-3.5 px-4">Dataset &amp; Date</th>
                  <th className="py-3.5 px-4 text-right">Rows Checked</th>
                  <th className="py-3.5 px-4 text-right">Unusual Events</th>
                  <th className="py-3.5 px-4">Recommended First Check</th>
                  <th className="py-3.5 px-4 text-right">Open / Export / Delete</th>
                </tr>
              </thead>
              <tbody className="block md:table-row-group divide-y divide-[#e8e6dc] text-xs">
                {filteredRuns.map((run) => {
                  const isCurrent = run.run_id === activeRunId;
                  const isExporting = exportingRunId === run.run_id;
                  return (
                    <tr
                      key={run.run_id}
                      className={`block md:table-row p-4 space-y-2.5 md:p-0 md:space-y-0 ${
                        isCurrent
                          ? 'bg-[#6a9bcc]/14'
                          : 'hover:bg-[#e8e6dc]/35 transition-colors'
                      }`}
                    >
                      <td className="block md:table-cell md:py-4 md:px-4">
                        <div className="flex flex-wrap items-center gap-2">
                          <span className="font-heading font-semibold text-[#141413]">
                            {run.dataset_name}
                          </span>
                          {isCurrent && (
                            <span className="rounded-full bg-[#6a9bcc]/20 px-2 py-0.5 text-[10px] font-heading font-bold text-[#3a648f]">
                              Viewing
                            </span>
                          )}
                        </div>
                        <div className="text-[#5c5a54] font-mono text-[11px] mt-0.5">
                          {run.file_format} · {new Date(run.created_at).toLocaleString()}
                        </div>
                      </td>
                      <td className="flex md:table-cell items-center justify-between md:py-4 md:px-4 md:text-right font-mono tabular-nums text-[#141413] whitespace-nowrap">
                        <span className="md:hidden font-heading font-medium text-[#5c5a54]">
                          Rows Checked
                        </span>
                        <span>{run.isolation_forest.total_events.toLocaleString()}</span>
                      </td>
                      <td className="flex md:table-cell items-center justify-between md:py-4 md:px-4 md:text-right font-mono tabular-nums font-bold text-[#a54e31] whitespace-nowrap">
                        <span className="md:hidden font-heading font-medium text-[#5c5a54]">
                          Unusual Events
                        </span>
                        <span>
                          {run.isolation_forest.anomalous_events_count.toLocaleString()} (
                          {run.isolation_forest.anomaly_rate_pct}%)
                        </span>
                      </td>
                      <td className="block md:table-cell md:py-4 md:px-4">
                        <div className="font-heading font-semibold text-[#141413]">
                          {run.pso_optimization.selected_action.title}
                        </div>
                        <div
                          className="text-[11px] font-mono text-[#5c5a54]"
                          title={`Match score: ${run.pso_optimization.best_fitness_score}`}
                        >
                          {run.pso_optimization.selected_action.action_id} · Score{' '}
                          {run.pso_optimization.best_fitness_score}
                        </div>
                      </td>
                      <td className="block md:table-cell md:py-4 md:px-4 md:text-right whitespace-nowrap pt-1 md:pt-4">
                        <div className="flex md:inline-flex flex-wrap items-center gap-2">
                          {!isCurrent && (
                            <button
                              type="button"
                              onClick={() => onSelectRun(run.run_id)}
                              className="tm-btn-primary px-2.5 py-1.5 md:py-1 text-xs"
                            >
                              <FolderOpen className="w-3 h-3" aria-hidden="true" />
                              Open
                            </button>
                          )}
                          <button
                            type="button"
                            disabled={isExporting}
                            onClick={() => handleExportJson(run)}
                            className="tm-btn-secondary px-2.5 py-1.5 md:py-1 text-xs disabled:opacity-50"
                          >
                            <Download className="w-3 h-3 text-[#5c5a54]" aria-hidden="true" />
                            JSON
                          </button>
                          <button
                            type="button"
                            disabled={isExporting}
                            onClick={() => handleExportCsv(run)}
                            className="tm-btn-secondary px-2.5 py-1.5 md:py-1 text-xs disabled:opacity-50"
                          >
                            <Download className="w-3 h-3 text-[#5c5a54]" aria-hidden="true" />
                            CSV
                          </button>
                          <button
                            type="button"
                            disabled={deletingRunId === run.run_id}
                            onClick={() => setPendingDeleteRun(run)}
                            aria-label={`Delete run ${run.run_id}`}
                            className="inline-flex items-center gap-1 px-2 py-1.5 md:py-1 text-[#a54e31] hover:text-[#141413] font-medium cursor-pointer disabled:opacity-50 ml-auto md:ml-0"
                          >
                            <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                            Delete
                          </button>
                        </div>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}
      </div>

      {/* Accessible In-UI Delete Confirmation Modal */}
      {pendingDeleteRun && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="delete-dialog-title"
          onClick={() => {
            if (deletingRunId !== pendingDeleteRun.run_id) {
              setPendingDeleteRun(null);
            }
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/55 backdrop-blur-xs p-4"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="tm-card max-w-md w-full p-6 space-y-4 bg-[#faf9f5] shadow-xl"
          >
            <h2 id="delete-dialog-title" className="text-base font-bold text-[#141413]">
              Delete this saved analysis?
            </h2>
            <p className="text-xs text-[#5c5a54] leading-relaxed">
              This will permanently remove{' '}
              <strong className="text-[#141413]">{pendingDeleteRun.dataset_name}</strong> and its{' '}
              {pendingDeleteRun.isolation_forest.total_events.toLocaleString()} evaluated events from
              your account history. This cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={deletingRunId === pendingDeleteRun.run_id}
                onClick={() => setPendingDeleteRun(null)}
                className="tm-btn-secondary px-3.5 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={deletingRunId === pendingDeleteRun.run_id}
                onClick={handleConfirmDelete}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#a54e31] hover:bg-[#8a3e25] text-[#faf9f5] px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                {deletingRunId === pendingDeleteRun.run_id ? 'Deleting...' : 'Confirm delete'}
              </button>
            </div>
          </div>
        </div>
      )}

      {confirmClearAll && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-history-dialog-title"
          onClick={() => {
            if (!isClearingAll) setConfirmClearAll(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/55 backdrop-blur-xs p-4"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="tm-card max-w-md w-full p-6 space-y-4 bg-[#faf9f5] shadow-xl"
          >
            <h2 id="clear-history-dialog-title" className="text-base font-bold text-[#141413]">
              Clear all saved analyses?
            </h2>
            <p className="text-xs text-[#5c5a54] leading-relaxed">
              This will permanently remove all {runs.length}{' '}
              {runs.length === 1 ? 'analysis' : 'analyses'} from your account memory and history
              so you can start fresh. This cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isClearingAll}
                onClick={() => setConfirmClearAll(false)}
                className="tm-btn-secondary px-3.5 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isClearingAll}
                onClick={handleConfirmClearAll}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#a54e31] hover:bg-[#8a3e25] text-[#faf9f5] px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                {isClearingAll ? 'Clearing...' : 'Confirm clear cache'}
              </button>
            </div>
          </div>
        </div>
      )}
    </motion.div>
  );
};
