import { usePlayerController } from '@/entities/player/lib/usePlayerController';
import { Button } from '@/shared/ui/button/Button';

const formatTime = (seconds: number) => {
  if (!Number.isFinite(seconds)) {
    return '0:00';
  }

  const rounded = Math.floor(seconds);
  const minutes = Math.floor(rounded / 60);
  const restSeconds = rounded % 60;
  return `${minutes}:${String(restSeconds).padStart(2, '0')}`;
};

export const MiniPlayer = () => {
  const { state, playNext, playPrevious, seekTo, setVolumeLevel, togglePlayback } =
    usePlayerController();

  if (!state.currentTrack) {
    return null;
  }

  return (
    <footer
      style={{
        position: 'fixed',
        bottom: 0,
        left: 0,
        right: 0,
        background: '#0f172a',
        color: '#fff',
        borderTop: '1px solid rgba(255,255,255,0.15)',
      }}
    >
      <div className='page row row--between' style={{ paddingTop: '12px', paddingBottom: '12px' }}>
        <div>
          <div>{state.currentTrack.title}</div>
          <small style={{ opacity: 0.8 }}>{state.currentTrack.producerDisplayName}</small>
        </div>

        <div className='row'>
          <Button variant='ghost' onClick={() => void playPrevious()}>
            Prev
          </Button>
          <Button onClick={() => void togglePlayback()}>
            {state.status === 'playing' ? 'Pause' : 'Play'}
          </Button>
          <Button variant='ghost' onClick={() => void playNext()}>
            Next
          </Button>
        </div>

        <div className='row'>
          <small>
            {formatTime(state.progressSec)} / {formatTime(state.durationSec)}
          </small>
          <input
            type='range'
            min={0}
            max={Math.max(1, state.durationSec)}
            value={Math.min(state.progressSec, state.durationSec || 0)}
            onChange={(event) => seekTo(Number(event.target.value))}
          />
          <input
            type='range'
            min={0}
            max={1}
            step={0.01}
            value={state.volume}
            onChange={(event) => setVolumeLevel(Number(event.target.value))}
          />
        </div>
      </div>
    </footer>
  );
};
