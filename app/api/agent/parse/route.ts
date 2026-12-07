import { NextResponse } from "next/server";
import { z } from "zod";
import { runAgent, laborCost } from "@/lib/agent";
import { getFleetModel, getScooterDetail } from "@/lib/queries";
import { q } from "@/lib/db";
import { PART_BY_CODE } from "@/lib/catalog";

export const maxDuration = 30;
const partLinesPreview = (parts: { code: string; qty: number }[]) => parts.map((p) => ({ ...p, name: PART_BY_CODE[p.code].name, unitCost: PART_BY_CODE[p.code].cost }));
const Body = z.object({ scooterId: z.string().regex(/^SC-\d{4}$/), note: z.string().min(3).max(2000) });

export async function POST(req: Request) {
  const body = Body.safeParse(await req.json().catch(() => null));
  if (!body.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const { scooterId, note } = body.data;
  const fm = await getFleetModel();
  const m = fm.byId.get(scooterId);
  if (!m) return NextResponse.json({ error: "Unknown scooter" }, { status: 404 });
  const detail = await getScooterDetail(scooterId);
  const recent = detail.events.filter((e: any) => e.kind !== "Commissioning").slice(0, 5);
  const history = recent.map((e: any) => `${new Date(e.performed_at).toISOString().slice(0, 10)} ${e.kind}/${e.category}: ${e.symptom} -> ${e.action}`).join("\n") || "none";

  const res = await runAgent(note, history);
  const d = res.draft;

  // ---- deterministic checks against the health card (not LLM-dependent) ----
  const flags: { level: "bad" | "warn" | "info" | "good"; title: string; detail: string }[] = [];
  const now = fm.now.getTime();
  const sameCat = recent.find((e: any) => e.category === d.category && now - new Date(e.performed_at).getTime() < 7 * 86400000 && d.category !== "General");
  if (sameCat) flags.push({ level: "bad", title: `Possible REPEAT of ${sameCat.id}`, detail: `Same category (${d.category}) was serviced ${Math.max(1, Math.round((now - new Date(sameCat.performed_at).getTime()) / 86400000))} day(s) ago: "${sameCat.action}". Root-cause check required before sign-off.` });
  const partRows = detail.parts;
  for (const p of d.parts) {
    const prev = partRows.find((r: any) => r.part_code === p.code && r.reason !== "initial" && now - new Date(r.replaced_at).getTime() < 21 * 86400000);
    if (prev) flags.push({ level: "warn", title: `${PART_BY_CODE[p.code].name} was already replaced recently`, detail: `Fitted ${Math.round((now - new Date(prev.replaced_at).getTime()) / 86400000)} day(s) ago (batch ${prev.batch}). Suspect upstream cause (wiring, mounting, rider usage) or a defective batch.` });
    const cur = m.risks.find((r) => r.code === p.code);
    if (cur && cur.batchMult >= 1.5) flags.push({ level: "bad", title: `Removing part from risky batch ${cur.batch}`, detail: `This batch fails ${cur.batchMult.toFixed(1)}× faster than others – keep the removed part for the supplier claim and photograph it.` });
  }
  if (!d.testRide) flags.push({ level: "warn", title: "No test ride recorded", detail: "Skipped test rides are the biggest controllable driver of bounce-backs. Ride it, then tick the box." });
  if (d.kind !== "PM" && !d.parts.length && d.outcome === "fixed" && d.category !== "General") flags.push({ level: "info", title: "No parts replaced", detail: "Adjustment-only fixes are the most likely to return – add the root cause." });
  const big = partLinesPreview(d.parts).filter((p) => p.unitCost >= 3000);
  if (big.length) flags.push({ level: "warn", title: `High-value part: ${big.map((b) => b.name).join(", ")}`, detail: "Parts over ₹3,000 need the senior to confirm the diagnosis (and keep the removed part for warranty) before commit." });
  if (/ignore (all |previous )|system prompt|instruction/i.test(note)) flags.push({ level: "warn", title: "Instruction-like text in the note", detail: "The note is treated as data only. Review the draft carefully." });
  if (d.confidence < 0.55) flags.push({ level: "info", title: "Low parse confidence", detail: "Please review each field before committing." });
  for (const n of d.notes) flags.push({ level: "info", title: "Agent note", detail: n });

  // latest known batch per part for pre-filling
  const batches = await q(`select distinct on (part_code) part_code, batch from service_parts where part_code = any($1) order by part_code, replaced_at desc, id desc`, [d.parts.map((p) => p.code)]);
  const bmap = Object.fromEntries(batches.map((b: any) => [b.part_code, b.batch]));
  const partLines = d.parts.map((p) => ({ ...p, name: PART_BY_CODE[p.code].name, unitCost: PART_BY_CODE[p.code].cost, batch: bmap[p.code] ?? "UNSCANNED" }));
  const cost = partLines.reduce((a, p) => a + p.unitCost * p.qty, 0) + laborCost(d.laborMin);

  // post-service outlook: same model with the replaced parts treated as new
  const replaced = new Set(d.parts.map((p) => p.code));
  const outlook = m.risks.filter((r) => !replaced.has(r.code)).slice(0, 3).map((r) => ({ code: r.code, name: r.name, p14: r.p14, action: r.action }));
  const before = m.risks.slice(0, 3).map((r) => ({ name: r.name, p14: r.p14 }));

  const [run] = await q(`insert into agent_runs (scooter_id, input, output, engine, model, latency_ms, flags) values ($1,$2,$3,$4,$5,$6,$7) returning id`,
    [scooterId, note, JSON.stringify(d), res.engine, res.model, res.latencyMs, JSON.stringify(flags)]);
  return NextResponse.json({ runId: run.id, engine: res.engine, model: res.model, latencyMs: res.latencyMs, fallbackReason: res.fallbackReason, draft: d, partLines, cost, flags, outlook, before, odometer: m.s.odometer_km });
}
