import type { InputHTMLAttributes } from 'react';
import { cn } from '@/shared/lib/cn';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

export const Input = ({ label, hint, error, className, ...inputProps }: InputProps) => {
  return (
    <label className='field'>
      {label ? <span className='field__label'>{label}</span> : null}
      <input className={cn('input', className)} {...inputProps} />
      {error ? <span className='field__error'>{error}</span> : null}
      {!error && hint ? <span className='field__hint'>{hint}</span> : null}
    </label>
  );
};
