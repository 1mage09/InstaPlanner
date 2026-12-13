export type AppTab = 'setup' | 'audit' | 'calendar' | 'planner' | 'export';

export type PostFormat = 'Reel' | 'Carousel' | 'Image' | 'Story';

export type KanbanStatus =
  | 'Ideas'
  | 'In Production'
  | 'Ready for Review'
  | 'Approved'
  | 'Scheduled'
  | 'Published';

export type IssueSeverity = 'critical' | 'high' | 'medium' | 'low';

export interface ProfileDetails {
  username: string;
  profileUrl: string;
  displayName: string;
  category: string;
  bioText: string;
  websiteUrl: string;
  followerCount: number | null;
  followingCount: number | null;
  postCount: number | null;
  businessGoals: string[];
  targetAudience: string;
  brandTone: string[];
  competitorHandles: string;
}

export interface PostItem {
  id: string;
  date: string;
  postType: PostFormat;
  caption: string;
  hashtags: string;
  likes: number | null;
  comments: number | null;
  saves: number | null;
  shares: number | null;
  reach: number | null;
  impressions: number | null;
}

export interface UploadedScreenshot {
  id: string;
  name: string;
  mimeType: string;
  dataUrl: string;
  sizeBytes: number;
}

export interface ExtractedScreenshotPost {
  id: string;
  sourceImageName: string;
  date: string;
  postType: PostFormat;
  caption: string;
  hashtags: string;
  likes: number | null;
  comments: number | null;
  saves: number | null;
  shares: number | null;
  reach: number | null;
  impressions: number | null;
  notes: string;
}

export interface ExtractedProfileSnippet {
  username?: string;
  displayName?: string;
  category?: string;
  bioText?: string;
  websiteUrl?: string;
  followerCount?: number | null;
  followingCount?: number | null;
  postCount?: number | null;
}

export interface ScreenshotExtractionResponse {
  profile: ExtractedProfileSnippet;
  posts: ExtractedScreenshotPost[];
}

export interface CategoryScoreDetail {
  score: number;
  rationale: string;
  evidence: string;
  dependsOnMissingData: boolean;
  missingDataNote?: string;
}

export interface AuditCategoryScores {
  profileOptimisation: CategoryScoreDetail;
  contentQuality: CategoryScoreDetail;
  postingConsistency: CategoryScoreDetail;
  formatMix: CategoryScoreDetail;
  engagementHealth: CategoryScoreDetail;
  hashtagAndCaptionStrategy: CategoryScoreDetail;
  brandConsistency: CategoryScoreDetail;
  audienceFit: CategoryScoreDetail;
}

export interface AuditIssue {
  id: string;
  severity: IssueSeverity;
  description: string;
  recommendedFix: string;
  dependsOnMissingData: boolean;
}

export interface QuickWin {
  id: string;
  action: string;
  impact: string;
}

export interface ContentPillar {
  id: string;
  name: string;
  purpose: string;
  exampleTopics: string[];
}

export interface FormatMixRecommendation {
  reelsPct: number;
  carouselsPct: number;
  imagesPct: number;
  storiesPct: number;
  rationale: string;
  dependsOnMissingData: boolean;
}

export interface PostingCadenceRecommendation {
  reelsPerWeek: number;
  carouselsPerWeek: number;
  imagesPerWeek: number;
  storiesPerWeek: number;
  totalFeedPostsPerWeek: number;
  bestDays: string[];
  rationale: string;
  dependsOnMissingData: boolean;
}

export interface HashtagStrategy {
  broadTags: string[];
  nicheTags: string[];
  brandedTags: string[];
  rotationGuidance: string;
}

export interface CaptionExample {
  title: string;
  hook: string;
  body: string;
  cta: string;
  fullCaption: string;
}

export interface CaptionFormula {
  hookGuidance: string;
  bodyGuidance: string;
  ctaGuidance: string;
  exampleCaptions: CaptionExample[];
}

export interface AuditResult {
  generatedAt: string;
  overallScore: number;
  dataAssumptions: string[];
  categoryScores: AuditCategoryScores;
  strengths: string[];
  issues: AuditIssue[];
  quickWins: QuickWin[];
  contentPillars: ContentPillar[];
  formatMix: FormatMixRecommendation;
  postingCadence: PostingCadenceRecommendation;
  hashtagStrategy: HashtagStrategy;
  captionFormula: CaptionFormula;
  competitorNotes: string;
}

export interface EntryChecklist {
  scriptWritten: boolean;
  footageShot: boolean;
  graphicsMade: boolean;
  captionProofread: boolean;
  hashtagsChecked: boolean;
  linkInBioUpdated: boolean;
}

export interface CalendarEntry {
  id: string;
  date: string; // YYYY-MM-DD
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
  status: KanbanStatus;
  checklist: EntryChecklist;
  notes: string;
}

export type AccentPresetId = 'lavender' | 'mint' | 'rose' | 'peach' | 'sky' | 'lilac';

export interface AppSettings {
  theme: 'light' | 'dark';
  accent: AccentPresetId;
  language: string;
}

export interface ProjectState {
  profile: ProfileDetails;
  posts: PostItem[];
  extractedScreenshots: ExtractedScreenshotPost[];
  audit: AuditResult | null;
  completedQuickWins: string[];
  calendar: CalendarEntry[];
  calendarConfig: {
    startDate: string;
    daysCount: 7 | 14 | 30;
  };
  settings: AppSettings;
}

export interface EngagementComputation {
  byFollowersPct: number | null;
  byReachPct: number | null;
  formulaDescription: string;
  postsWithInteractions: number;
  postsWithReach: number;
  avgInteractionsPerPost: number | null;
}

export interface DataCompletenessReport {
  suppliedCount: number;
  totalCount: number;
  percentage: number;
  missingFields: string[];
  hasPosts: boolean;
  hasCompetitors: boolean;
}
