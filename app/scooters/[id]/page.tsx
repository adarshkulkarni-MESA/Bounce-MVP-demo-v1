import { notFound } from "next/navigation";
import Link from "next/link";
import { getFleetModel, getScooterDetail } from "@/lib/queries";
import { Card, CardTitle, GateBadge, GradeBadge, Ring, StatusBadge, fmtDate, ago, Insight } from "@/components/ui";
import { HealthTabs, type LedgerRow } from "@/components/HealthTabs";
import { HeroScooter } from "@/components/Hero";
import { ANCHORS, type Hot } from "@/lib/anchors";
import { PrintButton } from "@/components/PrintButton";
import { PART_BY_CODE } from "@/lib/catalog";

export const dynamic = "force-dynamic";

function Passport({ id }: { id: string }) {
  let h = 2166136261; for (const c of id) h = Math.imul(h ^ c.charCodeAt(0), 16777619);
  const cells: boolean[] = []; let s = h >>> 0;
  for (let i = 0; i < 21 * 21; i++) { s = (Math.imul(s, 1664525) + 1013904223) >>> 0; cells.push((s >>> 16) % 100 < 48); }
  const finder = (x: number, y: number) => (x < 7 && y < 7) || (x > 13 && y < 7) || (x < 7 && y > 13);
  return (
    <svg viewBox="0 0 21 21" className="h-24 w-24 rounded-lg bg-white p-1.5" shapeRendering="crispEdges" aria-label="Passport code (illustrative)">
      {cells.map((on, i) => { const x = i % 21, y = Math.floor(i / 21); const f = finder(x, y); const edge = f && (x % 14 === 0 || x % 14 === 6 || y % 14 === 0 || y % 14 === 6 || ((x % 14 >= 2 && x % 14 <= 4) && (y % 14 >= 2 && y % 14 <= 4))); return (f ? edge : on) ? <rect key={i} x={x} y={y} width={1} height={1} fill="#0a0908" /> : null; })}
    </svg>
  );
}

