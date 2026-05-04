import type { AppRole } from '@/entities/session/model/session.types';

export interface AppNavItem {
  to: string;
  label: string;
  hint?: string;
  roles?: AppRole[];
}

export const publicNavItems: AppNavItem[] = [
  { to: '/home', label: 'Главная' },
  { to: '/catalog', label: 'Каталог' },
  { to: '/producers', label: 'Продюсеры' },
];

export const buyerNavItems: AppNavItem[] = [
  { to: '/profile', label: 'Кабинет', hint: 'Покупки и избранное' },
  { to: '/messages', label: 'Сообщения', hint: 'Диалоги и поддержка' },
  { to: '/cart', label: 'Корзина', hint: 'Проверка позиций' },
  { to: '/checkout', label: 'Оформление', hint: 'Подтверждение покупки' },
];

export const producerNavItems: AppNavItem[] = [
  { to: '/studio', label: 'Студия', hint: 'Сводка продаж' },
  { to: '/messages', label: 'Сообщения', hint: 'Связь с покупателями' },
  { to: '/studio/tracks', label: 'Мои треки', hint: 'Управление релизами' },
  { to: '/studio/upload', label: 'Загрузить трек', hint: 'Новый релиз' },
  { to: '/studio/transactions', label: 'Транзакции', hint: 'Продажи и лицензии' },
  { to: '/studio/balance', label: 'Баланс', hint: 'Вывод средств' },
];

export const moderatorNavItems: AppNavItem[] = [
  { to: '/messages', label: 'Сообщения', hint: 'Внутренняя коммуникация' },
  { to: '/moderation', label: 'Модерация', hint: 'Очередь проверок' },
];

export const adminNavItems: AppNavItem[] = [
  { to: '/messages', label: 'Сообщения', hint: 'Внутренние диалоги' },
  { to: '/moderation', label: 'Модерация', hint: 'Контроль публикаций' },
  { to: '/admin/overview', label: 'Админ-обзор', hint: 'Платформенные метрики' },
];

export const getWorkspaceNavItems = (role?: AppRole): AppNavItem[] => {
  if (role === 'PRODUCER') {
    return producerNavItems;
  }

  if (role === 'ADMIN') {
    return adminNavItems;
  }

  if (role === 'MODERATOR') {
    return moderatorNavItems;
  }

  if (role === 'BUYER') {
    return buyerNavItems;
  }

  return [];
};

export const getHeaderWorkspaceEntry = (role?: AppRole): AppNavItem | null => {
  if (role === 'PRODUCER') {
    return { to: '/studio', label: 'Студия' };
  }

  if (role === 'ADMIN' || role === 'MODERATOR') {
    return { to: '/moderation', label: 'Модерация' };
  }

  if (role === 'BUYER') {
    return { to: '/profile', label: 'Кабинет' };
  }

  return null;
};
