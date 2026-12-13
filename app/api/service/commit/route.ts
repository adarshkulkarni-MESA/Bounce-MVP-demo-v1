import { NextResponse } from "next/server";
import { z } from "zod";
import { q } from "@/lib/db";
import { PART_BY_CODE, LABOR_INR_PER_MIN, CATEGORIES } from "@/lib/catalog";
import { getNow } from "@/lib/queries";

const Body = z.object({
  // the DB returns bigserial ids as strings, so accept "13" as well as 13
  runId: z.preprocess((v) => (v === null || v === undefined || v === "" ? undefined : Number(v)), z.number().int().optional()),
  scooterId: z.string().regex(/^SC-\d{4}$/),
  mechanicId: z.string().regex(/^M-\d{3}$/),
  signerId: z.string().regex(/^M-\d{3}$/).nullable(),
  kind: z.enum(["PM", "Corrective", "Accident repair"]),
  category: z.enum([...CATEGORIES, "General"] as [string, ...string[]]),
  symptom: z.string().min(2).max(200), diagnosis: z.string().min(1).max(240), action: z.string().min(1).max(240),
  laborMin: z.number().int().min(5).max(480), testRide: z.boolean(), outcome: z.enum(["fixed", "not_fixed", "in_progress"]),
  odometer: z.number().int().min(0).max(300000), photos: z.number().int().min(0).max(10),
  parts: z.array(z.object({ code: z.string(), qty: z.number().int().min(1).max(4), batch: z.string().min(1).max(30) })).max(8),
  edited: z.boolean().default(false),
});

export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid input", issues: p.error.issues.slice(0, 3) }, { status: 400 });
  const b = p.data;
  for (const x of b.parts) if (!PART_BY_CODE[x.code]) return NextResponse.json({ error: `Unknown part ${x.code}` }, { status: 400 });
  // governance: corrective / accident work needs a senior sign-off, and a test ride before it can be released
  const [mech] = await q(`select id, hub_id from mechanics where id=$1`, [b.mechanicId]);
  if (!mech) return NextResponse.json({ error: "Unknown mechanic" }, { status: 400 });
  if (b.kind !== "PM") {
    if (!b.signerId) return NextResponse.json({ error: "Senior sign-off required for corrective / accident work" }, { status: 422 });
    const [s] = await q(`select role from mechanics where id=$1`, [b.signerId]);
    if (!s || s.role === "Technician") return NextResponse.json({ error: "Sign-off must be a Senior Mechanic or Executive Ops Lead" }, { status: 422 });
  }
  const [sc] = await q(`select id, hub_id, odometer_km from scooters where id=$1`, [b.scooterId]);
  if (!sc) return NextResponse.json({ error: "Unknown scooter" }, { status: 404 });
  if (b.odometer < sc.odometer_km) return NextResponse.json({ error: "Odometer cannot go backwards" }, { status: 422 });

  const now = await getNow();
  const when = new Date(now.getTime() + 2 * 60000); // demo clock advances 2 minutes per committed entry
  const [n] = await q(`select count(*)::int c from service_events`);
  const evId = `SV-${String(100000 + n.c + 1).slice(1).padStart(6, "0")}`;
  const cost = b.parts.reduce((a, x) => a + PART_BY_CODE[x.code].cost * x.qty, 0) + Math.round(b.laborMin * LABOR_INR_PER_MIN);

  const hist = await q(`select id, category, performed_at from service_events where scooter_id=$1 and category=$2 and kind<>'Commissioning' order by performed_at desc limit 1`, [b.scooterId, b.category]);
  const repeatOf = hist[0] && b.category !== "General" && when.getTime() - new Date(hist[0].performed_at).getTime() < 7 * 86400000 ? hist[0].id : null;
  await q(`insert into service_events (id, scooter_id, performed_at, hub_id, mechanic_id, signed_off_by, kind, category, symptom, diagnosis, action, labor_min, cost_inr, odometer_km, outcome, test_ride, photos, repeat_of, source)
    values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11,$12,$13,$14,$15,$16,$17,$18,'agent')`,
    [evId, b.scooterId, when.toISOString(), sc.hub_id, b.mechanicId, b.signerId, b.kind, b.category, b.symptom, b.diagnosis, b.action, b.laborMin, cost, b.odometer, b.outcome, b.testRide, b.photos, repeatOf]);
  for (const x of b.parts) {
    const [prev] = await q(`select batch, odometer_km from service_parts where scooter_id=$1 and part_code=$2 order by replaced_at desc, id desc limit 1`, [b.scooterId, x.code]);
    await q(`insert into service_parts (event_id, scooter_id, part_code, qty, unit_cost, batch, replaced_at, odometer_km, reason, prev_batch, prev_life_km) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,$10,$11)`,
      [evId, b.scooterId, x.code, x.qty, PART_BY_CODE[x.code].cost, x.batch, when.toISOString(), b.odometer, b.kind === "PM" ? "preventive" : "failure", prev?.batch ?? null, prev ? Math.max(0, b.odometer - prev.odometer_km) : null]);
  }
  const status = b.outcome === "fixed" && b.testRide ? "ready" : b.outcome === "fixed" ? "in_service" : b.outcome === "not_fixed" ? "in_service" : "awaiting_parts";
  await q(`update scooters set odometer_km=$2, last_service_at=$3, km_at_last_service = case when $4 then $2 else km_at_last_service end, status=$5 where id=$1`, [b.scooterId, b.odometer, when.toISOString(), b.kind === "PM", status]);
  if (b.runId) await q(`update agent_runs set committed=true, edited=$2 where id=$1`, [b.runId, b.edited]);
  return NextResponse.json({ ok: true, eventId: evId, cost, status, repeatOf });
}
