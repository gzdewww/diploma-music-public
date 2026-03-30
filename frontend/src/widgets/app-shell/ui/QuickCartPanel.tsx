import { FiShoppingBag, FiTrash2 } from 'react-icons/fi';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { removeCartItem } from '@/entities/cart/model/cart.slice';
import { selectCartCount, selectCartItems, selectCartTotal } from '@/entities/cart/model/cart.selectors';
import { Drawer } from '@/shared/ui/drawer/Drawer';

interface QuickCartPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export const QuickCartPanel = ({ isOpen, onClose }: QuickCartPanelProps) => {
  const dispatch = useAppDispatch();
  const items = useAppSelector(selectCartItems);
  const total = useAppSelector(selectCartTotal);
  const count = useAppSelector(selectCartCount);

  return (
    <Drawer isOpen={isOpen} onClose={onClose} title='Быстрая корзина' position='right'>
      <div className='quick-cart'>
        <div className='quick-cart__meta row row--between'>
          <span>{count} позиций</span>
          <strong>{total} ток.</strong>
        </div>

        {items.length === 0 ? <p className='page__subtitle'>Корзина пока пуста.</p> : null}

        {items.map((item) => (
          <article key={`${item.trackId}-${item.license}`} className='quick-cart__item row row--between'>
            <div>
              <strong>{item.title}</strong>
              <div className='page__subtitle'>{item.license} • {item.producerDisplayName}</div>
            </div>
            <div className='row'>
              <span>{item.price}</span>
              <button
                type='button'
                className='button button--ghost button--icon-only'
                aria-label='Удалить из корзины'
                onClick={() => dispatch(removeCartItem({ trackId: item.trackId, license: item.license }))}
              >
                <span className='button__content'>
                  <span className='button__icon'><FiTrash2 aria-hidden='true' /></span>
                </span>
              </button>
            </div>
          </article>
        ))}

        <div className='quick-cart__actions'>
          <Link className='button button--ghost' to='/cart' onClick={onClose}>
            <span className='button__content'>
              <span className='button__label'>Открыть корзину</span>
            </span>
          </Link>
          <Link className='button button--primary' to='/checkout' onClick={onClose}>
            <span className='button__content'>
              <span className='button__icon'><FiShoppingBag aria-hidden='true' /></span>
              <span className='button__label'>Купить сейчас</span>
            </span>
          </Link>
        </div>
      </div>
    </Drawer>
  );
};
