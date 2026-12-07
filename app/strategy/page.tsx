import { PageHead, Card, CardTitle, Insight, Pill } from "@/components/ui";
import { IdeasCalc } from "@/components/IdeasCalc";

const GAPS: [string, string, string, string, "core" | "parity" | "strong"][] = [
  ["Vehicle list, status, hub, assignment", "Standard in any fleet inventory", "Yes — Fleet Inventory tab (parity)", "Open /inventory: filters, statuses, bulk actions?", "parity"],
  ["Per-vehicle service history", "Usually a job-card list: date, job, cost", "Structured ledger: symptom → diagnosis → action, parts, mechanic, sign-off, test ride, photos", "Open one vehicle: is root cause captured, or only a free-text remark?", "core"],
  ["Part-level genealogy (supplier batch per component)", "Rare in ops inventories", "Every installed part carries a batch; birth certificate at commissioning", "Does a vehicle show which pad/throttle batch is fitted?", "core"],
  ["Bounce-back / repeat-failure detection", "Rare", "Rider complaint within 72h auto-linked to the preceding job; repeat-of flag; first-time-fix KPI", "Is there any ‘came back within N days’ metric?", "core"],
  ["Predictive next-failure with reasons", "Rare; usually telematics-only alerts", "Explainable per-component risk, PM-aware, batch-aware; parts to pre-load per hub", "Any forecast beyond ‘service due at X km’?", "core"],
  ["Release gate (READY / CHECK / HOLD) + test-ride compliance", "Sometimes a checklist", "Computed gate with reasons; test-ride tracked per job and per mechanic", "Can a scooter be dispatched with an open risk?", "core"],
  ["AI service-log agent (voice / Hinglish → structured entry)", "No", "Agent parses the note, validates, flags conflicts; human signs; audit log", "Is data entry form-based? How long does one job take to log?", "core"],
  ["Mechanic scorecards & hub discipline", "Occasionally productivity only", "Test-ride compliance, repeats, bounce-back, coaching flags", "Any quality metric per mechanic?", "strong"],
  ["Supplier claim pack / warranty recovery", "No", "Batch early-failure index, excess failures, claim potential CSV", "Do they claim back from suppliers today?", "strong"],
  ["Rider-facing health badge + discomfort capture", "No (inventory is ops-only)", "Rider app preview: trust badge, one-tap report, auto-linked to last service", "Is rider voice connected to the vehicle record?", "strong"],
  ["Leadership exports & printable brief", "CSV at best", "7 CSVs, print brief, email-ready summary", "What can leadership download today?", "parity"],
  ["Lifetime economics / lemon decisions", "Rare", "Lifetime spend per scooter, lemon watchlist (root-cause, refurbish or retire)", "Is cost-to-date per vehicle visible?", "strong"],
];

