import { AiError, analyzeImage, isMockAi } from "@/lib/ai/analyze";
import { errorResponse, handle, HttpError, ok } from "@/lib/api";
import { requireUserId } from "@/lib/auth";
import { resolveItem } from "@/lib/nutrition";
import { matchReference } from "@/lib/products/reference";
import { itemsTotals, requireProfile } from "@/lib/service";
import type { AnalysisResult, FoodItem, ProductScanResult } from "@/lib/types";
import { round } from "@/lib/types";

export const maxDuration = 60;

const TYPES = ["image/jpeg", "image/png", "image/webp"];
const MAX_BYTES = 4 * 1024 * 1024;

// The photo is analysed in memory and never stored.
export const POST = handle(async (req: Request) => {
  const userId = await requireUserId();
  const profile = await requireProfile(userId);

  let form: FormData;
  try {
    form = await req.formData();
  } catch {
    throw new HttpError(400, "Please choose a photo to upload.", "invalid_image");
  }
  const file = form.get("image");
  if (!(file instanceof Blob) || file.size === 0) throw new HttpError(400, "Please choose a photo to upload.", "invalid_image");
  if (!TYPES.includes(file.type)) throw new HttpError(415, "This file type is not supported. Use a JPG, PNG or WebP photo.", "invalid_image");
  if (file.size > MAX_BYTES) throw new HttpError(413, "The photo is too large (max 4 MB).", "invalid_image");
  const bytes = new Uint8Array(await file.arrayBuffer());
  if (!looksLikeImage(bytes)) throw new HttpError(415, "This doesn't look like a valid image file.", "invalid_image");
  const note = String(form.get("note") ?? "").slice(0, 300);

  let vision;
  try {
    vision = await analyzeImage({ image: bytes, mediaType: file.type, profile, userNote: note || undefined });
  } catch (e) {
    if (e instanceof AiError) return errorResponse(new HttpError(e.code === "ai_not_configured" ? 503 : 502, e.message, e.code));
    throw e;
  }

  if (vision.scan_type === "product" && vision.product) {
    const p = vision.product;
    const ref = matchReference(p.name, p.brand);
    const result: ProductScanResult = {
      kind: "product",
      product: p,
      reference: ref ? { name: ref.name, category: ref.category, ingredients: ref.ingredients, use: ref.use } : null,
      is_demo: isMockAi(),
    };
    return ok(result);
  }

  if (vision.scan_type !== "food" || vision.items.length === 0) {
    throw new HttpError(
      422,
      vision.image_problem
        ? `We couldn't read this photo — it looks ${vision.image_problem}. Please try again in better light.`
        : "We couldn't recognise a food or health product in this photo. Try a clearer, closer photo of the plate or the product label.",
      "no_food",
    );
  }

  const resolved = await Promise.all(
    vision.items.slice(0, 10).map((it) =>
      resolveItem({
        name: it.name,
        database_query: it.database_query,
        grams: Math.max(1, Math.min(3000, round(it.estimated_grams))),
        confidence: it.confidence,
        ingredients: it.ingredients,
        barcode: it.barcode,
        purine_level: it.purine_level,
        ai_per100g: it.estimated_per_100g,
      }),
    ),
  );
  const items: FoodItem[] = resolved.map((r) => r.item);
  const warnings = Array.from(new Set(resolved.flatMap((r) => r.warnings)));
  const totals = itemsTotals(items);
  const totalGrams = round(items.reduce((s, i) => s + i.grams, 0));
  const confidence = round(items.reduce((s, i) => s + i.confidence * i.grams, 0) / Math.max(1, totalGrams), 2);
  const portions = vision.items.map((it) => `${it.name}: ${it.portion_description} (~${round(it.estimated_grams)} g)`);
  const counts = { usda: 0, label: 0, ai_estimate: 0, manual: 0 };
  items.forEach((i) => counts[i.source]++);

  const lowConfidence = vision.items.filter((i) => i.confidence < 0.5).map((i) => i.name);
  const result: AnalysisResult & { warnings: string[] } = {
    kind: "food",
    items,
    totals,
    total_grams: totalGrams,
    confidence,
    food_name: items.map((i) => i.name).join(", "),
    portion: portions.join("; "),
    benefits: vision.benefits,
    concerns: vision.concerns,
    allergen_flags: vision.allergen_flags,
    diet_conflicts: vision.diet_conflicts,
    clarification_question:
      vision.clarification_question ?? (lowConfidence.length ? `I'm not sure about: ${lowConfidence.join(", ")}. What is it, and roughly how much?` : null),
    is_demo: isMockAi(),
    source_summary: [
      counts.label && `${counts.label} from manufacturer label`,
      counts.usda && `${counts.usda} from USDA database`,
      counts.ai_estimate && `${counts.ai_estimate} AI estimate`,
    ].filter(Boolean).join(", "),
    warnings,
  };
  return ok(result);
});

function looksLikeImage(b: Uint8Array) {
  if (b.length < 12) return false;
  const jpg = b[0] === 0xff && b[1] === 0xd8;
  const png = b[0] === 0x89 && b[1] === 0x50 && b[2] === 0x4e && b[3] === 0x47;
  const webp = b[0] === 0x52 && b[1] === 0x49 && b[8] === 0x57 && b[9] === 0x45;
  return jpg || png || webp;
}
