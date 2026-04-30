import { useEffect, useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  IoChatbubblesSharp,
  IoCheckmarkDoneSharp,
  IoPaperPlane as FiSend,
  IoRadioSharp,
  IoSearchSharp,
} from 'react-icons/io5';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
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
import { UserAvatar } from '@/shared/ui/user-avatar/UserAvatar';

const contextLabel: Record<string, string> = {
  SUPPORT: 'Поддержка',
  TRACK: 'Трек',
  ORDER: 'Сделка',
  GENERAL: 'Диалог',
};

const formatConversationTime = (value: string) =>
  new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));

const formatMessageTime = (value: string) =>
  new Intl.DateTimeFormat('ru-RU', {
    day: '2-digit',
    month: '2-digit',
    year: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
  }).format(new Date(value));

export const MessagesPage = () => {
  const dispatch = useAppDispatch();
  const sessionUser = useAppSelector(selectSessionUser);
  const conversations = useAppSelector(selectMessagingConversationsSorted);
  const activeConversationId = useAppSelector(selectActiveConversationId);
  const activeConversation = useAppSelector(selectActiveConversation);
  const transportMode = useAppSelector(selectMessagingTransportMode);

  const [messageDraft, setMessageDraft] = useState('');
  const [conversationQuery, setConversationQuery] = useState('');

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

  const filteredConversations = useMemo(() => {
    const query = conversationQuery.trim().toLowerCase();

    if (!query) {
      return conversations;
    }

    return conversations.filter((conversation) => {
      const haystack = [
        conversation.title,
        conversation.latestMessagePreview,
        contextLabel[conversation.contextType],
        conversation.contextId ?? '',
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [conversationQuery, conversations]);

  const unreadTotal = useMemo(() => {
    if (!sessionUser) {
      return 0;
    }

    return conversations.reduce((acc, conversation) => acc + (conversation.unreadByUserId[sessionUser.id] ?? 0), 0);
  }, [conversations, sessionUser]);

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

  const transportLabel = transportMode === 'REALTIME_READY' ? 'Realtime' : 'Demo';

  return (
    <main className='page messages-page messages-page--redesigned'>
      <header className='page__header messages-page__header'>
        <div>
          <h1 className='page__title'>Чат</h1>
          <p className='page__subtitle'>
            {activeConversation ? activeConversation.title : 'Диалоги'}
          </p>
        </div>

        <div className='messages-page__header-meta'>
          <span className='messages-status-pill'>
            <IoRadioSharp aria-hidden='true' />
            {transportLabel}
          </span>
          <span className='messages-status-pill'>
            <IoChatbubblesSharp aria-hidden='true' />
            {conversations.length}
          </span>
          {unreadTotal > 0 ? <span className='badge'>{unreadTotal}</span> : null}
        </div>
      </header>

      <section className='messages-shell'>
        <aside className='panel messages-sidebar'>
          <div className='messages-sidebar__head'>
            <div>
              <h2 className='page-section__title page-section__title--compact'>Диалоги</h2>
              <p className='page__subtitle'>{unreadTotal > 0 ? `${unreadTotal} новых` : 'Все прочитано'}</p>
            </div>
          </div>

          <label className='messages-search'>
            <IoSearchSharp aria-hidden='true' />
            <input
              value={conversationQuery}
              placeholder='Поиск'
              onChange={(event) => setConversationQuery(event.target.value)}
            />
          </label>

          <div className='messages-conversation-list'>
            {filteredConversations.length === 0 ? (
              <p className='page__subtitle'>Диалогов не найдено.</p>
            ) : (
              filteredConversations.map((conversation) => {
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
                    <UserAvatar size='sm' displayName={conversation.title} />
                    <span className='messages-conversation-item__body'>
                      <span className='messages-conversation-item__top'>
                        <strong>{conversation.title}</strong>
                        <small>{formatConversationTime(conversation.latestMessageAt)}</small>
                      </span>
                      <span className='messages-conversation-item__preview'>{conversation.latestMessagePreview}</span>
                      <span className='messages-conversation-item__meta'>
                        <span>{contextLabel[conversation.contextType] ?? 'Диалог'}</span>
                        {unread > 0 ? <span className='badge'>{unread}</span> : null}
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section className='panel messages-thread'>
          {effectiveConversationId && activeConversation ? (
            <>
              <div className='messages-thread__head'>
                <div className='messages-thread__identity'>
                  <UserAvatar size='md' displayName={activeConversation.title} />
                  <div>
                    <h2 className='page-section__title page-section__title--compact'>{activeConversation.title}</h2>
                    <p className='page__subtitle'>
                      {contextLabel[activeConversation.contextType] ?? 'Диалог'}
                      {activeConversation.contextId ? ` • ${activeConversation.contextId}` : ''}
                    </p>
                  </div>
                </div>
                <span className='messages-status-pill'>
                  <IoCheckmarkDoneSharp aria-hidden='true' />
                  {activeMessages.length}
                </span>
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
                        {!isOwn ? <UserAvatar size='sm' displayName={message.authorDisplayName} /> : null}
                        <div className='messages-message__bubble'>
                          <div className='messages-message__head'>
                            <strong>{isOwn ? 'Вы' : message.authorDisplayName}</strong>
                            <small>{formatMessageTime(message.createdAt)}</small>
                          </div>
                          <p>{message.body}</p>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>

              <form className='messages-thread__composer' onSubmit={submitMessage}>
                <textarea
                  className='textarea'
                  value={messageDraft}
                  placeholder='Сообщение'
                  onChange={(event) => setMessageDraft(event.target.value)}
                />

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
