"use client";
import { useState } from "react";
import { api, localDate, mealForNow, prettyDate } from "@/lib/client";
import type { FoodEntry, FoodItem, MealType, Nutrients } from "@/lib/types";
import { emptyNutrients, MEAL_TYPES, NUTRIENT_KEYS, round } from "@/lib/types";
import type { ScreenProps } from "./App";
import { useDay } from "./HomeScreen";
import { MealReport } from "./MealReport";
import { IconCamera, IconChevronLeft, IconChevronRight, IconEdit, IconJournal, IconPlus, IconSearch, IconTrash } from "./icons";
import { Bar, Empty, ErrorBox, MEAL_LABEL, PageTitle, Spinner } from "./ui";

function shift(date: string, n: number) {
  const d = new Date(date + "T12:00:00");
  d.setDate(d.getDate() + n);
  return localDate(d);
}
function minus(a: Nutrients, b: Nutrients): Nutrients {
  const out = emptyNutrients();
  for (const k of NUTRIENT_KEYS) out[k] = Math.max(0, a[k] - b[k]);
  return out;
}

type Mode = { kind: "list" } | { kind: "edit"; entry: FoodEntry } | { kind: "add" } | { kind: "add-review"; items: FoodItem[] };

export function LogScreen({ me, setTab, bump, refreshKey }: ScreenProps) {
  const [date, setDate] = useState(localDate());
  const { data, error, reload } = useDay(date, refreshKey);
  const [mode, setMode] = useState<Mode>({ kind: "list" });
  const [confirmId, setConfirmId] = useState<string | null>(null);
  const [actionError, setActionError] = useState("");
  const isToday = date === localDate();

  async function del(id: string) {
    setActionError("");
    try {
      await api(`/api/entries/${id}`, { method: "DELETE" });
      setConfirmId(null);
      bump();
      reload();
    } catch (e) {
      setActionError((e as Error).message);
    }
  }

  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Spinner label="Loading food log…" />;
  const t = data.targets;

  if (mode.kind === "edit") {
    const e = mode.entry;
    return (
      <div className="stack">
        <PageTitle eyebrow="Food journal" title="Edit meal" />
        <MealReport items={e.items} mealType={e.meal_type} date={e.date} profile={me.profile} targets={t} consumedToday={minus(data.totals, e)} saveLabel="Save changes" startEditing
          onSave={async (items, mealType) => {
            await api(`/api/entries/${e.id}`, { method: "PUT", json: { date: e.date, meal_type: mealType, items } });
            bump(); reload(); setMode({ kind: "list" });
          }}
          onCancel={() => setMode({ kind: "list" })} />
      </div>
    );
  }
  if (mode.kind === "add") return <ManualAdd onCancel={() => setMode({ kind: "list" })} onPicked={(items) => setMode({ kind: "add-review", items })} />;
  if (mode.kind === "add-review") {
    return (
      <div className="stack">
        <PageTitle eyebrow="Food journal" title="Review & add" />
        <MealReport items={mode.items} mealType={isToday ? mealForNow() : "lunch"} date={date} profile={me.profile} targets={t} consumedToday={data.totals} saveLabel={isToday ? "Add to today's journal" : `Add to ${prettyDate(date)}`} startEditing
          onSave={async (items, mealType) => {
            await api("/api/entries", { method: "POST", json: { date, meal_type: mealType, items } });
            bump(); reload(); setMode({ kind: "list" });
          }}
          onCancel={() => setMode({ kind: "list" })} />
      </div>
    );
  }

  const n = data.totals;
  return (
    <div className="stack">
      <div className="date-nav">
        <button className="icon-btn" onClick={() => setDate(shift(date, -1))} aria-label="Previous day"><IconChevronLeft size={18} /></button>
        <div style={{ textAlign: "center" }}><span className="eyebrow">Food journal</span><h1>{isToday ? "Today" : prettyDate(date)}</h1></div>
        <button className="icon-btn" onClick={() => setDate(shift(date, 1))} disabled={isToday} aria-label="Next day"><IconChevronRight size={18} /></button>
      </div>

      <section className="card stack-sm">
        <Bar label="Calories" value={n.calories} target={t.calorie_target} unit="kcal" />
        <div className="mini-totals">
          <span>Protein <b>{round(n.protein)}</b>/{t.protein_target} g</span>
          <span>Carbs <b>{round(n.carbs)}</b>/{t.carb_target} g</span>
          <span>Fat <b>{round(n.fat)}</b>/{t.fat_target} g</span>
          <span>Fibre <b>{round(n.fiber)}</b>/{t.fiber_target} g</span>
          <span className={n.sodium > t.sodium_limit ? "text-danger" : ""}>Sodium <b>{round(n.sodium)}</b>/{t.sodium_limit} mg</span>
          <span className={n.sugar > t.sugar_limit ? "text-danger" : ""}>Sugar <b>{round(n.sugar)}</b>/{t.sugar_limit} g</span>
        </div>
      </section>

      <div className="row">
        <button className="btn btn-primary grow" onClick={() => setTab("scan")} disabled={!isToday} title={isToday ? "" : "Photo scans are added to today"}><IconCamera size={18} />Scan a meal</button>
        <button className="btn btn-secondary grow" onClick={() => setMode({ kind: "add" })}><IconEdit size={17} />Add by hand</button>
      </div>
      {actionError && <ErrorBox message={actionError} />}

      {data.entries.length === 0 && <Empty icon={<IconJournal size={26} />} title="No meals recorded yet" text={isToday ? "Your meals for today will appear here." : "No food was logged on this day."} />}

      {MEAL_TYPES.map((m) => {
        const list = data.entries.filter((e) => e.meal_type === m);
        if (!list.length) return null;
        const kcal = list.reduce((s, e) => s + e.calories, 0);
        return (
          <section className="card" key={m}>
            <div className="row-between"><h2>{MEAL_LABEL[m]}</h2><span className="muted">{Math.round(kcal)} kcal</span></div>
            <ul className="entry-list">
              {list.map((e) => (
                <li key={e.id}>
                  <div className="entry-main">
                    <b>{e.food_name}</b>
                    <small className="muted">{e.portion}</small>
                    <small>{Math.round(e.calories)} kcal · P {round(e.protein)} g · C {round(e.carbs)} g · F {round(e.fat)} g</small>
                    <small className="muted">{e.source.split("+").map((s) => (s === "ai_estimate" ? "AI estimate" : s === "usda" ? "USDA" : s === "label" ? "label" : "manual")).join(" + ")}</small>
                  </div>
                  {confirmId === e.id ? (
                    <div className="entry-actions">
                      <button className="btn btn-small btn-danger" onClick={() => del(e.id)}>Delete</button>
                      <button className="btn btn-small" onClick={() => setConfirmId(null)}>Keep</button>
                    </div>
                  ) : (
                    <div className="entry-actions">
                      <button className="btn btn-small" onClick={() => setMode({ kind: "edit", entry: e })}>Edit</button>
                      <button className="btn btn-small btn-ghost" onClick={() => setConfirmId(e.id)} aria-label={`Delete ${e.food_name}`}><IconTrash size={16} /></button>
                    </div>
                  )}
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </div>
  );
}

interface SearchResult { id: string; name: string; per100g: Nutrients; source: "usda" | "label"; source_detail: string }

function ManualAdd({ onCancel, onPicked }: { onCancel: () => void; onPicked: (items: FoodItem[]) => void }) {
  const [q, setQ] = useState("");
  const [results, setResults] = useState<SearchResult[] | null>(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [custom, setCustom] = useState(false);
  const [c, setC] = useState({ name: "", grams: "100", calories: "", protein: "", carbs: "", fat: "", fiber: "", sugar: "", saturated_fat: "", sodium: "" });

  async function search(e?: React.FormEvent) {
    e?.preventDefault();
    if (q.trim().length < 2) return setError("Type at least 2 letters.");
    setBusy(true); setError(""); setResults(null);
    try {
      const r = await api<{ results: SearchResult[] }>(`/api/foods/search?q=${encodeURIComponent(q.trim())}`);
      setResults(r.results);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  function addCustom() {
    const grams = Number(c.grams);
    if (!c.name.trim()) return setError("Enter a food name.");
    if (!(grams > 0 && grams <= 5000)) return setError("Portion must be 1–5000 g.");
    if (!(Number(c.calories) >= 0) || c.calories === "") return setError("Enter the calories from the label.");
    const per = emptyNutrients();
    // Label values are for the portion; convert to per 100 g.
    for (const k of ["calories", "protein", "carbs", "fat", "fiber", "sugar", "saturated_fat", "sodium"] as const) per[k] = round(((Number(c[k]) || 0) * 100) / grams, 2);
    onPicked([{ name: c.name.trim(), grams, per100g: per, source: "manual", source_detail: "Entered by you (e.g. from a label)", confidence: 1 }]);
  }

  return (
    <div className="stack">
      <PageTitle eyebrow="Food journal" title="Add food by hand" sub="Search a verified nutrition database, or enter the values from a label." />
      {!custom ? (
        <>
          <form className="row" onSubmit={search}>
            <input className="grow" value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search food or type a barcode, e.g. 'boiled egg'" autoFocus />
            <button className="btn btn-primary" disabled={busy}><IconSearch size={17} />Search</button>
          </form>
          <p className="tiny muted">Searches the USDA FoodData Central database (barcodes: Open Food Facts).</p>
          {busy && <Spinner label="Searching nutrition database…" />}
          {error && <ErrorBox message={error} onRetry={q.trim().length >= 2 ? () => search() : undefined} />}
          {results && results.length === 0 && <Empty icon={<IconSearch size={26} />} title="No matches" text="Try a simpler word (e.g. 'rice cooked'), or enter values yourself." />}
          {results && results.length > 0 && (
            <ul className="result-list">
              {results.map((r) => (
                <li key={r.id}>
                  <button onClick={() => onPicked([{ name: r.name, grams: 100, per100g: r.per100g, source: r.source, source_detail: r.source_detail, confidence: 0.9 }])}>
                    <b>{r.name}</b>
                    <small className="muted">{Math.round(r.per100g.calories)} kcal · P {round(r.per100g.protein, 1)} · C {round(r.per100g.carbs, 1)} · F {round(r.per100g.fat, 1)} per 100 g</small>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <button className="btn btn-secondary btn-block" onClick={() => { setCustom(true); setError(""); }}><IconPlus size={17} />Enter values from a label instead</button>
        </>
      ) : (
        <section className="card stack-sm">
          <label className="field"><span>Food name</span><input value={c.name} onChange={(e) => setC({ ...c, name: e.target.value })} /></label>
          <label className="field"><span>Portion eaten (g)</span><input type="number" value={c.grams} onChange={(e) => setC({ ...c, grams: e.target.value })} /></label>
          <p className="small muted">Values for the portion you ate:</p>
          <div className="grid3">
            {(["calories", "protein", "carbs", "fat", "fiber", "sugar", "saturated_fat", "sodium"] as const).map((k) => (
              <label className="field" key={k}><span>{k.replace("_", " ")} {k === "calories" ? "kcal" : k === "sodium" ? "mg" : "g"}</span><input type="number" min={0} value={c[k]} onChange={(e) => setC({ ...c, [k]: e.target.value })} /></label>
            ))}
          </div>
          {error && <p className="form-error">{error}</p>}
          <button className="btn btn-primary btn-block" onClick={addCustom}>Continue</button>
          <button className="btn btn-ghost btn-block" onClick={() => setCustom(false)}>Back to search</button>
        </section>
      )}
      <button className="btn btn-ghost btn-block" onClick={onCancel}>Cancel</button>
    </div>
  );
}
