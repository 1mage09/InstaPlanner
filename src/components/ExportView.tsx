import { useRef, useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Download,
  FileJson,
  FileSpreadsheet,
  RotateCcw,
  SlidersHorizontal,
  Upload,
} from 'lucide-react';
import type { ProjectState } from '../types';
import { buildCalendarCsv, buildCalendarIcs, triggerFileDownload } from '../utils/metrics';

interface ExportViewProps {
  project: ProjectState;
  onImportProject: (imported: ProjectState) => void;
  onResetToEmpty: () => void;
  onResetToSample: () => void;
  onOpenSettings: () => void;
}

export function ExportView({
  project,
  onImportProject,
  onResetToEmpty,
  onResetToSample,
  onOpenSettings,
}: ExportViewProps) {
  const [importError, setImportError] = useState<string | null>(null);
  const [importSuccess, setImportSuccess] = useState<string | null>(null);
  const [confirmResetMode, setConfirmResetMode] = useState<'empty' | 'sample' | null>(null);
  const fileInputRef = useRef<HTMLInputElement | null>(null);

  const handleSlug = (project.profile.username || 'instagram-account').replace(/[^a-zA-Z0-9_-]/g, '-');

  const handleExportCsv = () => {
    const csv = buildCalendarCsv(project.calendar);
    triggerFileDownload(`${handleSlug}-content-calendar.csv`, csv, 'text/csv;charset=utf-8');
  };

  const handleExportIcs = () => {
    const ics = buildCalendarIcs(project.calendar, project.profile.username);
    triggerFileDownload(`${handleSlug}-content-calendar.ics`, ics, 'text/calendar;charset=utf-8');
  };

  const handleExportJson = () => {
    const payload = JSON.stringify(project, null, 2);
    triggerFileDownload(`${handleSlug}-project-backup.json`, payload, 'application/json;charset=utf-8');
  };

  const handleImportJson = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setImportError(null);
    setImportSuccess(null);
    try {
      const text = await files[0].text();
      const parsed = JSON.parse(text) as Partial<ProjectState>;
      if (!parsed || typeof parsed !== 'object' || !parsed.profile || !Array.isArray(parsed.posts)) {
        throw new Error('This file does not look like a valid Instagram Audit & Content Planner JSON export.');
      }
      onImportProject({
        profile: parsed.profile,
        posts: parsed.posts,
        extractedScreenshots: Array.isArray(parsed.extractedScreenshots) ? parsed.extractedScreenshots : [],
        audit: parsed.audit || null,
        completedQuickWins: Array.isArray(parsed.completedQuickWins) ? parsed.completedQuickWins : [],
        calendar: Array.isArray(parsed.calendar) ? parsed.calendar : [],
        calendarConfig: parsed.calendarConfig || project.calendarConfig,
        settings: parsed.settings || project.settings,
      });
      setImportSuccess(`Imported project from ${files[0].name}.`);
    } catch (err) {
      setImportError(err instanceof Error ? err.message : 'Failed to import JSON project.');
    }
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  return (
    <div className="space-y-6 max-w-4xl mx-auto">
      <section className="bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-5 sm:p-7 space-y-2">
        <h1 className="font-display text-2xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
          Export, Backup &amp; Project Data
        </h1>
        <p className="text-sm text-slate-600 dark:text-slate-400">
          All changes are automatically saved in your browser’s local storage. Download your calendar or full project
          anytime.
        </p>
      </section>

      {/* Calendar Exports */}
      <section className="bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
            Calendar Exports
          </h2>
          <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
            {project.calendar.length} scheduled item{project.calendar.length === 1 ? '' : 's'}
          </span>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-[#E8E2F0] dark:border-[#2C283B] flex flex-col justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-medium text-sm text-slate-900 dark:text-slate-100">
                <FileSpreadsheet className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>Export Calendar to CSV</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Spreadsheet-ready export with dates, formats, pillars, hooks, captions, hashtags, visual briefs, and
                Kanban status.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportCsv}
              disabled={project.calendar.length === 0}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-accent text-xs font-semibold disabled:opacity-40 transition-colors"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download CSV</span>
            </button>
          </div>

          <div className="p-4 rounded-xl border border-[#E8E2F0] dark:border-[#2C283B] flex flex-col justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-medium text-sm text-[#1E1B2E] dark:text-[#F2EFF9]">
                <Calendar className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>Export Calendar to .ics</span>
              </div>
              <p className="text-xs text-[#6E6885] dark:text-[#9E97B5]">
                Import directly into Google Calendar, Apple Calendar, or Outlook with full captions and visual briefs in
                event notes.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportIcs}
              disabled={project.calendar.length === 0}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl bg-accent text-xs font-semibold disabled:opacity-40 transition-colors"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Download .ics File</span>
            </button>
          </div>
        </div>
      </section>

      {/* Full Project JSON Backup & Restore */}
      <section className="bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-5 sm:p-7 space-y-5">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          Full Project JSON Backup &amp; Import
        </h2>

        <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
          <div className="p-4 rounded-xl border border-[#E8E2F0] dark:border-[#2C283B] flex flex-col justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-medium text-sm text-slate-900 dark:text-slate-100">
                <FileJson className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>Export Full Project (.json)</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Includes profile details, imported posts, audit results, content calendar, planner checklists, and
                settings.
              </p>
            </div>
            <button
              type="button"
              onClick={handleExportJson}
              className="min-h-[42px] inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Download className="w-4 h-4" aria-hidden="true" />
              <span>Export JSON Backup</span>
            </button>
          </div>

          <div className="p-4 rounded-xl border border-[#E8E2F0] dark:border-[#2C283B] flex flex-col justify-between gap-4">
            <div className="space-y-1">
              <div className="flex items-center gap-2 font-medium text-sm text-slate-900 dark:text-slate-100">
                <Upload className="w-4 h-4 text-accent" aria-hidden="true" />
                <span>Import Project (.json)</span>
              </div>
              <p className="text-xs text-slate-500 dark:text-slate-400">
                Restore a saved client project or transfer work from another device.
              </p>
            </div>

            <input
              ref={fileInputRef}
              type="file"
              accept=".json,application/json"
              onChange={(e) => handleImportJson(e.target.files)}
              className="hidden"
              id="import-project-json"
            />
            <label
              htmlFor="import-project-json"
              className="min-h-[42px] cursor-pointer inline-flex items-center justify-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800"
            >
              <Upload className="w-4 h-4" aria-hidden="true" />
              <span>Select JSON File</span>
            </label>
          </div>
        </div>

        {importError && (
          <div className="flex items-center gap-2 text-xs text-rose-700 dark:text-rose-300 bg-rose-50 dark:bg-rose-950/40 border border-rose-200 dark:border-rose-900/60 rounded-xl px-4 py-3">
            <AlertCircle className="w-4 h-4 shrink-0" />
            <span>{importError}</span>
          </div>
        )}
        {importSuccess && (
          <div className="flex items-center gap-2 text-xs text-emerald-700 dark:text-emerald-300 bg-emerald-50 dark:bg-emerald-950/40 border border-emerald-200 dark:border-emerald-900/60 rounded-xl px-4 py-3">
            <CheckCircle2 className="w-4 h-4 shrink-0" />
            <span>{importSuccess}</span>
          </div>
        )}
      </section>

      {/* Preferences & Reset */}
      <section className="bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 pb-5 border-b border-[#E8E2F0] dark:border-[#2C283B]">
          <div>
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Appearance &amp; Language
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Theme: {project.settings.theme} · Accent: {project.settings.accent} · Language: {project.settings.language}
            </p>
          </div>
          <button
            type="button"
            onClick={onOpenSettings}
            className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-800 dark:text-slate-100 hover:bg-slate-50 dark:hover:bg-slate-800 self-start sm:self-auto"
          >
            <SlidersHorizontal className="w-4 h-4" />
            <span>Open Settings</span>
          </button>
        </div>

        <div className="space-y-3">
          <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
            Reset Project
          </h3>
          <p className="text-xs text-slate-500 dark:text-slate-400">
            Clear your current audit, calendar, and planner data to start fresh or reload the demo coffee roaster
            dataset.
          </p>

          {!confirmResetMode ? (
            <div className="flex flex-wrap gap-3">
              <button
                type="button"
                onClick={() => setConfirmResetMode('empty')}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-rose-200 dark:border-rose-900/70 text-xs font-semibold text-rose-700 dark:text-rose-400 hover:bg-rose-50 dark:hover:bg-rose-950/30"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Reset Project (Blank)</span>
              </button>
              <button
                type="button"
                onClick={() => setConfirmResetMode('sample')}
                className="min-h-[42px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-xs font-semibold text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800"
              >
                <RotateCcw className="w-4 h-4" aria-hidden="true" />
                <span>Reset to Sample Dataset</span>
              </button>
            </div>
          ) : (
            <div className="p-4 rounded-xl bg-rose-50 dark:bg-rose-950/35 border border-rose-200 dark:border-rose-900/70 space-y-3">
              <div className="flex items-start gap-2.5 text-xs sm:text-sm text-rose-800 dark:text-rose-200">
                <AlertTriangle className="w-4 h-4 mt-0.5 shrink-0" aria-hidden="true" />
                <span>
                  {confirmResetMode === 'empty'
                    ? 'This will erase all profile inputs, posts, audit findings, calendar entries, and planner notes from local storage.'
                    : 'This will replace your current workspace with the default sample dataset and clear any existing audit or calendar.'}
                </span>
              </div>
              <div className="flex flex-wrap gap-2">
                <button
                  type="button"
                  onClick={() => {
                    if (confirmResetMode === 'empty') {
                      onResetToEmpty();
                    } else {
                      onResetToSample();
                    }
                    setConfirmResetMode(null);
                  }}
                  className="min-h-[38px] px-4 py-1.5 rounded-lg bg-[#F7C1CF] hover:bg-[#F2ADC0] text-[#2E1620] text-xs font-semibold"
                >
                  Confirm Reset
                </button>
                <button
                  type="button"
                  onClick={() => setConfirmResetMode(null)}
                  className="min-h-[38px] px-4 py-1.5 rounded-lg border border-slate-300 dark:border-slate-700 bg-white dark:bg-slate-900 text-xs font-medium text-slate-700 dark:text-slate-200"
                >
                  Cancel
                </button>
              </div>
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
