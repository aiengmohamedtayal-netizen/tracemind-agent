import React, { lazy, Suspense, useState } from 'react';
import { motion } from 'motion/react';
import {
  BarChart3,
  CheckCircle2,
  ClipboardCheck,
  Cpu,
  Database,
  RefreshCw,
  ServerCrash,
  ShieldCheck,
  Sparkles,
  Upload,
} from 'lucide-react';
import { AnalysisRun } from '../types/tracemind';
import { NavTabId } from './Header';

const ModelEvidenceCharts = lazy(() =>
  import('./DashboardView').then((m) => ({ default: m.DashboardView }))
);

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
  const [showVisualCharts, setShowVisualCharts] = useState(false);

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
              ? 'Analysis service is currently offline'
              : 'No recommendations yet'}
          </h2>
          <p className="text-xs text-[#5c5a54] mt-1.5 leading-relaxed">
            {!backendReachable
              ? 'Start the local backend server and click Retry to load your saved recommendations.'
              : 'Upload and analyze a log file to see plain-English next steps and safe investigation checks.'}
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <button type="button" onClick={onRetry} className="tm-btn-secondary px-4 py-2 text-xs">
              <RefreshCw className="w-3.5 h-3.5 text-[#5c5a54]" aria-hidden="true" />
              Retry Connection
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
      </motion.div>
    );
  }

  const { pso_optimization: pso, agent_recommendation: agent } = run;
  const evidenceCoverage = agent.evidence_coverage_pct ?? agent.confidence_score_pct;
  const verifiedCount = Object.values(completedSteps).filter(Boolean).length;
  const totalSteps = agent.execution_steps.length;
  const progressPct = totalSteps > 0 ? Math.round((verifiedCount / totalSteps) * 100) : 0;
  const allGuardrailsPassed =
    agent.guardrails_checked.length > 0 && agent.guardrails_checked.every((g) => g.passed);

  return (
    <motion.div
      initial={{ opacity: 0, y: 6 }}
      animate={{ opacity: 1, y: 0 }}
      transition={{ duration: 0.2, ease: [0.16, 1, 0.3, 1] }}
      className="space-y-6"
    >
      {/* Plain-English Recommendation Hero Card */}
      <section className="tm-card p-6 border-l-4 border-l-[#788c5d] space-y-4">
        <div className="flex flex-wrap items-start justify-between gap-4">
          <div className="space-y-1.5">
            <div className="inline-flex items-center gap-2 text-xs font-heading font-semibold text-[#4f5f3a]">
              <ShieldCheck className="w-4 h-4 text-[#788c5d]" aria-hidden="true" />
              Advisory Only — Read-Only Investigation Plan (Never Modifies Your Servers)
            </div>
            <h2 className="text-xl sm:text-2xl font-bold tracking-tight text-[#141413]">
              Recommended Next Step: {pso.selected_action.title}
            </h2>
            <p className="text-sm text-[#3f3e39] max-w-3xl leading-relaxed">
              {pso.selected_action.description}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2 text-xs shrink-0">
            <span className="inline-flex items-center gap-1.5 rounded-lg bg-[#788c5d]/15 border border-[#788c5d]/35 px-3 py-1.5 font-heading font-semibold text-[#4f5f3a]">
              <CheckCircle2 className="w-3.5 h-3.5" aria-hidden="true" />
              {allGuardrailsPassed
                ? `All ${agent.guardrails_checked.length} safety checks passed`
                : 'Read-only verified'}
            </span>
          </div>
        </div>

        <div className="flex flex-wrap gap-x-6 gap-y-2 pt-3 border-t border-[#e8e6dc] text-xs text-[#5c5a54]">
          <span>
            Focus area:{' '}
            <strong className="font-mono text-[#141413]">{pso.selected_action.target_subsystem}</strong>
          </span>
          <span>
            Estimated review time:{' '}
            <strong className="font-mono text-[#141413]">
              ~{pso.selected_action.execution_latency_sec}s
            </strong>
          </span>
          <span>
            Data clarity:{' '}
            <strong className="font-mono text-[#141413]">{evidenceCoverage}%</strong>
          </span>
        </div>
      </section>

      {/* Primary Two-Column Layout: Plain-Language Reasoning + Actionable Checklist */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left 6 Cols: Plain-English Reasoning */}
        <section className="lg:col-span-6 tm-card p-6 space-y-4">
          <div className="border-b border-[#e8e6dc] pb-3">
            <div className="inline-flex items-center gap-1.5 font-heading text-xs font-semibold text-[#d97757]">
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Why TraceMind Recommends This
            </div>
            <h3 className="text-base font-bold text-[#141413] mt-1">
              Plain-Language Investigation Summary
            </h3>
            <p className="text-xs text-[#5c5a54] mt-0.5">
              Built deterministically from the numbers and patterns found in your file.
            </p>
          </div>

          <div className="space-y-3.5 text-sm leading-relaxed">
            <div className="p-4 rounded-xl bg-[#e8e6dc]/45 border border-[#e8e6dc]">
              <h4 className="text-xs font-bold text-[#141413] mb-1">What Stood Out</h4>
              <p className="text-xs sm:text-sm text-[#3f3e39] leading-relaxed">
                {agent.root_cause_analysis}
              </p>
            </div>

            <div className="p-4 rounded-xl bg-[#e8e6dc]/45 border border-[#e8e6dc]">
              <h4 className="text-xs font-bold text-[#141413] mb-1">Why Check This First</h4>
              <p className="text-xs sm:text-sm text-[#3f3e39] leading-relaxed">
                {agent.why_action_selected}
              </p>
            </div>

            <div>
              <h4 className="text-xs font-bold text-[#141413] mb-1">Risk &amp; Safety Note</h4>
              <p className="text-xs text-[#5c5a54] leading-relaxed">{agent.risk_assessment}</p>
            </div>
          </div>
        </section>

        {/* Right 6 Cols: Step-by-Step Verification Checklist */}
        <section className="lg:col-span-6 tm-card p-6 space-y-5">
          <div className="border-b border-[#e8e6dc] pb-4">
            <div className="flex items-center justify-between gap-3">
              <div>
                <div className="text-xs text-[#5c5a54]">
                  Affected areas:{' '}
                  <strong className="font-mono text-[#141413]">
                    {agent.affected_services.length > 0
                      ? agent.affected_services.join(', ')
                      : 'General log stream'}
                  </strong>
                </div>
                <h3 className="text-base font-bold text-[#141413] mt-1 flex items-center gap-1.5">
                  <ClipboardCheck className="w-4 h-4 text-[#6a9bcc]" aria-hidden="true" />
                  Step-by-Step Inspection Checklist
                </h3>
              </div>
              <span className="text-xs font-mono font-bold text-[#141413]">
                {verifiedCount}/{totalSteps} Done ({progressPct}%)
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
              No immediate inspection steps are needed for this run.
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
                            What to confirm: {step.verification_check}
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

      {/* Progressive Disclosure 1: Binary PSO Candidate Action Matrix */}
      <details className="tm-card overflow-hidden">
        <summary className="p-5 cursor-pointer flex flex-wrap items-center justify-between gap-3 hover:bg-[#e8e6dc]/30 transition-colors">
          <div className="flex items-center gap-2">
            <Cpu className="w-4 h-4 text-[#6a9bcc]" aria-hidden="true" />
            <span className="font-heading text-sm font-bold text-[#141413]">
              How Optimization Ranked All {pso.candidate_actions.length} Candidate Checks (Binary PSO)
            </span>
          </div>
          <span className="text-xs font-mono text-[#5c5a54]">
            Best fitness: {pso.best_fitness_score.toFixed(2)} · {pso.swarm_size} particles · $
            {pso.optimized_cost_usd} / ${pso.baseline_cost_usd} (-{pso.estimated_savings_pct}%)
          </span>
        </summary>

        <div className="border-t border-[#e8e6dc]">
          <div className="px-5 py-3 bg-[#e8e6dc]/30 text-xs text-[#5c5a54] flex flex-wrap items-center justify-between gap-2">
            <span>
              Weights: usefulness {Math.round(pso.optimal_weights.mitigation_weight * 100)}% ·
              low risk {Math.round(pso.optimal_weights.sla_safety_weight * 100)}% · low cost{' '}
              {Math.round(pso.optimal_weights.cost_weight * 100)}% · speed{' '}
              {Math.round(pso.optimal_weights.speed_weight * 100)}%
            </span>
            <span className="font-mono text-[#4f5f3a]">
              Converged:{' '}
              {pso.converged_at_iteration != null && pso.converged_at_iteration > 0
                ? `iteration #${pso.converged_at_iteration}`
                : 'initial swarm'}
            </span>
          </div>

          {pso.candidate_actions.length === 0 ? (
            <div className="p-6 text-center text-xs text-[#5c5a54]">
              No candidate checks returned for this run.
            </div>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left border-collapse">
                <thead>
                  <tr className="border-b border-[#e8e6dc] bg-[#e8e6dc]/55 text-xs font-semibold text-[#5c5a54]">
                    <th className="py-3 px-4">Rank / ID</th>
                    <th className="py-3 px-4">Candidate Check</th>
                    <th className="py-3 px-4">Target</th>
                    <th className="py-3 px-4 text-right">Usefulness</th>
                    <th className="py-3 px-4 text-right">Effort Cost</th>
                    <th className="py-3 px-4 text-right">Risk Score</th>
                    <th className="py-3 px-4 text-right">Match Score</th>
                    <th className="py-3 px-4">Status</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#e8e6dc] text-xs">
                  {pso.candidate_actions.map((act, idx) => (
                    <tr
                      key={act.action_id}
                      className={act.is_selected ? 'bg-[#6a9bcc]/15 font-medium' : 'hover:bg-[#e8e6dc]/35'}
                    >
                      <td className="py-3 px-4 font-mono text-[#141413] whitespace-nowrap">
                        #{idx + 1} · <span className="font-semibold">{act.action_id}</span>
                      </td>
                      <td className="py-3 px-4">
                        <div className="font-heading font-bold text-[#141413]">{act.title}</div>
                        <div className="text-[#5c5a54] font-mono text-[11px]">{act.action_code}</div>
                      </td>
                      <td className="py-3 px-4 font-mono text-[#5c5a54] whitespace-nowrap">
                        {act.target_subsystem}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#4f5f3a] font-bold">
                        {act.mitigation_efficacy_pct}%
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums text-[#141413]">
                        ${act.estimated_cost_usd}
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums">
                        {act.sla_risk_score}/100
                      </td>
                      <td className="py-3 px-4 text-right font-mono tabular-nums font-bold text-[#141413]">
                        {act.composite_fitness.toFixed(2)}
                      </td>
                      <td className="py-3 px-4 whitespace-nowrap">
                        {act.is_selected ? (
                          <span className="font-heading text-[#3a648f] font-bold">Selected</span>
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
        </div>
      </details>

      {/* Progressive Disclosure 2: Full BDI Decision Trace & Safety Guardrails */}
      <details className="tm-card p-5">
        <summary className="cursor-pointer flex flex-wrap items-center justify-between gap-3">
          <span className="font-heading text-sm font-bold text-[#141413] inline-flex items-center gap-2">
            <ShieldCheck className="w-4 h-4 text-[#788c5d]" aria-hidden="true" />
            Full Agent Decision Trace &amp; Safety Guardrails (BDI Audit)
          </span>
          <span className="text-xs font-mono text-[#5c5a54]">
            {agent.guardrails_checked.length} guardrails
            {agent.decision_trace
              ? ` · ${agent.decision_trace.beliefs.length} beliefs · ${agent.decision_trace.goals.length} goals · ${agent.decision_trace.candidate_plans.length} plans`
              : ''}
          </span>
        </summary>

        <div className="mt-4 pt-4 border-t border-[#e8e6dc] space-y-4 text-xs">
          {/* Safety Guardrails */}
          <div>
            <h4 className="font-heading font-bold text-[#141413] mb-2">Safety Guardrail Checks</h4>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-2.5">
              {agent.guardrails_checked.map((g) => (
                <div
                  key={g.rule}
                  className="p-3 bg-[#faf9f5] border border-[#e8e6dc] rounded-xl flex items-start justify-between gap-3"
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
          </div>

          {/* Decision Trace */}
          {agent.decision_trace && (
            <div className="space-y-3">
              <div className="p-3 rounded-lg bg-[#e8e6dc]/45 border border-[#e8e6dc]">
                <div className="font-heading font-semibold text-[#141413]">Selected Intention</div>
                <p className="mt-1 text-[#3f3e39]">
                  {agent.decision_trace.selected_intention.selection_reason}
                </p>
              </div>

              {agent.decision_trace.missing_evidence.length > 0 && (
                <div className="rounded-lg border border-[#d97757]/40 bg-[#d97757]/10 p-3">
                  <div className="font-heading font-semibold text-[#141413]">Missing Evidence</div>
                  <ul className="mt-1 list-disc pl-4 text-[#7f3921]">
                    {agent.decision_trace.missing_evidence.map((item) => (
                      <li key={item}>{item}</li>
                    ))}
                  </ul>
                </div>
              )}

              <div className="rounded-lg bg-[#e8e6dc]/45 border border-[#e8e6dc] p-3">
                <div className="font-heading font-semibold text-[#141413]">
                  Beliefs ({agent.decision_trace.beliefs.length})
                </div>
                <ul className="mt-1.5 space-y-1 text-[#3f3e39]">
                  {agent.decision_trace.beliefs.map((belief) => (
                    <li key={belief.belief_id}>
                      <span className="font-mono text-[#3a648f]">[{belief.status}]</span>{' '}
                      {belief.statement}
                    </li>
                  ))}
                </ul>
              </div>
            </div>
          )}
        </div>
      </details>

      {/* Progressive Disclosure 3: Visual Model Evidence Charts (Lazy-loaded on open) */}
      <details
        className="tm-card p-5"
        onToggle={(e) => {
          if ((e.currentTarget as HTMLDetailsElement).open) {
            setShowVisualCharts(true);
          }
        }}
      >
        <summary className="cursor-pointer flex flex-wrap items-center justify-between gap-3">
          <span className="font-heading text-sm font-bold text-[#141413] inline-flex items-center gap-2">
            <BarChart3 className="w-4 h-4 text-[#d97757]" aria-hidden="true" />
            Visual Model Evidence Charts (Score Distribution, Signal Shifts &amp; PSO Convergence)
          </span>
          <span className="text-xs text-[#5c5a54]">
            {showVisualCharts ? 'Click to collapse charts' : 'Expand to inspect charts'}
          </span>
        </summary>
        {showVisualCharts && (
          <div className="mt-4 pt-4 border-t border-[#e8e6dc]">
            <Suspense
              fallback={
                <div
                  className="min-h-[260px] animate-pulse rounded-2xl bg-[#e8e6dc]"
                  aria-busy="true"
                  aria-label="Loading visual charts"
                />
              }
            >
              <ModelEvidenceCharts run={run} />
            </Suspense>
          </div>
        )}
      </details>
    </motion.div>
  );
};
