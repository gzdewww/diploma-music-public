import { useState } from 'react';

interface TrackComment {
  id: string;
  author: string;
  text: string;
  createdAt: string;
}

export const CommentsSection = () => {
  const [value, setValue] = useState('');
  const [comments, setComments] = useState<TrackComment[]>([]);

  return (
    <section className='panel comments-section'>
      <div className='comments-section__head'>
        <h2 className='page-section__title'>Комментарии</h2>
        <p className='page__subtitle'>
          Mock boundary: комментарии пока локальные в UI-сессии и не синхронизируются с backend.
        </p>
      </div>

      <form
        className='comments-section__composer'
        onSubmit={(event) => {
          event.preventDefault();

          const next = value.trim();

          if (!next) {
            return;
          }

          setComments((previous) => [
            {
              id: `comment-${Date.now()}`,
              author: 'Вы',
              text: next,
              createdAt: new Date().toISOString(),
            },
            ...previous,
          ]);
          setValue('');
        }}
      >
        <label className='field'>
          <span className='field__label'>Ваш комментарий</span>
          <textarea
            className='textarea'
            placeholder='Напишите впечатления о треке, лайауте, настроении...'
            value={value}
            onChange={(event) => setValue(event.target.value)}
          />
        </label>

        <button type='submit' className='button button--primary'>
          <span className='button__content'>
            <span className='button__label'>Отправить</span>
          </span>
        </button>
      </form>

      <div className='comments-section__list'>
        {comments.length === 0 ? (
          <p className='page__subtitle'>Комментариев пока нет.</p>
        ) : null}

        {comments.map((comment) => (
          <article key={comment.id} className='comment-item'>
            <div className='comment-item__head'>
              <strong>{comment.author}</strong>
              <small className='page__subtitle'>
                {new Date(comment.createdAt).toLocaleString('ru-RU')}
              </small>
            </div>
            <p>{comment.text}</p>
          </article>
        ))}
      </div>
    </section>
  );
};
