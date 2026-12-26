import { CheckCircle2, MapPin, Package, ShieldAlert, Truck } from 'lucide-react';
import type {
  AssignmentDecision,
  Checkpoint,
  Driver,
  JobDifficulty,
  JobRequest,
  Vehicle,
} from '../types/fleet';
import type { ActiveMission } from '../hooks/useSimulation';
import { useState } from 'react';

interface CustomerViewProps {
  checkpoints: Checkpoint[];
  vehicles: Vehicle[];
  drivers: Driver[];
  missions: Record<string, ActiveMission>;
  decision: AssignmentDecision | null;
  tempC: number;
  onEvaluate: (job: JobRequest) => void;
  onDispatch: (job: JobRequest) => void;
}

export function CustomerView({
  checkpoints,
  vehicles,
  drivers,
  missions,
  decision,
  tempC,
  onEvaluate,
  onDispatch,
}: CustomerViewProps) {
  const [pickupId, setPickupId] = useState('CP-01');
  const [dropoffId, setDropoffId] = useState('CP-16');
  const [cargoKg, setCargoKg] = useState(50);
  const [difficulty, setDifficulty] = useState<JobDifficulty>('medium');

  const driverMap = new Map(drivers.map((d) => [d.id, d]));
  const vehicleMap = new Map(vehicles.map((v) => [v.id, v]));
  const activeMissions = Object.values(missions);

  const buildJob = (): JobRequest => ({
    id: `CUST-${Date.now().toString().slice(-4)}`,
    title: `${pickupId} → ${dropoffId}`,
    pickupId,
    dropoffId,
    cargoKg,
    speedKmh: 45,
    tempC,
    difficulty,
  });

  return (
    <aside className="w-96 shrink-0 border-l border-slate-800 bg-slate-900/85 flex flex-col min-h-0">
      <div className="p-3.5 border-b border-slate-800">
        <div className="text-xs font-semibold uppercase tracking-wider text-emerald-400">
          Customer Portal
        </div>
        <div className="text-xs text-slate-400 mt-0.5">
          Signed in as <strong className="text-slate-200">Rahul Mehta</strong> (Demo Customer)
        </div>
      </div>

      {/* Book a Delivery */}
      <div className="p-3.5 border-b border-slate-800 space-y-2.5 text-xs">
        <div className="font-medium text-slate-200 flex items-center gap-1.5">
          <Package className="h-3.5 w-3.5 text-emerald-400" /> Request EV Delivery
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-slate-400">Pickup</span>
            <select
              value={pickupId}
              onChange={(e) => setPickupId(e.target.value)}
              className="w-full rounded-md bg-slate-950 border border-slate-700 px-2 py-1.5 text-slate-100"
            >
              {checkpoints.map((cp) => (
                <option key={cp.id} value={cp.id}>
                  {cp.id} · {cp.name}
                </option>
              ))}
            </select>
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">Dropoff</span>
            <select
              value={dropoffId}
              onChange={(e) => setDropoffId(e.target.value)}
              className="w-full rounded-md bg-slate-950 border border-slate-700 px-2 py-1.5 text-slate-100"
            >
              {checkpoints.map((cp) => (
                <option key={cp.id} value={cp.id}>
                  {cp.id} · {cp.name}
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className="grid grid-cols-2 gap-2">
          <label className="space-y-1">
            <span className="text-slate-400">Parcel Weight (kg)</span>
            <input
              type="number"
              min={1}
              max={550}
              value={cargoKg}
              onChange={(e) => setCargoKg(Number(e.target.value))}
              className="w-full rounded-md bg-slate-950 border border-slate-700 px-2 py-1.5 text-slate-100"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">Priority</span>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as JobDifficulty)}
              className="w-full rounded-md bg-slate-950 border border-slate-700 px-2 py-1.5 text-slate-100"
            >
              <option value="easy">Standard</option>
              <option value="medium">Express</option>
              <option value="hard">Fragile / High</option>
              <option value="critical">Critical Cold-Chain</option>
            </select>
          </label>
        </div>

        <button
          type="button"
          onClick={() => onEvaluate(buildJob())}
          className="w-full py-2 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-medium transition"
        >
          Check EV Availability & Quote
        </button>
      </div>

      {/* Quote & Active Tracking */}
      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
        {decision && (
          <div
            className={`rounded-lg border p-3 space-y-2 ${
              decision.accepted
                ? 'bg-emerald-500/10 border-emerald-500/30'
                : 'bg-red-500/10 border-red-500/30'
            }`}
          >
            <div className="flex items-center gap-1.5 font-semibold">
              {decision.accepted ? (
                <>
                  <CheckCircle2 className="h-4 w-4 text-emerald-400" />
                  <span className="text-emerald-400">EV Ready for Pickup</span>
                </>
              ) : (
                <>
                  <ShieldAlert className="h-4 w-4 text-red-400" />
                  <span className="text-red-400">Cannot Guarantee Delivery</span>
                </>
              )}
            </div>
            <p className="text-slate-300 leading-relaxed">{decision.reason}</p>
            {decision.accepted && (
              <button
                type="button"
                onClick={() => onDispatch(buildJob())}
                className="w-full py-1.5 rounded bg-blue-600 hover:bg-blue-500 text-white font-medium"
              >
                Confirm & Track Live
              </button>
            )}
          </div>
        )}

        <div className="space-y-2">
          <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
            Live Shipments ({activeMissions.length})
          </div>
          {activeMissions.length === 0 ? (
            <div className="rounded-lg border border-dashed border-slate-800 p-4 text-center text-slate-500">
              No active shipments. Confirm a delivery above to track it live on the map.
            </div>
          ) : (
            activeMissions.map((m) => {
              const v = vehicleMap.get(m.vehicleId);
              const d = driverMap.get(m.driverId);
              const leg = m.legs[m.legIndex];
              const pct = leg && leg.distanceKm > 0
                ? Math.min(100, Math.round((m.distAlongLegKm / leg.distanceKm) * 100))
                : 0;
              return (
                <div
                  key={m.vehicleId}
                  className="rounded-lg border border-slate-800 bg-slate-950/70 p-3 space-y-1.5"
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-200 flex items-center gap-1.5">
                      <Truck className="h-3.5 w-3.5 text-blue-400" />
                      {v?.name ?? m.vehicleId}
                    </span>
                    <span className="text-blue-400 font-medium">{pct}%</span>
                  </div>
                  <div className="text-slate-400 flex items-center gap-1">
                    <MapPin className="h-3 w-3" />
                    Leg {m.legIndex + 1}/{m.legs.length}: {leg?.fromId} → {leg?.toId}
                  </div>
                  {d && (
                    <div className="text-slate-400">
                      Driver: {d.name} ({d.level})
                    </div>
                  )}
                  <div className="h-1.5 w-full rounded-full bg-slate-800 overflow-hidden">
                    <div
                      className="h-full bg-blue-500 transition-all"
                      style={{ width: `${pct}%` }}
                    />
                  </div>
                </div>
              );
            })
          )}
        </div>
      </div>
    </aside>
  );
}
