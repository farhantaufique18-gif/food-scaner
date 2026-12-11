"use client";
import { useCallback, useEffect, useState } from "react";
import { api, localDate } from "@/lib/client";
import { CONDITION_INFO } from "@/lib/health";
import type { FoodEntry, Nutrients, Targets } from "@/lib/types";
import type { ScreenProps } from "./App";
import { Bar, Empty, ErrorBox, MEAL_LABEL, Ring, Spinner } from "./ui";

export interface DayData { date: string; entries: FoodEntry[]; totals: Nutrients; targets: Targets }

export function useDay(date: string, refreshKey: number) {
  const [data, setData] = useState<DayData | null>(null);
  const [error, setError] = useState("");
  const load = useCallback(async () => {
    setError("");
    try {
      setData(await api<DayData>(`/api/day?date=${date}`));
    } catch (e) {
      setError((e as Error).message);
    }
  }, [date]);
  useEffect(() => { load(); }, [load, refreshKey]);
  return { data, error, reload: load };
}

export function MineralBars({ totals, t }: { totals: Nutrients; t: Targets }) {
  return (
    <div className="stack-sm">
      <Bar label="Sodium (salt)" value={totals.sodium} target={t.sodium_limit} unit="mg" kind="limit" />
      <Bar label="Potassium" value={totals.potassium} target={t.potassium_limit ?? t.potassium_goal} unit="mg" kind={t.potassium_limit ? "limit" : "goal"} />
      {t.phosphorus_limit && <Bar label="Phosphorus" value={totals.phosphorus} target={t.phosphorus_limit} unit="mg" kind="limit" />}
      <Bar label="Calcium" value={totals.calcium} target={t.calcium_goal} unit="mg" />
      <Bar label="Iron" value={totals.iron} target={t.iron_goal} unit="mg" decimals={1} />
      <Bar label="Magnesium" value={totals.magnesium} target={t.magnesium_goal} unit="mg" />
      <Bar label="Zinc" value={totals.zinc} target={t.zinc_goal} unit="mg" decimals={1} />
      {!t.phosphorus_limit && <Bar label="Phosphorus" value={totals.phosphorus} target={t.phosphorus_goal} unit="mg" />}
    </div>
  );
}

export function HomeScreen({ me, setTab, refreshKey }: ScreenProps) {
  const today = localDate();
  const { data, error, reload } = useDay(today, refreshKey);
  const name = me.profile.name ? `, ${me.profile.name}` : "";

  if (error) return <ErrorBox message={error} onRetry={reload} />;
  if (!data) return <Spinner label="Loading today…" />;
  const { totals: n, targets: t, entries } = data;
  const remaining = t.calorie_target - n.calories;

  const limitsHit = [
    n.sodium > t.sodium_limit && "sodium",
    n.sugar > t.sugar_limit && "sugar",
    n.saturated_fat > t.saturated_fat_limit && "saturated fat",
    n.cholesterol > t.cholesterol_limit && "cholesterol",
    t.potassium_limit && n.potassium > t.potassium_limit && "potassium",
    t.phosphorus_limit && n.phosphorus > t.phosphorus_limit && "phosphorus",
  ].filter(Boolean) as string[];

  let goalStatus: { cls: string; text: string };
  if (entries.length === 0) goalStatus = { cls: "info", text: "Nothing logged yet today. Scan your first meal!" };
  else if (limitsHit.length) goalStatus = { cls: "danger", text: `Over today's limit for ${limitsHit.join(", ")}. Keep the next meals light on these.` };
  else if (remaining < -100) goalStatus = { cls: "warn", text: `${Math.round(-remaining)} kcal over your target today.` };
  else if (n.protein < t.protein_target * 0.5 && new Date().getHours() >= 17) goalStatus = { cls: "warn", text: "Protein is low today — add a protein-rich dinner." };
  else goalStatus = { cls: "ok", text: me.profile.goal === "lose" ? "On track for weight loss today 👍" : "On track today 👍" };

  return (
    <div className="stack">
      <header className="home-head">
        <div>
          <p className="muted small">{new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</p>
          <h1>Hello{name} 👋</h1>
        </div>
      </header>

      <button className="scan-cta" onClick={() => setTab("scan")}>
        <span className="scan-cta-icon" aria-hidden>📸</span>
        <span><b>Scan Food</b><small>Photo → calories, macros, minerals &amp; health alerts</small></span>
      </button>

      <section className="card cal-card">
        <Ring value={n.calories} target={t.calorie_target} />
        <div className="cal-side">
          <div><span className="muted small">Remaining</span><b className={`big ${remaining < 0 ? "text-danger" : ""}`}>{Math.round(Math.abs(remaining))}</b><span className="muted small">{remaining < 0 ? "kcal over" : "kcal left"}</span></div>
          <div className={`status ${goalStatus.cls}`}>{goalStatus.text}</div>
        </div>
      </section>

      {me.profile.conditions.length > 0 && (
        <div className="cond-row" aria-label="Your health conditions">
          {me.profile.conditions.map((c) => <span key={c} className="badge">{CONDITION_INFO[c].label}</span>)}
        </div>
      )}

      <section className="card stack-sm">
        <h2>Today&apos;s macros</h2>
        <Bar label="Protein" value={n.protein} target={t.protein_target} unit="g" />
        <Bar label="Carbohydrates" value={n.carbs} target={t.carb_target} unit="g" />
        <Bar label="Fat" value={n.fat} target={t.fat_target} unit="g" />
        <Bar label="Fibre" value={n.fiber} target={t.fiber_target} unit="g" />
        <Bar label="Sugar" value={n.sugar} target={t.sugar_limit} unit="g" kind="limit" />
        <Bar label="Saturated fat" value={n.saturated_fat} target={t.saturated_fat_limit} unit="g" kind="limit" />
        <Bar label="Cholesterol" value={n.cholesterol} target={t.cholesterol_limit} unit="mg" kind="limit" />
      </section>

      <section className="card">
        <h2>Minerals today</h2>
        <MineralBars totals={n} t={t} />
      </section>

      <section className="card">
        <div className="row-between"><h2>Today&apos;s meals</h2><button className="link" onClick={() => setTab("log")}>Open food log →</button></div>
        {entries.length === 0 ? (
          <Empty icon="🍽️" title="No meals yet" text="Scan a photo or add food by hand." action={<button className="btn btn-primary" onClick={() => setTab("scan")}>📸 Scan Food</button>} />
        ) : (
          <ul className="meal-list">
            {entries.map((e) => (
              <li key={e.id}>
                <div><b>{e.food_name}</b><small className="muted">{MEAL_LABEL[e.meal_type]} · {Math.round(e.estimated_weight)} g</small></div>
                <span className="kcal">{Math.round(e.calories)} kcal</span>
              </li>
            ))}
          </ul>
        )}
      </section>
    </div>
  );
}
