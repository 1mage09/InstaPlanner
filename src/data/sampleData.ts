import type {
  AccentPresetId,
  AppSettings,
  PostFormat,
  PostItem,
  ProfileDetails,
  ProjectState,
} from '../types';

export const ACCENT_PRESETS: Record<
  AccentPresetId,
  {
    label: string;
    accent: string;
    hover: string;
    fg: string;
    softLight: string;
    softDark: string;
    borderLight: string;
    borderDark: string;
    textLight: string;
    textDark: string;
  }
> = {
  lavender: {
    label: 'Lavender',
    accent: '#c9bdfb',
    hover: '#b8a7f8',
    fg: '#1e1b2e',
    softLight: 'rgba(201, 189, 251, 0.25)',
    softDark: 'rgba(185, 168, 248, 0.16)',
    borderLight: 'rgba(154, 134, 232, 0.45)',
    borderDark: 'rgba(185, 168, 248, 0.35)',
    textLight: '#5b47b8',
    textDark: '#c9bdfb',
  },
  mint: {
    label: 'Mint',
    accent: '#a9e5d1',
    hover: '#92dcc4',
    fg: '#102a22',
    softLight: 'rgba(169, 229, 209, 0.28)',
    softDark: 'rgba(134, 218, 190, 0.16)',
    borderLight: 'rgba(84, 178, 148, 0.42)',
    borderDark: 'rgba(134, 218, 190, 0.34)',
    textLight: '#176b54',
    textDark: '#a9e5d1',
  },
  rose: {
    label: 'Blush',
    accent: '#f7c1cf',
    hover: '#f2adc0',
    fg: '#2e1620',
    softLight: 'rgba(247, 193, 207, 0.28)',
    softDark: 'rgba(242, 165, 186, 0.16)',
    borderLight: 'rgba(216, 125, 151, 0.44)',
    borderDark: 'rgba(242, 165, 186, 0.34)',
    textLight: '#a63858',
    textDark: '#f7c1cf',
  },
  peach: {
    label: 'Peach',
    accent: '#fbd0b5',
    hover: '#f8be9a',
    fg: '#2e1d12',
    softLight: 'rgba(251, 208, 181, 0.30)',
    softDark: 'rgba(246, 185, 148, 0.16)',
    borderLight: 'rgba(219, 145, 102, 0.44)',
    borderDark: 'rgba(246, 185, 148, 0.34)',
    textLight: '#a44e21',
    textDark: '#fbd0b5',
  },
  sky: {
    label: 'Sky',
    accent: '#b4daf9',
    hover: '#9cccf5',
    fg: '#122233',
    softLight: 'rgba(180, 218, 249, 0.28)',
    softDark: 'rgba(150, 202, 245, 0.16)',
    borderLight: 'rgba(104, 168, 222, 0.44)',
    borderDark: 'rgba(150, 202, 245, 0.34)',
    textLight: '#1f649e',
    textDark: '#b4daf9',
  },
  lilac: {
    label: 'Lilac',
    accent: '#e2bdf7',
    hover: '#d6a5f3',
    fg: '#261730',
    softLight: 'rgba(226, 189, 247, 0.26)',
    softDark: 'rgba(212, 162, 242, 0.16)',
    borderLight: 'rgba(179, 123, 214, 0.44)',
    borderDark: 'rgba(212, 162, 242, 0.34)',
    textLight: '#763ba1',
    textDark: '#e2bdf7',
  },
};

export const BUSINESS_GOAL_OPTIONS = [
  'Sales & Conversions',
  'Brand Awareness',
  'Community Building',
  'Lead Generation',
  'Website Traffic',
  'Product Launches',
];

export const BRAND_TONE_OPTIONS = [
  'Educational',
  'Premium',
  'Playful',
  'Minimal',
  'Warm & Conversational',
  'Bold & Direct',
  'Editorial',
];

export const LANGUAGE_OPTIONS = [
  'English',
  'Spanish',
  'French',
  'German',
  'Portuguese',
  'Italian',
  'Japanese',
  'Hindi',
];

