export type LicenseType = 'BASIC' | 'PREMIUM' | 'EXCLUSIVE';

export interface CartItem {
  trackId: string;
  title: string;
  producerDisplayName: string;
  license: LicenseType;
  price: number;
}

export interface CartState {
  items: CartItem[];
}
