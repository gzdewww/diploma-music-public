import { env } from '@/shared/config/env';
import type { LicenseType } from '@/entities/cart/model/cart.types';
import type { LicenseRecord } from '@/entities/order/model/order.types';

interface PurchasedAssetDescriptor {
  id: string;
  label: string;
  delivery: 'instant' | 'download' | 'contract';
}

interface LicenseAccessEnvelope {
  data: {
    licenseFileUrl: string;
    packageManifestUrl: string;
    expiresAt: string;
  };
}

const licenseAssetMap: Record<LicenseType, PurchasedAssetDescriptor[]> = {
  BASIC: [
    { id: 'preview_mp3', label: 'Preview MP3', delivery: 'instant' },
    { id: 'license_pdf', label: 'Лицензия (.pdf)', delivery: 'download' },
  ],
  PREMIUM: [
    { id: 'preview_mp3', label: 'Preview MP3', delivery: 'instant' },
    { id: 'master_wav', label: 'Master WAV', delivery: 'download' },
    { id: 'license_pdf', label: 'Лицензия (.pdf)', delivery: 'download' },
  ],
  EXCLUSIVE: [
    { id: 'preview_mp3', label: 'Preview MP3', delivery: 'instant' },
    { id: 'master_wav', label: 'Master WAV', delivery: 'download' },
    { id: 'stems_zip', label: 'Stems ZIP', delivery: 'download' },
    { id: 'cover_art', label: 'Обложка', delivery: 'download' },
    { id: 'exclusive_contract', label: 'Exclusive условия', delivery: 'contract' },
  ],
};

export const resolvePurchasedAssets = (license: LicenseRecord) => {
  return licenseAssetMap[license.license] ?? licenseAssetMap.BASIC;
};

const requestAccessUrls = async (license: LicenseRecord) => {
  const response = await fetch(`${env.apiBaseUrl}/api/licenses/access-link`, {
    method: 'POST',
    credentials: 'include',
    headers: {
      'Content-Type': 'application/json',
      Accept: 'application/json',
    },
    body: JSON.stringify({
      licenseId: license.id,
      buyerId: license.buyerId,
    }),
  });

  if (!response.ok) {
    throw new Error('Не удалось получить безопасную ссылку на файл лицензии');
  }

  const payload = (await response.json()) as LicenseAccessEnvelope;
  return payload.data;
};

const downloadByUrl = (url: string) => {
  if (typeof window === 'undefined') {
    return;
  }

  const anchor = document.createElement('a');
  anchor.href = url;
  anchor.rel = 'noopener';
  anchor.click();
};

export const downloadLicenseRecordFile = async (license: LicenseRecord) => {
  const access = await requestAccessUrls(license);
  downloadByUrl(access.licenseFileUrl);
};

export const downloadPurchasedPackageManifest = async (license: LicenseRecord) => {
  const access = await requestAccessUrls(license);
  downloadByUrl(access.packageManifestUrl);
};
