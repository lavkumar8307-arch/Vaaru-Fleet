import { useEffect, useState } from 'react';
import { calcEnergyPerKm, TARGET_POD_CHARGE } from '../engine/battery';
import type { ChargingPod, Driver, LegPlan, Vehicle } from '../types/fleet';

export interface ActiveMission {
  vehicleId: string;
  driverId: string;
  legs: LegPlan[];
  legIndex: number;
  distAlongLegKm: number;
  cargoKg: number;
  speedKmh: number;
}

function interpolatePolyline(
  geometry: [number, number][],
  fraction: number,
): [number, number] | null {
  if (geometry.length === 0) return null;
  if (geometry.length === 1 || fraction <= 0) return geometry[0]!;
  if (fraction >= 1) return geometry[geometry.length - 1]!;
  const idx = fraction * (geometry.length - 1);
  const low = Math.floor(idx);
  const high = Math.min(geometry.length - 1, low + 1);
  const t = idx - low;
  const p0 = geometry[low]!;
  const p1 = geometry[high]!;
  return [p0[0] + (p1[0] - p0[0]) * t, p0[1] + (p1[1] - p0[1]) * t];
}

export function useSimulation(
  initialVehicles: Vehicle[],
  initialDrivers: Driver[],
  pods: ChargingPod[],
) {
  const [vehicles, setVehicles] = useState<Vehicle[]>(() => structuredClone(initialVehicles));
  const [drivers, setDrivers] = useState<Driver[]>(() => structuredClone(initialDrivers));
  const [missions, setMissions] = useState<Record<string, ActiveMission>>({});

  const [isPlaying, setIsPlaying] = useState(false);
  const [simSpeed, setSimSpeed] = useState<1 | 2 | 5 | 10>(2);
  const [simTimeMin, setSimTimeMin] = useState(0);
  const [globalTempC, setGlobalTempC] = useState(22);
  const [globalCargoKg, setGlobalCargoKg] = useState(80);
  const [completedJobsCount, setCompletedJobsCount] = useState(0);

  useEffect(() => {
    if (!isPlaying) return;

    const timer = window.setInterval(() => {
      // 150ms tick -> 1x advances 0.15 sim-minutes (~9s), 10x advances 1.5 sim-minutes per tick
      const dtMin = 0.15 * simSpeed;
      const dtHours = dtMin / 60;

      setSimTimeMin((prev) => prev + dtMin);

      setMissions((prevMissions) => {
        const nextMissions: Record<string, ActiveMission> = { ...prevMissions };
        const finishedDrivers: string[] = [];

        setVehicles((prevVehicles) =>
          prevVehicles.map((v) => {
            const mission = nextMissions[v.id];

            // Handle charging (either standalone or mid-mission pod stop)
            if (v.status === 'charging') {
              const pod = pods.find((p) => p.checkpointId === v.currentNodeId);
              const powerKw = pod?.powerKw ?? 90;
              const usableKWh = v.batteryKWh * v.soh;
              const addedCharge = usableKWh > 0 ? (powerKw * dtHours) / usableKWh : 0;
              const target = mission ? TARGET_POD_CHARGE : 0.95;
              const nextCharge = Math.min(target, v.charge + addedCharge);

              if (nextCharge >= target) {
                if (mission) {
                  return { ...v, charge: nextCharge, status: 'working' };
                }
                return { ...v, charge: nextCharge, status: 'ready' };
              }
              return { ...v, charge: nextCharge };
            }

            if (v.status === 'working' && mission) {
              const leg = mission.legs[mission.legIndex];
              if (!leg) return v;

              const effectiveSpeed = Math.min(mission.speedKmh, v.topSpeedKmh);
              const stepKm = effectiveSpeed * dtHours;
              const legCargo = leg.kind === 'to_dropoff' ? mission.cargoKg : 0;
              const energyPerKm = calcEnergyPerKm({
                baseRate: v.baseRate,
                tempC: globalTempC,
                cargoKg: legCargo,
                speedKmh: effectiveSpeed,
              });

              const nextDist = Math.min(leg.distanceKm, mission.distAlongLegKm + stepKm);
              const actualStepKm = nextDist - mission.distAlongLegKm;
              const usableKWh = v.batteryKWh * v.soh;
              const chargeDelta = usableKWh > 0 ? (actualStepKm * energyPerKm) / usableKWh : 0;
              const nextCharge = Math.max(0, v.charge - chargeDelta);
              const fraction = leg.distanceKm > 0 ? nextDist / leg.distanceKm : 1;
              const pos = interpolatePolyline(leg.geometry, fraction);

              if (nextDist >= leg.distanceKm) {
                // Leg finished
                const nextLegIndex = mission.legIndex + 1;
                if (leg.kind === 'to_pod' && nextLegIndex < mission.legs.length) {
                  nextMissions[v.id] = {
                    ...mission,
                    legIndex: nextLegIndex,
                    distAlongLegKm: 0,
                  };
                  return {
                    ...v,
                    charge: nextCharge,
                    currentNodeId: leg.toId,
                    lat: pos ? pos[0] : v.lat,
                    lng: pos ? pos[1] : v.lng,
                    status: 'charging',
                  };
                }

                if (nextLegIndex < mission.legs.length) {
                  nextMissions[v.id] = {
                    ...mission,
                    legIndex: nextLegIndex,
                    distAlongLegKm: 0,
                  };
                  return {
                    ...v,
                    charge: nextCharge,
                    currentNodeId: leg.toId,
                    lat: pos ? pos[0] : v.lat,
                    lng: pos ? pos[1] : v.lng,
                  };
                }

                // Mission completely finished!
                delete nextMissions[v.id];
                finishedDrivers.push(mission.driverId);
                setCompletedJobsCount((c) => c + 1);
                return {
                  ...v,
                  charge: nextCharge,
                  currentNodeId: leg.toId,
                  lat: pos ? pos[0] : v.lat,
                  lng: pos ? pos[1] : v.lng,
                  status: 'ready',
                };
              }

              nextMissions[v.id] = {
                ...mission,
                distAlongLegKm: nextDist,
              };

              return {
                ...v,
                charge: nextCharge,
                lat: pos ? pos[0] : v.lat,
                lng: pos ? pos[1] : v.lng,
              };
            }

            return v;
          }),
        );

        if (finishedDrivers.length > 0) {
          setDrivers((prevDrivers) =>
            prevDrivers.map((d) =>
              finishedDrivers.includes(d.id)
                ? { ...d, status: 'available', completedJobs: d.completedJobs + 1 }
                : d,
            ),
          );
        }

        return nextMissions;
      });
    }, 150);

    return () => window.clearInterval(timer);
  }, [isPlaying, simSpeed, globalTempC, pods]);

  const startMission = (mission: ActiveMission) => {
    setVehicles((prev) =>
      prev.map((v) =>
        v.id === mission.vehicleId
          ? { ...v, status: 'working', assignedDriverId: mission.driverId }
          : v,
      ),
    );
    setDrivers((prev) =>
      prev.map((d) => (d.id === mission.driverId ? { ...d, status: 'assigned' } : d)),
    );
    setMissions((prev) => ({ ...prev, [mission.vehicleId]: mission }));
    setIsPlaying(true);
  };

  const resetSimulation = () => {
    setIsPlaying(false);
    setSimTimeMin(0);
    setCompletedJobsCount(0);
    setMissions({});
    setVehicles(structuredClone(initialVehicles));
    setDrivers(structuredClone(initialDrivers));
  };

  return {
    vehicles,
    setVehicles,
    drivers,
    setDrivers,
    missions,
    isPlaying,
    setIsPlaying,
    simSpeed,
    setSimSpeed,
    simTimeMin,
    globalTempC,
    setGlobalTempC,
    globalCargoKg,
    setGlobalCargoKg,
    completedJobsCount,
    startMission,
    resetSimulation,
  };
}
