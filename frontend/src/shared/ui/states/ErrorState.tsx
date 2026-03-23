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
    <div className='panel grid'>
      <strong>{message}</strong>
      {onRetry ? <Button onClick={onRetry}>Повторить</Button> : null}
    </div>
  );
};
