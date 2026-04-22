import { cn } from '@/shared/lib/cn';
import { getUserInitials } from '@/shared/lib/user/getUserInitials';

interface UserAvatarProps {
  displayName: string;
  avatarUrl?: string | null;
  size?: 'sm' | 'md' | 'lg';
  className?: string;
}

export const UserAvatar = ({
  displayName,
  avatarUrl,
  size = 'md',
  className,
}: UserAvatarProps) => {
  return (
    <span className={cn('user-avatar', `user-avatar--${size}`, className)} aria-hidden='true'>
      {avatarUrl ? (
        <img className='user-avatar__image' src={avatarUrl} alt='' loading='lazy' />
      ) : (
        getUserInitials(displayName)
      )}
    </span>
  );
};
