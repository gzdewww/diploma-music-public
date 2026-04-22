import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { RootState } from '@/app/providers/store/store';
import { updateSessionUserProfile } from '@/entities/session/model/session.slice';
import type { AppRole } from '@/entities/session/model/session.types';
import type { UserDto } from '@/entities/user/model/user.types';
import {
  requestVerificationForUser,
  reviewUserVerification,
  setUserBlockedState,
  upsertUserProfile,
} from '@/entities/user/model/userProfile.slice';
import type {
  ReviewVerificationRequest,
  SetUserBlockedStateRequest,
  UpdateUserProfileRequest,
  UserProfile,
} from '@/entities/user/model/userProfile.types';
import { createDefaultUserProfile } from '@/entities/user/model/userProfile.utils';
import { baseApi } from '@/shared/api/baseApi';
import { env } from '@/shared/config/env';

const wait = (ms: number) => {
  return new Promise((resolve) => {
    setTimeout(resolve, ms);
  });
};

const roleIdMap: Record<AppRole, number> = {
  ADMIN: 1,
  MODERATOR: 2,
  PRODUCER: 3,
  BUYER: 4,
};

const toNumericId = (value: string) => {
  let hash = 0;

  for (let i = 0; i < value.length; i += 1) {
    hash = (hash << 5) - hash + value.charCodeAt(i);
    hash |= 0;
  }

  return Math.abs(hash) + 1;
};

const mapLocalUserDto = (
  profile: UserProfile,
  sessionUser: RootState['session']['user'],
): UserDto => {
  return {
    id: toNumericId(profile.userId),
    email:
      sessionUser?.id === profile.userId
        ? sessionUser.email
        : `${profile.displayName.toLowerCase().replace(/\s+/g, '.')}@local.test`,
    displayName: profile.displayName,
    bio: profile.bio || null,
    isVerified: profile.verificationStatus === 'VERIFIED',
    isDeleted: false,
    tokenBalance: sessionUser?.id === profile.userId ? sessionUser.tokenBalance : 0,
    createdAt: profile.updatedAt,
    lastUpdatedAt: profile.updatedAt,
    role: {
      id: roleIdMap[profile.role],
      name: profile.role,
      description: `Role ${profile.role}`,
    },
  };
};

const mirrorToSessionUser = (
  profile: UserProfile,
  api: { getState: () => unknown; dispatch: (action: unknown) => void },
) => {
  const state = api.getState() as RootState;

  if (state.session.user?.id !== profile.userId) {
    return;
  }

  api.dispatch(
    updateSessionUserProfile({
      displayName: profile.displayName,
      avatarUrl: profile.avatarUrl,
      isVerified: profile.verificationStatus === 'VERIFIED',
    }),
  );
};

const mapProfileFromServer = (payload: Partial<UserProfile> & { userId: string }): UserProfile => {
  const profile = createDefaultUserProfile({
    userId: payload.userId,
    displayName: payload.displayName ?? payload.userId,
    role: payload.role ?? 'BUYER',
    bio: payload.bio ?? '',
    avatarUrl: payload.avatarUrl ?? null,
    verificationStatus: payload.verificationStatus,
    aliases: payload.aliases,
    isBlocked: payload.isBlocked,
    blockedAt: payload.blockedAt,
    blockedReason: payload.blockedReason,
    blockedByRole: payload.blockedByRole,
  });

  return {
    ...profile,
    socials: {
      ...profile.socials,
      ...(payload.socials ?? {}),
    },
  };
};

const resolveLocalProfile = (state: RootState, userId: string): UserProfile | null => {
  return state.userProfiles.profilesById[userId] ?? null;
};

const collectLocalUsers = (state: RootState): UserDto[] => {
  const profiles = Object.values(state.userProfiles.profilesById);
  const users = profiles.map((profile) => mapLocalUserDto(profile, state.session.user));

  if (state.session.user && !profiles.some((profile) => profile.userId === state.session.user?.id)) {
    users.unshift({
      id: toNumericId(state.session.user.id),
      email: state.session.user.email,
      displayName: state.session.user.displayName,
      bio: null,
      isVerified: state.session.user.isVerified,
      isDeleted: false,
      tokenBalance: state.session.user.tokenBalance,
      createdAt: new Date().toISOString(),
      lastUpdatedAt: new Date().toISOString(),
      role: {
        id: roleIdMap[state.session.user.role],
        name: state.session.user.role,
        description: `Role ${state.session.user.role}`,
      },
    });
  }

  return users.sort((a, b) => a.displayName.localeCompare(b.displayName, 'ru-RU'));
};

