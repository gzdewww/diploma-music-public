import { Link } from 'react-router-dom';
import { getAlbumPath, getPlaylistPath } from '@/shared/lib/marketplaceLinks';
import type { TrackSummary } from '@/entities/track/model/track.types';

interface MetadataSectionProps {
  track: TrackSummary;
}

export const MetadataSection = ({ track }: MetadataSectionProps) => {
  return (
    <section className='panel track-metadata'>
      <div className='track-metadata__head'>
        <h2 className='page-section__title'>Данные трека</h2>
        <p className='page__subtitle'>Структурированные параметры для быстрого продакшн-решения.</p>
      </div>

      <div className='track-metadata__facts'>
        <article className='track-metadata__fact'>
          <span>Темп</span>
          <strong>{track.bpm} BPM</strong>
        </article>

        <article className='track-metadata__fact'>
          <span>Тональность</span>
          <strong>{track.key}</strong>
        </article>

        <article className='track-metadata__fact'>
          <span>Релиз</span>
          <strong>{new Date(track.createdAt).toLocaleDateString('ru-RU')}</strong>
        </article>

        <article className='track-metadata__fact'>
          <span>Альбом</span>
          {track.album ? (
            <strong>
              <Link className='track-scene__link' to={getAlbumPath(track.album)}>
                {track.album}
              </Link>
            </strong>
          ) : (
            <strong>Сингл</strong>
          )}
        </article>
      </div>

      <div className='track-metadata__clusters'>
        <div className='track-metadata__cluster'>
          <small>Жанры</small>
          <div className='track-meta-cloud'>
            {track.genres.map((genre) => (
              <span key={genre} className='track-meta-pill'>
                {genre}
              </span>
            ))}
          </div>
        </div>

        <div className='track-metadata__cluster'>
          <small>Теги</small>
          <div className='track-meta-cloud'>
            {track.tags.length > 0 ? (
              track.tags.map((tag) => {
                if (tag.toLowerCase().startsWith('playlist-')) {
                  return (
                    <Link key={tag} className='track-meta-pill' to={getPlaylistPath(tag)}>
                      #{tag}
                    </Link>
                  );
                }

                return (
                  <span key={tag} className='track-meta-pill'>
                    #{tag}
                  </span>
                );
              })
            ) : (
              <span className='track-meta-pill'>Теги не указаны</span>
            )}
          </div>
        </div>
      </div>
    </section>
  );
};
