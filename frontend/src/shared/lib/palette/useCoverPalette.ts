import { useCallback, useEffect, useState, type CSSProperties } from 'react';

type RgbTuple = [number, number, number];
type LabTuple = [number, number, number];

interface DerivedPaletteTones {
  accentRgb: RgbTuple;
  softRgb: RgbTuple;
  accentStrongRgb: RgbTuple;
  glowRgb: RgbTuple;
  surfaceTintRgb: RgbTuple;
  borderTintRgb: RgbTuple;
  interactiveRgb: RgbTuple;
  interactiveHoverRgb: RgbTuple;
  interactiveActiveRgb: RgbTuple;
  focusRgb: RgbTuple;
}

interface ColorBinStats {
  count: number;
  sumRed: number;
  sumGreen: number;
  sumBlue: number;
  sumSaturation: number;
  sumLightness: number;
  sumSaliency: number;
  sumAlpha: number;
}

interface AccentCandidate {
  rgb: RgbTuple;
  population: number;
  score: number;
}

export interface CoverPalette {
  accentRgb: RgbTuple;
  softRgb: RgbTuple;
  glowRgb: RgbTuple;
  surfaceTintRgb: RgbTuple;
  borderTintRgb: RgbTuple;
  appStyleVars: CSSProperties;
  pageStyleVars: CSSProperties;
  styleVars: CSSProperties;
}

const DEFAULT_ACCENT: RgbTuple = [199, 163, 106];
const DEFAULT_SOFT: RgbTuple = [231, 210, 174];
const BASE_BORDER: RgbTuple = [58, 61, 69];
const BASE_SURFACE: RgbTuple = [24, 25, 29];

const MAX_CANVAS_SIZE = 64;
const ALPHA_THRESHOLD = 150;
const BIN_SHIFT = 4;
const MIN_BIN_POPULATION_RATIO = 0.002;

const paletteCache = new Map<string, CoverPalette>();
const palettePendingCache = new Map<string, Promise<CoverPalette>>();

const clamp = (value: number, min: number, max: number) => {
  return Math.min(max, Math.max(min, value));
};

const blendRgb = (
  source: RgbTuple,
  target: RgbTuple,
  ratio: number,
): RgbTuple => {
  const t = clamp(ratio, 0, 1);

  return [
    Math.round(source[0] * (1 - t) + target[0] * t),
    Math.round(source[1] * (1 - t) + target[1] * t),
    Math.round(source[2] * (1 - t) + target[2] * t),
  ];
};

const rgbEqual = (a: RgbTuple, b: RgbTuple) => a[0] === b[0] && a[1] === b[1] && a[2] === b[2];

const toRgbValue = (rgb: RgbTuple) => {
  return `${rgb[0]} ${rgb[1]} ${rgb[2]}`;
};

const rgbToHsl = (red: number, green: number, blue: number) => {
  const r = red / 255;
  const g = green / 255;
  const b = blue / 255;

  const max = Math.max(r, g, b);
  const min = Math.min(r, g, b);
  const delta = max - min;

  let hue = 0;
  if (delta !== 0) {
    if (max === r) {
      hue = ((g - b) / delta) % 6;
    } else if (max === g) {
      hue = (b - r) / delta + 2;
    } else {
      hue = (r - g) / delta + 4;
    }
  }

  hue = Math.round(hue * 60);
  if (hue < 0) {
    hue += 360;
  }

  const lightness = (max + min) / 2;
  const saturation = delta === 0 ? 0 : delta / (1 - Math.abs(2 * lightness - 1));

  return { hue, saturation, lightness };
};

const hslToRgb = (hue: number, saturation: number, lightness: number): RgbTuple => {
  const chroma = (1 - Math.abs(2 * lightness - 1)) * saturation;
  const huePrime = (hue % 360) / 60;
  const x = chroma * (1 - Math.abs((huePrime % 2) - 1));

  let r = 0;
  let g = 0;
  let b = 0;

  if (huePrime >= 0 && huePrime < 1) {
    r = chroma;
    g = x;
  } else if (huePrime < 2) {
    r = x;
    g = chroma;
  } else if (huePrime < 3) {
    g = chroma;
    b = x;
  } else if (huePrime < 4) {
    g = x;
    b = chroma;
  } else if (huePrime < 5) {
    r = x;
    b = chroma;
  } else {
    r = chroma;
    b = x;
  }

  const match = lightness - chroma / 2;

  return [
    Math.round((r + match) * 255),
    Math.round((g + match) * 255),
    Math.round((b + match) * 255),
  ];
};

