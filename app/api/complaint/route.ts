import { NextResponse } from "next/server";
import { z } from "zod";
import { q } from "@/lib/db";
import { getNow } from "@/lib/queries";
import { CATEGORIES } from "@/lib/catalog";

const Body = z.object({ scooterId: z.string().regex(/^SC-\d{4}$/), category: z.enum(CATEGORIES as unknown as [string, ...string[]]), text: z.string().min(2).max(200), severity: z.number().int().min(1).max(3) });
export async function POST(req: Request) {
  const p = Body.safeParse(await req.json().catch(() => null));
  if (!p.success) return NextResponse.json({ error: "Invalid input" }, { status: 400 });
  const b = p.data;
  const [sc] = await q(`select id, rider_id from scooters where id=$1`, [b.scooterId]);
  if (!sc) return NextResponse.json({ error: "Unknown scooter" }, { status: 404 });
  const now = await getNow();
  const when = new Date(now.getTime() + 60000);
  const [last] = await q(`select id, performed_at from service_events where scooter_id=$1 and kind<>'Commissioning' order by performed_at desc limit 1`, [b.scooterId]);
  const hrs = last ? (when.getTime() - new Date(last.performed_at).getTime()) / 3600000 : null;
  const link = last && hrs !== null && hrs <= 72;
  const [c] = await q(`select count(*)::int c from rider_complaints`);
  const id = `CP-${String(2000000 + c.c + 1).slice(1)}`;
  await q(`insert into rider_complaints (id, scooter_id, rider_id, reported_at, category, text, severity, after_event_id, hours_after_service, resolved) values ($1,$2,$3,$4,$5,$6,$7,$8,$9,false)`,
    [id, b.scooterId, sc.rider_id, when.toISOString(), b.category, b.text, b.severity, link ? last.id : null, link ? Math.round(hrs! * 10) / 10 : null]);
  return NextResponse.json({ ok: true, id, linkedToService: link ? last.id : null });
}
