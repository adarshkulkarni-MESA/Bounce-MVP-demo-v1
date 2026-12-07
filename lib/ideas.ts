// Transparent ROI model for the Top-5 ideas. Every number is an ASSUMPTION to be replaced with Bounce actuals.
// Benefits are counted on contribution margin (not revenue) and only for the share of recovered scooter-days that
// actually turn into rented days (convertibility), because idle fleet with no rider demand earns nothing.
export type A = {
  fleet: number; rent: number; contrib: number; util: number; eventsPerMonth: number; dwellDays: number; repeatRate: number; convert: number;
  partsPerEvent: number; roadsidePerMonth: number; towCost: number; ticketsPerMonth: number; humanTicket: number; aiTicket: number;
  churnMonthly: number; idleDaysOnChurn: number; acquisitionCost: number; scooterCapex: number; haircut: number;
};
export const BASE: A = {
  fleet: 15000, rent: 260, contrib: 0.7, util: 0.8, eventsPerMonth: 2.0, dwellDays: 0.75, repeatRate: 0.1, convert: 0.7,
  partsPerEvent: 220, roadsidePerMonth: 0.15, towCost: 450, ticketsPerMonth: 2.5, humanTicket: 45, aiTicket: 6,
  churnMonthly: 0.12, idleDaysOnChurn: 7, acquisitionCost: 900, scooterCapex: 70000, haircut: 1,
};
export type Line = { label: string; value: number; formula: string };
export type Idea = {
  id: number; name: string; oneLine: string; owner: string; depends: string;
  benefits: Line[]; opex: Line[]; capex: Line[]; benefit: number; opexTotal: number; capexTotal: number; net: number; paybackMonths: number; year1: number;
  pilot: string; kpi: string; kill: string; risk: string; confidence: "High" | "Medium" | "Low";
};
const sum = (l: Line[]) => l.reduce((a, b) => a + b.value, 0);
const L = (label: string, value: number, formula: string): Line => ({ label, value, formula });
const RAMP_MONTHS = 5;

