"use client";
import { Component, useCallback, useEffect, useState, type ReactNode } from "react";
import { api, ApiError } from "@/lib/client";
import type { Profile, Targets } from "@/lib/types";
import { AuthScreen } from "./AuthScreen";
import { HomeScreen } from "./HomeScreen";
import { LogScreen } from "./LogScreen";
import { ProfileForm } from "./ProfileForm";
import { ProfileScreen } from "./ProfileScreen";
import { ProgressScreen } from "./ProgressScreen";
import { ScanScreen } from "./ScanScreen";
import { IconChart, IconHome, IconJournal, IconLock, IconScan, IconShield, IconUser, LogoMark } from "./icons";
import { ErrorBox, Spinner } from "./ui";

export interface Me {
  user: { id: string; email: string };
  profile: Profile | null;
  targets: Targets | null;
  storage: string;
}

export type Tab = "home" | "scan" | "log" | "progress" | "profile";
const TABS: { id: Tab; label: string; icon: ReactNode }[] = [
  { id: "home", label: "Overview", icon: <IconHome /> },
  { id: "log", label: "Journal", icon: <IconJournal /> },
  { id: "scan", label: "Scan", icon: <IconScan size={26} /> },
  { id: "progress", label: "Insights", icon: <IconChart /> },
  { id: "profile", label: "Profile", icon: <IconUser /> },
];

function readTab(): Tab {
  const h = typeof window !== "undefined" ? window.location.hash.slice(1) : "";
  return (TABS.some((t) => t.id === h) ? h : "home") as Tab;
}

export default function App() {
  const [me, setMe] = useState<Me | null>(null);
  const [state, setState] = useState<"loading" | "signed-out" | "ready" | "error">("loading");
  const [error, setError] = useState("");
  const [tab, setTabState] = useState<Tab>("home");
  const [refreshKey, setRefreshKey] = useState(0);

  const load = useCallback(async () => {
    setState("loading");
    try {
      const data = await api<Me>("/api/me");
      setMe(data);
      setState("ready");
    } catch (e) {
      if (e instanceof ApiError && e.status === 401) setState("signed-out");
      else {
        setError((e as Error).message);
        setState("error");
      }
    }
  }, []);

  useEffect(() => {
    setTabState(readTab());
    load();
    const onHash = () => setTabState(readTab());
    window.addEventListener("hashchange", onHash);
    return () => window.removeEventListener("hashchange", onHash);
  }, [load]);

  const setTab = (t: Tab) => {
    window.location.hash = t;
    setTabState(t);
    window.scrollTo(0, 0);
  };

  if (state === "loading") return <main className="page center"><div className="stack" style={{ alignItems: "center" }}><LogoMark size={56} /><Spinner label="Preparing your health dashboard…" /></div></main>;
  if (state === "error") return <main className="page"><ErrorBox message={error} onRetry={load} /></main>;
  if (state === "signed-out" || !me) return <AuthScreen onDone={load} />;

  if (!me.profile || !me.targets) {
    return (
      <main className="page">
        <header className="onboard-hero">
          <LogoMark size={64} />
          <span className="eyebrow">Health profile setup</span>
          <h1>Let&apos;s personalise your clinical nutrition plan</h1>
          <p className="muted">Share a few details about your body and health. We&apos;ll calculate your calorie, macro and mineral targets and flag any food or product that isn&apos;t right for you.</p>
          <div className="trust-row">
            <span className="trust"><IconShield size={15} />Private to you</span>
            <span className="trust"><IconLock size={15} />Photos never stored</span>
          </div>
        </header>
        <ProfileForm mode="onboarding" onSaved={(profile, targets) => { setMe({ ...me, profile, targets }); setTab("home"); }} />
      </main>
    );
  }

  const ctx = { me: { ...me, profile: me.profile, targets: me.targets }, setTab, refreshKey, bump: () => setRefreshKey((k) => k + 1) };

  return (
    <div className="shell">
      <header className="appbar">
        <div className="appbar-inner">
          <LogoMark size={34} />
          <div className="brand-name"><b>Food Coach</b><small>Nutrition &amp; Health Intelligence</small></div>
          <button className="avatar" onClick={() => setTab("profile")} aria-label="Open profile">{(me.profile.name || me.user.email).trim().charAt(0).toUpperCase()}</button>
        </div>
      </header>
      <main className="page with-nav">
        <ErrorBoundary key={tab}>
          {tab === "home" && <HomeScreen {...ctx} />}
          {tab === "scan" && <ScanScreen {...ctx} />}
          {tab === "log" && <LogScreen {...ctx} />}
          {tab === "progress" && <ProgressScreen {...ctx} />}
          {tab === "profile" && (
            <ProfileScreen {...ctx} onProfile={(profile, targets) => setMe({ ...me, profile, targets })} onSignedOut={() => { window.location.hash = "home"; setTabState("home"); setMe(null); setState("signed-out"); }} />
          )}
        </ErrorBoundary>
      </main>
      <nav className="nav" aria-label="Main">
        {TABS.map((t) => (
          <button key={t.id} className={`nav-btn ${t.id === "scan" ? "nav-scan" : ""} ${tab === t.id ? "active" : ""}`} onClick={() => setTab(t.id)} aria-current={tab === t.id ? "page" : undefined}>
            <span className="nav-icon" aria-hidden>{t.icon}</span>
            <span>{t.label}</span>
          </button>
        ))}
      </nav>
    </div>
  );
}

export interface ScreenProps {
  me: Me & { profile: Profile; targets: Targets };
  setTab: (t: Tab) => void;
  refreshKey: number;
  bump: () => void;
}

class ErrorBoundary extends Component<{ children: ReactNode }, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(e: unknown) {
    console.error(e);
  }
  render() {
    if (this.state.failed) return <ErrorBox message="This screen couldn't load properly." onRetry={() => this.setState({ failed: false })} retryLabel="Reload screen" />;
    return this.props.children;
  }
}
