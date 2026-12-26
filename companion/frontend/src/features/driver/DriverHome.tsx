import { useLocation } from "react-router-dom";
import { useQuery } from "@tanstack/react-query";
import { FleetMap } from "../../components/FleetMap";
import { useLocations, useTracking } from "../../api/queries";
import { apiFetch } from "../../api/client";
import { formatMinutes, formatPercent } from "../../lib/format";
import type { Vehicle } from "../../types/models";

// Prototype value from the brief. Shown to the driver as the suggested steady speed.
const STEADY_SPEED_KMH = 40;
const LOW_BATTERY_PERCENT = 30;

type LatLng = { latitude: number; longitude: number };

function haversineKm(a: LatLng, b: LatLng): number {
  const toRad = (deg: number) => (deg * Math.PI) / 180;
  const dLat = toRad(b.latitude - a.latitude);
  const dLon = toRad(b.longitude - a.longitude);
  const h =
    Math.sin(dLat / 2) ** 2 +
    Math.cos(toRad(a.latitude)) * Math.cos(toRad(b.latitude)) * Math.sin(dLon / 2) ** 2;
  return 2 * 6371 * Math.asin(Math.min(1, Math.sqrt(h)));
}

// The vehicle endpoint is admin/driver only, so the driver can read their own vehicle's battery.
function useDriverVehicle(vehicleId?: string) {
  return useQuery({
    queryKey: ["vehicle", vehicleId],
    queryFn: () => apiFetch<Vehicle>(`/vehicles/${vehicleId}`),
    enabled: !!vehicleId,
  });
}

export function DriverHome() {
  const location = useLocation();
  const welcome = (location.state as { welcome?: string } | null)?.welcome;

  const tracking = useTracking();
  const locations = useLocations();
  const vehicle = useDriverVehicle(tracking.data?.vehicleId);

  if (tracking.isLoading || locations.isLoading) {
    return <p className="text-muted">Loading your job...</p>;
  }
  if (tracking.isError) {
    return <p className="text-risk">No active job right now.</p>;
  }
  if (locations.isError || !locations.data || !tracking.data) {
    return <p className="text-risk">Could not load the map.</p>;
  }

  const job = tracking.data;
  const checkpoints = locations.data.checkpoints;
  const checkpointById = new Map(checkpoints.map((cp) => [cp.id, cp]));

  // The pod model holds only locationId, so pod coordinates come from the checkpoint it sits at.
  const podPoints = locations.data.pods.flatMap((pod) => {
    const cp = checkpointById.get(pod.locationId);
    return cp
      ? [{ id: pod.id, name: `Pod ${pod.id}`, latitude: cp.latitude, longitude: cp.longitude }]
      : [];
  });

  const current = checkpointById.get(job.currentLocationId);
  const dropoff = checkpointById.get(job.dropoffId);

  // Nearest pod to the driver's current location.
  let nearestPod: (typeof podPoints)[number] | undefined;
  let nearestKm = Infinity;
  if (current) {
    for (const pod of podPoints) {
      const d = haversineKm(current, pod);
      if (d < nearestKm) {
        nearestKm = d;
        nearestPod = pod;
      }
    }
  }

  // The API does not return a route geometry yet, so this draws a straight line to the drop-off.
  // Replace it with the planned route when the routes endpoint is wired in.
  const route =
    current && dropoff
      ? [[[current.latitude, current.longitude], [dropoff.latitude, dropoff.longitude]] as [number, number][]]
      : [];

  const battery = vehicle.data?.batteryLevel ?? 0;
  const batteryWidth = Math.min(Math.max(battery, 0), 100);
  const batteryColour = battery > LOW_BATTERY_PERCENT ? "bg-safe" : "bg-risk";

  return (
    <div className="flex flex-col gap-4">
      {welcome && (
        <div className="card border-safe text-safe">{welcome}</div>
      )}

      <div className="grid gap-4 md:grid-cols-3">
        <div className="card flex flex-col gap-2">
          <span className="text-sm text-muted">Battery</span>
          <span className="text-2xl font-semibold">
            {vehicle.data ? formatPercent(battery) : "Loading..."}
          </span>
          <div className="h-3 w-full overflow-hidden rounded-full bg-border">
            <div
              className={`h-full ${batteryColour}`}
              style={{ width: `${batteryWidth}%` }}
            />
          </div>
        </div>

        <div className="card flex flex-col gap-2">
          <span className="text-sm text-muted">Suggested steady speed</span>
          <span className="text-2xl font-semibold">{STEADY_SPEED_KMH} km/h</span>
        </div>

        <div className="card flex flex-col gap-2">
          <span className="text-sm text-muted">Estimated arrival</span>
          <span className="text-2xl font-semibold">{formatMinutes(job.etaMinutes)}</span>
          {nearestPod && (
            <span className="text-sm text-muted">
              Nearest pod: {nearestPod.name} ({nearestKm.toFixed(1)} km)
            </span>
          )}
        </div>
      </div>

      <div className="card p-0 overflow-hidden" style={{ height: 480 }}>
        <FleetMap
          checkpoints={checkpoints}
          pods={podPoints}
          vehicles={
            current
              ? [
                  {
                    id: job.vehicleId,
                    latitude: current.latitude,
                    longitude: current.longitude,
                    status: vehicle.data?.status ?? "working",
                  },
                ]
              : []
          }
          routes={route}
        />
      </div>
    </div>
  );
}

