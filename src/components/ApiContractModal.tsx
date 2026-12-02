import React from 'react';
import { AnimatePresence, motion } from 'motion/react';
import { RefreshCw, Server, X } from 'lucide-react';
import { API_CONFIG, DOCUMENTED_BACKEND_ENDPOINTS } from '../config/api';
import { BackendHealthStatus } from '../services/api';

interface ApiContractModalProps {
  isOpen: boolean;
  onClose: () => void;
  healthStatus: BackendHealthStatus | null;
  isCheckingHealth: boolean;
  onProbeHealth: () => void;
}

export const ApiContractModal: React.FC<ApiContractModalProps> = ({
  isOpen,
  onClose,
  healthStatus,
  isCheckingHealth,
  onProbeHealth,
}) => {
  return (
    <AnimatePresence>
      {isOpen && (
        <motion.div
          initial={{ opacity: 0 }}
          animate={{ opacity: 1 }}
          exit={{ opacity: 0 }}
          transition={{ duration: 0.16 }}
          role="dialog"
          aria-modal="true"
          aria-labelledby="api-modal-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#141413]/55 backdrop-blur-xs p-4"
        >
          <motion.div
            initial={{ opacity: 0, scale: 0.97, y: 8 }}
            animate={{ opacity: 1, scale: 1, y: 0 }}
            exit={{ opacity: 0, scale: 0.97, y: 8 }}
            transition={{ duration: 0.18, ease: [0.16, 1, 0.3, 1] }}
            className="bg-[#faf9f5] border border-[#e8e6dc] rounded-xl max-w-3xl w-full max-h-[88vh] overflow-y-auto p-6 space-y-6 shadow-2xl text-[#141413]"
          >
            <div className="flex items-start justify-between gap-4 border-b border-[#e8e6dc] pb-4">
              <div>
                <div className="flex items-center gap-2 font-heading text-xs font-semibold text-[#d97757] mb-1">
                  <Server className="w-3.5 h-3.5" aria-hidden="true" />
                  Service Architecture &amp; Endpoint Contracts
                </div>
                <h2 id="api-modal-title" className="text-lg font-bold text-[#141413]">
                  Backend API Integration &amp; Connection Status
                </h2>
                <p className="text-xs text-[#5c5a54] mt-1">
                  TraceMind communicates exclusively with the configured Python FastAPI backend (
                  <code className="font-mono bg-[#e8e6dc] px-1.5 py-0.5 rounded text-[#141413] border border-[#b0aea5]/50">
                    VITE_API_BASE_URL
                  </code>
                  ). Mock datasets and local fallback engines are disabled.
                </p>
              </div>
              <button
                type="button"
                onClick={onClose}
                aria-label="Close API Contract Modal"
                className="tm-btn-secondary px-2.5 py-1.5 text-xs"
              >
                <X className="w-3.5 h-3.5" aria-hidden="true" />
                Close
              </button>
            </div>

            {/* Live Health Status & Environment Configuration */}
            <div className="bg-[#e8e6dc]/55 border border-[#e8e6dc] rounded-xl p-4 space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <div className="text-xs space-y-1">
                  <div className="font-heading font-bold text-[#141413]">
                    FastAPI Health Probe (GET {API_CONFIG.baseUrl}/health)
                  </div>
                  <div className="text-[#5c5a54] font-mono">
                    {isCheckingHealth
                      ? 'Checking backend connection...'
                      : healthStatus
                      ? healthStatus.message
                      : 'Not checked yet'}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={onProbeHealth}
                  disabled={isCheckingHealth}
                  className="tm-btn-secondary px-3 py-1.5 text-xs disabled:opacity-50"
                >
                  <RefreshCw
                    className={`w-3.5 h-3.5 text-[#6a9bcc] ${
                      isCheckingHealth ? 'animate-spin' : ''
                    }`}
                    aria-hidden="true"
                  />
                  Re-Probe GET /health
                </button>
              </div>

              <div className="pt-3 border-t border-[#b0aea5]/40 text-xs flex flex-wrap items-center justify-between gap-2">
                <span className="text-[#5c5a54]">
                  Configured Base URL:{' '}
                  <strong className="font-mono text-[#141413]">{API_CONFIG.baseUrl}</strong>
                </span>
                <span className="font-mono text-[#5c5a54]">
                  {API_CONFIG.hasExplicitEnvConfig
                    ? 'VITE_API_BASE_URL explicitly configured'
                    : 'Using default /api proxy path (set VITE_API_BASE_URL in .env to override)'}
                </span>
              </div>
            </div>

            {/* Documented Endpoints Table */}
            <div>
              <h3 className="text-xs font-bold text-[#141413] mb-2.5">
                Backend API Endpoints &amp; Integration Status (
                <code className="font-mono text-[#3a648f]">src/services/api/*</code>)
              </h3>
              <div className="space-y-3">
                {DOCUMENTED_BACKEND_ENDPOINTS.map((ep) => (
                  <div
                    key={`${ep.method}-${ep.path}`}
                    className="border border-[#e8e6dc] bg-white rounded-xl p-4 text-xs space-y-1.5 hover:border-[#b0aea5] transition-colors"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2 font-mono">
                      <div className="flex items-center gap-2">
                        <span className="font-bold text-[#d97757]">{ep.method}</span>
                        <span className="font-bold text-[#141413]">{ep.path}</span>
                      </div>
                      <span
                        className={
                          ep.integrationStatus === 'integrated'
                            ? 'text-[#4f5f3a] font-semibold'
                            : 'text-[#a54e31] font-semibold'
                        }
                      >
                        {ep.integrationStatus === 'integrated'
                          ? 'Integrated'
                          : 'Awaiting Backend Confirmation'}
                      </span>
                    </div>
                    <p className="text-[#5c5a54]">{ep.description}</p>
                    {ep.requestSchema && (
                      <div className="text-[11px] font-mono text-[#faf9f5] bg-[#141413] p-2.5 rounded-lg border border-[#141413]">
                        Request: {ep.requestSchema}
                      </div>
                    )}
                    <div className="text-[11px] font-mono text-[#faf9f5] bg-[#141413] p-2.5 rounded-lg border border-[#141413]">
                      Response: {ep.responseSchema}
                    </div>
                    {ep.notes && (
                      <div className="text-[11px] text-[#a54e31] pt-0.5">
                        Note: {ep.notes}
                      </div>
                    )}
                  </div>
                ))}
              </div>
            </div>
          </motion.div>
        </motion.div>
      )}
    </AnimatePresence>
  );
};
