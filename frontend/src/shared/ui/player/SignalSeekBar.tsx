import { useCallback, useEffect, useRef, useState, type CSSProperties } from 'react';
import { cn } from '@/shared/lib/cn';

type InteractionMode = 'idle' | 'pointer' | 'keyboard';

type SignalSeekSize = 'compact' | 'immersive';

interface SignalSeekBarProps {
  valueSec: number;
  durationSec: number;
  ariaLabel: string;
  onCommit: (valueSec: number) => void;
  onPreviewChange?: (valueSec: number, isInteracting: boolean) => void;
  size?: SignalSeekSize;
  isPlaying?: boolean;
  className?: string;
}

const KEYBOARD_COMMIT_KEYS = new Set([
  'ArrowLeft',
  'ArrowRight',
  'ArrowUp',
  'ArrowDown',
  'Home',
  'End',
  'PageUp',
  'PageDown',
]);

const clamp = (value: number, min: number, max: number) => {
  return Math.min(max, Math.max(min, value));
};

export const SignalSeekBar = ({
  valueSec,
  durationSec,
  ariaLabel,
  onCommit,
  onPreviewChange,
  size = 'compact',
  isPlaying = false,
  className,
}: SignalSeekBarProps) => {
  const maxDuration = Math.max(1, durationSec);
  const [previewSec, setPreviewSec] = useState<number | null>(null);
  const [interactionMode, setInteractionMode] = useState<InteractionMode>('idle');

  const previewRef = useRef<number | null>(null);

  const isInteracting = interactionMode !== 'idle';

  const resolvedValueSec = clamp(previewSec ?? valueSec, 0, maxDuration);

  useEffect(() => {
    if (!isInteracting) {
      onPreviewChange?.(clamp(valueSec, 0, maxDuration), false);
    }
  }, [isInteracting, maxDuration, onPreviewChange, valueSec]);

  const commitPreview = useCallback(() => {
    if (interactionMode === 'idle' && previewRef.current === null) {
      return;
    }

    const nextValue = clamp(previewRef.current ?? valueSec, 0, maxDuration);

    setInteractionMode('idle');
    setPreviewSec(null);
    previewRef.current = null;
    onPreviewChange?.(nextValue, false);

    if (Math.abs(nextValue - valueSec) > 0.01) {
      onCommit(nextValue);
    }
  }, [interactionMode, maxDuration, onCommit, onPreviewChange, valueSec]);

  useEffect(() => {
    if (interactionMode !== 'pointer') {
      return;
    }

    const handlePointerCommit = () => {
      commitPreview();
    };

    window.addEventListener('pointerup', handlePointerCommit);
    window.addEventListener('pointercancel', handlePointerCommit);
    window.addEventListener('mouseup', handlePointerCommit);
    window.addEventListener('touchend', handlePointerCommit);
    window.addEventListener('touchcancel', handlePointerCommit);

    return () => {
      window.removeEventListener('pointerup', handlePointerCommit);
      window.removeEventListener('pointercancel', handlePointerCommit);
      window.removeEventListener('mouseup', handlePointerCommit);
      window.removeEventListener('touchend', handlePointerCommit);
      window.removeEventListener('touchcancel', handlePointerCommit);
    };
  }, [commitPreview, interactionMode]);

  const updatePreview = (nextValue: number, mode: InteractionMode) => {
    const bounded = clamp(nextValue, 0, maxDuration);
    previewRef.current = bounded;
    setPreviewSec(bounded);
    onPreviewChange?.(bounded, mode !== 'idle');
  };

  const handleInputChange = (nextValue: number) => {
    if (interactionMode === 'idle') {
      setInteractionMode('pointer');
      updatePreview(nextValue, 'pointer');
      return;
    }

    updatePreview(nextValue, interactionMode);
  };

  const progressPercent = clamp((resolvedValueSec / maxDuration) * 100, 0, 100);
  const stableProgress = Number(progressPercent.toFixed(2));
  const stableRatio = Number((stableProgress / 100).toFixed(4));

  const style = {
    '--signal-progress': `${stableProgress}%`,
    '--signal-progress-ratio': `${stableRatio}`,
  } as CSSProperties;

  return (
    <div
      className={cn(
        'signal-seek',
        `signal-seek--${size}`,
        isInteracting && 'signal-seek--interacting',
        isPlaying && 'signal-seek--playing',
        className,
      )}
      style={style}
    >
      <div className='signal-seek__visual' aria-hidden='true'>
        <div className='signal-seek__track' />
        <div className='signal-seek__played' />
        <div className='signal-seek__head' />
      </div>

      <input
        className='signal-seek__input'
        type='range'
        min={0}
        max={maxDuration}
        step={0.01}
        value={resolvedValueSec}
        aria-label={ariaLabel}
        onChange={(event) => handleInputChange(Number(event.target.value))}
        onPointerDown={() => setInteractionMode('pointer')}
        onMouseDown={() => setInteractionMode('pointer')}
        onTouchStart={() => setInteractionMode('pointer')}
        onPointerUp={commitPreview}
        onPointerCancel={commitPreview}
        onMouseUp={commitPreview}
        onTouchEnd={commitPreview}
        onBlur={commitPreview}
        onKeyDown={(event) => {
          if (KEYBOARD_COMMIT_KEYS.has(event.key)) {
            setInteractionMode('keyboard');
          }
        }}
        onKeyUp={(event) => {
          if (interactionMode === 'keyboard' && KEYBOARD_COMMIT_KEYS.has(event.key)) {
            commitPreview();
          }
        }}
      />
    </div>
  );
};
