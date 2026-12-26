# Vaaru Fleet

**Battery-aware EV fleet management platform** — assigns a delivery job to a vehicle and driver only if the vehicle can complete the leg and still reach a charging pod with a **15% battery reserve** intact, with transparent per-vehicle reasoning.

Built by **Team GENESIS** for **NAYASA HackFest '26**.

- **Live Deployment:** https://vaaru-fleet.vercel.app
- **Repository:** https://github.com/lavkumar8307-arch/Vaaru-Fleet

---

## System & Role Architecture

```mermaid
flowchart LR
    Visitor["Visitor / Landing Page (/)"] --> Auth["Auth (/login, /signup)"]
    Auth -->|Role: driver| Driver["Driver Dashboard (/driver)"]
    Auth -->|Role: customer| Customer["Customer Dashboard (/customer)"]
    Auth -->|Role: admin| Admin["Admin Command Center (/admin)"]

    subgraph Engine["Core Dispatch Engine (src/engine)"]
        Battery["battery.ts (SoH, Temp, Load, Speed)"]
        Router["router.ts (Dijkstra + OSRM Routes)"]
        Assign["assignment.ts (Reserve + Driver Tier)"]
        Compare["ratedRangePlanner.ts (Baseline Comparison)"]
    end

    Driver --> Engine
    Customer --> Engine
    Admin --> Engine
```

---

## Battery-Aware Dispatch Flowchart

Every job assignment runs through physics-based energy estimation, Dijkstra shortest-path routing, and a 15% post-leg pod-reachability check:

```mermaid
flowchart TD
    Start(["New Job Request (Origin, Destination, Cargo kg, Temp C)"]) --> Route["Dijkstra Shortest Path on Hyderabad OSRM Graph"]
    Route --> Energy["Compute Real-World Consumption: energyPerKm = baseRate * tempFactor * loadFactor * speedFactor"]
    Energy --> DirectCheck{"Can vehicle finish leg AND reach nearest pod with >= 15% SoC?"}
    DirectCheck -->|Yes| ScoreDriver["Score & Match Driver (50% Customer + 50% Company Rating)"]
    DirectCheck -->|No| PodCheck{"Can vehicle reach a Charging Pod first and then finish with >= 15% reserve?"}
    PodCheck -->|Yes| AddCharge["Insert Charging Stop (Top-up to 90% SoC)"]
    AddCharge --> ScoreDriver
    PodCheck -->|No| Reject["Reject Vehicle with Exact Reason (e.g. Arrives at 7% < 15% Reserve)"]
    ScoreDriver --> Assign(["Assign Vehicle + Driver + Visible Reason"])
```

---

## Real-World Energy & Reserve Formulas

Implemented in `src/engine/battery.ts`:

```text
tempFactor  = 1 + 0.015 * max(0, 20 - tempC)
loadFactor  = 1 + 0.002 * max(0, cargoKg)
speedFactor = 1 + 0.010 * max(0, speedKmh - 40)
energyPerKm = baseRate * tempFactor * loadFactor * speedFactor
rangeKm     = (batteryKWh * soh * charge) / energyPerKm
```

- **Minimum Reserve (`RESERVE_CHARGE`):** `15%` (`0.15`)
- **Pod Charge Target (`TARGET_POD_CHARGE`):** `90%` (`0.90`)
- **Driver Score:** `50%` customer rating + `50%` company record (`0–100`), matching harder jobs to higher driver tiers (`Beginner`, `Novice`, `Regular`, `Pro`, `Expert`, `Grandmaster`).

---

## Synthetic Dataset (Hyderabad)

All operational data is synthetic and stored locally in `src/data/`:

| Asset | Count | Details |
| :--- | :--- | :--- |
| **Checkpoints** | `50` | Hyderabad road network nodes (`checkpoints.json`) |
| **Charging Pods** | `4` | Strategic fast-charging hubs (`pods.json`) |
| **EV Fleet** | `10` | `EV405` (Balanced), `EV220 Sprint` (Fastest), `EV610 Long` (Longest Range), `EV150 Drop` (Small Parcels) |
| **Drivers** | `20` | Tiered from `Beginner` to `Grandmaster` (`drivers.json`) |
| **OSRM Routes** | Precomputed | Road distances and polylines (`routes.json`) |

---

## Tech Stack

- **Frontend:** React 18, TypeScript (strict), Vite 6, Tailwind CSS v4, React Router v7
- **Maps & Visualization:** Leaflet + OpenStreetMap, GSAP, Motion, OGL, Lucide Icons
- **Testing:** Vitest

---

## Project Structure

```text
Vaaru Fleet/
├── public/images/          # Hero, role-carousel, and map visual assets
├── scripts/                # OSRM route generation script
├── src/
│   ├── components/         # UI components (FleetMap, JobPanel, SimulationBar, FlexCarousel, LiquidDrag, etc.)
│   ├── context/            # AuthContext (role-based session state)
│   ├── data/               # Synthetic Hyderabad checkpoints, pods, vehicles, drivers, routes
│   ├── engine/             # battery.ts, router.ts, assignment.ts, ratedRangePlanner.ts + __tests__/
│   ├── hooks/              # useSimulation.ts
│   ├── pages/              # LandingPage, LoginPage, SignupPage, DriverDashboard, CustomerDashboard, AdminDashboard
│   └── types/              # TypeScript domain types
├── backend/                # Companion backend service workspace
├── frontend/               # Companion frontend workspace
├── vercel.json             # SPA rewrite rules for Vercel
└── package.json
```

---

## Getting Started

### Prerequisites
- Node.js 20+
- npm

### Install & Run Locally

```bash
npm install
npm run dev
```

### Build & Test

```bash
npm run build   # Type-checks with tsc -b and builds dist/ with Vite
npm test        # Runs Vitest suite (battery.test.ts & comparison.test.ts)
```

### Regenerate OSRM Routes (Optional)

```bash
npm run generate-routes
```

---

## Demo Accounts

Use password **`Demo123!`** on `/login`:

| Role | Email | Route |
| :--- | :--- | :--- |
| **Driver** | `driver@vaarufleet.com` | `/driver` |
| **Customer** | `customer@vaarufleet.com` | `/customer` |
| **Administrator** | `admin@vaarufleet.com` | `/admin` |
