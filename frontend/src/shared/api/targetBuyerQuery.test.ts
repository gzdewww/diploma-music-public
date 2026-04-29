import { describe, expect, it } from 'vitest';

import { buildTargetBuyerQuery } from '@/shared/api/targetBuyerQuery';

describe('buildTargetBuyerQuery', () => {
  it('returns base path for self-scenario', () => {
    expect(buildTargetBuyerQuery('/api/orders')).toBe('/api/orders');
    expect(buildTargetBuyerQuery('/api/orders', {})).toBe('/api/orders');
  });

  it('adds targetBuyerId query for target-user scenario', () => {
    expect(buildTargetBuyerQuery('/api/orders', { targetBuyerId: 'buyer-123' })).toBe(
      '/api/orders?targetBuyerId=buyer-123',
    );
  });
});
