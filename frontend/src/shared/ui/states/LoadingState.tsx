export const LoadingState = ({ message = 'Загрузка...' }: { message?: string }) => {
  return <div className='panel'>{message}</div>;
};
