import { config } from "../config/config.js";

// PLACEHOLDER TODO - agree with team
const STEADY_SPEED_KMH = 40;
// PLACEHOLDER TODO - agree with team
const SPEED_FACTOR_PER_KMH = 0.01;

/**
 * Returns the energy used per km in kWh, combining base rate, temperature,
 * load, speed and gradient factors.
 */
export function energyPerKm(input: {
  weightKg: number;
  temperatureC: number;
  speedKmh: number;
}): number {
  const clampedTemp = Math.min(Math.max(input.temperatureC, 0), 20);
  const temperatureFactor =
    config.energy.temperatureFactorAt0C +
    ((config.energy.temperatureFactorAt20C - config.energy.temperatureFactorAt0C) *
      clampedTemp) /
      20;

  const loadFactor = 1 + config.energy.loadFactorPerKg * input.weightKg;

  const speedFactor =
    1 +
    SPEED_FACTOR_PER_KMH * Math.max(0, input.speedKmh - STEADY_SPEED_KMH);

  return (
    config.energy.baseRateKwhPerKm *
    temperatureFactor *
    loadFactor *
    speedFactor *
    config.energy.gradientFactor
  );
}

/**
 * Returns the usable energy in kWh: capacity × state of health × charge fraction.
 */
export function usableEnergyKwh(input: {
  capacityKwh: number;
  soh: number;
  chargePercent: number;
}): number {
  return input.capacityKwh * input.soh * (input.chargePercent / 100);
}

/**
 * Returns the predicted range in km (rounded to 1 decimal place), along with
 * the usable energy, energy per km, and the temperature, load and speed factors
 * so the frontend can explain the result. Throws if energy per km is not positive.
 */
export function predictedRangeKm(input: {
  capacityKwh: number;
  soh: number;
  chargePercent: number;
  weightKg: number;
  temperatureC: number;
  speedKmh: number;
}): {
  rangeKm: number;
  usableEnergyKwh: number;
  energyPerKm: number;
  factors: { temperature: number; load: number; speed: number };
} {
  const usable = usableEnergyKwh({
    capacityKwh: input.capacityKwh,
    soh: input.soh,
    chargePercent: input.chargePercent,
  });

  const perKm = energyPerKm({
    weightKg: input.weightKg,
    temperatureC: input.temperatureC,
    speedKmh: input.speedKmh,
  });

  if (perKm <= 0) {
    throw new Error("Energy per km must be greater than 0");
  }

  const clampedTemp = Math.min(Math.max(input.temperatureC, 0), 20);
  const temperatureFactor =
    config.energy.temperatureFactorAt0C +
    ((config.energy.temperatureFactorAt20C - config.energy.temperatureFactorAt0C) *
      clampedTemp) /
      20;
  const loadFactor = 1 + config.energy.loadFactorPerKg * input.weightKg;
  const speedFactor =
    1 +
    SPEED_FACTOR_PER_KMH * Math.max(0, input.speedKmh - STEADY_SPEED_KMH);

  const rangeKm = Math.round((usable / perKm) * 10) / 10;

  return {
    rangeKm,
    usableEnergyKwh: usable,
    energyPerKm: perKm,
    factors: {
      temperature: temperatureFactor,
      load: loadFactor,
      speed: speedFactor,
    },
  };
}

/**
 * Returns the state of health (0 to 1, rounded to 3 decimal places), computed
 * from age, charge cycles, cold exposure, fast charges and maintenance, and
 * clamped to the configured SoH floor.
 */
export function stateOfHealth(input: {
  ageYears: number;
  chargeCycles: number;
  coldExposureDays: number;
  fastChargeCount: number;
  maintenanceCount: number;
}): number {
  const degradation =
    config.soh.ageWeightPerYear * input.ageYears +
    config.soh.cycleWeight * input.chargeCycles +
    config.soh.coldExposureWeight * input.coldExposureDays +
    config.soh.fastChargeWeight * input.fastChargeCount +
    config.soh.maintenanceWeight * input.maintenanceCount;

  const raw = 1 - degradation;
  const clamped = Math.min(Math.max(raw, config.soh.sohFloor), 1);
  return Math.round(clamped * 1000) / 1000;
}

/**
 * Returns the degradation rate per cycle as a fraction of initial capacity lost.
 * Returns 0 if there are no elapsed cycles. Throws if initial capacity is not positive.
 */
export function degradationRate(input: {
  initialCapacityKwh: number;
  currentCapacityKwh: number;
  elapsedCycles: number;
}): number {
  if (input.initialCapacityKwh <= 0) {
    throw new Error("Initial capacity must be greater than 0");
  }
  if (input.elapsedCycles <= 0) {
    return 0;
  }
  return (
    (input.initialCapacityKwh - input.currentCapacityKwh) /
    (input.initialCapacityKwh * input.elapsedCycles)
  );
}

/**
 * Returns true when the arrival charge percent meets or exceeds the configured reserve level.
 */
export function meetsReserve(arrivalChargePercent: number): boolean {
  return arrivalChargePercent >= config.battery.reserveLevelPercent;
}

