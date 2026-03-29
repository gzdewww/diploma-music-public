import {
  type CSSProperties,
  type PropsWithChildren,
  useEffect,
  useId,
  useMemo,
  useRef,
  useState,
} from 'react';

interface TooltipProps extends PropsWithChildren {
  content: string;
  delayMs?: number;
  disabled?: boolean;
}

export const Tooltip = ({
  content,
  delayMs = 250,
  disabled = false,
  children,
}: TooltipProps) => {
  const tooltipId = useId();
  const timeoutRef = useRef<number | null>(null);
  const [isOpen, setIsOpen] = useState(false);

  useEffect(() => {
    return () => {
      if (timeoutRef.current) {
        window.clearTimeout(timeoutRef.current);
      }
    };
  }, []);

  const openWithDelay = () => {
    if (disabled) {
      return;
    }

    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
    }

    timeoutRef.current = window.setTimeout(() => {
      setIsOpen(true);
    }, delayMs);
  };

  const closeTooltip = () => {
    if (timeoutRef.current) {
      window.clearTimeout(timeoutRef.current);
      timeoutRef.current = null;
    }

    setIsOpen(false);
  };

  const style = useMemo(() => ({ '--tooltip-delay': `${delayMs}ms` }) as CSSProperties, [delayMs]);

  return (
    <span
      className='tooltip'
      style={style}
      onMouseEnter={openWithDelay}
      onMouseLeave={closeTooltip}
      onFocus={openWithDelay}
      onBlur={closeTooltip}
      onTouchStart={openWithDelay}
      onTouchEnd={closeTooltip}
      onTouchCancel={closeTooltip}
      aria-describedby={isOpen ? tooltipId : undefined}
    >
      {children}
      <span
        id={tooltipId}
        role='tooltip'
        className='tooltip__bubble'
        data-open={isOpen ? 'true' : 'false'}
      >
        {content}
      </span>
    </span>
  );
};
