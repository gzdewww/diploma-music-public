import { type CSSProperties, useEffect, useRef, useState } from 'react';
import { IoVolumeHigh, IoVolumeLow, IoVolumeMute } from 'react-icons/io5';
import { cn } from '@/shared/lib/cn';
import { IconActionButton } from '@/shared/ui/button/IconActionButton';

interface VolumeControlProps {
  volume: number;
  onVolumeChange: (value: number) => void;
  className?: string;
}

const clamp = (value: number) => {
  return Math.min(1, Math.max(0, value));
};

export const VolumeControl = ({ volume, onVolumeChange, className }: VolumeControlProps) => {
  const [isOpen, setIsOpen] = useState(false);
  const popoverRef = useRef<HTMLDivElement>(null);
  const lastNonZeroVolumeRef = useRef(0.7);

  useEffect(() => {
    if (volume > 0.001) {
      lastNonZeroVolumeRef.current = volume;
    }
  }, [volume]);

  useEffect(() => {
    if (!isOpen) {
      return undefined;
    }

    const handlePointerDown = (event: PointerEvent) => {
      if (event.target instanceof Node && !popoverRef.current?.contains(event.target)) {
        setIsOpen(false);
      }
    };

    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setIsOpen(false);
      }
    };

    document.addEventListener('pointerdown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);

    return () => {
      document.removeEventListener('pointerdown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [isOpen]);

  const safeVolume = clamp(volume);
  const isMuted = safeVolume <= 0.001;

  const volumeStyle = {
    '--volume-progress': `${Math.round(safeVolume * 100)}%`,
  } as CSSProperties;

  const icon = isMuted ? <IoVolumeMute aria-hidden='true' /> : safeVolume < 0.55 ? <IoVolumeLow aria-hidden='true' /> : <IoVolumeHigh aria-hidden='true' />;

  const handleToggleMute = () => {
    if (isMuted) {
      onVolumeChange(lastNonZeroVolumeRef.current || 0.7);
      return;
    }

    onVolumeChange(0);
  };

  return (
    <div
      ref={popoverRef}
      className={cn('volume-popover', isOpen && 'volume-popover--open', className)}
      style={volumeStyle}
    >
      <IconActionButton
        className='volume-popover__trigger'
        variant='ghost'
        icon={icon}
        label={isOpen ? 'Скрыть громкость' : 'Настроить громкость'}
        showTooltip={false}
        aria-haspopup='dialog'
        aria-expanded={isOpen}
        onClick={() => setIsOpen((previous) => !previous)}
      />

      <div className='volume-popover__panel' role='group' aria-label='Регулировка громкости'>
        <IconActionButton
          className='volume-popover__mute-toggle'
          variant='ghost'
          icon={icon}
          label={isMuted ? 'Включить звук' : 'Отключить звук'}
          showTooltip={false}
          onClick={handleToggleMute}
        />

        <input
          className='volume-popover__slider'
          type='range'
          min={0}
          max={1}
          step={0.01}
          value={safeVolume}
          aria-label='Громкость'
          onChange={(event) => onVolumeChange(Number(event.target.value))}
        />
      </div>
    </div>
  );
};
