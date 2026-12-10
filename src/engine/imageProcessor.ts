import { LoadedImageInfo, StudioSettings, TypographyArtwork } from '../types/letterpixel';
import {
  createScratchCanvas,
  measureMonospaceAdvance,
  MONOSPACE_FONT_STACK,
  rankAlphabetByInkDensity,
  resolveAlphabetPool,
} from '../utils/alphabet';

function clamp(v: number, min: number, max: number): number {
  return v < min ? min : v > max ? max : v;
}

/**
 * Deterministic 32-bit spatial hash so randomized character placement
 * never flickers across frames or magnifier updates.
 */
function hashCoords(x: number, y: number, seed: number): number {
  let h = (x * 374761393 + y * 668265263 + seed * 1442695041) | 0;
  h = Math.imul(h ^ (h >>> 13), 1274126177);
  return ((h ^ (h >>> 16)) >>> 0) / 4294967296;
}

/**
 * Progressive multi-step downsampling preserves crisp facial details and
 * avoids moiré/aliasing when shrinking very large photos (e.g. 4K/24MP) to grid size.
 */
function sampleImageToGridBuffer(
  source: ImageBitmap | HTMLImageElement,
  srcWidth: number,
  srcHeight: number,
  cols: number,
  rows: number
): Uint8ClampedArray {
  let currentSource: CanvasImageSource = source;
  let curW = srcWidth;
  let curH = srcHeight;

  // Step down by 0.5x whenever source is >2.5x larger than target grid
  while (curW > cols * 2.5 && curH > rows * 2.5) {
    const nextW = Math.max(cols, Math.floor(curW * 0.5));
    const nextH = Math.max(rows, Math.floor(curH * 0.5));
    const { canvas, ctx } = createScratchCanvas(nextW, nextH);
    ctx.imageSmoothingEnabled = true;
    ctx.imageSmoothingQuality = 'high';
    ctx.drawImage(currentSource, 0, 0, nextW, nextH);
    currentSource = canvas;
    curW = nextW;
    curH = nextH;
  }

  const { ctx } = createScratchCanvas(cols, rows);
  ctx.imageSmoothingEnabled = true;
  ctx.imageSmoothingQuality = 'high';
  ctx.drawImage(currentSource, 0, 0, cols, rows);
  return ctx.getImageData(0, 0, cols, rows).data;
}

/**
 * Converts a loaded photograph into a pure black-and-white alphabet grid
 * while preserving aspect ratio, shadows, highlights, and fine facial features.
 */
