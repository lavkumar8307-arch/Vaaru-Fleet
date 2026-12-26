import { z } from "zod";
import type * as T from "./types.js";

export const RoleSchema = z.enum(["driver", "customer", "admin"]);
export type Role = z.infer<typeof RoleSchema>;

export const VehicleStatusSchema = z.enum(["ready", "charging", "maintenance", "working", "resting"]);
export type VehicleStatus = z.infer<typeof VehicleStatusSchema>;

export const JobDifficultySchema = z.enum(["steady", "mixed", "high-priority"]);
export type JobDifficulty = z.infer<typeof JobDifficultySchema>;

export const DriverLevelSchema = z.enum(["Beginner", "Novice", "Regular", "Pro", "Expert", "Grandmaster"]);
export type DriverLevel = z.infer<typeof DriverLevelSchema>;

export const DecisionOutcomeSchema = z.enum(["ACCEPT", "REJECT"]);
export type DecisionOutcome = z.infer<typeof DecisionOutcomeSchema>;

export const LocationTypeSchema = z.enum(["checkpoint", "pod"]);
export type LocationType = z.infer<typeof LocationTypeSchema>;

export const SimulationStatusSchema = z.enum(["stopped", "running", "paused"]);
export type SimulationStatus = z.infer<typeof SimulationStatusSchema>;

export const MessageSenderSchema = z.enum(["driver", "customer"]);
export type MessageSender = z.infer<typeof MessageSenderSchema>;

export const VehicleModelSchema: z.ZodType<T.VehicleModel> = z.object({
  name: z.string(),
  topSpeedKmh: z.number(),
  rangeKm: z.number(),
  efficiencyKmPerKwh: z.number(),
  batteryCapacityKwh: z.number(),
  fullChargeMinutes: z.number(),
  fastChargeMinutes: z.number(),
  maxDistancePerChargeKm: z.number(),
  handlingEffort: z.number().min(1).max(5),
});
export type VehicleModel = z.infer<typeof VehicleModelSchema>;

export const VehicleSchema: z.ZodType<T.Vehicle> = z.object({
  id: z.string(),
  model: z.string(),
  weightKg: z.number(),
  batteryLevel: z.number().min(0).max(100),
  soh: z.number().min(0.6).max(1),
  status: VehicleStatusSchema,
  purchaseDate: z.string(),
  purchaseLocation: z.string(),
  maintenanceCount: z.number(),
  avgChargeSpeedKw: z.number(),
  avgTemperatureC: z.number(),
  chargeCycles: z.number(),
  fastChargeCount: z.number(),
  coldExposureDays: z.number(),
});
export type Vehicle = z.infer<typeof VehicleSchema>;

export const LocationSchema: z.ZodType<T.Location> = z.object({
  id: z.string(),
  name: z.string(),
  latitude: z.number(),
  longitude: z.number(),
  type: LocationTypeSchema,
});
export type Location = z.infer<typeof LocationSchema>;

export const PodSchema: z.ZodType<T.Pod> = z.object({
  id: z.string(),
  locationId: z.string(),
  chargingSpeedKw: z.number(),
  pricePerCharge: z.number(),
  queueMinutes: z.number(),
});
export type Pod = z.infer<typeof PodSchema>;

export const DriverSchema: z.ZodType<T.Driver> = z.object({
  id: z.string(),
  name: z.string(),
  customerRatings: z.object({
    politeness: z.number(),
    parcelCare: z.number(),
    punctuality: z.number(),
  }),
  companyRecords: z.object({
    avgDeliveryMinutes: z.number(),
    onTimeRate: z.number().min(0).max(1),
    incidentFreeRate: z.number().min(0).max(1),
  }),
  score: z.number(),
  level: DriverLevelSchema,
  earnings: z.number(),
});
export type Driver = z.infer<typeof DriverSchema>;

export const JobSchema: z.ZodType<T.Job> = z.object({
  id: z.string(),
  pickupId: z.string(),
  dropoffId: z.string(),
  difficulty: JobDifficultySchema,
  distanceKm: z.number(),
  basePay: z.number(),
  distanceBonus: z.number(),
  priorityBonus: z.number(),
  assignedDriverId: z.string().nullable(),
  assignedVehicleId: z.string().nullable(),
  status: z.string(),
  decisionId: z.string().nullable(),
});
export type Job = z.infer<typeof JobSchema>;

export const DecisionSchema: z.ZodType<T.Decision> = z.object({
  jobId: z.string(),
  outcome: DecisionOutcomeSchema,
  reason: z.string(),
  arrivalChargePercent: z.number(),
  chargingStops: z.array(z.string()),
});
export type Decision = z.infer<typeof DecisionSchema>;

export const RouteLegSchema: z.ZodType<T.RouteLeg> = z.object({
  fromId: z.string(),
  toId: z.string(),
  distanceKm: z.number(),
  energyKwh: z.number(),
});
export type RouteLeg = z.infer<typeof RouteLegSchema>;

export const MessageSchema: z.ZodType<T.Message> = z.object({
  id: z.string(),
  jobId: z.string(),
  sender: MessageSenderSchema,
  text: z.string(),
  timestamp: z.string().datetime(),
});
export type Message = z.infer<typeof MessageSchema>;

export const AlertSchema: z.ZodType<T.Alert> = z.object({
  id: z.string(),
  vehicleId: z.string(),
  type: z.string(),
  message: z.string(),
  timestamp: z.string().datetime(),
});
export type Alert = z.infer<typeof AlertSchema>;

export const SimulationStateSchema: z.ZodType<T.SimulationState> = z.object({
  status: SimulationStatusSchema,
  speed: z.number(),
  temperatureC: z.number(),
  cargoWeightKg: z.number(),
  tick: z.number(),
});
export type SimulationState = z.infer<typeof SimulationStateSchema>;

export const SummaryReportSchema: z.ZodType<T.SummaryReport> = z.object({
  jobsCompleted: z.number(),
  strandedVehicles: z.number(),
  totalWaitingMinutes: z.number(),
  degradationByVehicle: z.record(z.string(), z.number()),
});
export type SummaryReport = z.infer<typeof SummaryReportSchema>;

