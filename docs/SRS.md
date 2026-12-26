# Vaaru Fleet: Software Requirements Specification

Version: 1.0 (aligned with the implemented prototype)
Team GENESIS (ID NH26-T39) | NAYASA HackFest '26 | Electric Vehicles track

This SRS is based on the earlier EV Pulse SRS (Draft v0.1) and updated to match the deployed Vaaru Fleet prototype. Requirement IDs (FR-1 to FR-57, NFR-1 to NFR-8) are kept from the original so TRACEABILITY.md can map them. Where the implementation differs from the original draft, the difference is noted in section 6.

---

## 1. Introduction

### 1.1 Purpose

This document defines what Vaaru Fleet must do and how it is built. It is written for the hackathon team and judges.

### 1.2 Scope

Vaaru Fleet is a battery-aware dispatch prototype. It assigns a job to a vehicle and a driver only if the vehicle can complete the leg and still reach a charging pod with at least 15% charge. It runs a simulated fleet of 10 vehicles and 20 drivers on a Hyderabad road graph of 50 checkpoints and 4 pods. All vehicle, driver, and battery data is synthetic.

### 1.3 Out of scope

- Drones (the same logic could support them later)
- Real vehicle telemetry or manufacturer data
- Payments and real identity verification
- Production security, scaling, and offline support
- 3D visualisation

### 1.4 Definitions

- **SoH (State of Health):** share of original battery capacity still available, between 0.6 and 1.0.
- **Reserve:** minimum charge on arrival, 15%.
- **Checkpoint:** one of the 50 candidate locations.
- **Pod:** a fixed fast-charging point, 4 in the prototype.
- **Job:** a delivery or transfer assigned to one driver and one vehicle.
- **Tier:** driver level, from Beginner to Grandmaster.
- **Rated range:** range from the vehicle specification, ignoring real conditions. Used only as a comparison baseline.

---

## 2. Overall description

### 2.1 Users

- **Driver:** signs in, sees assigned jobs and route, confirms the vehicle, sees earnings and tier.
- **Customer:** signs in, tracks an assigned delivery, sees arrival time and cost.
- **Administrator:** signs in, monitors the fleet and drivers, changes vehicle status, allocates jobs, reviews alerts, runs the simulation.

### 2.2 Assumptions

- All data is synthetic.
- Road distances come from OSRM, precomputed into `routes.json`.
- The app runs in a modern browser with an internet connection for map tiles.

### 2.3 Constraints

- 12-hour build window.
- TypeScript throughout.
- Leaflet and OpenStreetMap, no paid map API key.
- Deployed as a static site on Vercel.

---

## 3. Functional requirements

Status key: **Built** means the feature exists in the repository. **Verify** means the file exists but the behaviour still needs a manual check. **Planned** means not yet built.

### 3.1 Authentication and navigation

- **FR-1** Three demo accounts: driver, customer, administrator. *Built, with a change: demo accounts sign in with email and the shared demo password (see 6.1).*
- **FR-2** Top-corner menu opens a side panel with navigation and account options. *Verify.*
- **FR-3** Logging out returns the user to the login screen. *Verify.*
- **FR-3a** New users can create an account. *Built (SignupPage). Verify that sign-up creates a usable session.*

### 3.2 Vehicles and models

- **FR-4** Each vehicle has ten parameters: top speed, range, efficiency, battery capacity, full-charge time, fast-charge time, maximum distance per charge, handling effort, weight, and battery level. *Built (`vehicles.json`, `models` data).*
- **FR-5** Weight is the only parameter that changes during operation. *Verify.*
- **FR-6** Four models: EV405, EV220 Sprint, EV610 Long, EV150 Drop. *Built (`vehicles.json`).*
- **FR-7** The dashboard shows simple labels (fastest burst, longest range, most reliable). Full specs are internal. *Verify.*

### 3.3 Map, checkpoints, and pods

- **FR-8** The map shows a real area with real roads. *Built: Hyderabad, OSRM road routes (precomputed).*
- **FR-9** 50 candidate checkpoints with latitude and longitude. *Built (`checkpoints.json`).*
- **FR-10** Each run selects 10 checkpoints at random. *Verify (`useSimulation.ts`).*
- **FR-11** 4 fixed pods that do not change between runs. *Built (`pods.json`).*
- **FR-12** Each pod has charging speed, price per charge, and queue time. *Verify (pod data fields).*
- **FR-13** Routes are planned with a shortest-path algorithm. *Built: Dijkstra in `router.ts`.*

### 3.4 Battery and charging

