import { useMemo, useState } from 'react';
import {
  IoArchiveSharp,
  IoBanSharp,
  IoCheckmarkDoneSharp,
  IoEyeOffSharp,
  IoTrashSharp,
} from 'react-icons/io5';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import {
  selectModerationActionHistory,
  selectModerationQueueStats,
  selectModerationReportsSorted,
} from '@/entities/moderation/model/moderation.selectors';
import {
  addModerationAction,
  updateModerationReportStatus,
} from '@/entities/moderation/model/moderation.slice';
import type {
  ModerationActorRole,
  ModerationReport,
  ModerationReportStatus,
  ModerationTargetType,
} from '@/entities/moderation/model/moderation.types';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { useGetCatalogTracksQuery, useUpdateTrackLifecycleMutation } from '@/entities/track/api/tracks.api';
import type { TrackLifecycleStatus, TrackSummary } from '@/entities/track/model/track.types';
import { useGetUsersQuery, useSetUserBlockedStatusMutation } from '@/entities/user/api/users.api';
import { selectAllUserProfiles } from '@/entities/user/model/userProfile.selectors';
import type { UserProfile } from '@/entities/user/model/userProfile.types';
import { normalizeProfileIdentity } from '@/entities/user/model/userProfile.utils';
import { Button } from '@/shared/ui/button/Button';
import { Modal } from '@/shared/ui/modal/Modal';
import { EmptyState } from '@/shared/ui/states/EmptyState';
import { ErrorState } from '@/shared/ui/states/ErrorState';
import { LoadingState } from '@/shared/ui/states/LoadingState';

const reportStatusLabel: Record<ModerationReportStatus, string> = {
  OPEN: 'Новый',
  IN_REVIEW: 'В работе',
  RESOLVED: 'Решен',
  REJECTED: 'Отклонен',
};

