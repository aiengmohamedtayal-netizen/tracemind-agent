import React from 'react';
import { motion } from 'motion/react';
import { Plus, Radar } from 'lucide-react';

export type NavTabId =
  | 'overview'
  | 'analyze'
  | 'investigate'
  | 'history';

interface HeaderProps {
  activeTab: NavTabId;
  onSelectTab: (tab: NavTabId) => void;
  anomalyCount: number;
}

const NAV_ITEMS: { id: NavTabId; label: string }[] = [
  { id: 'overview', label: 'Overview' },
  { id: 'analyze', label: 'Analyze' },
  { id: 'investigate', label: 'Investigate' },
  { id: 'history', label: 'History' },
];

export const Header: React.FC<HeaderProps> = ({
  activeTab,
  onSelectTab,
  anomalyCount,
}) => {
  return (
    <header className="sticky top-0 z-40 flex flex-wrap md:flex-nowrap items-center justify-between gap-y-2.5 gap-x-4 md:gap-8 px-4 sm:px-6 py-3 bg-[#faf9f5]/92 backdrop-blur-md border-b border-[#e8e6dc] shadow-[0_2px_12px_rgba(20,20,19,0.04)]">
      {/* Zone 1: Wordmark with Radar icon */}
      <a
        href="#overview"
        onClick={(e) => {
          e.preventDefault();
          onSelectTab('overview');
        }}
        className="flex items-center gap-2.5 whitespace-nowrap shrink-0 group focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d97757]"
      >
        <span className="relative flex items-center justify-center w-8 h-8 rounded-lg bg-[#d97757]/12 border border-[#d97757]/35 group-hover:border-[#d97757] transition-colors">
          <Radar className="w-4 h-4 text-[#d97757]" />
          <span className="absolute -top-0.5 -right-0.5 w-2 h-2 rounded-full bg-[#788c5d] animate-pulse" />
        </span>
        <span className="font-heading text-lg font-bold tracking-tight text-[#141413] group-hover:text-[#d97757] transition-colors">
          Trace<span className="text-[#d97757]">Mind</span>
        </span>
      </a>

      {/* Zone 2: Navigation Links */}
      <nav
        aria-label="Primary Navigation"
        className="order-3 md:order-2 w-full md:w-auto flex flex-wrap md:flex-nowrap items-center gap-4 sm:gap-6 font-heading text-xs sm:text-sm font-medium text-[#5c5a54] pt-1.5 md:pt-0 border-t md:border-t-0 border-[#e8e6dc]"
      >
        {NAV_ITEMS.map((item) => {
          const isCurrent = activeTab === item.id;
          return (
            <a
              key={item.id}
              href={`#${item.id}`}
              aria-current={isCurrent ? 'page' : undefined}
              onClick={(e) => {
                e.preventDefault();
                onSelectTab(item.id);
              }}
              className={`relative py-1.5 whitespace-nowrap shrink-0 transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d97757] ${
                isCurrent
                  ? 'text-[#141413] font-semibold'
                  : 'text-[#5c5a54] hover:text-[#141413]'
              }`}
            >
              <span className="inline-flex items-center gap-1.5">
                <span>{item.label}</span>
                {item.id === 'investigate' && anomalyCount > 0 && (
                  <span
                    className="inline-flex items-center justify-center rounded-full bg-[#d97757]/15 px-1.5 py-0.5 font-mono text-[10px] font-bold text-[#a54e31]"
                    title={`${anomalyCount} unusual events found in active run`}
                  >
                    {anomalyCount}
                  </span>
                )}
              </span>
              {isCurrent && (
                <motion.span
                  layoutId="tracemind-nav-underline"
                  transition={{ type: 'spring', stiffness: 420, damping: 34 }}
                  className="absolute inset-x-0 -bottom-[1px] h-0.5 bg-[#d97757] rounded-full"
                />
              )}
            </a>
          );
        })}
      </nav>

      {/* Zone 3: Primary Action */}
      <div className="order-2 md:order-3 flex items-center gap-3 shrink-0">
        <a
          href="/"
          className="text-xs font-heading font-medium text-[#5c5a54] hover:text-[#141413] underline-offset-4 hover:underline transition-colors whitespace-nowrap px-1.5 py-1 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d97757]"
        >
          Home
        </a>
        <button
          type="button"
          onClick={() => onSelectTab('analyze')}
          className="tm-btn-primary px-3.5 sm:px-4 py-2 text-xs focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#d97757]"
        >
          <Plus className="w-3.5 h-3.5 stroke-[2.5]" aria-hidden="true" />
          New Log Analysis
        </button>
      </div>
    </header>
  );
};
