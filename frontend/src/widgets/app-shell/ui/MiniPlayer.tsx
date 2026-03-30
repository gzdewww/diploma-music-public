import { type CSSProperties, useState } from 'react';
import {
  FiChevronDown,
  FiChevronUp,
  FiList,
  FiMusic,
  FiPause,
  FiPlay,
  FiRepeat,
  FiShuffle,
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
  const [isQueueVisible, setIsQueueVisible] = useState(false);

  const {
    state,
    cycleRepeat,
    playNext,
    playPrevious,
    playQueueTrack,
    seekTo,
    setVolumeLevel,
    togglePlayback,
    toggleShuffleMode,
  } = usePlayerController();

  if (!state.currentTrack) {
    return null;
  }

  const queueItems = state.queue.length > 0
    ? state.queue
    : state.currentTrack
      ? [state.currentTrack]
      : [];

  const progressPercent =
    state.durationSec > 0
      ? Math.min(100, (state.progressSec / state.durationSec) * 100)
      : 0;

  const volumePercent = Math.min(100, Math.max(0, state.volume * 100));

  const queueLength = queueItems.length;
  const currentIndex = queueItems.findIndex((track) => track.id === state.currentTrack?.id);
  const queuePosition = currentIndex >= 0 ? currentIndex + 1 : 1;

  const repeatLabel =
    state.repeatMode === 'one'
      ? 'Повтор текущего трека'
      : state.repeatMode === 'all'
        ? 'Повтор очереди'
        : 'Повтор выключен';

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
              variant='ghost'
              className={cn('button--toggle-icon', 'button--toggle-state', state.isShuffleEnabled && 'is-active')}
              icon={<FiShuffle aria-hidden='true' />}
              label={state.isShuffleEnabled ? 'Shuffle включен' : 'Shuffle выключен'}
              onClick={toggleShuffleMode}
            />

            <IconActionButton
              variant='ghost'
              className={cn('button--toggle-icon', 'button--toggle-state', state.repeatMode !== 'off' && 'is-active')}
              icon={
                <span className='mini-player__repeat-icon'>
                  <FiRepeat aria-hidden='true' />
                  {state.repeatMode === 'one' ? <span className='mini-player__repeat-one'>1</span> : null}
                </span>
              }
              label={repeatLabel}
              onClick={cycleRepeat}
            />

            <IconActionButton
              variant='ghost'
              className={cn('button--toggle-icon', 'button--toggle-state', isQueueVisible && 'is-active')}
              icon={<FiList aria-hidden='true' />}
              label={isQueueVisible ? 'Скрыть очередь' : 'Показать очередь'}
              onClick={() => setIsQueueVisible((prev) => !prev)}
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
              step={0.01}
              value={Math.min(state.progressSec, state.durationSec || 0)}
              style={toRangeStyle(progressPercent)}
              aria-label='Позиция воспроизведения'
              onInput={(event) => seekTo(Number((event.target as HTMLInputElement).value))}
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
                onInput={(event) => setVolumeLevel(Number((event.target as HTMLInputElement).value))}
              />
              <FiVolume2 aria-hidden='true' />
            </div>
          </div>

          {isQueueVisible ? (
            <section className='mini-player__queue-panel'>
              <div className='row row--between'>
                <strong>Очередь воспроизведения</strong>
                <small className='page__subtitle'>{queuePosition}/{queueLength}</small>
              </div>

              <div className='mini-player__queue-list'>
                {queueItems.map((track, index) => (
                  <button
                    key={`${track.id}-${index}`}
                    type='button'
                    className={cn('mini-player__queue-item', track.id === state.currentTrack?.id && 'mini-player__queue-item--active')}
                    onClick={() => void playQueueTrack(index)}
                  >
                    <span className='mini-player__queue-index'>{index + 1}</span>
                    <span className='mini-player__queue-meta'>
                      <strong>{track.title}</strong>
                      <small>{track.producerDisplayName}</small>
                    </span>
                    <span className='mini-player__queue-extra'>{track.bpm} BPM</span>
                  </button>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </div>
    </footer>
  );
};

