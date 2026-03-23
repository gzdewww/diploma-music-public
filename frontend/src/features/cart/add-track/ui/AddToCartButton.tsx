import { useAppDispatch } from '@/app/providers/store/hooks';
import { addCartItem } from '@/entities/cart/model/cart.slice';
import type { LicenseType } from '@/entities/cart/model/cart.types';
import type { TrackSummary } from '@/entities/track/model/track.types';
import { Button } from '@/shared/ui/button/Button';

interface AddToCartButtonProps {
  track: TrackSummary;
  license?: LicenseType;
}

export const AddToCartButton = ({
  track,
  license = 'BASIC',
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

  return (
    <Button
      variant='secondary'
      onClick={() => {
        dispatch(
          addCartItem({
            trackId: track.id,
            title: track.title,
            producerDisplayName: track.producerDisplayName,
            license,
            price: resolvePrice(),
          }),
        );
      }}
    >
      В корзину ({resolvePrice()} ток.)
    </Button>
  );
};
