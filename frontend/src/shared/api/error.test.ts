import type { FetchBaseQueryError } from '@reduxjs/toolkit/query';
import { describe, expect, it } from 'vitest';
import { normalizeApiError } from './error';

const createError = (status: FetchBaseQueryError['status'], data: unknown): FetchBaseQueryError => ({
  status,
  data,
} as FetchBaseQueryError);

describe('normalizeApiError', () => {
  it('normalizes 401 response', () => {
    const result = normalizeApiError(createError(401, { message: 'Unauthorized' }));
    expect(result).toEqual({ status: 401, message: 'Unauthorized', details: { message: 'Unauthorized' } });
  });

  it('normalizes 403 response', () => {
    const result = normalizeApiError(createError(403, { message: 'Forbidden', details: { reason: 'ROLE' } }));
    expect(result).toEqual({ status: 403, message: 'Forbidden', details: { reason: 'ROLE' } });
  });

  it('normalizes 422 validation response', () => {
    const result = normalizeApiError(createError(422, { message: 'Validation failed', details: { field: 'email' } }));
    expect(result).toEqual({ status: 422, message: 'Validation failed', details: { field: 'email' } });
  });

  it('normalizes 500 response with fallback message', () => {
    const result = normalizeApiError(createError(500, { error: 'Server exploded' }));
    expect(result).toEqual({ status: 500, message: 'Не удалось выполнить запрос. Попробуйте позже.', details: { error: 'Server exploded' } });
  });
});
