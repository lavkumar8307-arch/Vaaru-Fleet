// src/features/simulation/SimulationPage.tsx
import { useLocations, useSimState } from "../../api/queries";
import { FleetMap } from "../../components/FleetMap";
import { Timeline } from "./Timeline";
import { ConditionSliders } from "./ConditionSliders";
import { SummaryReport } from "./SummaryReport";

export default function SimulationPage() {
  const simState = useSimState();
  const locations = useLocations();

  if (simState.isLoading || locations.isLoading) {
    return <p className="text-muted">Loading simulation...</p>;
  }
  if (simState.isError || !simState.data) {
    return <p className="text-risk">Could not load the simulation.</p>;
  }
  if (locations.isError || !locations.data) {
    return <p className="text-risk">Could not load the map.</p>;
  }

  const checkpointById = new Map(
    locations.data.checkpoints.map((cp) => [cp.id, cp]),
  );
  const podPoints = locations.data.pods.flatMap((pod) => {
    const cp = checkpointById.get(pod.locationId);
    return cp
      ? [{ id: pod.id, name: pod.id, latitude: cp.latitude, longitude: cp.longitude }]
      : [];
  });

  return (
    <div className="flex flex-col gap-4">
      <Timeline state={simState.data} />

      <div className="grid gap-4 lg:grid-cols-3">
        <div className="flex flex-col gap-4 lg:col-span-1">
          <ConditionSliders state={simState.data} />
          <SummaryReport />
        </div>

        <div className="card overflow-hidden p-0 lg:col-span-2" style={{ height: 520 }}>
          {/* TODO: vehicle positions are not exposed by the API yet, so only the
              checkpoints and pods are drawn. Pass live vehicle coordinates here
              once the backend provides them. */}
          <FleetMap
            checkpoints={locations.data.checkpoints}
            pods={podPoints}
            vehicles={[]}
          />
        </div>
      </div>
    </div>
  );
}

