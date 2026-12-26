import { Navigate } from 'react-router-dom';
import type { ReactNode } from 'react';
import { getDashboardPath, useAuth, type AuthRole } from '../../context/AuthContext';

interface ProtectedRouteProps {
  allowedRole: AuthRole;
  children: ReactNode;
}

export function ProtectedRoute({ allowedRole, children }: ProtectedRouteProps) {
  const { user } = useAuth();

  if (!user) {
    return <Navigate to="/login" replace />;
  }

  if (user.role !== allowedRole) {
    return <Navigate to={getDashboardPath(user.role)} replace />;
  }

  return <>{children}</>;
}
