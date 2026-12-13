import { useState } from 'react';
import {
  AlertCircle,
  AlertTriangle,
  ArrowRight,
  CalendarPlus,
  Check,
  CheckCircle2,
  Copy,
  Info,
  RefreshCw,
} from 'lucide-react';
import type {
  AuditCategoryScores,
  AuditResult,
  DataCompletenessReport,
  EngagementComputation,
  IssueSeverity,
  ProfileDetails,
} from '../types';
import { PILLAR_PALETTES } from '../utils/metrics';

interface AuditViewProps {
  profile: ProfileDetails;
  audit: AuditResult | null;
  completeness: DataCompletenessReport;
  engagement: EngagementComputation;
  completedQuickWins: string[];
  isAuditing: boolean;
  auditError: string | null;
  onRunAudit: () => void;
  onToggleQuickWin: (id: string) => void;
  onGoToCalendar: () => void;
  onGoToSetup: () => void;
}

const CATEGORY_META: Array<{ key: keyof AuditCategoryScores; label: string }> = [
  { key: 'profileOptimisation', label: 'Profile Optimisation' },
  { key: 'contentQuality', label: 'Content Quality' },
  { key: 'postingConsistency', label: 'Posting Consistency' },
  { key: 'formatMix', label: 'Format Mix' },
  { key: 'engagementHealth', label: 'Engagement Health' },
  { key: 'hashtagAndCaptionStrategy', label: 'Hashtag & Caption Strategy' },
  { key: 'brandConsistency', label: 'Brand Consistency' },
  { key: 'audienceFit', label: 'Audience Fit' },
];

const SEVERITY_ORDER: Record<IssueSeverity, number> = {
  critical: 0,
  high: 1,
  medium: 2,
  low: 3,
};

function getScoreTone(score: number): string {
  if (score >= 80) return 'text-[#186951] dark:text-[#A9E5D1]';
  if (score >= 60) return 'text-[#8F531D] dark:text-[#FCD6B0]';
  return 'text-[#9E2A4B] dark:text-[#F7C1CF]';
}

function getBarTone(score: number): string {
  if (score >= 80) return 'bg-[#8FDCC3] dark:bg-[#74CEB2]';
  if (score >= 60) return 'bg-[#F8CB9C] dark:bg-[#F4B47A]';
  return 'bg-[#F3ACC0] dark:bg-[#EE92AD]';
}

function getSeverityStyle(sev: IssueSeverity): { label: string; className: string } {
  switch (sev) {
    case 'critical':
      return {
        label: 'Critical',
        className: 'text-[#9E2A4B] dark:text-[#F7C1CF]',
      };
    case 'high':
      return {
        label: 'High',
        className: 'text-[#96531A] dark:text-[#FBD0B5]',
      };
    case 'medium':
      return {
        label: 'Medium',
        className: 'text-[#4B465C] dark:text-[#CBC5DF]',
      };
    case 'low':
    default:
      return {
        label: 'Low',
        className: 'text-[#756E8C] dark:text-[#9E97B5]',
      };
  }
}

