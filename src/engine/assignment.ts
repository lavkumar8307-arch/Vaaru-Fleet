import type {
  AssignmentDecision,
  ChargingPod,
  Driver,
  DriverLevel,
  JobDifficulty,
  JobRequest,
  LegPlan,
  Vehicle,
  VehicleEvaluation,
} from '../types/fleet';
import {
  RESERVE_CHARGE,
  TARGET_POD_CHARGE,
  calcArrivalCharge,
  checkLegWithReserve,
} from './battery';
import { type AdjacencyList, findNearestPod, findShortestPath } from './router';

const LEVEL_RANK: Record<DriverLevel, number> = {
  Beginner: 0,
  Novice: 1,
  Regular: 2,
  Pro: 3,
  Expert: 4,
  Grandmaster: 5,
};

const MIN_LEVEL_BY_DIFFICULTY: Record<JobDifficulty, DriverLevel> = {
  easy: 'Beginner',
  medium: 'Regular',
  hard: 'Pro',
  critical: 'Expert',
};

export function calcDriverScore(driver: Pick<Driver, 'customerRating' | 'companyRecord'>): number {
  return Number((0.5 * driver.customerRating + 0.5 * driver.companyRecord).toFixed(1));
}

export function isDriverEligibleForDifficulty(
  level: DriverLevel,
  difficulty: JobDifficulty,
): boolean {
  return LEVEL_RANK[level] >= LEVEL_RANK[MIN_LEVEL_BY_DIFFICULTY[difficulty]];
}

export function selectBestDriver(
  drivers: Driver[],
  difficulty: JobDifficulty,
  preferredDriverId?: string | null,
): { driver: Driver; score: number } | null {
  const eligible = drivers.filter(
    (d) => d.status === 'available' && isDriverEligibleForDifficulty(d.level, difficulty),
  );
  if (eligible.length === 0) return null;

  if (preferredDriverId) {
    const preferred = eligible.find((d) => d.id === preferredDriverId);
    if (preferred) {
      return { driver: preferred, score: calcDriverScore(preferred) };
    }
  }

  let best = eligible[0]!;
  let bestScore = calcDriverScore(best);
  for (let i = 1; i < eligible.length; i++) {
    const candidate = eligible[i]!;
    const score = calcDriverScore(candidate);
    if (
      score > bestScore ||
      (score === bestScore && LEVEL_RANK[candidate.level] > LEVEL_RANK[best.level])
    ) {
      best = candidate;
      bestScore = score;
    }
  }
  return { driver: best, score: bestScore };
}

function evaluateDirectRoute(
  vehicle: Vehicle,
  job: JobRequest,
  adj: AdjacencyList,
  pods: ChargingPod[],
): VehicleEvaluation {
  const effectiveSpeed = Math.min(job.speedKmh, vehicle.topSpeedKmh);
  const toPickup = findShortestPath(adj, vehicle.currentNodeId, job.pickupId);
  const toDropoff = findShortestPath(adj, job.pickupId, job.dropoffId);
  const nearestFromDropoff = findNearestPod(adj, job.dropoffId, pods);

  if (!toPickup.found || !toDropoff.found || !nearestFromDropoff) {
    return {
      vehicleId: vehicle.id,
      vehicleName: vehicle.name,
      model: vehicle.model,
      accepted: false,
      requiresChargingStop: false,
      chargingPodId: null,
      reason: 'No connected road route between vehicle, pickup, dropoff, and charging pod',
      legs: [],
      totalDistanceKm: 0,
      arrivalCharge: vehicle.charge,
      postPodCharge: null,
      nearestPodId: null,
      nearestPodDistanceKm: null,
    };
  }

  // Leg 1: empty deadhead to pickup
  const deadhead = calcArrivalCharge(
    { batteryKWh: vehicle.batteryKWh, soh: vehicle.soh, charge: vehicle.charge },
    toPickup.distanceKm,
    {
      baseRate: vehicle.baseRate,
      tempC: job.tempC,
      cargoKg: 0,
      speedKmh: effectiveSpeed,
    },
  );

  // Leg 2: loaded delivery from pickup to dropoff + reserve to nearest pod
  const deliveryCheck = checkLegWithReserve(
    { batteryKWh: vehicle.batteryKWh, soh: vehicle.soh, charge: deadhead.arrivalCharge },
    toDropoff.distanceKm,
    {
      baseRate: vehicle.baseRate,
      tempC: job.tempC,
      cargoKg: job.cargoKg,
      speedKmh: effectiveSpeed,
    },
    nearestFromDropoff.path.distanceKm,
    0,
  );

  const legs: LegPlan[] = [
    {
      kind: 'to_pickup',
      fromId: vehicle.currentNodeId,
      toId: job.pickupId,
      distanceKm: toPickup.distanceKm,
      nodePath: toPickup.nodePath,
      geometry: toPickup.geometry,
      energyKWh: Number(deadhead.energyUsedKWh.toFixed(3)),
      startCharge: vehicle.charge,
      endCharge: deadhead.arrivalCharge,
    },
    {
      kind: 'to_dropoff',
      fromId: job.pickupId,
      toId: job.dropoffId,
      distanceKm: toDropoff.distanceKm,
      nodePath: toDropoff.nodePath,
      geometry: toDropoff.geometry,
      energyKWh: Number(deliveryCheck.legEnergyKWh.toFixed(3)),
      startCharge: deadhead.arrivalCharge,
      endCharge: deliveryCheck.arrivalCharge,
    },
  ];

  const totalDistanceKm = Number((toPickup.distanceKm + toDropoff.distanceKm).toFixed(3));

  return {
    vehicleId: vehicle.id,
    vehicleName: vehicle.name,
    model: vehicle.model,
    accepted: deliveryCheck.allowed && deadhead.arrivalCharge >= RESERVE_CHARGE,
    requiresChargingStop: false,
    chargingPodId: null,
    reason: deliveryCheck.reason,
    legs,
    totalDistanceKm,
    arrivalCharge: deliveryCheck.arrivalCharge,
    postPodCharge: deliveryCheck.postPodCharge,
    nearestPodId: nearestFromDropoff.pod.id,
    nearestPodDistanceKm: nearestFromDropoff.path.distanceKm,
  };
}

