import { useEffect, useState } from 'react';
import {
  Activity,
  BatteryCharging,
  CheckCircle2,
  Package,
  Route,
  UserCheck,
} from 'lucide-react';

const STEPS = [
  {
    step: '01',
    title: 'Customer creates a job',
    detail: 'Select pickup, dropoff, parcel weight, and delivery priority.',
    icon: Package,
    previewTitle: 'Job Request Created',
    previewRows: [
      { label: 'Route', value: 'CP-01 Hitech City → CP-50 Shamshabad' },
      { label: 'Cargo', value: '150 kg · Hard Priority' },
      { label: 'Conditions', value: '18°C · 50 km/h target' },
    ],
    badge: 'Step 01 · Input Validated',
  },
  {
    step: '02',
    title: 'System estimates required battery',
    detail: 'Applies temperature, cargo load, speed, and SoH factors.',
    icon: BatteryCharging,
    previewTitle: 'Physics Consumption Model',
    previewRows: [
      { label: 'tempFactor (18°C)', value: '1.030×' },
      { label: 'loadFactor (150 kg)', value: '1.300×' },
      { label: 'speedFactor (50 km/h)', value: '1.100×' },
    ],
    badge: 'Step 02 · Real-World Energy/km',
  },
  {
    step: '03',
    title: 'Route and charging stops are calculated',
    detail: 'Dijkstra finds the shortest OSRM path and checks 15% reserve.',
    icon: Route,
    previewTitle: 'OSRM + Dijkstra Verification',
    previewRows: [
      { label: 'Shortest Road Path', value: '31.4 km (8 nodes)' },
      { label: 'Arrival SoC', value: '64.2% (≥ 15% reserve)' },
      { label: 'Nearest Pod From Dropoff', value: 'POD-1 · 4.1 km' },
    ],
    badge: 'Step 03 · 15% Reserve Intact',
  },
  {
    step: '04',
    title: 'Suitable vehicle and driver are assigned',
    detail: 'Matches EV capacity and driver level with transparent reasoning.',
    icon: UserCheck,
    previewTitle: 'Matched Vehicle & Driver',
    previewRows: [
      { label: 'Vehicle', value: 'Vaaru-06 (EV610 Long · 72 kWh)' },
      { label: 'Driver', value: 'Aarav Reddy (Grandmaster)' },
      { label: '50/50 Score', value: '93.0 / 100' },
    ],
    badge: 'Step 04 · Assignment Locked',
  },
  {
    step: '05',
    title: 'Trip is monitored until completion',
    detail: 'Live telemetry updates SoC, pod charging, and delivery confirmation.',
    icon: Activity,
    previewTitle: 'Live Telemetry & Completion',
    previewRows: [
      { label: 'Live Progress', value: '100% · Delivered at CP-50' },
      { label: 'Final Battery SoC', value: '64.2% (Zero Stranding)' },
      { label: 'OTP Confirmation', value: 'Verified · 5★ Rating' },
    ],
    badge: 'Step 05 · Trip Completed',
  },
];

