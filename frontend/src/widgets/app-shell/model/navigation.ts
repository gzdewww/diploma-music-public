import type { AppRole } from '@/entities/session/model/session.types';

export interface AppNavItem {
  to: string;
  label: string;
  roles?: AppRole[];
}

export const primaryNavItems: AppNavItem[] = [
  { to: '/catalog', label: 'Каталог' },
  { to: '/cart', label: 'Корзина' },
  { to: '/profile', label: 'Профиль' },
];

const workspaceNavItems: AppNavItem[] = [
  { to: '/producer/upload', label: 'Загрузка трека', roles: ['PRODUCER'] },
  { to: '/producer/tracks', label: 'Мои треки', roles: ['PRODUCER'] },
  {
    to: '/admin/moderation',
    label: 'Модерация',
    roles: ['ADMIN', 'MODERATOR'],
  },
];

const canAccess = (item: AppNavItem, role?: AppRole) => {
  if (!item.roles || item.roles.length === 0) {
    return true;
  }

  if (!role) {
    return false;
  }

  return item.roles.includes(role);
};

export const getWorkspaceNavItems = (role?: AppRole) => {
  return workspaceNavItems.filter((item) => canAccess(item, role));
};

export const getSidebarNavItems = (role?: AppRole) => {
  return [...primaryNavItems, ...getWorkspaceNavItems(role)];
};