export function AuditView({
  profile,
  audit,
  completeness,
  engagement,
  completedQuickWins,
  isAuditing,
  auditError,
  onRunAudit,
  onToggleQuickWin,
  onGoToCalendar,
  onGoToSetup,
}: AuditViewProps) {
  const [severityFilter, setSeverityFilter] = useState<'all' | IssueSeverity>('all');
  const [copiedIdx, setCopiedIdx] = useState<number | null>(null);

  const handleCopyCaption = async (text: string, idx: number) => {
    try {
      await navigator.clipboard.writeText(text);
      setCopiedIdx(idx);
      setTimeout(() => setCopiedIdx(null), 1800);
    } catch {
      // Ignore clipboard failures
    }
  };

  // Loading state
  if (isAuditing) {
    return (
      <div className="space-y-6" aria-busy="true" aria-live="polite">
        <div className="bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-6 sm:p-8 space-y-4">
          <div className="flex items-center gap-3">
            <RefreshCw className="w-5 h-5 animate-spin text-accent" aria-hidden="true" />
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Auditing @{profile.username || 'account'} with Gemini…
            </h2>
          </div>
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Evaluating profile clarity, format mix, engagement signals, caption hooks, and content gaps strictly from
            your supplied inputs.
          </p>
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4 pt-2">
            {[1, 2, 3].map((n) => (
              <div
                key={n}
                className="h-28 rounded-xl bg-[#F3EFFA] dark:bg-[#14121E]/70 animate-pulse"
              />
            ))}
          </div>
        </div>
      </div>
    );
  }

  // Error state
  if (auditError && !audit) {
    return (
      <div className="bg-white dark:bg-slate-900 border border-rose-200 dark:border-rose-900/60 rounded-2xl p-6 sm:p-8 space-y-4">
        <div className="flex items-start gap-3">
          <AlertCircle className="w-5 h-5 text-rose-600 dark:text-rose-400 mt-0.5 shrink-0" aria-hidden="true" />
          <div className="space-y-1">
            <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
              Audit Could Not Complete
            </h2>
            <p className="text-sm text-slate-600 dark:text-slate-400">{auditError}</p>
          </div>
        </div>
        <div className="flex flex-wrap gap-3">
          <button
            type="button"
            onClick={onRunAudit}
            className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-accent text-sm font-semibold"
          >
            <RefreshCw className="w-4 h-4" aria-hidden="true" />
            <span>Retry Audit</span>
          </button>
          <button
            type="button"
            onClick={onGoToSetup}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E2DAEE] dark:border-[#342F49] text-sm font-medium text-[#4B465C] dark:text-[#D5CFE6]"
          >
            Review Setup Inputs
          </button>
        </div>
      </div>
    );
  }

  // Empty state
  if (!audit) {
    return (
      <div className="bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-7 sm:p-10 text-center max-w-2xl mx-auto space-y-5">
        <div className="space-y-2">
          <h1 className="font-display text-2xl font-bold text-[#1E1B2E] dark:text-[#F2EFF9]">
            Ready to Audit @{profile.username || 'your account'}
          </h1>
          <p className="text-sm text-[#5C5670] dark:text-[#ACA6C2] leading-relaxed">
            Data completeness is currently{' '}
            <span className="font-mono font-semibold tabular-nums text-[#1E1B2E] dark:text-[#F2EFF9]">
              {completeness.percentage}%
            </span>{' '}
            ({completeness.suppliedCount}/{completeness.totalCount} fields). Gemini will ground every score and
            recommendation in your supplied metrics and flag any assumptions where data is missing.
          </p>
        </div>

        <div className="flex flex-wrap items-center justify-center gap-3 pt-2">
          <button
            type="button"
            onClick={onRunAudit}
            className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent text-sm font-semibold transition-colors"
          >
            <span>Generate Account Audit</span>
            <ArrowRight className="w-4 h-4" aria-hidden="true" />
          </button>
          <button
            type="button"
            onClick={onGoToSetup}
            className="min-h-[44px] px-4 py-2 rounded-xl border border-[#E2DAEE] dark:border-[#342F49] text-sm font-medium text-[#4B465C] dark:text-[#D5CFE6] hover:bg-[#F5F1FB] dark:hover:bg-[#231F32]"
          >
            Edit Setup Data
          </button>
        </div>
      </div>
    );
  }

  const radius = 54;
  const circumference = 2 * Math.PI * radius;
  const clampedScore = Math.max(0, Math.min(100, Math.round(audit.overallScore)));
  const strokeDashoffset = circumference - (clampedScore / 100) * circumference;

  const sortedIssues = [...audit.issues].sort(
    (a, b) => (SEVERITY_ORDER[a.severity] ?? 9) - (SEVERITY_ORDER[b.severity] ?? 9)
  );
  const filteredIssues =
    severityFilter === 'all' ? sortedIssues : sortedIssues.filter((i) => i.severity === severityFilter);

  const hasCompetitors = profile.competitorHandles.trim().length > 0 && audit.competitorNotes.trim().length > 0;

  return (
    <div className="space-y-8">
      {/* Inline error banner if re-run failed while showing previous audit */}
      {auditError && (
        <div className="flex flex-wrap items-center justify-between gap-3 bg-[#FDF0F4] dark:bg-[#2E1A22] border border-[#F6CED9] dark:border-[#4D2A37] rounded-xl px-4 py-3 text-sm text-[#9E2A4B] dark:text-[#F8B4C6]">
          <div className="flex items-center gap-2">
            <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
            <span>{auditError}</span>
          </div>
          <button
            type="button"
            onClick={onRunAudit}
            className="px-3 py-1.5 rounded-lg bg-[#F7C1CF] text-[#2E1620] text-xs font-semibold hover:bg-[#F2ADC0]"
          >
            Retry
          </button>
        </div>
      )}

      {/* Top Overview: Overall Score Gauge + Real Metrics + Primary Actions */}
      <section className="bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-5 sm:p-7">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-6">
          <div className="flex flex-col sm:flex-row sm:items-center gap-6">
            {/* SVG Gauge */}
            <div className="relative w-32 h-32 shrink-0 flex items-center justify-center">
              <svg className="w-32 h-32 -rotate-90" viewBox="0 0 128 128" aria-hidden="true">
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="10"
                  className="text-slate-100 dark:text-slate-800"
                />
                <circle
                  cx="64"
                  cy="64"
                  r={radius}
                  fill="none"
                  stroke="var(--accent)"
                  strokeWidth="10"
                  strokeLinecap="round"
                  strokeDasharray={circumference}
                  strokeDashoffset={strokeDashoffset}
                  className="transition-all duration-500"
                />
              </svg>
              <div className="absolute inset-0 flex flex-col items-center justify-center text-center">
                <span className="font-mono text-3xl font-bold tabular-nums text-slate-900 dark:text-slate-100">
                  {clampedScore}
                </span>
                <span className="text-[11px] text-slate-500 dark:text-slate-400">out of 100</span>
              </div>
            </div>

            <div className="space-y-2">
              <div className="flex flex-wrap items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
                <span className="font-mono">@{profile.username || 'account'}</span>
                <span aria-hidden="true">·</span>
                <span>{profile.category || 'Category not provided'}</span>
                <span aria-hidden="true">·</span>
                <span className="font-mono tabular-nums">
                  {new Date(audit.generatedAt).toLocaleDateString()}
                </span>
              </div>
              <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-slate-900 dark:text-slate-100">
                Instagram Strategy Audit
              </h1>
              <div className="flex flex-wrap gap-x-5 gap-y-1 text-sm text-slate-700 dark:text-slate-300 pt-1">
                <span>
                  Followers:{' '}
                  <strong className="font-mono tabular-nums">
                    {profile.followerCount !== null ? profile.followerCount.toLocaleString() : 'Not provided'}
                  </strong>
                </span>
                <span>
                  ER (Reach):{' '}
                  <strong className="font-mono tabular-nums">
                    {engagement.byReachPct !== null ? `${engagement.byReachPct}%` : 'Not provided'}
                  </strong>
                </span>
                <span>
                  ER (Followers):{' '}
                  <strong className="font-mono tabular-nums">
                    {engagement.byFollowersPct !== null ? `${engagement.byFollowersPct}%` : 'Not provided'}
                  </strong>
                </span>
              </div>
              <p className="text-xs font-mono text-slate-500 dark:text-slate-400">{engagement.formulaDescription}</p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <button
              type="button"
              onClick={onRunAudit}
              className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-slate-200 dark:border-slate-700 text-sm font-medium text-slate-700 dark:text-slate-200 hover:bg-slate-50 dark:hover:bg-slate-800 transition-colors"
            >
              <RefreshCw className="w-4 h-4" aria-hidden="true" />
              <span>Re-run Audit</span>
            </button>
            <button
              type="button"
              onClick={onGoToCalendar}
              className="min-h-[44px] inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-accent text-sm font-semibold transition-colors"
            >
              <CalendarPlus className="w-4 h-4" aria-hidden="true" />
              <span>Build Content Calendar</span>
            </button>
          </div>
        </div>

        {/* Data Assumptions & Missing Data Flags */}
        {audit.dataAssumptions.length > 0 && (
          <div className="mt-6 pt-5 border-t border-[#E8E2F0] dark:border-[#2C283B] space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-700 dark:text-slate-300">
              <Info className="w-4 h-4 text-accent shrink-0" aria-hidden="true" />
              <span>Data Assumptions &amp; Missing-Data Notes</span>
            </div>
            <ul className="grid grid-cols-1 md:grid-cols-2 gap-x-6 gap-y-1.5 text-xs text-slate-600 dark:text-slate-400 list-disc pl-5">
              {audit.dataAssumptions.map((item, idx) => (
                <li key={idx} className="leading-relaxed">
                  {item}
                </li>
              ))}
            </ul>
          </div>
        )}
      </section>

      {/* 8 Category Scores */}
      <section className="bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex items-baseline justify-between gap-4">
          <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100">
            Category Breakdown
          </h2>
          <span className="text-xs text-slate-500 dark:text-slate-400">8 audit dimensions</span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 gap-x-8 gap-y-6">
          {CATEGORY_META.map(({ key, label }) => {
            const detail = audit.categoryScores[key];
            const score = Math.max(0, Math.min(100, Math.round(detail.score)));
            return (
              <div key={key} className="space-y-2 pb-4 border-b border-slate-100 dark:border-slate-800/80 last:border-b-0">
                <div className="flex items-baseline justify-between gap-3">
                  <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">{label}</span>
                  <span className={`font-mono text-sm font-bold tabular-nums ${getScoreTone(score)}`}>
                    {score}/100
                  </span>
                </div>
                <div className="w-full h-2 bg-[#F3EFFA] dark:bg-[#14121E] rounded-full overflow-hidden">
                  <div
                    className={`h-full rounded-full transition-all duration-300 ${getBarTone(score)}`}
                    style={{ width: `${score}%` }}
                  />
                </div>
                <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 leading-relaxed">
                  {detail.rationale}
                </p>
                <p className="text-xs text-slate-500 dark:text-slate-400 leading-relaxed">
                  Evidence: {detail.evidence}
                </p>
                {detail.dependsOnMissingData && (
                  <p className="text-xs text-amber-700 dark:text-amber-400 flex items-start gap-1.5">
                    <AlertTriangle className="w-3.5 h-3.5 mt-0.5 shrink-0" aria-hidden="true" />
                    <span>
                      Depends on missing data{detail.missingDataNote ? `: ${detail.missingDataNote}` : ''}
                    </span>
                  </p>
                )}
              </div>
            );
          })}
        </div>
      </section>

      {/* Quick Wins + Strengths */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-5 sm:p-7 space-y-4">
          <div className="flex items-baseline justify-between gap-4">
            <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100">
              Quick Wins This Week
            </h2>
            <span className="font-mono text-xs tabular-nums text-slate-500 dark:text-slate-400">
              {completedQuickWins.length}/{audit.quickWins.length} done
            </span>
          </div>

          <div className="divide-y divide-slate-100 dark:divide-slate-800">
            {audit.quickWins.slice(0, 5).map((qw) => {
              const checked = completedQuickWins.includes(qw.id);
              return (
                <label
                  key={qw.id}
                  className="flex items-start gap-3 py-3.5 cursor-pointer group"
                >
                  <input
                    type="checkbox"
                    checked={checked}
                    onChange={() => onToggleQuickWin(qw.id)}
                    className="mt-0.5 w-4 h-4 rounded border-slate-300 dark:border-slate-600 accent-indigo-600 shrink-0"
                  />
                  <div className="space-y-0.5">
                    <div
                      className={`text-sm font-medium transition-colors ${
                        checked
                          ? 'line-through text-slate-400 dark:text-slate-500'
                          : 'text-slate-900 dark:text-slate-100'
                      }`}
                    >
                      {qw.action}
                    </div>
                    <div className="text-xs text-slate-500 dark:text-slate-400">Impact: {qw.impact}</div>
                  </div>
                </label>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-5 bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-5 sm:p-7 space-y-4">
          <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100">
            Account Strengths
          </h2>
          <ul className="space-y-3">
            {audit.strengths.map((s, idx) => (
              <li key={idx} className="flex items-start gap-2.5 text-sm text-slate-700 dark:text-slate-300">
                <CheckCircle2 className="w-4 h-4 text-emerald-600 dark:text-emerald-400 mt-0.5 shrink-0" aria-hidden="true" />
                <span className="leading-relaxed">{s}</span>
              </li>
            ))}
          </ul>
        </section>
      </div>

      {/* Prioritised Issues (Filterable by Severity) */}
      <section className="bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-5 sm:p-7 space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100">
              Prioritised Issues &amp; Fixes
            </h2>
            <p className="text-xs text-slate-500 dark:text-slate-400 mt-0.5">
              Showing {filteredIssues.length} of {audit.issues.length} findings
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-1 p-1 bg-[#F3EFFA] dark:bg-[#14121E] rounded-xl">
            {(['all', 'critical', 'high', 'medium', 'low'] as const).map((sev) => (
              <button
                key={sev}
                type="button"
                onClick={() => setSeverityFilter(sev)}
                className={`min-h-[34px] px-3 py-1 rounded-lg text-xs font-medium capitalize transition-colors whitespace-nowrap ${
                  severityFilter === sev
                    ? 'bg-white dark:bg-slate-900 text-slate-900 dark:text-slate-100 shadow-xs'
                    : 'text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100'
                }`}
              >
                {sev}
              </button>
            ))}
          </div>
        </div>

        {filteredIssues.length === 0 ? (
          <p className="text-sm text-slate-500 dark:text-slate-400 py-4">No issues match this severity filter.</p>
        ) : (
          <div className="divide-y divide-slate-200 dark:divide-slate-800">
            {filteredIssues.map((issue) => {
              const sevStyle = getSeverityStyle(issue.severity);
              return (
                <div key={issue.id} className="py-4 first:pt-1 last:pb-1 space-y-1.5">
                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <span className={`font-semibold uppercase tracking-wide ${sevStyle.className}`}>
                      {sevStyle.label}
                    </span>
                    {issue.dependsOnMissingData && (
                      <>
                        <span className="text-slate-300 dark:text-slate-700" aria-hidden="true">
                          ·
                        </span>
                        <span className="text-amber-700 dark:text-amber-400">Depends on missing data</span>
                      </>
                    )}
                  </div>
                  <p className="text-sm font-medium text-slate-900 dark:text-slate-100">{issue.description}</p>
                  <p className="text-sm text-slate-600 dark:text-slate-400 leading-relaxed">
                    Recommended fix: {issue.recommendedFix}
                  </p>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Strategic Blueprint: Pillars, Format Mix & Cadence */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-7 bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-5 sm:p-7 space-y-5">
          <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100">
            Recommended Content Pillars
          </h2>
          <div className="space-y-4">
            {audit.contentPillars.map((pillar, idx) => {
              const palette = PILLAR_PALETTES[idx % PILLAR_PALETTES.length];
              return (
                <div
                  key={pillar.id}
                  className="p-4 rounded-xl border border-[#E8E2F0] dark:border-[#2C283B] space-y-2"
                >
                  <div className="flex items-center gap-2.5">
                    <span className={`w-2.5 h-2.5 rounded-full shrink-0 ${palette.dot}`} aria-hidden="true" />
                    <h3 className="font-display text-base font-semibold text-slate-900 dark:text-slate-100">
                      {pillar.name}
                    </h3>
                  </div>
                  <p className="text-sm text-slate-600 dark:text-slate-400">{pillar.purpose}</p>
                  <div className="text-xs text-slate-500 dark:text-slate-400">
                    Topics: {pillar.exampleTopics.join(' · ')}
                  </div>
                </div>
              );
            })}
          </div>
        </section>

        <section className="lg:col-span-5 bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-5 sm:p-7 space-y-6">
          <div className="space-y-3">
            <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100">
              Format Mix &amp; Cadence
            </h2>

            {/* Stacked pastel visual bar */}
            <div className="w-full h-3 rounded-full overflow-hidden flex bg-[#F1ECF9] dark:bg-[#262236]">
              <div style={{ width: `${audit.formatMix.reelsPct}%` }} className="bg-[#B8A7F8]" />
              <div style={{ width: `${audit.formatMix.carouselsPct}%` }} className="bg-[#9CE2CB]" />
              <div style={{ width: `${audit.formatMix.imagesPct}%` }} className="bg-[#F9C6A5]" />
              <div style={{ width: `${audit.formatMix.storiesPct}%` }} className="bg-[#B6D9F7]" />
            </div>

            <div className="grid grid-cols-2 gap-2 text-xs">
              <div className="flex items-center justify-between py-1 border-b border-[#EDE7F5] dark:border-[#292538]">
                <span className="flex items-center gap-2 text-[#4B465C] dark:text-[#D5CFE6]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#B8A7F8]" /> Reels
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {audit.formatMix.reelsPct}% ({audit.postingCadence.reelsPerWeek}/wk)
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[#EDE7F5] dark:border-[#292538]">
                <span className="flex items-center gap-2 text-[#4B465C] dark:text-[#D5CFE6]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#9CE2CB]" /> Carousels
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {audit.formatMix.carouselsPct}% ({audit.postingCadence.carouselsPerWeek}/wk)
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[#EDE7F5] dark:border-[#292538]">
                <span className="flex items-center gap-2 text-[#4B465C] dark:text-[#D5CFE6]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#F9C6A5]" /> Images
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {audit.formatMix.imagesPct}% ({audit.postingCadence.imagesPerWeek}/wk)
                </span>
              </div>
              <div className="flex items-center justify-between py-1 border-b border-[#EDE7F5] dark:border-[#292538]">
                <span className="flex items-center gap-2 text-[#4B465C] dark:text-[#D5CFE6]">
                  <span className="w-2.5 h-2.5 rounded-full bg-[#B6D9F7]" /> Stories
                </span>
                <span className="font-mono font-semibold tabular-nums">
                  {audit.formatMix.storiesPct}% ({audit.postingCadence.storiesPerWeek}/wk)
                </span>
              </div>
            </div>

            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {audit.formatMix.rationale}
            </p>
          </div>

          <div className="pt-4 border-t border-[#E8E2F0] dark:border-[#2C283B] space-y-2">
            <div className="flex items-baseline justify-between">
              <span className="text-sm font-semibold text-slate-900 dark:text-slate-100">Weekly Feed Target</span>
              <span className="font-mono text-sm font-bold tabular-nums text-accent">
                {audit.postingCadence.totalFeedPostsPerWeek} posts/week
              </span>
            </div>
            <p className="text-xs text-slate-600 dark:text-slate-400">
              Best days:{' '}
              {audit.postingCadence.bestDays.length > 0
                ? audit.postingCadence.bestDays.join(' · ')
                : 'Not enough timestamped data to determine'}
            </p>
            <p className="text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
              {audit.postingCadence.rationale}
            </p>
            {(audit.formatMix.dependsOnMissingData || audit.postingCadence.dependsOnMissingData) && (
              <p className="text-xs text-amber-700 dark:text-amber-400 flex items-center gap-1.5">
                <AlertTriangle className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>Cadence/mix includes assumptions due to limited post history.</span>
              </p>
            )}
          </div>
        </section>
      </div>

      {/* Hashtag Strategy & Caption Formula */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6">
        <section className="lg:col-span-5 bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-5 sm:p-7 space-y-4">
          <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100">
            Hashtag Strategy
          </h2>
          <div className="space-y-3 text-xs">
            <div>
              <div className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Broad Discovery Tags</div>
              <div className="font-mono text-slate-600 dark:text-slate-400 leading-relaxed">
                {audit.hashtagStrategy.broadTags.join(' ')}
              </div>
            </div>
            <div>
              <div className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Niche Community Tags</div>
              <div className="font-mono text-slate-600 dark:text-slate-400 leading-relaxed">
                {audit.hashtagStrategy.nicheTags.join(' ')}
              </div>
            </div>
            <div>
              <div className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Branded Tags</div>
              <div className="font-mono text-slate-600 dark:text-slate-400 leading-relaxed">
                {audit.hashtagStrategy.brandedTags.join(' ')}
              </div>
            </div>
            <div className="pt-2 border-t border-slate-100 dark:border-slate-800">
              <div className="font-semibold text-slate-800 dark:text-slate-200 mb-1">Rotation Guidance</div>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                {audit.hashtagStrategy.rotationGuidance}
              </p>
            </div>
          </div>
        </section>

        <section className="lg:col-span-7 bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-5 sm:p-7 space-y-5">
          <h2 className="font-display text-lg sm:text-xl font-semibold text-slate-900 dark:text-slate-100">
            Caption Formula &amp; Examples
          </h2>

          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
            <div className="p-3.5 rounded-xl bg-[#F6F3FB] dark:bg-[#221F32] border border-[#E8E2F0] dark:border-[#2C283B] space-y-1">
              <div className="font-semibold text-slate-900 dark:text-slate-100">1. Hook</div>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                {audit.captionFormula.hookGuidance}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F6F3FB] dark:bg-[#221F32] border border-[#E8E2F0] dark:border-[#2C283B] space-y-1">
              <div className="font-semibold text-slate-900 dark:text-slate-100">2. Body</div>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                {audit.captionFormula.bodyGuidance}
              </p>
            </div>
            <div className="p-3.5 rounded-xl bg-[#F6F3FB] dark:bg-[#221F32] border border-[#E8E2F0] dark:border-[#2C283B] space-y-1">
              <div className="font-semibold text-slate-900 dark:text-slate-100">3. CTA</div>
              <p className="text-slate-600 dark:text-slate-400 leading-relaxed">
                {audit.captionFormula.ctaGuidance}
              </p>
            </div>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {audit.captionFormula.exampleCaptions.slice(0, 2).map((ex, idx) => (
              <div
                key={idx}
                className="p-4 rounded-xl border border-[#E8E2F0] dark:border-[#2C283B] flex flex-col justify-between gap-3"
              >
                <div className="space-y-2">
                  <div className="text-xs font-semibold text-accent">{ex.title}</div>
                  <p className="text-xs sm:text-sm text-slate-700 dark:text-slate-300 whitespace-pre-line leading-relaxed">
                    {ex.fullCaption}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => handleCopyCaption(ex.fullCaption, idx)}
                  className="self-start inline-flex items-center gap-1.5 text-xs font-medium text-slate-600 dark:text-slate-400 hover:text-slate-900 dark:hover:text-slate-100"
                >
                  {copiedIdx === idx ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-600" />
                      <span>Copied</span>
                    </>
                  ) : (
                    <>
                      <Copy className="w-3.5 h-3.5" />
                      <span>Copy caption</span>
                    </>
                  )}
                </button>
              </div>
            ))}
          </div>
        </section>
      </div>

      {/* Competitor Notes (Conditional) */}
      <section className="bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-5 sm:p-7 space-y-2">
        <h2 className="font-display text-lg font-semibold text-slate-900 dark:text-slate-100">
          Competitor Notes
        </h2>
        {hasCompetitors ? (
          <div className="space-y-2">
            <div className="text-xs font-mono text-slate-500 dark:text-slate-400">
              Referenced handles: {profile.competitorHandles}
            </div>
            <p className="text-sm text-slate-700 dark:text-slate-300 leading-relaxed whitespace-pre-line">
              {audit.competitorNotes}
            </p>
          </div>
        ) : (
          <p className="text-sm text-slate-500 dark:text-slate-400">
            Not provided — add competitor handles on the Setup screen to include positioning notes.
          </p>
        )}
      </section>
    </div>
  );
}
