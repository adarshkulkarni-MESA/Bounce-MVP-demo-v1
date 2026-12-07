import { computeIdeas, BASE } from "../lib/ideas";
const f = (n: number) => (n >= 1e7 ? (n / 1e7).toFixed(2) + " Cr" : (n / 1e5).toFixed(1) + " L");
for (const fleet of [15000, 25000, 50000]) {
  const r = computeIdeas({ ...BASE, fleet });
  console.log(`\nFLEET ${fleet}`);
  for (const i of r.ideas) console.log(`#${i.id} capex ${f(i.capexTotal)} benefit ${f(i.benefit)} opex ${f(i.opexTotal)} net ${f(i.net)} payback ${i.paybackMonths.toFixed(1)}m yr1 ${f(i.year1)}  | ${i.benefits.map((b) => f(b.value)).join(" + ")}`);
  const t = r.total; console.log(`TOTAL capex ${f(t.capex)} benefit ${f(t.benefit)} overlap -${f(t.overlap)} opex ${f(t.opex)} net ${f(t.net)} payback ${t.paybackMonths.toFixed(1)}m yr1 ${f(t.year1)}`);
}
