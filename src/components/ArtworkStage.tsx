import React, { useEffect, useRef, useState } from 'react';
import { Sparkles, Upload } from 'lucide-react';
import { StudioSettings, TypographyArtwork } from '../types/letterpixel';
import {
  renderArtworkCanvas,
  renderMagnifierLayer,
} from '../engine/canvasRenderer';

interface ArtworkStageProps {
  artwork: TypographyArtwork | null;
  settings: StudioSettings;
  isProcessing: boolean;
  onTriggerUpload: () => void;
  onFileSelected: (file: File) => void;
  onLoadSample: () => void;
}

export const ArtworkStage: React.FC<ArtworkStageProps> = ({
  artwork,
  settings,
  isProcessing,
  onTriggerUpload,
  onFileSelected,
  onLoadSample,
}) => {
  const containerRef = useRef<HTMLDivElement>(null);
  const baseCanvasRef = useRef<HTMLCanvasElement>(null);
  const magnifierCanvasRef = useRef<HTMLCanvasElement>(null);

  const [stageBounds, setStageBounds] = useState({ width: 0, height: 0 });
  const [isDraggingOver, setIsDraggingOver] = useState(false);
  const [isHovering, setIsHovering] = useState(false);

  // Mutable animation refs so cursor tracking never triggers React re-renders
  const targetPosRef = useRef({ x: 0, y: 0 });
  const smoothPosRef = useRef({ x: 0, y: 0 });
  const activeRef = useRef(false);
  const opacityRef = useRef(0);
  const settingsRef = useRef(settings);
  const artworkRef = useRef(artwork);
  const displaySizeRef = useRef({ width: 0, height: 0 });

  settingsRef.current = settings;
  artworkRef.current = artwork;

  // Track available stage dimensions cleanly via ResizeObserver
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;

    const update = () => {
      const rect = el.getBoundingClientRect();
      // Leave subtle breathing padding inside stage
      const padX = rect.width > 640 ? 40 : 16;
      const padY = rect.height > 520 ? 32 : 16;
      setStageBounds({
        width: Math.max(120, rect.width - padX),
        height: Math.max(120, rect.height - padY),
      });
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(el);
    return () => observer.disconnect();
  }, []);

  // Compute exact aspect-ratio-preserving canvas size
  let displayWidth = 0;
  let displayHeight = 0;
  if (artwork && stageBounds.width > 0 && stageBounds.height > 0) {
    const ratio = artwork.imageAspectRatio;
    if (stageBounds.width / stageBounds.height > ratio) {
      displayHeight = Math.floor(stageBounds.height);
      displayWidth = Math.floor(displayHeight * ratio);
    } else {
      displayWidth = Math.floor(stageBounds.width);
      displayHeight = Math.floor(displayWidth / ratio);
    }
  }
  displaySizeRef.current = { width: displayWidth, height: displayHeight };

  // Re-render base typography canvas only when artwork or display dimensions change
  useEffect(() => {
    const canvas = baseCanvasRef.current;
    if (!canvas || !artwork || displayWidth <= 0 || displayHeight <= 0) return;

    const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
    renderArtworkCanvas(canvas, artwork, displayWidth, displayHeight, dpr);
  }, [artwork, displayWidth, displayHeight]);

  // Independent 60-120fps requestAnimationFrame loop for the circular magnifier layer
  useEffect(() => {
    if (!artwork || displayWidth <= 0 || displayHeight <= 0) return;

    let rafId = 0;
    let lastTime = performance.now();

    const tick = (now: number) => {
      const dt = Math.min(50, Math.max(1, now - lastTime));
      lastTime = now;

      const magCanvas = magnifierCanvasRef.current;
      const currentArtwork = artworkRef.current;
      const currentSettings = settingsRef.current;
      const { width: w, height: h } = displaySizeRef.current;

      if (magCanvas && currentArtwork && w > 0 && h > 0) {
        // Exponential frame-rate independent smoothing
        const s = currentSettings.cursorSmoothness;
        if (s >= 0.99) {
          smoothPosRef.current.x = targetPosRef.current.x;
          smoothPosRef.current.y = targetPosRef.current.y;
        } else {
          // Convert per-frame factor at 60Hz into time-based interpolation
          const lerpAlpha = 1 - Math.pow(1 - s, (dt / 1000) * 60);
          smoothPosRef.current.x +=
            (targetPosRef.current.x - smoothPosRef.current.x) * lerpAlpha;
          smoothPosRef.current.y +=
            (targetPosRef.current.y - smoothPosRef.current.y) * lerpAlpha;
        }

        // Smooth lens fade in / fade out
        const targetOpacity = activeRef.current ? 1 : 0;
        const fadeSpeed = activeRef.current ? 0.28 : 0.18;
        const fadeAlpha = 1 - Math.pow(1 - fadeSpeed, (dt / 1000) * 60);
        opacityRef.current += (targetOpacity - opacityRef.current) * fadeAlpha;
        if (Math.abs(targetOpacity - opacityRef.current) < 0.005) {
          opacityRef.current = targetOpacity;
        }

        const dpr = Math.min(window.devicePixelRatio || 1, 2.5);
        renderMagnifierLayer(magCanvas, {
          artwork: currentArtwork,
          displayWidth: w,
          displayHeight: h,
          dpr,
          cursorX: smoothPosRef.current.x,
          cursorY: smoothPosRef.current.y,
          lensDiameter: currentSettings.lensDiameter,
          zoom: currentSettings.magnifierZoom,
          opacity: opacityRef.current,
        });
      }

      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [artwork, displayWidth, displayHeight]);

  const updatePointerCoords = (clientX: number, clientY: number) => {
    const canvas = magnifierCanvasRef.current;
    if (!canvas) return;
    const rect = canvas.getBoundingClientRect();
    const x = Math.max(0, Math.min(rect.width, clientX - rect.left));
    const y = Math.max(0, Math.min(rect.height, clientY - rect.top));

    if (!activeRef.current) {
      // Snap initial position on entry so lens doesn't fly across from (0,0)
      smoothPosRef.current.x = x;
      smoothPosRef.current.y = y;
    }
    targetPosRef.current.x = x;
    targetPosRef.current.y = y;
    activeRef.current = true;
    setIsHovering(true);
  };

  const deactivateLens = () => {
    activeRef.current = false;
    setIsHovering(false);
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDraggingOver(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  return (
    <main
      ref={containerRef}
      onDragOver={(e) => {
        e.preventDefault();
        setIsDraggingOver(true);
      }}
      onDragLeave={(e) => {
        if (e.currentTarget === e.target) setIsDraggingOver(false);
      }}
      onDrop={handleDrop}
      className="relative flex flex-1 items-center justify-center overflow-hidden bg-black"
    >
      {/* Drag-and-drop overlay */}
      {isDraggingOver && (
        <div className="pointer-events-none absolute inset-4 z-30 flex flex-col items-center justify-center border border-dashed border-white bg-black/90">
          <Upload className="mb-3 h-7 w-7 text-white" />
          <p className="text-xs uppercase tracking-[0.2em] text-white">
            Drop Image to Generate Typography
          </p>
        </div>
      )}

      {!artwork ? (
        <div className="flex max-w-md flex-col items-center px-6 text-center">
          <div className="mb-6 border border-white/20 px-3 py-1 text-[10px] uppercase tracking-[0.24em] text-white/60">
            Pure Monochrome Typography Engine
          </div>
          <h1 className="text-xl font-medium tracking-[0.06em] text-white sm:text-2xl">
            Transform any photograph into thousands of English letters.
          </h1>
          <p className="mt-3 text-xs leading-relaxed text-white/55">
            Upload a JPG, JPEG, PNG, or WEBP portrait or scene. Move your cursor
            over the finished artwork to inspect every letter through the
            optical magnifier.
          </p>

          <div className="mt-7 flex flex-wrap items-center justify-center gap-3">
            <button
              type="button"
              onClick={onTriggerUpload}
              className="inline-flex items-center gap-2 border border-white bg-white px-5 py-2.5 text-xs font-medium uppercase tracking-[0.14em] text-black transition-colors hover:bg-black hover:text-white"
            >
              <Upload className="h-3.5 w-3.5" />
              <span>Upload Photograph</span>
            </button>
            <button
              type="button"
              onClick={onLoadSample}
              className="inline-flex items-center gap-2 border border-white/30 bg-black px-5 py-2.5 text-xs uppercase tracking-[0.14em] text-white transition-colors hover:border-white hover:bg-white hover:text-black"
            >
              <Sparkles className="h-3.5 w-3.5" />
              <span>Try Studio Portrait</span>
            </button>
          </div>
        </div>
      ) : (
        <div className="relative flex items-center justify-center">
          {/* Artwork frame preserving exact aspect ratio */}
          <div
            style={{ width: displayWidth, height: displayHeight }}
            className="relative select-none border border-white/15 bg-black"
          >
            {/* Base typography canvas */}
            <canvas
              ref={baseCanvasRef}
              style={{ width: displayWidth, height: displayHeight }}
              className="block"
            />

            {/* Separate circular magnifier rendering layer */}
            <canvas
              ref={magnifierCanvasRef}
              style={{
                width: displayWidth,
                height: displayHeight,
                touchAction: 'none',
              }}
              className={`absolute inset-0 block ${
                isHovering ? 'cursor-none' : 'cursor-crosshair'
              }`}
              onPointerEnter={(e) => {
                if (e.pointerType !== 'touch') {
                  updatePointerCoords(e.clientX, e.clientY);
                }
              }}
              onPointerDown={(e) => {
                if (e.pointerType === 'touch') {
                  e.currentTarget.setPointerCapture(e.pointerId);
                }
                updatePointerCoords(e.clientX, e.clientY);
              }}
              onPointerMove={(e) => {
                if (e.pointerType === 'touch' && !activeRef.current) return;
                updatePointerCoords(e.clientX, e.clientY);
              }}
              onPointerUp={(e) => {
                if (e.pointerType === 'touch') {
                  deactivateLens();
                }
              }}
              onPointerCancel={() => deactivateLens()}
              onPointerLeave={(e) => {
                if (e.pointerType !== 'touch') {
                  deactivateLens();
                }
              }}
            />
          </div>

          {/* Subtle optical status pill outside artwork area */}
          <div className="pointer-events-none absolute -bottom-6 left-0 right-0 flex items-center justify-between text-[10px] uppercase tracking-[0.14em] text-white/45">
            <span>
              {isHovering
                ? `Magnifier ${settings.magnifierZoom.toFixed(1)}× · ${Math.round(
                    settings.lensDiameter
                  )}px`
                : 'Hover or touch & drag to magnify'}
            </span>
            <span>
              {isProcessing
                ? 'Rendering…'
                : `${artwork.cols}×${artwork.rows} · ${artwork.letterCount.toLocaleString()} letters`}
            </span>
          </div>
        </div>
      )}
    </main>
  );
};
