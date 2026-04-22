import { useCallback, useMemo } from 'react';
import { IoBagHandleSharp as FiShoppingBag, IoTrash as FiTrash, IoTrashBin as FiTrash2 } from 'react-icons/io5';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { clearCart, removeCartItem } from '@/entities/cart/model/cart.slice';
import type { LicenseType } from '@/entities/cart/model/cart.types';
import { selectCartCount, selectCartItems, selectCartTotal } from '@/entities/cart/model/cart.selectors';
import { selectPurchases } from '@/entities/order/model/order.selectors';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { Button } from '@/shared/ui/button/Button';
import { IconActionButton } from '@/shared/ui/button/IconActionButton';
import { EmptyState } from '@/shared/ui/states/EmptyState';

export const CartPage = () => {
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const items = useAppSelector(selectCartItems);
  const total = useAppSelector(selectCartTotal);
  const count = useAppSelector(selectCartCount);
  const user = useAppSelector(selectSessionUser);
  const purchases = useAppSelector(selectPurchases);

  const exclusiveSoldTrackIds = useMemo(() => {
    const ids = new Set<string>();

    purchases.forEach((purchase) => {
      purchase.items.forEach((item) => {
        if (item.license === 'EXCLUSIVE') {
          ids.add(item.trackId);
        }
      });
    });

    return ids;
  }, [purchases]);

  const hasExclusiveConflict = useMemo(
    () => items.some((item) => exclusiveSoldTrackIds.has(item.trackId)),
    [exclusiveSoldTrackIds, items],
  );

  const handleClearCart = useCallback(() => {
    dispatch(clearCart());
  }, [dispatch]);

  const handleRemoveItem = useCallback(
    (trackId: string, license: LicenseType) => {
      dispatch(removeCartItem({ trackId, license }));
    },
    [dispatch],
  );

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Корзина</h1>
        <p className='page__subtitle'>Проверьте позиции и сумму перед оформлением покупки.</p>
      </header>

      {items.length === 0 ? <EmptyState title='Корзина пуста' description='Добавьте треки из каталога или из окна быстрого просмотра.' /> : null}

      {items.length > 0 ? (
        <section className='cart-layout'>
          <div className='cart-layout__items panel grid'>
            {items.map((item) => {
              const isExclusiveSold = exclusiveSoldTrackIds.has(item.trackId);

              return (
                <article key={`${item.trackId}-${item.license}`} className='row row--between cart-item'>
                  <div>
                    <strong>{item.title}</strong>
                    <div className='page__subtitle'>
                      {item.producerDisplayName} • {item.license}
                    </div>
                    {isExclusiveSold ? (
                      <small className='form-hint form-hint--danger'>Трек уже продан по Exclusive.</small>
                    ) : null}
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
                </article>
              );
            })}
          </div>

          <aside className='cart-layout__summary panel'>
            <h2 className='page-section__title page-section__title--compact'>Итог</h2>
            <div className='grid'>
              <div className='row row--between'>
                <span>Позиции</span>
                <strong>{count}</strong>
              </div>
              <div className='row row--between'>
                <span>Сумма</span>
                <strong className='cart-total-value'>{total} ток.</strong>
              </div>
              <div className='row row--between'>
                <span>Ваш баланс</span>
                <strong>{user?.tokenBalance ?? 0} ток.</strong>
              </div>
            </div>

            {user && user.tokenBalance < total ? (
              <small className='form-hint form-hint--danger'>Недостаточно токенов для покупки.</small>
            ) : null}
            {hasExclusiveConflict ? (
              <small className='form-hint form-hint--danger'>
                В корзине есть треки с уже проданной Exclusive-лицензией. Удалите их перед оформлением.
              </small>
            ) : null}

            <div className='grid cart-summary__actions'>
              <Button
                startIcon={<FiShoppingBag aria-hidden='true' />}
                disabled={!user || user.tokenBalance < total || hasExclusiveConflict}
                onClick={() => navigate('/checkout')}
              >
                Оформить
              </Button>
              <Button variant='ghost' startIcon={<FiTrash aria-hidden='true' />} onClick={handleClearCart}>
                Очистить корзину
              </Button>
            </div>
          </aside>
        </section>
      ) : null}
    </main>
  );
};
