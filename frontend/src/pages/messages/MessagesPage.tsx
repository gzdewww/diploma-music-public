import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import {
  IoChatbubblesSharp,
  IoCheckmarkDoneSharp,
  IoPaperPlane as FiSend,
  IoSearchSharp,
} from 'react-icons/io5';
import {
  useGetMessageConversationsQuery,
  useGetMessageHistoryQuery,
  useSendMessageMutation,
} from '@/entities/message/api/messages.api';
import { useAppSelector } from '@/app/providers/store/hooks';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { EmptyState } from '@/shared/ui/states/EmptyState';
import { UserAvatar } from '@/shared/ui/user-avatar/UserAvatar';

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
  const sessionUser = useAppSelector(selectSessionUser);
  const { data: conversations = [], isLoading: isConversationsLoading } = useGetMessageConversationsQuery(undefined, {
    skip: !sessionUser,
  });
  const [sendMessage, { isLoading: isSending }] = useSendMessageMutation();

  const [messageDraft, setMessageDraft] = useState('');
  const [conversationQuery, setConversationQuery] = useState('');
  const [activeParticipantId, setActiveParticipantId] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const effectiveParticipantId = activeParticipantId ?? conversations[0]?.participantId ?? null;
  const { data: activeMessages = [], isLoading: isHistoryLoading } = useGetMessageHistoryQuery(
    effectiveParticipantId ?? '',
    { skip: !effectiveParticipantId },
  );

  const activeConversation = useMemo(() => {
    if (!effectiveParticipantId) {
      return null;
    }
    return conversations.find((conversation) => conversation.participantId === effectiveParticipantId) ?? null;
  }, [conversations, effectiveParticipantId]);

  const filteredConversations = useMemo(() => {
    const query = conversationQuery.trim().toLowerCase();

    if (!query) {
      return conversations;
    }

    return conversations.filter((conversation) => {
      const haystack = [
        conversation.participantId,
        conversation.latestMessagePreview,
      ]
        .join(' ')
        .toLowerCase();

      return haystack.includes(query);
    });
  }, [conversationQuery, conversations]);

  if (!sessionUser) {
    return (
      <main className='page'>
        <header className='page__header'>
          <h1 className='page__title'>Сообщения</h1>
          <p className='page__subtitle'>Войдите в аккаунт, чтобы открыть личные диалоги.</p>
        </header>

        <EmptyState
          title='Сессия не найдена'
          description='Авторизуйтесь, чтобы видеть переписку.'
        />
      </main>
    );
  }

  const submitMessage = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();

    if (!effectiveParticipantId || !messageDraft.trim()) {
      return;
    }

    setSubmitError(null);

    try {
      await sendMessage({
        recipientId: effectiveParticipantId,
        content: messageDraft,
      }).unwrap();
      setMessageDraft('');
    } catch {
      setSubmitError('Не удалось отправить сообщение.');
    }
  };

  return (
    <main className='page messages-page messages-page--redesigned'>
      <header className='page__header messages-page__header'>
        <div>
          <h1 className='page__title'>Чат</h1>
          <p className='page__subtitle'>
            {activeConversation ? activeConversation.participantId : 'Диалоги'}
          </p>
        </div>

        <div className='messages-page__header-meta'>
          <span className='messages-status-pill'>
            <IoChatbubblesSharp aria-hidden='true' />
            {conversations.length}
          </span>
        </div>
      </header>

      <section className='messages-shell'>
        <aside className='panel messages-sidebar'>
          <div className='messages-sidebar__head'>
            <div>
              <h2 className='page-section__title page-section__title--compact'>Диалоги</h2>
              <p className='page__subtitle'>
                {isConversationsLoading ? 'Загрузка...' : `${conversations.length} диалогов`}
              </p>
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
              <p className='page__subtitle'>Диалогов пока нет.</p>
            ) : (
              filteredConversations.map((conversation) => {
                const isActive = conversation.participantId === effectiveParticipantId;

                return (
                  <button
                    key={conversation.id}
                    type='button'
                    className={`messages-conversation-item${isActive ? ' messages-conversation-item--active' : ''}`}
                    onClick={() => setActiveParticipantId(conversation.participantId)}
                  >
                    <UserAvatar size='sm' displayName={conversation.participantId} />
                    <span className='messages-conversation-item__body'>
                      <span className='messages-conversation-item__top'>
                        <strong>{conversation.participantId}</strong>
                        <small>{formatConversationTime(conversation.latestMessageAt)}</small>
                      </span>
                      <span className='messages-conversation-item__preview'>{conversation.latestMessagePreview}</span>
                      <span className='messages-conversation-item__meta'>
                        <span>Диалог</span>
                      </span>
                    </span>
                  </button>
                );
              })
            )}
          </div>
        </aside>

        <section className='panel messages-thread'>
          {effectiveParticipantId ? (
            <>
              <div className='messages-thread__head'>
                <div className='messages-thread__identity'>
                  <UserAvatar size='md' displayName={effectiveParticipantId} />
                  <div>
                    <h2 className='page-section__title page-section__title--compact'>{effectiveParticipantId}</h2>
                    <p className='page__subtitle'>Переписка</p>
                  </div>
                </div>
                <span className='messages-status-pill'>
                  <IoCheckmarkDoneSharp aria-hidden='true' />
                  {activeMessages.length}
                </span>
              </div>

              <div className='messages-thread__messages'>
                {isHistoryLoading ? <p className='page__subtitle'>Загружаем сообщения...</p> : null}
                {!isHistoryLoading && activeMessages.length === 0 ? (
                  <p className='page__subtitle'>Сообщений пока нет.</p>
                ) : (
                  activeMessages.map((message) => {
                    const isOwn = message.senderId === sessionUser.id;

                    return (
                      <article
                        key={message.id}
                        className={`messages-message${isOwn ? ' messages-message--own' : ''}`}
                      >
                        {!isOwn ? <UserAvatar size='sm' displayName={message.senderId} /> : null}
                        <div className='messages-message__bubble'>
                          <div className='messages-message__head'>
                            <strong>{isOwn ? 'Вы' : message.senderId}</strong>
                            <small>{formatMessageTime(message.createdAt)}</small>
                          </div>
                          <p>{message.content}</p>
                        </div>
                      </article>
                    );
                  })
                )}
              </div>

              <form className='messages-thread__composer' onSubmit={(event) => void submitMessage(event)}>
                <textarea
                  className='textarea'
                  value={messageDraft}
                  placeholder='Сообщение'
                  onChange={(event) => setMessageDraft(event.target.value)}
                  disabled={isSending}
                />

                <button type='submit' className='button button--primary' disabled={!messageDraft.trim() || isSending}>
                  <span className='button__content'>
                    <span className='button__icon'>
                      <FiSend aria-hidden='true' />
                    </span>
                    <span className='button__label'>{isSending ? 'Отправка...' : 'Отправить'}</span>
                  </span>
                </button>
              </form>
              {submitError ? <small className='form-hint form-hint--danger'>{submitError}</small> : null}
            </>
          ) : (
            <EmptyState
              title='Диалог не выбран'
              description='Выберите диалог слева.'
            />
          )}
        </section>
      </section>
    </main>
  );
};
