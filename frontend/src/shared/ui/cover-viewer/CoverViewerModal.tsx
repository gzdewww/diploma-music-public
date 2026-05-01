import { type CSSProperties, useId } from 'react';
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
  const titleId = useId();
  const subtitleId = useId();

  if (!isOpen || !imageUrl) {
    return null;
  }

  const panelStyle = {
    '--cover-viewer-image': `url(${JSON.stringify(imageUrl)})`,
  } as CSSProperties;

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
          aria-labelledby={titleId}
          aria-describedby={subtitle ? subtitleId : undefined}
          tabIndex={-1}
          style={panelStyle}
        >
          <span className='cover-viewer-panel__ambient' aria-hidden='true' />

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

          <figure className='cover-viewer-panel__figure'>
            <div className='cover-viewer-panel__artwork'>
              <img
                src={imageUrl}
                alt={`Обложка ${title}`}
                className='cover-viewer-panel__image'
                decoding='async'
              />
            </div>

            <figcaption className='cover-viewer-panel__caption'>
              <strong id={titleId}>{title}</strong>
              {subtitle ? <small id={subtitleId}>{subtitle}</small> : null}
            </figcaption>
          </figure>
        </section>
      )}
    </Overlay>
  );
};
