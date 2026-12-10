import { CharacterCaseMode } from '../types/letterpixel';

export const UPPERCASE_ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ';
export const LOWERCASE_ALPHABET = 'abcdefghijklmnopqrstuvwxyz';
export const MIXED_ALPHABET = UPPERCASE_ALPHABET + LOWERCASE_ALPHABET;

export const MONOSPACE_FONT_STACK =
  '"JetBrains Mono", "IBM Plex Mono", "Cascadia Mono", "SF Mono", "Fira Code", Consolas, "Liberation Mono", Menlo, monospace';

export interface RankedCharacter {
  char: string;
  inkDensity: number; // normalized [0..1] relative visual ink coverage
}

/**
 * Strictly strips anything other than ordinary English letters A-Z / a-z.
 * Never permits numbers, symbols, punctuation, emojis, or ASCII art glyphs.
 */
export function sanitizeEnglishLetters(input: string): string {
  return input.replace(/[^A-Za-z]/g, '');
}

/**
 * Resolves the active character pool from case mode and sanitized custom input.
 * Always falls back to A-Z if the sanitized pool is empty.
 */
export function resolveAlphabetPool(
  caseMode: CharacterCaseMode,
  customAlphabet: string
): string {
  switch (caseMode) {
    case 'uppercase':
      return UPPERCASE_ALPHABET;
    case 'lowercase':
      return LOWERCASE_ALPHABET;
    case 'mixed':
      return MIXED_ALPHABET;
    case 'custom': {
      const cleaned = sanitizeEnglishLetters(customAlphabet);
      if (cleaned.length === 0) return UPPERCASE_ALPHABET;
      // Preserve unique characters while keeping user order
      const seen = new Set<string>();
      let unique = '';
      for (const ch of cleaned) {
        if (!seen.has(ch)) {
          seen.add(ch);
          unique += ch;
        }
      }
      return unique;
    }
  }
}

const inkDensityCache = new Map<string, RankedCharacter[]>();

/**
 * Creates a scratch 2D canvas using OffscreenCanvas when available,
 * falling back cleanly to HTMLCanvasElement.
 */
export function createScratchCanvas(
  width: number,
  height: number
): {
  canvas: OffscreenCanvas | HTMLCanvasElement;
  ctx: OffscreenCanvasRenderingContext2D | CanvasRenderingContext2D;
} {
  if (typeof OffscreenCanvas !== 'undefined') {
    const canvas = new OffscreenCanvas(width, height);
    const ctx = canvas.getContext('2d', { willReadFrequently: true });
    if (ctx) return { canvas, ctx };
  }
  const canvas = document.createElement('canvas');
  canvas.width = width;
  canvas.height = height;
  const ctx = canvas.getContext('2d', { willReadFrequently: true });
  if (!ctx) {
    throw new Error('Unable to initialize 2D canvas context');
  }
  return { canvas, ctx };
}

/**
 * Measures the actual rendered ink coverage of each English letter in the active
 * monospace font and returns characters sorted from lightest to densest ink weight.
 */
export function rankAlphabetByInkDensity(
  pool: string,
  fontFamily: string = MONOSPACE_FONT_STACK
): RankedCharacter[] {
  const cacheKey = `${pool}::${fontFamily}`;
  const cached = inkDensityCache.get(cacheKey);
  if (cached) return cached;

  const size = 40;
  const { ctx } = createScratchCanvas(size, size);
  const measured: { char: string; rawInk: number }[] = [];

  for (const char of pool) {
    ctx.clearRect(0, 0, size, size);
    ctx.fillStyle = '#000000';
    ctx.fillRect(0, 0, size, size);
    ctx.fillStyle = '#FFFFFF';
    ctx.font = `500 28px ${fontFamily}`;
    ctx.textBaseline = 'middle';
    ctx.textAlign = 'center';
    ctx.fillText(char, size / 2, size / 2);

    const data = ctx.getImageData(0, 0, size, size).data;
    let sum = 0;
    for (let i = 0; i < data.length; i += 4) {
      sum += data[i]; // white on black -> R channel equals pixel luminance
    }
    measured.push({ char, rawInk: sum });
  }

  measured.sort((a, b) => a.rawInk - b.rawInk);

  const minInk = measured[0]?.rawInk ?? 1;
  const maxInk = measured[measured.length - 1]?.rawInk ?? 1;
  const span = Math.max(1, maxInk - minInk);

  // Map lightest letter to ~0.22 and densest letter to 1.0 so blank space (' ')
  // owns [0..0.22) and letters smoothly cover [0.22..1.0].
  const ranked: RankedCharacter[] = measured.map((item, idx) => {
    const normalized =
      measured.length === 1
        ? 0.85
        : 0.22 + 0.78 * ((item.rawInk - minInk) / span * 0.7 + (idx / (measured.length - 1)) * 0.3);
    return {
      char: item.char,
      inkDensity: normalized,
    };
  });

  inkDensityCache.set(cacheKey, ranked);
  return ranked;
}

/**
 * Measures the exact monospace character advance width at a given font size.
 */
export function measureMonospaceAdvance(
  fontSize: number,
  fontFamily: string = MONOSPACE_FONT_STACK
): number {
  const { ctx } = createScratchCanvas(64, 64);
  ctx.font = `500 ${fontSize}px ${fontFamily}`;
  const metrics = ctx.measureText('M');
  return metrics.width > 0 ? metrics.width : fontSize * 0.6;
}
