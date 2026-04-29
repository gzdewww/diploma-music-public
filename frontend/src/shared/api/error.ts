import type { FetchBaseQueryError, QueryReturnValue } from '@reduxjs/toolkit/query';
import type { ApiErrorDto } from './types';

export interface NormalizedApiError {
  status: number | 'FETCH_ERROR' | 'PARSING_ERROR' | 'TIMEOUT_ERROR' | 'CUSTOM_ERROR';
  code: string;
  message: string;
  details: unknown;
}

const DEFAULT_MESSAGE = 'Не удалось выполнить запрос. Попробуйте позже.';

const isRecord = (value: unknown): value is Record<string, unknown> => typeof value === 'object' && value !== null;
const isApiErrorDto = (value: unknown): value is ApiErrorDto =>
  isRecord(value) && typeof value.code === 'string' && typeof value.message === 'string';

export const parseApiErrorDto = (value: unknown): ApiErrorDto | null => {
  if (!isApiErrorDto(value)) return null;
  return value;
};

export const normalizeApiError = (error: FetchBaseQueryError): NormalizedApiError => {
  const status = error.status;
  const data = 'data' in error ? error.data : undefined;

  const apiError = parseApiErrorDto(data);
  if (apiError) {
    return {
      status,
      code: apiError.code,
      message: apiError.message,
      details: apiError.details ?? apiError,
    };
  }

  if (typeof data === 'string') {
    return { status, code: 'UNKNOWN_ERROR', message: data, details: data };
  }

  if ('error' in error && typeof error.error === 'string') {
    return { status, code: 'TRANSPORT_ERROR', message: error.error, details: data ?? error.error };
  }

  return { status, code: 'UNKNOWN_ERROR', message: DEFAULT_MESSAGE, details: data ?? null };
};

export const toQueryError = (error: FetchBaseQueryError): FetchBaseQueryError => ({
  ...error,
  data: normalizeApiError(error),
} as FetchBaseQueryError);

export const getErrorMessage = (error: unknown, fallback = DEFAULT_MESSAGE) => {
  if (!isRecord(error)) return fallback;
  const apiError = parseApiErrorDto(error.data);
  if (apiError) {
    return apiError.message;
  }
  if (isRecord(error.data) && typeof error.data.message === 'string') {
    return error.data.message;
  }
  return fallback;
};

const ERROR_CODE_MESSAGES: Record<string, string> = {
  AUTH_ERROR: 'Не удалось выполнить вход. Проверьте данные и повторите попытку.',
  VALIDATION_ERROR: 'Проверьте заполнение полей формы.',
  NOT_FOUND: 'Запрашиваемые данные не найдены.',
  CONFLICT_ERROR: 'Конфликт данных. Обновите страницу и повторите действие.',
  INTERNAL_ERROR: 'Сервис временно недоступен. Попробуйте позже.',
};

export const getTypedErrorMessage = (error: unknown, fallback = DEFAULT_MESSAGE) => {
  if (!isRecord(error)) return fallback;
  const apiError = parseApiErrorDto(error.data);
  if (!apiError) return fallback;
  return ERROR_CODE_MESSAGES[apiError.code] ?? apiError.message;
};

export const mapQueryError = <T>(
  result: QueryReturnValue<T, FetchBaseQueryError>,
): QueryReturnValue<T, FetchBaseQueryError> | null => {
  if (!result.error) return null;
  return { error: toQueryError(result.error), meta: undefined };
};
