export interface PayoutRequest {
  id: string;
  producerId: string;
  amount: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED' | 'PAID';
  note?: string;
  createdAt: string;
}

export interface ProducerBalanceSnapshot {
  producerId: string;
  creditedRevenue: number;
  pendingPayout: number;
  availablePayout: number;
  updatedAt: string;
}
