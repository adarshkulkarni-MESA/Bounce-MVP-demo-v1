# Bounce HealthOS — Demo MVP v1

Concept demo for the Mesa BSL case *"Bounce: Scaling to 50,000 Scooters with Loyal Riders"*.
One lifetime **health card per scooter**, filled by an **AI service-log agent** from the mechanic's note,
with a reliability model that predicts the next failure — plus the leadership, workshop, parts and rider views around it.

> **Synthetic data.** 200 invented scooters in three speed variants (25 / 45 / 65 km/h), 9 hubs in 4 cities (Bengaluru, Mumbai, Hyderabad, Delhi), ~2 years of invented service history, frozen "demo clock" (7 Dec 2026).
> Not affiliated with Bounce. No login (direct link) and public write endpoints — **demo only**.

## What's inside

| Area | Route | What it does |
|---|---|---|
| Command Center | `/` | Fleet KPIs, hotspot scooter, bounce-back rate, dispatch gate counts |
| Fleet Inventory | `/fleet`, `/scooters/[id]` | 200 scooters, city / area / hub filters, per-scooter health card, timeline, parts, predictions |
| Hubs & Mechanics | `/ops` | Hubs grouped by city with the areas each serves; mechanic scorecards |
| Vehicle P&L | `/economics` | Modelled per-scooter revenue, service spend, rent lost to downtime, contribution; by city and hub; CSV export |
| Parts & Batches | `/parts` | Supplier-batch failure index, lemon watchlist |
| Service Desk · AI Agent | `/service` | Paste/dictate a mechanic note → structured entry → human commit. Photo capture option (client preview only) |
| Risk Radar | `/risk` | 14-day failure probabilities, dispatch gate READY / CHECK / HOLD |
| Rider App Preview | `/rider` | What the rider sees: health card, complaint button |
| Reports & Exports | `/reports`, `/reports/brief` | CSV exports + printable leadership brief |
| Case & ROI (footer link) | `/strategy` | Top-5 ideas with ROI calculator; gap tables vs. FleetOS (hypothesis) and FleetEase.ai (public claims) |

UI: Bounce-yellow-on-warm-black dynamic theme, one department-grouped sidebar (Log a service button, scooter search on `/`), intro splash with the real Bounce scooter photo (`public/bounce-scooter.png`, cut out to transparent) popping up, and a right→left sweep on every tab change (reduced-motion respected).

## Stack
Next.js 16 (App Router) · React 19 · Tailwind v4 · motion · Neon serverless Postgres · Vercel (region `sin1`).

## Run locally
```bash
npm install
cp .env.example .env.local        # set DATABASE_URL (Neon pooled string)
set -a; . ./.env.local; set +a
npx tsx scripts/schema.ts         # create tables
npx tsx scripts/seed.ts           # seed 200 scooters (deterministic)
npm run dev
```

## Env vars
- `DATABASE_URL` — required.
- `ANTHROPIC_API_KEY` — optional. Enables the live Claude agent (structured output, default `claude-opus-5-5`, override with `ANTHROPIC_MODEL`). Without it the agent runs a deterministic rules parser with the same guardrails.

## Agent guardrails
Catalogue-only parts · cost priced from the catalogue (never from the model) · senior sign-off for non-PM jobs · odometer can't go backwards ·
flags for repeat repair, recently replaced part, risky batch, missing test ride, high-value part, instruction-like text · human commits every entry · every run logged in `agent_runs`.

## Honest limits
- The reliability model (per-component Weibull hazard, batch multiplier, rider-complaint modifiers) is explainable but **not back-tested** — there is no real data yet.
- ROI figures are built on stated assumptions (see `lib/ideas.ts`, editable in the UI); replace with Bounce actuals.
- Photo capture is a UI placeholder; videos are replaced by animated transitions (drop real clips in `public/`).
- Parts are priced at an assumed OEM transfer cost (55% of retail, `lib/catalog.ts`); Vehicle P&L revenue, utilisation, margin and downtime days are assumptions.

See [`docs/ANALYSIS.md`](docs/ANALYSIS.md) for the case analysis, top-5 ideas and the verdict on the health-card idea.

## Deploy (Vercel)
Import the repo, set `DATABASE_URL` (Neon pooled string) for Production + Preview, deploy. Region is pinned to `sin1` in `vercel.json` to sit next to the Neon database.
