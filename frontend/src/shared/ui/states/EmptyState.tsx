export const EmptyState = ({
  title = 'Пока пусто',
  description,
}: {
  title?: string;
  description?: string;
}) => {
  return (
    <div className='panel'>
      <strong>{title}</strong>
      {description ? <p className='page__subtitle'>{description}</p> : null}
    </div>
  );
};
