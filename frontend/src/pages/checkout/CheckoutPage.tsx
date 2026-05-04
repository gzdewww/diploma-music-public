import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { clearCart } from '@/entities/cart/model/cart.slice';
import { selectCartItems, selectCartTotal } from '@/entities/cart/model/cart.selectors';
import { useLazyGetLicensesQuery } from '@/entities/license/api/licenses.api';
import { useCheckoutMutation } from '@/entities/order/api/orders.api';
import type { LicenseRecord } from '@/entities/order/model/order.types';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { Button } from '@/shared/ui/button/Button';
import { EmptyState } from '@/shared/ui/states/EmptyState';
import { PurchasedContentAccess } from '@/widgets/order-access/ui/PurchasedContentAccess';
import { licenseComparisonOptions } from '@/widgets/track-product/model/licenseComparison';

export const CheckoutPage = () => {
  const [isSuccess, setIsSuccess] = useState(false);
  const [isProcessing, setIsProcessing] = useState(false);
  const [createdLicenses, setCreatedLicenses] = useState<LicenseRecord[]>([]);
  const [checkoutError, setCheckoutError] = useState<string | null>(null);

  const dispatch = useAppDispatch();
  const navigate = useNavigate();
  const user = useAppSelector(selectSessionUser);
  const items = useAppSelector(selectCartItems);
  const total = useAppSelector(selectCartTotal);
  const [checkout] = useCheckoutMutation();
  const [loadLicenses] = useLazyGetLicensesQuery();

  const hasEnoughTokens = (user?.tokenBalance ?? 0) >= total;

  const canCheckout = useMemo(
    () =>
      Boolean(user && items.length > 0 && hasEnoughTokens && !isProcessing),
    [hasEnoughTokens, isProcessing, items.length, user],
  );

  const handleCheckout = async () => {
    if (!user || !canCheckout) {
      return;
    }

    setIsProcessing(true);
    setCheckoutError(null);

    try {
      const checkoutOrder = await checkout({
        targetBuyerId: user.id,
        buyerDisplayName: user.displayName,
        total,
        items: items.map((item) => ({
          trackId: item.trackId,
          trackTitle: item.title,
          producerDisplayName: item.producerDisplayName,
          licenseType: item.license,
          price: item.price,
          rights: licenseComparisonOptions.find((option) => option.id === item.license)?.rights ?? [],
        })),
      }).unwrap();

      const purchaseId = checkoutOrder.id;

      const loadedLicenses = await loadLicenses({ targetBuyerId: user.id }, true).unwrap();
      const licenses = loadedLicenses.filter((license) => license.purchaseId === purchaseId);

      dispatch(clearCart());

      setCreatedLicenses(licenses);
      setIsSuccess(true);
    } catch {
      setCheckoutError('Не удалось оформить покупку. Проверьте баланс и попробуйте снова.');
    } finally {
      setIsProcessing(false);
    }
  };

  if (items.length === 0 && !isSuccess) {
    return (
      <main className='page'>
        <header className='page__header'>
          <h1 className='page__title'>Оформление</h1>
        </header>
        <EmptyState title='Корзина пуста' description='Добавьте треки в корзину перед оформлением.' />
      </main>
    );
  }

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title'>Оформление</h1>
        <p className='page__subtitle'>Проверьте заказ и подтвердите покупку лицензий.</p>
      </header>

      {isSuccess ? (
        <section className='panel grid'>
          <strong>Покупка завершена</strong>
          <p className='page__subtitle'>
            Лицензии сформированы, транзакции записаны, баланс обновлён.
          </p>

          <PurchasedContentAccess
            licenses={createdLicenses}
            title='Приобретённый контент'
            subtitle='Откройте треки и скачайте лицензии/пакетные файлы после покупки.'
            emptyMessage='Лицензии доступны в истории профиля.'
            limit={12}
          />

          <div className='row'>
            <Button onClick={() => navigate('/profile')}>Открыть кабинет</Button>
            <Button variant='ghost' onClick={() => navigate('/catalog')}>
              Вернуться в каталог
            </Button>
          </div>
        </section>
      ) : (
        <section className='panel grid'>
          {items.map((item) => (
            <article key={`${item.trackId}-${item.license}`} className='row row--between'>
              <div>
                <strong>{item.title}</strong>
                <div className='page__subtitle'>
                  {item.producerDisplayName} • {item.license}
                </div>
              </div>
              <strong>{item.price} токенов</strong>
            </article>
          ))}

          <hr className='divider' />

          <div className='row row--between'>
            <strong className='cart-total-value'>Итого: {total} токенов</strong>
            <span>Баланс: {user?.tokenBalance ?? 0} токенов</span>
          </div>

          {!hasEnoughTokens ? (
            <small className='form-hint form-hint--danger'>Недостаточно токенов для оформления.</small>
          ) : null}

          {checkoutError ? <small className='form-hint form-hint--danger'>{checkoutError}</small> : null}

          <Button disabled={!canCheckout} onClick={() => void handleCheckout()}>
            {isProcessing ? 'Оформляем...' : 'Подтвердить покупку'}
          </Button>
        </section>
      )}
    </main>
  );
};
