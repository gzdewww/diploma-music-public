import type { RoleDto } from '@/entities/role/model/role.types';

export interface UserDto {
  id: number;
  email: string;
  displayName: string;
  bio: string | null;
  isVerified: boolean;
  isDeleted: boolean;
  tokenBalance: number;
  createdAt: string;
  lastUpdatedAt: string;
  role: RoleDto;
}
