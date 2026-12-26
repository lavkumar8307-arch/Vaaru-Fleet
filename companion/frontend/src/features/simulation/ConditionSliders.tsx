// src/features/simulation/ConditionSliders.tsx
import { useEffect, useRef, useState } from "react";
import { useSetConditions } from "../../api/queries";
import type { SimulationState } from "../../types/models";

const DEBOUNCE_MS = 300;

export function ConditionSliders({ state }: { state: SimulationState }) {
  const setConditions = useSetConditions();
  const [temperatureC, setTemperatureC] = useState(state.temperatureC);
  const [cargoWeightKg, setCargoWeightKg] = useState(state.cargoWeightKg);

  const timer = useRef<ReturnType<typeof setTimeout> | undefined>(undefined);

  // Clear any pending update when the component unmounts.
  useEffect(() => {
    return () => {
      if (timer.current) clearTimeout(timer.current);
    };
  }, []);

  // Sends the latest slider values after the user stops moving the slider.
  function scheduleUpdate(conditions: { temperatureC?: number; cargoWeightKg?: number }) {
    if (timer.current) clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      setConditions.mutate(conditions);
    }, DEBOUNCE_MS);
  }

  return (
    <div className="card flex flex-col gap-5">
      <h3 className="text-lg font-semibold">Conditions</h3>

      <label className="flex flex-col gap-2">
        <span className="flex justify-between text-sm">
          <span className="text-muted">Temperature</span>
          <span className="font-medium">{temperatureC} °C</span>
        </span>
        <input
          type="range"
          min={-10}
          max={45}
          step={1}
          value={temperatureC}
          onChange={(e) => {
            const value = Number(e.target.value);
            setTemperatureC(value);
            scheduleUpdate({ temperatureC: value });
          }}
        />
      </label>

      <label className="flex flex-col gap-2">
        <span className="flex justify-between text-sm">
          <span className="text-muted">Cargo weight</span>
          <span className="font-medium">{cargoWeightKg} kg</span>
        </span>
        <input
          type="range"
          min={0}
          max={500}
          step={1}
          value={cargoWeightKg}
          onChange={(e) => {
            const value = Number(e.target.value);
            setCargoWeightKg(value);
            scheduleUpdate({ cargoWeightKg: value });
          }}
        />
      </label>

      {setConditions.isError && (
        <p className="text-risk">{setConditions.error.message}</p>
      )}
    </div>
  );
}

