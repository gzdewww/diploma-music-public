import type { SelectHTMLAttributes } from 'react';
import { cn } from '@/shared/lib/cn';

export interface SelectOption {
  label: string;
  value: string;
}

interface SelectProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  options: SelectOption[];
}

export const Select = ({
  label,
  hint,
  error,
  options,
  className,
  ...selectProps
}: SelectProps) => {
  return (
    <label className='field'>
      {label ? <span className='field__label'>{label}</span> : null}
      <select className={cn('select', className)} {...selectProps}>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>
      {error ? <span className='field__error'>{error}</span> : null}
      {!error && hint ? <span className='field__hint'>{hint}</span> : null}
    </label>
  );
};
