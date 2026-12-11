"use client";
import type { ReactNode } from "react";
import { IconAlert, IconRefresh } from "./icons";

export function Spinner({ label }: { label?: string }) {
  return (
    <div className="spinner-wrap" role="status" aria-live="polite">
      <div className="spinner" />
      {label && <p className="muted">{label}</p>}
    </div>
  );
}

export function ErrorBox({ message, onRetry, retryLabel = "Try again" }: { message: string; onRetry?: () => void; retryLabel?: string }) {
  return (
    <div className="error-box" role="alert">
      <div className="row"><IconAlert size={20} /><p>{message}</p></div>
      {onRetry && <button className="btn btn-secondary btn-small" onClick={onRetry}><IconRefresh size={16} />{retryLabel}</button>}
    </div>
  );
}

export function Empty({ icon, title, text, action }: { icon: ReactNode; title: string; text: string; action?: ReactNode }) {
  return (
    <div className="empty">
      <div className="empty-icon" aria-hidden>{icon}</div>
      <h3>{title}</h3>
      <p className="muted">{text}</p>
      {action}
    </div>
  );
}

/** Page heading with a small uppercase label above it. */
export function PageTitle({ eyebrow, title, sub }: { eyebrow?: string; title: ReactNode; sub?: ReactNode }) {
  return (
    <header className="page-title">
      {eyebrow && <span className="eyebrow">{eyebrow}</span>}
      <h1>{title}</h1>
      {sub && <p>{sub}</p>}
    </header>
  );
}

/** Card header: tinted icon tile + title (+ optional right-side action). */
export function CardHead({ icon, title, tone, action }: { icon: ReactNode; title: ReactNode; tone?: "teal" | "ok" | "warn" | "danger"; action?: ReactNode }) {
  return (
    <div className="card-head">
      <span className={`ico ${tone ?? ""}`} aria-hidden>{icon}</span>
      <h2>{title}</h2>
      {action}
    </div>
  );
}

/** Progress bar. For "limit" bars, going over is shown in red. */
export function Bar({ label, value, target, unit, kind = "goal", decimals = 0 }: { label: string; value: number; target: number; unit: string; kind?: "goal" | "limit"; decimals?: number }) {
  const pct = target > 0 ? (value / target) * 100 : 0;
  const over = pct > 100;
  const cls = kind === "limit" ? (over ? "danger" : pct > 80 ? "warn" : "ok") : over ? "warn" : "ok";
  return (
    <div className="bar">
      <div className="bar-head">
        <span>{label}</span>
        <span className="bar-num">
          <b>{value.toFixed(decimals)}</b> / {target.toFixed(decimals)} {unit}
          {kind === "limit" && <small className="muted"> limit</small>}
        </span>
      </div>
      <div className="bar-track" aria-hidden>
        <div className={`bar-fill ${cls}`} style={{ width: `${Math.min(100, pct)}%` }} />
      </div>
    </div>
  );
}

export function Ring({ value, target, size = 150 }: { value: number; target: number; size?: number }) {
  const r = size / 2 - 12;
  const c = 2 * Math.PI * r;
  const pct = target > 0 ? Math.min(1, value / target) : 0;
  const over = value > target;
  return (
    <svg width={size} height={size} viewBox={`0 0 ${size} ${size}`} role="img" aria-label={`${Math.round(value)} of ${target} calories`}>
      <defs>
        <linearGradient id="ringGrad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0" stopColor="#0b5fa5" />
          <stop offset="1" stopColor="#14b8a6" />
        </linearGradient>
      </defs>
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke="var(--track)" strokeWidth="12" />
      <circle cx={size / 2} cy={size / 2} r={r} fill="none" stroke={over ? "var(--danger)" : "url(#ringGrad)"} strokeWidth="12" strokeLinecap="round"
        strokeDasharray={`${c * pct} ${c}`} transform={`rotate(-90 ${size / 2} ${size / 2})`} />
      <text x="50%" y="47%" textAnchor="middle" className="ring-big">{Math.round(value)}</text>
      <text x="50%" y="62%" textAnchor="middle" className="ring-small">of {target} kcal</text>
    </svg>
  );
}

export const MEAL_LABEL: Record<string, string> = { breakfast: "Breakfast", lunch: "Lunch", snack: "Snack", dinner: "Dinner" };
export const SOURCE_LABEL: Record<string, string> = { usda: "USDA verified", label: "Manufacturer label", ai_estimate: "AI estimate", manual: "Entered by you" };
