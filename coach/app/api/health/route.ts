import { ok } from "@/lib/api";
import { aiModelId, isMockAi, pingAi } from "@/lib/ai/analyze";
import { databaseUrl } from "@/lib/db";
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
  const models = (url.searchParams.get("models") || aiModelId()).split(",").slice(0, 8);
  for (const m of models) {
    try {
      checks[`ai:${m}`] = (await pingAi(m)) ? "ok" : "empty reply";
    } catch (e) {
      checks[`ai:${m}`] = `failed: ${(e as Error).message.slice(0, 120)}`;
    }
  }
  return ok({ config, checks });
}
