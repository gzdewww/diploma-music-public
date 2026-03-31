import { useEffect, useMemo, useState, type CSSProperties } from 'react';

export interface CoverPalette {
  accentRgb: [number, number, number];
  softRgb: [number, number, number];
  styleVars: CSSProperties;
}

const DEFAULT_ACCENT: [number, number, number] = [199, 163, 106];
const DEFAULT_SOFT: [number, number, number] = [231, 210, 174];
const BASE_BORDER: [number, number, number] = [58, 61, 69];
const BASE_SURFACE: [number, number, number] = [24, 25, 29];

const paletteCache = new Map<string, CoverPalette>();

const clamp = (value: number, min: number, max: number) => {
  return Math.min(max, Math.max(min, value));
};

const blendRgb = (
  source: [number, number, number],
  target: [number, number, number],
  ratio: number,
): [number, number, number] => {
  const t = clamp(ratio, 0, 1);

  return [
    Math.round(source[0] * (1 - t) + target[0] * t),
    Math.round(source[1] * (1 - t) + target[1] * t),
    Math.round(source[2] * (1 - t) + target[2] * t),
  ];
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

const hslToRgb = (hue: number, saturation: number, lightness: number): [number, number, number] => {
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

const normalizeAccent = (red: number, green: number, blue: number) => {
  const { hue, saturation, lightness } = rgbToHsl(red, green, blue);

  const tunedSaturation = clamp(saturation * 0.86, 0.28, 0.62);
  const tunedLightness = clamp(lightness * 0.78 + 0.11, 0.35, 0.58);

  return hslToRgb(hue, tunedSaturation, tunedLightness);
};

const buildStyleVars = (accentRgb: [number, number, number], softRgb: [number, number, number]) => {
  const accentStrong = blendRgb(softRgb, [255, 255, 255], 0.16);
  const borderRgb = blendRgb(accentRgb, BASE_BORDER, 0.56);
  const glowRgb = blendRgb(accentRgb, softRgb, 0.3);
  const surfaceRgb = blendRgb(accentRgb, BASE_SURFACE, 0.72);
  const interactiveRgb = blendRgb(accentRgb, BASE_SURFACE, 0.62);
  const interactiveHoverRgb = blendRgb(softRgb, BASE_SURFACE, 0.5);
  const interactiveActiveRgb = blendRgb(accentStrong, BASE_SURFACE, 0.42);
  const focusRgb = blendRgb(accentStrong, [255, 255, 255], 0.2);

  return {
    '--dynamic-rgb': `${accentRgb[0]} ${accentRgb[1]} ${accentRgb[2]}`,
    '--dynamic-soft-rgb': `${softRgb[0]} ${softRgb[1]} ${softRgb[2]}`,
    '--track-accent-rgb': `${accentRgb[0]} ${accentRgb[1]} ${accentRgb[2]}`,
    '--track-accent-soft-rgb': `${softRgb[0]} ${softRgb[1]} ${softRgb[2]}`,
    '--track-accent-strong-rgb': `${accentStrong[0]} ${accentStrong[1]} ${accentStrong[2]}`,
    '--track-border-rgb': `${borderRgb[0]} ${borderRgb[1]} ${borderRgb[2]}`,
    '--track-glow-rgb': `${glowRgb[0]} ${glowRgb[1]} ${glowRgb[2]}`,
    '--track-surface-rgb': `${surfaceRgb[0]} ${surfaceRgb[1]} ${surfaceRgb[2]}`,
    '--track-interactive-rgb': `${interactiveRgb[0]} ${interactiveRgb[1]} ${interactiveRgb[2]}`,
    '--track-interactive-hover-rgb': `${interactiveHoverRgb[0]} ${interactiveHoverRgb[1]} ${interactiveHoverRgb[2]}`,
    '--track-interactive-active-rgb': `${interactiveActiveRgb[0]} ${interactiveActiveRgb[1]} ${interactiveActiveRgb[2]}`,
    '--track-focus-rgb': `${focusRgb[0]} ${focusRgb[1]} ${focusRgb[2]}`,
  } as CSSProperties;
};

const buildDefaultPalette = (): CoverPalette => {
  return {
    accentRgb: DEFAULT_ACCENT,
    softRgb: DEFAULT_SOFT,
    styleVars: buildStyleVars(DEFAULT_ACCENT, DEFAULT_SOFT),
  };
};

const extractPaletteFromCover = async (coverUrl: string): Promise<CoverPalette> => {
  if (paletteCache.has(coverUrl)) {
    return paletteCache.get(coverUrl)!;
  }

  const image = new Image();
  image.crossOrigin = 'anonymous';
  image.decoding = 'async';
  image.src = coverUrl;

  await image.decode();

  const canvas = document.createElement('canvas');
  const context = canvas.getContext('2d', { willReadFrequently: true });

  if (!context) {
    const fallback = buildDefaultPalette();
    paletteCache.set(coverUrl, fallback);
    return fallback;
  }

  const size = 52;
  canvas.width = size;
  canvas.height = size;
  context.drawImage(image, 0, 0, size, size);

  const imageData = context.getImageData(0, 0, size, size).data;

  let weightedRed = 0;
  let weightedGreen = 0;
  let weightedBlue = 0;
  let weightSum = 0;

  let vibrantScore = 0;
  let vibrantColor: [number, number, number] = DEFAULT_ACCENT;

  for (let index = 0; index < imageData.length; index += 12) {
    const red = imageData[index] ?? 0;
    const green = imageData[index + 1] ?? 0;
    const blue = imageData[index + 2] ?? 0;
    const alpha = imageData[index + 3] ?? 0;

    if (alpha < 160) {
      continue;
    }

    const { saturation, lightness } = rgbToHsl(red, green, blue);
    const alphaNorm = alpha / 255;
    const midLightnessFactor = 1 - Math.abs(lightness - 0.5) * 1.45;
    const weight = alphaNorm * (0.35 + saturation * 0.92) * clamp(midLightnessFactor, 0.1, 1);

    weightedRed += red * weight;
    weightedGreen += green * weight;
    weightedBlue += blue * weight;
    weightSum += weight;

    const candidateScore = saturation * alphaNorm * clamp(1 - Math.abs(lightness - 0.52), 0.05, 1);
    if (candidateScore > vibrantScore) {
      vibrantScore = candidateScore;
      vibrantColor = [red, green, blue];
    }
  }

  if (weightSum <= 0) {
    const fallback = buildDefaultPalette();
    paletteCache.set(coverUrl, fallback);
    return fallback;
  }

  const averageColor: [number, number, number] = [
    Math.round(weightedRed / weightSum),
    Math.round(weightedGreen / weightSum),
    Math.round(weightedBlue / weightSum),
  ];

  const blendedColor: [number, number, number] = [
    Math.round(averageColor[0] * 0.68 + vibrantColor[0] * 0.32),
    Math.round(averageColor[1] * 0.68 + vibrantColor[1] * 0.32),
    Math.round(averageColor[2] * 0.68 + vibrantColor[2] * 0.32),
  ];

  const accentRgb = normalizeAccent(blendedColor[0], blendedColor[1], blendedColor[2]);

  const { hue, saturation, lightness } = rgbToHsl(accentRgb[0], accentRgb[1], accentRgb[2]);
  const softRgb = hslToRgb(
    hue,
    clamp(saturation * 0.66, 0.2, 0.48),
    clamp(lightness + 0.11, 0.44, 0.7),
  );

  const palette: CoverPalette = {
    accentRgb,
    softRgb,
    styleVars: buildStyleVars(accentRgb, softRgb),
  };

  paletteCache.set(coverUrl, palette);
  return palette;
};

const defaultPalette = buildDefaultPalette();

export const useCoverPalette = (coverUrl?: string) => {
  const normalized = coverUrl?.trim() ?? '';
  const [palette, setPalette] = useState<CoverPalette>(defaultPalette);

  useEffect(() => {
    if (!normalized) {
      return;
    }

    let isCancelled = false;

    const run = async () => {
      try {
        const resolved = await extractPaletteFromCover(normalized);

        if (!isCancelled) {
          setPalette(resolved);
        }
      } catch {
        if (!isCancelled) {
          setPalette(defaultPalette);
        }
      }
    };

    run();

    return () => {
      isCancelled = true;
    };
  }, [normalized]);

  return useMemo(() => {
    if (!normalized) {
      return defaultPalette;
    }

    return palette;
  }, [normalized, palette]);
};
