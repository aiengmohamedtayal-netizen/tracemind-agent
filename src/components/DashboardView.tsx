import React, { useState } from 'react';
import { motion } from 'motion/react';
import { BarChart3, TrendingUp } from 'lucide-react';
import { AnalysisRun } from '../types/tracemind';
import { humanizeMetricName } from '../utils/analysisEngine';

interface DashboardViewProps {
  run: AnalysisRun | null;
}

/**
 * Focused visual evidence charts (Score Distribution, Signal Shifts, and PSO Convergence).
 * Rendered inside progressive disclosure under Investigate -> Recommendation so primary
 * screens remain calm and free of duplicated Overview KPIs or event tables.
 */
export const DashboardView: React.FC<DashboardViewProps> = ({ run }) => {
  const [hoveredBucketLabel, setHoveredBucketLabel] = useState<string | null>(null);
  const [hoveredIterIndex, setHoveredIterIndex] = useState<number | null>(null);

  if (!run) return null;

  const { isolation_forest: iforest, pso_optimization: pso } = run;
  const maxBucketTotal = Math.max(
    1,
    ...iforest.score_distribution.map((b) => b.normal_count + b.anomaly_count)
  );

  const history = pso.convergence_history;
  const svgW = 540;
  const svgH = 190;
  const padL = 40;
  const padR = 16;
  const padT = 18;
  const padB = 30;
  const plotW = svgW - padL - padR;
  const plotH = svgH - padT - padB;

  const allFit = history.flatMap((h) => [h.global_best_fitness, h.swarm_mean_fitness]);
  const minFit = allFit.length ? Math.max(0, Math.floor(Math.min(...allFit) - 5)) : 0;
  const maxFit = allFit.length ? Math.min(100, Math.ceil(Math.max(...allFit) + 3)) : 100;
  const fitRange = Math.max(1, maxFit - minFit);

  const xPos = (index: number) =>
    padL + (history.length <= 1 ? plotW / 2 : (index / (history.length - 1)) * plotW);
  const yPos = (value: number) => padT + plotH - ((value - minFit) / fitRange) * plotH;

  const bestLinePath = history
    .map((h, i) => `${i === 0 ? 'M' : 'L'} ${xPos(i).toFixed(1)} ${yPos(h.global_best_fitness).toFixed(1)}`)
    .join(' ');
  const meanLinePath = history
    .map((h, i) => `${i === 0 ? 'M' : 'L'} ${xPos(i).toFixed(1)} ${yPos(h.swarm_mean_fitness).toFixed(1)}`)
    .join(' ');
  const hoveredPoint = hoveredIterIndex != null ? history[hoveredIterIndex] : null;

  return (
    <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
      {/* Left: Isolation Forest Score Distribution & Feature Mean Shifts */}
      <div className="tm-card p-5 flex flex-col justify-between space-y-5">
        <div>
          <div className="flex flex-col sm:flex-row sm:items-start sm:justify-between gap-2 mb-3">
            <div>
              <h3 className="text-sm font-bold text-[#141413] flex items-center gap-1.5">
                <BarChart3 className="w-4 h-4 text-[#6a9bcc] shrink-0" aria-hidden="true" />
                <span>Unusualness Score Distribution (Isolation Forest)</span>
              </h3>
              <p className="text-xs text-[#5c5a54] mt-0.5">
                Across {iforest.total_events.toLocaleString()} rows (
                {iforest.threshold_score != null
                  ? `alert cutoff ≥ ${iforest.threshold_score}`
                  : 'no alerts flagged'}
                )
              </p>
            </div>
            <span className="self-start text-[11px] font-mono text-[#141413] bg-[#e8e6dc] px-2 py-0.5 rounded shrink-0">
              {iforest.n_estimators} trees · c={iforest.contamination}
            </span>
          </div>

          <div className="space-y-2">
            {iforest.score_distribution.map((bucket) => {
              const total = bucket.normal_count + bucket.anomaly_count;
              const normWidthPct = (bucket.normal_count / maxBucketTotal) * 100;
              const anomWidthPct = (bucket.anomaly_count / maxBucketTotal) * 100;
              const isHovered = hoveredBucketLabel === bucket.bucket_label;
              return (
                <div
                  key={bucket.bucket_label}
                  onMouseEnter={() => setHoveredBucketLabel(bucket.bucket_label)}
                  onMouseLeave={() => setHoveredBucketLabel(null)}
                  className={`grid grid-cols-12 items-center gap-2 text-xs py-1 px-1.5 rounded-md ${
                    isHovered ? 'bg-[#e8e6dc]/45' : ''
                  }`}
                >
                  <div className="col-span-3 font-mono text-[#5c5a54] tabular-nums">
                    {bucket.bucket_label}
                  </div>
                  <div className="col-span-6 h-4 bg-[#e8e6dc]/70 rounded overflow-hidden flex border border-[#e8e6dc]">
                    {bucket.normal_count > 0 && (
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${normWidthPct}%` }}
                        transition={{ duration: 0.3 }}
                        className="bg-[#b0aea5] h-full"
                        title={`Normal rows: ${bucket.normal_count}`}
                      />
                    )}
                    {bucket.anomaly_count > 0 && (
                      <motion.div
                        initial={{ width: 0 }}
                        animate={{ width: `${anomWidthPct}%` }}
                        transition={{ duration: 0.3 }}
                        className="bg-[#d97757] h-full"
                        title={`Unusual rows: ${bucket.anomaly_count}`}
                      />
                    )}
                  </div>
                  <div className="col-span-3 text-right font-mono tabular-nums text-[#141413] whitespace-nowrap">
                    {total}
                    {bucket.anomaly_count > 0 && (
                      <span className="text-[#a54e31] font-semibold"> ({bucket.anomaly_count}!)</span>
                    )}
                  </div>
                </div>
              );
            })}
          </div>
        </div>

        {/* Signal Contribution / Mean Shift */}
        {iforest.feature_importances.length > 0 && (
          <div className="pt-4 border-t border-[#e8e6dc]">
            <h4 className="text-xs font-bold text-[#141413] mb-2.5">
              Top Signals That Differed Between Normal &amp; Unusual Rows
            </h4>
            <div className="space-y-2">
              {iforest.feature_importances.slice(0, 6).map((fi) => (
                <div key={fi.feature} className="text-xs space-y-1">
                  <div className="flex flex-wrap items-center justify-between gap-2">
                    <span className="font-medium text-[#141413]">
                      {humanizeMetricName(fi.feature)}{' '}
                      <span className="font-mono text-[10px] text-[#5c5a54]">({fi.feature})</span>
                    </span>
                    <span className="font-mono text-[11px] text-[#5c5a54] tabular-nums">
                      Normal: {fi.mean_normal_value} {fi.unit} → Unusual:{' '}
                      <strong className="text-[#a54e31]">
                        {fi.mean_anomalous_value} {fi.unit}
                      </strong>
                    </span>
                  </div>
                  <div className="h-1.5 bg-[#e8e6dc] rounded-full overflow-hidden">
                    <div
                      style={{ width: `${Math.min(100, fi.importance_pct)}%` }}
                      className="h-full bg-[#6a9bcc] rounded-full"
                    />
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>

      {/* Right: Binary PSO Convergence Curve */}
      <div className="tm-card p-5 flex flex-col justify-between space-y-4">
        <div>
          <div className="flex items-start justify-between gap-3 mb-3">
            <div>
              <h3 className="text-sm font-bold text-[#141413] flex items-center gap-1.5">
                <TrendingUp className="w-4 h-4 text-[#788c5d]" aria-hidden="true" />
                Optimizer Convergence Curve (Binary PSO)
              </h3>
              <p className="text-xs text-[#5c5a54] mt-0.5">
                Best match score found across {pso.max_iterations} steps using {pso.swarm_size}{' '}
                particles (w={pso.inertia_weight}, c1={pso.cognitive_coeff}, c2={pso.social_coeff})
              </p>
            </div>
            <span className="text-[11px] font-mono text-[#4f5f3a] bg-[#788c5d]/15 border border-[#788c5d]/35 px-2 py-0.5 rounded shrink-0">
              Best: {pso.best_fitness_score.toFixed(2)}
            </span>
          </div>

          {history.length === 0 ? (
            <p className="text-xs text-[#5c5a54] py-8 text-center">
              No convergence curve data returned for this run.
            </p>
          ) : (
            <div className="mt-2">
              <svg
                viewBox={`0 0 ${svgW} ${svgH}`}
                role="img"
                aria-label="PSO convergence fitness chart"
                className="w-full h-auto"
              >
                {[0, 0.25, 0.5, 0.75, 1].map((t) => {
                  const y = padT + plotH * t;
                  const val = maxFit - fitRange * t;
                  return (
                    <g key={t}>
                      <line
                        x1={padL}
                        x2={svgW - padR}
                        y1={y}
                        y2={y}
                        stroke="#e8e6dc"
                        strokeDasharray="3 4"
                      />
                      <text x={padL - 6} y={y + 3} textAnchor="end" fontSize="9" fill="#5c5a54">
                        {val.toFixed(0)}
                      </text>
                    </g>
                  );
                })}
                <path
                  d={meanLinePath}
                  fill="none"
                  stroke="#b0aea5"
                  strokeWidth="1.75"
                  strokeDasharray="4 4"
                />
                <path d={bestLinePath} fill="none" stroke="#6a9bcc" strokeWidth="2.5" />
                {history.map((h, i) => (
                  <circle
                    key={h.iteration}
                    cx={xPos(i)}
                    cy={yPos(h.global_best_fitness)}
                    r={hoveredIterIndex === i ? 5 : 3}
                    fill={hoveredIterIndex === i ? '#d97757' : '#6a9bcc'}
                    onMouseEnter={() => setHoveredIterIndex(i)}
                    onMouseLeave={() => setHoveredIterIndex(null)}
                    className="cursor-pointer"
                  />
                ))}
                <text x={padL} y={svgH - 6} fontSize="9" fill="#5c5a54">
                  Iter 1
                </text>
                <text x={svgW - padR} y={svgH - 6} textAnchor="end" fontSize="9" fill="#5c5a54">
                  Iter {history.at(-1)?.iteration ?? history.length}
                </text>
              </svg>

              <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#5c5a54] border-t border-[#e8e6dc] pt-2.5">
                <div className="flex items-center gap-4">
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block w-3 h-0.5 bg-[#6a9bcc]" />
                    Global Best Fitness
                  </span>
                  <span className="inline-flex items-center gap-1.5">
                    <span className="inline-block w-3 h-0.5 bg-[#b0aea5]" />
                    Swarm Average
                  </span>
                </div>
                {hoveredPoint && (
                  <span className="font-mono text-[#141413]">
                    Iter #{hoveredPoint.iteration}: best {hoveredPoint.global_best_fitness.toFixed(2)} ·
                    avg {hoveredPoint.swarm_mean_fitness.toFixed(2)}
                  </span>
                )}
              </div>
            </div>
          )}
        </div>

        <div className="rounded-xl bg-[#e8e6dc]/45 border border-[#e8e6dc] p-3.5 text-xs text-[#5c5a54] leading-relaxed">
          <strong className="text-[#141413]">Optimization constraints:</strong> Selects up to{' '}
          <span className="font-mono text-[#141413]">2</span> read-only checks within a{' '}
          <span className="font-mono text-[#141413]">$50</span> notional effort budget. Selected:{' '}
          <strong className="font-mono text-[#141413]">{pso.selected_action.action_id}</strong> ($
          {pso.optimized_cost_usd} vs ${pso.baseline_cost_usd} running all 5).
        </div>
      </div>
    </div>
  );
};
