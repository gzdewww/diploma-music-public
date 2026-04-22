import { zodResolver } from '@hookform/resolvers/zod';
import { type ChangeEvent, useEffect, useMemo, useState } from 'react';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import type { UserProfilePatch } from '@/entities/user/model/userProfile.types';
import type { UserProfile } from '@/entities/user/model/userProfile.types';
import { Input } from '@/shared/ui/input/Input';
import { Button } from '@/shared/ui/button/Button';
import { UserAvatar } from '@/shared/ui/user-avatar/UserAvatar';

const MAX_AVATAR_SIZE_BYTES = 3 * 1024 * 1024;

const isValidUrlOrEmpty = (value: string) => {
  const trimmed = value.trim();

  if (!trimmed) {
    return true;
  }

  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'http:' || parsed.protocol === 'https:';
  } catch {
    return false;
  }
};

const profileSettingsSchema = z.object({
  displayName: z.string().trim().min(2, 'Минимум 2 символа').max(48, 'Максимум 48 символов'),
  bio: z.string().trim().max(320, 'Максимум 320 символов'),
  website: z.string().refine(isValidUrlOrEmpty, 'Укажите корректный URL (http/https)'),
  instagram: z.string().refine(isValidUrlOrEmpty, 'Укажите корректный URL (http/https)'),
  youtube: z.string().refine(isValidUrlOrEmpty, 'Укажите корректный URL (http/https)'),
  soundcloud: z.string().refine(isValidUrlOrEmpty, 'Укажите корректный URL (http/https)'),
  telegram: z.string().refine(isValidUrlOrEmpty, 'Укажите корректный URL (http/https)'),
});

type ProfileSettingsValues = z.infer<typeof profileSettingsSchema>;

type AvatarState = 'keep' | 'replace' | 'remove';

interface ProfileSettingsFormProps {
  profile: UserProfile;
  isSaving: boolean;
  errorMessage: string | null;
  successMessage: string | null;
  onSave: (patch: UserProfilePatch) => Promise<void>;
}

const readFileAsDataUrl = (file: File) => {
  return new Promise<string>((resolve, reject) => {
    const reader = new FileReader();

    reader.onload = () => {
      if (typeof reader.result !== 'string') {
        reject(new Error('Не удалось обработать файл.'));
        return;
      }

      resolve(reader.result);
    };

    reader.onerror = () => {
      reject(new Error('Не удалось загрузить файл.'));
    };

    reader.readAsDataURL(file);
  });
};

