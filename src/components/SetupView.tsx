import { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Database,
  Download,
  Eraser,
  ImagePlus,
  Loader2,
  Plus,
  RefreshCw,
  Trash2,
  Upload,
} from 'lucide-react';
import {
  BRAND_TONE_OPTIONS,
  BUSINESS_GOAL_OPTIONS,
  CSV_TEMPLATE_CONTENT,
  EMPTY_PROFILE,
  SAMPLE_PROFILE,
  parseImportedPosts,
} from '../data/sampleData';
import type {
  DataCompletenessReport,
  EngagementComputation,
  ExtractedProfileSnippet,
  ExtractedScreenshotPost,
  PostFormat,
  PostItem,
  ProfileDetails,
  ScreenshotExtractionResponse,
  UploadedScreenshot,
} from '../types';
import { extractHandleFromInstagramUrl, triggerFileDownload } from '../utils/metrics';
import { FormatIcon } from './FormatIcon';

interface SetupViewProps {
  profile: ProfileDetails;
  posts: PostItem[];
  completeness: DataCompletenessReport;
  engagement: EngagementComputation;
  language: string;
  isAuditing: boolean;
  onChangeProfile: (next: ProfileDetails) => void;
  onChangePosts: (next: PostItem[]) => void;
  onLoadSample: () => void;
  onStartMinimal: () => void;
  onRunAudit: (override?: { profile?: ProfileDetails; posts?: PostItem[] }) => void;
}

const FORMAT_OPTIONS: PostFormat[] = ['Reel', 'Carousel', 'Image', 'Story'];

async function resizeImageToBase64(file: File): Promise<{ dataUrl: string; base64: string; mimeType: string }> {
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onerror = () => reject(new Error(`Failed to read ${file.name}`));
    reader.onload = () => {
      const result = String(reader.result || '');
      const img = new Image();
      img.onerror = () => {
        const base64 = result.split(',')[1] || '';
        resolve({ dataUrl: result, base64, mimeType: file.type || 'image/png' });
      };
      img.onload = () => {
        const maxDim = 1400;
        let { width, height } = img;
        if (width > maxDim || height > maxDim) {
          const scale = Math.min(maxDim / width, maxDim / height);
          width = Math.round(width * scale);
          height = Math.round(height * scale);
        }
        const canvas = document.createElement('canvas');
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        if (!ctx) {
          const base64 = result.split(',')[1] || '';
          resolve({ dataUrl: result, base64, mimeType: file.type || 'image/png' });
          return;
        }
        ctx.drawImage(img, 0, 0, width, height);
        const outMime = file.type === 'image/png' ? 'image/png' : 'image/jpeg';
        const dataUrl = canvas.toDataURL(outMime, 0.86);
        const base64 = dataUrl.split(',')[1] || '';
        resolve({ dataUrl, base64, mimeType: outMime });
      };
      img.src = result;
    };
    reader.readAsDataURL(file);
  });
}

function parseOptionalInt(raw: string): number | null {
  const cleaned = raw.trim().replace(/,/g, '');
  if (!cleaned) return null;
  const n = Number(cleaned);
  return Number.isFinite(n) && n >= 0 ? Math.round(n) : null;
}

