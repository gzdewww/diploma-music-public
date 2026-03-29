import { type CSSProperties, useState } from 'react';
import {
  FiChevronDown,
  FiChevronUp,
  FiMusic,
  FiPause,
  FiPlay,
  FiSkipBack,
  FiSkipForward,
  FiVolume1,
  FiVolume2,
} from 'react-icons/fi';
import { cn } from '@/shared/lib/cn';
import { usePlayerController } from '@/entities/player/lib/usePlayerController';
import { IconActionButton } from '@/shared/ui/button/IconActionButton';

const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds)) {
    return '0:00';
  }

  const rounded = Math.floor(seconds);
  const minutes = Math.floor(rounded / 60);
  const restSeconds = rounded % 60;
  return `${minutes}:${String(restSeconds).padStart(2, '0')}`;
};

const toRangeStyle = (value: number): CSSProperties => {
  return { '--range-progress': `${value}%` } as CSSProperties;
};

export const MiniPlayer = () => {
  const [isCollapsed, setIsCollapsed] = useState(true);
  const { state, playNext, playPrevious, seekTo, setVolumeLevel, togglePlayback } =
    usePlayerController();

  if (!state.currentTrack) {
    return null;
  }

  const progressPercent =
    state.durationSec > 0
      ? Math.min(100, (state.progressSec / state.durationSec) * 100)
      : 0;

  const volumePercent = Math.min(100, Math.max(0, state.volume * 100));

  const queueLength = state.queue.length > 0 ? state.queue.length : 1;
  const currentIndex = state.queue.findIndex((track) => track.id === state.currentTrack?.id);
  const queuePosition = currentIndex >= 0 ? currentIndex + 1 : 1;

  return (
    <footer className={cn('mini-player', isCollapsed && 'mini-player--collapsed')}>
      <div className='page mini-player__inner'>
        <div className='mini-player__top row row--between'>
          <div className='mini-player__track'>
            <span className='mini-player__cover'>
              {state.currentTrack.coverUrl ? (
                <img
                  className='mini-player__cover-image'
                  src={state.currentTrack.coverUrl}
                  alt={`Обложка ${state.currentTrack.title}`}
                />
              ) : (
                <FiMusic aria-hidden='true' />
              )}
            </span>
            <div>
              <div className='mini-player__title'>{state.currentTrack.title}</div>
              <small className='mini-player__artist'>{state.currentTrack.producerDisplayName}</small>
            </div>
          </div>

          <div className='row mini-player__controls'>
            <IconActionButton
              variant='ghost'
              icon={<FiSkipBack aria-hidden='true' />}
              label='Предыдущий трек'
              onClick={() => void playPrevious()}
            />
            <IconActionButton
              variant='primary'
              icon={
                state.status === 'playing' ? (
                  <FiPause aria-hidden='true' />
                ) : (
                  <FiPlay aria-hidden='true' />
                )
              }
              label={state.status === 'playing' ? 'Пауза' : 'Воспроизвести'}
              onClick={() => void togglePlayback()}
            />
            <IconActionButton
              variant='ghost'
              icon={<FiSkipForward aria-hidden='true' />}
              label='Следующий трек'
              onClick={() => void playNext()}
            />

            <IconActionButton
              className='mini-player__collapse-toggle'
              variant='ghost'
              icon={
                isCollapsed ? (
                  <FiChevronUp aria-hidden='true' />
                ) : (
                  <FiChevronDown aria-hidden='true' />
                )
              }
              label={isCollapsed ? 'Развернуть плеер' : 'Свернуть плеер'}
              onClick={() => setIsCollapsed((prev) => !prev)}
            />
          </div>
        </div>

        <div className='mini-player__details'>
          <div className='mini-player__timeline-row'>
            <span className='mini-player__time'>{formatTime(state.progressSec)}</span>
            <input
              className='player-range player-range--timeline'
              type='range'
              min={0}
              max={Math.max(1, state.durationSec)}
              value={Math.min(state.progressSec, state.durationSec || 0)}
              style={toRangeStyle(progressPercent)}
              aria-label='Позиция воспроизведения'
              onChange={(event) => seekTo(Number(event.target.value))}
            />
            <span className='mini-player__time'>{formatTime(state.durationSec)}</span>
          </div>

          <div className='mini-player__meta-row'>
            <span className='mini-player__queue'>Очередь {queuePosition}/{queueLength}</span>
            <div className='mini-player__volume'>
              <FiVolume1 aria-hidden='true' />
              <input
                className='player-range player-range--volume'
                type='range'
                min={0}
                max={1}
                step={0.01}
                value={state.volume}
                style={toRangeStyle(volumePercent)}
                aria-label='Громкость'
                onChange={(event) => setVolumeLevel(Number(event.target.value))}
              />
              <FiVolume2 aria-hidden='true' />
            </div>
          </div>
        </div>
      </div>
    </footer>
  );
};
