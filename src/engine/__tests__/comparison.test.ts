import { describe, expect, it } from 'vitest';
import checkpointsData from '../../data/checkpoints.json';
import podsData from '../../data/pods.json';
import vehiclesData from '../../data/vehicles.json';
import driversData from '../../data/drivers.json';
import routesData from '../../data/routes.json';
import { buildAdjacencyList } from '../router';
import { COMPARISON_BENCHMARK_JOBS, runPlannerComparison } from '../ratedRangePlanner';
import type { ChargingPod, Checkpoint, Driver, RouteGraph, Vehicle } from '../../types/fleet';

describe('Vaaru vs Rated-Range Planner Comparison', () => {
  const checkpoints = checkpointsData as Checkpoint[];
  const pods = podsData as ChargingPod[];
  const vehicles = vehiclesData as Vehicle[];
  const drivers = driversData as Driver[];
  const adj = buildAdjacencyList(routesData as RouteGraph);

  it('prevents stranded vehicles while rated-range baseline strands vehicles under load/cold', () => {
    expect(checkpoints).toHaveLength(50);
    const report = runPlannerComparison(
      COMPARISON_BENCHMARK_JOBS,
      vehicles,
      drivers,
      adj,
      pods,
    );

    expect(report.vaaru.strandedVehicles).toBe(0);
    expect(report.vaaru.jobsCompleted).toBeGreaterThan(0);
    expect(report.ratedRange.strandedVehicles).toBeGreaterThan(0);
  });
});
