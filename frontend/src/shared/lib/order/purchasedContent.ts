import type { LicenseType } from '@/entities/cart/model/cart.types';
import type { LicenseRecord } from '@/entities/order/model/order.types';

interface PurchasedAssetDescriptor {
  id: string;
  label: string;
  delivery: 'instant' | 'download' | 'contract';
}

const licenseAssetMap: Record<LicenseType, PurchasedAssetDescriptor[]> = {
  BASIC: [
    { id: 'preview_mp3', label: 'Preview MP3', delivery: 'instant' },
    { id: 'license_txt', label: 'Лицензия (.txt)', delivery: 'download' },
  ],
  PREMIUM: [
    { id: 'preview_mp3', label: 'Preview MP3', delivery: 'instant' },
    { id: 'master_wav', label: 'Master WAV', delivery: 'download' },
    { id: 'license_txt', label: 'Лицензия (.txt)', delivery: 'download' },
  ],
  EXCLUSIVE: [
    { id: 'preview_mp3', label: 'Preview MP3', delivery: 'instant' },
    { id: 'master_wav', label: 'Master WAV', delivery: 'download' },
    { id: 'stems_zip', label: 'Stems ZIP', delivery: 'download' },
    { id: 'cover_art', label: 'Обложка', delivery: 'download' },
    { id: 'exclusive_contract', label: 'Exclusive условия', delivery: 'contract' },
  ],
};

const sanitizeFileName = (value: string) => {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9а-яё_-]+/gi, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '');
};

const downloadTextFile = (fileName: string, content: string) => {
  if (typeof window === 'undefined') {
    return;
  }

  const blob = new Blob([content], { type: 'text/plain;charset=utf-8' });
  const url = URL.createObjectURL(blob);

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.download = fileName;
  anchor.click();

  window.setTimeout(() => {
    URL.revokeObjectURL(url);
  }, 0);
};

export const resolvePurchasedAssets = (license: LicenseRecord) => {
  return licenseAssetMap[license.license] ?? licenseAssetMap.BASIC;
};

export const downloadLicenseRecordFile = (license: LicenseRecord) => {
  const fileName = `${sanitizeFileName(license.trackTitle)}-${license.license.toLowerCase()}-license.txt`;

  const content = [
    'DIPLOMA MUSIC LICENSE RECORD',
    '',
    `License ID: ${license.id}`,
    `Purchase ID: ${license.purchaseId}`,
    `Issued At: ${license.issuedAt}`,
    '',
    `Buyer: ${license.buyerDisplayName} (${license.buyerId})`,
    `Producer: ${license.producerDisplayName}`,
    `Track: ${license.trackTitle} (${license.trackId})`,
    `License: ${license.license}`,
    `Price: ${license.price} tokens`,
    `Exclusive: ${license.isExclusive ? 'yes' : 'no'}`,
    '',
    'Mock boundary: generated on frontend until backend file service is connected.',
  ].join('\n');

  downloadTextFile(fileName, content);
};

export const downloadPurchasedPackageManifest = (license: LicenseRecord) => {
  const fileName = `${sanitizeFileName(license.trackTitle)}-${license.license.toLowerCase()}-assets-manifest.txt`;
  const assets = resolvePurchasedAssets(license)
    .map((asset) => `- ${asset.label} [${asset.delivery}]`)
    .join('\n');

  const content = [
    'DIPLOMA MUSIC PURCHASED ASSETS',
    '',
    `Track: ${license.trackTitle}`,
    `Producer: ${license.producerDisplayName}`,
    `License: ${license.license}`,
    '',
    'Assets included for this license:',
    assets,
    '',
    'Mock boundary: this manifest represents downloadable content until backend storage links are connected.',
  ].join('\n');

  downloadTextFile(fileName, content);
};
