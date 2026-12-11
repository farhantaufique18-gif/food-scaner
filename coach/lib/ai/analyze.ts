// Real AI food-photo analysis via Vercel AI Gateway (vision model + structured output).
import { createGateway, generateText, Output } from "ai";
import { CONDITION_INFO } from "../health";
import type { Profile } from "../types";
import { mockVision } from "./mock";
import { visionSchema, type VisionResult } from "./schema";

export class AiError extends Error {
  constructor(message: string, public code: "ai_failed" | "ai_not_configured") {
    super(message);
  }
}

export function aiModelId() {
  return process.env.AI_MODEL || "anthropic/claude-sonnet-5";
}

/** Demo results only when explicitly requested AND not in production. */
export function isMockAi() {
  return process.env.AI_PROVIDER === "mock" && process.env.NODE_ENV !== "production";
}

function gatewayModel(modelId = aiModelId()) {
  const apiKey = process.env.AI_API_KEY || process.env.AI_GATEWAY_API_KEY;
  if (!apiKey && !process.env.VERCEL_OIDC_TOKEN && !process.env.VERCEL) {
    throw new AiError("AI is not configured. Set AI_API_KEY (AI Gateway key) or deploy on Vercel.", "ai_not_configured");
  }
  return createGateway(apiKey ? { apiKey } : {})(modelId);
}

export async function analyzeFoodImage(opts: {
  image: Uint8Array;
  mediaType: string;
  profile: Profile;
  userNote?: string;
}): Promise<VisionResult> {
  if (isMockAi()) return mockVision();

  const { profile } = opts;
  const conditions = profile.conditions.map((c) => CONDITION_INFO[c].label).join(", ") || "none";
  const prompt = [
    "You are a careful nutrition analyst. Analyse this food photo.",
    "Identify every distinct food or drink separately and estimate each edible portion in grams, using plate/bowl/hand/cutlery size for scale.",
    "Recognise South Asian, Middle Eastern and international dishes by their proper names.",
    "For each item give a short generic English USDA search term, and your own per-100 g nutrient estimate (it is only used as a fallback).",
    "If a package barcode is clearly readable, return its digits. Never invent a barcode.",
    "If the photo has no food, set is_food=false. If something important is unclear (cooking fat, hidden sauce, size), ask ONE clarification question.",
    `User context — dietary preference: ${profile.dietary_preferences}; allergies: ${profile.allergies.join(", ") || "none"}; health conditions: ${conditions}.`,
    "Use the context only to fill allergen_flags, diet_conflicts and to make concerns relevant. Be honest about uncertainty.",
    opts.userNote ? `The user adds: "${opts.userNote.slice(0, 300)}" — use it to refine the result.` : "",
  ].filter(Boolean).join("\n");

  try {
    const result = await generateText({
      model: gatewayModel(),
      output: Output.object({ schema: visionSchema }),
      temperature: 0.2,
      maxRetries: 1,
      abortSignal: AbortSignal.timeout(55_000),
      messages: [
        {
          role: "user",
          content: [
            { type: "text", text: prompt },
            { type: "image", image: opts.image, mediaType: opts.mediaType },
          ],
        },
      ],
    });
    if (!result.output) throw new Error("No structured output");
    return result.output;
  } catch (e) {
    if (e instanceof AiError) throw e;
    console.error("[ai] analysis failed", e);
    throw new AiError("The AI could not analyse this photo right now. Please try again.", "ai_failed");
  }
}

/** Cheap text-only check used by the health endpoint. */
export async function pingAi(modelId?: string): Promise<boolean> {
  if (isMockAi()) return true;
  const r = await generateText({ model: gatewayModel(modelId), prompt: "Reply with OK", maxOutputTokens: 200, abortSignal: AbortSignal.timeout(20_000) });
  return r.text.length > 0;
}
