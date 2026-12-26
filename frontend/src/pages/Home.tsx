import { Link } from "react-router-dom";
import { TopBar } from "../components";

export default function Home() {
  return (
    <>
      <TopBar right={<Link to="/login"><button className="primary">Login</button></Link>} />
      <main className="centered">
        <h1>Battery-aware job assignment for electric fleets</h1>
        <p className="muted">Vaaru Fleet checks whether a vehicle can finish a job before assigning it, and explains every decision.</p>
        <div style={{ display: "grid", gridTemplateColumns: "repeat(3, 1fr)", gap: 16, marginTop: 24 }}>
          <div className="card"><h3>Driver</h3><p className="muted">Scan your vehicle, follow the route, chat with the customer.</p></div>
          <div className="card"><h3>Customer</h3><p className="muted">Track your driver and see the arrival time and cost.</p></div>
          <div className="card"><h3>Administrator</h3><p className="muted">Monitor the fleet, set vehicle status, and allocate jobs.</p></div>
        </div>
      </main>
    </>
  );
}
