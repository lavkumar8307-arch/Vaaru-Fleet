# Vaaru Fleet

**Battery-aware dispatch for electric fleets.** Vaaru Fleet assigns a delivery job to a vehicle and a driver only if the vehicle can finish the leg and still keep a **15% battery reserve** on arrival, directly or after a charging stop. Every decision comes with a plain reason.

Built by **Team GENESIS** for **NAYASA HackFest '26** (Electric Vehicles track).

- **Live demo:** https://vaaru-fleet.vercel.app
- **Source:** https://github.com/lavkumar8307-arch/Vaaru-Fleet
- **Docs:** [Architecture](docs/ARCHITECTURE.md) · [SRS](docs/SRS.md) · [Traceability](docs/TRACEABILITY.md) · [Repository blueprint](docs/BLUEPRINT.md)

> All vehicle, driver, and battery data is **synthetic**. The road network is real (Hyderabad, OSRM).

---

## Why rated range is not enough

A vehicle's rated range assumes mild weather, no cargo, and a new battery. Real range drops with cold, heavy loads, high speed, and battery wear. A job can look possible on paper and then fail on the road. Vaaru Fleet estimates real energy use for each job before it is assigned.

---

## What it does

1. **Estimates energy use.** Temperature, cargo weight, speed above 40 km/h, and battery health change the energy per km.
2. **Plans the route.** Dijkstra's shortest-path algorithm runs over a Hyderabad road graph of 50 checkpoints, using precomputed OSRM road distances.
3. **Checks the reserve.** The vehicle must keep at least 15% charge on arrival. If it cannot, the planner inserts a charging pod before the leg and tops up to 90%.
4. **Matches a driver.** Drivers are scored 50% on customer rating and 50% on company record, and placed in tiers from Beginner to Grandmaster. Harder jobs go to higher tiers.
5. **Explains the result.** Each accept or reject states the reason, for example *"Arrives at 7%, below the 15% reserve."*
6. **Compares with rated range.** The same jobs can be planned with rated range, so the difference is visible.

---

## Three ways in

| Role | What they see | Route |
|---|---|---|
| **Driver** | Map, route, battery, pod, earnings, tier | `/driver` |
| **Customer** | Driver's position, arrival time, cost | `/customer` |
| **Administrator** | Fleet of 10, drivers, allocation, alerts, simulation | `/admin` |

Sign in at `/login`, or create an account at `/signup`.

---

## Demo accounts

Password for all demo accounts: **`Demo123!`**

| Role | Email |
|---|---|
| Driver | `driver@vaarufleet.com` |
| Customer | `customer@vaarufleet.com` |
| Administrator | `admin@vaarufleet.com` |

---

## Energy and reserve formulas

Source: `src/engine/battery.ts`

```text
tempFactor  = 1 + 0.015 * max(0, 20 - tempC)
loadFactor  = 1 + 0.002 * max(0, cargoKg)
speedFactor = 1 + 0.010 * max(0, speedKmh - 40)
energyPerKm = baseRate * tempFactor * loadFactor * speedFactor
rangeKm     = (batteryKWh * soh * charge) / energyPerKm
```

| Constant | Value | Meaning |
|---|---|---|
| `RESERVE_CHARGE` | 0.15 | Minimum charge on arrival |
| `TARGET_POD_CHARGE` | 0.90 | Charge after a pod stop |

Driver score: `0.5 × customerScore + 0.5 × companyScore`, each scaled 0–100.

---

## Synthetic dataset

| Asset | Count | File |
|---|---|---|
| Checkpoints | 50 | `src/data/checkpoints.json` |
| Charging pods | 4 | `src/data/pods.json` |
| Electric vehicles | 10 | `src/data/vehicles.json` |
| Drivers | 20 | `src/data/drivers.json` |
| Precomputed road routes | per pair | `src/data/routes.json` |

Models: **EV405** (balanced), **EV220 Sprint** (fastest burst), **EV610 Long** (longest range), **EV150 Drop** (small parcels).

---

## Tech stack

- **App:** React 18, TypeScript (strict), Vite 6, Tailwind CSS v4, React Router v7
- **Maps:** Leaflet with OpenStreetMap, OSRM for road distances (precomputed)
- **Motion:** GSAP, Motion, OGL
- **Icons:** Lucide
- **Tests:** Vitest
- **Hosting:** Vercel (static SPA)

---

## Project structure

```text
Vaaru-Fleet/
├── docs/                 # Architecture, SRS, traceability, blueprint
├── public/images/        # Hero, role, and map images
├── scripts/              # generate-osrm-routes.mjs
├── src/
│   ├── engine/           # battery, router, assignment, rated-range planner, tests
│   ├── data/             # Checkpoints, pods, vehicles, drivers, routes (JSON)
│   ├── components/       # Map, driver view, simulation bar, comparison, UI
│   ├── context/          # Role-based session (AuthContext)
│   ├── hooks/            # useSimulation
│   ├── pages/            # Landing, login, signup, driver, customer, admin
│   └── types/            # Domain types
├── vercel.json           # SPA rewrites
└── package.json
```

The repository also contains a companion client-server version in `backend/` and `frontend/`. See [Architecture](docs/ARCHITECTURE.md#2-two-codebases-in-one-repository) for how the two relate.

---

## Getting started

Requires Node.js 20 or newer.

```bash
npm install
npm run dev          # http://localhost:5173
```

### Scripts

| Command | What it does |
|---|---|
| `npm run dev` | Start the dev server |
| `npm run build` | Type-check with `tsc -b`, then build with Vite |
| `npm test` | Run the Vitest suite |
| `npm run generate-routes` | Regenerate `routes.json` from an OSRM server (optional) |

---

## Testing

```bash
npm test
```

Current tests cover the battery model (`battery.test.ts`) and the comparison between rated range and Vaaru Fleet (`comparison.test.ts`). Routing and assignment tests are listed in [Traceability](docs/TRACEABILITY.md) as next steps.

---

## Deployment

The app is a static build deployed on Vercel. `vercel.json` rewrites all paths to `index.html`, so `/driver` and the other routes load directly.

---

## Limitations

This is a prototype.

- Sign-in is client-side for demonstration. It is not a real identity system.
- No real vehicle telemetry. Positions and battery levels come from the simulation.
- No payments. The cost shown is calculated only.
- Pods are treated as always free. Queueing is simulated, not measured.
- The temperature factor only adds energy below 20 °C. The SRS describes a linear factor. See [SRS section 6](docs/SRS.md#6-calculations).

---

## Team GENESIS

- CH V N S Sree Chakri
- Lav Kumar Singh
- Md Sameer Nawaz
- Shashank Singh

Sreenidhi Institute of Science and Technology · AI and ML · NAYASA HackFest '26

---

## Licence

Prototype for a hackathon. Add a licence before publishing for reuse.
