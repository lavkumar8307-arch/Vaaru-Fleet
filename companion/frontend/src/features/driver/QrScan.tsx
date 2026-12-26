import { useState } from "react";
import { useMutation } from "@tanstack/react-query";
import { apiFetch } from "../../api/client";
import { useVehicles } from "../../api/queries";

type VerifyResult =
  | { ok: true; vehicle: { id: string }; welcome: string }
  | { ok: false; error: { code: string; message: string } };

type Props = {
  onVerified: (welcome: string) => void;
};

type Mode = "auto" | "manual";

export function QrScan({ onVerified }: Props) {
  const [mode, setMode] = useState<Mode>("auto");
  const [manualCode, setManualCode] = useState("");
  const vehicles = useVehicles();

  const verify = useMutation({
    mutationFn: (code: string) =>
      apiFetch<VerifyResult>("/vehicles/qr/verify", {
        method: "POST",
        body: { code },
      }),
    onSuccess: (result) => {
      if (result.ok) {
        onVerified(result.welcome);
      }
    },
  });

  // The first ready vehicle is the one the auto scan "finds".
  const readyVehicle = vehicles.data?.find((v) => v.status === "ready");

  const failureMessage =
    verify.data && !verify.data.ok
      ? verify.data.error.message
      : verify.isError
        ? verify.error.message
        : null;

  const handleAutoScan = () => {
    if (readyVehicle) {
      verify.mutate(readyVehicle.id);
    }
  };

  const handleManualSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const code = manualCode.trim();
    if (code) {
      verify.mutate(code);
    }
  };

  return (
    <div className="card flex flex-col gap-4">
      <div className="flex gap-2">
        <button
          type="button"
          className={mode === "auto" ? "btn btn-primary" : "btn"}
          onClick={() => setMode("auto")}
        >
          Auto scan
        </button>
        <button
          type="button"
          className={mode === "manual" ? "btn btn-primary" : "btn"}
          onClick={() => setMode("manual")}
        >
          Manual scan
        </button>
      </div>

      {mode === "auto" && (
        <div className="flex flex-col gap-2">
          {vehicles.isLoading && <p className="text-muted">Finding a vehicle...</p>}
          {vehicles.isError && (
            <p className="text-risk">Could not load vehicles.</p>
          )}
          {!vehicles.isLoading && !vehicles.isError && !readyVehicle && (
            <p className="text-muted">No ready vehicle found nearby.</p>
          )}
          <button
            type="button"
            className="btn btn-primary"
            onClick={handleAutoScan}
            disabled={!readyVehicle || verify.isPending}
          >
            {verify.isPending ? "Scanning..." : "Scan vehicle"}
          </button>
        </div>
      )}

      {mode === "manual" && (
        <form onSubmit={handleManualSubmit} className="flex flex-col gap-2">
          <label htmlFor="vehicle-code" className="text-sm text-muted">
            Vehicle code (for example EV-001)
          </label>
          <input
            id="vehicle-code"
            type="text"
            value={manualCode}
            onChange={(e) => setManualCode(e.target.value)}
            className="rounded-lg border border-border bg-background px-3 py-2 text-text"
            autoComplete="off"
          />
          <button
            type="submit"
            className="btn btn-primary"
            disabled={manualCode.trim() === "" || verify.isPending}
          >
            {verify.isPending ? "Checking..." : "Verify code"}
          </button>
        </form>
      )}

      {failureMessage && <p className="text-risk">{failureMessage}</p>}
    </div>
  );
}

