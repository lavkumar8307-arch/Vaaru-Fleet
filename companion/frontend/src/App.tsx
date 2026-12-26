import { Navigate, Route, Routes } from "react-router-dom";
import { ReactNode, useEffect } from "react";
import Home from "./pages/Home";
import Login from "./pages/Login";
import DriverLayout from "./layouts/DriverLayout";
import AdminLayout from "./layouts/AdminLayout";
import CustomerLayout from "./layouts/CustomerLayout";
import AdminDashboard from "./features/admin/AdminDashboard";
import DriverMapView from "./features/admin/DriverMapView";
import AlertsPanel from "./features/admin/AlertsPanel";
import SimulationPage from "./features/admin/SimulationPage";
import { getRole, Role } from "./auth";
import { applySavedTheme } from "./theme";

function RequireRole({ role, children }: { role: Role; children: ReactNode }) {
  const current = getRole();
  if (!current) return <Navigate to="/login" replace />;
  if (current !== role) return <Navigate to={`/${current}`} replace />;
  return <>{children}</>;
}

export default function App() {
  useEffect(() => applySavedTheme(), []);
  return (
    <Routes>
      <Route path="/" element={<Home />} />
      <Route path="/login" element={<Login />} />
      <Route path="/driver" element={<RequireRole role="driver"><DriverLayout /></RequireRole>} />
      <Route
        path="/admin"
        element={<RequireRole role="admin"><AdminLayout /></RequireRole>}
      >
        <Route index element={<AdminDashboard />} />
        <Route path="drivers/:id" element={<DriverMapView />} />
        <Route path="alerts" element={<AlertsPanel />} />
        <Route path="simulation" element={<SimulationPage />} />
      </Route>
      <Route path="/customer" element={<RequireRole role="customer"><CustomerLayout /></RequireRole>} />
      <Route path="*" element={<div className="centered"><h2>Page not found</h2></div>} />
    </Routes>
  );
}

