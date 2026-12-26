// src/features/admin/VehicleTable.tsx
import { useSetVehicleStatus, useVehicles } from "../../api/queries";
import { StatusBadge } from "../../components/StatusBadge";
import { formatKm, formatPercent } from "../../lib/format";
import type { VehicleStatus } from "../../types/models";

const STATUS_BUTTONS: { status: VehicleStatus; label: string; amber?: boolean }[] = [
  { status: "ready", label: "Ready" },
  { status: "charging", label: "Charging" },
  { status: "maintenance", label: "Maintenance", amber: true },
];

export default function VehicleTable() {
  const vehicles = useVehicles();
  const setStatus = useSetVehicleStatus();

  if (vehicles.isLoading) {
    return <p className="text-muted">Loading vehicles...</p>;
  }
  if (vehicles.isError || !vehicles.data) {
    return <p className="text-risk">Could not load vehicles.</p>;
  }

  return (
    <div className="card overflow-x-auto p-0">
      <table className="w-full text-left text-sm">
        <thead className="border-b border-border text-muted">
          <tr>
            <th className="px-4 py-3 font-medium">Vehicle</th>
            <th className="px-4 py-3 font-medium">Model</th>
            <th className="px-4 py-3 font-medium">Battery</th>
            <th className="px-4 py-3 font-medium">Predicted range</th>
            <th className="px-4 py-3 font-medium">Status</th>
            <th className="px-4 py-3 font-medium">Set status</th>
          </tr>
        </thead>
        <tbody>
          {vehicles.data.map((vehicle) => (
            <tr key={vehicle.id} className="border-b border-border last:border-0">
              <td className="px-4 py-3">{vehicle.id}</td>
              <td className="px-4 py-3">{vehicle.model}</td>
              <td className="px-4 py-3">{formatPercent(vehicle.batteryLevel)}</td>
              <td className="px-4 py-3">
                {vehicle.predictedRangeKm != null
                  ? formatKm(vehicle.predictedRangeKm)
                  : "n/a"}
              </td>
              <td className="px-4 py-3">
                <StatusBadge status={vehicle.status} />
              </td>
              <td className="px-4 py-3">
                <div className="flex flex-wrap gap-2">
                  {STATUS_BUTTONS.map((button) => (
                    <button
                      key={button.status}
                      type="button"
                      className={`btn ${
                        button.amber && vehicle.status !== button.status
                          ? "border-risk text-risk"
                          : ""
                      } ${vehicle.status === button.status ? "btn-primary" : ""}`}
                      disabled={
                        vehicle.status === button.status || setStatus.isPending
                      }
                      onClick={() =>
                        setStatus.mutate({ id: vehicle.id, status: button.status })
                      }
                    >
                      {button.label}
                    </button>
                  ))}
                </div>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      {setStatus.isError && (
        <p className="p-4 text-risk">{setStatus.error.message}</p>
      )}
    </div>
  );
}

