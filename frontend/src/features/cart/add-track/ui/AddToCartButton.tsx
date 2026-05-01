import { useCallback, useMemo, useState } from 'react';
import { IoCart as FiShoppingCart } from 'react-icons/io5';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { addCartItem } from '@/entities/cart/model/cart.slice';
import type { LicenseType } from '@/entities/cart/model/cart.types';
import { selectHasExclusiveSaleForTrack } from '@/entities/order/model/order.selectors';
import type { TrackSummary } from '@/entities/track/model/track.types';
import { licenseComparisonOptions, resolveLicensePrice } from '@/widgets/track-product/model/licenseComparison';
import { IconActionButton } from '@/shared/ui/button/IconActionButton';
import { Button } from '@/shared/ui/button/Button';
import { Modal } from '@/shared/ui/modal/Modal';

interface AddToCartButtonProps {
  track: TrackSummary;
  license?: LicenseType;
  compact?: boolean;
  disabled?: boolean;
}

export const AddToCartButton = ({
  track,
  license,
  compact = false,
  disabled = false,
}: AddToCartButtonProps) => {
  const dispatch = useAppDispatch();
  const isExclusiveSold = useAppSelector(selectHasExclusiveSaleForTrack(track.id));
  const [isPickerOpen, setIsPickerOpen] = useState(false);

  const shouldOpenPicker = license == null;
  const visibleLicense = license ?? 'BASIC';
  const price = resolveLicensePrice(visibleLicense, track.prices);
  const isUnavailable = disabled || track.isArchived || isExclusiveSold;
  const actionLabel = isUnavailable
    ? `Трек ${track.title} временно недоступен для покупки`
    : shouldOpenPicker
      ? `Выбрать лицензию для ${track.title}`
      : `Добавить в корзину: ${visibleLicense}, ${price} токенов`;

  const licenseCards = useMemo(
    () =>
      licenseComparisonOptions.map((option) => ({
        ...option,
        price: resolveLicensePrice(option.id, track.prices),
      })),
    [track.prices],
  );

  const addLicenseToCart = useCallback((licenseToAdd: LicenseType) => {
    if (isUnavailable) {
      return;
    }

    dispatch(
      addCartItem({
        trackId: track.id,
        title: track.title,
        producerDisplayName: track.producerDisplayName,
        license: licenseToAdd,
        price: resolveLicensePrice(licenseToAdd, track.prices),
      }),
    );
  }, [dispatch, isUnavailable, track.id, track.prices, track.producerDisplayName, track.title]);

  const handleAddToCart = useCallback(() => {
    if (isUnavailable) {
      return;
    }

    if (shouldOpenPicker) {
      setIsPickerOpen(true);
      return;
    }

    addLicenseToCart(visibleLicense);
  }, [addLicenseToCart, isUnavailable, shouldOpenPicker, visibleLicense]);

  const picker = (
    <Modal isOpen={isPickerOpen} onClose={() => setIsPickerOpen(false)} title='Выберите лицензию'>
      <div className='license-picker'>
        <p className='page__subtitle'>
          {track.title} • {track.producerDisplayName}
        </p>

        <div className='license-picker__grid'>
          {licenseCards.map((option) => (
            <button
              key={option.id}
              type='button'
              className='license-picker__option license-card'
              onClick={() => {
                addLicenseToCart(option.id);
                setIsPickerOpen(false);
              }}
            >
              <div className='license-card__head'>
                <div>
                  <strong className='license-card__title'>{option.title}</strong>
                  <p className='license-card__tagline'>{option.tagline}</p>
                </div>
                <strong className='license-card__price'>{option.price} ток.</strong>
              </div>

              <ul className='license-card__rights'>
                {option.rights.map((right) => (
                  <li key={right}>{right}</li>
                ))}
              </ul>
            </button>
          ))}
        </div>
      </div>
    </Modal>
  );

  if (compact) {
    return (
      <>
        <IconActionButton
          variant='secondary'
          icon={<FiShoppingCart aria-hidden='true' />}
          label={actionLabel}
          onClick={handleAddToCart}
          disabled={isUnavailable}
        />
        {picker}
      </>
    );
  }

  return (
    <>
      <Button
        variant='secondary'
        startIcon={<FiShoppingCart aria-hidden='true' />}
        onClick={handleAddToCart}
        disabled={isUnavailable}
      >
        {isUnavailable ? 'Недоступно' : shouldOpenPicker ? 'Выбрать лицензию' : `${visibleLicense} · ${price} ток.`}
      </Button>
      {picker}
    </>
  );
};
