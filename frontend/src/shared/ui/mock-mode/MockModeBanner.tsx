import { env } from '@/shared/config/env';

const isMockMode = env.useLocalData && import.meta.env.DEV;

export const MockModeBanner = () => {
  if (!isMockMode) {
    return null;
  }

  return (
    <div className='mock-mode-banner' role='alert' aria-live='assertive'>
      <strong>Mock mode enabled</strong>
      <span>
        Вы используете локальные mock-данные. Production API отключен до выключения
        <code> VITE_USE_LOCAL_DATA</code>.
      </span>
    </div>
  );
};
