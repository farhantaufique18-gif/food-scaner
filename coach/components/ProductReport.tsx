"use client";
import type { ReactNode } from "react";
import type { ProductScanResult } from "@/lib/types";
import { IconAlert, IconBottle, IconCheck, IconFlask, IconHeart, IconInfo, IconPill, IconRefresh, IconShield, IconSparkle, IconTick, IconTube } from "./icons";
import { CardHead } from "./ui";

const CATEGORY_LABEL: Record<string, string> = {
  vitamin: "Vitamin",
  mineral: "Mineral",
  supplement: "Dietary supplement",
  herbal: "Herbal product",
  sports_nutrition: "Sports nutrition",
  medicine_otc: "Over-the-counter medicine",
  medicine_rx: "Prescription medicine",
  skin_care: "Skin care",
  hair_care: "Hair care",
  baby_care: "Baby care",
  oral_care: "Oral care",
  personal_care: "Personal care",
  medical_device: "Medical device",
  other: "Health product",
};

const UAE_LABEL: Record<string, { text: string; tone: string }> = {
  otc: { text: "UAE: over the counter", tone: "ok" },
  pharmacy_only: { text: "UAE: pharmacy only", tone: "warn" },
  prescription: { text: "UAE: prescription only", tone: "danger" },
  supplement: { text: "UAE: health supplement", tone: "teal" },
  cosmetic: { text: "UAE: cosmetic", tone: "teal" },
  device: { text: "UAE: medical device", tone: "brand" },
  unknown: { text: "UAE status: check with pharmacist", tone: "" },
};

function categoryIcon(c: string, size = 26) {
  if (["skin_care", "hair_care", "baby_care", "personal_care", "oral_care"].includes(c)) return <IconTube size={size} />;
  if (c === "herbal" || c === "sports_nutrition") return <IconBottle size={size} />;
  if (c === "medical_device") return <IconShield size={size} />;
  return <IconPill size={size} />;
}

function List({ items, tone, icon }: { items: string[]; tone: "ok" | "warn" | "danger" | "info"; icon: ReactNode }) {
  return (
    <ul className={`check-list ${tone}`}>
      {items.map((s, i) => <li key={i}>{icon}<span>{s}</span></li>)}
    </ul>
  );
}

