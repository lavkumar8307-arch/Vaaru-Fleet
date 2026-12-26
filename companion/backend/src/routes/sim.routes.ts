// Simulation state lives in this module for the prototype. Only this service changes simulation state.

import { getStore, updateVehicle } from "../data/store.js";
import { config } from "../config/config.js";
import type {
  Location,
  Pod,
  SimulationState,
  SummaryReport,
  Vehicle,
} from "../models/types.js";
import { createRng, rangeInt } from "../utils/random.js";
import { shortestPath, buildGraph } from "./routing.service.js";
import { predictedRangeKm, degradationRate } from "./range.service.js";
import { raiseAlert } from "./alert.service.js";
import { logInfo } from "../utils/logger.js";

const STANDARD_SPEED_KMH = 40;
const MIN_TEMPERATURE_C = -10;
const MAX_TEMPERATURE_C = 45;
const MIN_CARGO_KG = 0;
const MAX_CARGO_KG = 500;
const ALLOWED_SPEEDS: number[] = [1, 2, 5, 10];

type Broadcaster = (event: { type: string; data: unknown }) => void;

type Route = {
  destination: string;
  remaining: string[];
};

let broadcaster: Broadcaster | undefined;
let timer: NodeJS.Timeout | undefined;
const rng = createRng(config.simulation.seed);

let runInitialised = false;
let deliveryPoints: string[] = [];
let routeGraph: Map<string, Map<string, number>> = new Map();
let nextDestination = 0;
const vehiclePositions = new Map<string, string>();
const vehicleRoutes = new Map<string, Route>();
let waitingMinutes = 0;
let jobsCompleted = 0;
const strandedVehicleIds = new Set<string>();

function broadcast(type: string, data: unknown): void {
  broadcaster?.({ type, data });
}

/**
 * Registers the function used to send live events. Without one, events are dropped.
 */
export function setBroadcaster(fn: Broadcaster): void {
  broadcaster = fn;
}

/**
 * Chooses the delivery points for a new run, using the seeded generator so
 * each run is repeatable. Also builds the checkpoint graph and places every
 * vehicle at the first delivery point.
 */
function initRun(): void {
  const store = getStore();
  const checkpoints: Location[] = [...store.locations.values()].filter(
    (location) => location.type === "checkpoint",
  );

  routeGraph = buildGraph(checkpoints);

  const ids = checkpoints.map((location) => location.id);
  // Fisher-Yates shuffle with the seeded generator, then take the first N.
  for (let i = ids.length - 1; i > 0; i--) {
    const j = rangeInt(0, i, rng);
    [ids[i], ids[j]] = [ids[j], ids[i]];
  }
  deliveryPoints = ids.slice(0, config.simulation.deliveryPointsPerRun);

  if (deliveryPoints.length === 0) {
    throw new Error("No checkpoints available for a simulation run");
  }

  vehiclePositions.clear();
  vehicleRoutes.clear();
  nextDestination = 0;
  for (const vehicle of store.vehicles.values()) {
    vehiclePositions.set(vehicle.id, deliveryPoints[0]);
  }

  runInitialised = true;
}

function scheduleTimer(speed: number): void {
  if (timer) {
    clearInterval(timer);
  }
  timer = setInterval(tickOnce, config.simulation.tickMs / speed);
}

/**
 * Starts the simulation timer if it is not already running.
 */
export function startSimulation(): SimulationState {
  const state = getStore().simulation;

  if (state.status !== "running") {
    if (!runInitialised) {
      initRun();
    }
    state.status = "running";
    scheduleTimer(state.speed);
  }

  broadcast("sim.state", state);
  return state;
}

/**
 * Stops the timer and marks the simulation as paused.
 */
export function pauseSimulation(): SimulationState {
  if (timer) {
    clearInterval(timer);
  }
  timer = undefined;

  const state = getStore().simulation;
  state.status = "paused";
  broadcast("sim.state", state);
  return state;
}

/**
 * Sets the playback speed (1, 2, 5, or 10). If running, the timer is restarted at the new rate.
 */
export function setSpeed(speed: number): SimulationState {
  if (!ALLOWED_SPEEDS.includes(speed)) {
    throw new Error("Speed must be 1, 2, 5, or 10");
  }

  const state = getStore().simulation;
  state.speed = speed;

  if (state.status === "running") {
    scheduleTimer(speed);
  }

  broadcast("sim.state", state);
  return state;
}

/**
 * Updates temperature and/or cargo weight. Values outside their allowed ranges are rejected.
 */
export function setConditions(input: {
  temperatureC?: number;
  cargoWeightKg?: number;
}): SimulationState {
  if (
    input.temperatureC !== undefined &&
    (input.temperatureC < MIN_TEMPERATURE_C ||
      input.temperatureC > MAX_TEMPERATURE_C)
  ) {
    throw new Error(
      `Temperature must be between ${MIN_TEMPERATURE_C} and ${MAX_TEMPERATURE_C} C`,
    );
  }
  if (
    input.cargoWeightKg !== undefined &&
    (input.cargoWeightKg < MIN_CARGO_KG || input.cargoWeightKg > MAX_CARGO_KG)
  ) {
    throw new Error(
      `Cargo weight must be between ${MIN_CARGO_KG} and ${MAX_CARGO_KG} kg`,
    );
  }

  const state = getStore().simulation;
  if (input.temperatureC !== undefined) {
    state.temperatureC = input.temperatureC;
  }
  if (input.cargoWeightKg !== undefined) {
    state.cargoWeightKg = input.cargoWeightKg;
  }

  broadcast("sim.state", state);
  return state;
}

