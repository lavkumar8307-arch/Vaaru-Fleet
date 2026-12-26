import { useLocations, useTracking } from "../../api/queries";
import { FleetMap } from "../../components/FleetMap";
import { TrackingCard } from "./TrackingCard";

export default function CustomerTracking() {
  const tracking = useTracking();
  const locations = useLocations();

  if (tracking.isLoading || locations.isLoading) {
    return <p className="text-muted">Loading your delivery...</p>;
  }
  if (tracking.isError || !tracking.data) {
    return <p className="text-risk">No active delivery right now.</p>;
  }
  if (locations.isError || !locations.data) {
    return <p className="text-risk">Could not load the map.</p>;
  }

  const job = tracking.data;
  const checkpointById = new Map(
    locations.data.checkpoints.map((cp) => [cp.id, cp]),
  );
  const current = checkpointById.get(job.currentLocationId);
  const dropoff = checkpointById.get(job.dropoffId);

  // The vehicle's position comes from the tracking response, so it is drawn at its current checkpoint.
  const vehicles = current
    ? [
        {
          id: job.vehicleId,
          latitude: current.latitude,
          longitude: current.longitude,
          // Tracking does not return vehicle status. "working" draws the marker in the non-ready colour.
          status: "working",
        },
      ]
    : [];

  // FleetMap has no dedicated drop-off marker, so the drop-off reuses the pod marker style.
  const dropoffPoints = dropoff
    ? [{ id: dropoff.id, name: "Drop-off", latitude: dropoff.latitude, longitude: dropoff.longitude }]
    : [];

  const routes =
    current && dropoff
      ? [[[current.latitude, current.longitude], [dropoff.latitude, dropoff.longitude]] as [number, number][]]
      : [];

  return (
    <div className="flex flex-col gap-4">
      <div className="card overflow-hidden p-0" style={{ height: 420 }}>
        <FleetMap
          checkpoints={[]}
          pods={dropoffPoints}
          vehicles={vehicles}
          routes={routes}
        />
      </div>
      <TrackingCard tracking={job} />
    </div>
  );
}


