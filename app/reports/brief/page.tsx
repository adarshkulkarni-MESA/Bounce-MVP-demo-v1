import { getFleetModel, getOverviewStats, getBatchTable, getHubStats, lakh, inr } from "@/lib/queries";
import { PrintButton } from "@/components/PrintButton";
import { RENT_INR_PER_DAY } from "@/lib/catalog";

export const dynamic = "force-dynamic";

export default async function Brief() {
  const [fm, ov, batches, hubs] = await Promise.all([getFleetModel(), getOverviewStats(), getBatchTable(), getHubStats()]);
  const M = fm.models; const n = M.length;
  const bb = ov.ev.n ? (ov.bb / ov.ev.n) * 100 : 0;
  const down = M.filter((m) => ["in_service", "awaiting_parts"].includes(m.s.status)).length;
  const live = batches.filter((b) => b.mult >= 1.8 && b.live > 0);
  const lemons = M.filter((m) => m.lemon);
  const T = "text-[#111]";
  return (
    <div className={`mx-auto max-w-3xl rounded-2xl bg-white p-10 ${T}`} style={{ color: "#111" }}>
      <div className="no-print mb-6 flex justify-end"><PrintButton /></div>
      <div className="text-[11px] uppercase tracking-[0.3em] text-[#5a7a00]">Bounce HealthOS · demo concept · synthetic data</div>
      <h1 className="mt-2 text-3xl font-semibold">Fleet health — leadership brief</h1>
      <p className="mt-1 text-sm text-[#555]">{fm.now.toLocaleDateString("en-IN", { dateStyle: "long" })} · {n} scooters · 9 hubs · 4 cities</p>
      <div className="mt-6 grid grid-cols-3 gap-3 text-center">
        {[["Avg health", `${Math.round(M.reduce((a, m) => a + m.health, 0) / n)}/100`], ["Ready to rent", `${M.filter((m) => m.gate === "READY").length}`], ["On HOLD", `${M.filter((m) => m.gate === "HOLD").length}`], ["Bounce-back (90d)", `${bb.toFixed(1)}%`], ["In workshop", `${down}`], ["Rent idle / day", inr(down * RENT_INR_PER_DAY)]].map(([k, v]) => <div key={k} className="rounded-lg border border-[#ddd] p-3"><div className="text-[11px] uppercase tracking-wide text-[#777]">{k}</div><div className="mt-1 text-xl font-semibold">{v}</div></div>)}
      </div>
      <h2 className="mt-8 text-lg font-semibold">Alerts</h2>
      <ul className="mt-2 list-disc space-y-1.5 pl-5 text-sm">
        {live.map((b) => <li key={b.code + b.batch}><b>{b.part} batch {b.batch}</b> ({b.supplier}) fails <b>{b.mult.toFixed(1)}×</b> faster than catalogue; <b>{b.live}</b> scooters carry it. Recheck at next PM, claim from supplier.</li>)}
        <li><b>{lemons.length}</b> scooters keep coming back with the same trouble (fixed 3+ times in 90 days, or electronics replaced again and again): decide whether to find the cause, rebuild or retire.</li>
        <li><b>{ov.ev.n ? ((ov.ev.skipped / ov.ev.n) * 100).toFixed(0) : 0}%</b> of services skipped the test ride; skipped rides drive bounce-backs.</li>
      </ul>
      <h2 className="mt-8 text-lg font-semibold">Hubs</h2>
      <table className="mt-2 w-full border-collapse text-sm"><thead><tr className="border-b border-[#ccc] text-left text-[11px] uppercase text-[#777]"><th className="py-1.5">Hub</th><th>Scooters</th><th>Health</th><th>Workshop</th><th>Hold</th><th>Bounce-back</th></tr></thead>
        <tbody>{hubs.map((h) => <tr key={h.id} className="border-b border-[#eee]"><td className="py-1.5">{h.name} <span className="text-[#888]">· {h.city}</span></td><td>{h.scooters}</td><td>{h.avgHealth}</td><td>{h.down}</td><td>{h.hold}</td><td>{h.events ? ((h.bb / h.events) * 100).toFixed(1) : 0}%</td></tr>)}</tbody></table>
      <h2 className="mt-8 text-lg font-semibold">Decisions needed</h2>
      <ol className="mt-2 list-decimal space-y-1.5 pl-5 text-sm"><li>Approve supplier claim and hold on the flagged batch(es) ({lakh(live.reduce((a, b) => a + b.fails * 280, 0))} order of magnitude in this demo).</li><li>Make the test ride a hard release-gate in the workshop app.</li><li>Approve a 2-hub, 30-day pilot of the Service-Log Agent with an A/B read on bounce-back rate.</li></ol>
      <p className="mt-8 border-t border-[#ddd] pt-3 text-[11px] text-[#777]">Synthetic data generated for a case-study demo. Not affiliated with Bounce. Model: baseline reliability v0 (explainable hazard model), not yet validated on real logs.</p>
    </div>
  );
}
