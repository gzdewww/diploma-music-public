export const LoadingState = ({ message = 'Загрузка...' }: { message?: string }) => {
  return (
    <div className='panel loading-state'>
      <strong>{message}</strong>
      <p>Подготавливаем данные...</p>
    </div>
  );
};