/**
 * Gives an idle vehicle its next delivery point and builds the route to it.
 * Returns undefined if no route exists.
 */
function assignRoute(vehicle: Vehicle): Route | undefined {
  const from = vehiclePositions.get(vehicle.id) ?? deliveryPoints[0];
  const destination = deliveryPoints[nextDestination % deliveryPoints.length];
  nextDestination += 1;

  const route = shortestPath(routeGraph, from, destination);
  if (!route) {
    return undefined;
  }
  return { destination, remaining: route.path.slice(1) };
}

/**
 * Moves one vehicle one leg along its route. A vehicle that cannot reach the
 * next point is marked stranded and put into maintenance.
 */
function stepVehicle(vehicle: Vehicle, temperatureC: number): void {
  const store = getStore();
  const model = store.models.get(vehicle.model);
  if (!model) {
    return;
  }

  let route = vehicleRoutes.get(vehicle.id);
  if (!route) {
    const assigned = assignRoute(vehicle);
    if (!assigned) {
      return;
    }
    route = assigned;
    vehicleRoutes.set(vehicle.id, route);
  }

  if (route.remaining.length === 0) {
    vehicleRoutes.delete(vehicle.id);
    return;
  }

  const from = vehiclePositions.get(vehicle.id) ?? deliveryPoints[0];
  const to = route.remaining[0];
  const legKm = routeGraph.get(from)?.get(to) ?? 0;

  const prediction = predictedRangeKm({
    capacityKwh: model.batteryCapacityKwh,
    soh: vehicle.soh,
    chargePercent: vehicle.batteryLevel,
    weightKg: vehicle.weightKg,
    temperatureC,
    speedKmh: STANDARD_SPEED_KMH,
  });

  // Rule: if the current charge cannot cover the next leg, the vehicle is stranded.
  if (prediction.rangeKm < legKm) {
    strandedVehicleIds.add(vehicle.id);
    updateVehicle(vehicle.id, { status: "maintenance" });
    raiseAlert({
      vehicleId: vehicle.id,
      type: "stranded",
      message: `Cannot reach ${to} with the current charge`,
    });
    vehicleRoutes.delete(vehicle.id);
    return;
  }

  // Battery drop as a percentage of the vehicle's usable capacity.
  const usableFullKwh = model.batteryCapacityKwh * vehicle.soh;
  const energyUsedKwh = legKm * prediction.energyPerKm;
  const dropPercent = (energyUsedKwh / usableFullKwh) * 100;
  const newBattery = Math.max(0, vehicle.batteryLevel - dropPercent);

  updateVehicle(vehicle.id, {
    batteryLevel: Math.round(newBattery * 10) / 10,
  });
  vehiclePositions.set(vehicle.id, to);
  route.remaining.shift();

  // Arriving at the last point of the route completes a job.
  if (route.remaining.length === 0) {
    jobsCompleted += 1;
    vehicleRoutes.delete(vehicle.id);
  }
}

/**
 * Counts pods that have at least one vehicle waiting at their location.
 * Prototype rule: each such pod adds one minute of waiting.
 */
function countWaitingPods(pods: Pod[]): number {
  const occupied = new Set(vehiclePositions.values());
  return pods.filter((pod) => occupied.has(pod.locationId)).length;
}

/**
 * Advances the simulation by one tick. Each working or ready vehicle takes one step.
 */
export function tickOnce(): void {
  const store = getStore();
  const state = store.simulation;
  state.tick += 1;

  for (const vehicle of store.vehicles.values()) {
    if (vehicle.status !== "working" && vehicle.status !== "ready") {
      continue;
    }
    stepVehicle(vehicle, state.temperatureC);
  }

  waitingMinutes += countWaitingPods([...store.pods.values()]);

  const strandedCount = strandedVehicleIds.size;
  logInfo(
    `Tick ${state.tick}: jobs completed ${jobsCompleted}, stranded ${strandedCount}`,
  );
  broadcast("sim.tick", { tick: state.tick, jobsCompleted, strandedCount });
}

/**
 * Returns the end-of-run summary, including degradation per vehicle.
 */
export function getSummary(): SummaryReport {
  const store = getStore();
  const degradationByVehicle: Record<string, number> = {};

  for (const vehicle of store.vehicles.values()) {
    const model = store.models.get(vehicle.model);
    if (!model) {
      continue;
    }
    const rate = degradationRate({
      initialCapacityKwh: model.batteryCapacityKwh,
      currentCapacityKwh: model.batteryCapacityKwh * vehicle.soh,
      elapsedCycles: vehicle.chargeCycles,
    });
    degradationByVehicle[vehicle.id] = Math.round(rate * 10000) / 10000;
  }

  return {
    jobsCompleted,
    strandedVehicles: strandedVehicleIds.size,
    totalWaitingMinutes: waitingMinutes,
    degradationByVehicle,
  };
}

/**
 * Returns the current simulation state.
 */
export function getState(): SimulationState {
  return getStore().simulation;
}

/**
 * Returns the location ID where a vehicle currently is, or undefined if it has no position yet.
 */
export function getVehiclePosition(vehicleId: string): string | undefined {
  return vehiclePositions.get(vehicleId);
}

