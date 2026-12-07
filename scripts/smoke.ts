import { getFleetModel, getOverviewStats, getBatchTable } from "../lib/queries";
(async () => {
  const fm = await getFleetModel();
  const g = (x: string) => fm.models.filter((m) => m.gate === x).length;
  console.log("gates", { READY: g("READY"), CHECK: g("CHECK"), HOLD: g("HOLD") }, "lemons", fm.models.filter((m) => m.lemon).length);
  console.log("avg health", Math.round(fm.models.reduce((a, m) => a + m.health, 0) / 200), "E[fail14]", fm.models.reduce((a, m) => a + m.expectedFailures, 0).toFixed(1));
  const grades = { A: 0, B: 0, C: 0, D: 0 } as any; fm.models.forEach((m) => grades[m.grade]++); console.log(grades);
  const top = [...fm.models].sort((a, b) => a.health - b.health).slice(0, 3).map((m) => ({ id: m.s.id, h: m.health, gate: m.gate, r: m.risks.slice(0, 2).map((r) => `${r.code}:${Math.round(r.p14 * 100)}% x${r.batchMult.toFixed(1)} ${r.batch}`) }));
  console.log(JSON.stringify(top, null, 1));
  console.log((await getBatchTable()).slice(0, 6).map((b) => `${b.code} ${b.batch} mult=${b.mult.toFixed(2)} n=${b.n} f=${b.fails} live=${b.live} lam=${b.lam.toFixed(1)}`));
  const o = await getOverviewStats(); console.log(o.ev, o.bb, o.weekly.slice(-3));
})();
