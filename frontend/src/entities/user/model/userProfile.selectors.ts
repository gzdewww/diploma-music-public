import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/app/providers/store/store';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import {
  createDefaultUserProfile,
  findProfileByIdentity,
} from '@/entities/user/model/userProfile.utils';

export const selectUserProfilesState = (state: RootState) => state.userProfiles;

export const selectUserProfilesById = (state: RootState) => state.userProfiles.profilesById;

export const selectAllUserProfiles = createSelector(selectUserProfilesById, (profilesById) => {
  return Object.values(profilesById);
});

export const selectBlockedUserProfiles = createSelector(selectAllUserProfiles, (profiles) => {
  return profiles.filter((profile) => profile.isBlocked);
});

export const selectUserProfileById = (userId: string) => (state: RootState) => {
  if (!userId) {
    return null;
  }

  return state.userProfiles.profilesById[userId] ?? null;
};

export const selectIsUserBlockedById = (userId: string) => (state: RootState) => {
  if (!userId) {
    return false;
  }

  return Boolean(state.userProfiles.profilesById[userId]?.isBlocked);
};

export const selectUserProfileByIdentity = (identity: string) => (state: RootState) => {
  if (!identity.trim()) {
    return null;
  }

  return findProfileByIdentity(state.userProfiles.profilesById, identity);
};

export const selectSessionUserProfile = createSelector(
  selectSessionUser,
  selectUserProfilesById,
  (sessionUser, profilesById) => {
    if (!sessionUser) {
      return null;
    }

    return (
      profilesById[sessionUser.id] ??
      createDefaultUserProfile({
        userId: sessionUser.id,
        displayName: sessionUser.displayName,
        role: sessionUser.role,
        avatarUrl: sessionUser.avatarUrl ?? null,
        isVerified: sessionUser.isVerified,
      })
    );
  },
);
