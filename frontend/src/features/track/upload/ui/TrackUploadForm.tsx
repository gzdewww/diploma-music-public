import { useState } from 'react';
import { zodResolver } from '@hookform/resolvers/zod';
import { useForm } from 'react-hook-form';
import { z } from 'zod';
import { useCreateTrackMutation } from '@/entities/track/api/tracks.api';
import { Button } from '@/shared/ui/button/Button';
import { Input } from '@/shared/ui/input/Input';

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
  genresRaw: z.string().min(1, 'Укажите жанры'),
  tagsRaw: z.string().optional(),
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
  previewFile: z.custom<FileList>((files) => files instanceof FileList && files.length > 0, {
    message: 'Нужен preview-файл',
  }),
  stemsArchive: z.custom<FileList | undefined>((files) => files === undefined || files instanceof FileList),
});

type UploadTrackValues = z.infer<typeof uploadTrackSchema>;

export const TrackUploadForm = () => {
  const [createTrack, createTrackState] = useCreateTrackMutation();
  const [submitError, setSubmitError] = useState<string | null>(null);

  const { register, formState, handleSubmit, reset } = useForm<UploadTrackValues>({
    resolver: zodResolver(uploadTrackSchema),
  });

  const onSubmit = async (values: UploadTrackValues) => {
    setSubmitError(null);

    const previewFile = values.previewFile.item(0);

    if (!previewFile) {
      return;
    }

    const stems = values.stemsArchive?.item(0) ?? undefined;

    try {
      await createTrack({
        title: values.title,
        bpm: Number(values.bpm),
        key: values.key,
        genres: values.genresRaw
          .split(',')
          .map((genre) => genre.trim())
          .filter(Boolean),
        tags: (values.tagsRaw ?? '')
          .split(',')
          .map((tag) => tag.trim())
          .filter(Boolean),
        basicPrice: Number(values.basicPrice),
        premiumPrice: Number(values.premiumPrice),
        exclusivePrice: Number(values.exclusivePrice),
        previewFile,
        stemsArchive: stems,
      }).unwrap();

      reset();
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
        hint='Теги влияют на поиск и discovery-блоки.'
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

      <Input
        label='Preview mp3/wav'
        type='file'
        accept='.mp3,.wav'
        hint='Файл обязателен для предпрослушки в каталоге.'
        error={formState.errors.previewFile?.message}
        {...register('previewFile')}
      />

      <Input
        label='Stems zip (опционально)'
        type='file'
        accept='.zip'
        hint='Опционально для Premium / Exclusive.'
        {...register('stemsArchive')}
      />

      {submitError ? <p className='form-hint form-hint--danger'>{submitError}</p> : null}

      <Button type='submit' disabled={createTrackState.isLoading}>
        {createTrackState.isLoading ? 'Сохранение...' : 'Сохранить трек'}
      </Button>

      {createTrackState.isSuccess ? (
        <p className='page__subtitle'>Трек сохранён и отправлен в каталог.</p>
      ) : null}
    </form>
  );
};
