import { useMemo, useState } from 'react';
import {
  CheckCircle2,
  Clock,
  History,
  KeyRound,
  LayoutDashboard,
  MapPin,
  PlusCircle,
  Star,
  Truck,
  User,
} from 'lucide-react';
import { DashboardLayout, type NavItem } from '../components/DashboardLayout';
import { FleetMap } from '../components/map/FleetMap';
import { useAuth } from '../context/AuthContext';
import checkpointsData from '../data/checkpoints.json';
import driversData from '../data/drivers.json';
import podsData from '../data/pods.json';
import routesData from '../data/routes.json';
import vehiclesData from '../data/vehicles.json';
import { assignJob } from '../engine/assignment';
import { buildAdjacencyList } from '../engine/router';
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

const CUSTOMER_NAV: NavItem[] = [
  { id: 'overview', label: 'Overview', icon: LayoutDashboard },
  { id: 'create', label: 'Create New Job', icon: PlusCircle },
  { id: 'active', label: 'Active Deliveries', icon: Truck },
  { id: 'history', label: 'Order History', icon: History },
  { id: 'profile', label: 'Profile', icon: User },
];

export function CustomerDashboard() {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState('overview');

  const checkpoints = checkpointsData as Checkpoint[];
  const pods = podsData as ChargingPod[];
  const vehicles = vehiclesData as Vehicle[];
  const drivers = driversData as Driver[];
  const routeGraph = routesData as RouteGraph;
  const adj = useMemo(() => buildAdjacencyList(routeGraph), [routeGraph]);

  const [pickupId, setPickupId] = useState('CP-01');
  const [dropoffId, setDropoffId] = useState('CP-16');
  const [cargoKg, setCargoKg] = useState(60);
  const [difficulty, setDifficulty] = useState<JobDifficulty>('medium');
  const [decision, setDecision] = useState<AssignmentDecision | null>(null);
  const [activeOrder, setActiveOrder] = useState<{
    id: string;
    route: string;
    etaMin: number;
    fareInr: number;
    driverName: string;
    otp: string;
    confirmed: boolean;
    rating: number;
    decision: AssignmentDecision;
  } | null>(null);

  const [otpInput, setOtpInput] = useState('');
  const [otpMessage, setOtpMessage] = useState<string | null>(null);

  const driverMap = useMemo(() => new Map(drivers.map((d) => [d.id, d])), [drivers]);

  const handleCheckQuote = () => {
    const job: JobRequest = {
      id: `ORD-${Date.now().toString().slice(-4)}`,
      title: `${pickupId} → ${dropoffId}`,
      pickupId,
      dropoffId,
      cargoKg,
      speedKmh: 45,
      tempC: 24,
      difficulty,
    };
    setDecision(assignJob(job, vehicles, drivers, adj, pods));
  };

  const handleBookOrder = () => {
    if (!decision?.accepted || !decision.driverId) return;
    const driver = driverMap.get(decision.driverId);
    const fareInr = Math.round(120 + decision.totalDistanceKm * 18 + cargoKg * 0.5);
    const etaMin = Math.max(12, Math.round((decision.totalDistanceKm / 40) * 60));

    setActiveOrder({
      id: decision.jobId,
      route: `${pickupId} → ${dropoffId}`,
      etaMin,
      fareInr,
      driverName: driver?.name ?? 'Assigned Driver',
      otp: '4829',
      confirmed: false,
      rating: 5,
      decision,
    });
    setActiveTab('active');
  };

  const handleVerifyOtp = () => {
    if (!activeOrder) return;
    if (otpInput.trim() === activeOrder.otp) {
      setActiveOrder({ ...activeOrder, confirmed: true });
      setOtpMessage('Delivery confirmed via OTP.');
    } else {
      setOtpMessage('Invalid OTP. Use demo OTP: 4829.');
    }
  };

  return (
    <DashboardLayout
      roleLabel="Customer Portal"
      navItems={CUSTOMER_NAV}
      activeTab={activeTab}
      onTabChange={setActiveTab}
    >
      {activeTab === 'overview' && (
        <div className="space-y-6">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-1">
              <div className="text-xs text-[#737373]">Active Deliveries</div>
              <div className="text-2xl font-bold">{activeOrder && !activeOrder.confirmed ? 1 : 0}</div>
              <div className="text-xs text-[#737373]">Live EV tracking enabled</div>
            </div>
            <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-1">
              <div className="text-xs text-[#737373]">Completed Orders</div>
              <div className="text-2xl font-bold text-emerald-700">
                {activeOrder?.confirmed ? 13 : 12}
              </div>
              <div className="text-xs text-[#737373]">100% battery-verified</div>
            </div>
            <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-1">
              <div className="text-xs text-[#737373]">Service Coverage</div>
              <div className="text-2xl font-bold">50</div>
              <div className="text-xs text-[#737373]">Hyderabad checkpoints</div>
            </div>
          </div>

          <div className="rounded-xl border border-[#E5E5E5] bg-white p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
            <div>
              <h2 className="text-base font-semibold">Need to ship a parcel across Hyderabad?</h2>
              <p className="text-sm text-[#737373] mt-1">
                Every booking checks real-world EV battery range and 15% reserve before dispatch.
              </p>
            </div>
            <button
              type="button"
              onClick={() => setActiveTab('create')}
              className="px-4 py-2.5 rounded-lg bg-[#111111] text-white text-sm font-medium hover:bg-neutral-800 transition shrink-0"
            >
              Create New Job
            </button>
          </div>
        </div>
      )}

      {activeTab === 'create' && (
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6">
          <div className="rounded-xl border border-[#E5E5E5] bg-white p-6 space-y-4 text-sm">
            <h2 className="text-base font-semibold">Create New Delivery Job</h2>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1">
                <span className="text-xs text-[#737373]">Pickup Checkpoint</span>
                <select
                  value={pickupId}
                  onChange={(e) => setPickupId(e.target.value)}
                  className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-sm"
                >
                  {checkpoints.map((cp) => (
                    <option key={cp.id} value={cp.id}>
                      {cp.id} · {cp.name}
                    </option>
                  ))}
                </select>
              </label>

              <label className="space-y-1">
                <span className="text-xs text-[#737373]">Dropoff Checkpoint</span>
                <select
                  value={dropoffId}
                  onChange={(e) => setDropoffId(e.target.value)}
                  className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-sm"
                >
                  {checkpoints.map((cp) => (
                    <option key={cp.id} value={cp.id}>
                      {cp.id} · {cp.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <label className="space-y-1">
                <span className="text-xs text-[#737373]">Cargo Weight (kg)</span>
                <input
                  type="number"
                  min={1}
                  max={550}
                  value={cargoKg}
                  onChange={(e) => setCargoKg(Number(e.target.value))}
                  className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-sm"
                />
              </label>

              <label className="space-y-1">
                <span className="text-xs text-[#737373]">Delivery Tier</span>
                <select
                  value={difficulty}
                  onChange={(e) => setDifficulty(e.target.value as JobDifficulty)}
                  className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3 py-2 text-sm"
                >
                  <option value="easy">Standard</option>
                  <option value="medium">Express</option>
                  <option value="hard">Priority Fragile</option>
                  <option value="critical">Critical Cold-Chain</option>
                </select>
              </label>
            </div>

            <button
              type="button"
              onClick={handleCheckQuote}
              className="w-full py-2.5 rounded-lg bg-[#111111] hover:bg-neutral-800 text-white text-sm font-medium transition"
            >
              Check EV Availability & Fare
            </button>
          </div>

          <div className="rounded-xl border border-[#E5E5E5] bg-white p-6 space-y-4">
            <h2 className="text-base font-semibold">Dispatch Quote</h2>
            {!decision ? (
              <p className="text-sm text-[#737373]">
                Configure your pickup, dropoff, and parcel weight to see estimated arrival and fare.
              </p>
            ) : decision.accepted ? (
              <div className="space-y-4">
                <div className="rounded-lg border border-emerald-200 bg-emerald-50 p-4 space-y-1">
                  <div className="text-sm font-semibold text-emerald-800 flex items-center gap-1.5">
                    <CheckCircle2 className="h-4 w-4" /> EV Verified for Safe Completion
                  </div>
                  <div className="text-xs text-emerald-700">
                    Distance: {decision.totalDistanceKm.toFixed(1)} km · Est. Arrival:{' '}
                    {Math.max(12, Math.round((decision.totalDistanceKm / 40) * 60))} mins
                  </div>
                </div>
                <div className="flex justify-between text-sm py-2 border-b border-[#E5E5E5]">
                  <span className="text-[#737373]">Estimated Fare</span>
                  <span className="font-semibold">
                    ₹{Math.round(120 + decision.totalDistanceKm * 18 + cargoKg * 0.5)}
                  </span>
                </div>
                <button
                  type="button"
                  onClick={handleBookOrder}
                  className="w-full py-2.5 rounded-lg bg-[#111111] hover:bg-neutral-800 text-white text-sm font-medium transition"
                >
                  Confirm Booking
                </button>
              </div>
            ) : (
              <div className="rounded-lg border border-red-200 bg-red-50 p-4 text-xs text-red-700">
                {decision.reason}
              </div>
            )}
          </div>
        </div>
      )}

      {activeTab === 'active' && (
        <div className="space-y-6">
          {!activeOrder ? (
            <div className="rounded-xl border border-[#E5E5E5] bg-white p-8 text-center text-sm text-[#737373]">
              No active deliveries. Go to <strong>Create New Job</strong> to book an EV delivery.
            </div>
          ) : (
            <div className="grid grid-cols-1 lg:grid-cols-3 gap-6">
              <div className="lg:col-span-2 rounded-xl border border-[#E5E5E5] bg-white overflow-hidden">
                <div className="px-5 py-3.5 border-b border-[#E5E5E5] flex items-center justify-between">
                  <span className="text-sm font-semibold">Live Driver Tracking</span>
                  <span className="text-xs text-[#737373] flex items-center gap-1">
                    <Clock className="h-3.5 w-3.5" /> ETA {activeOrder.etaMin} mins
                  </span>
                </div>
                <div className="h-80">
                  <FleetMap
                    checkpoints={checkpoints}
                    pods={pods}
                    vehicles={vehicles.filter((v) => v.id === activeOrder.decision.vehicleId)}
                    drivers={drivers}
                    routeGraph={routeGraph}
                    activeLegs={activeOrder.decision.legs}
                  />
                </div>
              </div>

              <div className="rounded-xl border border-[#E5E5E5] bg-white p-5 space-y-4 text-xs">
                <h2 className="text-sm font-semibold">Delivery Details</h2>
                <div className="space-y-2">
                  <div className="flex justify-between py-1.5 border-b border-[#E5E5E5]">
                    <span className="text-[#737373]">Order ID</span>
                    <span className="font-medium">{activeOrder.id}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-[#E5E5E5]">
                    <span className="text-[#737373]">Route</span>
                    <span className="font-medium">{activeOrder.route}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-[#E5E5E5]">
                    <span className="text-[#737373]">Driver</span>
                    <span className="font-medium">{activeOrder.driverName}</span>
                  </div>
                  <div className="flex justify-between py-1.5 border-b border-[#E5E5E5]">
                    <span className="text-[#737373]">Fare</span>
                    <span className="font-semibold">₹{activeOrder.fareInr}</span>
                  </div>
                </div>

                {!activeOrder.confirmed ? (
                  <div className="pt-2 space-y-2">
                    <div className="font-medium flex items-center gap-1">
                      <KeyRound className="h-3.5 w-3.5" /> Delivery OTP Confirmation (Demo: 4829)
                    </div>
                    <div className="flex gap-2">
                      <input
                        type="text"
                        value={otpInput}
                        onChange={(e) => setOtpInput(e.target.value)}
                        placeholder="Enter 4-digit OTP"
                        className="flex-1 rounded-lg border border-[#E5E5E5] px-2.5 py-1.5 text-xs"
                      />
                      <button
                        type="button"
                        onClick={handleVerifyOtp}
                        className="px-3 py-1.5 rounded-lg bg-[#111111] text-white font-medium"
                      >
                        Verify
                      </button>
                    </div>
                    {otpMessage && <div className="text-[#737373]">{otpMessage}</div>}
                  </div>
                ) : (
                  <div className="pt-2 space-y-2">
                    <div className="text-emerald-700 font-semibold flex items-center gap-1">
                      <CheckCircle2 className="h-4 w-4" /> Delivered & Confirmed
                    </div>
                    <div className="flex items-center gap-1">
                      <span className="text-[#737373]">Rate Trip:</span>
                      {[1, 2, 3, 4, 5].map((star) => (
                        <button
                          key={star}
                          type="button"
                          onClick={() => setActiveOrder({ ...activeOrder, rating: star })}
                          className={star <= activeOrder.rating ? 'text-[#111111]' : 'text-[#E5E5E5]'}
                        >
                          <Star className="h-4 w-4 fill-current" />
                        </button>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            </div>
          )}
        </div>
      )}

      {activeTab === 'history' && (
        <div className="rounded-xl border border-[#E5E5E5] bg-white overflow-hidden">
          <table className="w-full text-left text-xs">
            <thead className="bg-[#F5F5F5] text-[#737373] border-b border-[#E5E5E5]">
              <tr>
                <th className="py-3 px-4 font-medium">Order ID</th>
                <th className="py-3 px-4 font-medium">Route</th>
                <th className="py-3 px-4 font-medium">Fare</th>
                <th className="py-3 px-4 font-medium">Status</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5E5E5]">
              <tr>
                <td className="py-3 px-4 font-medium">ORD-7712</td>
                <td className="py-3 px-4">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> CP-01 → CP-04
                  </span>
                </td>
                <td className="py-3 px-4">₹245</td>
                <td className="py-3 px-4 text-emerald-700 font-medium">Delivered</td>
              </tr>
              <tr>
                <td className="py-3 px-4 font-medium">ORD-7690</td>
                <td className="py-3 px-4">
                  <span className="inline-flex items-center gap-1">
                    <MapPin className="h-3 w-3" /> CP-06 → CP-28
                  </span>
                </td>
                <td className="py-3 px-4">₹310</td>
                <td className="py-3 px-4 text-emerald-700 font-medium">Delivered</td>
              </tr>
            </tbody>
          </table>
        </div>
      )}

      {activeTab === 'profile' && (
        <div className="rounded-xl border border-[#E5E5E5] bg-white p-6 space-y-3 max-w-lg text-sm">
          <h2 className="text-base font-semibold">Customer Profile</h2>
          <div className="flex justify-between py-2 border-b border-[#E5E5E5]">
            <span className="text-[#737373]">Name</span>
            <span className="font-medium">{user?.name}</span>
          </div>
          <div className="flex justify-between py-2 border-b border-[#E5E5E5]">
            <span className="text-[#737373]">Email</span>
            <span className="font-medium">{user?.email}</span>
          </div>
          <div className="flex justify-between py-2">
            <span className="text-[#737373]">Account Type</span>
            <span className="font-medium">Demo Shipper</span>
          </div>
        </div>
      )}
    </DashboardLayout>
  );
}
