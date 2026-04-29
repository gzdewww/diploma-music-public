import type { FetchBaseQueryError, QueryReturnValue } from '@reduxjs/toolkit/query';

export interface NormalizedApiError {
  status: number | 'FETCH_ERROR' | 'PARSING_ERROR' | 'TIMEOUT_ERROR' | 'CUSTOM_ERROR';
  code: string;
  message: string;
  correlationId: string | null;
  details: unknown;
}

const DEFAULT_MESSAGE = 'Не удалось выполнить запрос. Попробуйте позже.';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;

export const normalizeApiError = (error: FetchBaseQueryError): NormalizedApiError => {
  const status = error.status;
  const data = 'data' in error ? error.data : undefined;

  if (isRecord(data)) {
    const code = typeof data.code === 'string' ? data.code : 'UNKNOWN_ERROR';
    const message = typeof data.message === 'string' ? data.message : DEFAULT_MESSAGE;
    const correlationId = typeof data.correlationId === 'string' ? data.correlationId : null;
    const details = 'details' in data ? data.details : data;
    return { status, code, message, correlationId, details };
  }

  if (typeof data === 'string') {
    return { status, code: 'UNKNOWN_ERROR', message: data, correlationId: null, details: data };
  }

  if ('error' in error && typeof error.error === 'string') {
    return { status, code: 'TRANSPORT_ERROR', message: error.error, correlationId: null, details: data ?? error.error };
  }

  return { status, code: 'UNKNOWN_ERROR', message: DEFAULT_MESSAGE, correlationId: null, details: data ?? null };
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
