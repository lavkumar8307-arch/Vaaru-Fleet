import { config } from "../config/config.js";
import type { Decision, Job, Location, Pod, Vehicle, VehicleModel } from "../models/types.js";
import { shortestPath, planWithCharging } from "./routing.service.js";
import { predictedRangeKm } from "./range.service.js";
import { logDecision } from "../utils/logger.js";

/**
 * Decides whether a vehicle can finish a job and explains why.
 *
 * Steps, in order:
 * 1. Reject if the vehicle is not in the "ready" status.
 * 2. Find the shortest route from pickup to drop-off. Reject if none exists.
 * 3. Build a charging plan along that route, inserting pods when the charge
 *    would fall below the reserve.
 * 4. Compute the predicted range for explanation. This is informational only;
 *    the charging plan decides reachability.
 * 5. Accept if the plan is reachable and arrives at or above the reserve,
 *    otherwise reject with a reason that explains the shortfall.
 * 6. Return a Decision built from the results.
 * 7. Log the decision before returning.
 *
 * This function is pure apart from the log call and does not write to the store.
 */
export function decideJob(input: {
  job: Job;
  vehicle: Vehicle;
  model: VehicleModel;
  locations: Location[];
  graph: Map<string, Map<string, number>>;
  pods: Pod[];
  speedKmh: number;
  temperatureC: number;
}): Decision {
  const { job, vehicle, model, locations, graph, pods, speedKmh, temperatureC } = input;

  // Step 1: vehicle status check.
  if (vehicle.status !== "ready") {
    const reason = `Vehicle is not ready (status: ${vehicle.status})`;
    logDecision(job.id, "REJECT", reason);
    return {
      jobId: job.id,
      outcome: "REJECT",
      reason,
      arrivalChargePercent: 0,
      chargingStops: [],
    };
  }

  // Step 2: route.
  const locationsById = new Map(locations.map((l) => [l.id, l]));
  const route = shortestPath(graph, job.pickupId, job.dropoffId);
  if (route === null) {
    const reason = "No route found between pickup and drop-off";
    logDecision(job.id, "REJECT", reason);
    return {
      jobId: job.id,
      outcome: "REJECT",
      reason,
      arrivalChargePercent: 0,
      chargingStops: [],
    };
  }

  // Step 3: charging plan.
  const plan = planWithCharging({
    path: route.path,
    locationsById,
    pods,
    startChargePercent: vehicle.batteryLevel,
    capacityKwh: model.batteryCapacityKwh,
    soh: vehicle.soh,
    weightKg: vehicle.weightKg,
    temperatureC,
    speedKmh,
  });

  // Step 4: range check for explanation. The result is informational only,
  // so reachability is still decided by the charging plan in step 5.
  const rangeCheck = predictedRangeKm({
    capacityKwh: model.batteryCapacityKwh,
    soh: vehicle.soh,
    chargePercent: vehicle.batteryLevel,
    weightKg: vehicle.weightKg,
    temperatureC,
    speedKmh,
  });
  void rangeCheck;

  // Step 5: outcome.
  const reserve = config.battery.reserveLevelPercent;
  let outcome: Decision["outcome"];
  let reason: string;

  if (plan.reachable && plan.arrivalChargePercent >= reserve) {
    outcome = "ACCEPT";
    reason = `Arrives with about ${plan.arrivalChargePercent}%, above the ${reserve}% reserve`;
    if (plan.chargingStops.length > 0) {
      reason += ` via ${plan.chargingStops.join(", ")}`;
    }
  } else if (!plan.reachable) {
    outcome = "REJECT";
    reason = "Cannot reach the drop-off even with available pods";
  } else {
    outcome = "REJECT";
    reason = `Arrives with about ${plan.arrivalChargePercent}%, below the ${reserve}% reserve`;
  }

  // Step 6: build the decision.
  const decision: Decision = {
    jobId: job.id,
    outcome,
    reason,
    arrivalChargePercent: plan.reachable ? plan.arrivalChargePercent : 0,
    chargingStops: plan.chargingStops,
  };

  // Step 7: log and return.
  logDecision(job.id, outcome, reason);
  return decision;
}


