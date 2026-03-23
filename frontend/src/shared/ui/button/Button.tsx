import type { ButtonHTMLAttributes, PropsWithChildren } from 'react';
import { cn } from '@/shared/lib/cn';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
}

export const Button = ({
  variant = 'primary',
  className,
  children,
  ...buttonProps
}: PropsWithChildren<ButtonProps>) => {
  return (
    <button
      className={cn('button', `button--${variant}`, className)}
      {...buttonProps}
    >
      {children}
    </button>
  );
};
