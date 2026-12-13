import { useMemo, useState } from 'react';
import { Calendar, CheckSquare, ChevronDown, ChevronRight, GripVertical, SquarePen } from 'lucide-react';
import type { AuditResult, CalendarEntry, EntryChecklist, KanbanStatus, ProfileDetails } from '../types';
import { CHECKLIST_LABELS, createDefaultChecklist, getPillarPalette } from '../utils/metrics';
import { EntryEditorModal } from './EntryEditorModal';
import { FormatIcon } from './FormatIcon';

interface PlannerViewProps {
  profile: ProfileDetails;
  audit: AuditResult | null;
  calendar: CalendarEntry[];
  language: string;
  onUpdateCalendar: (next: CalendarEntry[]) => void;
  onGoToCalendar: () => void;
}

const KANBAN_COLUMNS: KanbanStatus[] = [
  'Ideas',
  'In Production',
  'Ready for Review',
  'Approved',
  'Scheduled',
  'Published',
];

function isDueThisWeek(dateStr: string): boolean {
  if (!dateStr) return false;
  const target = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(target.getTime())) return false;
  const now = new Date();
  const startOfToday = new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime();
  const endOfWeek = startOfToday + 7 * 24 * 60 * 60 * 1000;
  const t = target.getTime();
  return t >= startOfToday && t <= endOfWeek;
}

