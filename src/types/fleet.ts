export type VehicleModel = 'EV405' | 'EV220 Sprint' | 'EV610 Long' | 'EV150 Drop';

export type VehicleStatus = 'ready' | 'charging' | 'maintenance' | 'working';

export type DriverLevel =
  | 'Beginner'
  | 'Novice'
  | 'Regular'
  | 'Pro'
  | 'Expert'
  | 'Grandmaster';

export type JobDifficulty = 'easy' | 'medium' | 'hard' | 'critical';

export interface Checkpoint {
  id: string;
  name: string;
  area: string;
  lat: number;
  lng: number;
}

export interface ChargingPod {
  id: string;
  name: string;
  checkpointId: string;
  lat: number;
  lng: number;
  powerKw: number;
  slots: number;
}

export interface Vehicle {
  id: string;
  name: string;
  model: VehicleModel;
  batteryKWh: number;
  soh: number;
  charge: number; // 0..1
  baseRate: number; // kWh/km
  maxCargoKg: number;
  topSpeedKmh: number;
  status: VehicleStatus;
  currentNodeId: string;
  lat: number;
  lng: number;
  assignedDriverId: string | null;
}

export interface Driver {
  id: string;
  name: string;
  customerRating: number; // 0..100
  companyRecord: number; // 0..100
  level: DriverLevel;
  completedJobs: number;
  status: 'available' | 'assigned' | 'off_duty';
}

export interface RouteEdge {
  from: string;
  to: string;
  distanceKm: number;
  durationMin: number;
  geometry: [number, number][]; // [lat, lng]
}

export interface RouteGraph {
  generatedAt: string;
  source: string;
  edges: RouteEdge[];
}

export interface JobRequest {
  id: string;
  title: string;
  pickupId: string;
  dropoffId: string;
  cargoKg: number;
  speedKmh: number;
  tempC: number;
  difficulty: JobDifficulty;
}

export interface LegPlan {
  kind: 'to_pod' | 'to_pickup' | 'to_dropoff';
  fromId: string;
  toId: string;
  distanceKm: number;
  nodePath: string[];
  geometry: [number, number][];
  energyKWh: number;
  startCharge: number;
  endCharge: number;
}

export interface VehicleEvaluation {
  vehicleId: string;
  vehicleName: string;
  model: VehicleModel;
  accepted: boolean;
  requiresChargingStop: boolean;
  chargingPodId: string | null;
  reason: string;
  legs: LegPlan[];
  totalDistanceKm: number;
  arrivalCharge: number;
  postPodCharge: number | null;
  nearestPodId: string | null;
  nearestPodDistanceKm: number | null;
}

export interface AssignmentDecision {
  jobId: string;
  accepted: boolean;
  vehicleId: string | null;
  driverId: string | null;
  driverScore: number | null;
  chargingPodId: string | null;
  reason: string;
  legs: LegPlan[];
  totalDistanceKm: number;
  arrivalCharge: number;
  postPodCharge: number | null;
  evaluations: VehicleEvaluation[];
}
