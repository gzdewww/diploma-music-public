import type { AppRole } from '@/entities/session/model/session.types';
import type {
  UserProfile,
  UserProfilePatch,
  UserProfileSocials,
  VerificationStatus,
} from '@/entities/user/model/userProfile.types';

const DEFAULT_SOCIALS: UserProfileSocials = {
  website: '',
  instagram: '',
  youtube: '',
  soundcloud: '',
  telegram: '',
};

export const normalizeProfileIdentity = (value: string) => value.trim().toLowerCase();

const uniqAliases = (aliases: string[]) => {
  const map = new Map<string, string>();

  aliases.forEach((alias) => {
    const normalized = normalizeProfileIdentity(alias);

    if (normalized && !map.has(normalized)) {
      map.set(normalized, alias.trim());
    }
  });

  return Array.from(map.values());
};

const resolveVerificationStatus = (isVerified: boolean): VerificationStatus => {
  return isVerified ? 'VERIFIED' : 'UNVERIFIED';
};

export interface CreateProfileInput {
  userId: string;
  displayName: string;
  role: AppRole;
  bio?: string;
  avatarUrl?: string | null;
  aliases?: string[];
  verificationStatus?: VerificationStatus;
  isVerified?: boolean;
  isBlocked?: boolean;
  blockedAt?: string | null;
  blockedReason?: string | null;
  blockedByRole?: Extract<AppRole, 'ADMIN' | 'MODERATOR'> | null;
}

export const createDefaultUserProfile = (input: CreateProfileInput): UserProfile => {
  const now = new Date().toISOString();

  return {
    userId: input.userId,
    displayName: input.displayName.trim() || 'User',
    role: input.role,
    bio: input.bio?.trim() ?? '',
    avatarUrl: input.avatarUrl ?? null,
    socials: { ...DEFAULT_SOCIALS },
    verificationStatus:
      input.verificationStatus ?? resolveVerificationStatus(Boolean(input.isVerified)),
    verificationNote: null,
    isBlocked: Boolean(input.isBlocked),
    blockedAt: input.isBlocked ? input.blockedAt ?? now : null,
    blockedReason: input.blockedReason ?? null,
    blockedByRole: input.blockedByRole ?? null,
    updatedAt: now,
    aliases: uniqAliases([input.displayName, ...(input.aliases ?? [])]),
  };
};

export const buildFallbackProfileId = (identity: string) => {
  const normalized = normalizeProfileIdentity(identity)
    .replace(/\s+/g, '-')
    .replace(/[^a-z0-9а-яё-]/gi, '');

  return `profile:${normalized || 'unknown'}`;
};

export const buildFallbackProfile = (
  identity: string,
  role: AppRole = 'BUYER',
): UserProfile => {
  return createDefaultUserProfile({
    userId: buildFallbackProfileId(identity),
    displayName: identity,
    role,
    aliases: [identity],
  });
};

export const mergeUserProfilePatch = (
  current: UserProfile,
  patch: UserProfilePatch,
): UserProfile => {
  const nextDisplayName = patch.displayName?.trim() || current.displayName;

  return {
    ...current,
    displayName: nextDisplayName,
    bio: patch.bio !== undefined ? patch.bio.trim() : current.bio,
    avatarUrl: patch.avatarUrl !== undefined ? patch.avatarUrl : current.avatarUrl,
    socials: {
      ...current.socials,
      ...(patch.socials ?? {}),
    },
    aliases: uniqAliases([current.displayName, nextDisplayName, ...(current.aliases ?? [])]),
    updatedAt: new Date().toISOString(),
  };
};

export const findProfileByIdentity = (
  profilesById: Record<string, UserProfile>,
  identity: string,
) => {
  const normalizedIdentity = normalizeProfileIdentity(identity);

  if (!normalizedIdentity) {
    return null;
  }

  for (const profile of Object.values(profilesById)) {
    if (normalizeProfileIdentity(profile.userId) === normalizedIdentity) {
      return profile;
    }

    if (normalizeProfileIdentity(profile.displayName) === normalizedIdentity) {
      return profile;
    }

    if (profile.aliases.some((alias) => normalizeProfileIdentity(alias) === normalizedIdentity)) {
      return profile;
    }
  }

  return null;
};

export const verificationStatusLabel: Record<VerificationStatus, string> = {
  UNVERIFIED: 'Не подтвержден',
  PENDING: 'На проверке',
  VERIFIED: 'Подтвержден',
  REJECTED: 'Отклонен',
};
