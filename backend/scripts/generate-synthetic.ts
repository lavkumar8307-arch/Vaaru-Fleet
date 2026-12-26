// SYNTHETIC DATA - generated for the prototype, not real vehicle or driver data.

import { mkdirSync, writeFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import type {
  Driver,
  DriverLevel,
  Location,
  Pod,
  Vehicle,
  VehicleModel,
} from "../src/models/types.js";
import { config } from "../src/config/config.js";

// Seeded random generator (mulberry32) so output is identical on every run.
function mulberry32(seed: number): () => number {
  let a = seed >>> 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

const rng = mulberry32(config.simulation.seed);

function randFloat(min: number, max: number, decimals = 2): number {
  const value = min + rng() * (max - min);
  const factor = 10 ** decimals;
  return Math.round(value * factor) / factor;
}

function randInt(min: number, max: number): number {
  return Math.floor(rng() * (max - min + 1)) + min;
}

function pick<T>(items: readonly T[]): T {
  return items[Math.floor(rng() * items.length)];
}

function weightedPick<T>(items: readonly T[], weights: readonly number[]): T {
  const total = weights.reduce((sum, w) => sum + w, 0);
  let r = rng() * total;
  for (let i = 0; i < items.length; i++) {
    r -= weights[i];
    if (r < 0) return items[i];
  }
  return items[items.length - 1];
}

function levelFor(score: number): DriverLevel {
  let result: DriverLevel = "Beginner";
  let bestThreshold = -Infinity;
  for (const [level, threshold] of Object.entries(
    config.driverScore.levelThresholds,
  ) as [DriverLevel, number][]) {
    if (score >= threshold && threshold > bestThreshold) {
      result = level;
      bestThreshold = threshold;
    }
  }
  return result;
}

// Fixed reference date so output does not depend on the current time.
const REFERENCE_DATE = new Date("2026-12-26T00:00:00.000Z");
const FOUR_YEARS_MS = 4 * 365 * 24 * 60 * 60 * 1000;

const dataDir = path.resolve(
  path.dirname(fileURLToPath(import.meta.url)),
  "..",
  "data",
);
mkdirSync(dataDir, { recursive: true });

function writeJson(fileName: string, data: unknown): void {
  writeFileSync(
    path.join(dataDir, fileName),
    JSON.stringify(data, null, 2) + "\n",
    "utf8",
  );
}

// 1. Models
const models: VehicleModel[] = [
  {
    name: "EV405",
    topSpeedKmh: 90,
    rangeKm: 150,
    efficiencyKmPerKwh: 6.5,
    batteryCapacityKwh: 10,
    fullChargeMinutes: 240,
    fastChargeMinutes: 45,
    maxDistancePerChargeKm: 150,
    handlingEffort: 3,
  },
  {
    name: "EV220 Sprint",
    topSpeedKmh: 110,
    rangeKm: 100,
    efficiencyKmPerKwh: 5.5,
    batteryCapacityKwh: 6,
    fullChargeMinutes: 150,
    fastChargeMinutes: 30,
    maxDistancePerChargeKm: 100,
    handlingEffort: 4,
  },
  {
    name: "EV610 Long",
    topSpeedKmh: 80,
    rangeKm: 220,
    efficiencyKmPerKwh: 7.5,
    batteryCapacityKwh: 16,
    fullChargeMinutes: 360,
    fastChargeMinutes: 60,
    maxDistancePerChargeKm: 220,
    handlingEffort: 2,
  },
  {
    name: "EV150 Drop",
    topSpeedKmh: 60,
    rangeKm: 80,
    efficiencyKmPerKwh: 6.0,
    batteryCapacityKwh: 5,
    fullChargeMinutes: 120,
    fastChargeMinutes: 25,
    maxDistancePerChargeKm: 80,
    handlingEffort: 1,
  },
];
writeJson("models.json", models);

// 2. Vehicles
const PURCHASE_LOCATIONS = [
  "Adyar",
  "Velachery",
  "Tambaram",
  "Anna Nagar",
  "Porur",
];
const vehicles: Vehicle[] = [];
for (let i = 0; i < config.simulation.vehicleCount; i++) {
  const id = `EV-${String(i + 1).padStart(3, "0")}`;
  const model = models[i % models.length];
  const purchaseDate = new Date(
    REFERENCE_DATE.getTime() - randInt(0, FOUR_YEARS_MS / 86400000) * 86400000,
  ).toISOString();
  vehicles.push({
    id,
    model: model.name,
    weightKg: randInt(80, 200),
    batteryLevel: weightedPick([100, 60, 50], [0.3, 0.4, 0.3]),
    soh: randFloat(0.8, 1.0, 3),
    status: "ready",
    purchaseDate,
    purchaseLocation: pick(PURCHASE_LOCATIONS),
    maintenanceCount: randInt(0, 4),
    avgChargeSpeedKw: randFloat(3, 7, 2),
    avgTemperatureC: randFloat(15, 35, 1),
    chargeCycles: randInt(50, 800),
    fastChargeCount: randInt(0, 150),
    coldExposureDays: randInt(0, 60),
  });
}
writeJson("vehicles.json", vehicles);

// 3. Drivers
const drivers: Driver[] = [];
for (let i = 0; i < config.simulation.driverCount; i++) {
  const num = String(i + 1).padStart(2, "0");
  const customerRatings = {
    politeness: randFloat(2.5, 5, 1),
    parcelCare: randFloat(2.5, 5, 1),
    punctuality: randFloat(2.5, 5, 1),
  };
  const companyRecords = {
    avgDeliveryMinutes: randInt(20, 90),
    onTimeRate: randFloat(0.6, 1, 3),
    incidentFreeRate: randFloat(0.7, 1, 3),
  };

  // Customer average (1 to 5) scaled to 0 to 100.
  const customerAvg =
    (customerRatings.politeness +
      customerRatings.parcelCare +
      customerRatings.punctuality) /
    3;
  const customerScore = ((customerAvg - 1) / 4) * 100;

  // Company average (0 to 1) scaled to 0 to 100.
  const companyAvg =
    (companyRecords.onTimeRate + companyRecords.incidentFreeRate) / 2;
  const companyScore = companyAvg * 100;

  const score = Math.round(
    (customerScore * config.driverScore.weights.customer +
      companyScore * config.driverScore.weights.company) *
      10,
  ) / 10;

  drivers.push({
    id: `DRV-${num}`,
    name: `Driver ${num}`,
    customerRatings,
    companyRecords,
    score,
    level: levelFor(score),
    earnings: randInt(0, 5000),
  });
}
writeJson("drivers.json", drivers);

// 4. Checkpoints
const checkpoints: Location[] = [];
for (let i = 0; i < config.simulation.checkpointCount; i++) {
  const num = String(i + 1).padStart(2, "0");
  checkpoints.push({
    id: `CP-${num}`,
    name: `Checkpoint ${num}`,
    latitude: randFloat(12.9, 13.1, 4),
    longitude: randFloat(80.15, 80.3, 4),
    type: "checkpoint",
  });
}
writeJson("locations.json", checkpoints);

// 5. Pods (placed at distinct checkpoints)
const podCheckpointIndexes = new Set<number>();
while (podCheckpointIndexes.size < 4) {
  podCheckpointIndexes.add(randInt(0, checkpoints.length - 1));
}
const podIndexes = [...podCheckpointIndexes];
const pods: Pod[] = podIndexes.map((cpIndex, i) => ({
  id: `POD-${String(i + 1).padStart(2, "0")}`,
  locationId: checkpoints[cpIndex].id,
  chargingSpeedKw: pick([22, 50]),
  pricePerCharge: randInt(150, 400),
  queueMinutes: randInt(0, 20),
}));
writeJson("pods.json", pods);

// 6. Model coefficients placeholder
writeJson("model-coefficients.json", {
  note: "PLACEHOLDER - replace with Kaggle-trained coefficients",
  intercept: 0,
  coefficients: {},
});

// Summary
console.log("Synthetic data written to:", dataDir);
console.log(`  models.json: ${models.length} models`);
console.log(`  vehicles.json: ${vehicles.length} vehicles`);
console.log(`  drivers.json: ${drivers.length} drivers`);
console.log(`  locations.json: ${checkpoints.length} checkpoints`);
console.log(`  pods.json: ${pods.length} pods`);
console.log("  model-coefficients.json: 1 placeholder object");

