import { type FormEvent, useMemo, useRef, useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { useNavigate } from 'react-router-dom';
import { z } from 'zod';
import { useGetGenresQuery } from '@/entities/genre/api/genres.api';
import { useCreateTrackMutation, useGetCatalogTracksQuery } from '@/entities/track/api/tracks.api';
import { getErrorMessage } from '@/shared/api/error';
import { Button } from '@/shared/ui/button/Button';
import { Input } from '@/shared/ui/input/Input';
import { Select } from '@/shared/ui/select/Select';

const MAX_MP3_BYTES = 30 * 1024 * 1024;
const MAX_WAV_BYTES = 80 * 1024 * 1024;
const MAX_STEMS_BYTES = 200 * 1024 * 1024;
const MAX_COVER_BYTES = 10 * 1024 * 1024;
const AUDIO_EXTENSIONS = new Set(['mp3', 'wav']);
const IMAGE_EXTENSIONS = new Set(['jpg', 'jpeg', 'png', 'webp']);

const MUSIC_KEY_OPTIONS = [
  'C',
  'C#',
  'Db',
  'D',
  'D#',
  'Eb',
  'E',
  'F',
  'F#',
  'Gb',
  'G',
  'G#',
  'Ab',
  'A',
  'A#',
  'Bb',
  'B',
  'Cm',
  'C#m',
  'Dbm',
  'Dm',
  'D#m',
  'Ebm',
  'Em',
  'Fm',
  'F#m',
  'Gbm',
  'Gm',
  'G#m',
  'Abm',
  'Am',
  'A#m',
  'Bbm',
  'Bm',
] as const;

const UPLOAD_TAG_OPTIONS = [
  '808',
  'aggressive',
  'anthem',
  'bouncy',
  'chill',
  'club',
  'dark',
  'freestyle',
  'guitar',
  'hard',
  'melodic',
  'night',
  'piano',
  'radio-ready',
  'sad',
  'smooth',
] as const;

const getFileExtension = (file: File) => {
  const parts = file.name.split('.');
  return parts[parts.length - 1]?.toLowerCase() ?? '';
};

const hasAllowedAudioExtension = (file: File) => AUDIO_EXTENSIONS.has(getFileExtension(file));
const hasAllowedImageExtension = (file: File) => IMAGE_EXTENSIONS.has(getFileExtension(file));
const isZipFile = (file: File) => getFileExtension(file) === 'zip';
const isWithinAudioSizeLimit = (file: File) => {
  const extension = getFileExtension(file);

  if (extension === 'mp3') {
    return file.size <= MAX_MP3_BYTES;
  }

  if (extension === 'wav') {
    return file.size <= MAX_WAV_BYTES;
  }

  return false;
};
const isWithinStemsSizeLimit = (file: File) => file.size <= MAX_STEMS_BYTES;
const isWithinCoverSizeLimit = (file: File) => file.size <= MAX_COVER_BYTES;

const uniqueSorted = (values: string[]) =>
  Array.from(new Set(values.map((value) => value.trim()).filter(Boolean))).sort((a, b) =>
    a.localeCompare(b, 'ru-RU'),
  );

const uploadTrackSchema = z.object({
  title: z.string().min(2, 'Минимум 2 символа'),
  bpm: z
    .string()
    .min(1, 'Укажите BPM')
    .refine((value) => {
      const parsed = Number(value);
      return Number.isFinite(parsed) && parsed >= 40 && parsed <= 220;
    }, 'Диапазон BPM: 40-220'),
  key: z.string().min(1, 'Укажите тональность'),
  genres: z.array(z.string()).min(1, 'Выберите хотя бы один жанр'),
  tags: z.array(z.string()).min(1, 'Выберите хотя бы один тег'),
  basicPrice: z
    .string()
    .min(1, 'Укажите цену')
    .refine((value) => Number.isFinite(Number(value)) && Number(value) >= 1, 'Минимум 1'),
  premiumPrice: z
    .string()
    .min(1, 'Укажите цену')
    .refine((value) => Number.isFinite(Number(value)) && Number(value) >= 1, 'Минимум 1'),
  exclusivePrice: z
    .string()
    .min(1, 'Укажите цену')
    .refine((value) => Number.isFinite(Number(value)) && Number(value) >= 1, 'Минимум 1'),
  publishMode: z.enum(['publish', 'draft']),
  previewFile: z
    .custom<FileList>((files) => files instanceof FileList && files.length > 0, {
      message: 'Нужен preview-файл',
    })
    .refine((files) => {
      const file = files.item(0);

      if (!file) {
        return false;
      }

      return hasAllowedAudioExtension(file) && isWithinAudioSizeLimit(file);
    }, 'Только mp3 до 30 МБ или wav до 80 МБ'),
  coverFile: z
    .custom<FileList | undefined>((files) => files === undefined || files instanceof FileList)
    .refine((files) => {
      const file = files?.item(0);

      if (!file) {
        return true;
      }

      return hasAllowedImageExtension(file) && isWithinCoverSizeLimit(file);
    }, 'JPG/PNG/WebP до 10 МБ'),
  stemsArchive: z
    .custom<FileList | undefined>((files) => files === undefined || files instanceof FileList)
    .refine((files) => {
      const file = files?.item(0);

      if (!file) {
        return true;
      }

      return isZipFile(file) && isWithinStemsSizeLimit(file);
    }, 'ZIP до 200 МБ'),
});

type UploadTrackValues = z.infer<typeof uploadTrackSchema>;

export const TrackUploadForm = () => {
  const navigate = useNavigate();
  const [createTrack, createTrackState] = useCreateTrackMutation();
  const genresQuery = useGetGenresQuery();
  const catalogQuery = useGetCatalogTracksQuery({
    page: 1,
    pageSize: 120,
    sort: 'newest',
    includeUnpublished: true,
  });
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [isSubmitLocked, setIsSubmitLocked] = useState(false);
  const [submitStage, setSubmitStage] = useState<string | null>(null);
  const submitLockRef = useRef(false);

  const { register, formState, handleSubmit, setError } = useForm<UploadTrackValues>({
    resolver: zodResolver(uploadTrackSchema),
    defaultValues: {
      publishMode: 'publish',
      genres: [],
      tags: [],
    },
  });

  const catalogTracks = useMemo(() => catalogQuery.data?.items ?? [], [catalogQuery.data?.items]);
  const genreOptions = useMemo(() => {
    const apiGenres = genresQuery.data?.map((genre) => genre.name) ?? [];
    return uniqueSorted(apiGenres);
  }, [genresQuery.data]);

  const tagOptions = useMemo(() => {
    return uniqueSorted([...UPLOAD_TAG_OPTIONS, ...catalogTracks.flatMap((track) => track.tags)]);
  }, [catalogTracks]);

  const genreOptionSet = useMemo(() => new Set(genreOptions), [genreOptions]);
  const tagOptionSet = useMemo(() => new Set(tagOptions), [tagOptions]);
  const isReferenceLoading = genresQuery.isLoading || catalogQuery.isLoading;
  const hasRequiredReferences = genreOptions.length > 0 && tagOptions.length > 0;

  const releaseSubmitLock = () => {
    submitLockRef.current = false;
    setIsSubmitLocked(false);
    setSubmitStage(null);
  };

  const onSubmit = async (values: UploadTrackValues) => {
    if (submitLockRef.current) {
      return;
    }

    submitLockRef.current = true;
    setIsSubmitLocked(true);
    setSubmitStage('Загрузка файлов...');
    setSubmitError(null);

    const previewFile = values.previewFile.item(0);

    if (!previewFile) {
      releaseSubmitLock();
      return;
    }

    const stems = values.stemsArchive?.item(0) ?? undefined;
    const coverFile = values.coverFile?.item(0) ?? undefined;
    const genres = values.genres.filter((genre) => genreOptionSet.has(genre));
    const tags = values.tags.filter((tag) => tagOptionSet.has(tag));

    if (genres.length === 0) {
      setError('genres', { message: 'Выберите жанры из существующего списка.' });
      releaseSubmitLock();
      return;
    }

    if (tags.length === 0) {
      setError('tags', { message: 'Выберите теги из существующего списка.' });
      releaseSubmitLock();
      return;
    }

    try {
      const createdTrack = await createTrack({
        title: values.title,
        bpm: Number(values.bpm),
        key: values.key,
        genres,
        tags,
        basicPrice: Number(values.basicPrice),
        premiumPrice: Number(values.premiumPrice),
        exclusivePrice: Number(values.exclusivePrice),
        publishNow: values.publishMode === 'publish',
        previewFile,
        coverFile,
        stemsArchive: stems,
      }).unwrap();

      navigate('/studio/tracks', {
        replace: true,
        state: {
          uploadedTrackId: createdTrack.id,
          uploadStatus: createdTrack.lifecycleStatus,
        },
      });
    } catch (error) {
      setSubmitError(getErrorMessage(error, 'Не удалось сохранить трек. Проверьте данные и попробуйте снова.'));
      releaseSubmitLock();
    }
  };

  const handleFormSubmit = (event: FormEvent<HTMLFormElement>) => {
    void handleSubmit(onSubmit)(event);
  };

  return (
    <form className='panel grid' onSubmit={handleFormSubmit}>
      <Input
        label='Название трека'
        hint='Название видно покупателю в каталоге.'
        error={formState.errors.title?.message}
        required
        {...register('title')}
      />

      <Input
        label='BPM'
        type='number'
        min={40}
        max={220}
        hint='Рекомендуемый диапазон 40-220 BPM.'
        error={formState.errors.bpm?.message}
        required
        {...register('bpm')}
      />

      <Select
        label='Тональность'
        hint='Выберите тональность из справочника.'
        options={[
          { label: 'Выберите тональность', value: '' },
          ...MUSIC_KEY_OPTIONS.map((key) => ({ label: key, value: key })),
        ]}
        error={formState.errors.key?.message}
        required
        {...register('key')}
      />

      <fieldset className='field choice-field'>
        <legend className='field__label'>Жанры</legend>
        <div className='choice-grid'>
          {genreOptions.map((genre) => (
            <label key={genre} className='choice-pill'>
              <input type='checkbox' value={genre} {...register('genres')} />
              <span>{genre}</span>
            </label>
          ))}
        </div>
        {formState.errors.genres?.message ? (
          <span className='field__error'>{formState.errors.genres.message}</span>
        ) : null}
        {!formState.errors.genres && isReferenceLoading && genreOptions.length === 0 ? (
          <span className='field__hint'>Загружаем справочник жанров...</span>
        ) : null}
        {!formState.errors.genres && !isReferenceLoading && genreOptions.length === 0 ? (
          <span className='field__hint'>Справочник жанров пуст: загрузка недоступна до появления жанров.</span>
        ) : null}
      </fieldset>

      <fieldset className='field choice-field'>
        <legend className='field__label'>Теги</legend>
        <div className='choice-grid choice-grid--compact'>
          {tagOptions.map((tag) => (
            <label key={tag} className='choice-pill'>
              <input type='checkbox' value={tag} {...register('tags')} />
              <span>#{tag}</span>
            </label>
          ))}
        </div>
        {formState.errors.tags?.message ? <span className='field__error'>{formState.errors.tags.message}</span> : null}
        {!formState.errors.tags && tagOptions.length === 0 ? (
          <span className='field__hint'>Справочник тегов пуст: выберите теги после появления первых опубликованных треков.</span>
        ) : null}
      </fieldset>

      <div className='catalog-drawer-grid'>
        <Input
          label='Цена Basic'
          type='number'
          min={1}
          error={formState.errors.basicPrice?.message}
          required
          {...register('basicPrice')}
        />
        <Input
          label='Цена Premium'
          type='number'
          min={1}
          error={formState.errors.premiumPrice?.message}
          required
          {...register('premiumPrice')}
        />
      </div>

      <Input
        label='Цена Exclusive'
        type='number'
        min={1}
        error={formState.errors.exclusivePrice?.message}
        required
        {...register('exclusivePrice')}
      />

      <Select
        label='Публикация'
        hint='Можно выпустить трек сразу или сохранить как черновик.'
        options={[
          { label: 'Опубликовать сейчас', value: 'publish' },
          { label: 'Сохранить как черновик', value: 'draft' },
        ]}
        error={formState.errors.publishMode?.message}
        required
        {...register('publishMode')}
      />

      <Input
        label='Preview mp3/wav'
        type='file'
        accept='.mp3,.wav'
        hint='Файл обязателен: mp3 до 30 МБ или wav до 80 МБ.'
        error={formState.errors.previewFile?.message}
        required
        {...register('previewFile')}
      />

      <Input
        label='Обложка jpg/png/webp'
        type='file'
        accept='.jpg,.jpeg,.png,.webp'
        hint='Опционально: квадратная обложка до 10 МБ.'
        error={formState.errors.coverFile?.message}
        {...register('coverFile')}
      />

      <Input
        label='Stems zip (опционально)'
        type='file'
        accept='.zip'
        hint='Опционально: zip до 200 МБ.'
        error={formState.errors.stemsArchive?.message}
        {...register('stemsArchive')}
      />

      {submitError ? <p className='form-hint form-hint--danger'>{submitError}</p> : null}

      {!hasRequiredReferences && !isReferenceLoading ? (
        <p className='form-hint form-hint--danger'>
          Нужны существующие жанры и теги. Проверьте справочники или каталог перед загрузкой.
        </p>
      ) : null}

      <Button type='submit' disabled={isSubmitLocked || createTrackState.isLoading || isReferenceLoading || !hasRequiredReferences}>
        {isSubmitLocked || createTrackState.isLoading ? submitStage ?? 'Сохранение...' : isReferenceLoading ? 'Загружаем справочники...' : 'Сохранить трек'}
      </Button>
    </form>
  );
};
