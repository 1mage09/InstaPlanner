import { useEffect, useMemo, useState } from 'react';
import { MobileBottomNav } from './components/MobileBottomNav';
import { SettingsModal } from './components/SettingsModal';
import { SetupView } from './components/SetupView';
import { TopNav } from './components/TopNav';
import { AuditView } from './components/AuditView';
import { CalendarView } from './components/CalendarView';
import { PlannerView } from './components/PlannerView';
import { ExportView } from './components/ExportView';
import {
  ACCENT_PRESETS,
  createEmptyState,
  createInitialSampleState,
} from './data/sampleData';
import type {
  AppTab,
  AuditResult,
  CalendarEntry,
  PostFormat,
  PostItem,
  ProfileDetails,
  ProjectState,
} from './types';
import {
  computeDataCompleteness,
  computeEngagementMetrics,
  createDefaultChecklist,
} from './utils/metrics';

const STORAGE_KEY = 'ig_audit_planner_v1';

function loadSavedProject(): ProjectState {
  try {
    const raw = localStorage.getItem(STORAGE_KEY);
    if (!raw) return createInitialSampleState();
    const parsed = JSON.parse(raw) as Partial<ProjectState>;
    if (!parsed || typeof parsed !== 'object' || !parsed.profile) {
      return createInitialSampleState();
    }
    const base = createInitialSampleState();
    const parsedSettings = { ...base.settings, ...(parsed.settings || {}) };
    if (!ACCENT_PRESETS[parsedSettings.accent]) {
      parsedSettings.accent = 'lavender';
    }
    return {
      ...base,
      ...parsed,
      profile: { ...base.profile, ...parsed.profile },
      posts: Array.isArray(parsed.posts) ? parsed.posts : base.posts,
      extractedScreenshots: Array.isArray(parsed.extractedScreenshots) ? parsed.extractedScreenshots : [],
      audit: parsed.audit ?? null,
      completedQuickWins: Array.isArray(parsed.completedQuickWins) ? parsed.completedQuickWins : [],
      calendar: Array.isArray(parsed.calendar) ? parsed.calendar : [],
      calendarConfig: parsed.calendarConfig || base.calendarConfig,
      settings: parsedSettings,
    };
  } catch {
    return createInitialSampleState();
  }
}

