import type { RoleDto } from '@/entities/role/model/role.types';

export interface UserDto {
  id: string;
  email: string;
  displayName: string;
  bio: string | null;
  isVerified: boolean;
  isDeleted: boolean;
  isBlocked: boolean;
  blockedReason: string | null;
  tokenBalance: number;
  createdAt: string;
  lastUpdatedAt: string;
  role: RoleDto;
}
