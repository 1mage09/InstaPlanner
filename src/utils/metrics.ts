import type {
  CalendarEntry,
  DataCompletenessReport,
  EngagementComputation,
  EntryChecklist,
  PostItem,
  ProfileDetails,
} from '../types';

export function computeEngagementMetrics(
  profile: ProfileDetails,
  posts: PostItem[]
): EngagementComputation {
  if (posts.length === 0) {
    return {
      byFollowersPct: null,
      byReachPct: null,
      formulaDescription: 'Not provided (no posts imported yet)',
      postsWithInteractions: 0,
      postsWithReach: 0,
      avgInteractionsPerPost: null,
    };
  }

  let totalInteractions = 0;
  let postsWithInteractions = 0;

  let reachInteractions = 0;
  let totalReach = 0;
  let postsWithReach = 0;

  for (const p of posts) {
    const hasAnyInteraction =
      p.likes !== null || p.comments !== null || p.saves !== null || p.shares !== null;
    if (hasAnyInteraction) {
      const sum = (p.likes ?? 0) + (p.comments ?? 0) + (p.saves ?? 0) + (p.shares ?? 0);
      totalInteractions += sum;
      postsWithInteractions++;

      if (p.reach !== null && p.reach > 0) {
        reachInteractions += sum;
        totalReach += p.reach;
        postsWithReach++;
      }
    }
  }

  const avgInteractionsPerPost =
    postsWithInteractions > 0 ? totalInteractions / postsWithInteractions : null;

  const byReachPct =
    postsWithReach > 0 && totalReach > 0
      ? Number(((reachInteractions / totalReach) * 100).toFixed(2))
      : null;

  const byFollowersPct =
    avgInteractionsPerPost !== null &&
    profile.followerCount !== null &&
    profile.followerCount > 0
      ? Number(((avgInteractionsPerPost / profile.followerCount) * 100).toFixed(2))
      : null;

  const formulaParts: string[] = [];
  if (byReachPct !== null) {
    formulaParts.push(
      `ER by Reach = Sum(Likes + Comments + Saves + Shares) / Sum(Reach) × 100 across ${postsWithReach} posts with reach`
    );
  }
  if (byFollowersPct !== null) {
    formulaParts.push(
      `ER by Followers = Avg(Likes + Comments + Saves + Shares across ${postsWithInteractions} posts) / Followers (${profile.followerCount?.toLocaleString()}) × 100`
    );
  }

  return {
    byFollowersPct,
    byReachPct,
    formulaDescription:
      formulaParts.length > 0
        ? formulaParts.join(' · ')
        : 'Not provided (requires follower count or post reach + interaction counts)',
    postsWithInteractions,
    postsWithReach,
    avgInteractionsPerPost:
      avgInteractionsPerPost !== null ? Number(avgInteractionsPerPost.toFixed(1)) : null,
  };
}

export function computeDataCompleteness(
  profile: ProfileDetails,
  posts: PostItem[]
): DataCompletenessReport {
  const checks: Array<{ label: string; ok: boolean }> = [
    { label: 'Instagram Handle', ok: profile.username.trim().length > 0 },
    { label: 'Profile URL', ok: profile.profileUrl.trim().length > 0 },
    { label: 'Display Name', ok: profile.displayName.trim().length > 0 },
    { label: 'Category', ok: profile.category.trim().length > 0 },
    { label: 'Bio Text', ok: profile.bioText.trim().length > 0 },
    { label: 'Website / Link-in-Bio', ok: profile.websiteUrl.trim().length > 0 },
    { label: 'Follower Count', ok: profile.followerCount !== null },
    { label: 'Following Count', ok: profile.followingCount !== null },
    { label: 'Post Count', ok: profile.postCount !== null },
    { label: 'Business Goals', ok: profile.businessGoals.length > 0 },
    { label: 'Target Audience', ok: profile.targetAudience.trim().length > 0 },
    { label: 'Brand Tone', ok: profile.brandTone.length > 0 },
    { label: 'Competitor Handles', ok: profile.competitorHandles.trim().length > 0 },
    { label: 'Recent Posts (at least 1)', ok: posts.length > 0 },
    { label: 'Post Likes', ok: posts.some((p) => p.likes !== null) },
    { label: 'Post Comments', ok: posts.some((p) => p.comments !== null) },
    { label: 'Post Saves', ok: posts.some((p) => p.saves !== null) },
    { label: 'Post Shares', ok: posts.some((p) => p.shares !== null) },
    { label: 'Post Reach', ok: posts.some((p) => p.reach !== null) },
    { label: 'Post Impressions', ok: posts.some((p) => p.impressions !== null) },
  ];

  const suppliedCount = checks.filter((c) => c.ok).length;
  const totalCount = checks.length;
  const percentage = Math.round((suppliedCount / totalCount) * 100);
  const missingFields = checks.filter((c) => !c.ok).map((c) => c.label);

  return {
    suppliedCount,
    totalCount,
    percentage,
    missingFields,
    hasPosts: posts.length > 0,
    hasCompetitors: profile.competitorHandles.trim().length > 0,
  };
}

