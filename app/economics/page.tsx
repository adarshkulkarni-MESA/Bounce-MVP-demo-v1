import Link from "next/link";
import { getVehiclePnL, lakh, inr, PNL_DAYS, PNL_UTIL, PNL_CONTRIB } from "@/lib/queries";
import { RENT_INR_PER_DAY } from "@/lib/catalog";
import { PageHead, Card, CardTitle, Kpi, Insight, Pill, Bar } from "@/components/ui";

export const dynamic = "force-dynamic";

type Agg = { key: string; sub: string; n: number; revenue: number; lost: number; cost: number; contrib: number };
const group = (rows: Awaited<ReturnType<typeof getVehiclePnL>>, f: (r: Awaited<ReturnType<typeof getVehiclePnL>>[number]) => [string, string]): Agg[] => {
  const m = new Map<string, Agg>();
  for (const r of rows) {
    const [key, sub] = f(r);
    const a = m.get(key) ?? { key, sub, n: 0, revenue: 0, lost: 0, cost: 0, contrib: 0 };
    a.n++; a.revenue += r.revenue; a.lost += r.lostRent; a.cost += r.serviceCost; a.contrib += r.contribution; m.set(key, a);
  }
  return [...m.values()];
};

export default async function Economics() {
  const rows = await getVehiclePnL();
  const tot = rows.reduce((a, r) => ({ rev: a.rev + r.revenue, lost: a.lost + r.lostRent, cost: a.cost + r.serviceCost, con: a.con + r.contribution }), { rev: 0, lost: 0, cost: 0, con: 0 });
  const cities = group(rows, (r) => [r.city, `${r.city}`]);
  const models = group(rows, (r) => [r.model, r.model]).sort((a, b) => a.key.localeCompare(b.key));
  const hubs = group(rows, (r) => [r.hub, r.city]).sort((a, b) => a.sub.localeCompare(b.sub));
  const worst = [...rows].sort((a, b) => a.contribution - b.contribution).slice(0, 12);
  const perDay = (a: Agg) => a.contrib / a.n / PNL_DAYS;
  const maxPd = Math.max(...cities.map(perDay), ...hubs.map(perDay), ...models.map(perDay));
  return (
    <div>
      <PageHead eyebrow="Leadership · Vehicle P&L" title="What each scooter actually earns after it is serviced" sub={`Modelled for the last ${PNL_DAYS} days: ₹${RENT_INR_PER_DAY}/day rent × ${PNL_UTIL * 100}% utilisation × ${PNL_CONTRIB * 100}% margin before service, minus service spend from the ledger, minus the rent lost while a scooter sits in the workshop. Revenue and downtime are assumptions; service cost comes from the health-card ledger.`}
        right={<a href="/api/export/pnl" className="no-print rounded-full border border-brand/40 px-4 py-2 text-[13px] text-brand hover:bg-brand/10">Export per-scooter CSV</a>} />
      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-4">
        <Kpi label="Modelled revenue" value={lakh(tot.rev)} sub={`${rows.length} scooters · ${PNL_DAYS} days`} />
        <Kpi label="Service spend" value={lakh(tot.cost)} sub={`${((tot.cost / tot.rev) * 100).toFixed(1)}% of revenue`} tone="warn" delay={0.05} />
        <Kpi label="Rent lost to downtime" value={lakh(tot.lost)} sub="workshop days × rent × utilisation" tone="bad" delay={0.1} />
        <Kpi label="Contribution after service" value={lakh(tot.con)} sub={`${inr(tot.con / rows.length / PNL_DAYS)} per scooter per day`} tone="good" delay={0.15} />
      </div>
      <div className="mb-6"><Insight tone="info" title="Why this belongs next to the health card">Per-vehicle profit is the number leadership uses to decide repair, refurbish or retire. It only works if service cost and downtime are captured per scooter, which is exactly what the service-log agent records. Treat the rupee values as illustrative until replaced with Bounce’s billing and workshop-timestamp data.</Insight></div>

      <Card className="mb-6 p-0"><div className="px-5 pt-5"><CardTitle hint="same rent assumed for all models: only service cost and downtime differ">By model (top speed)</CardTitle></div>
        <div className="overflow-x-auto"><table className="bx"><thead><tr><th>Model</th><th>Scooters</th><th>Service spend / scooter</th><th>Rent lost / scooter</th><th>Contribution / scooter / day</th></tr></thead>
          <tbody>{models.map((c) => <tr key={c.key}><td className="font-medium">{c.key}</td><td className="num">{c.n}</td><td className="num">{inr(c.cost / c.n)}</td><td className="num">{inr(c.lost / c.n)}</td><td className="w-56"><div className="flex items-center gap-2"><Bar value={perDay(c)} max={maxPd} color="#ff8f3a" /><span className="num w-14 text-right text-[12px]">{inr(perDay(c))}</span></div></td></tr>)}</tbody></table></div></Card>

      <div className="mb-6 grid gap-4 lg:grid-cols-2">
        <Card className="p-0"><div className="px-5 pt-5"><CardTitle hint="contribution / scooter / day">By city</CardTitle></div>
          <table className="bx"><thead><tr><th>City</th><th>Scooters</th><th>Service spend</th><th>Rent lost</th><th>Contribution / day</th></tr></thead>
            <tbody>{cities.map((c) => <tr key={c.key}><td className="font-medium">{c.key}</td><td className="num">{c.n}</td><td className="num">{lakh(c.cost)}</td><td className="num">{lakh(c.lost)}</td><td className="w-44"><div className="flex items-center gap-2"><Bar value={perDay(c)} max={maxPd} /><span className="num w-14 text-right text-[12px]">{inr(perDay(c))}</span></div></td></tr>)}</tbody></table></Card>
        <Card className="p-0"><div className="px-5 pt-5"><CardTitle hint="contribution / scooter / day">By hub</CardTitle></div>
          <table className="bx"><thead><tr><th>Hub</th><th>City</th><th>Scooters</th><th>Service spend</th><th>Contribution / day</th></tr></thead>
            <tbody>{hubs.map((c) => <tr key={c.key}><td className="font-medium">{c.key.replace(" Hub", "")}</td><td className="text-[12px] text-mute">{c.sub}</td><td className="num">{c.n}</td><td className="num">{lakh(c.cost)}</td><td className="w-44"><div className="flex items-center gap-2"><Bar value={perDay(c)} max={maxPd} color="#34f5a0" /><span className="num w-14 text-right text-[12px]">{inr(perDay(c))}</span></div></td></tr>)}</tbody></table></Card>
      </div>

      <Card className="p-0"><div className="px-5 pt-5"><CardTitle hint="lowest contribution after service">Scooters to review: repair, refurbish or retire</CardTitle></div>
        <div className="overflow-x-auto"><table className="bx"><thead><tr><th>Scooter</th><th>City · Area</th><th>Jobs (90d)</th><th>Repeats</th><th>Downtime days</th><th>Service spend</th><th>Contribution</th><th></th></tr></thead>
          <tbody>{worst.map((r) => <tr key={r.id}><td><Link href={`/scooters/${r.id}`} className="font-medium hover:text-brand">{r.id}</Link><div className="text-[11px] text-mute">{r.reg}</div></td><td>{r.city}<div className="text-[11px] text-mute">{r.area}</div></td><td className="num">{r.jobs}</td><td className="num">{r.repeats}</td><td className="num">{r.downDays.toFixed(1)}</td><td className="num">{inr(r.serviceCost)}</td><td className={`num ${r.contribution < 0 ? "text-red" : ""}`}>{inr(r.contribution)}</td><td>{r.lemon && <Pill tone="warn">repeat trouble</Pill>}</td></tr>)}</tbody></table></div>
      </Card>
    </div>
  );
}
