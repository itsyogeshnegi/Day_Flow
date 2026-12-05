import { GoogleGenAI } from "@google/genai";
import { z } from "zod";

export const DEFAULT_GEMINI_MODEL = process.env.GEMINI_MODEL || "gemini-4-hydrogen";
export const FALLBACK_GEMINI_MODEL = "gemini-3.5-flash-lite";

function isTransientCapacityError(err: unknown): boolean {
  const msg = err instanceof Error ? err.message : String(err || "");
  return /\b(503|429|UNAVAILABLE|high demand|overloaded|rate limit)\b/i.test(msg);
}

type JsonInteractionInput =
  | string
  | Array<
      | { type: "text"; text: string }
      | { type: "image"; data: string; mime_type: string }
    >;

async function createJsonInteraction(params: {
  system_instruction: string;
  input: JsonInteractionInput;
  schema: Record<string, unknown>;
  apiVersion?: "v1" | "v1beta";
}) {
  const ai = getClient(params.apiVersion);
  try {
    return await ai.interactions.create({
      model: DEFAULT_GEMINI_MODEL,
      store: false,
      system_instruction: params.system_instruction,
      input: params.input,
      response_format: {
        type: "text",
        mime_type: "application/json",
        schema: params.schema,
      },
    });
  } catch (err) {
    if (DEFAULT_GEMINI_MODEL !== FALLBACK_GEMINI_MODEL && isTransientCapacityError(err)) {
      return await ai.interactions.create({
        model: FALLBACK_GEMINI_MODEL,
        store: false,
        system_instruction: params.system_instruction,
        input: params.input,
        response_format: {
          type: "text",
          mime_type: "application/json",
          schema: params.schema,
        },
      });
    }
    throw err;
  }
}

export function getGeminiApiKey(): string | undefined {
  const key = process.env.GEMINI_API_KEY || process.env.GOOGLE_API_KEY;
  return key?.trim() ? key.trim() : undefined;
}

export function isGeminiConfigured(): boolean {
  return Boolean(getGeminiApiKey());
}

function getClient(apiVersion?: "v1" | "v1beta"): GoogleGenAI {
  const apiKey = getGeminiApiKey();
  if (!apiKey) {
    throw new Error(
      "GEMINI_API_KEY is not configured. Add GEMINI_API_KEY to web/.env.local and restart the server."
    );
  }
  return new GoogleGenAI(apiVersion ? { apiKey, apiVersion } : { apiKey });
}

const dateKeyRegex = /^\d{4}-\d{2}-\d{2}$/;
const timeRegex = /^([01]\d|2[0-3]):([0-5]\d)$/;

export const parsedAiTaskSchema = z.object({
  entityType: z.literal("task"),
  title: z.string().trim().min(1).max(250),
  description: z.string().trim().max(1000).optional().default(""),
  priority: z.enum(["urgent", "high", "medium", "low"]).optional().default("medium"),
  category: z
    .enum(["work", "personal", "study", "health", "finance", "other"])
    .optional()
    .default("work"),
  dueDateKey: z.string().regex(dateKeyRegex),
});

export const parsedAiInterviewSchema = z.object({
  entityType: z.literal("interview"),
  companyName: z.string().trim().min(1).max(150),
  position: z.string().trim().min(1).max(150),
  roundName: z.string().trim().max(120).optional().default("Round 1"),
  interviewDateKey: z.string().regex(dateKeyRegex),
  interviewTime: z
    .string()
    .trim()
    .refine((v) => !v || timeRegex.test(v))
    .optional()
    .default(""),
  sourceType: z
    .enum(["portal", "referral", "recruiter", "direct", "other"])
    .optional()
    .default("portal"),
  sourceName: z.string().trim().max(120).optional().default(""),
  notes: z.string().trim().max(1000).optional().default(""),
});

