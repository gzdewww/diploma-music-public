import { Link } from 'react-router-dom';

export const NotFoundPage = () => {
  return (
    <main className='page'>
      <section className='panel grid'>
        <h1 className='page__title'>Страница не найдена</h1>
        <p className='page__subtitle'>Проверьте адрес или вернитесь на главную.</p>
        <Link to='/home'>Перейти на Home</Link>
      </section>
    </main>
  );
};
