// Transparent baseline reliability model (v0): Weibull hazard per tracked component,
// scaled by an empirical-Bayes supplier-batch multiplier and recent rider/repeat signals.
// Deliberately explainable. Replace / augment with ML once >= 6 months of structured real logs exist.
import { PART_BY_CODE, PARTS, RENT_INR_PER_DAY } from "./catalog";
import type { CurrentPart, Risk, ScooterModel, ScooterRow } from "./types";

export type BatchStat = { part_code: string; batch: string; n: number; fails: number; lam: number };
export type BatchIndex = Map<string, { mult: number; n: number; fails: number; lam: number; live: number }>;
export const HORIZON_DAYS = 14;
export const PM_INTERVAL_KM = 2000;
export const PM_REPLACE_AT = 0.85; // consumables at >=85% of nominal life are swapped at PM

const SAFETY_CRITICAL = new Set(["Brakes", "Tyres", "Motor & Controller"]);

/**
 * Supplier-batch hazard multiplier = observed failures / expected failures under the nominal Weibull curve
 * (expected = sum over units of (km_on_part / life)^k, which handles young, censored and PM-retired parts correctly),
 * shrunk toward 1 with a +2 pseudo-count. >1 means the batch fails faster than the catalogue life says.
 */
export function buildBatchIndex(stats: BatchStat[], current: CurrentPart[], scooters: Map<string, ScooterRow>): BatchIndex {
  const acc = new Map<string, { n: number; fails: number; lam: number; live: number }>();
  const key = (p: string, b: string) => `${p}|${b}`;
  for (const r of stats) acc.set(key(r.part_code, r.batch), { n: Number(r.n), fails: Number(r.fails), lam: Number(r.lam), live: 0 });
  for (const c of current) {
    const sc = scooters.get(c.scooter_id); const def = PART_BY_CODE[c.part_code]; if (!sc || !def) continue;
    const e = acc.get(key(c.part_code, c.batch)) ?? { n: 0, fails: 0, lam: 0, live: 0 };
    e.lam += Math.pow(Math.max(0, sc.odometer_km - c.odometer_km) / def.lifeKm, def.k); e.live += 1;
    acc.set(key(c.part_code, c.batch), e);
  }
  const out: BatchIndex = new Map();
  for (const [k, v] of acc) out.set(k, { ...v, mult: Math.min(3.5, Math.max(0.5, (v.fails + 2) / (v.lam + 2))) });
  return out;
}

const weibullP = (x: number, h: number, lambda: number, k: number, m: number) =>
  1 - Math.exp(-m * (Math.pow((x + h) / lambda, k) - Math.pow(x / lambda, k)));

