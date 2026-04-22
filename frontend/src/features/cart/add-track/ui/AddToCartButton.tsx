import { useCallback } from 'react';
import { IoCart as FiShoppingCart } from 'react-icons/io5';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { addCartItem } from '@/entities/cart/model/cart.slice';
import type { LicenseType } from '@/entities/cart/model/cart.types';
import { selectHasExclusiveSaleForTrack } from '@/entities/order/model/order.selectors';
import type { TrackSummary } from '@/entities/track/model/track.types';
import { IconActionButton } from '@/shared/ui/button/IconActionButton';
import { Button } from '@/shared/ui/button/Button';

interface AddToCartButtonProps {
  track: TrackSummary;
  license?: LicenseType;
  compact?: boolean;
  disabled?: boolean;
}

export const AddToCartButton = ({
  track,
  license = 'BASIC',
  compact = false,
  disabled = false,
}: AddToCartButtonProps) => {
  const dispatch = useAppDispatch();
  const isExclusiveSold = useAppSelector(selectHasExclusiveSaleForTrack(track.id));

  const resolvePrice = () => {
    if (license === 'PREMIUM') {
      return track.prices.premium;
    }

    if (license === 'EXCLUSIVE') {
      return track.prices.exclusive;
    }

    return track.prices.basic;
  };

  const price = resolvePrice();
  const isUnavailable = disabled || track.isArchived || isExclusiveSold;
  const actionLabel = isUnavailable
    ? `Трек ${track.title} временно недоступен для покупки`
    : `Добавить в корзину: ${license}, ${price} токенов`;

  const handleAddToCart = useCallback(() => {
    if (isUnavailable) {
      return;
    }

    dispatch(
      addCartItem({
        trackId: track.id,
        title: track.title,
        producerDisplayName: track.producerDisplayName,
        license,
        price,
      }),
    );
  }, [dispatch, isUnavailable, license, price, track.id, track.producerDisplayName, track.title]);

  if (compact) {
    return (
      <IconActionButton
        variant='secondary'
        icon={<FiShoppingCart aria-hidden='true' />}
        label={actionLabel}
        onClick={handleAddToCart}
        disabled={isUnavailable}
      />
    );
  }

  return (
    <Button
      variant='secondary'
      startIcon={<FiShoppingCart aria-hidden='true' />}
      onClick={handleAddToCart}
      disabled={isUnavailable}
    >
      {isUnavailable ? 'Недоступно' : `${license} · ${price} ток.`}
    </Button>
  );
};

