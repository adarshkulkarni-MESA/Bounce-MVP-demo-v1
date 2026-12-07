import { getFleetModel, getScooterDetail } from "@/lib/queries";
import { PageHead, ago } from "@/components/ui";
import { RiderApp, type RiderScooter } from "@/components/RiderApp";

export const dynamic = "force-dynamic";

export default async function Rider() {
  const fm = await getFleetModel();
  const pick = fm.models.filter((m) => m.s.rider_name && m.s.status === "rented").sort((a, b) => b.health - a.health);
  const chosen = [...pick.slice(0, 3), ...pick.slice(Math.floor(pick.length / 2), Math.floor(pick.length / 2) + 2), ...pick.slice(-3)];
  const details = await Promise.all(chosen.map((m) => getScooterDetail(m.s.id)));
  const list: RiderScooter[] = chosen.map((m, i) => {
    const d = details[i]; const ev = d.events.find((e: any) => e.kind !== "Commissioning" && e.outcome !== "in_progress");
    const recent = d.parts.filter((p: any) => p.reason !== "initial" && fm.now.getTime() - new Date(p.replaced_at).getTime() < 30 * 86400000).slice(0, 3).map((p: any) => `${p.part_name}`);
    const cr = (c: string) => !m.risks.some((r) => r.category === c && r.p14 >= 0.3);
    return { id: m.s.id, reg: m.s.reg_no, rider: m.s.rider_name!, platform: m.s.platform!, grade: m.grade, health: m.health, hub: m.s.hub_name.replace(" Hub", ""), lastService: ev ? `${ago(ev.performed_at, fm.now)} · ${ev.kind}` : "—", lastLine: ev ? ev.action : "", checks: [{ label: "Brakes", ok: cr("Brakes") }, { label: "Tyres", ok: cr("Tyres") }, { label: "Battery " + m.s.battery_soh + "%", ok: m.s.battery_soh >= 80 }, { label: "Throttle & motor", ok: cr("Motor & Controller") }], newParts: recent, odo: m.s.odometer_km };
  });
  return (
    <div>
      <PageHead eyebrow="Rider · App preview" title="The same health card, in the rider’s pocket" sub="A trust badge on the way in, a one-tap “something feels off” on the way out. Feeds the workshop before the breakdown." />
      <RiderApp list={list} />
    </div>
  );
}
