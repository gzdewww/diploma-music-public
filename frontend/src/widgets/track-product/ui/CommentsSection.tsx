import { useMemo, useState } from 'react';
import type { FormEvent } from 'react';
import { IoChatbubbleEllipses as FiMessageSquare, IoReturnUpBack as FiReply } from 'react-icons/io5';
import { Link } from 'react-router-dom';
import { useAppDispatch, useAppSelector } from '@/app/providers/store/hooks';
import {
  createTrackComment,
} from '@/entities/engagement/model/engagement.slice';
import {
  selectTrackCommentCount,
  selectTrackCommentThreads,
} from '@/entities/engagement/model/engagement.selectors';
import { pushNotification } from '@/entities/notification/model/notification.slice';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { selectSessionUserProfile } from '@/entities/user/model/userProfile.selectors';
import { normalizeProfileIdentity } from '@/entities/user/model/userProfile.utils';
import { getProducerProfilePath } from '@/shared/lib/marketplaceLinks';

interface CommentsSectionProps {
  trackId: string;
  producerDisplayName: string;
}

const roleLabelMap: Record<string, string> = {
  BUYER: 'Покупатель',
  PRODUCER: 'Продюсер',
  MODERATOR: 'Модератор',
  ADMIN: 'Админ',
  GUEST: 'Гость',
};

const resolveIsTrackProducer = (
  producerDisplayName: string,
  sessionUserName: string,
  profileAliases: string[],
) => {
  const producerKey = normalizeProfileIdentity(producerDisplayName);
  const identities = new Set(
    [sessionUserName, ...profileAliases].map((value) => normalizeProfileIdentity(value)).filter(Boolean),
  );

  return identities.has(producerKey);
};

