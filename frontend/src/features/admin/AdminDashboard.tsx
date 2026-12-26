// src/features/admin/AdminDashboard.tsx
import { useDrivers, useVehicles } from "../../api/queries";
import VehicleTable from "./VehicleTable";
import AllocatePanel from "./AllocatePanel";

function SummaryCard({ label, value }: { label: string; value: number }) {
  return (
    <div className="card flex flex-col gap-1">
      <span className="text-sm text-muted">{label}</span>
      <span className="text-3xl font-semibold">{value}</span>
    </div>
  );
}

export default function AdminDashboard() {
  const vehicles = useVehicles();
  const drivers = useDrivers();

  const vehicleCount = vehicles.data?.length ?? 0;
  const readyCount = vehicles.data?.filter((v) => v.status === "ready").length ?? 0;
  const driverCount = drivers.data?.length ?? 0;

  return (
    <div className="flex flex-col gap-4">
      <div className="grid gap-4 sm:grid-cols-3">
        <SummaryCard label="Vehicles" value={vehicleCount} />
        <SummaryCard label="Ready" value={readyCount} />
        <SummaryCard label="Drivers" value={driverCount} />
      </div>

      <VehicleTable />
      <AllocatePanel />
    </div>
  );
}