/** Report for a scanned supplement, medicine, cream or other health product. */
export function ProductReport({ result, onScanAgain, onDone }: { result: ProductScanResult; onScanAgain: () => void; onDone: () => void }) {
  const p = result.product;
  const ref = result.reference;
  const uae = UAE_LABEL[p.uae_status] ?? UAE_LABEL.unknown;
  const confidence = Math.round(Math.max(0, Math.min(1, p.confidence)) * 100);
  const lowConfidence = confidence < 60;

  return (
    <div className="stack">
      <section className="card product-hero">
        <div className="product-top">
          <span className="ico teal lg" aria-hidden>{categoryIcon(p.category)}</span>
          <div style={{ minWidth: 0 }}>
            <span className="eyebrow">{CATEGORY_LABEL[p.category] ?? "Health product"}</span>
            <h2 className="product-name">{p.name}</h2>
            <div className="product-sub">{[p.brand, p.form, p.pack_size].filter(Boolean).join(" · ")}</div>
          </div>
        </div>
        <div className="product-badges">
          <span className={`badge ${uae.tone}`}>{uae.text}</span>
          {ref && <span className="badge brand"><IconCheck size={13} />In our UAE reference list</span>}
          {result.is_demo && <span className="badge warn">Demo result</span>}
        </div>
        <div className="meter">
          <span>Label reading confidence</span>
          <div className="bar-track"><div className={`bar-fill ${lowConfidence ? "warn" : "ok"}`} style={{ width: `${confidence}%` }} /></div>
          <span>{confidence}%</span>
        </div>
      </section>

      {lowConfidence && (
        <div className="alert warning" role="status">
          <IconAlert size={18} />
          <div><b>The label was hard to read</b><p>Some details may be incomplete. For a better result, photograph the front of the pack straight on, in good light.</p></div>
        </div>
      )}

      {p.personal_alerts.length > 0 && (
        <section className="alerts" aria-label="Alerts for your health profile">
          {p.personal_alerts.map((a, i) => (
            <div key={i} className="alert danger"><IconAlert size={18} /><div><b>For your health profile</b><p>{a}</p></div></div>
          ))}
        </section>
      )}

      <section className="card">
        <CardHead icon={<IconInfo size={18} />} title="Overview" />
        <p className="muted" style={{ margin: 0, color: "var(--text-2)" }}>{p.summary}</p>
        {ref && (
          <div className="ref-box" style={{ marginTop: 12 }}>
            <b>{ref.name}</b>{ref.use ? `: ${ref.use}` : ""}
            {ref.ingredients ? <div className="muted small">Typical ingredients: {ref.ingredients}</div> : null}
          </div>
        )}
      </section>

      {p.active_ingredients.length > 0 && (
        <section className="card">
          <CardHead icon={<IconFlask size={18} />} title="Active ingredients" tone="teal" />
          <table className="ing-table">
            <tbody>
              {p.active_ingredients.map((ing, i) => (
                <tr key={i}><td>{ing.name}</td><td className="num">{ing.amount ?? "Not shown"}</td></tr>
              ))}
            </tbody>
          </table>
        </section>
      )}

      {p.uses.length > 0 && (
        <section className="card">
          <CardHead icon={<IconTick size={18} />} title="What it's used for" tone="ok" />
          <div className="pill-list">{p.uses.map((u, i) => <span key={i} className="pill">{u}</span>)}</div>
        </section>
      )}

      {p.benefits.length > 0 && (
        <section className="card">
          <CardHead icon={<IconHeart size={18} />} title="Benefits" tone="ok" />
          <List items={p.benefits} tone="ok" icon={<IconCheck size={17} />} />
        </section>
      )}

      {p.how_to_use && (
        <section className="card">
          <CardHead icon={<IconSparkle size={18} />} title="How to use" />
          <p style={{ margin: 0, color: "var(--text-2)" }}>{p.how_to_use}</p>
        </section>
      )}

      {p.evidence_note && (
        <div className="callout"><IconInfo size={18} /><div><b>What the evidence says. </b>{p.evidence_note}</div></div>
      )}

      {(p.cautions.length > 0 || p.side_effects.length > 0 || p.interactions.length > 0 || p.not_suitable_for.length > 0) && (
        <section className="card">
          <CardHead icon={<IconShield size={18} />} title="Safety information" tone="warn" />
          {p.cautions.length > 0 && <><h3 className="small-head">Cautions</h3><List items={p.cautions} tone="warn" icon={<IconAlert size={16} />} /></>}
          {p.side_effects.length > 0 && <><h3 className="small-head">Possible side effects</h3><List items={p.side_effects} tone="warn" icon={<IconInfo size={16} />} /></>}
          {p.interactions.length > 0 && <><h3 className="small-head">Interactions</h3><List items={p.interactions} tone="danger" icon={<IconAlert size={16} />} /></>}
          {p.not_suitable_for.length > 0 && <><h3 className="small-head">Not suitable for</h3><List items={p.not_suitable_for} tone="danger" icon={<IconAlert size={16} />} /></>}
        </section>
      )}

      <div className="disclaimer">
        <IconInfo size={16} />
        <span>This summary is for general information and doesn&apos;t replace the package leaflet or advice from your pharmacist or doctor. Always check the label before use.</span>
      </div>

      <button className="btn btn-primary btn-block btn-lg" onClick={onScanAgain}><IconRefresh size={19} />Scan another item</button>
      <button className="btn btn-ghost btn-block" onClick={onDone}>Back to overview</button>
    </div>
  );
}
