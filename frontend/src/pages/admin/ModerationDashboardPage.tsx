import { useMemo, useState } from 'react';
import {
  IoArchiveSharp,
  IoBanSharp,
  IoCheckmarkDoneSharp,
  IoEyeOffSharp,
  IoTrashSharp,
} from 'react-icons/io5';
import { useAppSelector } from '@/app/providers/store/hooks';
import {
  useGetReportsQuery,
  useUpdateReportStatusMutation,
} from '@/entities/report/api/reports.api';
import type { ReportRecord, ReportStatus, ReportTargetType } from '@/entities/report/model/report.types';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { useGetCatalogTracksQuery, useUpdateTrackLifecycleMutation } from '@/entities/track/api/tracks.api';
import type { TrackLifecycleStatus, TrackSummary } from '@/entities/track/model/track.types';
import { useGetUsersQuery, useSetUserBlockedStatusMutation } from '@/entities/user/api/users.api';
import type { UserProfile } from '@/entities/user/model/userProfile.types';
import { Button } from '@/shared/ui/button/Button';
import { Modal } from '@/shared/ui/modal/Modal';
import { EmptyState } from '@/shared/ui/states/EmptyState';
import { ErrorState } from '@/shared/ui/states/ErrorState';
import { LoadingState } from '@/shared/ui/states/LoadingState';

const reportStatusLabel: Record<ReportStatus, string> = {
  OPEN: 'Новый',
  IN_REVIEW: 'В работе',
  RESOLVED: 'Решен',
  REJECTED: 'Отклонен',
};

const reportTargetLabel: Record<ReportTargetType, string> = {
  TRACK: 'Трек',
  PROFILE: 'Профиль',
  DEAL: 'Сделка',
};

const trackLifecycleLabel: Record<TrackLifecycleStatus, string> = {
  DRAFT: 'Черновик',
  PUBLISHED: 'Опубликован',
  HIDDEN: 'Скрыт',
  ARCHIVED: 'Архив',
};

type TrackActionType = 'HIDE' | 'ARCHIVE' | 'DELETE';
type ModerationActorRole = Extract<UserProfile['role'], 'ADMIN' | 'MODERATOR'>;

type ModerationUserRow = {
  userId: string;
  displayName: string;
  email: string;
  role: UserProfile['role'];
  isBlocked: boolean;
  blockedReason: string | null;
};

type ModerationReportRow = ReportRecord & {
  targetLabel: string;
  priority: 'LOW' | 'MEDIUM' | 'HIGH';
};

type PendingAction =
  | {
      kind: 'TRACK';
      track: TrackSummary;
      actionType: TrackActionType;
      nextStatus: TrackLifecycleStatus;
      relatedReportId?: string;
    }
  | {
      kind: 'USER';
      user: ModerationUserRow;
      nextBlockedState: boolean;
      relatedReportId?: string;
    };

const canModerateUserRole = (
  actorRole: ModerationActorRole | undefined,
  targetRole: UserProfile['role'],
) => {
  if (!actorRole) {
    return false;
  }

  if (actorRole === 'ADMIN') {
    return true;
  }

  return targetRole !== 'ADMIN' && targetRole !== 'MODERATOR';
};

const resolveReportPriority = (report: ReportRecord): ModerationReportRow['priority'] => {
  const reason = report.reason.toLowerCase();
  if (report.targetType === 'DEAL' || reason.includes('fraud') || reason.includes('scam')) {
    return 'HIGH';
  }
  if (reason.includes('abuse') || reason.includes('harass') || reason.includes('copyright')) {
    return 'MEDIUM';
  }
  return 'LOW';
};

const resolveTrackActionMeta = (actionType: TrackActionType) => {
  if (actionType === 'HIDE') {
    return {
      actionLabel: 'Скрыть трек',
      successLabel: 'Трек скрыт из каталога.',
      note: 'Контент скрыт модерацией.',
    };
  }

  if (actionType === 'ARCHIVE') {
    return {
      actionLabel: 'Архивировать трек',
      successLabel: 'Трек отправлен в архив.',
      note: 'Контент архивирован модерацией.',
    };
  }

  return {
    actionLabel: 'Удалить трек',
    successLabel: 'Трек архивирован как soft-delete.',
    note: 'Удаление выполнено через архивирование трека.',
  };
};

