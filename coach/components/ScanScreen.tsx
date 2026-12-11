"use client";
import { useEffect, useRef, useState } from "react";
import { api, ApiError, localDate, mealForNow, prepareImage } from "@/lib/client";
import type { AnalysisResult, FoodItem, MealType, ProductScanResult } from "@/lib/types";
import type { ScreenProps } from "./App";
import { useDay } from "./HomeScreen";
import { IconCamera, IconClose, IconEdit, IconImage, IconInfo, IconPill, IconPlate, IconRefresh, IconSearch, IconTick } from "./icons";
import { MealReport } from "./MealReport";
import { ProductReport } from "./ProductReport";
import { ErrorBox, PageTitle, Spinner } from "./ui";

type Phase = "pick" | "preview" | "analyzing" | "result" | "error";
type FoodResult = AnalysisResult & { kind?: "food"; warnings: string[] };
type Result = FoodResult | ProductScanResult;

const STEPS = ["Reading the image", "Identifying food or product", "Analysing ingredients & portions", "Checking reference data", "Matching against your health profile"];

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
    const id = setInterval(() => setStep((s) => Math.min(STEPS.length - 1, s + 1)), 2400);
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
    form.append("image", photo.blob, "scan.jpg");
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

  const frame = (dim = false, laser = false) =>
    photo && (
      <div className="scan-frame">
        <img src={photo.url} alt="Your scan" className={`preview ${dim ? "dim" : ""}`} />
        <span className="corner tl" /><span className="corner tr" /><span className="corner bl" /><span className="corner br" />
        {laser && <span className="laser" />}
      </div>
    );

  if (phase === "pick") {
    return (
      <div className="stack">
        {inputs}
        <PageTitle eyebrow="Smart Scan" title="What would you like to scan?" sub="One photo is all it takes. The scanner recognises whether it's food or a health product." />
        <div className="modes">
          <div className="mode"><span className="ico" aria-hidden><IconPlate size={19} /></span><b>Meals &amp; snacks</b><small>Calories, macros, minerals and health alerts for your conditions.</small></div>
          <div className="mode"><span className="ico teal" aria-hidden><IconPill size={19} /></span><b>Health products</b><small>Supplements, vitamins, medicines and creams: uses, benefits and cautions.</small></div>
        </div>
        <button className="scan-cta big" onClick={() => cameraRef.current?.click()}>
          <span className="scan-cta-icon" aria-hidden><IconCamera size={28} /></span>
          <span><b>Open camera</b><small>Point at your plate or the product label</small></span>
        </button>
        <button className="btn btn-secondary btn-block btn-lg" onClick={() => uploadRef.current?.click()}><IconImage size={20} />Upload from gallery</button>
        <section className="card">
          <div className="card-head"><span className="ico" aria-hidden><IconInfo size={18} /></span><h2>For the most accurate result</h2></div>
          <ul className="check-list info">
            <li><IconTick size={17} /><span>Meals: shoot from above in good light, one meal per photo, with a spoon or hand for scale.</span></li>
            <li><IconTick size={17} /><span>Packaged food: keep the barcode visible so the manufacturer&apos;s label values are used.</span></li>
            <li><IconTick size={17} /><span>Supplements, medicines &amp; creams: photograph the front of the pack so the name and strength are readable.</span></li>
          </ul>
        </section>
        <button className="btn btn-ghost btn-block" onClick={() => setTab("log")}><IconEdit size={17} />Add a meal by hand instead</button>
      </div>
    );
  }

  if (phase === "preview" && photo) {
    return (
      <div className="stack">
        {inputs}
        <PageTitle eyebrow="Smart Scan" title="Review your photo" />
        {frame()}
        <label className="field"><span>Anything the photo can&apos;t show? (optional)</span>
          <input value={note} onChange={(e) => setNote(e.target.value)} placeholder="e.g. cooked in ghee, or 'this is the 1000 IU strength'" maxLength={300} />
        </label>
        <button className="btn btn-primary btn-block btn-lg" onClick={() => analyze()}><IconSearch size={20} />Run analysis</button>
        <div className="row">
          <button className="btn btn-secondary grow" onClick={() => cameraRef.current?.click()}><IconRefresh size={17} />Retake</button>
          <button className="btn btn-ghost grow" onClick={reset}><IconClose size={17} />Cancel</button>
        </div>
      </div>
    );
  }

  if (phase === "analyzing") {
    return (
      <div className="stack">
        <PageTitle eyebrow="Analysing" title="Running your scan…" />
        {frame(false, true)}
        <section className="card">
          <div className="steps" role="status" aria-live="polite">
            {STEPS.map((s, i) => (
              <div key={s} className={`step ${i < step ? "done" : i === step ? "now" : ""}`}>
                <span className="dot">{i < step && <IconTick size={13} strokeWidth={3} />}</span>{s}
              </div>
            ))}
          </div>
        </section>
        <button className="btn btn-ghost btn-block" onClick={reset}>Cancel</button>
      </div>
    );
  }

  if (phase === "error" && error) {
    return (
      <div className="stack">
        {inputs}
        {frame(true)}
        <ErrorBox message={error.message} onRetry={error.canRetry && photo ? () => analyze() : undefined} />
        <div className="row">
          <button className="btn btn-secondary grow" onClick={() => cameraRef.current?.click()}><IconCamera size={18} />Retake photo</button>
          <button className="btn btn-ghost grow" onClick={reset}>Cancel</button>
        </div>
        <button className="btn btn-ghost btn-block" onClick={() => setTab("log")}><IconEdit size={17} />Add a meal by hand instead</button>
      </div>
    );
  }

  if (phase === "result" && result) {
    if (result.kind === "product") {
      return (
        <div className="stack">
          {photo && <img src={photo.url} alt="Scanned product" className="preview small" />}
          <ProductReport key={resultKey} result={result} onScanAgain={reset} onDone={() => { reset(); setTab("home"); }} />
        </div>
      );
    }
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
          saveLabel="Add to today's journal"
          onSave={save}
          onCancel={reset}
          onClarify={(answer) => { setNote(answer); analyze(answer); }}
        />
      </div>
    );
  }

  return <ErrorBox message="Something went wrong." onRetry={reset} />;
}
