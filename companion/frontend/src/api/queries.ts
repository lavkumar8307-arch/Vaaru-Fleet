import {
  useMutation,
  useQuery,
  useQueryClient,
} from "@tanstack/react-query";
import { apiFetch } from "./client";
import type {
  Alert,
  Decision,
  Driver,
  Job,
  Location,
  Message,
  Pod,
  SimulationState,
  SummaryReport,
  Vehicle,
  VehicleStatus,
} from "../types/models";

// Query keys. Mutations invalidate by these prefixes.
export const queryKeys = {
  vehicles: ["vehicles"] as const,
  drivers: ["drivers"] as const,
  me: ["me"] as const,
  locations: ["locations"] as const,
  jobs: ["jobs"] as const,
  decision: ["decision"] as const,
  messages: ["messages"] as const,
  tracking: ["tracking"] as const,
  alerts: ["alerts"] as const,
  simSummary: ["sim", "summary"] as const,
  simState: ["sim", "state"] as const,
};

// Response shapes that are not full backend models.
export type LocationsResponse = { checkpoints: Location[]; pods: Pod[] };

export type AllocateResponse = {
  allocated: Array<{
    jobId: string;
    driverId: string;
    vehicleId: string;
    reason: string;
    pay: { totalPay: number; companyShare: number; driverPay: number };
  }>;
  rejected: Array<{ jobId: string; reason: string }>;
};

export type TrackingResponse = {
  jobId: string;
  status: string;
  vehicleId: string;
  vehicleModel: string;
  driverId: string;
  driverName: string;
  currentLocationId: string;
  dropoffId: string;
  etaMinutes: number;
  cost: number;
};

export type MeResponse = {
  id: string;
  name: string;
  score: number;
  level: Driver["level"];
  earnings: number;
};

export type SimControl =
  | { action: "start" }
  | { action: "pause" }
  | { action: "speed"; speed: 1 | 2 | 5 | 10 };

export type SimConditions = {
  temperatureC?: number;
  cargoWeightKg?: number;
};

// Queries

export function useVehicles() {
  return useQuery({
    queryKey: queryKeys.vehicles,
    queryFn: () => apiFetch<Vehicle[]>("/vehicles"),
  });
}

export function useDrivers() {
  return useQuery({
    queryKey: queryKeys.drivers,
    queryFn: () => apiFetch<Driver[]>("/drivers"),
  });
}

export function useMe() {
  return useQuery({
    queryKey: queryKeys.me,
    queryFn: () => apiFetch<MeResponse>("/drivers/me"),
  });
}

export function useLocations() {
  return useQuery({
    queryKey: queryKeys.locations,
    queryFn: () => apiFetch<LocationsResponse>("/locations"),
  });
}

export function useJobs() {
  return useQuery({
    queryKey: queryKeys.jobs,
    queryFn: () => apiFetch<Job[]>("/jobs"),
  });
}

export function useDecision(jobId: string) {
  return useQuery({
    queryKey: [...queryKeys.decision, jobId],
    queryFn: () => apiFetch<Decision>(`/jobs/${jobId}/decision`),
    enabled: jobId.length > 0,
  });
}

// Polled every 5 seconds as a fallback in case the live stream drops.
export function useMessages(jobId: string) {
  return useQuery({
    queryKey: [...queryKeys.messages, jobId],
    queryFn: () => apiFetch<Message[]>(`/jobs/${jobId}/messages`),
    enabled: jobId.length > 0,
    refetchInterval: 5000,
  });
}

export function useTracking() {
  return useQuery({
    queryKey: queryKeys.tracking,
    queryFn: () => apiFetch<TrackingResponse>("/customer/tracking"),
  });
}

export function useAlerts() {
  return useQuery({
    queryKey: queryKeys.alerts,
    queryFn: () => apiFetch<Alert[]>("/alerts"),
  });
}

export function useSimSummary() {
  return useQuery({
    queryKey: queryKeys.simSummary,
    queryFn: () => apiFetch<SummaryReport>("/sim/summary"),
  });
}

export function useSimState() {
  return useQuery({
    queryKey: queryKeys.simState,
    queryFn: () => apiFetch<SimulationState>("/sim/state"),
  });
}

// Mutations

export function useSetVehicleStatus() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: ({ id, status }: { id: string; status: VehicleStatus }) =>
      apiFetch<Vehicle>(`/vehicles/${id}/status`, {
        method: "PATCH",
        body: { status },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.vehicles });
    },
  });
}

export function useAllocate() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: () =>
      apiFetch<AllocateResponse>("/jobs/allocate", { method: "POST" }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.jobs });
      queryClient.invalidateQueries({ queryKey: queryKeys.decision });
      queryClient.invalidateQueries({ queryKey: queryKeys.vehicles });
      queryClient.invalidateQueries({ queryKey: queryKeys.drivers });
      queryClient.invalidateQueries({ queryKey: queryKeys.tracking });
      queryClient.invalidateQueries({ queryKey: queryKeys.alerts });
    },
  });
}

export function useSimControl() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (control: SimControl) => {
      switch (control.action) {
        case "start":
          return apiFetch<SimulationState>("/sim/start", { method: "POST" });
        case "pause":
          return apiFetch<SimulationState>("/sim/pause", { method: "POST" });
        case "speed":
          return apiFetch<SimulationState>("/sim/speed", {
            method: "POST",
            body: { speed: control.speed },
          });
      }
    },
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.simState });
      queryClient.invalidateQueries({ queryKey: queryKeys.simSummary });
    },
  });
}

export function useSetConditions() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (conditions: SimConditions) =>
      apiFetch<SimulationState>("/sim/conditions", {
        method: "PATCH",
        body: conditions,
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey: queryKeys.simState });
    },
  });
}

export function useSendMessage(jobId: string) {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: (text: string) =>
      apiFetch<Message>(`/jobs/${jobId}/messages`, {
        method: "POST",
        body: { text },
      }),
    onSuccess: () => {
      queryClient.invalidateQueries({
        queryKey: [...queryKeys.messages, jobId],
      });
    },
  });
}

