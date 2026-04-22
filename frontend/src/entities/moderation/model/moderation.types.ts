import type { AppRole } from '@/entities/session/model/session.types';

export type ModerationTargetType = 'TRACK' | 'PROFILE' | 'DEAL';
export type ModerationReportStatus = 'OPEN' | 'IN_REVIEW' | 'RESOLVED' | 'REJECTED';
export type ModerationPriority = 'LOW' | 'MEDIUM' | 'HIGH';
export type ModerationActorRole = Extract<AppRole, 'ADMIN' | 'MODERATOR'>;

export interface ModerationReportHistoryEntry {
  id: string;
  createdAt: string;
  actorId: string;
  actorDisplayName: string;
  actorRole: AppRole | 'USER';
  status: ModerationReportStatus;
  note: string;
}

export interface ModerationReport {
  id: string;
  createdAt: string;
  updatedAt: string;
  status: ModerationReportStatus;
  priority: ModerationPriority;
  targetType: ModerationTargetType;
  targetId: string;
  targetLabel: string;
  reason: string;
  comment: string;
  reporterUserId: string;
  reporterDisplayName: string;
  assigneeRole: ModerationActorRole | null;
  resolvedAt: string | null;
  history: ModerationReportHistoryEntry[];
}

export type ModerationActionType =
  | 'REPORT_CREATED'
  | 'REPORT_STATUS_CHANGED'
  | 'TRACK_HIDDEN'
  | 'TRACK_ARCHIVED'
  | 'TRACK_DELETED_SOFT'
  | 'USER_BLOCKED'
  | 'USER_UNBLOCKED';

export interface ModerationActionRecord {
  id: string;
  createdAt: string;
  actorId: string;
  actorDisplayName: string;
  actorRole: ModerationActorRole;
  actionType: ModerationActionType;
  targetType: 'REPORT' | 'TRACK' | 'USER';
  targetId: string;
  targetLabel: string;
  note: string;
  relatedReportId?: string;
}

export interface ModerationState {
  reports: ModerationReport[];
  actionHistory: ModerationActionRecord[];
}

export interface CreateModerationReportPayload {
  targetType: ModerationTargetType;
  targetId: string;
  targetLabel: string;
  reason: string;
  comment?: string;
  reporterUserId: string;
  reporterDisplayName: string;
}

export interface UpdateModerationReportStatusPayload {
  reportId: string;
  status: ModerationReportStatus;
  actorId: string;
  actorDisplayName: string;
  actorRole: ModerationActorRole;
  note?: string;
}
