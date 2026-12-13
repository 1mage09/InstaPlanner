import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ArrowDownUp,
  CalendarDays,
  ChevronDown,
  ChevronRight,
  Loader2,
  Plus,
  RefreshCw,
} from 'lucide-react';
import type { AuditResult, CalendarEntry, KanbanStatus, PostFormat, ProfileDetails } from '../types';
import { createDefaultChecklist, getPillarPalette } from '../utils/metrics';
import { EntryEditorModal } from './EntryEditorModal';
import { FormatIcon } from './FormatIcon';

interface CalendarViewProps {
  profile: ProfileDetails;
  audit: AuditResult | null;
  calendar: CalendarEntry[];
  calendarConfig: { startDate: string; daysCount: 7 | 14 | 30 };
  language: string;
  isGenerating: boolean;
  calendarError: string | null;
  onChangeConfig: (next: { startDate: string; daysCount: 7 | 14 | 30 }) => void;
  onGenerateCalendar: () => void;
  onUpdateCalendar: (next: CalendarEntry[]) => void;
  onGoToAudit: () => void;
}

type CalendarViewMode = 'month' | 'week' | 'table';
type SortField = 'date' | 'format' | 'pillar' | 'status';

function getMonthGridDays(year: number, monthIndex: number): Array<{ dateStr: string; dayNum: number; inMonth: boolean }> {
  const firstDay = new Date(year, monthIndex, 1);
  const startWeekday = firstDay.getDay(); // 0=Sun
  const daysInMonth = new Date(year, monthIndex + 1, 0).getDate();

  const cells: Array<{ dateStr: string; dayNum: number; inMonth: boolean }> = [];

  // Leading empty/prev-month cells
  const prevMonthDays = new Date(year, monthIndex, 0).getDate();
  for (let i = startWeekday - 1; i >= 0; i--) {
    const d = new Date(year, monthIndex - 1, prevMonthDays - i);
    cells.push({
      dateStr: toIsoDate(d),
      dayNum: d.getDate(),
      inMonth: false,
    });
  }

  for (let day = 1; day <= daysInMonth; day++) {
    const d = new Date(year, monthIndex, day);
    cells.push({
      dateStr: toIsoDate(d),
      dayNum: day,
      inMonth: true,
    });
  }

  // Trailing cells to complete final week
  while (cells.length % 7 !== 0) {
    const last = new Date(`${cells[cells.length - 1].dateStr}T12:00:00`);
    last.setDate(last.getDate() + 1);
    cells.push({
      dateStr: toIsoDate(last),
      dayNum: last.getDate(),
      inMonth: false,
    });
  }

  return cells;
}

