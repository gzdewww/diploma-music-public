import { FiX } from 'react-icons/fi';
import { NavLink } from 'react-router-dom';
import { useAppSelector } from '@/app/providers/store/hooks';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { cn } from '@/shared/lib/cn';
import { Button } from '@/shared/ui/button/Button';
import { getSidebarNavItems } from '@/widgets/app-shell/model/navigation';

interface AppSidebarProps {
  isOpen: boolean;
  onClose: () => void;
}

const sidebarLinkClassName = ({ isActive }: { isActive: boolean }) => {
  return cn('app-sidebar__link', isActive && 'app-sidebar__link--active');
};

export const AppSidebar = ({ isOpen, onClose }: AppSidebarProps) => {
  const user = useAppSelector(selectSessionUser);
  const items = getSidebarNavItems(user?.role);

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
          <strong>Разделы</strong>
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

        <nav className='app-sidebar__nav'>
          {items.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              className={sidebarLinkClassName}
              onClick={onClose}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>
      </aside>
    </>
  );
};
