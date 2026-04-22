import {
  IoCheckmarkCircle as FiCheckCircle,
  IoCloseCircle as FiCloseCircle,
  IoHourglass as FiClock,
} from 'react-icons/io5';
import type { VerificationStatus } from '@/entities/user/model/userProfile.types';
import { verificationStatusLabel } from '@/entities/user/model/userProfile.utils';
import { cn } from '@/shared/lib/cn';

interface ProfileVerificationBadgeProps {
  status: VerificationStatus;
}

export const ProfileVerificationBadge = ({ status }: ProfileVerificationBadgeProps) => {
  return (
    <span
      className={cn(
        'profile-verification-badge',
        status === 'VERIFIED' && 'profile-verification-badge--verified',
        status === 'PENDING' && 'profile-verification-badge--pending',
        status === 'REJECTED' && 'profile-verification-badge--rejected',
      )}
    >
      {status === 'VERIFIED' ? <FiCheckCircle aria-hidden='true' /> : null}
      {status === 'PENDING' ? <FiClock aria-hidden='true' /> : null}
      {status === 'REJECTED' ? <FiCloseCircle aria-hidden='true' /> : null}
      {verificationStatusLabel[status]}
    </span>
  );
};
