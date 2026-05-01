import { useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { clearCart } from '@/entities/cart/model/cart.slice';
import { selectCartItems, selectCartTotal } from '@/entities/cart/model/cart.selectors';
import { useLazyGetLicensesQuery } from '@/entities/license/api/licenses.api';
import { pushNotification } from '@/entities/notification/model/notification.slice';
import { useCheckoutMutation } from '@/entities/order/api/orders.api';
import { buildProducerLedgerId } from '@/entities/order/model/orderIdentity';
import { selectPurchases } from '@/entities/order/model/order.selectors';
import { addLicenseRecords, addPurchase, addTransactions } from '@/entities/order/model/order.slice';
import type { LicenseRecord } from '@/entities/order/model/order.types';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { updateTokenBalance } from '@/entities/session/model/session.slice';
import { env } from '@/shared/config/env';
import { Button } from '@/shared/ui/button/Button';
import { EmptyState } from '@/shared/ui/states/EmptyState';
import { PurchasedContentAccess } from '@/widgets/order-access/ui/PurchasedContentAccess';
import { licenseComparisonOptions } from '@/widgets/track-product/model/licenseComparison';

const PLATFORM_COMMISSION_RATE = 0.15;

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
  const purchases = useAppSelector(selectPurchases);
  const [checkout] = useCheckoutMutation();
  const [loadLicenses] = useLazyGetLicensesQuery();

  const hasEnoughTokens = (user?.tokenBalance ?? 0) >= total;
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

  const exclusiveConflicts = useMemo(
    () => items.filter((item) => exclusiveSoldTrackIds.has(item.trackId)),
    [exclusiveSoldTrackIds, items],
  );
  const hasExclusiveConflict = exclusiveConflicts.length > 0;

  const canCheckout = useMemo(
    () =>
      Boolean(user && items.length > 0 && hasEnoughTokens && !hasExclusiveConflict && !isProcessing),
    [hasEnoughTokens, hasExclusiveConflict, isProcessing, items.length, user],
  );

  const handleCheckout = async () => {
    if (!user || !canCheckout || hasExclusiveConflict) {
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

      const createdAt = checkoutOrder.createdAt;
      const purchaseId = checkoutOrder.id;

      const purchase = {
        id: purchaseId,
        createdAt,
        total,
        buyerId: user.id,
        buyerDisplayName: user.displayName,
        items,
        status: checkoutOrder.status ?? 'COMPLETED',
      };

      const loadedLicenses = await loadLicenses({ targetBuyerId: user.id }, true).unwrap();
      const licenses = loadedLicenses.filter((license) => license.purchaseId === purchaseId);

      const buyerTransaction = {
        id: `txn-purchase-${purchaseId}`,
        createdAt,
        userId: user.id,
        userDisplayName: user.displayName,
        type: 'PURCHASE' as const,
        direction: 'DEBIT' as const,
        amount: total,
        status: 'COMPLETED' as const,
        note: `Purchase of ${items.length} license(s)`,
        relatedOrderId: purchaseId,
      };

      const producerRevenue = new Map<string, number>();
      items.forEach((item) => {
        const netAmount = Math.max(0, Math.floor(item.price * (1 - PLATFORM_COMMISSION_RATE)));
        producerRevenue.set(
          item.producerDisplayName,
          (producerRevenue.get(item.producerDisplayName) ?? 0) + netAmount,
        );
      });

      const producerTransactions = [...producerRevenue.entries()].map(
        ([producerDisplayName, amount], index) => ({
          id: `txn-sale-${purchaseId}-${index}`,
          createdAt,
          userId: buildProducerLedgerId(producerDisplayName),
          userDisplayName: producerDisplayName,
          type: 'SALE' as const,
          direction: 'CREDIT' as const,
          amount,
          status: 'COMPLETED' as const,
          note: `License sale for order ${purchaseId}`,
          relatedOrderId: purchaseId,
        }),
      );

      dispatch(addPurchase(purchase));
      dispatch(addLicenseRecords(licenses));
      dispatch(addTransactions([buyerTransaction, ...producerTransactions]));

      dispatch(updateTokenBalance(user.tokenBalance - total));
      dispatch(clearCart());
      dispatch(
        pushNotification({
          type: 'PURCHASE',
          title: 'Покупка завершена',
          description: `Заказ #${purchaseId} на ${total} токенов подтвержден.`,
          actionPath: '/profile',
          actionLabel: 'Открыть кабинет',
          relatedEntityId: purchaseId,
        }),
      );

      setCreatedLicenses(licenses);
      setIsSuccess(true);
    } catch {
      setCheckoutError('Не удалось оформить покупку на сервере. Проверьте баланс и попробуйте снова.');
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
            {env.useLocalData ? ' Режим local demo: операции сохраняются в клиентском state.' : ''}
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

          {hasExclusiveConflict ? (
            <small className='form-hint form-hint--danger'>
              В корзине есть треки с уже проданной Exclusive-лицензией:
              {' '}
              {exclusiveConflicts.map((item) => item.title).join(', ')}.
              {' '}
              Удалите их, чтобы продолжить.
            </small>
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
