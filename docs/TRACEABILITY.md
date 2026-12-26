# Vaaru Fleet: Requirements Traceability

Maps each requirement in SRS.md to the code, the test, and the status.

**How to read the status**
- **Built**: a file exists that implements the requirement, from the repository tree.
- **Verify**: a file exists, but its behaviour has not been checked in this review. Run the app and confirm before claiming it.
- **Planned**: not in the root app yet.
- **Gap**: a requirement the code does not meet, or a conflict to resolve.

This review was done from the repository file tree and README. File contents were not read line by line. Any "Verify" entry needs a manual check, and any file marked 0 KB is an empty placeholder.

---

## 1. Authentication and navigation

| ID | Requirement | Implementation | Test | Status |
|---|---|---|---|---|
| FR-1 | Three demo accounts | `src/context/AuthContext.tsx`, `src/pages/LoginPage.tsx` | None | Built (email and shared password, see Gap G-1) |
| FR-2 | Side panel menu | `src/components/DashboardLayout.tsx` | None | Verify |
| FR-3 | Logout returns to login | `AuthContext.tsx` | None | Verify |
| FR-3a | Sign-up | `src/pages/SignupPage.tsx` | None | Verify session creation |

## 2. Vehicles and models

| ID | Requirement | Implementation | Test | Status |
|---|---|---|---|---|
| FR-4 | Ten vehicle parameters | `src/data/vehicles.json`, `src/types/fleet.ts` | None | Built |
| FR-5 | Weight is the only changing parameter | `src/engine/battery.ts` | `battery.test.ts` | Verify |
| FR-6 | Four models | `src/data/vehicles.json` | None | Built |
| FR-7 | Simple labels on dashboard | `src/components/ComparisonModal.tsx` | None | Verify |

## 3. Map, checkpoints, and pods

| ID | Requirement | Implementation | Test | Status |
|---|---|---|---|---|
| FR-8 | Real area with real roads | `src/data/routes.json`, `scripts/generate-osrm-routes.mjs`, `src/components/FleetMap.tsx` | None | Built (Hyderabad, precomputed OSRM) |
| FR-9 | 50 checkpoints | `src/data/checkpoints.json` | None | Built |
| FR-10 | 10 random checkpoints per run | `src/hooks/useSimulation.ts` | None | Verify |
| FR-11 | 4 fixed pods | `src/data/pods.json` | None | Built |
| FR-12 | Pod speed, price, queue | `src/data/pods.json` | None | Verify fields |
| FR-13 | Shortest-path routing | `src/engine/router.ts` (Dijkstra) | None in root (`routing.test.ts` exists only in `backend/`) | Built; add a root test (Action A-2) |

## 4. Battery and charging

| ID | Requirement | Implementation | Test | Status |
|---|---|---|---|---|
| FR-14 | Weighted starting battery | `src/engine/` or `src/hooks/useSimulation.ts` | None | Verify |
| FR-15 | Battery drops per leg | `src/engine/battery.ts` | `battery.test.ts` | Built |
| FR-16 | Check reachability before each leg | `src/engine/assignment.ts` | `comparison.test.ts` | Built |
| FR-17 | Insert nearest pod if unreachable | `src/engine/assignment.ts` | None | Built; add a test (Action A-2) |
| FR-18 | Charging time by pod speed | `src/engine/battery.ts` | None | Verify |

## 5. Degradation and battery health

| ID | Requirement | Implementation | Test | Status |
|---|---|---|---|---|
| FR-19 | SoH from profile | `src/engine/battery.ts` | `battery.test.ts` | Built; verify inputs |
| FR-20 | Degradation after each run | `src/hooks/useSimulation.ts` | None | Verify |
| FR-21 | Range uses SoH | `src/engine/battery.ts` | `battery.test.ts` | Built |

## 6. Driver scoring and tiers

| ID | Requirement | Implementation | Test | Status |
|---|---|---|---|---|
| FR-22 | 20 drivers | `src/data/drivers.json` | None | Built |
| FR-23 | Six scored parameters | `src/data/drivers.json`, `src/engine/assignment.ts` | None | Verify field names |
| FR-24 | 50/50 customer and company | `src/engine/assignment.ts` | None | Built (per README); add test (Action A-2) |
| FR-25 | Six tiers | `src/engine/assignment.ts`, `src/types/fleet.ts` | None | Built (per README) |
| FR-26 | Good work unlocks harder jobs | `src/engine/assignment.ts` | None | Verify |

