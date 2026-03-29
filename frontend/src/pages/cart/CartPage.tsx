import { useCallback } from 'react';
import { FiShoppingBag, FiTrash, FiTrash2 } from 'react-icons/fi';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { clearCart, removeCartItem } from '@/entities/cart/model/cart.slice';
import { selectCartItems, selectCartTotal } from '@/entities/cart/model/cart.selectors';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { Button } from '@/shared/ui/button/Button';
import { IconActionButton } from '@/shared/ui/button/IconActionButton';
import { EmptyState } from '@/shared/ui/states/EmptyState';

export const CartPage = () => {
  const dispatch = useAppDispatch();
  const items = useAppSelector(selectCartItems);
  const total = useAppSelector(selectCartTotal);
  const user = useAppSelector(selectSessionUser);

  const handleClearCart = useCallback(() => {
    dispatch(clearCart());
  }, [dispatch]);

  const handleRemoveItem = useCallback(
    (trackId: string, license: (typeof items)[number]['license']) => {
      dispatch(removeCartItem({ trackId, license }));
    },
    [dispatch],
  );

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Корзина</h1>
        <p className='page__subtitle'>
          P0: добавление/удаление и сохранение корзины между сессиями.
        </p>
      </header>

      {items.length === 0 ? <EmptyState title='Корзина пуста' /> : null}

      {items.length > 0 ? (
        <section className='panel grid'>
          {items.map((item) => (
            <div key={`${item.trackId}-${item.license}`} className='row row--between cart-item'>
              <div>
                <strong>{item.title}</strong>
                <div className='page__subtitle'>
                  {item.producerDisplayName} | {item.license}
                </div>
              </div>

              <div className='row'>
                <span>{item.price} ток.</span>
                <IconActionButton
                  variant='danger'
                  icon={<FiTrash2 aria-hidden='true' />}
                  label={`Удалить ${item.title} из корзины`}
                  onClick={() => handleRemoveItem(item.trackId, item.license)}
                />
              </div>
            </div>
          ))}

          <hr style={{ border: 0, borderTop: '1px solid var(--color-border)' }} />

          <div className='row row--between'>
            <strong>Итого: {total} ток.</strong>
            <div className='row'>
              <Button variant='ghost' startIcon={<FiTrash aria-hidden='true' />} onClick={handleClearCart}>
                Очистить
              </Button>
              <Button
                startIcon={<FiShoppingBag aria-hidden='true' />}
                disabled={!user || user.tokenBalance < total}
              >
                Оформить (mock)
              </Button>
            </div>
          </div>

          {user && user.tokenBalance < total ? (
            <small style={{ color: 'var(--color-danger)' }}>
              Недостаточно токенов для покупки.
            </small>
          ) : null}
        </section>
      ) : null}
    </main>
  );
};
