export interface TransactionRecord {
  id: string;
  userId: string;
  type: string;
  direction: 'DEBIT' | 'CREDIT';
  amount: number;
  status: string;
  note: string;
  createdAt: string;
}
