import { useRef, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Activity,
  ArrowRight,
  ArrowUp,
  BatteryCharging,
  Cpu,
  Package,
  Route,
  Shield,
  UserCheck,
  Users,
  Zap,
} from 'lucide-react';
import FlexCarousel from '../components/ui/FlexCarousel';
import LiquidDrag from '../components/ui/LiquidDrag';
import { ParallaxHero } from '../components/landing/ParallaxHero';
import HowItWorks, { type Step } from '../components/ui/how-it-works';

const STATS = [
  { value: '10', label: 'Electric Vehicles' },
  { value: '20', label: 'Registered Drivers' },
  { value: '4', label: 'Charging Pods' },
  { value: '15%', label: 'Minimum Battery Reserve' },
];

const VAARU_WORKFLOW_STEPS: Step[] = [
  {
    title: 'Customer creates a job',
    description: 'Select pickup, dropoff, parcel weight, and delivery priority.',
    colors: { bg: 'bg-[#F5F5F5]', text: 'text-[#111111]', border: 'border-[#E5E5E5]' },
  },
  {
    title: 'System estimates required battery',
    description: 'Applies temperature, cargo load, speed, and SoH factors.',
    colors: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  },
  {
    title: 'Route & charging stops calculated',
    description: 'Dijkstra finds the shortest OSRM path and checks 15% reserve.',
    colors: { bg: 'bg-[#F5F5F5]', text: 'text-[#111111]', border: 'border-[#E5E5E5]' },
  },
  {
    title: 'Suitable vehicle & driver assigned',
    description: 'Matches EV capacity and driver level with transparent reasoning.',
    colors: { bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-200' },
  },
  {
    title: 'Trip monitored until completion',
    description: 'Live telemetry updates SoC, pod charging, and delivery confirmation.',
    colors: { bg: 'bg-[#F5F5F5]', text: 'text-[#111111]', border: 'border-[#E5E5E5]' },
  },
];

const FEATURES = [
  {
    icon: BatteryCharging,
    title: 'Intelligent Battery Prediction',
    description:
      'Models state-of-health, ambient temperature, cargo weight, and speed above 40 km/h before any vehicle leaves the depot.',
  },
  {
    icon: Cpu,
    title: 'Energy-Aware Job Allocation',
    description:
      'Assigns a job only when arrival SoC and nearest-pod reachability both clear the 15% reserve threshold—with explicit reasons.',
  },
  {
    icon: Route,
    title: 'Smart Route Optimization',
    description:
      'Runs Dijkstra shortest-path routing over OSRM road distances across 50 Hyderabad checkpoints.',
  },
  {
    icon: Zap,
    title: 'Charging Stop Planning',
    description:
      'Automatically inserts a fast-charging pod detour when direct range is insufficient, preventing stranded vehicles.',
  },
  {
    icon: Users,
    title: 'Driver Management',
    description:
      'Scores drivers 50% on customer rating and 50% on company record, matching harder jobs to Pro, Expert, and Grandmaster tiers.',
  },
  {
    icon: Activity,
    title: 'Real-Time Fleet Monitoring',
    description:
      'Tracks live vehicle SoC, charging status, pod utilization, and rated-range baseline comparisons in one interface.',
  },
];

const ROLES = [
  {
    icon: UserCheck,
    role: 'driver',
    title: 'Drivers',
    description: 'Manage jobs and journeys.',
  },
  {
    icon: Package,
    role: 'customer',
    title: 'Customers',
    description: 'Track deliveries.',
  },
  {
    icon: Shield,
    role: 'admin',
    title: 'Administrators',
    description: 'Manage the fleet.',
  },
] as const;

const LIQUID_ROLE_ITEMS = [
  {
    title: '',
    label: 'Drivers',
    image: '/images/drivers_4k.png',
    background: '#d8dcf2',
    color: '#171a2a',
    fullBleed: true,
    alt: 'Drivers — Manage jobs and journeys',
    role: 'driver',
  },
  {
    title: '',
    label: 'Customers',
    image: '/images/customers_4k.png',
    background: '#f2d6bb',
    color: '#301c15',
    fullBleed: true,
    alt: 'Customers — Track deliveries',
    role: 'customer',
  },
  {
    title: '',
    label: 'Administrators',
    image: '/images/administrators_4k.png',
    background: '#ece4d4',
    color: '#2a231c',
    fullBleed: true,
    alt: 'Administrators — Manage the fleet',
    role: 'admin',
  },
];

const FLEET_CAROUSEL_ITEMS = [
  {
    src: '/images/ev-charging-pod.jpg',
    alt: 'Electric two-wheeler charging at a green-ringed charging pod',
    title: '4 Charging Pods',
    subtitle: 'Gachibowli · Panjagutta · Secunderabad · LB Nagar',
  },
  {
    src: '/images/ev-hyderabad-fleet.jpg',
    alt: 'Electric parcel delivery fleet riding along urban corridor',
    title: 'Hyderabad EV Delivery Fleet',
    subtitle: 'EV220 Sprint · EV150 Drop',
  },
  {
    src: '/images/ev-van.jpg',
    alt: 'Electric delivery van operating on an urban road',
    title: 'Heavy & Long-Range EVs',
    subtitle: 'EV405 · EV610 Long',
  },
  {
    src: '/images/ev-route.jpg',
    alt: 'Dijkstra shortest path over OSRM road edges',
    title: 'OSRM + Dijkstra Routing',
    subtitle: '50 Hyderabad checkpoints',
  },
  {
    src: '/images/ev-reserve.jpg',
    alt: '15 percent minimum battery reserve protection',
    title: '15% Battery Reserve',
    subtitle: 'Zero stranded vehicles',
  },
  {
    src: '/images/ev-drivers.jpg',
    alt: '20 drivers ranked from Beginner to Grandmaster',
    title: 'Driver Tier Matching',
    subtitle: '50% Customer + 50% Company Score',
  },
];

export function LandingPage() {
  const navigate = useNavigate();
  const [liquidIndex, setLiquidIndex] = useState(0);
  const pointerDownPos = useRef<{ x: number; y: number } | null>(null);
  const activeLiquidRole = LIQUID_ROLE_ITEMS[liquidIndex] ?? LIQUID_ROLE_ITEMS[0]!;

  return (
    <div className="min-h-screen bg-white text-[#111111] flex flex-col">
      {/* Navbar */}
      <header className="sticky top-0 z-50 bg-white/95 backdrop-blur border-b border-[#E5E5E5]">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <a href="#home" className="flex items-center gap-2.5">
            <div className="h-8 w-8 rounded-lg bg-[#111111] text-white flex items-center justify-center">
              <Zap className="h-4 w-4" />
            </div>
            <span className="text-sm font-bold tracking-wider uppercase">VAARU FLEET</span>
          </a>

          <nav className="hidden md:flex items-center gap-7 text-sm text-[#737373]">
            <a href="#home" className="hover:text-[#111111] transition">
              Home
            </a>
            <a href="#how-it-works" className="hover:text-[#111111] transition">
              How It Works
            </a>
            <a href="#features" className="hover:text-[#111111] transition">
              Features
            </a>
            <Link to="/login" className="hover:text-[#111111] transition">
              Fleet Map
            </Link>
            <a href="#about" className="hover:text-[#111111] transition">
              About
            </a>
          </nav>

          <div className="flex items-center gap-3">
            <Link
              to="/login"
              className="px-4 py-2 rounded-lg text-sm font-medium text-[#111111] hover:bg-[#F5F5F5] transition"
            >
              Login
            </Link>
            <Link
              to="/signup"
              className="px-4 py-2 rounded-lg text-sm font-medium bg-[#111111] text-white hover:bg-neutral-800 transition"
            >
              Get Started
            </Link>
          </div>
        </div>
      </header>

      {/* 01. Home / Parallax Hero */}
      <ParallaxHero />

      {/* 02. Fleet at a Glance */}
      <section className="bg-[#F5F5F5] border-b border-[#E5E5E5]">
        <div className="max-w-6xl mx-auto px-6 py-14 space-y-6">
          <div className="text-center space-y-1">
            <h2 className="text-xl font-semibold tracking-tight">Fleet at a Glance</h2>
            <p className="text-xs text-[#737373]">
              Prototype demonstration values (synthetic data), not real operational statistics.
            </p>
          </div>
          <div className="grid grid-cols-2 lg:grid-cols-4 gap-4">
            {STATS.map((stat) => (
              <div
                key={stat.label}
                className="rounded-xl border border-[#E5E5E5] bg-white p-6 text-center space-y-1"
              >
                <div className="text-3xl font-bold tracking-tight text-[#111111]">
                  {stat.value}
                </div>
                <div className="text-sm text-[#737373]">{stat.label}</div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 03. How It Works */}
      <section id="how-it-works" className="border-b border-[#E5E5E5] bg-white">
        <div className="max-w-6xl mx-auto px-6 pt-20 space-y-2">
          <h2 className="text-3xl font-bold tracking-tight">How It Works</h2>
          <p className="text-sm sm:text-base text-[#737373]">
            A five-step dispatch pipeline from customer booking to verified completion.
          </p>
        </div>
        <HowItWorks features={VAARU_WORKFLOW_STEPS} />
      </section>

      {/* 04. Core Features */}
      <section id="features" className="bg-[#F5F5F5] border-b border-[#E5E5E5]">
        <div className="max-w-6xl mx-auto px-6 py-20 space-y-10">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-3xl font-bold tracking-tight">Core Features</h2>
            <p className="text-sm sm:text-base text-[#737373]">
              Rated range fails when temperature drops or cargo increases. Vaaru Fleet calculates
              exact energy demand before dispatching.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {FEATURES.map(({ icon: Icon, title, description }) => (
              <div
                key={title}
                className="rounded-xl border border-[#E5E5E5] bg-white p-6 space-y-3 hover:border-[#111111] transition"
              >
                <div className="h-10 w-10 rounded-lg bg-[#F5F5F5] border border-[#E5E5E5] flex items-center justify-center text-[#111111]">
                  <Icon className="h-5 w-5" />
                </div>
                <h3 className="text-base font-semibold">{title}</h3>
                <p className="text-sm text-[#737373] leading-relaxed">{description}</p>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* 06. Built for Everyone */}
      <section id="about" className="border-b border-[#E5E5E5]">
        <div className="max-w-6xl mx-auto px-6 py-20 space-y-10">
          <div className="max-w-2xl space-y-2">
            <h2 className="text-3xl font-bold tracking-tight">Built for Everyone</h2>
            <p className="text-sm sm:text-base text-[#737373]">
              One unified platform with dedicated experiences for customers, drivers, and fleet
              administrators.
            </p>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {ROLES.map(({ icon: Icon, role, title, description }) => (
              <div
                key={title}
                className="rounded-xl border border-[#E5E5E5] bg-white p-6 flex flex-col justify-between gap-5 hover:border-[#111111] transition"
              >
                <div className="space-y-3">
                  <div className="h-10 w-10 rounded-lg bg-[#111111] text-white flex items-center justify-center">
                    <Icon className="h-5 w-5" />
                  </div>
                  <h3 className="text-base font-semibold">{title}</h3>
                  <p className="text-sm text-[#737373] leading-relaxed">{description}</p>
                </div>
                <Link
                  to={`/login?role=${role}`}
                  className="inline-flex items-center justify-center gap-2 px-4 py-2 rounded-lg border border-[#E5E5E5] bg-[#F5F5F5] hover:bg-[#111111] hover:text-white text-xs font-medium transition"
                >
                  Login / Explore <ArrowRight className="h-3.5 w-3.5" />
                </Link>
              </div>
            ))}
          </div>

          {/* React Bits LiquidDrag Role Selector */}
          <div className="rounded-2xl border border-[#E5E5E5] overflow-hidden bg-[#111111]">
            <div
              style={{ height: '480px' }}
              onPointerDown={(e) => {
                pointerDownPos.current = { x: e.clientX, y: e.clientY };
              }}
              onPointerUp={(e) => {
                const target = e.target as HTMLElement;
                if (target.closest('button')) return;
                const start = pointerDownPos.current;
                pointerDownPos.current = null;
                if (!start) return;
                const dist = Math.hypot(e.clientX - start.x, e.clientY - start.y);
                if (dist < 6) {
                  navigate(`/login?role=${activeLiquidRole.role}`);
                }
              }}
            >
              <LiquidDrag
                items={LIQUID_ROLE_ITEMS}
                initialIndex={0}
                duration={0.85}
                dragSensitivity={1}
                distortion={1}
                dispersion={1}
                shine={1}
                titleSize={1}
                imageSize={1}
                rotateImages={false}
                fontFamily="Helvetica Neue, Arial, sans-serif"
                fontWeight={500}
                maxDpr={2}
                draggable
                keyboard
                showArrows
                loop
                onIndexChange={setLiquidIndex}
                ariaLabel="Role portal selector"
              />
            </div>
            <div className="px-6 py-4 bg-white border-t border-[#E5E5E5] flex items-center justify-between">
              <div className="text-xs text-[#737373]">
                Drag or use arrows to switch role, or click the slide to sign in as{' '}
                <strong className="text-[#111111]">{activeLiquidRole.label}</strong>.
              </div>
              <Link
                to={`/login?role=${activeLiquidRole.role}`}
                className="inline-flex items-center gap-2 px-4 py-2 rounded-lg bg-[#111111] text-white text-xs font-medium hover:bg-neutral-800 transition shrink-0"
              >
                Login as {activeLiquidRole.label} <ArrowRight className="h-3.5 w-3.5" />
              </Link>
            </div>
          </div>

          {/* React Bits FlexCarousel Showcase */}
          <div className="rounded-2xl border border-[#E5E5E5] bg-[#F5F5F5] overflow-hidden">
            <div style={{ width: '100%', height: '480px', position: 'relative' }}>
              <FlexCarousel
                items={FLEET_CAROUSEL_ITEMS}
                preset="liquid"
                intro="rise"
                cardHeight={0.55}
                gap={12}
                radius={10}
                squeeze={0.2}
                focusOnClick
                captions
              />
            </div>
          </div>
        </div>
      </section>

      {/* 07. CTA + Footer */}
      <section className="bg-[#F5F5F5] border-b border-[#E5E5E5]">
        <div className="max-w-6xl mx-auto px-6 py-16 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="max-w-xl space-y-2">
            <h2 className="text-2xl font-bold tracking-tight">Ready to Explore Vaaru Fleet?</h2>
            <p className="text-sm text-[#737373]">
              Sign in with our demo Driver, Customer, or Administrator accounts to access the live
              Hyderabad fleet map and battery-aware dispatch engine.
            </p>
          </div>
          <Link
            to="/login"
            className="inline-flex items-center gap-2 px-5 py-3 rounded-lg bg-[#111111] text-white text-sm font-medium hover:bg-neutral-800 transition shrink-0"
          >
            Open Demo Login <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>

      {/* 07. Reference-Style Editorial Footer */}
      <footer className="bg-[#F5F5F5] mt-auto border-t border-[#E5E5E5] overflow-hidden">
        <div className="max-w-7xl mx-auto px-6 pt-14 pb-8 space-y-12">
          {/* 6-Column Top Grid */}
          <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-6 gap-8 text-xs">
            <div className="col-span-2 sm:col-span-1 space-y-3">
              <div className="flex items-center gap-2 text-[#111111] font-bold tracking-wider uppercase text-sm">
                <Zap className="h-4 w-4 text-emerald-600" /> VAARU FLEET
              </div>
              <div className="inline-flex items-center gap-1.5 text-[11px] text-[#737373]">
                <span className="h-2 w-2 rounded-full bg-emerald-600" />
                Operational · Synthetic
              </div>
            </div>

            <ul className="space-y-2.5 text-[#111111]">
              <li>
                <a href="#home" className="hover:text-[#737373] transition">
                  Home
                </a>
              </li>
              <li>
                <a href="#how-it-works" className="hover:text-[#737373] transition">
                  How It Works
                </a>
              </li>
              <li>
                <a href="#features" className="hover:text-[#737373] transition">
                  Core Features
                </a>
              </li>
              <li>
                <a href="#about" className="hover:text-[#737373] transition">
                  About
                </a>
              </li>
            </ul>

            <ul className="space-y-2.5 text-[#111111]">
              <li>
                <Link to="/login" className="hover:text-[#737373] transition">
                  Drivers
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-[#737373] transition">
                  Customers
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-[#737373] transition">
                  Administrators
                </Link>
              </li>
              <li>
                <Link to="/login" className="hover:text-[#737373] transition">
                  Fleet Map
                </Link>
              </li>
            </ul>

            <ul className="space-y-2.5 text-[#111111]">
              <li>15% Min Reserve</li>
              <li>OSRM + Dijkstra</li>
              <li>4 Charging Pods</li>
              <li>Rated-Range Compare</li>
            </ul>

            <div className="space-y-2 text-[#111111]">
              <div className="font-semibold uppercase tracking-wide">
                VAARU FLEET PROTOTYPE
              </div>
              <p className="text-[11px] text-[#737373] leading-relaxed">
                Hyderabad EV Dispatch Simulation · 50 Checkpoints · 10 EVs · 20 Ranked Drivers
                (Synthetic Data)
              </p>
            </div>

            <div className="space-y-2 text-[#111111]">
              <div className="font-semibold">Get Started</div>
              <div className="space-y-1.5 text-[11px] text-[#737373]">
                <div>
                  <Link to="/login" className="hover:text-[#111111] transition">
                    Sign In
                  </Link>
                </div>
                <div>
                  <Link to="/signup" className="hover:text-[#111111] transition">
                    Create Account
                  </Link>
                </div>
                <div>Hyderabad, India</div>
              </div>
            </div>
          </div>

          {/* Divider + Copyright + Back to Top */}
          <div className="pt-6 border-t border-[#E5E5E5] flex flex-col sm:flex-row items-center justify-between gap-4 text-[11px] text-[#737373]">
            <span>&copy; {new Date().getFullYear()} Vaaru Fleet. Prototype Demonstration.</span>

            <div className="flex flex-wrap items-center gap-5 text-[#111111]">
              <a href="#home" className="hover:text-[#737373] transition">
                Overview
              </a>
              <a href="#features" className="hover:text-[#737373] transition">
                Battery Physics
              </a>
              <Link to="/login" className="hover:text-[#737373] transition">
                Demo Login
              </Link>
              <Link to="/signup" className="hover:text-[#737373] transition">
                Sign Up
              </Link>
            </div>

            <a
              href="#home"
              aria-label="Back to top"
              className="h-8 w-8 rounded-full border border-[#D4D4D4] flex items-center justify-center text-[#111111] hover:bg-[#111111] hover:text-white transition"
            >
              <ArrowUp className="h-3.5 w-3.5" />
            </a>
          </div>
        </div>

        {/* Oversized Grey Watermark Wordmark */}
        <div className="w-full overflow-hidden select-none pointer-events-none -mb-3 sm:-mb-5">
          <div className="text-center font-black lowercase tracking-tight text-[#E5E5E5] leading-[0.82] text-[clamp(3.6rem,15vw,13rem)] whitespace-nowrap">
            vaaru fleet
          </div>
        </div>
      </footer>
    </div>
  );
}