export function createDefaultChecklist(): EntryChecklist {
  return {
    scriptWritten: false,
    footageShot: false,
    graphicsMade: false,
    captionProofread: false,
    hashtagsChecked: false,
    linkInBioUpdated: false,
  };
}

export const CHECKLIST_LABELS: Array<{ key: keyof EntryChecklist; label: string }> = [
  { key: 'scriptWritten', label: 'Script written' },
  { key: 'footageShot', label: 'Footage shot' },
  { key: 'graphicsMade', label: 'Graphics made' },
  { key: 'captionProofread', label: 'Caption proofread' },
  { key: 'hashtagsChecked', label: 'Hashtags checked' },
  { key: 'linkInBioUpdated', label: 'Link-in-bio updated' },
];

export function extractHandleFromInstagramUrl(rawUrl: string): string | null {
  const trimmed = rawUrl.trim();
  if (!trimmed) return null;
  const match = trimmed.match(/(?:instagram\.com|instagr\.am)\/([A-Za-z0-9._]+)\/?/i);
  if (match && match[1]) {
    const seg = match[1].toLowerCase();
    if (!['p', 'reel', 'reels', 'stories', 'explore', 'accounts'].includes(seg)) {
      return match[1];
    }
  }
  return null;
}

export const PILLAR_PALETTES = [
  {
    dot: 'bg-[#9F8DF4] dark:bg-[#B9AAFA]',
    text: 'text-[#4F3EA3] dark:text-[#D5CBFE]',
    surface: 'bg-[#F3EFFD] dark:bg-[#231E3A] border-[#DFD6FA] dark:border-[#39315C]',
  },
  {
    dot: 'bg-[#74CEB2] dark:bg-[#93DEC6]',
    text: 'text-[#186951] dark:text-[#B5ECDA]',
    surface: 'bg-[#ECF9F4] dark:bg-[#172C26] border-[#C9EDE1] dark:border-[#294D42]',
  },
  {
    dot: 'bg-[#F4B08B] dark:bg-[#F7C2A4]',
    text: 'text-[#8F431B] dark:text-[#FCD6C0]',
    surface: 'bg-[#FEF3EC] dark:bg-[#2E2019] border-[#F9D9C6] dark:border-[#4F362A]',
  },
  {
    dot: 'bg-[#EE9BB2] dark:bg-[#F4B3C5]',
    text: 'text-[#92324F] dark:text-[#F9CAD8]',
    surface: 'bg-[#FDF0F4] dark:bg-[#2E1B22] border-[#F8D0DC] dark:border-[#4F2D39]',
  },
  {
    dot: 'bg-[#89C2F2] dark:bg-[#A6D3F7]',
    text: 'text-[#1E5C94] dark:text-[#C4E2FA]',
    surface: 'bg-[#EEF6FE] dark:bg-[#182638] border-[#CCE2FA] dark:border-[#2B4361]',
  },
];

export function getPillarPalette(pillarName: string, pillarNames: string[]) {
  const idx = pillarNames.findIndex((p) => p.toLowerCase() === pillarName.toLowerCase());
  const safeIdx = idx >= 0 ? idx % PILLAR_PALETTES.length : Math.abs(hashString(pillarName)) % PILLAR_PALETTES.length;
  return PILLAR_PALETTES[safeIdx];
}

function hashString(str: string): number {
  let h = 0;
  for (let i = 0; i < str.length; i++) {
    h = (h << 5) - h + str.charCodeAt(i);
    h |= 0;
  }
  return h;
}

