export interface LicenseRecord {
  id: string;
  orderId: string;
  buyerId: string;
  trackId: string;
  licenseType: 'BASIC' | 'PREMIUM' | 'EXCLUSIVE';
  price: number;
  issuedAt: string;
}
