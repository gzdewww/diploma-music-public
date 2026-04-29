import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { baseApi } from '@/shared/api/baseApi';
import { env } from '@/shared/config/env';
import { clearSession, setSession, startSessionBootstrap } from '@/entities/session/model/session.slice';
import type { SessionUser } from '@/entities/session/model/session.types';

interface SessionEnvelope {
  data: {
    user: SessionUser;
  };
}

interface LoginResponse {
  data: {
    authorizationUrl: string;
  };
}

interface LocalLoginRequest {
  email: string;
  password: string;
}

interface RegisterRequest {
  email: string;
  password: string;
  displayName: string;
}

export const sessionApi = baseApi.injectEndpoints({
  endpoints: (builder) => ({
    fetchSession: builder.query<SessionUser | null, void>({
      async queryFn(_arg, api, _extra, fetchWithBQ) {
        api.dispatch(startSessionBootstrap());

        if (env.useLocalData && import.meta.env.DEV) {
          api.dispatch(clearSession());
          return { data: null };
        }

        const result = await fetchWithBQ({ url: '/api/auth/session', credentials: 'include' });
        if (result.error) {
          if ((result.error as FetchBaseQueryError).status === 401) {
            api.dispatch(clearSession());
            return { data: null };
          }
          return { error: result.error as FetchBaseQueryError };
        }

        const payload = result.data as SessionEnvelope;
        api.dispatch(setSession(payload.data.user));
        return { data: payload.data.user };
      },
      providesTags: ['Session'],
    }),

    register: builder.mutation<void, RegisterRequest>({
      async queryFn(arg, _api, _extra, fetchWithBQ) {
        const result = await fetchWithBQ({
          url: '/api/auth/register',
          method: 'POST',
          credentials: 'include',
          body: arg,
        });

        if (result.error) {
          return { error: result.error as FetchBaseQueryError };
        }

        return { data: undefined };
      },
      invalidatesTags: ['Session'],
    }),

    localLogin: builder.mutation<SessionUser, LocalLoginRequest>({
      async queryFn(arg, api, _extra, fetchWithBQ) {
        const result = await fetchWithBQ({
          url: '/api/auth/local-login',
          method: 'POST',
          credentials: 'include',
          body: arg,
        });

        if (result.error) {
          return { error: result.error as FetchBaseQueryError };
        }

        const payload = result.data as SessionEnvelope;
        api.dispatch(setSession(payload.data.user));
        return { data: payload.data.user };
      },
      invalidatesTags: ['Session'],
    }),
    beginOAuthLogin: builder.query<string, 'google' | 'vk'>({
      async queryFn(provider, _api, _extra, fetchWithBQ) {
        const result = await fetchWithBQ({ url: `/api/auth/login/${provider}` });
        if (result.error) {
          return { error: result.error as FetchBaseQueryError };
        }

        const payload = result.data as LoginResponse;
        return { data: payload.data.authorizationUrl };
      },
    }),
    logout: builder.mutation<void, void>({
      async queryFn(_arg, api, _extra, fetchWithBQ) {
        await fetchWithBQ({ url: '/api/auth/logout', method: 'POST', credentials: 'include' });
        api.dispatch(clearSession());
        return { data: undefined };
      },
      invalidatesTags: ['Session'],
    }),
  }),
});

export const {
  useFetchSessionQuery,
  useRegisterMutation,
  useLocalLoginMutation,
  useLazyBeginOAuthLoginQuery,
  useLogoutMutation,
} = sessionApi;
