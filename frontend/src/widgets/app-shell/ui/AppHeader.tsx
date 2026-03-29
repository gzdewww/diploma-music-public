import type { MouseEvent } from 'react';
import { FiChevronDown, FiLogOut, FiMenu } from 'react-icons/fi';
import { NavLink } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { clearSession } from '@/entities/session/model/session.slice';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button/Button';
import {
  getWorkspaceNavItems,
  primaryNavItems,
} from '@/widgets/app-shell/model/navigation';

interface AppHeaderProps {
  onMenuToggle: () => void;
}

const navLinkClassName = ({ isActive }: { isActive: boolean }) => {
  return cn('app-header__link', isActive && 'app-header__link--active');
};

export const AppHeader = ({ onMenuToggle }: AppHeaderProps) => {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectSessionUser);
  const workspaceItems = getWorkspaceNavItems(user?.role);

  const handleDropdownLinkClick = (event: MouseEvent<HTMLAnchorElement>) => {
    const details = event.currentTarget.closest('details');

    if (details) {
      details.open = false;
    }
  };

  return (
    <header className='app-header'>
      <div className='page row row--between app-header__inner'>
        <div className='row app-header__left'>
          <Button
            type='button'
            variant='ghost'
            iconOnly
            startIcon={<FiMenu aria-hidden='true' />}
            aria-label='Открыть меню разделов'
            className='app-header__menu-trigger'
            onClick={onMenuToggle}
          />

          <nav className='row app-header__nav'>
            {primaryNavItems.map((item) => (
              <NavLink key={item.to} className={navLinkClassName} to={item.to}>
                {item.label}
              </NavLink>
            ))}

            {workspaceItems.length > 0 ? (
              <details className='app-header__dropdown'>
                <summary className='app-header__dropdown-trigger'>
                  <span>Кабинет</span>
                  <FiChevronDown aria-hidden='true' />
                </summary>

                <div className='app-header__dropdown-menu'>
                  {workspaceItems.map((item) => (
                    <NavLink
                      key={item.to}
                      className={navLinkClassName}
                      to={item.to}
                      onClick={handleDropdownLinkClick}
                    >
                      {item.label}
                    </NavLink>
                  ))}
                </div>
              </details>
            ) : null}
          </nav>
        </div>

        <div className='row app-header__session'>
          {user ? (
            <>
              <span className='badge'>
                {user.displayName} ({user.role})
              </span>
              <span>{user.tokenBalance} ток.</span>
              <Button
                type='button'
                variant='ghost'
                startIcon={<FiLogOut aria-hidden='true' />}
                onClick={() => dispatch(clearSession())}
              >
                Выйти
              </Button>
            </>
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
