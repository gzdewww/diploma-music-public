import { IoCloseSharp as FiX } from 'react-icons/io5';
import { Overlay } from '@/shared/ui/overlay/Overlay';

interface CoverViewerModalProps {
  isOpen: boolean;
  onClose: () => void;
  imageUrl?: string;
  title: string;
  subtitle?: string;
}

export const CoverViewerModal = ({
  isOpen,
  onClose,
  imageUrl,
  title,
  subtitle,
}: CoverViewerModalProps) => {
  if (!isOpen || !imageUrl) {
    return null;
  }

  return (
    <Overlay isOpen={isOpen} onClose={onClose} backdropLabel='Закрыть просмотр обложки'>
      {(panelRef) => (
        <section
          ref={(node) => {
            panelRef.current = node;
          }}
          className='cover-viewer-panel'
          role='dialog'
          aria-modal='true'
          aria-label={`Обложка ${title}`}
          tabIndex={-1}
        >
          <header className='cover-viewer-panel__header'>
            <div className='cover-viewer-panel__meta'>
              <strong>{title}</strong>
              {subtitle ? <small>{subtitle}</small> : null}
            </div>

            <button
              type='button'
              className='button button--ghost button--icon-only cover-viewer-panel__close'
              aria-label='Закрыть просмотр'
              onClick={onClose}
            >
              <span className='button__content'>
                <span className='button__icon'>
                  <FiX aria-hidden='true' />
                </span>
              </span>
            </button>
          </header>

          <div className='cover-viewer-panel__body'>
            <img src={imageUrl} alt={`Обложка ${title}`} className='cover-viewer-panel__image' />
          </div>
        </section>
      )}
    </Overlay>
  );
};