export const parsedAiSubscriptionSchema = z.object({
  entityType: z.literal("subscription"),
  name: z.string().trim().min(1).max(150),
  provider: z.string().trim().max(100).optional().default(""),
  category: z.string().trim().max(60).optional().default("SaaS"),
  amount: z.coerce.number().min(0).max(10000000),
  currency: z.string().trim().min(1).max(10).optional().default("INR"),
  billingCycle: z
    .enum(["weekly", "monthly", "quarterly", "yearly", "custom"])
    .optional()
    .default("monthly"),
  startDateKey: z.string().regex(dateKeyRegex),
  nextBillingDateKey: z.string().regex(dateKeyRegex),
});

export const parsedAiEmiSchema = z.object({
  entityType: z.literal("emi"),
  name: z.string().trim().min(1).max(150),
  provider: z.string().trim().max(100).optional().default(""),
  category: z.string().trim().max(60).optional().default("Credit Card EMI"),
  amount: z.coerce.number().min(1).max(10000000),
  currency: z.string().trim().min(1).max(10).optional().default("INR"),
  startDateKey: z.string().regex(dateKeyRegex),
  nextBillingDateKey: z.string().regex(dateKeyRegex),
  emiTotalInstallments: z.coerce.number().int().min(1).max(600).optional().default(12),
  emiPaidInstallments: z.coerce.number().int().min(0).max(600).optional().default(0),
});

export const parsedAiQuickAddSchema = z.discriminatedUnion("entityType", [
  parsedAiTaskSchema,
  parsedAiInterviewSchema,
  parsedAiSubscriptionSchema,
  parsedAiEmiSchema,
]);

export type ParsedAiQuickAdd = z.infer<typeof parsedAiQuickAddSchema>;

export const dailyBriefingSchema = z.object({
  headline: z.string().trim().min(1).max(240),
  topPriorities: z.array(z.string().trim().min(1).max(220)).min(1).max(4),
  focusTip: z.string().trim().min(1).max(280),
  billAlert: z.string().trim().max(220).optional().default(""),
});

export type DailyBriefingResult = z.infer<typeof dailyBriefingSchema>;

export const analyzedFoodSchema = z.object({
  foodName: z.string().trim().min(1).max(160),
  mealType: z.enum(["breakfast", "lunch", "dinner", "snack"]).optional().default("lunch"),
  portionSize: z.string().trim().max(100).optional().default("1 serving"),
  calories: z.coerce.number().min(0).max(20000),
  proteinGrams: z.coerce.number().min(0).max(2000).optional().default(0),
  carbsGrams: z.coerce.number().min(0).max(2000).optional().default(0),
  fatGrams: z.coerce.number().min(0).max(2000).optional().default(0),
  confidenceNote: z.string().trim().max(500).optional().default(""),
});

export type AnalyzedFoodResult = z.infer<typeof analyzedFoodSchema>;

export const interviewPrepSchema = z.object({
  focusAreas: z.array(z.string().trim().min(1).max(200)).min(1).max(6),
  sampleQuestions: z.array(z.string().trim().min(1).max(280)).min(1).max(6),
  quickChecklist: z.array(z.string().trim().min(1).max(200)).min(1).max(5),
});

export type InterviewPrepResult = z.infer<typeof interviewPrepSchema>;

