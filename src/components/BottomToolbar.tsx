import React from 'react';
import {
  Download,
  FileText,
  Maximize2,
  Minimize2,
  RotateCcw,
} from 'lucide-react';
import { TypographyArtwork } from '../types/letterpixel';

interface BottomToolbarProps {
  artwork: TypographyArtwork | null;
  isFullscreen: boolean;
  isExportingPng: boolean;
  onExportPng: () => void;
  onExportTxt: () => void;
  onToggleFullscreen: () => void;
  onResetArtwork: () => void;
}

export const BottomToolbar: React.FC<BottomToolbarProps> = ({
  artwork,
  isFullscreen,
  isExportingPng,
  onExportPng,
  onExportTxt,
  onToggleFullscreen,
  onResetArtwork,
}) => {
  const disabled = !artwork;

  return (
    <footer className="flex h-13 shrink-0 items-center justify-between border-t border-white/15 bg-black px-4 md:px-6">
      <div className="hidden items-center gap-4 text-[10px] uppercase tracking-[0.14em] text-white/50 sm:flex">
        {artwork ? (
          <>
            <span>Grid {artwork.cols}×{artwork.rows}</span>
            <span className="text-white/25">|</span>
            <span>{artwork.letterCount.toLocaleString()} chars</span>
            <span className="text-white/25">|</span>
            <span>{artwork.processingMs} ms</span>
          </>
        ) : (
          <span>Ready — awaiting image input</span>
        )}
      </div>

      <div className="flex w-full items-center justify-between gap-2 sm:w-auto sm:justify-end">
        <button
          type="button"
          onClick={onExportPng}
          disabled={disabled || isExportingPng}
          className="inline-flex items-center gap-1.5 border border-white/30 bg-black px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] text-white transition-colors hover:border-white hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-black disabled:hover:text-white"
        >
          <Download className="h-3.5 w-3.5" />
          <span>{isExportingPng ? 'Exporting…' : 'Export PNG'}</span>
        </button>

        <button
          type="button"
          onClick={onExportTxt}
          disabled={disabled}
          className="inline-flex items-center gap-1.5 border border-white/30 bg-black px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] text-white transition-colors hover:border-white hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-black disabled:hover:text-white"
        >
          <FileText className="h-3.5 w-3.5" />
          <span>Export TXT</span>
        </button>

        <button
          type="button"
          onClick={onToggleFullscreen}
          disabled={disabled}
          className="inline-flex items-center gap-1.5 border border-white/30 bg-black px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] text-white transition-colors hover:border-white hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-black disabled:hover:text-white"
        >
          {isFullscreen ? (
            <Minimize2 className="h-3.5 w-3.5" />
          ) : (
            <Maximize2 className="h-3.5 w-3.5" />
          )}
          <span className="hidden md:inline">
            {isFullscreen ? 'Exit Fullscreen' : 'Fullscreen'}
          </span>
        </button>

        <button
          type="button"
          onClick={onResetArtwork}
          disabled={disabled}
          className="inline-flex items-center gap-1.5 border border-white/20 bg-black px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] text-white/75 transition-colors hover:border-white hover:text-white disabled:cursor-not-allowed disabled:opacity-30"
        >
          <RotateCcw className="h-3.5 w-3.5" />
          <span className="hidden md:inline">Reset Artwork</span>
        </button>
      </div>
    </footer>
  );
};
