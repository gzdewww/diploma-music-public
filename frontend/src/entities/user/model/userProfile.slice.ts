import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type { SessionUser } from '@/entities/session/model/session.types';
import type {
  ReviewVerificationRequest,
  SetUserBlockedStateRequest,
  UserProfile,
  UserProfilesState,
} from '@/entities/user/model/userProfile.types';
import {
  createDefaultUserProfile,
  mergeUserProfilePatch,
} from '@/entities/user/model/userProfile.utils';

const initialState: UserProfilesState = {
  profilesById: {},
};

const upsertProfileInternal = (state: UserProfilesState, incoming: UserProfile) => {
  const current = state.profilesById[incoming.userId];

  if (!current) {
    state.profilesById[incoming.userId] = incoming;
    return;
  }

  state.profilesById[incoming.userId] = {
    ...current,
    ...incoming,
    aliases: Array.from(new Set([...current.aliases, ...incoming.aliases])),
    socials: {
      ...current.socials,
      ...incoming.socials,
    },
  };
};

export const userProfileSlice = createSlice({
  name: 'userProfiles',
  initialState,
  reducers: {
    ensureSessionUserProfile: (state, action: PayloadAction<SessionUser>) => {
      const sessionUser = action.payload;
      const current = state.profilesById[sessionUser.id];

      if (current) {
        current.displayName = sessionUser.displayName;
        current.role = sessionUser.role;
        current.avatarUrl = sessionUser.avatarUrl ?? current.avatarUrl;
        current.updatedAt = new Date().toISOString();

        if (!current.aliases.includes(sessionUser.displayName)) {
          current.aliases.push(sessionUser.displayName);
        }

        if (sessionUser.isVerified && current.verificationStatus !== 'VERIFIED') {
          current.verificationStatus = 'VERIFIED';
          current.verificationNote = null;
        }

        return;
      }

      state.profilesById[sessionUser.id] = createDefaultUserProfile({
        userId: sessionUser.id,
        displayName: sessionUser.displayName,
        role: sessionUser.role,
        avatarUrl: sessionUser.avatarUrl ?? null,
        isVerified: sessionUser.isVerified,
      });
    },
    upsertUserProfile: (state, action: PayloadAction<UserProfile>) => {
      upsertProfileInternal(state, action.payload);
    },
    upsertUserProfiles: (state, action: PayloadAction<UserProfile[]>) => {
      action.payload.forEach((profile) => {
        upsertProfileInternal(state, profile);
      });
    },
    patchUserProfile: (
      state,
      action: PayloadAction<{ userId: string; patch: Parameters<typeof mergeUserProfilePatch>[1] }>,
    ) => {
      const current = state.profilesById[action.payload.userId];

      if (!current) {
        return;
      }

      state.profilesById[action.payload.userId] = mergeUserProfilePatch(
        current,
        action.payload.patch,
      );
    },
    requestVerificationForUser: (
      state,
      action: PayloadAction<{ userId: string }>,
    ) => {
      const profile = state.profilesById[action.payload.userId];

      if (!profile) {
        return;
      }

      if (profile.verificationStatus === 'VERIFIED') {
        return;
      }

      profile.verificationStatus = 'PENDING';
      profile.verificationNote = null;
      profile.updatedAt = new Date().toISOString();
    },
    reviewUserVerification: (
      state,
      action: PayloadAction<ReviewVerificationRequest>,
    ) => {
      const profile = state.profilesById[action.payload.userId];

      if (!profile) {
        return;
      }

      profile.verificationStatus = action.payload.status;
      profile.verificationNote = action.payload.note?.trim() || null;
      profile.updatedAt = new Date().toISOString();
    },
    setUserBlockedState: (
      state,
      action: PayloadAction<SetUserBlockedStateRequest>,
    ) => {
      const profile = state.profilesById[action.payload.userId];

      if (!profile) {
        return;
      }

      profile.isBlocked = action.payload.isBlocked;
      profile.blockedReason = action.payload.isBlocked
        ? action.payload.reason?.trim() || 'Нарушение правил платформы.'
        : null;
      profile.blockedAt = action.payload.isBlocked ? new Date().toISOString() : null;
      profile.blockedByRole = action.payload.isBlocked ? action.payload.actorRole : null;
      profile.updatedAt = new Date().toISOString();
    },
  },
});

export const {
  ensureSessionUserProfile,
  patchUserProfile,
  requestVerificationForUser,
  reviewUserVerification,
  setUserBlockedState,
  upsertUserProfile,
  upsertUserProfiles,
} = userProfileSlice.actions;