export function PlannerView({
  profile,
  audit,
  calendar,
  language,
  onUpdateCalendar,
  onGoToCalendar,
}: PlannerViewProps) {
  const [draggedId, setDraggedId] = useState<string | null>(null);
  const [dragOverCol, setDragOverCol] = useState<KanbanStatus | null>(null);
  const [expandedCards, setExpandedCards] = useState<string[]>([]);
  const [editingEntry, setEditingEntry] = useState<CalendarEntry | null>(null);

  const pillarNames = useMemo(
    () =>
      audit?.contentPillars?.map((p) => p.name) ||
      Array.from(new Set(calendar.map((c) => c.pillar).filter(Boolean))),
    [audit, calendar]
  );

  const summary = useMemo(() => {
    const counts: Record<KanbanStatus, number> = {
      Ideas: 0,
      'In Production': 0,
      'Ready for Review': 0,
      Approved: 0,
      Scheduled: 0,
      Published: 0,
    };
    let dueThisWeek = 0;

    for (const entry of calendar) {
      counts[entry.status] = (counts[entry.status] ?? 0) + 1;
      if (isDueThisWeek(entry.date) && entry.status !== 'Published') {
        dueThisWeek++;
      }
    }

    return { counts, dueThisWeek };
  }, [calendar]);

  const moveEntryToStatus = (id: string, nextStatus: KanbanStatus) => {
    onUpdateCalendar(calendar.map((c) => (c.id === id ? { ...c, status: nextStatus } : c)));
  };

  const toggleChecklistItem = (id: string, key: keyof EntryChecklist) => {
    onUpdateCalendar(
      calendar.map((c) =>
        c.id === id
          ? {
              ...c,
              checklist: {
                ...c.checklist,
                [key]: !c.checklist[key],
              },
            }
          : c
      )
    );
  };

  const updateNotes = (id: string, notes: string) => {
    onUpdateCalendar(calendar.map((c) => (c.id === id ? { ...c, notes } : c)));
  };

  const toggleExpand = (id: string) => {
    setExpandedCards((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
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

  return (
    <div className="space-y-6">
      {/* Header & Summary Bar */}
      <section className="bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-5 sm:p-6 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h1 className="font-display text-2xl font-bold tracking-tight text-[#1E1B2E] dark:text-[#F2EFF9]">
              Production Planner
            </h1>
            <p className="text-sm text-[#6E6885] dark:text-[#9E97B5] mt-0.5">
              Drag cards across workflow stages, track pre-publish checklists, and keep production notes.
            </p>
          </div>
          <div className="text-sm text-[#4B465C] dark:text-[#CBC5DF] shrink-0">
            Due this week:{' '}
            <span className="font-mono font-bold tabular-nums text-accent">{summary.dueThisWeek}</span>
          </div>
        </div>

        {/* Counts per status */}
        <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-3 pt-4 border-t border-[#E8E2F0] dark:border-[#2C283B]">
          {KANBAN_COLUMNS.map((col) => (
            <div
              key={col}
              className="px-3.5 py-2.5 rounded-xl bg-[#F6F3FB] dark:bg-[#221F32] border border-[#E8E2F0] dark:border-[#2C283B] flex items-baseline justify-between gap-2"
            >
              <span className="text-xs font-medium text-[#5C5670] dark:text-[#B4AEC9] truncate">{col}</span>
              <span className="font-mono text-base font-bold tabular-nums text-[#1E1B2E] dark:text-[#F2EFF9]">
                {summary.counts[col]}
              </span>
            </div>
          ))}
        </div>
      </section>

      {calendar.length === 0 ? (
        <div className="bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-8 text-center max-w-xl mx-auto space-y-4">
          <Calendar className="w-8 h-8 text-accent mx-auto" aria-hidden="true" />
          <h2 className="font-display text-lg font-semibold text-[#1E1B2E] dark:text-[#F2EFF9]">
            No Calendar Cards Yet
          </h2>
          <p className="text-sm text-[#5C5670] dark:text-[#ACA6C2]">
            Generate or add posts in the Calendar tab first—every calendar entry appears here as a trackable
            production card.
          </p>
          <button
            type="button"
            onClick={onGoToCalendar}
            className="min-h-[42px] px-5 py-2 rounded-xl bg-accent text-sm font-semibold"
          >
            Open Content Calendar
          </button>
        </div>
      ) : (
        /* Horizontal Kanban Board */
        <div className="overflow-x-auto pb-4">
          <div className="grid grid-cols-1 md:grid-cols-3 xl:grid-cols-6 gap-4 min-w-[320px] xl:min-w-[1180px]">
            {KANBAN_COLUMNS.map((col) => {
              const colCards = calendar
                .filter((c) => c.status === col)
                .sort((a, b) => a.date.localeCompare(b.date));
              const isDropTarget = dragOverCol === col;

              return (
                <section
                  key={col}
                  onDragOver={(e) => {
                    e.preventDefault();
                    if (dragOverCol !== col) setDragOverCol(col);
                  }}
                  onDragLeave={() => {
                    if (dragOverCol === col) setDragOverCol(null);
                  }}
                  onDrop={(e) => {
                    e.preventDefault();
                    const id = e.dataTransfer.getData('text/plain') || draggedId;
                    if (id) moveEntryToStatus(id, col);
                    setDraggedId(null);
                    setDragOverCol(null);
                  }}
                  className={`flex flex-col rounded-2xl border transition-colors min-h-[340px] ${
                    isDropTarget
                      ? 'border-accent bg-accent-soft'
                      : 'border-[#E8E2F0] dark:border-[#2C283B] bg-[#F5F1FA] dark:bg-[#161420]'
                  }`}
                >
                  <div className="px-3.5 py-3 border-b border-[#E8E2F0] dark:border-[#2C283B] flex items-center justify-between gap-2">
                    <h2 className="font-display text-xs font-semibold text-slate-900 dark:text-slate-100 truncate">
                      {col}
                    </h2>
                    <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
                      {colCards.length}
                    </span>
                  </div>

                  <div className="p-2.5 space-y-2.5 flex-1">
                    {colCards.map((card) => {
                      const pal = getPillarPalette(card.pillar, pillarNames);
                      const doneCount = CHECKLIST_LABELS.filter((i) => card.checklist[i.key]).length;
                      const isExpanded = expandedCards.includes(card.id);

                      return (
                        <article
                          key={card.id}
                          draggable
                          onDragStart={(e) => {
                            setDraggedId(card.id);
                            e.dataTransfer.setData('text/plain', card.id);
                          }}
                          onDragEnd={() => {
                            setDraggedId(null);
                            setDragOverCol(null);
                          }}
                          className="bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-xl p-3 space-y-2.5 shadow-2xs"
                        >
                          {/* Header row */}
                          <div className="flex items-start justify-between gap-2">
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-500 dark:text-slate-400 font-mono tabular-nums">
                              <GripVertical
                                className="w-3.5 h-3.5 text-slate-400 cursor-grab shrink-0 hidden sm:block"
                                aria-hidden="true"
                              />
                              <span>{card.date}</span>
                            </div>
                            <button
                              type="button"
                              onClick={() => setEditingEntry(card)}
                              aria-label={`Edit ${card.workingTitle}`}
                              className="p-1 rounded-md text-slate-400 hover:text-slate-800 dark:hover:text-slate-100 hover:bg-slate-100 dark:hover:bg-slate-800"
                            >
                              <SquarePen className="w-3.5 h-3.5" />
                            </button>
                          </div>

                          <div className="space-y-1">
                            <div className="flex items-center gap-1.5 text-[11px] text-slate-600 dark:text-slate-400">
                              <FormatIcon format={card.format} className="w-3.5 h-3.5 shrink-0" />
                              <span>{card.format}</span>
                              <span aria-hidden="true">·</span>
                              <span className={`w-1.5 h-1.5 rounded-full shrink-0 ${pal.dot}`} />
                              <span className="truncate">{card.pillar}</span>
                            </div>
                            <h3 className="text-xs font-semibold text-slate-900 dark:text-slate-100 leading-snug">
                              {card.workingTitle}
                            </h3>
                          </div>

                          {/* Checklist & Notes Toggle */}
                          <div className="pt-1 border-t border-slate-100 dark:border-slate-800 flex items-center justify-between gap-2">
                            <button
                              type="button"
                              onClick={() => toggleExpand(card.id)}
                              className="inline-flex items-center gap-1.5 text-[11px] font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                            >
                              {isExpanded ? (
                                <ChevronDown className="w-3.5 h-3.5" />
                              ) : (
                                <ChevronRight className="w-3.5 h-3.5" />
                              )}
                              <CheckSquare className="w-3 h-3" />
                              <span className="font-mono tabular-nums">{doneCount}/6</span>
                              <span>Checklist &amp; notes</span>
                            </button>
                          </div>

                          {isExpanded && (
                            <div className="space-y-2.5 pt-1">
                              <div className="space-y-1">
                                {CHECKLIST_LABELS.map(({ key, label }) => (
                                  <label
                                    key={key}
                                    className="flex items-center gap-2 text-[11px] text-slate-700 dark:text-slate-300 cursor-pointer"
                                  >
                                    <input
                                      type="checkbox"
                                      checked={Boolean(card.checklist[key])}
                                      onChange={() => toggleChecklistItem(card.id, key)}
                                      className="w-3.5 h-3.5 rounded border-slate-300 dark:border-slate-600 accent-indigo-600"
                                    />
                                    <span className={card.checklist[key] ? 'line-through text-slate-400' : ''}>
                                      {label}
                                    </span>
                                  </label>
                                ))}
                              </div>

                              <div>
                                <label className="block text-[10px] font-medium text-slate-500 dark:text-slate-400 mb-1">
                                  Production Notes
                                </label>
                                <textarea
                                  rows={2}
                                  value={card.notes}
                                  onChange={(e) => updateNotes(card.id, e.target.value)}
                                  placeholder="Location, props, audio link..."
                                  className="w-full px-2 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-950 text-[11px] text-slate-900 dark:text-slate-100"
                                />
                              </div>
                            </div>
                          )}

                          {/* Touch-friendly stage switcher */}
                          <select
                            aria-label={`Move ${card.workingTitle} to stage`}
                            value={card.status}
                            onChange={(e) => moveEntryToStatus(card.id, e.target.value as KanbanStatus)}
                            className="w-full min-h-[34px] px-2 py-1 rounded-lg border border-slate-200 dark:border-slate-700 bg-slate-50 dark:bg-slate-800/70 text-[11px] text-slate-700 dark:text-slate-200"
                          >
                            {KANBAN_COLUMNS.map((s) => (
                              <option key={s} value={s}>
                                Stage: {s}
                              </option>
                            ))}
                          </select>
                        </article>
                      );
                    })}
                  </div>
                </section>
              );
            })}
          </div>
        </div>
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
