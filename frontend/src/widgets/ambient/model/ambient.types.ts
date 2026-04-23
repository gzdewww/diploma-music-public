export const AMBIENT_PROFILES = ['audioReactive', 'kinetic', 'slowPulse', 'minimal'] as const;

export type AmbientProfile = (typeof AMBIENT_PROFILES)[number];

export const DEFAULT_AMBIENT_PROFILE: AmbientProfile = 'slowPulse';

export const isAmbientProfile = (value: unknown): value is AmbientProfile => {
  return typeof value === 'string' && AMBIENT_PROFILES.includes(value as AmbientProfile);
};