export const ModerationDashboardPage = () => {
  const sessionUser = useAppSelector(selectSessionUser);
  const actorRole: ModerationActorRole | null =
    sessionUser?.role === 'ADMIN' || sessionUser?.role === 'MODERATOR'
      ? sessionUser.role
      : null;

  const reportsQuery = useGetReportsQuery();
  const usersQuery = useGetUsersQuery();
  const tracksQuery = useGetCatalogTracksQuery({
    page: 1,
    pageSize: 250,
    sort: 'newest',
    includeUnpublished: true,
  });

  const [updateReportStatus] = useUpdateReportStatusMutation();
  const [updateTrackLifecycle] = useUpdateTrackLifecycleMutation();
  const [setUserBlockedStatus] = useSetUserBlockedStatusMutation();

  const [reportStatusFilter, setReportStatusFilter] = useState<ReportStatus | 'ALL'>('ALL');
  const [reportTargetFilter, setReportTargetFilter] = useState<ReportTargetType | 'ALL'>('ALL');
  const [trackStatusFilter, setTrackStatusFilter] = useState<TrackLifecycleStatus | 'ALL'>('ALL');
  const [userFilter, setUserFilter] = useState<'ALL' | 'BLOCKED' | 'ACTIVE'>('ALL');
  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [actionNote, setActionNote] = useState('');
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [pendingActionKey, setPendingActionKey] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const moderationUsers = useMemo<ModerationUserRow[]>(() => {
    return (usersQuery.data ?? [])
      .map((user) => ({
        userId: user.id,
        displayName: user.displayName,
        email: user.email,
        role: user.role.name as UserProfile['role'],
        isBlocked: user.isBlocked,
        blockedReason: user.blockedReason,
      }))
      .sort((a, b) => a.displayName.localeCompare(b.displayName, 'ru-RU'));
  }, [usersQuery.data]);

  const tracksById = useMemo(() => {
    return new Map((tracksQuery.data?.items ?? []).map((track) => [track.id, track]));
  }, [tracksQuery.data?.items]);

  const usersById = useMemo(() => {
    return new Map(moderationUsers.map((user) => [user.userId, user]));
  }, [moderationUsers]);

  const reports = useMemo<ModerationReportRow[]>(() => {
    return [...(reportsQuery.data ?? [])]
      .sort((a, b) => +new Date(b.createdAt) - +new Date(a.createdAt))
      .map((report) => {
        const track = report.targetType === 'TRACK' ? tracksById.get(report.targetId) : null;
        const user = report.targetType === 'PROFILE' ? usersById.get(report.targetId) : null;
        return {
          ...report,
          targetLabel: track?.title ?? user?.displayName ?? `${report.targetType} ${report.targetId}`,
          priority: resolveReportPriority(report),
        };
      });
  }, [reportsQuery.data, tracksById, usersById]);

  const queueStats = useMemo(() => {
    return {
      total: reports.length,
      open: reports.filter((report) => report.status === 'OPEN').length,
      inReview: reports.filter((report) => report.status === 'IN_REVIEW').length,
      resolved: reports.filter((report) => report.status === 'RESOLVED').length,
      highPriority: reports.filter((report) => report.priority === 'HIGH').length,
    };
  }, [reports]);

  const moderationTracks = useMemo(() => {
    const tracks = tracksQuery.data?.items ?? [];
    return tracks.filter((track) => trackStatusFilter === 'ALL' || track.lifecycleStatus === trackStatusFilter);
  }, [trackStatusFilter, tracksQuery.data?.items]);

  const filteredReports = useMemo(() => {
    return reports.filter((report) => {
      const byStatus = reportStatusFilter === 'ALL' || report.status === reportStatusFilter;
      const byTarget = reportTargetFilter === 'ALL' || report.targetType === reportTargetFilter;
      return byStatus && byTarget;
    });
  }, [reportStatusFilter, reportTargetFilter, reports]);

  const filteredUsers = useMemo(() => {
    return moderationUsers.filter((user) => {
      if (userFilter === 'ALL') {
        return true;
      }
      return userFilter === 'BLOCKED' ? user.isBlocked : !user.isBlocked;
    });
  }, [moderationUsers, userFilter]);

  const selectedReport = useMemo(() => {
    return reports.find((report) => report.id === selectedReportId) ?? null;
  }, [reports, selectedReportId]);

  const selectedTrack = selectedReport?.targetType === 'TRACK'
    ? tracksById.get(selectedReport.targetId) ?? null
    : null;
  const selectedProfileTarget = selectedReport?.targetType === 'PROFILE'
    ? usersById.get(selectedReport.targetId) ?? null
    : null;
  const isBackofficeUser = Boolean(actorRole);

  const handleReportStatusChange = async (report: ModerationReportRow, status: ReportStatus) => {
    if (!sessionUser || !actorRole || !isBackofficeUser) {
      return;
    }

    try {
      await updateReportStatus({ reportId: report.id, status }).unwrap();
      setStatusMessage(`Репорт ${report.id} переведен в статус: ${reportStatusLabel[status]}.`);
      setReviewNote('');
    } catch {
      setStatusMessage('Не удалось обновить статус репорта.');
    }
  };

  const openTrackActionConfirmation = (
    track: TrackSummary,
    actionType: TrackActionType,
    relatedReportId?: string,
  ) => {
    const nextStatus: TrackLifecycleStatus = actionType === 'HIDE' ? 'HIDDEN' : 'ARCHIVED';

    setPendingAction({
      kind: 'TRACK',
      track,
      actionType,
      nextStatus,
      relatedReportId,
    });
    setActionNote('');
  };

  const openUserActionConfirmation = (
    user: ModerationUserRow,
    nextBlockedState: boolean,
    relatedReportId?: string,
  ) => {
    setPendingAction({
      kind: 'USER',
      user,
      nextBlockedState,
      relatedReportId,
    });
    setActionNote(user.blockedReason ?? '');
  };

  const confirmPendingAction = async () => {
    if (!pendingAction || !sessionUser || !actorRole || !isBackofficeUser) {
      return;
    }

    const currentActionKey = `${pendingAction.kind}-${Date.now()}`;
    setPendingActionKey(currentActionKey);
    setStatusMessage(null);

    try {
      if (pendingAction.kind === 'TRACK') {
        const meta = resolveTrackActionMeta(pendingAction.actionType);
        await updateTrackLifecycle({
          trackId: pendingAction.track.id,
          lifecycleStatus: pendingAction.nextStatus,
        }).unwrap();

        if (pendingAction.relatedReportId) {
          await updateReportStatus({
            reportId: pendingAction.relatedReportId,
            status: 'RESOLVED',
          }).unwrap();
        }

        setStatusMessage(meta.successLabel);
      } else {
        await setUserBlockedStatus({
          userId: pendingAction.user.userId,
          isBlocked: pendingAction.nextBlockedState,
          reason: actionNote,
          actorRole,
        }).unwrap();

        if (pendingAction.relatedReportId) {
          await updateReportStatus({
            reportId: pendingAction.relatedReportId,
            status: 'RESOLVED',
          }).unwrap();
        }

        setStatusMessage(
          pendingAction.nextBlockedState
            ? `Пользователь ${pendingAction.user.displayName} заблокирован.`
            : `Пользователь ${pendingAction.user.displayName} разблокирован.`,
        );
      }

      setPendingAction(null);
      setActionNote('');
    } catch {
      setStatusMessage('Не удалось выполнить модерационное действие. Повторите попытку.');
    } finally {
      setPendingActionKey(null);
    }
  };

  return (
    <main className='page'>
      <header className='page__header'>
        <h1 className='page__title page__title--dense'>Модерация</h1>
        <p className='page__subtitle'>Очереди репортов, проверка контента и модерация пользователей.</p>
      </header>

      <section className='studio-stats'>
        <article className='panel studio-stat-card'>
          <strong>{queueStats.open}</strong>
          <span>Новые репорты</span>
        </article>
        <article className='panel studio-stat-card'>
          <strong>{queueStats.inReview}</strong>
          <span>В работе</span>
        </article>
        <article className='panel studio-stat-card'>
          <strong>{queueStats.resolved}</strong>
          <span>Решено</span>
        </article>
        <article className='panel studio-stat-card'>
          <strong>{queueStats.highPriority}</strong>
          <span>Высокий приоритет</span>
        </article>
      </section>

      {statusMessage ? <p className='page__subtitle'>{statusMessage}</p> : null}

      <section className='panel grid'>
        <div className='row row--between'>
          <h2 className='page-section__title'>Очередь репортов</h2>
          <span className='track-meta-pill'>Всего: {queueStats.total}</span>
        </div>

        <div className='row'>
          <label className='field'>
            <span className='field__label'>Статус</span>
            <select
              className='select'
              value={reportStatusFilter}
              onChange={(event) => setReportStatusFilter(event.target.value as ReportStatus | 'ALL')}
            >
              <option value='ALL'>Все</option>
              <option value='OPEN'>Новый</option>
              <option value='IN_REVIEW'>В работе</option>
              <option value='RESOLVED'>Решен</option>
              <option value='REJECTED'>Отклонен</option>
            </select>
          </label>

          <label className='field'>
            <span className='field__label'>Тип</span>
            <select
              className='select'
              value={reportTargetFilter}
              onChange={(event) => setReportTargetFilter(event.target.value as ReportTargetType | 'ALL')}
            >
              <option value='ALL'>Все</option>
              <option value='TRACK'>Трек</option>
              <option value='PROFILE'>Профиль</option>
              <option value='DEAL'>Сделка</option>
            </select>
          </label>
        </div>

        {reportsQuery.isLoading ? <LoadingState message='Загружаем репорты...' /> : null}
        {reportsQuery.isError ? <ErrorState message='Не удалось загрузить репорты.' /> : null}
        {!reportsQuery.isLoading && filteredReports.length === 0 ? (
          <EmptyState title='Репортов по фильтру нет' description='Измените фильтры или дождитесь новых обращений.' />
        ) : (
          <div className='grid'>
            {filteredReports.map((report) => (
              <article key={report.id} className='panel moderation-card'>
                <div className='row row--between'>
                  <strong>{report.targetLabel}</strong>
                  <span className='badge'>{reportStatusLabel[report.status]}</span>
                </div>
                <div className='track-card__meta'>
                  <span className='track-meta-pill'>{reportTargetLabel[report.targetType]}</span>
                  <span className='track-meta-pill'>Приоритет: {report.priority}</span>
                  <span className='track-meta-pill'>#{report.id}</span>
                </div>
                <p className='page__subtitle'>
                  Причина: <strong>{report.reason}</strong>
                </p>
                <small className='page__subtitle'>
                  Автор: {report.reporterId} · {new Date(report.createdAt).toLocaleString('ru-RU')}
                </small>
                <Button type='button' variant='ghost' onClick={() => setSelectedReportId(report.id)}>
                  Открыть тикет
                </Button>
              </article>
            ))}
          </div>
        )}
      </section>

      {selectedReport ? (
        <section className='panel grid'>
          <div className='row row--between'>
            <h2 className='page-section__title'>Тикет {selectedReport.id}</h2>
            <Button type='button' variant='ghost' onClick={() => setSelectedReportId(null)}>
              Закрыть
            </Button>
          </div>

          <p className='page__subtitle'>
            {reportTargetLabel[selectedReport.targetType]} · {selectedReport.targetLabel}
          </p>

          <div className='track-card__meta'>
            <span className='track-meta-pill'>Статус: {reportStatusLabel[selectedReport.status]}</span>
            <span className='track-meta-pill'>Приоритет: {selectedReport.priority}</span>
            <span className='track-meta-pill'>Автор: {selectedReport.reporterId}</span>
          </div>

          <label className='field'>
            <span className='field__label'>Комментарий ревью</span>
            <textarea
              className='textarea'
              placeholder='Решение или примечание'
              value={reviewNote}
              onChange={(event) => setReviewNote(event.target.value)}
            />
          </label>

          <div className='row'>
            <Button type='button' variant='secondary' onClick={() => void handleReportStatusChange(selectedReport, 'IN_REVIEW')}>
              Взять в работу
            </Button>
            <Button type='button' onClick={() => void handleReportStatusChange(selectedReport, 'RESOLVED')}>
              Решено
            </Button>
            <Button type='button' variant='danger' onClick={() => void handleReportStatusChange(selectedReport, 'REJECTED')}>
              Отклонить
            </Button>
          </div>

          {selectedTrack ? (
            <section className='grid'>
              <strong>Действия по контенту</strong>
              <div className='row'>
                <Button
                  type='button'
                  variant='ghost'
                  startIcon={<IoEyeOffSharp aria-hidden='true' />}
                  onClick={() => openTrackActionConfirmation(selectedTrack, 'HIDE', selectedReport.id)}
                  disabled={selectedTrack.lifecycleStatus === 'HIDDEN'}
                >
                  Скрыть
                </Button>
                <Button
                  type='button'
                  variant='ghost'
                  startIcon={<IoArchiveSharp aria-hidden='true' />}
                  onClick={() => openTrackActionConfirmation(selectedTrack, 'ARCHIVE', selectedReport.id)}
                  disabled={selectedTrack.lifecycleStatus === 'ARCHIVED'}
                >
                  Архивировать
                </Button>
                <Button
                  type='button'
                  variant='danger'
                  startIcon={<IoTrashSharp aria-hidden='true' />}
                  onClick={() => openTrackActionConfirmation(selectedTrack, 'DELETE', selectedReport.id)}
                  disabled={actorRole !== 'ADMIN'}
                >
                  Удалить (soft)
                </Button>
              </div>
            </section>
          ) : null}

          {selectedProfileTarget ? (
            <section className='grid'>
              <strong>Действия по пользователю</strong>
              <div className='row'>
                <Button
                  type='button'
                  variant={selectedProfileTarget.isBlocked ? 'secondary' : 'danger'}
                  startIcon={selectedProfileTarget.isBlocked ? <IoCheckmarkDoneSharp aria-hidden='true' /> : <IoBanSharp aria-hidden='true' />}
                  onClick={() =>
                    openUserActionConfirmation(
                      selectedProfileTarget,
                      !selectedProfileTarget.isBlocked,
                      selectedReport.id,
                    )
                  }
                >
                  {selectedProfileTarget.isBlocked ? 'Разблокировать' : 'Заблокировать'}
                </Button>
              </div>
            </section>
          ) : null}
        </section>
      ) : null}

      <section className='panel grid'>
        <div className='row row--between'>
          <h2 className='page-section__title'>Контент-модерация</h2>
          <label className='field'>
            <span className='field__label'>Статус трека</span>
            <select
              className='select'
              value={trackStatusFilter}
              onChange={(event) => setTrackStatusFilter(event.target.value as TrackLifecycleStatus | 'ALL')}
            >
              <option value='ALL'>Все статусы</option>
              <option value='PUBLISHED'>Опубликован</option>
              <option value='HIDDEN'>Скрыт</option>
              <option value='ARCHIVED'>Архив</option>
              <option value='DRAFT'>Черновик</option>
            </select>
          </label>
        </div>

        {tracksQuery.isLoading ? <LoadingState message='Загружаем контент для модерации...' /> : null}
        {tracksQuery.isError ? <ErrorState message='Не удалось загрузить треки для модерации.' /> : null}

        {!tracksQuery.isLoading && !tracksQuery.isError && moderationTracks.length === 0 ? (
          <EmptyState title='Треки по фильтру не найдены' />
        ) : null}

        {moderationTracks.slice(0, 24).map((track) => (
          <article key={track.id} className='row row--between'>
            <div>
              <strong>{track.title}</strong>
              <div className='page__subtitle'>{track.producerDisplayName}</div>
              <div className='track-card__meta'>
                <span className='track-meta-pill'>{trackLifecycleLabel[track.lifecycleStatus]}</span>
                <span className='track-meta-pill'>{track.bpm} BPM</span>
                <span className='track-meta-pill'>{track.key}</span>
              </div>
            </div>

            <div className='row'>
              <Button
                type='button'
                variant='ghost'
                startIcon={<IoEyeOffSharp aria-hidden='true' />}
                disabled={track.lifecycleStatus === 'HIDDEN'}
                onClick={() => openTrackActionConfirmation(track, 'HIDE')}
              >
                Скрыть
              </Button>

              <Button
                type='button'
                variant='ghost'
                startIcon={<IoArchiveSharp aria-hidden='true' />}
                disabled={track.lifecycleStatus === 'ARCHIVED'}
                onClick={() => openTrackActionConfirmation(track, 'ARCHIVE')}
              >
                В архив
              </Button>

              <Button
                type='button'
                variant='danger'
                startIcon={<IoTrashSharp aria-hidden='true' />}
                disabled={actorRole !== 'ADMIN'}
                onClick={() => openTrackActionConfirmation(track, 'DELETE')}
              >
                Удалить (soft)
              </Button>
            </div>
          </article>
        ))}
      </section>

      <section className='panel grid'>
        <div className='row row--between'>
          <h2 className='page-section__title'>Пользователи и ограничения</h2>
          <label className='field'>
            <span className='field__label'>Фильтр пользователей</span>
            <select
              className='select'
              value={userFilter}
              onChange={(event) => setUserFilter(event.target.value as 'ALL' | 'BLOCKED' | 'ACTIVE')}
            >
              <option value='ALL'>Все</option>
              <option value='ACTIVE'>Активные</option>
              <option value='BLOCKED'>Заблокированные</option>
            </select>
          </label>
        </div>

        {usersQuery.isLoading ? <LoadingState message='Загружаем пользователей...' /> : null}
        {usersQuery.isError ? <ErrorState message='Не удалось загрузить пользователей.' /> : null}

        {!usersQuery.isLoading && !usersQuery.isError && filteredUsers.length === 0 ? (
          <EmptyState title='Пользователи не найдены' />
        ) : null}

        {filteredUsers.map((user) => {
          const canModerate = canModerateUserRole(actorRole ?? undefined, user.role);
          const isSelf = sessionUser?.id === user.userId;

          return (
            <article key={user.userId} className='row row--between'>
              <div>
                <strong>{user.displayName}</strong>
                <div className='page__subtitle'>{user.email}</div>
                <div className='track-card__meta'>
                  <span className='badge'>{user.role}</span>
                  {user.isBlocked ? <span className='badge badge--danger'>Ограничен</span> : null}
                </div>
                {user.isBlocked && user.blockedReason ? (
                  <small className='page__subtitle'>{user.blockedReason}</small>
                ) : null}
              </div>

              <Button
                type='button'
                variant={user.isBlocked ? 'secondary' : 'danger'}
                startIcon={user.isBlocked ? <IoCheckmarkDoneSharp aria-hidden='true' /> : <IoBanSharp aria-hidden='true' />}
                disabled={!canModerate || isSelf}
                onClick={() => openUserActionConfirmation(user, !user.isBlocked)}
              >
                {user.isBlocked ? 'Разблокировать' : 'Заблокировать'}
              </Button>
            </article>
          );
        })}
      </section>

      <Modal
        isOpen={Boolean(pendingAction)}
        onClose={() => setPendingAction(null)}
        title='Подтверждение модерационного действия'
      >
        {pendingAction ? (
          <section className='grid'>
            {pendingAction.kind === 'TRACK' ? (
              <>
                <p className='page__subtitle'>
                  Действие: <strong>{resolveTrackActionMeta(pendingAction.actionType).actionLabel}</strong>
                </p>
                <p className='page__subtitle'>Трек: {pendingAction.track.title}</p>
              </>
            ) : (
              <>
                <p className='page__subtitle'>
                  Действие: <strong>{pendingAction.nextBlockedState ? 'Заблокировать пользователя' : 'Разблокировать пользователя'}</strong>
                </p>
                <p className='page__subtitle'>Пользователь: {pendingAction.user.displayName}</p>
              </>
            )}

            <label className='field'>
              <span className='field__label'>Комментарий действия</span>
              <textarea
                className='textarea'
                placeholder='Причина или комментарий'
                value={actionNote}
                onChange={(event) => setActionNote(event.target.value)}
              />
            </label>

            <div className='row'>
              <Button
                type='button'
                variant='danger'
                disabled={Boolean(pendingActionKey)}
                onClick={() => void confirmPendingAction()}
              >
                {pendingActionKey ? 'Применяем...' : 'Подтвердить'}
              </Button>
              <Button
                type='button'
                variant='ghost'
                disabled={Boolean(pendingActionKey)}
                onClick={() => setPendingAction(null)}
              >
                Отмена
              </Button>
            </div>
          </section>
        ) : null}
      </Modal>
    </main>
  );
};
