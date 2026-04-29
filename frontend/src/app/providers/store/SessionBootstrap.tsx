import { useEffect } from 'react';
import { useFetchSessionQuery } from '@/entities/session/api/session.api';

export const SessionBootstrap = () => {
  const { refetch } = useFetchSessionQuery();

  useEffect(() => {
    void refetch();
  }, [refetch]);

  return null;
};
