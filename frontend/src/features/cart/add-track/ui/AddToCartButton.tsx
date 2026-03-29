import { useCallback } from 'react';
import { FiShoppingCart } from 'react-icons/fi';
import { useAppDispatch } from '@/app/providers/store/hooks';
import { addCartItem } from '@/entities/cart/model/cart.slice';
import type { LicenseType } from '@/entities/cart/model/cart.types';
import type { TrackSummary } from '@/entities/track/model/track.types';
import { IconActionButton } from '@/shared/ui/button/IconActionButton';
import { Button } from '@/shared/ui/button/Button';

interface AddToCartButtonProps {
  track: TrackSummary;
  license?: LicenseType;
  compact?: boolean;
}

export const AddToCartButton = ({
  track,
  license = 'BASIC',
  compact = false,
}: AddToCartButtonProps) => {
  const dispatch = useAppDispatch();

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
  const actionLabel = `Добавить в корзину: ${license}, ${price} токенов`;

  const handleAddToCart = useCallback(() => {
    dispatch(
      addCartItem({
        trackId: track.id,
        title: track.title,
        producerDisplayName: track.producerDisplayName,
        license,
        price,
      }),
    );
  }, [dispatch, license, price, track.id, track.producerDisplayName, track.title]);

  if (compact) {
    return (
      <IconActionButton
        variant='secondary'
        icon={<FiShoppingCart aria-hidden='true' />}
        label={actionLabel}
        onClick={handleAddToCart}
      />
    );
  }

  return (
    <Button
      variant='secondary'
      startIcon={<FiShoppingCart aria-hidden='true' />}
      onClick={handleAddToCart}
    >
      {`${license} · ${price} ток.`}
    </Button>
  );
};
