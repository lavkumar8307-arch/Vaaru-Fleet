import { useEffect, useState } from 'react';
import {
  AlertTriangle,
  CheckCircle2,
  Play,
  RotateCcw,
  ShieldAlert,
  Zap,
} from 'lucide-react';
import type {
  AssignmentDecision,
  Checkpoint,
  Driver,
  JobDifficulty,
  JobRequest,
} from '../../types/fleet';

interface JobPanelProps {
  checkpoints: Checkpoint[];
  drivers: Driver[];
  decision: AssignmentDecision | null;
  defaultTempC: number;
  defaultCargoKg: number;
  onEvaluate: (job: JobRequest) => void;
  onDispatch: (job: JobRequest) => void;
  onResetFleet: () => void;
}

const PRESETS: Array<{ label: string; job: Omit<JobRequest, 'id'> }> = [
  {
    label: 'Urban Parcel',
    job: {
      title: 'Hitech City → Jubilee Hills',
      pickupId: 'CP-01',
      dropoffId: 'CP-04',
      cargoKg: 60,
      speedKmh: 45,
      tempC: 24,
      difficulty: 'medium',
    },
  },
  {
    label: 'Airport Cargo',
    job: {
      title: 'Secunderabad → Shamshabad Hub',
      pickupId: 'CP-09',
      dropoffId: 'CP-50',
      cargoKg: 320,
      speedKmh: 60,
      tempC: 22,
      difficulty: 'hard',
    },
  },
  {
    label: 'Cold Stress (10°C)',
    job: {
      title: 'Miyapur → LB Nagar Cold Chain',
      pickupId: 'CP-35',
      dropoffId: 'CP-14',
      cargoKg: 155,
      speedKmh: 55,
      tempC: 10,
      difficulty: 'critical',
    },
  },
];

