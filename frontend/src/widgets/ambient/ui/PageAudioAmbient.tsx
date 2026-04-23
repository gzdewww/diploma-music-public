import { useEffect, useMemo, useRef } from 'react';
import { audioEngine } from '@/entities/player/lib/audioEngine';
import { cn } from '@/shared/lib/cn';
import {
  ambientPerformanceConfig,
  resolveAmbientQualityTier,
  type AmbientQualityTier,
} from '@/widgets/ambient/model/ambient.performance';
import { useAmbientFpsInstrumentation } from '@/widgets/ambient/model/useAmbientFpsInstrumentation';

interface PageAudioAmbientProps {
  isPlaying: boolean;
  accentRgb: [number, number, number];
  softRgb?: [number, number, number];
  className?: string;
}

type ToneKey = 'accent' | 'soft' | 'blend' | 'highlight' | 'shadow';

interface MeshAnchor {
  x: number;
  y: number;
  radius: number;
  swayX: number;
  swayY: number;
  velocity: number;
  phase: number;
  tone: ToneKey;
  alpha: number;
  energyGain: number;
}

interface LayerProfile {
  key: 'far' | 'mid' | 'near';
  drift: number;
  sway: number;
  radiusScale: number;
  alphaScale: number;
  bloomScale: number;
  energyScale: number;
  toneMix: number;
}

interface DerivedPalette {
  accent: [number, number, number];
  soft: [number, number, number];
  blend: [number, number, number];
  highlight: [number, number, number];
  shadow: [number, number, number];
}

interface LayerRuntime {
  canvas: HTMLCanvasElement;
  context: CanvasRenderingContext2D;
  profile: LayerProfile;
}

interface AmbientEnergySample {
  energyTarget: number;
  lowMidTarget: number;
}

interface AmbientEnergySource {
  kind: 'audio-reactive' | 'kinetic';
  sample: (qualityConfig: AmbientSceneConfig, timestamp: number) => AmbientEnergySample;
}

interface AmbientSceneConfig {
  sampleCount: number;
  spectrumBars: number;
  shadowBlurScale: number;
  anchorCount: number;
  bloomCount: number;
  layers: LayerProfile['key'][];
  corridorLaneCount: number;
  corridorFogStrength: number;
}

const BACKGROUND_TONE: [number, number, number] = [15, 15, 16];
const AMBIENT_FPS_METER_ENABLED = import.meta.env.DEV;

const MESH_ANCHORS: MeshAnchor[] = [
  {
    x: 0.12,
    y: 0.14,
    radius: 0.38,
    swayX: 0.048,
    swayY: 0.034,
    velocity: 0.13,
    phase: 0.2,
    tone: 'accent',
    alpha: 0.26,
    energyGain: 1.16,
  },
  {
    x: 0.38,
    y: 0.23,
    radius: 0.33,
    swayX: 0.044,
    swayY: 0.03,
    velocity: 0.1,
    phase: 1.4,
    tone: 'blend',
    alpha: 0.2,
    energyGain: 0.96,
  },
  {
    x: 0.78,
    y: 0.19,
    radius: 0.35,
    swayX: 0.046,
    swayY: 0.032,
    velocity: 0.11,
    phase: 2.1,
    tone: 'soft',
    alpha: 0.22,
    energyGain: 0.9,
  },
  {
    x: 0.2,
    y: 0.72,
    radius: 0.36,
    swayX: 0.052,
    swayY: 0.04,
    velocity: 0.08,
    phase: 2.8,
    tone: 'shadow',
    alpha: 0.16,
    energyGain: 0.76,
  },
  {
    x: 0.56,
    y: 0.7,
    radius: 0.42,
    swayX: 0.056,
    swayY: 0.045,
    velocity: 0.085,
    phase: 3.3,
    tone: 'accent',
    alpha: 0.24,
    energyGain: 1.02,
  },
  {
    x: 0.86,
    y: 0.62,
    radius: 0.3,
    swayX: 0.04,
    swayY: 0.03,
    velocity: 0.09,
    phase: 4,
    tone: 'highlight',
    alpha: 0.18,
    energyGain: 0.88,
  },
];