function toIsoDate(d: Date): string {
  const y = d.getFullYear();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${y}-${m}-${day}`;
}

function getWeekNumberFromStart(dateStr: string, startStr: string): number {
  const d1 = new Date(`${startStr}T12:00:00`).getTime();
  const d2 = new Date(`${dateStr}T12:00:00`).getTime();
  if (Number.isNaN(d1) || Number.isNaN(d2)) return 1;
  const diffDays = Math.floor((d2 - d1) / (1000 * 60 * 60 * 24));
  return Math.max(1, Math.floor(diffDays / 7) + 1);
}

export function CalendarView({
  profile,
  audit,
  calendar,
  calendarConfig,
  language,
  isGenerating,
  calendarError,
  onChangeConfig,
  onGenerateCalendar,
  onUpdateCalendar,
  onGoToAudit,
}: CalendarViewProps) {
  const [viewMode, setViewMode] = useState<CalendarViewMode>('month');
  const [editingEntry, setEditingEntry] = useState<CalendarEntry | null>(null);
  const [expandedIds, setExpandedIds] = useState<string[]>([]);

  // Table filters & sort
  const [filterPillar, setFilterPillar] = useState<string>('all');
  const [filterFormat, setFilterFormat] = useState<'all' | PostFormat>('all');
  const [filterStatus, setFilterStatus] = useState<'all' | KanbanStatus>('all');
  const [sortField, setSortField] = useState<SortField>('date');
  const [sortAsc, setSortAsc] = useState<boolean>(true);

  const pillarNames = useMemo(
    () =>
      audit?.contentPillars?.map((p) => p.name) ||
      Array.from(new Set(calendar.map((c) => c.pillar).filter(Boolean))),
    [audit, calendar]
  );

  // Determine months covered by calendar (or startDate)
  const monthsToRender = useMemo(() => {
    const dates = calendar.length > 0 ? calendar.map((c) => c.date).sort() : [calendarConfig.startDate];
    const seen = new Set<string>();
    const list: Array<{ year: number; monthIndex: number; label: string }> = [];
    for (const ds of dates) {
      const d = new Date(`${ds}T12:00:00`);
      if (Number.isNaN(d.getTime())) continue;
      const key = `${d.getFullYear()}-${d.getMonth()}`;
      if (!seen.has(key)) {
        seen.add(key);
        list.push({
          year: d.getFullYear(),
          monthIndex: d.getMonth(),
          label: d.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
        });
      }
    }
    if (list.length === 0) {
      const now = new Date();
      list.push({
        year: now.getFullYear(),
        monthIndex: now.getMonth(),
        label: now.toLocaleDateString('en-US', { month: 'long', year: 'numeric' }),
      });
    }
    return list;
  }, [calendar, calendarConfig.startDate]);

  const entriesByDate = useMemo(() => {
    const map = new Map<string, CalendarEntry[]>();
    for (const entry of calendar) {
      const arr = map.get(entry.date) || [];
      arr.push(entry);
      map.set(entry.date, arr);
    }
    return map;
  }, [calendar]);

  const weekGroups = useMemo(() => {
    const sorted = [...calendar].sort((a, b) => a.date.localeCompare(b.date));
    const anchor = sorted[0]?.date || calendarConfig.startDate;
    const map = new Map<number, CalendarEntry[]>();
    for (const item of sorted) {
      const wk = getWeekNumberFromStart(item.date, anchor);
      const arr = map.get(wk) || [];
      arr.push(item);
      map.set(wk, arr);
    }
    return Array.from(map.entries()).sort((a, b) => a[0] - b[0]);
  }, [calendar, calendarConfig.startDate]);

  const filteredSortedTable = useMemo(() => {
    return calendar
      .filter((item) => {
        if (filterPillar !== 'all' && item.pillar !== filterPillar) return false;
        if (filterFormat !== 'all' && item.format !== filterFormat) return false;
        if (filterStatus !== 'all' && item.status !== filterStatus) return false;
        return true;
      })
      .sort((a, b) => {
        const cmp = String(a[sortField]).localeCompare(String(b[sortField]));
        return sortAsc ? cmp : -cmp;
      });
  }, [calendar, filterPillar, filterFormat, filterStatus, sortField, sortAsc]);

  const toggleSort = (field: SortField) => {
    if (sortField === field) {
      setSortAsc(!sortAsc);
    } else {
      setSortField(field);
      setSortAsc(true);
    }
  };

  const handleSaveEntry = (updated: CalendarEntry) => {
    onUpdateCalendar(calendar.map((c) => (c.id === updated.id ? updated : c)));
  };

  const handleDuplicateEntry = (source: CalendarEntry) => {
    const copy: CalendarEntry = {
      ...source,
      id: `cal-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      workingTitle: `${source.workingTitle} (Copy)`,
      hashtags: [...source.hashtags],
      checklist: createDefaultChecklist(),
      status: 'Ideas',
    };
    onUpdateCalendar([...calendar, copy]);
  };

  const handleDeleteEntry = (id: string) => {
    onUpdateCalendar(calendar.filter((c) => c.id !== id));
  };

  const handleAddManualEntry = () => {
    const d = new Date(`${calendarConfig.startDate}T12:00:00`);
    const dayOfWeek = Number.isNaN(d.getTime())
      ? 'Monday'
      : d.toLocaleDateString('en-US', { weekday: 'long' });
    const created: CalendarEntry = {
      id: `cal-manual-${Date.now()}`,
      date: calendarConfig.startDate,
      dayOfWeek,
      timeSlot: '10:00 AM',
      format: 'Reel',
      pillar: pillarNames[0] || 'Core Brand',
      workingTitle: 'New Content Idea',
      hook: '',
      captionDraft: '',
      hashtags: audit?.hashtagStrategy?.nicheTags?.slice(0, 6) || [],
      cta: 'Save this for later',
      visualBrief: '',
      status: 'Ideas',
      checklist: createDefaultChecklist(),
      notes: '',
    };
    onUpdateCalendar([...calendar, created]);
    setEditingEntry(created);
  };

  const toggleExpand = (id: string) => {
    setExpandedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  return (
    <div className="space-y-6">
      {/* Generator & View Bar */}
      <section className="bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
              Content Calendar
            </h1>
            <p className="text-sm text-slate-500 dark:text-slate-400 mt-0.5">
              Generated from your audit pillars, format mix, and posting cadence. Click any post to edit or regenerate.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <div>
              <label htmlFor="cal-start" className="sr-only">
                Start Date
              </label>
              <input
                id="cal-start"
                type="date"
                value={calendarConfig.startDate}
                onChange={(e) => onChangeConfig({ ...calendarConfig, startDate: e.target.value })}
                className="min-h-[42px] px-3 py-1.5 rounded-xl border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs text-slate-900 dark:text-slate-100"
              />
            </div>

            <div className="flex items-center p-1 bg-[#F3EFFA] dark:bg-[#14121E] rounded-xl">
              {([7, 14, 30] as const).map((len) => (
                <button
                  key={len}
                  type="button"
                  onClick={() => onChangeConfig({ ...calendarConfig, daysCount: len })}
                  className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium tabular-nums transition-colors ${
                    calendarConfig.daysCount === len
                      ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                      : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                  }`}
                >
                  {len} days
                </button>
              ))}
            </div>

            <button
              type="button"
              onClick={onGenerateCalendar}
              disabled={isGenerating || !audit}
              className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-accent text-xs sm:text-sm font-semibold disabled:opacity-50 transition-colors whitespace-nowrap"
            >
              {isGenerating ? (
                <>
                  <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                  <span>Generating…</span>
                </>
              ) : (
                <>
                  <RefreshCw className="w-4 h-4" aria-hidden="true" />
                  <span>{calendar.length > 0 ? 'Regenerate Calendar' : 'Generate Calendar'}</span>
                </>
              )}
            </button>

            <button
              type="button"
              onClick={handleAddManualEntry}
              className="min-h-[42px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 whitespace-nowrap"
            >
              <Plus className="w-4 h-4" aria-hidden="true" />
              <span>Add Entry</span>
            </button>
          </div>
        </div>

        {/* View Switcher + Pillar Legend */}
        <div className="pt-4 border-t border-[#E8E2F0] dark:border-[#2C283B] flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-1 p-1 bg-[#F3EFFA] dark:bg-[#14121E] rounded-xl self-start">
            {(
              [
                { id: 'month', label: 'Month Grid' },
                { id: 'week', label: 'Week List' },
                { id: 'table', label: 'Table' },
              ] as const
            ).map((v) => (
              <button
                key={v.id}
                type="button"
                onClick={() => setViewMode(v.id)}
                className={`min-h-[34px] px-3.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap ${
                  viewMode === v.id
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {v.label}
              </button>
            ))}
          </div>

          {pillarNames.length > 0 && (
            <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5 text-xs text-slate-600 dark:text-slate-400">
              {pillarNames.map((pName) => {
                const pal = getPillarPalette(pName, pillarNames);
                return (
                  <span key={pName} className="inline-flex items-center gap-1.5">
                    <span className={`w-2 h-2 rounded-full ${pal.dot}`} aria-hidden="true" />
                    <span>{pName}</span>
                  </span>
                );
              })}
            </div>
          )}
        </div>
      </section>

      {calendarError && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FDF0F4] dark:bg-[#2E1A22] border border-[#F6CED9] dark:border-[#4D2A37] rounded-xl px-4 py-3 text-sm text-[#9E2A4B] dark:text-[#F8B4C6]">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{calendarError}</span>
          </div>
          <button
            type="button"
            onClick={onGenerateCalendar}
            className="px-3 py-1.5 rounded-lg bg-[#F7C1CF] text-[#2E1620] text-xs font-semibold"
          >
            Retry
          </button>
        </div>
      )}

      {/* Need Audit Prompt or Empty State */}
      {!audit && calendar.length === 0 && (
        <div className="bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-8 text-center max-w-xl mx-auto space-y-4">
          <CalendarDays className="w-8 h-8 text-accent mx-auto" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-[#1E1B2E] dark:text-[#F2EFF9]">
            Run an Account Audit First
          </h2>
          <p className="text-sm text-[#5C5670] dark:text-[#ACA6C2]">
            Your calendar is built from the audit’s content pillars, recommended format mix, and hashtag pools. Run
            your audit first, or click “Add Entry” above to start manually.
          </p>
          <button
            type="button"
            onClick={onGoToAudit}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-accent text-sm font-semibold"
          >
            Go to Audit
          </button>
        </div>
      )}

      {audit && calendar.length === 0 && !isGenerating && (
        <div className="bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-8 text-center max-w-xl mx-auto space-y-4">
          <h2 className="font-display text-lg font-semibold text-[#1E1B2E] dark:text-[#F2EFF9]">
            Ready to Generate Your {calendarConfig.daysCount}-Day Calendar
          </h2>
          <p className="text-sm text-[#5C5670] dark:text-[#ACA6C2]">
            Gemini will schedule posts across your {audit.contentPillars.length} content pillars starting{' '}
            <span className="font-mono">{calendarConfig.startDate}</span>.
          </p>
          <button
            type="button"
            onClick={onGenerateCalendar}
            className="min-h-[44px] px-5 py-2.5 rounded-xl bg-accent text-sm font-semibold"
          >
            Generate {calendarConfig.daysCount}-Day Calendar
          </button>
        </div>
      )}

      {/* VIEW 1: MONTH GRID */}
      {calendar.length > 0 && viewMode === 'month' && (
        <div className="space-y-6">
          {monthsToRender.map((m) => {
            const cells = getMonthGridDays(m.year, m.monthIndex);
            return (
              <section
                key={`${m.year}-${m.monthIndex}`}
                className="bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl overflow-hidden"
              >
                <div className="px-5 py-3.5 border-b border-[#E8E2F0] dark:border-[#2C283B] flex items-center justify-between">
                  <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">{m.label}</h2>
                  <span className="text-xs text-slate-500 dark:text-slate-400">Click any item to edit</span>
                </div>

                {/* Desktop 7-col calendar */}
                <div className="hidden md:block">
                  <div className="grid grid-cols-7 border-b border-[#E8E2F0] dark:border-[#2C283B] bg-slate-50 dark:bg-slate-800/50 text-[11px] font-medium text-slate-500 dark:text-slate-400">
                    {['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'].map((d) => (
                      <div key={d} className="px-3 py-2 text-center">
                        {d}
                      </div>
                    ))}
                  </div>
                  <div className="grid grid-cols-7 divide-x divide-y divide-slate-200 dark:divide-slate-800">
                    {cells.map((cell) => {
                      const items = entriesByDate.get(cell.dateStr) || [];
                      return (
                        <div
                          key={cell.dateStr}
                          className={`min-h-[118px] p-2 space-y-1.5 ${
                            cell.inMonth
                              ? 'bg-white dark:bg-slate-900'
                              : 'bg-slate-50/70 dark:bg-slate-950/60 text-slate-400'
                          }`}
                        >
                          <div className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                            {cell.dayNum}
                          </div>
                          {items.map((item) => {
                            const pal = getPillarPalette(item.pillar, pillarNames);
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => setEditingEntry(item)}
                                className={`w-full text-left p-2 rounded-lg border transition-opacity hover:opacity-90 space-y-1 ${pal.surface}`}
                              >
                                <div className="flex items-center justify-between gap-1 text-[11px]">
                                  <span className={`inline-flex items-center gap-1 font-medium ${pal.text}`}>
                                    <FormatIcon format={item.format} className="w-3 h-3 shrink-0" />
                                    <span>{item.format}</span>
                                  </span>
                                  <span className="font-mono text-[10px] text-slate-500 dark:text-slate-400">
                                    {item.timeSlot}
                                  </span>
                                </div>
                                <div className="text-xs font-medium text-slate-900 dark:text-slate-100 line-clamp-2 leading-snug">
                                  {item.workingTitle}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                  </div>
                </div>

                {/* Mobile compact chronological list within month */}
                <div className="md:hidden divide-y divide-slate-200 dark:divide-slate-800">
                  {cells
                    .filter((c) => c.inMonth && (entriesByDate.get(c.dateStr)?.length || 0) > 0)
                    .map((cell) => {
                      const items = entriesByDate.get(cell.dateStr) || [];
                      return (
                        <div key={cell.dateStr} className="p-4 space-y-2.5">
                          <div className="font-mono text-xs font-semibold text-slate-500 dark:text-slate-400">
                            {cell.dateStr}
                          </div>
                          {items.map((item) => {
                            const pal = getPillarPalette(item.pillar, pillarNames);
                            return (
                              <button
                                key={item.id}
                                type="button"
                                onClick={() => setEditingEntry(item)}
                                className={`w-full text-left p-3 rounded-xl border space-y-1 ${pal.surface}`}
                              >
                                <div className="flex items-center justify-between text-xs">
                                  <span className={`inline-flex items-center gap-1.5 font-medium ${pal.text}`}>
                                    <FormatIcon format={item.format} className="w-3.5 h-3.5" />
                                    <span>{item.format}</span>
                                    <span aria-hidden="true">·</span>
                                    <span>{item.pillar}</span>
                                  </span>
                                  <span className="font-mono text-[11px] text-slate-500 dark:text-slate-400">
                                    {item.timeSlot}
                                  </span>
                                </div>
                                <div className="text-sm font-semibold text-slate-900 dark:text-slate-100">
                                  {item.workingTitle}
                                </div>
                              </button>
                            );
                          })}
                        </div>
                      );
                    })}
                </div>
              </section>
            );
          })}
        </div>
      )}

      {/* VIEW 2: WEEK LIST WITH EXPANDABLE CARDS */}
      {calendar.length > 0 && viewMode === 'week' && (
        <div className="space-y-6">
          {weekGroups.map(([weekNum, items]) => (
            <section
              key={weekNum}
              className="bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl overflow-hidden"
            >
              <div className="px-5 py-3.5 border-b border-[#E8E2F0] dark:border-[#2C283B] flex items-center justify-between bg-slate-50 dark:bg-slate-800/40">
                <h2 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                  Week {weekNum}
                </h2>
                <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                  {items.length} post{items.length === 1 ? '' : 's'}
                </span>
              </div>

              <div className="divide-y divide-slate-200 dark:divide-slate-800">
                {items.map((item) => {
                  const isOpen = expandedIds.includes(item.id);
                  const pal = getPillarPalette(item.pillar, pillarNames);
                  return (
                    <div key={item.id} className="p-4 sm:p-5 space-y-3">
                      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                        <button
                          type="button"
                          onClick={() => toggleExpand(item.id)}
                          className="flex items-start gap-3 text-left flex-1 min-w-0"
                        >
                          <span className="mt-0.5 text-slate-400 shrink-0">
                            {isOpen ? <ChevronDown className="w-4 h-4" /> : <ChevronRight className="w-4 h-4" />}
                          </span>
                          <div className="space-y-1 min-w-0">
                            <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                              <span className="font-mono tabular-nums">
                                {item.date} ({item.dayOfWeek})
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="font-mono">{item.timeSlot}</span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1 text-slate-700 dark:text-slate-300 font-medium">
                                <FormatIcon format={item.format} className="w-3.5 h-3.5" />
                                <span>{item.format}</span>
                              </span>
                              <span aria-hidden="true">·</span>
                              <span className="inline-flex items-center gap-1.5">
                                <span className={`w-2 h-2 rounded-full ${pal.dot}`} />
                                <span>{item.pillar}</span>
                              </span>
                              <span aria-hidden="true">·</span>
                              <span>{item.status}</span>
                            </div>
                            <div className="text-sm sm:text-base font-semibold text-slate-900 dark:text-slate-100">
                              {item.workingTitle}
                            </div>
                          </div>
                        </button>

                        <button
                          type="button"
                          onClick={() => setEditingEntry(item)}
                          className="self-start sm:self-center min-h-[38px] px-3.5 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 shrink-0"
                        >
                          Edit / Regenerate
                        </button>
                      </div>

                      {isOpen && (
                        <div className="pl-7 pt-2 space-y-2.5 text-xs sm:text-sm border-t border-slate-100 dark:border-slate-800">
                          <div>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">Hook: </span>
                            <span className="text-slate-700 dark:text-slate-300">{item.hook}</span>
                          </div>
                          <div>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">
                              Caption ({item.captionDraft.length} chars):{' '}
                            </span>
                            <span className="text-slate-700 dark:text-slate-300">{item.captionDraft}</span>
                          </div>
                          <div>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">CTA: </span>
                            <span className="text-slate-700 dark:text-slate-300">{item.cta}</span>
                          </div>
                          <div>
                            <span className="font-semibold text-slate-800 dark:text-slate-200">Visual Brief: </span>
                            <span className="text-slate-600 dark:text-slate-400">{item.visualBrief}</span>
                          </div>
                          <div className="font-mono text-xs text-slate-500 dark:text-slate-400">
                            {item.hashtags.join(' ')}
                          </div>
                        </div>
                      )}
                    </div>
                  );
                })}
              </div>
            </section>
          ))}
        </div>
      )}

      {/* VIEW 3: FILTERABLE & SORTABLE TABLE */}
      {calendar.length > 0 && viewMode === 'table' && (
        <section className="bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl overflow-hidden">
          <div className="p-4 sm:p-5 border-b border-[#E8E2F0] dark:border-[#2C283B] flex flex-wrap items-center gap-3">
            <select
              value={filterPillar}
              onChange={(e) => setFilterPillar(e.target.value)}
              aria-label="Filter by pillar"
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              <option value="all">All Pillars</option>
              {pillarNames.map((p) => (
                <option key={p} value={p}>
                  {p}
                </option>
              ))}
            </select>

            <select
              value={filterFormat}
              onChange={(e) => setFilterFormat(e.target.value as 'all' | PostFormat)}
              aria-label="Filter by format"
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              <option value="all">All Formats</option>
              {(['Reel', 'Carousel', 'Image', 'Story'] as PostFormat[]).map((f) => (
                <option key={f} value={f}>
                  {f}
                </option>
              ))}
            </select>

            <select
              value={filterStatus}
              onChange={(e) => setFilterStatus(e.target.value as 'all' | KanbanStatus)}
              aria-label="Filter by status"
              className="min-h-[38px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
            >
              <option value="all">All Statuses</option>
              {(['Ideas', 'In Production', 'Ready for Review', 'Approved', 'Scheduled', 'Published'] as KanbanStatus[]).map(
                (s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                )
              )}
            </select>

            <span className="ml-auto font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {filteredSortedTable.length} entries
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="w-full text-left border-collapse min-w-[820px]">
              <thead>
                <tr className="bg-slate-50 dark:bg-slate-800/60 border-b border-[#E8E2F0] dark:border-[#2C283B] text-[11px] font-medium text-slate-600 dark:text-slate-400">
                  <th className="py-2.5 px-4">
                    <button
                      type="button"
                      onClick={() => toggleSort('date')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                    >
                      <span>Date</span>
                      <ArrowDownUp className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('format')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                    >
                      <span>Format</span>
                      <ArrowDownUp className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('pillar')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                    >
                      <span>Pillar</span>
                      <ArrowDownUp className="w-3 h-3" />
                    </button>
                  </th>
                  <th className="py-2.5 px-3">Working Title &amp; Hook</th>
                  <th className="py-2.5 px-3">
                    <button
                      type="button"
                      onClick={() => toggleSort('status')}
                      className="inline-flex items-center gap-1 hover:text-slate-900 dark:hover:text-slate-100"
                    >
                      <span>Status</span>
                      <ArrowDownUp className="w-3 h-3" />
                    </button>
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-200 dark:divide-slate-800 text-xs">
                {filteredSortedTable.map((item) => {
                  const pal = getPillarPalette(item.pillar, pillarNames);
                  return (
                    <tr
                      key={item.id}
                      onClick={() => setEditingEntry(item)}
                      className="cursor-pointer hover:bg-slate-50 dark:hover:bg-slate-800/40 transition-colors"
                    >
                      <td className="py-3 px-4 font-mono tabular-nums whitespace-nowrap text-slate-700 dark:text-slate-300">
                        {item.date} · {item.timeSlot}
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 font-medium text-slate-800 dark:text-slate-200">
                          <FormatIcon format={item.format} className="w-3.5 h-3.5" />
                          <span>{item.format}</span>
                        </span>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap">
                        <span className="inline-flex items-center gap-1.5 text-slate-700 dark:text-slate-300">
                          <span className={`w-2 h-2 rounded-full ${pal.dot}`} />
                          <span>{item.pillar}</span>
                        </span>
                      </td>
                      <td className="py-3 px-3 max-w-md">
                        <div className="font-medium text-slate-900 dark:text-slate-100 truncate">
                          {item.workingTitle}
                        </div>
                        <div className="text-slate-500 dark:text-slate-400 truncate">{item.hook}</div>
                      </td>
                      <td className="py-3 px-3 whitespace-nowrap font-medium text-slate-700 dark:text-slate-300">
                        {item.status}
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        </section>
      )}

      {editingEntry && (
        <EntryEditorModal
          entry={editingEntry}
          profile={profile}
          audit={audit}
          language={language}
          onClose={() => setEditingEntry(null)}
          onSave={handleSaveEntry}
          onDuplicate={handleDuplicateEntry}
          onDelete={handleDeleteEntry}
        />
      )}
    </div>
  );
}
