import { Button } from '@/shared/ui/button/Button';

interface ErrorStateProps {
  message?: string;
  onRetry?: () => void;
}

export const ErrorState = ({
  message = 'Не удалось загрузить данные',
  onRetry,
}: ErrorStateProps) => {
  return (
    <div className='panel error-state'>
      <strong>{message}</strong>
      <p>Проверьте соединение и повторите попытку.</p>
      {onRetry ? <Button onClick={onRetry}>Повторить</Button> : null}
    </div>
  );
};
