export type ProfileMode = 'cabinet' | 'public' | 'producer';

const PROFILE_MODES = new Set<ProfileMode>(['cabinet', 'public', 'producer']);

export const resolveProfileMode = (value: string | null | undefined): ProfileMode => {
  if (value && PROFILE_MODES.has(value as ProfileMode)) {
    return value as ProfileMode;
  }

  return 'cabinet';
};

export const resolveProfileRouteMode = (
  routeMode: string | null | undefined,
  queryMode: string | null,
): ProfileMode => {
  if (routeMode === 'public' || routeMode === 'producer') {
    return routeMode;
  }

  return resolveProfileMode(queryMode);
};

export const resolveProfileIdentity = (
  routeIdentity: string | null | undefined,
  queryIdentity: string | null,
) => {
  const preferred = routeIdentity ?? queryIdentity ?? '';
  return decodeURIComponent(preferred).trim();
};

export const buildProfileRoute = (mode: ProfileMode, identity?: string) => {
  if (mode === 'cabinet') {
    return '/profile';
  }

  const normalizedIdentity = identity?.trim();
  if (!normalizedIdentity) {
    return `/profile/${mode}`;
  }

  return `/profile/${mode}/${encodeURIComponent(normalizedIdentity)}`;
};

export const profileModeTitle: Record<ProfileMode, string> = {
  cabinet: 'Мой кабинет',
  public: 'Публичный профиль',
  producer: 'Профиль продюсера',
};

