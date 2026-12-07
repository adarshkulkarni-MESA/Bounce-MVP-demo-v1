import { getFleetModel, getMechanics, getScooterDetail } from "@/lib/queries";
import { q } from "@/lib/db";
import { PageHead, Pill } from "@/components/ui";
import { ServiceDesk, type DeskMech, type DeskScooter } from "@/components/ServiceDesk";

export const dynamic = "force-dynamic";

export default async function Service({ searchParams }: { searchParams: Promise<{ scooter?: string }> }) {
  const sp = await searchParams;
  const [fm, mechs, last] = await Promise.all([getFleetModel(), getMechanics(),
    q(`select distinct on (scooter_id) scooter_id, kind, category, action from service_events where kind<>'Commissioning' order by scooter_id, performed_at desc`)]);
  const lastBy = new Map(last.map((l: any) => [l.scooter_id, `${l.kind}/${l.category} – ${l.action}`.slice(0, 60)]));
  const scooters: DeskScooter[] = fm.models.map((m) => ({ id: m.s.id, reg: m.s.reg_no, hub: m.s.hub_name, hubId: m.s.hub_id, rider: m.s.rider_name ?? "unassigned", health: m.health, gate: m.gate, top: m.risks[0].name, topP: m.risks[0].p14, odo: m.s.odometer_km, last: lastBy.get(m.s.id) ?? "—" }));
  const dm: DeskMech[] = mechs.map((m: any) => ({ id: m.id, name: m.name, role: m.role, hubId: m.hub_id }));
  const live = !!process.env.ANTHROPIC_API_KEY;
  void getScooterDetail;
  return (
    <div>
      <PageHead eyebrow="Workshop · Service Desk" title="Speak the fix. The agent writes the record." sub="The mechanic dictates or types what was done. The agent structures it, checks it against the scooter’s lifetime history, prices it from the catalogue and flags repeats and risky batches — a senior signs it off." right={<Pill tone={live ? "good" : "warn"}>{live ? "Engine: Claude (live)" : "Engine: rules fallback (set ANTHROPIC_API_KEY for Claude)"}</Pill>} />
      <ServiceDesk scooters={scooters} mechs={dm} initial={sp.scooter} />
    </div>
  );
}
