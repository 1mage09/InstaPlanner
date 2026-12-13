import { useState } from 'react';
import { AlertCircle, CopyPlus, Loader2, RefreshCw, Trash2, X } from 'lucide-react';
import type { AuditResult, CalendarEntry, KanbanStatus, PostFormat, ProfileDetails } from '../types';

interface EntryEditorModalProps {
  entry: CalendarEntry;
  profile: ProfileDetails;
  audit: AuditResult | null;
  language: string;
  onClose: () => void;
  onSave: (updated: CalendarEntry) => void;
  onDuplicate: (entry: CalendarEntry) => void;
  onDelete: (id: string) => void;
}

const FORMATS: PostFormat[] = ['Reel', 'Carousel', 'Image', 'Story'];
const STATUSES: KanbanStatus[] = [
  'Ideas',
  'In Production',
  'Ready for Review',
  'Approved',
  'Scheduled',
  'Published',
];

function computeDayOfWeek(dateStr: string): string {
  if (!dateStr) return '';
  const d = new Date(`${dateStr}T12:00:00`);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', { weekday: 'long' });
}

export function EntryEditorModal({
  entry,
  profile,
  audit,
  language,
  onClose,
  onSave,
  onDuplicate,
  onDelete,
}: EntryEditorModalProps) {
  const [draft, setDraft] = useState<CalendarEntry>({ ...entry, hashtags: [...entry.hashtags] });
  const [hashtagsText, setHashtagsText] = useState(entry.hashtags.join(' '));
  const [regenInstruction, setRegenInstruction] = useState('');
  const [isRegenerating, setIsRegenerating] = useState(false);
  const [regenError, setRegenError] = useState<string | null>(null);
  const [confirmDelete, setConfirmDelete] = useState(false);

  const pillarOptions = audit?.contentPillars?.map((p) => p.name) || [];

  const parseHashtags = (raw: string): string[] =>
    raw
      .split(/[\s,]+/)
      .map((t) => t.trim())
      .filter(Boolean)
      .map((t) => (t.startsWith('#') ? t : `#${t}`));

  const handleSave = () => {
    onSave({
      ...draft,
      dayOfWeek: computeDayOfWeek(draft.date) || draft.dayOfWeek,
      hashtags: parseHashtags(hashtagsText),
    });
    onClose();
  };

  const handleRegenerate = async () => {
    setIsRegenerating(true);
    setRegenError(null);
    try {
      const res = await fetch('/api/regenerate-entry', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile,
          audit,
          entry: { ...draft, hashtags: parseHashtags(hashtagsText) },
          instruction: regenInstruction,
          language,
        }),
      });
      const data = await res.json();
      if (!res.ok) {
        throw new Error(data.error || 'Could not regenerate entry.');
      }

      const nextHashtags = Array.isArray(data.hashtags) ? data.hashtags : draft.hashtags;
      const updated: CalendarEntry = {
        ...draft,
        date: data.date || draft.date,
        dayOfWeek: data.dayOfWeek || computeDayOfWeek(data.date || draft.date) || draft.dayOfWeek,
        timeSlot: data.timeSlot || draft.timeSlot,
        format: FORMATS.includes(data.format) ? data.format : draft.format,
        pillar: data.pillar || draft.pillar,
        workingTitle: data.workingTitle || draft.workingTitle,
        hook: data.hook || draft.hook,
        captionDraft: data.captionDraft || draft.captionDraft,
        hashtags: nextHashtags,
        cta: data.cta || draft.cta,
        visualBrief: data.visualBrief || draft.visualBrief,
      };
      setDraft(updated);
      setHashtagsText(nextHashtags.join(' '));
      onSave(updated);
    } catch (err) {
      setRegenError(err instanceof Error ? err.message : 'Regeneration failed.');
    } finally {
      setIsRegenerating(false);
    }
  };

  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-slate-950/55 backdrop-blur-xs p-0 sm:p-4"
      role="dialog"
      aria-modal="true"
      aria-labelledby="entry-editor-title"
    >
      <div className="w-full sm:max-w-2xl max-h-[92vh] flex flex-col bg-white dark:bg-slate-900 border border-slate-200 dark:border-slate-800 rounded-t-2xl sm:rounded-2xl shadow-xl overflow-hidden">
        <div className="flex items-center justify-between px-5 py-4 border-b border-slate-200 dark:border-slate-800 shrink-0">
          <div>
            <h2 id="entry-editor-title" className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Edit Calendar Entry
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 font-mono">
              {draft.date} · {computeDayOfWeek(draft.date) || draft.dayOfWeek}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close entry editor"
            className="min-w-[40px] min-h-[40px] inline-flex items-center justify-center rounded-lg text-slate-500 hover:bg-slate-100 dark:hover:bg-slate-800"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="p-5 overflow-y-auto space-y-5">
          {/* Gemini Regenerate Box */}
          <div className="p-4 rounded-xl bg-slate-50 dark:bg-slate-800/50 border border-slate-200 dark:border-slate-800 space-y-2.5">
            <div className="text-xs font-semibold text-slate-900 dark:text-slate-100">
              Regenerate This Entry with Gemini
            </div>
            <div className="flex flex-col sm:flex-row gap-2">
              <input
                type="text"
                value={regenInstruction}
                onChange={(e) => setRegenInstruction(e.target.value)}
                placeholder='Optional instruction (e.g. "make it funnier", "shorter hook")'
                className="flex-1 min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs text-slate-900 dark:text-slate-100"
              />
              <button
                type="button"
                onClick={handleRegenerate}
                disabled={isRegenerating}
                className="min-h-[40px] inline-flex items-center justify-center gap-2 px-4 py-1.5 rounded-lg bg-accent text-xs font-semibold disabled:opacity-60 shrink-0"
              >
                {isRegenerating ? (
                  <>
                    <Loader2 className="w-3.5 h-3.5 animate-spin" />
                    <span>Regenerating…</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-3.5 h-3.5" />
                    <span>Regenerate</span>
                  </>
                )}
              </button>
            </div>
            {regenError && (
              <div className="flex items-center gap-2 text-xs text-rose-600 dark:text-rose-400">
                <AlertCircle className="w-3.5 h-3.5 shrink-0" />
                <span>{regenError}</span>
              </div>
            )}
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Date</label>
              <input
                type="date"
                value={draft.date}
                onChange={(e) =>
                  setDraft({
                    ...draft,
                    date: e.target.value,
                    dayOfWeek: computeDayOfWeek(e.target.value),
                  })
                }
                className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Time Slot</label>
              <input
                type="text"
                value={draft.timeSlot}
                onChange={(e) => setDraft({ ...draft, timeSlot: e.target.value })}
                placeholder="09:30 AM"
                className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Format</label>
              <select
                value={draft.format}
                onChange={(e) => setDraft({ ...draft, format: e.target.value as PostFormat })}
                className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              >
                {FORMATS.map((f) => (
                  <option key={f} value={f}>
                    {f}
                  </option>
                ))}
              </select>
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Status</label>
              <select
                value={draft.status}
                onChange={(e) => setDraft({ ...draft, status: e.target.value as KanbanStatus })}
                className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              >
                {STATUSES.map((s) => (
                  <option key={s} value={s}>
                    {s}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Content Pillar</label>
              {pillarOptions.length > 0 ? (
                <select
                  value={draft.pillar}
                  onChange={(e) => setDraft({ ...draft, pillar: e.target.value })}
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                >
                  {Array.from(new Set([...pillarOptions, draft.pillar])).map((p) => (
                    <option key={p} value={p}>
                      {p}
                    </option>
                  ))}
                </select>
              ) : (
                <input
                  type="text"
                  value={draft.pillar}
                  onChange={(e) => setDraft({ ...draft, pillar: e.target.value })}
                  className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
                />
              )}
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">Working Title</label>
              <input
                type="text"
                value={draft.workingTitle}
                onChange={(e) => setDraft({ ...draft, workingTitle: e.target.value })}
                className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Hook (Opening Line)
            </label>
            <input
              type="text"
              value={draft.hook}
              onChange={(e) => setDraft({ ...draft, hook: e.target.value })}
              className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>

          <div>
            <div className="flex items-center justify-between mb-1">
              <label className="text-xs font-medium text-slate-700 dark:text-slate-300">Caption Draft</label>
              <span
                className={`font-mono text-[11px] tabular-nums ${
                  draft.captionDraft.length >= 150 && draft.captionDraft.length <= 220
                    ? 'text-emerald-600 dark:text-emerald-400'
                    : 'text-slate-500 dark:text-slate-400'
                }`}
              >
                {draft.captionDraft.length} chars (target 150–220)
              </span>
            </div>
            <textarea
              rows={3}
              value={draft.captionDraft}
              onChange={(e) => setDraft({ ...draft, captionDraft: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5">
            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Call to Action (CTA)
              </label>
              <input
                type="text"
                value={draft.cta}
                onChange={(e) => setDraft({ ...draft, cta: e.target.value })}
                className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-xs"
              />
            </div>

            <div>
              <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
                Hashtags (5–10 tags)
              </label>
              <input
                type="text"
                value={hashtagsText}
                onChange={(e) => setHashtagsText(e.target.value)}
                className="w-full min-h-[40px] px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 font-mono text-xs"
              />
            </div>
          </div>

          <div>
            <label className="block text-xs font-medium text-slate-700 dark:text-slate-300 mb-1">
              Visual Brief (Shot List / Design Direction)
            </label>
            <textarea
              rows={2}
              value={draft.visualBrief}
              onChange={(e) => setDraft({ ...draft, visualBrief: e.target.value })}
              className="w-full px-3 py-2 rounded-lg border border-slate-200 dark:border-slate-700 bg-white dark:bg-slate-950 text-sm"
            />
          </div>
        </div>

        <div className="px-5 py-4 border-t border-slate-200 dark:border-slate-800 bg-slate-50 dark:bg-slate-900/60 flex flex-wrap items-center justify-between gap-3 shrink-0">
          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={() => {
                onDuplicate(draft);
                onClose();
              }}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200 hover:bg-white dark:hover:bg-slate-800"
            >
              <CopyPlus className="w-3.5 h-3.5" />
              <span>Duplicate</span>
            </button>

            {!confirmDelete ? (
              <button
                type="button"
                onClick={() => setConfirmDelete(true)}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-medium text-rose-600 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
              >
                <Trash2 className="w-3.5 h-3.5" />
                <span>Delete</span>
              </button>
            ) : (
              <button
                type="button"
                onClick={() => {
                  onDelete(entry.id);
                  onClose();
                }}
                className="min-h-[40px] px-3 py-1.5 rounded-lg bg-rose-600 text-white text-xs font-semibold hover:bg-rose-700"
              >
                Confirm Delete
              </button>
            )}
          </div>

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[40px] px-4 py-1.5 rounded-lg border border-slate-200 dark:border-slate-700 text-xs font-medium text-slate-700 dark:text-slate-200"
            >
              Cancel
            </button>
            <button
              type="button"
              onClick={handleSave}
              className="min-h-[40px] px-5 py-1.5 rounded-lg bg-accent text-xs font-semibold"
            >
              Save Changes
            </button>
          </div>
        </div>
      </div>
    </div>
  );
}