## 7. Job assignment and pay

| ID | Requirement | Implementation | Test | Status |
|---|---|---|---|---|
| FR-27 | Difficulty tags | `src/types/fleet.ts` | None | Verify |
| FR-28 | Match driver to difficulty | `src/engine/assignment.ts` | None | Built (rule-based) |
| FR-29 | Pro and above get high-priority | `src/engine/assignment.ts` | None | Built (rule), verify |
| FR-30 | Pay with bonuses | `src/engine/assignment.ts` | None | Verify |
| FR-31 | Company share | `src/engine/assignment.ts` | None | Verify |
| FR-32 | Earnings on driver dashboard | `src/pages/DriverDashboard.tsx` | None | Verify |

## 8. Driver experience

| ID | Requirement | Implementation | Test | Status |
|---|---|---|---|---|
| FR-33 | Driver opens to map | `src/pages/DriverDashboard.tsx` | None | Built |
| FR-34 | QR auto and manual | Root: none. Companion: `frontend/src/features/driver/QrScan.tsx` | None | Gap G-2 |
| FR-35 | Welcome message | Companion: `QrScan.tsx` | None | Gap G-2 (root app) |
| FR-36 | Location, battery, pod, route | `src/components/FleetMap.tsx`, `src/components/DriverView.tsx` | None | Verify |
| FR-37 | Suggested steady speed | `src/components/DriverView.tsx` | None | Verify |
| FR-38 | Chat with customer | `src/components/JobPanel.tsx` (root), `frontend/.../DriverChat.tsx` (companion) | None | Verify |
| FR-39 | Voice commands | None | None | Planned (stretch) |
| FR-40 | Level badge and progress | `src/components/DriverView.tsx` | None | Verify |

## 9. Administrator

| ID | Requirement | Implementation | Test | Status |
|---|---|---|---|---|
| FR-41 | Fleet of 10 and 20 with status | `src/pages/AdminDashboard.tsx` | None | Built |
| FR-42 | Battery and charging time per vehicle | `src/pages/AdminDashboard.tsx` | None | Verify |
| FR-43 | Set status | `src/pages/AdminDashboard.tsx` | None | Verify |
| FR-44 | Maintenance warning | `src/pages/AdminDashboard.tsx`, `src/components/SimulationBar.tsx` | None | Verify |
| FR-45 | Allocate ready vehicles | `src/pages/AdminDashboard.tsx`, `src/engine/assignment.ts` | None | Built; verify accept and reject output |
| FR-46 | Open a driver's live map | `src/pages/AdminDashboard.tsx` | None | Verify |
| FR-47 | Technician summary | `src/pages/AdminDashboard.tsx` | None | Verify |

## 10. Customer

| ID | Requirement | Implementation | Test | Status |
|---|---|---|---|---|
| FR-48 | Driver on map | `src/pages/CustomerDashboard.tsx` | None | Built, verify |
| FR-49 | Status and arrival time | `src/pages/CustomerDashboard.tsx` | None | Built, verify |
| FR-50 | Cost | `src/pages/CustomerDashboard.tsx` | None | Built, verify |

## 11. Simulation and comparison

| ID | Requirement | Implementation | Test | Status |
|---|---|---|---|---|
| FR-51 | Vehicles move along routes | `src/hooks/useSimulation.ts` | None | Built |
| FR-52 | Battery updates, pods queue | `src/hooks/useSimulation.ts` | None | Verify queue |
| FR-53 | Speed control | `src/components/SimulationBar.tsx` | None | Verify |
| FR-54 | Temperature and cargo sliders | `src/components/SimulationBar.tsx` | None | Built, verify |
| FR-55 | Alerts | `src/components/SimulationBar.tsx` | None | Verify |
| FR-56 | End-of-run summary | `src/hooks/useSimulation.ts` | None | Verify |
| FR-58 | Rated-range comparison | `src/engine/ratedRangePlanner.ts`, `src/components/ComparisonModal.tsx` | `comparison.test.ts` | Built. Results still need measuring (Action A-4). |

