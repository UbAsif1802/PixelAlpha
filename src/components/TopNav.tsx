import React from 'react';
import { SlidersHorizontal, Upload } from 'lucide-react';

interface TopNavProps {
  hasImage: boolean;
  onTriggerUpload: () => void;
  onToggleMobileSidebar: () => void;
  mobileSidebarOpen: boolean;
}

export const TopNav: React.FC<TopNavProps> = ({
  hasImage,
  onTriggerUpload,
  onToggleMobileSidebar,
  mobileSidebarOpen,
}) => {
  return (
    <header className="flex h-14 shrink-0 items-center justify-between border-b border-white/15 bg-black px-4 md:px-6">
      <div className="flex items-baseline gap-3">
        <span className="text-sm font-semibold tracking-[0.22em] text-white md:text-base">
          LETTERPIXEL
        </span>
        <span className="hidden text-[11px] tracking-[0.12em] text-white/55 sm:inline">
          Interactive Typography Studio
        </span>
      </div>

      <div className="flex items-center gap-2.5">
        <button
          type="button"
          onClick={onToggleMobileSidebar}
          className="inline-flex items-center gap-1.5 border border-white/25 bg-black px-3 py-1.5 text-[11px] uppercase tracking-[0.12em] text-white transition-colors hover:border-white hover:bg-white hover:text-black lg:hidden"
          aria-expanded={mobileSidebarOpen}
          aria-label="Toggle studio controls"
        >
          <SlidersHorizontal className="h-3.5 w-3.5" />
          <span>Controls</span>
        </button>

        <button
          type="button"
          onClick={onTriggerUpload}
          className="inline-flex items-center gap-2 border border-white bg-white px-3.5 py-1.5 text-[11px] font-medium uppercase tracking-[0.14em] text-black transition-colors hover:bg-black hover:text-white"
        >
          <Upload className="h-3.5 w-3.5" />
          <span>{hasImage ? 'Replace Image' : 'Upload Image'}</span>
        </button>
      </div>
    </header>
  );
};