export const CommentsSection = ({ trackId, producerDisplayName }: CommentsSectionProps) => {
  const dispatch = useAppDispatch();
  const sessionUser = useAppSelector(selectSessionUser);
  const sessionProfile = useAppSelector(selectSessionUserProfile);
  const commentThreadsSelector = useMemo(() => selectTrackCommentThreads(trackId), [trackId]);
  const commentThreads = useAppSelector(commentThreadsSelector);
  const totalComments = useAppSelector(selectTrackCommentCount(trackId));

  const [commentDraft, setCommentDraft] = useState('');
  const [replyDraft, setReplyDraft] = useState('');
  const [replyTargetId, setReplyTargetId] = useState<string | null>(null);

  const authorDisplayName = sessionProfile?.displayName ?? sessionUser?.displayName ?? 'Гость';

  const isTrackProducer = useMemo(() => {
    if (!sessionUser) {
      return false;
    }

    return resolveIsTrackProducer(
      producerDisplayName,
      authorDisplayName,
      sessionProfile?.aliases ?? [],
    );
  }, [authorDisplayName, producerDisplayName, sessionProfile?.aliases, sessionUser]);

  const createComment = (
    event: FormEvent<HTMLFormElement>,
    options?: { parentId?: string; content?: string; resetReply?: boolean },
  ) => {
    event.preventDefault();

    if (!sessionUser) {
      return;
    }

    const content = (options?.content ?? commentDraft).trim();

    if (!content) {
      return;
    }

    const isReply = Boolean(options?.parentId);

    dispatch(
      createTrackComment({
        trackId,
        parentId: options?.parentId,
        content,
        isProducerReply: isReply && isTrackProducer,
        author: {
          userId: sessionUser.id,
          displayName: authorDisplayName,
          role: sessionUser.role,
          avatarUrl: sessionProfile?.avatarUrl ?? sessionUser.avatarUrl ?? null,
        },
      }),
    );

    dispatch(
      pushNotification({
        type: isReply && isTrackProducer ? 'PRODUCER_REPLY' : 'COMMENT',
        title: isReply ? 'Ответ опубликован' : 'Комментарий опубликован',
        description: `${producerDisplayName} • ${content.slice(0, 72)}`,
        actionPath: `/tracks/${trackId}`,
        actionLabel: 'Открыть обсуждение',
        markAsRead: true,
      }),
    );

    if (options?.resetReply) {
      setReplyDraft('');
      setReplyTargetId(null);
      return;
    }

    setCommentDraft('');
  };

  return (
    <section className='panel comments-section'>
      <div className='comments-section__head'>
        <h2 className='page-section__title'>Комментарии</h2>
        <p className='page__subtitle'>
          Треды по треку: ответы доступны всем авторизованным пользователям,
          {isTrackProducer ? ' вы можете отвечать как продюсер.' : ' ответы продюсера выделяются отдельно.'}
        </p>
      </div>

      <form className='comments-section__composer' onSubmit={createComment}>
        <label className='field'>
          <span className='field__label'>Комментарий к треку</span>
          <textarea
            className='textarea'
            placeholder='Напишите фидбек по аранжировке, настроению или лицензии...'
            value={commentDraft}
            onChange={(event) => setCommentDraft(event.target.value)}
            disabled={!sessionUser}
          />
        </label>

        <div className='row row--between comments-section__composer-foot'>
          <small className='page__subtitle'>
            {sessionUser
              ? `Автор: ${authorDisplayName} (${roleLabelMap[sessionUser.role] ?? sessionUser.role})`
              : 'Войдите, чтобы участвовать в обсуждении.'}
          </small>

          <button type='submit' className='button button--primary' disabled={!sessionUser || !commentDraft.trim()}>
            <span className='button__content'>
              <span className='button__icon'>
                <FiMessageSquare aria-hidden='true' />
              </span>
              <span className='button__label'>Отправить</span>
            </span>
          </button>
        </div>
      </form>

      <div className='comments-section__list'>
        {totalComments === 0 ? (
          <p className='page__subtitle'>Комментариев пока нет. Будьте первым в обсуждении.</p>
        ) : null}

        {commentThreads.map((thread) => (
          <article key={thread.comment.id} className='comment-thread'>
            <div className='comment-item'>
              <div className='comment-item__head'>
                <div className='comment-item__identity'>
                  <strong>{thread.comment.author.displayName}</strong>
                  <span className='track-meta-pill'>
                    {roleLabelMap[thread.comment.author.role] ?? thread.comment.author.role}
                  </span>
                  {thread.comment.isProducerReply ? <span className='badge'>Автор трека</span> : null}
                </div>

                <small className='page__subtitle'>
                  {new Date(thread.comment.createdAt).toLocaleString('ru-RU')}
                </small>
              </div>

              <p>{thread.comment.content}</p>

              <div className='comment-item__actions'>
                <button
                  type='button'
                  className='button button--ghost'
                  disabled={!sessionUser}
                  onClick={() => {
                    setReplyTargetId((previous) => (previous === thread.comment.id ? null : thread.comment.id));
                    setReplyDraft('');
                  }}
                >
                  <span className='button__content'>
                    <span className='button__icon'>
                      <FiReply aria-hidden='true' />
                    </span>
                    <span className='button__label'>Ответить</span>
                  </span>
                </button>
              </div>
            </div>

            {thread.replies.length > 0 ? (
              <div className='comment-thread__replies'>
                {thread.replies.map((reply) => (
                  <div key={reply.id} className='comment-item comment-item--reply'>
                    <div className='comment-item__head'>
                      <div className='comment-item__identity'>
                        <strong>{reply.author.displayName}</strong>
                        <span className='track-meta-pill'>
                          {roleLabelMap[reply.author.role] ?? reply.author.role}
                        </span>
                        {reply.isProducerReply ? <span className='badge'>Продюсер</span> : null}
                      </div>

                      <small className='page__subtitle'>
                        {new Date(reply.createdAt).toLocaleString('ru-RU')}
                      </small>
                    </div>
                    <p>{reply.content}</p>
                  </div>
                ))}
              </div>
            ) : null}

            {replyTargetId === thread.comment.id ? (
              <form
                className='comments-section__reply-form'
                onSubmit={(event) => {
                  createComment(event, {
                    parentId: thread.comment.id,
                    content: replyDraft,
                    resetReply: true,
                  });
                }}
              >
                <label className='field'>
                  <span className='field__label'>Ответ</span>
                  <textarea
                    className='textarea'
                    value={replyDraft}
                    placeholder={
                      isTrackProducer
                        ? 'Ответ от лица продюсера...'
                        : 'Напишите ответ...'
                    }
                    onChange={(event) => setReplyDraft(event.target.value)}
                  />
                </label>

                <div className='row comments-section__reply-actions'>
                  <button type='submit' className='button button--secondary' disabled={!replyDraft.trim()}>
                    <span className='button__content'>
                      <span className='button__label'>Отправить ответ</span>
                    </span>
                  </button>

                  <button
                    type='button'
                    className='button button--ghost'
                    onClick={() => {
                      setReplyTargetId(null);
                      setReplyDraft('');
                    }}
                  >
                    <span className='button__content'>
                      <span className='button__label'>Отмена</span>
                    </span>
                  </button>
                </div>

                {isTrackProducer ? (
                  <small className='page__subtitle'>
                    Ответ будет помечен как сообщение продюсера.
                  </small>
                ) : null}
              </form>
            ) : null}
          </article>
        ))}
      </div>

      <footer className='comments-section__footer'>
        <small className='page__subtitle'>
          Публичный профиль продюсера:{' '}
          <Link to={getProducerProfilePath(producerDisplayName)}>{producerDisplayName}</Link>
        </small>
      </footer>
    </section>
  );
};