function extractJsonText(rawText: string | null | undefined): unknown {
  if (!rawText) {
    throw new Error("Gemini returned an empty response.");
  }
  const cleaned = rawText
    .trim()
    .replace(/^```json\s*/i, "")
    .replace(/^```\s*/i, "")
    .replace(/```\s*$/i, "")
    .trim();
  return JSON.parse(cleaned);
}

export class GeminiService {
  static async parseNaturalLanguageQuickAdd(
    prompt: string,
    todayDateKey: string
  ): Promise<ParsedAiQuickAdd> {
    const cleanPrompt = prompt.trim();
    if (!cleanPrompt) {
      throw new Error("Please enter a command for Gemini to parse.");
    }

    const interaction = await createJsonInteraction({
      system_instruction: `You are DayFlow's structured productivity parser. Today's date is ${todayDateKey}.
Convert the user's natural language input into ONE JSON object for the best matching entityType:
- "task": general todo/work/study/personal/finance task (needs title, description, priority: urgent|high|medium|low, category: work|personal|study|health|finance|other, dueDateKey: YYYY-MM-DD)
- "interview": job interview / round (needs companyName, position, roundName, interviewDateKey: YYYY-MM-DD, interviewTime: HH:MM 24h or "", sourceType: portal|referral|recruiter|direct|other, sourceName, notes)
- "subscription": recurring SaaS/OTT/cloud/fitness subscription (needs name, provider, category, amount, currency default INR, billingCycle: weekly|monthly|quarterly|yearly|custom, startDateKey: YYYY-MM-DD, nextBillingDateKey: YYYY-MM-DD)
- "emi": loan or installment EMI (needs name, provider, category, amount, currency default INR, startDateKey: YYYY-MM-DD, nextBillingDateKey: YYYY-MM-DD, emiTotalInstallments, emiPaidInstallments)
Resolve relative dates like "today", "tomorrow", "next Monday" accurately against ${todayDateKey}.`,
      input: cleanPrompt,
      schema: {
        type: "object",
        properties: {
          entityType: {
            type: "string",
            enum: ["task", "interview", "subscription", "emi"],
          },
          title: { type: "string" },
          description: { type: "string" },
          priority: { type: "string", enum: ["urgent", "high", "medium", "low"] },
          category: { type: "string" },
          dueDateKey: { type: "string" },
          companyName: { type: "string" },
          position: { type: "string" },
          roundName: { type: "string" },
          interviewDateKey: { type: "string" },
          interviewTime: { type: "string" },
          sourceType: {
            type: "string",
            enum: ["portal", "referral", "recruiter", "direct", "other"],
          },
          sourceName: { type: "string" },
          notes: { type: "string" },
          name: { type: "string" },
          provider: { type: "string" },
          amount: { type: "number" },
          currency: { type: "string" },
          billingCycle: {
            type: "string",
            enum: ["weekly", "monthly", "quarterly", "yearly", "custom"],
          },
          startDateKey: { type: "string" },
          nextBillingDateKey: { type: "string" },
          emiTotalInstallments: { type: "integer" },
          emiPaidInstallments: { type: "integer" },
        },
        required: ["entityType"],
      },
    });

    const json = extractJsonText(interaction.output_text);
    const parsed = parsedAiQuickAddSchema.safeParse(json);
    if (!parsed.success) {
      throw new Error(
        `Could not parse command cleanly: ${parsed.error.issues.map((i) => i.message).join(", ")}`
      );
    }
    return parsed.data;
  }

  static async generateDailyBriefing(context: {
    userName: string;
    todayDateKey: string;
    pendingTasks: Array<{ title: string; priority: string; dueDateKey?: string | null }>;
    overdueCount: number;
    pendingHabits: string[];
    upcomingInterviews: Array<{ companyName: string; position: string; interviewDateKey: string }>;
    upcomingBills: Array<{ name: string; kind: string; amount: number; currency: string; nextBillingDateKey: string }>;
  }): Promise<DailyBriefingResult> {
    const interaction = await createJsonInteraction({
      system_instruction:
        "You are DayFlow's concise executive productivity coach. Produce a practical, motivating daily plan from the user's real schedule. Keep every bullet crisp and actionable.",
      input: JSON.stringify(context),
      schema: {
        type: "object",
        properties: {
          headline: { type: "string", description: "1-sentence summary of the day ahead" },
          topPriorities: {
            type: "array",
            items: { type: "string" },
            description: "Top 3 concrete actions for today",
          },
          focusTip: { type: "string", description: "Short tactical time/focus advice" },
          billAlert: {
            type: "string",
            description: "Short reminder if any subscription/EMI or interview is due soon, else empty string",
          },
        },
        required: ["headline", "topPriorities", "focusTip", "billAlert"],
      },
    });

    const json = extractJsonText(interaction.output_text);
    const parsed = dailyBriefingSchema.safeParse(json);
    if (!parsed.success) {
      throw new Error("Gemini returned an unexpected briefing format.");
    }
    return parsed.data;
  }

  static async generateInterviewPrep(interview: {
    companyName: string;
    position: string;
    currentRound?: string;
    notes?: string;
  }): Promise<InterviewPrepResult> {
    const interaction = await createJsonInteraction({
      system_instruction:
        "You are a senior technical interview coach. Tailor focus areas, realistic interview questions, and a pre-interview checklist specifically to the company, role, and round.",
      input: JSON.stringify(interview),
      schema: {
        type: "object",
        properties: {
          focusAreas: { type: "array", items: { type: "string" } },
          sampleQuestions: { type: "array", items: { type: "string" } },
          quickChecklist: { type: "array", items: { type: "string" } },
        },
        required: ["focusAreas", "sampleQuestions", "quickChecklist"],
      },
    });

    const json = extractJsonText(interaction.output_text);
    const parsed = interviewPrepSchema.safeParse(json);
    if (!parsed.success) {
      throw new Error("Gemini returned an unexpected interview prep format.");
    }
    return parsed.data;
  }

  static async analyzeFoodPhoto(params: {
    imageBase64: string;
    mimeType: string;
    mealHint?: string;
  }): Promise<AnalyzedFoodResult> {
    const cleanBase64 = params.imageBase64.replace(/^data:[^;]+;base64,/, "").trim();
    const interaction = await createJsonInteraction({
      apiVersion: "v1beta",
      system_instruction:
        "You are an expert nutritionist & calorie estimator specializing in Indian and international meals. Inspect the food image carefully, identify all visible items and portion sizes, and return accurate estimated calories (kcal) and macronutrients (proteinGrams, carbsGrams, fatGrams) as JSON.",
      input: [
        {
          type: "text",
          text: params.mealHint
            ? `Analyze this ${params.mealHint} meal photo and estimate total calories, portion size, protein, carbs, and fat.`
            : "Analyze this food photo and estimate foodName, mealType, portionSize, calories, proteinGrams, carbsGrams, fatGrams, and a concise confidenceNote listing detected items.",
        },
        {
          type: "image",
          data: cleanBase64,
          mime_type: params.mimeType,
        },
      ],
      schema: {
        type: "object",
        properties: {
          foodName: {
            type: "string",
            description: "Concise name of the meal or food items visible in the photo",
          },
          mealType: {
            type: "string",
            enum: ["breakfast", "lunch", "dinner", "snack"],
          },
          portionSize: {
            type: "string",
            description: "Estimated portion size, e.g. '1 plate (~350g)' or '2 slices'",
          },
          calories: { type: "number", description: "Estimated total calories in kcal" },
          proteinGrams: { type: "number" },
          carbsGrams: { type: "number" },
          fatGrams: { type: "number" },
          confidenceNote: {
            type: "string",
            description: "Brief breakdown of items identified and assumptions",
          },
        },
        required: [
          "foodName",
          "mealType",
          "portionSize",
          "calories",
          "proteinGrams",
          "carbsGrams",
          "fatGrams",
          "confidenceNote",
        ],
      },
    });

    const json = extractJsonText(interaction.output_text);
    const parsed = analyzedFoodSchema.safeParse(json);
    if (!parsed.success) {
      throw new Error("Gemini could not extract nutrition data from this image.");
    }
    return {
      ...parsed.data,
      calories: Math.round(parsed.data.calories),
      proteinGrams: Math.round(parsed.data.proteinGrams),
      carbsGrams: Math.round(parsed.data.carbsGrams),
      fatGrams: Math.round(parsed.data.fatGrams),
    };
  }
}
