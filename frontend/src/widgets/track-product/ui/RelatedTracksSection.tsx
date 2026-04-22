import { IoMusicalNotesSharp as FiMusic } from 'react-icons/io5';
import { Link } from 'react-router-dom';
import { getProducerPath, getTrackPath } from '@/shared/lib/marketplaceLinks';
import type { TrackSummary } from '@/entities/track/model/track.types';

interface RelatedTracksSectionProps {
  tracks: TrackSummary[];
}

export const RelatedTracksSection = ({ tracks }: RelatedTracksSectionProps) => {
  return (
    <section className='panel related-section'>
      <div className='related-section__head'>
        <h2 className='page-section__title'>В том же вайбе</h2>
        <p className='page__subtitle'>Треки с близким характером и продакшн-настроением.</p>
      </div>

      <div className='related-track-row'>
        {tracks.map((track) => (
          <article key={track.id} className='related-track-card'>
            <Link className='related-track-card__cover' to={getTrackPath(track.id)}>
              {track.coverUrl ? (
                <img src={track.coverUrl} alt={`Обложка ${track.title}`} className='related-track-card__image' />
              ) : (
                <span className='related-track-card__fallback'>
                  <FiMusic aria-hidden='true' />
                </span>
              )}
            </Link>

            <span className='related-track-card__meta'>
              <Link className='related-track-card__title-link' to={getTrackPath(track.id)}>
                {track.title}
              </Link>
              <Link className='related-track-card__producer-link' to={getProducerPath(track.producerDisplayName)}>
                {track.producerDisplayName}
              </Link>
            </span>

            <span className='related-track-card__foot'>
              <span>{track.genres[0] ?? 'Трек'}</span>
              <strong>{track.prices.basic} ток.</strong>
            </span>
          </article>
        ))}
      </div>
    </section>
  );
};


