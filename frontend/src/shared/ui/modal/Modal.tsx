import { useEffect, type ReactNode } from 'react';
import { createPortal } from 'react-dom';

interface ModalProps {
  isOpen: boolean;
  onClose: () => void;
  title?: string;
  children: ReactNode;
}

export const Modal = ({ isOpen, onClose, title, children }: ModalProps) => {
  useEffect(() => {
    if (!isOpen) {
      return;
    }

    const handleEscape = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        onClose();
      }
    };

    window.addEventListener('keydown', handleEscape);
    return () => window.removeEventListener('keydown', handleEscape);
  }, [isOpen, onClose]);

  if (!isOpen) {
    return null;
  }

  return createPortal(
    <div className='overlay'>
      <button type='button' className='overlay__backdrop' aria-label='Закрыть окно' onClick={onClose} />
      <section className='modal-panel' role='dialog' aria-modal='true' aria-label={title}>
        {title ? <header className='modal-panel__header'><strong>{title}</strong></header> : null}
        <div className='modal-panel__content'>{children}</div>
      </section>
    </div>,
    document.body,
  );
};
