import { type ChangeEvent, type InputHTMLAttributes, useId, useState } from 'react';
import { cn } from '@/shared/lib/cn';

interface InputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

const getSelectedFileLabel = (files: FileList | null) => {
  if (!files || files.length === 0) {
    return '';
  }

  if (files.length === 1) {
    return files[0]?.name ?? '';
  }

  return `${files.length} файлов выбрано`;
};

export const Input = ({ label, hint, error, className, type, id, onChange, ...inputProps }: InputProps) => {
  const generatedId = useId();
  const inputId = id ?? generatedId;
  const [selectedFileLabel, setSelectedFileLabel] = useState('');

  const isFileInput = type === 'file';

  const handleFileChange = (event: ChangeEvent<HTMLInputElement>) => {
    setSelectedFileLabel(getSelectedFileLabel(event.currentTarget.files));
    onChange?.(event);
  };

  if (isFileInput) {
    return (
      <label className='field field--file' htmlFor={inputId}>
        {label ? <span className='field__label'>{label}</span> : null}
        <span className={cn('file-input', className)} data-empty={selectedFileLabel ? 'false' : 'true'}>
          <input
            id={inputId}
            className='file-input__native'
            type='file'
            onChange={handleFileChange}
            {...inputProps}
          />
          <span className='file-input__action'>Выбрать файл</span>
          <span className='file-input__meta'>{selectedFileLabel || 'Файл не выбран'}</span>
        </span>
        {error ? <span className='field__error'>{error}</span> : null}
        {!error && hint ? <span className='field__hint'>{hint}</span> : null}
      </label>
    );
  }

  return (
    <label className='field' htmlFor={inputId}>
      {label ? <span className='field__label'>{label}</span> : null}
      <input id={inputId} className={cn('input', className)} type={type} onChange={onChange} {...inputProps} />
      {error ? <span className='field__error'>{error}</span> : null}
      {!error && hint ? <span className='field__hint'>{hint}</span> : null}
    </label>
  );
};
