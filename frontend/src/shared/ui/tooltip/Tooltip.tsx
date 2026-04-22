import {
  type PropsWithChildren,
  useCallback,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';
import { createPortal } from 'react-dom';

interface TooltipProps extends PropsWithChildren {
  content: string;
  delayMs?: number;
  disabled?: boolean;
}

type TooltipPlacement = 'top' | 'bottom';

interface TooltipPosition {
  top: number;
  left: number;
  placement: TooltipPlacement;
}

const TOOLTIP_OFFSET = 8;
const VIEWPORT_MARGIN = 12;

export const Tooltip = ({
  content,
  delayMs = 250,
  disabled = false,
  children,
}: TooltipProps) => {
  const tooltipId = useId();
  const timeoutRef = useRef<number | null>(null);
  const anchorRef = useRef<HTMLSpanElement | null>(null);
  const bubbleRef = useRef<HTMLSpanElement | null>(null);
  const [isOpen, setIsOpen] = useState(false);
  const [position, setPosition] = useState<TooltipPosition>({ top: 0, left: 0, placement: 'top' });

  const canHover = useMemo(() => {
    if (typeof window === 'undefined') {
      return false;
    }

    return window.matchMedia('(hover: hover)').matches;
  }, []);

  const isEnabled = !disabled && canHover;

  const closeTooltip = useCallback(() => {
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    setIsOpen(false);
  }, []);

  const updatePosition = useCallback(() => {
    const anchor = anchorRef.current;
    if (!anchor) {
      return;
    }

    const anchorRect = anchor.getBoundingClientRect();
    const next: TooltipPosition = {
      left: anchorRect.left + anchorRect.width / 2,
      top: anchorRect.top - TOOLTIP_OFFSET,
      placement: 'top',
    };

    const bubble = bubbleRef.current;
    if (bubble) {
      const bubbleRect = bubble.getBoundingClientRect();
      const halfWidth = bubbleRect.width / 2;
      const minLeft = VIEWPORT_MARGIN + halfWidth;
      const maxLeft = window.innerWidth - VIEWPORT_MARGIN - halfWidth;

      if (minLeft <= maxLeft) {
        next.left = Math.min(maxLeft, Math.max(minLeft, next.left));
      } else {
        next.left = window.innerWidth / 2;
      }

      const needsBottomPlacement = anchorRect.top - bubbleRect.height - TOOLTIP_OFFSET < VIEWPORT_MARGIN;
      if (needsBottomPlacement) {
        next.top = anchorRect.bottom + TOOLTIP_OFFSET;
        next.placement = 'bottom';
      }
    }

    setPosition(next);
  }, []);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  useEffect(() => {
    if (!isOpen) {
      return;
    }

    updatePosition();

    const onViewportChange = () => updatePosition();
    window.addEventListener('resize', onViewportChange);
    window.addEventListener('scroll', onViewportChange, true);

    return () => {
      window.removeEventListener('resize', onViewportChange);
      window.removeEventListener('scroll', onViewportChange, true);
    };
  }, [isOpen, updatePosition]);

  const openWithDelay = useCallback(() => {
    if (!isEnabled) {
      return;
    }

    if (anchorRef.current?.closest('[data-tooltip-disabled="true"], .mini-player, .mini-player-dock')) {
      return;
    }

    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = window.setTimeout(() => {
      setIsOpen(true);
    }, delayMs);
  }, [delayMs, isEnabled]);

  const portalReady = typeof document !== 'undefined';

  return (
    <span
      ref={anchorRef}
      className='tooltip'
      onMouseEnter={openWithDelay}
      onMouseLeave={closeTooltip}
      onFocus={openWithDelay}
      onBlur={closeTooltip}
      aria-describedby={isOpen && isEnabled ? tooltipId : undefined}
    >
      {children}
      {isOpen && isEnabled && portalReady
        ? createPortal(
            <span
              ref={bubbleRef}
              id={tooltipId}
              role='tooltip'
              className='tooltip__bubble'
              data-placement={position.placement}
              style={{ top: position.top, left: position.left }}
            >
              {content}
            </span>,
            document.body,
          )
        : null}
    </span>
  );
};
