import type { CartItem } from '@/entities/cart/model/cart.types';

export interface PurchaseOrder {
  id: string;
  createdAt: string;
  total: number;
  buyerId: string;
  buyerDisplayName: string;
  items: CartItem[];
}

export interface OrderState {
  purchases: PurchaseOrder[];
}
