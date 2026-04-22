export interface PayoutRequest {
  id: string;
  producerId: string;
  amount: number;
  status: 'PENDING' | 'APPROVED' | 'REJECTED';
  note?: string;
  createdAt: string;
}
