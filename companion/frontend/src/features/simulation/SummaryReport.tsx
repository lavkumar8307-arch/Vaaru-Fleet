// src/features/simulation/SummaryReport.tsx
import { useSimSummary } from "../../api/queries";
import { formatMinutes } from "../../lib/format";

function Stat({ label, value }: { label: string; value: string | number }) {
  return (
    <div className="flex flex-col gap-1">
      <span className="text-sm text-muted">{label}</span>
      <span className="text-2xl font-semibold">{value}</span>
    </div>
  );
}

export function SummaryReport() {
  const summary = useSimSummary();

  if (summary.isLoading) {
    return <p className="text-muted">Loading summary...</p>;
  }
  if (summary.isError || !summary.data) {
    return <p className="text-risk">Could not load the summary.</p>;
  }

  const { jobsCompleted, strandedVehicles, totalWaitingMinutes, degradationByVehicle } =
    summary.data;
  const degradationRows = Object.entries(degradationByVehicle);

  return (
    <div className="card flex flex-col gap-4">
      <h3 className="text-lg font-semibold">Summary</h3>

      <div className="grid grid-cols-3 gap-3">
        <Stat label="Jobs completed" value={jobsCompleted} />
        <Stat
          label="Stranded vehicles"
          value={strandedVehicles}
        />
        <Stat label="Waiting time" value={formatMinutes(totalWaitingMinutes)} />
      </div>

      <div className="overflow-x-auto">
        <table className="w-full text-left text-sm">
          <thead className="border-b border-border text-muted">
            <tr>
              <th className="py-2 font-medium">Vehicle</th>
              <th className="py-2 font-medium">Degradation per cycle</th>
            </tr>
          </thead>
          <tbody>
            {degradationRows.length === 0 && (
              <tr>
                <td className="py-2 text-muted" colSpan={2}>
                  No degradation data yet.
                </td>
              </tr>
            )}
            {degradationRows.map(([vehicleId, rate]) => (
              <tr key={vehicleId} className="border-b border-border last:border-0">
                <td className="py-2">{vehicleId}</td>
                <td className="py-2">{rate.toFixed(4)}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}

