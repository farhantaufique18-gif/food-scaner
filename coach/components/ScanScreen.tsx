"use client";
import { useEffect, useRef, useState } from "react";
import { api, ApiError, localDate, mealForNow, prepareImage } from "@/lib/client";
import type { AnalysisResult, FoodItem, MealType } from "@/lib/types";
import type { ScreenProps } from "./App";
import { useDay } from "./HomeScreen";
import { MealReport } from "./MealReport";
import { ErrorBox, Spinner } from "./ui";

type Phase = "pick" | "preview" | "analyzing" | "result" | "error";
type Result = AnalysisResult & { warnings: string[] };

const STEPS = ["Looking at your photo…", "Identifying each food…", "Estimating portions…", "Fetching nutrition data…", "Checking against your health…"];

export function ScanScreen({ me, setTab, bump, refreshKey }: ScreenProps) {
  const today = localDate();
  const day = useDay(today, refreshKey);
  const [phase, setPhase] = useState<Phase>("pick");
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [result, setResult] = useState<Result | null>(null);
  const [error, setError] = useState<{ message: string; canRetry: boolean } | null>(null);
  const [step, setStep] = useState(0);
  const [note, setNote] = useState("");
  const [resultKey, setResultKey] = useState(0);
  const cameraRef = useRef<HTMLInputElement>(null);
  const uploadRef = useRef<HTMLInputElement>(null);

  useEffect(() => () => { if (photo) URL.revokeObjectURL(photo.url); }, [photo]);
  useEffect(() => {
    if (phase !== "analyzing") return;
    setStep(0);
    const id = setInterval(() => setStep((s) => Math.min(STEPS.length - 1, s + 1)), 2500);
    return () => clearInterval(id);
  }, [phase]);

  async function onFile(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    e.target.value = "";
    if (!file) return;
    try {
      setPhoto(await prepareImage(file));
      setResult(null);
      setNote("");
      setPhase("preview");
    } catch (err) {
      setError({ message: (err as Error).message, canRetry: false });
      setPhase("error");
    }
  }

  async function analyze(userNote = note) {
    if (!photo) return;
    setPhase("analyzing");
    setError(null);
    const form = new FormData();
    form.append("image", photo.blob, "meal.jpg");
    if (userNote) form.append("note", userNote);
    try {
      const r = await api<Result>("/api/analyze", { method: "POST", body: form });
      setResult(r);
      setResultKey((k) => k + 1);
      setPhase("result");
    } catch (err) {
      const e = err as ApiError;
      setError({ message: e.message, canRetry: e.code !== "invalid_image" });
      setPhase("error");
    }
  }

  function reset() {
    setPhoto(null);
    setResult(null);
    setError(null);
    setNote("");
    setPhase("pick");
  }

  async function save(items: FoodItem[], mealType: MealType) {
    await api("/api/entries", { method: "POST", json: { date: today, meal_type: mealType, items } });
    bump();
    reset();
    setTab("log");
  }

  const inputs = (
    <>
      <input ref={cameraRef} type="file" accept="image/*" capture="environment" hidden onChange={onFile} />
      <input ref={uploadRef} type="file" accept="image/jpeg,image/png,image/webp,image/*" hidden onChange={onFile} />
    </>
  );

  if (phase === "pick") {
    return (
      <div className="stack">
        {inputs}
        <h1>Scan Food</h1>
        <p className="muted">Take a clear photo of your plate from above, in good light. Include the whole plate.</p>
        <button className="scan-cta big" onClick={() => cameraRef.current?.click()}>
          <span className="scan-cta-icon" aria-hidden>📸</span><span><b>Take a photo</b><small>Opens your camera</small></span>
        </button>
        <button className="btn btn-secondary btn-block btn-lg" onClick={() => uploadRef.current?.click()}>🖼️ Upload from gallery</button>
        <div className="card tips">
          <b>Tips for accurate results</b>
          <ul>
            <li>One meal per photo; keep the spoon or hand in the picture for size.</li>
            <li>Packaged food? Show the barcode clearly — the manufacturer label is used.</li>
            <li>You can correct every portion before saving.</li>
          </ul>
        </div>
        <button className="btn btn-ghost btn-block" onClick={() => setTab("log")}>Add food by hand instead</button>
      </div>
    );
  }

  if (phase === "preview" && photo) {
    return (
      <div className="stack">
        {inputs}
        <h1>Check your photo</h1>
        <img src={photo.url} alt="Your meal" className="preview" />
        <label className="field"><span>Anything the photo can&apos;t show? (optional)</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. cooked in ghee, 2 rotis under the curry" maxLength={300} />
        </label>
        <button className="btn btn-primary btn-block btn-lg" onClick={() => analyze()}>🔍 Analyse this meal</button>
        <div className="row">
          <button className="btn btn-secondary grow" onClick={() => cameraRef.current?.click()}>↺ Retake</button>
          <button className="btn btn-ghost grow" onClick={reset}>Cancel</button>
        </div>
      </div>
    );
  }

  if (phase === "analyzing") {
    return (
      <div className="stack">
        {photo && <img src={photo.url} alt="Your meal" className="preview dim" />}
        <Spinner label={STEPS[step]} />
        <button className="btn btn-ghost btn-block" onClick={reset}>Cancel</button>
      </div>
    );
  }

  if (phase === "error" && error) {
    return (
      <div className="stack">
        {inputs}
        {photo && <img src={photo.url} alt="Your meal" className="preview dim" />}
        <ErrorBox message={error.message} onRetry={error.canRetry && photo ? () => analyze() : undefined} />
        <div className="row">
          <button className="btn btn-secondary grow" onClick={() => cameraRef.current?.click()}>📸 Retake photo</button>
          <button className="btn btn-ghost grow" onClick={reset}>Cancel</button>
        </div>
        <button className="btn btn-ghost btn-block" onClick={() => setTab("log")}>Add food by hand instead</button>
      </div>
    );
  }

  if (phase === "result" && result) {
    if (!day.data) return day.error ? <ErrorBox message={day.error} onRetry={day.reload} /> : <Spinner label="Loading your day…" />;
    return (
      <div className="stack">
        {photo && <img src={photo.url} alt="Your meal" className="preview small" />}
        <MealReport
          key={resultKey}
          items={result.items}
          mealType={mealForNow()}
          date={today}
          profile={me.profile}
          targets={day.data.targets}
          consumedToday={day.data.totals}
          extra={result}
          saveLabel="➕ Add to Today's Food Log"
          onSave={save}
          onCancel={reset}
          onClarify={(answer) => { setNote(answer); analyze(answer); }}
        />
      </div>
    );
  }

  return <ErrorBox message="Something went wrong." onRetry={reset} />;
}
