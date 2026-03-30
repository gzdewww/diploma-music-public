import type { RootState } from '@/app/providers/store/store';

export const selectPurchases = (state: RootState) => state.orders.purchases;

export const selectHasExclusiveSaleForTrack = (trackId: string) => (state: RootState) =>
  state.orders.purchases.some((purchase) =>
    purchase.items.some((item) => item.trackId === trackId && item.license === 'EXCLUSIVE'),
  );

export const selectPurchaseCount = (state: RootState) => state.orders.purchases.length;

export const selectRevenueByProducer = (producerName: string) => (state: RootState) =>
  state.orders.purchases.reduce((acc, purchase) => {
    const sum = purchase.items
      .filter((item) => item.producerDisplayName === producerName)
      .reduce((itemAcc, item) => itemAcc + item.price, 0);

    return acc + sum;
  }, 0);
