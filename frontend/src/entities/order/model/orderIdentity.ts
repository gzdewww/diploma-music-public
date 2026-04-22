export const normalizeIdentity = (value: string) =>
  value
    .trim()
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .replace(/[^\p{L}\p{N}\s._-]/gu, '');

export const buildProducerLedgerId = (producerDisplayName: string) =>
  `producer:${normalizeIdentity(producerDisplayName).replace(/\s+/g, '-')}`;

