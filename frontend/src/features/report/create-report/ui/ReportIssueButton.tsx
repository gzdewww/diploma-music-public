import { useMemo, useState } from 'react';
import { IoFlagSharp } from 'react-icons/io5';
import { useAppSelector } from '@/app/providers/store/hooks';
import type { ModerationTargetType } from '@/entities/moderation/model/moderation.types';
import { useCreateReportMutation } from '@/entities/report/api/reports.api';
import { selectSessionUser } from '@/entities/session/model/session.selectors';
import { Button } from '@/shared/ui/button/Button';
import { Modal } from '@/shared/ui/modal/Modal';
import { cn } from '@/shared/lib/cn';

const REASON_OPTIONS: Record<ModerationTargetType, Array<{ value: string; label: string }>> = {
  TRACK: [
    { value: 'copyright_violation', label: 'Нарушение авторских прав' },
    { value: 'misleading_metadata', label: 'Неверные метаданные' },
    { value: 'offensive_content', label: 'Оскорбительный контент' },
    { value: 'spam_release', label: 'Спам-публикация' },
    { value: 'other', label: 'Другое' },
  ],
  PROFILE: [
    { value: 'impersonation', label: 'Имперсонация / подмена личности' },
    { value: 'abusive_behavior', label: 'Оскорбительное поведение' },
    { value: 'fraud_profile', label: 'Подозрение на мошенничество' },
    { value: 'spam_profile', label: 'Спам-аккаунт' },
    { value: 'other', label: 'Другое' },
  ],
  DEAL: [
    { value: 'license_mismatch', label: 'Проблема с лицензией' },
    { value: 'missing_assets', label: 'Отсутствуют материалы покупки' },
    { value: 'fraudulent_deal', label: 'Подозрительная сделка' },
    { value: 'payment_dispute', label: 'Спор по оплате/начислению' },
    { value: 'other', label: 'Другое' },
  ],
};

interface ReportIssueButtonProps {
  targetType: ModerationTargetType;
  targetId: string;
  targetLabel: string;
  buttonLabel?: string;
  buttonVariant?: 'primary' | 'secondary' | 'ghost' | 'danger';
  className?: string;
}

export const ReportIssueButton = ({
  targetType,
  targetId,
  targetLabel,
  buttonLabel = 'Пожаловаться',
  buttonVariant = 'ghost',
  className,
}: ReportIssueButtonProps) => {
  const sessionUser = useAppSelector(selectSessionUser);
  const [createReport, { isLoading: isSubmitting }] = useCreateReportMutation();

  const [isOpen, setIsOpen] = useState(false);
  const [selectedReason, setSelectedReason] = useState(REASON_OPTIONS[targetType][0]?.value ?? '');
  const [comment, setComment] = useState('');
  const [error, setError] = useState<string | null>(null);
  const [successMessage, setSuccessMessage] = useState<string | null>(null);

  const reasons = useMemo(() => REASON_OPTIONS[targetType], [targetType]);

  const handleSubmit = async () => {
    if (!sessionUser) {
      setError('Нужно войти в аккаунт, чтобы отправить репорт.');
      return;
    }

    if (!selectedReason) {
      setError('Выберите причину обращения.');
      return;
    }

    setError(null);

    try {
      const reason = comment.trim() ? `${selectedReason}: ${comment.trim()}` : selectedReason;
      await createReport({
        targetType,
        targetId,
        reason,
      }).unwrap();

      setSuccessMessage('Репорт отправлен в очередь модерации.');
      setComment('');
      setIsOpen(false);
    } catch {
      setError('Не удалось отправить репорт. Повторите попытку.');
    }
  };

  return (
    <>
      <Button
        type='button'
        variant={buttonVariant}
        startIcon={<IoFlagSharp aria-hidden='true' />}
        className={cn('report-issue-trigger', className)}
        onClick={() => {
          setError(null);
          setIsOpen(true);
        }}
        disabled={!sessionUser}
      >
        {buttonLabel}
      </Button>

      {successMessage ? <small className='page__subtitle'>{successMessage}</small> : null}

      <Modal
        isOpen={isOpen}
        onClose={() => {
          setIsOpen(false);
          setError(null);
        }}
        title='Отправить репорт'
      >
        <section className='grid'>
          <p className='page__subtitle'>
            Объект: <strong>{targetLabel}</strong> • Тип: <strong>{targetType}</strong>
          </p>

          <label className='field'>
            <span className='field__label'>Причина</span>
            <select
              className='select'
              value={selectedReason}
              onChange={(event) => setSelectedReason(event.target.value)}
            >
              {reasons.map((option) => (
                <option key={option.value} value={option.value}>
                  {option.label}
                </option>
              ))}
            </select>
          </label>

          <label className='field'>
            <span className='field__label'>Комментарий (опционально)</span>
            <textarea
              className='textarea'
              placeholder='Добавьте контекст для модерации'
              value={comment}
              onChange={(event) => setComment(event.target.value)}
            />
          </label>

          {error ? <small className='form-hint form-hint--danger'>{error}</small> : null}

          <div className='row'>
            <Button
              type='button'
              variant='secondary'
              disabled={isSubmitting || !sessionUser}
              onClick={() => {
                void handleSubmit();
              }}
            >
              {isSubmitting ? 'Отправка...' : 'Отправить'}
            </Button>

            <Button
              type='button'
              variant='ghost'
              disabled={isSubmitting}
              onClick={() => setIsOpen(false)}
            >
              Отмена
            </Button>
          </div>
        </section>
      </Modal>
    </>
  );
};
