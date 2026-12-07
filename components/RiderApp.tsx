"use client";
import { useState } from "react";
import { motion, AnimatePresence } from "motion/react";
import { Scooter } from "./Scooter";
import { cx } from "./ui";

export type RiderScooter = { id: string; reg: string; rider: string; platform: string; grade: "A" | "B" | "C" | "D"; health: number; hub: string; lastService: string; lastLine: string; checks: { label: string; ok: boolean }[]; newParts: string[]; odo: number };
const TAGS = [["Brakes", "Brake feel"], ["Motor & Controller", "Throttle jerk"], ["Suspension", "Vibration / noise"], ["Battery", "Range drop"], ["Tyres", "Tyre / wobble"], ["Display", "Display issue"]] as const;

export function RiderApp({ list }: { list: RiderScooter[] }) {
  const [id, setId] = useState(list[0].id);
  const s = list.find((x) => x.id === id)!;
  const [sel, setSel] = useState<string[]>([]);
  const [sent, setSent] = useState<{ id: string; linked: string | null } | null>(null);
  const [busy, setBusy] = useState(false);
  const [photo, setPhoto] = useState<string | null>(null);
  const tone = { A: "#34f5a0", B: "#c8ff2e", C: "#ffb020", D: "#ff4d5e" }[s.grade];

  async function send() {
    setBusy(true);
    try {
      const first = TAGS.find((t) => t[0] === sel[0])!;
      const r = await fetch("/api/complaint", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scooterId: s.id, category: first[0], text: `Rider reported: ${sel.map((c) => TAGS.find((t) => t[0] === c)![1]).join(", ")}`, severity: 2 }) });
      const j = await r.json(); if (r.ok) setSent({ id: j.id, linked: j.linkedToService });
    } finally { setBusy(false); }
  }
  return (
    <div className="grid items-start gap-8 lg:grid-cols-[380px_1fr]">
      <div className="mx-auto w-[360px]">
        <div className="rounded-[44px] border border-white/15 bg-[#0a0d13] p-3 shadow-[0_40px_120px_-30px_rgba(200,255,46,0.25)]">
          <div className="relative h-[690px] overflow-hidden rounded-[34px] bg-gradient-to-b from-[#0d1320] to-[#070a10]">
            <div className="absolute left-1/2 top-2 h-5 w-24 -translate-x-1/2 rounded-full bg-black" />
            <div className="h-full overflow-y-auto px-4 pb-6 pt-10">
              <div className="flex items-center justify-between text-[11px] text-mute"><span>Hi {s.rider.split(" ")[0]} 👋</span><span>{s.platform} rider</span></div>
              <div className="mt-1 text-lg font-semibold">Your scooter</div>
              <div className="relative mt-2 overflow-hidden rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                <Scooter className="mx-auto h-[110px] w-full" spin={false} beam={false} />
                <div className="mt-1 flex items-center justify-between"><div><div className="text-[13px] font-medium">{s.reg}</div><div className="text-[11px] text-mute">{s.id} · {s.hub}</div></div>
                  <div className="text-center"><div className="grid h-12 w-12 place-items-center rounded-full border-2 text-xl font-bold" style={{ borderColor: tone, color: tone }}>{s.grade}</div><div className="mt-0.5 text-[9px] uppercase tracking-widest text-mute">health</div></div></div>
              </div>
              <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                <div className="text-[10px] uppercase tracking-[0.18em] text-mute">Last serviced</div>
                <div className="mt-1 text-[13px]">{s.lastService}</div><div className="text-[11.5px] text-mute">{s.lastLine}</div>
                <div className="mt-2.5 grid grid-cols-2 gap-1.5">{s.checks.map((c) => <div key={c.label} className="flex items-center gap-1.5 rounded-lg bg-white/[0.04] px-2 py-1.5 text-[11px]"><span className={c.ok ? "text-mint" : "text-amber"}>{c.ok ? "✓" : "!"}</span>{c.label}</div>)}</div>
                {s.newParts.length > 0 && <div className="mt-2 text-[11px] text-mute">New: {s.newParts.join(" · ")}</div>}
              </div>
              <div className="mt-3 rounded-2xl border border-white/10 bg-white/[0.03] p-3">
                <div className="text-[13px] font-medium">Feeling something off?</div><div className="text-[11px] text-mute">Tell us in one tap — a mechanic is alerted before it becomes a breakdown.</div>
                <div className="mt-2.5 flex flex-wrap gap-1.5">{TAGS.map(([c, l]) => <button key={c} onClick={() => setSel(sel.includes(c) ? sel.filter((x) => x !== c) : [...sel, c])} className={cx("rounded-full border px-3 py-1.5 text-[11.5px] transition", sel.includes(c) ? "border-lime bg-lime/15 text-lime" : "border-white/15 text-[#c5cfdd]")}>{l}</button>)}</div>
                <label className="mt-2.5 flex cursor-pointer items-center gap-2 text-[11.5px] text-mute">📷 Add a photo<input type="file" accept="image/*" capture="environment" className="hidden" onChange={(e) => setPhoto(e.target.files?.[0] ? URL.createObjectURL(e.target.files[0]) : null)} />{/* eslint-disable-next-line @next/next/no-img-element */}{photo && <img src={photo} alt="" className="h-8 w-8 rounded-md object-cover" />}</label>
                <button disabled={!sel.length || busy} onClick={send} className="mt-3 w-full rounded-xl bg-lime py-2.5 text-[13px] font-semibold text-ink disabled:opacity-40">{busy ? "Sending…" : "Report to workshop"}</button>
                <AnimatePresence>{sent && <motion.div initial={{ opacity: 0, y: 8 }} animate={{ opacity: 1, y: 0 }} className="mt-2.5 rounded-lg border border-mint/40 bg-mint/10 p-2.5 text-[11.5px] text-mint">Logged as {sent.id}. {sent.linked ? `Linked to your last service (${sent.linked}) so the workshop can re-check it.` : "Ops has been notified."}</motion.div>}</AnimatePresence>
              </div>
            </div>
          </div>
        </div>
      </div>
      <div className="space-y-5">
        <div className="glass p-5"><div className="mb-2 text-[12px] uppercase tracking-[0.14em] text-[#c5cfdd]">Preview as rider</div>
          <select value={id} onChange={(e) => { setId(e.target.value); setSent(null); setSel([]); }} className="w-full rounded-lg border border-line bg-[#0b0f16] px-3 py-2 text-[13px] outline-none">{list.map((x) => <option key={x.id} value={x.id}>{x.id} · {x.rider} · grade {x.grade}</option>)}</select></div>
        <div className="glass space-y-3 p-5 text-[13.5px] leading-relaxed text-[#b5c0cf]">
          <div className="text-[12px] uppercase tracking-[0.14em] text-[#c5cfdd]">Why this belongs in the rider app (and what it doesn’t do)</div>
          <p>• <b className="text-white">Trust at handover:</b> “Brakes and tyres checked 2 days ago, new pads” turns a feeling of “is this bike safe?” into evidence. Gig riders judge a rental fleet by the first 3 days.</p>
          <p>• <b className="text-white">Structured discomfort signal:</b> one-tap tags feed the same health card. A complaint within 72 hours of a service is auto-linked to that job, which is exactly the bounce-back the workshop never sees today.</p>
          <p>• <b className="text-white">Honest limit:</b> mechanics and ops are the primary users. The rider view is a retention and signal-capture surface, not where the predictions are made. Never show riders failure probabilities.</p>
          <p className="text-[12px] text-mute">Try it: pick a scooter, tap two tags, send. The complaint is written to Neon and feeds Risk Radar and the scooter’s health card.</p>
        </div>
      </div>
    </div>
  );
}
