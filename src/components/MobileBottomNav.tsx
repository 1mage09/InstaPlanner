import { BarChart3, CalendarDays, Download, Kanban, Sliders } from 'lucide-react';
import type { AppTab } from '../types';

interface MobileBottomNavProps {
  activeTab: AppTab;
  onSelectTab: (tab: AppTab) => void;
}

const ITEMS: Array<{ id: AppTab; label: string; Icon: typeof Sliders }> = [
  { id: 'setup', label: 'Setup', Icon: Sliders },
  { id: 'audit', label: 'Audit', Icon: BarChart3 },
  { id: 'calendar', label: 'Calendar', Icon: CalendarDays },
  { id: 'planner', label: 'Planner', Icon: Kanban },
  { id: 'export', label: 'Export', Icon: Download },
];

export function MobileBottomNav({ activeTab, onSelectTab }: MobileBottomNavProps) {
  return (
    <nav
      aria-label="Mobile bottom navigation"
      className="md:hidden fixed bottom-0 left-0 right-0 z-40 bg-white/95 dark:bg-[#1A1825]/95 backdrop-blur-md border-t border-[#E8E2F0] dark:border-[#2C283B]"
    >
      <div className="grid grid-cols-5 h-16 items-center">
        {ITEMS.map(({ id, label, Icon }) => {
          const isActive = activeTab === id;
          return (
            <button
              key={id}
              type="button"
              onClick={() => onSelectTab(id)}
              className={`min-h-[44px] flex flex-col items-center justify-center gap-1 transition-colors focus-visible:outline-none ${
                isActive
                  ? 'text-accent font-semibold'
                  : 'text-[#756E8C] dark:text-[#9E97B5] hover:text-[#1E1B2E] dark:hover:text-[#F2EFF9]'
              }`}
            >
              <Icon className="w-5 h-5" strokeWidth={isActive ? 2.25 : 1.75} aria-hidden="true" />
              <span className="text-[11px] leading-none tracking-tight whitespace-nowrap">{label}</span>
            </button>
          );
        })}
      </div>
    </nav>
  );
}
