/**
 * Synthetic seed: 200 scooters, ~2 years of service history, rider complaints.
 * Deterministic (seeded PRNG). All people / suppliers / numbers are fictional.
 * Planted patterns (so the demo has something real to find):
 *  - supplier batches with early failures (BP-2509, TS-2510, RT-2601 historic; BP-2611 LIVE)
 *  - "bounce-backs": serviced scooters returning with a complaint within 72h, worse when test ride skipped
 *  - one hub with junior-heavy bench and higher test-ride skipping
 *  - a handful of repeat-failure "lemons" (bad throttle batches)
 */
import { neon } from "@neondatabase/serverless";
import { readFileSync } from "node:fs";
import { MODELS, PARTS, PART_BY_CODE, PARTS_BY_CATEGORY, SYMPTOMS, DIAGNOSES, COMPLAINT_TEXT, LABOR_INR_PER_MIN, CATEGORIES } from "../lib/catalog";

const sql = neon(process.env.DATABASE_URL!);

// ---------- PRNG ----------
function mulberry32(a: number) {
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
const rnd = mulberry32(20261207);
const pick = <T,>(a: T[]) => a[Math.floor(rnd() * a.length)];
const chance = (p: number) => rnd() < p;
const gauss = () => Math.sqrt(-2 * Math.log(1 - rnd())) * Math.cos(2 * Math.PI * rnd());
const weibull = (lambda: number, k: number) => lambda * Math.pow(-Math.log(1 - rnd()), 1 / k);
const pad = (n: number, w: number) => String(n).padStart(w, "0");

const NOW = new Date();
const DAY = 86400000;
const startOfDay = (d: Date) => new Date(Date.UTC(d.getUTCFullYear(), d.getUTCMonth(), d.getUTCDate()));
const TODAY = startOfDay(NOW);
const at = (day: Date, hourLocal: number) => new Date(day.getTime() + (hourLocal - 5.5) * 3600000); // IST hour -> UTC

// ---------- Reference data ----------
const HUBS = [
  { id: "H-KRM", name: "Koramangala Hub", city: "Bengaluru", areas: ["Koramangala", "HSR Layout", "BTM Layout", "Jayanagar", "Indiranagar"], bays: 14, n: 40 },
  { id: "H-WHF", name: "Whitefield Hub", city: "Bengaluru", areas: ["Whitefield", "Marathahalli", "KR Puram", "Brookefield"], bays: 10, n: 28 },
  { id: "H-YLK", name: "Yelahanka Hub", city: "Bengaluru", areas: ["Yelahanka", "Hebbal", "Jakkur", "Devanahalli"], bays: 8, n: 18 },
  { id: "H-AND", name: "Andheri Hub", city: "Mumbai", areas: ["Andheri East", "Andheri West", "Goregaon", "Jogeshwari"], bays: 10, n: 24 },
  { id: "H-POW", name: "Powai Hub", city: "Mumbai", areas: ["Powai", "Kurla", "Ghatkopar", "Vikhroli"], bays: 8, n: 16 },
  { id: "H-GCH", name: "Gachibowli Hub", city: "Hyderabad", areas: ["Gachibowli", "Financial District", "Nanakramguda", "Kondapur"], bays: 8, n: 22 },
  { id: "H-MDP", name: "Madhapur Hub", city: "Hyderabad", areas: ["Madhapur", "HITEC City", "Kukatpally", "Miyapur"], bays: 8, n: 14 },
  { id: "H-SKT", name: "Saket Hub", city: "Delhi", areas: ["Saket", "Malviya Nagar", "Hauz Khas", "Lajpat Nagar"], bays: 8, n: 22 },
  { id: "H-DWK", name: "Dwarka Hub", city: "Delhi", areas: ["Dwarka", "Janakpuri", "Uttam Nagar", "Vikaspuri"], bays: 8, n: 16 },
];
const REG_PREFIX: Record<string, string> = { Bengaluru: "KA 01 EV", Mumbai: "MH 02 EV", Hyderabad: "TS 09 EV", Delhi: "DL 1S EV" };

const FIRST = ["Ravi", "Manjunath", "Imran", "Suresh", "Karthik", "Anil", "Vijay", "Prakash", "Mohan", "Sanjay", "Arjun", "Naveen", "Rahul", "Deepak", "Irfan", "Lokesh", "Harish", "Faizal", "Ganesh", "Santosh", "Omkar", "Sandeep", "Venkat", "Mukesh", "Aamir", "Kiran", "Rakesh", "Tarun", "Yusuf", "Mahesh", "Bharat", "Pavan", "Sachin", "Nitin", "Ajay"];
const LAST = ["Kumar", "Gowda", "Sheikh", "Reddy", "Naik", "Yadav", "Singh", "Patil", "Khan", "Rao", "Sharma", "Das", "Shetty", "Bhat", "Chauhan", "Verma", "Nair", "Hegde", "Jadhav", "Shinde", "Pawar", "Goud", "Mishra", "Gupta"];
const PLATFORMS = ["Swiggy", "Zomato", "Zepto", "Blinkit", "Uber", "Rapido"];
const usedNames = new Set<string>();
function person() {
  for (;;) {
    const n = `${pick(FIRST)} ${pick(LAST)}`;
    if (!usedNames.has(n)) { usedNames.add(n); return n; }
    if (usedNames.size > 480) return `${n} ${pick(["A.", "B.", "S.", "M."])}`;
  }
}

type Mech = { id: string; name: string; role: string; hub: string; junior: boolean; joined: Date };
const mechanics: Mech[] = [];
let mc = 1;
for (const h of HUBS) {
  mechanics.push({ id: `M-${pad(mc++, 3)}`, name: person(), role: "Executive Operations Lead", hub: h.id, junior: false, joined: new Date(Date.UTC(2024, 2, 1)) });
  mechanics.push({ id: `M-${pad(mc++, 3)}`, name: person(), role: "Senior Mechanic", hub: h.id, junior: false, joined: new Date(Date.UTC(2024, 3, 10)) });
  const techs = h.id === "H-WHF" ? 4 : 3;
  for (let i = 0; i < techs; i++) {
    const junior = h.id === "H-WHF" ? i < 3 : i === 0;
    mechanics.push({ id: `M-${pad(mc++, 3)}`, name: person(), role: "Technician", hub: h.id, junior, joined: new Date(Date.UTC(2025, junior ? 8 : 1, 1 + i * 6)) });
  }
}
const mechOf = (hub: string) => mechanics.filter((m) => m.hub === hub);
const seniorOf = (hub: string) => mechOf(hub).filter((m) => m.role !== "Technician");

// Supplier batch windows. f<1 => early-failure batch (life scaled by f).
type BatchWin = { from: string; batch: string; f: number };
const BATCHES: Record<string, BatchWin[]> = {
  "BRK-PAD": [
    { from: "2024-01-01", batch: "BP-2406", f: 1 }, { from: "2025-01-15", batch: "BP-2501", f: 1 },
    { from: "2025-09-10", batch: "BP-2509", f: 0.45 }, { from: "2026-02-01", batch: "BP-2602", f: 1 },
    { from: "2026-08-01", batch: "BP-2608", f: 1 }, { from: "2026-11-14", batch: "BP-2611", f: 0.5 },
  ],
  "THR-SNS": [
    { from: "2024-01-01", batch: "TS-2403", f: 1 }, { from: "2025-10-01", batch: "TS-2510", f: 0.35 },
    { from: "2026-01-20", batch: "TS-2601", f: 1 }, { from: "2026-07-01", batch: "TS-2607", f: 1 },
  ],
  "TYR-RR": [
    { from: "2024-01-01", batch: "RT-2411", f: 1 }, { from: "2026-01-10", batch: "RT-2601", f: 0.6 },
    { from: "2026-04-01", batch: "RT-2604", f: 1 }, { from: "2026-09-01", batch: "RT-2609", f: 1 },
  ],
};
function batchFor(code: string, d: Date): { batch: string; f: number } {
  const wins = BATCHES[code];
  if (wins) {
    let cur = wins[0];
    for (const w of wins) if (new Date(w.from + "T00:00:00Z") <= d) cur = w;
    return { batch: cur.batch, f: cur.f };
  }
  const y = d.getUTCFullYear() % 100, q = Math.floor(d.getUTCMonth() / 3) + 1;
  return { batch: `${code.split("-")[0]}${code.split("-")[1][0]}-${y}${q}`, f: 1 };
}

// ---------- Output buffers ----------
type Row = (string | number | boolean | null)[];
const scootersRows: Row[] = [], eventRows: Row[] = [], partRows: Row[] = [], complaintRows: Row[] = [], riderRows: Row[] = [];
let evN = 1, cmpN = 1;

type Inst = { code: string; batch: string; f: number; installedOdo: number; life: number; km: number };
const TRACKED = PARTS.filter((p) => p.code !== "BDY-PNL");
const iso = (d: Date) => d.toISOString();
const GENERAL = "General";

const CAT_WEIGHTS: [string, number][] = [["Brakes", 22], ["Tyres", 18], ["Battery", 10], ["Motor & Controller", 14], ["Suspension", 10], ["Electrical", 8], ["Lights", 7], ["Display", 5], ["Charging", 4], ["Body", 2]];
function pickCat() {
  const tot = CAT_WEIGHTS.reduce((a, b) => a + b[1], 0); let r = rnd() * tot;
  for (const [c, w] of CAT_WEIGHTS) { if ((r -= w) <= 0) return c; }
  return "Brakes";
}

// ---------- Simulation ----------
let scooterIdx = 1;
const lemons = new Set<number>();
function simulateScooter(hub: (typeof HUBS)[number]) {
  const idN = scooterIdx++;
  const id = `SC-${pad(idN, 4)}`;
  const ageDays = Math.floor(35 + 640 * Math.pow(rnd(), 1.5));
  const commissioned = new Date(TODAY.getTime() - ageDays * DAY);
  const mr = rnd();
  const mdl = mr < MODELS[0].share ? MODELS[0] : mr < MODELS[0].share + MODELS[1].share ? MODELS[1] : MODELS[2];
  const model: string = mdl.name;
  const reg = `${REG_PREFIX[hub.city]} ${pad(1000 + Math.floor(rnd() * 8999), 4)}`;
  const area = pick(hub.areas);
  const vin = "BNC" + Array.from({ length: 14 }, () => "0123456789ABCDEFGHJKLMNPRSTUVWXYZ"[Math.floor(rnd() * 33)]).join("");
  const hubMechs = mechOf(hub.id);
  const kmFactor = (0.8 + rnd() * 0.45) * mdl.kmFactor; // heavy vs light riders, scaled by model

  let odo = 0;
  const insts = new Map<string, Inst>();
  const newInst = (code: string, day: Date): Inst => {
    const b = batchFor(code, day); const p = PART_BY_CODE[code];
    return { code, batch: b.batch, f: b.f, installedOdo: odo, life: weibull(p.lifeKm * b.f, p.k), km: 0 };
  };
  // commissioning event
  const cEvId = `SV-${pad(evN++, 6)}`;
  eventRows.push([cEvId, id, iso(at(commissioned, 10)), hub.id, seniorOf(hub.id)[0].id, seniorOf(hub.id)[0].id, "Commissioning", GENERAL, "New scooter intake", "Factory-fresh build – full inspection", "Assigned part batches, torque + software check, 5 km test ride", 90, 0, 0, "fixed", true, 4, null, "seed"]);
  for (const p of TRACKED) {
    const inst = newInst(p.code, commissioned); insts.set(p.code, inst);
    partRows.push([cEvId, id, p.code, 1, 0, inst.batch, iso(at(commissioned, 10)), 0, "initial", null, null]);
  }

  let sincePm = 0;
  let pmCount = 0;
  let downUntil = 0;
  let lastEventDay = commissioned;
  const doReplace = (code: string, day: Date, evId: string, when: Date, reason: string) => {
    const old = insts.get(code);
    const ni = newInst(code, day); ni.installedOdo = odo; if (old) insts.set(code, ni);
    partRows.push([evId, id, code, 1, PART_BY_CODE[code].cost, ni.batch, iso(when), odo, reason, old?.batch ?? null, old ? Math.round(old.km) : null]);
    return { cost: PART_BY_CODE[code].cost, batchBad: ni.f < 0.8 };
  };

  type EvIn = { day: Date; kind: string; category: string; symptom: string; diagnosis: string; action: string; labor: number; parts: [string, string][]; outcomeBase?: string; repeatOf?: string | null; testRideOverride?: boolean; noComplaint?: boolean };
  const makeEvent = (e: EvIn) => {
    const evId = `SV-${pad(evN++, 6)}`;
    const when = at(e.day, 9 + rnd() * 10);
    const mech = pick(hubMechs.filter((m) => m.role === "Technician").concat(hubMechs));
    const needsSignoff = e.kind !== "PM" || chance(0.25);
    const signer = needsSignoff ? pick(seniorOf(hub.id)) : null;
    const skipP = mech.junior ? (hub.id === "H-WHF" ? 0.38 : 0.2) : 0.06;
    const testRide = e.testRideOverride ?? !chance(skipP);
    let cost = 0, bad = false;
    for (const [code, reason] of e.parts) { const r = doReplace(code, e.day, evId, when, reason); cost += r.cost; bad = bad || r.batchBad; }
    cost += Math.round(e.labor * LABOR_INR_PER_MIN);
    const photos = e.kind === "Commissioning" ? 4 : chance(0.55) ? 1 + Math.floor(rnd() * 3) : 0;
    eventRows.push([evId, id, iso(when), hub.id, mech.id, signer?.id ?? null, e.kind, e.category, e.symptom, e.diagnosis, e.action, e.labor, cost, odo, e.outcomeBase ?? "fixed", testRide, photos, e.repeatOf ?? null, "seed"]);
    lastEventDay = e.day;
    // bounce-back: rider complaint soon after service
    if (!e.noComplaint) {
      let p = e.kind === "PM" ? 0.035 : 0.055;
      if (!testRide) p *= 2.2;
      if (mech.junior) p *= 1.5;
      if (bad) p *= 3.2;
      if (chance(p)) {
        const hours = 5 + rnd() * 67;
        const sameCat = chance(0.45) && e.category !== GENERAL;
        const cat = sameCat ? e.category : pickCat();
        const cWhen = new Date(when.getTime() + hours * 3600000);
        if (cWhen < NOW) {
          const cId = `CP-${pad(cmpN++, 6)}`;
          const txt = pick(COMPLAINT_TEXT[cat] ?? ["Not feeling right"]);
          complaintRows.push([cId, id, null, iso(cWhen), cat, txt, 2 + (chance(0.3) ? 1 : 0), evId, Math.round(hours * 10) / 10, true]);
          // follow-up corrective event (rework)
          const fday = startOfDay(new Date(cWhen.getTime() + 8 * 3600000));
          if (fday <= TODAY && !e.repeatOf) {
            const cand = PARTS_BY_CATEGORY(cat).filter((x) => insts.has(x.code));
            const doPart = cand.length > 0 && chance(0.6);
            pendingFollowups.push({ day: fday, kind: "Corrective", category: cat, symptom: txt, diagnosis: pick(DIAGNOSES[cat] ?? ["Re-inspection"]), action: doPart ? "Replaced part after rider return" : "Re-adjusted and re-tested", labor: 30 + Math.floor(rnd() * 40), parts: doPart ? [[pick(cand).code, "repeat-fix"]] : [], repeatOf: sameCat ? evId : null, noComplaint: true });
          }
        }
      }
    }
    return evId;
  };
  const pendingFollowups: EvIn[] = [];

  const rentDayP = 0.88;
  let day = new Date(commissioned.getTime() + DAY);
  let dayIdx = 1;
  while (day <= TODAY) {
    const down = dayIdx < downUntil;
    const km = !down && chance(rentDayP) ? Math.max(25, Math.round((92 + gauss() * 20) * kmFactor)) : 0;
    odo += km; sincePm += km;
    for (const inst of insts.values()) inst.km += km;

    // due follow-ups
    for (let i = pendingFollowups.length - 1; i >= 0; i--) {
      if (pendingFollowups[i].day <= day) { makeEvent(pendingFollowups[i]); pendingFollowups.splice(i, 1); downUntil = dayIdx + 1; }
    }
    // failures
    const failed = [...insts.values()].filter((i) => i.km >= i.life);
    if (failed.length) {
      // group by category
      const byCat = new Map<string, Inst[]>();
      for (const f of failed) { const c = PART_BY_CODE[f.code].category; (byCat.get(c) ?? byCat.set(c, []).get(c)!).push(f); }
      for (const [cat, list] of byCat) {
        makeEvent({ day, kind: "Corrective", category: cat, symptom: pick(SYMPTOMS[cat]), diagnosis: pick(DIAGNOSES[cat]), action: `Replaced ${list.map((l) => PART_BY_CODE[l.code].name.toLowerCase()).join(" + ")}`, labor: 25 + Math.floor(rnd() * 50) + list.length * 10, parts: list.map((l) => [l.code, "failure"] as [string, string]) });
      }
      downUntil = dayIdx + (chance(0.35) ? 2 : 1);
    }
    // PM
    if (sincePm >= 2000) {
      sincePm = 0; pmCount++;
      const due = [...insts.values()].filter((i) => i.km >= 0.85 * i.life);
      makeEvent({ day, kind: "PM", category: GENERAL, symptom: `Scheduled PM #${pmCount} (every ~2,000 km)`, diagnosis: due.length ? `${due.length} consumable(s) near end of life` : "All checks within limits", action: due.length ? `PM + replaced ${due.map((d) => PART_BY_CODE[d.code].name.toLowerCase()).join(", ")}` : "PM checklist: brakes, tyres, torque, BMS log, firmware", labor: 40 + Math.floor(rnd() * 35) + due.length * 8, parts: due.map((d) => [d.code, "preventive"] as [string, string]) });
    }
    // accident
    if (chance(0.0011)) {
      const cat = pick(["Body", "Suspension", "Lights", "Body"]);
      const parts: [string, string][] = cat === "Body" ? [["BDY-PNL", "failure"]] : [[pick(PARTS_BY_CATEGORY(cat)).code, "failure"]];
      makeEvent({ day, kind: "Accident repair", category: cat, symptom: "Rider fall / collision", diagnosis: pick(DIAGNOSES[cat]), action: "Accident repair & re-inspection", labor: 60 + Math.floor(rnd() * 80), parts, noComplaint: false });
      downUntil = dayIdx + 2;
    }
    // baseline minor discomfort (no service)
    if (chance(0.016)) {
      const cat = pick(["Suspension", "Brakes", "Display", "Tyres", "Lights"]);
      const cId = `CP-${pad(cmpN++, 6)}`;
      complaintRows.push([cId, id, null, iso(at(day, 8 + rnd() * 12)), cat, pick(COMPLAINT_TEXT[cat]), 1, null, null, true]);
    }
    day = new Date(day.getTime() + DAY); dayIdx++;
  }
  // flush any follow-ups that landed today
  for (const f of pendingFollowups) if (f.day <= TODAY) makeEvent(f);

  // battery state
  const cycles = Math.round(odo / 78 + rnd() * 20);
  const soh = Math.max(66, Math.min(100, 100 - cycles * 0.021 - Math.abs(gauss()) * 1.4));
  // status
  const r = rnd();
  let status = "rented";
  if (r < 0.085) status = "ready"; else if (r < 0.165) status = "in_service"; else if (r < 0.2) status = "awaiting_parts";
  if (status === "in_service" || status === "awaiting_parts") {
    const cat = pickCat();
    const evId = `SV-${pad(evN++, 6)}`;
    const when = new Date(NOW.getTime() - (2 + rnd() * 20) * 3600000);
    const m = pick(hubMechs);
    eventRows.push([evId, id, iso(when), hub.id, m.id, null, "Corrective", cat, pick(SYMPTOMS[cat]), status === "awaiting_parts" ? "Part ordered – awaiting stock" : "Diagnosis in progress", status === "awaiting_parts" ? "On hold: waiting for spare" : "Work in progress", 0, 0, odo, "in_progress", false, 1, null, "seed"]);
    lastEventDay = TODAY;
  }
  const lastSvc = eventRows.filter((e) => e[1] === id && e[6] !== "Commissioning" && e[6] !== undefined).map((e) => e[2] as string).sort().pop() ?? iso(commissioned);
  const lastSvcOdo = Math.max(0, odo - sincePm);
  const riderId = status === "ready" ? null : `R-${pad(idN, 4)}`;
  scootersRows.push([id, reg, vin, model, hub.id, riderId, commissioned.toISOString().slice(0, 10), odo, status, Math.round(soh * 10) / 10, cycles, lastSvc, lastSvcOdo, area]);
  if (riderId) {
    const tier = chance(0.3) ? "new" : chance(0.5) ? "regular" : "loyal";
    riderRows.push([riderId, person(), pick(PLATFORMS), new Date(TODAY.getTime() - Math.floor(10 + rnd() * 400) * DAY).toISOString().slice(0, 10), tier]);
    for (const c of complaintRows) if (c[1] === id) c[2] = riderId;
  }
}

for (const h of HUBS) for (let i = 0; i < h.n; i++) simulateScooter(h);

// ---------- Write ----------
async function bulk(table: string, cols: string[], rows: Row[], chunk = 400) {
  for (let i = 0; i < rows.length; i += chunk) {
    const slice = rows.slice(i, i + chunk);
    const params: unknown[] = [];
    const values = slice.map((r) => `(${r.map((v) => { params.push(v); return `$${params.length}`; }).join(",")})`).join(",");
    await sql.query(`insert into ${table} (${cols.join(",")}) values ${values}`, params);
  }
  console.log(table, rows.length);
}

(async () => {
  const ddl = readFileSync(new URL("./schema.sql", import.meta.url), "utf8");
  for (const stmt of ddl.split(/;\s*\n/).map((s) => s.trim()).filter(Boolean)) await sql.query(stmt);
  await bulk("meta", ["key", "value"], [["demo_now", NOW.toISOString()], ["seed_version", "2"]]);
  await bulk("hubs", ["id", "name", "city", "bays", "areas"], HUBS.map((h) => [h.id, h.name, h.city, h.bays, h.areas.join(", ")]));
  await bulk("mechanics", ["id", "name", "role", "hub_id", "joined_on"], mechanics.map((m) => [m.id, m.name, m.role, m.hub, m.joined.toISOString().slice(0, 10)]));
  await bulk("riders", ["id", "name", "platform", "joined_on", "tier"], riderRows);
  await bulk("parts_catalog", ["code", "name", "category", "unit_cost", "life_km", "weibull_k", "supplier"], PARTS.map((p) => [p.code, p.name, p.category, p.cost, p.lifeKm, p.k, p.supplier]));
  await bulk("scooters", ["id", "reg_no", "vin", "model", "hub_id", "rider_id", "commissioned_on", "odometer_km", "status", "battery_soh", "battery_cycles", "last_service_at", "km_at_last_service", "area"], scootersRows);
  await bulk("service_events", ["id", "scooter_id", "performed_at", "hub_id", "mechanic_id", "signed_off_by", "kind", "category", "symptom", "diagnosis", "action", "labor_min", "cost_inr", "odometer_km", "outcome", "test_ride", "photos", "repeat_of", "source"], eventRows);
  await bulk("service_parts", ["event_id", "scooter_id", "part_code", "qty", "unit_cost", "batch", "replaced_at", "odometer_km", "reason", "prev_batch", "prev_life_km"], partRows, 500);
  await bulk("rider_complaints", ["id", "scooter_id", "rider_id", "reported_at", "category", "text", "severity", "after_event_id", "hours_after_service", "resolved"], complaintRows);
  const [c] = await sql`select (select count(*) from scooters) s, (select count(*) from service_events) e, (select count(*) from service_parts) p, (select count(*) from rider_complaints) c`;
  console.log("totals", c);
  void CATEGORIES; void lemons;
})();
