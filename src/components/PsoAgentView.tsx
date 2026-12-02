import React, { useState } from 'react';
import { motion } from 'motion/react';
import {
  AlertCircle,
  ClipboardCheck,
  Cpu,
  Database,
  Play,
  RefreshCw,
  ServerCrash,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { AnalysisRun } from '../types/tracemind';
import { NavTabId } from './Header';

interface PsoAgentViewProps {
  run: AnalysisRun | null;
  isLoading: boolean;
  backendReachable: boolean;
  onNavigate: (tab: NavTabId) => void;
  onRetry: () => void;
}

export const PsoAgentView: React.FC<PsoAgentViewProps> = ({
  run,
  isLoading,
  backendReachable,
  onNavigate,
  onRetry,
}) => {
  const [completedSteps, setCompletedSteps] = useState<Record<number, boolean>>({});

  const toggleStep = (stepNumber: number) => {
    setCompletedSteps((prev) => ({
      ...prev,
      [stepNumber]: !prev[stepNumber],
    }));
  };

  if (isLoading) {
    return (
      <div className="space-y-6" aria-busy="true">
        <div className="h-14 bg-[#e8e6dc] rounded-xl animate-pulse" />
        <div className="h-64 tm-card p-6 animate-pulse" />
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
          <div className="lg:col-span-6 h-80 tm-card p-6 animate-pulse" />
          <div className="lg:col-span-6 h-80 tm-card p-6 animate-pulse" />
        </div>
      </div>
    );
  }

  if (!run) {
    return (
      <motion.div
        initial={{ opacity: 0, y: 6 }}
        animate={{ opacity: 1, y: 0 }}
        transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
        className="space-y-8"
      >
        <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#e8e6dc] pb-5">
          <div>
            <div className="font-heading text-xs font-semibold text-[#3a648f] mb-1.5">
              Particle Swarm Optimization &amp; Intelligent Agent
            </div>
            <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#141413]">
              PSO Action Optimization &amp; Intelligent Agent Decision Support
            </h1>
          </div>
        </div>

        <div className="tm-card p-10 text-center max-w-2xl mx-auto">
          <div className="w-11 h-11 rounded-xl bg-[#e8e6dc] text-[#141413] flex items-center justify-center mx-auto mb-3">
            {!backendReachable ? (
              <ServerCrash className="w-5 h-5 text-[#d97757]" aria-hidden="true" />
            ) : (
              <Database className="w-5 h-5 text-[#6a9bcc]" aria-hidden="true" />
            )}
          </div>
          <h2 className="text-base font-bold text-[#141413]">
            {!backendReachable
              ? 'Backend Unavailable — No PSO or Agent Results Loaded'
              : 'No PSO Optimization or Agent Recommendations Available'}
          </h2>
          <p className="text-xs text-[#5c5a54] mt-1.5 leading-relaxed">
            {!backendReachable
              ? 'The frontend does not fabricate PSO candidate fitness scores or Intelligent Agent recommendations. Connect to the FastAPI backend or upload an event log once the server is available.'
              : 'Upload and analyze an event log via POST /analyze to inspect real Particle Swarm Optimization candidate rankings, convergence telemetry, and Intelligent Agent execution runbooks.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onRetry}
              className="tm-btn-secondary px-4 py-2 text-xs"
            >
              <RefreshCw className="w-3.5 h-3.5 text-[#5c5a54]" aria-hidden="true" />
              Retry Backend Connection
            </button>
            <button
              type="button"
              onClick={() => onNavigate('analyze')}
              className="tm-btn-primary px-4 py-2 text-xs"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              Upload Event Log
            </button>
          </div>
        </div>
      </motion.div>
    );
  }

  const { pso_optimization: pso, agent_recommendation: agent } = run;
  const evidenceCoverage = agent.evidence_coverage_pct ?? agent.confidence_score_pct;
  const verifiedCount = Object.values(completedSteps).filter(Boolean).length;
  const totalSteps = agent.execution_steps.length;
  const progressPct = totalSteps > 0 ? Math.round((verifiedCount / totalSteps) * 100) : 0;

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-8"
    >
      {/* Header */}
      <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 border-b border-[#e8e6dc] pb-5">
        <div>
          <div className="flex flex-wrap items-center gap-2 text-xs text-[#5c5a54] mb-1.5">
            <span>
              Run ID: <strong className="font-mono text-[#141413]">{run.run_id}</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Swarm Size: <strong className="font-mono text-[#141413]">{pso.swarm_size} Particles</strong>
            </span>
            <span aria-hidden="true">·</span>
            <span>
              Converged Iteration:{' '}
              <strong className="font-mono text-[#4f5f3a]">
                {pso.converged_at_iteration != null && pso.converged_at_iteration > 0
                  ? `#${pso.converged_at_iteration}`
                  : 'Initial swarm'}
              </strong>
            </span>
          </div>
          <h1 className="text-2xl sm:text-[26px] font-bold tracking-tight text-[#141413]">
            PSO Action Optimization &amp; Intelligent Agent Decision Support
          </h1>
        </div>

        <div className="flex flex-col items-start md:items-end gap-1.5">
          <button
            type="button"
            disabled
            title="Disabled: requires backend endpoint POST /api/actions/simulate"
            className="tm-btn-secondary px-4 py-2 text-xs whitespace-nowrap shrink-0 opacity-60 cursor-not-allowed"
          >
            <Play className="w-3.5 h-3.5 text-[#5c5a54]" aria-hidden="true" />
            Simulate Selected Action ({pso.selected_action.action_id})
          </button>
          <span className="inline-flex items-start md:items-center gap-1.5 text-[11px] text-[#5c5a54] max-w-sm md:text-right leading-snug">
            <AlertCircle className="w-3 h-3 text-[#d97757] shrink-0 mt-0.5 md:mt-0" aria-hidden="true" />
            <span>Action simulation disabled: backend endpoint <code className="font-mono text-[#141413]">POST /api/actions/simulate</code> is not yet implemented.</span>
          </span>
        </div>
      </div>

      {/* PSO Objective Function & Candidate Action Matrix */}
      <section className="tm-card overflow-hidden">
        <div className="p-6 border-b border-[#e8e6dc] flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <div className="flex items-center gap-2">
              <Cpu className="w-4 h-4 text-[#6a9bcc]" aria-hidden="true" />
              <h2 className="text-base font-bold text-[#141413]">
                01. Candidate Read-Only Checks Ranked by PSO
              </h2>
            </div>
            <p className="text-xs text-[#5c5a54] mt-1">
              PSO compares 5 safe investigation checks and picks the highest overall score — balancing expected usefulness (
              <strong className="font-mono text-[#141413]">
                {Math.round(pso.optimal_weights.mitigation_weight * 100)}%
              </strong>
              ), low risk (
              <strong className="font-mono text-[#141413]">
                {Math.round(pso.optimal_weights.sla_safety_weight * 100)}%
              </strong>
              ), low effort cost (
              <strong className="font-mono text-[#141413]">
                {Math.round(pso.optimal_weights.cost_weight * 100)}%
              </strong>
              ), and speed (
              <strong className="font-mono text-[#141413]">
                {Math.round(pso.optimal_weights.speed_weight * 100)}%
              </strong>
              ).
            </p>
          </div>
          <div
            className="text-xs font-mono text-[#141413] bg-[#e8e6dc]/75 border border-[#b0aea5]/50 px-3 py-1.5 rounded-lg tabular-nums shrink-0"
            title="Baseline equals the combined notional cost of running all 5 candidate checks"
          >
            All-5 Checks Cost: ${pso.baseline_cost_usd} &rarr; Selected:{' '}
            <strong className="text-[#4f5f3a]">${pso.optimized_cost_usd} (-{pso.estimated_savings_pct}% saved)</strong>
          </div>
        </div>

        {pso.candidate_actions.length === 0 ? (
          <div className="p-8 text-center text-xs text-[#5c5a54]">
            No candidate remediation actions returned by the backend PSO solver for this run.
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse">
              <thead>
                <tr className="border-b border-[#e8e6dc] bg-[#e8e6dc]/55 text-xs font-semibold text-[#5c5a54]">
                  <th className="py-3 px-4">Rank / ID</th>
                  <th className="py-3 px-4">Candidate Remediation Action</th>
                  <th className="py-3 px-4">Target Subsystem</th>
                  <th className="py-3 px-4 text-right">Mitigation Efficacy</th>
                  <th className="py-3 px-4 text-right">Est. Cost (USD)</th>
                  <th className="py-3 px-4 text-right">SLA Risk Score</th>
                  <th className="py-3 px-4 text-right">Exec Latency</th>
                  <th className="py-3 px-4 text-right">PSO Fitness</th>
                  <th className="py-3 px-4">Status</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#e8e6dc] text-xs">
                {pso.candidate_actions.map((act, idx) => (
                  <tr
                    key={act.action_id}
                    className={
                      act.is_selected
                        ? 'bg-[#6a9bcc]/15 font-medium'
                        : 'hover:bg-[#e8e6dc]/35 transition-colors'
                    }
                  >
                    <td className="py-3.5 px-4 font-mono text-[#141413] whitespace-nowrap">
                      <span className={act.is_selected ? 'font-bold text-[#3a648f]' : 'text-[#5c5a54]'}>
                        #{idx + 1}
                      </span>{' '}
                      · <span className="font-semibold">{act.action_id}</span>
                    </td>
                    <td className="py-3.5 px-4">
                      <div className="font-heading font-bold text-[#141413]">{act.title}</div>
                      <div className="text-[#5c5a54] font-mono text-[11px] mt-0.5">
                        {act.action_code}
                      </div>
                    </td>
                    <td className="py-3.5 px-4 font-mono text-[#5c5a54] whitespace-nowrap">
                      {act.target_subsystem}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#4f5f3a] font-bold whitespace-nowrap">
                      {act.mitigation_efficacy_pct}%
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#141413] whitespace-nowrap">
                      ${act.estimated_cost_usd}
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums whitespace-nowrap">
                      <span
                        className={
                          act.sla_risk_score <= 18
                            ? 'text-[#141413]'
                            : 'text-[#a54e31] font-semibold'
                        }
                      >
                        {act.sla_risk_score}/100
                      </span>
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums text-[#5c5a54] whitespace-nowrap">
                      {act.execution_latency_sec}s
                    </td>
                    <td className="py-3.5 px-4 text-right font-mono tabular-nums font-bold text-[#141413] whitespace-nowrap">
                      <div className="inline-flex items-center justify-end gap-2">
                        <div className="w-12 h-1.5 bg-[#e8e6dc] rounded-full overflow-hidden hidden sm:block">
                          <div
                            style={{ width: `${Math.min(100, act.composite_fitness)}%` }}
                            className={`h-full rounded-full ${
                              act.is_selected ? 'bg-[#6a9bcc]' : 'bg-[#b0aea5]'
                            }`}
                          />
                        </div>
                        <span>{act.composite_fitness.toFixed(2)}</span>
                      </div>
                    </td>
                    <td className="py-3.5 px-4 whitespace-nowrap">
                      {act.is_selected ? (
                        <span className="font-heading text-[#3a648f] font-bold">
                          Selected Best Check
                        </span>
                      ) : (
                        <span className="font-heading text-[#5c5a54]">Alternative</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Two-Column Split: Intelligent Agent Explanation & Remediation Runbook */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 6 Cols: Agent Reasoning & Guardrail Verification */}
        <section className="lg:col-span-6 tm-card p-6 space-y-5">
          <div className="border-b border-[#e8e6dc] pb-4">
            <div className="flex items-center gap-2 text-xs text-[#5c5a54]">
              <span className="inline-flex items-center gap-1 font-heading font-semibold text-[#d97757]">
                <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
                Intelligent Agent Reasoning
              </span>
              <span aria-hidden="true">·</span>
              <span className="font-mono font-semibold text-[#141413]" title="Percentage of required upstream inputs received by the Agent (not a certainty score)">
                Evidence completeness {evidenceCoverage}%
              </span>
            </div>
            <h2 className="text-base font-bold text-[#141413] mt-1">
              02. Plain-Language Report &amp; Safety Checks
            </h2>
            <p className="text-xs text-[#5c5a54] mt-0.5">
              Deterministic summary built only from your log numbers — offers investigation leads, not confirmed root causes.
            </p>
          </div>

          <div className="space-y-4 text-sm text-[#141413] leading-relaxed">
            <div className="p-4 rounded-xl bg-[#e8e6dc]/45 border border-[#e8e6dc]">
              <h3 className="text-xs font-bold text-[#141413] mb-1">
                What Stood Out (Investigation Leads)
              </h3>
              <p className="text-xs sm:text-sm text-[#3f3e39] leading-relaxed">
                {agent.root_cause_analysis}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#e8e6dc]/45 border border-[#e8e6dc]">
              <h3 className="text-xs font-bold text-[#141413] mb-1">
                Why PSO Selected {pso.selected_action.action_id} ({pso.selected_action.action_code})
              </h3>
              <p className="text-xs sm:text-sm text-[#3f3e39] leading-relaxed">
                {agent.why_action_selected}
              </p>
            </div>

            <div>
              <h3 className="text-xs font-bold text-[#141413] mb-1">
                Operational Risk Assessment
              </h3>
              <p className="text-xs text-[#5c5a54]">{agent.risk_assessment}</p>
            </div>
          </div>

          <div className="pt-4 border-t border-[#e8e6dc]">
            <h3 className="text-xs font-bold text-[#141413] mb-3 flex items-center gap-1.5">
              <ShieldCheck className="w-4 h-4 text-[#788c5d]" aria-hidden="true" />
              Safety Guardrail Verification Checks
            </h3>
            {agent.guardrails_checked.length === 0 ? (
              <div className="text-xs text-[#5c5a54]">
                No guardrail checks returned by backend for this run.
              </div>
            ) : (
              <div className="space-y-2.5">
                {agent.guardrails_checked.map((g) => (
                  <div
                    key={g.rule}
                    className="p-3.5 bg-[#faf9f5] border border-[#e8e6dc] rounded-xl text-xs flex items-start justify-between gap-4"
                  >
                    <div>
                      <div className="font-heading font-bold text-[#141413]">{g.rule}</div>
                      <div className="text-[#5c5a54] mt-0.5">{g.detail}</div>
                    </div>
                    <span
                      className={`font-mono font-bold shrink-0 ${
                        g.passed ? 'text-[#4f5f3a]' : 'text-[#a54e31]'
                      }`}
                    >
                      {g.passed ? 'PASSED' : 'BLOCKED'}
                    </span>
                  </div>
                ))}
              </div>
            )}
          </div>

          {agent.decision_trace && (
            <details className="pt-4 border-t border-[#e8e6dc]">
              <summary className="cursor-pointer font-heading text-xs font-bold text-[#141413]">
                Decision trace: {agent.decision_trace.beliefs.length} beliefs · {agent.decision_trace.goals.length} goals · {agent.decision_trace.candidate_plans.length} candidate plans
              </summary>
              <div className="mt-3 space-y-3 text-xs text-[#3f3e39]">
                <p>{agent.decision_trace.selected_intention.selection_reason}</p>
                {agent.decision_trace.missing_evidence.length > 0 && (
                  <div className="rounded-lg border border-[#d97757]/40 bg-[#d97757]/10 p-3">
                    <div className="font-heading font-semibold text-[#141413]">Missing evidence</div>
                    <ul className="mt-1 list-disc pl-4 text-[#7f3921]">
                      {agent.decision_trace.missing_evidence.map((item) => <li key={item}>{item}</li>)}
                    </ul>
                  </div>
                )}
                <div className="rounded-lg bg-[#e8e6dc]/50 border border-[#e8e6dc] p-3">
                  <div className="font-heading font-semibold text-[#141413]">Beliefs</div>
                  <ul className="mt-1 space-y-1">
                    {agent.decision_trace.beliefs.map((belief) => (
                      <li key={belief.belief_id}><span className="font-mono text-[#3a648f]">[{belief.status}]</span> {belief.statement}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </details>
          )}
        </section>

        {/* Right 6 Cols: Step-by-Step Execution Runbook */}
        <section className="lg:col-span-6 tm-card p-6 space-y-5">
          <div className="border-b border-[#e8e6dc] pb-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[#5c5a54] font-mono">
                  Target Services:{' '}
                  {agent.affected_services.length > 0
                    ? agent.affected_services.join(', ')
                    : 'None specified'}
                </div>
                <h2 className="text-base font-bold text-[#141413] mt-1 flex items-center gap-1.5">
                  <ClipboardCheck className="w-4 h-4 text-[#6a9bcc]" aria-hidden="true" />
                  03. Recommended Remediation Execution Runbook
                </h2>
              </div>
              <span className="text-xs font-mono font-bold text-[#141413]">
                {verifiedCount}/{totalSteps} Verified ({progressPct}%)
              </span>
            </div>

            <div className="mt-3 h-1.5 bg-[#e8e6dc] rounded-full overflow-hidden">
              <div
                style={{ width: `${progressPct}%` }}
                className="h-full bg-[#788c5d] transition-all duration-200 rounded-full"
              />
            </div>
          </div>

          {agent.execution_steps.length === 0 ? (
            <div className="text-xs text-[#5c5a54] py-6 text-center">
              No execution steps returned by backend for this run.
            </div>
          ) : (
            <div className="space-y-3">
              {agent.execution_steps.map((step) => {
                const isChecked = !!completedSteps[step.step_number];
                return (
                  <div
                    key={step.step_number}
                    className={`p-4 rounded-xl border transition-all ${
                      isChecked
                        ? 'bg-[#788c5d]/12 border-[#788c5d]/45'
                        : 'bg-[#faf9f5] border-[#e8e6dc] hover:border-[#b0aea5]'
                    }`}
                  >
                    <div className="flex items-start justify-between gap-3">
                      <label className="flex items-start gap-3 cursor-pointer">
                        <input
                          type="checkbox"
                          checked={isChecked}
                          onChange={() => toggleStep(step.step_number)}
                          className="mt-0.5 h-4 w-4 rounded border-[#b0aea5] accent-[#788c5d] cursor-pointer"
                        />
                        <div>
                          <div className="font-heading text-xs font-bold text-[#141413]">
                            Step {step.step_number}: {step.command_or_action}
                          </div>
                          <div className="text-xs text-[#5c5a54] mt-1">
                            Verification: {step.verification_check}
                          </div>
                        </div>
                      </label>
                      <span className="text-xs font-mono text-[#5c5a54] bg-[#e8e6dc] px-2 py-0.5 rounded shrink-0">
                        ~{step.estimated_duration}
                      </span>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </section>
      </div>
    </motion.div>
  );
};
