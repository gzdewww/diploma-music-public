import { useEffect } from 'react';
import { useFetchSessionQuery } from '@/entities/session/api/session.api';
import { env } from '@/shared/config/env';

export const SessionBootstrap = () => {
  const { refetch } = useFetchSessionQuery();

  useEffect(() => {
    if (!(env.useLocalData && import.meta.env.DEV)) {
      void refetch();
    }
  }, [refetch]);

  return null;
};
