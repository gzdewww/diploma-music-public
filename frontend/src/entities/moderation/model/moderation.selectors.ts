import { createSelector } from '@reduxjs/toolkit';
import type { RootState } from '@/app/providers/store/store';
import type {
  ModerationPriority,
  ModerationReportStatus,
  ModerationTargetType,
} from '@/entities/moderation/model/moderation.types';

export const selectModerationState = (state: RootState) => state.moderation;
export const selectModerationReports = (state: RootState) => state.moderation.reports;
export const selectModerationActionHistory = (state: RootState) =>
  state.moderation.actionHistory;

export const selectModerationReportsSorted = createSelector(
  selectModerationReports,
  (reports) => {
    return [...reports].sort((a, b) => +new Date(b.updatedAt) - +new Date(a.updatedAt));
  },
);

export const selectModerationReportById = (reportId: string) => (state: RootState) =>
  state.moderation.reports.find((report) => report.id === reportId) ?? null;

export const selectModerationReportsByStatus =
  (status: ModerationReportStatus | 'ALL') => (state: RootState) => {
    if (status === 'ALL') {
      return state.moderation.reports;
    }

    return state.moderation.reports.filter((report) => report.status === status);
  };

export const selectModerationQueueStats = createSelector(
  selectModerationReports,
  (reports) => {
    const stats = {
      total: reports.length,
      open: 0,
      inReview: 0,
      resolved: 0,
      rejected: 0,
      highPriority: 0,
      mediumPriority: 0,
      lowPriority: 0,
      byTargetType: {
        TRACK: 0,
        PROFILE: 0,
        DEAL: 0,
      } as Record<ModerationTargetType, number>,
    };

    reports.forEach((report) => {
      if (report.status === 'OPEN') {
        stats.open += 1;
      } else if (report.status === 'IN_REVIEW') {
        stats.inReview += 1;
      } else if (report.status === 'RESOLVED') {
        stats.resolved += 1;
      } else if (report.status === 'REJECTED') {
        stats.rejected += 1;
      }

      if (report.priority === 'HIGH') {
        stats.highPriority += 1;
      } else if (report.priority === 'MEDIUM') {
        stats.mediumPriority += 1;
      } else if (report.priority === 'LOW') {
        stats.lowPriority += 1;
      }

      stats.byTargetType[report.targetType] += 1;
    });

    return stats;
  },
);

export const selectModerationReportCountsByPriority = createSelector(
  selectModerationReports,
  (reports) => {
    return reports.reduce<Record<ModerationPriority, number>>(
      (acc, report) => {
        acc[report.priority] += 1;
        return acc;
      },
      { LOW: 0, MEDIUM: 0, HIGH: 0 },
    );
  },
);