export const ProfileSettingsForm = ({
  profile,
  isSaving,
  errorMessage,
  successMessage,
  onSave,
}: ProfileSettingsFormProps) => {
  const [avatarPreview, setAvatarPreview] = useState<string | null>(profile.avatarUrl);
  const [avatarState, setAvatarState] = useState<AvatarState>('keep');
  const [avatarError, setAvatarError] = useState<string | null>(null);
  const [isReadingAvatar, setIsReadingAvatar] = useState(false);

  const defaultValues = useMemo<ProfileSettingsValues>(() => {
    return {
      displayName: profile.displayName,
      bio: profile.bio,
      website: profile.socials.website,
      instagram: profile.socials.instagram,
      youtube: profile.socials.youtube,
      soundcloud: profile.socials.soundcloud,
      telegram: profile.socials.telegram,
    };
  }, [profile.bio, profile.displayName, profile.socials.instagram, profile.socials.soundcloud, profile.socials.telegram, profile.socials.website, profile.socials.youtube]);

  const { register, reset, handleSubmit, formState } = useForm<ProfileSettingsValues>({
    resolver: zodResolver(profileSettingsSchema),
    defaultValues,
  });

  useEffect(() => {
    reset(defaultValues);
    setAvatarPreview(profile.avatarUrl);
    setAvatarState('keep');
    setAvatarError(null);
  }, [defaultValues, profile.avatarUrl, reset]);

  const handleAvatarChange = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];

    if (!file) {
      return;
    }

    if (!file.type.startsWith('image/')) {
      setAvatarError('Допустимы только изображения.');
      return;
    }

    if (file.size > MAX_AVATAR_SIZE_BYTES) {
      setAvatarError('Максимальный размер аватара: 3 MB.');
      return;
    }

    setIsReadingAvatar(true);
    setAvatarError(null);

    try {
      const dataUrl = await readFileAsDataUrl(file);
      setAvatarPreview(dataUrl);
      setAvatarState('replace');
    } catch {
      setAvatarError('Не удалось прочитать изображение. Попробуйте другой файл.');
    } finally {
      setIsReadingAvatar(false);
      event.target.value = '';
    }
  };

  const handleAvatarReset = () => {
    setAvatarPreview(null);
    setAvatarState('remove');
    setAvatarError(null);
  };

  const submit = async (values: ProfileSettingsValues) => {
    const patch: UserProfilePatch = {
      displayName: values.displayName.trim(),
      bio: values.bio.trim(),
      socials: {
        website: values.website.trim(),
        instagram: values.instagram.trim(),
        youtube: values.youtube.trim(),
        soundcloud: values.soundcloud.trim(),
        telegram: values.telegram.trim(),
      },
    };

    if (avatarState === 'replace') {
      patch.avatarUrl = avatarPreview;
    }

    if (avatarState === 'remove') {
      patch.avatarUrl = null;
    }

    if (avatarState === 'keep') {
      patch.avatarUrl = profile.avatarUrl ?? null;
    }

    await onSave(patch);
  };

  const isDisabled = isSaving || isReadingAvatar;

  return (
    <section className='profile-settings-form'>
      <div className='profile-block__head'>
        <h3 className='page-section__title'>Настройки профиля</h3>
        <p className='page__subtitle'>Обновите имя, аватар, био и публичные ссылки. Изменения сразу попадут в профиль автора и связанные блоки.</p>
      </div>

      <div className='profile-settings__avatar-row'>
        <UserAvatar
          size='lg'
          className='profile-settings__avatar'
          displayName={profile.displayName}
          avatarUrl={avatarPreview}
        />

        <div className='profile-settings__avatar-actions'>
          <label className='button button--ghost profile-settings__avatar-upload'>
            <span className='button__content'>
              <span className='button__label'>Загрузить аватар</span>
            </span>
            <input
              type='file'
              accept='image/png,image/jpeg,image/webp,image/avif'
              className='profile-settings__avatar-input'
              onChange={(event) => {
                void handleAvatarChange(event);
              }}
              disabled={isDisabled}
            />
          </label>

          <Button type='button' variant='ghost' onClick={handleAvatarReset} disabled={isDisabled}>
            Удалить аватар
          </Button>

          <small className='page__subtitle'>PNG/JPG/WEBP, до 3 MB.</small>
        </div>
      </div>

      {avatarError ? <p className='field__error'>{avatarError}</p> : null}

      <form className='grid' onSubmit={handleSubmit((values) => void submit(values))}>
        <Input
          label='Display name'
          error={formState.errors.displayName?.message}
          placeholder='producer.name'
          disabled={isDisabled}
          {...register('displayName')}
        />

        <label className='field'>
          <span className='field__label'>Био</span>
          <textarea
            className='textarea'
            placeholder='Коротко о стиле, релизах и музыкальном фокусе.'
            disabled={isDisabled}
            {...register('bio')}
          />
          {formState.errors.bio ? <span className='field__error'>{formState.errors.bio.message}</span> : null}
        </label>

        <div className='profile-social-grid'>
          <Input
            label='Website'
            placeholder='https://your-site.com'
            error={formState.errors.website?.message}
            disabled={isDisabled}
            {...register('website')}
          />
          <Input
            label='Instagram'
            placeholder='https://instagram.com/producer'
            error={formState.errors.instagram?.message}
            disabled={isDisabled}
            {...register('instagram')}
          />
          <Input
            label='YouTube'
            placeholder='https://youtube.com/@producer'
            error={formState.errors.youtube?.message}
            disabled={isDisabled}
            {...register('youtube')}
          />
          <Input
            label='SoundCloud'
            placeholder='https://soundcloud.com/producer'
            error={formState.errors.soundcloud?.message}
            disabled={isDisabled}
            {...register('soundcloud')}
          />
          <Input
            label='Telegram'
            placeholder='https://t.me/producer'
            error={formState.errors.telegram?.message}
            disabled={isDisabled}
            {...register('telegram')}
          />
        </div>

        {errorMessage ? <p className='field__error'>{errorMessage}</p> : null}
        {successMessage ? <p className='field__hint'>{successMessage}</p> : null}

        <div className='row'>
          <Button type='submit' disabled={isDisabled}>
            {isSaving ? 'Сохранение...' : 'Сохранить профиль'}
          </Button>
        </div>
      </form>
    </section>
  );
};


