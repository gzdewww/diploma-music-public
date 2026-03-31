import type { LicenseType } from '@/entities/cart/model/cart.types';
import type { TrackPriceTable } from '@/entities/track/model/track.types';

export interface LicenseComparisonOption {
  id: LicenseType;
  title: string;
  tagline: string;
  rights: string[];
  usageNotes: string[];
  limitations: string[];
}

export const licenseComparisonOptions: LicenseComparisonOption[] = [
  {
    id: 'BASIC',
    title: 'Basic',
    tagline: 'Идея и быстрый тест',
    rights: ['Демо и тестовые релизы', 'Ограниченная коммерция', 'Без стемов'],
    usageNotes: [
      'Подходит для теста вокала, репетиции и пилотных релизов.',
      'Можно быстро проверить, как трек работает в миксе и на площадках.',
    ],
    limitations: [
      'Ограниченный коммерческий масштаб и тираж.',
      'Нельзя заявлять эксклюзивность трека.',
    ],
  },
  {
    id: 'PREMIUM',
    title: 'Premium',
    tagline: 'Основной коммерческий сценарий',
    rights: ['Полная монетизация релиза', 'Расширенный тираж', 'Стемы по контракту'],
    usageNotes: [
      'Оптимальный вариант для полноценных цифровых релизов и продвижения.',
      'Даёт гибкость для клипов, промо и широкого дистрибутива.',
    ],
    limitations: [
      'Трек остаётся доступным другим покупателям.',
      'Эксклюзивные права не передаются.',
    ],
  },
  {
    id: 'EXCLUSIVE',
    title: 'Exclusive',
    tagline: 'Максимальный контроль',
    rights: ['Эксклюзивные права на бит', 'Снятие трека с витрины', 'Приоритетный support'],
    usageNotes: [
      'Вы получаете приоритет и единственный коммерческий сценарий по данному биту.',
      'Подходит для фокусных релизов, где важна уникальность и контроль.',
    ],
    limitations: [
      'После покупки трек снимается с открытой витрины.',
      'Стоимость выше из-за полного трансфера прав использования.',
    ],
  },
];

export const resolveLicensePrice = (license: LicenseType, prices: TrackPriceTable) => {
  if (license === 'PREMIUM') {
    return prices.premium;
  }

  if (license === 'EXCLUSIVE') {
    return prices.exclusive;
  }

  return prices.basic;
};
