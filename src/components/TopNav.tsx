import { SlidersHorizontal } from 'lucide-react';
import type { AppTab } from '../types';

interface TopNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
  onOpenSettings: () => void;
}

const NAV_ITEMS: Array<{ id: AppTab; label: string }> = [
  { id: 'setup', label: 'Setup' },
  { id: 'audit', label: 'Audit' },
  { id: 'calendar', label: 'Calendar' },
  { id: 'planner', label: 'Planner' },
  { id: 'export', label: 'Export' },
];

export function TopNav({ activeTab, onSelectTab, onOpenSettings }: TopNavProps) {
  return (
    <header className="md:sticky md:top-0 z-30 bg-white/90 dark:bg-[#1A1825]/90 backdrop-blur-md border-b border-[#E8E2F0] dark:border-[#2C283B]">
      <div className="max-w-7xl mx-auto px-4 sm:px-6 h-14 md:h-16 flex items-center justify-between gap-8">
        {/* Zone 1: Single-line Brand Title */}
        <button
          type="button"
          onClick={() => onSelectTab('setup')}
          className="font-display text-base sm:text-lg font-bold tracking-tight text-[#1E1B2E] dark:text-[#F2EFF9] whitespace-nowrap shrink-0 text-left focus-visible:outline-none ring-accent rounded-md"
        >
          Instagram Audit &amp; Content Planner
        </button>

        {/* Zone 2: 5 clean single-line text nav links (desktop) */}
        <nav className="hidden md:flex items-center gap-7" aria-label="Primary navigation">
          {NAV_ITEMS.map((item) => {
            const isActive = activeTab === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() => onSelectTab(item.id)}
                className={`relative py-2 text-sm font-medium transition-colors whitespace-nowrap shrink-0 focus-visible:outline-none ring-accent rounded-sm ${
                  isActive
                    ? 'text-[#1E1B2E] dark:text-[#F2EFF9]'
                    : 'text-[#6E6885] dark:text-[#9E97B5] hover:text-[#1E1B2E] dark:hover:text-[#F2EFF9]'
                }`}
              >
                {item.label}
                {isActive && (
                  <span
                    className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full"
                    style={{ backgroundColor: 'var(--accent-text)' }}
                    aria-hidden="true"
                  />
                )}
              </button>
            );
          })}
        </nav>

        {/* Zone 3: Single primary action button */}
        <div className="shrink-0">
          <button
            type="button"
            onClick={onOpenSettings}
            className="inline-flex items-center gap-2 px-3.5 py-2 min-h-[40px] text-xs sm:text-sm font-medium rounded-xl border border-[#E2DAEE] dark:border-[#342F49] bg-[#FAF8FC] dark:bg-[#221F32] text-[#1E1B2E] dark:text-[#F2EFF9] hover:bg-[#F2ECF9] dark:hover:bg-[#2C283E] transition-colors whitespace-nowrap shrink-0 ring-accent"
          >
            <SlidersHorizontal className="w-4 h-4" aria-hidden="true" />
            <span>Settings</span>
          </button>
        </div>
      </div>
    </header>
  );
}