- **FR-14** Starting battery chosen from a weighted set (for example 100%, 60%, 50%). *Verify.*
- **FR-15** Battery drops along each leg based on distance, load, temperature, and speed. *Built (`battery.ts`).*
- **FR-16** Before each leg, check the vehicle can reach the next point. *Built (`assignment.ts`).*
- **FR-17** If a leg is not reachable, insert the nearest free pod. *Built (`assignment.ts`). Pods are treated as free.*
- **FR-18** Charging time depends on pod speed and charge state. *Verify.*

### 3.5 Degradation and battery health

- **FR-19** State of health from purchase date, location, maintenance visits, charging speed, temperature, and cycles. *Built in `battery.ts`. Verify which inputs are used.*
- **FR-20** Degradation (alpha-D) recalculated after each run. *Verify.*
- **FR-21** Range predictions use current SoH. *Built (`battery.ts`).*

### 3.6 Driver scoring and tiers

- **FR-22** 20 synthetic drivers. *Built (`drivers.json`).*
- **FR-23** Six scored parameters: politeness, parcel care, punctuality (customer); average delivery time, on-time rate, incident-free rate (company). *Verify field names in `drivers.json`.*
- **FR-24** Customer and company inputs weighted equally (50/50). *Built (README, `assignment.ts`).*
- **FR-25** Six tiers: Beginner, Novice, Regular, Pro, Expert, Grandmaster. *Built (README).*
- **FR-26** Good work raises the score and unlocks harder jobs. *Verify.*

### 3.7 Job assignment and pay

- **FR-27** Jobs tagged by difficulty: steady, mixed, high-priority. *Verify.*
- **FR-28** Job matched to the driver whose tier and score fit the difficulty. *Built (`assignment.ts`, rule-based).*
- **FR-29** Pro and above receive high-priority jobs. *Built (rule), verify.*
- **FR-30** Base pay plus distance and priority bonuses. *Verify.*
- **FR-31** Company keeps a fixed share, driver receives the rest. *Verify.*
- **FR-32** Driver earnings shown on the driver dashboard. *Built (`DriverDashboard.tsx`), verify.*

### 3.8 Driver experience

- **FR-33** Driver screen opens straight to the map. *Built (`DriverDashboard.tsx`).*
- **FR-34** QR confirmation with auto and manual options. *Planned in the root app; a QR screen exists only in `frontend/` (`QrScan.tsx`). Verify.*
- **FR-35** Welcome message after confirmation. *Verify.*
- **FR-36** Driver sees location, battery, nearest pod, and route. *Built (`FleetMap.tsx`, `DriverView.tsx`), verify.*
- **FR-37** Suggested steady speed. *Verify.*
- **FR-38** Chat with the customer. *Verify (`JobPanel.tsx`, companion `DriverChat.tsx`).*
- **FR-39** Voice commands. *Planned, stretch goal. Not in the root app.*
- **FR-40** Level badge and score progress. *Verify.*

### 3.9 Administrator

- **FR-41** Admin screen shows 10 vehicles and 20 drivers with status. *Built (`AdminDashboard.tsx`).*
- **FR-42** Each vehicle shows battery and charging time. *Verify.*
- **FR-43** Set vehicle status: Ready, Charging, Maintenance. *Verify.*
- **FR-44** Maintenance warning message. *Verify.*
- **FR-45** Allocate button assigns ready vehicles. *Built (`AdminDashboard.tsx`), verify the allocation result shows accept and reject reasons.*
- **FR-46** Admin can open a driver's live map. *Verify.*
- **FR-47** Summary of vehicles needing a technician. *Verify.*

### 3.10 Customer

- **FR-48** Customer sees assigned driver on the map. *Built (`CustomerDashboard.tsx`), verify.*
- **FR-49** Driver status and estimated arrival. *Built, verify.*
- **FR-50** Cost of the service. *Built, verify.*

### 3.11 Simulation and comparison

- **FR-51** Simulation runs vehicles along routes. *Built (`useSimulation.ts`).*
- **FR-52** Battery updates during the run; pods queue when busy. *Verify queue behaviour.*
- **FR-53** Speed control. *Verify.*
- **FR-54** Temperature and cargo sliders change range live. *Built (`SimulationBar.tsx`), verify.*
- **FR-55** Alerts for shortfalls and overloaded pods. *Verify.*
- **FR-56** End-of-run summary: trips, charging stops, waiting time, degradation. *Verify.*
- **FR-58** Rated-range comparison: the same jobs are planned with rated range and with Vaaru Fleet. *Built (`ratedRangePlanner.ts`, `comparison.test.ts`, `ComparisonModal.tsx`). Results still need measuring.*

### 3.12 Theme

- **FR-57** Dark and light themes, saved for the session. *Verify.*

---

