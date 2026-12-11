// Real AI food-photo analysis via Vercel AI Gateway (vision model + structured output).
import { createGateway, generateText, Output } from "ai";
import { CONDITION_INFO } from "../health";
import type { Profile } from "../types";
import { referencePromptHint } from "../products/reference";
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

export async function analyzeImage(opts: {
  image: Uint8Array;
  mediaType: string;
  profile: Profile;
  userNote?: string;
}): Promise<VisionResult> {
  if (isMockAi()) return mockVision();

  const { profile } = opts;
  const conditions = profile.conditions.map((c) => CONDITION_INFO[c].label).join(", ") || "none";
  const prompt = [
    "You are a careful clinical nutrition analyst and community pharmacist working in the UAE. Look at this photo and decide what it shows.",
    "STEP 1 — set scan_type:",
    "- food: any meal, snack, fruit, drink or packaged food/drink meant to be eaten (including protein bars, protein powder, energy drinks, juices, baby formula).",
    "- product: anything that is NOT eaten as food — vitamins, minerals, supplements (tablets, capsules, softgels, gummies, sachets), herbal products, medicines (tablets, syrups, drops, inhalers), creams, ointments, gels, lotions, sunscreens, shampoos, cosmetics, baby care, oral care, medical devices.",
    "- none: neither of the above.",
    "IF FOOD: fill items, benefits, concerns, allergen_flags, diet_conflicts, clarification_question; set product to null.",
    "Identify every distinct food or drink separately and estimate each edible portion in grams, using plate/bowl/hand/cutlery size for scale.",
    "Recognise South Asian, Middle Eastern and international dishes by their proper names.",
    "For each item give a short generic English USDA search term, and your own per-100 g nutrient estimate (it is only used as a fallback).",
    "If a package barcode is clearly readable, return its digits. Never invent a barcode.",
    "If something important is unclear (cooking fat, hidden sauce, size), ask ONE clarification question.",
    "IF PRODUCT: set items to [] and fill product. Read the label carefully: name, brand, form, pack size and each active ingredient with its strength exactly as printed (null if not readable — never invent a strength).",
    "Explain in plain words what it is, its uses and real benefits, usual use, cautions, side effects, interactions and who should avoid it. Be honest: say when evidence is weak or when it only helps a deficiency.",
    "Set uae_status to how this kind of product is normally sold in UAE pharmacies. If the label is unreadable, identify it from packaging, lower confidence and say so in the summary.",
    `Products commonly sold in UAE pharmacies (recognition hints only): ${referencePromptHint()}.`,
    "IF NONE: set items to [], product to null, and image_problem to a short reason if the photo is too dark or blurry.",
    `User context — dietary preference: ${profile.dietary_preferences}; allergies: ${profile.allergies.join(", ") || "none"}; health conditions: ${conditions}.`,
    "Use the context only for allergen_flags, diet_conflicts and product.personal_alerts (e.g. NSAIDs with high blood pressure or kidney disease, sugar-coated gummies with diabetes, gelatin capsules for vegetarians, fish oil for vegans). Be honest about uncertainty. This is information, not a diagnosis.",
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
    throw new AiError("The scan could not be completed right now. Please try again.", "ai_failed");
  }
}

/** Cheap text-only check used by the health endpoint. */
export async function pingAi(modelId?: string): Promise<boolean> {
  if (isMockAi()) return true;
  const r = await generateText({ model: gatewayModel(modelId), prompt: "Reply with OK", maxOutputTokens: 200, abortSignal: AbortSignal.timeout(20_000) });
  return r.text.length > 0;
}
