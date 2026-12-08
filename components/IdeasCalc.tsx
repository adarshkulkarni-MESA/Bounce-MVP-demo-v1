"use client";
import { useMemo, useState } from "react";
import { BASE, computeIdeas } from "@/lib/ideas";
import { cx } from "./ui";

const L = (n: number) => (Math.abs(n) >= 1e7 ? `₹${(n / 1e7).toFixed(2)} Cr` : `₹${(n / 1e5).toFixed(1)} L`);
const conf = { High: "text-mint border-mint/40", Medium: "text-amber border-amber/40", Low: "text-red border-red/40" } as const;

export function IdeasCalc() {
  const [fleet, setFleet] = useState(15000);
  const [haircut, setHaircut] = useState(1);
  const [open, setOpen] = useState<number | null>(1);
  const { ideas, total, derived } = useMemo(() => computeIdeas({ ...BASE, fleet, haircut }), [fleet, haircut]);
  const rank = [...ideas].sort((a, b) => a.paybackMonths - b.paybackMonths).map((i) => i.id);
  return (
    <div>
      <div className="glass mb-5 flex flex-wrap items-center gap-6 p-5">
        <div><div className="mb-1.5 text-[11px] uppercase tracking-[0.14em] text-mute">Fleet size</div>
          <div className="flex gap-2">{[15000, 25000, 50000].map((f) => <button key={f} onClick={() => setFleet(f)} className={cx("rounded-full border px-4 py-1.5 text-[13px]", fleet === f ? "border-brand bg-brand text-ink font-semibold" : "border-line text-[#d6d0c2]")}>{(f / 1000).toFixed(0)}k</button>)}</div></div>
        <div className="min-w-[220px] flex-1"><div className="mb-1.5 flex justify-between text-[11px] uppercase tracking-[0.14em] text-mute"><span>Benefit realisation (haircut)</span><b className="num text-white">{Math.round(haircut * 100)}%</b></div>
          <input type="range" min={0.4} max={1} step={0.05} value={haircut} onChange={(e) => setHaircut(Number(e.target.value))} className="w-full accent-brand" /></div>
        <div className="grid grid-cols-4 gap-5 text-center text-[12px]">
          <Stat k="Total capex" v={L(total.capex)} /><Stat k="Net benefit / yr" v={L(total.net)} good /><Stat k="Payback" v={`${total.paybackMonths.toFixed(1)} mo`} /><Stat k="Year-1 net" v={L(total.year1)} good={total.year1 > 0} bad={total.year1 < 0} />
        </div>
      </div>
      <p className="mb-4 text-[11.5px] leading-relaxed text-mute">Program totals subtract a 15% overlap between ideas #1 and #3 (both recover workshop days). Benefits are contribution margin (70% of ₹{BASE.rent}/day), counting only {BASE.convert * 100}% of recovered scooter-days as rentable. Year-1 assumes a 5-month ramp. All inputs are assumptions to replace with Bounce actuals.</p>
      <div className="space-y-3">
        {ideas.map((i) => (
          <div key={i.id} className="glass overflow-hidden">
            <button onClick={() => setOpen(open === i.id ? null : i.id)} className="flex w-full flex-wrap items-center gap-x-6 gap-y-2 p-5 text-left">
              <span className="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand text-ink font-bold">{i.id}</span>
              <span className="min-w-[260px] flex-1"><span className="block text-[15px] font-medium">{i.name}</span><span className="block text-[12.5px] text-mute">{i.oneLine}</span></span>
              <Stat k="Capex" v={L(i.capexTotal)} /><Stat k="Net / yr" v={L(i.net)} good={i.net > 0} /><Stat k="Payback" v={isFinite(i.paybackMonths) ? `${i.paybackMonths.toFixed(1)} mo` : "never"} /><Stat k="Rank by payback" v={`#${rank.indexOf(i.id) + 1}`} />
              <span className={cx("rounded-full border px-2.5 py-0.5 text-[11px]", conf[i.confidence])}>{i.confidence} confidence</span>
            </button>
            {open === i.id && (
              <div className="grid gap-5 border-t border-line p-5 text-[12.5px] lg:grid-cols-3">
                <div><div className="mb-2 text-[11px] uppercase tracking-[0.14em] text-mint">Benefits / yr</div>{i.benefits.map((b) => <Ln key={b.label} {...b} />)}<div className="mt-2 flex justify-between border-t border-line pt-2 font-medium"><span>Total</span><span className="num">{L(i.benefit)}</span></div></div>
                <div><div className="mb-2 text-[11px] uppercase tracking-[0.14em] text-amber">Run cost / yr</div>{i.opex.map((b) => <Ln key={b.label} {...b} />)}<div className="mb-2 mt-4 text-[11px] uppercase tracking-[0.14em] text-red">Capex (one-time)</div>{i.capex.map((b) => <Ln key={b.label} {...b} />)}</div>
                <div className="space-y-2.5 text-[#b5c0cf]"><div><b className="text-white">Owner:</b> {i.owner}</div><div><b className="text-white">Depends on:</b> {i.depends}</div><div><b className="text-white">Pilot:</b> {i.pilot}</div><div><b className="text-white">KPIs:</b> {i.kpi}</div><div><b className="text-white">Kill criteria:</b> {i.kill}</div><div><b className="text-white">Main risk:</b> {i.risk}</div></div>
              </div>
            )}
          </div>
        ))}
      </div>
      <p className="mt-4 text-[11.5px] text-mute">Context: at {fleet.toLocaleString("en-IN")} scooters, each +1 pt of utilization is worth ≈ {L(derived.capexAvoidedPerPoint)} of avoided scooter capex (₹{BASE.scooterCapex.toLocaleString("en-IN")}/scooter, illustrative) on top of the margin counted above.</p>
    </div>
  );
}
const Stat = ({ k, v, good, bad }: { k: string; v: string; good?: boolean; bad?: boolean }) => <div className="text-center"><div className="text-[10px] uppercase tracking-[0.14em] text-mute">{k}</div><div className={cx("num mt-0.5 text-[15px] font-semibold", good && "text-mint", bad && "text-red")}>{v}</div></div>;
const Ln = ({ label, value, formula }: { label: string; value: number; formula: string }) => <div className="mb-2.5"><div className="flex justify-between gap-3"><span>{label}</span><span className="num shrink-0">{L(value)}</span></div>{formula && <div className="text-[11px] text-mute">{formula}</div>}</div>;
