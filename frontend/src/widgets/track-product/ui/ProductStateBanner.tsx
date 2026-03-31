import { FiAlertTriangle, FiInfo, FiLock } from 'react-icons/fi';

interface ProductStateBannerProps {
  isArchived: boolean;
  isExclusiveSold: boolean;
  isUnavailable: boolean;
  requiresBuyerAccess: boolean;
}

export const ProductStateBanner = ({
  isArchived,
  isExclusiveSold,
  isUnavailable,
  requiresBuyerAccess,
}: ProductStateBannerProps) => {
  if (isArchived) {
    return (
      <section className='state-banner state-banner--warning'>
        <FiAlertTriangle aria-hidden='true' />
        <span>Трек архивирован и недоступен для новых покупок.</span>
      </section>
    );
  }

  if (isExclusiveSold) {
    return (
      <section className='state-banner state-banner--danger'>
        <FiInfo aria-hidden='true' />
        <span>Exclusive лицензия уже продана. Покупка отключена.</span>
      </section>
    );
  }

  if (isUnavailable) {
    return (
      <section className='state-banner state-banner--warning'>
        <FiInfo aria-hidden='true' />
        <span>Трек временно недоступен.</span>
      </section>
    );
  }

  if (requiresBuyerAccess) {
    return (
      <section className='state-banner'>
        <FiLock aria-hidden='true' />
        <span>Для покупки требуется вход в аккаунт покупателя.</span>
      </section>
    );
  }

  return null;
};