const srgbToLinear = (channel: number) => {
  const value = channel / 255;
  if (value <= 0.04045) {
    return value / 12.92;
  }

  return Math.pow((value + 0.055) / 1.055, 2.4);
};

const rgbToLab = (red: number, green: number, blue: number): LabTuple => {
  const r = srgbToLinear(red);
  const g = srgbToLinear(green);
  const b = srgbToLinear(blue);

  const x = r * 0.4124564 + g * 0.3575761 + b * 0.1804375;
  const y = r * 0.2126729 + g * 0.7151522 + b * 0.072175;
  const z = r * 0.0193339 + g * 0.119192 + b * 0.9503041;

  const xNorm = x / 0.95047;
  const yNorm = y / 1;
  const zNorm = z / 1.08883;

  const f = (value: number) => {
    if (value > 0.008856) {
      return Math.cbrt(value);
    }

    return 7.787 * value + 16 / 116;
  };

  const fx = f(xNorm);
  const fy = f(yNorm);
  const fz = f(zNorm);

  return [
    116 * fy - 16,
    500 * (fx - fy),
    200 * (fy - fz),
  ];
};

const deltaE76 = (from: LabTuple, to: LabTuple) => {
  const l = from[0] - to[0];
  const a = from[1] - to[1];
  const b = from[2] - to[2];

  return Math.sqrt(l * l + a * a + b * b);
};

const quantizeBinKey = (red: number, green: number, blue: number) => {
  return ((red >> BIN_SHIFT) << 8) | ((green >> BIN_SHIFT) << 4) | (blue >> BIN_SHIFT);
};

const normalizeAccent = (red: number, green: number, blue: number) => {
  const { hue, saturation, lightness } = rgbToHsl(red, green, blue);

  const tunedSaturation = clamp(saturation * 0.9 + 0.06, 0.26, 0.74);
  const tunedLightness = clamp(lightness * 0.78 + 0.1, 0.34, 0.6);

  return hslToRgb(hue, tunedSaturation, tunedLightness);
};

const deriveToneSet = (accentRgb: RgbTuple, softRgb: RgbTuple): DerivedPaletteTones => {
  const accentStrongRgb = blendRgb(softRgb, [255, 255, 255], 0.16);
  const glowRgb = blendRgb(accentRgb, softRgb, 0.3);
  const borderTintRgb = blendRgb(accentRgb, BASE_BORDER, 0.56);
  const surfaceTintRgb = blendRgb(accentRgb, BASE_SURFACE, 0.72);
  const interactiveRgb = blendRgb(accentRgb, BASE_SURFACE, 0.62);
  const interactiveHoverRgb = blendRgb(softRgb, BASE_SURFACE, 0.5);
  const interactiveActiveRgb = blendRgb(accentStrongRgb, BASE_SURFACE, 0.42);
  const focusRgb = blendRgb(accentStrongRgb, [255, 255, 255], 0.2);

  return {
    accentRgb,
    softRgb,
    accentStrongRgb,
    glowRgb,
    surfaceTintRgb,
    borderTintRgb,
    interactiveRgb,
    interactiveHoverRgb,
    interactiveActiveRgb,
    focusRgb,
  };
};

const buildAppStyleVars = (tones: DerivedPaletteTones) => {
  return {
    '--app-accent-rgb': toRgbValue(tones.accentRgb),
    '--app-accent-soft-rgb': toRgbValue(tones.softRgb),
    '--app-accent-strong-rgb': toRgbValue(tones.accentStrongRgb),
    '--app-glow-rgb': toRgbValue(tones.glowRgb),
    '--app-surface-tint-rgb': toRgbValue(tones.surfaceTintRgb),
    '--app-border-tint-rgb': toRgbValue(tones.borderTintRgb),
    '--app-interactive-rgb': toRgbValue(tones.interactiveRgb),
    '--app-interactive-hover-rgb': toRgbValue(tones.interactiveHoverRgb),
    '--app-interactive-active-rgb': toRgbValue(tones.interactiveActiveRgb),
    '--app-focus-rgb': toRgbValue(tones.focusRgb),
  } as CSSProperties;
};

