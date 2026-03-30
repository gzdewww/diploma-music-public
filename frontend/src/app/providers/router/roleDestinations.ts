import type { AppRole } from '@/entities/session/model/session.types';

export const getRoleDestination = (role?: AppRole) => {
  if (role === 'PRODUCER') {
    return '/studio';
  }

  if (role === 'ADMIN' || role === 'MODERATOR') {
    return '/moderation';
  }

  return '/home';
};