function escapeCsvCell(value: string): string {
  const s = value ?? '';
  if (/[",\n\r]/.test(s)) {
    return `"${s.replace(/"/g, '""')}"`;
  }
  return s;
}

export function buildCalendarCsv(entries: CalendarEntry[]): string {
  const headers = [
    'Date',
    'Day of Week',
    'Time Slot',
    'Format',
    'Pillar',
    'Working Title',
    'Hook',
    'Caption Draft',
    'Hashtags',
    'CTA',
    'Visual Brief',
    'Status',
    'Checklist Done',
    'Notes',
  ];

  const rows = entries.map((e) => {
    const doneCount = Object.values(e.checklist).filter(Boolean).length;
    return [
      e.date,
      e.dayOfWeek,
      e.timeSlot,
      e.format,
      e.pillar,
      e.workingTitle,
      e.hook,
      e.captionDraft,
      e.hashtags.join(' '),
      e.cta,
      e.visualBrief,
      e.status,
      `${doneCount}/6`,
      e.notes,
    ]
      .map((cell) => escapeCsvCell(String(cell)))
      .join(',');
  });

  return [headers.join(','), ...rows].join('\n');
}

function parseTimeSlotTo24h(slot: string): { hour: number; minute: number } {
  const match = slot.trim().match(/^(\d{1,2})(?::(\d{2}))?\s*(am|pm)?$/i);
  if (!match) return { hour: 9, minute: 0 };
  let hour = Number(match[1]);
  const minute = match[2] ? Number(match[2]) : 0;
  const meridiem = match[3]?.toLowerCase();
  if (meridiem === 'pm' && hour < 12) hour += 12;
  if (meridiem === 'am' && hour === 12) hour = 0;
  return {
    hour: Math.max(0, Math.min(23, hour)),
    minute: Math.max(0, Math.min(59, minute)),
  };
}

function escapeIcsText(text: string): string {
  return (text || '')
    .replace(/\\/g, '\\\\')
    .replace(/\n/g, '\\n')
    .replace(/,/g, '\\,')
    .replace(/;/g, '\\;');
}

export function buildCalendarIcs(entries: CalendarEntry[], accountHandle: string): string {
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Instagram Audit & Content Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
  ];

  const nowStamp = new Date().toISOString().replace(/[-:]/g, '').split('.')[0] + 'Z';

  for (const e of entries) {
    const cleanDate = e.date.replace(/-/g, '');
    if (!/^\d{8}$/.test(cleanDate)) continue;
    const { hour, minute } = parseTimeSlotTo24h(e.timeSlot);
    const startStr = `${cleanDate}T${String(hour).padStart(2, '0')}${String(minute).padStart(2, '0')}00`;
    const endHour = (hour + 1) % 24;
    const endStr = `${cleanDate}T${String(endHour).padStart(2, '0')}${String(minute).padStart(2, '0')}00`;

    const desc = [
      `Account: @${accountHandle || 'instagram'}`,
      `Format: ${e.format} | Pillar: ${e.pillar} | Status: ${e.status}`,
      `Hook: ${e.hook}`,
      `Caption: ${e.captionDraft}`,
      `CTA: ${e.cta}`,
      `Hashtags: ${e.hashtags.join(' ')}`,
      `Visual Brief: ${e.visualBrief}`,
      e.notes ? `Notes: ${e.notes}` : '',
    ]
      .filter(Boolean)
      .join('\n\n');

    lines.push('BEGIN:VEVENT');
    lines.push(`UID:${e.id}@instaauditplanner`);
    lines.push(`DTSTAMP:${nowStamp}`);
    lines.push(`DTSTART:${startStr}`);
    lines.push(`DTEND:${endStr}`);
    lines.push(`SUMMARY:${escapeIcsText(`[${e.format}] ${e.workingTitle}`)}`);
    lines.push(`DESCRIPTION:${escapeIcsText(desc)}`);
    lines.push('END:VEVENT');
  }

  lines.push('END:VCALENDAR');
  return lines.join('\r\n');
}

export function triggerFileDownload(filename: string, content: string, mimeType: string) {
  const blob = new Blob([content], { type: mimeType });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  document.body.removeChild(a);
  URL.revokeObjectURL(url);
}
