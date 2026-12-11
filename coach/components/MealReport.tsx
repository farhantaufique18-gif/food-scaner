"use client";
import { useMemo, useState } from "react";
import { checkMeal } from "@/lib/health";
import type { AnalysisResult, FoodItem, MealType, Nutrients, Profile, Targets } from "@/lib/types";
import { MEAL_TYPES, round, scaleNutrients, sumNutrients } from "@/lib/types";
import { IconAlert, IconCheck, IconClose, IconEdit, IconHelp, IconInfo, IconPlate, IconPulse, IconShield, IconTarget, IconTick } from "./icons";
import { CardHead, MEAL_LABEL, SOURCE_LABEL } from "./ui";

type Extra = Partial<Pick<AnalysisResult, "benefits" | "concerns" | "allergen_flags" | "diet_conflicts" | "clarification_question" | "is_demo" | "source_summary">> & { warnings?: string[] };

/** The full nutrition report with editable portions. Used for scans, edits and manual adds. */
export function MealReport(props: {
  items: FoodItem[];
  mealType: MealType;
  date: string;
  profile: Profile;
  targets: Targets;
  consumedToday: Nutrients;
  extra?: Extra;
  saveLabel: string;
  onSave: (items: FoodItem[], mealType: MealType) => Promise<void>;
  onCancel: () => void;
  onClarify?: (answer: string) => void;
  startEditing?: boolean;
}) {
  const [items, setItems] = useState<FoodItem[]>(props.items);
  const [gramsText, setGramsText] = useState<string[]>(props.items.map((i) => String(Math.round(i.grams))));
  const [mealType, setMealType] = useState<MealType>(props.mealType);
  const [editing, setEditing] = useState(!!props.startEditing);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [answer, setAnswer] = useState("");
  const x = props.extra ?? {};
  const t = props.targets;

  const totals = useMemo(() => sumNutrients(items.map((i) => scaleNutrients(i.per100g, i.grams))), [items]);
  const grams = items.reduce((s, i) => s + i.grams, 0);
  const check = useMemo(
    () => checkMeal({ meal: totals, grams, items, profile: props.profile, targets: t, consumedToday: props.consumedToday, mealType, allergenFlags: x.allergen_flags, dietConflicts: x.diet_conflicts }),
    [totals, grams, items, props.profile, t, props.consumedToday, mealType, x.allergen_flags, x.diet_conflicts],
  );
  const confidence = items.reduce((s, i) => s + i.confidence * i.grams, 0) / Math.max(1, grams);
  const gramsInvalid = gramsText.some((g) => !(Number(g) > 0 && Number(g) <= 5000));

  function setGrams(idx: number, text: string) {
    setGramsText((g) => g.map((v, i) => (i === idx ? text : v)));
    const v = Number(text);
    if (v > 0 && v <= 5000) setItems((its) => its.map((it, i) => (i === idx ? { ...it, grams: v } : it)));
  }
  function scaleAll(f: number) {
    const next = items.map((it) => ({ ...it, grams: Math.max(1, Math.round(it.grams * f)) }));
    setItems(next);
    setGramsText(next.map((i) => String(i.grams)));
  }
  function removeItem(idx: number) {
    setItems((its) => its.filter((_, i) => i !== idx));
    setGramsText((g) => g.filter((_, i) => i !== idx));
  }

  async function save() {
    setError("");
    if (!items.length) return setError("Add at least one food item.");
    if (gramsInvalid) return setError("Each portion must be between 1 and 5000 g.");
    setBusy(true);
    try {
      await props.onSave(items, mealType);
    } catch (e) {
      setError((e as Error).message);
      setBusy(false);
    }
  }

  const verdictText = check.verdict === "danger" ? "Not advised for you in this amount" : check.verdict === "warning" ? "Acceptable, but watch the portion" : "A good choice for you";
  const verdictIcon = check.verdict === "danger" ? <IconAlert size={22} /> : check.verdict === "warning" ? <IconInfo size={22} /> : <IconShield size={22} />;

  return (
    <div className="stack">
      {x.is_demo && <div className="demo-banner">Demo result from the test AI. This is not a real analysis.</div>}

      <section className={`verdict ${check.verdict}`} aria-live="polite">
        <span className={`ico lg ${check.verdict === "danger" ? "danger" : check.verdict === "warning" ? "warn" : "ok"}`} aria-hidden>{verdictIcon}</span>
        <div>
          <div className="verdict-title">{verdictText}</div>
          <div className="verdict-food">{items.map((i) => i.name).join(" + ") || "No items"}</div>
          <div className="verdict-meta">About {Math.round(grams)} g · analysis confidence {Math.round(confidence * 100)}%</div>
        </div>
      </section>

      {check.alerts.length > 0 && (
        <section className="alerts">
          {check.alerts.map((a, i) => (
            <div key={i} className={`alert ${a.level}`}>
              {a.level === "good" ? <IconCheck size={18} /> : a.level === "info" ? <IconInfo size={18} /> : <IconAlert size={18} />}
              <div><b>{a.title}</b><p>{a.message}</p></div>
            </div>
          ))}
        </section>
      )}

      {x.clarification_question && props.onClarify && (
        <section className="card clarify">
          <CardHead icon={<IconHelp size={18} />} title={x.clarification_question} />
          <div className="row">
            <input value={answer} onChange={(e) => setAnswer(e.target.value)} placeholder="Your answer, e.g. 'fried in ghee, 2 rotis'" maxLength={300} />
            <button className="btn btn-secondary" disabled={!answer.trim()} onClick={() => props.onClarify!(answer.trim())}>Update</button>
          </div>
        </section>
      )}

      <section className="card">
        <CardHead icon={<IconPlate size={18} />} title="Foods & portions" action={<button className="btn btn-small" onClick={() => setEditing((e) => !e)}>{editing ? <><IconTick size={15} />Done</> : <><IconEdit size={15} />Adjust portions</>}</button>} />
        <ul className="item-list">
          {items.map((it, idx) => (
            <li key={idx}>
              <div className="item-main">
                <b>{it.name}</b>
                <small className={`src src-${it.source}`}>{SOURCE_LABEL[it.source]}</small>
                <small className="muted">{it.source_detail}</small>
              </div>
              {editing ? (
                <div className="item-edit">
                  <input type="number" inputMode="numeric" min={1} max={5000} value={gramsText[idx]} onChange={(e) => setGrams(idx, e.target.value)} aria-label={`Grams of ${it.name}`} className={Number(gramsText[idx]) > 0 && Number(gramsText[idx]) <= 5000 ? "" : "invalid"} />
                  <span>g</span>
                  <button className="icon-btn" onClick={() => removeItem(idx)} aria-label={`Remove ${it.name}`}><IconClose size={16} /></button>
                </div>
              ) : (
                <span className="item-g">{Math.round(it.grams)} g<br /><small className="muted">{Math.round(scaleNutrients(it.per100g, it.grams).calories)} kcal</small></span>
              )}
            </li>
          ))}
        </ul>
        {editing && (
          <div className="row wrap">
            <button className="btn btn-small" onClick={() => scaleAll(0.5)}>½ portion</button>
            <button className="btn btn-small" onClick={() => scaleAll(0.75)}>¾</button>
            <button className="btn btn-small" onClick={() => scaleAll(1.25)}>1¼</button>
            <button className="btn btn-small" onClick={() => scaleAll(1.5)}>1½</button>
            <button className="btn btn-small" onClick={() => scaleAll(2)}>2×</button>
          </div>
        )}
        {gramsInvalid && <p className="form-error">Each portion must be between 1 and 5000 g.</p>}
      </section>

      <section className="card">
        <CardHead icon={<IconPulse size={18} />} title="Nutrition for this portion" tone="teal" />
        <div className="kcal-hero"><b>{Math.round(totals.calories)}</b> kcal <span className="muted small">= {Math.round((totals.calories / t.calorie_target) * 100)}% of your day</span></div>
        <div className="macro-grid">
          <Macro label="Protein" v={totals.protein} unit="g" target={t.protein_target} />
          <Macro label="Carbs" v={totals.carbs} unit="g" target={t.carb_target} />
          <Macro label="Fat" v={totals.fat} unit="g" target={t.fat_target} />
          <Macro label="Fibre" v={totals.fiber} unit="g" target={t.fiber_target} />
        </div>
        <table className="ntable">
          <tbody>
            <NRow label="Sugar" v={totals.sugar} unit="g" target={t.sugar_limit} limit />
            <NRow label="Saturated fat" v={totals.saturated_fat} unit="g" target={t.saturated_fat_limit} limit />
            <NRow label="Cholesterol" v={totals.cholesterol} unit="mg" target={t.cholesterol_limit} limit />
            <NRow label="Sodium (salt)" v={totals.sodium} unit="mg" target={t.sodium_limit} limit />
          </tbody>
        </table>
        <h3 className="small-head">Minerals</h3>
        <table className="ntable">
          <tbody>
            <NRow label="Potassium" v={totals.potassium} unit="mg" target={t.potassium_limit ?? t.potassium_goal} limit={!!t.potassium_limit} />
            <NRow label="Calcium" v={totals.calcium} unit="mg" target={t.calcium_goal} />
            <NRow label="Iron" v={totals.iron} unit="mg" target={t.iron_goal} dp={1} />
            <NRow label="Magnesium" v={totals.magnesium} unit="mg" target={t.magnesium_goal} />
            <NRow label="Zinc" v={totals.zinc} unit="mg" target={t.zinc_goal} dp={1} />
            <NRow label="Phosphorus" v={totals.phosphorus} unit="mg" target={t.phosphorus_limit ?? t.phosphorus_goal} limit={!!t.phosphorus_limit} />
          </tbody>
        </table>
        <p className="tiny muted">% = share of your daily goal (or daily limit). {x.source_summary ? `Sources: ${x.source_summary}.` : ""} Values marked “AI estimate” are approximate.</p>
      </section>

      {(x.benefits?.length || x.concerns?.length) ? (
        <section className="card two-col">
          <div><h3><IconCheck size={17} /> Benefits</h3><ul>{x.benefits?.map((b) => <li key={b}>{b}</li>)}</ul></div>
          <div><h3><IconAlert size={17} /> Points to watch</h3><ul>{x.concerns?.length ? x.concerns.map((c) => <li key={c}>{c}</li>) : <li className="muted">None noted</li>}</ul></div>
        </section>
      ) : null}

      <section className="card">
        <CardHead icon={<IconPlate size={18} />} title="Suggested portion" tone="ok" />
        {check.better_portion_grams ? (
          <>
            <p>About <b>{check.better_portion_grams} g</b> instead of {Math.round(grams)} g. {check.better_portion_reason}</p>
            <button className="btn btn-small" onClick={() => { scaleAll(check.better_portion_grams! / grams); setEditing(true); }}>Use {check.better_portion_grams} g</button>
          </>
        ) : <p>This portion is fine for you.</p>}
        <h3 className="small-head" style={{ display: "flex", gap: 6, alignItems: "center" }}><IconTarget size={15} />Recommendation for your goal</h3>
        <p>{check.recommendation}</p>
      </section>

      {x.warnings?.length ? <p className="tiny muted">{x.warnings.join(" ")}</p> : null}

      <section className="card">
        <div className="field"><span>Meal</span>
          <div className="seg">{MEAL_TYPES.map((m) => <button type="button" key={m} className={mealType === m ? "on" : ""} onClick={() => setMealType(m)}>{MEAL_LABEL[m]}</button>)}</div>
        </div>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-block btn-lg" onClick={save} disabled={busy || gramsInvalid || !items.length}>{busy ? "Saving…" : props.saveLabel}</button>
        <button className="btn btn-ghost btn-block" onClick={props.onCancel} disabled={busy}>Cancel</button>
      </section>
    </div>
  );
}

function Macro({ label, v, unit, target }: { label: string; v: number; unit: string; target: number }) {
  return <div className="macro"><b>{round(v, 1)}{unit}</b><span>{label}</span><small className="muted">{Math.round((v / target) * 100)}% of day</small></div>;
}

function NRow({ label, v, unit, target, limit, dp = 0 }: { label: string; v: number; unit: string; target: number; limit?: boolean; dp?: number }) {
  const pct = target ? Math.round((v / target) * 100) : 0;
  const cls = limit ? (pct >= 50 ? "text-danger" : pct >= 33 ? "text-warn" : "") : "";
  return (
    <tr>
      <td>{label}</td>
      <td className="num">{v.toFixed(dp)} {unit}</td>
      <td className={`num ${cls}`}>{pct}% {limit ? "of limit" : ""}</td>
    </tr>
  );
}
