import { type ReactNode, useMemo } from 'react';
import {
  FiBell,
  FiCompass,
  FiCreditCard,
  FiHeadphones,
  FiHome,
  FiMusic,
  FiSearch,
  FiShoppingCart,
  FiStar,
  FiTrendingUp,
  FiUpload,
  FiUser,
  FiUsers,
  FiX,
} from 'react-icons/fi';
import { NavLink } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { selectCartCount, selectCartTotal } from '@/entities/cart/model/cart.selectors';
import {
  selectFavoriteTrackIds,
  selectLikedTrackIds,
} from '@/entities/engagement/model/engagement.selectors';
import { selectPurchaseCount } from '@/entities/order/model/order.selectors';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import type { AppRole } from '@/entities/session/model/session.types';
import { selectFollowedProducerNames } from '@/entities/subscription/model/subscription.selectors';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button/Button';
import {
  getWorkspaceNavItems,
  publicNavItems,
} from '@/widgets/app-shell/model/navigation';
import {
  toggleGlobalSearch,
  toggleNotifications,
  toggleQuickCart,
} from '@/widgets/app-shell/model/shell.slice';

interface AppSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const roleLabels: Record<AppRole, string> = {
  BUYER: 'Покупатель',
  PRODUCER: 'Продюсер',
  MODERATOR: 'Модератор',
  ADMIN: 'Администратор',
};

const sidebarLinkClassName = ({ isActive }: { isActive: boolean }) =>
  cn('app-sidebar__link', isActive && 'app-sidebar__link--active');

const metricLinkClassName = ({ isActive }: { isActive: boolean }) =>
  cn('app-sidebar__metric-link', isActive && 'app-sidebar__metric-link--active');

const resolveSidebarIcon = (to: string): ReactNode => {
  if (to === '/home') return <FiHome aria-hidden='true' />;
  if (to === '/catalog') return <FiCompass aria-hidden='true' />;
  if (to === '/producers') return <FiUsers aria-hidden='true' />;
  if (to === '/profile') return <FiUser aria-hidden='true' />;
  if (to === '/cart') return <FiShoppingCart aria-hidden='true' />;
  if (to === '/checkout') return <FiCreditCard aria-hidden='true' />;
  if (to === '/studio') return <FiTrendingUp aria-hidden='true' />;
  if (to === '/studio/tracks') return <FiMusic aria-hidden='true' />;
  if (to === '/studio/upload') return <FiUpload aria-hidden='true' />;
  if (to === '/studio/transactions') return <FiCreditCard aria-hidden='true' />;
  if (to === '/studio/balance') return <FiStar aria-hidden='true' />;
  if (to === '/moderation') return <FiHeadphones aria-hidden='true' />;
  if (to === '/admin/overview') return <FiTrendingUp aria-hidden='true' />;

  return <FiCompass aria-hidden='true' />;
};

const getUserInitials = (displayName: string) => {
  const parts = displayName
    .split(' ')
    .map((part) => part.trim())
    .filter(Boolean)
    .slice(0, 2);

  if (parts.length === 0) {
    return 'U';
  }

  return parts.map((part) => part[0]?.toUpperCase() ?? '').join('');
};

