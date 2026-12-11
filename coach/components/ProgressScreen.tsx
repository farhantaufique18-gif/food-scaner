"use client";
import { useCallback, useEffect, useState } from "react";
import { api, localDate } from "@/lib/client";
import type { Nutrients, Profile, Targets, WeightLog } from "@/lib/types";
import type { ScreenProps } from "./App";
import { IconChart, IconPulse, IconTarget, IconUser } from "./icons";
import { CardHead, Empty, ErrorBox, PageTitle, Spinner } from "./ui";

interface ProgressData { days: { date: string; logged: boolean; totals: Nutrients }[]; weights: WeightLog[]; targets: Targets; profile: Profile }

export function ProgressScreen({ refreshKey, bump }: ScreenProps) {
  const [data, setData] = useState<ProgressData | null>(null);
  const [error, setError] = useState("");
  const [w, setW] = useState("");
  const [wMsg, setWMsg] = useState("");
  const load = useCallback(async () => {
    setError("");
    try { setData(await api<ProgressData>(`/api/progress?end=${localDate()}`)); } catch (e) { setError((e as Error).message); }
  }, []);
  useEffect(() => { load(); }, [load, refreshKey]);

  async function logWeight(e: React.FormEvent) {
    e.preventDefault();
    const v = Number(w);
    if (!(v >= 25 && v <= 300)) return setWMsg("Enter a weight between 25 and 300 kg.");
    try {
      await api("/api/weights", { method: "POST", json: { date: localDate(), weight: v } });
      setW(""); setWMsg("Weight saved"); bump(); load();
    } catch (err) { setWMsg((err as Error).message); }
  }

  if (error) return <ErrorBox message={error} onRetry={load} />;
  if (!data) return <Spinner label="Loading progress…" />;
  const t = data.targets;
  const logged = data.days.filter((d) => d.logged);
  const avg = (k: keyof Nutrients) => (logged.length ? logged.reduce((s, d) => s + d.totals[k], 0) / logged.length : 0);
  const today = data.days[data.days.length - 1].totals;
  const maxCal = Math.max(t.calorie_target * 1.3, ...data.days.map((d) => d.totals.calories));
  const macroKcal = { p: avg("protein") * 4, c: avg("carbs") * 4, f: avg("fat") * 9 };
  const macroSum = macroKcal.p + macroKcal.c + macroKcal.f;
  const pP = macroSum ? (macroKcal.p / macroSum) * 100 : 0;
  const pC = macroSum ? (macroKcal.c / macroSum) * 100 : 0;

  const weights = data.weights;
  const startW = weights[0]?.weight;
  const lastW = weights[weights.length - 1]?.weight ?? data.profile.weight;
  const change = startW != null ? lastW - startW : 0;
  const goal = data.profile.goal;
  const goalMsg = weights.length < 2 ? "Log your weight weekly to see your trend." :
    goal === "lose" ? (change < 0 ? `Down ${Math.abs(change).toFixed(1)} kg — great progress!` : `Up ${change.toFixed(1)} kg. Check portions and stay within your calories.`) :
    goal === "gain" ? (change > 0 ? `Up ${change.toFixed(1)} kg — on track.` : `No gain yet (${change.toFixed(1)} kg). Eat a little more.`) :
    Math.abs(change) <= 1 ? "Weight is stable — well maintained." : `Changed ${change.toFixed(1)} kg.`;

  return (
    <div className="stack">
      <PageTitle eyebrow="Insights" title="Your health trends" sub="How your intake compares with your personal targets." />

      <section className="card">
        <CardHead icon={<IconChart size={18} />} title="Calories over the last 7 days" />
        {logged.length === 0 ? <Empty icon={<IconChart size={26} />} title="Not enough data yet" text="Record your meals for a few days to see your trend." /> : (
          <>
            <svg viewBox="0 0 320 170" className="chart" role="img" aria-label="Calories per day for the last 7 days">
              {(() => {
                const y = (v: number) => 140 - (v / maxCal) * 125;
                return (
                  <>
                    <line x1="0" x2="320" y1={y(t.calorie_target)} y2={y(t.calorie_target)} className="chart-target" />
                    <text x="318" y={y(t.calorie_target) - 4} textAnchor="end" className="chart-label">target {t.calorie_target}</text>
                    {data.days.map((d, i) => {
                      const h = 140 - y(d.totals.calories);
                      const over = d.totals.calories > t.calorie_target * 1.05;
                      return (
                        <g key={d.date}>
                          <rect x={i * 45 + 8} y={y(d.totals.calories)} width="30" height={Math.max(0, h)} rx="5" className={over ? "bar-over" : "bar-ok"} />
                          {d.logged && <text x={i * 45 + 23} y={y(d.totals.calories) - 3} textAnchor="middle" className="chart-val">{Math.round(d.totals.calories)}</text>}
                          <text x={i * 45 + 23} y="160" textAnchor="middle" className="chart-label">{new Date(d.date + "T12:00:00").toLocaleDateString(undefined, { weekday: "narrow" })}</text>
                        </g>
                      );
                    })}
                  </>
                );
              })()}
            </svg>
            <div className="stat-row">
              <div><b>{Math.round(avg("calories"))}</b><span>avg kcal/day</span></div>
              <div><b>{Math.round(avg("protein"))} g</b><span>avg protein ({Math.round((avg("protein") / t.protein_target) * 100)}%)</span></div>
              <div><b>{logged.length}/7</b><span>days logged</span></div>
            </div>
          </>
        )}
      </section>

      <section className="card">
        <CardHead icon={<IconPulse size={18} />} title="Today at a glance" tone="teal" />
        <div className="stat-row">
          <div><b>{Math.round((today.calories / t.calorie_target) * 100)}%</b><span>of calories</span></div>
          <div><b>{Math.round((today.protein / t.protein_target) * 100)}%</b><span>of protein</span></div>
          <div><b>{Math.round((today.sodium / t.sodium_limit) * 100)}%</b><span>of sodium limit</span></div>
        </div>
      </section>

      {macroSum > 0 && (
        <section className="card">
          <CardHead icon={<IconTarget size={18} />} title="Macronutrient balance (7-day average)" />
          <div className="donut-row">
            <div className="donut" style={{ background: `conic-gradient(var(--p) 0 ${pP}%, var(--c) ${pP}% ${pP + pC}%, var(--f) ${pP + pC}% 100%)` }} role="img" aria-label="Macro split" />
            <ul className="legend">
              <li><i style={{ background: "var(--p)" }} />Protein {Math.round(pP)}%</li>
              <li><i style={{ background: "var(--c)" }} />Carbs {Math.round(pC)}%</li>
              <li><i style={{ background: "var(--f)" }} />Fat {Math.round(100 - pP - pC)}%</li>
            </ul>
          </div>
          <p className="tiny muted">Your target split: protein {Math.round((t.protein_target * 4 / t.calorie_target) * 100)}%, carbs {Math.round((t.carb_target * 4 / t.calorie_target) * 100)}%, fat {Math.round((t.fat_target * 9 / t.calorie_target) * 100)}%.</p>
        </section>
      )}

      <section className="card">
        <CardHead icon={<IconUser size={18} />} title="Weight & goal" tone="ok" />
        <p className="status info">{goalMsg}</p>
        {weights.length >= 2 && <WeightChart weights={weights} />}
        <form className="row" onSubmit={logWeight}>
          <input className="grow" type="number" step="0.1" inputMode="decimal" value={w} onChange={(e) => setW(e.target.value)} placeholder={`Today's weight (kg) — last ${lastW}`} />
          <button className="btn btn-primary">Save</button>
        </form>
        {wMsg && <p className="small">{wMsg}</p>}
      </section>
    </div>
  );
}

function WeightChart({ weights }: { weights: WeightLog[] }) {
  const vals = weights.map((w) => w.weight);
  const min = Math.min(...vals) - 1, max = Math.max(...vals) + 1;
  const x = (i: number) => 10 + (i / Math.max(1, weights.length - 1)) * 300;
  const y = (v: number) => 110 - ((v - min) / (max - min)) * 100;
  const path = weights.map((w, i) => `${i ? "L" : "M"}${x(i)},${y(w.weight)}`).join(" ");
  return (
    <svg viewBox="0 0 320 130" className="chart" role="img" aria-label="Weight trend">
      <path d={path} className="chart-line" />
      {weights.map((w, i) => <circle key={w.date} cx={x(i)} cy={y(w.weight)} r="3.5" className="chart-dot" />)}
      <text x="4" y="124" className="chart-label">{weights[0].date.slice(5)} · {weights[0].weight} kg</text>
      <text x="316" y="124" textAnchor="end" className="chart-label">{weights[weights.length - 1].weight} kg</text>
    </svg>
  );
}
