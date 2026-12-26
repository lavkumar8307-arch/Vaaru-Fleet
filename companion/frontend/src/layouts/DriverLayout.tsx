import { useState } from "react";
import { useNavigate } from "react-router-dom";
import { clearSession } from "../auth";
import { TopBar } from "../components/TopBar";
import { ThemeToggle } from "../components/ThemeToggle";
import { DriverHome } from "../features/driver/DriverHome";
import { QrScan } from "../features/driver/QrScan";
import { DriverChat } from "../features/driver/DriverChat";
import { Earnings } from "../features/driver/Earnings";
import { useTracking } from "../api/queries";

type Tab = "map" | "scan" | "chat" | "earnings";

const TABS: { id: Tab; label: string }[] = [
  { id: "map", label: "Map" },
  { id: "scan", label: "Scan" },
  { id: "chat", label: "Chat" },
  { id: "earnings", label: "Earnings" },
];

export default function DriverLayout() {
  const [tab, setTab] = useState<Tab>("map");
  const [welcome, setWelcome] = useState("");
  const navigate = useNavigate();
  const tracking = useTracking();

  function handleVerified(message: string) {
    setWelcome(message);
    setTab("map");
  }

  function handleLogout() {
    clearSession();
    navigate("/");
  }

  function renderTab() {
    switch (tab) {
      case "map":
        return (
          <>
            {welcome && (
              <div className="card border-safe text-safe">{welcome}</div>
            )}
            <DriverHome />
          </>
        );
      case "scan":
        return <QrScan onVerified={handleVerified} />;
      case "chat":
        return tracking.data ? (
          <DriverChat jobId={tracking.data.jobId} />
        ) : (
          <p className="text-muted">No active job to chat about.</p>
        );
      case "earnings":
        return <Earnings />;
    }
  }

  return (
    <div className="flex min-h-screen flex-col bg-background text-text">
      <TopBar
        right={
          <>
            <ThemeToggle />
            <button type="button" className="btn" onClick={handleLogout}>
              Log out
            </button>
          </>
        }
      />

      <main className="mx-auto flex w-full max-w-lg flex-1 flex-col gap-4 p-4 pb-24">
        {renderTab()}
      </main>

      <nav className="fixed inset-x-0 bottom-0 grid grid-cols-4 border-t border-border bg-card">
        {TABS.map((item) => {
          const active = item.id === tab;
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => setTab(item.id)}
              aria-current={active ? "page" : undefined}
              className={`py-3 text-sm font-medium ${
                active ? "text-safe" : "text-muted"
              }`}
            >
              {item.label}
            </button>
          );
        })}
      </nav>
    </div>
  );
}

