import { TypographyArtwork } from '../types/letterpixel';
import { createScratchCanvas } from '../utils/alphabet';

/**
 * Renders the full typography artwork to a 2D canvas strictly in pure black (#000000)
 * and pure white (#FFFFFF), scaled sharply to displayWidth x displayHeight at devicePixelRatio.
 */
export function renderArtworkCanvas(
  canvas: HTMLCanvasElement,
  artwork: TypographyArtwork,
  displayWidth: number,
  displayHeight: number,
  dpr: number
): void {
  const pixelW = Math.max(1, Math.round(displayWidth * dpr));
  const pixelH = Math.max(1, Math.round(displayHeight * dpr));

  if (canvas.width !== pixelW || canvas.height !== pixelH) {
    canvas.width = pixelW;
    canvas.height = pixelH;
  }

  const ctx = canvas.getContext('2d', { alpha: false });
  if (!ctx) return;

  ctx.save();
  ctx.scale(dpr, dpr);

  // Strict Pure Black background
  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, displayWidth, displayHeight);

  const scaleX = displayWidth / artwork.logicalWidth;
  const scaleY = displayHeight / artwork.logicalHeight;
  const scale = Math.min(scaleX, scaleY);

  const scaledCellW = artwork.cellWidth * scale;
  const scaledCellH = artwork.cellHeight * scale;
  const scaledFontSize = artwork.fontSize * scale;

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `500 ${scaledFontSize.toFixed(3)}px ${artwork.fontFamily}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  const { grid, rows, cols } = artwork;

  for (let r = 0; r < rows; r++) {
    const row = grid[r];
    const cy = (r + 0.5) * scaledCellH;
    for (let c = 0; c < cols; c++) {
      const ch = row[c];
      if (ch !== ' ') {
        const cx = (c + 0.5) * scaledCellW;
        ctx.fillText(ch, cx, cy);
      }
    }
  }

  ctx.restore();
}

export interface MagnifierRenderParams {
  artwork: TypographyArtwork;
  displayWidth: number;
  displayHeight: number;
  dpr: number;
  cursorX: number;
  cursorY: number;
  lensDiameter: number;
  zoom: number;
  opacity: number;
}

/**
 * Renders the circular interactive magnifying lens on its own dedicated canvas layer.
 * Rather than scaling a blurry bitmap, it renders the exact underlying alphabet characters
 * inside the clipped circular aperture as razor-sharp vector glyphs at `fontSize * zoom`.
 */
export function renderMagnifierLayer(
  canvas: HTMLCanvasElement,
  params: MagnifierRenderParams
): void {
  const {
    artwork,
    displayWidth,
    displayHeight,
    dpr,
    cursorX,
    cursorY,
    lensDiameter,
    zoom,
    opacity,
  } = params;

  const pixelW = Math.max(1, Math.round(displayWidth * dpr));
  const pixelH = Math.max(1, Math.round(displayHeight * dpr));

  if (canvas.width !== pixelW || canvas.height !== pixelH) {
    canvas.width = pixelW;
    canvas.height = pixelH;
  }

  const ctx = canvas.getContext('2d');
  if (!ctx) return;

  ctx.clearRect(0, 0, pixelW, pixelH);

  if (opacity <= 0.01) return;

  const radius = (lensDiameter * 0.5) * Math.min(1, 0.85 + 0.15 * opacity);
  if (radius <= 2) return;

  ctx.save();
  ctx.scale(dpr, dpr);

  // Clip to circular lens aperture
  ctx.beginPath();
  ctx.arc(cursorX, cursorY, radius, 0, Math.PI * 2);
  ctx.save();
  ctx.clip();

  // Pure black lens interior (#000000)
  ctx.fillStyle = '#000000';
  ctx.fillRect(
    cursorX - radius - 2,
    cursorY - radius - 2,
    lensDiameter + 4,
    lensDiameter + 4
  );

  // Compute exact mapping from artwork grid cells to magnified coordinates centered on cursor
  const scaleX = displayWidth / artwork.logicalWidth;
  const scaleY = displayHeight / artwork.logicalHeight;
  const baseScale = Math.min(scaleX, scaleY);

  const baseCellW = artwork.cellWidth * baseScale;
  const baseCellH = artwork.cellHeight * baseScale;
  const magnifiedFontSize = artwork.fontSize * baseScale * zoom;

  // Source-space radius visible inside the magnified circle (with 1-cell margin for partial glyphs)
  const sourceRadius = radius / Math.max(0.5, zoom);
  const colMin = Math.max(
    0,
    Math.floor((cursorX - sourceRadius) / baseCellW) - 1
  );
  const colMax = Math.min(
    artwork.cols - 1,
    Math.ceil((cursorX + sourceRadius) / baseCellW) + 1
  );
  const rowMin = Math.max(
    0,
    Math.floor((cursorY - sourceRadius) / baseCellH) - 1
  );
  const rowMax = Math.min(
    artwork.rows - 1,
    Math.ceil((cursorY + sourceRadius) / baseCellH) + 1
  );

  // Sharp pure white (#FFFFFF) magnified typography
  ctx.fillStyle = '#FFFFFF';
  ctx.font = `500 ${magnifiedFontSize.toFixed(3)}px ${artwork.fontFamily}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  const { grid } = artwork;

  for (let r = rowMin; r <= rowMax; r++) {
    const row = grid[r];
    const baseY = (r + 0.5) * baseCellH;
    const magY = cursorY + (baseY - cursorY) * zoom;

    for (let c = colMin; c <= colMax; c++) {
      const ch = row[c];
      if (ch !== ' ') {
        const baseX = (c + 0.5) * baseCellW;
        const magX = cursorX + (baseX - cursorX) * zoom;
        ctx.fillText(ch, magX, magY);
      }
    }
  }

  ctx.restore(); // remove clip

  // Crisp thin pure white circular border (#FFFFFF)
  ctx.beginPath();
  ctx.arc(cursorX, cursorY, radius, 0, Math.PI * 2);
  ctx.strokeStyle = '#FFFFFF';
  ctx.lineWidth = 1.5;
  ctx.stroke();

  ctx.restore();
}

