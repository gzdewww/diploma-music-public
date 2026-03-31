export const EmptyState = ({
  title = 'Пока пусто',
  description,
}: {
  title?: string;
  description?: string;
}) => {
  return (
    <div className='panel empty-state'>
      <strong>{title}</strong>
      {description ? <p>{description}</p> : null}
    </div>
  );
};
