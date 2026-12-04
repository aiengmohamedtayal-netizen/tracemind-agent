import React, { useId, useState } from 'react';
import { BrainCircuit, ListFilter } from 'lucide-react';
import { AnalysisRun, EvaluatedEventRecord } from '../types/tracemind';
import { NavTabId } from './Header';
import { AnomaliesTableView } from './AnomaliesTableView';
import { PsoAgentView } from './PsoAgentView';

type InvestigationSection = 'events' | 'recommendation';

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
  const tabs: {
    id: InvestigationSection;
    label: string;
    description: string;
    icon: React.ElementType;
  }[] = [
    {
      id: 'events',
      label: 'Flagged Events',
      description:
        'Browse log rows, focus on unusual or Critical items, and click any row to see why it stood out.',
      icon: ListFilter,
    },
    {
      id: 'recommendation',
      label: 'Recommendation',
      description:
        'Follow safe, read-only next steps in plain English — with optional PSO optimization, BDI trace, and visual charts underneath.',
      icon: BrainCircuit,
    },
  ];

  return (
    <section className="space-y-6" aria-labelledby="investigate-title">
      <div className="border-b border-[#e8e6dc] pb-5">
        <p className="text-xs font-semibold text-[#d97757] font-mono tracking-wide uppercase">
          Investigate Results
        </p>
        <h1 id="investigate-title" className="mt-1 text-2xl font-bold tracking-tight text-[#141413]">
          See What Looked Unusual &amp; What to Check Next
        </h1>
        <p className="mt-1 max-w-3xl text-sm leading-relaxed text-[#5c5a54]">
          Inspect flagged log rows first, then switch to Recommendation for your plain-English action
          checklist and optional model evidence.
        </p>
      </div>

      <div
        role="tablist"
        aria-label="Investigation sections"
        className="flex flex-wrap gap-2 border-b border-[#e8e6dc] pb-3"
      >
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
              <Icon
                className={`w-4 h-4 ${selected ? 'text-[#d97757]' : 'text-[#5c5a54]'}`}
                aria-hidden="true"
              />
              {tab.label}
            </button>
          );
        })}
      </div>

      <p className="text-xs text-[#5c5a54]">
        {tabs.find((tab) => tab.id === section)?.description}
      </p>

      <div id={`${tabId}-panel`} role="tabpanel" aria-labelledby={`${tabId}-${section}`}>
        {section === 'events' && <AnomaliesTableView {...props} />}
        {section === 'recommendation' && <PsoAgentView {...props} />}
      </div>
    </section>
  );
};
