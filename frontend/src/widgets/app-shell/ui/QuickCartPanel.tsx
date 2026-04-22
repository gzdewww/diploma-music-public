import { IoArrowForward as FiArrowRight, IoBagHandleSharp as FiShoppingBag, IoTrashBin as FiTrash2 } from 'react-icons/io5';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { removeCartItem } from '@/entities/cart/model/cart.slice';
import {
  selectCartCount,
  selectCartItems,
  selectCartTotal,
} from '@/entities/cart/model/cart.selectors';
import { IconActionButton } from '@/shared/ui/button/IconActionButton';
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
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title='Быстрая корзина'
      position='right'
      panelClassName='drawer-panel--glass'
    >
      <section className='quick-cart'>
        <div className='quick-cart__meta row row--between'>
          <span>{count} позиций</span>
          <strong>{total} ток.</strong>
        </div>

        {items.length === 0 ? (
          <article className='panel empty-state'>
            <strong>Корзина пока пустая</strong>
            <p className='page__subtitle'>Добавьте треки из каталога или из быстрого просмотра.</p>
            <Link className='button button--ghost' to='/catalog' onClick={onClose}>
              <span className='button__content'>
                <span className='button__label'>Перейти в каталог</span>
              </span>
            </Link>
          </article>
        ) : (
          items.map((item) => (
            <article
              key={`${item.trackId}-${item.license}`}
              className='quick-cart__item row row--between'
            >
              <div>
                <strong>{item.title}</strong>
                <div className='page__subtitle'>
                  {item.license} • {item.producerDisplayName}
                </div>
              </div>

              <div className='row'>
                <strong>{item.price}</strong>
                <IconActionButton
                  variant='danger'
                  icon={<FiTrash2 aria-hidden='true' />}
                  label={`Удалить ${item.title} из корзины`}
                  onClick={() =>
                    dispatch(removeCartItem({ trackId: item.trackId, license: item.license }))
                  }
                />
              </div>
            </article>
          ))
        )}

        {items.length > 0 ? (
          <div className='quick-cart__actions'>
            <Link className='button button--ghost' to='/cart' onClick={onClose}>
              <span className='button__content'>
                <span className='button__label'>Подробно в корзине</span>
              </span>
            </Link>
            <Link className='button button--primary' to='/checkout' onClick={onClose}>
              <span className='button__content'>
                <span className='button__icon'>
                  <FiShoppingBag aria-hidden='true' />
                </span>
                <span className='button__label'>Купить сейчас</span>
              </span>
            </Link>
            <Link className='button button--ghost' to='/checkout' onClick={onClose}>
              <span className='button__content'>
                <span className='button__label'>Оформить позже</span>
                <span className='button__icon'>
                  <FiArrowRight aria-hidden='true' />
                </span>
              </span>
            </Link>
          </div>
        ) : null}
      </section>
    </Drawer>
  );
};

