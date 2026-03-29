import type { ButtonHTMLAttributes, PropsWithChildren, ReactNode } from 'react';
import { cn } from '@/shared/lib/cn';

type ButtonVariant = 'primary' | 'secondary' | 'ghost' | 'danger';

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: ButtonVariant;
  startIcon?: ReactNode;
  iconOnly?: boolean;
}

export const Button = ({
  variant = 'primary',
  className,
  startIcon,
  iconOnly = false,
  children,
  ...buttonProps
}: PropsWithChildren<ButtonProps>) => {
  return (
    <button
      className={cn('button', `button--${variant}`, iconOnly && 'button--icon-only', className)}
      {...buttonProps}
    >
      <span className='button__content'>
        {startIcon ? <span className='button__icon'>{startIcon}</span> : null}
        {children ? <span className='button__label'>{children}</span> : null}
      </span>
    </button>
  );
};
