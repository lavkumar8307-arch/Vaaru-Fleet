import { ArrowRight, BatteryCharging, Package, Shield, UserCheck, Zap } from 'lucide-react';

export type UserRole = 'customer' | 'driver' | 'admin';

interface LoginScreenProps {
  onLogin: (role: UserRole) => void;
}

const ROLES: Array<{
  role: UserRole;
  title: string;
  subtitle: string;
  demoAccount: string;
  description: string;
  accent: string;
  icon: typeof Package;
}> = [
  {
    role: 'customer',
    title: 'Customer',
    subtitle: 'Book & Track EV Deliveries',
    demoAccount: 'Rahul Mehta (Demo Shipper)',
    description:
      'Request deliveries across 50 Hyderabad checkpoints, get battery-verified quotes, and track live EV shipments.',
    accent: 'border-emerald-500/40 hover:border-emerald-400 bg-emerald-500/5',
    icon: Package,
  },
  {
    role: 'driver',
    title: 'Driver',
    subtitle: 'Route, Range & Reserve Companion',
    demoAccount: '20 Demo Drivers (Beginner → Grandmaster)',
    description:
      'View your 50/50 driver score, assigned EV battery & SoH, 15% reserve protection, and turn-by-turn pod/delivery legs.',
    accent: 'border-sky-500/40 hover:border-sky-400 bg-sky-500/5',
    icon: UserCheck,
  },
  {
    role: 'admin',
    title: 'Administrator',
    subtitle: 'Fleet Dispatch & Planner Benchmark',
    demoAccount: 'Ops Console (Teammate Module)',
    description:
      'Evaluate jobs with visible rejection reasons, monitor all 10 EVs & 4 charging pods, and compare against rated-range.',
    accent: 'border-amber-500/40 hover:border-amber-400 bg-amber-500/5',
    icon: Shield,
  },
];

export function LoginScreen({ onLogin }: LoginScreenProps) {
  return (
    <div className="min-h-screen w-screen bg-slate-950 text-slate-100 flex flex-col justify-between p-6">
      {/* Top Header */}
      <header className="max-w-5xl w-full mx-auto flex items-center justify-between">
        <div className="flex items-center gap-3">
          <div className="h-9 w-9 rounded-xl bg-emerald-500/15 border border-emerald-500/30 flex items-center justify-center text-emerald-400">
            <Zap className="h-5 w-5" />
          </div>
          <div>
            <div className="flex items-center gap-2">
              <span className="text-lg font-semibold tracking-tight">Vaaru Fleet</span>
              <span className="text-[11px] font-medium px-2 py-0.5 rounded-full bg-amber-500/15 text-amber-300 border border-amber-500/30">
                Synthetic data
              </span>
            </div>
            <p className="text-xs text-slate-400">Battery-Aware EV Dispatch · Hyderabad</p>
          </div>
        </div>

        <div className="hidden sm:flex items-center gap-2 text-xs text-slate-400">
          <BatteryCharging className="h-4 w-4 text-emerald-400" />
          <span>15% Reserve · OSRM + Dijkstra</span>
        </div>
      </header>

      {/* Main Hero & Role Cards */}
      <main className="max-w-5xl w-full mx-auto my-10 space-y-8">
        <div className="max-w-2xl space-y-3">
          <h1 className="text-3xl sm:text-4xl font-bold tracking-tight text-slate-50">
            Assign EV jobs only when the battery can finish safely.
          </h1>
          <p className="text-sm sm:text-base text-slate-400 leading-relaxed">
            Choose a demo account below to enter Vaaru Fleet. Each role opens a tailored interface
            powered by real-time battery physics, temperature/load factors, and 4 Hyderabad charging pods.
          </p>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
          {ROLES.map(({ role, title, subtitle, demoAccount, description, accent, icon: Icon }) => (
            <button
              key={role}
              type="button"
              onClick={() => onLogin(role)}
              className={`text-left rounded-xl border p-5 transition flex flex-col justify-between gap-4 bg-slate-900/70 ${accent}`}
            >
              <div className="space-y-3">
                <div className="flex items-center justify-between">
                  <div className="h-10 w-10 rounded-lg bg-slate-950 border border-slate-800 flex items-center justify-center text-slate-100">
                    <Icon className="h-5 w-5" />
                  </div>
                  <span className="text-[11px] font-medium text-slate-400">{demoAccount}</span>
                </div>

                <div>
                  <h2 className="text-lg font-semibold text-slate-100">{title}</h2>
                  <div className="text-xs font-medium text-slate-400">{subtitle}</div>
                </div>

                <p className="text-xs text-slate-300 leading-relaxed">{description}</p>
              </div>

              <div className="pt-2 border-t border-slate-800/80 flex items-center justify-between text-xs font-semibold text-slate-100">
                <span>Sign in as {title}</span>
                <ArrowRight className="h-4 w-4" />
              </div>
            </button>
          ))}
        </div>
      </main>

      {/* Footer */}
      <footer className="max-w-5xl w-full mx-auto text-xs text-slate-500 flex items-center justify-between">
        <span>50 Hyderabad Checkpoints · 10 EVs · 20 Drivers · 4 Charging Pods</span>
        <span>Local JSON + OSRM Road Graph</span>
      </footer>
    </div>
  );
}