function evaluateWithChargingStop(
  vehicle: Vehicle,
  job: JobRequest,
  adj: AdjacencyList,
  pods: ChargingPod[],
): VehicleEvaluation | null {
  const effectiveSpeed = Math.min(job.speedKmh, vehicle.topSpeedKmh);
  const nearestFromDropoff = findNearestPod(adj, job.dropoffId, pods);
  if (!nearestFromDropoff) return null;

  let bestPlan: VehicleEvaluation | null = null;

  for (const pod of pods) {
    const toPod = findShortestPath(adj, vehicle.currentNodeId, pod.checkpointId);
    if (!toPod.found) continue;

    // Must be able to reach the pod itself with 15% reserve intact
    const podLeg = calcArrivalCharge(
      { batteryKWh: vehicle.batteryKWh, soh: vehicle.soh, charge: vehicle.charge },
      toPod.distanceKm,
      {
        baseRate: vehicle.baseRate,
        tempC: job.tempC,
        cargoKg: 0,
        speedKmh: effectiveSpeed,
      },
    );
    if (podLeg.arrivalCharge < RESERVE_CHARGE) continue;

    const chargeAfterPod = Math.max(podLeg.arrivalCharge, TARGET_POD_CHARGE);
    const podToPickup = findShortestPath(adj, pod.checkpointId, job.pickupId);
    const pickupToDropoff = findShortestPath(adj, job.pickupId, job.dropoffId);
    if (!podToPickup.found || !pickupToDropoff.found) continue;

    const deadhead = calcArrivalCharge(
      { batteryKWh: vehicle.batteryKWh, soh: vehicle.soh, charge: chargeAfterPod },
      podToPickup.distanceKm,
      {
        baseRate: vehicle.baseRate,
        tempC: job.tempC,
        cargoKg: 0,
        speedKmh: effectiveSpeed,
      },
    );
    if (deadhead.arrivalCharge < RESERVE_CHARGE) continue;

    const deliveryCheck = checkLegWithReserve(
      { batteryKWh: vehicle.batteryKWh, soh: vehicle.soh, charge: deadhead.arrivalCharge },
      pickupToDropoff.distanceKm,
      {
        baseRate: vehicle.baseRate,
        tempC: job.tempC,
        cargoKg: job.cargoKg,
        speedKmh: effectiveSpeed,
      },
      nearestFromDropoff.path.distanceKm,
      0,
    );

    if (!deliveryCheck.allowed) continue;

    const totalDistanceKm = Number(
      (toPod.distanceKm + podToPickup.distanceKm + pickupToDropoff.distanceKm).toFixed(3),
    );

    const candidate: VehicleEvaluation = {
      vehicleId: vehicle.id,
      vehicleName: vehicle.name,
      model: vehicle.model,
      accepted: true,
      requiresChargingStop: true,
      chargingPodId: pod.id,
      reason: `Charging stop at ${pod.name} to ${(chargeAfterPod * 100).toFixed(0)}%; arrives at ${(deliveryCheck.arrivalCharge * 100).toFixed(1)}%, pod ${(deliveryCheck.postPodCharge * 100).toFixed(1)}%`,
      legs: [
        {
          kind: 'to_pod',
          fromId: vehicle.currentNodeId,
          toId: pod.checkpointId,
          distanceKm: toPod.distanceKm,
          nodePath: toPod.nodePath,
          geometry: toPod.geometry,
          energyKWh: Number(podLeg.energyUsedKWh.toFixed(3)),
          startCharge: vehicle.charge,
          endCharge: podLeg.arrivalCharge,
        },
        {
          kind: 'to_pickup',
          fromId: pod.checkpointId,
          toId: job.pickupId,
          distanceKm: podToPickup.distanceKm,
          nodePath: podToPickup.nodePath,
          geometry: podToPickup.geometry,
          energyKWh: Number(deadhead.energyUsedKWh.toFixed(3)),
          startCharge: chargeAfterPod,
          endCharge: deadhead.arrivalCharge,
        },
        {
          kind: 'to_dropoff',
          fromId: job.pickupId,
          toId: job.dropoffId,
          distanceKm: pickupToDropoff.distanceKm,
          nodePath: pickupToDropoff.nodePath,
          geometry: pickupToDropoff.geometry,
          energyKWh: Number(deliveryCheck.legEnergyKWh.toFixed(3)),
          startCharge: deadhead.arrivalCharge,
          endCharge: deliveryCheck.arrivalCharge,
        },
      ],
      totalDistanceKm,
      arrivalCharge: deliveryCheck.arrivalCharge,
      postPodCharge: deliveryCheck.postPodCharge,
      nearestPodId: nearestFromDropoff.pod.id,
      nearestPodDistanceKm: nearestFromDropoff.path.distanceKm,
    };

    if (!bestPlan || candidate.totalDistanceKm < bestPlan.totalDistanceKm) {
      bestPlan = candidate;
    }
  }

  return bestPlan;
}

