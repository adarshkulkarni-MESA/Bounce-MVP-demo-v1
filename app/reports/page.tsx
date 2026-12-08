import Link from "next/link";
import { getFleetModel, getOverviewStats, getBatchTable, lakh } from "@/lib/queries";
import { PageHead, Card } from "@/components/ui";
import { ReportActions } from "@/components/ReportActions";

export const dynamic = "force-dynamic";

const EXPORTS = [
  ["fleet", "Fleet health snapshot", "200 scooters: status, health, grade, dispatch gate, top risk, repeat-trouble flag.", "Leadership · Ops"],
  ["service", "Service ledger (90 days)", "Every job: symptom → diagnosis → action, parts + batches, mechanic, sign-off, test ride.", "Ops · Finance"],
  ["batches", "Supplier claim pack", "Batch early-failure index, excess failures, claim potential per batch.", "Procurement"],
  ["risk", "Risk watchlist", "Components with ≥20% failure probability in 14 days, with reasons and actions.", "Reliability"],
  ["mechanics", "Mechanic scorecards", "Jobs, test-ride compliance, repeats, bounce-backs (coaching use).", "Hub managers"],
  ["hubs", "Hub performance", "Availability, workshop load, bounce-backs, service cost by hub.", "Leadership"],
  ["pnl", "Vehicle P&L (modelled, 90d)", "Per-scooter revenue, service cost, rent lost to downtime and contribution; city and hub in the same file.", "Finance · Leadership"],
  ["complaints", "Rider voice", "Rider complaints, linked to the service job that preceded them.", "CX · Reliability"],
];

export default async function Reports() {
  const [fm, ov, batches] = await Promise.all([getFleetModel(), getOverviewStats(), getBatchTable()]);
  const M = fm.models;
  const avg = Math.round(M.reduce((a, m) => a + m.health, 0) / M.length);
  const bb = ov.ev.n ? ((ov.bb / ov.ev.n) * 100).toFixed(1) : "0";
  const bad = batches.filter((b) => b.mult >= 1.8 && b.live > 0)[0];
  const summary = [
    `Bounce HealthOS – leadership summary (demo data, ${fm.now.toDateString()})`,
    `• Fleet: ${M.length} scooters across 9 hubs in 4 cities, average health ${avg}/100; ${M.filter((m) => m.gate === "READY").length} ready, ${M.filter((m) => m.gate === "CHECK").length} need a check, ${M.filter((m) => m.gate === "HOLD").length} on hold.`,
    `• Quality: bounce-back rate (serviced scooters back with a complaint ≤72h) ${bb}% over 90 days; first-time-fix ${(100 - Number(bb)).toFixed(1)}%.`,
    bad ? `• Alert: supplier batch ${bad.batch} (${bad.part}) fails ${bad.mult.toFixed(1)}× faster than others; ${bad.live} scooters carry it.` : `• No live supplier-batch alerts.`,
    `• Lifetime service spend in the demo fleet: ${lakh(ov.lifetimeCost)}.`,
    `Attachments: fleet health, service ledger, supplier claim pack (CSV exports from the Reports tab).`,
  ].join("\n");
  return (
    <div>
      <PageHead eyebrow="Leadership · Reports & exports" title="Everything exportable, one click to leadership" sub="CSV for analysts, a printable brief for the leadership deck, and a ready-to-send summary. Automatic email delivery needs an SMTP / Slack integration (v2); today it is download-and-send." />
      <div className="mb-6 grid gap-4 md:grid-cols-2 xl:grid-cols-3">
        {EXPORTS.map(([k, t, d, who]) => (
          <Card key={k} hover className="flex flex-col"><div className="text-[11px] uppercase tracking-[0.18em] text-brand/80">{who}</div><div className="mt-1.5 text-[16px] font-medium">{t}</div><p className="mt-1.5 flex-1 text-[12.5px] leading-relaxed text-mute">{d}</p>
            <a href={`/api/export/${k}`} className="mt-4 inline-flex w-fit items-center gap-2 rounded-full border border-brand/40 px-4 py-2 text-[13px] text-brand hover:bg-brand/10">↓ Download CSV</a></Card>
        ))}
        <Card hover className="flex flex-col border-brand/30"><div className="text-[11px] uppercase tracking-[0.18em] text-brand/80">Leadership</div><div className="mt-1.5 text-[16px] font-medium">Leadership brief (print / PDF)</div><p className="mt-1.5 flex-1 text-[12.5px] leading-relaxed text-mute">One-page brief with KPIs, alerts and decisions needed. Use the browser’s “Save as PDF”.</p>
          <Link href="/reports/brief" className="mt-4 inline-flex w-fit rounded-full bg-brand px-4 py-2 text-[13px] font-semibold text-ink">Open brief →</Link></Card>
      </div>
      <ReportActions summary={summary} />
    </div>
  );
}
