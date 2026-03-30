import { useCallback, useEffect, useRef } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { audioEngine } from '@/entities/player/lib/audioEngine';
import {
  cycleRepeatMode,
  setCurrentTrack,
  setDurationSec,
  setProgressSec,
  setQueue,
  setStatus,
  setVolume,
  toggleShuffle,
} from '@/entities/player/model/player.slice';
import {
  selectPlayerCurrentTrack,
  selectPlayerQueue,
  selectPlayerState,
  selectPlayerStatus,
} from '@/entities/player/model/player.selectors';
import type { TrackSummary } from '@/entities/track/model/track.types';

const clamp = (value: number, min: number, max: number) => Math.min(max, Math.max(min, value));

const getTrackIndex = (queue: TrackSummary[], trackId?: string) => {
  if (!trackId) {
    return -1;
  }

  return queue.findIndex((item) => item.id === trackId);
};

const pickRandomIndex = (length: number, excludeIndex: number) => {
  if (length <= 1) {
    return 0;
  }

  let index = Math.floor(Math.random() * length);
  if (index === excludeIndex) {
    index = (index + 1) % length;
  }

  return index;
};

export const usePlayerController = () => {
  const dispatch = useAppDispatch();
  const state = useAppSelector(selectPlayerState);
  const currentTrack = useAppSelector(selectPlayerCurrentTrack);
  const queue = useAppSelector(selectPlayerQueue);
  const status = useAppSelector(selectPlayerStatus);

  const progressRafRef = useRef<number | null>(null);
  const progressLastCommitRef = useRef(0);

  const stopProgressLoop = useCallback(() => {
    if (progressRafRef.current !== null) {
      window.cancelAnimationFrame(progressRafRef.current);
      progressRafRef.current = null;
    }
  }, []);

  const syncProgress = useCallback(
    (force = false) => {
      const currentTime = audioEngine.element.currentTime || 0;

      if (force || Math.abs(currentTime - progressLastCommitRef.current) >= 0.028) {
        progressLastCommitRef.current = currentTime;
        dispatch(setProgressSec(currentTime));
      }
    },
    [dispatch],
  );

  const startProgressLoop = useCallback(() => {
    stopProgressLoop();

    const tick = () => {
      syncProgress();

      if (audioEngine.element.paused) {
        progressRafRef.current = null;
        return;
      }

      progressRafRef.current = window.requestAnimationFrame(tick);
    };

    progressRafRef.current = window.requestAnimationFrame(tick);
  }, [stopProgressLoop, syncProgress]);

  const resolveNextTrack = useCallback(
    (source: 'ended' | 'manual-next'): TrackSummary | undefined => {
      if (queue.length === 0) {
        return undefined;
      }

      const currentIndex = getTrackIndex(queue, currentTrack?.id);

      if (source === 'ended' && state.repeatMode === 'one' && currentTrack) {
        return currentTrack;
      }

      if (state.isShuffleEnabled && queue.length > 1) {
        const randomIndex = pickRandomIndex(queue.length, currentIndex);
        return queue[randomIndex];
      }

      const baseIndex = currentIndex >= 0 ? currentIndex : 0;
      const nextIndex = baseIndex + 1;

      if (nextIndex < queue.length) {
        return queue[nextIndex];
      }

      if (state.repeatMode === 'all') {
        return queue[0];
      }

      return undefined;
    },
    [currentTrack, queue, state.isShuffleEnabled, state.repeatMode],
  );

  const playTrack = useCallback(
    async (track: TrackSummary, nextQueue?: TrackSummary[]) => {
      if (nextQueue && nextQueue.length > 0) {
        dispatch(setQueue(nextQueue));
      } else if (queue.length === 0) {
        dispatch(setQueue([track]));
      }

      dispatch(setCurrentTrack(track));
      await audioEngine.load(track.previewUrl);

      const duration = Number.isFinite(audioEngine.element.duration) ? audioEngine.element.duration : 0;
      dispatch(setDurationSec(duration));

      await audioEngine.play();
      dispatch(setStatus('playing'));
      startProgressLoop();
    },
    [dispatch, queue.length, startProgressLoop],
  );

  useEffect(() => {
    audioEngine.setVolume(state.volume);
  }, [state.volume]);

  useEffect(() => {
    const audio = audioEngine.element;

    const onTimeUpdate = () => syncProgress();

    const onLoadedMetadata = () => {
      dispatch(setDurationSec(audio.duration || 0));
    };

    const onPlay = () => {
      dispatch(setStatus('playing'));
      startProgressLoop();
    };

    const onPause = () => {
      stopProgressLoop();
      syncProgress(true);

      if (!audio.ended) {
        dispatch(setStatus('paused'));
      }
    };

    const onSeeked = () => {
      syncProgress(true);
    };

    const onEnded = () => {
      stopProgressLoop();

      const nextTrack = resolveNextTrack('ended');
      if (!nextTrack) {
        dispatch(setStatus('paused'));
        syncProgress(true);
        return;
      }

      if (currentTrack && nextTrack.id === currentTrack.id) {
        audioEngine.seek(0);
        void audioEngine.play();
        dispatch(setStatus('playing'));
        startProgressLoop();
        return;
      }

      void playTrack(nextTrack, queue);
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoadedMetadata);
    audio.addEventListener('play', onPlay);
    audio.addEventListener('pause', onPause);
    audio.addEventListener('seeked', onSeeked);
    audio.addEventListener('ended', onEnded);

    return () => {
      stopProgressLoop();
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoadedMetadata);
      audio.removeEventListener('play', onPlay);
      audio.removeEventListener('pause', onPause);
      audio.removeEventListener('seeked', onSeeked);
      audio.removeEventListener('ended', onEnded);
    };
  }, [
    currentTrack,
    dispatch,
    playTrack,
    queue,
    resolveNextTrack,
    startProgressLoop,
    stopProgressLoop,
    syncProgress,
  ]);

  const togglePlayback = useCallback(async () => {
    if (!currentTrack) {
      return;
    }

    if (status === 'playing') {
      audioEngine.pause();
      dispatch(setStatus('paused'));
      stopProgressLoop();
      return;
    }

    await audioEngine.play();
    dispatch(setStatus('playing'));
    startProgressLoop();
  }, [currentTrack, dispatch, startProgressLoop, status, stopProgressLoop]);

  const seekTo = useCallback(
    (seconds: number) => {
      const duration = Number.isFinite(audioEngine.element.duration) ? audioEngine.element.duration : state.durationSec;
      const bounded = clamp(seconds, 0, Math.max(0, duration || 0));
      audioEngine.seek(bounded);
      dispatch(setProgressSec(bounded));
      progressLastCommitRef.current = bounded;
    },
    [dispatch, state.durationSec],
  );

  const setVolumeLevel = useCallback(
    (volume: number) => {
      const bounded = clamp(volume, 0, 1);
      dispatch(setVolume(bounded));
      audioEngine.setVolume(bounded);
    },
    [dispatch],
  );

  const playNext = useCallback(async () => {
    const nextTrack = resolveNextTrack('manual-next');
    if (nextTrack) {
      await playTrack(nextTrack, queue);
    }
  }, [playTrack, queue, resolveNextTrack]);

  const playPrevious = useCallback(async () => {
    const audio = audioEngine.element;
    if ((audio.currentTime || 0) > 3) {
      seekTo(0);
      return;
    }

    if (queue.length === 0) {
      return;
    }

    const currentIndex = getTrackIndex(queue, currentTrack?.id);

    if (state.isShuffleEnabled && queue.length > 1) {
      const randomIndex = pickRandomIndex(queue.length, currentIndex);
      const randomTrack = queue[randomIndex];
      if (randomTrack) {
        await playTrack(randomTrack, queue);
      }
      return;
    }

    if (currentIndex > 0) {
      await playTrack(queue[currentIndex - 1], queue);
      return;
    }

    if (state.repeatMode === 'all') {
      await playTrack(queue[queue.length - 1], queue);
    }
  }, [currentTrack?.id, playTrack, queue, seekTo, state.isShuffleEnabled, state.repeatMode]);

  const toggleShuffleMode = useCallback(() => {
    dispatch(toggleShuffle());
  }, [dispatch]);

  const cycleRepeat = useCallback(() => {
    dispatch(cycleRepeatMode());
  }, [dispatch]);

  const playQueueTrack = useCallback(
    async (index: number) => {
      const track = queue[index];
      if (!track) {
        return;
      }

      await playTrack(track, queue);
    },
    [playTrack, queue],
  );

  return {
    state,
    playTrack,
    togglePlayback,
    seekTo,
    setVolumeLevel,
    playNext,
    playPrevious,
    toggleShuffleMode,
    cycleRepeat,
    playQueueTrack,
  };
};