export function modelScooter(opts: {
  s: ScooterRow; parts: CurrentPart[]; batchIdx: BatchIndex; now: Date;
  complaints14ByCat: Map<string, number>; repeats30: number; repeats90: number; complaintsSinceService: number; complaints14: number;
  repeatsByCat30: Map<string, number>; partSwaps120: Map<string, number>;
}): ScooterModel {
  const { s, parts, batchIdx, now } = opts;
  const ageDays = Math.max(30, Math.round((now.getTime() - new Date(s.commissioned_on).getTime()) / 86400000));
  const kmPerDay = Math.min(140, Math.max(40, s.odometer_km / ageDays));
  const h = HORIZON_DAYS * kmPerDay;
  const sinceSvc0 = Math.max(0, s.odometer_km - s.km_at_last_service);
  const kmToPm = Math.max(PM_INTERVAL_KM - sinceSvc0, 3 * kmPerDay); // overdue PM assumed within ~3 days
  const risks: Risk[] = [];
  for (const cp of parts) {
    const def = PART_BY_CODE[cp.part_code]; if (!def || cp.part_code === "BDY-PNL") continue;
    const kmOnPart = Math.max(0, s.odometer_km - cp.odometer_km);
    const bi = batchIdx.get(`${cp.part_code}|${cp.batch}`);
    const batchMult = bi && bi.n >= 10 ? bi.mult : 1;
    let m = batchMult;
    const why: string[] = [];
    const used = kmOnPart / def.lifeKm;
    why.push(`${Math.round(kmOnPart).toLocaleString("en-IN")} km on part (${Math.round(used * 100)}% of ${def.lifeKm.toLocaleString("en-IN")} km nominal life)`);
    if (batchMult >= 1.4) why.push(`batch ${cp.batch} fails ${batchMult.toFixed(1)}× faster than other batches`);
    const c14 = opts.complaints14ByCat.get(def.category) ?? 0;
    if (c14 > 0) { m *= 1 + 0.5 * Math.min(2, c14); why.push(`${c14} rider complaint(s) on ${def.category.toLowerCase()} in last 14 days`); }
    const rep = opts.repeatsByCat30.get(def.category) ?? 0;
    if (rep > 0) { m *= 1 + 0.4 * Math.min(2, rep); why.push(`repeat repair in ${def.category.toLowerCase()} within 30 days`); }
    const swaps = opts.partSwaps120.get(cp.part_code) ?? 0;
    if (swaps >= 2 && cp.part_code !== "BRK-PAD" && cp.part_code !== "TYR-RR" && cp.part_code !== "TYR-FR") { m *= 1.3; why.push(`this part replaced ${swaps}× in 120 days`); }
    // a worn consumable will be swapped at the next PM, which caps the exposure window
    const willSwapAtPm = kmOnPart + kmToPm >= PM_REPLACE_AT * def.lifeKm;
    const hEff = willSwapAtPm ? Math.min(h, kmToPm) : h;
    if (willSwapAtPm && kmToPm < h) why.push(`PM due in ~${Math.max(1, Math.round(kmToPm / kmPerDay))} days will swap it if worn`);
    const p14 = Math.min(0.97, weibullP(kmOnPart, hEff, def.lifeKm, def.k, m));
    risks.push({
      code: def.code, name: def.name, category: def.category, p14, kmOnPart, lifeKm: def.lifeKm, batch: cp.batch, batchMult, why,
      action: p14 >= 0.25 ? `Replace ${def.name.toLowerCase()} at next hub visit (pre-load ${def.code})` : p14 >= 0.12 ? `Inspect ${def.name.toLowerCase()} at next PM` : "Monitor",
    });
  }
  risks.sort((a, b) => b.p14 - a.p14);
  const expectedFailures = risks.reduce((a, r) => a + r.p14, 0);
  const pAny = 1 - risks.reduce((a, r) => a * (1 - r.p14), 1);

  const sinceSvc = Math.max(0, s.odometer_km - s.km_at_last_service);
  const pmOverdueKm = Math.max(0, sinceSvc - PM_INTERVAL_KM);
  let health = 100;
  health -= Math.min(40, 26 * expectedFailures);
  health -= Math.min(14, pmOverdueKm / 150);
  if (s.battery_soh < 86) health -= Math.min(16, (86 - s.battery_soh) * 1.3);
  health -= Math.min(10, opts.repeats30 * 5);
  health -= Math.min(10, opts.complaintsSinceService * 3.5);
  health = Math.round(Math.max(5, Math.min(100, health)));
  const grade = health >= 85 ? "A" : health >= 70 ? "B" : health >= 55 ? "C" : "D";

  const gateWhy: string[] = [];
  let gate: ScooterModel["gate"] = "READY";
  const crit = risks.find((r) => SAFETY_CRITICAL.has(r.category) && r.p14 >= 0.45);
  if (crit) { gate = "HOLD"; gateWhy.push(`${crit.name}: ${Math.round(crit.p14 * 100)}% failure risk in ${HORIZON_DAYS}d (safety-critical)`); }
  if (opts.repeats30 >= 2) { gate = "HOLD"; gateWhy.push(`${opts.repeats30} repeat repairs in 30 days – root-cause review needed`); }
  if (s.battery_soh < 75) { gate = "HOLD"; gateWhy.push(`Battery health ${s.battery_soh}% is below the 75% safe minimum`); }
  if (gate !== "HOLD") {
    const warn = risks.find((r) => r.p14 >= 0.3);
    if (warn) { gate = "CHECK"; gateWhy.push(`${warn.name}: ${Math.round(warn.p14 * 100)}% risk – inspect before dispatch`); }
    if (pmOverdueKm > 500) { gate = "CHECK"; gateWhy.push(`PM overdue by ${Math.round(pmOverdueKm).toLocaleString("en-IN")} km`); }
    if (opts.complaintsSinceService > 0) { gate = "CHECK"; gateWhy.push(`${opts.complaintsSinceService} rider complaint(s) since last service`); }
  }
  const ELEC = new Set(["THR-SNS", "CTL-MAIN", "BAT-CON", "BMS-UNT", "HAL-SNS", "ELC-DCDC", "CHG-PRT"]);
  const lemon = opts.repeats90 >= 3 || [...opts.partSwaps120.entries()].some(([c, n]) => ELEC.has(c) && n >= 2);
  return { s, kmPerDay, ageDays, risks, expectedFailures, pAny, health, grade, gate, gateWhy, pmOverdueKm, repeats30: opts.repeats30, repeats90: opts.repeats90, complaintsSinceService: opts.complaintsSinceService, complaints14: opts.complaints14, lemon };
}

/** Roadside breakdown cost used in ROI figures: tow/recovery + lost rental days (illustrative). */
export const ROADSIDE_COST_INR = 450 + 1.5 * RENT_INR_PER_DAY;
export const PART_LIST = PARTS;