export const SAMPLE_PROFILE: ProfileDetails = {
  username: 'hearthline.coffee',
  profileUrl: 'https://www.instagram.com/hearthline.coffee/',
  displayName: 'Hearthline Coffee Roasters',
  category: 'Specialty Coffee & Brew Gear',
  bioText:
    'Small-batch single-origin roasts shipped within 24h. Pour-over guides, dial-in recipes & seasonal drops. Portland, OR.',
  websiteUrl: 'https://hearthlinecoffee.example/links',
  followerCount: 18420,
  followingCount: 412,
  postCount: 286,
  businessGoals: ['Sales & Conversions', 'Community Building', 'Brand Awareness'],
  targetAudience:
    'Home baristas and design-conscious coffee drinkers (ages 24–42) who brew pour-over or espresso daily and care about bean origin and repeatable recipes.',
  brandTone: ['Educational', 'Warm & Conversational', 'Minimal'],
  competitorHandles: '@onyxcoffeelab, @fellowproducts, @seycoffee',
};

export const SAMPLE_POSTS: PostItem[] = [
  {
    id: 'sample-1',
    date: '2026-11-28',
    postType: 'Reel',
    caption:
      'Your V60 tastes sour? Drop your grind size two clicks finer and extend bloom to 45s. Here is the exact 1:16 ratio we pull at the cupping bar.',
    hashtags: '#pourover #v60recipe #specialtycoffee #homebarista #coffeeroaster #brewtips',
    likes: 842,
    comments: 47,
    saves: 318,
    shares: 129,
    reach: 16400,
    impressions: 19200,
  },
  {
    id: 'sample-2',
    date: '2026-11-25',
    postType: 'Carousel',
    caption:
      '5 signs your coffee beans are past their peak (and how to store whole beans properly without freezing mistakes). Swipe through our roastery storage checklist.',
    hashtags: '#coffeebeans #specialtycoffee #coffeestorage #baristalife #roastery',
    likes: 615,
    comments: 31,
    saves: 412,
    shares: 94,
    reach: 12850,
    impressions: 15100,
  },
  {
    id: 'sample-3',
    date: '2026-11-22',
    postType: 'Image',
    caption:
      'Morning light on the new Guji Natural lot. Tasting notes: wild blueberry, bergamot zest, dark cacao finish. Link in bio for the weekend roast.',
    hashtags: '#ethiopiacoffee #singleorigin #coffeephotography #morningbrew',
    likes: 324,
    comments: 14,
    saves: 28,
    shares: 11,
    reach: 7100,
    impressions: 8250,
  },
  {
    id: 'sample-4',
    date: '2026-11-19',
    postType: 'Reel',
    caption:
      'Unboxing 400kg of washed Huila green coffee straight off the pallet—what our head roaster looks for in moisture and density before sample roasting.',
    hashtags: '#coffeeroasting #behindthescenes #colombiancoffee #specialtyroaster #roasterlife',
    likes: 1120,
    comments: 63,
    saves: 145,
    shares: 88,
    reach: 22300,
    impressions: 26100,
  },
  {
    id: 'sample-5',
    date: '2026-11-15',
    postType: 'Image',
    caption:
      'Holiday gift boxes are live now. Pair any two single-origin bags with our matte ceramic dripper.',
    hashtags: '#coffeegift #holidaycoffee #roastery #hearthlinecoffee',
    likes: 198,
    comments: 6,
    saves: 14,
    shares: 5,
    reach: 4920,
    impressions: null,
  },
  {
    id: 'sample-6',
    date: '2026-11-11',
    postType: 'Carousel',
    caption:
      'Washed vs. Honey vs. Natural process—what actually happens at the mill and how it changes sweetness and clarity in your cup.',
    hashtags: '#coffeeprocessing #coffeeeducation #specialtycoffee #baristatips #singleorigin',
    likes: 734,
    comments: 39,
    saves: 486,
    shares: 142,
    reach: 14700,
    impressions: 17400,
  },
  {
    id: 'sample-7',
    date: '2026-11-08',
    postType: 'Story',
    caption: 'Poll: Iced filter or hot pour-over in November? Vote below.',
    hashtags: '',
    likes: null,
    comments: 22,
    saves: null,
    shares: 4,
    reach: 2150,
    impressions: 2480,
  },
  {
    id: 'sample-8',
    date: '2026-11-04',
    postType: 'Reel',
    caption:
      '30-second AeroPress recipe for travel days when you refuse hotel lobby coffee. 15g coffee, 225g water at 93C, 1:45 steep.',
    hashtags: '#aeropress #travelcoffee #coffeerecipe #homebarista #specialtycoffee',
    likes: 960,
    comments: 54,
    saves: 520,
    shares: 176,
    reach: 19800,
    impressions: 23400,
  },
  {
    id: 'sample-9',
    date: '2026-10-29',
    postType: 'Image',
    caption:
      'Restocked our decaf sugarcane EA lot from Cauca. Zero chemical solvents, sweet caramel finish for late-night pours.',
    hashtags: '#decafcoffee #sugarcane #colombiancoffee #eveningcoffee',
    likes: 289,
    comments: 19,
    saves: 41,
    shares: 16,
    reach: 6340,
    impressions: 7410,
  },
  {
    id: 'sample-10',
    date: '2026-10-23',
    postType: 'Carousel',
    caption:
      'Water chemistry 101: why 80% of off-tasting home espresso comes down to mineral hardness, not your grinder.',
    hashtags: '#espresso #waterchemistry #homeespresso #coffeegeek #baristaeducation',
    likes: 690,
    comments: 42,
    saves: 398,
    shares: 112,
    reach: 13900,
    impressions: null,
  },
];

