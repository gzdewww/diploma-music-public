export type AmbientQualityTier = 'high' | 'medium' | 'low';

interface ResolveAmbientQualityTierOptions {
  reducedMotion: boolean;
  visibilityState: DocumentVisibilityState;
  hardwareConcurrency: number;
  viewportWidth: number;
  viewportHeight: number;
}

export const ambientPerformanceConfig = {
  maxDpr: 1.5,
  activeFps: 120,
  idleFps: 36,
  hiddenFps: 12,
  lowPowerFps: 24,
  cssUpdateIntervalMs: 80,
  cssDeltaThreshold: 0.012,
} as const;

export const resolveAmbientQualityTier = ({
  reducedMotion,
  visibilityState,
  hardwareConcurrency,
  viewportWidth,
  viewportHeight,
}: ResolveAmbientQualityTierOptions): AmbientQualityTier => {
  if (reducedMotion || visibilityState !== 'visible') {
    return 'low';
  }

  const cpuCores = Math.max(1, hardwareConcurrency || 1);
  const shortEdge = Math.min(viewportWidth, viewportHeight);
  const viewportArea = viewportWidth * viewportHeight;

  if (cpuCores <= 4 || shortEdge < 640 || viewportArea < 520_000) {
    return 'low';
  }

  if (cpuCores <= 8 || shortEdge < 920 || viewportArea < 1_050_000) {
    return 'medium';
  }

  return 'high';
};
