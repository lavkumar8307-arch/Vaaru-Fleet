import { useMemo, useState } from 'react';
import {
  Activity,
  AlertTriangle,
  BarChart3,
  BatteryCharging,
  Cpu,
  LayoutDashboard,
  Play,
  Settings,
  Truck,
  Users,
  Zap,
} from 'lucide-react';
import { DashboardLayout, type NavItem } from '../components/DashboardLayout';
import { FleetMap } from '../components/map/FleetMap';
import checkpointsData from '../data/checkpoints.json';
import driversData from '../data/drivers.json';
import podsData from '../data/pods.json';
import routesData from '../data/routes.json';
import vehiclesData from '../data/vehicles.json';
import { assignJob, calcDriverScore } from '../engine/assignment';
import { COMPARISON_BENCHMARK_JOBS, runPlannerComparison } from '../engine/ratedRangePlanner';
import { buildAdjacencyList } from '../engine/router';
import { useSimulation } from '../hooks/useSimulation';
import type {
  AssignmentDecision,
  ChargingPod,
  Checkpoint,
  Driver,
  JobDifficulty,
  JobRequest,
  RouteGraph,
  Vehicle,
} from '../types/fleet';

const ADMIN_NAV: NavItem[] = [
  { id: 'overview', label: 'Fleet Overview', icon: LayoutDashboard },
  { id: 'vehicles', label: 'Vehicle Management', icon: Truck },
  { id: 'drivers', label: 'Driver Management', icon: Users },
  { id: 'allocation', label: 'Job Allocation', icon: Cpu },
  { id: 'charging', label: 'Charging Infrastructure', icon: Zap },
  { id: 'analytics', label: 'Battery Analytics', icon: BatteryCharging },
  { id: 'alerts', label: 'Maintenance Alerts', icon: AlertTriangle },
  { id: 'simulation', label: 'Fleet Simulation', icon: Activity },
  { id: 'reports', label: 'Reports & Settings', icon: Settings },
];

