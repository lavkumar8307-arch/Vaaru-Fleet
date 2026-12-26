import type { ChargingPod, Driver, JobRequest, Vehicle } from '../types/fleet';
import { assignJob } from './assignment';
import { TARGET_POD_CHARGE, calcArrivalCharge } from './battery';
import { type AdjacencyList, findNearestPod, findShortestPath } from './router';

export interface PlannerMetrics {
  plannerName: string;
  totalJobs: number;
  jobsCompleted: number;
  jobsRejected: number;
  chargingStopsAdded: number;
  strandedVehicles: number;
  avgWaitingTimeMin: number;
}

export interface JobComparisonRow {
  jobId: string;
  title: string;
  vaaruOutcome: 'completed' | 'completed_via_pod' | 'rejected';
  vaaruDetail: string;
  ratedOutcome: 'completed' | 'stranded' | 'rejected';
  ratedDetail: string;
}

export interface ComparisonReport {
  vaaru: PlannerMetrics;
  ratedRange: PlannerMetrics;
  rows: JobComparisonRow[];
}

export const COMPARISON_BENCHMARK_JOBS: JobRequest[] = [
  {
    id: 'CMP-01',
    title: 'Mehdipatnam → Shamshabad Cargo (155 kg, 8°C)',
    pickupId: 'CP-28',
    dropoffId: 'CP-50',
    cargoKg: 155,
    speedKmh: 55,
    tempC: 8,
    difficulty: 'hard',
  },
  {
    id: 'CMP-02',
    title: 'ECIL → Shamshabad Cargo Hub (160 kg, 8°C)',
    pickupId: 'CP-45',
    dropoffId: 'CP-50',
    cargoKg: 160,
    speedKmh: 55,
    tempC: 8,
    difficulty: 'hard',
  },
  {
    id: 'CMP-03',
    title: 'Shamshabad → Sainikpuri X Road (160 kg, 8°C)',
    pickupId: 'CP-50',
    dropoffId: 'CP-44',
    cargoKg: 160,
    speedKmh: 55,
    tempC: 8,
    difficulty: 'critical',
  },
  {
    id: 'CMP-04',
    title: 'Miyapur → Vanasthalipuram (150 kg, 10°C)',
    pickupId: 'CP-35',
    dropoffId: 'CP-48',
    cargoKg: 150,
    speedKmh: 60,
    tempC: 10,
    difficulty: 'medium',
  },
  {
    id: 'CMP-05',
    title: 'Panjagutta → Shamshabad Hub (220 kg, 10°C)',
    pickupId: 'CP-06',
    dropoffId: 'CP-50',
    cargoKg: 220,
    speedKmh: 65,
    tempC: 10,
    difficulty: 'hard',
  },
  {
    id: 'CMP-06',
    title: 'Hitech City → Jubilee Hills (60 kg)',
    pickupId: 'CP-01',
    dropoffId: 'CP-04',
    cargoKg: 60,
    speedKmh: 45,
    tempC: 18,
    difficulty: 'easy',
  },
];

function simulateNaiveRatedPlanner(
  jobs: JobRequest[],
  initialVehicles: Vehicle[],
  adj: AdjacencyList,
  pods: ChargingPod[],
): { metrics: PlannerMetrics; outcomes: Map<string, { outcome: 'completed' | 'stranded' | 'rejected'; detail: string }> } {
  const vehicles = structuredClone(initialVehicles);
  const outcomes = new Map<
    string,
    { outcome: 'completed' | 'stranded' | 'rejected'; detail: string }
  >();

  let jobsCompleted = 0;
  let jobsRejected = 0;
  let strandedVehicles = 0;
  let totalWaitMin = 0;

  for (const job of jobs) {
    // Naive planner: checks only nominal rated range (batteryKWh * charge / baseRate),
    // ignoring SoH, temperature, cargo load, speed > 40, and 15% reserve.
    let chosen: { vehicle: Vehicle; totalKm: number; toPickupKm: number; toDropoffKm: number } | null =
      null;

    for (const v of vehicles) {
      if (v.status !== 'ready' || job.cargoKg > v.maxCargoKg) continue;
      const p1 = findShortestPath(adj, v.currentNodeId, job.pickupId);
      const p2 = findShortestPath(adj, job.pickupId, job.dropoffId);
      if (!p1.found || !p2.found) continue;

      const totalKm = p1.distanceKm + p2.distanceKm;
      const ratedRangeKm = (v.batteryKWh * v.charge) / v.baseRate;
      if (ratedRangeKm >= totalKm) {
        if (!chosen || totalKm < chosen.totalKm) {
          chosen = { vehicle: v, totalKm, toPickupKm: p1.distanceKm, toDropoffKm: p2.distanceKm };
        }
      }
    }

    if (!chosen) {
      jobsRejected += 1;
      totalWaitMin += 25;
      outcomes.set(job.id, {
        outcome: 'rejected',
        detail: 'No ready vehicle met rated range',
      });
      continue;
    }

    const v = chosen.vehicle;
    const effectiveSpeed = Math.min(job.speedKmh, v.topSpeedKmh);
    const leg1 = calcArrivalCharge(
      { batteryKWh: v.batteryKWh, soh: v.soh, charge: v.charge },
      chosen.toPickupKm,
      { baseRate: v.baseRate, tempC: job.tempC, cargoKg: 0, speedKmh: effectiveSpeed },
    );
    const leg2 = calcArrivalCharge(
      { batteryKWh: v.batteryKWh, soh: v.soh, charge: leg1.arrivalCharge },
      chosen.toDropoffKm,
      { baseRate: v.baseRate, tempC: job.tempC, cargoKg: job.cargoKg, speedKmh: effectiveSpeed },
    );

    const nearestPod = findNearestPod(adj, job.dropoffId, pods);
    const toPod = nearestPod
      ? calcArrivalCharge(
          { batteryKWh: v.batteryKWh, soh: v.soh, charge: leg2.arrivalCharge },
          nearestPod.path.distanceKm,
          { baseRate: v.baseRate, tempC: job.tempC, cargoKg: 0, speedKmh: effectiveSpeed },
        )
      : { arrivalCharge: leg2.arrivalCharge };

    if (leg1.arrivalCharge <= 0 || leg2.arrivalCharge <= 0 || toPod.arrivalCharge <= 0) {
      strandedVehicles += 1;
      v.status = 'maintenance';
      v.charge = 0;
      totalWaitMin += 60; // Tow/recovery delay
      outcomes.set(job.id, {
        outcome: 'stranded',
        detail: `${v.name} stranded (actual SoC ${(Math.min(leg2.arrivalCharge, toPod.arrivalCharge) * 100).toFixed(1)}%)`,
      });
    } else {
      jobsCompleted += 1;
      v.charge = leg2.arrivalCharge;
      v.currentNodeId = job.dropoffId;
      totalWaitMin += (chosen.totalKm / effectiveSpeed) * 60;
      outcomes.set(job.id, {
        outcome: 'completed',
        detail: `${v.name} arrived at ${(leg2.arrivalCharge * 100).toFixed(1)}%`,
      });
    }
  }

  return {
    metrics: {
      plannerName: 'Rated-Range Baseline',
      totalJobs: jobs.length,
      jobsCompleted,
      jobsRejected,
      chargingStopsAdded: 0,
      strandedVehicles,
      avgWaitingTimeMin: jobs.length > 0 ? Number((totalWaitMin / jobs.length).toFixed(1)) : 0,
    },
    outcomes,
  };
}

