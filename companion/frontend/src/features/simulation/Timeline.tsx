// src/features/simulation/Timeline.tsx
import { useSimControl } from "../../api/queries";
import type { SimulationState } from "../../types/models";

const SPEEDS: (1 | 2 | 5 | 10)[] = [1, 2, 5, 10];

export function Timeline({ state }: { state: SimulationState }) {
  const control = useSimControl();
  const busy = control.isPending;
  const running = state.status === "running";

  return (
    <div className="card flex flex-col gap-3">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-col">
          <span className="text-sm text-muted">Tick</span>
          <span className="text-2xl font-semibold">{state.tick}</span>
        </div>
        <div className="flex flex-col">
          <span className="text-sm text-muted">Status</span>
          <span
            className={`font-semibold ${running ? "text-safe" : "text-muted"}`}
          >
            {state.status}
          </span>
        </div>
        <div className="flex flex-wrap gap-2">
          <button
            type="button"
            className="btn btn-primary"
            onClick={() => control.mutate({ action: "start" })}
            disabled={busy || running}
          >
            Start
          </button>
          <button
            type="button"
            className="btn"
            onClick={() => control.mutate({ action: "pause" })}
            disabled={busy || !running}
          >
            Pause
          </button>
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted">Speed</span>
        {SPEEDS.map((speed) => (
          <button
            key={speed}
            type="button"
            className={`btn ${state.speed === speed ? "btn-primary" : ""}`}
            onClick={() => control.mutate({ action: "speed", speed })}
            disabled={busy || state.speed === speed}
          >
            {speed}x
          </button>
        ))}
      </div>

      {control.isError && (
        <p className="text-risk">{control.error.message}</p>
      )}
    </div>
  );
}