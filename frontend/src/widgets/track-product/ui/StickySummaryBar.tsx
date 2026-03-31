import type { LicenseType } from '@/entities/cart/model/cart.types';

interface StickySummaryBarProps {
  visible: boolean;
  title: string;
  selectedLicense: LicenseType;
  selectedPrice: number;
  isUnavailable: boolean;
  onBuyNow: () => void;
}

export const StickySummaryBar = ({
  visible,
  title,
  selectedLicense,
  selectedPrice,
  isUnavailable,
  onBuyNow,
}: StickySummaryBarProps) => {
  if (!visible) {
    return null;
  }

  return (
    <section className='sticky-summary-bar'>
      <div className='sticky-bar-container sticky-summary-bar__inner'>
        <div className='sticky-summary-bar__summary'>
          <strong>{title}</strong>
          <small className='page__subtitle'>
            {selectedLicense} • {selectedPrice} ток.
          </small>
        </div>

        <button
          type='button'
          className='button button--primary'
          disabled={isUnavailable}
          onClick={onBuyNow}
        >
          <span className='button__content'>
            <span className='button__label'>Купить</span>
          </span>
        </button>
      </div>
    </section>
  );
};
