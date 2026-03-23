import { Link } from 'react-router-dom';
import { usePlayerController } from '@/entities/player/lib/usePlayerController';
import type { TrackSummary } from '@/entities/track/model/track.types';
import { AddToCartButton } from '@/features/cart/add-track/ui/AddToCartButton';
import { Button } from '@/shared/ui/button/Button';
import { Card } from '@/shared/ui/card/Card';

interface TrackListProps {
  tracks: TrackSummary[];
}

export const TrackList = ({ tracks }: TrackListProps) => {
  const { playTrack } = usePlayerController();

  return (
    <div className='grid grid--tracks'>
      {tracks.map((track) => (
        <Card key={track.id} className='grid'>
          <div className='row row--between'>
            <strong>{track.title}</strong>
            <span className='badge'>{track.genres[0] ?? 'Unknown'}</span>
          </div>

          <div className='page__subtitle'>{track.producerDisplayName}</div>

          <div className='row'>
            <small>{track.bpm} BPM</small>
            <small>{track.key}</small>
            <small>{track.likes} likes</small>
          </div>

          <div className='row' style={{ flexWrap: 'wrap' }}>
            <Button onClick={() => void playTrack(track, tracks)}>Play</Button>
            <AddToCartButton track={track} />
            <Link to={`/tracks/${track.id}`}>Подробнее</Link>
          </div>
        </Card>
      ))}
    </div>
  );
};