const LAYER_PROFILES: LayerProfile[] = [
  {
    key: 'far',
    drift: 0.14,
    sway: 0.58,
    radiusScale: 1.26,
    alphaScale: 0.42,
    bloomScale: 0.26,
    energyScale: 0.58,
    toneMix: 0.5,
  },
  {
    key: 'mid',
    drift: 0.24,
    sway: 0.78,
    radiusScale: 1,
    alphaScale: 0.68,
    bloomScale: 0.54,
    energyScale: 0.8,
    toneMix: 0.64,
  },
  {
    key: 'near',
    drift: 0.38,
    sway: 1,
    radiusScale: 0.84,
    alphaScale: 0.9,
    bloomScale: 0.84,
    energyScale: 1,
    toneMix: 0.78,
  },
];

const BLOOM_POINTS: Array<{ x: number; y: number; spread: number; weight: number; tone: ToneKey; phase: number }> = [
  { x: 0.18, y: 0.24, spread: 0.19, weight: 1.08, tone: 'accent', phase: 0.1 },
  { x: 0.54, y: 0.3, spread: 0.24, weight: 1.24, tone: 'blend', phase: 1.9 },
  { x: 0.84, y: 0.25, spread: 0.18, weight: 0.96, tone: 'soft', phase: 3.2 },
];

const TIER_CONFIG: Record<AmbientQualityTier, AmbientSceneConfig> = {
  high: {
    sampleCount: 72,
    spectrumBars: 56,
    shadowBlurScale: 1,
    anchorCount: MESH_ANCHORS.length,
    bloomCount: BLOOM_POINTS.length,
    layers: ['far', 'mid', 'near'],
    corridorLaneCount: 3,
    corridorFogStrength: 1,
  },
  medium: {
    sampleCount: 48,
    spectrumBars: 40,
    shadowBlurScale: 0.72,
    anchorCount: Math.max(3, MESH_ANCHORS.length - 1),
    bloomCount: Math.max(1, BLOOM_POINTS.length - 1),
    layers: ['far', 'mid', 'near'],
    corridorLaneCount: 3,
    corridorFogStrength: 0.82,
  },
  low: {
    sampleCount: 32,
    spectrumBars: 28,
    shadowBlurScale: 0.52,
    anchorCount: Math.max(2, MESH_ANCHORS.length - 3),
    bloomCount: 1,
    layers: ['mid', 'near'],
    corridorLaneCount: 2,
    corridorFogStrength: 0.66,
  },
};

const clamp = (value: number, min: number, max: number) => {
  return Math.min(max, Math.max(min, value));
};

const mixChannel = (a: number, b: number, ratio: number) => {
  return Math.round(a * (1 - ratio) + b * ratio);
};

const mixRgb = (
  from: [number, number, number],
  to: [number, number, number],
  ratio: number,
): [number, number, number] => {
  const amount = clamp(ratio, 0, 1);
  return [
    mixChannel(from[0], to[0], amount),
    mixChannel(from[1], to[1], amount),
    mixChannel(from[2], to[2], amount),
  ];
};

const smooth = (current: number, target: number, amount: number) => {
  return current + (target - current) * amount;
};

const blendPalette = (current: DerivedPalette, target: DerivedPalette, amount: number): DerivedPalette => {
  return {
    accent: mixRgb(current.accent, target.accent, amount),
    soft: mixRgb(current.soft, target.soft, amount),
    blend: mixRgb(current.blend, target.blend, amount),
    highlight: mixRgb(current.highlight, target.highlight, amount),
    shadow: mixRgb(current.shadow, target.shadow, amount),
  };
};

const derivePalette = (
  accentRgb: [number, number, number],
  softRgb: [number, number, number],
): DerivedPalette => {
  return {
    accent: mixRgb(BACKGROUND_TONE, accentRgb, 0.92),
    soft: mixRgb(BACKGROUND_TONE, softRgb, 0.84),
    blend: mixRgb(accentRgb, softRgb, 0.5),
    highlight: mixRgb(softRgb, [255, 255, 255], 0.2),
    shadow: mixRgb(accentRgb, [28, 27, 24], 0.36),
  };
};

const getRms = (bins: Float32Array | null) => {
  if (!bins || bins.length === 0) {
    return 0;
  }

  let sumSquares = 0;

  for (let index = 0; index < bins.length; index += 1) {
    const sample = bins[index] ?? 0;
    sumSquares += sample * sample;
  }

  const rms = Math.sqrt(sumSquares / bins.length);
  return clamp(rms, 0, 1);
};