export function SetupView({
  profile,
  posts,
  completeness,
  engagement,
  language,
  isAuditing,
  onChangeProfile,
  onChangePosts,
  onLoadSample,
  onStartMinimal,
  onRunAudit,
}: SetupViewProps) {
  const [minimalAuditOnly, setMinimalAuditOnly] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);
  const [importText, setImportText] = useState('');
  const [importError, setImportError] = useState<string | null>(null);
  const [importNotice, setImportNotice] = useState<string | null>(null);
  const [customGoal, setCustomGoal] = useState('');
  const [customTone, setCustomTone] = useState('');

  // Screenshot extraction state
  const [screenshots, setScreenshots] = useState<UploadedScreenshot[]>([]);
  const [isExtracting, setIsExtracting] = useState(false);
  const [extractError, setExtractError] = useState<string | null>(null);
  const [extractedProfile, setExtractedProfile] = useState<ExtractedProfileSnippet | null>(null);
  const [extractedRows, setExtractedRows] = useState<ExtractedScreenshotPost[]>([]);
  const [applyNotice, setApplyNotice] = useState<string | null>(null);

  const postFileInputRef = useRef<HTMLInputElement | null>(null);
  const screenshotInputRef = useRef<HTMLInputElement | null>(null);

  const isSampleProfileActive =
    profile.username === SAMPLE_PROFILE.username &&
    profile.displayName === SAMPLE_PROFILE.displayName &&
    profile.bioText === SAMPLE_PROFILE.bioText;

  const handleQuickUsernameChange = (raw: string) => {
    setQuickError(null);
    const cleanHandle = raw.replace(/^@/, '');
    if (isSampleProfileActive && cleanHandle !== SAMPLE_PROFILE.username) {
      // Clear untouched sample details when switching to a fresh brand handle
      onChangeProfile({
        ...EMPTY_PROFILE,
        username: cleanHandle,
        profileUrl: cleanHandle ? `https://www.instagram.com/${cleanHandle}/` : '',
      });
      onChangePosts([]);
      return;
    }
    onChangeProfile({
      ...profile,
      username: cleanHandle,
    });
  };

  const handleQuickUrlChange = (rawUrl: string) => {
    setQuickError(null);
    const extracted = extractHandleFromInstagramUrl(rawUrl);
    if (isSampleProfileActive && rawUrl !== SAMPLE_PROFILE.profileUrl) {
      onChangeProfile({
        ...EMPTY_PROFILE,
        profileUrl: rawUrl,
        username: extracted || '',
      });
      onChangePosts([]);
      return;
    }
    onChangeProfile({
      ...profile,
      profileUrl: rawUrl,
      username: profile.username.trim() ? profile.username : extracted || '',
    });
  };

  const handleQuickRunAudit = () => {
    const hasHandle = profile.username.trim().length > 0;
    const hasUrl = profile.profileUrl.trim().length > 0;
    if (!hasHandle && !hasUrl && posts.length === 0) {
      setQuickError('Enter an Instagram handle or profile URL to run an audit.');
      return;
    }
    setQuickError(null);

    if (minimalAuditOnly) {
      const minimalProfile: ProfileDetails = {
        ...EMPTY_PROFILE,
        username: profile.username.trim(),
        profileUrl: profile.profileUrl.trim(),
      };
      onRunAudit({ profile: minimalProfile, posts: [] });
      return;
    }

    onRunAudit();
  };

  const toggleArrayValue = (arr: string[], value: string): string[] =>
    arr.includes(value) ? arr.filter((v) => v !== value) : [...arr, value];

  const handleAddCustomGoal = () => {
    const trimmed = customGoal.trim();
    if (!trimmed) return;
    if (!profile.businessGoals.includes(trimmed)) {
      onChangeProfile({ ...profile, businessGoals: [...profile.businessGoals, trimmed] });
    }
    setCustomGoal('');
  };

  const handleAddCustomTone = () => {
    const trimmed = customTone.trim();
    if (!trimmed) return;
    if (!profile.brandTone.includes(trimmed)) {
      onChangeProfile({ ...profile, brandTone: [...profile.brandTone, trimmed] });
    }
    setCustomTone('');
  };

  const handleDownloadTemplate = () => {
    triggerFileDownload('instagram-posts-template.csv', CSV_TEMPLATE_CONTENT, 'text/csv;charset=utf-8');
  };

  const handleImportFromText = (mode: 'replace' | 'append') => {
    setImportError(null);
    setImportNotice(null);
    const { posts: parsed, error } = parseImportedPosts(importText);
    if (error) {
      setImportError(error);
      return;
    }
    const next = mode === 'replace' ? parsed : [...posts, ...parsed];
    onChangePosts(next);
    setImportNotice(`Imported ${parsed.length} post${parsed.length === 1 ? '' : 's'}.`);
    setImportText('');
  };

  const handlePostFileUpload = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setImportError(null);
    setImportNotice(null);
    const file = files[0];
    try {
      const text = await file.text();
      const { posts: parsed, error } = parseImportedPosts(text);
      if (error) {
        setImportError(error);
        return;
      }
      onChangePosts(parsed);
      setImportNotice(`Loaded ${parsed.length} posts from ${file.name}.`);
    } catch {
      setImportError(`Could not read ${file.name}.`);
    }
    if (postFileInputRef.current) postFileInputRef.current.value = '';
  };

  const handleAddBlankPost = () => {
    const today = new Date().toISOString().slice(0, 10);
    const blank: PostItem = {
      id: `manual-${Date.now()}`,
      date: today,
      postType: 'Reel',
      caption: '',
      hashtags: '',
      likes: null,
      comments: null,
      saves: null,
      shares: null,
      reach: null,
      impressions: null,
    };
    onChangePosts([blank, ...posts]);
  };

  const handleUpdatePostField = <K extends keyof PostItem>(id: string, key: K, value: PostItem[K]) => {
    onChangePosts(posts.map((p) => (p.id === id ? { ...p, [key]: value } : p)));
  };

  const handleDeletePost = (id: string) => {
    onChangePosts(posts.filter((p) => p.id !== id));
  };

  const handleScreenshotSelect = async (files: FileList | null) => {
    if (!files || files.length === 0) return;
    setExtractError(null);
    setApplyNotice(null);

    const remaining = 12 - screenshots.length;
    if (remaining <= 0) {
      setExtractError('Maximum of 12 screenshots reached. Remove one before adding another.');
      return;
    }

    const chosen = Array.from(files).slice(0, remaining);
    const processed: UploadedScreenshot[] = [];

    for (const file of chosen) {
      if (!file.type.startsWith('image/')) continue;
      try {
        const { dataUrl, mimeType } = await resizeImageToBase64(file);
        processed.push({
          id: `shot-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`,
          name: file.name,
          mimeType,
          dataUrl,
          sizeBytes: file.size,
        });
      } catch {
        setExtractError(`Could not process ${file.name}.`);
      }
    }

    if (processed.length > 0) {
      setScreenshots((prev) => [...prev, ...processed]);
    }
    if (screenshotInputRef.current) screenshotInputRef.current.value = '';
  };

  const handleExtractScreenshots = async () => {
    if (screenshots.length === 0) return;
    setIsExtracting(true);
    setExtractError(null);
    setApplyNotice(null);

    try {
      const payload = {
        language,
        images: screenshots.map((s) => ({
          name: s.name,
          mimeType: s.mimeType,
          base64: s.dataUrl.split(',')[1] || '',
        })),
      };

      const res = await fetch('/api/extract-screenshots', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });

      const data = (await res.json()) as ScreenshotExtractionResponse & { error?: string };
      if (!res.ok) {
        throw new Error(data.error || 'Screenshot extraction failed.');
      }

      setExtractedProfile(data.profile || null);
      const rows: ExtractedScreenshotPost[] = (data.posts || []).map((p, idx) => ({
        id: `ext-${Date.now()}-${idx}`,
        sourceImageName: p.sourceImageName || screenshots[idx]?.name || `Screenshot ${idx + 1}`,
        date: p.date || '',
        postType: p.postType || 'Image',
        caption: p.caption || '',
        hashtags: p.hashtags || '',
        likes: typeof p.likes === 'number' ? p.likes : null,
        comments: typeof p.comments === 'number' ? p.comments : null,
        saves: typeof p.saves === 'number' ? p.saves : null,
        shares: typeof p.shares === 'number' ? p.shares : null,
        reach: typeof p.reach === 'number' ? p.reach : null,
        impressions: typeof p.impressions === 'number' ? p.impressions : null,
        notes: p.notes || '',
      }));
      setExtractedRows(rows);
    } catch (err) {
      setExtractError(err instanceof Error ? err.message : 'Unable to extract screenshots.');
    } finally {
      setIsExtracting(false);
    }
  };

  const handleApplyExtracted = () => {
    const appliedSummary: string[] = [];

    if (extractedProfile) {
      const nextProfile = { ...profile };
      if (extractedProfile.username?.trim()) {
        const handle = extractedProfile.username.replace(/^@/, '').trim();
        nextProfile.username = handle;
        if (!nextProfile.profileUrl.trim()) {
          nextProfile.profileUrl = `https://www.instagram.com/${handle}/`;
        }
      }
      if (extractedProfile.displayName?.trim()) nextProfile.displayName = extractedProfile.displayName.trim();
      if (extractedProfile.category?.trim()) nextProfile.category = extractedProfile.category.trim();
      if (extractedProfile.bioText?.trim()) nextProfile.bioText = extractedProfile.bioText.trim();
      if (extractedProfile.websiteUrl?.trim()) nextProfile.websiteUrl = extractedProfile.websiteUrl.trim();
      if (typeof extractedProfile.followerCount === 'number') nextProfile.followerCount = extractedProfile.followerCount;
      if (typeof extractedProfile.followingCount === 'number') nextProfile.followingCount = extractedProfile.followingCount;
      if (typeof extractedProfile.postCount === 'number') nextProfile.postCount = extractedProfile.postCount;
      onChangeProfile(nextProfile);
      appliedSummary.push('updated profile metrics');
    }

    if (extractedRows.length > 0) {
      const converted: PostItem[] = extractedRows.map((r, idx) => ({
        id: `shot-post-${Date.now()}-${idx}`,
        date: r.date,
        postType: r.postType,
        caption: r.caption,
        hashtags: r.hashtags,
        likes: r.likes,
        comments: r.comments,
        saves: r.saves,
        shares: r.shares,
        reach: r.reach,
        impressions: r.impressions,
      }));
      onChangePosts([...converted, ...posts]);
      appliedSummary.push(`added ${converted.length} post row${converted.length === 1 ? '' : 's'}`);
    }

    setApplyNotice(
      appliedSummary.length > 0
        ? `Applied extracted data (${appliedSummary.join(' and ')}).`
        : 'No extracted fields to apply.'
    );
  };

  return (
    <div className="space-y-8">
      {/* Quick Audit Card (Minimal Input Entry + Run Audit Right Next To It) */}
      <section className="bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-5 sm:p-7 space-y-6">
        <div className="flex flex-col lg:flex-row lg:items-center lg:justify-between gap-4">
          <div className="space-y-1.5 max-w-2xl">
            <h1 className="font-display text-2xl sm:text-3xl font-bold tracking-tight text-[#1E1B2E] dark:text-[#F2EFF9] [text-wrap:balance]">
              Quick Instagram Audit
            </h1>
            <p className="text-sm sm:text-base text-[#5C5670] dark:text-[#ACA6C2] leading-relaxed">
              Start with just an Instagram handle or profile URL to run an instant baseline audit, or enrich below with
              bio details, post metrics, and screenshots.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={() => {
                setMinimalAuditOnly(false);
                onStartMinimal();
              }}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E8E2F0] dark:border-[#2C283B] bg-[#FAF8FC] dark:bg-[#13111C] text-xs font-medium text-[#4B465C] dark:text-[#D5CFE6] hover:bg-[#F1ECF9] dark:hover:bg-[#242033] transition-colors whitespace-nowrap"
            >
              <Eraser className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Minimal Blank</span>
            </button>
            <button
              type="button"
              onClick={() => {
                setMinimalAuditOnly(false);
                onLoadSample();
              }}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl border border-[#E8E2F0] dark:border-[#2C283B] bg-[#FAF8FC] dark:bg-[#13111C] text-xs font-medium text-[#4B465C] dark:text-[#D5CFE6] hover:bg-[#F1ECF9] dark:hover:bg-[#242033] transition-colors whitespace-nowrap"
            >
              <Database className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Load Sample</span>
            </button>
          </div>
        </div>

        {/* Inline Quick Audit Bar: Handle + Profile URL + Run Audit right next to it */}
        <div className="p-4 sm:p-5 rounded-2xl bg-[#F6F3FB] dark:bg-[#211E2F] border border-[#E6DDF7] dark:border-[#342F49] space-y-3">
          <div className="grid grid-cols-1 md:grid-cols-12 gap-3 items-end">
            <div className="md:col-span-4">
              <label
                htmlFor="quick-handle"
                className="block text-xs font-medium text-[#4B465C] dark:text-[#CBC5DF] mb-1.5"
              >
                Instagram Handle
              </label>
              <input
                id="quick-handle"
                type="text"
                value={profile.username}
                onChange={(e) => handleQuickUsernameChange(e.target.value)}
                placeholder="@yourbrand"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DFD6EF] dark:border-[#393351] bg-white dark:bg-[#14121E] text-sm text-[#1E1B2E] dark:text-[#F2EFF9] placeholder:text-[#9891AD] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
            </div>

            <div className="md:col-span-5">
              <label
                htmlFor="quick-profile-url"
                className="block text-xs font-medium text-[#4B465C] dark:text-[#CBC5DF] mb-1.5"
              >
                Instagram Profile URL
              </label>
              <input
                id="quick-profile-url"
                type="url"
                value={profile.profileUrl}
                onChange={(e) => handleQuickUrlChange(e.target.value)}
                placeholder="https://www.instagram.com/yourbrand/"
                className="w-full min-h-[44px] px-3.5 py-2 rounded-xl border border-[#DFD6EF] dark:border-[#393351] bg-white dark:bg-[#14121E] text-sm text-[#1E1B2E] dark:text-[#F2EFF9] placeholder:text-[#9891AD] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
              />
            </div>

            <div className="md:col-span-3">
              <button
                type="button"
                onClick={handleQuickRunAudit}
                disabled={isAuditing}
                className="w-full min-h-[44px] inline-flex items-center justify-center gap-2 px-5 py-2.5 rounded-xl bg-accent text-sm font-semibold transition-colors disabled:opacity-60 whitespace-nowrap shadow-xs"
              >
                {isAuditing ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Running Audit…</span>
                  </>
                ) : (
                  <>
                    <span>Run Audit</span>
                    <ArrowRight className="w-4 h-4" aria-hidden="true" />
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-2 pt-1">
            <label className="inline-flex items-center gap-2 text-xs text-[#5C5670] dark:text-[#B4AEC9] cursor-pointer">
              <input
                type="checkbox"
                checked={minimalAuditOnly}
                onChange={(e) => setMinimalAuditOnly(e.target.checked)}
                className="w-4 h-4 rounded border-[#CFC6E2] dark:border-[#453E60]"
                style={{ accentColor: 'var(--accent-text)' }}
              />
              <span>Minimal audit mode (run using only handle &amp; profile URL; skip optional fields below)</span>
            </label>
            <span className="text-[11px] font-mono text-[#6E6885] dark:text-[#9E97B5]">
              Missing metrics are never fabricated
            </span>
          </div>

          {quickError && (
            <div className="flex items-center gap-2 text-xs text-[#9E2A4B] dark:text-[#F8B4C6] bg-[#FDF0F4] dark:bg-[#2E1A22] border border-[#F6CED9] dark:border-[#4D2A37] rounded-xl px-3.5 py-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{quickError}</span>
            </div>
          )}
        </div>

        {/* Data Completeness + Calculated ER Strip */}
        <div className="pt-2 grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 space-y-2.5">
            <div className="flex items-center justify-between gap-4 text-sm">
              <span className="font-medium text-[#1E1B2E] dark:text-[#F2EFF9]">Data Completeness</span>
              <span className="font-mono tabular-nums text-xs sm:text-sm text-[#4B465C] dark:text-[#CBC5DF]">
                {completeness.suppliedCount}/{completeness.totalCount} fields · {completeness.percentage}%
              </span>
            </div>
            <div className="w-full h-2.5 bg-[#F1ECF9] dark:bg-[#262236] rounded-full overflow-hidden">
              <div
                className="h-full transition-all duration-300 rounded-full"
                style={{ width: `${completeness.percentage}%`, backgroundColor: 'var(--accent)' }}
              />
            </div>
            {completeness.missingFields.length > 0 ? (
              <p className="text-xs text-[#6E6885] dark:text-[#9E97B5] leading-relaxed">
                Not provided: {completeness.missingFields.join(' · ')}
              </p>
            ) : (
              <p className="text-xs text-[#1D735A] dark:text-[#9EE4CD] flex items-center gap-1.5">
                <CheckCircle2 className="w-3.5 h-3.5 shrink-0" aria-hidden="true" />
                <span>All core profile and post metrics supplied.</span>
              </p>
            )}
          </div>

          <div className="lg:col-span-5 lg:border-l lg:border-[#E8E2F0] lg:dark:border-[#2C283B] lg:pl-6 space-y-1.5">
            <div className="text-xs font-medium text-[#6E6885] dark:text-[#9E97B5]">
              Calculated Engagement Rate ({posts.length} posts)
            </div>
            <div className="flex flex-wrap items-baseline gap-x-4 gap-y-1">
              <div className="text-sm text-[#1E1B2E] dark:text-[#F2EFF9]">
                By Reach:{' '}
                <span className="font-mono font-semibold tabular-nums">
                  {engagement.byReachPct !== null ? `${engagement.byReachPct}%` : 'Not provided'}
                </span>
              </div>
              <span className="text-[#CFC6E2] dark:text-[#453E60]" aria-hidden="true">
                /
              </span>
              <div className="text-sm text-[#1E1B2E] dark:text-[#F2EFF9]">
                By Followers:{' '}
                <span className="font-mono font-semibold tabular-nums">
                  {engagement.byFollowersPct !== null ? `${engagement.byFollowersPct}%` : 'Not provided'}
                </span>
              </div>
            </div>
            <p className="text-xs font-mono text-[#6E6885] dark:text-[#9E97B5] leading-relaxed">
              {engagement.formulaDescription}
            </p>
          </div>
        </div>
      </section>

      {/* Section 01: Optional Profile Details Form */}
      <section
        id="setup-profile"
        className="bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-5 sm:p-7 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-baseline justify-between gap-2 pb-4 border-b border-[#E8E2F0] dark:border-[#2C283B]">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-[#1E1B2E] dark:text-[#F2EFF9]">
              01. Additional Profile Details (Optional)
            </h2>
            <p className="text-sm text-[#6E6885] dark:text-[#9E97B5] mt-0.5">
              Add bio text, counts, goals, audience, and competitors for a deeper diagnostic.
            </p>
          </div>
          <span className="text-xs text-[#6E6885] dark:text-[#9E97B5] font-mono">
            @{profile.username || 'Not provided'}
          </span>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
          <div>
            <label htmlFor="prof-display" className="block text-xs font-medium text-[#4B465C] dark:text-[#CBC5DF] mb-1.5">
              Display Name
            </label>
            <input
              id="prof-display"
              type="text"
              value={profile.displayName}
              onChange={(e) => onChangeProfile({ ...profile, displayName: e.target.value })}
              placeholder="Brand or Creator Name"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E2DAEE] dark:border-[#342F49] bg-[#FCFBFD] dark:bg-[#14121E] text-sm text-[#1E1B2E] dark:text-[#F2EFF9] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />
          </div>

          <div>
            <label htmlFor="prof-category" className="block text-xs font-medium text-[#4B465C] dark:text-[#CBC5DF] mb-1.5">
              Account Category / Niche
            </label>
            <input
              id="prof-category"
              type="text"
              value={profile.category}
              onChange={(e) => onChangeProfile({ ...profile, category: e.target.value })}
              placeholder="e.g. Skincare, SaaS, Architecture"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E2DAEE] dark:border-[#342F49] bg-[#FCFBFD] dark:bg-[#14121E] text-sm text-[#1E1B2E] dark:text-[#F2EFF9] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />
          </div>

          <div>
            <label htmlFor="prof-url" className="block text-xs font-medium text-[#4B465C] dark:text-[#CBC5DF] mb-1.5">
              Website / Link-in-Bio URL
            </label>
            <input
              id="prof-url"
              type="url"
              value={profile.websiteUrl}
              onChange={(e) => onChangeProfile({ ...profile, websiteUrl: e.target.value })}
              placeholder="https://example.com"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E2DAEE] dark:border-[#342F49] bg-[#FCFBFD] dark:bg-[#14121E] text-sm text-[#1E1B2E] dark:text-[#F2EFF9] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />
          </div>

          <div className="md:col-span-2 lg:col-span-3">
            <div className="flex items-center justify-between mb-1.5">
              <label htmlFor="prof-bio" className="text-xs font-medium text-[#4B465C] dark:text-[#CBC5DF]">
                Bio Text
              </label>
              <span className="text-xs font-mono tabular-nums text-[#6E6885] dark:text-[#9E97B5]">
                {profile.bioText.length}/150 chars
              </span>
            </div>
            <textarea
              id="prof-bio"
              rows={2}
              value={profile.bioText}
              onChange={(e) => onChangeProfile({ ...profile, bioText: e.target.value })}
              placeholder="Paste exact Instagram bio text..."
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAEE] dark:border-[#342F49] bg-[#FCFBFD] dark:bg-[#14121E] text-sm text-[#1E1B2E] dark:text-[#F2EFF9] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />
          </div>

          <div>
            <label htmlFor="prof-followers" className="block text-xs font-medium text-[#4B465C] dark:text-[#CBC5DF] mb-1.5">
              Follower Count
            </label>
            <input
              id="prof-followers"
              type="number"
              min={0}
              value={profile.followerCount ?? ''}
              onChange={(e) => onChangeProfile({ ...profile, followerCount: parseOptionalInt(e.target.value) })}
              placeholder="Not provided"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E2DAEE] dark:border-[#342F49] bg-[#FCFBFD] dark:bg-[#14121E] font-mono tabular-nums text-sm text-[#1E1B2E] dark:text-[#F2EFF9] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />
          </div>

          <div>
            <label htmlFor="prof-following" className="block text-xs font-medium text-[#4B465C] dark:text-[#CBC5DF] mb-1.5">
              Following Count
            </label>
            <input
              id="prof-following"
              type="number"
              min={0}
              value={profile.followingCount ?? ''}
              onChange={(e) => onChangeProfile({ ...profile, followingCount: parseOptionalInt(e.target.value) })}
              placeholder="Not provided"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E2DAEE] dark:border-[#342F49] bg-[#FCFBFD] dark:bg-[#14121E] font-mono tabular-nums text-sm text-[#1E1B2E] dark:text-[#F2EFF9] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />
          </div>

          <div>
            <label htmlFor="prof-posts" className="block text-xs font-medium text-[#4B465C] dark:text-[#CBC5DF] mb-1.5">
              Total Post Count
            </label>
            <input
              id="prof-posts"
              type="number"
              min={0}
              value={profile.postCount ?? ''}
              onChange={(e) => onChangeProfile({ ...profile, postCount: parseOptionalInt(e.target.value) })}
              placeholder="Not provided"
              className="w-full min-h-[42px] px-3.5 py-2 rounded-xl border border-[#E2DAEE] dark:border-[#342F49] bg-[#FCFBFD] dark:bg-[#14121E] font-mono tabular-nums text-sm text-[#1E1B2E] dark:text-[#F2EFF9] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />
          </div>
        </div>

        {/* Goals & Brand Tone */}
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 pt-2">
          <div className="space-y-2.5">
            <span className="block text-xs font-medium text-[#4B465C] dark:text-[#CBC5DF]">Business Goals</span>
            <div className="flex flex-wrap gap-2">
              {Array.from(new Set([...BUSINESS_GOAL_OPTIONS, ...profile.businessGoals])).map((goal) => {
                const active = profile.businessGoals.includes(goal);
                return (
                  <button
                    key={goal}
                    type="button"
                    onClick={() =>
                      onChangeProfile({
                        ...profile,
                        businessGoals: toggleArrayValue(profile.businessGoals, goal),
                      })
                    }
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-accent border-transparent font-semibold'
                        : 'bg-[#FAF8FC] dark:bg-[#14121E] text-[#4B465C] dark:text-[#CBC5DF] border-[#E8E2F0] dark:border-[#2C283B] hover:border-[#D4CBE6] dark:hover:border-[#3D3752]'
                    }`}
                  >
                    {goal}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={customGoal}
                onChange={(e) => setCustomGoal(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddCustomGoal())}
                placeholder="Add custom goal..."
                className="flex-1 min-h-[38px] px-3 py-1.5 rounded-lg border border-[#E2DAEE] dark:border-[#342F49] bg-[#FCFBFD] dark:bg-[#14121E] text-xs text-[#1E1B2E] dark:text-[#F2EFF9]"
              />
              <button
                type="button"
                onClick={handleAddCustomGoal}
                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#E2DAEE] dark:border-[#342F49] text-xs font-medium text-[#4B465C] dark:text-[#CBC5DF] hover:bg-[#F5F1FB] dark:hover:bg-[#231F32]"
              >
                Add
              </button>
            </div>
          </div>

          <div className="space-y-2.5">
            <span className="block text-xs font-medium text-[#4B465C] dark:text-[#CBC5DF]">Brand Tone</span>
            <div className="flex flex-wrap gap-2">
              {Array.from(new Set([...BRAND_TONE_OPTIONS, ...profile.brandTone])).map((tone) => {
                const active = profile.brandTone.includes(tone);
                return (
                  <button
                    key={tone}
                    type="button"
                    onClick={() =>
                      onChangeProfile({
                        ...profile,
                        brandTone: toggleArrayValue(profile.brandTone, tone),
                      })
                    }
                    className={`min-h-[38px] px-3 py-1.5 rounded-lg text-xs font-medium border transition-colors ${
                      active
                        ? 'bg-accent border-transparent font-semibold'
                        : 'bg-[#FAF8FC] dark:bg-[#14121E] text-[#4B465C] dark:text-[#CBC5DF] border-[#E8E2F0] dark:border-[#2C283B] hover:border-[#D4CBE6] dark:hover:border-[#3D3752]'
                    }`}
                  >
                    {tone}
                  </button>
                );
              })}
            </div>
            <div className="flex gap-2">
              <input
                type="text"
                value={customTone}
                onChange={(e) => setCustomTone(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && (e.preventDefault(), handleAddCustomTone())}
                placeholder="Add custom tone..."
                className="flex-1 min-h-[38px] px-3 py-1.5 rounded-lg border border-[#E2DAEE] dark:border-[#342F49] bg-[#FCFBFD] dark:bg-[#14121E] text-xs text-[#1E1B2E] dark:text-[#F2EFF9]"
              />
              <button
                type="button"
                onClick={handleAddCustomTone}
                className="min-h-[38px] px-3 py-1.5 rounded-lg border border-[#E2DAEE] dark:border-[#342F49] text-xs font-medium text-[#4B465C] dark:text-[#CBC5DF] hover:bg-[#F5F1FB] dark:hover:bg-[#231F32]"
              >
                Add
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-2 gap-5">
          <div>
            <label htmlFor="prof-audience" className="block text-xs font-medium text-[#4B465C] dark:text-[#CBC5DF] mb-1.5">
              Target Audience
            </label>
            <textarea
              id="prof-audience"
              rows={2}
              value={profile.targetAudience}
              onChange={(e) => onChangeProfile({ ...profile, targetAudience: e.target.value })}
              placeholder="Who are you trying to reach, what do they struggle with, and why do they follow?"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAEE] dark:border-[#342F49] bg-[#FCFBFD] dark:bg-[#14121E] text-sm text-[#1E1B2E] dark:text-[#F2EFF9] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />
          </div>

          <div>
            <label htmlFor="prof-competitors" className="block text-xs font-medium text-[#4B465C] dark:text-[#CBC5DF] mb-1.5">
              Competitor Handles (optional)
            </label>
            <textarea
              id="prof-competitors"
              rows={2}
              value={profile.competitorHandles}
              onChange={(e) => onChangeProfile({ ...profile, competitorHandles: e.target.value })}
              placeholder="@competitor1, @competitor2 — leave blank if none"
              className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAEE] dark:border-[#342F49] bg-[#FCFBFD] dark:bg-[#14121E] text-sm text-[#1E1B2E] dark:text-[#F2EFF9] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
            />
          </div>
        </div>
      </section>

      {/* Section 02: Post Data Import */}
      <section
        id="setup-posts"
        className="bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-5 sm:p-7 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E8E2F0] dark:border-[#2C283B]">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-[#1E1B2E] dark:text-[#F2EFF9]">
              02. Post Data Import (Optional)
            </h2>
            <p className="text-sm text-[#6E6885] dark:text-[#9E97B5] mt-0.5">
              Paste CSV/JSON or upload a file with recent posts. Missing metrics stay marked as Not provided.
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={handleDownloadTemplate}
              className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2DAEE] dark:border-[#342F49] text-xs font-medium text-[#4B465C] dark:text-[#CBC5DF] hover:bg-[#F5F1FB] dark:hover:bg-[#231F32] transition-colors"
            >
              <Download className="w-3.5 h-3.5" aria-hidden="true" />
              <span>CSV Template</span>
            </button>
            <input
              ref={postFileInputRef}
              type="file"
              accept=".csv,.json,text/csv,application/json"
              onChange={(e) => handlePostFileUpload(e.target.files)}
              className="hidden"
              id="post-file-upload"
            />
            <label
              htmlFor="post-file-upload"
              className="min-h-[40px] cursor-pointer inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2DAEE] dark:border-[#342F49] text-xs font-medium text-[#4B465C] dark:text-[#CBC5DF] hover:bg-[#F5F1FB] dark:hover:bg-[#231F32] transition-colors"
            >
              <Upload className="w-3.5 h-3.5" aria-hidden="true" />
              <span>Upload CSV / JSON</span>
            </label>
          </div>
        </div>

        {/* Paste box */}
        <div className="space-y-2.5">
          <textarea
            rows={4}
            value={importText}
            onChange={(e) => setImportText(e.target.value)}
            placeholder="Paste CSV rows (date,postType,caption,hashtags,likes,comments,saves,shares,reach,impressions) or a JSON array of posts..."
            className="w-full px-3.5 py-2.5 rounded-xl border border-[#E2DAEE] dark:border-[#342F49] bg-[#FAF8FC] dark:bg-[#14121E] font-mono text-xs text-[#1E1B2E] dark:text-[#F2EFF9] focus:outline-none focus:ring-2 focus:ring-[var(--accent)]"
          />
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => handleImportFromText('replace')}
                disabled={!importText.trim()}
                className="min-h-[40px] px-3.5 py-1.5 rounded-lg bg-accent text-xs font-semibold disabled:opacity-40 transition-colors"
              >
                Replace Posts from Text
              </button>
              <button
                type="button"
                onClick={() => handleImportFromText('append')}
                disabled={!importText.trim()}
                className="min-h-[40px] px-3.5 py-1.5 rounded-lg border border-[#E2DAEE] dark:border-[#342F49] text-xs font-medium text-[#4B465C] dark:text-[#CBC5DF] disabled:opacity-40 hover:bg-[#F5F1FB] dark:hover:bg-[#231F32] transition-colors"
              >
                Append to Existing
              </button>
            </div>
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={handleAddBlankPost}
                className="min-h-[40px] inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E2DAEE] dark:border-[#342F49] text-xs font-medium text-[#4B465C] dark:text-[#CBC5DF] hover:bg-[#F5F1FB] dark:hover:bg-[#231F32]"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                <span>Add Post Row</span>
              </button>
              {posts.length > 0 && (
                <button
                  type="button"
                  onClick={() => onChangePosts([])}
                  className="min-h-[40px] px-3 py-1.5 rounded-lg text-xs font-medium text-[#A63858] dark:text-[#F7C1CF] hover:bg-[#FDF0F4] dark:hover:bg-[#2E1B22]"
                >
                  Clear All ({posts.length})
                </button>
              )}
            </div>
          </div>

          {importError && (
            <div className="flex items-center gap-2 text-xs text-[#9E2A4B] dark:text-[#F8B4C6] bg-[#FDF0F4] dark:bg-[#2E1A22] border border-[#F6CED9] dark:border-[#4D2A37] rounded-xl px-3.5 py-2.5">
              <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{importError}</span>
            </div>
          )}
          {importNotice && (
            <div className="flex items-center gap-2 text-xs text-[#176B54] dark:text-[#A9E5D1] bg-[#ECF9F4] dark:bg-[#172C26] border border-[#C9EDE1] dark:border-[#294D42] rounded-xl px-3.5 py-2.5">
              <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
              <span>{importNotice}</span>
            </div>
          )}
        </div>

        {/* Editable Posts Table */}
        {posts.length === 0 ? (
          <div className="border border-dashed border-[#DCD3EC] dark:border-[#36304B] rounded-xl p-8 text-center space-y-3 bg-[#FAF8FC]/60 dark:bg-[#14121E]/60">
            <p className="text-sm text-[#6E6885] dark:text-[#9E97B5]">
              No posts imported — you can still run a quick audit with just a handle or URL above, or load the sample
              dataset.
            </p>
            <button
              type="button"
              onClick={onLoadSample}
              className="min-h-[40px] px-4 py-2 rounded-lg bg-accent text-xs font-semibold"
            >
              Load Sample Posts
            </button>
          </div>
        ) : (
          <div className="overflow-x-auto border border-[#E8E2F0] dark:border-[#2C283B] rounded-xl">
            <table className="w-full text-left border-collapse min-w-[960px]">
              <thead>
                <tr className="bg-[#F6F3FB] dark:bg-[#221F32] border-b border-[#E8E2F0] dark:border-[#2C283B] text-[11px] font-medium text-[#5C5670] dark:text-[#B4AEC9]">
                  <th className="py-2.5 px-3">Date</th>
                  <th className="py-2.5 px-3">Format</th>
                  <th className="py-2.5 px-3 w-64">Caption</th>
                  <th className="py-2.5 px-3 w-44">Hashtags</th>
                  <th className="py-2.5 px-2 text-right">Likes</th>
                  <th className="py-2.5 px-2 text-right">Comments</th>
                  <th className="py-2.5 px-2 text-right">Saves</th>
                  <th className="py-2.5 px-2 text-right">Shares</th>
                  <th className="py-2.5 px-2 text-right">Reach</th>
                  <th className="py-2.5 px-2 text-right">Impr.</th>
                  <th className="py-2.5 px-2 text-center">Del</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#EDE7F5] dark:divide-[#292538] text-xs">
                {posts.map((post) => (
                  <tr key={post.id} className="hover:bg-[#FAF8FC] dark:hover:bg-[#221F32]/50">
                    <td className="py-2 px-3 align-top">
                      <input
                        type="date"
                        value={post.date}
                        onChange={(e) => handleUpdatePostField(post.id, 'date', e.target.value)}
                        className="w-32 px-2 py-1 rounded-md border border-[#E2DAEE] dark:border-[#342F49] bg-white dark:bg-[#14121E] font-mono text-xs text-[#1E1B2E] dark:text-[#F2EFF9]"
                      />
                    </td>
                    <td className="py-2 px-3 align-top">
                      <div className="flex items-center gap-1.5">
                        <FormatIcon format={post.postType} className="w-3.5 h-3.5 text-[#6E6885] shrink-0" />
                        <select
                          value={post.postType}
                          onChange={(e) => handleUpdatePostField(post.id, 'postType', e.target.value as PostFormat)}
                          className="px-2 py-1 rounded-md border border-[#E2DAEE] dark:border-[#342F49] bg-white dark:bg-[#14121E] text-xs text-[#1E1B2E] dark:text-[#F2EFF9]"
                        >
                          {FORMAT_OPTIONS.map((f) => (
                            <option key={f} value={f}>
                              {f}
                            </option>
                          ))}
                        </select>
                      </div>
                    </td>
                    <td className="py-2 px-3 align-top">
                      <input
                        type="text"
                        value={post.caption}
                        onChange={(e) => handleUpdatePostField(post.id, 'caption', e.target.value)}
                        placeholder="Not provided"
                        className="w-full px-2 py-1 rounded-md border border-[#E2DAEE] dark:border-[#342F49] bg-white dark:bg-[#14121E] text-xs text-[#1E1B2E] dark:text-[#F2EFF9]"
                      />
                    </td>
                    <td className="py-2 px-3 align-top">
                      <input
                        type="text"
                        value={post.hashtags}
                        onChange={(e) => handleUpdatePostField(post.id, 'hashtags', e.target.value)}
                        placeholder="Not provided"
                        className="w-full px-2 py-1 rounded-md border border-[#E2DAEE] dark:border-[#342F49] bg-white dark:bg-[#14121E] font-mono text-[11px] text-[#5C5670] dark:text-[#B4AEC9]"
                      />
                    </td>
                    {(['likes', 'comments', 'saves', 'shares', 'reach', 'impressions'] as const).map((metricKey) => (
                      <td key={metricKey} className="py-2 px-1.5 align-top text-right">
                        <input
                          type="number"
                          min={0}
                          value={post[metricKey] ?? ''}
                          onChange={(e) => handleUpdatePostField(post.id, metricKey, parseOptionalInt(e.target.value))}
                          placeholder="—"
                          aria-label={`${metricKey} for ${post.date || 'post'}`}
                          className="w-16 px-1.5 py-1 text-right rounded-md border border-[#E2DAEE] dark:border-[#342F49] bg-white dark:bg-[#14121E] font-mono tabular-nums text-xs text-[#1E1B2E] dark:text-[#F2EFF9] placeholder:text-[#9E97B5]"
                        />
                      </td>
                    ))}
                    <td className="py-2 px-2 align-top text-center">
                      <button
                        type="button"
                        onClick={() => handleDeletePost(post.id)}
                        aria-label="Delete post row"
                        className="min-w-[32px] min-h-[32px] inline-flex items-center justify-center rounded-md text-[#8A83A0] hover:text-[#A63858] dark:hover:text-[#F7C1CF] hover:bg-[#FDF0F4] dark:hover:bg-[#2E1B22]"
                      >
                        <Trash2 className="w-3.5 h-3.5" />
                      </button>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
      </section>

      {/* Section 03: Screenshot Upload & Gemini Extraction */}
      <section
        id="setup-screenshots"
        className="bg-white dark:bg-[#1A1825] border border-[#E8E2F0] dark:border-[#2C283B] rounded-2xl p-5 sm:p-7 space-y-6"
      >
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 pb-4 border-b border-[#E8E2F0] dark:border-[#2C283B]">
          <div>
            <h2 className="font-display text-lg sm:text-xl font-semibold text-[#1E1B2E] dark:text-[#F2EFF9]">
              03. Screenshot Upload &amp; AI Extraction (Optional)
            </h2>
            <p className="text-sm text-[#6E6885] dark:text-[#9E97B5] mt-0.5">
              Upload up to 12 screenshots (profile header, grid, or insights pages). Gemini extracts visible numbers
              into an editable table so you can verify before saving.
            </p>
          </div>
          <span className="font-mono tabular-nums text-xs text-[#6E6885] dark:text-[#9E97B5] shrink-0">
            {screenshots.length}/12 attached
          </span>
        </div>

        <div className="space-y-4">
          <input
            ref={screenshotInputRef}
            type="file"
            accept="image/*"
            multiple
            onChange={(e) => handleScreenshotSelect(e.target.files)}
            className="hidden"
            id="screenshot-file-input"
          />

          <div className="flex flex-wrap items-center gap-3">
            <label
              htmlFor="screenshot-file-input"
              className="min-h-[44px] cursor-pointer inline-flex items-center gap-2 px-4 py-2 rounded-xl border border-dashed border-[#D2C8E6] dark:border-[#3E3856] bg-[#FAF8FC] dark:bg-[#14121E] text-sm font-medium text-[#4B465C] dark:text-[#D5CFE6] hover:border-[#B6A9D4] dark:hover:border-[#564F75] transition-colors"
            >
              <ImagePlus className="w-4 h-4" aria-hidden="true" />
              <span>Select Screenshots (max 12)</span>
            </label>

            {screenshots.length > 0 && (
              <button
                type="button"
                onClick={handleExtractScreenshots}
                disabled={isExtracting}
                className="min-h-[44px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-accent text-sm font-semibold disabled:opacity-60 transition-colors"
              >
                {isExtracting ? (
                  <>
                    <Loader2 className="w-4 h-4 animate-spin" aria-hidden="true" />
                    <span>Extracting with Gemini…</span>
                  </>
                ) : (
                  <>
                    <RefreshCw className="w-4 h-4" aria-hidden="true" />
                    <span>Extract Metrics &amp; Captions</span>
                  </>
                )}
              </button>
            )}
          </div>

          {screenshots.length > 0 && (
            <div className="grid grid-cols-2 sm:grid-cols-4 lg:grid-cols-6 gap-3">
              {screenshots.map((shot) => (
                <div
                  key={shot.id}
                  className="group relative border border-[#E8E2F0] dark:border-[#2C283B] rounded-xl overflow-hidden bg-[#FAF8FC] dark:bg-[#14121E]"
                >
                  <img
                    src={shot.dataUrl}
                    alt={shot.name}
                    className="w-full h-28 object-cover"
                    referrerPolicy="no-referrer"
                  />
                  <div className="px-2 py-1.5 text-[11px] text-[#5C5670] dark:text-[#B4AEC9] truncate border-t border-[#E8E2F0] dark:border-[#2C283B] bg-white dark:bg-[#1A1825]">
                    {shot.name}
                  </div>
                  <button
                    type="button"
                    onClick={() => setScreenshots((prev) => prev.filter((s) => s.id !== shot.id))}
                    aria-label={`Remove ${shot.name}`}
                    className="absolute top-1.5 right-1.5 w-7 h-7 rounded-lg bg-[#1E1B2E]/75 text-white flex items-center justify-center hover:bg-[#C24567] transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" />
                  </button>
                </div>
              ))}
            </div>
          )}

          {extractError && (
            <div className="flex flex-wrap items-center justify-between gap-3 text-xs text-[#9E2A4B] dark:text-[#F8B4C6] bg-[#FDF0F4] dark:bg-[#2E1A22] border border-[#F6CED9] dark:border-[#4D2A37] rounded-xl px-4 py-3">
              <div className="flex items-center gap-2">
                <AlertCircle className="w-4 h-4 shrink-0" aria-hidden="true" />
                <span>{extractError}</span>
              </div>
              <button
                type="button"
                onClick={handleExtractScreenshots}
                className="px-3 py-1.5 rounded-lg bg-[#F7C1CF] text-[#2E1620] font-semibold hover:bg-[#F2ADC0]"
              >
                Retry Extraction
              </button>
            </div>
          )}

          {/* Editable Extraction Review Table */}
          {(extractedProfile || extractedRows.length > 0) && (
            <div className="space-y-4 pt-4 border-t border-[#E8E2F0] dark:border-[#2C283B]">
              <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                <div>
                  <h3 className="font-display text-base font-semibold text-[#1E1B2E] dark:text-[#F2EFF9]">
                    Review &amp; Correct Extracted Values
                  </h3>
                  <p className="text-xs text-[#6E6885] dark:text-[#9E97B5]">
                    Edit any misread values below, then apply them to your Setup profile and post table.
                  </p>
                </div>
                <button
                  type="button"
                  onClick={handleApplyExtracted}
                  className="min-h-[40px] inline-flex items-center gap-2 px-4 py-2 rounded-xl bg-[#A9E5D1] hover:bg-[#92DCC4] text-[#102A22] text-xs font-semibold transition-colors shrink-0"
                >
                  <CheckCircle2 className="w-4 h-4" aria-hidden="true" />
                  <span>Apply Extracted Data</span>
                </button>
              </div>

              {extractedProfile && (
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 p-4 rounded-xl bg-[#FAF8FC] dark:bg-[#14121E] border border-[#E8E2F0] dark:border-[#2C283B]">
                  <div>
                    <label className="block text-[11px] text-[#6E6885] dark:text-[#9E97B5] mb-1">Username</label>
                    <input
                      type="text"
                      value={extractedProfile.username || ''}
                      onChange={(e) => setExtractedProfile({ ...extractedProfile, username: e.target.value })}
                      placeholder="Not provided"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2DAEE] dark:border-[#342F49] bg-white dark:bg-[#1A1825] text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#6E6885] dark:text-[#9E97B5] mb-1">Followers</label>
                    <input
                      type="number"
                      value={extractedProfile.followerCount ?? ''}
                      onChange={(e) =>
                        setExtractedProfile({ ...extractedProfile, followerCount: parseOptionalInt(e.target.value) })
                      }
                      placeholder="Not provided"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2DAEE] dark:border-[#342F49] bg-white dark:bg-[#1A1825] font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#6E6885] dark:text-[#9E97B5] mb-1">Following</label>
                    <input
                      type="number"
                      value={extractedProfile.followingCount ?? ''}
                      onChange={(e) =>
                        setExtractedProfile({ ...extractedProfile, followingCount: parseOptionalInt(e.target.value) })
                      }
                      placeholder="Not provided"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2DAEE] dark:border-[#342F49] bg-white dark:bg-[#1A1825] font-mono text-xs"
                    />
                  </div>
                  <div>
                    <label className="block text-[11px] text-[#6E6885] dark:text-[#9E97B5] mb-1">Posts</label>
                    <input
                      type="number"
                      value={extractedProfile.postCount ?? ''}
                      onChange={(e) =>
                        setExtractedProfile({ ...extractedProfile, postCount: parseOptionalInt(e.target.value) })
                      }
                      placeholder="Not provided"
                      className="w-full px-2.5 py-1.5 rounded-lg border border-[#E2DAEE] dark:border-[#342F49] bg-white dark:bg-[#1A1825] font-mono text-xs"
                    />
                  </div>
                </div>
              )}

              {extractedRows.length > 0 && (
                <div className="overflow-x-auto border border-[#E8E2F0] dark:border-[#2C283B] rounded-xl">
                  <table className="w-full text-left border-collapse min-w-[920px]">
                    <thead>
                      <tr className="bg-[#F6F3FB] dark:bg-[#221F32] border-b border-[#E8E2F0] dark:border-[#2C283B] text-[11px] font-medium text-[#5C5670] dark:text-[#B4AEC9]">
                        <th className="py-2 px-3">Source</th>
                        <th className="py-2 px-3">Date</th>
                        <th className="py-2 px-3">Format</th>
                        <th className="py-2 px-3 w-56">Caption</th>
                        <th className="py-2 px-2 text-right">Likes</th>
                        <th className="py-2 px-2 text-right">Comments</th>
                        <th className="py-2 px-2 text-right">Saves</th>
                        <th className="py-2 px-2 text-right">Shares</th>
                        <th className="py-2 px-2 text-right">Reach</th>
                        <th className="py-2 px-2 text-right">Impr.</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-[#EDE7F5] dark:divide-[#292538] text-xs">
                      {extractedRows.map((row) => (
                        <tr key={row.id}>
                          <td className="py-2 px-3 text-[#6E6885] dark:text-[#9E97B5] truncate max-w-[120px]">
                            {row.sourceImageName}
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              value={row.date}
                              onChange={(e) =>
                                setExtractedRows((prev) =>
                                  prev.map((r) => (r.id === row.id ? { ...r, date: e.target.value } : r))
                                )
                              }
                              placeholder="Not provided"
                              className="w-28 px-2 py-1 rounded-md border border-[#E2DAEE] dark:border-[#342F49] bg-white dark:bg-[#14121E] font-mono text-xs"
                            />
                          </td>
                          <td className="py-2 px-3">
                            <select
                              value={row.postType}
                              onChange={(e) =>
                                setExtractedRows((prev) =>
                                  prev.map((r) =>
                                    r.id === row.id ? { ...r, postType: e.target.value as PostFormat } : r
                                  )
                                )
                              }
                              className="px-2 py-1 rounded-md border border-[#E2DAEE] dark:border-[#342F49] bg-white dark:bg-[#14121E] text-xs"
                            >
                              {FORMAT_OPTIONS.map((f) => (
                                <option key={f} value={f}>
                                  {f}
                                </option>
                              ))}
                            </select>
                          </td>
                          <td className="py-2 px-3">
                            <input
                              type="text"
                              value={row.caption}
                              onChange={(e) =>
                                setExtractedRows((prev) =>
                                  prev.map((r) => (r.id === row.id ? { ...r, caption: e.target.value } : r))
                                )
                              }
                              placeholder="Not provided"
                              className="w-full px-2 py-1 rounded-md border border-[#E2DAEE] dark:border-[#342F49] bg-white dark:bg-[#14121E] text-xs"
                            />
                          </td>
                          {(['likes', 'comments', 'saves', 'shares', 'reach', 'impressions'] as const).map((k) => (
                            <td key={k} className="py-2 px-1.5 text-right">
                              <input
                                type="number"
                                value={row[k] ?? ''}
                                onChange={(e) =>
                                  setExtractedRows((prev) =>
                                    prev.map((r) => (r.id === row.id ? { ...r, [k]: parseOptionalInt(e.target.value) } : r))
                                  )
                                }
                                placeholder="—"
                                className="w-16 px-1.5 py-1 text-right rounded-md border border-[#E2DAEE] dark:border-[#342F49] bg-white dark:bg-[#14121E] font-mono tabular-nums text-xs"
                              />
                            </td>
                          ))}
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              )}

              {applyNotice && (
                <div className="flex items-center gap-2 text-xs text-[#176B54] dark:text-[#A9E5D1] bg-[#ECF9F4] dark:bg-[#172C26] border border-[#C9EDE1] dark:border-[#294D42] rounded-xl px-3.5 py-2.5">
                  <CheckCircle2 className="w-4 h-4 shrink-0" aria-hidden="true" />
                  <span>{applyNotice}</span>
                </div>
              )}
            </div>
          )}
        </div>
      </section>
    </div>
  );
}
