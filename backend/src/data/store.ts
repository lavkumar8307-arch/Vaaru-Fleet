import type {
  Alert,
  Decision,
  Driver,
  Job,
  Location,
  Message,
  Pod,
  SimulationState,
  Vehicle,
  VehicleModel,
} from "../models/types.js";
import { loadAllData } from "./loader.js";

export interface Store {
  vehicles: Map<string, Vehicle>;
  drivers: Map<string, Driver>;
  locations: Map<string, Location>;
  pods: Map<string, Pod>;
  models: Map<string, VehicleModel>;
  jobs: Map<string, Job>;
  decisions: Map<string, Decision>;
  messages: Map<string, Message[]>;
  alerts: Alert[];
  simulation: SimulationState;
}

export async function initStore(): Promise<Store> {
  const data = await loadAllData();

  const newStore: Store = {
    vehicles: new Map(data.vehicles.map((v) => [v.id, v])),
    drivers: new Map(data.drivers.map((d) => [d.id, d])),
    locations: new Map(data.locations.map((l) => [l.id, l])),
    pods: new Map(data.pods.map((p) => [p.id, p])),
    models: new Map(data.models.map((m) => [m.name, m])),
    jobs: new Map(),
    decisions: new Map(),
    messages: new Map(),
    alerts: [],
    simulation: {
      status: "stopped",
      speed: 1,
      temperatureC: 20,
      cargoWeightKg: 0,
      tick: 0,
    },
  };

  store = newStore;
  return newStore;
}

let store: Store | undefined;

export function getStore(): Store {
  if (!store) {
    throw new Error("Store not initialised");
  }
  return store;
}

// Read helpers are safe for any caller.
export function getVehicle(id: string): Vehicle | undefined {
  return getStore().vehicles.get(id);
}

export function listVehicles(): Vehicle[] {
  return [...getStore().vehicles.values()];
}

export function getDriver(id: string): Driver | undefined {
  return getStore().drivers.get(id);
}

export function listDrivers(): Driver[] {
  return [...getStore().drivers.values()];
}

// Write helpers: only services should call updateVehicle, updateDriver,
// and other write helpers. Route handlers and other modules must not mutate the store directly.
export function updateVehicle(
  id: string,
  patch: Partial<Vehicle>,
): Vehicle | undefined {
  const current = getStore().vehicles.get(id);
  if (!current) {
    return undefined;
  }
  const updated: Vehicle = { ...current, ...patch, id: current.id };
  getStore().vehicles.set(id, updated);
  return updated;
}

export function updateDriver(
  id: string,
  patch: Partial<Driver>,
): Driver | undefined {
  const current = getStore().drivers.get(id);
  if (!current) {
    return undefined;
  }
  const updated: Driver = { ...current, ...patch, id: current.id };
  getStore().drivers.set(id, updated);
  return updated;
}

