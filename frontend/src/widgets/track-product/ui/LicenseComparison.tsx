import { useState } from 'react';
import type { LicenseType } from '@/entities/cart/model/cart.types';
import type { TrackPriceTable } from '@/entities/track/model/track.types';
import { Button } from '@/shared/ui/button/Button';
import { Modal } from '@/shared/ui/modal/Modal';
import {
  licenseComparisonOptions,
  resolveLicensePrice,
} from '@/widgets/track-product/model/licenseComparison';

interface LicenseComparisonProps {
  prices: TrackPriceTable;
  selectedLicense: LicenseType;
  onSelectLicense: (license: LicenseType) => void;
}

export const LicenseComparison = ({
  prices,
  selectedLicense,
  onSelectLicense,
}: LicenseComparisonProps) => {
  const [isDetailsOpen, setIsDetailsOpen] = useState(false);

  return (
    <section className='panel track-licensing'>
      <div className='track-licensing__head'>
        <h2 className='page-section__title'>Лицензионная стратегия</h2>
        <p className='page__subtitle'>
          Сравните сценарии использования и выберите уровень контроля под релиз.
        </p>
      </div>

      <div className='license-grid'>
        {licenseComparisonOptions.map((option) => {
          const price = resolveLicensePrice(option.id, prices);

          return (
            <article
              key={option.id}
              className={`license-card ${selectedLicense === option.id ? 'license-card--active' : ''}`}
              role='button'
              tabIndex={0}
              onClick={() => onSelectLicense(option.id)}
              onKeyDown={(event) => {
                if (event.key === 'Enter' || event.key === ' ') {
                  event.preventDefault();
                  onSelectLicense(option.id);
                }
              }}
            >
              <div className='license-card__head'>
                <div>
                  <strong className='license-card__title'>{option.title}</strong>
                  <p className='license-card__tagline'>{option.tagline}</p>
                </div>
                <strong className='license-card__price'>{price} ток.</strong>
              </div>

              <ul className='license-card__rights'>
                {option.rights.map((right) => (
                  <li key={right}>{right}</li>
                ))}
              </ul>

              <small className='license-card__state'>
                {selectedLicense === option.id ? 'Выбрано' : 'Нажмите для выбора'}
              </small>
            </article>
          );
        })}
      </div>

      <article className='license-explain'>
        <strong>Лицензионная логика</strong>
        <p className='page__subtitle'>
          Basic для быстрой проверки материала, Premium для основных коммерческих релизов,
          Exclusive когда нужен полный контроль и снятие бита с витрины.
        </p>

        <Button type='button' variant='ghost' onClick={() => setIsDetailsOpen(true)}>
          Подробнее
        </Button>
      </article>

      <Modal isOpen={isDetailsOpen} onClose={() => setIsDetailsOpen(false)} title='Подробно по лицензиям'>
        <section className='license-details'>
          {licenseComparisonOptions.map((option) => (
            <article key={option.id} className='license-details__card'>
              <header className='license-details__head'>
                <strong>{option.title}</strong>
                <span className='track-meta-pill'>{resolveLicensePrice(option.id, prices)} ток.</span>
              </header>

              <p className='page__subtitle'>{option.tagline}</p>

              <div className='license-details__columns'>
                <div className='license-details__column'>
                  <small>Что можно</small>
                  <ul>
                    {option.usageNotes.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                </div>

                <div className='license-details__column'>
                  <small>Ограничения</small>
                  <ul>
                    {option.limitations.map((note) => (
                      <li key={note}>{note}</li>
                    ))}
                  </ul>
                </div>
              </div>
            </article>
          ))}
        </section>
      </Modal>
    </section>
  );
};