export default function App() {
  const [project, setProject] = useState<ProjectState>(() => loadSavedProject());
  const [activeTab, setActiveTab] = useState<AppTab>('setup');
  const [settingsOpen, setSettingsOpen] = useState(false);

  // Async API states
  const [isAuditing, setIsAuditing] = useState(false);
  const [auditError, setAuditError] = useState<string | null>(null);
  const [isGeneratingCalendar, setIsGeneratingCalendar] = useState(false);
  const [calendarError, setCalendarError] = useState<string | null>(null);

  // Persist to localStorage
  useEffect(() => {
    try {
      localStorage.setItem(STORAGE_KEY, JSON.stringify(project));
    } catch {
      // Ignore storage quota errors
    }
  }, [project]);

  // Apply light/dark theme + accent CSS custom properties
  useEffect(() => {
    const root = document.documentElement;
    const isDark = project.settings.theme === 'dark';
    root.classList.toggle('dark', isDark);

    const preset = ACCENT_PRESETS[project.settings.accent] || ACCENT_PRESETS.lavender;
    root.style.setProperty('--accent', preset.accent);
    root.style.setProperty('--accent-hover', preset.hover);
    root.style.setProperty('--accent-fg', preset.fg);
    root.style.setProperty('--accent-soft', isDark ? preset.softDark : preset.softLight);
    root.style.setProperty('--accent-border', isDark ? preset.borderDark : preset.borderLight);
    root.style.setProperty('--accent-text', isDark ? preset.textDark : preset.textLight);
  }, [project.settings]);

  const completeness = useMemo(
    () => computeDataCompleteness(project.profile, project.posts),
    [project.profile, project.posts]
  );

  const engagement = useMemo(
    () => computeEngagementMetrics(project.profile, project.posts),
    [project.profile, project.posts]
  );

  const handleRunAudit = async (override?: { profile?: ProfileDetails; posts?: PostItem[] }) => {
    const targetProfile = override?.profile ?? project.profile;
    const targetPosts = override?.posts ?? project.posts;
    const targetCompleteness = override
      ? computeDataCompleteness(targetProfile, targetPosts)
      : completeness;
    const targetEngagement = override
      ? computeEngagementMetrics(targetProfile, targetPosts)
      : engagement;

    if (override) {
      setProject((prev) => ({
        ...prev,
        profile: targetProfile,
        posts: targetPosts,
      }));
    }

    setActiveTab('audit');
    setIsAuditing(true);
    setAuditError(null);

    try {
      const res = await fetch('/api/audit', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: targetProfile,
          posts: targetPosts,
          computedMetrics: targetEngagement,
          completeness: targetCompleteness,
          language: project.settings.language,
        }),
      });

      const data = (await res.json()) as AuditResult & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Audit request failed.');
      }

      setProject((prev) => ({
        ...prev,
        audit: data,
        completedQuickWins: [],
      }));
    } catch (err) {
      setAuditError(err instanceof Error ? err.message : 'Unable to complete audit.');
    } finally {
      setIsAuditing(false);
    }
  };

  const handleGenerateCalendar = async () => {
    if (!project.audit) return;
    setIsGeneratingCalendar(true);
    setCalendarError(null);

    try {
      const res = await fetch('/api/calendar', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          profile: project.profile,
          audit: project.audit,
          startDate: project.calendarConfig.startDate,
          daysCount: project.calendarConfig.daysCount,
          language: project.settings.language,
        }),
      });

      const data = (await res.json()) as {
        entries?: Array<{
          date: string;
          dayOfWeek: string;
          timeSlot: string;
          format: PostFormat;
          pillar: string;
          workingTitle: string;
          hook: string;
          captionDraft: string;
          hashtags: string[];
          cta: string;
          visualBrief: string;
        }>;
        error?: string;
      };

      if (!res.ok || !Array.isArray(data.entries)) {
        throw new Error(data.error || 'Could not generate calendar.');
      }

      const entries: CalendarEntry[] = data.entries.map((item, idx) => ({
        id: `cal-${Date.now()}-${idx}`,
        date: item.date || project.calendarConfig.startDate,
        dayOfWeek: item.dayOfWeek || '',
        timeSlot: item.timeSlot || '09:30 AM',
        format: item.format || 'Reel',
        pillar: item.pillar || project.audit?.contentPillars[0]?.name || 'Core Content',
        workingTitle: item.workingTitle || 'Untitled Post',
        hook: item.hook || '',
        captionDraft: item.captionDraft || '',
        hashtags: Array.isArray(item.hashtags) ? item.hashtags : [],
        cta: item.cta || '',
        visualBrief: item.visualBrief || '',
        status: 'Ideas',
        checklist: createDefaultChecklist(),
        notes: '',
      }));

      setProject((prev) => ({
        ...prev,
        calendar: entries,
      }));
    } catch (err) {
      setCalendarError(err instanceof Error ? err.message : 'Calendar generation failed.');
    } finally {
      setIsGeneratingCalendar(false);
    }
  };

  const handleToggleQuickWin = (id: string) => {
    setProject((prev) => {
      const exists = prev.completedQuickWins.includes(id);
      return {
        ...prev,
        completedQuickWins: exists
          ? prev.completedQuickWins.filter((x) => x !== id)
          : [...prev.completedQuickWins, id],
      };
    });
  };

  const handleLoadSample = () => {
    const fresh = createInitialSampleState();
    setProject((prev) => ({
      ...prev,
      profile: fresh.profile,
      posts: fresh.posts,
    }));
  };

  const handleStartMinimal = () => {
    setProject((prev) => ({
      ...prev,
      profile: {
        ...createEmptyState(prev.settings).profile,
        username: '',
        profileUrl: '',
      },
      posts: [],
    }));
  };

  return (
    <div className="min-h-screen flex flex-col bg-[#FAF8FC] text-[#1E1B2E] dark:bg-[#12111A] dark:text-[#F2EFF9]">
      <TopNav
        activeTab={activeTab}
        onSelectTab={setActiveTab}
        onOpenSettings={() => setSettingsOpen(true)}
      />

      <main className="flex-1 w-full max-w-7xl mx-auto px-4 sm:px-6 py-6 sm:py-8 pb-24 md:pb-12">
        {activeTab === 'setup' && (
          <SetupView
            profile={project.profile}
            posts={project.posts}
            completeness={completeness}
            engagement={engagement}
            language={project.settings.language}
            isAuditing={isAuditing}
            onChangeProfile={(profile) => setProject((prev) => ({ ...prev, profile }))}
            onChangePosts={(posts) => setProject((prev) => ({ ...prev, posts }))}
            onLoadSample={handleLoadSample}
            onStartMinimal={handleStartMinimal}
            onRunAudit={handleRunAudit}
          />
        )}

        {activeTab === 'audit' && (
          <AuditView
            profile={project.profile}
            audit={project.audit}
            completeness={completeness}
            engagement={engagement}
            completedQuickWins={project.completedQuickWins}
            isAuditing={isAuditing}
            auditError={auditError}
            onRunAudit={handleRunAudit}
            onToggleQuickWin={handleToggleQuickWin}
            onGoToCalendar={() => setActiveTab('calendar')}
            onGoToSetup={() => setActiveTab('setup')}
          />
        )}

        {activeTab === 'calendar' && (
          <CalendarView
            profile={project.profile}
            audit={project.audit}
            calendar={project.calendar}
            calendarConfig={project.calendarConfig}
            language={project.settings.language}
            isGenerating={isGeneratingCalendar}
            calendarError={calendarError}
            onChangeConfig={(calendarConfig) => setProject((prev) => ({ ...prev, calendarConfig }))}
            onGenerateCalendar={handleGenerateCalendar}
            onUpdateCalendar={(calendar) => setProject((prev) => ({ ...prev, calendar }))}
            onGoToAudit={() => setActiveTab('audit')}
          />
        )}

        {activeTab === 'planner' && (
          <PlannerView
            profile={project.profile}
            audit={project.audit}
            calendar={project.calendar}
            language={project.settings.language}
            onUpdateCalendar={(calendar) => setProject((prev) => ({ ...prev, calendar }))}
            onGoToCalendar={() => setActiveTab('calendar')}
          />
        )}

        {activeTab === 'export' && (
          <ExportView
            project={project}
            onImportProject={(imported) => setProject(imported)}
            onResetToEmpty={() => {
              setAuditError(null);
              setCalendarError(null);
              setProject(createEmptyState(project.settings));
              setActiveTab('setup');
            }}
            onResetToSample={() => {
              setAuditError(null);
              setCalendarError(null);
              const sample = createInitialSampleState();
              setProject({ ...sample, settings: project.settings });
              setActiveTab('setup');
            }}
            onOpenSettings={() => setSettingsOpen(true)}
          />
        )}
      </main>

      <MobileBottomNav activeTab={activeTab} onSelectTab={setActiveTab} />

      <SettingsModal
        isOpen={settingsOpen}
        onClose={() => setSettingsOpen(false)}
        settings={project.settings}
        onUpdateSettings={(settings) => setProject((prev) => ({ ...prev, settings }))}
      />
    </div>
  );
}
