import { describe, expect, it } from 'vitest';
import { getRoleDestination } from '@/app/providers/router/roleDestinations';

describe('getRoleDestination', () => {
  it('returns producer landing for producer', () => {
    expect(getRoleDestination('PRODUCER')).toBe('/studio');
  });

  it('returns moderation landing for admin and moderator', () => {
    expect(getRoleDestination('ADMIN')).toBe('/moderation');
    expect(getRoleDestination('MODERATOR')).toBe('/moderation');
  });

  it('returns home for buyer and unknown role', () => {
    expect(getRoleDestination('BUYER')).toBe('/home');
    expect(getRoleDestination(undefined)).toBe('/home');
  });
});
