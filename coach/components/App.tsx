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
import { ErrorBox, Spinner } from "./ui";

export interface Me {
  user: { id: string; email: string };
  profile: Profile | null;
  targets: Targets | null;
  storage: string;
}

export type Tab = "home" | "scan" | "log" | "progress" | "profile";
const TABS: { id: Tab; label: string; icon: string }[] = [
  { id: "home", label: "Home", icon: "🏠" },
  { id: "log", label: "Food Log", icon: "📒" },
  { id: "scan", label: "Scan", icon: "📸" },
  { id: "progress", label: "Progress", icon: "📈" },
  { id: "profile", label: "Profile", icon: "👤" },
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

  if (state === "loading") return <main className="page center"><Spinner label="Loading your coach…" /></main>;
  if (state === "error") return <main className="page"><ErrorBox message={error} onRetry={load} /></main>;
  if (state === "signed-out" || !me) return <AuthScreen onDone={load} />;

  if (!me.profile || !me.targets) {
    return (
      <main className="page">
        <header className="onboard-hero">
          <div className="logo" aria-hidden>🥗</div>
          <h1>Your Personal AI Food &amp; Nutrition Coach</h1>
          <p className="muted">Tell me about yourself and your health. I&apos;ll set your calorie, macro and mineral targets and warn you when a food is not right for you.</p>
        </header>
        <ProfileForm mode="onboarding" onSaved={(profile, targets) => { setMe({ ...me, profile, targets }); setTab("home"); }} />
      </main>
    );
  }

  const ctx = { me: { ...me, profile: me.profile, targets: me.targets }, setTab, refreshKey, bump: () => setRefreshKey((k) => k + 1) };

  return (
    <div className="shell">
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
    if (this.state.failed) return <ErrorBox message="This screen hit a problem." onRetry={() => this.setState({ failed: false })} retryLabel="Reload screen" />;
    return this.props.children;
  }
}
