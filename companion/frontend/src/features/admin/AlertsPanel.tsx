// src/features/admin/AlertsPanel.tsx
import { useAlerts } from "../../api/queries";

export default function AlertsPanel() {
  const alerts = useAlerts();

  if (alerts.isLoading) {
    return <p className="text-muted">Loading alerts...</p>;
  }
  if (alerts.isError) {
    return <p className="text-risk">Could not load alerts.</p>;
  }
  if (!alerts.data || alerts.data.length === 0) {
    return <p className="text-muted">No alerts.</p>;
  }

  return (
    <div className="flex flex-col gap-3">
      <h2 className="text-xl font-semibold">Alerts</h2>
      {alerts.data.map((alert) => {
        const isMaintenance = alert.type === "maintenance";
        return (
          <div
            key={alert.id}
            className={`card flex flex-col gap-1 ${
              isMaintenance ? "border-risk" : ""
            }`}
          >
            <div className="flex flex-wrap items-center justify-between gap-2">
              <span className={`badge ${isMaintenance ? "text-risk border-risk" : ""}`}>
                {alert.type}
              </span>
              <span className="text-xs text-muted">
                {new Date(alert.timestamp).toLocaleString("en-IN")}
              </span>
            </div>
            <p className={isMaintenance ? "text-risk" : ""}>{alert.message}</p>
            <p className="text-sm text-muted">Vehicle {alert.vehicleId}</p>
          </div>
        );
      })}
    </div>
  );
}

