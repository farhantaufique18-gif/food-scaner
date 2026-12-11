"use client";
import { useCallback, useEffect, useState } from "react";
import { api, localDate } from "@/lib/client";
import { CONDITION_INFO } from "@/lib/health";
import type { FoodEntry, Nutrients, Targets } from "@/lib/types";
import type { ScreenProps } from "./App";
import { IconAlert, IconCheck, IconChevronRight, IconDroplet, IconHeart, IconInfo, IconPlate, IconPulse, IconScan } from "./icons";
import { Bar, CardHead, Empty, ErrorBox, MEAL_LABEL, Ring, Spinner } from "./ui";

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
  if (!data) return <Spinner label="Loading today's overview…" />;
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
  if (entries.length === 0) goalStatus = { cls: "info", text: "No meals logged yet today. Scan your first meal to begin." };
  else if (limitsHit.length) goalStatus = { cls: "danger", text: `Over today's limit for ${limitsHit.join(", ")}. Keep the next meals light on these.` };
  else if (remaining < -100) goalStatus = { cls: "warn", text: `${Math.round(-remaining)} kcal over your target today.` };
  else if (n.protein < t.protein_target * 0.5 && new Date().getHours() >= 17) goalStatus = { cls: "warn", text: "Protein is low today. A protein-rich dinner will close the gap." };
  else goalStatus = { cls: "ok", text: me.profile.goal === "lose" ? "On track for your weight-loss goal today." : "Your intake is on track today." };
  const statusIcon = goalStatus.cls === "ok" ? <IconCheck size={18} /> : goalStatus.cls === "info" ? <IconInfo size={18} /> : <IconAlert size={18} />;
  const hour = new Date().getHours();
  const greeting = hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";

  return (
    <div className="stack">
      <header className="greet">
        <span className="eyebrow">{new Date().toLocaleDateString(undefined, { weekday: "long", day: "numeric", month: "long" })}</span>
        <h1>{greeting}{name}</h1>
      </header>

      <button className="scan-cta" onClick={() => setTab("scan")}>
        <span className="scan-cta-icon" aria-hidden><IconScan size={28} /></span>
        <span><b>Smart Scan</b><small>Meals, snacks, supplements, medicines &amp; creams</small></span>
        <IconChevronRight className="chev" />
      </button>

      <section className="card cal-card" aria-label="Calories today">
        <Ring value={n.calories} target={t.calorie_target} />
        <div className="cal-side">
          <div><span className="muted small">Remaining</span><b className={`big ${remaining < 0 ? "text-danger" : ""}`}>{Math.round(Math.abs(remaining))}</b><span className="muted small">{remaining < 0 ? "kcal over" : "kcal left"}</span></div>
          <div className={`status ${goalStatus.cls}`}>{statusIcon}<span>{goalStatus.text}</span></div>
        </div>
      </section>

      {me.profile.conditions.length > 0 && (
        <div className="cond-row" aria-label="Your health conditions">
          {me.profile.conditions.map((c) => <span key={c} className="badge brand"><IconHeart size={13} />{CONDITION_INFO[c].label}</span>)}
        </div>
      )}

      <section className="card stack-sm">
        <CardHead icon={<IconPulse size={19} />} title="Macronutrients today" />
        <Bar label="Protein" value={n.protein} target={t.protein_target} unit="g" />
        <Bar label="Carbohydrates" value={n.carbs} target={t.carb_target} unit="g" />
        <Bar label="Fat" value={n.fat} target={t.fat_target} unit="g" />
        <Bar label="Fibre" value={n.fiber} target={t.fiber_target} unit="g" />
        <Bar label="Sugar" value={n.sugar} target={t.sugar_limit} unit="g" kind="limit" />
        <Bar label="Saturated fat" value={n.saturated_fat} target={t.saturated_fat_limit} unit="g" kind="limit" />
        <Bar label="Cholesterol" value={n.cholesterol} target={t.cholesterol_limit} unit="mg" kind="limit" />
      </section>

      <section className="card">
        <CardHead icon={<IconDroplet size={19} />} title="Minerals & electrolytes" tone="teal" />
        <MineralBars totals={n} t={t} />
      </section>

      <section className="card">
        <CardHead icon={<IconPlate size={19} />} title="Today's meals" action={<button className="link" onClick={() => setTab("log")}>Journal <IconChevronRight size={16} /></button>} />
        {entries.length === 0 ? (
          <Empty icon={<IconPlate size={26} />} title="No meals logged yet" text="Scan a meal or add one by hand to start tracking." action={<button className="btn btn-primary" onClick={() => setTab("scan")}><IconScan size={18} />Start a scan</button>} />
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
