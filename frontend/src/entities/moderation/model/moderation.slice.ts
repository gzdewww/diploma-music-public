import { createSlice, type PayloadAction } from '@reduxjs/toolkit';
import type {
  CreateModerationReportPayload,
  ModerationActionRecord,
  ModerationReport,
  ModerationReportHistoryEntry,
  ModerationState,
  UpdateModerationReportStatusPayload,
} from '@/entities/moderation/model/moderation.types';

const initialState: ModerationState = {
  reports: [],
  actionHistory: [],
};

const buildReportPriority = (reason: string, targetType: ModerationReport['targetType']) => {
  const normalized = reason.toLowerCase();

  if (normalized.includes('fraud') || normalized.includes('scam')) {
    return 'HIGH' as const;
  }

  if (targetType === 'DEAL') {
    return 'HIGH' as const;
  }

  if (
    normalized.includes('abuse') ||
    normalized.includes('harass') ||
    normalized.includes('copyright')
  ) {
    return 'MEDIUM' as const;
  }

  return 'LOW' as const;
};

const buildReportHistoryEntry = (
  id: string,
  createdAt: string,
  actorId: string,
  actorDisplayName: string,
  actorRole: ModerationReportHistoryEntry['actorRole'],
  status: ModerationReport['status'],
  note: string,
): ModerationReportHistoryEntry => {
  return {
    id,
    createdAt,
    actorId,
    actorDisplayName,
    actorRole,
    status,
    note,
  };
};

export const moderationSlice = createSlice({
  name: 'moderation',
  initialState,
  reducers: {
    createModerationReport: {
      reducer: (state, action: PayloadAction<ModerationReport>) => {
        state.reports.unshift(action.payload);
      },
      prepare: (payload: CreateModerationReportPayload) => {
        const now = new Date().toISOString();
        const reportId = `report-${Date.now()}`;

        const report: ModerationReport = {
          id: reportId,
          createdAt: now,
          updatedAt: now,
          status: 'OPEN',
          priority: buildReportPriority(payload.reason, payload.targetType),
          targetType: payload.targetType,
          targetId: payload.targetId,
          targetLabel: payload.targetLabel,
          reason: payload.reason.trim(),
          comment: payload.comment?.trim() ?? '',
          reporterUserId: payload.reporterUserId,
          reporterDisplayName: payload.reporterDisplayName,
          assigneeRole: null,
          resolvedAt: null,
          history: [
            buildReportHistoryEntry(
              `history-${reportId}-created`,
              now,
              payload.reporterUserId,
              payload.reporterDisplayName,
              'USER',
              'OPEN',
              'Репорт создан пользователем.',
            ),
          ],
        };

        return { payload: report };
      },
    },
    updateModerationReportStatus: (
      state,
      action: PayloadAction<UpdateModerationReportStatusPayload>,
    ) => {
      const report = state.reports.find((item) => item.id === action.payload.reportId);

      if (!report) {
        return;
      }

      const now = new Date().toISOString();
      report.status = action.payload.status;
      report.updatedAt = now;
      report.assigneeRole = action.payload.actorRole;
      report.resolvedAt =
        action.payload.status === 'RESOLVED' || action.payload.status === 'REJECTED'
          ? now
          : null;

      const note =
        action.payload.note?.trim() ||
        (action.payload.status === 'IN_REVIEW'
          ? 'Репорт переведен в работу.'
          : action.payload.status === 'RESOLVED'
            ? 'Репорт отмечен как решенный.'
            : action.payload.status === 'REJECTED'
              ? 'Репорт отклонен.'
              : 'Статус обновлен.');

      report.history.unshift(
        buildReportHistoryEntry(
          `history-${report.id}-${Date.now()}`,
          now,
          action.payload.actorId,
          action.payload.actorDisplayName,
          action.payload.actorRole,
          action.payload.status,
          note,
        ),
      );
    },
    addModerationAction: (state, action: PayloadAction<ModerationActionRecord>) => {
      state.actionHistory.unshift(action.payload);
    },
    addModerationActions: (state, action: PayloadAction<ModerationActionRecord[]>) => {
      state.actionHistory.unshift(...action.payload);
    },
  },
});

export const {
  createModerationReport,
  updateModerationReportStatus,
  addModerationAction,
  addModerationActions,
} = moderationSlice.actions;