export function HowItWorksSection() {
  const [active, setActive] = useState(0);
  const [paused, setPaused] = useState(false);

  useEffect(() => {
    if (paused) return;
    const id = window.setInterval(() => {
      setActive((prev) => (prev + 1) % STEPS.length);
    }, 3600);
    return () => window.clearInterval(id);
  }, [paused]);

  const current = STEPS[active]!;
  const ActiveIcon = current.icon;

  return (
    <section id="how-it-works" className="border-b border-[#E5E5E5] bg-white">
      <div className="max-w-6xl mx-auto px-6 py-20 space-y-12">
        <div className="max-w-2xl space-y-2">
          <div className="text-xs font-mono uppercase tracking-widest text-[#737373]">
            Dispatch Pipeline
          </div>
          <h2 className="text-3xl font-bold tracking-tight text-[#111111]">How It Works</h2>
          <p className="text-sm sm:text-base text-[#737373]">
            A five-step dispatch pipeline from customer booking to verified completion.
          </p>
        </div>

        <div
          className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start"
          onMouseEnter={() => setPaused(true)}
          onMouseLeave={() => setPaused(false)}
        >
          {/* Left: Interactive 5-Step List */}
          <div className="lg:col-span-7 space-y-3">
            {STEPS.map((item, idx) => {
              const isActive = idx === active;
              const Icon = item.icon;
              return (
                <button
                  key={item.step}
                  type="button"
                  onClick={() => setActive(idx)}
                  className={`w-full text-left rounded-xl border p-4 transition-all flex items-start gap-4 ${
                    isActive
                      ? 'bg-[#111111] text-white border-[#111111] shadow-sm'
                      : 'bg-[#F5F5F5] text-[#111111] border-[#E5E5E5] hover:border-[#111111]'
                  }`}
                >
                  <div
                    className={`h-9 w-9 rounded-lg flex items-center justify-center shrink-0 border ${
                      isActive
                        ? 'bg-white text-[#111111] border-white'
                        : 'bg-white text-[#111111] border-[#E5E5E5]'
                    }`}
                  >
                    <Icon className="h-4 w-4" />
                  </div>

                  <div className="flex-1 min-w-0">
                    <div className="flex items-center justify-between gap-2">
                      <span
                        className={`text-[11px] font-mono font-semibold ${
                          isActive ? 'text-emerald-400' : 'text-[#737373]'
                        }`}
                      >
                        STEP {item.step}
                      </span>
                      {isActive && (
                        <span className="h-2 w-2 rounded-full bg-emerald-500" />
                      )}
                    </div>
                    <h3 className="text-sm font-semibold mt-0.5">{item.title}</h3>
                    <p
                      className={`text-xs mt-1 leading-relaxed ${
                        isActive ? 'text-neutral-300' : 'text-[#737373]'
                      }`}
                    >
                      {item.detail}
                    </p>
                  </div>
                </button>
              );
            })}
          </div>

          {/* Right: Live Step Preview Card */}
          <div className="lg:col-span-5 lg:sticky lg:top-24">
            <div className="rounded-2xl border border-[#E5E5E5] bg-[#F5F5F5] p-6 space-y-5">
              <div className="flex items-center justify-between border-b border-[#E5E5E5] pb-4">
                <div className="flex items-center gap-2.5">
                  <div className="h-9 w-9 rounded-lg bg-[#111111] text-white flex items-center justify-center">
                    <ActiveIcon className="h-4 w-4" />
                  </div>
                  <div>
                    <div className="text-[11px] font-mono text-[#737373]">
                      STEP {current.step} OF 05
                    </div>
                    <div className="text-sm font-semibold text-[#111111]">
                      {current.previewTitle}
                    </div>
                  </div>
                </div>
              </div>

              <div className="space-y-2.5">
                {current.previewRows.map((row) => (
                  <div
                    key={row.label}
                    className="rounded-xl bg-white border border-[#E5E5E5] px-4 py-3 flex items-center justify-between gap-3 text-xs"
                  >
                    <span className="text-[#737373]">{row.label}</span>
                    <span className="font-semibold text-[#111111] text-right">
                      {row.value}
                    </span>
                  </div>
                ))}
              </div>

              <div className="pt-2 flex items-center justify-between">
                <span className="inline-flex items-center gap-1.5 text-xs font-medium text-emerald-700">
                  <CheckCircle2 className="h-4 w-4" />
                  {current.badge}
                </span>

                <div className="flex items-center gap-1.5">
                  {STEPS.map((s, idx) => (
                    <button
                      key={s.step}
                      type="button"
                      aria-label={`Go to step ${s.step}`}
                      onClick={() => setActive(idx)}
                      className={`h-1.5 rounded-full transition-all ${
                        idx === active ? 'w-6 bg-[#111111]' : 'w-1.5 bg-[#D4D4D4]'
                      }`}
                    />
                  ))}
                </div>
              </div>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
