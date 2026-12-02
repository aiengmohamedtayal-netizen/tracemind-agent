import React, { lazy, Suspense, useId, useState } from 'react';
import { BarChart3, BrainCircuit, ListFilter } from 'lucide-react';
import { AnalysisRun, EvaluatedEventRecord } from '../types/tracemind';
import { NavTabId } from './Header';
import { AnomaliesTableView } from './AnomaliesTableView';
import { PsoAgentView } from './PsoAgentView';

const DashboardView = lazy(() =>
  import('./DashboardView').then((m) => ({ default: m.DashboardView }))
);

type InvestigationSection = 'events' | 'recommendation' | 'evidence';

interface InvestigateViewProps {
  run: AnalysisRun | null;
  isLoading: boolean;
  backendReachable: boolean;
  loadError: string | null;
  selectedEvent: EvaluatedEventRecord | null;
  onSelectEvent: (event: EvaluatedEventRecord | null) => void;
  onInspectEvent: (event: EvaluatedEventRecord) => void;
  onNavigate: (tab: NavTabId) => void;
  onRetry: () => void;
}

export const InvestigateView: React.FC<InvestigateViewProps> = (props) => {
  const [section, setSection] = useState<InvestigationSection>('events');
  const tabId = useId();
  const tabs: { id: InvestigationSection; label: string; description: string; icon: React.ElementType }[] = [
    { id: 'events', label: 'Events', description: 'Browse every log row, filter unusual ones, and click any row to see why it stood out.', icon: ListFilter },
    { id: 'recommendation', label: 'Recommendation', description: 'See the top read-only check picked by PSO and the plain-language report from the Agent.', icon: BrainCircuit },
    { id: 'evidence', label: 'Model evidence', description: 'Visual charts showing anomaly score spread, top unusual metrics, and PSO convergence.', icon: BarChart3 },
  ];

  return (
    <section className="space-y-6" aria-labelledby="investigate-title">
      <div className="border-b border-[#e8e6dc] pb-5">
        <p className="text-xs font-semibold text-[#d97757] font-mono tracking-wide uppercase">Investigation</p>
        <h1 id="investigate-title" className="mt-1 text-2xl font-bold tracking-tight text-[#141413]">Understand what looked unusual &amp; what to check first</h1>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-[#5c5a54]">Start with flagged log rows in Events, then review the suggested read-only check in Recommendation.</p>
      </div>
      <div role="tablist" aria-label="Investigation sections" className="flex flex-wrap gap-2 border-b border-[#e8e6dc] pb-3">
        {tabs.map((tab) => {
          const Icon = tab.icon;
          const selected = section === tab.id;
          return (
            <button
              key={tab.id}
              id={`${tabId}-${tab.id}`}
              role="tab"
              type="button"
              aria-selected={selected}
              aria-controls={`${tabId}-panel`}
              onClick={() => setSection(tab.id)}
              className={`inline-flex items-center gap-2 rounded-lg px-3.5 py-2 text-sm font-medium transition-all cursor-pointer ${
                selected
                  ? 'bg-[#141413] border border-[#141413] text-[#faf9f5] shadow-sm'
                  : 'bg-[#e8e6dc]/60 border border-[#e8e6dc] text-[#141413] hover:bg-[#e8e6dc] hover:border-[#b0aea5]'
              }`}
            >
              <Icon className={`w-4 h-4 ${selected ? 'text-[#d97757]' : 'text-[#5c5a54]'}`} aria-hidden="true" /> {tab.label}
            </button>
          );
        })}
      </div>
      <p className="text-xs text-[#5c5a54]">{tabs.find((tab) => tab.id === section)?.description}</p>
      <div id={`${tabId}-panel`} role="tabpanel" aria-labelledby={`${tabId}-${section}`}>
        {section === 'events' && <AnomaliesTableView {...props} />}
        {section === 'recommendation' && <PsoAgentView {...props} />}
        {section === 'evidence' && (
          <Suspense fallback={<div className="min-h-[40vh] animate-pulse rounded-2xl bg-[#e8e6dc]" aria-busy="true" aria-label="Loading model evidence" />}>
            <DashboardView {...props} />
          </Suspense>
        )}
      </div>
    </section>
  );
};
