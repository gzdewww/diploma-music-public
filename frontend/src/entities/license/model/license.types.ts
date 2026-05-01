import type { LicenseType } from '@/entities/cart/model/cart.types';

export interface BackendLicenseRecord {
  id: string;
  orderId: string;
  buyerId: string;
  trackId: string;
  licenseType: LicenseType;
  price: number;
  issuedAt: string;
  buyerDisplayName?: string | null;
  producerDisplayName?: string | null;
  trackTitle?: string | null;
  rightsText?: string | null;
}
