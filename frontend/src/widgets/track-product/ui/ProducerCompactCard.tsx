import { FiArrowUpRight, FiUser } from 'react-icons/fi';
import { Link } from 'react-router-dom';

interface ProducerCompactCardProps {
  producerDisplayName: string;
}

export const ProducerCompactCard = ({
  producerDisplayName,
}: ProducerCompactCardProps) => {
  return (
    <section className='panel producer-compact'>
      <div className='producer-compact__head'>
        <span className='producer-compact__avatar'>
          <FiUser aria-hidden='true' />
        </span>

        <div className='producer-compact__identity'>
          <small>Producer identity</small>
          <strong>{producerDisplayName}</strong>
          <p className='page__subtitle'>Автор трека и основной творческий контекст этой страницы.</p>
        </div>
      </div>

      <div className='producer-compact__actions'>
        <Link
          className='button button--ghost'
          to={`/catalog?q=${encodeURIComponent(producerDisplayName)}`}
        >
          <span className='button__content'>
            <span className='button__label'>Другие треки автора</span>
            <span className='button__icon'>
              <FiArrowUpRight aria-hidden='true' />
            </span>
          </span>
        </Link>
      </div>
    </section>
  );
};