const buildPageStyleVars = (tones: DerivedPaletteTones) => {
  return {
    '--page-accent-rgb': toRgbValue(tones.accentRgb),
    '--page-accent-soft-rgb': toRgbValue(tones.softRgb),
    '--page-accent-strong-rgb': toRgbValue(tones.accentStrongRgb),
    '--page-glow-rgb': toRgbValue(tones.glowRgb),
    '--page-surface-tint-rgb': toRgbValue(tones.surfaceTintRgb),
    '--page-border-tint-rgb': toRgbValue(tones.borderTintRgb),
    '--page-interactive-rgb': toRgbValue(tones.interactiveRgb),
    '--page-interactive-hover-rgb': toRgbValue(tones.interactiveHoverRgb),
    '--page-interactive-active-rgb': toRgbValue(tones.interactiveActiveRgb),
    '--page-focus-rgb': toRgbValue(tones.focusRgb),

    '--dynamic-rgb': toRgbValue(tones.accentRgb),
    '--dynamic-soft-rgb': toRgbValue(tones.softRgb),
    '--dynamic-strong-rgb': toRgbValue(tones.accentStrongRgb),
    '--dynamic-glow-rgb': toRgbValue(tones.glowRgb),
    '--dynamic-surface-rgb': toRgbValue(tones.surfaceTintRgb),
    '--dynamic-border-rgb': toRgbValue(tones.borderTintRgb),
    '--dynamic-interactive-rgb': toRgbValue(tones.interactiveRgb),
    '--dynamic-interactive-hover-rgb': toRgbValue(tones.interactiveHoverRgb),
    '--dynamic-interactive-active-rgb': toRgbValue(tones.interactiveActiveRgb),
    '--dynamic-focus-rgb': toRgbValue(tones.focusRgb),

    '--track-accent-rgb': toRgbValue(tones.accentRgb),
    '--track-accent-soft-rgb': toRgbValue(tones.softRgb),
    '--track-accent-strong-rgb': toRgbValue(tones.accentStrongRgb),
    '--track-border-rgb': toRgbValue(tones.borderTintRgb),
    '--track-glow-rgb': toRgbValue(tones.glowRgb),
    '--track-surface-rgb': toRgbValue(tones.surfaceTintRgb),
    '--track-interactive-rgb': toRgbValue(tones.interactiveRgb),
    '--track-interactive-hover-rgb': toRgbValue(tones.interactiveHoverRgb),
    '--track-interactive-active-rgb': toRgbValue(tones.interactiveActiveRgb),
    '--track-focus-rgb': toRgbValue(tones.focusRgb),
  } as CSSProperties;
};

const buildPalette = (accentRgb: RgbTuple, softRgb: RgbTuple): CoverPalette => {
  const tones = deriveToneSet(accentRgb, softRgb);
  const appStyleVars = buildAppStyleVars(tones);
  const pageStyleVars = buildPageStyleVars(tones);

  return {
    accentRgb: tones.accentRgb,
    softRgb: tones.softRgb,
    glowRgb: tones.glowRgb,
    surfaceTintRgb: tones.surfaceTintRgb,
    borderTintRgb: tones.borderTintRgb,
    appStyleVars,
    pageStyleVars,
    styleVars: pageStyleVars,
  };
};

const defaultPalette = buildPalette(DEFAULT_ACCENT, DEFAULT_SOFT);

