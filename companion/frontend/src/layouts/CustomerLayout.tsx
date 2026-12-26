import { useNavigate } from "react-router-dom";
import { clearSession } from "../auth";
import { TopBar } from "../components/TopBar";
import { ThemeToggle } from "../components/ThemeToggle";
import CustomerTracking from "../features/customer/CustomerTracking";
import { CustomerChat } from "../features/customer/CustomerChat";
import { useTracking } from "../api/queries";

export default function CustomerLayout() {
  const navigate = useNavigate();
  const tracking = useTracking();

  function handleLogout() {
    clearSession();
    navigate("/");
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

      <main className="mx-auto flex w-full max-w-3xl flex-1 flex-col gap-4 p-4">
        <CustomerTracking />
        {tracking.data && <CustomerChat jobId={tracking.data.jobId} />}
      </main>
    </div>
  );
}


