import { Award, BatteryCharging, MapPin, Navigation, ShieldCheck, User } from 'lucide-react';
import { calcDriverScore } from '../../engine/assignment';
import { calcRangeKm } from '../../engine/battery';
import type { ActiveMission } from '../../hooks/useSimulation';
import type { Driver, Vehicle } from '../../types/fleet';

interface DriverViewProps {
  drivers: Driver[];
  selectedDriverId: string;
  onSelectDriver: (driverId: string) => void;
  vehicles: Vehicle[];
  missions: Record<string, ActiveMission>;
  tempC: number;
  cargoKg: number;
}

export function DriverView({
  drivers,
  selectedDriverId,
  onSelectDriver,
  vehicles,
  missions,
  tempC,
  cargoKg,
}: DriverViewProps) {
  const driver = drivers.find((d) => d.id === selectedDriverId) ?? drivers[0]!;
  const score = calcDriverScore(driver);
  const assignedVehicle = vehicles.find((v) => v.assignedDriverId === driver.id) ?? null;
  const activeMission = assignedVehicle ? missions[assignedVehicle.id] : undefined;

  const estRangeKm = assignedVehicle
    ? calcRangeKm(
        {
          batteryKWh: assignedVehicle.batteryKWh,
          soh: assignedVehicle.soh,
          charge: assignedVehicle.charge,
        },
        {
          baseRate: assignedVehicle.baseRate,
          tempC,
          cargoKg,
          speedKmh: 45,
        },
      )
    : 0;

  return (
    <aside className="w-96 shrink-0 border-l border-slate-800 bg-slate-900/85 flex flex-col min-h-0">
      <div className="p-3.5 border-b border-slate-800 space-y-2">
        <div className="flex items-center justify-between">
          <span className="text-xs font-semibold uppercase tracking-wider text-sky-400">
            Driver Companion
          </span>
          <span className="text-[11px] px-2 py-0.5 rounded-full bg-sky-500/15 text-sky-300 border border-sky-500/30">
            {driver.level}
          </span>
        </div>

        <label className="block text-xs space-y-1">
          <span className="text-slate-400">Switch Demo Driver</span>
          <select
            value={driver.id}
            onChange={(e) => onSelectDriver(e.target.value)}
            className="w-full rounded-md bg-slate-950 border border-slate-700 px-2 py-1.5 text-slate-100"
          >
            {drivers.map((d) => (
              <option key={d.id} value={d.id}>
                {d.name} ({d.level} · {calcDriverScore(d)})
              </option>
            ))}
          </select>
        </label>
      </div>

      <div className="flex-1 overflow-y-auto p-3.5 space-y-3 text-xs">
        {/* Driver Score Card */}
        <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 space-y-2">
          <div className="flex items-center justify-between">
            <span className="font-semibold text-slate-100 flex items-center gap-1.5">
              <User className="h-4 w-4 text-sky-400" /> {driver.name}
            </span>
            <span className="text-emerald-400 font-bold flex items-center gap-1">
              <Award className="h-3.5 w-3.5" /> {score}/100
            </span>
          </div>
          <div className="grid grid-cols-3 gap-2 pt-1 text-center">
            <div className="rounded bg-slate-900 p-1.5">
              <div className="font-semibold text-slate-200">{driver.customerRating}</div>
              <div className="text-[10px] text-slate-400">Customer (50%)</div>
            </div>
            <div className="rounded bg-slate-900 p-1.5">
              <div className="font-semibold text-slate-200">{driver.companyRecord}</div>
              <div className="text-[10px] text-slate-400">Company (50%)</div>
            </div>
            <div className="rounded bg-slate-900 p-1.5">
              <div className="font-semibold text-slate-200">{driver.completedJobs}</div>
              <div className="text-[10px] text-slate-400">Trips</div>
            </div>
          </div>
        </div>

        {/* Assigned EV Telemetry */}
        {assignedVehicle ? (
          <div className="rounded-lg border border-slate-800 bg-slate-950/60 p-3 space-y-2">
            <div className="flex items-center justify-between">
              <span className="font-semibold text-slate-100">{assignedVehicle.name}</span>
              <span className="capitalize text-[11px] text-emerald-400">
                {assignedVehicle.status}
              </span>
            </div>
            <div className="flex items-center justify-between text-slate-300">
              <span className="flex items-center gap-1">
                <BatteryCharging className="h-3.5 w-3.5 text-emerald-400" />
                SoC: <strong>{Math.round(assignedVehicle.charge * 100)}%</strong> (SoH{' '}
                {Math.round(assignedVehicle.soh * 100)}%)
              </span>
              <span className="flex items-center gap-1">
                <MapPin className="h-3 w-3 text-slate-400" />
                {assignedVehicle.currentNodeId}
              </span>
            </div>
            <div className="text-slate-400 flex items-center gap-1.5">
              <ShieldCheck className="h-3.5 w-3.5 text-emerald-400 shrink-0" />
              Est. range at {tempC}°C / {cargoKg} kg:{' '}
              <strong className="text-slate-200">{estRangeKm.toFixed(1)} km</strong> (15% reserve protected)
            </div>
          </div>
        ) : (
          <div className="rounded-lg border border-dashed border-slate-800 p-3 text-slate-400 text-center">
            No vehicle currently assigned to {driver.name}.
          </div>
        )}

        {/* Active Turn-by-Turn Legs */}
        {activeMission && (
          <div className="rounded-lg border border-blue-500/30 bg-blue-500/10 p-3 space-y-2">
            <div className="font-semibold text-blue-300 flex items-center gap-1.5">
              <Navigation className="h-3.5 w-3.5" /> Active Route Legs
            </div>
            <div className="space-y-1.5">
              {activeMission.legs.map((leg, i) => (
                <div
                  key={`${leg.kind}-${i}`}
                  className={`p-2 rounded border text-[11px] ${
                    i === activeMission.legIndex
                      ? 'bg-slate-900 border-blue-500/50 text-slate-100'
                      : 'bg-slate-950/50 border-slate-800 text-slate-400'
                  }`}
                >
                  <div className="flex justify-between font-medium">
                    <span>
                      {leg.kind === 'to_pod'
                        ? '⚡ Charge Stop'
                        : leg.kind === 'to_pickup'
                          ? '📍 To Pickup'
                          : '📦 To Dropoff'}
                    </span>
                    <span>{leg.distanceKm.toFixed(1)} km</span>
                  </div>
                  <div className="mt-0.5">
                    {leg.fromId} → {leg.toId} (Est. arrival {Math.round(leg.endCharge * 100)}%)
                  </div>
                </div>
              ))}
            </div>
          </div>
        )}
      </div>
    </aside>
  );
}
