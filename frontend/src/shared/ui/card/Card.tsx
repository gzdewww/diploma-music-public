import type { PropsWithChildren } from 'react';
import { cn } from '@/shared/lib/cn';

interface CardProps {
  className?: string;
}

export const Card = ({ className, children }: PropsWithChildren<CardProps>) => {
  return <article className={cn('panel', className)}>{children}</article>;
};
