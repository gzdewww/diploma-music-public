import type { FetchBaseQueryError, QueryReturnValue } from '@reduxjs/toolkit/query';

export interface NormalizedApiError {
  status: number | 'FETCH_ERROR' | 'PARSING_ERROR' | 'TIMEOUT_ERROR' | 'CUSTOM_ERROR';
  message: string;
  details: unknown;
}

const DEFAULT_MESSAGE = 'Не удалось выполнить запрос. Попробуйте позже.';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

export const normalizeApiError = (error: FetchBaseQueryError): NormalizedApiError => {
  const status = error.status;
  const data = 'data' in error ? error.data : undefined;

  if (isRecord(data)) {
    const message = typeof data.message === 'string' ? data.message : DEFAULT_MESSAGE;
    const details = 'details' in data ? data.details : data;
    return { status, message, details };
  }

  if (typeof data === 'string') {
    return { status, message: data, details: data };
  }

  if ('error' in error && typeof error.error === 'string') {
    return { status, message: error.error, details: data ?? error.error };
  }

  return { status, message: DEFAULT_MESSAGE, details: data ?? null };
};

export const toQueryError = (error: FetchBaseQueryError): FetchBaseQueryError => ({
  ...error,
  data: normalizeApiError(error),
});

export const getErrorMessage = (error: unknown, fallback = DEFAULT_MESSAGE) => {
  if (!isRecord(error)) return fallback;
  const data = error.data;
  if (isRecord(data) && typeof data.message === 'string') {
    return data.message;
  }
  return fallback;
};

export const mapQueryError = <T>(
  result: QueryReturnValue<T, FetchBaseQueryError>,
): QueryReturnValue<T, FetchBaseQueryError> | null => {
  if (!result.error) return null;
  return { error: toQueryError(result.error) };
};
