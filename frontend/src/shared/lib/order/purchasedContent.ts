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

interface TrackEnvelope {
  data: {
    title: string;
    previewUrl: string;
  };
}

const licenseAssetMap: Record<LicenseType, PurchasedAssetDescriptor[]> = {
  BASIC: [
    { id: 'preview_mp3', label: 'Preview MP3', delivery: 'download' },
    { id: 'license_pdf', label: 'Лицензия (.pdf)', delivery: 'download' },
  ],
  PREMIUM: [
    { id: 'preview_mp3', label: 'Preview MP3', delivery: 'download' },
    { id: 'master_wav', label: 'Master WAV', delivery: 'download' },
    { id: 'license_pdf', label: 'Лицензия (.pdf)', delivery: 'download' },
  ],
  EXCLUSIVE: [
    { id: 'preview_mp3', label: 'Preview MP3', delivery: 'download' },
    { id: 'master_wav', label: 'Master WAV', delivery: 'download' },
    { id: 'stems_zip', label: 'Stems ZIP', delivery: 'download' },
    { id: 'cover_art', label: 'Обложка', delivery: 'download' },
    { id: 'exclusive_contract', label: 'Exclusive условия', delivery: 'contract' },
  ],
};

export const resolvePurchasedAssets = (license: LicenseRecord) => {
  return licenseAssetMap[license.license] ?? licenseAssetMap.BASIC;
};

const apiBaseUrl = () => env.apiBaseUrl.replace(/\/+$/, '');

const withApiBase = (path: string) => `${apiBaseUrl()}${path.startsWith('/') ? path : `/${path}`}`;

const resolveDownloadUrl = (url: string) => {
  if (!url) {
    return url;
  }

  if (url.startsWith('/api/')) {
    return withApiBase(url);
  }

  try {
    const parsed = new URL(url, typeof window === 'undefined' ? 'http://localhost' : window.location.origin);
    if (parsed.pathname.startsWith('/api/')) {
      return withApiBase(`${parsed.pathname}${parsed.search}${parsed.hash}`);
    }
  } catch {
    // Keep non-URL values as-is.
  }

  return url;
};

const sanitizeFileName = (value: string) => {
  const cleaned = value.trim().replace(/[\\/:*?"<>|]+/g, '-').replace(/\s+/g, ' ');
  return cleaned || 'download';
};

const inferExtension = (url: string, fallback: string) => {
  try {
    const parsed = new URL(resolveDownloadUrl(url), typeof window === 'undefined' ? 'http://localhost' : window.location.origin);
    const match = parsed.pathname.match(/\.([a-z0-9]{2,8})$/i);
    return match?.[1] ? `.${match[1].toLowerCase()}` : fallback;
  } catch {
    return fallback;
  }
};

const downloadByUrl = async (url: string, fileName: string) => {
  if (typeof window === 'undefined') {
    return;
  }

  const response = await fetch(resolveDownloadUrl(url), {
    credentials: 'include',
  });

  if (!response.ok) {
    throw new Error('Не удалось скачать файл');
  }

  const blob = await response.blob();
  const objectUrl = window.URL.createObjectURL(blob);
  const anchor = document.createElement('a');
  anchor.href = objectUrl;
  anchor.download = fileName;
  anchor.rel = 'noopener';
  document.body.append(anchor);
  anchor.click();
  anchor.remove();
  window.setTimeout(() => window.URL.revokeObjectURL(objectUrl), 1000);
};

const requestAccessUrls = async (license: LicenseRecord) => {
  const response = await fetch(withApiBase('/api/licenses/access-links'), {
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

const requestTrackPreviewUrl = async (license: LicenseRecord) => {
  const response = await fetch(withApiBase(`/api/tracks/${license.trackId}`), {
    credentials: 'include',
    headers: {
      Accept: 'application/json',
    },
  });

  if (!response.ok) {
    throw new Error('Не удалось получить файл купленного трека');
  }

  const payload = (await response.json()) as TrackEnvelope;
  return payload.data.previewUrl;
};

export const downloadPurchasedTrackFile = async (license: LicenseRecord) => {
  const previewUrl = await requestTrackPreviewUrl(license);
  const extension = inferExtension(previewUrl, '.mp3');
  await downloadByUrl(previewUrl, `${sanitizeFileName(license.trackTitle)}-${license.license}${extension}`);
};

export const downloadLicenseRecordFile = async (license: LicenseRecord) => {
  const access = await requestAccessUrls(license);
  await downloadByUrl(access.licenseFileUrl, `license-${sanitizeFileName(license.trackTitle)}-${license.license}.pdf`);
};

export const downloadPurchasedPackageManifest = async (license: LicenseRecord) => {
  const access = await requestAccessUrls(license);
  await downloadByUrl(access.packageManifestUrl, `package-${sanitizeFileName(license.trackTitle)}-${license.license}.txt`);
};
