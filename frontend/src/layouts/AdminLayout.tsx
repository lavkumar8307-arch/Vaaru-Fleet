import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { setRole } from "../auth";
import { TopBar } from "../components";
import { vehicles as initial } from "../mock";

type Status = "ready" | "charging" | "maintenance";

export default function AdminLayout() {
  const [vehicles, setVehicles] = useState(initial);
  const navigate = useNavigate();
  const ready = vehicles.filter((v) => v.status === "ready").length;

  function setStatus(id: string, status: Status) {
    setVehicles((list) => list.map((v) => (v.id === id ? { ...v, status } : v)));
  }

  return (
    <div style={{ display: "grid", gridTemplateColumns: "220px 1fr", minHeight: "100vh" }}>
      <aside style={{ borderRight: "1px solid var(--border)", padding: 20, display: "flex", flexDirection: "column", gap: 10 }}>
        <div className="brand">Vaaru Fleet</div>
        <span className="muted">Administrator</span>
        <button>Fleet</button>
        <button>Simulation</button>
        <button>Alerts</button>
        <button onClick={() => { setRole(null); navigate("/"); }} style={{ marginTop: "auto" }}>Log out</button>
      </aside>
      <main style={{ padding: 24 }}>
        <TopBar />
        <div style={{ display: "flex", gap: 16, margin: "16px 0" }}>
          <div className="card"><div className="muted">Vehicles</div><strong>{vehicles.length}</strong></div>
          <div className="card"><div className="muted">Ready</div><strong>{ready}</strong></div>
          <div className="card"><div className="muted">Drivers</div><strong>20</strong></div>
        </div>
        <table style={{ width: "100%", borderCollapse: "collapse" }}>
          <thead>
            <tr className="muted" style={{ textAlign: "left" }}>
              <th>Vehicle</th><th>Model</th><th>Battery</th><th>Status</th><th>Set status</th>
            </tr>
          </thead>
          <tbody>
            {vehicles.map((v) => (
              <tr key={v.id} style={{ borderTop: "1px solid var(--border)" }}>
                <td style={{ padding: "10px 0" }}>{v.id}</td>
                <td>{v.model}</td>
                <td>{v.battery}%</td>
                <td>
                  <span className={`badge ${v.status === "ready" ? "safe" : "risk"}`}>{v.status}</span>
                </td>
                <td style={{ display: "flex", gap: 6 }}>
                  <button className="primary" onClick={() => setStatus(v.id, "ready")}>Ready</button>
                  <button onClick={() => setStatus(v.id, "charging")}>Charging</button>
                  <button className="warn" onClick={() => setStatus(v.id, "maintenance")}>Maintenance</button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </main>
    </div>
  );
}
