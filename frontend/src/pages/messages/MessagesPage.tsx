import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { IoPaperPlane as FiSend } from 'react-icons/io5';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import { env } from '@/shared/config/env';
import {
  selectActiveConversation,
  selectActiveConversationId,
  selectMessagesByConversationId,
  selectMessagingConversationsSorted,
  selectMessagingTransportMode,
} from '@/entities/message/model/message.selectors';
import {
  ensureMessagingBootstrap,
  openConversation,
  sendLocalMessage,
} from '@/entities/message/model/message.slice';
import { pushNotification } from '@/entities/notification/model/notification.slice';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { EmptyState } from '@/shared/ui/states/EmptyState';

const contextLabel: Record<string, string> = {
  SUPPORT: 'Поддержка',
  TRACK: 'Трек',
  ORDER: 'Сделка',
  GENERAL: 'Диалог',
};

export const MessagesPage = () => {
  const dispatch = useAppDispatch();
  const sessionUser = useAppSelector(selectSessionUser);
  const conversations = useAppSelector(selectMessagingConversationsSorted);
  const activeConversationId = useAppSelector(selectActiveConversationId);
  const activeConversation = useAppSelector(selectActiveConversation);
  const transportMode = useAppSelector(selectMessagingTransportMode);

  const [messageDraft, setMessageDraft] = useState('');

  useEffect(() => {
    if (!sessionUser) {
      return;
    }

    dispatch(
      ensureMessagingBootstrap({
        userId: sessionUser.id,
        displayName: sessionUser.displayName,
        role: sessionUser.role,
      }),
    );
  }, [dispatch, sessionUser]);

  const effectiveConversationId = useMemo(() => {
    return activeConversationId ?? conversations[0]?.id ?? null;
  }, [activeConversationId, conversations]);

  useEffect(() => {
    if (!sessionUser || !effectiveConversationId) {
      return;
    }

    dispatch(openConversation({ conversationId: effectiveConversationId, viewerUserId: sessionUser.id }));
  }, [dispatch, effectiveConversationId, sessionUser]);

  const activeMessagesSelector = useMemo(
    () => selectMessagesByConversationId(effectiveConversationId ?? ''),
    [effectiveConversationId],
  );
  const activeMessages = useAppSelector(activeMessagesSelector);

  if (!sessionUser) {
    return (
      <main className='page'>
        <header className='page__header'>
          <h1 className='page__title'>Сообщения</h1>
          <p className='page__subtitle'>Войдите в аккаунт, чтобы открыть личные диалоги.</p>
        </header>

        <EmptyState
          title='Сессия не найдена'
          description='Авторизуйтесь, чтобы видеть переписку с поддержкой и продюсерами.'
        />
      </main>
    );
  }

  const submitMessage = (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!effectiveConversationId || !messageDraft.trim()) {
      return;
    }

    dispatch(
      sendLocalMessage({
        conversationId: effectiveConversationId,
        authorId: sessionUser.id,
        authorDisplayName: sessionUser.displayName,
        authorRole: sessionUser.role,
        body: messageDraft,
      }),
    );

    dispatch(
      pushNotification({
        type: 'MESSAGE',
        title: 'Сообщение отправлено',
        description: `Диалог: ${activeConversation?.title ?? 'Сообщения'}`,
        actionPath: '/messages',
        actionLabel: 'Открыть сообщения',
        markAsRead: true,
      }),
    );

    setMessageDraft('');
  };

  const transportLabel =
    transportMode === 'REALTIME_READY'
      ? 'Контракт realtime готов (без live-транспорта в текущей сборке)'
      : 'Локальный demo-transport';

  return (
    <main className='page messages-page'>
      <header className='page__header'>
        <h1 className='page__title'>Сообщения</h1>
        <p className='page__subtitle'>
          {env.useLocalData
            ? 'Локальная boundary: диалоги и сообщения хранятся в клиентском state и нужны для UX-проверки.'
            : 'Интерфейс сообщений подключён к backend-контракту, transport переключается по инфраструктуре.'}
        </p>
        <span className='track-meta-pill'>Транспорт: {transportLabel}</span>
      </header>

      <section className='messages-layout'>
        <aside className='panel messages-sidebar'>
          <div className='messages-sidebar__head'>
            <h2 className='page-section__title page-section__title--compact'>Диалоги</h2>
          </div>

          <div className='messages-conversation-list'>
            {conversations.length === 0 ? (
              <p className='page__subtitle'>Диалогов пока нет.</p>
            ) : (
              conversations.map((conversation) => {
                const isActive = conversation.id === effectiveConversationId;
                const unread = conversation.unreadByUserId[sessionUser.id] ?? 0;

                return (
                  <button
                    key={conversation.id}
                    type='button'
                    className={`messages-conversation-item${isActive ? ' messages-conversation-item--active' : ''}`}
                    onClick={() => {
                      dispatch(
                        openConversation({
                          conversationId: conversation.id,
                          viewerUserId: sessionUser.id,
                        }),
                      );
                    }}
                  >
                    <div className='messages-conversation-item__meta'>
                      <strong>{conversation.title}</strong>
                      <small>{contextLabel[conversation.contextType] ?? 'Диалог'}</small>
                    </div>
                    <p>{conversation.latestMessagePreview}</p>
                    <div className='row row--between'>
                      <small className='page__subtitle'>
                        {new Date(conversation.latestMessageAt).toLocaleString('ru-RU')}
                      </small>
                      {unread > 0 ? <span className='badge'>{unread}</span> : null}
                    </div>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section className='panel messages-thread'>
          {effectiveConversationId && activeConversation ? (
            <>
              <div className='messages-thread__head row row--between'>
                <div>
                  <h2 className='page-section__title page-section__title--compact'>{activeConversation.title}</h2>
                  <p className='page__subtitle'>
                    {contextLabel[activeConversation.contextType] ?? 'Диалог'}
                    {activeConversation.contextId ? ` • ${activeConversation.contextId}` : ''}
                  </p>
                </div>
              </div>

              <div className='messages-thread__messages'>
                {activeMessages.length === 0 ? (
                  <p className='page__subtitle'>Сообщений пока нет.</p>
                ) : (
                  activeMessages.map((message) => {
                    const isOwn = message.authorId === sessionUser.id;

                    return (
                      <article
                        key={message.id}
                        className={`messages-message${isOwn ? ' messages-message--own' : ''}`}
                      >
                        <div className='messages-message__head row row--between'>
                          <strong>{isOwn ? 'Вы' : message.authorDisplayName}</strong>
                          <small className='page__subtitle'>
                            {new Date(message.createdAt).toLocaleString('ru-RU')}
                          </small>
                        </div>
                        <p>{message.body}</p>
                      </article>
                    );
                  })
                )}
              </div>

              <form className='messages-thread__composer' onSubmit={submitMessage}>
                <label className='field'>
                  <span className='field__label'>Новое сообщение</span>
                  <textarea
                    className='textarea'
                    value={messageDraft}
                    placeholder='Введите сообщение...'
                    onChange={(event) => setMessageDraft(event.target.value)}
                  />
                </label>

                <button type='submit' className='button button--primary' disabled={!messageDraft.trim()}>
                  <span className='button__content'>
                    <span className='button__icon'>
                      <FiSend aria-hidden='true' />
                    </span>
                    <span className='button__label'>Отправить</span>
                  </span>
                </button>
              </form>
            </>
          ) : (
            <EmptyState
              title='Диалог не выбран'
              description='Выберите диалог слева или дождитесь нового сообщения.'
            />
          )}
        </section>
      </section>
    </main>
  );
};
