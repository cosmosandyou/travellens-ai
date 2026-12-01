# TravelLens AI — Know Before You Go

A React + TypeScript travel-intelligence application for Dublin, built with Vite, Tailwind CSS, shadcn/ui and Lucide. The user-supplied 15-destination dataset is the initial destination catalogue. The application uses an Express/tRPC backend with a managed MySQL-compatible database for anonymous shared itineraries and on-demand server condition checks. No account, paid API or runtime LLM is required.

**Hackathon MVP** · [Visit the live website](https://travellens-rvefxvs5.manus.space/) · Dublin, Ireland

## Screenshots

The following captures show the live website's Discover and Itinerary Planner views. The displayed date, weather and preferences can change.

![Discover page](docs/screenshots/discover.jpg)

![Itinerary planner](docs/screenshots/planner.jpg)

## What you can do

- **Discover:** browse, search and filter 15 source-linked Dublin destinations, review personal fit scores and save places.
- **Travel Intelligence:** compare destination recommendations and the evidence and cautions behind them.
- **Itinerary Planner:** generate a budget-aware plan using your interests, travel dates, pace and transport preferences; explore alternatives in the What-if Lab.
- **Trip Monitor:** review conditions for a trip and request a fresh check for a shared itinerary.
- **Saved Trips:** return to plans stored in your browser, or create a read-only share link for another device.

Start with **Try the €30 demo** on Discover, then open the planner to explore the generated itinerary and what-if scenarios. Recommendations are decision support, not guarantees; check official sources before travelling.

## Project layout

| Path | Purpose |
| --- | --- |
| `client/src/` | React pages, travel features and shared UI |
| `client/src/features/travel/` | Dublin dataset, validation, planning and scoring logic |
| `client/public/` | Public assets, images and downloadable dataset |
| `server/` | Express server, tRPC procedures, persistence and weather checks |
| `drizzle/` | Database schema and migrations |
| `shared/` | Code shared across client and server |
| `SOURCES.md` | Dataset and image provenance |

## Run locally

Use Node 22+ and pinned pnpm 10.18.0.

```bash
corepack enable
pnpm install --frozen-lockfile
pnpm dev
```

The default development port is 3000. On Manus, this command is declared through the native runtime manager, not an unmanaged terminal process.

```bash
pnpm check
pnpm test
pnpm build
```

The development server listens on port 3000 and serves both the Vite application and `/api/trpc`. The production build writes the browser bundle to `dist/public` and the Express server bundle to `dist/index.js`. A `DATABASE_URL` is required for share creation, retrieval and monitoring.

To create or update the managed database tables, use the additive Drizzle command:

```bash
pnpm db:push
```

This creates `shared_trips` and `trip_checks`; it does not remove existing tables.

## Architecture

`client/src/features/travel/dublin.json` stores the supplied destinations and original source URLs. `types.ts` defines city-aware contracts. `data.ts` validates imported data with Zod, preserves null values, and handles JSON export and browser storage. `engine.ts` provides deterministic weighted suitability, opening/closure checks, budget-aware day planning, manual activity validation and all four what-if scenarios. The client weather helper continues to support the existing planner and monitor experience. `server/_core/weather.ts` performs server-side Open-Meteo geocoding and forecast requests for shared-trip checks. `server/routers.ts` exposes validated `share.create`, `share.get`, `monitor.latest` and `monitor.check` procedures. `server/db.ts` persists JSON snapshots in the `shared_trips` and `trip_checks` tables.

The pages are Discover, Travel Intelligence, Itinerary Planner, Trip Monitor, Saved Trips and the read-only dynamic `/shared/:shareId` itinerary view. Shared UI lives in `client/src/components/travel`. The route manifest is served at `/manus-routes.json`; the initial dataset is downloadable at `/dublin-dataset.json`.

## Anonymous sharing and monitoring

Planner users can create a share link without signing in. The server validates and stores a complete itinerary snapshot and the destination records needed to render it across devices. The link is a bearer token: anyone who has it can view the read-only itinerary, and there is no private account library or revocation UI at this stage. Local browser saves continue to work independently for backwards compatibility.

The shared page provides an on-demand **Check conditions** action. The server fetches an Open-Meteo forecast, compares it with itinerary dates and outdoor destinations, checks the shared closure data, and stores the latest result. Recurring checks, notifications, bookings and live attraction-site verification are intentionally not implemented.

## Account-free demonstration

Open Discover and click **Try the €30 demo**. This loads a one-day Dublin plan for nature, beaches, scenic trails, photography and hidden gems, using walking/public transport. The demonstration baseline explicitly excludes live weather so it remains reproducible. In the planner, choose **Heavy rain** in the What-if Lab to compare the original outdoor plan with indoor alternatives. Scores, changes and costs are deterministic; approval is required before replacing a saved itinerary.

Regular Generate uses available live weather. A zero cost difference is valid and is shown honestly when selected admission is free. Unknown or minimum-only costs suppress definite cost-difference claims.

## Evidence and limitations

See `SOURCES.md` for provenance. Most records are pre-researched, dated 1 December 2026, not newly independently verified. The two supplied closure reports remain excluded until reopening is confirmed. The Temple Bar Pub qualitative note is scoped to that venue, not the whole district, and is never converted into an invented numerical sentiment score.

All supplied durations are estimates. Opening hours are unavailable for most destinations. Unknown admission is not free. Food, transport and transfers are planning estimates, not quotes or bookings. There are no verified attraction coordinates, so no map is shown. All 15 destination photographs are authentic, unique Wikimedia Commons images with `imageSource`, `imageLicense`, `imageCredit` and descriptive `imageAlt` metadata in the dataset. Cards, details and itinerary thumbnails use lazy loading, responsive 16:9 framing and an explicit unavailable-photo fallback. Saved data stays in the current browser unless a user explicitly creates a share snapshot. Monitoring is on demand, not scheduled.

## Validation status

The exported project includes Vitest tests and TypeScript and build checks, runnable with the commands above. The export has not yet been independently built or runtime-tested in this workspace. Database-backed features require a configured MySQL-compatible database and applied migrations.

## Roadmap

1. Secure the source on GitHub and independently test existing functionality.
2. Improve destination photography, the interface and interactive maps.
3. Expand discovery beyond Dublin.
4. Add real traveller review analysis and evidence-based tourist-trap detection.
5. Explore autonomous monitoring, notifications and intelligent itinerary adaptation.

These are future goals, not claims about functionality already delivered.
