import { cache } from "react";
import { q } from "./db";
import { buildBatchIndex, modelScooter, type BatchIndex } from "./predict";
import type { CurrentPart, ScooterModel, ScooterRow } from "./types";
import { PART_BY_CODE, RENT_INR_PER_DAY } from "./catalog";

/** Demo clock: frozen at the seed time so the story stays consistent whenever the link is opened. */
export const getNow = cache(async () => {
  const [r] = await q(`select value from meta where key='demo_now'`);
  const [l] = await q(`select max(performed_at) m from service_events`);
  const a = new Date(r?.value ?? Date.now()), b = l?.m ? new Date(l.m) : a;
  return b > a ? b : a;
});

export const getHubs = cache(() => q(`select * from hubs order by array_position(array['Bengaluru','Mumbai','Hyderabad','Delhi'], city), id`));
export const getMechanics = cache(() => q(`select m.*, h.name hub_name from mechanics m join hubs h on h.id=m.hub_id order by m.hub_id, m.role desc, m.name`));

export const getScooters = cache(async (): Promise<ScooterRow[]> =>
  (await q(`select s.*, h.name hub_name, h.city, r.name rider_name, r.platform, r.tier
    from scooters s join hubs h on h.id=s.hub_id left join riders r on r.id=s.rider_id order by s.id`)).map((r) => ({
    ...r, battery_soh: Number(r.battery_soh), last_service_at: r.last_service_at ? new Date(r.last_service_at).toISOString() : null,
    commissioned_on: new Date(r.commissioned_on).toISOString().slice(0, 10),
  })) as ScooterRow[]);

const getCurrentParts = cache(async (): Promise<CurrentPart[]> =>
  (await q(`select distinct on (scooter_id, part_code) scooter_id, part_code, batch, odometer_km, replaced_at
    from service_parts where part_code <> 'BDY-PNL' order by scooter_id, part_code, replaced_at desc, id desc`)) as CurrentPart[]);

const getBatchStats = cache(() => q(`select p.part_code, p.prev_batch batch, count(*)::int n,
  count(*) filter (where p.reason in ('failure','repeat-fix'))::int fails,
  coalesce(sum(power(p.prev_life_km::float / c.life_km, c.weibull_k::float)),0)::float lam
  from service_parts p join parts_catalog c on c.code=p.part_code where p.prev_batch is not null and p.part_code <> 'BDY-PNL' group by 1,2`));

export type FleetModel = { now: Date; models: ScooterModel[]; byId: Map<string, ScooterModel>; batchIdx: BatchIndex };

export const getFleetModel = cache(async (): Promise<FleetModel> => {
  const [now, scooters, parts, batchStats, complaints, events, swapRows] = await Promise.all([
    getNow(), getScooters(), getCurrentParts(), getBatchStats(),
    q(`select scooter_id, category, reported_at, after_event_id from rider_complaints where severity >= 2`),
    q(`select scooter_id, category, performed_at, repeat_of from service_events where kind <> 'Commissioning'`),
    q(`select scooter_id, part_code, count(*)::int n from service_parts where reason in ('failure','repeat-fix') and replaced_at >= (select max(performed_at) - interval '120 days' from service_events) group by 1,2`),
  ]);
  const swapsBy = new Map<string, Map<string, number>>();
  for (const r of swapRows) (swapsBy.get(r.scooter_id) ?? swapsBy.set(r.scooter_id, new Map()).get(r.scooter_id)!).set(r.part_code, r.n);
  const sMap = new Map(scooters.map((s) => [s.id, s]));
  const batchIdx = buildBatchIndex(batchStats as any, parts, sMap);
  const partsBy = new Map<string, CurrentPart[]>();
  for (const p of parts) (partsBy.get(p.scooter_id) ?? partsBy.set(p.scooter_id, []).get(p.scooter_id)!).push(p);
  const D = 86400000;
  const models = scooters.map((s) => {
    const lastSvc = s.last_service_at ? new Date(s.last_service_at).getTime() : 0;
    const c14 = new Map<string, number>(); let c14n = 0, cSince = 0;
    for (const c of complaints) if (c.scooter_id === s.id) {
      const t = new Date(c.reported_at).getTime();
      if (now.getTime() - t < 14 * D && t <= now.getTime()) { c14.set(c.category, (c14.get(c.category) ?? 0) + 1); c14n++; }
      if (t > lastSvc) cSince++;
    }
    let r30 = 0, r90 = 0; const rc30 = new Map<string, number>(); const swaps = swapsBy.get(s.id) ?? new Map<string, number>();
    for (const e of events) if (e.scooter_id === s.id && e.repeat_of) {
      const age = now.getTime() - new Date(e.performed_at).getTime();
      if (age < 30 * D) { r30++; rc30.set(e.category, (rc30.get(e.category) ?? 0) + 1); }
      if (age < 90 * D) r90++;
    }
    return modelScooter({ s, parts: partsBy.get(s.id) ?? [], batchIdx, now, complaints14ByCat: c14, repeats30: r30, repeats90: r90, complaintsSinceService: cSince, complaints14: c14n, repeatsByCat30: rc30, partSwaps120: swaps });
  });
  return { now, models, byId: new Map(models.map((m) => [m.s.id, m])), batchIdx };
});

