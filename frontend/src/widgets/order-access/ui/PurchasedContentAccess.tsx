import {
  IoArrowForward as FiArrowUpRight,
  IoCloudDownload as FiDownload,
  IoCube as FiPackage,
  IoDocumentText as FiFileText,
} from 'react-icons/io5';
import { PiPlayFill as FiPlay } from 'react-icons/pi';
import { Link } from 'react-router-dom';
import type { LicenseRecord } from '@/entities/order/model/order.types';
import { getTrackPath } from '@/shared/lib/marketplaceLinks';
import {
  downloadLicenseRecordFile,
  downloadPurchasedPackageManifest,
  downloadPurchasedTrackFile,
  resolvePurchasedAssets,
} from '@/shared/lib/order/purchasedContent';
import { Button } from '@/shared/ui/button/Button';

interface PurchasedContentAccessProps {
  licenses: LicenseRecord[];
  title?: string;
  subtitle?: string;
  emptyMessage?: string;
  limit?: number;
}

export const PurchasedContentAccess = ({
  licenses,
  title = 'Доступ к купленному контенту',
  subtitle = 'Откройте трек, скачайте лицензию и пакет материалов по покупке.',
  emptyMessage = 'После первой покупки здесь появится доступ к материалам.',
  limit = 8,
}: PurchasedContentAccessProps) => {
  const entries = licenses.slice(0, limit);

  return (
    <section className='purchased-content'>
      <div className='purchased-content__head'>
        <h3 className='page-section__title'>{title}</h3>
        <p className='page__subtitle'>{subtitle}</p>
      </div>

      {entries.length === 0 ? (
        <p className='page__subtitle'>{emptyMessage}</p>
      ) : (
        <div className='purchased-content__list'>
          {entries.map((license) => {
            const assets = resolvePurchasedAssets(license);

            return (
              <article key={license.id} className='purchased-content__item'>
                <div className='purchased-content__meta'>
                  <div>
                    <strong>{license.trackTitle}</strong>
                    <p className='page__subtitle'>
                      {license.producerDisplayName} • {license.license} • {license.price} ток.
                    </p>
                  </div>

                  <small className='page__subtitle'>
                    {new Date(license.issuedAt).toLocaleString('ru-RU')}
                  </small>
                </div>

                <div className='track-card__meta'>
                  {assets.map((asset) => (
                    <span key={`${license.id}-${asset.id}`} className='track-meta-pill'>
                      {asset.label}
                    </span>
                  ))}
                </div>

                <div className='purchased-content__actions'>
                  <Link className='button button--secondary' to={getTrackPath(license.trackId)}>
                    <span className='button__content'>
                      <span className='button__icon'>
                        <FiPlay aria-hidden='true' />
                      </span>
                      <span className='button__label'>Открыть трек</span>
                    </span>
                  </Link>

                  <Button
                    type='button'
                    variant='secondary'
                    startIcon={<FiDownload aria-hidden='true' />}
                    onClick={() => void downloadPurchasedTrackFile(license)}
                  >
                    Скачать трек
                  </Button>

                  <Button
                    type='button'
                    variant='ghost'
                    startIcon={<FiFileText aria-hidden='true' />}
                    onClick={() => void downloadLicenseRecordFile(license)}
                  >
                    Скачать лицензию
                  </Button>

                  <Button
                    type='button'
                    variant='ghost'
                    startIcon={<FiPackage aria-hidden='true' />}
                    onClick={() => void downloadPurchasedPackageManifest(license)}
                  >
                    Скачать пакет
                  </Button>

                  <Link className='button button--ghost' to={getTrackPath(license.trackId)}>
                    <span className='button__content'>
                      <span className='button__icon'>
                        <FiArrowUpRight aria-hidden='true' />
                      </span>
                      <span className='button__label'>Ознакомиться</span>
                    </span>
                  </Link>
                </div>

                <small className='purchased-content__note'>
                  Файлы выдаются через backend endpoint с временными безопасными ссылками.
                </small>
              </article>
            );
          })}
        </div>
      )}
    </section>
  );
};