export function computeIdeas(a: A): { ideas: Idea[]; total: { capex: number; benefit: number; opex: number; net: number; overlap: number; paybackMonths: number; year1: number }; derived: Record<string, number> } {
  const h = a.haircut;
  const eventsYr = a.fleet * a.eventsPerMonth * 12;
  const dayVal = a.rent * a.contrib; // contribution per rented day
  const downtimeVal = dayVal * a.convert; // contribution per recovered workshop day
  const k = (n: number) => n; // readability
  const scale = Math.max(1, a.fleet / 15000);

  // 1. Fix-It-Once
  const reworkEv = eventsYr * a.repeatRate * 0.35;
  const i1b = [
    L("Rework avoided (35% fewer repeat repairs)", reworkEv * (a.dwellDays * downtimeVal + 300) * h, `${Math.round(reworkEv).toLocaleString("en-IN")} events × (${a.dwellDays}d × ₹${Math.round(downtimeVal)} + ₹300 rework)`),
    L("Roadside breakdowns prevented (25% caught)", a.fleet * a.roadsidePerMonth * 12 * 0.25 * (a.towCost + 1.5 * downtimeVal) * h, `${Math.round(a.fleet * a.roadsidePerMonth * 12 * 0.25).toLocaleString("en-IN")} breakdowns × (₹${a.towCost} recovery + 1.5d lost)`),
    L("Supplier warranty recovery (4% bad-batch spend × 50%)", eventsYr * a.partsPerEvent * 0.04 * 0.5 * h, `₹${Math.round((eventsYr * a.partsPerEvent) / 1e5).toLocaleString("en-IN")} L parts spend × 4% × 50%`),
  ];
  const llmPerEvent = 1.9; // ₹ per entry on an Opus-class model (≈3k in / 0.5k out); ≈ ₹0.05 on a Haiku-class model
  const i1o = [L("LLM calls (Opus-class; Haiku-class ≈ 1/35th)", eventsYr * llmPerEvent, `${Math.round(eventsYr).toLocaleString("en-IN")} entries × ₹${llmPerEvent}`), L("Cloud, storage, monitoring", 300000 * scale, "scales with fleet"), L("Product / data owner (1.0 FTE)", 1800000, "₹18 L fully loaded")];
  const i1c = [L("Build (4–5 people × 4 months)", 4000000, "app + agent + dashboards"), L("Rugged phones / tablets at ~60 hub benches", 720000, "60 × ₹12k"), L("Training, QR/batch labels, rollout", 500000, "30 mechanics + stickers")];

  // 2. Churn early-warning
  const churners = a.fleet * a.churnMonthly * 12;
  const saved = churners * 0.45 * 0.15;
  const replace = a.idleDaysOnChurn * dayVal + a.acquisitionCost;
  const i2b = [L("Riders saved (top-15% flagged catch 45% of churners; 15% saved)", saved * replace * h, `${Math.round(saved).toLocaleString("en-IN")} riders × ₹${Math.round(replace)} (7 idle days + acquisition)`)];
  const i2o = [L("Interventions (WhatsApp nudge + free service slot, ₹60 per flagged rider)", a.fleet * 0.15 * 12 * 60, "15% flagged monthly × ₹60"), L("Model ops & cloud", 400000 * scale, "")];
  const i2c = [L("Build (data scientist + engineer, 3 months)", 1800000, "gradient-boosted model on existing data")];

  // 3. Workshop optimizer
  const days = eventsYr * a.dwellDays;
  const i3b = [L("Workshop dwell cut 15% (parts on hand + revenue-weighted queue)", days * 0.15 * downtimeVal * h, `${Math.round(days * 0.15).toLocaleString("en-IN")} scooter-days × ₹${Math.round(downtimeVal)}`)];
  const wc = 3000000 * scale;
  const i3o = [L("Carrying cost of extra safety stock (12%)", wc * 0.12, `₹${(wc / 1e5).toFixed(0)} L stock × 12%`), L("Ops analyst + cloud", 900000, "")];
  const i3c = [L("Build (forecast + min/max + queue engine, 3 months)", 2800000, ""), L("Working capital: hub safety stock (recoverable)", wc, "pre-loaded parts from Risk Radar")];

  // 4. Rider care agent
  const tickets = a.fleet * a.ticketsPerMonth * 12;
  const i4b = [L("Tickets resolved by agent (45% deflection)", tickets * 0.45 * (a.humanTicket - a.aiTicket) * h, `${Math.round(tickets * 0.45).toLocaleString("en-IN")} tickets × (₹${a.humanTicket} − ₹${a.aiTicket})`)];
  const i4o = [L("QA reviewers + language tuning", 1000000, "sampled review of 3% of chats"), L("Telephony / WhatsApp platform minimums", 300000, "")];
  const i4c = [L("Build + integrations + 4-language eval set", 3000000, "WhatsApp, voice, ticketing, payments")];

  // 5. Utilization & expansion engine
  const i5b = [L("+1.0 pt utilization (allocation, rebalancing, onboarding forecast)", a.fleet * 0.01 * 365 * dayVal * h, `${Math.round(a.fleet * 0.01 * 365).toLocaleString("en-IN")} extra rented days × ₹${Math.round(dayVal)}`)];
  const i5o = [L("OR / data scientist + cloud", 1500000, "")];
  const i5c = [L("Build (demand forecast + allocation optimizer)", 3500000, "geo-experiment tooling included")];

  const mk = (id: number, name: string, oneLine: string, owner: string, depends: string, b: Line[], o: Line[], c: Line[], extra: Pick<Idea, "pilot" | "kpi" | "kill" | "risk" | "confidence">): Idea => {
    const benefit = sum(b), opexTotal = sum(o), capexTotal = sum(c), net = benefit - opexTotal;
    return { id, name, oneLine, owner, depends, benefits: b, opex: o, capex: c, benefit, opexTotal, capexTotal, net, paybackMonths: net > 0 ? capexTotal / (net / 12) : Infinity, year1: net * ((12 - RAMP_MONTHS) / 12) - capexTotal, ...extra };
  };
  const ideas = [
    mk(1, "Fix-It-Once Health Card + Service-Log Agent", "Lifetime record per scooter, filled by an AI agent from the mechanic’s note; release gate + repeat/batch detection.", "Head of Service Ops + CAIO", "None – this is the data foundation for #3 and #5",
      i1b, i1o, i1c, { pilot: "2 hubs, 30 days, ~400 scooters; A/B by bay", kpi: "Bounce-back rate (72h), first-time-fix %, entries/day captured, % with batch scanned", kill: "Capture < 70% of jobs after 30 days, or no drop in bounce-back after 60", risk: "Mechanic entry burden → garbage data. Mitigation: voice + photo, agent structures, senior sign-off.", confidence: "High" }),
    mk(2, "Rider Churn Early-Warning + Retention Agent", "Score every rider weekly for churn risk; trigger a cheap, specific fix (service slot, swap, plan switch, earnings nudge).", "Head of Growth / Retention", "Better with #1 (service pain is a top churn driver)",
      i2b, i2o, i2c, { pilot: "2 hubs, 60 days, holdout group of 30%", kpi: "30-day churn of flagged riders vs holdout, cost per saved rider", kill: "Lift < 3 pts vs holdout, or cost per saved rider > ₹1,500", risk: "Scores without a real fix just annoy riders; benefits depend on root-cause fixes (#1, #4).", confidence: "Medium" }),
    mk(3, "Hub Workshop Optimizer (parts pre-positioning + job queue)", "Forecast part demand per hub from predicted failures; sequence bays by revenue-at-risk; cut waiting-for-part days.", "COO / Hub operations", "Needs #1 data (≥ 8 weeks of structured logs)",
      i3b, i3o, i3c, { pilot: "3 hubs vs 2 control hubs, 8 weeks", kpi: "Avg workshop dwell (days), % jobs waiting on parts, stock-out count", kill: "Dwell not down ≥ 8% vs control", risk: "Working capital tied in stock; demand shocks from a bad batch.", confidence: "Medium" }),
    mk(4, "Multilingual Rider Care Agent (WhatsApp + voice)", "Handles KYC, payments, breakdown triage and dispatch in Kannada/Hindi/Telugu/English with human hand-off.", "Head of CX", "Independent; richer with #1 (can read the health card)",
      i4b, i4o, i4c, { pilot: "1 city, 6 weeks, shadow mode first then 30% of traffic", kpi: "Deflection %, CSAT, escalation accuracy, zero unsafe actions", kill: "CSAT drop > 5 pts or any unauthorised refund / deposit action", risk: "Language quality and unsafe actions. Mitigation: read-only tools first, hard limits on money actions, sampled QA.", confidence: "High" }),
    mk(5, "Utilization & Expansion Engine (allocation + market selection)", "Forecast rider demand per hub/zone, rebalance scooters, and score which city/hub to open next for the 25k and 50k phases.", "COO + Strategy", "Needs rental + rider-demand data; uses #1 for availability",
      i5b, i5o, i5c, { pilot: "Geo-experiment: 3 treated vs 3 control hubs, 8 weeks", kpi: "Utilization points, idle days per scooter, time-to-rent for new riders", kill: "Uplift < 0.4 pt vs control", risk: "Hardest to attribute; demand-limited hubs won’t improve.", confidence: "Low" }),
  ];
  const benefit = ideas.reduce((s, i) => s + i.benefit, 0);
  const overlap = (ideas[0].benefits[0].value + ideas[0].benefits[1].value + ideas[2].benefit) * 0.15; // #1 and #3 both recover workshop days
  const opex = ideas.reduce((s, i) => s + i.opexTotal, 0);
  const capex = ideas.reduce((s, i) => s + i.capexTotal, 0);
  const net = benefit - overlap - opex;
  void k;
  return { ideas, total: { capex, benefit, opex, net, overlap, paybackMonths: net > 0 ? capex / (net / 12) : Infinity, year1: net * ((12 - RAMP_MONTHS) / 12) - capex }, derived: { eventsYr, downtimeVal, dayVal, replace, tickets, capexAvoidedPerPoint: a.fleet * 0.01 / a.util * a.scooterCapex } };
}
