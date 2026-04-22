import { IoInformationCircle as FiInfo, IoLockClosed as FiLock, IoWarningSharp as FiAlertTriangle } from 'react-icons/io5';

interface ProductStateBannerProps {
  isArchived: boolean;
  isHidden: boolean;
  isExclusiveSold: boolean;
  isUnavailable: boolean;
  requiresBuyerAccess: boolean;
}

export const ProductStateBanner = ({
  isArchived,
  isHidden,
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

  if (isHidden) {
    return (
      <section className='state-banner state-banner--warning'>
        <FiInfo aria-hidden='true' />
        <span>Трек скрыт с витрины и доступен только по прямой ссылке.</span>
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

