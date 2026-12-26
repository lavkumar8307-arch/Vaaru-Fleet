// src/features/admin/AllocatePanel.tsx
import { useAllocate } from "../../api/queries";
import { formatCurrency } from "../../lib/format";

export default function AllocatePanel() {
  const allocate = useAllocate();
  const result = allocate.data;

  return (
    <div className="card flex flex-col gap-4">
      <div className="flex items-center justify-between">
        <h3 className="text-lg font-semibold">Allocate jobs</h3>
        <button
          type="button"
          className="btn btn-primary"
          onClick={() => allocate.mutate()}
          disabled={allocate.isPending}
        >
          {allocate.isPending ? "Allocating..." : "Run allocation"}
        </button>
      </div>

      {allocate.isError && (
        <p className="text-risk">{allocate.error.message}</p>
      )}

      {result && (
        <div className="grid gap-4 md:grid-cols-2">
          <div className="flex flex-col gap-2">
            <h4 className="font-medium text-safe">
              Allocated ({result.allocated.length})
            </h4>
            {result.allocated.length === 0 && (
              <p className="text-sm text-muted">No jobs allocated.</p>
            )}
            {result.allocated.map((item) => (
              <div key={item.jobId} className="rounded-lg border border-safe p-3 text-sm">
                <p className="font-medium">
                  {item.jobId} to {item.driverId} in {item.vehicleId}
                </p>
                <p className="text-muted">{item.reason}</p>
                <p className="text-muted">
                  Driver pay {formatCurrency(item.pay.driverPay)} of{" "}
                  {formatCurrency(item.pay.totalPay)}
                </p>
              </div>
            ))}
          </div>

          <div className="flex flex-col gap-2">
            <h4 className="font-medium text-risk">
              Rejected ({result.rejected.length})
            </h4>
            {result.rejected.length === 0 && (
              <p className="text-sm text-muted">No jobs rejected.</p>
            )}
            {result.rejected.map((item) => (
              <div key={item.jobId} className="rounded-lg border border-risk p-3 text-sm">
                <p className="font-medium">{item.jobId}</p>
                <p className="text-muted">{item.reason}</p>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}


