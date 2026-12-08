"use client";
import { useMemo, useState } from "react";
import Link from "next/link";
import { GateBadge, GradeBadge, StatusBadge, Ring } from "./ui";

export type FleetRow = {
  id: string; reg: string; hub: string; hubId: string; city: string; area: string; model: string; rider: string; platform: string; status: string;
  health: number; grade: "A" | "B" | "C" | "D"; gate: "READY" | "CHECK" | "HOLD"; topRisk: string; topP: number; odo: number; soh: number;
  lastService: string; lemon: boolean; pAny: number;
};
type SortKey = "id" | "health" | "topP" | "odo" | "soh";

export function FleetTable({ rows, hubs, initialCity = "all", initialQuery = "" }: { rows: FleetRow[]; hubs: { id: string; name: string; city: string }[]; initialCity?: string; initialQuery?: string }) {
  const cities = useMemo(() => [...new Set(rows.map((r) => r.city))], [rows]);
  const [qs, setQs] = useState(initialQuery);
  const [city, setCity] = useState(cities.includes(initialCity) ? initialCity : "all");
  const [area, setArea] = useState("all");
  const [hub, setHub] = useState("all");
  const areas = useMemo(() => [...new Set(rows.filter((r) => city === "all" || r.city === city).map((r) => r.area))].sort(), [rows, city]);
  const cityHubs = hubs.filter((h) => city === "all" || h.city === city);
  const [model, setModel] = useState("all");
  const models = useMemo(() => [...new Set(rows.map((r) => r.model))].sort(), [rows]);
  const [status, setStatus] = useState("all");
  const [gate, setGate] = useState("all");
  const [lemon, setLemon] = useState(false);
  const [sort, setSort] = useState<{ k: SortKey; d: 1 | -1 }>({ k: "health", d: 1 });
  const [page, setPage] = useState(0);
  const PER = 25;

  const filtered = useMemo(() => {
    const t = qs.trim().toLowerCase();
    const f = rows.filter((r) => (city === "all" || r.city === city) && (area === "all" || r.area === area) && (hub === "all" || r.hubId === hub) && (model === "all" || r.model === model) && (status === "all" || r.status === status) && (gate === "all" || r.gate === gate) && (!lemon || r.lemon)
      && (!t || [r.id, r.reg, r.rider, r.topRisk, r.platform, r.area, r.city, r.model].some((x) => x.toLowerCase().includes(t))));
    return f.sort((a, b) => ((a[sort.k] as any) > (b[sort.k] as any) ? 1 : -1) * sort.d);
  }, [rows, qs, city, area, hub, model, status, gate, lemon, sort]);
  const pages = Math.ceil(filtered.length / PER);
  const view = filtered.slice(page * PER, page * PER + PER);

  const exportCsv = () => {
    const head = ["scooter_id", "reg_no", "city", "area", "hub", "model", "status", "health", "grade", "dispatch_gate", "top_risk", "top_risk_prob_14d", "odometer_km", "battery_soh", "last_service", "lemon_watch"];
    const lines = [head.join(",")].concat(filtered.map((r) => [r.id, r.reg, r.city, r.area, r.hub, r.model, r.status, r.health, r.grade, r.gate, r.topRisk, r.topP.toFixed(2), r.odo, r.soh, r.lastService, r.lemon].map((v) => `"${String(v).replace(/"/g, '""')}"`).join(",")));
    const a = document.createElement("a");
    a.href = URL.createObjectURL(new Blob([lines.join("\n")], { type: "text/csv" }));
    a.download = `fleet-health-${filtered.length}-scooters.csv`; a.click();
  };
  const th = (k: SortKey, label: string) => (
    <th className="cursor-pointer select-none" onClick={() => setSort((s) => ({ k, d: s.k === k ? (-s.d as 1 | -1) : 1 }))}>{label}{sort.k === k ? (sort.d === 1 ? " ↑" : " ↓") : ""}</th>
  );
  const sel = "rounded-lg border border-line bg-[#121110] px-3 py-2 text-[13px] outline-none focus:border-brand/50";
  const reset = () => setPage(0);

  return (
    <div>
      <div className="mb-4 flex flex-wrap items-center gap-2.5">
        <input value={qs} onChange={(e) => { setQs(e.target.value); reset(); }} placeholder="Search id, reg no, rider, risk…" className={`${sel} w-64`} />
        <select className={sel} value={city} onChange={(e) => { setCity(e.target.value); setArea("all"); setHub("all"); reset(); }}><option value="all">All cities</option>{cities.map((c) => <option key={c} value={c}>{c}</option>)}</select>
        <select className={sel} value={area} onChange={(e) => { setArea(e.target.value); reset(); }}><option value="all">All areas</option>{areas.map((a) => <option key={a} value={a}>{a}</option>)}</select>
        <select className={sel} value={hub} onChange={(e) => { setHub(e.target.value); reset(); }}><option value="all">All hubs</option>{cityHubs.map((h) => <option key={h.id} value={h.id}>{h.name}</option>)}</select>
        <select className={sel} value={model} onChange={(e) => { setModel(e.target.value); reset(); }}><option value="all">All models</option>{models.map((m) => <option key={m} value={m}>{m}</option>)}</select>
        <select className={sel} value={status} onChange={(e) => { setStatus(e.target.value); reset(); }}><option value="all">All statuses</option><option value="rented">On rent</option><option value="ready">Ready</option><option value="in_service">In workshop</option><option value="awaiting_parts">Awaiting parts</option></select>
        <select className={sel} value={gate} onChange={(e) => { setGate(e.target.value); reset(); }}><option value="all">All dispatch gates</option><option value="READY">READY</option><option value="CHECK">CHECK</option><option value="HOLD">HOLD</option></select>
        <label title="Scooters fixed 3+ times in 90 days, or with electronics replaced again and again (a “lemon”)" className="flex cursor-pointer items-center gap-2 rounded-lg border border-line px-3 py-2 text-[13px]"><input type="checkbox" checked={lemon} onChange={(e) => { setLemon(e.target.checked); reset(); }} className="accent-brand" />Repeat-trouble only</label>
        <div className="ml-auto flex items-center gap-3 text-[12px] text-mute"><span className="num">{filtered.length} of {rows.length}</span><button onClick={exportCsv} className="rounded-lg border border-brand/40 px-3 py-2 text-[13px] text-brand hover:bg-brand/10">Export CSV</button></div>
      </div>
      <div className="glass overflow-hidden p-0">
        <div className="overflow-x-auto">
          <table className="bx">
            <thead><tr>{th("id", "Scooter")}<th>City · Area</th><th>Rider</th><th>Status</th>{th("health", "Health")}<th>Gate</th>{th("topP", "Likely to fail next (14 days)")}{th("odo", "Km run")}{th("soh", "Battery health")}<th>Last service</th></tr></thead>
            <tbody>
              {view.map((r) => (
                <tr key={r.id}>
                  <td><Link href={`/scooters/${r.id}`} className="font-medium text-white hover:text-brand">{r.id}</Link><div className="text-[11px] text-mute">{r.reg} · <span className="whitespace-nowrap">{r.model}</span>{r.lemon && <span className="ml-1.5 text-amber">● repeat trouble</span>}</div></td>
                  <td className="text-[#d6d0c2]">{r.city}<div className="text-[11px] text-mute">{r.area} · {r.hub}</div></td>
                  <td>{r.rider}<div className="text-[11px] text-mute">{r.platform}</div></td>
                  <td><StatusBadge s={r.status} /></td>
                  <td><div className="flex items-center gap-2"><Ring value={r.health} size={30} stroke={3.5} /><GradeBadge g={r.grade} /></div></td>
                  <td><GateBadge g={r.gate} /></td>
                  <td>{r.topRisk}<div className="num text-[11px] text-mute">{Math.round(r.topP * 100)}% in 14 days</div></td>
                  <td className="num">{r.odo.toLocaleString("en-IN")} km</td>
                  <td className={`num ${r.soh < 80 ? "text-amber" : ""}`}>{r.soh}%</td>
                  <td className="text-[12px] text-mute">{r.lastService}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
        <div className="flex items-center justify-between border-t border-line px-4 py-3 text-[12px] text-mute">
          <span>Page {page + 1} / {Math.max(1, pages)}</span>
          <div className="flex gap-2"><button disabled={page === 0} onClick={() => setPage(page - 1)} className="rounded-md border border-line px-3 py-1 disabled:opacity-30">Prev</button><button disabled={page + 1 >= pages} onClick={() => setPage(page + 1)} className="rounded-md border border-line px-3 py-1 disabled:opacity-30">Next</button></div>
        </div>
      </div>
    </div>
  );
}
