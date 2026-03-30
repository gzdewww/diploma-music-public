import { Navigate } from 'react-router-dom';
import { useAppSelector } from '@/app/providers/store/hooks';
import { getRoleDestination } from '@/app/providers/router/roleDestinations';
import { selectSessionRole } from '@/entities/session/model/session.selectors';

export const RoleLandingRedirect = () => {
  const role = useAppSelector(selectSessionRole);
  return <Navigate to={getRoleDestination(role)} replace />;
};