const getBandEnergy = (bars: Float32Array | null, from: number, to: number) => {
  if (!bars || bars.length === 0) {
    return 0;
  }

  const start = clamp(Math.floor(from), 0, bars.length - 1);
  const end = clamp(Math.floor(to), start + 1, bars.length);

  let total = 0;
  let count = 0;

  for (let index = start; index < end; index += 1) {
    total += bars[index] ?? 0;
    count += 1;
  }

  if (count === 0) {
    return 0;
  }

  return clamp(total / count, 0, 1);
};

const LIGHTWEIGHT_SCENE_SCALE = {
  anchorCount: 0.58,
  bloomCount: 0.5,
  shadowBlurScale: 0.72,
  corridorLaneCount: 0.66,
  corridorFogStrength: 0.74,
} as const;

const getSceneConfig = (qualityTier: AmbientQualityTier, sourceKind: AmbientEnergySource['kind']): AmbientSceneConfig => {
  const base = TIER_CONFIG[qualityTier];
  if (sourceKind === 'audio-reactive') {
    return base;
  }

  return {
    ...base,
    layers: base.layers.includes('mid') ? ['mid', 'near'] : ['near'],
    anchorCount: Math.max(2, Math.floor(base.anchorCount * LIGHTWEIGHT_SCENE_SCALE.anchorCount)),
    bloomCount: Math.max(1, Math.floor(base.bloomCount * LIGHTWEIGHT_SCENE_SCALE.bloomCount)),
    shadowBlurScale: base.shadowBlurScale * LIGHTWEIGHT_SCENE_SCALE.shadowBlurScale,
    corridorLaneCount: Math.max(1, Math.floor(base.corridorLaneCount * LIGHTWEIGHT_SCENE_SCALE.corridorLaneCount)),
    corridorFogStrength: base.corridorFogStrength * LIGHTWEIGHT_SCENE_SCALE.corridorFogStrength,
  };
};

const smoothNoise = (seed: number) => {
  return (
    Math.sin(seed * 1.17) * 0.5 +
    Math.sin(seed * 0.43 + 1.3) * 0.3 +
    Math.cos(seed * 0.21 + 2.4) * 0.2
  );
};

const createAudioReactiveEnergySource = (): AmbientEnergySource => {
  return {
    kind: 'audio-reactive',
    sample: (qualityConfig) => {
      const waveform = audioEngine.getWaveformBins(qualityConfig.sampleCount);
      const spectrum = audioEngine.getSpectrumBars(qualityConfig.spectrumBars);
      const rms = getRms(waveform);
      const lowMid = getBandEnergy(spectrum, 6, 24);

      return {
        energyTarget: clamp(rms * 0.66 + lowMid * 0.88 - 0.06, 0, 1),
        lowMidTarget: lowMid,
      };
    },
  };
};

const createKineticEnergySource = (): AmbientEnergySource => {
  return {
    kind: 'kinetic',
    sample: (_qualityConfig, timestamp) => {
      const time = timestamp * 0.001;
      const drift = Math.sin(time * 0.24 + 0.6) * 0.5 + 0.5;
      const pulse = Math.sin(time * 0.92) * 0.5 + 0.5;
      const microPulse = Math.sin(time * 1.73 + 2.4) * 0.5 + 0.5;
      const noise = smoothNoise(time * 0.7 + 0.4) * 0.5 + 0.5;
      const lowMidTarget = clamp(0.1 + drift * 0.25 + microPulse * 0.2 + noise * 0.12, 0.05, 0.72);
      const energyTarget = clamp(0.14 + pulse * 0.28 + drift * 0.18 + noise * 0.16, 0.08, 0.8);

      return {
        energyTarget,
        lowMidTarget,
      };
    },
  };
};

