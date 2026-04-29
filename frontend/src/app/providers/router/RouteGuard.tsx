import { Navigate, Outlet, useLocation } from 'react-router-dom';
import { useAppSelector } from '@/app/providers/store/hooks';
import { getRoleDestination } from '@/app/providers/router/roleDestinations';
import { selectSessionRole, selectSessionStatus } from '@/entities/session/model/session.selectors';
import type { AppRole } from '@/entities/session/model/session.types';

interface RouteGuardProps {
  allowedRoles?: AppRole[];
}

export const RouteGuard = ({ allowedRoles }: RouteGuardProps) => {
  const sessionStatus = useAppSelector(selectSessionStatus);
  const role = useAppSelector(selectSessionRole);
  const location = useLocation();

  if (sessionStatus === 'loading') {
    return null;
  }

  if (sessionStatus === 'anonymous') {
    return <Navigate to='/login' replace state={{ from: location.pathname }} />;
  }

  if (allowedRoles && (!role || !allowedRoles.includes(role))) {
    return <Navigate to={getRoleDestination(role)} replace />;
  }

  return <Outlet />;
};
