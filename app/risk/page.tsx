import Link from "next/link";
import { getFleetModel, getHubs, lakh } from "@/lib/queries";
import { Card, CardTitle, GateBadge, Insight, Kpi, PageHead, Ring, cx } from "@/components/ui";
import { CATEGORIES, PART_BY_CODE } from "@/lib/catalog";
import { ROADSIDE_COST_INR } from "@/lib/predict";

export const dynamic = "force-dynamic";

export default async function Risk() {
  const [fm, hubs] = await Promise.all([getFleetModel(), getHubs()]);
  const M = fm.models;
  const exp = M.reduce((a, m) => a + m.pAny, 0);
  const high = M.filter((m) => m.risks[0].p14 >= 0.45);
  const lemons = M.filter((m) => m.lemon);
  // hub × category expected failures
  const heat = hubs.map((h) => ({ hub: h, cells: CATEGORIES.map((c) => M.filter((m) => m.s.hub_id === h.id).reduce((a, m) => a + m.risks.filter((r) => r.category === c).reduce((x, r) => x + r.p14, 0), 0)) }));
  const maxCell = Math.max(...heat.flatMap((h) => h.cells));
  // pre-load list: scooters with p14 >= 0.25 per hub × part
  const pre = new Map<string, Map<string, number>>();
  for (const m of M) for (const r of m.risks) if (r.p14 >= 0.25) { const hm = pre.get(m.s.hub_id) ?? new Map(); hm.set(r.code, (hm.get(r.code) ?? 0) + 1); pre.set(m.s.hub_id, hm); }
  const watch = [...M].sort((a, b) => b.risks[0].p14 - a.risks[0].p14).slice(0, 14);

  return (
    <div>
      <PageHead eyebrow="Reliability · Risk Radar" title="Know the failure before the rider does" sub="Per-component Weibull hazard, scaled by supplier-batch quality and recent rider signals. Every number below has a reason on the scooter’s health card." />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Likely roadside failures · 14d" value={Math.round(exp)} sub={`≈ ${lakh(exp * ROADSIDE_COST_INR)} if nothing is done`} tone="bad" />
        <Kpi label="Scooters with a ≥45% risk part" value={high.length} sub="fix at next hub visit" tone="warn" delay={60} />
        <Kpi label="Repeat-trouble scooters" value={lemons.length} sub="Fixed 3+ times in 90 days, or electronics replaced again and again" tone="warn" delay={120} />
        <Kpi label="On HOLD (do not dispatch)" value={M.filter((m) => m.gate === "HOLD").length} sub="safety-critical risk, repeats or battery health below 75%" tone="bad" delay={180} />
      </div>

      <div className="mb-6 grid gap-4 lg:grid-cols-5">
        <Card className="lg:col-span-3">
          <CardTitle hint="expected failures next 14 days">Hub × category heat map</CardTitle>
          <div className="overflow-x-auto"><table className="w-full text-[12px]"><thead><tr><th className="p-2 text-left font-normal text-mute" />{CATEGORIES.map((c) => <th key={c} className="p-2 text-center font-normal text-mute">{c.replace("Motor & Controller", "Motor/Ctrl")}</th>)}</tr></thead>
            <tbody>{heat.map((h) => <tr key={h.hub.id}><td className="whitespace-nowrap p-2 text-[#ece6d8]">{h.hub.name.replace(" Hub", "")}</td>{h.cells.map((v, i) => <td key={i} className="p-1"><div className="num grid h-10 place-items-center rounded-lg" style={{ background: `rgba(255,77,94,${0.06 + (v / maxCell) * 0.7})` }}>{v.toFixed(1)}</div></td>)}</tr>)}</tbody></table></div>
        </Card>
        <Card className="lg:col-span-2">
          <CardTitle hint="scooters at ≥25% risk">Parts to pre-load, by hub</CardTitle>
          <div className="space-y-3 text-[12.5px]">
            {hubs.map((h) => { const m = pre.get(h.id); const top = m ? [...m.entries()].sort((a, b) => b[1] - a[1]).slice(0, 4) : []; return <div key={h.id}><div className="mb-1 text-[#ece6d8]">{h.name}</div><div className="flex flex-wrap gap-1.5">{top.length ? top.map(([c, n]) => <span key={c} className="rounded-md border border-line bg-white/[0.03] px-2 py-1">{PART_BY_CODE[c].name} <b className="num text-brand">×{n}</b></span>) : <span className="text-mute">nothing urgent</span>}</div></div>; })}
          </div>
        </Card>
      </div>

      <Card className="mb-6">
        <CardTitle hint="top 14 by failure probability">Watchlist</CardTitle>
        <div className="overflow-x-auto"><table className="bx"><thead><tr><th>Scooter</th><th>Hub</th><th>Component at risk</th><th>P(fail, 14d)</th><th>Why</th><th>Action</th><th>Gate</th></tr></thead>
          <tbody>{watch.map((m) => { const r = m.risks[0]; return <tr key={m.s.id}>
            <td><Link href={`/scooters/${m.s.id}`} className="font-medium hover:text-brand">{m.s.id}</Link><div className="text-[11px] text-mute">{m.s.reg_no}</div></td><td>{m.s.hub_name.replace(" Hub", "")}</td>
            <td>{r.name}<div className="font-mono text-[10.5px] text-brand">{r.batch}</div></td>
            <td><div className="flex items-center gap-2"><Ring value={r.p14 * 100} size={34} stroke={4} color={r.p14 >= 0.45 ? "#ff4d5e" : "#ff8f3a"} /></div></td>
            <td className="max-w-xs text-[11.5px] text-mute">{r.why.slice(0, 2).join(" · ")}</td><td className="max-w-[220px] text-[12px]">{r.action}</td><td><GateBadge g={m.gate} /></td></tr>; })}</tbody></table></div>
      </Card>

      <div className="grid gap-4 md:grid-cols-3">
        <Insight tone="warn" title="How to read the probabilities">A 40% means: out of 10 scooters in exactly this state, ~4 will need that part within 14 days. It prioritises the queue; it is not a promise about one bike.</Insight>
        <Insight tone="info" title="Model status: baseline v0">Transparent hazard model, not yet validated on real Bounce logs. Plan: 8 weeks of live capture → back-test on held-out weeks → switch on only if precision at the top decile beats the PM-schedule baseline.</Insight>
        <Insight tone={lemons.length ? "bad" : "good"} title={`${lemons.length} repeat-trouble scooters: decide, don’t keep repairing`}>{lemons.slice(0, 6).map((m) => <Link key={m.s.id} href={`/scooters/${m.s.id}`} className={cx("mr-2 text-brand hover:underline")}>{m.s.id}</Link>)}Root-cause, refurbish (new controller + harness) or retire. Cost-to-date is on each card.</Insight>
      </div>
    </div>
  );
}
