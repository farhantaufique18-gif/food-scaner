"use client";
import { useMemo, useState } from "react";
import { api, localDate } from "@/lib/client";
import { calculateTargets, describeGoal } from "@/lib/engine";
import { CONDITION_INFO } from "@/lib/health";
import type { ActivityLevel, Condition, Diet, Goal, Profile, Sex, Targets } from "@/lib/types";
import { CONDITIONS } from "@/lib/types";
import { IconHeart, IconInfo, IconLeaf, IconTarget, IconUser } from "./icons";
import { CardHead } from "./ui";

const ACTIVITY: { id: ActivityLevel; label: string }[] = [
  { id: "sedentary", label: "Sedentary — desk job, little exercise" },
  { id: "light", label: "Light — exercise 1–3 days/week" },
  { id: "moderate", label: "Moderate — exercise 3–5 days/week" },
  { id: "active", label: "Active — hard exercise 6–7 days/week" },
  { id: "very_active", label: "Very active — physical job + training" },
];
const DIET_LABEL: Record<Diet, string> = { none: "No preference", vegetarian: "Vegetarian", eggetarian: "Eggetarian", vegan: "Vegan", halal: "Halal", pescatarian: "Pescatarian", jain: "Jain" };

export function ProfileForm({ mode, initial, onSaved }: { mode: "onboarding" | "edit"; initial?: Profile; onSaved: (p: Profile, t: Targets) => void }) {
  const [f, setF] = useState({
    name: initial?.name ?? "",
    weight: initial ? String(initial.weight) : "",
    height: initial ? String(initial.height) : "",
    age: initial ? String(initial.age) : "",
    sex: (initial?.sex ?? "") as Sex | "",
    activity_level: (initial?.activity_level ?? "light") as ActivityLevel,
    goal: (initial?.goal ?? "maintain") as Goal,
    dietary_preferences: (initial?.dietary_preferences ?? "none") as Diet,
    allergies: initial?.allergies.join(", ") ?? "",
    conditions: initial?.conditions ?? ([] as Condition[]),
    manual_targets: initial?.manual_targets ?? false,
    calorie_target: initial ? String(initial.calorie_target) : "",
    protein_target: initial ? String(initial.protein_target) : "",
    carb_target: initial ? String(initial.carb_target) : "",
    fat_target: initial ? String(initial.fat_target) : "",
    fiber_target: initial ? String(initial.fiber_target) : "",
  });
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");
  const [saved, setSaved] = useState(false);
  const set = <K extends keyof typeof f>(k: K, v: (typeof f)[K]) => { setF((s) => ({ ...s, [k]: v })); setSaved(false); };

  const valid = Number(f.weight) >= 25 && Number(f.weight) <= 300 && Number(f.height) >= 100 && Number(f.height) <= 250 && Number(f.age) >= 18 && Number(f.age) <= 100 && !!f.sex;
  const preview = useMemo(
    () => (valid ? calculateTargets({ weight: +f.weight, height: +f.height, age: +f.age, sex: f.sex as Sex, activity_level: f.activity_level, goal: f.goal, conditions: f.conditions }) : null),
    [valid, f.weight, f.height, f.age, f.sex, f.activity_level, f.goal, f.conditions],
  );

  function toggleCondition(c: Condition) {
    set("conditions", f.conditions.includes(c) ? f.conditions.filter((x) => x !== c) : [...f.conditions, c]);
  }

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (!f.sex) return setError("Please choose your sex (needed for the calorie formula).");
    if (!valid) return setError("Please enter weight (25–300 kg), height (100–250 cm) and age (18–100).");
    setBusy(true);
    try {
      const body = {
        name: f.name, weight: +f.weight, height: +f.height, age: +f.age, sex: f.sex, activity_level: f.activity_level, goal: f.goal,
        dietary_preferences: f.dietary_preferences,
        allergies: f.allergies.split(/[,\n]/).map((a) => a.trim()).filter(Boolean),
        conditions: f.conditions, manual_targets: f.manual_targets, today: localDate(),
        ...(f.manual_targets ? { calorie_target: +f.calorie_target, protein_target: +f.protein_target, carb_target: +f.carb_target, fat_target: +f.fat_target, fiber_target: +f.fiber_target } : {}),
      };
      const res = await api<{ profile: Profile; targets: Targets }>("/api/profile", { method: "PUT", json: body });
      setSaved(true);
      onSaved(res.profile, res.targets);
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <form className="stack" onSubmit={submit} noValidate>
      <section className="card">
        <CardHead icon={<IconUser size={18} />} title="About you" />
        <label className="field"><span>Name (optional)</span><input value={f.name} onChange={(e) => set("name", e.target.value)} maxLength={60} /></label>
        <div className="grid3">
          <label className="field"><span>Weight (kg)</span><input inputMode="decimal" type="number" min={25} max={300} step="0.1" value={f.weight} onChange={(e) => set("weight", e.target.value)} required /></label>
          <label className="field"><span>Height (cm)</span><input inputMode="decimal" type="number" min={100} max={250} value={f.height} onChange={(e) => set("height", e.target.value)} required /></label>
          <label className="field"><span>Age</span><input inputMode="numeric" type="number" min={18} max={100} value={f.age} onChange={(e) => set("age", e.target.value)} required /></label>
        </div>
        <div className="field"><span>Sex</span>
          <div className="seg">{(["male", "female"] as Sex[]).map((s) => <button type="button" key={s} className={f.sex === s ? "on" : ""} onClick={() => set("sex", s)}>{s === "male" ? "Male" : "Female"}</button>)}</div>
        </div>
        <label className="field"><span>Activity level</span>
          <select value={f.activity_level} onChange={(e) => set("activity_level", e.target.value as ActivityLevel)}>{ACTIVITY.map((a) => <option key={a.id} value={a.id}>{a.label}</option>)}</select>
        </label>
        <div className="field"><span>Goal</span>
          <div className="seg">{(["lose", "maintain", "gain"] as Goal[]).map((g) => <button type="button" key={g} className={f.goal === g ? "on" : ""} onClick={() => set("goal", g)}>{g === "lose" ? "Lose weight" : g === "gain" ? "Gain weight" : "Maintain"}</button>)}</div>
        </div>
      </section>

      <section className="card">
        <CardHead icon={<IconHeart size={18} />} title={<>Health conditions <span className="muted small">बीमारियाँ</span></>} tone="danger" />
        <p className="muted small">Choose all that apply. Scanned foods will be checked against these and you&apos;ll get a red alert when a food is not right for you.</p>
        <div className="chips">
          {CONDITIONS.map((c) => (
            <button type="button" key={c} className={`chip ${f.conditions.includes(c) ? "on" : ""}`} aria-pressed={f.conditions.includes(c)} onClick={() => toggleCondition(c)}>
              <b>{CONDITION_INFO[c].label}</b>
              <small>{CONDITION_INFO[c].hindi} · watches {CONDITION_INFO[c].watches}</small>
            </button>
          ))}
        </div>
      </section>

      <section className="card">
        <CardHead icon={<IconLeaf size={18} />} title="Diet & allergies" tone="ok" />
        <label className="field"><span>Dietary preference</span>
          <select value={f.dietary_preferences} onChange={(e) => set("dietary_preferences", e.target.value as Diet)}>{(Object.keys(DIET_LABEL) as Diet[]).map((d) => <option key={d} value={d}>{DIET_LABEL[d]}</option>)}</select>
        </label>
        <label className="field"><span>Allergies (optional, comma separated)</span><input value={f.allergies} onChange={(e) => set("allergies", e.target.value)} placeholder="e.g. peanuts, shellfish, lactose" /></label>
      </section>

      {preview && (
        <section className="card targets-preview">
          <CardHead icon={<IconTarget size={18} />} title="Your personal daily targets" tone="teal" />
          <p className="muted small">BMR {preview.bmr} kcal · maintenance (TDEE) {preview.tdee} kcal. {describeGoal(f.goal, preview)}</p>
          <div className="tgrid">
            <div><b>{f.manual_targets && f.calorie_target ? f.calorie_target : preview.calorie_target}</b><span>kcal</span></div>
            <div><b>{f.manual_targets && f.protein_target ? f.protein_target : preview.protein_target} g</b><span>protein</span></div>
            <div><b>{f.manual_targets && f.carb_target ? f.carb_target : preview.carb_target} g</b><span>carbs</span></div>
            <div><b>{f.manual_targets && f.fat_target ? f.fat_target : preview.fat_target} g</b><span>fat</span></div>
            <div><b>{f.manual_targets && f.fiber_target ? f.fiber_target : preview.fiber_target} g</b><span>fibre</span></div>
            <div><b>{preview.sodium_limit} mg</b><span>sodium max</span></div>
            <div><b>{preview.sugar_limit} g</b><span>sugar max</span></div>
            <div><b>{preview.saturated_fat_limit} g</b><span>sat. fat max</span></div>
          </div>
          {preview.notes.map((n) => <p key={n} className="note" style={{ display: "flex", gap: 8 }}><IconInfo size={16} style={{ flexShrink: 0, marginTop: 2, color: "var(--brand)" }} />{n}</p>)}
          <p className="tiny muted">Estimates (Mifflin–St Jeor formula). Not medical advice — follow your doctor&apos;s targets if they differ.</p>

          {mode === "edit" && (
            <>
              <label className="switch"><input type="checkbox" checked={f.manual_targets} onChange={(e) => {
                const on = e.target.checked;
                setF((s) => ({ ...s, manual_targets: on, ...(on ? { calorie_target: s.calorie_target || String(preview.calorie_target), protein_target: s.protein_target || String(preview.protein_target), carb_target: s.carb_target || String(preview.carb_target), fat_target: s.fat_target || String(preview.fat_target), fiber_target: s.fiber_target || String(preview.fiber_target) } : {}) }));
                setSaved(false);
              }} /> Set calories &amp; macros myself</label>
              {f.manual_targets && (
                <div className="grid3">
                  <label className="field"><span>Calories</span><input type="number" min={1000} max={6000} value={f.calorie_target} onChange={(e) => set("calorie_target", e.target.value)} /></label>
                  <label className="field"><span>Protein g</span><input type="number" min={20} max={400} value={f.protein_target} onChange={(e) => set("protein_target", e.target.value)} /></label>
                  <label className="field"><span>Carbs g</span><input type="number" min={20} max={900} value={f.carb_target} onChange={(e) => set("carb_target", e.target.value)} /></label>
                  <label className="field"><span>Fat g</span><input type="number" min={15} max={300} value={f.fat_target} onChange={(e) => set("fat_target", e.target.value)} /></label>
                  <label className="field"><span>Fibre g</span><input type="number" min={10} max={80} value={f.fiber_target} onChange={(e) => set("fiber_target", e.target.value)} /></label>
                </div>
              )}
            </>
          )}
        </section>
      )}

      {error && <p className="form-error" role="alert">{error}</p>}
      <button className="btn btn-primary btn-block btn-lg" disabled={busy}>{busy ? "Saving…" : mode === "onboarding" ? "Calculate my targets & start" : saved ? "Changes saved" : "Save changes"}</button>
    </form>
  );
}