export async function getScooterDetail(id: string) {
  const [events, parts, complaints, mechs] = await Promise.all([
    q(`select e.*, m.name mech_name, sg.name signer_name from service_events e left join mechanics m on m.id=e.mechanic_id left join mechanics sg on sg.id=e.signed_off_by where e.scooter_id=$1 order by e.performed_at desc, e.id desc`, [id]),
    q(`select p.*, c.name part_name, c.category from service_parts p join parts_catalog c on c.code=p.part_code where p.scooter_id=$1 order by p.replaced_at desc, p.id desc`, [id]),
    q(`select * from rider_complaints where scooter_id=$1 order by reported_at desc`, [id]),
    getMechanics(),
  ]);
  return { events, parts, complaints, mechs };
}

export async function getOverviewStats() {
  const now = await getNow();
  const since = new Date(now.getTime() - 90 * 86400000).toISOString();
  const [ev, bb, weekly, cats, costs] = await Promise.all([
    q(`select count(*)::int n, count(*) filter (where repeat_of is not null)::int repeats, count(*) filter (where kind='Corrective')::int corrective,
        count(*) filter (where not test_ride)::int skipped, coalesce(sum(cost_inr),0)::bigint cost
        from service_events where performed_at >= $1 and kind <> 'Commissioning' and outcome <> 'in_progress'`, [since]),
    q(`select count(distinct after_event_id)::int n from rider_complaints where after_event_id is not null and hours_after_service <= 72 and reported_at >= $1`, [since]),
    q(`with e as (select id, date_trunc('week', performed_at) w, repeat_of from service_events where performed_at >= $1 and kind <> 'Commissioning' and outcome <> 'in_progress'),
        b as (select e.w, count(distinct c.after_event_id)::int bb from e join rider_complaints c on c.after_event_id=e.id and c.hours_after_service <= 72 group by e.w)
        select to_char(e.w,'YYYY-MM-DD') wk, count(*)::int events, count(*) filter (where e.repeat_of is not null)::int repeats, coalesce(max(b.bb),0)::int bb
        from e left join b on b.w=e.w group by e.w order by e.w`, [new Date(now.getTime() - 26 * 7 * 86400000).toISOString()]),
    q(`select category, count(*)::int n, coalesce(sum(cost_inr),0)::bigint cost from service_events where performed_at >= $1 and kind <> 'Commissioning' and category <> 'General' group by 1 order by 2 desc`, [since]),
    q(`select coalesce(sum(cost_inr),0)::bigint cost from service_events where kind <> 'Commissioning'`),
  ]);
  return { now, ev: ev[0], bb: bb[0].n as number, weekly, cats, lifetimeCost: Number(costs[0].cost) };
}

export async function getBatchTable() {
  const fm = await getFleetModel();
  const rows = [...fm.batchIdx.entries()].map(([k, v]) => {
    const [code, batch] = k.split("|"); const p = PART_BY_CODE[code];
    return { code, batch, part: p?.name ?? code, supplier: p?.supplier ?? "", category: p?.category ?? "", ...v };
  }).filter((r) => r.n >= 10 || r.live >= 20);
  return rows.sort((a, b) => b.mult - a.mult);
}

export async function getMechanicStats() {
  const now = await getNow();
  const since = new Date(now.getTime() - 120 * 86400000).toISOString();
  return q(`select m.id, m.name, m.role, h.name hub_name, h.id hub_id,
      count(e.id)::int events,
      count(*) filter (where e.test_ride)::int tested,
      count(*) filter (where e.repeat_of is not null)::int repeats,
      (select count(distinct c.after_event_id)::int from rider_complaints c join service_events e2 on e2.id=c.after_event_id where e2.mechanic_id=m.id and e2.performed_at >= $1 and c.hours_after_service <= 72) bb,
      coalesce(avg(e.labor_min),0)::int avg_labor, coalesce(sum(e.photos),0)::int photos
    from mechanics m join hubs h on h.id=m.hub_id
    left join service_events e on e.mechanic_id=m.id and e.performed_at >= $1 and e.kind <> 'Commissioning' and e.outcome <> 'in_progress'
    group by m.id, m.name, m.role, h.name, h.id order by h.id, m.role desc, m.name`, [since]);
}