## 4. Data requirements

- **DR-1** Vehicle record: id, model, weight, battery level, SoH, maintenance and charging history, status.
- **DR-2** Location record: id, name, latitude, longitude, type.
- **DR-3** Pod record: location, charging speed, price, queue time.
- **DR-4** Driver record: id, name, customer ratings, company records, score, tier, earnings.
- **DR-5** Job record: id, pickup, drop-off, difficulty, distance, pay, assigned driver and vehicle, status.
- **DR-6** Road routes: precomputed distance and polyline between points.

---

## 5. Non-functional requirements

- **NFR-1** The driver screen loads the map within 3 seconds on a typical laptop. *Verify.*
- **NFR-2** Every value shown on screen matches the stored formula. *Verify against `battery.ts`.*
- **NFR-3** Runs in a modern browser with no installation. *Built.*
- **NFR-4** Dark and light themes meet readable contrast. *Verify.*
- **NFR-5** Status colours: teal for safe and ready, amber for risk, charging, and maintenance. *Built as the design rule. Verify in the UI.*
- **NFR-6** Animations are minimal. *Verify. Hero and carousel animations use GSAP and OGL.*
- **NFR-7** TypeScript throughout. *Built for the root app. The companion `backend/` and `frontend/` also use TypeScript.*
- **NFR-8** Works with static demo data if the AI or voice features fail. *Built: the engine runs on JSON with no network call.*

---

## 6. Calculations

### 6.1 Energy per km (as implemented)

```text
tempFactor  = 1 + 0.015 * max(0, 20 - tempC)
loadFactor  = 1 + 0.002 * max(0, cargoKg)
speedFactor = 1 + 0.010 * max(0, speedKmh - 40)
energyPerKm = baseRate * tempFactor * loadFactor * speedFactor
```

Note: the original SRS used a linear factor between 1.3 at 0 °C and 1.0 at 20 °C. The implemented version adds energy only below 20 °C. The implementation is the reference.

### 6.2 Predicted range

```text
rangeKm = (batteryKWh * soh * charge) / energyPerKm
```

### 6.3 Reserve and pod target

```text
RESERVE_CHARGE    = 0.15   (arrival charge must be >= 15%)
TARGET_POD_CHARGE = 0.90   (charge topped up at a pod)
```

### 6.4 State of health

Original SRS form: `soh = max(0.6, 1 − (a×age + b×cycles + c×cold + d×fastCharges + e×maintenance))`. The weights a to e are set in code and are placeholders agreed by the team.

### 6.5 Degradation rate

```text
alphaD = (initialCapacity − currentCapacity) / (initialCapacity × elapsedCycles)
```

### 6.6 Driver score and tier

```text
customerScore = mean of politeness, parcelCare, punctuality, scaled 0–100
companyScore  = mean of onTimeRate, incidentFreeRate, delivery speed, scaled 0–100
score         = 0.5 × customerScore + 0.5 × companyScore
```

### 6.7 Pay

```text
pay       = basePay + distanceBonus + priorityBonus
driverPay = pay − companyShare
```

---

## 7. Interface requirements

- Top bar: menu on the left, app name in the centre, theme toggle on the right.
- Main content changes by role.
- Driver and customer screens are map-first.
- Administrator screen is a fleet table with status controls, allocation, and alerts.
- Login offers three demo sign-ins and a sign-up route.

---

## 8. Demo plan

1. Landing page: what the platform does.
2. Log in as driver: map, route, battery, earnings.
3. Log in as administrator: fleet table, change one vehicle to maintenance, run allocation, read an accept and a reject reason.
4. Log in as customer: driver position, arrival, cost.
5. Run the simulation: change temperature and cargo, show the effect on range.
6. Show the rated-range comparison.

---

## 9. Open decisions

- Final submission codebase: root app or `backend/` and `frontend/` (see ARCHITECTURE.md section 2).
- Temperature factor: keep the implemented one-sided form, or switch to the SRS linear form.
- SoH weights and company share percentage.
- Driver tier thresholds.
- Whether voice commands ship or stay a stretch goal.

---

## 10. Revision notes

| Change from the EV Pulse SRS | Reason |
|---|---|
| Name changed to Vaaru Fleet | Final project name |
| City set to Hyderabad | Matches the road graph and data |
| Demo accounts use email and shared password | Matches the implemented login |
| Sign-up added (FR-3a) | SignupPage exists |
| Rated-range comparison added (FR-58) | ratedRangePlanner and comparison test exist |
| Routing uses precomputed OSRM road routes | routes.json and generate-osrm-routes script |
| Temperature factor changed to one-sided form | Matches the implemented battery.ts (section 6.1) |