export const DEFAULT_SETTINGS: AppSettings = {
  theme: 'light',
  accent: 'lavender',
  language: 'English',
};

export const EMPTY_PROFILE: ProfileDetails = {
  username: '',
  profileUrl: '',
  displayName: '',
  category: '',
  bioText: '',
  websiteUrl: '',
  followerCount: null,
  followingCount: null,
  postCount: null,
  businessGoals: [],
  targetAudience: '',
  brandTone: [],
  competitorHandles: '',
};

export function getDefaultStartDate(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function createInitialSampleState(): ProjectState {
  return {
    profile: { ...SAMPLE_PROFILE },
    posts: SAMPLE_POSTS.map((p) => ({ ...p })),
    extractedScreenshots: [],
    audit: null,
    completedQuickWins: [],
    calendar: [],
    calendarConfig: {
      startDate: getDefaultStartDate(),
      daysCount: 30,
    },
    settings: { ...DEFAULT_SETTINGS },
  };
}

export function createEmptyState(settings?: AppSettings): ProjectState {
  return {
    profile: { ...EMPTY_PROFILE },
    posts: [],
    extractedScreenshots: [],
    audit: null,
    completedQuickWins: [],
    calendar: [],
    calendarConfig: {
      startDate: getDefaultStartDate(),
      daysCount: 30,
    },
    settings: settings ? { ...settings } : { ...DEFAULT_SETTINGS },
  };
}

export const CSV_TEMPLATE_CONTENT = [
  'date,postType,caption,hashtags,likes,comments,saves,shares,reach,impressions',
  '2026-11-28,Reel,"Your V60 tastes sour? Drop your grind size two clicks finer.","#pourover #v60recipe #specialtycoffee",842,47,318,129,16400,19200',
  '2026-11-25,Carousel,"5 signs your beans are past their peak. Swipe through our checklist.","#coffeebeans #specialtycoffee",615,31,412,94,12850,15100',
  '2026-11-22,Image,"Morning light on the new Guji Natural lot. Link in bio.","#singleorigin #coffeephotography",324,14,28,11,7100,',
].join('\n');

function normalizePostFormat(raw: unknown): PostFormat {
  const s = String(raw || '').trim().toLowerCase();
  if (s.includes('reel') || s.includes('video')) return 'Reel';
  if (s.includes('carousel') || s.includes('album') || s.includes('slide')) return 'Carousel';
  if (s.includes('story') || s.includes('stories')) return 'Story';
  return 'Image';
}

function parseNullableNumber(val: unknown): number | null {
  if (val === null || val === undefined) return null;
  const s = String(val).trim();
  if (!s || s.toLowerCase() === 'not provided' || s === '-' || s.toLowerCase() === 'n/a') {
    return null;
  }
  const cleaned = s.replace(/,/g, '');
  const n = Number(cleaned);
  return Number.isFinite(n) ? n : null;
}

function parseCsvRows(text: string): string[][] {
  const rows: string[][] = [];
  let currentRow: string[] = [];
  let currentField = '';
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];
    const next = text[i + 1];

    if (inQuotes) {
      if (ch === '"' && next === '"') {
        currentField += '"';
        i++;
      } else if (ch === '"') {
        inQuotes = false;
      } else {
        currentField += ch;
      }
    } else {
      if (ch === '"') {
        inQuotes = true;
      } else if (ch === ',') {
        currentRow.push(currentField);
        currentField = '';
      } else if (ch === '\r' && next === '\n') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
        i++;
      } else if (ch === '\n' || ch === '\r') {
        currentRow.push(currentField);
        rows.push(currentRow);
        currentRow = [];
        currentField = '';
      } else {
        currentField += ch;
      }
    }
  }

  if (currentField.length > 0 || currentRow.length > 0) {
    currentRow.push(currentField);
    rows.push(currentRow);
  }

  return rows.filter((r) => r.some((cell) => cell.trim() !== ''));
}

