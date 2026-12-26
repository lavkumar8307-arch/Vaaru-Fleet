import { getStore } from "../data/store.js";
import { config } from "../config/config.js";
import type { Alert, Pod, Vehicle } from "../models/types.js";
import { randomUUID } from "node:crypto";

/**
 * Creates an alert and stores it. For pod alerts that are not tied to one
 * vehicle, use the vehicleId "SYSTEM".
 */
export function raiseAlert(input: {
  vehicleId: string;
  type: string;
  message: string;
}): Alert {
  const alert: Alert = {
    id: randomUUID(),
    vehicleId: input.vehicleId,
    type: input.type,
    message: input.message,
    timestamp: new Date().toISOString(),
  };

  getStore().alerts.push(alert);
  return alert;
}

/**
 * Raises a maintenance alert if the vehicle is in maintenance. Returns null otherwise.
 */
export function maintenanceAlert(vehicle: Vehicle): Alert | null {
  if (vehicle.status !== "maintenance") {
    return null;
  }

  return raiseAlert({
    vehicleId: vehicle.id,
    type: "maintenance",
    message: "Something is wrong, check this vehicle",
  });
}

/**
 * Raises a shortfall alert if the predicted arrival charge is below the reserve.
 * Returns null otherwise.
 */
export function shortfallAlert(input: {
  vehicleId: string;
  arrivalChargePercent: number;
}): Alert | null {
  const reserve = config.battery.reserveLevelPercent;
  if (input.arrivalChargePercent >= reserve) {
    return null;
  }

  return raiseAlert({
    vehicleId: input.vehicleId,
    type: "shortfall",
    message: `Predicted to arrive with about ${input.arrivalChargePercent}%, below the ${reserve}% reserve`,
  });
}

/**
 * Raises a pod-overloaded alert if more vehicles are queued than the pod can hold.
 * Returns null otherwise. Pod alerts not tied to one vehicle use the vehicleId "SYSTEM".
 */
export function overloadedPodAlert(input: {
  vehicleId: string;
  pod: Pod;
  queuedVehicles: number;
  capacity: number;
}): Alert | null {
  if (input.queuedVehicles <= input.capacity) {
    return null;
  }

  return raiseAlert({
    vehicleId: input.vehicleId,
    type: "pod-overloaded",
    message: `Pod ${input.pod.id} has ${input.queuedVehicles} vehicles waiting, above its capacity of ${input.capacity}`,
  });
}

/**
 * Returns all alerts, newest first.
 */
export function listAlerts(): Alert[] {
  return getStore().alerts.slice().reverse();
}

