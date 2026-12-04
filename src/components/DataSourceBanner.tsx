import React, { useEffect, useState } from 'react';
import { RefreshCw, SlidersHorizontal, Database, User, LogOut, Info, Trash2 } from 'lucide-react';
import { AnalysisRun } from '../types/tracemind';
import { BackendHealthStatus } from '../services/api';
import { API_CONFIG } from '../config/api';
import { formatFriendlyError } from '../utils/analysisEngine';

interface DataSourceBannerProps {
  activeRun: AnalysisRun | null;
  allRuns: AnalysisRun[];
  onSelectRun: (runId: string) => void;
  healthStatus: BackendHealthStatus | null;
  isCheckingHealth: boolean;
  onRefreshHealth: () => void;
  onOpenApiModal: () => void;
  onClearHistory?: () => Promise<void>;
  userEmail?: string;
  onSignOut?: () => void;
}

export const DataSourceBanner: React.FC<DataSourceBannerProps> = ({
  activeRun,
  allRuns,
  onSelectRun,
  healthStatus,
  isCheckingHealth,
  onRefreshHealth,
  onOpenApiModal,
  onClearHistory,
  userEmail,
  onSignOut,
}) => {
  const [showSystemInfo, setShowSystemInfo] = useState(false);
  const [confirmClearOpen, setConfirmClearOpen] = useState(false);
  const [isClearing, setIsClearing] = useState(false);
  const [clearError, setClearError] = useState<string | null>(null);

  useEffect(() => {
    if (!confirmClearOpen) return;
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape' && !isClearing) {
        setConfirmClearOpen(false);
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [confirmClearOpen, isClearing]);

  const handleConfirmClear = async () => {
    if (!onClearHistory) return;
    setIsClearing(true);
    setClearError(null);
    try {
      await onClearHistory();
      setConfirmClearOpen(false);
    } catch (err) {
      setClearError(formatFriendlyError(err).message);
    } finally {
      setIsClearing(false);
    }
  };

  const connectionState = isCheckingHealth
    ? 'checking'
    : !API_CONFIG.baseUrl
    ? 'config_missing'
    : healthStatus?.reachable
    ? 'connected'
    : 'unavailable';

  return (
    <section
      aria-label="Active Analysis and Account Bar"
      className="bg-[#e8e6dc]/60 border-b border-[#e8e6dc] px-4 sm:px-6 py-2.5 text-[#141413]"
    >
      <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-2 text-xs">
        {/* Left: Active Dataset Switcher */}
        <div className="flex flex-wrap items-center gap-2.5 min-w-0 max-w-full">
          <label
            htmlFor="active-run-select"
            className="inline-flex items-center gap-1.5 font-semibold text-[#141413] shrink-0"
          >
            <Database className="w-3.5 h-3.5 text-[#d97757]" aria-hidden="true" />
            Viewing:
          </label>
          <select
            id="active-run-select"
            value={activeRun?.run_id || ''}
            disabled={allRuns.length === 0}
            onChange={(e) => onSelectRun(e.target.value)}
            className="bg-[#faf9f5] border border-[#b0aea5] hover:border-[#d97757] rounded-lg max-w-[calc(100vw-6.5rem)] sm:max-w-md truncate px-2.5 py-1 text-xs font-medium text-[#141413] cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-colors focus:border-[#d97757] focus:outline-none"
          >
            {allRuns.length === 0 ? (
              <option value="">No log files analyzed yet</option>
            ) : (
              allRuns.map((r) => (
                <option key={r.run_id} value={r.run_id}>
                  {r.dataset_name} ({r.isolation_forest.anomalous_events_count} flagged of{' '}
                  {r.isolation_forest.total_events})
                </option>
              ))
            )}
          </select>

          {activeRun && (
            <span className="hidden md:inline text-[#5c5a54]">
              {activeRun.file_format} · {activeRun.isolation_forest.total_events.toLocaleString()} rows
            </span>
          )}

          {onClearHistory && allRuns.length > 0 && (
            <button
              type="button"
              onClick={() => {
                setClearError(null);
                setConfirmClearOpen(true);
              }}
              className="inline-flex items-center gap-1 text-[#a54e31] hover:text-[#141413] font-medium transition-colors cursor-pointer py-1 px-2 rounded-lg border border-[#d97757]/40 bg-[#faf9f5] hover:bg-white text-xs"
            >
              <Trash2 className="w-3 h-3" aria-hidden="true" />
              Clear Cache
            </button>
          )}
        </div>

        {/* Right: Quiet Status Pill, Optional System Info Toggle, Account */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs" data-testid="backend-connection-status">
            {connectionState === 'checking' ? (
              <span className="text-[#3a648f] font-heading font-semibold inline-flex items-center gap-1">
                <RefreshCw className="w-3 h-3 animate-spin" aria-hidden="true" />
                Connecting...
              </span>
            ) : connectionState === 'connected' ? (
              <span className="text-[#4f5f3a] font-heading font-semibold inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#788c5d]" aria-hidden="true" />
                System Ready
              </span>
            ) : (
              <span className="text-[#a54e31] font-heading font-semibold inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#d97757]" aria-hidden="true" />
                Service Offline
              </span>
            )}
          </div>

          <button
            type="button"
            onClick={() => setShowSystemInfo((prev) => !prev)}
            aria-expanded={showSystemInfo}
            className="inline-flex items-center gap-1 text-[#5c5a54] hover:text-[#141413] font-medium transition-colors cursor-pointer py-1 px-2 rounded-lg border border-[#b0aea5]/60 bg-[#faf9f5] hover:bg-white text-xs"
          >
            <Info className="w-3 h-3 text-[#6a9bcc]" aria-hidden="true" />
            System Info
          </button>

          {userEmail && (
            <>
              <span aria-hidden="true" className="text-[#b0aea5] hidden sm:inline">
                |
              </span>
              <div className="flex items-center gap-2.5 text-xs">
                <span className="inline-flex items-center gap-1 text-[#141413] font-medium">
                  <User className="w-3 h-3 text-[#5c5a54]" aria-hidden="true" />
                  <span className="max-w-[180px] truncate">{userEmail}</span>
                </span>
                {onSignOut && (
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-1 text-[#a54e31] hover:text-[#141413] hover:underline transition-colors cursor-pointer font-medium"
                  >
                    <LogOut className="w-3 h-3" aria-hidden="true" />
                    Sign out
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>

      {/* Collapsible Developer / Technical System Info Strip */}
      {showSystemInfo && (
        <div className="max-w-[1440px] mx-auto mt-2.5 pt-2.5 border-t border-[#b0aea5]/40 flex flex-wrap items-center justify-between gap-3 text-[11px] text-[#5c5a54]">
          <div className="flex flex-wrap items-center gap-3 font-mono">
            <span>
              Endpoint:{' '}
              <strong className="text-[#141413]">
                {healthStatus?.endpointUrl || `${API_CONFIG.baseUrl}/health`}
              </strong>
            </span>
            {healthStatus?.latencyMs != null && (
              <span>
                Latency: <strong className="text-[#141413]">{healthStatus.latencyMs} ms</strong>
              </span>
            )}
            {activeRun && (
              <span>
                Run ID: <strong className="text-[#141413]">{activeRun.run_id}</strong> (
                {activeRun.duration_ms} ms)
              </span>
            )}
          </div>
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefreshHealth}
              disabled={isCheckingHealth}
              className="inline-flex items-center gap-1 text-[#141413] hover:text-[#d97757] font-medium disabled:opacity-50 cursor-pointer py-1 px-2.5 rounded-lg border border-[#b0aea5]/80 bg-[#faf9f5] hover:bg-white"
            >
              <RefreshCw
                className={`w-3 h-3 ${isCheckingHealth ? 'animate-spin text-[#6a9bcc]' : 'text-[#5c5a54]'}`}
                aria-hidden="true"
              />
              {isCheckingHealth ? 'Checking...' : 'Check Connection'}
            </button>
            <button
              type="button"
              onClick={onOpenApiModal}
              className="inline-flex items-center gap-1.5 text-[#141413] hover:border-[#d97757] bg-[#faf9f5] hover:bg-white border border-[#b0aea5]/80 px-2.5 py-1 rounded-lg font-medium cursor-pointer"
            >
              <SlidersHorizontal className="w-3 h-3 text-[#6a9bcc]" aria-hidden="true" />
              API Reference
            </button>
          </div>
        </div>
      )}

      {confirmClearOpen && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="clear-cache-dialog-title"
          onClick={() => {
            if (!isClearing) setConfirmClearOpen(false);
          }}
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/55 backdrop-blur-xs p-4"
        >
          <div
            onClick={(event) => event.stopPropagation()}
            className="tm-card max-w-md w-full p-6 space-y-4 bg-[#faf9f5] shadow-xl"
          >
            <h2 id="clear-cache-dialog-title" className="text-base font-bold text-[#141413]">
              Clear all saved analyses?
            </h2>
            <p className="text-xs text-[#5c5a54] leading-relaxed">
              This will permanently delete all {allRuns.length}{' '}
              {allRuns.length === 1 ? 'analysis' : 'analyses'} from your account memory and history
              so you can start fresh. This cannot be undone.
            </p>
            {clearError && (
              <p role="alert" className="text-xs text-[#a54e31] bg-[#d97757]/12 border border-[#d97757]/40 rounded-lg p-2.5">
                {clearError}
              </p>
            )}
            <div className="flex items-center justify-end gap-2.5 pt-2">
              <button
                type="button"
                disabled={isClearing}
                onClick={() => setConfirmClearOpen(false)}
                className="tm-btn-secondary px-3.5 py-2 text-xs"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isClearing}
                onClick={handleConfirmClear}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#a54e31] hover:bg-[#8a3e25] text-[#faf9f5] px-3.5 py-2 text-xs font-semibold transition-colors cursor-pointer disabled:opacity-60"
              >
                <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                {isClearing ? 'Clearing...' : 'Confirm clear cache'}
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
};
