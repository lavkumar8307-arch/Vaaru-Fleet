import { useMemo, useState } from 'react';
import {
  BatteryCharging,
  ClipboardList,
  DollarSign,
  History,
  LayoutDashboard,
  MapPin,
  Navigation,
  User,
  Zap,
} from 'lucide-react';
import { DashboardLayout, type NavItem } from '../components/DashboardLayout';
import { FleetMap } from '../components/map/FleetMap';
import { useAuth } from '../context/AuthContext';
import checkpointsData from '../data/checkpoints.json';
import driversData from '../data/drivers.json';
import podsData from '../data/pods.json';
import routesData from '../data/routes.json';
import vehiclesData from '../data/vehicles.json';
import { assignJob, calcDriverScore } from '../engine/assignment';
import { calcRangeKm } from '../engine/battery';
import { buildAdjacencyList } from '../engine/router';
import type {
  ChargingPod,
  Checkpoint,
  Driver,
  JobRequest,
  RouteGraph,
  Vehicle,
} from '../types/fleet';

const DRIVER_NAV: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'jobs', label: 'Assigned Jobs', icon: ClipboardList },
  { id: 'battery', label: 'Battery Status', icon: BatteryCharging },
  { id: 'route', label: 'Route & Navigation', icon: Navigation },
  { id: 'charging', label: 'Charging Stops', icon: Zap },
  { id: 'earnings', label: 'Earnings', icon: DollarSign },
  { id: 'history', label: 'Trip History', icon: History },
  { id: 'profile', label: 'Profile', icon: User },
];

const SAMPLE_DRIVER_JOB: JobRequest = {
  id: 'DRV-JOB-101',
  title: 'Hitech City → Shamshabad Cargo Hub',
  pickupId: 'CP-01',
  dropoffId: 'CP-50',
  cargoKg: 120,
  speedKmh: 50,
  tempC: 22,
  difficulty: 'hard',
};