/**
 * Generates a high-resolution PNG Blob directly from the typography grid:
 * pure #000000 background, pure #FFFFFF letters, exact original proportions,
 * and zero UI/cursor/magnifier overlays.
 */
export async function exportArtworkToPngBlob(
  artwork: TypographyArtwork
): Promise<Blob> {
  // Target ~2800px on longest dimension while staying within mobile/desktop 4096px limits
  const targetMaxDim = 2800;
  const maxLogical = Math.max(artwork.logicalWidth, artwork.logicalHeight);
  const maxSafeScale = 4096 / Math.max(1, maxLogical);
  const exportScale = Math.min(
    maxSafeScale,
    Math.min(4.5, Math.max(1.5, targetMaxDim / Math.max(1, maxLogical)))
  );

  const outW = Math.round(artwork.logicalWidth * exportScale);
  const outH = Math.round(artwork.logicalHeight * exportScale);

  const { canvas, ctx } = createScratchCanvas(outW, outH);

  ctx.fillStyle = '#000000';
  ctx.fillRect(0, 0, outW, outH);

  const cellW = artwork.cellWidth * exportScale;
  const cellH = artwork.cellHeight * exportScale;
  const fontSize = artwork.fontSize * exportScale;

  ctx.fillStyle = '#FFFFFF';
  ctx.font = `500 ${fontSize.toFixed(2)}px ${artwork.fontFamily}`;
  ctx.textBaseline = 'middle';
  ctx.textAlign = 'center';

  for (let r = 0; r < artwork.rows; r++) {
    const row = artwork.grid[r];
    const cy = (r + 0.5) * cellH;
    for (let c = 0; c < artwork.cols; c++) {
      const ch = row[c];
      if (ch !== ' ') {
        const cx = (c + 0.5) * cellW;
        ctx.fillText(ch, cx, cy);
      }
    }
  }

  if (typeof OffscreenCanvas !== 'undefined' && canvas instanceof OffscreenCanvas) {
    return canvas.convertToBlob({ type: 'image/png' });
  }

  return new Promise<Blob>((resolve, reject) => {
    (canvas as HTMLCanvasElement).toBlob((blob) => {
      if (blob) resolve(blob);
      else reject(new Error('Failed to encode PNG export'));
    }, 'image/png');
  });
}

/**
 * Exports the exact character grid as plain text preserving spacing and line breaks.
 */
export function exportArtworkToText(artwork: TypographyArtwork): string {
  return artwork.grid.map((row) => row.join('')).join('\n');
}
