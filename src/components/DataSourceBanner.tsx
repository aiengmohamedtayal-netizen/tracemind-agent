import React from 'react';
import { RefreshCw, SlidersHorizontal, Database, User, LogOut } from 'lucide-react';
import { AnalysisRun } from '../types/tracemind';
import { BackendHealthStatus } from '../services/api';
import { API_CONFIG } from '../config/api';

interface DataSourceBannerProps {
  activeRun: AnalysisRun | null;
  allRuns: AnalysisRun[];
  onSelectRun: (runId: string) => void;
  healthStatus: BackendHealthStatus | null;
  isCheckingHealth: boolean;
  onRefreshHealth: () => void;
  onOpenApiModal: () => void;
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
  userEmail,
  onSignOut,
}) => {
  const connectionState = isCheckingHealth
    ? 'checking'
    : !API_CONFIG.baseUrl
    ? 'config_missing'
    : healthStatus?.reachable
    ? 'connected'
    : 'unavailable';

  return (
    <section
      aria-label="Active Analysis Run and Backend Status"
      className="bg-[#e8e6dc]/60 border-b border-[#e8e6dc] px-4 sm:px-6 py-2.5 text-[#141413]"
    >
      <div className="max-w-[1440px] mx-auto flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5 text-xs">
        {/* Left: Active Run Selector & Telemetry Metadata */}
        <div className="flex flex-wrap items-center gap-2.5 min-w-0 max-w-full">
          <label
            htmlFor="active-run-select"
            className="inline-flex items-center gap-1.5 font-semibold text-[#141413] shrink-0"
          >
            <Database className="w-3.5 h-3.5 text-[#d97757]" aria-hidden="true" />
            Active Run:
          </label>
          <select
            id="active-run-select"
            value={activeRun?.run_id || ''}
            disabled={allRuns.length === 0}
            onChange={(e) => onSelectRun(e.target.value)}
            className="bg-[#faf9f5] border border-[#b0aea5] hover:border-[#d97757] rounded-lg max-w-[calc(100vw-6.5rem)] sm:max-w-md truncate px-2.5 py-1 text-xs font-medium text-[#141413] font-mono cursor-pointer disabled:opacity-60 disabled:cursor-not-allowed transition-colors focus:border-[#d97757] focus:outline-none"
          >
            {allRuns.length === 0 ? (
              <option value="">No backend analysis runs loaded</option>
            ) : (
              allRuns.map((r) => (
                <option key={r.run_id} value={r.run_id}>
                  {r.run_id} — {r.dataset_name} ({r.isolation_forest.anomalous_events_count}/
                  {r.isolation_forest.total_events} anomalies)
                </option>
              ))
            )}
          </select>

          {activeRun && (
            <div className="flex items-center gap-2 text-[#5c5a54] pl-0.5">
              <span>
                Format:{' '}
                <strong className="font-mono font-semibold text-[#3a648f]">
                  {activeRun.file_format}
                </strong>
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono tabular-nums text-[#141413]">
                Processed in {activeRun.duration_ms} ms
              </span>
            </div>
          )}
        </div>

        {/* Right: Real Backend Connection Status, Controls, and User Strip */}
        <div className="flex flex-wrap items-center gap-3">
          <div className="flex items-center gap-1.5 text-xs" data-testid="backend-connection-status">
            <span className="font-heading font-semibold text-[#5c5a54]">Backend Status:</span>
            {connectionState === 'checking' ? (
              <span className="text-[#3a648f] font-heading font-semibold inline-flex items-center gap-1">
                <RefreshCw className="w-3 h-3 animate-spin" /> Checking ({API_CONFIG.baseUrl})...
              </span>
            ) : connectionState === 'connected' ? (
              <span className="text-[#4f5f3a] font-heading font-semibold inline-flex items-center gap-1.5">
                <span className="w-2 h-2 rounded-full bg-[#788c5d] animate-pulse" />
                Connected ({healthStatus?.endpointUrl}
                {healthStatus?.latencyMs !== null ? ` · ${healthStatus?.latencyMs} ms` : ''})
              </span>
            ) : connectionState === 'config_missing' ? (
              <span className="text-[#a54e31] font-heading font-semibold">
                Configuration Missing (Set VITE_API_BASE_URL)
              </span>
            ) : (
              <span className="text-[#a54e31] font-heading font-semibold">
                Backend Unavailable ({API_CONFIG.baseUrl}/health unreachable)
              </span>
            )}
          </div>

          <span aria-hidden="true" className="text-[#b0aea5] hidden sm:inline">
            |
          </span>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onRefreshHealth}
              disabled={isCheckingHealth}
              className="inline-flex items-center gap-1 text-[#141413] hover:text-[#d97757] font-medium transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap shrink-0 py-1 px-2 rounded-lg border border-[#b0aea5]/80 bg-[#faf9f5] hover:bg-white text-xs"
            >
              <RefreshCw
                className={`w-3 h-3 ${
                  isCheckingHealth ? 'animate-spin text-[#6a9bcc]' : 'text-[#5c5a54]'
                }`}
                aria-hidden="true"
              />
              {isCheckingHealth ? 'Checking...' : 'Check Connection'}
            </button>

            <button
              type="button"
              onClick={onOpenApiModal}
              className="inline-flex items-center gap-1.5 text-[#141413] hover:border-[#d97757] bg-[#faf9f5] hover:bg-white border border-[#b0aea5]/80 px-2.5 py-1 rounded-lg text-xs font-medium transition-colors cursor-pointer"
            >
              <SlidersHorizontal className="w-3 h-3 text-[#6a9bcc]" aria-hidden="true" />
              API Contracts
            </button>
          </div>

          {userEmail && (
            <>
              <span aria-hidden="true" className="text-[#b0aea5] hidden sm:inline">
                |
              </span>
              <div className="flex items-center gap-2.5 pl-1 text-xs">
                <span className="inline-flex items-center gap-1 text-[#141413] font-mono">
                  <User className="w-3 h-3 text-[#5c5a54]" />
                  {userEmail}
                </span>
                {onSignOut && (
                  <button
                    type="button"
                    onClick={onSignOut}
                    className="inline-flex items-center gap-1 text-[#a54e31] hover:text-[#141413] hover:underline transition-colors cursor-pointer"
                  >
                    <LogOut className="w-3 h-3" />
                    Sign out
                  </button>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </section>
  );
};
