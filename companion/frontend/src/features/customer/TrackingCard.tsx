import type { TrackingResponse } from "../../api/queries";
import { StatusBadge } from "../../components/StatusBadge";
import { formatCurrency, formatMinutes } from "../../lib/format";

export function TrackingCard({ tracking }: { tracking: TrackingResponse }) {
  return (
    <div className="card flex flex-col gap-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-col">
          <span className="text-sm text-muted">Driver</span>
          <span className="text-lg font-semibold">{tracking.driverName}</span>
        </div>
        <div className="flex flex-col">
          <span className="text-sm text-muted">Vehicle</span>
          <span className="text-lg font-semibold">{tracking.vehicleModel}</span>
        </div>
        <StatusBadge status={tracking.status} />
      </div>

      <div className="grid grid-cols-2 gap-4">
        <div className="flex flex-col gap-1">
          <span className="text-sm text-muted">Estimated arrival</span>
          <span className="text-2xl font-semibold">{formatMinutes(tracking.etaMinutes)}</span>
        </div>
        <div className="flex flex-col gap-1">
          <span className="text-sm text-muted">Cost</span>
          <span className="text-2xl font-semibold">{formatCurrency(tracking.cost)}</span>
        </div>
      </div>
    </div>
  );
}