## 12. Theme

| ID | Requirement | Implementation | Test | Status |
|---|---|---|---|---|
| FR-57 | Dark and light, saved | `src/index.css`, theme code | None | Verify |

## 13. Data requirements

| ID | Data | File | Status |
|---|---|---|---|
| DR-1 | Vehicle record | `src/data/vehicles.json` | Built |
| DR-2 | Location record | `src/data/checkpoints.json` | Built |
| DR-3 | Pod record | `src/data/pods.json` | Built |
| DR-4 | Driver record | `src/data/drivers.json` | Built |
| DR-5 | Job record | Generated at runtime (`useSimulation.ts`) | Verify |
| DR-6 | Road routes | `src/data/routes.json` | Built |

## 14. Non-functional requirements

| ID | Requirement | Evidence | Status |
|---|---|---|---|
| NFR-1 | Map loads in 3 s | Not measured | Verify (Action A-5) |
| NFR-2 | Screen values match formulas | `battery.ts` vs README | Gap G-3 (temperature factor, see below) |
| NFR-3 | No install needed | Vercel SPA | Built |
| NFR-4 | Readable contrast | Not checked | Verify |
| NFR-5 | Status colours | Design rule in `index.css` | Verify in UI |
| NFR-6 | Minimal animation | GSAP, OGL in use | Verify |
| NFR-7 | TypeScript | Root and companion | Built |
| NFR-8 | Works without AI or voice | Engine on JSON | Built |

---

## Gaps and conflicts

| ID | Gap | Impact | Action |
|---|---|---|---|
| G-1 | Demo login uses email and a shared password. SRS 3.1 describes role buttons. | Low. The demo still works. | Update the SRS wording or the login screen. Already reflected in SRS.md FR-1. |
| G-2 | QR confirmation (FR-34, FR-35) exists only in the companion `frontend/`, not in the deployed root app. | High for the demo, since the driver flow is in the root app. | Either port the QR screen to the root app, or drop FR-34 and FR-35 from the demo and presentation. |
| G-3 | Temperature factor: SRS uses a linear 1.3 to 1.0 factor. Code and README use one-sided `1 + 0.015 × max(0, 20 − T)`. | Medium. Numbers shown on screen will not match the SRS formula. | Decide one form. Update SRS section 5.1 or the code and README to match. |
| G-4 | Two codebases: root app (deployed) and `backend/` plus `frontend/` (companion). | High for judging clarity. | Pick one as the submission (ARCHITECTURE.md section 2). |
| G-5 | Companion `routing.test.ts` and `range.test.ts` exist only in `backend/`. Root tests: `battery.test.ts`, `comparison.test.ts`. | Medium. Routing and assignment logic lack tests in the deployed app. | Action A-2. |
| G-6 | Empty placeholder files in the companion backend and frontend. | Low to medium. Makes the project look unfinished. | Action A-3. |
| G-7 | Duplicate service file names in `backend/src/routes/` and `backend/src/services/`. | Medium for maintainability. | Action A-3. |

---

## Actions

| ID | Action | Owner | Done when |
|---|---|---|---|
| A-1 | Decide the submission codebase | Team | Decision recorded in ARCHITECTURE.md section 2 |
| A-2 | Add tests for FR-13, FR-17, FR-24 in the root app | Engine owner | `npm test` covers routing, pod insertion, and score |
| A-3 | Clean the repo per BLUEPRINT.md section 4 | Team | No duplicate or empty service files |
| A-4 | Measure the rated-range comparison and record the numbers | Engine owner | Table filled from real runs, with the run seed recorded |
| A-5 | Measure map load time on a laptop | Frontend owner | Result recorded here for NFR-1 |
| A-6 | Verify every "Verify" row by running the app | Whole team | Each row changed to Built or Gap |
| A-7 | Resolve G-3 temperature factor | Engine owner | SRS, code, and README agree |

---

## Coverage summary

| Status | Count |
|---|---|
| Built | Count the Built rows in the tables above after the A-6 review |
| Verify | Count the Verify rows |
| Planned | FR-39 |
| Gap | G-1 to G-7 |