export function DriverDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  const checkpoints = checkpointsData as Checkpoint[];
  const pods = podsData as ChargingPod[];
  const vehicles = vehiclesData as Vehicle[];
  const drivers = driversData as Driver[];
  const routeGraph = routesData as RouteGraph;

  const adj = useMemo(() => buildAdjacencyList(routeGraph), [routeGraph]);
  const driver = useMemo(
    () => drivers.find((d) => d.id === (user?.driverId ?? 'DRV-01')) ?? drivers[0]!,
    [drivers, user?.driverId],
  );
  const assignedVehicle = useMemo(
    () => vehicles.find((v) => v.assignedDriverId === driver.id) ?? vehicles[0]!,
    [vehicles, driver.id],
  );

  const activeDecision = useMemo(
    () => assignJob(SAMPLE_DRIVER_JOB, [assignedVehicle], [driver], adj, pods),
    [adj, assignedVehicle, driver, pods],
  );

  const estRangeKm = calcRangeKm(
    {
      batteryKWh: assignedVehicle.batteryKWh,
      soh: assignedVehicle.soh,
      charge: assignedVehicle.charge,
    },
    { baseRate: assignedVehicle.baseRate, tempC: 22, cargoKg: 120, speedKmh: 50 },
  );

  const driverScore = calcDriverScore(driver);

  return (
    <DashboardLayout
      roleLabel="Driver Portal"
      navItems={DRIVER_NAV}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-1">
              <div className="text-xs text-[#737373]">Assigned Vehicle</div>
              <div className="text-lg font-semibold">{assignedVehicle.name}</div>
              <div className="text-xs text-emerald-700 font-medium">
                Operational · {assignedVehicle.currentNodeId}
              </div>
            </div>
            <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-1">
              <div className="text-xs text-[#737373]">Current Battery</div>
              <div className="text-lg font-semibold text-emerald-700">
                {Math.round(assignedVehicle.charge * 100)}%
              </div>
              <div className="text-xs text-[#737373]">
                Est. Range: {estRangeKm.toFixed(1)} km
              </div>
            </div>
            <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-1">
              <div className="text-xs text-[#737373]">Expected Arrival SoC</div>
              <div className="text-lg font-semibold">
                {(activeDecision.arrivalCharge * 100).toFixed(1)}%
              </div>
              <div className="text-xs text-emerald-700 font-medium">15% Reserve Intact</div>
            </div>
            <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-1">
              <div className="text-xs text-[#737373]">Driver Score</div>
              <div className="text-lg font-semibold">{driverScore}/100</div>
              <div className="text-xs text-[#737373]">Tier: {driver.level}</div>
            </div>
          </div>

          <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
            <div className="lg:col-span-2 rounded-xl border border-[#E5E5E5] bg-white overflow-hidden">
              <div className="px-5 py-3.5 border-b border-[#E5E5E5] flex items-center justify-between">
                <span className="text-sm font-semibold">Assigned Route Preview</span>
                <span className="text-xs text-[#737373]">
                  {activeDecision.totalDistanceKm.toFixed(1)} km
                </span>
              </div>
              <div className="h-80">
                <FleetMap
                  checkpoints={checkpoints}
                  pods={pods}
                  vehicles={[assignedVehicle]}
                  drivers={drivers}
                  routeGraph={routeGraph}
                  activeLegs={activeDecision.legs}
                  selectedVehicleId={assignedVehicle.id}
                />
              </div>
            </div>

            <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-4">
              <h2 className="text-sm font-semibold">Current Job Details</h2>
              <div className="space-y-2 text-xs">
                <div className="flex justify-between py-1.5 border-b border-[#E5E5E5]">
                  <span className="text-[#737373]">Job ID</span>
                  <span className="font-medium">{SAMPLE_DRIVER_JOB.id}</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#E5E5E5]">
                  <span className="text-[#737373]">Route</span>
                  <span className="font-medium">
                    {SAMPLE_DRIVER_JOB.pickupId} → {SAMPLE_DRIVER_JOB.dropoffId}
                  </span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#E5E5E5]">
                  <span className="text-[#737373]">Cargo</span>
                  <span className="font-medium">{SAMPLE_DRIVER_JOB.cargoKg} kg</span>
                </div>
                <div className="flex justify-between py-1.5 border-b border-[#E5E5E5]">
                  <span className="text-[#737373]">Charging Stop</span>
                  <span className="font-medium">
                    {activeDecision.chargingPodId ?? 'Direct (None Needed)'}
                  </span>
                </div>
              </div>
              <p className="text-xs text-[#737373] leading-relaxed">{activeDecision.reason}</p>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'jobs' && (
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-6 space-y-4">
          <h2 className="text-base font-semibold">Assigned Jobs</h2>
          <div className="rounded-lg border border-[#E5E5E5] bg-[#F5F5F5] p-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div className="space-y-1">
              <div className="text-sm font-semibold">{SAMPLE_DRIVER_JOB.title}</div>
              <div className="text-xs text-[#737373]">
                {SAMPLE_DRIVER_JOB.cargoKg} kg · {activeDecision.totalDistanceKm.toFixed(1)} km ·
                Expected arrival SoC {(activeDecision.arrivalCharge * 100).toFixed(1)}%
              </div>
            </div>
            <span className="text-xs font-medium px-3 py-1 rounded-full bg-emerald-50 text-emerald-700 border border-emerald-200 self-start sm:self-center">
              Battery Verified
            </span>
          </div>
        </div>
      )}

      {activeTab === 'battery' && (
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-6 space-y-4 max-w-2xl">
          <h2 className="text-base font-semibold">Battery Status — {assignedVehicle.name}</h2>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-4 text-sm">
            <div className="p-4 rounded-lg bg-[#F5F5F5] border border-[#E5E5E5]">
              <div className="text-xs text-[#737373]">State of Charge</div>
              <div className="text-xl font-bold text-emerald-700">
                {Math.round(assignedVehicle.charge * 100)}%
              </div>
            </div>
            <div className="p-4 rounded-lg bg-[#F5F5F5] border border-[#E5E5E5]">
              <div className="text-xs text-[#737373]">State of Health</div>
              <div className="text-xl font-bold">{Math.round(assignedVehicle.soh * 100)}%</div>
            </div>
            <div className="p-4 rounded-lg bg-[#F5F5F5] border border-[#E5E5E5]">
              <div className="text-xs text-[#737373]">Pack Capacity</div>
              <div className="text-xl font-bold">{assignedVehicle.batteryKWh} kWh</div>
            </div>
            <div className="p-4 rounded-lg bg-[#F5F5F5] border border-[#E5E5E5]">
              <div className="text-xs text-[#737373]">Min Reserve</div>
              <div className="text-xl font-bold">15%</div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'route' && (
        <div className="rounded-xl border border-[#E5E5E5] bg-white overflow-hidden">
          <div className="px-5 py-3.5 border-b border-[#E5E5E5] flex items-center justify-between">
            <span className="text-sm font-semibold">Turn-by-Turn OSRM Navigation</span>
            <span className="text-xs text-[#737373]">
              {activeDecision.legs.length} leg(s) · {activeDecision.totalDistanceKm.toFixed(1)} km
            </span>
          </div>
          <div className="h-[460px]">
            <FleetMap
              checkpoints={checkpoints}
              pods={pods}
              vehicles={[assignedVehicle]}
              drivers={drivers}
              routeGraph={routeGraph}
              activeLegs={activeDecision.legs}
              selectedVehicleId={assignedVehicle.id}
            />
          </div>
        </div>
      )}

      {activeTab === 'charging' && (
        <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
          {pods.map((pod) => (
            <div
              key={pod.id}
              className="rounded-xl border border-[#E5E5E5] bg-white p-5 flex items-center justify-between"
            >
              <div className="space-y-1">
                <div className="text-sm font-semibold">{pod.name}</div>
                <div className="text-xs text-[#737373] flex items-center gap-1">
                  <MapPin className="h-3.5 w-3.5" /> {pod.checkpointId} · {pod.slots} fast-charge slots
                </div>
              </div>
              <span className="text-xs font-semibold px-2.5 py-1 rounded-lg bg-[#F5F5F5] border border-[#E5E5E5]">
                {pod.powerKw} kW
              </span>
            </div>
          ))}
        </div>
      )}

      {activeTab === 'earnings' && (
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-6 space-y-4 max-w-xl">
          <h2 className="text-base font-semibold">Earnings Summary (Synthetic)</h2>
          <div className="grid grid-cols-2 gap-4">
            <div className="p-4 rounded-lg bg-[#F5F5F5] border border-[#E5E5E5]">
              <div className="text-xs text-[#737373]">Completed Trips</div>
              <div className="text-2xl font-bold">{driver.completedJobs}</div>
            </div>
            <div className="p-4 rounded-lg bg-[#F5F5F5] border border-[#E5E5E5]">
              <div className="text-xs text-[#737373]">Est. Monthly Payout</div>
              <div className="text-2xl font-bold text-emerald-700">₹42,800</div>
            </div>
          </div>
        </div>
      )}

      {activeTab === 'history' && (
        <div className="rounded-xl border border-[#E5E5E5] bg-white overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F5F5F5] text-[#737373] border-b border-[#E5E5E5]">
              <tr>
                <th className="py-3 px-4 font-medium">Trip ID</th>
                <th className="py-3 px-4 font-medium">Route</th>
                <th className="py-3 px-4 font-medium">Arrival SoC</th>
                <th className="py-3 px-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5E5]">
              <tr>
                <td className="py-3 px-4 font-medium">TRP-904</td>
                <td className="py-3 px-4">CP-01 → CP-09</td>
                <td className="py-3 px-4 text-emerald-700 font-medium">61%</td>
                <td className="py-3 px-4 text-emerald-700">Completed</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium">TRP-899</td>
                <td className="py-3 px-4">CP-04 → CP-16</td>
                <td className="py-3 px-4 text-emerald-700 font-medium">48%</td>
                <td className="py-3 px-4 text-emerald-700">Completed</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-6 space-y-3 max-w-lg text-sm">
          <h2 className="text-base font-semibold">Driver Profile</h2>
          <div className="flex justify-between py-2 border-b border-[#E5E5E5]">
            <span className="text-[#737373]">Name</span>
            <span className="font-medium">{driver.name}</span>
          </div>
          <div className="flex justify-between py-2 border-b border-[#E5E5E5]">
            <span className="text-[#737373]">Level</span>
            <span className="font-medium">{driver.level}</span>
          </div>
          <div className="flex justify-between py-2 border-b border-[#E5E5E5]">
            <span className="text-[#737373]">Customer Rating (50%)</span>
            <span className="font-medium">{driver.customerRating}/100</span>
          </div>
          <div className="flex justify-between py-2 border-b border-[#E5E5E5]">
            <span className="text-[#737373]">Company Record (50%)</span>
            <span className="font-medium">{driver.companyRecord}/100</span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-[#737373]">Combined Score</span>
            <span className="font-semibold text-emerald-700">{driverScore}/100</span>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
