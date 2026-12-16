import { Printer } from 'lucide-react';
import type { ViewMode } from '../types/calendar';

interface TopBarProps {
  viewMode: ViewMode;
  onChangeViewMode: (mode: ViewMode) => void;
  onOpenCropActive: () => void;
  onShareLink: () => void;
  onOpenExportPreview: () => void;
}

export function TopBar({
  viewMode,
  onChangeViewMode,
  onOpenCropActive,
  onShareLink,
  onOpenExportPreview,
}: TopBarProps) {
  return (
    <header className="no-print sticky top-0 z-30 h-14 px-4 sm:px-6 bg-[#0A0A0C]/85 backdrop-blur-xl border-b border-white/[0.08] flex items-center justify-between gap-8">
      {/* Zone 1: Single-element Brand Wordmark */}
      <span className="text-base font-semibold tracking-tight text-white whitespace-nowrap shrink-0">
        2027 客製桌曆
      </span>

      {/* Zone 2: Concise single-line navigation links */}
      <nav
        aria-label="檢視與工具"
        className="hidden md:flex items-center gap-6 text-xs font-medium text-zinc-400"
      >
        <button
          type="button"
          onClick={() => onChangeViewMode('grid')}
          className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b ${
            viewMode === 'grid'
              ? 'text-white border-white'
              : 'border-transparent hover:text-zinc-200'
          }`}
        >
          總覽檢視
        </button>
        <button
          type="button"
          onClick={() => onChangeViewMode('single')}
          className={`py-1 transition-colors whitespace-nowrap shrink-0 cursor-pointer border-b ${
            viewMode === 'single'
              ? 'text-white border-white'
              : 'border-transparent hover:text-zinc-200'
          }`}
        >
          單頁細看
        </button>
        <button
          type="button"
          onClick={onOpenCropActive}
          className="py-1 border-b border-transparent hover:text-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          圖片裁切
        </button>
        <button
          type="button"
          onClick={onShareLink}
          className="py-1 border-b border-transparent hover:text-zinc-200 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          分享設定
        </button>
      </nav>

      {/* Zone 3: Primary CTA */}
      <div className="flex items-center shrink-0">
        <button
          type="button"
          onClick={onOpenExportPreview}
          className="min-h-[38px] px-4 py-2 rounded-[10px] bg-white text-zinc-950 hover:bg-zinc-200 text-xs font-semibold flex items-center gap-1.5 transition-colors whitespace-nowrap shrink-0 cursor-pointer"
        >
          <Printer className="w-3.5 h-3.5" />
          <span>預覽與輸出</span>
        </button>
      </div>
    </header>
  );
}