export function AdminDashboard() {
  const [activeTab, setActiveTab] = useState('overview');

  const checkpoints = checkpointsData as Checkpoint[];
  const pods = podsData as ChargingPod[];
  const routeGraph = routesData as RouteGraph;
  const adj = useMemo(() => buildAdjacencyList(routeGraph), [routeGraph]);

  const {
    vehicles,
    drivers,
    missions,
    isPlaying,
    setIsPlaying,
    simSpeed,
    setSimSpeed,
    simTimeMin,
    globalTempC,
    setGlobalTempC,
    globalCargoKg,
    setGlobalCargoKg,
    completedJobsCount,
    startMission,
    resetSimulation,
  } = useSimulation(vehiclesData as Vehicle[], driversData as Driver[], pods);

  const [pickupId, setPickupId] = useState('CP-01');
  const [dropoffId, setDropoffId] = useState('CP-50');
  const [cargoKg, setCargoKg] = useState(150);
  const [speedKmh, setSpeedKmh] = useState(50);
  const [tempC, setTempC] = useState(18);
  const [difficulty, setDifficulty] = useState<JobDifficulty>('hard');
  const [decision, setDecision] = useState<AssignmentDecision | null>(null);

  const comparisonReport = useMemo(
    () =>
      runPlannerComparison(
        COMPARISON_BENCHMARK_JOBS,
        vehiclesData as Vehicle[],
        driversData as Driver[],
        adj,
        pods,
      ),
    [adj, pods],
  );

  const readyCount = vehicles.filter((v) => v.status === 'ready').length;
  const chargingCount = vehicles.filter((v) => v.status === 'charging').length;
  const maintenanceVehicles = vehicles.filter((v) => v.status === 'maintenance' || v.soh < 0.88);
  const avgSoc = Math.round(
    (vehicles.reduce((sum, v) => sum + v.charge, 0) / vehicles.length) * 100,
  );

  const handleEvaluate = () => {
    const job: JobRequest = {
      id: `ADM-${Date.now().toString().slice(-4)}`,
      title: `${pickupId} → ${dropoffId}`,
      pickupId,
      dropoffId,
      cargoKg,
      speedKmh,
      tempC,
      difficulty,
    };
    setDecision(assignJob(job, vehicles, drivers, adj, pods));
  };

  const handleDispatch = () => {
    if (!decision?.accepted || !decision.vehicleId || !decision.driverId) return;
    startMission({
      vehicleId: decision.vehicleId,
      driverId: decision.driverId,
      legs: decision.legs,
      legIndex: 0,
      distAlongLegKm: 0,
      cargoKg,
      speedKmh,
    });
    setDecision(null);
    setActiveTab('simulation');
  };

  const activeLegs = useMemo(() => {
    if (decision?.accepted) return decision.legs;
    return Object.values(missions).flatMap((m) => m.legs);
  }, [decision, missions]);

  return (
    <DashboardLayout
      roleLabel="Administrator"
      navItems={ADMIN_NAV}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-1">
              <div className="text-xs text-[#737373]">Total Fleet</div>
              <div className="text-2xl font-bold">{vehicles.length} EVs</div>
              <div className="text-xs text-emerald-700 font-medium">{readyCount} Ready</div>
            </div>
            <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-1">
              <div className="text-xs text-[#737373]">Avg Fleet Battery</div>
              <div className="text-2xl font-bold text-emerald-700">{avgSoc}%</div>
              <div className="text-xs text-[#737373]">{chargingCount} currently charging</div>
            </div>
            <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-1">
              <div className="text-xs text-[#737373]">Registered Drivers</div>
              <div className="text-2xl font-bold">{drivers.length}</div>
              <div className="text-xs text-[#737373]">
                {drivers.filter((d) => d.status === 'available').length} available
              </div>
            </div>
            <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-1">
              <div className="text-xs text-[#737373]">Charging Pods</div>
              <div className="text-2xl font-bold">{pods.length}</div>
              <div className="text-xs text-[#737373]">Hyderabad metro coverage</div>
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E5E5] bg-white overflow-hidden">
            <div className="px-5 py-3.5 border-b border-[#E5E5E5] flex items-center justify-between">
              <span className="text-sm font-semibold">Hyderabad Fleet Map</span>
              <span className="text-xs text-[#737373]">50 checkpoints · 4 pods</span>
            </div>
            <div className="h-[420px]">
              <FleetMap
                checkpoints={checkpoints}
                pods={pods}
                vehicles={vehicles}
                drivers={drivers}
                routeGraph={routeGraph}
                activeLegs={activeLegs}
              />
            </div>
          </div>
        </div>
      )}

      {activeTab === 'vehicles' && (
        <div className="rounded-xl border border-[#E5E5E5] bg-white overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F5F5F5] text-[#737373] border-b border-[#E5E5E5]">
              <tr>
                <th className="py-3 px-4 font-medium">Vehicle</th>
                <th className="py-3 px-4 font-medium">Model</th>
                <th className="py-3 px-4 font-medium">Battery</th>
                <th className="py-3 px-4 font-medium">SoH</th>
                <th className="py-3 px-4 font-medium">Max Cargo</th>
                <th className="py-3 px-4 font-medium">Node</th>
                <th className="py-3 px-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5E5]">
              {vehicles.map((v) => (
                <tr key={v.id}>
                  <td className="py-3 px-4 font-medium">{v.name}</td>
                  <td className="py-3 px-4 text-[#737373]">{v.model}</td>
                  <td className="py-3 px-4 font-medium">
                    {Math.round(v.charge * 100)}% ({v.batteryKWh} kWh)
                  </td>
                  <td className="py-3 px-4">{Math.round(v.soh * 100)}%</td>
                  <td className="py-3 px-4">{v.maxCargoKg} kg</td>
                  <td className="py-3 px-4">{v.currentNodeId}</td>
                  <td className="py-3 px-4 capitalize font-medium">
                    <span className={v.status === 'ready' ? 'text-emerald-700' : 'text-[#737373]'}>
                      {v.status}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'drivers' && (
        <div className="rounded-xl border border-[#E5E5E5] bg-white overflow-x-auto">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F5F5F5] text-[#737373] border-b border-[#E5E5E5]">
              <tr>
                <th className="py-3 px-4 font-medium">Driver</th>
                <th className="py-3 px-4 font-medium">Level</th>
                <th className="py-3 px-4 font-medium">Customer (50%)</th>
                <th className="py-3 px-4 font-medium">Company (50%)</th>
                <th className="py-3 px-4 font-medium">Score</th>
                <th className="py-3 px-4 font-medium">Trips</th>
                <th className="py-3 px-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5E5]">
              {drivers.map((d) => (
                <tr key={d.id}>
                  <td className="py-3 px-4 font-medium">{d.name}</td>
                  <td className="py-3 px-4">{d.level}</td>
                  <td className="py-3 px-4">{d.customerRating}</td>
                  <td className="py-3 px-4">{d.companyRecord}</td>
                  <td className="py-3 px-4 font-semibold">{calcDriverScore(d)}</td>
                  <td className="py-3 px-4">{d.completedJobs}</td>
                  <td className="py-3 px-4 capitalize text-[#737373]">{d.status}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'allocation' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-[#E5E5E5] bg-white p-6 space-y-4 text-xs">
            <h2 className="text-base font-semibold">Energy-Aware Job Allocation</h2>
            <div className="grid grid-cols-2 gap-3">
              <label className="space-y-1">
                <span className="text-[#737373]">Pickup</span>
                <select
                  value={pickupId}
                  onChange={(e) => setPickupId(e.target.value)}
                  className="w-full rounded-lg border border-[#E5E5E5] px-2.5 py-2"
                >
                  {checkpoints.map((cp) => (
                    <option key={cp.id} value={cp.id}>
                      {cp.id} · {cp.name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="space-y-1">
                <span className="text-[#737373]">Dropoff</span>
                <select
                  value={dropoffId}
                  onChange={(e) => setDropoffId(e.target.value)}
                  className="w-full rounded-lg border border-[#E5E5E5] px-2.5 py-2"
                >
                  {checkpoints.map((cp) => (
                    <option key={cp.id} value={cp.id}>
                      {cp.id} · {cp.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
            <div className="grid grid-cols-3 gap-3">
              <label className="space-y-1">
                <span className="text-[#737373]">Cargo (kg)</span>
                <input
                  type="number"
                  value={cargoKg}
                  onChange={(e) => setCargoKg(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#E5E5E5] px-2.5 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#737373]">Speed (km/h)</span>
                <input
                  type="number"
                  value={speedKmh}
                  onChange={(e) => setSpeedKmh(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#E5E5E5] px-2.5 py-2"
                />
              </label>
              <label className="space-y-1">
                <span className="text-[#737373]">Temp (°C)</span>
                <input
                  type="number"
                  value={tempC}
                  onChange={(e) => setTempC(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#E5E5E5] px-2.5 py-2"
                />
              </label>
            </div>
            <div className="flex items-end gap-3">
              <label className="flex-1 space-y-1">
                <span className="text-[#737373]">Difficulty</span>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as JobDifficulty)}
                  className="w-full rounded-lg border border-[#E5E5E5] px-2.5 py-2 capitalize"
                >
                  <option value="easy">Easy</option>
                  <option value="medium">Medium</option>
                  <option value="hard">Hard</option>
                  <option value="critical">Critical</option>
                </select>
              </label>
              <button
                type="button"
                onClick={handleEvaluate}
                className="px-4 py-2 rounded-lg bg-[#111111] text-white font-medium"
              >
                Evaluate Fleet
              </button>
            </div>

            {decision && (
              <div className="pt-3 border-t border-[#E5E5E5] space-y-2">
                <div
                  className={`font-semibold ${
                    decision.accepted ? 'text-emerald-700' : 'text-red-700'
                  }`}
                >
                  {decision.accepted ? 'FEASIBLE ASSIGNMENT' : 'REJECTED'}
                </div>
                <p className="text-[#737373]">{decision.reason}</p>
                {decision.accepted && (
                  <button
                    type="button"
                    onClick={handleDispatch}
                    className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg bg-[#111111] text-white font-medium"
                  >
                    <Play className="h-3.5 w-3.5" /> Dispatch & Simulate
                  </button>
                )}
              </div>
            )}
          </div>

          <div className="rounded-xl border border-[#E5E5E5] bg-white p-6 space-y-3">
            <h2 className="text-base font-semibold">Per-Vehicle Reasons</h2>
            {!decision ? (
              <p className="text-xs text-[#737373]">
                Run Evaluate Fleet to inspect 15% reserve and nearest-pod checks for all 10 EVs.
              </p>
            ) : (
              <div className="space-y-2 max-h-96 overflow-y-auto text-xs">
                {decision.evaluations.map((ev) => (
                  <div key={ev.vehicleId} className="p-3 rounded-lg border border-[#E5E5E5]">
                    <div className="flex justify-between font-medium">
                      <span>{ev.vehicleName}</span>
                      <span className={ev.accepted ? 'text-emerald-700' : 'text-[#737373]'}>
                        {ev.accepted ? (ev.requiresChargingStop ? 'Via Pod' : 'Direct OK') : 'Rejected'}
                      </span>
                    </div>
                    <div className="text-[#737373] mt-1">{ev.reason}</div>
                  </div>
                ))}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'charging' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pods.map((pod) => (
            <div
              key={pod.id}
              className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-2"
            >
              <div className="flex items-center justify-between">
                <span className="text-sm font-semibold">{pod.name}</span>
                <span className="text-xs font-medium px-2 py-0.5 rounded bg-[#F5F5F5] border border-[#E5E5E5]">
                  {pod.powerKw} kW
                </span>
              </div>
              <div className="text-xs text-[#737373]">
                Node {pod.checkpointId} · {pod.slots} charging bays
              </div>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'analytics' && (
        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {(['EV405', 'EV220 Sprint', 'EV610 Long', 'EV150 Drop'] as const).map((model) => {
            const group = vehicles.filter((v) => v.model === model);
            const avg = Math.round(
              (group.reduce((s, v) => s + v.charge, 0) / Math.max(1, group.length)) * 100,
            );
            return (
              <div key={model} className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-1">
                <div className="text-xs text-[#737373]">{model}</div>
                <div className="text-2xl font-bold">{avg}% Avg SoC</div>
                <div className="text-xs text-[#737373]">{group.length} vehicle(s)</div>
              </div>
            );
          })}
        </div>
      )}

      {activeTab === 'alerts' && (
        <div className="space-y-3">
          {maintenanceVehicles.map((v) => (
            <div
              key={v.id}
              className="rounded-xl border border-[#E5E5E5] bg-white p-5 flex items-center justify-between"
            >
              <div>
                <div className="text-sm font-semibold">{v.name}</div>
                <div className="text-xs text-[#737373]">
                  Status: {v.status} · SoH: {Math.round(v.soh * 100)}% · Node {v.currentNodeId}
                </div>
              </div>
              <span className="text-xs font-medium px-2.5 py-1 rounded-full bg-[#F5F5F5] border border-[#E5E5E5]">
                Inspection Required
              </span>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'simulation' && (
        <div className="space-y-4">
          <div className="rounded-xl border border-[#E5E5E5] bg-white p-4 flex flex-wrap items-center justify-between gap-4 text-xs">
            <div className="flex items-center gap-3">
              <button
                type="button"
                onClick={() => setIsPlaying((p) => !p)}
                className="px-3.5 py-1.5 rounded-lg bg-[#111111] text-white font-medium"
              >
                {isPlaying ? 'Pause' : 'Play'}
              </button>
              <div className="flex items-center gap-1">
                {([1, 2, 5, 10] as const).map((s) => (
                  <button
                    key={s}
                    type="button"
                    onClick={() => setSimSpeed(s)}
                    className={`px-2 py-1 rounded border ${
                      simSpeed === s
                        ? 'bg-[#111111] text-white border-[#111111]'
                        : 'border-[#E5E5E5] text-[#737373]'
                    }`}
                  >
                    {s}x
                  </button>
                ))}
              </div>
              <span className="font-mono text-[#737373]">
                {Math.floor(simTimeMin)} min · Completed: {completedJobsCount}
              </span>
            </div>

            <div className="flex items-center gap-4">
              <label className="flex items-center gap-2">
                <span>Temp: {globalTempC}°C</span>
                <input
                  type="range"
                  min={0}
                  max={45}
                  value={globalTempC}
                  onChange={(e) => setGlobalTempC(Number(e.target.value))}
                />
              </label>
              <label className="flex items-center gap-2">
                <span>Cargo: {globalCargoKg} kg</span>
                <input
                  type="range"
                  min={0}
                  max={400}
                  step={10}
                  value={globalCargoKg}
                  onChange={(e) => setGlobalCargoKg(Number(e.target.value))}
                />
              </label>
              <button
                type="button"
                onClick={resetSimulation}
                className="px-3 py-1.5 rounded-lg border border-[#E5E5E5] text-[#111111]"
              >
                Reset
              </button>
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E5E5] bg-white overflow-hidden h-[420px]">
            <FleetMap
              checkpoints={checkpoints}
              pods={pods}
              vehicles={vehicles}
              drivers={drivers}
              routeGraph={routeGraph}
              activeLegs={activeLegs}
            />
          </div>
        </div>
      )}

      {activeTab === 'reports' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-2">
              <div className="text-sm font-semibold flex items-center gap-2">
                <BarChart3 className="h-4 w-4 text-emerald-700" />
                {comparisonReport.vaaru.plannerName}
              </div>
              <div className="text-xs text-[#737373]">
                Completed: <strong>{comparisonReport.vaaru.jobsCompleted}/{comparisonReport.vaaru.totalJobs}</strong> ·
                Stranded: <strong className="text-emerald-700">{comparisonReport.vaaru.strandedVehicles}</strong> ·
                Avg Wait: <strong>{comparisonReport.vaaru.avgWaitingTimeMin}m</strong>
              </div>
            </div>
            <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-2">
              <div className="text-sm font-semibold">
                {comparisonReport.ratedRange.plannerName}
              </div>
              <div className="text-xs text-[#737373]">
                Completed: <strong>{comparisonReport.ratedRange.jobsCompleted}/{comparisonReport.ratedRange.totalJobs}</strong> ·
                Stranded: <strong>{comparisonReport.ratedRange.strandedVehicles}</strong> ·
                Avg Wait: <strong>{comparisonReport.ratedRange.avgWaitingTimeMin}m</strong>
              </div>
            </div>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
