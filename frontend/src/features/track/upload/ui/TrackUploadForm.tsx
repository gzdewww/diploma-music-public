import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useCreateTrackMutation } from '@/entities/track/api/tracks.api';
import { Button } from '@/shared/ui/button/Button';
import { Input } from '@/shared/ui/input/Input';
import { Select } from '@/shared/ui/select/Select';

const MAX_UPLOAD_BYTES = 100 * 1024 * 1024;
const AUDIO_EXTENSIONS = new Set(['mp3', 'wav']);

const getFileExtension = (file: File) => {
  const parts = file.name.split('.');
  return parts[parts.length - 1]?.toLowerCase() ?? '';
};

const hasAllowedAudioExtension = (file: File) => AUDIO_EXTENSIONS.has(getFileExtension(file));
const isZipFile = (file: File) => getFileExtension(file) === 'zip';
const isWithinSizeLimit = (file: File) => file.size <= MAX_UPLOAD_BYTES;

const parseCommaValues = (value: string) =>
  value
    .split(',')
    .map((entry) => entry.trim())
    .filter(Boolean);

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
  genresRaw: z
    .string()
    .min(1, 'Укажите жанры')
    .refine((value) => parseCommaValues(value).length > 0, 'Укажите хотя бы один жанр'),
  tagsRaw: z
    .string()
    .min(1, 'Укажите теги')
    .refine((value) => parseCommaValues(value).length > 0, 'Укажите хотя бы один тег'),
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

      return hasAllowedAudioExtension(file) && isWithinSizeLimit(file);
    }, 'Только mp3/wav и не более 100 МБ'),
  stemsArchive: z
    .custom<FileList | undefined>((files) => files === undefined || files instanceof FileList)
    .refine((files) => {
      const file = files?.item(0);

      if (!file) {
        return true;
      }

      return isZipFile(file) && isWithinSizeLimit(file);
    }, 'ZIP до 100 МБ'),
});

type UploadTrackValues = z.infer<typeof uploadTrackSchema>;

export const TrackUploadForm = () => {
  const [createTrack, createTrackState] = useCreateTrackMutation();
  const [submitError, setSubmitError] = useState<string | null>(null);
  const [lastSubmitMode, setLastSubmitMode] = useState<'publish' | 'draft' | null>(null);

  const { register, formState, handleSubmit, reset } = useForm<UploadTrackValues>({
    resolver: zodResolver(uploadTrackSchema),
    defaultValues: {
      publishMode: 'publish',
    },
  });

  const onSubmit = async (values: UploadTrackValues) => {
    setSubmitError(null);

    const previewFile = values.previewFile.item(0);

    if (!previewFile) {
      return;
    }

    const stems = values.stemsArchive?.item(0) ?? undefined;
    const genres = parseCommaValues(values.genresRaw);
    const tags = parseCommaValues(values.tagsRaw);

    try {
      await createTrack({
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
        stemsArchive: stems,
      }).unwrap();

      setLastSubmitMode(values.publishMode);
      reset({
        publishMode: values.publishMode,
      });
    } catch {
      setSubmitError('Не удалось сохранить трек. Проверьте данные и попробуйте снова.');
    }
  };

  return (
    <form className='panel grid' onSubmit={handleSubmit(onSubmit)}>
      <Input
        label='Название трека'
        hint='Название видно покупателю в каталоге.'
        error={formState.errors.title?.message}
        {...register('title')}
      />

      <Input
        label='BPM'
        type='number'
        hint='Рекомендуемый диапазон 40–220 BPM.'
        error={formState.errors.bpm?.message}
        {...register('bpm')}
      />

      <Input
        label='Тональность'
        placeholder='F#m'
        hint='Формат: C#m, Am и т.д.'
        error={formState.errors.key?.message}
        {...register('key')}
      />

      <Input
        label='Жанры (через запятую)'
        hint='Например: Trap, Drill, Jersey Club.'
        error={formState.errors.genresRaw?.message}
        {...register('genresRaw')}
      />

      <Input
        label='Теги (через запятую)'
        hint='Теги обязательны: они влияют на поиск и discovery-блоки.'
        error={formState.errors.tagsRaw?.message}
        {...register('tagsRaw')}
      />

      <div className='catalog-drawer-grid'>
        <Input
          label='Цена Basic'
          type='number'
          error={formState.errors.basicPrice?.message}
          {...register('basicPrice')}
        />
        <Input
          label='Цена Premium'
          type='number'
          error={formState.errors.premiumPrice?.message}
          {...register('premiumPrice')}
        />
      </div>

      <Input
        label='Цена Exclusive'
        type='number'
        error={formState.errors.exclusivePrice?.message}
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
        {...register('publishMode')}
      />

      <Input
        label='Preview mp3/wav'
        type='file'
        accept='.mp3,.wav'
        hint='Файл обязателен: mp3/wav до 100 МБ.'
        error={formState.errors.previewFile?.message}
        {...register('previewFile')}
      />

      <Input
        label='Stems zip (опционально)'
        type='file'
        accept='.zip'
        hint='Опционально: zip до 100 МБ.'
        error={formState.errors.stemsArchive?.message}
        {...register('stemsArchive')}
      />

      {submitError ? <p className='form-hint form-hint--danger'>{submitError}</p> : null}

      <Button type='submit' disabled={createTrackState.isLoading}>
        {createTrackState.isLoading ? 'Сохранение...' : 'Сохранить трек'}
      </Button>

      {createTrackState.isSuccess && lastSubmitMode ? (
        <p className='page__subtitle'>
          {lastSubmitMode === 'publish'
            ? 'Трек опубликован и доступен в каталоге.'
            : 'Трек сохранён как черновик. Опубликуйте его позже в разделе «Мои треки».'}
        </p>
      ) : null}
    </form>
  );
};
