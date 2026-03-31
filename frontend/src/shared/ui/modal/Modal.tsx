import type { ReactNode } from 'react';
import { Overlay } from '@/shared/ui/overlay/Overlay';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

export const Modal = ({ isOpen, onClose, title, children }: ModalProps) => {
  return (
    <Overlay isOpen={isOpen} onClose={onClose} backdropLabel='Закрыть окно'>
      {(panelRef) => (
        <section
          ref={(node) => {
            panelRef.current = node;
          }}
          className='modal-panel'
          role='dialog'
          aria-modal='true'
          aria-label={title}
          tabIndex={-1}
        >
          {title ? (
            <header className='modal-panel__header'>
              <strong>{title}</strong>
            </header>
          ) : null}

          <div className='modal-panel__content'>{children}</div>
        </section>
      )}
    </Overlay>
  );
};
