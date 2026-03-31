import { type CSSProperties, useEffect, useState } from 'react';
import {
  FiChevronDown,
  FiChevronUp,
  FiMusic,
  FiRepeat,
  FiShuffle,
  FiVolume1,
  FiVolume2,
} from 'react-icons/fi';
import { FaPauseCircle, FaPlayCircle } from 'react-icons/fa';
import { RiPlayList2Line } from 'react-icons/ri';
import { TbPlayerTrackNextFilled, TbPlayerTrackPrevFilled } from 'react-icons/tb';
import { Link } from 'react-router-dom';
import { cn } from '@/shared/lib/cn';
import { getAlbumPath, getProducerPath, getTrackPath } from '@/shared/lib/marketplaceLinks';
import { usePlayerController } from '@/entities/player/lib/usePlayerController';
import { IconActionButton } from '@/shared/ui/button/IconActionButton';
import { SignalSeekBar } from '@/shared/ui/player/SignalSeekBar';

const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds)) {
    return '0:00';
  }

  const rounded = Math.floor(seconds);
  const minutes = Math.floor(rounded / 60);
  const restSeconds = rounded % 60;
  return `${minutes}:${String(restSeconds).padStart(2, '0')}`;
};

const isEditableTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  if (target.isContentEditable) {
    return true;
  }

  const tag = target.tagName.toLowerCase();
  return tag === 'input' || tag === 'textarea' || tag === 'select';
};

