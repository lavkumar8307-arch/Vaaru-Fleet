# Vaaru Fleet: Architecture

Team GENESIS | NAYASA HackFest '26 | Electric Vehicles track

Live: https://vaaru-fleet.vercel.app
Repository: https://github.com/lavkumar8307-arch/Vaaru-Fleet

---

## 1. Overview

Vaaru Fleet is a battery-aware dispatch platform for an electric vehicle fleet. Before a job is assigned, the system estimates real energy use, plans a route over a road network, checks that the vehicle keeps a 15% reserve on arrival (directly or via a charging pod), matches a driver, and records a reason for the decision.

All operational data is synthetic and stored locally as JSON. The network is a Hyderabad road graph.

---

## 2. Two codebases in one repository

The repository currently contains two parallel implementations. Decide which one is the submission before the final pitch.

| Location | What it is | Status |
|---|---|---|
| Root (`src/`, `package.json`, `vercel.json`) | Browser-only React + Vite app. Dispatch engine runs in the browser. Deployed to Vercel. | Deployed prototype |
| `backend/` and `frontend/` | Client-server version: Express API (`backend/`) and separate React app (`frontend/`). | In progress |

Recommendation: keep the root app as the submission, since it is deployed and documented in the README. Move `backend/` and `frontend/` to a `companion/` folder or a separate branch, so judges and reviewers see one clear system. See BLUEPRINT.md section 3.

---

## 3. Layered view (root app)

```mermaid
flowchart TB
    subgraph UI["UI layer (src/pages, src/components)"]
        Landing["LandingPage"]
        Login["LoginPage / SignupPage"]
        DriverUI["DriverDashboard"]
        CustomerUI["CustomerDashboard"]
        AdminUI["AdminDashboard"]
    end

    subgraph State["State and hooks"]
        Auth["AuthContext (role session)"]
        Sim["useSimulation (run control)"]
    end

    subgraph Engine["Dispatch engine (src/engine)"]
        Battery["battery.ts\nenergy, SoH, range, reserve"]
        Router["router.ts\nDijkstra over road graph"]
        Assign["assignment.ts\nreserve check, pod insertion, driver tier"]
        Rated["ratedRangePlanner.ts\nrated-range baseline"]
    end

    subgraph Data["Data (src/data, JSON)"]
        CP["checkpoints.json (50)"]
        Pods["pods.json (4)"]
        Veh["vehicles.json (10)"]
        Drv["drivers.json (20)"]
        Routes["routes.json (precomputed OSRM)"]
    end

    UI --> State
    UI --> Engine
    State --> Engine
    Engine --> Data
```

Rules for this layering:
- UI components do not contain formulas. They call the engine.
- The engine is pure logic: no React, no DOM. This is what makes it testable with Vitest.
- Data files are read-only at runtime. The simulation keeps its state in memory.

---

## 4. Dispatch flow

```mermaid
flowchart TD
    Start(["Job request: origin, destination, cargo kg, temperature C"]) --> Route["router.ts: Dijkstra shortest path on road graph"]
    Route --> Energy["battery.ts: energy per km from temperature, cargo, speed"]
    Energy --> Direct{"Finish leg and keep >= 15% on arrival?"}
    Direct -->|Yes| Match["assignment.ts: match driver by tier and score"]
    Direct -->|No| Pod{"Reach a pod first, then finish with >= 15%?"}
    Pod -->|Yes| Insert["Insert charging stop (charge to 90%)"]
    Insert --> Match
    Pod -->|No| Reject["Reject with reason, e.g. arrives at 7%, below 15% reserve"]
    Match --> Assign(["Assign vehicle, driver, and visible reason"])
```

---

## 5. Module responsibilities