const extractPaletteFromCover = async (coverUrl: string): Promise<CoverPalette> => {
  if (paletteCache.has(coverUrl)) {
    return paletteCache.get(coverUrl)!;
  }

  if (palettePendingCache.has(coverUrl)) {
    return palettePendingCache.get(coverUrl)!;
  }

  const extraction = (async () => {
  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.decoding = 'async';
  image.src = coverUrl;

  await image.decode();

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });

  if (!context) {
    paletteCache.set(coverUrl, defaultPalette);
    return defaultPalette;
  }

  canvas.width = MAX_CANVAS_SIZE;
  canvas.height = MAX_CANVAS_SIZE;
  context.drawImage(image, 0, 0, MAX_CANVAS_SIZE, MAX_CANVAS_SIZE);

  const imageData = context.getImageData(0, 0, MAX_CANVAS_SIZE, MAX_CANVAS_SIZE).data;

  let validPixelCount = 0;
  let sumLabL = 0;
  let sumLabA = 0;
  let sumLabB = 0;

  let weightedRed = 0;
  let weightedGreen = 0;
  let weightedBlue = 0;
  let fallbackWeightSum = 0;

  for (let index = 0; index < imageData.length; index += 4) {
    const red = imageData[index] ?? 0;
    const green = imageData[index + 1] ?? 0;
    const blue = imageData[index + 2] ?? 0;
    const alpha = imageData[index + 3] ?? 0;

    if (alpha < ALPHA_THRESHOLD) {
      continue;
    }

    const lab = rgbToLab(red, green, blue);
    sumLabL += lab[0];
    sumLabA += lab[1];
    sumLabB += lab[2];
    validPixelCount += 1;

    const { saturation, lightness } = rgbToHsl(red, green, blue);
    const alphaNorm = alpha / 255;
    const midLightnessFactor = clamp(1 - Math.abs(lightness - 0.5) * 1.45, 0.06, 1);
    const weight = alphaNorm * (0.3 + Math.pow(saturation, 1.15) * 0.7) * midLightnessFactor;

    weightedRed += red * weight;
    weightedGreen += green * weight;
    weightedBlue += blue * weight;
    fallbackWeightSum += weight;
  }

  if (validPixelCount <= 0 || fallbackWeightSum <= 0) {
    paletteCache.set(coverUrl, defaultPalette);
    return defaultPalette;
  }

  const meanLab: LabTuple = [
    sumLabL / validPixelCount,
    sumLabA / validPixelCount,
    sumLabB / validPixelCount,
  ];

  const fallbackAverageRgb: RgbTuple = [
    Math.round(weightedRed / fallbackWeightSum),
    Math.round(weightedGreen / fallbackWeightSum),
    Math.round(weightedBlue / fallbackWeightSum),
  ];

  const bins = new Map<number, ColorBinStats>();
  let maxSaliency = 0;

  for (let index = 0; index < imageData.length; index += 4) {
    const red = imageData[index] ?? 0;
    const green = imageData[index + 1] ?? 0;
    const blue = imageData[index + 2] ?? 0;
    const alpha = imageData[index + 3] ?? 0;

    if (alpha < ALPHA_THRESHOLD) {
      continue;
    }

    const { saturation, lightness } = rgbToHsl(red, green, blue);
    const lab = rgbToLab(red, green, blue);
    const saliency = deltaE76(lab, meanLab);

    maxSaliency = Math.max(maxSaliency, saliency);

    const key = quantizeBinKey(red, green, blue);
    const existing = bins.get(key);

    if (existing) {
      existing.count += 1;
      existing.sumRed += red;
      existing.sumGreen += green;
      existing.sumBlue += blue;
      existing.sumSaturation += saturation;
      existing.sumLightness += lightness;
      existing.sumSaliency += saliency;
      existing.sumAlpha += alpha / 255;
    } else {
      bins.set(key, {
        count: 1,
        sumRed: red,
        sumGreen: green,
        sumBlue: blue,
        sumSaturation: saturation,
        sumLightness: lightness,
        sumSaliency: saliency,
        sumAlpha: alpha / 255,
      });
    }
  }

  if (bins.size === 0) {
    paletteCache.set(coverUrl, defaultPalette);
    return defaultPalette;
  }

  const saliencyRange = Math.max(maxSaliency, 1);
  const candidates: AccentCandidate[] = [];

  bins.forEach((bin) => {
    const population = bin.count / validPixelCount;
    const averageRed = Math.round(bin.sumRed / bin.count);
    const averageGreen = Math.round(bin.sumGreen / bin.count);
    const averageBlue = Math.round(bin.sumBlue / bin.count);

    const averageSaturation = bin.sumSaturation / bin.count;
    const averageLightness = bin.sumLightness / bin.count;
    const averageSaliency = bin.sumSaliency / bin.count;
    const averageAlpha = clamp(bin.sumAlpha / bin.count, 0, 1);

    const saliencyScore = Math.pow(clamp(averageSaliency / saliencyRange, 0, 1), 1.14);
    const saturationScore = Math.pow(clamp((averageSaturation - 0.06) / 0.94, 0, 1), 1.22);
    const populationScore = Math.pow(clamp(population / 0.1, 0, 1), 0.34);
    const lightnessScore = clamp(1 - Math.abs(averageLightness - 0.52) * 1.65, 0.05, 1);

    const neutralPenalty = averageSaturation < 0.08 ? 0.35 : 1;
    const extremePenalty = averageLightness < 0.07 || averageLightness > 0.93 ? 0.36 : 1;

    let score =
      (0.18 + populationScore * 0.54) *
      (0.22 + saturationScore * 0.78) *
      (0.18 + saliencyScore * 0.82) *
      lightnessScore *
      neutralPenalty *
      extremePenalty *
      averageAlpha;

    if (averageSaturation > 0.58 && saliencyScore > 0.42) {
      score *= 1.18;
    }

    if (population < MIN_BIN_POPULATION_RATIO) {
      score *= 0.58;
    }

    candidates.push({
      rgb: [averageRed, averageGreen, averageBlue],
      population,
      score,
    });
  });

  const candidatePool = candidates
    .filter((candidate) => Number.isFinite(candidate.score) && candidate.score > 0)
    .sort((left, right) => right.score - left.score);

  const preferredPool = candidatePool.filter(
    (candidate) => candidate.population >= MIN_BIN_POPULATION_RATIO,
  );

  const selected = (preferredPool[0] ?? candidatePool[0]);
  const selectedColor = selected?.rgb ?? fallbackAverageRgb;

  const blendToAverageRatio = clamp(0.22 - (selected?.population ?? 0) * 0.9, 0.05, 0.22);
  const stabilizedAccentSource = blendRgb(selectedColor, fallbackAverageRgb, blendToAverageRatio);

  const accentRgb = normalizeAccent(
    stabilizedAccentSource[0],
    stabilizedAccentSource[1],
    stabilizedAccentSource[2],
  );

  const { hue, saturation, lightness } = rgbToHsl(accentRgb[0], accentRgb[1], accentRgb[2]);

  const softRgb = hslToRgb(
    hue,
    clamp(saturation * 0.62, 0.18, 0.52),
    clamp(lightness + 0.14, 0.45, 0.74),
  );

  const palette = buildPalette(accentRgb, softRgb);
  paletteCache.set(coverUrl, palette);
  return palette;
  })();

  palettePendingCache.set(coverUrl, extraction);

  try {
    const resolved = await extraction;
    return resolved;
  } finally {
    palettePendingCache.delete(coverUrl);
  }
};

export const useCoverPalette = (coverUrl?: string) => {
  const normalized = coverUrl?.trim() ?? '';
  const [palette, setPalette] = useState<CoverPalette>(defaultPalette);

  const commitPalette = useCallback((nextPalette: CoverPalette) => {
    setPalette((current) => {
      if (
        rgbEqual(current.accentRgb, nextPalette.accentRgb) &&
        rgbEqual(current.softRgb, nextPalette.softRgb)
      ) {
        return current;
      }

      return nextPalette;
    });
  }, []);

  useEffect(() => {
    let isCancelled = false;

    if (!normalized) {
      return () => {
        isCancelled = true;
      };
    }

    const run = async () => {
      try {
        const resolved = await extractPaletteFromCover(normalized);

        if (!isCancelled) {
          commitPalette(resolved);
        }
      } catch {
        if (!isCancelled) {
          commitPalette(defaultPalette);
        }
      }
    };

    run();

    return () => {
      isCancelled = true;
    };
  }, [commitPalette, normalized]);

  return normalized ? palette : defaultPalette;
};

