import type { MouseEvent } from 'react';
import {
  IoCaretDownSharp as FiChevronDown,
  IoCart as FiShoppingCart,
  IoLogOut as FiLogOut,
  IoMenu as FiMenu,
  IoNotifications as FiBell,
  IoSearch as FiSearch,
} from 'react-icons/io5';
import { NavLink } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { selectCartCount, selectCartTotal } from '@/entities/cart/model/cart.selectors';
import { selectUnreadMessagesTotal } from '@/entities/message/model/message.selectors';
import { selectUnreadNotificationCount } from '@/entities/notification/model/notification.selectors';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import type { AppRole } from '@/entities/session/model/session.types';
import { useLogoutMutation } from '@/entities/session/api/session.api';
import { selectSessionUserProfile } from '@/entities/user/model/userProfile.selectors';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button/Button';
import { UserAvatar } from '@/shared/ui/user-avatar/UserAvatar';
import {
  getHeaderWorkspaceEntry,
  publicNavItems,
} from '@/widgets/app-shell/model/navigation';
import {
  toggleGlobalSearch,
  toggleNotifications,
  toggleQuickCart,
  toggleSidebar,
} from '@/widgets/app-shell/model/shell.slice';

const navLinkClassName = ({ isActive }: { isActive: boolean }) =>
  cn('app-header__link', isActive && 'app-header__link--active');

const accountRoleLabel: Record<AppRole, string> = {
  BUYER: 'Покупатель',
  PRODUCER: 'Продюсер',
  MODERATOR: 'Модератор',
  ADMIN: 'Администратор',
};

export const AppHeader = () => {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectSessionUser);
  const sessionProfile = useAppSelector(selectSessionUserProfile);
  const cartCount = useAppSelector(selectCartCount);
  const cartTotal = useAppSelector(selectCartTotal);
  const unreadNotifications = useAppSelector(selectUnreadNotificationCount);
  const unreadMessages = useAppSelector(selectUnreadMessagesTotal(user?.id ?? ''));
  const [logout] = useLogoutMutation();

  const workspaceEntry = getHeaderWorkspaceEntry(user?.role);
  const roleLabel = user ? accountRoleLabel[user.role] : '';
  const identityName = sessionProfile?.displayName ?? user?.displayName ?? '';

  const handleDropdownLinkClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const details = event.currentTarget.closest('details');

    if (details) {
      details.open = false;
    }
  };

  return (
    <header className='app-header'>
      <div className='header-container app-header__inner'>
        <div className='app-header__start'>
          <Button
            type='button'
            variant='ghost'
            iconOnly
            startIcon={<FiMenu aria-hidden='true' />}
            aria-label='Открыть меню разделов'
            className='app-header__menu-trigger'
            onClick={() => dispatch(toggleSidebar())}
          />

          <NavLink to='/home' className='app-header__brand'>
            <span className='app-header__logo-dot' aria-hidden='true' />
            <strong>DIPLOMA MUSIC</strong>
          </NavLink>
        </div>

        <nav className='app-header__nav'>
          {publicNavItems.map((item) => (
            <NavLink key={item.to} className={navLinkClassName} to={item.to}>
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className='app-header__actions'>
          <Button
            type='button'
            variant='ghost'
            startIcon={<FiSearch aria-hidden='true' />}
            className='app-header__search-trigger'
            onClick={() => dispatch(toggleGlobalSearch())}
          >
            Поиск
          </Button>

          <Button
            type='button'
            variant='ghost'
            startIcon={<FiShoppingCart aria-hidden='true' />}
            className='app-header__cart-trigger'
            onClick={() => dispatch(toggleQuickCart())}
          >
            {cartCount} • {cartTotal} ток.
          </Button>

          <Button
            type='button'
            variant='ghost'
            iconOnly
            className='app-header__notify-trigger'
            startIcon={
              <span className='app-header__notify-icon-wrap'>
                <FiBell aria-hidden='true' />
                {unreadNotifications > 0 ? (
                  <span className='app-header__notify-badge'>
                    {Math.min(unreadNotifications, 99)}
                  </span>
                ) : null}
              </span>
            }
            aria-label='Уведомления'
            onClick={() => dispatch(toggleNotifications())}
          />

          {user ? (
            <details className='app-header__dropdown'>
              <summary className='app-header__dropdown-trigger' aria-label='Аккаунт'>
                <UserAvatar
                  size='sm'
                  className='app-header__user-avatar'
                  displayName={identityName}
                  avatarUrl={sessionProfile?.avatarUrl ?? user.avatarUrl ?? null}
                />

                <span className='app-header__dropdown-identity'>
                  <span className='app-header__dropdown-name' title={identityName}>
                    {identityName}
                  </span>
                  <span className='app-header__dropdown-role'>{roleLabel}</span>
                </span>

                <FiChevronDown aria-hidden='true' className='app-header__dropdown-chevron' />
              </summary>

              <div className='app-header__dropdown-menu'>
                {workspaceEntry ? (
                  <NavLink
                    className={navLinkClassName}
                    to={workspaceEntry.to}
                    onClick={handleDropdownLinkClick}
                  >
                    {workspaceEntry.label}
                  </NavLink>
                ) : null}

                <NavLink className={navLinkClassName} to='/messages' onClick={handleDropdownLinkClick}>
                  Сообщения{unreadMessages > 0 ? ` • ${unreadMessages}` : ''}
                </NavLink>

                <NavLink
                  className={navLinkClassName}
                  to='/profile'
                  onClick={handleDropdownLinkClick}
                >
                  Профиль
                </NavLink>

                <Button
                  type='button'
                  variant='ghost'
                  startIcon={<FiLogOut aria-hidden='true' />}
                  onClick={() => { void logout(); }}
                >
                  Выйти
                </Button>
              </div>
            </details>
          ) : (
            <NavLink className={navLinkClassName} to='/login'>
              Войти
            </NavLink>
          )}
        </div>
      </div>
    </header>
  );
};
