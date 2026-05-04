import { type ReactNode } from 'react';
import {
  IoCard as FiCreditCard,
  IoCart as FiShoppingCart,
  IoChatbubbleEllipses as FiMessageCircle,
  IoCloseSharp as FiX,
  IoCloudUpload as FiUpload,
  IoCompass as FiCompass,
  IoHeadset as FiHeadphones,
  IoHome as FiHome,
  IoMusicalNotesSharp as FiMusic,
  IoNotifications as FiBell,
  IoPeople as FiUsers,
  IoPerson as FiUser,
  IoSearch as FiSearch,
  IoStar as FiStar,
  IoTrendingUp as FiTrendingUp,
} from 'react-icons/io5';
import { NavLink } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { selectCartCount, selectCartTotal } from '@/entities/cart/model/cart.selectors';
import {
  useGetMyFavoritesQuery,
  useGetMyLikesQuery,
} from '@/entities/engagement/api/engagement.api';
import { selectUnreadMessagesTotal } from '@/entities/message/model/message.selectors';
import { selectUnreadNotificationCount } from '@/entities/notification/model/notification.selectors';
import { useGetReportsQuery } from '@/entities/report/api/reports.api';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import type { AppRole } from '@/entities/session/model/session.types';
import { useGetSubscriptionsQuery } from '@/entities/subscription/api/subscriptions.api';
import { selectSessionUserProfile } from '@/entities/user/model/userProfile.selectors';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button/Button';
import { UserAvatar } from '@/shared/ui/user-avatar/UserAvatar';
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
  if (to === '/messages') return <FiMessageCircle aria-hidden='true' />;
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

export const AppSidebar = ({ isOpen, onClose }: AppSidebarProps) => {
  const dispatch = useAppDispatch();

  const user = useAppSelector(selectSessionUser);
  const sessionProfile = useAppSelector(selectSessionUserProfile);
  const workspaceItems = getWorkspaceNavItems(user?.role);
  const isBackOffice = user?.role === 'ADMIN' || user?.role === 'MODERATOR';

  const cartCount = useAppSelector(selectCartCount);
  const cartTotal = useAppSelector(selectCartTotal);
  const { data: likedTrackIds = [] } = useGetMyLikesQuery(undefined, { skip: !user });
  const { data: favoriteTrackIds = [] } = useGetMyFavoritesQuery(undefined, { skip: !user });
  const { data: subscriptions = [] } = useGetSubscriptionsQuery(
    { targetBuyerId: user?.id ?? '' },
    { skip: !user || isBackOffice },
  );
  const { data: reports = [] } = useGetReportsQuery(undefined, { skip: !isBackOffice });
  const likedCount = likedTrackIds.length;
  const favoriteCount = favoriteTrackIds.length;
  const followedCount = subscriptions.length;
  const workQueueCount = isBackOffice ? reports.length : followedCount;
  const unreadNotifications = useAppSelector(selectUnreadNotificationCount);
  const unreadMessages = useAppSelector(selectUnreadMessagesTotal(user?.id ?? ''));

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
        <div className='app-sidebar__surface'>
          <div className='app-sidebar__content'>
            <div className='app-sidebar__header'>
              <strong>Рабочее пространство</strong>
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
                    <UserAvatar
                      size='md'
                      className='app-sidebar__avatar'
                      displayName={sessionProfile?.displayName ?? user.displayName}
                      avatarUrl={sessionProfile?.avatarUrl ?? user.avatarUrl ?? null}
                    />
                    <div className='app-sidebar__profile-meta'>
                      <strong>{sessionProfile?.displayName ?? user.displayName}</strong>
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
              <small className='app-sidebar__section-title'>Сигналы</small>
              <nav className='app-sidebar__metrics'>
                <NavLink to='/cart' className={metricLinkClassName} onClick={onClose}>
                  <span>Корзина</span>
                  <strong>
                    {cartCount} · {cartTotal}
                  </strong>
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
                  <strong>{workQueueCount}</strong>
                </NavLink>

                {user ? (
                  <NavLink to='/messages' className={metricLinkClassName} onClick={onClose}>
                    <span>Сообщения</span>
                    <strong>{unreadMessages}</strong>
                  </NavLink>
                ) : null}

                <button
                  type='button'
                  className='app-sidebar__metric-link'
                  onClick={() => triggerAction(toggleNotifications)}
                >
                  <span>Уведомления</span>
                  <strong>{unreadNotifications}</strong>
                </button>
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
              <small className='app-sidebar__section-title'>Действия</small>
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
              <small className='app-sidebar__section-title'>Маркетплейс</small>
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
          </div>
        </div>
      </aside>
    </>
  );
};
