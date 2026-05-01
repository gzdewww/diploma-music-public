import { type CSSProperties, useCallback, useEffect, useRef, useState } from 'react';
import {
  IoCaretDownSharp,
  IoCaretUpSharp,
  IoCloseSharp,
  IoExpandSharp,
  IoMusicalNotesSharp,
  IoPlaySkipBack,
  IoPlaySkipForward,
  IoRepeatSharp,
  IoShuffleSharp,
} from 'react-icons/io5';
import { RiPlayListFill } from 'react-icons/ri';
import { PiPauseFill, PiPlayFill } from 'react-icons/pi';

import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { usePlayerController } from '@/entities/player/lib/usePlayerController';
import { cn } from '@/shared/lib/cn';
import { getAlbumPath, getProducerPath, getTrackPath } from '@/shared/lib/marketplaceLinks';
import { CoverViewerModal } from '@/shared/ui/cover-viewer/CoverViewerModal';
import { IconActionButton } from '@/shared/ui/button/IconActionButton';
import { SignalSeekBar } from '@/shared/ui/player/SignalSeekBar';
import { VolumeControl } from '@/shared/ui/player/VolumeControl';
import {
  hideMiniPlayer,
  revealMiniPlayer,
  setMiniPlayerMode,
} from '@/widgets/app-shell/model/shell.slice';
import { selectMiniPlayerMode } from '@/widgets/app-shell/model/shell.selectors';

const DEFAULT_COLLAPSED_MEDIA_QUERY = '(max-width: 64rem)';
const MOBILE_FULLSCREEN_MEDIA_QUERY = '(max-width: 48rem)';

const playerPaletteStyle = {
  '--dynamic-rgb': 'var(--app-accent-rgb)',
  '--dynamic-soft-rgb': 'var(--app-accent-soft-rgb)',
  '--dynamic-strong-rgb': 'var(--app-accent-strong-rgb)',
  '--dynamic-glow-rgb': 'var(--app-glow-rgb)',
  '--dynamic-surface-rgb': 'var(--app-surface-tint-rgb)',
  '--dynamic-border-rgb': 'var(--app-border-tint-rgb)',
  '--dynamic-interactive-rgb': 'var(--app-interactive-rgb)',
  '--dynamic-interactive-hover-rgb': 'var(--app-interactive-hover-rgb)',
  '--dynamic-interactive-active-rgb': 'var(--app-interactive-active-rgb)',
  '--dynamic-focus-rgb': 'var(--app-focus-rgb)',
} as CSSProperties;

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

const isSwipeControlTarget = (target: EventTarget | null) => {
  if (!(target instanceof HTMLElement)) {
    return false;
  }

  return Boolean(
    target.closest(
      [
        'a',
        'input',
        'textarea',
        'select',
        '.mini-player__transport',
        '.mini-player__modes',
        '.mini-player__details',
        '.mini-player__queue-panel',
        '.volume-popover',
      ].join(','),
    ),
  );
};

