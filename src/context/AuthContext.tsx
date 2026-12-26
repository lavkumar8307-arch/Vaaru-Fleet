import { createContext, useContext, useState, type ReactNode } from 'react';

export type AuthRole = 'driver' | 'customer' | 'admin';

export interface AuthUser {
  email: string;
  name: string;
  role: AuthRole;
  driverId?: string;
}

interface StoredAccount extends AuthUser {
  password: string;
}

const DEMO_ACCOUNTS: StoredAccount[] = [
  {
    email: 'driver@vaarufleet.com',
    password: 'Demo123!',
    name: 'Aarav Reddy',
    role: 'driver',
    driverId: 'DRV-01',
  },
  {
    email: 'customer@vaarufleet.com',
    password: 'Demo123!',
    name: 'Rahul Mehta',
    role: 'customer',
  },
  {
    email: 'admin@vaarufleet.com',
    password: 'Demo123!',
    name: 'Priya Nair',
    role: 'admin',
  },
];

const SESSION_KEY = 'vaaru_fleet_auth_user';

interface AuthContextValue {
  user: AuthUser | null;
  login: (email: string, password: string) => { ok: boolean; error?: string; role?: AuthRole };
  signup: (
    name: string,
    email: string,
    password: string,
    role: AuthRole,
  ) => { ok: boolean; error?: string; role?: AuthRole };
  logout: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function getDashboardPath(role: AuthRole): string {
  if (role === 'driver') return '/driver';
  if (role === 'customer') return '/customer';
  return '/admin';
}

export function AuthProvider({ children }: { children: ReactNode }) {
  const [accounts, setAccounts] = useState<StoredAccount[]>(DEMO_ACCOUNTS);
  const [user, setUser] = useState<AuthUser | null>(() => {
    try {
      const raw = sessionStorage.getItem(SESSION_KEY);
      return raw ? (JSON.parse(raw) as AuthUser) : null;
    } catch {
      return null;
    }
  });

  const login = (email: string, password: string) => {
    const normalized = email.trim().toLowerCase();
    const match = accounts.find(
      (acc) => acc.email.toLowerCase() === normalized && acc.password === password,
    );
    if (!match) {
      return { ok: false, error: 'Invalid email or password. Use Demo123! for demo accounts.' };
    }
    const sessionUser: AuthUser = {
      email: match.email,
      name: match.name,
      role: match.role,
      driverId: match.driverId,
    };
    setUser(sessionUser);
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
    return { ok: true, role: match.role };
  };

  const signup = (name: string, email: string, password: string, role: AuthRole) => {
    const normalized = email.trim().toLowerCase();
    if (!name.trim() || !normalized || password.length < 6) {
      return { ok: false, error: 'Please provide a name, valid email, and password (min 6 chars).' };
    }
    if (accounts.some((acc) => acc.email.toLowerCase() === normalized)) {
      return { ok: false, error: 'An account with this email already exists.' };
    }
    const newAccount: StoredAccount = {
      email: normalized,
      password,
      name: name.trim(),
      role,
      driverId: role === 'driver' ? 'DRV-01' : undefined,
    };
    setAccounts((prev) => [...prev, newAccount]);
    const sessionUser: AuthUser = {
      email: newAccount.email,
      name: newAccount.name,
      role: newAccount.role,
      driverId: newAccount.driverId,
    };
    setUser(sessionUser);
    sessionStorage.setItem(SESSION_KEY, JSON.stringify(sessionUser));
    return { ok: true, role };
  };

  const logout = () => {
    setUser(null);
    sessionStorage.removeItem(SESSION_KEY);
  };

  return (
    <AuthContext.Provider value={{ user, login, signup, logout }}>
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
