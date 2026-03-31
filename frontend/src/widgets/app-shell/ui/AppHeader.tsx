import type { MouseEvent } from 'react';
import {
  FiBell,
  FiChevronDown,
  FiLogOut,
  FiMenu,
  FiSearch,
  FiShoppingCart,
} from 'react-icons/fi';
import { NavLink } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { selectCartCount, selectCartTotal } from '@/entities/cart/model/cart.selectors';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { clearSession } from '@/entities/session/model/session.slice';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button/Button';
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

export const AppHeader = () => {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectSessionUser);
  const cartCount = useAppSelector(selectCartCount);
  const cartTotal = useAppSelector(selectCartTotal);

  const workspaceEntry = getHeaderWorkspaceEntry(user?.role);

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
            startIcon={<FiBell aria-hidden='true' />}
            aria-label='Уведомления'
            onClick={() => dispatch(toggleNotifications())}
          />

          {user ? (
            <details className='app-header__dropdown'>
              <summary className='app-header__dropdown-trigger'>
                <span>{user.displayName}</span>
                <FiChevronDown aria-hidden='true' />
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
                  onClick={() => dispatch(clearSession())}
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
