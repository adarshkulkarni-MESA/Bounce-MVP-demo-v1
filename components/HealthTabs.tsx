"use client";
import { useState } from "react";
import { Bar, Pill, fmtDT, fmtDate, cx } from "./ui";

type Ev = { id: string; performed_at: string; kind: string; category: string; symptom: string; diagnosis: string; action: string; labor_min: number; cost_inr: number; odometer_km: number; outcome: string; test_ride: boolean; photos: number; repeat_of: string | null; mech_name: string | null; signer_name: string | null; source: string };
type Pt = { event_id: string; part_code: string; part_name: string; batch: string; replaced_at: string; odometer_km: number; reason: string; prev_batch: string | null; prev_life_km: number | null; unit_cost: number };
type Cmp = { id: string; reported_at: string; category: string; text: string; severity: number; after_event_id: string | null; hours_after_service: number | null };
export type RiskRow = { code: string; name: string; category: string; p14: number; kmOnPart: number; lifeKm: number; batch: string; batchMult: number; why: string[]; action: string };
export type LedgerRow = { code: string; name: string; batch: string; installedKm: number; kmOnPart: number; lifeKm: number; p14: number; swaps: number };

const kindTone: Record<string, "default" | "info" | "warn" | "bad" | "good"> = { PM: "info", Corrective: "warn", "Accident repair": "bad", Commissioning: "good" };

