import {
  type KeyboardEvent as ReactKeyboardEvent,
  type MutableRefObject,
  type ReactNode,
  useEffect,
  useId,
  useRef,
} from 'react';
import { createPortal } from 'react-dom';

interface OverlayProps {
  isOpen: boolean;
  onClose: () => void;
  backdropLabel: string;
  children: (panelRef: MutableRefObject<HTMLElement | null>) => ReactNode;
}

const OVERLAY_BASE_Z_INDEX = 80;

let activeOverlayCount = 0;
const overlayStack: string[] = [];

const FOCUSABLE_SELECTOR = [
  'a[href]',
  'button:not([disabled])',
  'input:not([disabled])',
  'select:not([disabled])',
  'textarea:not([disabled])',
  '[tabindex]:not([tabindex="-1"])',
].join(',');

const lockBodyScroll = () => {
  activeOverlayCount += 1;

  if (activeOverlayCount === 1) {
    document.body.style.overflow = 'hidden';
  }
};

const unlockBodyScroll = () => {
  activeOverlayCount = Math.max(0, activeOverlayCount - 1);

  if (activeOverlayCount === 0) {
    document.body.style.removeProperty('overflow');
  }
};

const getFocusableElements = (container: HTMLElement) => {
  return Array.from(container.querySelectorAll<HTMLElement>(FOCUSABLE_SELECTOR)).filter(
    (element) => !element.hasAttribute('disabled') && element.tabIndex !== -1,
  );
};

const pushOverlay = (overlayId: string) => {
  overlayStack.push(overlayId);
};

const popOverlay = (overlayId: string) => {
  const index = overlayStack.lastIndexOf(overlayId);

  if (index >= 0) {
    overlayStack.splice(index, 1);
  }
};

const isTopOverlay = (overlayId: string) => {
  return overlayStack.length > 0 && overlayStack[overlayStack.length - 1] === overlayId;
};

export const Overlay = ({ isOpen, onClose, backdropLabel, children }: OverlayProps) => {
  const panelRef = useRef<HTMLElement | null>(null);
  const lastActiveElementRef = useRef<HTMLElement | null>(null);
  const overlayId = useId();

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    lockBodyScroll();
    pushOverlay(overlayId);
    lastActiveElementRef.current = document.activeElement as HTMLElement | null;

    const frame = window.requestAnimationFrame(() => {
      const panel = panelRef.current;

      if (!panel) {
        return;
      }

      const focusable = getFocusableElements(panel);
      const first = focusable[0] ?? panel;
      first.focus();
    });

    return () => {
      window.cancelAnimationFrame(frame);
      popOverlay(overlayId);
      unlockBodyScroll();
      lastActiveElementRef.current?.focus();
    };
  }, [isOpen, overlayId]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const onEscape = (event: KeyboardEvent) => {
      if (event.key !== 'Escape' || !isTopOverlay(overlayId)) {
        return;
      }

      event.preventDefault();
      onClose();
    };

    window.addEventListener('keydown', onEscape);
    return () => window.removeEventListener('keydown', onEscape);
  }, [isOpen, onClose, overlayId]);

  const handlePanelKeyDown = (event: ReactKeyboardEvent<HTMLElement>) => {
    if (event.key !== 'Tab' || !isTopOverlay(overlayId)) {
      return;
    }

    const panel = panelRef.current;

    if (!panel) {
      return;
    }

    const focusable = getFocusableElements(panel);

    if (focusable.length === 0) {
      event.preventDefault();
      panel.focus();
      return;
    }

    const first = focusable[0];
    const last = focusable[focusable.length - 1];
    const active = document.activeElement as HTMLElement | null;

    if (!event.shiftKey && active === last) {
      event.preventDefault();
      first.focus();
      return;
    }

    if (event.shiftKey && active === first) {
      event.preventDefault();
      last.focus();
    }
  };

  if (!isOpen) {
    return null;
  }

  const zIndex = OVERLAY_BASE_Z_INDEX;

  return createPortal(
    <div onKeyDown={handlePanelKeyDown}>
      <div className='overlay' style={{ zIndex }}>
        <button
          type='button'
          className='overlay__backdrop'
          aria-label={backdropLabel}
          onClick={() => {
            if (isTopOverlay(overlayId)) {
              onClose();
            }
          }}
        />
        {children(panelRef)}
      </div>
    </div>,
    document.body,
  );
};