export async function getHubStats() {
  const fm = await getFleetModel();
  const hubs = await getHubs();
  const now = fm.now.getTime();
  const since = new Date(now - 90 * 86400000).toISOString();
  const ev = await q(`select hub_id, count(*)::int n, count(*) filter (where repeat_of is not null)::int repeats, count(*) filter (where not test_ride)::int skipped,
    coalesce(sum(cost_inr),0)::bigint cost,
    (select count(distinct c.after_event_id)::int from rider_complaints c join service_events e2 on e2.id=c.after_event_id where e2.hub_id=e.hub_id and e2.performed_at >= $1 and c.hours_after_service <= 72) bb
    from service_events e where performed_at >= $1 and kind <> 'Commissioning' and outcome <> 'in_progress' group by hub_id`, [since]);
  return hubs.map((h) => {
    const ms = fm.models.filter((m) => m.s.hub_id === h.id);
    const e = ev.find((x) => x.hub_id === h.id) ?? { n: 0, repeats: 0, skipped: 0, cost: 0, bb: 0 };
    const down = ms.filter((m) => ["in_service", "awaiting_parts"].includes(m.s.status)).length;
    return {
      id: h.id as string, name: h.name as string, city: h.city as string, areas: (h.areas as string).split(", ").filter(Boolean), bays: h.bays as number, scooters: ms.length, ready: ms.filter((m) => m.s.status === "ready").length, rented: ms.filter((m) => m.s.status === "rented").length,
      down, avgHealth: Math.round(ms.reduce((a, m) => a + m.health, 0) / Math.max(1, ms.length)),
      hold: ms.filter((m) => m.gate === "HOLD").length, check: ms.filter((m) => m.gate === "CHECK").length,
      events: e.n as number, repeats: e.repeats as number, skipped: e.skipped as number, cost: Number(e.cost), bb: e.bb as number,
      expected14: ms.reduce((a, m) => a + m.expectedFailures, 0),
      revenueAtRiskPerDay: down * RENT_INR_PER_DAY,
    };
  });
}

// ---- Vehicle P&L (modelled, 90 days) ----
// Margin before service = revenue less energy/swap, insurance, payments and support (assumption). Service spend is then deducted.
export const PNL_DAYS = 90, PNL_UTIL = 0.8, PNL_CONTRIB = 0.85;
export async function getVehiclePnL() {
  const fm = await getFleetModel();
  const since = new Date(fm.now.getTime() - PNL_DAYS * 86400000).toISOString();
  const ev = await q(`select scooter_id, count(*) filter (where kind = 'PM')::int pm, count(*) filter (where kind <> 'PM')::int cor,
    count(*) filter (where repeat_of is not null)::int rep, coalesce(sum(cost_inr),0)::bigint cost
    from service_events where performed_at >= $1 and kind <> 'Commissioning' group by scooter_id`, [since]);
  const by = new Map(ev.map((e) => [e.scooter_id as string, e]));
  return fm.models.map((m) => {
    const e = by.get(m.s.id) ?? { pm: 0, cor: 0, rep: 0, cost: 0 };
    const downDays = e.pm * 0.5 + e.cor * 0.75 + e.rep * 0.5 + (["in_service", "awaiting_parts"].includes(m.s.status) ? 1.5 : 0);
    const gross = RENT_INR_PER_DAY * PNL_UTIL * (PNL_DAYS - downDays);
    const lostRent = RENT_INR_PER_DAY * PNL_UTIL * downDays;
    const serviceCost = Number(e.cost);
    const contribution = gross * PNL_CONTRIB - serviceCost;
    return { id: m.s.id, reg: m.s.reg_no, model: m.s.model, city: m.s.city, area: m.s.area, hub: m.s.hub_name, hubId: m.s.hub_id, lemon: m.lemon, health: m.health,
      jobs: e.pm + e.cor, repeats: e.rep, downDays, revenue: gross, lostRent, serviceCost, contribution };
  });
}

export const inr = (n: number) => "₹" + Math.round(n).toLocaleString("en-IN");
export const lakh = (n: number) => (n >= 1e7 ? `₹${(n / 1e7).toFixed(2)} Cr` : n >= 1e5 ? `₹${(n / 1e5).toFixed(1)} L` : inr(n));