export function evaluateVehicleForJob(
  vehicle: Vehicle,
  job: JobRequest,
  adj: AdjacencyList,
  pods: ChargingPod[],
): VehicleEvaluation {
  if (vehicle.status !== 'ready') {
    return {
      vehicleId: vehicle.id,
      vehicleName: vehicle.name,
      model: vehicle.model,
      accepted: false,
      requiresChargingStop: false,
      chargingPodId: null,
      reason: `Vehicle status is '${vehicle.status}' (must be 'ready')`,
      legs: [],
      totalDistanceKm: 0,
      arrivalCharge: vehicle.charge,
      postPodCharge: null,
      nearestPodId: null,
      nearestPodDistanceKm: null,
    };
  }

  if (job.cargoKg > vehicle.maxCargoKg) {
    return {
      vehicleId: vehicle.id,
      vehicleName: vehicle.name,
      model: vehicle.model,
      accepted: false,
      requiresChargingStop: false,
      chargingPodId: null,
      reason: `Cargo ${job.cargoKg} kg exceeds ${vehicle.model} capacity (${vehicle.maxCargoKg} kg)`,
      legs: [],
      totalDistanceKm: 0,
      arrivalCharge: vehicle.charge,
      postPodCharge: null,
      nearestPodId: null,
      nearestPodDistanceKm: null,
    };
  }

  const direct = evaluateDirectRoute(vehicle, job, adj, pods);
  if (direct.accepted) return direct;

  const withPod = evaluateWithChargingStop(vehicle, job, adj, pods);
  if (withPod) return withPod;

  return direct;
}

export function assignJob(
  job: JobRequest,
  vehicles: Vehicle[],
  drivers: Driver[],
  adj: AdjacencyList,
  pods: ChargingPod[],
): AssignmentDecision {
  const evaluations = vehicles.map((v) => evaluateVehicleForJob(v, job, adj, pods));
  const accepted = evaluations.filter((e) => e.accepted);

  if (accepted.length === 0) {
    const firstReason = evaluations[0]?.reason ?? 'No vehicles available';
    return {
      jobId: job.id,
      accepted: false,
      vehicleId: null,
      driverId: null,
      driverScore: null,
      chargingPodId: null,
      reason: `Rejected: no vehicle can complete job with 15% reserve (${firstReason})`,
      legs: [],
      totalDistanceKm: 0,
      arrivalCharge: 0,
      postPodCharge: null,
      evaluations,
    };
  }

  // Prefer direct routes (no charging stop) first, then shortest total distance
  accepted.sort((a, b) => {
    if (a.requiresChargingStop !== b.requiresChargingStop) {
      return a.requiresChargingStop ? 1 : -1;
    }
    return a.totalDistanceKm - b.totalDistanceKm;
  });

  const bestEval = accepted[0]!;
  const chosenVehicle = vehicles.find((v) => v.id === bestEval.vehicleId)!;
  const driverPick = selectBestDriver(drivers, job.difficulty, chosenVehicle.assignedDriverId);

  if (!driverPick) {
    return {
      jobId: job.id,
      accepted: false,
      vehicleId: null,
      driverId: null,
      driverScore: null,
      chargingPodId: null,
      reason: `Rejected: no available driver meets '${MIN_LEVEL_BY_DIFFICULTY[job.difficulty]}' level for '${job.difficulty}' job`,
      legs: [],
      totalDistanceKm: 0,
      arrivalCharge: 0,
      postPodCharge: null,
      evaluations,
    };
  }

  return {
    jobId: job.id,
    accepted: true,
    vehicleId: chosenVehicle.id,
    driverId: driverPick.driver.id,
    driverScore: driverPick.score,
    chargingPodId: bestEval.chargingPodId,
    reason: `Assigned ${chosenVehicle.name} + ${driverPick.driver.name} (${driverPick.driver.level}, score ${driverPick.score}). ${bestEval.reason}`,
    legs: bestEval.legs,
    totalDistanceKm: bestEval.totalDistanceKm,
    arrivalCharge: bestEval.arrivalCharge,
    postPodCharge: bestEval.postPodCharge,
    evaluations,
  };
}
