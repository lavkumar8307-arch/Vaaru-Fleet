export const RESERVE_CHARGE = 0.15;
export const TARGET_POD_CHARGE = 0.90;

export interface ConsumptionParams {
  baseRate: number; // kWh/km
  tempC: number;
  cargoKg: number;
  speedKmh: number;
}

export interface BatteryState {
  batteryKWh: number;
  soh: number; // 0..1
  charge: number; // 0..1
}

export interface LegCheckResult {
  allowed: boolean;
  energyPerKm: number;
  legEnergyKWh: number;
  toPodEnergyKWh: number;
  arrivalCharge: number;
  postPodCharge: number;
  reason: string;
}

export function calcTempFactor(tempC: number): number {
  return 1 + 0.015 * Math.max(0, 20 - tempC);
}

export function calcLoadFactor(cargoKg: number): number {
  return 1 + 0.002 * Math.max(0, cargoKg);
}

export function calcSpeedFactor(speedKmh: number): number {
  return 1 + 0.01 * Math.max(0, speedKmh - 40);
}

export function calcEnergyPerKm(params: ConsumptionParams): number {
  return (
    params.baseRate *
    calcTempFactor(params.tempC) *
    calcLoadFactor(params.cargoKg) *
    calcSpeedFactor(params.speedKmh)
  );
}

export function calcRangeKm(state: BatteryState, params: ConsumptionParams): number {
  const energyPerKm = calcEnergyPerKm(params);
  if (energyPerKm <= 0) return 0;
  return (state.batteryKWh * state.soh * state.charge) / energyPerKm;
}

export function calcArrivalCharge(
  state: BatteryState,
  distanceKm: number,
  params: ConsumptionParams,
): { energyUsedKWh: number; arrivalCharge: number; energyPerKm: number } {
  const energyPerKm = calcEnergyPerKm(params);
  const usableCapacityKWh = state.batteryKWh * state.soh;
  const currentEnergyKWh = usableCapacityKWh * state.charge;
  const energyUsedKWh = distanceKm * energyPerKm;
  const arrivalCharge =
    usableCapacityKWh > 0 ? (currentEnergyKWh - energyUsedKWh) / usableCapacityKWh : 0;

  return { energyUsedKWh, arrivalCharge, energyPerKm };
}

/**
 * Checks whether a vehicle can complete a leg of `distanceKm` and still reach
 * the nearest charging pod (`nearestPodDistanceKm` away from the leg destination)
 * with the 15% reserve intact.
 */
export function checkLegWithReserve(
  state: BatteryState,
  distanceKm: number,
  params: ConsumptionParams,
  nearestPodDistanceKm = 0,
  postLegCargoKg = 0,
): LegCheckResult {
  const { energyUsedKWh, arrivalCharge, energyPerKm } = calcArrivalCharge(
    state,
    distanceKm,
    params,
  );
  const usableCapacityKWh = state.batteryKWh * state.soh;
  const toPodEnergyPerKm = calcEnergyPerKm({
    ...params,
    cargoKg: postLegCargoKg,
  });
  const toPodEnergyKWh = nearestPodDistanceKm * toPodEnergyPerKm;
  const postPodCharge =
    usableCapacityKWh > 0
      ? arrivalCharge - toPodEnergyKWh / usableCapacityKWh
      : 0;

  if (arrivalCharge < RESERVE_CHARGE) {
    return {
      allowed: false,
      energyPerKm,
      legEnergyKWh: energyUsedKWh,
      toPodEnergyKWh,
      arrivalCharge,
      postPodCharge,
      reason: `Arrival SoC ${(arrivalCharge * 100).toFixed(1)}% is below 15.0% reserve`,
    };
  }

  if (postPodCharge < RESERVE_CHARGE) {
    return {
      allowed: false,
      energyPerKm,
      legEnergyKWh: energyUsedKWh,
      toPodEnergyKWh,
      arrivalCharge,
      postPodCharge,
      reason: `Arrival SoC ${(arrivalCharge * 100).toFixed(1)}%, but reaching nearest pod (${nearestPodDistanceKm.toFixed(1)} km) leaves ${(postPodCharge * 100).toFixed(1)}% (< 15.0% reserve)`,
    };
  }

  return {
    allowed: true,
    energyPerKm,
    legEnergyKWh: energyUsedKWh,
    toPodEnergyKWh,
    arrivalCharge,
    postPodCharge,
    reason: `OK: arrives at ${(arrivalCharge * 100).toFixed(1)}%, reaches pod at ${(postPodCharge * 100).toFixed(1)}%`,
  };
}
