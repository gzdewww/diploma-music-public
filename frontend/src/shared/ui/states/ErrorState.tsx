import { getTypedErrorMessage } from '@/shared/api/error';
import { Button } from '@/shared/ui/button/Button';

interface ErrorStateProps {
  message?: string;
  error?: unknown;
  onRetry?: () => void;
}

export const ErrorState = ({
  message = 'Не удалось загрузить данные',
  error,
  onRetry,
}: ErrorStateProps) => {
  const resolvedMessage = error ? getTypedErrorMessage(error, message) : message;
  return (
    <div className='panel error-state'>
      <strong>{resolvedMessage}</strong>
      <p>Проверьте соединение и повторите попытку.</p>
      {onRetry ? <Button onClick={onRetry}>Повторить</Button> : null}
    </div>
  );
};
