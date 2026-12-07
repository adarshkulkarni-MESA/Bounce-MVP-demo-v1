import { getHubStats, getMechanicStats, inr } from "@/lib/queries";
import { Card, CardTitle, Insight, PageHead, Ring, Bar, Pill } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function Ops() {
  const [hubs, mech] = await Promise.all([getHubStats(), getMechanicStats()]);
  const rows = mech.filter((m: any) => m.events > 0).map((m: any) => ({ ...m, ride: m.events ? (m.tested / m.events) * 100 : 100, bbr: m.events ? (m.bb / m.events) * 100 : 0 }));
  const worstHub = [...hubs].sort((a, b) => b.skipped / Math.max(1, b.events) - a.skipped / Math.max(1, a.events))[0];
  return (
    <div>
      <PageHead eyebrow="Operations · Hubs & mechanics" title="Hub performance and workshop discipline" sub="Where the downtime, skipped test rides and bounce-backs concentrate. Scorecards are coaching signals: small samples, and a hub with junior-heavy benches will look worse until trained." />
      {[...new Set(hubs.map((h) => h.city))].map((c) => (
        <section key={c} className="mb-6">
          <div className="mb-3 flex flex-wrap items-baseline gap-3"><h2 className="text-[15px] font-medium">{c}</h2><span className="text-[12px] text-mute">{hubs.filter((h) => h.city === c).reduce((a, h) => a + h.scooters, 0)} scooters · {hubs.filter((h) => h.city === c).length} hubs</span></div>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3">
            {hubs.filter((h) => h.city === c).map((h) => (
              <Card key={h.id} hover>
                <div className="text-[14px] font-medium">{h.name}</div><div className="text-[11px] text-mute">{h.scooters} scooters · {h.bays} bays</div>
                <div className="mt-2 flex flex-wrap gap-1.5">{h.areas.map((a: string) => <span key={a} className="rounded-full border border-line bg-white/[0.03] px-2 py-0.5 text-[10.5px] text-[#c5cfdd]">{a}</span>)}</div>
                <div className="mt-3 flex items-center gap-3"><Ring value={h.avgHealth} size={56} stroke={5} label="health" />
                  <div className="text-[12px] text-mute"><div><b className="text-white">{h.rented}</b> on rent · <b className="text-white">{h.ready}</b> ready</div><div><b className="text-amber">{h.down}</b> in workshop · <b className="text-red">{h.hold}</b> hold</div></div></div>
                <div className="mt-3 space-y-1 text-[11.5px] text-mute">
                  <div className="flex justify-between"><span>Bounce-back (90d)</span><b className={`num ${h.events && h.bb / h.events > 0.07 ? "text-red" : "text-white"}`}>{h.events ? ((h.bb / h.events) * 100).toFixed(1) : "0"}%</b></div>
                  <div className="flex justify-between"><span>Test ride skipped</span><b className={`num ${h.events && h.skipped / h.events > 0.18 ? "text-red" : "text-white"}`}>{h.events ? ((h.skipped / h.events) * 100).toFixed(0) : "0"}%</b></div>
                  <div className="flex justify-between"><span>Rent not earning / day</span><b className="num text-white">{inr(h.revenueAtRiskPerDay)}</b></div>
                </div>
              </Card>
            ))}
          </div>
        </section>
      ))}
      {worstHub && <div className="mb-6"><Insight tone="warn" title={`${worstHub.name} skips the test ride most often (${((worstHub.skipped / Math.max(1, worstHub.events)) * 100).toFixed(0)}%)`}>Pair juniors with a senior for the first 30 days, make the test ride a required field in the app, and re-check the bounce-back rate in 4 weeks.</Insight></div>}
      <Card className="p-0">
        <div className="px-5 pt-5"><CardTitle hint="last 120 days">Mechanic scorecards</CardTitle></div>
        <div className="overflow-x-auto"><table className="bx"><thead><tr><th>Name</th><th>Role</th><th>Hub</th><th>Jobs</th><th>Test-ride compliance</th><th>Repeat repairs</th><th>Bounce-back</th><th>Avg labour</th><th>Photos / job</th></tr></thead>
          <tbody>{rows.map((m: any) => (
            <tr key={m.id}><td className="font-medium">{m.name}</td><td className="text-[12px] text-mute">{m.role}</td><td>{m.hub_name.replace(" Hub", "")}</td><td className="num">{m.events}</td>
              <td className="w-48"><div className="flex items-center gap-2"><Bar value={m.ride} color={m.ride < 85 ? "#ff4d5e" : "#34f5a0"} /><span className="num w-10 text-right text-[12px]">{m.ride.toFixed(0)}%</span></div></td>
              <td className="num">{m.repeats}</td><td><span className={`num ${m.bbr > 8 ? "text-red" : ""}`}>{m.bbr.toFixed(1)}%</span>{m.bbr > 8 && m.events >= 20 && <span className="ml-2"><Pill tone="bad">coach</Pill></span>}</td>
              <td className="num">{m.avg_labor} min</td><td className="num">{(m.photos / Math.max(1, m.events)).toFixed(1)}</td></tr>))}</tbody></table></div>
      </Card>
    </div>
  );
}
