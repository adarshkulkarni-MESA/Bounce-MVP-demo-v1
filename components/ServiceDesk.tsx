"use client";
import { useEffect, useMemo, useRef, useState } from "react";
import Link from "next/link";
import { CATEGORIES, PARTS } from "@/lib/catalog";
import { GateBadge, Ring, Pill, cx } from "./ui";

export type DeskScooter = { id: string; reg: string; hub: string; hubId: string; rider: string; health: number; gate: "READY" | "CHECK" | "HOLD"; top: string; topP: number; odo: number; last: string };
export type DeskMech = { id: string; name: string; role: string; hubId: string };
type PartLine = { code: string; qty: number; name: string; unitCost: number; batch: string };
type Flag = { level: "bad" | "warn" | "info" | "good"; title: string; detail: string };
type Result = { runId: number; engine: "claude" | "rules"; model: string | null; latencyMs: number; fallbackReason?: string; draft: any; partLines: PartLine[]; cost: number; flags: Flag[]; outlook: { name: string; p14: number }[]; before: { name: string; p14: number }[]; odometer: number };

const SAMPLES = [
  ["Brake complaint", "Rider says rear brake is spongy, lever travel too long. Found pads glazed and worn. Replaced brake pad set and bled the cable, 35 minutes. Test ride done, ok."],
  ["Hinglish throttle", "Scooter ka throttle jerk kar raha tha around 20 kmph. Throttle sensor badla, controller check kiya ok hai. 40 min. Test ride ok."],
  ["Scheduled PM", "Scheduled PM at 2000 km. Checked brakes, tyres, torque, BMS log and firmware. Replaced rear tyre. 60 minutes. Test ride done."],
  ["Quick fix, no ride", "Rider says brake feels weak again. Re-adjusted cable, nothing replaced. Did not do test ride, rider waiting."],
];
const toneBox = { bad: "border-red/40 bg-red/5", warn: "border-amber/40 bg-amber/5", info: "border-cyan/30 bg-cyan/5", good: "border-mint/40 bg-mint/5" } as const;
const field = "w-full rounded-lg border border-line bg-[#121110] px-3 py-2 text-[13px] outline-none focus:border-brand/60";

