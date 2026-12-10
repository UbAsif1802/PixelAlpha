import React, { useState } from 'react';
import {
  Image as ImageIcon,
  RotateCcw,
  Shuffle,
  Sparkles,
  Trash2,
  Upload,
  X,
} from 'lucide-react';
import {
  CharacterCaseMode,
  DEFAULT_SETTINGS,
  LoadedImageInfo,
  StudioSettings,
} from '../types/letterpixel';
import { sanitizeEnglishLetters } from '../utils/alphabet';

interface SidebarProps {
  image: LoadedImageInfo | null;
  settings: StudioSettings;
  uploadError: string | null;
  onClearError: () => void;
  onFileSelected: (file: File) => void;
  onLoadSample: () => void;
  onTriggerUpload: () => void;
  onResetImage: () => void;
  onUpdateSettings: <K extends keyof StudioSettings>(
    key: K,
    value: StudioSettings[K]
  ) => void;
  onResetSettings: () => void;
  isOpenMobile: boolean;
  onCloseMobile: () => void;
}

interface SliderRowProps {
  label: string;
  valueDisplay: string;
  value: number;
  min: number;
  max: number;
  step: number;
  onChange: (val: number) => void;
}

const SliderRow: React.FC<SliderRowProps> = ({
  label,
  valueDisplay,
  value,
  min,
  max,
  step,
  onChange,
}) => (
  <div className="space-y-1">
    <div className="flex items-center justify-between text-[11px]">
      <span className="text-white/75">{label}</span>
      <span className="tabular-nums text-white">{valueDisplay}</span>
    </div>
    <input
      type="range"
      className="lp-slider"
      min={min}
      max={max}
      step={step}
      value={value}
      onChange={(e) => onChange(parseFloat(e.target.value))}
      aria-label={label}
    />
  </div>
);