export const AppSidebar = ({ isOpen, onClose }: AppSidebarProps) => {
  const dispatch = useAppDispatch();

  const user = useAppSelector(selectSessionUser);
  const workspaceItems = getWorkspaceNavItems(user?.role);

  const cartCount = useAppSelector(selectCartCount);
  const cartTotal = useAppSelector(selectCartTotal);
  const likedCount = useAppSelector(selectLikedTrackIds).length;
  const favoriteCount = useAppSelector(selectFavoriteTrackIds).length;
  const followedCount = useAppSelector(selectFollowedProducerNames).length;
  const purchaseCount = useAppSelector(selectPurchaseCount);

  const userInitials = useMemo(
    () => (user ? getUserInitials(user.displayName) : 'GM'),
    [user],
  );
  const isBackOffice = user?.role === 'ADMIN' || user?.role === 'MODERATOR';

  const triggerAction = (actionCreator: () => { type: string }) => {
    dispatch(actionCreator());
    onClose();
  };

  return (
    <>
      <button
        type='button'
        aria-label='Закрыть меню'
        className={cn('app-sidebar__backdrop', isOpen && 'app-sidebar__backdrop--visible')}
        onClick={onClose}
      />

      <aside className={cn('app-sidebar', isOpen && 'app-sidebar--open')}>
        <div className='app-sidebar__header'>
          <strong>Workspace</strong>
          <Button
            type='button'
            variant='ghost'
            iconOnly
            startIcon={<FiX aria-hidden='true' />}
            aria-label='Закрыть меню'
            className='app-sidebar__close'
            onClick={onClose}
          />
        </div>

        <section className='app-sidebar__profile'>
          {user ? (
            <>
              <div className='app-sidebar__profile-head'>
                <span className='app-sidebar__avatar' aria-hidden='true'>
                  {userInitials}
                </span>
                <div className='app-sidebar__profile-meta'>
                  <strong>{user.displayName}</strong>
                  <small>{roleLabels[user.role]}</small>
                </div>
              </div>

              <div className='app-sidebar__profile-balance'>
                <span>Баланс</span>
                <strong>{user.tokenBalance} ток.</strong>
              </div>
            </>
          ) : (
            <div className='app-sidebar__profile-meta'>
              <strong>Гостевой режим</strong>
              <small>Войдите, чтобы открыть личные разделы.</small>
            </div>
          )}
        </section>

        <section className='app-sidebar__section'>
          <small className='app-sidebar__section-title'>Signals</small>
          <nav className='app-sidebar__metrics'>
            <NavLink to='/cart' className={metricLinkClassName} onClick={onClose}>
              <span>Корзина</span>
              <strong>{cartCount} · {cartTotal}</strong>
            </NavLink>

            <NavLink to='/profile' className={metricLinkClassName} onClick={onClose}>
              <span>Избранное</span>
              <strong>{favoriteCount}</strong>
            </NavLink>

            <NavLink to='/profile' className={metricLinkClassName} onClick={onClose}>
              <span>Лайки</span>
              <strong>{likedCount}</strong>
            </NavLink>

            <NavLink
              to={isBackOffice ? '/moderation' : '/producers'}
              className={metricLinkClassName}
              onClick={onClose}
            >
              <span>{isBackOffice ? 'Заявки' : 'Подписки'}</span>
              <strong>{isBackOffice ? purchaseCount : followedCount}</strong>
            </NavLink>
          </nav>
        </section>

        {workspaceItems.length > 0 ? (
          <section className='app-sidebar__section'>
            <small className='app-sidebar__section-title'>Навигация</small>
            <nav className='app-sidebar__nav'>
              {workspaceItems.map((item) => (
                <NavLink
                  key={item.to}
                  to={item.to}
                  className={sidebarLinkClassName}
                  onClick={onClose}
                >
                  <span className='app-sidebar__link-label'>
                    {resolveSidebarIcon(item.to)}
                    <span>{item.label}</span>
                  </span>

                  {item.hint ? (
                    <small className='app-sidebar__link-hint'>{item.hint}</small>
                  ) : null}
                </NavLink>
              ))}
            </nav>
          </section>
        ) : null}

        <section className='app-sidebar__section'>
          <small className='app-sidebar__section-title'>Actions</small>
          <div className='app-sidebar__quick-actions'>
            <Button
              type='button'
              variant='ghost'
              startIcon={<FiSearch aria-hidden='true' />}
              className='app-sidebar__quick-action'
              onClick={() => triggerAction(toggleGlobalSearch)}
            >
              Открыть поиск
            </Button>

            <Button
              type='button'
              variant='ghost'
              startIcon={<FiShoppingCart aria-hidden='true' />}
              className='app-sidebar__quick-action'
              onClick={() => triggerAction(toggleQuickCart)}
            >
              Быстрая корзина
            </Button>

            <Button
              type='button'
              variant='ghost'
              startIcon={<FiBell aria-hidden='true' />}
              className='app-sidebar__quick-action'
              onClick={() => triggerAction(toggleNotifications)}
            >
              Уведомления
            </Button>
          </div>
        </section>

        <section className='app-sidebar__section app-sidebar__section--mobile-only'>
          <small className='app-sidebar__section-title'>Marketplace</small>
          <nav className='app-sidebar__nav'>
            {publicNavItems.map((item) => (
              <NavLink
                key={item.to}
                to={item.to}
                className={sidebarLinkClassName}
                onClick={onClose}
              >
                <span className='app-sidebar__link-label'>
                  {resolveSidebarIcon(item.to)}
                  <span>{item.label}</span>
                </span>
              </NavLink>
            ))}
          </nav>
        </section>
      </aside>
    </>
  );
};
