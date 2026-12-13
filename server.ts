import "dotenv/config";
import express from "express";
import fs from "fs";
import path from "path";
import { fileURLToPath } from "url";
import { createServer as createViteServer } from "vite";
import { GoogleGenAI, Type } from "@google/genai";

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = 3000;
const MODEL_NAME = "gemini-4-hydrogen";

function getGeminiClient(): GoogleGenAI {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey || apiKey.trim() === "" || apiKey === "MY_GEMINI_API_KEY") {
    throw new Error("GEMINI_API_KEY is not configured on the server.");
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        "User-Agent": "aistudio-build",
      },
    },
  });
}

async function withRetry<T>(fn: () => Promise<T>, maxRetries = 2): Promise<T> {
  let lastError: unknown;
  for (let attempt = 0; attempt <= maxRetries; attempt++) {
    try {
      return await fn();
    } catch (err: unknown) {
      lastError = err;
      const status = (err as { status?: number })?.status;
      const isRetryable = status === 429 || (typeof status === "number" && status >= 500);
      if (!isRetryable || attempt === maxRetries) {
        throw err;
      }
      await new Promise((r) => setTimeout(r, 600 * Math.pow(2, attempt)));
    }
  }
  throw lastError;
}

function formatErrorResponse(err: unknown): { status: number; message: string } {
  const anyErr = err as { status?: number; message?: string };
  const msg = anyErr?.message || "Unknown server error";
  if (msg.includes("GEMINI_API_KEY")) {
    return { status: 500, message: "Gemini API key is missing. Add GEMINI_API_KEY in Settings > Secrets." };
  }
  if (anyErr?.status === 400 || msg.includes("API_KEY_INVALID")) {
    return { status: 400, message: "The Gemini API request or API key was rejected. Check your input and Secrets settings." };
  }
  if (anyErr?.status === 403 || msg.includes("PERMISSION_DENIED")) {
    return { status: 403, message: "Permission denied by Gemini API. Verify your API key in Settings > Secrets." };
  }
  if (anyErr?.status === 429 || msg.includes("RESOURCE_EXHAUSTED")) {
    return { status: 429, message: "Gemini API rate limit reached. Please wait a few seconds and retry." };
  }
  return { status: 500, message: msg };
}