const reportTargetLabel: Record<ModerationTargetType, string> = {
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

type ModerationUserRow = {
  userId: string;
  displayName: string;
  email: string;
  role: UserProfile['role'];
  isBlocked: boolean;
  blockedReason: string | null;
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

  if (actorRole === 'MODERATOR') {
    return targetRole !== 'ADMIN' && targetRole !== 'MODERATOR';
  }

  return false;
};

const resolveTrackActionMeta = (actionType: TrackActionType) => {
  if (actionType === 'HIDE') {
    return {
      actionLabel: 'Скрыть трек',
      successLabel: 'Трек скрыт из каталога.',
      note: 'Контент скрыт модерацией.',
      actionType: 'TRACK_HIDDEN' as const,
    };
  }

  if (actionType === 'ARCHIVE') {
    return {
      actionLabel: 'Архивировать трек',
      successLabel: 'Трек отправлен в архив.',
      note: 'Контент архивирован модерацией.',
      actionType: 'TRACK_ARCHIVED' as const,
    };
  }

  return {
    actionLabel: 'Удалить трек',
    successLabel: 'Трек удален через soft-delete (архив).',
    note: 'Удаление в локальной границе выполнено как soft-delete через архив.',
    actionType: 'TRACK_DELETED_SOFT' as const,
  };
};

export const ModerationDashboardPage = () => {
  const dispatch = useAppDispatch();

  const sessionUser = useAppSelector(selectSessionUser);
  const reports = useAppSelector(selectModerationReportsSorted);
  const queueStats = useAppSelector(selectModerationQueueStats);
  const actionHistory = useAppSelector(selectModerationActionHistory);
  const profiles = useAppSelector(selectAllUserProfiles);

  const actorRole: ModerationActorRole | null =
    sessionUser?.role === 'ADMIN' || sessionUser?.role === 'MODERATOR'
      ? sessionUser.role
      : null;

  const usersQuery = useGetUsersQuery();
  const tracksQuery = useGetCatalogTracksQuery({
    page: 1,
    pageSize: 250,
    sort: 'newest',
    includeUnpublished: true,
  });

  const [updateTrackLifecycle] = useUpdateTrackLifecycleMutation();
  const [setUserBlockedStatus] = useSetUserBlockedStatusMutation();

  const [reportStatusFilter, setReportStatusFilter] = useState<ModerationReportStatus | 'ALL'>('ALL');
  const [reportTargetFilter, setReportTargetFilter] = useState<ModerationTargetType | 'ALL'>('ALL');
  const [trackStatusFilter, setTrackStatusFilter] = useState<TrackLifecycleStatus | 'ALL'>('ALL');
  const [userFilter, setUserFilter] = useState<'ALL' | 'BLOCKED' | 'ACTIVE'>('ALL');

  const [selectedReportId, setSelectedReportId] = useState<string | null>(null);
  const [reviewNote, setReviewNote] = useState('');
  const [actionNote, setActionNote] = useState('');
  const [pendingAction, setPendingAction] = useState<PendingAction | null>(null);
  const [pendingActionKey, setPendingActionKey] = useState<string | null>(null);
  const [statusMessage, setStatusMessage] = useState<string | null>(null);

  const profileByIdentity = useMemo(() => {
    const map = new Map<string, UserProfile>();

    profiles.forEach((profile) => {
      map.set(normalizeProfileIdentity(profile.userId), profile);
      map.set(normalizeProfileIdentity(profile.displayName), profile);
      profile.aliases.forEach((alias) => {
        map.set(normalizeProfileIdentity(alias), profile);
      });
    });

    return map;
  }, [profiles]);

  const moderationUsers = useMemo<ModerationUserRow[]>(() => {
    const fromQuery = (usersQuery.data ?? []).map<ModerationUserRow>((user) => {
      const profile =
        profileByIdentity.get(normalizeProfileIdentity(user.displayName)) ??
        profileByIdentity.get(normalizeProfileIdentity(String(user.id)));

      return {
        userId: profile?.userId ?? String(user.id),
        displayName: profile?.displayName ?? user.displayName,
        email: user.email,
        role: profile?.role ?? (user.role.name as UserProfile['role']),
        isBlocked: profile?.isBlocked ?? false,
        blockedReason: profile?.blockedReason ?? null,
      };
    });

    const existing = new Set(fromQuery.map((row) => normalizeProfileIdentity(row.userId)));

    profiles.forEach((profile) => {
      const key = normalizeProfileIdentity(profile.userId);
      if (existing.has(key)) {
        return;
      }

      fromQuery.push({
        userId: profile.userId,
        displayName: profile.displayName,
        email: `${profile.displayName.toLowerCase().replace(/\s+/g, '.')}@local.test`,
        role: profile.role,
        isBlocked: profile.isBlocked,
        blockedReason: profile.blockedReason,
      });
    });

    return fromQuery.sort((a, b) => a.displayName.localeCompare(b.displayName, 'ru-RU'));
  }, [profileByIdentity, profiles, usersQuery.data]);

  const moderationTracks = useMemo(() => {
    const tracks = tracksQuery.data?.items ?? [];

    return tracks.filter((track) => {
      if (trackStatusFilter === 'ALL') {
        return true;
      }

      return track.lifecycleStatus === trackStatusFilter;
    });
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

  const selectedTrack = useMemo(() => {
    if (!selectedReport || selectedReport.targetType !== 'TRACK') {
      return null;
    }

    return (tracksQuery.data?.items ?? []).find((track) => track.id === selectedReport.targetId) ?? null;
  }, [selectedReport, tracksQuery.data?.items]);

  const selectedProfileTarget = useMemo(() => {
    if (!selectedReport || selectedReport.targetType !== 'PROFILE') {
      return null;
    }

    return (
      moderationUsers.find((user) => user.userId === selectedReport.targetId) ??
      moderationUsers.find((user) => normalizeProfileIdentity(user.displayName) === normalizeProfileIdentity(selectedReport.targetLabel)) ??
      null
    );
  }, [moderationUsers, selectedReport]);

  const isBackofficeUser = Boolean(actorRole);

  const handleReportStatusChange = (report: ModerationReport, status: ModerationReportStatus) => {
    if (!sessionUser || !actorRole || !isBackofficeUser) {
      return;
    }

    const note = reviewNote.trim();

    dispatch(
      updateModerationReportStatus({
        reportId: report.id,
        status,
        actorId: sessionUser.id,
        actorDisplayName: sessionUser.displayName,
        actorRole,
        note,
      }),
    );

    dispatch(
      addModerationAction({
        id: `moderation-action-${Date.now()}`,
        createdAt: new Date().toISOString(),
        actorId: sessionUser.id,
        actorDisplayName: sessionUser.displayName,
        actorRole,
        actionType: 'REPORT_STATUS_CHANGED',
        targetType: 'REPORT',
        targetId: report.id,
        targetLabel: report.targetLabel,
        note: note || `Статус репорта обновлен: ${reportStatusLabel[status]}`,
        relatedReportId: report.id,
      }),
    );

    setStatusMessage(`Репорт ${report.id} переведен в статус: ${reportStatusLabel[status]}.`);
    setReviewNote('');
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

        dispatch(
          addModerationAction({
            id: `moderation-action-${Date.now()}`,
            createdAt: new Date().toISOString(),
            actorId: sessionUser.id,
            actorDisplayName: sessionUser.displayName,
            actorRole,
            actionType: meta.actionType,
            targetType: 'TRACK',
            targetId: pendingAction.track.id,
            targetLabel: pendingAction.track.title,
            note: actionNote.trim() || meta.note,
            relatedReportId: pendingAction.relatedReportId,
          }),
        );

        if (pendingAction.relatedReportId) {
          dispatch(
            updateModerationReportStatus({
              reportId: pendingAction.relatedReportId,
              status: 'RESOLVED',
              actorId: sessionUser.id,
              actorDisplayName: sessionUser.displayName,
              actorRole,
              note: actionNote.trim() || meta.note,
            }),
          );
        }

        setStatusMessage(meta.successLabel);
      } else {
        await setUserBlockedStatus({
          userId: pendingAction.user.userId,
          isBlocked: pendingAction.nextBlockedState,
          reason: actionNote,
          actorRole,
        }).unwrap();

        dispatch(
          addModerationAction({
            id: `moderation-action-${Date.now()}`,
            createdAt: new Date().toISOString(),
            actorId: sessionUser.id,
            actorDisplayName: sessionUser.displayName,
            actorRole,
            actionType: pendingAction.nextBlockedState ? 'USER_BLOCKED' : 'USER_UNBLOCKED',
            targetType: 'USER',
            targetId: pendingAction.user.userId,
            targetLabel: pendingAction.user.displayName,
            note:
              actionNote.trim() ||
              (pendingAction.nextBlockedState
                ? 'Пользователь ограничен модерацией.'
                : 'Ограничение пользователя снято.'),
            relatedReportId: pendingAction.relatedReportId,
          }),
        );

        if (pendingAction.relatedReportId) {
          dispatch(
            updateModerationReportStatus({
              reportId: pendingAction.relatedReportId,
              status: 'RESOLVED',
              actorId: sessionUser.id,
              actorDisplayName: sessionUser.displayName,
              actorRole,
              note:
                actionNote.trim() ||
                (pendingAction.nextBlockedState
                  ? 'Профиль ограничен модерацией.'
                  : 'Ограничение профиля снято.'),
            }),
          );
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
        <p className='page__subtitle'>Очереди репортов, triage, контент-контроль и модерация пользователей.</p>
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
              onChange={(event) => setReportStatusFilter(event.target.value as ModerationReportStatus | 'ALL')}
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
              onChange={(event) => setReportTargetFilter(event.target.value as ModerationTargetType | 'ALL')}
            >
              <option value='ALL'>Все</option>
              <option value='TRACK'>Трек</option>
              <option value='PROFILE'>Профиль</option>
              <option value='DEAL'>Сделка</option>
            </select>
          </label>
        </div>

        {filteredReports.length === 0 ? (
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
                {report.comment ? <p className='page__subtitle'>{report.comment}</p> : null}
                <small className='page__subtitle'>
                  От: {report.reporterDisplayName} • {new Date(report.createdAt).toLocaleString('ru-RU')}
                </small>
                <Button
                  type='button'
                  variant='ghost'
                  onClick={() => setSelectedReportId(report.id)}
                >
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
            {reportTargetLabel[selectedReport.targetType]} • {selectedReport.targetLabel}
          </p>

          <div className='track-card__meta'>
            <span className='track-meta-pill'>Статус: {reportStatusLabel[selectedReport.status]}</span>
            <span className='track-meta-pill'>Приоритет: {selectedReport.priority}</span>
            <span className='track-meta-pill'>Reporter: {selectedReport.reporterDisplayName}</span>
          </div>

          <label className='field'>
            <span className='field__label'>Комментарий ревью</span>
            <textarea
              className='textarea'
              placeholder='Решение, примечание, ссылка на действие'
              value={reviewNote}
              onChange={(event) => setReviewNote(event.target.value)}
            />
          </label>

          <div className='row'>
            <Button type='button' variant='secondary' onClick={() => handleReportStatusChange(selectedReport, 'IN_REVIEW')}>
              Взять в работу
            </Button>
            <Button type='button' onClick={() => handleReportStatusChange(selectedReport, 'RESOLVED')}>
              Решено
            </Button>
            <Button type='button' variant='danger' onClick={() => handleReportStatusChange(selectedReport, 'REJECTED')}>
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

          <section className='grid'>
            <strong>История тикета</strong>
            {selectedReport.history.map((entry) => (
              <article key={entry.id} className='row row--between'>
                <div>
                  <strong>{reportStatusLabel[entry.status]}</strong>
                  <div className='page__subtitle'>{entry.note}</div>
                  <small className='page__subtitle'>{entry.actorDisplayName}</small>
                </div>
                <small className='page__subtitle'>{new Date(entry.createdAt).toLocaleString('ru-RU')}</small>
              </article>
            ))}
          </section>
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

      <section className='panel grid'>
        <div className='row row--between'>
          <h2 className='page-section__title'>История действий модерации</h2>
          <span className='track-meta-pill'>{actionHistory.length} записей</span>
        </div>

        {actionHistory.length === 0 ? (
          <EmptyState title='История действий пуста' description='Действия появятся после первых moderation-операций.' />
        ) : (
          actionHistory.slice(0, 20).map((action) => (
            <article key={action.id} className='row row--between'>
              <div>
                <strong>{action.actionType}</strong>
                <div className='page__subtitle'>{action.targetLabel}</div>
                <small className='page__subtitle'>{action.note}</small>
              </div>
              <small className='page__subtitle'>
                {new Date(action.createdAt).toLocaleString('ru-RU')} • {action.actorDisplayName}
              </small>
            </article>
          ))
        )}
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
                placeholder='Причина или комментарий для action history'
                value={actionNote}
                onChange={(event) => setActionNote(event.target.value)}
              />
            </label>

            <div className='row'>
              <Button
                type='button'
                variant='danger'
                disabled={Boolean(pendingActionKey)}
                onClick={() => {
                  void confirmPendingAction();
                }}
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
