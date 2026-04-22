import type { AppRole } from '@/entities/session/model/session.types';

export type VerificationStatus = 'UNVERIFIED' | 'PENDING' | 'VERIFIED' | 'REJECTED';

export interface UserProfileSocials {
  website: string;
  instagram: string;
  youtube: string;
  soundcloud: string;
  telegram: string;
}

export interface UserProfile {
  userId: string;
  displayName: string;
  role: AppRole;
  bio: string;
  avatarUrl: string | null;
  socials: UserProfileSocials;
  verificationStatus: VerificationStatus;
  verificationNote: string | null;
  isBlocked: boolean;
  blockedAt: string | null;
  blockedReason: string | null;
  blockedByRole: Extract<AppRole, 'ADMIN' | 'MODERATOR'> | null;
  updatedAt: string;
  aliases: string[];
}

export interface UserProfilesState {
  profilesById: Record<string, UserProfile>;
}

export interface UserProfilePatch {
  displayName?: string;
  bio?: string;
  avatarUrl?: string | null;
  socials?: Partial<UserProfileSocials>;
}

export interface UpdateUserProfileRequest {
  userId: string;
  patch: UserProfilePatch;
}

export interface ReviewVerificationRequest {
  userId: string;
  status: Extract<VerificationStatus, 'VERIFIED' | 'REJECTED'>;
  note?: string;
}

export interface SetUserBlockedStateRequest {
  userId: string;
  isBlocked: boolean;
  reason?: string;
  actorRole: Extract<AppRole, 'ADMIN' | 'MODERATOR'>;
}
