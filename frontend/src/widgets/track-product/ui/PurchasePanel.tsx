import { IoBagHandleSharp as FiShoppingBag } from 'react-icons/io5';
import type { LicenseType } from '@/entities/cart/model/cart.types';

interface PurchasePanelProps {
  selectedLicense: LicenseType;
  selectedPrice: number;
  isUnavailable: boolean;
  onAddToCart: () => void;
  onBuyNow: () => void;
}

const licenseHighlights: Record<LicenseType, string[]> = {
  BASIC: ['Быстрый старт релиза', 'Ограниченная коммерция', 'Подходит для проверки идеи'],
  PREMIUM: ['Полноценная коммерция', 'Лучший баланс цены и прав', 'Типовой выбор для релизов'],
  EXCLUSIVE: ['Эксклюзивный контроль', 'Снятие бита с витрины', 'Приоритетный сценарий для артиста'],
};

export const PurchasePanel = ({
  selectedLicense,
  selectedPrice,
  isUnavailable,
  onAddToCart,
  onBuyNow,
}: PurchasePanelProps) => {
  return (
    <section className='panel purchase-panel'>
      <div className='purchase-panel__head'>
        <small>Покупка</small>
        <h3>Покупка лицензии</h3>
        <p className='page__subtitle'>
          Выбран режим: <strong>{selectedLicense}</strong>
        </p>
      </div>

      <strong className='purchase-panel__price'>{selectedPrice} ток.</strong>

      <ul className='purchase-panel__highlights'>
        {licenseHighlights[selectedLicense].map((item) => (
          <li key={item}>{item}</li>
        ))}
      </ul>

      <div className='purchase-panel__actions'>
        <button
          type='button'
          className='button button--secondary'
          disabled={isUnavailable}
          onClick={onAddToCart}
        >
          <span className='button__content'>
            <span className='button__label'>Добавить в корзину</span>
          </span>
        </button>

        <button
          type='button'
          className='button button--primary'
          disabled={isUnavailable}
          onClick={onBuyNow}
        >
          <span className='button__content'>
            <span className='button__icon'>
              <FiShoppingBag aria-hidden='true' />
            </span>
            <span className='button__label'>Купить сейчас</span>
          </span>
        </button>
      </div>

      <p className='purchase-panel__note'>
        Покупка в текущем MVP работает через cart/checkout flow без прямой оплаты на этой странице.
      </p>
    </section>
  );
};

