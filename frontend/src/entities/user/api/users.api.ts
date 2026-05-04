import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import type { RootState } from '@/app/providers/store/store';
import { updateSessionUserProfile } from '@/entities/session/model/session.slice';
import type { UserDto } from '@/entities/user/model/user.types';
import { upsertUserProfile } from '@/entities/user/model/userProfile.slice';
import type {
  ReviewVerificationRequest,
  SetUserBlockedStateRequest,
  UpdateUserProfileRequest,
  UserProfile,
} from '@/entities/user/model/userProfile.types';
import { createDefaultUserProfile } from '@/entities/user/model/userProfile.utils';
import { baseApi } from '@/shared/api/baseApi';
import type { ApiEnvelope } from '@/shared/api/types';

const unwrap = <T>(result: unknown): T => (result as ApiEnvelope<T>).data;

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
    ...payload,
    socials: {
      ...profile.socials,
      ...(payload.socials ?? {}),
    },
    aliases: payload.aliases?.length ? payload.aliases : profile.aliases,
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

export const usersApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    getUsers: builder.query<UserDto[], void>({
      query: () => '/api/users',
      transformResponse: (response: ApiEnvelope<UserDto[]>) => response.data,
      providesTags: ['User'],
    }),
    getPublicUserProfile: builder.query<UserProfile, string>({
      async queryFn(identity, api, _extraOptions, fetchWithBQ) {
        const result = await fetchWithBQ({
          url: `/api/users/public-profiles/${encodeURIComponent(identity)}`,
        });

        if (result.error) {
          return { error: result.error as FetchBaseQueryError };
        }

        const mapped = mapProfileFromServer(unwrap<UserProfile>(result.data));
        api.dispatch(upsertUserProfile(mapped));

        return { data: mapped };
      },
      providesTags: (_result, _error, identity) => [{ type: 'Profile', id: identity }],
    }),
    updateUserProfile: builder.mutation<UserProfile, UpdateUserProfileRequest>({
      async queryFn(arg, api, _extraOptions, fetchWithBQ) {
        const result = await fetchWithBQ({
          url: `/api/users/${encodeURIComponent(arg.userId)}/profile`,
          method: 'PATCH',
          body: arg.patch,
        });

        if (result.error) {
          return { error: result.error as FetchBaseQueryError };
        }

        const mapped = mapProfileFromServer(unwrap<UserProfile>(result.data));
        api.dispatch(upsertUserProfile(mapped));
        mirrorToSessionUser(mapped, api);

        return { data: mapped };
      },
      invalidatesTags: ['User', 'Profile', 'Session'],
    }),
    requestUserVerification: builder.mutation<UserProfile, { userId: string }>({
      async queryFn(arg, api, _extraOptions, fetchWithBQ) {
        const result = await fetchWithBQ({
          url: `/api/users/${encodeURIComponent(arg.userId)}/verification-request`,
          method: 'POST',
        });

        if (result.error) {
          return { error: result.error as FetchBaseQueryError };
        }

        const mapped = mapProfileFromServer(unwrap<UserProfile>(result.data));
        api.dispatch(upsertUserProfile(mapped));
        mirrorToSessionUser(mapped, api);

        return { data: mapped };
      },
      invalidatesTags: ['User', 'Profile', 'Session'],
    }),
    reviewUserVerification: builder.mutation<UserProfile, ReviewVerificationRequest>({
      async queryFn(arg, api, _extraOptions, fetchWithBQ) {
        const result = await fetchWithBQ({
          url: `/api/users/${encodeURIComponent(arg.userId)}/verification`,
          method: 'PATCH',
          body: {
            status: arg.status,
            note: arg.note,
          },
        });

        if (result.error) {
          return { error: result.error as FetchBaseQueryError };
        }

        const mapped = mapProfileFromServer(unwrap<UserProfile>(result.data));
        api.dispatch(upsertUserProfile(mapped));
        mirrorToSessionUser(mapped, api);

        return { data: mapped };
      },
      invalidatesTags: ['User', 'Profile', 'Session'],
    }),
    setUserBlockedStatus: builder.mutation<UserProfile, SetUserBlockedStateRequest>({
      async queryFn(arg, api, _extraOptions, fetchWithBQ) {
        const result = await fetchWithBQ({
          url: `/api/users/${encodeURIComponent(arg.userId)}/moderation`,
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

        const mapped = mapProfileFromServer(unwrap<UserProfile>(result.data));
        api.dispatch(upsertUserProfile(mapped));

        return { data: mapped };
      },
      invalidatesTags: ['User', 'Profile'],
    }),
  }),
});

export const {
  useGetUsersQuery,
  useGetPublicUserProfileQuery,
  useRequestUserVerificationMutation,
  useReviewUserVerificationMutation,
  useSetUserBlockedStatusMutation,
  useUpdateUserProfileMutation,
} = usersApi;