export function parseImportedPosts(rawText: string): { posts: PostItem[]; error?: string } {
  const trimmed = rawText.trim();
  if (!trimmed) {
    return { posts: [], error: 'Paste CSV or JSON post data before importing.' };
  }

  // Try JSON first if it starts with [ or {
  if (trimmed.startsWith('[') || trimmed.startsWith('{')) {
    try {
      const parsed = JSON.parse(trimmed);
      const arr = Array.isArray(parsed)
        ? parsed
        : Array.isArray((parsed as { posts?: unknown[] }).posts)
        ? (parsed as { posts: unknown[] }).posts
        : null;

      if (!arr) {
        return { posts: [], error: 'JSON must be an array of posts or an object with a "posts" array.' };
      }

      const posts: PostItem[] = arr.map((item, idx) => {
        const obj = (item || {}) as Record<string, unknown>;
        return {
          id: `imp-${Date.now()}-${idx}`,
          date: String(obj.date || obj.postedAt || obj.timestamp || '').trim(),
          postType: normalizePostFormat(obj.postType || obj.type || obj.format),
          caption: String(obj.caption || obj.text || '').trim(),
          hashtags: Array.isArray(obj.hashtags)
            ? obj.hashtags.join(' ')
            : String(obj.hashtags || '').trim(),
          likes: parseNullableNumber(obj.likes),
          comments: parseNullableNumber(obj.comments),
          saves: parseNullableNumber(obj.saves),
          shares: parseNullableNumber(obj.shares),
          reach: parseNullableNumber(obj.reach),
          impressions: parseNullableNumber(obj.impressions),
        };
      });

      return { posts };
    } catch {
      return { posts: [], error: 'Invalid JSON syntax. Check brackets and quotes.' };
    }
  }

  // Parse CSV
  const rows = parseCsvRows(trimmed);
  if (rows.length < 2) {
    return { posts: [], error: 'CSV requires a header row and at least one post row.' };
  }

  const headers = rows[0].map((h) => h.trim().toLowerCase().replace(/[^a-z0-9]/g, ''));
  const colIndex = (candidates: string[]) =>
    headers.findIndex((h) => candidates.some((c) => h === c || h.includes(c)));

  const idxDate = colIndex(['date', 'posted', 'timestamp']);
  const idxType = colIndex(['posttype', 'type', 'format']);
  const idxCaption = colIndex(['caption', 'text', 'copy']);
  const idxHashtags = colIndex(['hashtags', 'tags']);
  const idxLikes = colIndex(['likes', 'like']);
  const idxComments = colIndex(['comments', 'comment']);
  const idxSaves = colIndex(['saves', 'save', 'bookmarks']);
  const idxShares = colIndex(['shares', 'share', 'sends']);
  const idxReach = colIndex(['reach']);
  const idxImpressions = colIndex(['impressions', 'views']);

  const posts: PostItem[] = rows.slice(1).map((row, rIdx) => ({
    id: `csv-${Date.now()}-${rIdx}`,
    date: idxDate >= 0 ? (row[idxDate] || '').trim() : '',
    postType: normalizePostFormat(idxType >= 0 ? row[idxType] : 'Image'),
    caption: idxCaption >= 0 ? (row[idxCaption] || '').trim() : '',
    hashtags: idxHashtags >= 0 ? (row[idxHashtags] || '').trim() : '',
    likes: idxLikes >= 0 ? parseNullableNumber(row[idxLikes]) : null,
    comments: idxComments >= 0 ? parseNullableNumber(row[idxComments]) : null,
    saves: idxSaves >= 0 ? parseNullableNumber(row[idxSaves]) : null,
    shares: idxShares >= 0 ? parseNullableNumber(row[idxShares]) : null,
    reach: idxReach >= 0 ? parseNullableNumber(row[idxReach]) : null,
    impressions: idxImpressions >= 0 ? parseNullableNumber(row[idxImpressions]) : null,
  }));

  return { posts };
}