export const MiniPlayer = () => {
  const [isCollapsed, setIsCollapsed] = useState(() => {
    if (typeof window === 'undefined') {
      return false;
    }

    return window.matchMedia('(max-width: 64rem)').matches;
  });
  const [isQueueVisible, setIsQueueVisible] = useState(false);
  const [timelinePreviewSec, setTimelinePreviewSec] = useState<number | null>(null);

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

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      if (isEditableTarget(event.target) || !state.currentTrack) {
        return;
      }

      if (event.code === 'Space') {
        event.preventDefault();
        void togglePlayback();
        return;
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        seekTo(Math.max(0, state.progressSec - 5));
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        seekTo(Math.min(state.durationSec, state.progressSec + 5));
        return;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        setVolumeLevel(state.volume + 0.05);
        return;
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        setVolumeLevel(state.volume - 0.05);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [
    seekTo,
    setVolumeLevel,
    state.currentTrack,
    state.durationSec,
    state.progressSec,
    state.volume,
    togglePlayback,
  ]);

  if (!state.currentTrack) {
    return null;
  }

  const queueItems = state.queue.length > 0 ? state.queue : [state.currentTrack];
  const queueLength = queueItems.length;
  const currentIndex = queueItems.findIndex((track) => track.id === state.currentTrack?.id);
  const queuePosition = currentIndex >= 0 ? currentIndex + 1 : 1;

  const repeatLabel =
    state.repeatMode === 'one'
      ? 'Повтор текущего трека'
      : state.repeatMode === 'all'
        ? 'Повтор очереди'
        : 'Повтор выключен';

  const volumePercent = Math.min(100, Math.max(0, state.volume * 100));

  const volumeStyle = {
    '--volume-progress': `${volumePercent}%`,
  } as CSSProperties;

  const timelineValue = timelinePreviewSec ?? state.progressSec;

  return (
    <footer className={cn('mini-player', isCollapsed && 'mini-player--collapsed')}>
      <div className='player-container mini-player__inner'>
        <div className='mini-player__shell'>
          <div className='mini-player__identity'>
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

            <div className='mini-player__track-meta'>
              <Link className='mini-player__title' to={getTrackPath(state.currentTrack.id)}>
                {state.currentTrack.title}
              </Link>
              <Link className='mini-player__artist' to={getProducerPath(state.currentTrack.producerDisplayName)}>
                {state.currentTrack.producerDisplayName}
              </Link>
              <small className='mini-player__track-facts'>
                {state.currentTrack.bpm} BPM • {state.currentTrack.key}
                {state.currentTrack.album ? (
                  <>
                    {' '}•{' '}
                    <Link className='mini-player__album-link' to={getAlbumPath(state.currentTrack.album)}>
                      {state.currentTrack.album}
                    </Link>
                  </>
                ) : null}
              </small>
            </div>
          </div>

          <div className='mini-player__transport'>
            <IconActionButton
              variant='ghost'
              icon={<TbPlayerTrackPrevFilled aria-hidden='true' />}
              label='Предыдущий трек'
              onClick={() => void playPrevious()}
            />

            <IconActionButton
              variant='primary'
              icon={
                state.status === 'playing' ? (
                  <FaPauseCircle aria-hidden='true' />
                ) : (
                  <FaPlayCircle aria-hidden='true' />
                )
              }
              label={state.status === 'playing' ? 'Пауза' : 'Воспроизвести'}
              onClick={() => void togglePlayback()}
            />

            <IconActionButton
              variant='ghost'
              icon={<TbPlayerTrackNextFilled aria-hidden='true' />}
              label='Следующий трек'
              onClick={() => void playNext()}
            />
          </div>

          <div className='mini-player__modes'>
            <IconActionButton
              variant='ghost'
              className={cn(
                'button--toggle-icon',
                'button--toggle-state',
                state.isShuffleEnabled && 'is-active',
              )}
              icon={<FiShuffle aria-hidden='true' />}
              label={state.isShuffleEnabled ? 'Shuffle включен' : 'Shuffle выключен'}
              onClick={toggleShuffleMode}
            />

            <IconActionButton
              variant='ghost'
              className={cn(
                'button--toggle-icon',
                'button--toggle-state',
                state.repeatMode !== 'off' && 'is-active',
              )}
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
              className={cn(
                'button--toggle-icon',
                'button--toggle-state',
                isQueueVisible && 'is-active',
              )}
              icon={<RiPlayList2Line aria-hidden='true' />}
              label={isQueueVisible ? 'Скрыть очередь' : 'Показать очередь'}
              onClick={() => setIsQueueVisible((previous) => !previous)}
            />

            <IconActionButton
              className='mini-player__collapse-toggle'
              variant='ghost'
              icon={isCollapsed ? <FiChevronUp aria-hidden='true' /> : <FiChevronDown aria-hidden='true' />}
              label={isCollapsed ? 'Развернуть плеер' : 'Свернуть плеер'}
              onClick={() => setIsCollapsed((previous) => !previous)}
            />
          </div>
        </div>

        <div className='mini-player__details'>
          <div className='mini-player__timeline-row'>
            <span className='mini-player__time'>{formatTime(timelineValue)}</span>

            <SignalSeekBar
              className='mini-player__seek'
              size='compact'
              valueSec={state.progressSec}
              durationSec={state.durationSec}
              isPlaying={state.status === 'playing'}
              ariaLabel='Позиция воспроизведения'
              onCommit={seekTo}
              onPreviewChange={(value, isInteracting) => {
                setTimelinePreviewSec(isInteracting ? value : null);
              }}
            />

            <span className='mini-player__time'>{formatTime(state.durationSec)}</span>
          </div>

          <div className='mini-player__meta-row'>
            <span className='mini-player__queue'>Очередь {queuePosition}/{queueLength}</span>

            <label className='mini-player__volume' style={volumeStyle}>
              <FiVolume1 aria-hidden='true' />
              <input
                className='mini-player__volume-input'
                type='range'
                min={0}
                max={1}
                step={0.01}
                value={state.volume}
                aria-label='Громкость'
                onChange={(event) => setVolumeLevel(Number(event.target.value))}
              />
              <FiVolume2 aria-hidden='true' />
            </label>
          </div>

          {isQueueVisible ? (
            <section className='mini-player__queue-panel'>
              <div className='row row--between'>
                <strong>Очередь воспроизведения</strong>
                <small className='page__subtitle'>
                  {queuePosition}/{queueLength}
                </small>
              </div>

              <div className='mini-player__queue-list'>
                {queueItems.map((track, index) => (
                  <button
                    key={`${track.id}-${index}`}
                    type='button'
                    className={cn(
                      'mini-player__queue-item',
                      track.id === state.currentTrack?.id && 'mini-player__queue-item--active',
                    )}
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
