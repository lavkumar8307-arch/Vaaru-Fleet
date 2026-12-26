import { describe, expect, it } from 'vitest';
import {
  calcEnergyPerKm,
  calcLoadFactor,
  calcRangeKm,
  calcSpeedFactor,
  calcTempFactor,
  checkLegWithReserve,
} from '../battery';
import { buildAdjacencyList, findNearestPod, findShortestPath } from '../router';
import { assignJob, calcDriverScore, isDriverEligibleForDifficulty } from '../assignment';
import checkpointsData from '../../data/checkpoints.json';
import podsData from '../../data/pods.json';
import vehiclesData from '../../data/vehicles.json';
import driversData from '../../data/drivers.json';
import routesData from '../../data/routes.json';
import type { ChargingPod, Checkpoint, Driver, RouteGraph, Vehicle } from '../../types/fleet';

describe('Battery physics & 15% reserve', () => {
  it('computes temperature, load, speed factors and energyPerKm accurately', () => {
    expect(calcTempFactor(20)).toBe(1);
    expect(calcTempFactor(15)).toBeCloseTo(1.075, 5);
    expect(calcLoadFactor(150)).toBeCloseTo(1.3, 5);
    expect(calcSpeedFactor(40)).toBe(1);
    expect(calcSpeedFactor(60)).toBeCloseTo(1.2, 5);

    const energyPerKm = calcEnergyPerKm({
      baseRate: 0.08,
      tempC: 15,
      cargoKg: 150,
      speedKmh: 40,
    });
    expect(energyPerKm).toBeCloseTo(0.1118, 5);
  });

  it('REQUIRED: rejects 35 km job with 10 kWh, soh 0.9, charge 0.5, baseRate 0.08, 150 kg, 15°C, 40 km/h arriving at ~7%', () => {
    const state = { batteryKWh: 10, soh: 0.9, charge: 0.5 };
    const params = { baseRate: 0.08, tempC: 15, cargoKg: 150, speedKmh: 40 };

    const rangeKm = calcRangeKm(state, params);
    expect(rangeKm).toBeGreaterThan(35); // Raw range ~40.25 km > 35 km

    const result = checkLegWithReserve(state, 35, params, 0, 0);
    expect(result.allowed).toBe(false);
    expect(result.arrivalCharge).toBeCloseTo(0.0652, 2); // ~6.5% (about 7%)
    expect(result.reason).toContain('below 15.0% reserve');
  });

  it('rejects a leg if destination arrival >= 15% but reaching nearest pod drops below 15%', () => {
    const state = { batteryKWh: 10, soh: 1.0, charge: 0.3 }; // 3.0 kWh
    const params = { baseRate: 0.1, tempC: 20, cargoKg: 0, speedKmh: 40 }; // 0.1 kWh/km
    // 12 km leg uses 1.2 kWh -> arrives at 18% (above 15%)
    // Nearest pod is 5 km away -> uses 0.5 kWh -> post-pod 13% (< 15%)
    const result = checkLegWithReserve(state, 12, params, 5, 0);
    expect(result.allowed).toBe(false);
    expect(result.arrivalCharge).toBeCloseTo(0.18, 3);
    expect(result.postPodCharge).toBeCloseTo(0.13, 3);
  });
});

describe('Dijkstra routing & OSRM Hyderabad graph', () => {
  const checkpoints = checkpointsData as Checkpoint[];
  const pods = podsData as ChargingPod[];
  const graph = routesData as RouteGraph;
  const adj = buildAdjacencyList(graph);

  it('contains 50 checkpoints, 4 pods, and connected OSRM edges', () => {
    expect(checkpoints).toHaveLength(50);
    expect(pods).toHaveLength(4);
    expect(graph.edges.length).toBeGreaterThan(80);
  });

  it('finds shortest path between Hitech City (CP-01) and Shamshabad Cargo Hub (CP-50)', () => {
    const path = findShortestPath(adj, 'CP-01', 'CP-50');
    expect(path.found).toBe(true);
    expect(path.distanceKm).toBeGreaterThan(15);
    expect(path.nodePath[0]).toBe('CP-01');
    expect(path.nodePath[path.nodePath.length - 1]).toBe('CP-50');
    expect(path.geometry.length).toBeGreaterThan(10);
  });

  it('finds nearest charging pod from any checkpoint', () => {
    const nearest = findNearestPod(adj, 'CP-01', pods);
    expect(nearest).not.toBeNull();
    expect(nearest!.pod.id).toBe('POD-1'); // Gachibowli SuperPod near Hitech City
  });
});

describe('Driver scoring & Job assignment', () => {
  const pods = podsData as ChargingPod[];
  const vehicles = vehiclesData as Vehicle[];
  const drivers = driversData as Driver[];
  const adj = buildAdjacencyList(routesData as RouteGraph);

  it('computes driver score as 50% customer + 50% company', () => {
    expect(calcDriverScore({ customerRating: 94, companyRecord: 92 })).toBe(93);
    expect(isDriverEligibleForDifficulty('Beginner', 'critical')).toBe(false);
    expect(isDriverEligibleForDifficulty('Expert', 'critical')).toBe(true);
  });

  it('assigns a feasible job with a qualified driver and visible reason', () => {
    const decision = assignJob(
      {
        id: 'JOB-TEST-1',
        title: 'Hitech City to Jubilee Hills',
        pickupId: 'CP-01',
        dropoffId: 'CP-04',
        cargoKg: 80,
        speedKmh: 45,
        tempC: 24,
        difficulty: 'hard',
      },
      vehicles,
      drivers,
      adj,
      pods,
    );

    expect(decision.accepted).toBe(true);
    expect(decision.vehicleId).not.toBeNull();
    expect(decision.driverId).not.toBeNull();
    expect(decision.arrivalCharge).toBeGreaterThanOrEqual(0.15);
    expect(decision.reason).toContain('Assigned');
  });
});
