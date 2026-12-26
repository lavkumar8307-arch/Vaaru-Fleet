export type Role = "driver" | "customer" | "admin";

export type VehicleStatus = "ready" | "charging" | "maintenance" | "working" | "resting";

export type JobDifficulty = "steady" | "mixed" | "high-priority";

export type DriverLevel = "Beginner" | "Novice" | "Regular" | "Pro" | "Expert" | "Grandmaster";

export type DecisionOutcome = "ACCEPT" | "REJECT";

export type LocationType = "checkpoint" | "pod";

export type SimulationStatus = "stopped" | "running" | "paused";

export type MessageSender = "driver" | "customer";

export type VehicleModel = {
  name: string;
  topSpeedKmh: number;
  rangeKm: number;
  efficiencyKmPerKwh: number;
  batteryCapacityKwh: number;
  fullChargeMinutes: number;
  fastChargeMinutes: number;
  maxDistancePerChargeKm: number;
  handlingEffort: number;
};

export type Vehicle = {
  id: string;
  model: string;
  weightKg: number;
  batteryLevel: number;
  soh: number;
  status: VehicleStatus;
  purchaseDate: string;
  purchaseLocation: string;
  maintenanceCount: number;
  avgChargeSpeedKw: number;
  avgTemperatureC: number;
  chargeCycles: number;
  fastChargeCount: number;
  coldExposureDays: number;
};

export type Location = {
  id: string;
  name: string;
  latitude: number;
  longitude: number;
  type: LocationType;
};

export type Pod = {
  id: string;
  locationId: string;
  chargingSpeedKw: number;
  pricePerCharge: number;
  queueMinutes: number;
};

export type Driver = {
  id: string;
  name: string;
  customerRatings: {
    politeness: number;
    parcelCare: number;
    punctuality: number;
  };
  companyRecords: {
    avgDeliveryMinutes: number;
    onTimeRate: number;
    incidentFreeRate: number;
  };
  score: number;
  level: DriverLevel;
  earnings: number;
};

export type Job = {
  id: string;
  pickupId: string;
  dropoffId: string;
  difficulty: JobDifficulty;
  distanceKm: number;
  basePay: number;
  distanceBonus: number;
  priorityBonus: number;
  assignedDriverId: string | null;
  assignedVehicleId: string | null;
  status: string;
  decisionId: string | null;
};

export type Decision = {
  jobId: string;
  outcome: DecisionOutcome;
  reason: string;
  arrivalChargePercent: number;
  chargingStops: string[];
};

export type RouteLeg = {
  fromId: string;
  toId: string;
  distanceKm: number;
  energyKwh: number;
};

export type Message = {
  id: string;
  jobId: string;
  sender: MessageSender;
  text: string;
  timestamp: string;
};

export type Alert = {
  id: string;
  vehicleId: string;
  type: string;
  message: string;
  timestamp: string;
};

export type SimulationState = {
  status: SimulationStatus;
  speed: number;
  temperatureC: number;
  cargoWeightKg: number;
  tick: number;
};

export type SummaryReport = {
  jobsCompleted: number;
  strandedVehicles: number;
  totalWaitingMinutes: number;
  degradationByVehicle: Record<string, number>;
};

