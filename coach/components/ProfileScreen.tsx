"use client";
import { useState } from "react";
import { api } from "@/lib/client";
import type { Profile, Targets } from "@/lib/types";
import type { ScreenProps } from "./App";
import { IconLock, IconLogout } from "./icons";
import { ProfileForm } from "./ProfileForm";
import { CardHead, PageTitle } from "./ui";

export function ProfileScreen({ me, onProfile, onSignedOut, bump }: ScreenProps & { onProfile: (p: Profile, t: Targets) => void; onSignedOut: () => void }) {
  const [busy, setBusy] = useState(false);
  async function logout() {
    setBusy(true);
    try { await api("/api/auth/logout", { method: "POST" }); } finally { onSignedOut(); }
  }
  return (
    <div className="stack">
      <PageTitle eyebrow="Profile" title="Health profile & settings" sub={<>Signed in as {me.user.email}. Changing your weight, height, age, activity, goal or health conditions recalculates your targets.</>} />
      <ProfileForm mode="edit" initial={me.profile} onSaved={(p, t) => { onProfile(p, t); bump(); }} />
      <section className="card stack-sm">
        <CardHead icon={<IconLock size={18} />} title="Data & privacy" />
        <p className="small muted">Photos you scan are analysed by AI and are not stored. Your profile and food log are private to your account (storage: {me.storage === "postgres" ? "Postgres database" : "private cloud storage"}).</p>
        <p className="small muted">Nutrition data comes from USDA FoodData Central and Open Food Facts (manufacturer labels), and AI estimates are labelled. Health product details are AI summaries checked against a reference list of products sold in UAE pharmacies. All alerts are general guidance, not medical advice.</p>
        <button className="btn btn-secondary btn-block" onClick={logout} disabled={busy}><IconLogout size={17} />Sign out</button>
      </section>
    </div>
  );
}
