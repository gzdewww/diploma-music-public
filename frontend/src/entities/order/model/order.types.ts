import type { CartItem, LicenseType } from '@/entities/cart/model/cart.types';

export interface PurchaseOrder {
  id: string;
  createdAt: string;
  total: number;
  buyerId: string;
  buyerDisplayName: string;
  items: CartItem[];
  status?: 'COMPLETED' | 'PENDING' | 'FAILED';
}

export interface LicenseRecord {
  id: string;
  purchaseId: string;
  issuedAt: string;
  buyerId: string;
  buyerDisplayName: string;
  producerDisplayName: string;
  trackId: string;
  trackTitle: string;
  license: LicenseType;
  price: number;
  isExclusive: boolean;
}

export type TransactionType =
  | 'TOP_UP'
  | 'ADMIN_GRANT'
  | 'PURCHASE'
  | 'SALE'
  | 'PAYOUT_REQUEST';

export type TransactionDirection = 'DEBIT' | 'CREDIT';
export type TransactionStatus = 'COMPLETED' | 'PENDING' | 'FAILED';

export interface TransactionRecord {
  id: string;
  createdAt: string;
  userId: string;
  userDisplayName: string;
  type: TransactionType;
  direction: TransactionDirection;
  amount: number;
  status: TransactionStatus;
  note: string;
  relatedOrderId?: string;
  relatedTrackId?: string;
  relatedLicense?: LicenseType;
}

export interface PayoutRequest {
  id: string;
  createdAt: string;
  producerId: string;
  producerDisplayName: string;
  amount: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  note?: string;
}

export interface OrderState {
  purchases: PurchaseOrder[];
  licenses: LicenseRecord[];
  transactions: TransactionRecord[];
  payoutRequests: PayoutRequest[];
}