export default function Strategy() {
  return (
    <div>
      <PageHead eyebrow="Leadership · Strategy & gaps" title="Is the idea good? Where is the real gap? What else to build?" sub="Straight answers: a defended core, the honest limits, a gap table against FleetOS’s inventory, and the five ideas worth exploring with capital and ROI on the table." />

      <section className="mb-8 grid gap-4 lg:grid-cols-2">
        <Card><CardTitle>Defending your idea</CardTitle>
          <div className="space-y-3 text-[13.5px] leading-relaxed text-[#c5cfdd]">
            <p><b className="text-white">The core is right.</b> A scooter that comes back 1–2 days after service is not a “new” problem. It is a missing memory: no record of what was done, which part batch went in, whether it was test-ridden, or what the rider felt. A lifetime health card is the minimum data layer for any maintenance AI.</p>
            <p><b className="text-white">Why it fits Bounce.</b> Bounce makes its own scooters and runs the hubs, so it owns design, parts and workshop, which a pure rental company or a third-party garage cannot. Breakdowns idle an asset and push a gig rider to leave, the exact failure mode in the 15k → 50k plan.</p>
            <p><b className="text-white">Why an agent, not a form.</b> Mechanics will not fill 20 fields on a phone at 8 pm. Voice or a two-line note, structured and checked by an agent, is the only version that survives contact with the bench.</p>
          </div>
        </Card>
        <Card><CardTitle>The realistic feedback</CardTitle>
          <div className="space-y-3 text-[13.5px] leading-relaxed text-[#c5cfdd]">
            <p>• <b className="text-white">The card is not the moat; capture discipline is.</b> If 30% of jobs are logged late or vaguely, predictions are noise. Success metric #1 is “% of jobs logged with parts + batch + test ride”, not model accuracy.</p>
            <p>• <b className="text-white">Do not lead with ML.</b> With no history, start with PM rules + a transparent hazard model (this demo). Switch on ML only after ~8 weeks of clean logs beat the baseline in a back-test.</p>
            <p>• <b className="text-white">The first win is behavioural, not predictive:</b> test-ride gate, repeat-repair root-cause, batch tracing. Those cut bounce-backs in weeks, before any model matters.</p>
            <p>• <b className="text-white">The rider app is secondary.</b> It adds trust and complaint capture, but mechanics and ops are the users that move the numbers.</p>
            <p>• <b className="text-white">Unverified:</b> I haven’t seen Bounce’s real hub data. The “bounce-back” share in this demo is synthetic (≈6–8%); the real figure is the first thing to measure.</p>
          </div>
        </Card>
      </section>

      <section className="mb-8">
        <div className="mb-3 flex flex-wrap items-center gap-3"><h2 className="text-xl font-semibold">Gap analysis vs the FleetOS inventory</h2><Pill tone="warn">needs 10-minute verification</Pill></div>
        <Insight tone="warn" title="What I could and could not see">The FleetOS demo link is behind a phone-OTP login, so I could only see the sign-in screen, not the inventory. The “typical” column is therefore a hypothesis based on how fleet-inventory modules usually work, not a claim about FleetOS. The last column is the check to run on the real screen; send me screenshots of the inventory and a vehicle detail and I will turn this table into a verified one.</Insight>
        <div className="glass mt-4 overflow-x-auto p-0"><table className="bx"><thead><tr><th>Capability</th><th>Typical in an inventory module (hypothesis)</th><th>This tool</th><th>Verify on FleetOS</th><th>Type</th></tr></thead>
          <tbody>{GAPS.map(([a, b, c, d, t]) => <tr key={a}><td className="font-medium">{a}</td><td className="text-[12.5px] text-mute">{b}</td><td className="text-[12.5px]">{c}</td><td className="text-[12.5px] text-mute">{d}</td><td><Pill tone={t === "core" ? "good" : t === "strong" ? "info" : "default"}>{t === "core" ? "core gap" : t === "strong" ? "extension" : "parity"}</Pill></td></tr>)}</tbody></table></div>
        <p className="mt-3 text-[12.5px] text-mute">Difference in one line: an inventory answers <i>“where is the scooter and what is its status?”</i>. A health card answers <i>“what has happened to it, why did it fail, and what fails next?”</i>. Build it as a module that reads and writes the same vehicle record rather than a competing tool.</p>
      </section>

      <section className="mb-8">
        <h2 className="mb-1 text-xl font-semibold">Top 5 ideas to explore — capex, run cost, ROI</h2>
        <p className="mb-4 max-w-3xl text-sm text-mute">Ranked by evidence and payback, not by how exciting they sound. Open an idea for its line-by-line math, pilot design and kill criteria. Change fleet size and the realisation haircut to see what survives.</p>
        <IdeasCalc />
      </section>

      <section className="mb-4 grid gap-4 md:grid-cols-2">
        <Card><CardTitle>Recommended sequence</CardTitle>
          <ol className="list-decimal space-y-2 pl-5 text-[13.5px] text-[#c5cfdd]">
            <li><b className="text-white">Weeks 0–6:</b> #1 Health Card + agent in 2 hubs (A/B by bay). In parallel #4 Care Agent in shadow mode.</li>
            <li><b className="text-white">Weeks 6–14:</b> read the pilot. Scale #1 if bounce-back falls; start #5 geo-experiment on rental data.</li>
            <li><b className="text-white">Months 4–8:</b> #3 Workshop Optimizer once ≥ 8 weeks of structured logs exist.</li>
            <li><b className="text-white">Months 6+:</b> #2 Churn Early-Warning, when #1/#4 have removed the service and support causes and the fleet is nearer 25k, where its payback drops under a year.</li>
          </ol></Card>
        <Card><CardTitle>What I would not build yet</CardTitle>
          <ul className="list-disc space-y-2 pl-5 text-[13.5px] text-[#c5cfdd]">
            <li>Telematics-based battery prognostics: needs data Bounce may not collect, and the swap model hides pack history.</li>
            <li>Computer-vision damage grading: valuable, but inferior ROI until handover photos exist (the photo option here starts that dataset).</li>
            <li>Fully autonomous dispatch / pricing: wait for utilization data from #5.</li>
          </ul>
          <p className="mt-3 text-[12px] text-mute">Research caveat: public data on Bounce’s fleet is inconsistent (3,000 vs 15,000 scooters across sources). The case states ~15,000; every ROI line scales with fleet size, so use the calculator.</p></Card>
      </section>
    </div>
  );
}
