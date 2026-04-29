import type { RootState } from '@/app/providers/store/store';
import { buildProducerLedgerId, normalizeIdentity } from '@/entities/order/model/orderIdentity';

export const selectPurchases = (state: RootState) => state.orders.purchases;
export const selectLicenses = (state: RootState) => state.orders.licenses;
export const selectTransactions = (state: RootState) => state.orders.transactions;
export const selectPayoutRequests = (state: RootState) => state.orders.payoutRequests;

export const selectHasExclusiveSaleForTrack = (trackId: string) => (state: RootState) =>
  state.orders.purchases.some((purchase) =>
    purchase.items.some((item) => item.trackId === trackId && item.license === 'EXCLUSIVE'),
  );

export const selectPurchaseCount = (state: RootState) => state.orders.purchases.length;

const isProducerTransactionMatch = (
  transaction: { userId: string; userDisplayName: string },
  producerName: string,
) => {
  if (!producerName.trim()) {
    return false;
  }

  const normalizedProducer = normalizeIdentity(producerName);
  const expectedLedgerId = buildProducerLedgerId(producerName);

  return (
    transaction.userId === expectedLedgerId ||
    normalizeIdentity(transaction.userDisplayName) === normalizedProducer
  );
};

export const selectGrossRevenueByProducer = (producerName: string) => (state: RootState) => {
  if (!producerName.trim()) {
    return 0;
  }

  const normalizedProducer = normalizeIdentity(producerName);

  return state.orders.licenses.reduce((acc, license) => {
    if (normalizeIdentity(license.producerDisplayName) !== normalizedProducer) {
      return acc;
    }

    return acc + license.price;
  }, 0);
};

export const selectRevenueByProducer = (producerName: string) => (state: RootState) =>
  state.orders.transactions.reduce((acc, transaction) => {
    if (
      transaction.type !== 'SALE' ||
      transaction.direction !== 'CREDIT' ||
      transaction.status !== 'COMPLETED' ||
      !isProducerTransactionMatch(transaction, producerName)
    ) {
      return acc;
    }

    return acc + transaction.amount;
  }, 0);

export const selectPendingPayoutByProducer = (producerName: string) => (state: RootState) =>
  state.orders.transactions.reduce((acc, transaction) => {
    if (
      transaction.type !== 'PAYOUT_REQUEST' ||
      transaction.direction !== 'DEBIT' ||
      transaction.status !== 'PENDING' ||
      !isProducerTransactionMatch(transaction, producerName)
    ) {
      return acc;
    }

    return acc + transaction.amount;
  }, 0);

export const selectAvailablePayoutByProducer = (producerName: string) => (state: RootState) =>
  Math.max(
    0,
    selectRevenueByProducer(producerName)(state) - selectPendingPayoutByProducer(producerName)(state),
  );

export const selectLicensesByBuyer = (targetBuyerId: string) => (state: RootState) =>
  state.orders.licenses.filter((license) => license.buyerId === targetBuyerId);

export const selectLicensesByProducer = (producerDisplayName: string) => (state: RootState) =>
  state.orders.licenses.filter(
    (license) =>
      normalizeIdentity(license.producerDisplayName) === normalizeIdentity(producerDisplayName),
  );

export const selectTransactionsByUserId = (userId: string) => (state: RootState) =>
  state.orders.transactions.filter((transaction) => transaction.userId === userId);

export const selectTransactionsByUserDisplayName = (displayName: string) => (state: RootState) =>
  state.orders.transactions.filter(
    (transaction) => normalizeIdentity(transaction.userDisplayName) === normalizeIdentity(displayName),
  );

export const selectProducerTransactions = (producerName: string) => (state: RootState) =>
  state.orders.transactions.filter((transaction) => isProducerTransactionMatch(transaction, producerName));

export const selectPayoutRequestsByProducer = (producerId: string) => (state: RootState) =>
  state.orders.payoutRequests.filter((request) => request.producerId === producerId);

