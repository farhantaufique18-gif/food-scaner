"use client";
import { useState } from "react";
import { api } from "@/lib/client";
import { IconFlask, IconLock, IconPill, IconShield, LogoMark } from "./icons";

export function AuthScreen({ onDone }: { onDone: () => void }) {
  const [mode, setMode] = useState<"signup" | "login">("signup");
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState("");

  async function submit(e: React.FormEvent) {
    e.preventDefault();
    setError("");
    if (password.length < 8) return setError("Password must be at least 8 characters.");
    setBusy(true);
    try {
      await api(`/api/auth/${mode}`, { method: "POST", json: { email, password } });
      onDone();
    } catch (err) {
      setError((err as Error).message);
    } finally {
      setBusy(false);
    }
  }

  return (
    <main className="page auth">
      <div className="onboard-hero">
        <LogoMark size={64} />
        <span className="eyebrow">Food Coach</span>
        <h1>Clinical-grade insight for everything you eat and take</h1>
        <p className="muted">Scan a meal for calories, macros and minerals, or scan a supplement, medicine or cream to see its uses, benefits and cautions, all checked against your health profile.</p>
        <div className="trust-row">
          <span className="trust"><IconFlask size={15} />USDA nutrition data</span>
          <span className="trust"><IconPill size={15} />Product insights</span>
          <span className="trust"><IconShield size={15} />Health-aware alerts</span>
        </div>
      </div>
      <form className="card" onSubmit={submit} noValidate>
        <div className="seg" role="tablist">
          <button type="button" role="tab" aria-selected={mode === "signup"} className={mode === "signup" ? "on" : ""} onClick={() => setMode("signup")}>Create account</button>
          <button type="button" role="tab" aria-selected={mode === "login"} className={mode === "login" ? "on" : ""} onClick={() => setMode("login")}>Sign in</button>
        </div>
        <label className="field">
          <span>Email</span>
          <input type="email" autoComplete="email" required value={email} onChange={(e) => setEmail(e.target.value)} placeholder="you@example.com" />
        </label>
        <label className="field">
          <span>Password</span>
          <input type="password" autoComplete={mode === "signup" ? "new-password" : "current-password"} required minLength={8} value={password} onChange={(e) => setPassword(e.target.value)} placeholder="At least 8 characters" />
        </label>
        {error && <p className="form-error" role="alert">{error}</p>}
        <button className="btn btn-primary btn-block btn-lg" disabled={busy}>{busy ? "Please wait…" : mode === "signup" ? "Create my account" : "Sign in securely"}</button>
        <p className="tiny muted row"><IconLock size={14} />Photos are analysed and never stored. Your health data stays private to your account.</p>
      </form>
    </main>
  );
}