export function processImageToTypography(
  image: LoadedImageInfo,
  settings: StudioSettings
): TypographyArtwork {
  const startTime = performance.now();

  const fontFamily = MONOSPACE_FONT_STACK;
  const charAdvance = measureMonospaceAdvance(settings.fontSize, fontFamily);
  const cellWidth = Math.max(2.5, charAdvance + settings.letterSpacing);
  const cellHeight = Math.max(4, settings.fontSize * 1.08);

  const imageAspectRatio = image.width / Math.max(1, image.height);
  const cols = clamp(Math.round(settings.resolution), 24, 340);
  const logicalWidth = cols * cellWidth;
  const targetLogicalHeight = logicalWidth / imageAspectRatio;
  const rows = Math.max(12, Math.round(targetLogicalHeight / cellHeight));
  const logicalHeight = rows * cellHeight;

  const pixels = sampleImageToGridBuffer(
    image.bitmap,
    image.width,
    image.height,
    cols,
    rows
  );

  const count = cols * rows;
  const baseLum = new Float32Array(count);

  // 1. Compute BT.709 perceptual luminance with brightness & contrast
  for (let i = 0; i < count; i++) {
    const p = i * 4;
    const alpha = pixels[p + 3] / 255;
    const r = (pixels[p] * alpha) / 255;
    const g = (pixels[p + 1] * alpha) / 255;
    const b = (pixels[p + 2] * alpha) / 255;

    const luma = 0.2126 * r + 0.7152 * g + 0.0722 * b;
    baseLum[i] = clamp((luma - 0.5) * settings.contrast + 0.5 + settings.brightness, 0, 1);
  }

  // 2. Detail preservation: unsharp local contrast + Sobel edge awareness
  const enhanced = new Float32Array(count);
  const detailStrength = settings.detailLevel;

  if (detailStrength > 0.001) {
    for (let y = 0; y < rows; y++) {
      const yPrev = y > 0 ? y - 1 : y;
      const yNext = y < rows - 1 ? y + 1 : y;
      for (let x = 0; x < cols; x++) {
        const xPrev = x > 0 ? x - 1 : x;
        const xNext = x < cols - 1 ? x + 1 : x;

        const c = baseLum[y * cols + x];
        const tl = baseLum[yPrev * cols + xPrev];
        const tc = baseLum[yPrev * cols + x];
        const tr = baseLum[yPrev * cols + xNext];
        const ml = baseLum[y * cols + xPrev];
        const mr = baseLum[y * cols + xNext];
        const bl = baseLum[yNext * cols + xPrev];
        const bc = baseLum[yNext * cols + x];
        const br = baseLum[yNext * cols + xNext];

        // 3x3 weighted local mean for unsharp sharpening
        const localMean =
          (tl + tr + bl + br + 2 * (tc + ml + mr + bc) + 4 * c) / 16;
        const unsharp = c - localMean;

        // Sobel gradient magnitude for facial feature / texture edges
        const gx = tr + 2 * mr + br - (tl + 2 * ml + bl);
        const gy = bl + 2 * bc + br - (tl + 2 * tc + tr);
        const edge = Math.min(0.35, Math.sqrt(gx * gx + gy * gy) * 0.25);

        // Preserve bright outlines while keeping deep shadow edges crisp
        const edgeSign = unsharp >= 0 ? 1 : -0.65;
        const boosted =
          c +
          unsharp * (1.55 * detailStrength) +
          edge * edgeSign * (0.35 * detailStrength);

        enhanced[y * cols + x] = clamp(boosted, 0, 1);
      }
    }
  } else {
    enhanced.set(baseLum);
  }

  // 3. Density curve mapping + Floyd-Steinberg dithering with ink-ranked English letters
  const pool = resolveAlphabetPool(settings.caseMode, settings.customAlphabet);
  const ranked = rankAlphabetByInkDensity(pool, fontFamily);
  const rankCount = ranked.length;

  const gamma = 1.65 - settings.density * 1.1; // denser -> lower gamma -> more filled midtones
  const densityScale = 0.28 + 0.72 * settings.density;

  const toned = new Float32Array(count);
  for (let i = 0; i < count; i++) {
    toned[i] = clamp(Math.pow(enhanced[i], gamma) * densityScale, 0, 1);
  }

  const errorBuf = new Float32Array(count);
  const grid: string[][] = new Array(rows);
  let letterCount = 0;

  const lightestThreshold = ranked[0].inkDensity * 0.5;
  const isRandomized = settings.distribution === 'randomized';
  const spreadRadius = Math.max(1, Math.floor(rankCount * 0.16));

  for (let y = 0; y < rows; y++) {
    const rowChars = new Array<string>(cols);
    const rowOffset = y * cols;

    for (let x = 0; x < cols; x++) {
      const idx = rowOffset + x;
      const target = clamp(toned[idx] + errorBuf[idx], 0, 1.1);

      let chosenChar = ' ';
      let chosenInk = 0;

      if (target >= lightestThreshold) {
        // Find closest ranked letter by inkDensity
        let bestIdx = 0;
        let bestDiff = Math.abs(target - ranked[0].inkDensity);
        for (let k = 1; k < rankCount; k++) {
          const diff = Math.abs(target - ranked[k].inkDensity);
          if (diff < bestDiff) {
            bestDiff = diff;
            bestIdx = k;
          }
        }

        if (isRandomized && rankCount > 1) {
          const rnd = hashCoords(x, y, settings.randomSeed);
          const minIdx = Math.max(0, bestIdx - spreadRadius);
          const maxIdx = Math.min(rankCount - 1, bestIdx + spreadRadius);
          const pick = minIdx + Math.floor(rnd * (maxIdx - minIdx + 1));
          bestIdx = clamp(pick, 0, rankCount - 1);
        }

        chosenChar = ranked[bestIdx].char;
        chosenInk = ranked[bestIdx].inkDensity;
        letterCount++;
      }

      rowChars[x] = chosenChar;

      // Propagate quantization error (72% strength keeps edges clean without worm artifacts)
      const err = (target - chosenInk) * 0.72;
      if (x + 1 < cols) {
        errorBuf[idx + 1] += err * (7 / 16);
      }
      if (y + 1 < rows) {
        const nextRow = idx + cols;
        if (x > 0) errorBuf[nextRow - 1] += err * (3 / 16);
        errorBuf[nextRow] += err * (5 / 16);
        if (x + 1 < cols) errorBuf[nextRow + 1] += err * (1 / 16);
      }
    }

    grid[y] = rowChars;
  }

  return {
    grid,
    cols,
    rows,
    cellWidth,
    cellHeight,
    fontSize: settings.fontSize,
    fontFamily,
    letterSpacing: settings.letterSpacing,
    logicalWidth,
    logicalHeight,
    imageAspectRatio,
    totalCells: count,
    letterCount,
    processingMs: Math.round(performance.now() - startTime),
  };
}