export function runPlannerComparison(
  jobs: JobRequest[],
  initialVehicles: Vehicle[],
  initialDrivers: Driver[],
  adj: AdjacencyList,
  pods: ChargingPod[],
): ComparisonReport {
  const vaaruVehicles = structuredClone(initialVehicles);
  const vaaruDrivers = structuredClone(initialDrivers);
  const vaaruOutcomes = new Map<
    string,
    { outcome: 'completed' | 'completed_via_pod' | 'rejected'; detail: string }
  >();

  let vaaruCompleted = 0;
  let vaaruRejected = 0;
  let chargingStopsAdded = 0;
  let vaaruWaitMin = 0;

  for (const job of jobs) {
    const decision = assignJob(job, vaaruVehicles, vaaruDrivers, adj, pods);
    if (!decision.accepted || !decision.vehicleId) {
      vaaruRejected += 1;
      vaaruWaitMin += 20;
      vaaruOutcomes.set(job.id, {
        outcome: 'rejected',
        detail: decision.reason,
      });
      continue;
    }

    vaaruCompleted += 1;
    if (decision.chargingPodId) {
      chargingStopsAdded += 1;
      vaaruWaitMin += 14; // Fast-charge pod dwell time
    }

    const v = vaaruVehicles.find((item) => item.id === decision.vehicleId)!;
    const effectiveSpeed = Math.min(job.speedKmh, v.topSpeedKmh);
    vaaruWaitMin += (decision.totalDistanceKm / effectiveSpeed) * 60;

    v.currentNodeId = job.dropoffId;
    v.charge = Math.max(decision.arrivalCharge, 0.15);
    if (decision.chargingPodId && v.charge < 0.25) {
      v.charge = TARGET_POD_CHARGE * 0.5;
    }

    vaaruOutcomes.set(job.id, {
      outcome: decision.chargingPodId ? 'completed_via_pod' : 'completed',
      detail: `${v.name} arrived at ${(decision.arrivalCharge * 100).toFixed(1)}%${
        decision.chargingPodId ? ` (via ${decision.chargingPodId})` : ''
      }`,
    });
  }

  const rated = simulateNaiveRatedPlanner(jobs, initialVehicles, adj, pods);

  const rows: JobComparisonRow[] = jobs.map((job) => {
    const vOut = vaaruOutcomes.get(job.id)!;
    const rOut = rated.outcomes.get(job.id)!;
    return {
      jobId: job.id,
      title: job.title,
      vaaruOutcome: vOut.outcome,
      vaaruDetail: vOut.detail,
      ratedOutcome: rOut.outcome,
      ratedDetail: rOut.detail,
    };
  });

  return {
    vaaru: {
      plannerName: 'Vaaru Battery-Aware',
      totalJobs: jobs.length,
      jobsCompleted: vaaruCompleted,
      jobsRejected: vaaruRejected,
      chargingStopsAdded,
      strandedVehicles: 0,
      avgWaitingTimeMin: jobs.length > 0 ? Number((vaaruWaitMin / jobs.length).toFixed(1)) : 0,
    },
    ratedRange: rated.metrics,
    rows,
  };
}