export function JobPanel({
  checkpoints,
  drivers,
  decision,
  defaultTempC,
  defaultCargoKg,
  onEvaluate,
  onDispatch,
  onResetFleet,
}: JobPanelProps) {
  const [pickupId, setPickupId] = useState('CP-01');
  const [dropoffId, setDropoffId] = useState('CP-04');
  const [cargoKg, setCargoKg] = useState(defaultCargoKg);
  const [speedKmh, setSpeedKmh] = useState(45);
  const [tempC, setTempC] = useState(defaultTempC);
  const [difficulty, setDifficulty] = useState<JobDifficulty>('medium');

  useEffect(() => {
    setTempC(defaultTempC);
  }, [defaultTempC]);

  useEffect(() => {
    setCargoKg(defaultCargoKg);
  }, [defaultCargoKg]);

  const driverMap = new Map(drivers.map((d) => [d.id, d]));

  const buildJob = (): JobRequest => ({
    id: `JOB-${Date.now().toString().slice(-4)}`,
    title: `${pickupId} → ${dropoffId}`,
    pickupId,
    dropoffId,
    cargoKg,
    speedKmh,
    tempC,
    difficulty,
  });

  const applyPreset = (preset: Omit<JobRequest, 'id'>) => {
    setPickupId(preset.pickupId);
    setDropoffId(preset.dropoffId);
    setCargoKg(preset.cargoKg);
    setSpeedKmh(preset.speedKmh);
    setTempC(preset.tempC);
    setDifficulty(preset.difficulty);
    onEvaluate({ id: `JOB-${Date.now().toString().slice(-4)}`, ...preset });
  };

  return (
    <aside className="w-96 shrink-0 border-l border-slate-800 bg-slate-900/80 flex flex-col min-h-0">
      <div className="p-3 border-b border-slate-800 flex items-center justify-between">
        <span className="text-xs font-semibold uppercase tracking-wider text-slate-300">
          Job Dispatch & Reasons
        </span>
        <button
          type="button"
          onClick={onResetFleet}
          className="text-xs text-slate-400 hover:text-slate-200 flex items-center gap-1"
          title="Reset fleet & drivers"
        >
          <RotateCcw className="h-3 w-3" /> Reset
        </button>
      </div>

      {/* Presets */}
      <div className="p-3 border-b border-slate-800 space-y-2">
        <div className="text-[11px] font-medium text-slate-400">Quick Scenarios</div>
        <div className="flex flex-wrap gap-1.5">
          {PRESETS.map((p) => (
            <button
              key={p.label}
              type="button"
              onClick={() => applyPreset(p.job)}
              className="text-xs px-2.5 py-1 rounded-md bg-slate-800 hover:bg-slate-700 border border-slate-700 text-slate-200 transition"
            >
              {p.label}
            </button>
          ))}
        </div>
      </div>

      {/* Job Form */}
      <div className="p-3 border-b border-slate-800 space-y-2.5 text-xs">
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

        <div className="grid grid-cols-3 gap-2">
          <label className="space-y-1">
            <span className="text-slate-400">Cargo (kg)</span>
            <input
              type="number"
              min={0}
              max={600}
              value={cargoKg}
              onChange={(e) => setCargoKg(Number(e.target.value))}
              className="w-full rounded-md bg-slate-950 border border-slate-700 px-2 py-1.5 text-slate-100"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">Speed (km/h)</span>
            <input
              type="number"
              min={20}
              max={100}
              value={speedKmh}
              onChange={(e) => setSpeedKmh(Number(e.target.value))}
              className="w-full rounded-md bg-slate-950 border border-slate-700 px-2 py-1.5 text-slate-100"
            />
          </label>
          <label className="space-y-1">
            <span className="text-slate-400">Temp (°C)</span>
            <input
              type="number"
              min={0}
              max={45}
              value={tempC}
              onChange={(e) => setTempC(Number(e.target.value))}
              className="w-full rounded-md bg-slate-950 border border-slate-700 px-2 py-1.5 text-slate-100"
            />
          </label>
        </div>

        <div className="flex items-end gap-2">
          <label className="flex-1 space-y-1">
            <span className="text-slate-400">Difficulty</span>
            <select
              value={difficulty}
              onChange={(e) => setDifficulty(e.target.value as JobDifficulty)}
              className="w-full rounded-md bg-slate-950 border border-slate-700 px-2 py-1.5 text-slate-100 capitalize"
            >
              <option value="easy">Easy (Beginner+)</option>
              <option value="medium">Medium (Regular+)</option>
              <option value="hard">Hard (Pro+)</option>
              <option value="critical">Critical (Expert+)</option>
            </select>
          </label>

          <button
            type="button"
            onClick={() => onEvaluate(buildJob())}
            className="px-3 py-1.5 rounded-md bg-emerald-600 hover:bg-emerald-500 text-white font-medium transition"
          >
            Evaluate
          </button>
        </div>
      </div>

      {/* Decision + Per-vehicle reasons */}
      <div className="flex-1 overflow-y-auto p-3 space-y-3">
        {!decision ? (
          <div className="text-xs text-slate-400 rounded-lg border border-dashed border-slate-800 p-4 text-center">
            Select a scenario or configure a job and click <strong>Evaluate</strong> to inspect battery reserve & driver matching.
          </div>
        ) : (
          <>
            <div
              className={`rounded-lg border p-3 space-y-2 ${
                decision.accepted
                  ? 'bg-emerald-500/10 border-emerald-500/30'
                  : 'bg-red-500/10 border-red-500/30'
              }`}
            >
              <div className="flex items-center justify-between">
                <span
                  className={`text-xs font-semibold flex items-center gap-1.5 ${
                    decision.accepted ? 'text-emerald-400' : 'text-red-400'
                  }`}
                >
                  {decision.accepted ? (
                    <CheckCircle2 className="h-4 w-4" />
                  ) : (
                    <ShieldAlert className="h-4 w-4" />
                  )}
                  {decision.accepted ? 'FEASIBLE ASSIGNMENT' : 'JOB REJECTED'}
                </span>
                {decision.chargingPodId && (
                  <span className="text-[10px] px-1.5 py-0.5 rounded bg-yellow-500/20 text-yellow-300 border border-yellow-500/30 flex items-center gap-1">
                    <Zap className="h-3 w-3" /> Pod Stop
                  </span>
                )}
              </div>

              <p className="text-xs text-slate-200 leading-relaxed">{decision.reason}</p>

              {decision.accepted && (
                <div className="pt-1 flex items-center justify-between text-[11px] text-slate-300 border-t border-slate-800/80">
                  <span>
                    Dist: <strong>{decision.totalDistanceKm.toFixed(1)} km</strong> · Arrival:{' '}
                    <strong>{(decision.arrivalCharge * 100).toFixed(1)}%</strong>
                  </span>
                  <button
                    type="button"
                    onClick={() => onDispatch(buildJob())}
                    className="px-2.5 py-1 rounded bg-blue-600 hover:bg-blue-500 text-white font-medium flex items-center gap-1"
                  >
                    <Play className="h-3 w-3" /> Dispatch
                  </button>
                </div>
              )}

              {decision.driverId && driverMap.get(decision.driverId) && (
                <div className="text-[11px] text-slate-400">
                  Driver: {driverMap.get(decision.driverId)!.name} (
                  {driverMap.get(decision.driverId)!.level}, Score {decision.driverScore})
                </div>
              )}
            </div>

            <div className="space-y-1.5">
              <div className="text-[11px] font-semibold uppercase tracking-wider text-slate-400">
                Vehicle Evaluations ({decision.evaluations.length})
              </div>
              {decision.evaluations.map((ev) => (
                <div
                  key={ev.vehicleId}
                  className={`rounded-md border p-2 text-xs ${
                    ev.vehicleId === decision.vehicleId
                      ? 'bg-emerald-500/10 border-emerald-500/40'
                      : ev.accepted
                        ? 'bg-slate-800/60 border-slate-700'
                        : 'bg-slate-950/60 border-slate-800/80'
                  }`}
                >
                  <div className="flex items-center justify-between">
                    <span className="font-medium text-slate-200">{ev.vehicleName}</span>
                    <span
                      className={`text-[10px] font-medium ${
                        ev.accepted ? 'text-emerald-400' : 'text-amber-400'
                      }`}
                    >
                      {ev.accepted
                        ? ev.requiresChargingStop
                          ? 'Via Pod'
                          : 'Direct OK'
                        : 'Rejected'}
                    </span>
                  </div>
                  <div className="mt-1 text-[11px] text-slate-400 flex items-start gap-1">
                    {!ev.accepted && <AlertTriangle className="h-3 w-3 text-amber-400 shrink-0 mt-0.5" />}
                    <span>{ev.reason}</span>
                  </div>
                </div>
              ))}
            </div>
          </>
        )}
      </div>
    </aside>
  );
}
