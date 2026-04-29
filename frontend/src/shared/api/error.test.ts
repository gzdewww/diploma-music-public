import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { describe, expect, it } from 'vitest';
import { normalizeApiError } from './error';

const createError = (status: FetchBaseQueryError['status'], data: unknown): FetchBaseQueryError => ({
  status,
  data,
} as FetchBaseQueryError);

describe('normalizeApiError', () => {
  it('normalizes 401 response', () => {
    const result = normalizeApiError(createError(401, { code: 'AUTH_ERROR', message: 'Unauthorized' }));
    expect(result).toEqual({ status: 401, code: 'AUTH_ERROR', message: 'Unauthorized', correlationId: null, details: { code: 'AUTH_ERROR', message: 'Unauthorized' } });
  });

  it('normalizes 403 response', () => {
    const result = normalizeApiError(createError(403, { code: 'BUSINESS_ERROR', message: 'Forbidden', details: { reason: 'ROLE' } }));
    expect(result).toEqual({ status: 403, code: 'BUSINESS_ERROR', message: 'Forbidden', correlationId: null, details: { reason: 'ROLE' } });
  });

  it('normalizes 422 validation response', () => {
    const result = normalizeApiError(createError(422, { code: 'VALIDATION_ERROR', message: 'Validation failed', details: { field: 'email' } }));
    expect(result).toEqual({ status: 422, code: 'VALIDATION_ERROR', message: 'Validation failed', correlationId: null, details: { field: 'email' } });
  });

  it('normalizes 500 response with fallback message', () => {
    const result = normalizeApiError(createError(500, { error: 'Server exploded' }));
    expect(result).toEqual({ status: 500, code: 'UNKNOWN_ERROR', message: 'Не удалось выполнить запрос. Попробуйте позже.', correlationId: null, details: { error: 'Server exploded' } });
  });
});
