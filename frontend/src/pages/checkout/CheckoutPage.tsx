import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { clearCart } from '@/entities/cart/model/cart.slice';
import { selectCartItems, selectCartTotal } from '@/entities/cart/model/cart.selectors';
import { addPurchase } from '@/entities/order/model/order.slice';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { updateTokenBalance } from '@/entities/session/model/session.slice';
import { Button } from '@/shared/ui/button/Button';
import { EmptyState } from '@/shared/ui/states/EmptyState';

export const CheckoutPage = () => {
  const [isSuccess, setIsSuccess] = useState(false);
  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector(selectSessionUser);
  const items = useAppSelector(selectCartItems);
  const total = useAppSelector(selectCartTotal);

  const hasEnoughTokens = (user?.tokenBalance ?? 0) >= total;

  const canCheckout = useMemo(
    () => Boolean(user && items.length > 0 && hasEnoughTokens),
    [hasEnoughTokens, items.length, user],
  );

  const handleCheckout = () => {
    if (!user || !canCheckout) {
      return;
    }

    dispatch(
      addPurchase({
        id: `ord-${Date.now()}`,
        createdAt: new Date().toISOString(),
        total,
        buyerId: user.id,
        buyerDisplayName: user.displayName,
        items,
      }),
    );

    dispatch(updateTokenBalance(user.tokenBalance - total));
    dispatch(clearCart());
    setIsSuccess(true);
  };

  if (items.length === 0 && !isSuccess) {
    return (
      <main className='page'>
        <header className='page__header'>
          <h1 className='page__title'>Оформление заказа</h1>
        </header>
        <EmptyState title='Корзина пуста' description='Добавьте треки в корзину перед оформлением.' />
      </main>
    );
  }

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Оформление заказа</h1>
        <p className='page__subtitle'>Проверьте состав заказа и подтвердите покупку лицензий.</p>
      </header>

      {isSuccess ? (
        <section className='panel grid'>
          <strong>Покупка успешно завершена</strong>
          <p className='page__subtitle'>Лицензии добавлены в ваш кабинет. Баланс обновлён.</p>
          <div className='row'>
            <Button onClick={() => navigate('/profile')}>Перейти в кабинет</Button>
            <Button variant='ghost' onClick={() => navigate('/catalog')}>Вернуться в каталог</Button>
          </div>
        </section>
      ) : (
        <section className='panel grid'>
          {items.map((item) => (
            <article key={`${item.trackId}-${item.license}`} className='row row--between'>
              <div>
                <strong>{item.title}</strong>
                <div className='page__subtitle'>{item.producerDisplayName} • {item.license}</div>
              </div>
              <strong>{item.price} ток.</strong>
            </article>
          ))}

          <hr className='divider' />

          <div className='row row--between'>
            <strong className='cart-total-value'>Итого: {total} ток.</strong>
            <span>Баланс: {user?.tokenBalance ?? 0} ток.</span>
          </div>

          {!hasEnoughTokens ? (
            <small className='form-hint form-hint--danger'>Недостаточно токенов для покупки.</small>
          ) : null}

          <Button disabled={!canCheckout} onClick={handleCheckout}>Подтвердить покупку</Button>
        </section>
      )}
    </main>
  );
};


