import { useState, type FormEvent } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Zap } from 'lucide-react';
import { getDashboardPath, useAuth, type AuthRole } from '../context/AuthContext';

export function SignupPage() {
  const { signup } = useAuth();
  const navigate = useNavigate();

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [password, setPassword] = useState('');
  const [role, setRole] = useState<AuthRole>('customer');
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    setError(null);
    const res = signup(name, email, password, role);
    if (!res.ok || !res.role) {
      setError(res.error ?? 'Could not create account.');
      return;
    }
    navigate(getDashboardPath(res.role), { replace: true });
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
          <h1 className="text-2xl font-semibold tracking-tight pt-1">Create your account</h1>
          <p className="text-sm text-[#737373]">
            Select your role to start using the Vaaru Fleet prototype.
          </p>
        </div>

        <form onSubmit={handleSubmit} className="space-y-4">
          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">Full Name</span>
            <input
              type="text"
              required
              value={name}
              onChange={(e) => setName(e.target.value)}
              placeholder="Ananya Sharma"
              className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111] transition"
            />
          </label>

          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">Email</span>
            <input
              type="email"
              required
              value={email}
              onChange={(e) => setEmail(e.target.value)}
              placeholder="you@company.com"
              className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111] transition"
            />
          </label>

          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">Password</span>
            <input
              type="password"
              required
              minLength={6}
              value={password}
              onChange={(e) => setPassword(e.target.value)}
              placeholder="Minimum 6 characters"
              className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111] transition"
            />
          </label>

          <label className="block space-y-1.5 text-sm">
            <span className="font-medium">Role</span>
            <select
              value={role}
              onChange={(e) => setRole(e.target.value as AuthRole)}
              className="w-full rounded-lg border border-[#E5E5E5] bg-white px-3.5 py-2.5 text-sm focus:outline-none focus:border-[#111111] transition"
            >
              <option value="customer">Customer</option>
              <option value="driver">Driver</option>
              <option value="admin">Administrator</option>
            </select>
          </label>

          {error && (
            <div className="rounded-lg bg-red-50 border border-red-200 p-3 text-xs text-red-700">
              {error}
            </div>
          )}

          <button
            type="submit"
            className="w-full py-2.5 rounded-lg bg-[#111111] hover:bg-neutral-800 text-white text-sm font-medium transition"
          >
            Create Account
          </button>
        </form>

        <p className="text-center text-sm text-[#737373]">
          Already have an account?{' '}
          <Link to="/login" className="text-[#111111] font-medium underline">
            Sign in
          </Link>
        </p>
      </div>

      <div className="text-center text-xs text-[#737373]">
        Synthetic prototype data · Vaaru Fleet
      </div>
    </div>
  );
}