export function HealthTabs({ events, parts, complaints, risks, ledger }: { events: Ev[]; parts: Pt[]; complaints: Cmp[]; risks: RiskRow[]; ledger: LedgerRow[] }) {
  const [tab, setTab] = useState<"timeline" | "ledger" | "predict" | "voice">("timeline");
  const [showAll, setShowAll] = useState(false);
  const partsByEv = new Map<string, Pt[]>();
  for (const p of parts) (partsByEv.get(p.event_id) ?? partsByEv.set(p.event_id, []).get(p.event_id)!).push(p);
  const cmpByEv = new Map<string, Cmp[]>();
  for (const c of complaints) if (c.after_event_id) (cmpByEv.get(c.after_event_id) ?? cmpByEv.set(c.after_event_id, []).get(c.after_event_id)!).push(c);
  const tabs = [["timeline", `Service timeline (${events.length})`], ["ledger", "Parts ledger"], ["predict", "Predictions"], ["voice", `Rider voice (${complaints.length})`]] as const;
  const shown = showAll ? events : events.slice(0, 14);

  return (
    <div>
      <div className="no-print mb-4 flex flex-wrap gap-2">
        {tabs.map(([k, l]) => <button key={k} onClick={() => setTab(k)} className={cx("rounded-full border px-4 py-2 text-[13px] transition", tab === k ? "border-brand bg-brand text-ink font-semibold" : "border-line text-[#d6d0c2] hover:border-brand/40")}>{l}</button>)}
      </div>

      {tab === "timeline" && (
        <div className="relative space-y-3 pl-6 before:absolute before:bottom-2 before:left-[7px] before:top-2 before:w-px before:bg-line">
          {shown.map((e) => {
            const ps = partsByEv.get(e.id) ?? []; const cs = cmpByEv.get(e.id) ?? [];
            return (
              <div key={e.id} className="relative">
                <span className={cx("absolute -left-[22px] top-4 h-3.5 w-3.5 rounded-full border-2 border-[#0a0908]", e.kind === "PM" ? "bg-cyan" : e.kind === "Commissioning" ? "bg-mint" : e.repeat_of ? "bg-red" : "bg-amber")} />
                <div className="glass p-4">
                  <div className="flex flex-wrap items-center gap-2 text-[12px]">
                    <Pill tone={kindTone[e.kind] ?? "default"}>{e.kind}</Pill>
                    {e.category !== "General" && <Pill>{e.category}</Pill>}
                    {e.repeat_of && <Pill tone="bad">repeat of {e.repeat_of}</Pill>}
                    {e.outcome === "in_progress" && <Pill tone="warn">in progress</Pill>}
                    {e.source === "agent" && <Pill tone="info">AI-assisted entry</Pill>}
                    <span className="text-mute">{fmtDT(e.performed_at)} · {e.odometer_km.toLocaleString("en-IN")} km · {e.id}</span>
                    <span className="num ml-auto text-[#ece6d8]">₹{e.cost_inr.toLocaleString("en-IN")}</span>
                  </div>
                  <div className="mt-2 text-[14px] font-medium">{e.symptom}</div>
                  <div className="mt-0.5 text-[12.5px] text-mute">Diagnosis: {e.diagnosis} · Action: {e.action}</div>
                  {ps.filter((p) => p.reason !== "initial").length > 0 && (
                    <div className="mt-2.5 flex flex-wrap gap-1.5">
                      {ps.filter((p) => p.reason !== "initial").map((p, i) => <span key={i} className="rounded-md border border-line bg-white/[0.03] px-2 py-1 text-[11.5px]">{p.part_name} <b className="font-mono text-[10.5px] text-brand">{p.batch}</b>{p.prev_life_km != null && <span className="text-mute"> · old part lasted {p.prev_life_km.toLocaleString("en-IN")} km</span>}{p.reason === "failure" && <span className="text-amber"> · failed</span>}</span>)}
                    </div>
                  )}
                  {e.kind === "Commissioning" && <div className="mt-2 text-[12px] text-mute">{ps.length} components registered with supplier batches (birth certificate).</div>}
                  <div className="mt-2.5 flex flex-wrap gap-x-4 gap-y-1 text-[11.5px] text-mute">
                    <span>Mechanic: <b className="font-medium text-[#d6d0c2]">{e.mech_name ?? "—"}</b></span>
                    <span>Sign-off: <b className="font-medium text-[#d6d0c2]">{e.signer_name ?? "—"}</b></span>
                    <span>{e.labor_min} min</span>
                    <span className={e.test_ride ? "text-mint" : "text-red"}>{e.test_ride ? "✓ test ride" : "✗ test ride skipped"}</span>
                    <span>{e.photos} photo{e.photos === 1 ? "" : "s"}</span>
                  </div>
                  {cs.map((c) => <div key={c.id} className="mt-2.5 rounded-lg border border-red/30 bg-red/5 px-3 py-2 text-[12px]"><b className="text-red">Rider bounce-back +{c.hours_after_service}h:</b> “{c.text}”</div>)}
                </div>
              </div>
            );
          })}
          {!showAll && events.length > 14 && <button onClick={() => setShowAll(true)} className="no-print ml-1 rounded-full border border-line px-4 py-2 text-[12.5px] text-[#d6d0c2] hover:border-brand/40">Show all {events.length} events back to commissioning</button>}
        </div>
      )}

      {tab === "ledger" && (
        <div className="glass overflow-x-auto p-0">
          <table className="bx"><thead><tr><th>Component</th><th>Installed batch</th><th>Fitted at</th><th>On part</th><th>Life used</th><th>Fail risk 14d</th><th>Failures (120d)</th></tr></thead>
            <tbody>{ledger.map((l) => (
              <tr key={l.code}><td>{l.name}<div className="font-mono text-[10.5px] text-mute">{l.code}</div></td><td className="font-mono text-[12px] text-brand">{l.batch}</td><td className="num">{l.installedKm.toLocaleString("en-IN")} km</td><td className="num">{Math.round(l.kmOnPart).toLocaleString("en-IN")} km</td>
                <td className="w-44"><div className="flex items-center gap-2"><Bar value={(l.kmOnPart / l.lifeKm) * 100} color={l.kmOnPart / l.lifeKm > 0.85 ? "#ff4d5e" : l.kmOnPart / l.lifeKm > 0.6 ? "#ff8f3a" : "#34f5a0"} /><span className="num w-9 text-right text-[11px] text-mute">{Math.round((l.kmOnPart / l.lifeKm) * 100)}%</span></div></td>
                <td className={cx("num", l.p14 >= 0.3 ? "text-red" : l.p14 >= 0.12 ? "text-amber" : "text-mute")}>{Math.round(l.p14 * 100)}%</td><td className="num">{l.swaps || "—"}</td></tr>))}</tbody></table>
        </div>
      )}

      {tab === "predict" && (
        <div className="grid gap-3 md:grid-cols-2">
          {risks.slice(0, 6).map((r) => (
            <div key={r.code} className="glass p-4">
              <div className="flex items-center justify-between"><div className="font-medium">{r.name}</div><span className={cx("num text-xl font-semibold", r.p14 >= 0.45 ? "text-red" : r.p14 >= 0.25 ? "text-amber" : "text-mint")}>{Math.round(r.p14 * 100)}%</span></div>
              <div className="text-[11px] text-mute">{r.category} · batch <span className="font-mono text-brand">{r.batch}</span>{r.batchMult >= 1.4 && <span className="text-red"> · batch ×{r.batchMult.toFixed(1)} hazard</span>}</div>
              <ul className="mt-2.5 space-y-1 text-[12px] text-[#b5c0cf]">{r.why.map((w, i) => <li key={i}>• {w}</li>)}</ul>
              <div className="mt-3 rounded-lg bg-brand/10 px-3 py-2 text-[12px] text-brand">→ {r.action}</div>
            </div>
          ))}
          <p className="text-[11.5px] leading-relaxed text-mute md:col-span-2">Baseline reliability model v0: Weibull hazard per component × supplier-batch multiplier × recent rider / repeat signals, with PM-aware exposure window. Explainable by design; not yet back-tested on real Bounce logs.</p>
        </div>
      )}

      {tab === "voice" && (
        <div className="space-y-2.5">
          {complaints.length === 0 && <div className="glass p-5 text-mute">No rider reports for this scooter.</div>}
          {complaints.slice(0, 40).map((c) => (
            <div key={c.id} className="glass flex flex-wrap items-center gap-3 p-3.5 text-[13px]">
              <Pill tone={c.severity >= 2 ? "bad" : "default"}>{c.severity >= 2 ? "affects ride" : "minor"}</Pill><Pill>{c.category}</Pill><span>“{c.text}”</span>
              <span className="ml-auto text-[11.5px] text-mute">{fmtDate(c.reported_at)}{c.after_event_id ? ` · +${c.hours_after_service}h after ${c.after_event_id}` : " · unprompted"}</span>
            </div>
          ))}
        </div>
      )}
    </div>
  );
}
