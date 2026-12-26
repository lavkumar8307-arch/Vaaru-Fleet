// src/features/admin/DriverMapView.tsx
import { Link, useParams } from "react-router-dom";
import {
  useDrivers,
  useJobs,
  useLocations,
  useVehicles,
} from "../../api/queries";
import { FleetMap } from "../../components/FleetMap";
import { StatusBadge } from "../../components/StatusBadge";
import { formatPercent } from "../../lib/format";

export default function DriverMapView() {
  const { id = "" } = useParams<{ id: string }>();
  const drivers = useDrivers();
  const jobs = useJobs();
  const vehicles = useVehicles();
  const locations = useLocations();

  if (drivers.isLoading || jobs.isLoading || vehicles.isLoading || locations.isLoading) {
    return <p className="text-muted">Loading driver...</p>;
  }
  if (!drivers.data || !jobs.data || !vehicles.data || !locations.data) {
    return <p className="text-risk">Could not load driver details.</p>;
  }

  const driver = drivers.data.find((d) => d.id === id);
  if (!driver) {
    return <p className="text-risk">No driver with ID {id}.</p>;
  }

  const job = jobs.data.find(
    (j) => j.assignedDriverId === driver.id && j.status === "allocated",
  );
  const vehicle = job?.assignedVehicleId
    ? vehicles.data.find((v) => v.id === job.assignedVehicleId)
    : undefined;

  const checkpoints = locations.data.checkpoints;
  const checkpointById = new Map(checkpoints.map((cp) => [cp.id, cp]));

  // The API does not expose live vehicle coordinates yet. The pickup checkpoint
  // stands in for the vehicle's position until the backend provides it.
  // TODO: replace with the live vehicle position once the backend exposes it.
  const pickup = job ? checkpointById.get(job.pickupId) : undefined;
  const vehicleMarkers =
    vehicle && pickup
      ? [
          {
            id: vehicle.id,
            latitude: pickup.latitude,
            longitude: pickup.longitude,
            status: vehicle.status,
          },
        ]
      : [];

  const podPoints = locations.data.pods.flatMap((pod) => {
    const cp = checkpointById.get(pod.locationId);
    return cp
      ? [{ id: pod.id, name: pod.id, latitude: cp.latitude, longitude: cp.longitude }]
      : [];
  });

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h2 className="text-xl font-semibold">{driver.name}</h2>
        <Link to="/admin" className="btn">
          Back to dashboard
        </Link>
      </div>

      <div className="grid gap-4 sm:grid-cols-4">
        <div className="card flex flex-col gap-1">
          <span className="text-sm text-muted">Level</span>
          <span className="font-semibold">{driver.level}</span>
        </div>
        <div className="card flex flex-col gap-1">
          <span className="text-sm text-muted">Score</span>
          <span className="font-semibold">{driver.score.toFixed(1)}</span>
        </div>
        <div className="card flex flex-col gap-1">
          <span className="text-sm text-muted">Earnings</span>
          <span className="font-semibold">{driver.earnings}</span>
        </div>
        <div className="card flex flex-col gap-1">
          <span className="text-sm text-muted">Vehicle</span>
          {vehicle ? (
            <div className="flex items-center gap-2">
              <span className="font-semibold">{vehicle.id}</span>
              <StatusBadge status={vehicle.status} />
            </div>
          ) : (
            <span className="text-muted">No vehicle assigned</span>
          )}
          {vehicle && (
            <span className="text-sm text-muted">
              Battery {formatPercent(vehicle.batteryLevel)}
            </span>
          )}
        </div>
      </div>

      <div className="card overflow-hidden p-0" style={{ height: 420 }}>
        <FleetMap
          checkpoints={checkpoints}
          pods={podPoints}
          vehicles={vehicleMarkers}
        />
      </div>
    </div>
  );
}

