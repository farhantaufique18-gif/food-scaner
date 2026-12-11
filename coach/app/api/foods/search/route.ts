import { handle, HttpError, ok } from "@/lib/api";
import { requireUserId } from "@/lib/auth";
import { searchFoods } from "@/lib/nutrition";
import { lookupBarcode } from "@/lib/nutrition/openfoodfacts";

export const GET = handle(async (req: Request) => {
  await requireUserId();
  const q = (new URL(req.url).searchParams.get("q") || "").trim().slice(0, 100);
  if (q.length < 2) throw new HttpError(400, "Type at least 2 letters.", "invalid_input");
  try {
    if (/^\d{8,14}$/.test(q)) {
      const label = await lookupBarcode(q, AbortSignal.timeout(8000));
      return ok({ results: label ? [{ id: `off-${label.barcode}`, name: label.name, per100g: label.per100g, source: "label", source_detail: `Manufacturer label via Open Food Facts (barcode ${label.barcode})` }] : [] });
    }
    const matches = await searchFoods(q);
    return ok({
      results: matches.map((m) => ({ id: `fdc-${m.fdcId}`, name: m.description, per100g: m.per100g, source: "usda", source_detail: `USDA FoodData Central: "${m.description}" (FDC ${m.fdcId})` })),
    });
  } catch (e) {
    console.error("[foods/search]", e);
    throw new HttpError(503, "The nutrition database is not reachable right now. Try again, or enter the values from the label yourself.", "nutrition_unavailable");
  }
});
