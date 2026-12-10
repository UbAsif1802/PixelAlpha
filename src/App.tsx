import { useCallback, useEffect, useRef, useState } from 'react';
import {
  DEFAULT_SETTINGS,
  LoadedImageInfo,
  StudioSettings,
  TypographyArtwork,
} from './types/letterpixel';
import { processImageToTypography } from './engine/imageProcessor';
import {
  exportArtworkToPngBlob,
  exportArtworkToText,
} from './engine/canvasRenderer';
import { disposeLoadedImage, loadImageFile } from './utils/imageLoader';
import { createSamplePortrait } from './utils/sampleImage';
import { TopNav } from './components/TopNav';
import { Sidebar } from './components/Sidebar';
import { ArtworkStage } from './components/ArtworkStage';
import { BottomToolbar } from './components/BottomToolbar';

function downloadBlob(blob: Blob, filename: string): void {
  const url = URL.createObjectURL(blob);
  const link = document.createElement('a');
  link.href = url;
  link.download = filename;
  document.body.appendChild(link);
  link.click();
  document.body.removeChild(link);
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}

function baseFileName(name: string | undefined): string {
  if (!name) return 'letterpixel-artwork';
  return name.replace(/\.[^.]+$/, '') || 'letterpixel-artwork';
}

export function App() {
  const [image, setImage] = useState<LoadedImageInfo | null>(null);
  const [settings, setSettings] = useState<StudioSettings>(DEFAULT_SETTINGS);
  const [artwork, setArtwork] = useState<TypographyArtwork | null>(null);
  const [uploadError, setUploadError] = useState<string | null>(null);
  const [isProcessing, setIsProcessing] = useState(false);
  const [isExportingPng, setIsExportingPng] = useState(false);
  const [isFullscreen, setIsFullscreen] = useState(false);
  const [mobileSidebarOpen, setMobileSidebarOpen] = useState(false);

  const fileInputRef = useRef<HTMLInputElement>(null);
  const stageShellRef = useRef<HTMLDivElement>(null);
  const imageRef = useRef<LoadedImageInfo | null>(null);
  imageRef.current = image;

  // Cleanup active image bitmap/URL on unmount
  useEffect(() => {
    return () => {
      disposeLoadedImage(imageRef.current);
    };
  }, []);

  // Sync fullscreen state with browser Fullscreen API
  useEffect(() => {
    const onFsChange = () => {
      setIsFullscreen(Boolean(document.fullscreenElement));
    };
    document.addEventListener('fullscreenchange', onFsChange);
    return () => document.removeEventListener('fullscreenchange', onFsChange);
  }, []);

  // Process image into typography artwork whenever image or typography/image settings change.
  // Magnifier-only settings (zoom, lensDiameter, cursorSmoothness) do NOT trigger re-processing.
  const {
    density,
    fontSize,
    letterSpacing,
    brightness,
    contrast,
    resolution,
    detailLevel,
    caseMode,
    customAlphabet,
    distribution,
    randomSeed,
  } = settings;

  useEffect(() => {
    if (!image) {
      setArtwork(null);
      setIsProcessing(false);
      return;
    }

    setIsProcessing(true);
    let cancelled = false;

    const timer = window.setTimeout(() => {
      if (cancelled) return;
      try {
        const result = processImageToTypography(image, {
          ...settings,
          density,
          fontSize,
          letterSpacing,
          brightness,
          contrast,
          resolution,
          detailLevel,
          caseMode,
          customAlphabet,
          distribution,
          randomSeed,
        });
        if (!cancelled) {
          setArtwork(result);
          setIsProcessing(false);
        }
      } catch (err) {
        if (!cancelled) {
          setUploadError(
            err instanceof Error ? err.message : 'Failed to process image.'
          );
          setIsProcessing(false);
        }
      }
    }, 35);

    return () => {
      cancelled = true;
      window.clearTimeout(timer);
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    image,
    density,
    fontSize,
    letterSpacing,
    brightness,
    contrast,
    resolution,
    detailLevel,
    caseMode,
    customAlphabet,
    distribution,
    randomSeed,
  ]);

  const handleFileSelected = useCallback(async (file: File) => {
    setUploadError(null);
    try {
      const loaded = await loadImageFile(file);
      setImage((prev) => {
        disposeLoadedImage(prev);
        return loaded;
      });
      setMobileSidebarOpen(false);
    } catch (err) {
      setUploadError(
        err instanceof Error
          ? err.message
          : 'Unsupported or unreadable image file.'
      );
    }
  }, []);

  const handleLoadSample = useCallback(async () => {
    setUploadError(null);
    try {
      const sample = await createSamplePortrait();
      setImage((prev) => {
        disposeLoadedImage(prev);
        return sample;
      });
      setMobileSidebarOpen(false);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'Unable to load sample portrait.'
      );
    }
  }, []);

  const handleResetImage = useCallback(() => {
    setImage((prev) => {
      disposeLoadedImage(prev);
      return null;
    });
    setArtwork(null);
    setUploadError(null);
    if (fileInputRef.current) {
      fileInputRef.current.value = '';
    }
  }, []);

  const handleUpdateSettings = useCallback(
    <K extends keyof StudioSettings>(key: K, value: StudioSettings[K]) => {
      setSettings((prev) => ({ ...prev, [key]: value }));
    },
    []
  );

  const handleResetSettings = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
  }, []);

  const handleTriggerUpload = useCallback(() => {
    fileInputRef.current?.click();
  }, []);

  const handleExportPng = useCallback(async () => {
    if (!artwork || isExportingPng) return;
    setIsExportingPng(true);
    try {
      const blob = await exportArtworkToPngBlob(artwork);
      downloadBlob(blob, `${baseFileName(image?.name)}-letterpixel.png`);
    } catch (err) {
      setUploadError(
        err instanceof Error ? err.message : 'PNG export failed.'
      );
    } finally {
      setIsExportingPng(false);
    }
  }, [artwork, image?.name, isExportingPng]);

  const handleExportTxt = useCallback(() => {
    if (!artwork) return;
    const text = exportArtworkToText(artwork);
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' });
    downloadBlob(blob, `${baseFileName(image?.name)}-letterpixel.txt`);
  }, [artwork, image?.name]);

  const handleToggleFullscreen = useCallback(async () => {
    const target = stageShellRef.current;
    if (!target) return;
    try {
      if (!document.fullscreenElement) {
        await target.requestFullscreen();
      } else {
        await document.exitFullscreen();
      }
    } catch {
      setIsFullscreen((prev) => !prev);
    }
  }, []);

  return (
    <div className="flex h-screen w-screen flex-col overflow-hidden bg-black text-white">
      <input
        ref={fileInputRef}
        type="file"
        accept=".jpg,.jpeg,.png,.webp,image/jpeg,image/png,image/webp"
        className="hidden"
        onChange={(e) => {
          const file = e.target.files?.[0];
          if (file) handleFileSelected(file);
          e.target.value = '';
        }}
      />

      <TopNav
        hasImage={Boolean(image)}
        onTriggerUpload={handleTriggerUpload}
        onToggleMobileSidebar={() => setMobileSidebarOpen((v) => !v)}
        mobileSidebarOpen={mobileSidebarOpen}
      />

      <div className="flex min-h-0 flex-1 overflow-hidden">
        <Sidebar
          image={image}
          settings={settings}
          uploadError={uploadError}
          onClearError={() => setUploadError(null)}
          onFileSelected={handleFileSelected}
          onLoadSample={handleLoadSample}
          onTriggerUpload={handleTriggerUpload}
          onResetImage={handleResetImage}
          onUpdateSettings={handleUpdateSettings}
          onResetSettings={handleResetSettings}
          isOpenMobile={mobileSidebarOpen}
          onCloseMobile={() => setMobileSidebarOpen(false)}
        />

        <div
          ref={stageShellRef}
          className={`flex min-w-0 flex-1 flex-col bg-black ${
            isFullscreen ? 'fixed inset-0 z-50' : ''
          }`}
        >
          <ArtworkStage
            artwork={artwork}
            settings={settings}
            isProcessing={isProcessing}
            onTriggerUpload={handleTriggerUpload}
            onFileSelected={handleFileSelected}
            onLoadSample={handleLoadSample}
          />

          <BottomToolbar
            artwork={artwork}
            isFullscreen={isFullscreen}
            isExportingPng={isExportingPng}
            onExportPng={handleExportPng}
            onExportTxt={handleExportTxt}
            onToggleFullscreen={handleToggleFullscreen}
            onResetArtwork={handleResetImage}
          />
        </div>
      </div>
    </div>
  );
}

export default App;
