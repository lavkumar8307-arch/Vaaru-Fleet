import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { API_URL, Role, setSession } from "../auth";
import { TopBar } from "../components/TopBar";
import { ThemeToggle } from "../components/ThemeToggle";

const accounts: { role: Role; label: string; note: string }[] = [
  { role: "driver", label: "Demo Driver", note: "Map, QR confirmation, route, chat, earnings" },
  { role: "customer", label: "Demo Customer", note: "Driver tracking, arrival time, cost" },
  { role: "admin", label: "Demo Administrator", note: "Fleet table, allocation, alerts, simulation" },
];

const USE_MOCK = import.meta.env.VITE_USE_MOCK === "true";

export default function Login() {
  const navigate = useNavigate();
  const [message, setMessage] = useState("");
  const [pending, setPending] = useState<Role | null>(null);

  async function login(role: Role) {
    setPending(role);
    setMessage("");

    try {
      if (USE_MOCK) {
        // Offline mode: keep the role so mock data loads, but store no token.
        setSession(role, "");
      } else {
        const res = await fetch(`${API_URL}/auth/demo/${role}`, { method: "POST" });
        if (!res.ok) throw new Error("Login failed");
        const data = (await res.json()) as { token: string; role: Role };
        setSession(data.role, data.token);
      }
      navigate(`/${role}`, { replace: true });
    } catch {
      // Backend unreachable or rejected: fall back to offline demo mode, as before.
      setSession(role, "");
      setMessage("Backend offline. Using offline demo mode.");
      navigate(`/${role}`, { replace: true });
    } finally {
      setPending(null);
    }
  }

  return (
    <>
      <TopBar right={<ThemeToggle />} />
      <main className="centered flex-col gap-4">
        <h2 className="text-xl font-semibold">Choose a demo account</h2>
        <div className="grid w-full max-w-md gap-4">
          {accounts.map((a) => (
            <div className="card flex flex-col gap-2" key={a.role}>
              <button
                type="button"
                className="btn btn-primary w-full"
                onClick={() => login(a.role)}
                disabled={pending !== null}
              >
                {pending === a.role ? "Signing in..." : a.label}
              </button>
              <p className="text-sm text-muted">{a.note}</p>
            </div>
          ))}
        </div>
        {message && <p className="text-sm text-risk">{message}</p>}
      </main>
    </>
  );
}

