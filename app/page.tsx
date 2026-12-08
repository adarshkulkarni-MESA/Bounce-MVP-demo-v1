import { getFleetModel, getOverviewStats, getBatchTable, getHubStats, inr, lakh } from "@/lib/queries";
import { Card, CardTitle, Kpi, Columns, HBars, Insight, Ring, GateBadge, GradeBadge } from "@/components/ui";
import { HeroScooter, Skyline } from "@/components/Hero";
import { ANCHORS, type Hot } from "@/lib/anchors";
import { SweepLink } from "@/components/Transition";
import { RENT_INR_PER_DAY } from "@/lib/catalog";
import { ROADSIDE_COST_INR } from "@/lib/predict";
import Link from "next/link";

export const dynamic = "force-dynamic";

export default async function Home() {
  const [fm, ov, batches, hubs] = await Promise.all([getFleetModel(), getOverviewStats(), getBatchTable(), getHubStats()]);
  const M = fm.models;
  const n = M.length;
  const gate = (g: string) => M.filter((m) => m.gate === g).length;
  const down = M.filter((m) => ["in_service", "awaiting_parts"].includes(m.s.status)).length;
  const avgHealth = Math.round(M.reduce((a, m) => a + m.health, 0) / n);
  const bbRate = ov.ev.n ? (ov.bb / ov.ev.n) * 100 : 0;
  const repeatRate = ov.ev.corrective ? (ov.ev.repeats / ov.ev.corrective) * 100 : 0;
  const ftfr = 100 - bbRate;
  const pAnySum = M.reduce((a, m) => a + m.pAny, 0);
  const skipped = ov.ev.n ? (ov.ev.skipped / ov.ev.n) * 100 : 0;

  // hero scooter = the highest-risk scooter on the fleet
  const star = [...M].sort((a, b) => a.health - b.health)[0];
  const hot: Hot[] = star.risks.slice(0, 4).map((r) => ({ key: r.code, label: r.name, value: `${Math.round(r.p14 * 100)}% · 14d`, tone: r.p14 >= 0.45 ? "bad" : r.p14 >= 0.25 ? "warn" : "good", x: ANCHORS[r.category][0], y: ANCHORS[r.category][1] }));
  hot.push({ key: "bat", label: "Battery health", value: `${star.s.battery_soh}%`, tone: star.s.battery_soh < 80 ? "warn" : "good", x: ANCHORS.Battery[0] - 30, y: ANCHORS.Battery[1] + 10 });

  const hotBatches = batches.filter((b) => b.mult >= 1.8 && b.live > 0).slice(0, 3);
  const pastBatches = batches.filter((b) => b.mult >= 1.8 && b.live === 0).slice(0, 2);
  const topBatch = hotBatches[0];
  const weekly = ov.weekly.filter((w) => w.events > 25);
  const lemons = M.filter((m) => m.lemon);
  const reworkCostPerEvent = 0.75 * RENT_INR_PER_DAY * 0.7 + 300;
  const worst = [...M].sort((a, b) => a.health - b.health).slice(0, 6);

  return (
    <div>
      {/* HERO */}
      <section className="glass relative mb-6 overflow-hidden px-6 pb-12 pt-10 lg:min-h-[560px] lg:px-12">
        <div className="grid-bg absolute inset-0 opacity-50" />
        <Skyline />
        <div className="relative grid items-center gap-8 lg:grid-cols-[1fr_1fr]">
          <div className="rise">
            <div className="mb-3 inline-flex items-center gap-2 rounded-full border border-brand/30 bg-brand/10 px-3 py-1 text-[11px] uppercase tracking-[0.25em] text-brand"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" />Live · 200 scooters · {hubs.length} hubs · {new Set(hubs.map((h) => h.city)).size} cities</div>
            <h1 className="text-[2.6rem] font-semibold leading-[1.02] tracking-[-0.03em] sm:text-5xl xl:text-[3.7rem]"><span className="grad-text">Every scooter.<br />Every part.</span><br /><span className="text-brand text-glow">Every fix — remembered.</span></h1>
            <p className="mt-5 max-w-xl text-[15px] leading-relaxed text-[#b5c0cf]">One lifetime <b className="text-white">health card</b> per scooter, filled by an <b className="text-white">AI service-log agent</b> straight from the mechanic’s note, so the next breakdown is predicted — not discovered by the rider.</p>
            <div className="mt-6 grid max-w-xl grid-cols-3 gap-3">
              {[{ k: "Fleet health", v: `${avgHealth}`, u: "/100", c: "text-brand" }, { k: "Ready to rent", v: `${gate("READY")}`, u: ` of ${n}`, c: "text-mint" }, { k: "Roadside risk 14d", v: `${Math.round(pAnySum)}`, u: " bikes", c: "text-red" }].map((x) => (
                <div key={x.k} className="rounded-2xl border border-white/10 bg-black/30 px-3.5 py-3 backdrop-blur"><div className="text-[10px] uppercase tracking-[0.16em] text-mute">{x.k}</div><div className={`num mt-1 text-2xl font-semibold ${x.c}`}>{x.v}<span className="text-xs font-normal text-mute">{x.u}</span></div></div>
              ))}
            </div>
            <div className="mt-7 flex flex-wrap gap-3">
              <SweepLink href="/service" label="Service Desk" className="rounded-full bg-brand px-6 py-3 text-sm font-semibold text-ink shadow-[0_10px_40px_-8px_rgba(255,214,10,0.7)] transition hover:-translate-y-0.5 hover:brightness-110">Log a service with the agent →</SweepLink>
              <SweepLink href={`/scooters/${star.s.id}`} label="Health Card" className="rounded-full border border-line px-5 py-2.5 text-sm text-white transition hover:border-brand/50">Open the riskiest scooter ({star.s.id})</SweepLink>
            </div>
          </div>
          <div className="relative pb-6">
            <HeroScooter hot={hot} />
            <div className="mt-2 text-center text-[11px] text-mute">Live hotspots on <b className="text-[#ece6d8]">{star.s.id}</b> · {star.s.reg_no} · {star.s.hub_name} · health <b className="num text-white">{star.health}</b></div>
          </div>
        </div>
      </section>

      {/* KPI STRIP */}
      <section className="mb-6 grid grid-cols-2 gap-4 md:grid-cols-3 xl:grid-cols-6">
        <Kpi label="Fleet health" value={<>{avgHealth}<span className="text-base text-mute">/100</span></>} sub={`${M.filter((m) => m.grade === "A" || m.grade === "B").length} scooters grade A/B`} tone={avgHealth >= 75 ? "good" : "warn"} />
        <Kpi label="Ready to rent" value={`${gate("READY")}`} sub={`${gate("CHECK")} need check · ${gate("HOLD")} on HOLD`} tone="good" delay={60} />
        <Kpi label="In workshop now" value={`${down}`} sub={`${inr(down * RENT_INR_PER_DAY)}/day rent not earning`} tone="warn" delay={120} />
        <Kpi label="Bounce-back rate" value={`${bbRate.toFixed(1)}%`} sub="serviced scooters back with a complaint ≤72h (90d)" tone={bbRate > 6 ? "bad" : "warn"} delay={180} />
        <Kpi label="First-time-fix" value={`${ftfr.toFixed(1)}%`} sub={`repeat-repair share ${repeatRate.toFixed(1)}% of corrective`} tone={ftfr > 93 ? "good" : "warn"} delay={240} />
        <Kpi label="Likely roadside fails 14d" value={`${Math.round(pAnySum)}`} sub={`≈ ${lakh(pAnySum * ROADSIDE_COST_INR)} exposure if no action`} tone="bad" delay={300} />
      </section>

      <section className="mb-6 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardTitle hint="last 26 weeks">Bounce-back trend: services followed by a rider complaint within 72h</CardTitle>
          <Columns data={weekly.map((w) => ({ label: w.wk.slice(5), v: w.events, l: w.bb * 6 }))} height={170} color="rgba(61,224,255,.55)" line="#ffd60a" />
          <div className="mt-2 flex gap-5 text-[11px] text-mute"><span><i className="mr-1.5 inline-block h-2 w-2 rounded-sm bg-cyan/60" />services / week</span><span><i className="mr-1.5 inline-block h-[2px] w-4 bg-brand align-middle" />bounce-backs (×6 for scale)</span></div>
        </Card>
        <Card>
          <CardTitle hint="AI-generated from the data">Agent briefing</CardTitle>
          <div className="space-y-2.5">
            {topBatch && <Insight tone="bad" title={`Batch ${topBatch.batch} (${topBatch.part}) is failing ${topBatch.mult.toFixed(1)}× faster`}>{topBatch.live} scooters carry it today · {topBatch.fails} of {topBatch.n} early units already failed. Recheck at next PM; raise supplier claim ({topBatch.part}).</Insight>}
            <Insight tone="warn" title={`${skipped.toFixed(0)}% of services skipped the test ride`}>Skipped test rides drive a disproportionate share of bounce-backs. Make the ride a release-gate, not a checkbox.</Insight>
            <Insight tone="info" title={`${lemons.length} scooters keep coming back with the same trouble`}>Fixed 3+ times in 90 days, or electronics replaced again and again. Decide: find the real cause, rebuild it or retire it.</Insight>
            {pastBatches[0] && <Insight tone="good" title={`History pays: ${pastBatches[0].batch} was traced`}>Past batch with {pastBatches[0].mult.toFixed(1)}× early failures is now out of the field. Claim potential is under Parts & Suppliers.</Insight>}
          </div>
        </Card>
      </section>

      <section className="mb-6 grid gap-4 lg:grid-cols-3">
        <Card>
          <CardTitle hint="90 days">Where the workshop time goes</CardTitle>
          <HBars rows={ov.cats.slice(0, 7).map((c) => ({ label: c.category, v: c.n, sub: lakh(Number(c.cost)) }))} />
        </Card>
        <Card>
          <CardTitle hint="health · gate">Riskiest scooters right now</CardTitle>
          <div className="space-y-2">
            {worst.map((m) => (
              <Link key={m.s.id} href={`/scooters/${m.s.id}`} className="flex items-center gap-3 rounded-xl border border-line px-3 py-2 transition hover:border-brand/40">
                <Ring value={m.health} size={38} stroke={4} />
                <div className="min-w-0 flex-1"><div className="truncate text-[13px]">{m.s.id} · {m.s.reg_no}</div><div className="truncate text-[11px] text-mute">{m.risks[0].name} {Math.round(m.risks[0].p14 * 100)}% · {m.s.hub_name}</div></div>
                <GateBadge g={m.gate} />
              </Link>
            ))}
          </div>
        </Card>
        <Card>
          <CardTitle hint="what a bounce-back costs">The money in “fix it once”</CardTitle>
          <div className="space-y-3 text-[13px]">
            <Row k="Bounce-backs / 90d" v={`${ov.bb}`} />
            <Row k="Cost per bounce-back (downtime + rework)" v={inr(reworkCostPerEvent)} />
            <Row k="90-day leakage in this 200-bike demo" v={inr(ov.bb * reworkCostPerEvent)} />
            <Row k="Scaled to 15,000 scooters / yr" v={lakh((ov.bb * reworkCostPerEvent * 4 * 15000) / n)} strong />
            <p className="pt-1 text-[11.5px] leading-relaxed text-mute">Illustrative: 0.75 workshop day × ₹{RENT_INR_PER_DAY}/day × 70% contribution + ₹300 rework. See Case & ROI for the full model and assumptions.</p>
          </div>
        </Card>
      </section>

      <section className="mb-2">
        <CardTitle hint="open a city in Fleet Inventory">City & area pulse</CardTitle>
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-4">
          {[...new Set(hubs.map((h) => h.city))].map((c) => {
            const hs = hubs.filter((h) => h.city === c);
            const n2 = hs.reduce((a, h) => a + h.scooters, 0);
            const health = Math.round(hs.reduce((a, h) => a + h.avgHealth * h.scooters, 0) / Math.max(1, n2));
            const down = hs.reduce((a, h) => a + h.down, 0), hold = hs.reduce((a, h) => a + h.hold, 0);
            const ev = hs.reduce((a, h) => a + h.events, 0), bb = hs.reduce((a, h) => a + h.bb, 0);
            return (
              <Link key={c} href={`/fleet?city=${encodeURIComponent(c)}`} className="glass glass-hover block p-4">
                <div className="flex items-start justify-between"><div><div className="text-[15px] font-medium">{c}</div><div className="text-[11px] text-mute">{n2} scooters · {hs.length} hubs</div></div><Ring value={health} size={52} stroke={5} /></div>
                <div className="mt-3 text-[11.5px] text-mute"><b className="text-white">{down}</b> in workshop · <b className="text-white">{hold}</b> on hold · bounce-back <b className="text-white">{ev ? ((bb / ev) * 100).toFixed(1) : "0"}%</b></div>
                <div className="mt-3 flex flex-wrap gap-1">{hs.flatMap((h) => h.areas).slice(0, 8).map((a: string) => <span key={a} className="rounded-full border border-line px-2 py-0.5 text-[10px] text-[#d6d0c2]">{a}</span>)}</div>
              </Link>
            );
          })}
        </div>
      </section>
    </div>
  );
}

function Row({ k, v, strong }: { k: string; v: string; strong?: boolean }) {
  return <div className={`flex items-baseline justify-between gap-3 border-b border-line pb-2 ${strong ? "text-brand" : ""}`}><span className="text-mute">{k}</span><span className={`num ${strong ? "text-xl font-semibold" : "font-medium"}`}>{v}</span></div>;
}
