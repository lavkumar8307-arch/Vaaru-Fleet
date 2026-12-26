export const config = {
  battery: {
    reserveLevelPercent: 15, // SRS
  },
  energy: {
    baseRateKwhPerKm: 0.08, // ILLUSTRATIVE
    temperatureFactorAt20C: 1.0, // SRS
    temperatureFactorAt0C: 1.3, // SRS
    loadFactorPerKg: 0.002, // PLACEHOLDER TODO
    gradientFactor: 1.0, // SRS
  },
  soh: {
    ageWeightPerYear: 0.02, // PLACEHOLDER TODO
    cycleWeight: 0.00005, // PLACEHOLDER TODO
    coldExposureWeight: 0.01, // PLACEHOLDER TODO
    fastChargeWeight: 0.001, // PLACEHOLDER TODO
    maintenanceWeight: 0.02, // PLACEHOLDER TODO
    sohFloor: 0.6, // SRS
  },
  driverScore: {
    weights: {
      customer: 0.5, // SRS
      company: 0.5, // SRS
    },
    levelThresholds: {
      Beginner: 0, // PLACEHOLDER TODO
      Novice: 20, // PLACEHOLDER TODO
      Regular: 40, // PLACEHOLDER TODO
      Pro: 60, // PLACEHOLDER TODO
      Expert: 75, // PLACEHOLDER TODO
      Grandmaster: 90, // PLACEHOLDER TODO
    },
  },
  payout: {
    companySharePercent: 20, // PLACEHOLDER TODO
  },
  jobPay: {
    basePay: 100, // PLACEHOLDER TODO
    distanceBonusPerKm: 5, // PLACEHOLDER TODO
    priorityBonus: 50, // PLACEHOLDER TODO
  },
  sse: {
    heartbeatSeconds: 15, // SRS
  },
  simulation: {
    tickMs: 1000, // SRS
    seed: 42, // SRS
    checkpointCount: 50, // SRS
    deliveryPointsPerRun: 10, // SRS
    vehicleCount: 10, // SRS
    driverCount: 20, // SRS
  },
} as const;

export type Config = typeof config;

