import { getFleetModel, getHubs } from "@/lib/queries";
import { PageHead } from "@/components/ui";
import { FleetTable, type FleetRow } from "@/components/FleetTable";
import { fmtDate } from "@/components/ui";

export const dynamic = "force-dynamic";

export default async function Fleet({ searchParams }: { searchParams: Promise<{ city?: string; q?: string }> }) {
  const { city, q } = await searchParams;
  const [fm, hubs] = await Promise.all([getFleetModel(), getHubs()]);
  const rows: FleetRow[] = fm.models.map((m) => ({
    id: m.s.id, reg: m.s.reg_no, hub: m.s.hub_name, hubId: m.s.hub_id, city: m.s.city, area: m.s.area, model: m.s.model, rider: m.s.rider_name ?? "— unassigned —", platform: m.s.platform ?? "—",
    status: m.s.status, health: m.health, grade: m.grade, gate: m.gate, topRisk: m.risks[0]?.name ?? "—", topP: m.risks[0]?.p14 ?? 0,
    odo: m.s.odometer_km, soh: m.s.battery_soh, lastService: m.s.last_service_at ? fmtDate(m.s.last_service_at) : "—", lemon: m.lemon, pAny: m.pAny,
  }));
  return (
    <div>
      <PageHead eyebrow="Operations · Fleet inventory" title="200 scooters, one living record each" sub="Status is what an inventory shows. Health, dispatch gate and next-failure risk is what this adds. Click any scooter to open its lifetime health card." />
      <FleetTable rows={rows} hubs={hubs.map((h) => ({ id: h.id, name: h.name, city: h.city }))} initialCity={city} initialQuery={q ?? ""} />
    </div>
  );
}