export const usersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getUsers: builder.query<UserDto[], void>({
      async queryFn(_arg, api, _extraOptions, fetchWithBQ) {
        if (env.useLocalData) {
          await wait(220);
          const state = api.getState() as RootState;
          return { data: collectLocalUsers(state) };
        }

        const result = await fetchWithBQ({ url: '/users' });
        if (result.error) {
          return { error: result.error as FetchBaseQueryError };
        }

        return { data: result.data as UserDto[] };
      },
      providesTags: ['User'],
    }),
    updateUserProfile: builder.mutation<UserProfile, UpdateUserProfileRequest>({
      async queryFn(arg, api, _extraOptions, fetchWithBQ) {
        if (env.useLocalData) {
          await wait(320);

          const state = api.getState() as RootState;
          const sessionUser = state.session.user;
          const currentProfile =
            resolveLocalProfile(state, arg.userId) ??
            createDefaultUserProfile({
              userId: arg.userId,
              displayName: sessionUser?.id === arg.userId ? sessionUser.displayName : arg.userId,
              role: sessionUser?.id === arg.userId ? sessionUser.role : 'BUYER',
              avatarUrl: sessionUser?.id === arg.userId ? sessionUser.avatarUrl ?? null : null,
              isVerified: sessionUser?.id === arg.userId ? sessionUser.isVerified : false,
            });

          const nextProfile: UserProfile = {
            ...currentProfile,
            displayName: arg.patch.displayName?.trim() || currentProfile.displayName,
            bio: arg.patch.bio !== undefined ? arg.patch.bio.trim() : currentProfile.bio,
            avatarUrl: arg.patch.avatarUrl !== undefined ? arg.patch.avatarUrl : currentProfile.avatarUrl,
            socials: {
              ...currentProfile.socials,
              ...(arg.patch.socials ?? {}),
            },
            aliases: Array.from(
              new Set([
                currentProfile.displayName,
                arg.patch.displayName?.trim() || currentProfile.displayName,
                ...currentProfile.aliases,
              ]),
            ),
            updatedAt: new Date().toISOString(),
          };

          api.dispatch(upsertUserProfile(nextProfile));
          mirrorToSessionUser(nextProfile, api);

          return { data: nextProfile };
        }

        const result = await fetchWithBQ({
          url: `/users/${encodeURIComponent(arg.userId)}/profile`,
          method: 'PATCH',
          body: arg.patch,
        });

        if (result.error) {
          return { error: result.error as FetchBaseQueryError };
        }

        const payload = result.data as Partial<UserProfile> & { userId?: string };
        const mapped = mapProfileFromServer({
          ...payload,
          userId: payload.userId ?? arg.userId,
        });

        api.dispatch(upsertUserProfile(mapped));
        mirrorToSessionUser(mapped, api);

        return { data: mapped };
      },
      invalidatesTags: ['User', 'Profile'],
    }),
    requestUserVerification: builder.mutation<UserProfile, { userId: string }>({
      async queryFn(arg, api, _extraOptions, fetchWithBQ) {
        if (env.useLocalData) {
          await wait(280);
          const state = api.getState() as RootState;
          const profile = resolveLocalProfile(state, arg.userId);

          if (!profile) {
            return {
              error: {
                status: 404,
                data: { message: 'Profile not found for verification request.' },
              },
            };
          }

          api.dispatch(requestVerificationForUser({ userId: arg.userId }));
          const nextState = api.getState() as RootState;
          const nextProfile = resolveLocalProfile(nextState, arg.userId);

          if (!nextProfile) {
            return {
              error: {
                status: 500,
                data: { message: 'Verification request failed in local boundary.' },
              },
            };
          }

          mirrorToSessionUser(nextProfile, api);
          return { data: nextProfile };
        }

        const result = await fetchWithBQ({
          url: `/users/${encodeURIComponent(arg.userId)}/verification-request`,
          method: 'POST',
        });

        if (result.error) {
          return { error: result.error as FetchBaseQueryError };
        }

        const payload = result.data as Partial<UserProfile> & { userId?: string };
        const mapped = mapProfileFromServer({
          ...payload,
          userId: payload.userId ?? arg.userId,
        });

        api.dispatch(upsertUserProfile(mapped));
        mirrorToSessionUser(mapped, api);

        return { data: mapped };
      },
      invalidatesTags: ['User', 'Profile'],
    }),
    reviewUserVerification: builder.mutation<UserProfile, ReviewVerificationRequest>({
      async queryFn(arg, api, _extraOptions, fetchWithBQ) {
        if (env.useLocalData) {
          await wait(320);
          const state = api.getState() as RootState;
          const profile = resolveLocalProfile(state, arg.userId);

          if (!profile) {
            return {
              error: {
                status: 404,
                data: { message: 'Profile not found for verification review.' },
              },
            };
          }

          api.dispatch(
            reviewUserVerification({
              userId: arg.userId,
              status: arg.status,
              note: arg.note,
            }),
          );

          const nextState = api.getState() as RootState;
          const nextProfile = resolveLocalProfile(nextState, arg.userId);

          if (!nextProfile) {
            return {
              error: {
                status: 500,
                data: { message: 'Verification review failed in local boundary.' },
              },
            };
          }

          mirrorToSessionUser(nextProfile, api);
          return { data: nextProfile };
        }

        const result = await fetchWithBQ({
          url: `/users/${encodeURIComponent(arg.userId)}/verification`,
          method: 'PATCH',
          body: {
            status: arg.status,
            note: arg.note,
          },
        });

        if (result.error) {
          return { error: result.error as FetchBaseQueryError };
        }

        const payload = result.data as Partial<UserProfile> & { userId?: string };
        const mapped = mapProfileFromServer({
          ...payload,
          userId: payload.userId ?? arg.userId,
        });

        api.dispatch(upsertUserProfile(mapped));
        mirrorToSessionUser(mapped, api);

        return { data: mapped };
      },
      invalidatesTags: ['User', 'Profile'],
    }),
    setUserBlockedStatus: builder.mutation<UserProfile, SetUserBlockedStateRequest>({
      async queryFn(arg, api, _extraOptions, fetchWithBQ) {
        if (env.useLocalData) {
          await wait(280);
          const state = api.getState() as RootState;
          const currentProfile =
            resolveLocalProfile(state, arg.userId) ??
            createDefaultUserProfile({
              userId: arg.userId,
              displayName: arg.userId,
              role: 'BUYER',
            });

          if (!resolveLocalProfile(state, arg.userId)) {
            api.dispatch(upsertUserProfile(currentProfile));
          }

          api.dispatch(
            setUserBlockedState({
              userId: arg.userId,
              isBlocked: arg.isBlocked,
              reason: arg.reason,
              actorRole: arg.actorRole,
            }),
          );

          const nextState = api.getState() as RootState;
          const nextProfile = resolveLocalProfile(nextState, arg.userId);

          if (!nextProfile) {
            return {
              error: {
                status: 500,
                data: { message: 'Failed to update user block status in local boundary.' },
              },
            };
          }

          return { data: nextProfile };
        }

        const result = await fetchWithBQ({
          url: `/users/${encodeURIComponent(arg.userId)}/moderation`,
          method: 'PATCH',
          body: {
            isBlocked: arg.isBlocked,
            reason: arg.reason,
            actorRole: arg.actorRole,
          },
        });

        if (result.error) {
          return { error: result.error as FetchBaseQueryError };
        }

        const payload = result.data as Partial<UserProfile> & { userId?: string };
        const mapped = mapProfileFromServer({
          ...payload,
          userId: payload.userId ?? arg.userId,
        });

        api.dispatch(upsertUserProfile(mapped));

        return { data: mapped };
      },
      invalidatesTags: ['User', 'Profile'],
    }),
  }),
});

export const {
  useGetUsersQuery,
  useRequestUserVerificationMutation,
  useReviewUserVerificationMutation,
  useSetUserBlockedStatusMutation,
  useUpdateUserProfileMutation,
} = usersApi;