| Module | Responsibility | Inputs | Outputs |
|---|---|---|---|
| `battery.ts` | Energy per km, state of health, usable energy, predicted range, reserve check | Vehicle state, temperature, cargo, speed | kWh/km, km, SoH, pass or fail |
| `router.ts` | Shortest path across checkpoints and pods | Origin, destination, road graph | Ordered node list, distance |
| `assignment.ts` | Decision for one job: route, charging, reserve, driver | Job, fleet, drivers | Accept or reject, reason, stops, driver |
| `ratedRangePlanner.ts` | Baseline planner that trusts rated range (for comparison only) | Same job inputs | Accept or reject using rated range |
| `useSimulation.ts` | Run control: start, pause, speed, advance time | Simulation settings | Fleet and job state over time |
| `AuthContext.tsx` | Role-based session for driver, customer, admin | Demo or signed-up account | Current role, protected routes |
| `scripts/generate-osrm-routes.mjs` | Precomputes road distances and polylines | Checkpoints, OSRM server | `routes.json` |

---

## 6. Data

| File | Count | Purpose |
|---|---|---|
| `src/data/checkpoints.json` | 50 | Candidate locations; 10 are chosen at random each run |
| `src/data/pods.json` | 4 | Fixed charging pods |
| `src/data/vehicles.json` | 10 | EV405, EV220 Sprint, EV610 Long, EV150 Drop |
| `src/data/drivers.json` | 20 | Scores and levels |
| `src/data/routes.json` | precomputed | Road distances and polylines between points |

All data is synthetic. The README and the app say so.

---

## 7. Where the formulas live

| Formula | Location | Notes |
|---|---|---|
| energyPerKm, tempFactor, loadFactor, speedFactor | `src/engine/battery.ts` | Constants defined in the README |
| Predicted range | `src/engine/battery.ts` | rangeKm = (kWh × SoH × charge) ÷ energyPerKm |
| Reserve (15%) and pod target (90%) | `src/engine/battery.ts` or `assignment.ts` | `RESERVE_CHARGE`, `TARGET_POD_CHARGE` |
| Driver score (50/50) and tiers | `src/engine/assignment.ts` | Tiers: Beginner to Grandmaster |

Known difference to resolve: the SRS (section 5.1) describes temperature as linear between 1.3 at 0 °C and 1.0 at 20 °C. The README describes `tempFactor = 1 + 0.015 × max(0, 20 − tempC)`, which only adds energy below 20 °C. The code is the source of truth. Update whichever document is wrong, and record the decision in TRACEABILITY.md.

---

## 8. Deployment

- Platform: Vercel (static SPA build from Vite)
- `vercel.json` rewrites all routes to `index.html` so client-side routes such as `/driver` load on refresh
- Build: `npm run build` (type-check with `tsc -b`, then Vite)
- Test: `npm test` (Vitest)

---

## 9. Security and limitations (prototype)

- Authentication is client-side and for demonstration only. Demo accounts use a shared password. There is no server-side session and no real identity check.
- No real vehicle telemetry. Battery and position changes come from the simulation.
- No payments. The cost shown to customers is calculated, not charged.
- Map tiles come from OpenStreetMap. Respect its usage policy for any production traffic.

These limits are stated in the SRS (section 1.3) and should be stated on the presentation.

---

## 10. Known structural issues

These are cleanup items, not functional blockers. See BLUEPRINT.md for the fix plan.

- Duplicate file names: `alert.service.ts`, `chat.service.ts`, `qr.service.ts`, and `simulation.service.ts` exist in both `backend/src/routes/` and `backend/src/services/`. Service code belongs only in `services/`.
- Empty placeholder files (0 KB) in `backend/src/services/`, `backend/src/routes/alerts.routes.ts`, `frontend/src/app/`, `frontend/src/stores/`, and `frontend/src/styles/`.
- Two component sets in the root app: `HowItWorksSection.tsx` and `ui/how-it-works.tsx`. Keep one.
- Duplicate frontend components: `frontend/src/components.tsx` and the `frontend/src/components/` folder.
- Build artefact committed: `tsconfig.tsbuildinfo`. Add it to `.gitignore`.
- Large images: `public/images/` is about 23.6 MB, mostly 4K PNGs. Compress or move to Git LFS before the final push.
