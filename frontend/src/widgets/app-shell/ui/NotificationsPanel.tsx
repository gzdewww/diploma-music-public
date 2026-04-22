import { useEffect, useMemo, useState } from 'react';
import { IoCheckmarkDone as FiCheckAll } from 'react-icons/io5';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import {
  useGetNotificationsQuery,
  useMarkAllNotificationsReadMutation,
  useMarkNotificationReadMutation,
} from '@/entities/notification/api/notifications.api';
import {
  selectNotificationTransportMode,
  selectNotificationsSorted,
  selectUnreadNotificationCount,
} from '@/entities/notification/model/notification.selectors';
import {
  markAllNotificationsRead,
  markNotificationRead,
  replaceNotifications,
} from '@/entities/notification/model/notification.slice';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { Drawer } from '@/shared/ui/drawer/Drawer';

interface NotificationsPanelProps {
  isOpen: boolean;
  onClose: () => void;
}

export const NotificationsPanel = ({ isOpen, onClose }: NotificationsPanelProps) => {
  const dispatch = useAppDispatch();
  const sessionUser = useAppSelector(selectSessionUser);
  const notifications = useAppSelector(selectNotificationsSorted);
  const unreadCount = useAppSelector(selectUnreadNotificationCount);
  const transportMode = useAppSelector(selectNotificationTransportMode);
  const [showUnreadOnly, setShowUnreadOnly] = useState(false);

  const { data: serverNotifications } = useGetNotificationsQuery(sessionUser?.id ?? '', {
    skip: !sessionUser,
  });
  const [markReadRemote] = useMarkNotificationReadMutation();
  const [markAllReadRemote] = useMarkAllNotificationsReadMutation();

  useEffect(() => {
    if (!serverNotifications) {
      return;
    }

    dispatch(replaceNotifications(serverNotifications));
  }, [dispatch, serverNotifications]);

  const visibleItems = useMemo(() => {
    if (!showUnreadOnly) {
      return notifications;
    }

    return notifications.filter((item) => !item.isRead);
  }, [notifications, showUnreadOnly]);

  return (
    <Drawer
      isOpen={isOpen}
      onClose={onClose}
      title={`Уведомления${unreadCount > 0 ? ` (${unreadCount})` : ''}`}
      position='right'
      panelClassName='drawer-panel--glass'
    >
      <section className='notifications-panel'>
        <div className='notifications-panel__toolbar'>
          <button
            type='button'
            className={`button button--ghost button--toggle-state${showUnreadOnly ? ' is-active' : ''}`}
            onClick={() => setShowUnreadOnly((previous) => !previous)}
          >
            <span className='button__content'>
              <span className='button__label'>Только непрочитанные</span>
            </span>
          </button>

          <button
            type='button'
            className='button button--ghost'
            onClick={() => {
              dispatch(markAllNotificationsRead());
              if (sessionUser) {
                void markAllReadRemote({ userId: sessionUser.id });
              }
            }}
            disabled={unreadCount === 0}
          >
            <span className='button__content'>
              <span className='button__icon'>
                <FiCheckAll aria-hidden='true' />
              </span>
              <span className='button__label'>Прочитать всё</span>
            </span>
          </button>
        </div>

        <p className='page__subtitle'>
          {transportMode === 'WEBSOCKET_CONNECTED'
            ? 'Уведомления синхронизируются через websocket.'
            : 'Websocket отключен. Показываются сохраненные серверные уведомления.'}
        </p>

        <div className='notifications-panel__list'>
          {visibleItems.length === 0 ? (
            <article className='panel'>
              <strong>Новых событий нет</strong>
              <p className='page__subtitle'>Когда появятся реплаи, подписки или покупки, они будут здесь.</p>
            </article>
          ) : (
            visibleItems.map((item) => (
              <article
                key={item.id}
                className={`notifications-panel__item${item.isRead ? '' : ' notifications-panel__item--unread'}`}
              >
                <button
                  type='button'
                  className='notifications-panel__item-main'
                  onClick={() => {
                    dispatch(markNotificationRead(item.id));
                    if (sessionUser) {
                      void markReadRemote({ userId: sessionUser.id, notificationId: item.id });
                    }
                  }}
                >
                  <div className='notifications-panel__item-head'>
                    <strong>{item.title}</strong>
                    <small className='page__subtitle'>
                      {new Date(item.createdAt).toLocaleString('ru-RU')}
                    </small>
                  </div>
                  <p>{item.description}</p>
                </button>

                <div className='notifications-panel__item-actions'>
                  {!item.isRead ? (
                    <button
                      type='button'
                      className='button button--ghost'
                      onClick={() => {
                        dispatch(markNotificationRead(item.id));
                        if (sessionUser) {
                          void markReadRemote({ userId: sessionUser.id, notificationId: item.id });
                        }
                      }}
                    >
                      <span className='button__content'>
                        <span className='button__label'>Прочитано</span>
                      </span>
                    </button>
                  ) : null}

                  {item.actionPath ? (
                    <Link
                      className='button button--ghost'
                      to={item.actionPath}
                      onClick={() => {
                        dispatch(markNotificationRead(item.id));
                        if (sessionUser) {
                          void markReadRemote({ userId: sessionUser.id, notificationId: item.id });
                        }
                        onClose();
                      }}
                    >
                      <span className='button__content'>
                        <span className='button__label'>{item.actionLabel ?? 'Открыть'}</span>
                      </span>
                    </Link>
                  ) : null}
                </div>
              </article>
            ))
          )}
        </div>
      </section>
    </Drawer>
  );
};
