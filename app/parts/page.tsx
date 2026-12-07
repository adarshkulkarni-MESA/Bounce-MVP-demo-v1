import { getBatchTable, getFleetModel, inr, lakh } from "@/lib/queries";
import { Card, CardTitle, Insight, Kpi, PageHead, Pill } from "@/components/ui";
import { PART_BY_CODE } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function Parts() {
  const [rows, fm] = await Promise.all([getBatchTable(), getFleetModel()]);
  void fm;
  const bad = rows.filter((r) => r.mult >= 1.8);
  const claim = (r: (typeof rows)[number]) => Math.max(0, r.fails - r.lam) * (PART_BY_CODE[r.code]?.cost ?? 0);
  const totalClaim = bad.reduce((a, r) => a + claim(r), 0);
  const live = bad.filter((r) => r.live > 0);
  const bySup = new Map<string, { fails: number; lam: number; n: number }>();
  for (const r of rows) { const e = bySup.get(r.supplier) ?? { fails: 0, lam: 0, n: 0 }; e.fails += r.fails; e.lam += r.lam; e.n += r.n + r.live; bySup.set(r.supplier, e); }
  const sup = [...bySup.entries()].map(([s, e]) => ({ s, idx: (e.fails + 2) / (e.lam + 2), n: e.n })).sort((a, b) => b.idx - a.idx);

  return (
    <div>
      <PageHead eyebrow="Operations · Parts & supplier batches" title="When a batch is bad, history finds it first" sub="Every part carries a batch code on the health card. Early-failure index = observed failures ÷ failures expected from the catalogue life, shrunk toward 1. Above 1.8× is a supplier conversation." right={<a href="/api/export/batches" className="rounded-full border border-lime/40 px-4 py-2 text-[13px] text-lime hover:bg-lime/10">Download supplier claim pack (CSV)</a>} />
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <Kpi label="Batches flagged ≥1.8×" value={bad.length} sub={`${live.length} still in the field`} tone="bad" />
        <Kpi label="Scooters carrying a flagged batch" value={live.reduce((a, r) => a + r.live, 0)} sub="recheck at next PM" tone="warn" delay={60} />
        <Kpi label="Excess failures (flagged batches)" value={Math.round(bad.reduce((a, r) => a + Math.max(0, r.fails - r.lam), 0))} sub="over what catalogue life predicts" delay={120} />
        <Kpi label="Claim potential (parts only)" value={lakh(totalClaim)} sub="in this 200-scooter demo" tone="good" delay={180} />
      </div>
      <Card className="mb-6 p-0">
        <div className="px-5 pt-5"><CardTitle hint="n ≥ 10 retired units or ≥ 20 live">Batch quality league (worst first)</CardTitle></div>
        <div className="overflow-x-auto"><table className="bx"><thead><tr><th>Part</th><th>Batch</th><th>Supplier</th><th>Early-failure index</th><th>Retired</th><th>Failed</th><th>In field now</th><th>Claim potential</th><th /></tr></thead>
          <tbody>{rows.slice(0, 18).map((r) => (
            <tr key={r.code + r.batch}><td>{r.part}<div className="font-mono text-[10.5px] text-mute">{r.code}</div></td><td className="font-mono text-lime">{r.batch}</td><td className="text-[#c5cfdd]">{r.supplier}</td>
              <td><span className={`num text-base font-semibold ${r.mult >= 1.8 ? "text-red" : r.mult >= 1.3 ? "text-amber" : "text-mint"}`}>{r.mult.toFixed(1)}×</span></td>
              <td className="num">{r.n}</td><td className="num">{r.fails}</td><td className="num">{r.live || "—"}</td><td className="num">{claim(r) > 0 && r.mult >= 1.8 ? inr(claim(r)) : "—"}</td>
              <td>{r.mult >= 1.8 && r.live > 0 ? <Pill tone="bad">recheck live units</Pill> : r.mult >= 1.8 ? <Pill tone="warn">claim</Pill> : null}</td></tr>))}</tbody></table></div>
      </Card>
      <div className="grid gap-4 md:grid-cols-2">
        <Card><CardTitle hint="index across all batches">Supplier scorecard</CardTitle>
          <div className="space-y-2.5">{sup.map((s) => <div key={s.s} className="flex items-center justify-between rounded-xl border border-line px-3 py-2.5 text-[13px]"><span>{s.s}<span className="ml-2 text-[11px] text-mute">{s.n} units</span></span><span className={`num font-semibold ${s.idx >= 1.5 ? "text-red" : s.idx >= 1.15 ? "text-amber" : "text-mint"}`}>{s.idx.toFixed(2)}×</span></div>)}</div></Card>
        <Insight tone="info" title="Why this matters at scale">Without batch codes on the record, a bad pad lot looks like “riders are hard on brakes”. With them, it becomes a recall list, a warranty claim and a purchasing lever. Caveat: demo costs and lives are illustrative; real claim value needs Bounce’s supplier warranty terms.</Insight>
      </div>
    </div>
  );
}
