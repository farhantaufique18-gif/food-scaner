import { ok } from "@/lib/api";
import { aiModelId, analyzeImage, isMockAi, pingAi } from "@/lib/ai/analyze";
import { resolveItem } from "@/lib/nutrition";
import type { Profile } from "@/lib/types";
import { databaseUrl, getRepo } from "@/lib/db";
import { buildEntry } from "@/lib/service";
import { searchUsda, usdaKey } from "@/lib/nutrition/usda";

// Reports which real services are connected. Deep checks need ?deep=1&key=HEALTH_KEY.
export async function GET(req: Request) {
  const url = new URL(req.url);
  const config = {
    auth_secret: !!process.env.AUTH_SECRET,
    database: databaseUrl() ? "postgres" : process.env.BLOB_READ_WRITE_TOKEN ? "vercel-blob (private)" : "NOT CONNECTED",
    ai: isMockAi() ? "MOCK (dev only)" : process.env.AI_API_KEY || process.env.AI_GATEWAY_API_KEY ? "ai-gateway (api key)" : process.env.VERCEL ? "ai-gateway (vercel oidc)" : "NOT CONFIGURED",
    ai_model: aiModelId(),
    nutrition_api: usdaKey() === "DEMO_KEY" ? "usda (DEMO_KEY, rate-limited)" : "usda (own key)",
  };
  const key = process.env.HEALTH_KEY;
  if (url.searchParams.get("deep") !== "1" || !key || url.searchParams.get("key") !== key) return ok({ config });
  const checks: Record<string, string> = {};
  try {
    const m = await searchUsda("banana raw", AbortSignal.timeout(8000));
    checks.usda = m ? `ok: ${m.description} = ${m.per100g.calories} kcal/100g` : "no result";
  } catch (e) {
    checks.usda = `failed: ${(e as Error).message}`;
  }
  const models = url.searchParams.get("storage") === "1" ? [] : (url.searchParams.get("models") || aiModelId()).split(",").slice(0, 8);
  for (const m of models) {
    try {
      checks[`ai:${m}`] = (await pingAi(m)) ? "ok" : "empty reply";
    } catch (e) {
      checks[`ai:${m}`] = `failed: ${(e as Error).message.slice(0, 120)}`;
    }
  }
  // Storage round trip with a throwaway user id (cleaned up afterwards).
  if (url.searchParams.get("storage") === "1") {
    const repo = getRepo();
    const uid = "00000000-0000-4000-8000-000000000000";
    try {
      const date = "2000-01-01";
      const e = buildEntry({ userId: uid, date, mealType: "lunch", items: [{ name: "test", grams: 100, per100g: { calories: 100, protein: 1, carbs: 1, fat: 1, fiber: 0, sugar: 0, saturated_fat: 0, cholesterol: 0, sodium: 0, potassium: 0, calcium: 0, iron: 0, magnesium: 0, zinc: 0, phosphorus: 0 }, source: "manual", source_detail: "", confidence: 1 }] });
      await repo.saveEntry(uid, e);
      const listed = await repo.listEntries(uid, date, date);
      const got = await repo.getEntry(uid, e.id);
      const otherUser = await repo.getEntry("00000000-0000-4000-8000-000000000001", e.id);
      const deleted = await repo.deleteEntry(uid, e.id);
      const after = await repo.listEntries(uid, date, date);
      checks.storage = `${repo.kind}: saved+listed=${listed.length === 1}, get=${!!got}, other-user-blocked=${otherUser === null}, deleted=${deleted && after.length === 0}`;
    } catch (err) {
      checks.storage = `failed: ${(err as Error).message.slice(0, 200)}`;
    }
  }

  // Optional end-to-end photo test: &image=<https url of a food photo>
  const imageUrl = url.searchParams.get("image");
  let photo: unknown = undefined;
  if (imageUrl?.startsWith("https://")) {
    try {
      const res = await fetch(imageUrl, { signal: AbortSignal.timeout(15000), headers: { "User-Agent": "Mozilla/5.0 (selftest)" } });
      const type = (res.headers.get("content-type") || "image/jpeg").split(";")[0];
      const bytes = new Uint8Array(await res.arrayBuffer());
      const profile: Profile = { user_id: "selftest", name: "", weight: 80, height: 172, age: 45, sex: "male", activity_level: "light", goal: "lose", dietary_preferences: "none", allergies: ["peanuts"], conditions: ["diabetes", "hypertension"], manual_targets: false, calorie_target: 0, protein_target: 0, carb_target: 0, fat_target: 0, fiber_target: 0, updated_at: "" };
      const t0 = Date.now();
      const v = await analyzeImage({ image: bytes, mediaType: type, profile });
      const items = await Promise.all(v.items.map((it) => resolveItem({ name: it.name, database_query: it.database_query, grams: it.estimated_grams, confidence: it.confidence, ingredients: it.ingredients, barcode: it.barcode, purine_level: it.purine_level, ai_per100g: it.estimated_per_100g })));
      photo = { ms: Date.now() - t0, scan_type: v.scan_type, product: v.product, items: items.map((r) => ({ name: r.item.name, grams: r.item.grams, kcal100: r.item.per100g.calories, sodium100: r.item.per100g.sodium, source: r.item.source_detail, warnings: r.warnings })), benefits: v.benefits, concerns: v.concerns, clarification: v.clarification_question };
    } catch (e) {
      photo = { error: (e as Error).message.slice(0, 300) };
    }
  }
  return ok({ config, checks, photo });
}
