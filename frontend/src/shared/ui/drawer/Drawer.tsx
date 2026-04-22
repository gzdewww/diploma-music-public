import type { ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';
import { Overlay } from '@/shared/ui/overlay/Overlay';

type DrawerPosition = 'left' | 'right';

interface DrawerProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  position?: DrawerPosition;
  panelClassName?: string;
  children: ReactNode;
}

export const Drawer = ({
  isOpen,
  onClose,
  title,
  position = 'right',
  panelClassName,
  children,
}: DrawerProps) => {
  return (
    <Overlay isOpen={isOpen} onClose={onClose} backdropLabel='Закрыть панель'>
      {(panelRef) => (
        <aside
          ref={(node) => {
            panelRef.current = node;
          }}
          className={cn('drawer-panel', `drawer-panel--${position}`, panelClassName)}
          role='dialog'
          aria-modal='true'
          aria-label={title}
          tabIndex={-1}
        >
          {title ? (
            <header className='drawer-panel__header row row--between'>
              <strong>{title}</strong>
              <button
                type='button'
                className='button button--ghost button--icon-only'
                aria-label='Закрыть'
                onClick={onClose}
              >
                <span className='button__content'>
                  <span className='button__label'>×</span>
                </span>
              </button>
            </header>
          ) : null}

          <div className='drawer-panel__content'>{children}</div>
        </aside>
      )}
    </Overlay>
  );
};
