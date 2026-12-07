import { getBatchTable, getFleetModel, getHubStats, getMechanicStats, getNow, getVehiclePnL } from "@/lib/queries";
import { q } from "@/lib/db";
import { PART_BY_CODE } from "@/lib/catalog";

export const dynamic = "force-dynamic";
const esc = (v: unknown) => `"${String(v ?? "").replace(/"/g, '""')}"`;
const csv = (head: string[], rows: unknown[][]) => [head.join(","), ...rows.map((r) => r.map(esc).join(","))].join("\n");

export async function GET(_: Request, { params }: { params: Promise<{ kind: string }> }) {
  const { kind } = await params;
  let body = "";
  if (kind === "fleet") {
    const fm = await getFleetModel();
    body = csv(["scooter_id", "reg_no", "city", "area", "hub", "model", "status", "rider", "platform", "odometer_km", "battery_soh", "health", "grade", "dispatch_gate", "gate_reasons", "top_risk", "top_risk_p14", "expected_failures_14d", "repeats_30d", "lemon_watch", "last_service"],
      fm.models.map((m) => [m.s.id, m.s.reg_no, m.s.city, m.s.area, m.s.hub_name, m.s.model, m.s.status, m.s.rider_name, m.s.platform, m.s.odometer_km, m.s.battery_soh, m.health, m.grade, m.gate, m.gateWhy.join(" | "), m.risks[0].name, m.risks[0].p14.toFixed(2), m.expectedFailures.toFixed(2), m.repeats30, m.lemon, m.s.last_service_at]));
  } else if (kind === "service") {
    const now = await getNow();
    const rows = await q(`select e.id, e.scooter_id, e.performed_at, h.name hub, e.kind, e.category, e.symptom, e.diagnosis, e.action, e.labor_min, e.cost_inr, e.odometer_km, e.outcome, e.test_ride, e.photos, e.repeat_of, m.name mechanic, s.name signoff,
      (select string_agg(p.part_code||':'||p.batch, ' ') from service_parts p where p.event_id=e.id and p.reason<>'initial') parts
      from service_events e join hubs h on h.id=e.hub_id left join mechanics m on m.id=e.mechanic_id left join mechanics s on s.id=e.signed_off_by
      where e.kind<>'Commissioning' and e.performed_at >= $1 order by e.performed_at desc`, [new Date(now.getTime() - 90 * 86400000).toISOString()]);
    body = csv(["event_id", "scooter_id", "performed_at", "hub", "kind", "category", "symptom", "diagnosis", "action", "labor_min", "cost_inr", "odometer_km", "outcome", "test_ride", "photos", "repeat_of", "mechanic", "signoff", "parts_batches"],
      rows.map((r) => [r.id, r.scooter_id, new Date(r.performed_at).toISOString(), r.hub, r.kind, r.category, r.symptom, r.diagnosis, r.action, r.labor_min, r.cost_inr, r.odometer_km, r.outcome, r.test_ride, r.photos, r.repeat_of, r.mechanic, r.signoff, r.parts]));
  } else if (kind === "batches") {
    const rows = await getBatchTable();
    body = csv(["part_code", "part", "supplier", "batch", "early_failure_index", "retired_units", "failed_units", "expected_failures_by_catalogue", "units_in_field", "excess_failures", "unit_cost_inr", "claim_potential_inr"],
      rows.map((r) => { const ex = Math.max(0, r.fails - r.lam); return [r.code, r.part, r.supplier, r.batch, r.mult.toFixed(2), r.n, r.fails, r.lam.toFixed(1), r.live, ex.toFixed(1), PART_BY_CODE[r.code]?.cost ?? "", Math.round(ex * (PART_BY_CODE[r.code]?.cost ?? 0))]; }));
  } else if (kind === "risk") {
    const fm = await getFleetModel();
    const out: unknown[][] = [];
    for (const m of fm.models) for (const r of m.risks.filter((x) => x.p14 >= 0.2)) out.push([m.s.id, m.s.reg_no, m.s.hub_name, r.name, r.code, r.batch, r.p14.toFixed(2), Math.round(r.kmOnPart), r.action, r.why.join(" | ")]);
    out.sort((a, b) => Number(b[6]) - Number(a[6]));
    body = csv(["scooter_id", "reg_no", "hub", "component", "part_code", "batch", "p_fail_14d", "km_on_part", "action", "reasons"], out);
  } else if (kind === "mechanics") {
    const rows = await getMechanicStats();
    body = csv(["name", "role", "hub", "jobs_120d", "test_ride_compliance_pct", "repeat_repairs", "bounce_backs_72h", "avg_labor_min"],
      rows.map((m: any) => [m.name, m.role, m.hub_name, m.events, m.events ? Math.round((m.tested / m.events) * 100) : "", m.repeats, m.bb, m.avg_labor]));
  } else if (kind === "hubs") {
    const rows = await getHubStats();
    body = csv(["hub", "city", "areas_served", "scooters", "on_rent", "ready", "in_workshop", "hold", "check", "avg_health", "services_90d", "bounce_backs_90d", "test_ride_skipped_90d", "service_cost_90d_inr"], rows.map((h) => [h.name, h.city, h.areas.join("; "), h.scooters, h.rented, h.ready, h.down, h.hold, h.check, h.avgHealth, h.events, h.bb, h.skipped, h.cost]));
  } else if (kind === "pnl") {
    const rows = await getVehiclePnL();
    body = csv(["scooter_id", "reg_no", "city", "area", "hub", "health", "jobs_90d", "repeat_repairs_90d", "downtime_days_modelled", "revenue_inr", "rent_lost_to_downtime_inr", "service_cost_inr", "contribution_after_service_inr", "lemon_watch"],
      rows.map((r) => [r.id, r.reg, r.city, r.area, r.hub, r.health, r.jobs, r.repeats, r.downDays.toFixed(2), Math.round(r.revenue), Math.round(r.lostRent), r.serviceCost, Math.round(r.contribution), r.lemon]));
  } else if (kind === "complaints") {
    const rows = await q(`select c.id, c.scooter_id, c.reported_at, c.category, c.text, c.severity, c.after_event_id, c.hours_after_service from rider_complaints c order by reported_at desc limit 3000`);
    body = csv(["id", "scooter_id", "reported_at", "category", "text", "severity", "after_service_event", "hours_after_service"], rows.map((r) => [r.id, r.scooter_id, new Date(r.reported_at).toISOString(), r.category, r.text, r.severity, r.after_event_id, r.hours_after_service]));
  } else return new Response("Unknown export", { status: 404 });
  return new Response("﻿" + body, { headers: { "content-type": "text/csv; charset=utf-8", "content-disposition": `attachment; filename="bounce-healthos-${kind}.csv"` } });
}
