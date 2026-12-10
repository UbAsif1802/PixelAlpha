export type CharacterCaseMode = 'uppercase' | 'lowercase' | 'mixed' | 'custom';

export type DistributionMode = 'consistent' | 'randomized';

export interface StudioSettings {
  // Image & typography grid settings
  density: number; // 0.15 to 1.0
  fontSize: number; // 5 to 18 px (base grid font size)
  letterSpacing: number; // -1 to 6 px
  brightness: number; // -0.5 to 0.5
  contrast: number; // 0.4 to 2.6
  resolution: number; // target grid columns: 60 to 280
  detailLevel: number; // 0.0 to 1.0 (edge/feature preservation)

  // Character settings
  caseMode: CharacterCaseMode;
  customAlphabet: string;
  distribution: DistributionMode;
  randomSeed: number;

  // Magnifier settings
  magnifierZoom: number; // 1 to 8
  lensDiameter: number; // 100 to 360 px
  cursorSmoothness: number; // 0.05 (very smooth/laggy) to 1.0 (instant)
}

export const DEFAULT_SETTINGS: StudioSettings = {
  density: 0.72,
  fontSize: 9,
  letterSpacing: 0.5,
  brightness: 0,
  contrast: 1.25,
  resolution: 165,
  detailLevel: 0.45,

  caseMode: 'uppercase',
  customAlphabet: 'ABCDEFGHIJKLMNOPQRSTUVWXYZ',
  distribution: 'consistent',
  randomSeed: 42,

  magnifierZoom: 3,
  lensDiameter: 210,
  cursorSmoothness: 0.32,
};

export interface LoadedImageInfo {
  name: string;
  format: string;
  width: number;
  height: number;
  previewUrl: string;
  bitmap: ImageBitmap | HTMLImageElement;
}

export interface TypographyArtwork {
  grid: string[][];
  cols: number;
  rows: number;
  cellWidth: number;
  cellHeight: number;
  fontSize: number;
  fontFamily: string;
  letterSpacing: number;
  logicalWidth: number;
  logicalHeight: number;
  imageAspectRatio: number;
  totalCells: number;
  letterCount: number;
  processingMs: number;
}