export default async function ScooterCard({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const fm = await getFleetModel();
  const m = fm.byId.get(id);
  if (!m) notFound();
  const d = await getScooterDetail(id);
  const s = m.s;
  const hot: Hot[] = m.risks.slice(0, 5).map((r) => ({ key: r.code, label: r.name, value: `${Math.round(r.p14 * 100)}%`, tone: r.p14 >= 0.45 ? "bad" : r.p14 >= 0.25 ? "warn" : "good", x: ANCHORS[r.category][0], y: ANCHORS[r.category][1] }));
  const cur = new Map<string, any>();
  for (const p of d.parts) { if (!cur.has(p.part_code)) cur.set(p.part_code, p); }
  const swaps = new Map<string, number>();
  const lim = fm.now.getTime() - 120 * 86400000;
  for (const p of d.parts) if ((p.reason === "failure" || p.reason === "repeat-fix") && new Date(p.replaced_at).getTime() >= lim) swaps.set(p.part_code, (swaps.get(p.part_code) ?? 0) + 1);
  const ledger: LedgerRow[] = m.risks.map((r) => { const c = cur.get(r.code); return { code: r.code, name: r.name, batch: r.batch, installedKm: c?.odometer_km ?? 0, kmOnPart: r.kmOnPart, lifeKm: r.lifeKm, p14: r.p14, swaps: swaps.get(r.code) ?? 0 }; });
  const iso = (x: any) => (x instanceof Date ? x.toISOString() : String(x));
  const events = d.events.map((e: any) => ({ ...e, performed_at: iso(e.performed_at) }));
  const parts = d.parts.map((p: any) => ({ ...p, replaced_at: iso(p.replaced_at) }));
  const complaints = d.complaints.map((c: any) => ({ ...c, reported_at: iso(c.reported_at), hours_after_service: c.hours_after_service == null ? null : Number(c.hours_after_service) }));
  const totalCost = events.reduce((a: number, e: any) => a + e.cost_inr, 0);
  const lastEv = events.find((e: any) => e.kind !== "Commissioning");
  void PART_BY_CODE;

  return (
    <div>
      <div className="no-print mb-4 text-[12px] text-mute"><Link href="/fleet" className="hover:text-brand">← Fleet inventory</Link></div>
      <section className="glass relative mb-6 overflow-hidden p-6 lg:p-8">
        <div className="grid-bg absolute inset-0 opacity-40" />
        <div className="relative grid items-center gap-6 lg:grid-cols-[1fr_1.05fr]">
          <div>
            <div className="flex flex-wrap items-center gap-2"><StatusBadge s={s.status} /><GateBadge g={m.gate} /><GradeBadge g={m.grade} score={m.health} />{m.lemon && <span className="rounded-full border border-amber/40 bg-amber/10 px-2.5 py-0.5 text-[11px] text-amber">repeat trouble</span>}</div>
            <h1 className="mt-3 text-4xl font-semibold tracking-tight">{s.id} <span className="text-mute">·</span> {s.reg_no}</h1>
            <div className="mt-1 text-sm text-mute">{s.model} · VIN {s.vin} · commissioned {fmtDate(s.commissioned_on)} ({m.ageDays} days)</div>
            <div className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 text-[13px] sm:grid-cols-3">
              <Fact k="City · Area" v={`${s.city} · ${s.area}`} /><Fact k="Hub" v={s.hub_name} /><Fact k="Rider" v={s.rider_name ? `${s.rider_name} · ${s.platform}` : "unassigned"} /><Fact k="Km run" v={`${s.odometer_km.toLocaleString("en-IN")} km`} />
              <Fact k="Battery health" v={`${s.battery_soh}% · ${s.battery_cycles} cycles`} /><Fact k="Last service" v={s.last_service_at ? ago(s.last_service_at, fm.now) : "—"} /><Fact k="Lifetime service spend" v={`₹${totalCost.toLocaleString("en-IN")}`} />
            </div>
            <div className="mt-6 flex flex-wrap items-center gap-3">
              <div className="flex items-center gap-4 rounded-2xl border border-line bg-white/[0.03] p-3"><Ring value={m.health} size={84} label="health" /><div className="text-[12px] leading-relaxed text-mute">{m.gateWhy.length ? m.gateWhy.map((w, i) => <div key={i}>• {w}</div>) : <div>All release checks pass.</div>}</div></div>
              <Passport id={s.id} />
            </div>
            <div className="no-print mt-5 flex flex-wrap gap-3">
              <Link href={`/service?scooter=${s.id}`} className="rounded-full bg-brand px-5 py-2.5 text-sm font-semibold text-ink hover:brightness-110">Log service for this scooter →</Link>
              <PrintButton label="Print health card" />
            </div>
          </div>
          <div><HeroScooter hot={hot} /></div>
        </div>
      </section>

      <div className="mb-6 grid gap-4 md:grid-cols-3">
        <Insight tone={m.gate === "READY" ? "good" : m.gate === "CHECK" ? "warn" : "bad"} title={`Dispatch gate: ${m.gate}`}>{m.gateWhy[0] ?? "No open release conditions."}</Insight>
        <Insight tone={m.repeats30 ? "bad" : "info"} title={`${m.repeats30} repeat repairs (30d) · ${m.repeats90} (90d)`}>{lastEv ? `Last job: ${lastEv.category} – ${lastEv.action}.` : "No jobs yet."}</Insight>
        <Insight tone="info" title={`Expected failures next 14 days: ${m.expectedFailures.toFixed(2)}`}>Top driver: {m.risks[0].name} ({Math.round(m.risks[0].p14 * 100)}%). Pre-load {m.risks.filter((r) => r.p14 >= 0.25).map((r) => r.code).join(", ") || "nothing"} for the next visit.</Insight>
      </div>

      <Card><CardTitle hint="since commissioning — the full life of this scooter">Health card</CardTitle>
        <HealthTabs events={events} parts={parts} complaints={complaints} risks={m.risks} ledger={ledger} />
      </Card>
    </div>
  );
}

function Fact({ k, v }: { k: string; v: string }) { return <div><div className="text-[10.5px] uppercase tracking-[0.14em] text-mute">{k}</div><div className="mt-0.5">{v}</div></div>; }
