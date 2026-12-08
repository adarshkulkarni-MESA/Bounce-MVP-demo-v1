import { getFleetModel, getOverviewStats, getHubStats, inr, lakh } from "@/lib/queries";
import { ROADSIDE_COST_INR } from "@/lib/predict";

/** Server component: a scrolling strip of live fleet numbers under the top nav. */
export async function LiveTicker() {
  const [fm, ov, hubs] = await Promise.all([getFleetModel(), getOverviewStats(), getHubStats()]);
  const M = fm.models;
  const gate = (g: string) => M.filter((m) => m.gate === g).length;
  const down = M.filter((m) => ["in_service", "awaiting_parts"].includes(m.s.status)).length;
  const rented = M.filter((m) => m.s.status === "rented").length;
  const pAny = M.reduce((a, m) => a + m.pAny, 0);
  const bb = ov.ev.n ? (ov.bb / ov.ev.n) * 100 : 0;
  const items: { t: string; v: string; c: string }[] = [
    { t: "On rent", v: `${rented}`, c: "text-cyan" },
    { t: "Ready", v: `${gate("READY")}`, c: "text-mint" },
    { t: "Check", v: `${gate("CHECK")}`, c: "text-amber" },
    { t: "Hold", v: `${gate("HOLD")}`, c: "text-red" },
    { t: "In workshop", v: `${down}`, c: "text-amber" },
    { t: "Bounce-back", v: `${bb.toFixed(1)}%`, c: bb > 6 ? "text-red" : "text-amber" },
    { t: "Roadside risk 14d", v: `${Math.round(pAny)} bikes · ${lakh(pAny * ROADSIDE_COST_INR)}`, c: "text-red" },
    { t: "Rent idle/day", v: inr(down * 260), c: "text-amber" },
    { t: "Hubs", v: `${hubs.length} in 4 cities`, c: "text-brand" },
  ];
  const row = (k: number) => (
    <div key={k} className="flex shrink-0 items-center gap-7 pr-7" aria-hidden={k > 0}>
      {items.map((i) => (
        <span key={i.t} className="flex items-center gap-2 whitespace-nowrap text-[11.5px]">
          <span className="text-mute">{i.t}</span><b className={`num font-semibold ${i.c}`}>{i.v}</b><span className="text-white/15">◆</span>
        </span>
      ))}
    </div>
  );
  return (
    <div className="flex items-center gap-3 overflow-hidden px-4 py-1.5">
      <span className="flex shrink-0 items-center gap-1.5 rounded-full bg-brand/12 px-2 py-0.5 text-[10px] font-semibold uppercase tracking-[0.2em] text-brand"><span className="h-1.5 w-1.5 animate-pulse rounded-full bg-brand" />Live</span>
      <div className="relative min-w-0 flex-1 overflow-hidden [mask-image:linear-gradient(90deg,transparent,#000_4%,#000_96%,transparent)]">
        <div className="bx-ticker flex w-max">{[0, 1].map(row)}</div>
      </div>
    </div>
  );
}