export const Sidebar: React.FC<SidebarProps> = ({
  image,
  settings,
  uploadError,
  onClearError,
  onFileSelected,
  onLoadSample,
  onTriggerUpload,
  onResetImage,
  onUpdateSettings,
  onResetSettings,
  isOpenMobile,
  onCloseMobile,
}) => {
  const [isDragging, setIsDragging] = useState(false);
  const [customWarning, setCustomWarning] = useState(false);

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    e.stopPropagation();
    setIsDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) onFileSelected(file);
  };

  const handleCustomInput = (raw: string) => {
    const cleaned = sanitizeEnglishLetters(raw);
    setCustomWarning(cleaned.length !== raw.length);
    onUpdateSettings('customAlphabet', cleaned);
  };

  const isDefaultSettings =
    JSON.stringify({ ...settings, randomSeed: DEFAULT_SETTINGS.randomSeed }) ===
    JSON.stringify(DEFAULT_SETTINGS);

  const caseModes: { id: CharacterCaseMode; label: string }[] = [
    { id: 'uppercase', label: 'A–Z' },
    { id: 'lowercase', label: 'a–z' },
    { id: 'mixed', label: 'A–z' },
    { id: 'custom', label: 'Custom' },
  ];

  return (
    <>
      {/* Mobile backdrop */}
      {isOpenMobile && (
        <div
          className="fixed inset-0 z-30 bg-black/80 lg:hidden"
          onClick={onCloseMobile}
          aria-hidden="true"
        />
      )}

      <aside
        className={`fixed inset-y-0 left-0 z-40 flex w-80 max-w-[88vw] shrink-0 flex-col border-r border-white/15 bg-black transition-transform duration-200 lg:static lg:z-auto lg:w-80 lg:translate-x-0 ${
          isOpenMobile ? 'translate-x-0' : '-translate-x-full'
        }`}
      >
        <div className="flex items-center justify-between border-b border-white/15 px-4 py-3 lg:hidden">
          <span className="text-xs font-semibold uppercase tracking-[0.18em]">
            Studio Controls
          </span>
          <button
            type="button"
            onClick={onCloseMobile}
            className="p-1 text-white/70 hover:text-white"
            aria-label="Close controls"
          >
            <X className="h-4 w-4" />
          </button>
        </div>

        <div className="flex-1 space-y-6 overflow-y-auto px-4 py-5">
          {/* 1. IMAGE UPLOAD & PREVIEW */}
          <section className="space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/55">
                01 / Source Image
              </h2>
              {image && (
                <button
                  type="button"
                  onClick={onResetImage}
                  className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.12em] text-white/60 transition-colors hover:text-white"
                >
                  <Trash2 className="h-3 w-3" />
                  <span>Reset</span>
                </button>
              )}
            </div>

            {uploadError && (
              <div className="flex items-start justify-between gap-2 border border-white/60 bg-black p-2.5 text-[11px] leading-relaxed text-white">
                <span>{uploadError}</span>
                <button
                  type="button"
                  onClick={onClearError}
                  className="shrink-0 text-white/60 hover:text-white"
                  aria-label="Dismiss error"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            )}

            {!image ? (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                onClick={onTriggerUpload}
                role="button"
                tabIndex={0}
                onKeyDown={(e) => {
                  if (e.key === 'Enter' || e.key === ' ') {
                    e.preventDefault();
                    onTriggerUpload();
                  }
                }}
                className={`flex cursor-pointer flex-col items-center justify-center border border-dashed px-4 py-6 text-center transition-colors ${
                  isDragging
                    ? 'border-white bg-white/10'
                    : 'border-white/25 hover:border-white/60'
                }`}
              >
                <Upload className="mb-2 h-5 w-5 text-white/80" />
                <p className="text-xs font-medium text-white">
                  Drop photograph or browse
                </p>
                <p className="mt-1 text-[10px] tracking-[0.08em] text-white/50">
                  JPG, JPEG, PNG, WEBP
                </p>
              </div>
            ) : (
              <div
                onDragOver={(e) => {
                  e.preventDefault();
                  setIsDragging(true);
                }}
                onDragLeave={() => setIsDragging(false)}
                onDrop={handleDrop}
                className={`border p-2.5 transition-colors ${
                  isDragging ? 'border-white bg-white/10' : 'border-white/20'
                }`}
              >
                <div className="flex items-center gap-3">
                  <div className="h-14 w-14 shrink-0 overflow-hidden border border-white/15 bg-black">
                    <img
                      src={image.previewUrl}
                      alt={image.name}
                      className="h-full w-full object-cover grayscale"
                    />
                  </div>
                  <div className="min-w-0 flex-1 space-y-1">
                    <p
                      className="truncate text-xs font-medium text-white"
                      title={image.name}
                    >
                      {image.name}
                    </p>
                    <p className="text-[10px] uppercase tracking-[0.1em] text-white/55">
                      {image.format} · {image.width}×{image.height}
                    </p>
                    <div className="flex items-center gap-3 pt-0.5">
                      <button
                        type="button"
                        onClick={onTriggerUpload}
                        className="text-[10px] uppercase tracking-[0.12em] text-white underline underline-offset-4 hover:text-white/70"
                      >
                        Replace
                      </button>
                      <button
                        type="button"
                        onClick={onResetImage}
                        className="text-[10px] uppercase tracking-[0.12em] text-white/60 hover:text-white"
                      >
                        Clear
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            )}

            {!image && (
              <button
                type="button"
                onClick={onLoadSample}
                className="flex w-full items-center justify-center gap-2 border border-white/25 py-2 text-[11px] uppercase tracking-[0.12em] text-white/85 transition-colors hover:border-white hover:bg-white hover:text-black"
              >
                <Sparkles className="h-3.5 w-3.5" />
                <span>Load Studio Sample</span>
              </button>
            )}
          </section>

          <div className="h-px bg-white/10" />

          {/* 2. CHARACTER SETTINGS */}
          <section className="space-y-3.5">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/55">
              02 / Character Set
            </h2>

            <div className="grid grid-cols-4 border border-white/20">
              {caseModes.map((mode) => {
                const active = settings.caseMode === mode.id;
                return (
                  <button
                    key={mode.id}
                    type="button"
                    onClick={() => onUpdateSettings('caseMode', mode.id)}
                    className={`py-1.5 text-[11px] transition-colors ${
                      active
                        ? 'bg-white font-semibold text-black'
                        : 'bg-black text-white/70 hover:text-white'
                    }`}
                  >
                    {mode.label}
                  </button>
                );
              })}
            </div>

            {settings.caseMode === 'custom' && (
              <div className="space-y-1.5">
                <label className="block text-[10px] uppercase tracking-[0.12em] text-white/60">
                  Custom Alphabet (A–Z / a–z only)
                </label>
                <input
                  type="text"
                  value={settings.customAlphabet}
                  onChange={(e) => handleCustomInput(e.target.value)}
                  placeholder="ABCDEFGHIJKLMNOPQRSTUVWXYZ"
                  spellCheck={false}
                  autoComplete="off"
                  className="w-full border border-white/30 bg-black px-2.5 py-1.5 text-xs tracking-[0.14em] text-white placeholder:text-white/30 focus:border-white focus:outline-none"
                />
                {customWarning && (
                  <p className="text-[10px] text-white/65">
                    Only English letters A–Z / a–z are permitted.
                  </p>
                )}
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] text-white/75">Distribution</span>
                {settings.distribution === 'randomized' && (
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateSettings(
                        'randomSeed',
                        Math.floor(Math.random() * 100000)
                      )
                    }
                    className="inline-flex items-center gap-1 text-[10px] uppercase tracking-[0.1em] text-white/70 hover:text-white"
                  >
                    <Shuffle className="h-3 w-3" />
                    <span>Reseed</span>
                  </button>
                )}
              </div>
              <div className="grid grid-cols-2 border border-white/20">
                <button
                  type="button"
                  onClick={() => onUpdateSettings('distribution', 'consistent')}
                  className={`py-1.5 text-[11px] transition-colors ${
                    settings.distribution === 'consistent'
                      ? 'bg-white font-semibold text-black'
                      : 'bg-black text-white/70 hover:text-white'
                  }`}
                >
                  Consistent
                </button>
                <button
                  type="button"
                  onClick={() => onUpdateSettings('distribution', 'randomized')}
                  className={`py-1.5 text-[11px] transition-colors ${
                    settings.distribution === 'randomized'
                      ? 'bg-white font-semibold text-black'
                      : 'bg-black text-white/70 hover:text-white'
                  }`}
                >
                  Randomized
                </button>
              </div>
            </div>
          </section>

          <div className="h-px bg-white/10" />

          {/* 3. IMAGE & TYPOGRAPHY ADJUSTMENTS */}
          <section className="space-y-3.5">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/55">
              03 / Image &amp; Grid
            </h2>

            <SliderRow
              label="Character Density"
              valueDisplay={`${Math.round(settings.density * 100)}%`}
              value={settings.density}
              min={0.15}
              max={1.0}
              step={0.01}
              onChange={(v) => onUpdateSettings('density', v)}
            />

            <SliderRow
              label="Image Resolution"
              valueDisplay={`${settings.resolution} cols`}
              value={settings.resolution}
              min={60}
              max={280}
              step={5}
              onChange={(v) => onUpdateSettings('resolution', v)}
            />

            <SliderRow
              label="Detail Preservation"
              valueDisplay={`${Math.round(settings.detailLevel * 100)}%`}
              value={settings.detailLevel}
              min={0}
              max={1}
              step={0.01}
              onChange={(v) => onUpdateSettings('detailLevel', v)}
            />

            <SliderRow
              label="Brightness"
              valueDisplay={`${settings.brightness >= 0 ? '+' : ''}${Math.round(
                settings.brightness * 100
              )}`}
              value={settings.brightness}
              min={-0.5}
              max={0.5}
              step={0.01}
              onChange={(v) => onUpdateSettings('brightness', v)}
            />

            <SliderRow
              label="Contrast"
              valueDisplay={`${settings.contrast.toFixed(2)}×`}
              value={settings.contrast}
              min={0.4}
              max={2.6}
              step={0.02}
              onChange={(v) => onUpdateSettings('contrast', v)}
            />

            <SliderRow
              label="Font Size"
              valueDisplay={`${settings.fontSize.toFixed(1)} px`}
              value={settings.fontSize}
              min={5}
              max={18}
              step={0.5}
              onChange={(v) => onUpdateSettings('fontSize', v)}
            />

            <SliderRow
              label="Character Spacing"
              valueDisplay={`${settings.letterSpacing.toFixed(1)} px`}
              value={settings.letterSpacing}
              min={-1}
              max={6}
              step={0.25}
              onChange={(v) => onUpdateSettings('letterSpacing', v)}
            />
          </section>

          <div className="h-px bg-white/10" />

          {/* 4. MAGNIFIER SETTINGS */}
          <section className="space-y-3.5">
            <h2 className="text-[10px] font-semibold uppercase tracking-[0.2em] text-white/55">
              04 / Optical Magnifier
            </h2>

            <SliderRow
              label="Zoom Level"
              valueDisplay={`${settings.magnifierZoom.toFixed(1)}×`}
              value={settings.magnifierZoom}
              min={1}
              max={8}
              step={0.25}
              onChange={(v) => onUpdateSettings('magnifierZoom', v)}
            />

            <SliderRow
              label="Lens Diameter"
              valueDisplay={`${Math.round(settings.lensDiameter)} px`}
              value={settings.lensDiameter}
              min={100}
              max={360}
              step={10}
              onChange={(v) => onUpdateSettings('lensDiameter', v)}
            />

            <SliderRow
              label="Tracking Smoothness"
              valueDisplay={`${Math.round(settings.cursorSmoothness * 100)}%`}
              value={settings.cursorSmoothness}
              min={0.06}
              max={1.0}
              step={0.02}
              onChange={(v) => onUpdateSettings('cursorSmoothness', v)}
            />
          </section>

          {/* 5. RESET */}
          <div className="pt-1">
            <button
              type="button"
              onClick={onResetSettings}
              disabled={isDefaultSettings}
              className="flex w-full items-center justify-center gap-2 border border-white/25 py-2 text-[11px] uppercase tracking-[0.14em] text-white transition-colors hover:border-white hover:bg-white hover:text-black disabled:cursor-not-allowed disabled:opacity-35 disabled:hover:bg-black disabled:hover:text-white"
            >
              <RotateCcw className="h-3.5 w-3.5" />
              <span>Reset All Settings</span>
            </button>
          </div>

          <div className="flex items-center gap-2 border-t border-white/10 pt-3 text-[10px] leading-relaxed text-white/45">
            <ImageIcon className="h-3.5 w-3.5 shrink-0" />
            <span>100% browser-side processing. Zero uploads leave your device.</span>
          </div>
        </div>
      </aside>
    </>
  );
};
