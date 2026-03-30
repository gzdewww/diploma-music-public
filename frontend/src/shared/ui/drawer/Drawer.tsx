import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';
import { cn } from '@/shared/lib/cn';

type DrawerPosition = 'left' | 'right';

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  position?: DrawerPosition;
  children: ReactNode;
}

export const Drawer = ({
  isOpen,
  onClose,
  title,
  position = 'right',
  children,
}: DrawerProps) => {
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const onEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return createPortal(
    <div className='overlay'>
      <button type='button' className='overlay__backdrop' aria-label='Закрыть панель' onClick={onClose} />
      <aside className={cn('drawer-panel', `drawer-panel--${position}`)}>
        {title ? (
          <header className='drawer-panel__header row row--between'>
            <strong>{title}</strong>
            <button type='button' className='button button--ghost button--icon-only' aria-label='Закрыть' onClick={onClose}>
              <span className='button__content'><span className='button__label'>×</span></span>
            </button>
          </header>
        ) : null}
        <div className='drawer-panel__content'>{children}</div>
      </aside>
    </div>,
    document.body,
  );
};