function safeParseJson<T>(rawText: string | undefined): T {
  if (!rawText || rawText.trim() === "") {
    throw new Error("Gemini returned an empty response.");
  }
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/\s*```$/i, "")
    .trim();
  return JSON.parse(cleaned) as T;
}

function isValidCategoryScore(obj: unknown): boolean {
  if (!obj || typeof obj !== "object") return false;
  const c = obj as Record<string, unknown>;
  return (
    typeof c.score === "number" &&
    typeof c.rationale === "string" &&
    typeof c.evidence === "string" &&
    typeof c.dependsOnMissingData === "boolean"
  );
}

function validateAuditPayload(data: unknown): asserts data is Record<string, unknown> {
  if (!data || typeof data !== "object") {
    throw new Error("Audit response is not a valid JSON object.");
  }
  const d = data as Record<string, unknown>;
  if (typeof d.overallScore !== "number" || d.overallScore < 0 || d.overallScore > 100) {
    throw new Error("Audit response missing valid overallScore (0-100).");
  }
  const cats = d.categoryScores as Record<string, unknown> | undefined;
  const requiredCats = [
    "profileOptimisation",
    "contentQuality",
    "postingConsistency",
    "formatMix",
    "engagementHealth",
    "hashtagAndCaptionStrategy",
    "brandConsistency",
    "audienceFit",
  ];
  if (!cats || typeof cats !== "object") {
    throw new Error("Audit response missing categoryScores.");
  }
  for (const key of requiredCats) {
    if (!isValidCategoryScore(cats[key])) {
      throw new Error(`Audit response missing valid categoryScores.${key}.`);
    }
  }
  if (!Array.isArray(d.strengths) || !Array.isArray(d.issues) || !Array.isArray(d.quickWins)) {
    throw new Error("Audit response missing strengths, issues, or quickWins arrays.");
  }
  if (!Array.isArray(d.contentPillars) || d.contentPillars.length < 1) {
    throw new Error("Audit response missing contentPillars.");
  }
  if (!d.formatMix || !d.postingCadence || !d.hashtagStrategy || !d.captionFormula) {
    throw new Error("Audit response missing strategy sections.");
  }
}

async function startServer() {
  const app = express();
  app.use(express.json({ limit: "35mb" }));

  // 1. Screenshot extraction endpoint
  app.post("/api/extract-screenshots", async (req, res) => {
    try {
      const { images, language = "English" } = req.body as {
        images?: Array<{ name: string; mimeType: string; base64: string }>;
        language?: string;
      };

      if (!Array.isArray(images) || images.length === 0) {
        return res.status(400).json({ error: "Please attach at least one screenshot." });
      }
      if (images.length > 12) {
        return res.status(400).json({ error: "Maximum 12 screenshots are allowed per extraction." });
      }

      const ai = getGeminiClient();
      const imageParts = images.map((img) => ({
        inlineData: {
          mimeType: img.mimeType || "image/png",
          data: img.base64,
        },
      }));

      const promptText = `Analyze these ${images.length} Instagram screenshots (which may include profile headers, post grids, individual post captions, or Insights screens).
Extract ONLY metrics, text, and details that are clearly visible in the screenshots.
- NEVER guess, estimate, or fabricate any numbers or text.
- If a numeric field (followerCount, followingCount, postCount, likes, comments, saves, shares, reach, impressions) is not visible, return null for it.
- If a date or caption is not visible, return "" for it.
- For postType, pick one of: "Reel", "Carousel", "Image", "Story".
- Output any descriptive notes in ${language}.
Image filenames in order: ${images.map((i, idx) => `${idx + 1}. ${i.name}`).join(", ")}`;

      const categorySchema = {
        type: Type.OBJECT,
        properties: {
          profile: {
            type: Type.OBJECT,
            properties: {
              username: { type: Type.STRING },
              displayName: { type: Type.STRING },
              category: { type: Type.STRING },
              bioText: { type: Type.STRING },
              websiteUrl: { type: Type.STRING },
              followerCount: { type: Type.NUMBER, nullable: true },
              followingCount: { type: Type.NUMBER, nullable: true },
              postCount: { type: Type.NUMBER, nullable: true },
            },
          },
          posts: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                sourceImageName: { type: Type.STRING },
                date: { type: Type.STRING, description: "YYYY-MM-DD if visible, else empty string" },
                postType: { type: Type.STRING, enum: ["Reel", "Carousel", "Image", "Story"] },
                caption: { type: Type.STRING },
                hashtags: { type: Type.STRING },
                likes: { type: Type.NUMBER, nullable: true },
                comments: { type: Type.NUMBER, nullable: true },
                saves: { type: Type.NUMBER, nullable: true },
                shares: { type: Type.NUMBER, nullable: true },
                reach: { type: Type.NUMBER, nullable: true },
                impressions: { type: Type.NUMBER, nullable: true },
                notes: { type: Type.STRING },
              },
              required: ["sourceImageName", "date", "postType", "caption", "hashtags", "notes"],
            },
          },
        },
        required: ["profile", "posts"],
      };

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: {
            parts: [...imageParts, { text: promptText }],
          },
          config: {
            systemInstruction:
              "You are a meticulous Instagram analytics data extractor. Only transcribe visible numbers and text from screenshots. Never hallucinate missing metrics.",
            responseMimeType: "application/json",
            responseSchema: categorySchema,
          },
        })
      );

      const parsed = safeParseJson<Record<string, unknown>>(response.text);
      return res.json(parsed);
    } catch (err) {
      const formatted = formatErrorResponse(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 2. Full Audit endpoint
  app.post("/api/audit", async (req, res) => {
    try {
      const { profile, posts, computedMetrics, completeness, language = "English" } = req.body;
      if (!profile) {
        return res.status(400).json({ error: "Profile details are required to run an audit." });
      }

      const hasIdentifier =
        Boolean(profile.username?.trim()) ||
        Boolean(profile.profileUrl?.trim()) ||
        Boolean(profile.displayName?.trim()) ||
        (Array.isArray(posts) && posts.length > 0);

      if (!hasIdentifier) {
        return res
          .status(400)
          .json({ error: "Enter at least an Instagram handle or profile URL to run an audit." });
      }

      const ai = getGeminiClient();
      const hasCompetitors =
        typeof profile.competitorHandles === "string" && profile.competitorHandles.trim().length > 0;
      const isMinimalInput =
        (!Array.isArray(posts) || posts.length === 0) &&
        !profile.bioText?.trim() &&
        profile.followerCount === null;

      const categoryDetailSchema = {
        type: Type.OBJECT,
        properties: {
          score: { type: Type.INTEGER },
          rationale: { type: Type.STRING },
          evidence: { type: Type.STRING },
          dependsOnMissingData: { type: Type.BOOLEAN },
          missingDataNote: { type: Type.STRING },
        },
        required: ["score", "rationale", "evidence", "dependsOnMissingData"],
      };

      const auditSchema = {
        type: Type.OBJECT,
        properties: {
          overallScore: { type: Type.INTEGER },
          dataAssumptions: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          categoryScores: {
            type: Type.OBJECT,
            properties: {
              profileOptimisation: categoryDetailSchema,
              contentQuality: categoryDetailSchema,
              postingConsistency: categoryDetailSchema,
              formatMix: categoryDetailSchema,
              engagementHealth: categoryDetailSchema,
              hashtagAndCaptionStrategy: categoryDetailSchema,
              brandConsistency: categoryDetailSchema,
              audienceFit: categoryDetailSchema,
            },
            required: [
              "profileOptimisation",
              "contentQuality",
              "postingConsistency",
              "formatMix",
              "engagementHealth",
              "hashtagAndCaptionStrategy",
              "brandConsistency",
              "audienceFit",
            ],
          },
          strengths: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          issues: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                severity: { type: Type.STRING, enum: ["critical", "high", "medium", "low"] },
                description: { type: Type.STRING },
                recommendedFix: { type: Type.STRING },
                dependsOnMissingData: { type: Type.BOOLEAN },
              },
              required: ["id", "severity", "description", "recommendedFix", "dependsOnMissingData"],
            },
          },
          quickWins: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                action: { type: Type.STRING },
                impact: { type: Type.STRING },
              },
              required: ["id", "action", "impact"],
            },
          },
          contentPillars: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                id: { type: Type.STRING },
                name: { type: Type.STRING },
                purpose: { type: Type.STRING },
                exampleTopics: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                },
              },
              required: ["id", "name", "purpose", "exampleTopics"],
            },
          },
          formatMix: {
            type: Type.OBJECT,
            properties: {
              reelsPct: { type: Type.INTEGER },
              carouselsPct: { type: Type.INTEGER },
              imagesPct: { type: Type.INTEGER },
              storiesPct: { type: Type.INTEGER },
              rationale: { type: Type.STRING },
              dependsOnMissingData: { type: Type.BOOLEAN },
            },
            required: ["reelsPct", "carouselsPct", "imagesPct", "storiesPct", "rationale", "dependsOnMissingData"],
          },
          postingCadence: {
            type: Type.OBJECT,
            properties: {
              reelsPerWeek: { type: Type.INTEGER },
              carouselsPerWeek: { type: Type.INTEGER },
              imagesPerWeek: { type: Type.INTEGER },
              storiesPerWeek: { type: Type.INTEGER },
              totalFeedPostsPerWeek: { type: Type.INTEGER },
              bestDays: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
              },
              rationale: { type: Type.STRING },
              dependsOnMissingData: { type: Type.BOOLEAN },
            },
            required: [
              "reelsPerWeek",
              "carouselsPerWeek",
              "imagesPerWeek",
              "storiesPerWeek",
              "totalFeedPostsPerWeek",
              "bestDays",
              "rationale",
              "dependsOnMissingData",
            ],
          },
          hashtagStrategy: {
            type: Type.OBJECT,
            properties: {
              broadTags: { type: Type.ARRAY, items: { type: Type.STRING } },
              nicheTags: { type: Type.ARRAY, items: { type: Type.STRING } },
              brandedTags: { type: Type.ARRAY, items: { type: Type.STRING } },
              rotationGuidance: { type: Type.STRING },
            },
            required: ["broadTags", "nicheTags", "brandedTags", "rotationGuidance"],
          },
          captionFormula: {
            type: Type.OBJECT,
            properties: {
              hookGuidance: { type: Type.STRING },
              bodyGuidance: { type: Type.STRING },
              ctaGuidance: { type: Type.STRING },
              exampleCaptions: {
                type: Type.ARRAY,
                items: {
                  type: Type.OBJECT,
                  properties: {
                    title: { type: Type.STRING },
                    hook: { type: Type.STRING },
                    body: { type: Type.STRING },
                    cta: { type: Type.STRING },
                    fullCaption: { type: Type.STRING },
                  },
                  required: ["title", "hook", "body", "cta", "fullCaption"],
                },
              },
            },
            required: ["hookGuidance", "bodyGuidance", "ctaGuidance", "exampleCaptions"],
          },
          competitorNotes: { type: Type.STRING },
        },
        required: [
          "overallScore",
          "dataAssumptions",
          "categoryScores",
          "strengths",
          "issues",
          "quickWins",
          "contentPillars",
          "formatMix",
          "postingCadence",
          "hashtagStrategy",
          "captionFormula",
          "competitorNotes",
        ],
      };

      const systemInstruction = `You are a senior Instagram strategist auditing an Instagram professional account.
Strict accuracy & integrity rules:
1. Base EVERY claim strictly on the provided profile, post data, and pre-computed metrics.
2. NEVER fabricate follower counts, engagement rates, reach numbers, post metrics, or competitor figures. If a metric is missing or marked "Not provided", explicitly cite that it was not provided.
3. Whenever data is thin or incomplete (especially when only an Instagram handle and/or profile URL is supplied), explicitly state your assumptions in "dataAssumptions" AND set "dependsOnMissingData": true on every category score, issue, or recommendation affected by missing inputs.${
        isMinimalInput
          ? "\n   MINIMAL INPUT MODE ACTIVE: Only minimal account identifiers were provided (no bio, follower counts, or post metrics). Score only what can be reasonably assessed from the handle/URL (e.g. handle memorability, discoverability, URL formatting), give conservative baseline scores with explicit missing-data caveats for unverified categories, and include quickWins focused on gathering baseline Insights and optimizing core profile essentials."
          : ""
      }
4. Ensure formatMix percentages (reelsPct + carouselsPct + imagesPct + storiesPct) sum to 100.
5. Provide 3 to 5 contentPillars tailored to the brand's niche, business goals, and target audience (or stated niche hypothesis if minimal input).
6. Provide up to 5 concrete quickWins doable this week.
7. Provide exactly 2 complete exampleCaptions in captionFormula.
8. For competitorNotes: ${
        hasCompetitors
          ? "Reference ONLY the competitor handles provided by the user and strategic positioning/observation opportunities around them—never invent fake competitor follower counts or engagement metrics."
          : 'Return an empty string "" because no competitor handles were provided.'
      }
9. Write ALL natural-language strings in ${language}.`;

      const prompt = JSON.stringify({
        profile,
        postsCount: Array.isArray(posts) ? posts.length : 0,
        posts: Array.isArray(posts) ? posts : [],
        computedMetrics,
        completeness,
      });

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Perform a thorough Instagram account audit on this account payload:\n${prompt}`,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: auditSchema,
          },
        })
      );

      const parsed = safeParseJson<Record<string, unknown>>(response.text);
      validateAuditPayload(parsed);

      if (!hasCompetitors) {
        parsed.competitorNotes = "";
      }

      return res.json({
        ...parsed,
        generatedAt: new Date().toISOString(),
      });
    } catch (err) {
      const formatted = formatErrorResponse(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 3. Content Calendar generation endpoint
  app.post("/api/calendar", async (req, res) => {
    try {
      const { profile, audit, startDate, daysCount = 30, language = "English" } = req.body;
      if (!profile || !audit) {
        return res.status(400).json({ error: "Profile and completed audit are required to generate a calendar." });
      }
      if (![7, 14, 30].includes(Number(daysCount))) {
        return res.status(400).json({ error: "daysCount must be 7, 14, or 30." });
      }

      const ai = getGeminiClient();
      const targetPostCount =
        daysCount === 7
          ? Math.max(4, Math.min(7, audit.postingCadence?.totalFeedPostsPerWeek || 5))
          : daysCount === 14
          ? Math.max(8, Math.min(14, (audit.postingCadence?.totalFeedPostsPerWeek || 5) * 2))
          : Math.max(15, Math.min(26, Math.round(((audit.postingCadence?.totalFeedPostsPerWeek || 5) / 7) * 30)));

      const calendarSchema = {
        type: Type.OBJECT,
        properties: {
          entries: {
            type: Type.ARRAY,
            items: {
              type: Type.OBJECT,
              properties: {
                date: { type: Type.STRING, description: "YYYY-MM-DD within the requested date window" },
                dayOfWeek: { type: Type.STRING },
                timeSlot: { type: Type.STRING, description: "e.g. 09:30 AM or 06:00 PM" },
                format: { type: Type.STRING, enum: ["Reel", "Carousel", "Image", "Story"] },
                pillar: { type: Type.STRING, description: "Must match one of the audit contentPillars names exactly" },
                workingTitle: { type: Type.STRING },
                hook: { type: Type.STRING, description: "Scroll-stopping first line" },
                captionDraft: { type: Type.STRING, description: "150 to 220 characters" },
                hashtags: {
                  type: Type.ARRAY,
                  items: { type: Type.STRING },
                  description: "5 to 10 relevant hashtags including #",
                },
                cta: { type: Type.STRING },
                visualBrief: { type: Type.STRING, description: "1-2 sentences shot list or design direction" },
              },
              required: [
                "date",
                "dayOfWeek",
                "timeSlot",
                "format",
                "pillar",
                "workingTitle",
                "hook",
                "captionDraft",
                "hashtags",
                "cta",
                "visualBrief",
              ],
            },
          },
        },
        required: ["entries"],
      };

      const systemInstruction = `You are a senior Instagram content strategist building an executable content calendar.
Rules:
1. Generate ${targetPostCount} calendar entries spread across the ${daysCount}-day window starting on ${startDate}.
2. Every entry's "pillar" MUST match one of the audit's contentPillars names exactly: ${(audit.contentPillars || [])
        .map((p: { name: string }) => p.name)
        .join(", ")}.
3. Respect the audit's recommended formatMix (Reels ${audit.formatMix?.reelsPct}%, Carousels ${audit.formatMix?.carouselsPct}%, Images ${audit.formatMix?.imagesPct}%, Stories ${audit.formatMix?.storiesPct}%) and postingCadence.
4. Keep each captionDraft tight and punchy, strictly between 150 and 220 characters.
5. Include 5 to 10 hashtags per entry drawing from the audit's broad/niche/branded hashtag pools.
6. Match the brand's tone (${(profile.brandTone || []).join(", ")}) and target audience (${profile.targetAudience}).
7. Write ALL output in ${language}.`;

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Create a ${daysCount}-day Instagram content calendar starting ${startDate} for @${profile.username} (${profile.displayName}, ${profile.category}).
Business Goals: ${(profile.businessGoals || []).join(", ")}
Content Pillars: ${JSON.stringify(audit.contentPillars)}
Format Mix: ${JSON.stringify(audit.formatMix)}
Posting Cadence: ${JSON.stringify(audit.postingCadence)}
Hashtag Strategy: ${JSON.stringify(audit.hashtagStrategy)}
Caption Formula: ${JSON.stringify({
            hookGuidance: audit.captionFormula?.hookGuidance,
            bodyGuidance: audit.captionFormula?.bodyGuidance,
            ctaGuidance: audit.captionFormula?.ctaGuidance,
          })}`,
          config: {
            systemInstruction,
            responseMimeType: "application/json",
            responseSchema: calendarSchema,
          },
        })
      );

      const parsed = safeParseJson<{ entries?: unknown[] }>(response.text);
      if (!parsed || !Array.isArray(parsed.entries) || parsed.entries.length === 0) {
        throw new Error("Gemini returned an empty or malformed calendar.");
      }

      return res.json(parsed);
    } catch (err) {
      const formatted = formatErrorResponse(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // 4. Single calendar entry regeneration endpoint
  app.post("/api/regenerate-entry", async (req, res) => {
    try {
      const { profile, audit, entry, instruction = "", language = "English" } = req.body;
      if (!profile || !entry) {
        return res.status(400).json({ error: "Profile and target entry are required." });
      }

      const ai = getGeminiClient();

      const entrySchema = {
        type: Type.OBJECT,
        properties: {
          date: { type: Type.STRING },
          dayOfWeek: { type: Type.STRING },
          timeSlot: { type: Type.STRING },
          format: { type: Type.STRING, enum: ["Reel", "Carousel", "Image", "Story"] },
          pillar: { type: Type.STRING },
          workingTitle: { type: Type.STRING },
          hook: { type: Type.STRING },
          captionDraft: { type: Type.STRING },
          hashtags: {
            type: Type.ARRAY,
            items: { type: Type.STRING },
          },
          cta: { type: Type.STRING },
          visualBrief: { type: Type.STRING },
        },
        required: [
          "date",
          "dayOfWeek",
          "timeSlot",
          "format",
          "pillar",
          "workingTitle",
          "hook",
          "captionDraft",
          "hashtags",
          "cta",
          "visualBrief",
        ],
      };

      const response = await withRetry(() =>
        ai.models.generateContent({
          model: MODEL_NAME,
          contents: `Regenerate this single Instagram content calendar entry while keeping its date (${entry.date}) and dayOfWeek (${entry.dayOfWeek}) unless the instruction asks otherwise.
Account: @${profile.username} (${profile.category}) | Tone: ${(profile.brandTone || []).join(", ")} | Audience: ${profile.targetAudience}
Available Content Pillars: ${(audit?.contentPillars || []).map((p: { name: string }) => p.name).join(", ") || entry.pillar}
Current Entry: ${JSON.stringify(entry)}
User Instruction: ${instruction.trim() ? instruction : "Create a fresh, stronger angle while staying on-brand."}
Keep captionDraft between 150 and 220 characters, include 5-10 hashtags, and write everything in ${language}.`,
          config: {
            systemInstruction: `You are a senior Instagram strategist refreshing a single calendar entry. Respond strictly in ${language}.`,
            responseMimeType: "application/json",
            responseSchema: entrySchema,
          },
        })
      );

      const parsed = safeParseJson<Record<string, unknown>>(response.text);
      if (!parsed || typeof parsed.workingTitle !== "string" || typeof parsed.hook !== "string") {
        throw new Error("Regenerated entry returned invalid format.");
      }
      return res.json(parsed);
    } catch (err) {
      const formatted = formatErrorResponse(err);
      return res.status(formatted.status).json({ error: formatted.message });
    }
  });

  // Vite dev middleware or production static build
  if (process.env.NODE_ENV !== "production") {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: "spa",
    });
    app.use(vite.middlewares);
  } else {
    const distPath = path.resolve(__dirname, "dist");
    app.use(express.static(distPath));
    app.get("/{*path}", (_req, res) => {
      res.sendFile(path.join(distPath, "index.html"));
    });
  }

  app.listen(PORT, "0.0.0.0", () => {
    console.log(`Server running on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error("Failed to start server:", err);
  process.exit(1);
});
