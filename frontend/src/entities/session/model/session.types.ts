export type AppRole = 'ADMIN' | 'MODERATOR' | 'PRODUCER' | 'BUYER';

export interface SessionUser {
  id: string;
  email: string;
  displayName: string;
  role: AppRole;
  isVerified: boolean;
  tokenBalance: number;
  avatarUrl?: string | null;
}

export interface SessionState {
  status: 'loading' | 'anonymous' | 'authenticated';
  user: SessionUser | null;
}
