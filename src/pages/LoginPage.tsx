import { useState, type FormEvent } from 'react';
import { Link, useNavigate, useSearchParams } from 'react-router-dom';
import { ArrowLeft, Zap } from 'lucide-react';
import { getDashboardPath, useAuth, type AuthRole } from '../context/AuthContext';

const DEMO_CARDS: Array<{ role: AuthRole; label: string; email: string }> = [
  { role: 'driver', label: 'Driver', email: 'driver@vaarufleet.com' },
  { role: 'customer', label: 'Customer', email: 'customer@vaarufleet.com' },
  { role: 'admin', label: 'Administrator', email: 'admin@vaarufleet.com' },
];

export function LoginPage() {
  const { login } = useAuth();
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const roleParam = searchParams.get('role') as AuthRole | null;
  const matchedDemo = DEMO_CARDS.find((c) => c.role === roleParam);

  const [email, setEmail] = useState(matchedDemo?.email ?? '');
  const [password, setPassword] = useState(matchedDemo ? 'Demo123!' : '');
  const [error, setError] = useState<string | null>(null);
  const [forgotNotice, setForgotNotice] = useState(false);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = login(email, password);
    if (!res.ok || !res.role) {
      setError(res.error ?? 'Authentication failed.');
      return;
    }
    navigate(getDashboardPath(res.role), { replace: true });
  };

  const fillDemo = (demoEmail: string) => {
    setEmail(demoEmail);
    setPassword('Demo123!');
    setError(null);
  };

  return (
    <div className="min-h-screen bg-[#F5F5F5] text-[#111111] flex flex-col justify-between p-6">
      <div className="max-w-md w-full mx-auto">
        <Link
          to="/"
          className="inline-flex items-center gap-1.5 text-sm text-[#737373] hover:text-[#111111] transition"
        >
          <ArrowLeft className="h-4 w-4" /> Back to Vaaru Fleet
        </Link>
      </div>

      <div className="max-w-md w-full mx-auto bg-white border border-[#E5E5E5] rounded-2xl p-8 shadow-sm space-y-6 my-8">
        <div className="space-y-2">
          <div className="flex items-center gap-2.5">
            <div className="h-9 w-9 rounded-lg bg-[#111111] text-white flex items-center justify-center">
              <Zap className="h-4 w-4" />
            </div>
            <span className="text-lg font-semibold tracking-tight">Vaaru Fleet</span>
          </div>
          <h1 className="text-2xl font-semibold tracking-tight pt-1">Sign in to your account</h1>
          <p className="text-sm text-[#737373]">
            Access your role-specific EV dispatch or delivery dashboard.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1.5 text-sm">
            <span className="font-medium text-[#111111]">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="name@vaarufleet.com"
              className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111] transition"
            />
          </label>

          <label className="block space-y-1.5 text-sm">
            <div className="flex items-center justify-between">
              <span className="font-medium text-[#111111]">Password</span>
              <button
                type="button"
                onClick={() => setForgotNotice((prev) => !prev)}
                className="text-xs text-[#737373] hover:text-[#111111] underline"
              >
                Forgot password?
              </button>
            </div>
            <input
              type="password"
              required
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="••••••••"
              className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111] transition"
            />
          </label>

          {forgotNotice && (
            <div className="rounded-lg bg-[#F5F5F5] border border-[#E5E5E5] p-3 text-xs text-[#737373]">
              Prototype demo password for all accounts is{' '}
              <strong className="text-[#111111]">Demo123!</strong>
            </div>
          )}

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#111111] hover:bg-neutral-800 text-white text-sm font-medium transition"
          >
            Login
          </button>
        </form>

        {/* Quick Demo Fill */}
        <div className="pt-4 border-t border-[#E5E5E5] space-y-2.5">
          <div className="text-xs font-medium text-[#737373]">
            Quick Demo Accounts (password: <span className="text-[#111111]">Demo123!</span>)
          </div>
          <div className="grid grid-cols-3 gap-2">
            {DEMO_CARDS.map((card) => (
              <button
                key={card.role}
                type="button"
                onClick={() => fillDemo(card.email)}
                className="px-2.5 py-2 rounded-lg border border-[#E5E5E5] bg-[#F5F5F5] hover:bg-[#111111] hover:text-white text-xs font-medium transition text-center"
              >
                {card.label}
              </button>
            ))}
          </div>
        </div>

        <p className="text-center text-sm text-[#737373]">
          Don&apos;t have an account?{' '}
          <Link to="/signup" className="text-[#111111] font-medium underline">
            Sign up
          </Link>
        </p>
      </div>

      <div className="text-center text-xs text-[#737373]">
        Synthetic prototype data · Vaaru Fleet
      </div>
    </div>
  );
}
