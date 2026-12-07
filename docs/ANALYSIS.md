# Case analysis — Bounce: scaling to 50,000 scooters with loyal riders

## Verdict on the health-card + service-log-agent idea
**Worth building, with three corrections.**

What holds up
- The 1–2-day "bounce-back" observed at the hub is exactly what a lifetime record + release gate targets: repeat repairs, parts replaced too recently, and bad supplier batches become visible *before* the scooter is re-rented.
- It's the data foundation for ideas #3 and #5 below. Without structured service data, no later AI idea works.
- Cheap: ~₹52 L capex at 15k scooters, payback ≈ 8 months on stated assumptions (≈ 4 months at 25k, ≈ 2 at 50k).

What to change (realist feedback)
1. **Don't make the rider-facing card the product — make the *mechanic-facing release gate* the product.** Riders rarely act on a service history; the money is in not re-renting a scooter that will fail. The rider view is a trust/retention add-on.
2. **Entry burden decides everything.** If mechanics type long notes, data quality collapses. Voice/photo + agent structuring + senior sign-off is the mitigation; kill the pilot if capture < 70 % of jobs after 30 days.
3. **Prediction needs data you don't have yet.** v0 is an explainable hazard model; expect real predictive value only after ~8+ weeks of structured logs. Sell it as "repeat/batch detection first, prediction second".

## Top 5 ideas (₹, at 15,000 scooters; assumptions in `lib/ideas.ts`)
| # | Idea | Capex | Annual net benefit | Payback | Confidence |
|---|---|---|---|---|---|
| 1 | Fix-It-Once Health Card + Service-Log Agent | ₹52 L | ₹81 L | 7.7 mo | High |
| 2 | Rider churn early-warning + retention agent | ₹18 L | ₹11.5 L | 18.8 mo | Medium |
| 3 | Hub workshop optimizer (parts pre-positioning, job queue) | ₹58 L | ₹39 L | 17.8 mo | Medium |
| 4 | Multilingual rider-care agent (WhatsApp + voice) | ₹30 L | ₹66 L | 5.5 mo | High |
| 5 | Utilization & expansion engine | ₹35 L | ₹85 L | 5.0 mo | Low |
| | **Portfolio** (after 15 % overlap haircut) | ₹1.93 Cr | ₹2.61 Cr | 8.9 mo | |

At 25k scooters portfolio payback ≈ 5.4 months; at 50k ≈ 3.2 months. Benefits are counted on contribution margin (70 % of ₹260/day) and only for the share of recovered scooter-days that convert to rented days (70 %).
Every idea has a pilot design, KPI and kill criterion in the Strategy tab. Suggested order: **#1 → #4 in parallel → #3 → #5 → #2**.

## FleetOS-style inventory tool — gap analysis
The reference `ops.demo.fleetos.bike/inventory` is OTP-gated and could not be inspected. The gap table in `/strategy` is therefore a **hypothesis** about what a typical fleet-inventory tool covers (asset list, status, location, basic maintenance) versus what this MVP adds:
per-part lifetime history with batch/supplier, repeat-repair and bounce-back metrics, probabilistic 14-day failure risk, dispatch gate, mechanic-note → structured-entry agent with guardrails, lemon/batch watchlist, rider-facing card.
**Input needed:** screenshots of the FleetOS pages to turn the hypothesis into a verified comparison.

## FleetEase.ai (Zypp Electric) — competitor check
FleetEase.ai is Zypp Electric's fleet platform, launched Dec 2025. Its site is a client-rendered app (only the title/metadata were readable), so this uses launch press coverage; all metrics are company claims.
- **They offer (public claims):** unified dashboard, live GPS tracking, predictive-maintenance alerts, battery optimisation, driver-behaviour analytics, automated dispatch / settlements / vendor workflows, per-vehicle P&L as a goal, 2W/3W/4W and ICE support, a franchise program with bundled hardware + SIM, and reported 30% downtime reduction / 25% cost saving on 20,000–30,000 vehicles.
- **Not described publicly (not proof of absence):** structured service ledger, part/supplier-batch genealogy, bounce-back and first-time-fix metrics, release gate, mechanic-note AI agent, mechanic scorecards, rider-facing health card.
- **Difference:** same category, different centre of gravity: theirs is breadth (telematics + trips + payments); ours is workshop and parts memory.
- **Can we build the same things?** Software-only parts (dashboard, per-vehicle P&L, maintenance scheduling, settlements) yes, in weeks; the P&L is built (`/economics`). Hardware-dependent parts (GPS, driver behaviour, battery optimisation) need devices or a vehicle-data feed; Bounce, as the scooter maker, can read controller/BMS data natively. Recommendation: do not clone breadth; win on service quality and parts intelligence, then feed telematics into the same risk model. Running service, parts and rider data on a competitor's platform is a strategic risk.

## Cities and areas (demo data)
9 hubs in 4 cities: Bengaluru (Koramangala, Whitefield, Yelahanka), Mumbai (Andheri, Powai), Hyderabad (Gachibowli, Madhapur), Delhi (Saket, Dwarka). Each hub serves 4–5 named localities; every scooter carries its area. Filters on Fleet Inventory, grouped view on Hubs & Mechanics, city pulse on the Command Center.

## Data & model
Schema: `meta, hubs, mechanics, riders, parts_catalog, scooters, service_events, service_parts, rider_complaints, agent_runs` (`scripts/schema.sql`).
Model: Weibull hazard per component, PM-aware exposure, supplier-batch multiplier `(failures+2)/(Σ(km/life)^k+2)` clamped 0.5–3.5, rider-complaint modifiers → health score 0–100, grade A–D, gate READY/CHECK/HOLD.

## Governance
Human-in-the-loop commit, audit log of every agent run, catalogue-only parts, prompt-injection flagging, synthetic data, disclosed non-affiliation, public write endpoints are demo-only (add auth before any real data).