export function ServiceDesk({ scooters, mechs, initial }: { scooters: DeskScooter[]; mechs: DeskMech[]; initial?: string }) {
  const [sid, setSid] = useState(initial && scooters.some((s) => s.id === initial) ? initial : scooters.find((s) => s.gate !== "READY")?.id ?? scooters[0].id);
  const sc = scooters.find((s) => s.id === sid)!;
  const byId = useMemo(() => new Map(scooters.map((s) => [s.id, s])), [scooters]);
  const [q, setQ] = useState(sid);
  const [open, setOpen] = useState(false);
  const toId = (v: string) => { const m = v.trim().match(/^(?:sc)?[-\s]?(\d{1,4})$/i); return m ? `SC-${m[1].padStart(4, "0")}` : null; };
  const matches = useMemo(() => {
    const t = q.trim().toLowerCase();
    if (!t || t === sid.toLowerCase()) return scooters.slice(0, 8);
    const id = toId(t);
    return scooters.filter((s) => s.id === id || `${s.id} ${s.reg} ${s.rider} ${s.hub}`.toLowerCase().includes(t)).slice(0, 8);
  }, [q, sid, scooters]); // eslint-disable-line react-hooks/exhaustive-deps
  const hubMechs = mechs.filter((m) => m.hubId === sc.hubId);
  const [mech, setMech] = useState("");
  const [signer, setSigner] = useState("");
  const [note, setNote] = useState("");
  const [photos, setPhotos] = useState<string[]>([]);
  const [busy, setBusy] = useState(false);
  const [res, setRes] = useState<Result | null>(null);
  const [d, setD] = useState<any>(null);
  const [lines, setLines] = useState<PartLine[]>([]);
  const [odo, setOdo] = useState(0);
  const [err, setErr] = useState("");
  const [done, setDone] = useState<{ eventId: string; cost: number; status: string; repeatOf: string | null } | null>(null);
  const [listening, setListening] = useState(false);
  const rec = useRef<any>(null);

  useEffect(() => { setMech(hubMechs.find((m) => m.role === "Technician")?.id ?? hubMechs[0]?.id ?? ""); setSigner(hubMechs.find((m) => m.role === "Senior Mechanic")?.id ?? ""); setRes(null); setDone(null); setErr(""); }, [sid]); // eslint-disable-line
  const seniors = hubMechs.filter((m) => m.role !== "Technician");
  const cost = useMemo(() => lines.reduce((a, l) => a + l.unitCost * l.qty, 0) + Math.round((d?.laborMin ?? 0) * 2.4), [lines, d]);

  async function run() {
    setBusy(true); setErr(""); setRes(null); setDone(null);
    try {
      const r = await fetch("/api/agent/parse", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ scooterId: sid, note }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error ?? "Agent failed");
      setRes(j); setD(j.draft); setLines(j.partLines); setOdo(j.odometer + 25);
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  async function commit() {
    setBusy(true); setErr("");
    try {
      const edited = JSON.stringify(d) !== JSON.stringify(res!.draft) || JSON.stringify(lines.map((l) => [l.code, l.qty])) !== JSON.stringify(res!.partLines.map((l) => [l.code, l.qty]));
      const r = await fetch("/api/service/commit", { method: "POST", headers: { "content-type": "application/json" }, body: JSON.stringify({ runId: res!.runId, scooterId: sid, mechanicId: mech, signerId: d.kind === "PM" && !signer ? null : signer || null, kind: d.kind, category: d.category, symptom: d.symptom, diagnosis: d.diagnosis, action: d.action, laborMin: Number(d.laborMin), testRide: !!d.testRide, outcome: d.outcome, odometer: Number(odo), photos: photos.length, parts: lines.map((l) => ({ code: l.code, qty: l.qty, batch: l.batch })), edited }) });
      const j = await r.json(); if (!r.ok) throw new Error(j.error ?? "Commit failed");
      setDone(j);
    } catch (e: any) { setErr(e.message); } finally { setBusy(false); }
  }
  function mic() {
    const SR = (window as any).SpeechRecognition || (window as any).webkitSpeechRecognition;
    if (!SR) { setErr("Voice dictation needs Chrome / Edge. Type the note instead."); return; }
    if (listening) { rec.current?.stop(); return; }
    const r = new SR(); r.lang = "en-IN"; r.interimResults = false; r.continuous = true; rec.current = r;
    r.onresult = (e: any) => setNote((n) => (n ? n + " " : "") + Array.from(e.results).slice(e.resultIndex).map((x: any) => x[0].transcript).join(" "));
    r.onend = () => setListening(false); r.start(); setListening(true);
  }
  const addPart = (code: string) => { const p = PARTS.find((x) => x.code === code)!; if (!lines.some((l) => l.code === code)) setLines([...lines, { code, qty: 1, name: p.name, unitCost: p.cost, batch: "UNSCANNED" }]); };

  return (
    <div className="grid gap-5 xl:grid-cols-[minmax(0,1fr)_minmax(0,1.15fr)]">
      {/* LEFT: input */}
      <div className="space-y-4">
        <div className="glass p-5">
          <div className="mb-3 text-[12px] uppercase tracking-[0.14em] text-[#d6d0c2]">1 · Scooter</div>
          <div className="relative">
            <input value={q} onChange={(e) => { const v = e.target.value; setQ(v); setOpen(true); const id = toId(v); if (id && byId.has(id)) setSid(id); }} onFocus={(e) => { setOpen(true); e.target.select(); }} onBlur={() => setTimeout(() => { setOpen(false); setQ(sid); }, 150)}
              className={field} placeholder="Search by scooter no. (157), reg no., rider or hub" autoComplete="off" />
            {open && (
              <div className="absolute inset-x-0 top-full z-20 mt-1 max-h-72 overflow-y-auto rounded-xl border border-white/12 bg-[#100f0c] p-1 shadow-2xl">
                {matches.length === 0 && <div className="px-3 py-3 text-[12.5px] text-mute">No scooter matches “{q}”. Try 157, SC-0157, a reg no. or a rider’s name.</div>}
                {matches.map((s) => (
                  <button key={s.id} type="button" onMouseDown={(e) => e.preventDefault()} onClick={() => { setSid(s.id); setQ(s.id); setOpen(false); }} className={cx("flex w-full items-center justify-between gap-3 rounded-lg px-3 py-2 text-left text-[12.5px] hover:bg-white/[0.06]", s.id === sid && "bg-brand/10")}>
                    <span className="min-w-0"><b>{s.id}</b> <span className="text-mute">· {s.reg}</span><span className="block truncate text-[11px] text-mute">{s.hub} · {s.rider}</span></span>
                    <GateBadge g={s.gate} />
                  </button>
                ))}
              </div>
            )}
          </div>
          <div className="mt-3 flex items-center gap-4 rounded-xl border border-line bg-white/[0.03] p-3">
            <Ring value={sc.health} size={58} stroke={6} />
            <div className="min-w-0 flex-1 text-[12.5px]"><div className="font-medium">{sc.id} · {sc.reg}</div><div className="text-mute">{sc.hub} · {sc.rider} · {sc.odo.toLocaleString("en-IN")} km</div><div className="mt-1 text-mute">Top risk: <b className="text-white">{sc.top}</b> {Math.round(sc.topP * 100)}% · last: {sc.last}</div></div>
            <GateBadge g={sc.gate} />
          </div>
          <div className="mt-4 grid gap-3 sm:grid-cols-2">
            <label className="text-[12px] text-mute">Mechanic<select className={cx(field, "mt-1")} value={mech} onChange={(e) => setMech(e.target.value)}>{hubMechs.map((m) => <option key={m.id} value={m.id}>{m.name} · {m.role}</option>)}</select></label>
            <label className="text-[12px] text-mute">Sign-off (Sr. Mechanic / Exec Lead)<select className={cx(field, "mt-1")} value={signer} onChange={(e) => setSigner(e.target.value)}><option value="">— none —</option>{seniors.map((m) => <option key={m.id} value={m.id}>{m.name} · {m.role}</option>)}</select></label>
          </div>
        </div>

        <div className="glass p-5">
          <div className="mb-3 flex items-center justify-between"><div className="text-[12px] uppercase tracking-[0.14em] text-[#d6d0c2]">2 · Service note (type, dictate, or paste)</div>
            <button onClick={mic} className={cx("rounded-full border px-3 py-1 text-[12px]", listening ? "border-red bg-red/10 text-red" : "border-line text-[#d6d0c2] hover:border-brand/50")}>{listening ? "● listening – tap to stop" : "🎙 Dictate"}</button></div>
          <textarea value={note} onChange={(e) => setNote(e.target.value)} rows={6} className={cx(field, "resize-y leading-relaxed")} placeholder="e.g. Rear brake spongy. Replaced brake pads, bled cable, 35 min. Test ride ok." />
          <div className="mt-3 flex flex-wrap gap-2">{SAMPLES.map(([l, t]) => <button key={l} onClick={() => setNote(t)} className="rounded-full border border-line px-3 py-1 text-[11.5px] text-mute hover:border-brand/40 hover:text-brand">{l}</button>)}</div>
          <div className="mt-4 flex flex-wrap items-center gap-3">
            <label className="cursor-pointer rounded-full border border-line px-4 py-2 text-[12.5px] text-[#d6d0c2] hover:border-brand/50">📷 Add photos<input type="file" accept="image/*" capture="environment" multiple className="hidden" onChange={(e) => setPhotos(Array.from(e.target.files ?? []).map((f) => URL.createObjectURL(f)))} /></label>
            {photos.map((p, i) => /* eslint-disable-next-line @next/next/no-img-element */ <img key={i} src={p} alt="" className="h-11 w-11 rounded-lg border border-line object-cover" />)}
            <span className="text-[11px] text-mute">Demo: photos are counted on the record, not uploaded (blob storage is v2).</span>
          </div>
          <button disabled={busy || note.trim().length < 3} onClick={run} className="mt-5 w-full rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-ink transition hover:brightness-110 disabled:opacity-40">{busy && !res ? "Agent reading the note…" : "Run Service-Log Agent →"}</button>
          {err && <div className="mt-3 rounded-lg border border-red/40 bg-red/10 px-3 py-2 text-[12.5px] text-red">{err}</div>}
        </div>
      </div>

      {/* RIGHT: agent output */}
      <div className="space-y-4">
        {!res && (
          <div className="glass grid min-h-[420px] place-items-center p-8 text-center">
            <div className="max-w-md"><div className="mx-auto mb-4 grid h-14 w-14 place-items-center rounded-2xl border border-brand/40 bg-brand/10 text-2xl">🤖</div>
              <div className="text-lg font-medium">The agent turns a note into a health-card entry</div>
              <ul className="mt-4 space-y-2 text-left text-[13px] text-mute">
                <li>① Extracts category, parts, labour, test-ride from free text (English / Hindi / Hinglish)</li>
                <li>② Checks it against this scooter’s history: repeats, recently replaced parts, risky batches</li>
                <li>③ Prices it from the parts catalogue (never from the model)</li>
                <li>④ Shows the post-service risk outlook</li>
                <li>⑤ A human edits, signs and commits. Every run is audit-logged.</li>
              </ul></div>
          </div>
        )}
        {res && d && !done && (
          <div className="glass rise space-y-4 p-5">
            <div className="flex flex-wrap items-center gap-2">
              <Pill tone={res.engine === "claude" ? "good" : "warn"}>{res.engine === "claude" ? `Claude · ${res.model}` : "Rules engine (demo fallback)"}</Pill><Pill>{res.latencyMs} ms</Pill><Pill>confidence {Math.round(d.confidence * 100)}%</Pill>
              <span className="text-[11px] text-mute">Draft — nothing is saved until you commit</span>
            </div>
            {res.fallbackReason && <div className="text-[11.5px] text-mute">ℹ {res.fallbackReason}. With an API key the same flow runs on Claude structured output.</div>}
            <div className="grid gap-3 sm:grid-cols-3">
              <label className="text-[11.5px] text-mute">Type<select className={cx(field, "mt-1")} value={d.kind} onChange={(e) => setD({ ...d, kind: e.target.value })}>{["PM", "Corrective", "Accident repair"].map((k) => <option key={k}>{k}</option>)}</select></label>
              <label className="text-[11.5px] text-mute">Category<select className={cx(field, "mt-1")} value={d.category} onChange={(e) => setD({ ...d, category: e.target.value })}>{[...CATEGORIES, "General"].map((k) => <option key={k}>{k}</option>)}</select></label>
              <label className="text-[11.5px] text-mute">Outcome<select className={cx(field, "mt-1")} value={d.outcome} onChange={(e) => setD({ ...d, outcome: e.target.value })}><option value="fixed">Fixed</option><option value="not_fixed">Not fixed</option><option value="in_progress">Awaiting parts</option></select></label>
            </div>
            <label className="block text-[11.5px] text-mute">Symptom<input className={cx(field, "mt-1")} value={d.symptom} onChange={(e) => setD({ ...d, symptom: e.target.value })} /></label>
            <div className="grid gap-3 sm:grid-cols-2">
              <label className="text-[11.5px] text-mute">Diagnosis (root cause)<input className={cx(field, "mt-1")} value={d.diagnosis} onChange={(e) => setD({ ...d, diagnosis: e.target.value })} /></label>
              <label className="text-[11.5px] text-mute">Action taken<input className={cx(field, "mt-1")} value={d.action} onChange={(e) => setD({ ...d, action: e.target.value })} /></label>
            </div>
            <div>
              <div className="mb-2 flex items-center justify-between text-[11.5px] text-mute"><span>Parts (priced from catalogue) — enter the new part’s batch from its sticker</span>
                <select className="rounded-md border border-line bg-[#121110] px-2 py-1 text-[11.5px]" value="" onChange={(e) => e.target.value && addPart(e.target.value)}><option value="">+ add part</option>{PARTS.map((p) => <option key={p.code} value={p.code}>{p.name}</option>)}</select></div>
              {lines.length === 0 && <div className="rounded-lg border border-dashed border-line px-3 py-3 text-[12px] text-mute">No parts replaced.</div>}
              {lines.map((l, i) => (
                <div key={l.code} className="mb-2 grid grid-cols-[1fr_58px_130px_70px_24px] items-center gap-2 text-[12.5px]">
                  <span>{l.name} <span className="font-mono text-[10px] text-mute">{l.code}</span></span>
                  <input type="number" min={1} max={4} className={cx(field, "px-2 py-1")} value={l.qty} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, qty: Number(e.target.value) } : x)))} />
                  <input className={cx(field, "px-2 py-1 font-mono text-[11.5px]")} value={l.batch} onChange={(e) => setLines(lines.map((x, j) => (j === i ? { ...x, batch: e.target.value } : x)))} />
                  <span className="num text-right text-mute">₹{(l.unitCost * l.qty).toLocaleString("en-IN")}</span>
                  <button onClick={() => setLines(lines.filter((_, j) => j !== i))} className="text-mute hover:text-red">✕</button>
                </div>
              ))}
            </div>
            <div className="grid gap-3 sm:grid-cols-4">
              <label className="text-[11.5px] text-mute">Labour (min)<input type="number" className={cx(field, "mt-1")} value={d.laborMin} onChange={(e) => setD({ ...d, laborMin: e.target.value })} /></label>
              <label className="text-[11.5px] text-mute">Km run (odometer)<input type="number" className={cx(field, "mt-1")} value={odo} onChange={(e) => setOdo(Number(e.target.value))} /></label>
              <label className="flex items-end gap-2 pb-2 text-[12.5px]"><input type="checkbox" className="accent-brand" checked={d.testRide} onChange={(e) => setD({ ...d, testRide: e.target.checked })} />Test ride done</label>
              <div className="text-right"><div className="text-[11px] text-mute">Total</div><div className="num text-2xl font-semibold text-brand">₹{cost.toLocaleString("en-IN")}</div></div>
            </div>
            <div className="space-y-2">{res.flags.map((f, i) => <div key={i} className={cx("rounded-lg border px-3 py-2 text-[12.5px]", toneBox[f.level])}><b>{f.title}</b><div className="mt-0.5 text-mute">{f.detail}</div></div>)}{res.flags.length === 0 && <div className={cx("rounded-lg border px-3 py-2 text-[12.5px]", toneBox.good)}><b>No history conflicts</b><div className="text-mute">No repeat, no recently replaced part, no risky batch.</div></div>}</div>
            <div className="rounded-xl border border-line bg-white/[0.03] p-3">
              <div className="mb-2 text-[11px] uppercase tracking-[0.14em] text-mute">Risk outlook after this service (14 days)</div>
              <div className="grid gap-3 sm:grid-cols-2 text-[12.5px]">
                <div><div className="mb-1 text-mute">Before</div>{res.before.map((b) => <div key={b.name} className="flex justify-between"><span>{b.name}</span><span className="num">{Math.round(b.p14 * 100)}%</span></div>)}</div>
                <div><div className="mb-1 text-mute">After (replaced parts reset)</div>{res.outlook.map((b) => <div key={b.name} className="flex justify-between"><span>{b.name}</span><span className="num">{Math.round(b.p14 * 100)}%</span></div>)}</div>
              </div>
            </div>
            <button disabled={busy || (d.kind !== "PM" && !signer)} onClick={commit} className="w-full rounded-xl bg-brand px-5 py-3 text-sm font-semibold text-ink hover:brightness-110 disabled:opacity-40">{busy ? "Saving…" : d.kind !== "PM" && !signer ? "Select a senior sign-off to commit" : "Sign & commit to health card"}</button>
          </div>
        )}
        {done && (
          <div className="glass rise p-8 text-center">
            <div className="mx-auto mb-3 grid h-14 w-14 place-items-center rounded-full bg-mint/15 text-2xl text-mint">✓</div>
            <div className="text-xl font-medium">Committed as {done.eventId}</div>
            <div className="mt-2 text-[13px] text-mute">Cost ₹{done.cost.toLocaleString("en-IN")} · scooter status → <b className="text-white">{done.status.replace("_", " ")}</b>{done.repeatOf && <> · flagged as repeat of <b className="text-red">{done.repeatOf}</b></>}</div>
            <div className="mt-5 flex justify-center gap-3"><Link href={`/scooters/${sid}`} className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-ink">Open updated health card →</Link><button onClick={() => { setDone(null); setRes(null); setNote(""); }} className="rounded-full border border-line px-5 py-2.5 text-sm">Log another</button></div>
          </div>
        )}
      </div>
    </div>
  );
}
