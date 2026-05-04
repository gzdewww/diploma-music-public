import { configureStore } from '@reduxjs/toolkit';
import { describe, expect, it } from 'vitest';
import type { RootState } from '@/app/providers/store/store';
import { cartSlice } from '@/entities/cart/model/cart.slice';
import type { CartItem } from '@/entities/cart/model/cart.types';
import { buildProducerLedgerId } from '@/entities/order/model/orderIdentity';
import {
  selectAvailablePayoutByProducer,
  selectHasExclusiveSaleForTrack,
  selectRevenueByProducer,
} from '@/entities/order/model/order.selectors';
import { orderSlice } from '@/entities/order/model/order.slice';
import type { OrderState } from '@/entities/order/model/order.types';
import { sessionSlice, updateTokenBalance } from '@/entities/session/model/session.slice';
import type { SessionUser } from '@/entities/session/model/session.types';

const buyerUser: SessionUser = {
  id: 'buyer-1',
  email: 'buyer@example.com',
  displayName: 'buyer.one',
  role: 'BUYER',
  isVerified: false,
  tokenBalance: 500,
  avatarUrl: null,
};

const emptyOrders: OrderState = {
  purchases: [],
  licenses: [],
  transactions: [],
  payoutRequests: [],
};

const makeStore = (orders: OrderState = emptyOrders) =>
  configureStore({
    reducer: {
      cart: cartSlice.reducer,
      orders: orderSlice.reducer,
      session: sessionSlice.reducer,
    },
    preloadedState: {
      session: {
        status: 'authenticated' as const,
        user: buyerUser,
      },
      orders,
    },
  });

const asRootState = (value: ReturnType<ReturnType<typeof makeStore>['getState']>) =>
  value as unknown as RootState;

const basicItem: CartItem = {
  trackId: 'trk-1',
  title: 'Track One',
  producerDisplayName: 'producer.one',
  license: 'BASIC',
  price: 40,
};

describe('checkout/cart/order semantics', () => {
  it('does not duplicate same track+license rows in cart', () => {
    const store = makeStore();

    store.dispatch(cartSlice.actions.addCartItem(basicItem));
    store.dispatch(cartSlice.actions.addCartItem(basicItem));

    expect(store.getState().cart.items).toHaveLength(1);
  });

  it('marks exclusive sold track via order selector', () => {
    const store = makeStore({
      ...emptyOrders,
      purchases: [
        {
        id: 'ord-1',
        createdAt: '2026-04-04T00:00:00.000Z',
        total: 320,
        buyerId: buyerUser.id,
        buyerDisplayName: buyerUser.displayName,
        items: [
          {
            trackId: 'trk-exclusive',
            title: 'Exclusive Track',
            producerDisplayName: 'producer.one',
            license: 'EXCLUSIVE',
            price: 320,
          },
        ],
        },
      ],
    });

    expect(selectHasExclusiveSaleForTrack('trk-exclusive')(asRootState(store.getState()))).toBe(true);
    expect(selectHasExclusiveSaleForTrack('trk-other')(asRootState(store.getState()))).toBe(false);
  });

  it('keeps producer revenue and available payout consistent', () => {
    const producerName = 'producer.one';
    const store = makeStore({
      ...emptyOrders,
      transactions: [
        {
          id: 'sale-1',
          createdAt: '2026-04-04T00:00:00.000Z',
          userId: buildProducerLedgerId(producerName),
          userDisplayName: producerName,
          type: 'SALE',
          direction: 'CREDIT',
          amount: 180,
          status: 'COMPLETED',
          note: 'Sale A',
          relatedOrderId: 'ord-1',
        },
        {
          id: 'sale-2',
          createdAt: '2026-04-04T00:10:00.000Z',
          userId: buildProducerLedgerId(producerName),
          userDisplayName: producerName,
          type: 'SALE',
          direction: 'CREDIT',
          amount: 120,
          status: 'COMPLETED',
          note: 'Sale B',
          relatedOrderId: 'ord-2',
        },
        {
          id: 'payout-pending',
          createdAt: '2026-04-04T00:20:00.000Z',
          userId: buildProducerLedgerId(producerName),
          userDisplayName: producerName,
          type: 'PAYOUT_REQUEST',
          direction: 'DEBIT',
          amount: 90,
          status: 'PENDING',
          note: 'Pending payout',
        },
      ],
    });

    expect(selectRevenueByProducer(producerName)(asRootState(store.getState()))).toBe(300);
    expect(selectAvailablePayoutByProducer(producerName)(asRootState(store.getState()))).toBe(210);
  });

  it('clamps buyer token balance on update', () => {
    const store = makeStore();

    store.dispatch(updateTokenBalance(-30));
    expect(store.getState().session.user?.tokenBalance).toBe(0);

    store.dispatch(sessionSlice.actions.changeTokenBalanceBy(-9999));
    expect(store.getState().session.user?.tokenBalance).toBe(0);
  });
});
