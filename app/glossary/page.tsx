import { PageHead, Card } from "@/components/ui";

const GROUPS: { title: string; terms: [string, string, string][] }[] = [
  { title: "Scooter health", terms: [
    ["Health score (A–D)", "One number out of 100 for how fit a scooter is, turned into a grade.", "A = great, B = fine, C = watch it, D = needs work now. It drops with old parts, repeat repairs and a weak battery."],
    ["Dispatch gate: READY / CHECK / HOLD", "Can this scooter go out to a rider today?", "READY = yes. CHECK = a mechanic should look first. HOLD = keep it in the workshop; something unsafe is likely."],
    ["Battery health (SOH)", "How much of its original capacity the battery still has.", "100% is like new. Below 80% the range drops noticeably; below 75% we hold the scooter."],
    ["Charge cycles", "How many times the battery was fully charged and used.", "Think of it as the battery’s mileage."],
    ["Km run (odometer)", "Total kilometres the scooter has covered.", ""],
  ] },
  { title: "Repairs & service", terms: [
    ["Repeat-trouble scooter (a “lemon”)", "A scooter that keeps breaking down however often it is fixed.", "Here: fixed 3+ times in 90 days, or electronics replaced again and again. The choice is find the real cause, rebuild it or retire it, rather than repairing it forever."],
    ["Bounce-back", "A scooter that was serviced and then came back with a rider complaint within 72 hours.", "It means the first repair did not hold. Fewer bounce-backs = happier riders and less rent lost."],
    ["First-time-fix rate", "Out of 100 services, how many were right the first time.", "The opposite of bounce-back rate."],
    ["PM (preventive maintenance)", "Routine service done on schedule, before anything breaks.", "Oil-change style: brake check, tyre check, bolts, battery check."],
    ["Corrective service", "A repair done because something already failed.", ""],
    ["Test ride", "A short ride after repair to confirm the problem is gone.", "Skipping it is a top reason repairs bounce back."],
    ["Commissioning", "The day a new scooter is registered in the system with all its parts.", "Its “birth certificate”."],
  ] },
  { title: "Parts & suppliers", terms: [
    ["Supplier batch", "A group of parts made together by one supplier at one time (e.g. BP-2611).", "If one batch fails early, every scooter carrying it is at risk."],
    ["Failing 3.5× faster", "That batch’s parts are wearing out 3.5 times sooner than normal.", "A signal to recheck those scooters and claim money from the supplier."],
    ["Brake pad set, brake cable, controller, motor", "Controller = the electronics box that tells the motor how much power to use. Motor = what turns the wheel.", ""],
    ["Swap", "Replacing a part with a new one.", ""],
  ] },
  { title: "Predictions & money", terms: [
    ["Likely to fail in 14 days (%)", "Our estimate of the chance this part fails within the next two weeks.", "A model based on part age, km and batch quality. It is an estimate, not a promise, and has not been back-tested on real Bounce data."],
    ["Roadside failure", "A scooter breaking down with the rider on the road.", "The most expensive kind: tow, lost rent and an unhappy rider."],
    ["Rent lost to downtime", "Daily rent the scooter could have earned while sitting in the workshop.", "Modelled at ₹260/day × 80% use."],
    ["Contribution after service", "What a scooter earns after paying for its repairs and the rent lost while in the workshop.", "Modelled; replace with Bounce’s real billing data."],
  ] },
];

export default function Glossary() {
  return (
    <div>
      <PageHead eyebrow="Help · Plain-English glossary" title="Every term on this dashboard, explained simply" sub="No mechanic’s background needed. If a word on any page is unclear, it should be here. Tell me which one is missing." />
      <div className="grid gap-4 lg:grid-cols-2">
        {GROUPS.map((g) => (
          <Card key={g.title}>
            <h2 className="mb-3 text-[13px] font-medium uppercase tracking-[0.14em] text-brand">{g.title}</h2>
            <dl className="space-y-4">
              {g.terms.map(([t, d, more]) => (
                <div key={t}><dt className="text-[14px] font-semibold">{t}</dt><dd className="mt-0.5 text-[13.5px] text-[#d6d0c2]">{d}</dd>{more && <dd className="mt-0.5 text-[12.5px] text-mute">{more}</dd>}</div>
              ))}
            </dl>
          </Card>
        ))}
      </div>
    </div>
  );
}