const drawBloom = (
  context: CanvasRenderingContext2D,
  x: number,
  y: number,
  radius: number,
  rgb: [number, number, number],
  alpha: number,
) => {
  const gradient = context.createRadialGradient(x, y, radius * 0.08, x, y, radius);
  gradient.addColorStop(0, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, ${alpha})`);
  gradient.addColorStop(1, `rgba(${rgb[0]}, ${rgb[1]}, ${rgb[2]}, 0)`);

  context.fillStyle = gradient;
  context.beginPath();
  context.arc(x, y, radius, 0, Math.PI * 2);
  context.fill();
};

const drawSignalCorridor = (
  context: CanvasRenderingContext2D,
  palette: DerivedPalette,
  width: number,
  height: number,
  maxDimension: number,
  time: number,
  energy: number,
  lowMid: number,
  profile: LayerProfile,
  reducedMotion: boolean,
  shadowBlurScale: number,
  laneCount: number,
  fogStrength: number,
) => {
  const normalizedLaneCount = Math.max(1, laneCount);
  const motionFactor = reducedMotion ? 0.52 : 1;

  const corridorFog = context.createLinearGradient(width * 0.08, height * 0.22, width * 0.92, height * 0.84);
  corridorFog.addColorStop(
    0,
    `rgba(${palette.shadow[0]}, ${palette.shadow[1]}, ${palette.shadow[2]}, ${0.035 * profile.alphaScale * fogStrength})`,
  );
  corridorFog.addColorStop(
    0.5,
    `rgba(${palette.blend[0]}, ${palette.blend[1]}, ${palette.blend[2]}, ${(0.026 + energy * 0.038) * profile.alphaScale * fogStrength})`,
  );
  corridorFog.addColorStop(
    1,
    `rgba(${palette.soft[0]}, ${palette.soft[1]}, ${palette.soft[2]}, ${0.03 * profile.alphaScale * fogStrength})`,
  );

  context.fillStyle = corridorFog;
  context.fillRect(0, 0, width, height);

  for (let lane = 0; lane < normalizedLaneCount; lane += 1) {
    const ratio = normalizedLaneCount <= 1 ? 0.5 : lane / (normalizedLaneCount - 1);
    const laneY = height * (0.26 + ratio * 0.42);
    const amplitude =
      height *
      (0.012 + ratio * 0.008) *
      motionFactor *
      (0.86 + lowMid * 0.52) *
      profile.sway;
    const wavelength = width * (0.2 + ratio * 0.14);
    const phase = time * (0.58 + ratio * 0.22) + lane * 1.4;
    const alpha = (0.03 + energy * 0.09) * profile.alphaScale * (0.9 + ratio * 0.14);

    const tone = mixRgb(palette.blend, palette.highlight, 0.26 + ratio * 0.22);
    const gradient = context.createLinearGradient(0, laneY, width, laneY - amplitude * 0.15);

    gradient.addColorStop(0, `rgba(${tone[0]}, ${tone[1]}, ${tone[2]}, 0)`);
    gradient.addColorStop(0.5, `rgba(${tone[0]}, ${tone[1]}, ${tone[2]}, ${alpha})`);
    gradient.addColorStop(1, `rgba(${tone[0]}, ${tone[1]}, ${tone[2]}, 0)`);

    context.beginPath();

    const step = Math.max(14, Math.round(width / 56));
    for (let x = 0; x <= width + step; x += step) {
      const waveA = Math.sin(x / wavelength + phase) * amplitude;
      const waveB = Math.cos(x / (wavelength * 0.64) + phase * 1.34) * amplitude * 0.42;
      const y = laneY + waveA + waveB;

      if (x === 0) {
        context.moveTo(x, y);
      } else {
        context.lineTo(x, y);
      }
    }

    context.lineWidth = Math.max(1, maxDimension * (0.0012 + ratio * 0.00085));
    context.strokeStyle = gradient;
    context.shadowBlur = maxDimension * 0.015 * profile.bloomScale * shadowBlurScale;
    context.shadowColor = `rgba(${tone[0]}, ${tone[1]}, ${tone[2]}, ${alpha * 0.44})`;
    context.stroke();
  }

  context.shadowBlur = 0;
};

const drawLayer = (
  layer: LayerRuntime,
  palette: DerivedPalette,
  timestamp: number,
  energy: number,
  lowMid: number,
  reducedMotion: boolean,
  qualityConfig: AmbientSceneConfig,
) => {
  const { canvas, context, profile } = layer;
  const width = canvas.clientWidth;
  const height = canvas.clientHeight;

  if (!width || !height) {
    return;
  }

  const maxDimension = Math.max(width, height);
  const motion = reducedMotion ? 0.22 : 1;
  const time = timestamp * 0.001 * motion;
  const drift = time * profile.drift;

  context.clearRect(0, 0, width, height);

  const layerVeil = context.createLinearGradient(0, 0, width, height);
  layerVeil.addColorStop(0, `rgba(${palette.accent[0]}, ${palette.accent[1]}, ${palette.accent[2]}, ${0.024 * profile.alphaScale})`);
  layerVeil.addColorStop(0.5, `rgba(${palette.blend[0]}, ${palette.blend[1]}, ${palette.blend[2]}, ${0.018 * profile.alphaScale})`);
  layerVeil.addColorStop(1, `rgba(${palette.soft[0]}, ${palette.soft[1]}, ${palette.soft[2]}, ${0.022 * profile.alphaScale})`);
  context.fillStyle = layerVeil;
  context.fillRect(0, 0, width, height);

  drawSignalCorridor(
    context,
    palette,
    width,
    height,
    maxDimension,
    time,
    energy,
    lowMid,
    profile,
    reducedMotion,
    qualityConfig.shadowBlurScale,
    qualityConfig.corridorLaneCount,
    qualityConfig.corridorFogStrength,
  );

  for (const anchor of MESH_ANCHORS.slice(0, qualityConfig.anchorCount)) {
    const baseTone = palette[anchor.tone];
    const tone = mixRgb(BACKGROUND_TONE, baseTone, profile.toneMix);

    const x =
      width * anchor.x +
      Math.sin(drift * anchor.velocity + anchor.phase) * width * anchor.swayX * profile.sway +
      Math.cos(drift * anchor.velocity * 0.6 + anchor.phase * 1.18) * width * anchor.swayX * 0.34 * profile.sway;

    const y =
      height * anchor.y +
      Math.cos(drift * anchor.velocity * 0.75 + anchor.phase * 0.92) * height * anchor.swayY * profile.sway +
      Math.sin(drift * anchor.velocity * 0.44 + anchor.phase * 1.36) * height * anchor.swayY * 0.26 * profile.sway;

    const radius =
      maxDimension *
      anchor.radius *
      profile.radiusScale *
      (0.72 + energy * anchor.energyGain * profile.energyScale * 0.36);

    const alpha = anchor.alpha * profile.alphaScale * (0.68 + energy * 0.46 * anchor.energyGain);
    drawBloom(context, x, y, radius, tone, alpha);
  }

  for (const bloom of BLOOM_POINTS.slice(0, qualityConfig.bloomCount)) {
    const baseTone = palette[bloom.tone];
    const pulse = 0.86 + Math.sin(time * (0.54 + bloom.weight * 0.08) + bloom.phase) * (reducedMotion ? 0.04 : 0.14);
    const bloomEnergy = clamp(energy * 0.9 + lowMid * 0.8, 0, 1);
    const radius =
      maxDimension *
      bloom.spread *
      profile.radiusScale *
      (0.9 + bloomEnergy * 0.48 * bloom.weight) *
      pulse;
    const alpha =
      (0.05 + bloomEnergy * 0.24 * bloom.weight) *
      profile.bloomScale *
      (0.86 + lowMid * 0.32);

    drawBloom(context, width * bloom.x, height * bloom.y, radius, baseTone, alpha);
  }
};

export const PageAudioAmbient = ({
  isPlaying,
  accentRgb,
  softRgb,
  className,
}: PageAudioAmbientProps) => {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const farCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const midCanvasRef = useRef<HTMLCanvasElement | null>(null);
  const nearCanvasRef = useRef<HTMLCanvasElement | null>(null);

  const isPlayingRef = useRef(isPlaying);
  const targetPaletteRef = useRef<DerivedPalette>(
    derivePalette(accentRgb, softRgb ?? mixRgb(accentRgb, [255, 255, 255], 0.32)),
  );
  const renderPaletteRef = useRef<DerivedPalette>(
    derivePalette(accentRgb, softRgb ?? mixRgb(accentRgb, [255, 255, 255], 0.32)),
  );
  const reducedMotionRef = useRef(false);
  const pageVisibilityRef = useRef<DocumentVisibilityState>('visible');
  const qualityTierRef = useRef<AmbientQualityTier>('high');
  const energyRef = useRef(0);
  const lowMidRef = useRef(0);
  const audioReactiveSourceRef = useRef<AmbientEnergySource>(createAudioReactiveEnergySource());
  const kineticSourceRef = useRef<AmbientEnergySource>(createKineticEnergySource());
  const cssSnapshotRef = useRef({ energy: -1, lowMid: -1, updatedAt: 0 });
  const reportFrame = useAmbientFpsInstrumentation(AMBIENT_FPS_METER_ENABLED);
  const updateQualityTier = () => {
    qualityTierRef.current = resolveAmbientQualityTier({
      reducedMotion: reducedMotionRef.current,
      visibilityState: pageVisibilityRef.current,
      hardwareConcurrency: navigator.hardwareConcurrency || 1,
      viewportWidth: window.innerWidth,
      viewportHeight: window.innerHeight,
    });
  };

  const resolvedSoftRgb = useMemo(() => {
    return softRgb ?? mixRgb(accentRgb, [255, 255, 255], 0.32);
  }, [accentRgb, softRgb]);

  useEffect(() => {
    isPlayingRef.current = isPlaying;
  }, [isPlaying]);

  useEffect(() => {
    targetPaletteRef.current = derivePalette(accentRgb, resolvedSoftRgb);
  }, [accentRgb, resolvedSoftRgb]);

  useEffect(() => {
    if (typeof window === 'undefined') {
      return;
    }

    const mediaQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const updateMotion = () => {
      reducedMotionRef.current = mediaQuery.matches;
      updateQualityTier();
    };

    updateMotion();
    mediaQuery.addEventListener('change', updateMotion);

    return () => {
      mediaQuery.removeEventListener('change', updateMotion);
    };
  }, [reportFrame]);

  useEffect(() => {
    const updateRuntimeSignals = () => {
      pageVisibilityRef.current = document.visibilityState;
      updateQualityTier();
    };

    updateRuntimeSignals();
    document.addEventListener('visibilitychange', updateRuntimeSignals);
    window.addEventListener('resize', updateRuntimeSignals);

    return () => {
      document.removeEventListener('visibilitychange', updateRuntimeSignals);
      window.removeEventListener('resize', updateRuntimeSignals);
    };
  }, [reportFrame]);

  useEffect(() => {
    const layerCanvases = [
      { canvas: farCanvasRef.current, profile: LAYER_PROFILES[0] },
      { canvas: midCanvasRef.current, profile: LAYER_PROFILES[1] },
      { canvas: nearCanvasRef.current, profile: LAYER_PROFILES[2] },
    ];

    const layers: LayerRuntime[] = [];
    for (const layer of layerCanvases) {
      if (!layer.canvas) {
        continue;
      }

      const context = layer.canvas.getContext('2d', { alpha: true, desynchronized: true });
      if (!context) {
        continue;
      }

      layers.push({ canvas: layer.canvas, context, profile: layer.profile });
    }

    if (layers.length === 0) {
      return;
    }

    let rafId = 0;
    let lastFrameTimestamp = 0;

    const resize = () => {
      const reducedMotion = reducedMotionRef.current;
      const rawDpr = window.devicePixelRatio || 1;
      const dpr = Math.min(rawDpr, reducedMotion ? 1 : ambientPerformanceConfig.maxDpr);

      for (const layer of layers) {
        const bounds = layer.canvas.getBoundingClientRect();
        const width = Math.max(1, Math.round(bounds.width * dpr));
        const height = Math.max(1, Math.round(bounds.height * dpr));

        if (layer.canvas.width !== width || layer.canvas.height !== height) {
          layer.canvas.width = width;
          layer.canvas.height = height;
        }

        layer.context.setTransform(dpr, 0, 0, dpr, 0, 0);
      }
    };

    const observer = typeof ResizeObserver !== 'undefined' ? new ResizeObserver(resize) : null;
    for (const layer of layers) {
      observer?.observe(layer.canvas);
    }
    resize();

    const draw = (timestamp: number) => {
      reportFrame(timestamp);

      const reducedMotion = reducedMotionRef.current;
      const visibilityState = pageVisibilityRef.current;
      const isVisible = visibilityState === 'visible';
      const isActive = isPlayingRef.current;
      const qualityTier = qualityTierRef.current;
      // Rule: without an active AudioContext we must not call audioEngine.getWaveformBins/getSpectrumBars.
      const hasActiveAudioContext = isActive && audioEngine.hasActiveAudioContext();
      const energySource = hasActiveAudioContext ? audioReactiveSourceRef.current : kineticSourceRef.current;
      const qualityConfig = getSceneConfig(qualityTier, energySource.kind);

      const activeFps = reducedMotion
        ? ambientPerformanceConfig.lowPowerFps
        : qualityTier === 'low'
          ? ambientPerformanceConfig.lowPowerFps
          : ambientPerformanceConfig.activeFps;
      const idleFps =
        qualityTier === 'low'
          ? ambientPerformanceConfig.lowPowerFps
          : ambientPerformanceConfig.idleFps;
      const targetFps = isVisible
        ? isActive
          ? activeFps
          : idleFps
        : ambientPerformanceConfig.hiddenFps;
      const frameBudget = 1000 / targetFps;

      if (timestamp - lastFrameTimestamp < frameBudget) {
        rafId = window.requestAnimationFrame(draw);
        return;
      }
      lastFrameTimestamp = timestamp;

      const { energyTarget, lowMidTarget } = energySource.sample(qualityConfig, timestamp);
      const energySmoothing = energySource.kind === 'audio-reactive' ? 0.16 : 0.08;
      const lowMidSmoothing = energySource.kind === 'audio-reactive' ? 0.2 : 0.1;

      energyRef.current = smooth(energyRef.current, energyTarget, energySmoothing);
      lowMidRef.current = smooth(lowMidRef.current, lowMidTarget, lowMidSmoothing);

      const energy = clamp(energyRef.current, 0, 1);
      const lowMid = clamp(lowMidRef.current, 0, 1);

      const root = rootRef.current;
      const elapsedSinceCss = timestamp - cssSnapshotRef.current.updatedAt;
      const energyDelta = Math.abs(energy - cssSnapshotRef.current.energy);
      const lowMidDelta = Math.abs(lowMid - cssSnapshotRef.current.lowMid);
      const shouldUpdateCss =
        elapsedSinceCss >= ambientPerformanceConfig.cssUpdateIntervalMs &&
        (energyDelta > ambientPerformanceConfig.cssDeltaThreshold ||
          lowMidDelta > ambientPerformanceConfig.cssDeltaThreshold);

      if (root && shouldUpdateCss) {
        root.style.setProperty('--ambient-energy', energy.toFixed(3));
        root.style.setProperty('--ambient-bloom', (0.14 + energy * 0.4).toFixed(3));
        root.style.setProperty('--ambient-corridor', (0.36 + energy * 0.16).toFixed(3));
        root.style.setProperty('--ambient-vignette', (0.54 + (1 - energy) * 0.16).toFixed(3));
        root.style.setProperty('--ambient-pulse', (0.16 + lowMid * 0.42 + energy * 0.24).toFixed(3));
        cssSnapshotRef.current = { energy, lowMid, updatedAt: timestamp };
      }

      const paletteLerp = reducedMotion ? 0.09 : 0.06;
      const palette = blendPalette(renderPaletteRef.current, targetPaletteRef.current, paletteLerp);
      renderPaletteRef.current = palette;

      for (const layer of layers) {
        layer.canvas.style.opacity = qualityConfig.layers.includes(layer.profile.key) ? '1' : '0';
      }

      for (const layer of layers) {
        if (!qualityConfig.layers.includes(layer.profile.key)) {
          layer.context.clearRect(0, 0, layer.canvas.clientWidth, layer.canvas.clientHeight);
          continue;
        }

        drawLayer(layer, palette, timestamp, energy, lowMid, reducedMotion, qualityConfig);
      }

      rafId = window.requestAnimationFrame(draw);
    };

    rafId = window.requestAnimationFrame(draw);

    return () => {
      observer?.disconnect();
      window.cancelAnimationFrame(rafId);
    };
  }, [reportFrame]);

  return (
    <div ref={rootRef} className={cn('page-audio-ambient', className)} aria-hidden='true'>
      <canvas ref={farCanvasRef} className='page-audio-ambient__layer page-audio-ambient__layer--far' />
      <canvas ref={midCanvasRef} className='page-audio-ambient__layer page-audio-ambient__layer--mid' />
      <canvas ref={nearCanvasRef} className='page-audio-ambient__layer page-audio-ambient__layer--near' />
      <div className='page-audio-ambient__post page-audio-ambient__post--scan' />
      <div className='page-audio-ambient__post page-audio-ambient__post--phosphor' />
      <div className='page-audio-ambient__post page-audio-ambient__post--chroma' />
    </div>
  );
};
