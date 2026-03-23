import { useCallback, useEffect } from 'react';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { audioEngine } from '@/entities/player/lib/audioEngine';
import {
  setCurrentTrack,
  setDurationSec,
  setProgressSec,
  setQueue,
  setStatus,
  setVolume,
} from '@/entities/player/model/player.slice';
import {
  selectPlayerCurrentTrack,
  selectPlayerQueue,
  selectPlayerState,
  selectPlayerStatus,
} from '@/entities/player/model/player.selectors';
import type { TrackSummary } from '@/entities/track/model/track.types';

export const usePlayerController = () => {
  const dispatch = useAppDispatch();
  const state = useAppSelector(selectPlayerState);
  const currentTrack = useAppSelector(selectPlayerCurrentTrack);
  const queue = useAppSelector(selectPlayerQueue);
  const status = useAppSelector(selectPlayerStatus);

  const playTrack = useCallback(
    async (track: TrackSummary, nextQueue?: TrackSummary[]) => {
      if (nextQueue) {
        dispatch(setQueue(nextQueue));
      }

      dispatch(setCurrentTrack(track));
      await audioEngine.load(track.previewUrl);
      await audioEngine.play();
      dispatch(setStatus('playing'));
    },
    [dispatch],
  );

  useEffect(() => {
    audioEngine.setVolume(state.volume);
  }, [state.volume]);

  useEffect(() => {
    const audio = audioEngine.element;

    const onTimeUpdate = () => {
      dispatch(setProgressSec(audio.currentTime || 0));
    };

    const onLoaded = () => {
      dispatch(setDurationSec(audio.duration || 0));
    };

    const onEnded = () => {
      const currentIndex = queue.findIndex((item) => item.id === currentTrack?.id);
      const nextTrack = currentIndex >= 0 ? queue[currentIndex + 1] : undefined;

      if (nextTrack) {
        void playTrack(nextTrack, queue);
      } else {
        dispatch(setStatus('paused'));
      }
    };

    audio.addEventListener('timeupdate', onTimeUpdate);
    audio.addEventListener('loadedmetadata', onLoaded);
    audio.addEventListener('ended', onEnded);

    return () => {
      audio.removeEventListener('timeupdate', onTimeUpdate);
      audio.removeEventListener('loadedmetadata', onLoaded);
      audio.removeEventListener('ended', onEnded);
    };
  }, [currentTrack?.id, dispatch, playTrack, queue]);

  const togglePlayback = useCallback(async () => {
    if (!currentTrack) {
      return;
    }

    if (status === 'playing') {
      audioEngine.pause();
      dispatch(setStatus('paused'));
      return;
    }

    await audioEngine.play();
    dispatch(setStatus('playing'));
  }, [currentTrack, dispatch, status]);

  const seekTo = useCallback(
    (seconds: number) => {
      audioEngine.seek(seconds);
      dispatch(setProgressSec(seconds));
    },
    [dispatch],
  );

  const setVolumeLevel = useCallback(
    (volume: number) => {
      dispatch(setVolume(volume));
      audioEngine.setVolume(volume);
    },
    [dispatch],
  );

  const playNext = useCallback(async () => {
    const currentIndex = queue.findIndex((item) => item.id === currentTrack?.id);
    const nextTrack = currentIndex >= 0 ? queue[currentIndex + 1] : queue[0];

    if (nextTrack) {
      await playTrack(nextTrack, queue);
    }
  }, [currentTrack?.id, playTrack, queue]);

  const playPrevious = useCallback(async () => {
    const currentIndex = queue.findIndex((item) => item.id === currentTrack?.id);
    const previousTrack = currentIndex > 0 ? queue[currentIndex - 1] : undefined;

    if (previousTrack) {
      await playTrack(previousTrack, queue);
    }
  }, [currentTrack?.id, playTrack, queue]);

  return {
    state,
    playTrack,
    togglePlayback,
    seekTo,
    setVolumeLevel,
    playNext,
    playPrevious,
  };
};
