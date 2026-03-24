import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { clearSession } from '@/entities/session/model/session.slice';
import { Button } from '@/shared/ui/button/Button';

export const AppHeader = () => {
  const dispatch = useAppDispatch();
  const user = useAppSelector(selectSessionUser);

  return (
    <header className='app-header'>
      <div className='page row row--between app-header__inner'>
        <div className='row'>
          <Link to='/catalog'>Catalog</Link>
          <Link to='/cart'>Cart</Link>
          <Link to='/profile'>Profile</Link>
          {user?.role === 'PRODUCER' ? <Link to='/producer/upload'>Upload</Link> : null}
          {user?.role === 'PRODUCER' ? <Link to='/producer/tracks'>My Tracks</Link> : null}
          {user && (user.role === 'ADMIN' || user.role === 'MODERATOR') ? (
            <Link to='/admin/moderation'>Moderation</Link>
          ) : null}
        </div>

        <div className='row'>
          {user ? (
            <>
              <span className='badge'>
                {user.displayName} ({user.role})
              </span>
              <span>{user.tokenBalance} ток.</span>
              <Button variant='ghost' onClick={() => dispatch(clearSession())}>
                Выйти
              </Button>
            </>
          ) : (
            <Link to='/login'>Войти</Link>
          )}
        </div>
      </div>
    </header>
  );
};