export const MiniPlayer = () => {
  const dispatch = useAppDispatch();
  const miniPlayerMode = useAppSelector(selectMiniPlayerMode);

  const [isQueueVisible, setIsQueueVisible] = useState(false);
  const [timelinePreviewSec, setTimelinePreviewSec] = useState<number | null>(null);
  const [isCoverViewerOpen, setIsCoverViewerOpen] = useState(false);
  const [isMobilePlayerViewport, setIsMobilePlayerViewport] = useState(false);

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

  const hasInitializedModeRef = useRef(false);
  const previousTrackIdRef = useRef<string | null>(null);
  const playerStateRef = useRef(state);
  const fullscreenSwipeRef = useRef<{ pointerId: number; x: number; y: number; startedAt: number } | null>(null);
  const suppressSwipeClickRef = useRef(false);
  const controlsRef = useRef({
    togglePlayback,
    seekTo,
    setVolumeLevel,
  });
  const currentTrackId = state.currentTrack?.id ?? null;

  useEffect(() => {
    playerStateRef.current = state;
  }, [state]);

  useEffect(() => {
    controlsRef.current = {
      togglePlayback,
      seekTo,
      setVolumeLevel,
    };
  }, [setVolumeLevel, seekTo, togglePlayback]);

  useEffect(() => {
    if (typeof window === 'undefined' || hasInitializedModeRef.current || !currentTrackId) {
      return;
    }

    hasInitializedModeRef.current = true;

    if (window.matchMedia(MOBILE_FULLSCREEN_MEDIA_QUERY).matches) {
      dispatch(setMiniPlayerMode('fullscreen'));
      return;
    }

    if (window.matchMedia(DEFAULT_COLLAPSED_MEDIA_QUERY).matches) {
      dispatch(setMiniPlayerMode('collapsed'));
    }
  }, [currentTrackId, dispatch]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return undefined;
    }

    const mediaQuery = window.matchMedia(MOBILE_FULLSCREEN_MEDIA_QUERY);
    const syncViewport = () => setIsMobilePlayerViewport(mediaQuery.matches);

    syncViewport();
    mediaQuery.addEventListener('change', syncViewport);

    return () => mediaQuery.removeEventListener('change', syncViewport);
  }, []);

  useEffect(() => {
    if (!currentTrackId) {
      previousTrackIdRef.current = null;
      return;
    }

    if (isMobilePlayerViewport && miniPlayerMode === 'expanded') {
      dispatch(setMiniPlayerMode('fullscreen'));
      return;
    }

    if (!isMobilePlayerViewport && miniPlayerMode === 'fullscreen') {
      dispatch(setMiniPlayerMode('expanded'));
    }
  }, [currentTrackId, dispatch, isMobilePlayerViewport, miniPlayerMode]);

  useEffect(() => {
    if (!currentTrackId) {
      previousTrackIdRef.current = null;
      return;
    }

    const hasTrackChanged = previousTrackIdRef.current !== currentTrackId;
    previousTrackIdRef.current = currentTrackId;

    if (hasInitializedModeRef.current && hasTrackChanged && isMobilePlayerViewport) {
      dispatch(setMiniPlayerMode('fullscreen'));
    }
  }, [currentTrackId, dispatch, isMobilePlayerViewport]);

  useEffect(() => {
    const onKeyDown = (event: KeyboardEvent) => {
      if (event.defaultPrevented || event.ctrlKey || event.metaKey || event.altKey) {
        return;
      }

      const liveState = playerStateRef.current;
      if (isEditableTarget(event.target) || !liveState.currentTrack) {
        return;
      }

      if (event.code === 'Space') {
        event.preventDefault();
        void controlsRef.current.togglePlayback();
        return;
      }

      if (event.key === 'ArrowLeft') {
        event.preventDefault();
        controlsRef.current.seekTo(Math.max(0, liveState.progressSec - 5));
        return;
      }

      if (event.key === 'ArrowRight') {
        event.preventDefault();
        controlsRef.current.seekTo(Math.min(liveState.durationSec, liveState.progressSec + 5));
        return;
      }

      if (event.key === 'ArrowUp') {
        event.preventDefault();
        controlsRef.current.setVolumeLevel(liveState.volume + 0.05);
        return;
      }

      if (event.key === 'ArrowDown') {
        event.preventDefault();
        controlsRef.current.setVolumeLevel(liveState.volume - 0.05);
      }
    };

    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, []);

  const handleTimelinePreviewChange = useCallback((value: number, isInteracting: boolean) => {
    setTimelinePreviewSec((previous) => {
      if (!isInteracting) {
        return previous === null ? previous : null;
      }

      if (previous === null || Math.abs(previous - value) >= 0.05) {
        return value;
      }

      return previous;
    });
  }, []);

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

  const timelineValue = timelinePreviewSec ?? state.progressSec;
  const isCollapsed = miniPlayerMode === 'collapsed';
  const isHidden = miniPlayerMode === 'hidden';
  const isFullscreen = miniPlayerMode === 'fullscreen';

  const handleRevealPlayer = () => {
    if (isMobilePlayerViewport) {
      dispatch(setMiniPlayerMode('fullscreen'));
      return;
    }

    dispatch(revealMiniPlayer());
  };

  const handleTogglePlayerMode = () => {
    if (isCollapsed) {
      dispatch(setMiniPlayerMode(isMobilePlayerViewport ? 'fullscreen' : 'expanded'));
      return;
    }

    dispatch(setMiniPlayerMode('collapsed'));
  };

  const handleFullscreenSwipeStart = (event: React.PointerEvent<HTMLElement>) => {
    if (!isFullscreen || isSwipeControlTarget(event.target)) {
      fullscreenSwipeRef.current = null;
      return;
    }

    fullscreenSwipeRef.current = {
      pointerId: event.pointerId,
      x: event.clientX,
      y: event.clientY,
      startedAt: Date.now(),
    };
  };

  const handleFullscreenSwipeEnd = (event: React.PointerEvent<HTMLElement>) => {
    const start = fullscreenSwipeRef.current;
    fullscreenSwipeRef.current = null;

    if (!isFullscreen || !start || start.pointerId !== event.pointerId) {
      return;
    }

    const deltaX = event.clientX - start.x;
    const deltaY = event.clientY - start.y;
    const elapsed = Date.now() - start.startedAt;
    const isHorizontalSwipe = Math.abs(deltaX) >= 64 && Math.abs(deltaX) > Math.abs(deltaY) * 1.35 && elapsed <= 900;

    if (!isHorizontalSwipe) {
      return;
    }

    suppressSwipeClickRef.current = true;
    event.preventDefault();

    if (deltaX < 0) {
      void playNext();
      return;
    }

    void playPrevious();
  };

  const handleFullscreenSwipeCancel = () => {
    fullscreenSwipeRef.current = null;
  };

  const handleFullscreenSwipeClickCapture = (event: React.MouseEvent<HTMLElement>) => {
    if (!suppressSwipeClickRef.current) {
      return;
    }

    suppressSwipeClickRef.current = false;
    event.preventDefault();
    event.stopPropagation();
  };

  if (isHidden) {
    return (
      <footer className='mini-player-dock' style={playerPaletteStyle}>
        <div className='player-container mini-player-dock__inner'>
          <button
            type='button'
            className='mini-player-dock__identity'
            onClick={handleRevealPlayer}
            aria-label='Развернуть плеер'
          >
            <span className='mini-player-dock__cover'>
              {state.currentTrack.coverUrl ? (
                <img
                  className='mini-player-dock__cover-image'
                  src={state.currentTrack.coverUrl}
                  alt={`Обложка ${state.currentTrack.title}`}
                />
              ) : (
                <IoMusicalNotesSharp aria-hidden='true' />
              )}
            </span>
            <span className='mini-player-dock__meta'>
              <strong>{state.currentTrack.title}</strong>
              <small>{state.currentTrack.producerDisplayName}</small>
            </span>
          </button>

          <div className='mini-player-dock__actions'>
            <IconActionButton
              showTooltip={false}
              className='mini-player__play-toggle'
              variant='ghost'
              icon={state.status === 'playing' ? <PiPauseFill aria-hidden='true' /> : <PiPlayFill aria-hidden='true' />}
              label={state.status === 'playing' ? 'Пауза' : 'Воспроизвести'}
              onClick={() => void togglePlayback()}
            />
            <IconActionButton
              showTooltip={false}
              variant='ghost'
              icon={<IoCaretUpSharp aria-hidden='true' />}
              label='Открыть плеер'
              onClick={handleRevealPlayer}
            />
          </div>
        </div>
      </footer>
    );
  }

  return (
    <>
      <footer
        className={cn('mini-player', isCollapsed && 'mini-player--collapsed', isFullscreen && 'mini-player--fullscreen')}
        style={playerPaletteStyle}
        onPointerDown={handleFullscreenSwipeStart}
        onPointerUp={handleFullscreenSwipeEnd}
        onPointerCancel={handleFullscreenSwipeCancel}
        onClickCapture={handleFullscreenSwipeClickCapture}
      >
        <div className='player-container mini-player__inner'>
          <div className='mini-player__layout'>
            <button
              type='button'
              className='mini-player__cover-column'
              onClick={() => setIsCoverViewerOpen(true)}
              aria-label='Открыть обложку трека'
            >
              {state.currentTrack.coverUrl ? (
                <img
                  className='mini-player__cover-image'
                  src={state.currentTrack.coverUrl}
                  alt={`Обложка ${state.currentTrack.title}`}
                />
              ) : (
                <span className='mini-player__cover-fallback'>
                  <IoMusicalNotesSharp aria-hidden='true' />
                </span>
              )}

              <span className='mini-player__cover-overlay' aria-hidden='true'>
                <IoExpandSharp />
              </span>
            </button>

            <div className='mini-player__main'>
              <div className='mini-player__top'>
                <div className='mini-player__track-meta'>
                  <Link className='mini-player__title' to={getTrackPath(state.currentTrack.id)}>
                    {state.currentTrack.title}
                  </Link>

                  <Link className='mini-player__artist' to={getProducerPath(state.currentTrack.producerDisplayName)}>
                    {state.currentTrack.producerDisplayName}
                  </Link>

                  {state.currentTrack.album ? (
                    <small className='mini-player__track-facts'>
                      <Link className='mini-player__album-link' to={getAlbumPath(state.currentTrack.album)}>
                        {state.currentTrack.album}
                      </Link>
                    </small>
                  ) : null}
                </div>

                <div className='mini-player__transport'>
                  <IconActionButton
                    showTooltip={false}
                    variant='ghost'
                    icon={<IoPlaySkipBack aria-hidden='true' />}
                    label='Предыдущий трек'
                    onClick={() => void playPrevious()}
                  />

                  <IconActionButton
                    showTooltip={false}
                    className='mini-player__play-toggle'
                    variant='ghost'
                    icon={state.status === 'playing' ? <PiPauseFill aria-hidden='true' /> : <PiPlayFill aria-hidden='true' />}
                    label={state.status === 'playing' ? 'Пауза' : 'Воспроизвести'}
                    onClick={() => void togglePlayback()}
                  />

                  <IconActionButton
                    showTooltip={false}
                    variant='ghost'
                    icon={<IoPlaySkipForward aria-hidden='true' />}
                    label='Следующий трек'
                    onClick={() => void playNext()}
                  />
                </div>

                <div className='mini-player__modes'>
                  <VolumeControl
                    className='mini-player__volume-popover'
                    volume={state.volume}
                    onVolumeChange={setVolumeLevel}
                  />

                  <IconActionButton
                    showTooltip={false}
                    variant='ghost'
                    className={cn('button--toggle-icon', 'button--toggle-state', state.isShuffleEnabled && 'is-active')}
                    icon={<IoShuffleSharp aria-hidden='true' />}
                    label={state.isShuffleEnabled ? 'Shuffle включен' : 'Shuffle выключен'}
                    onClick={toggleShuffleMode}
                  />

                  <IconActionButton
                    showTooltip={false}
                    variant='ghost'
                    className={cn('button--toggle-icon', 'button--toggle-state', state.repeatMode !== 'off' && 'is-active')}
                    icon={
                      <span className='mini-player__repeat-icon'>
                        <IoRepeatSharp aria-hidden='true' />
                        {state.repeatMode === 'one' ? <span className='mini-player__repeat-one'>1</span> : null}
                      </span>
                    }
                    label={repeatLabel}
                    onClick={cycleRepeat}
                  />

                  <IconActionButton
                    showTooltip={false}
                    variant='ghost'
                    className={cn('button--toggle-icon', 'button--toggle-state', isQueueVisible && 'is-active')}
                    icon={<RiPlayListFill aria-hidden='true' />}
                    label={isQueueVisible ? 'Скрыть очередь' : 'Показать очередь'}
                    onClick={() => setIsQueueVisible((previous) => !previous)}
                  />

                  <IconActionButton
                    showTooltip={false}
                    className='mini-player__collapse-toggle'
                    variant='ghost'
                    icon={
                      isCollapsed && isMobilePlayerViewport ? (
                        <IoExpandSharp aria-hidden='true' />
                      ) : isCollapsed ? (
                        <IoCaretUpSharp aria-hidden='true' />
                      ) : (
                        <IoCaretDownSharp aria-hidden='true' />
                      )
                    }
                    label={
                      isCollapsed && isMobilePlayerViewport
                        ? 'Открыть плеер на весь экран'
                        : isCollapsed
                          ? 'Развернуть плеер'
                          : 'Свернуть плеер'
                    }
                    aria-expanded={!isCollapsed}
                    onClick={handleTogglePlayerMode}
                  />

                  <IconActionButton
                    showTooltip={false}
                    className='mini-player__hide-toggle'
                    variant='ghost'
                    icon={<IoCloseSharp aria-hidden='true' />}
                    label='Скрыть плеер'
                    onClick={() => dispatch(hideMiniPlayer())}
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
                    onPreviewChange={handleTimelinePreviewChange}
                  />

                  <span className='mini-player__time'>{formatTime(state.durationSec)}</span>
                </div>
              </div>
            </div>
          </div>

          {isQueueVisible ? (
            <section className='mini-player__queue-panel mini-player__queue-panel--full'>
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
                    className={cn('mini-player__queue-item', track.id === state.currentTrack?.id && 'mini-player__queue-item--active')}
                    onClick={() => void playQueueTrack(index)}
                  >
                    <span className='mini-player__queue-index'>{index + 1}</span>
                    <span className='mini-player__queue-meta'>
                      <strong>{track.title}</strong>
                      <small>{track.producerDisplayName}</small>
                    </span>
                  </button>
                ))}
              </div>
            </section>
          ) : null}
        </div>
      </footer>

      <CoverViewerModal
        isOpen={isCoverViewerOpen}
        onClose={() => setIsCoverViewerOpen(false)}
        imageUrl={state.currentTrack.coverUrl}
        title={state.currentTrack.title}
        subtitle={state.currentTrack.producerDisplayName}
      />
    </>
  );
};
