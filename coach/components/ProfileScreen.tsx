"use client";
import { useState } from "react";
import { api } from "@/lib/client";
import type { Profile, Targets } from "@/lib/types";
import type { ScreenProps } from "./App";
import { ProfileForm } from "./ProfileForm";

export function ProfileScreen({ me, onProfile, onSignedOut, bump }: ScreenProps & { onProfile: (p: Profile, t: Targets) => void; onSignedOut: () => void }) {
  const [busy, setBusy] = useState(false);
  async function logout() {
    setBusy(true);
    try { await api("/api/auth/logout", { method: "POST" }); } finally { onSignedOut(); }
  }
  return (
    <div className="stack">
      <h1>Profile &amp; settings</h1>
      <p className="muted small">Signed in as {me.user.email}. Changing weight, height, age, activity, goal or health conditions recalculates your targets.</p>
      <ProfileForm mode="edit" initial={me.profile} onSaved={(p, t) => { onProfile(p, t); bump(); }} />
      <section className="card stack-sm">
        <h2>Data &amp; privacy</h2>
        <p className="small muted">Food photos are analysed by AI and are not stored. Your profile and food log are private to your account (storage: {me.storage === "postgres" ? "Postgres database" : "private cloud storage"}).</p>
        <p className="small muted">Nutrition data: USDA FoodData Central and Open Food Facts (manufacturer labels); AI estimates are labelled. Health alerts are general guidance, not medical advice.</p>
        <button className="btn btn-secondary btn-block" onClick={logout} disabled={busy}>Sign out</button>
      </section>
    </div>
  );
}
