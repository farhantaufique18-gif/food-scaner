// Reference list of health products commonly sold in UAE pharmacies.
// Curated for this app (NOT the official MOHAP / Emirates Drug Establishment register, which is only
// issued on request). It helps the AI recognise products and lets the app show a "reference" match.
// Each entry: name, category, key ingredients, main use.

export interface RefProduct {
  name: string;
  aliases?: string[];
  category: string;
  ingredients: string;
  use: string;
}

export const UAE_REFERENCE: RefProduct[] = [
  // Multivitamins & vitamins
  { name: "Centrum Advance", aliases: ["centrum"], category: "Multivitamin", ingredients: "Vitamins A–K, minerals", use: "Daily multivitamin and mineral support" },
  { name: "Centrum Silver 50+", category: "Multivitamin", ingredients: "Vitamins and minerals for adults 50+", use: "Daily multivitamin for older adults" },
  { name: "Supradyn", category: "Multivitamin", ingredients: "Vitamins, minerals, CoQ10 (some variants)", use: "Energy and daily nutrient support" },
  { name: "Pharmaton", category: "Multivitamin", ingredients: "Vitamins, minerals, ginseng G115", use: "Tiredness and low energy" },
  { name: "Berocca", category: "Vitamin", ingredients: "B vitamins, vitamin C, magnesium, zinc, calcium", use: "Energy and mental performance" },
  { name: "Redoxon", category: "Vitamin", ingredients: "Vitamin C (some with zinc)", use: "Immune support" },
  { name: "Wellman", aliases: ["vitabiotics wellman"], category: "Multivitamin", ingredients: "Vitamins and minerals for men", use: "Daily nutrient support for men" },
  { name: "Wellwoman", aliases: ["vitabiotics wellwoman"], category: "Multivitamin", ingredients: "Vitamins and minerals for women", use: "Daily nutrient support for women" },
  { name: "Perfectil", category: "Supplement", ingredients: "Biotin, zinc, selenium, vitamins, plant extracts", use: "Hair, skin and nails" },
  { name: "Pregnacare", category: "Multivitamin", ingredients: "Folic acid 400 mcg, vitamin D, iron, other nutrients", use: "Before and during pregnancy" },
  { name: "Osteocare", category: "Mineral", ingredients: "Calcium, magnesium, vitamin D3, zinc", use: "Bone health" },
  { name: "Feroglobin", category: "Mineral", ingredients: "Iron (gentle), folic acid, B12, zinc", use: "Iron support, low iron" },
  { name: "Neurobion", category: "Vitamin", ingredients: "Vitamin B1, B6, B12", use: "Nerve health, B-vitamin deficiency" },
  { name: "Caltrate", category: "Mineral", ingredients: "Calcium carbonate, vitamin D3", use: "Bone health" },
  { name: "Seven Seas Cod Liver Oil", aliases: ["seven seas"], category: "Supplement", ingredients: "Omega-3 (EPA, DHA), vitamins A and D", use: "Heart, joints, general health" },
  { name: "Omega-3 Fish Oil", aliases: ["fish oil", "omega 3"], category: "Supplement", ingredients: "EPA, DHA", use: "Heart and triglyceride support" },
  { name: "Vitamin D3", aliases: ["d3", "cholecalciferol"], category: "Vitamin", ingredients: "Cholecalciferol (IU per dose)", use: "Vitamin D deficiency, bones, immunity" },
  { name: "Biotin", aliases: ["solaray biotin"], category: "Vitamin", ingredients: "Biotin (vitamin B7)", use: "Hair and nails when biotin is low" },
  { name: "Magnesium Glycinate", aliases: ["magnesium"], category: "Mineral", ingredients: "Magnesium bisglycinate", use: "Muscle cramps, sleep, magnesium top-up" },
  { name: "Zinc", category: "Mineral", ingredients: "Zinc (gluconate, picolinate or citrate)", use: "Immunity, skin, zinc top-up" },
  { name: "Doppelherz Kollagen Beauty", aliases: ["dh kollagen", "kollagen beauty", "doppelherz"], category: "Supplement", ingredients: "Collagen peptides, hyaluronic acid, vitamins", use: "Skin elasticity and hydration" },
  { name: "Doppelherz Kinder Omega-3", category: "Supplement", ingredients: "Omega-3 for children, vitamins", use: "Children's brain and eye development" },
  { name: "Solgar", category: "Supplement", ingredients: "Range: vitamins, minerals, herbal", use: "Depends on product" },
  { name: "Nature's Bounty Hair, Skin & Nails", aliases: ["nature's bounty"], category: "Supplement", ingredients: "Biotin, vitamins C and E, collagen (some)", use: "Hair, skin and nails" },
  { name: "Jamieson", category: "Supplement", ingredients: "Range: vitamins, minerals, probiotics", use: "Depends on product" },
  { name: "Now Foods", category: "Supplement", ingredients: "Range: vitamins, minerals, amino acids", use: "Depends on product" },
  { name: "OptiBac Probiotics", aliases: ["optibac"], category: "Supplement", ingredients: "Live bacterial cultures", use: "Gut and digestive health" },
  { name: "Culturelle", category: "Supplement", ingredients: "Lactobacillus rhamnosus GG", use: "Digestive health, after antibiotics" },
  { name: "Folic Acid", category: "Vitamin", ingredients: "Folic acid", use: "Pregnancy planning, anaemia support" },
  { name: "Ashwagandha", category: "Herbal", ingredients: "Withania somnifera root extract", use: "Stress and sleep support" },
  { name: "Melatonin", category: "Supplement", ingredients: "Melatonin", use: "Sleep onset and jet lag" },
  { name: "Glucosamine & Chondroitin", aliases: ["glucosamine"], category: "Supplement", ingredients: "Glucosamine sulfate, chondroitin", use: "Joint comfort" },
  { name: "Coenzyme Q10", aliases: ["coq10"], category: "Supplement", ingredients: "Ubiquinone or ubiquinol", use: "Energy, often with statins" },
  // Over-the-counter medicines
  { name: "Panadol", aliases: ["panadol advance", "panadol extra", "panadol cold & flu"], category: "Medicine (OTC)", ingredients: "Paracetamol (Extra adds caffeine)", use: "Pain and fever" },
  { name: "Adol", category: "Medicine (OTC)", ingredients: "Paracetamol", use: "Pain and fever" },
  { name: "Fevadol", category: "Medicine (OTC)", ingredients: "Paracetamol", use: "Pain and fever" },
  { name: "Brufen", aliases: ["ibuprofen"], category: "Medicine", ingredients: "Ibuprofen", use: "Pain, fever, inflammation" },
  { name: "Nurofen", category: "Medicine (OTC)", ingredients: "Ibuprofen", use: "Pain, fever, inflammation" },
  { name: "Aspirin", category: "Medicine", ingredients: "Acetylsalicylic acid", use: "Pain; low dose for heart (on doctor's advice)" },
  { name: "Strepsils", category: "Medicine (OTC)", ingredients: "Amylmetacresol, dichlorobenzyl alcohol", use: "Sore throat" },
  { name: "Otrivin", category: "Medicine (OTC)", ingredients: "Xylometazoline", use: "Blocked nose (max 7 days)" },
  { name: "Gaviscon", category: "Medicine (OTC)", ingredients: "Sodium alginate, sodium bicarbonate, calcium carbonate", use: "Heartburn and reflux" },
  { name: "Rennie", category: "Medicine (OTC)", ingredients: "Calcium carbonate, magnesium carbonate", use: "Heartburn and indigestion" },
  { name: "Imodium", category: "Medicine (OTC)", ingredients: "Loperamide", use: "Short-term diarrhoea" },
  { name: "Buscopan", category: "Medicine", ingredients: "Hyoscine butylbromide", use: "Stomach cramps" },
  { name: "Telfast", category: "Medicine", ingredients: "Fexofenadine", use: "Allergy and hay fever" },
  { name: "Zyrtec", category: "Medicine (OTC)", ingredients: "Cetirizine", use: "Allergy, itching" },
  { name: "Claritine", category: "Medicine (OTC)", ingredients: "Loratadine", use: "Allergy" },
  { name: "Voltaren Emulgel", aliases: ["voltaren"], category: "Medicine (topical)", ingredients: "Diclofenac gel", use: "Muscle and joint pain" },
  { name: "Deep Heat", category: "Medicine (topical)", ingredients: "Methyl salicylate, menthol", use: "Muscle aches" },
  { name: "Vicks VapoRub", aliases: ["vicks"], category: "Medicine (topical)", ingredients: "Camphor, menthol, eucalyptus oil", use: "Cold and blocked nose relief" },
  { name: "Canesten", category: "Medicine (topical)", ingredients: "Clotrimazole", use: "Fungal skin infections" },
  { name: "Daktarin", category: "Medicine (topical)", ingredients: "Miconazole", use: "Fungal skin infections" },
  { name: "Fucidin", category: "Medicine (topical, Rx)", ingredients: "Fusidic acid", use: "Bacterial skin infections" },
  { name: "Betadine", category: "Antiseptic", ingredients: "Povidone-iodine", use: "Wound and skin antiseptic" },
  { name: "Bepanthen", category: "Skin care / ointment", ingredients: "Dexpanthenol 5%", use: "Nappy rash, dry and damaged skin" },
  { name: "Sudocrem", category: "Skin care / cream", ingredients: "Zinc oxide, benzyl benzoate, lanolin", use: "Nappy rash, minor skin irritation" },
  { name: "Nizoral", category: "Medicine (topical)", ingredients: "Ketoconazole 2% shampoo", use: "Dandruff, seborrhoeic dermatitis" },
  { name: "Regaine", aliases: ["minoxidil"], category: "Hair care / medicine", ingredients: "Minoxidil 2% or 5%", use: "Hereditary hair loss" },
  // Skin & hair care
  { name: "CeraVe Moisturising Cream", aliases: ["cerave"], category: "Skin care", ingredients: "Ceramides 1, 3, 6-II, hyaluronic acid", use: "Dry skin, skin barrier repair" },
  { name: "CeraVe Hydrating Cleanser", category: "Skin care", ingredients: "Ceramides, hyaluronic acid", use: "Gentle cleansing for normal–dry skin" },
  { name: "La Roche-Posay Effaclar Duo", aliases: ["effaclar"], category: "Skin care", ingredients: "Niacinamide, LHA, salicylic acid", use: "Acne-prone skin" },
  { name: "La Roche-Posay Anthelios", aliases: ["anthelios"], category: "Sunscreen", ingredients: "UVA/UVB filters", use: "Sun protection" },
  { name: "La Roche-Posay Cicaplast Baume B5", aliases: ["cicaplast"], category: "Skin care", ingredients: "Panthenol 5%, madecassoside", use: "Irritated skin repair" },
  { name: "Bioderma Sensibio H2O", aliases: ["bioderma"], category: "Skin care", ingredients: "Micellar water", use: "Make-up removal, sensitive skin" },
  { name: "Bioderma Atoderm", category: "Skin care", ingredients: "Emollients, niacinamide", use: "Very dry / atopic skin" },
  { name: "Avène Cicalfate", aliases: ["avene"], category: "Skin care", ingredients: "Copper, zinc sulfate, sucralfate", use: "Irritated, damaged skin" },
  { name: "Eucerin", category: "Skin care", ingredients: "Range: urea, hyaluronic acid, SPF", use: "Depends on product" },
  { name: "Cetaphil Moisturising Cream", aliases: ["cetaphil"], category: "Skin care", ingredients: "Glycerin, niacinamide, panthenol", use: "Dry, sensitive skin" },
  { name: "Sebamed", category: "Skin care", ingredients: "pH 5.5 cleansers and creams", use: "Sensitive skin" },
  { name: "Vichy Minéral 89", aliases: ["mineral 89", "vichy"], category: "Skin care", ingredients: "Hyaluronic acid, volcanic water", use: "Hydration and skin barrier" },
  { name: "The Ordinary Niacinamide 10% + Zinc 1%", aliases: ["the ordinary"], category: "Skin care", ingredients: "Niacinamide 10%, zinc PCA 1%", use: "Oily skin, blemishes, pores" },
  { name: "Neutrogena Hydro Boost", aliases: ["neutrogena"], category: "Skin care", ingredients: "Hyaluronic acid", use: "Hydration" },
  { name: "Vichy Dercos", aliases: ["dercos"], category: "Hair care", ingredients: "Range: aminexil, selenium", use: "Hair loss, dandruff" },
  { name: "Mustela", category: "Baby care", ingredients: "Avocado perseose, emollients", use: "Baby skin care" },
];

const norm = (s: string) => s.toLowerCase().replace(/[^a-z0-9]+/g, " ").trim();

/** Finds the best reference entry for an identified product (longest matching name or alias). */
export function matchReference(name: string, brand?: string | null): RefProduct | null {
  const hay = ` ${norm(`${brand ?? ""} ${name}`)} `;
  let best: { ref: RefProduct; len: number } | null = null;
  for (const ref of UAE_REFERENCE) {
    for (const key of [ref.name, ...(ref.aliases ?? [])]) {
      const k = norm(key);
      if (k.length < 3) continue;
      if (hay.includes(` ${k} `) && (!best || k.length > best.len)) best = { ref, len: k.length };
    }
  }
  return best?.ref ?? null;
}

/** Compact one-line-per-product hint for the AI prompt. */
export function referencePromptHint() {
  return UAE_REFERENCE.map((r) => `${r.name} — ${r.ingredients}`).join("; ");
}
