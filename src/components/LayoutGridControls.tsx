import {
  AlignCenter,
  AlignLeft,
  Columns2,
  RotateCcw,
  Ruler,
  X,
} from 'lucide-react';
import { MONTH_ALIAS_PRESETS } from '../data/calendar2027';
import type {
  CalendarConfig,
  CellAlign,
  GridBorderStyle,
  HeaderAlign,
  MonthAliasPresetId,
} from '../types/calendar';

interface LayoutGridControlsProps {
  config: CalendarConfig;
  showGuides: boolean;
  onToggleGuides: () => void;
  onUpdateConfig: (patch: Partial<CalendarConfig>) => void;
  onClose?: () => void;
}

export function LayoutGridControls({
  config,
  showGuides,
  onToggleGuides,
  onUpdateConfig,
  onClose,
}: LayoutGridControlsProps) {
  const resetLayout = () => {
    onUpdateConfig({
      headerAlign: 'center',
      cellAlign: 'center',
      gridBorderStyle: 'auto',
      gridGapMm: 0,
      rowHeightScale: 1,
      sectionGapScale: 1,
    });
  };

  const headerOptions: { id: HeaderAlign; label: string; icon: typeof AlignCenter }[] = [
    { id: 'center', label: '置中對稱', icon: AlignCenter },
    { id: 'left', label: '靠左編排', icon: AlignLeft },
    { id: 'split', label: '左右分散', icon: Columns2 },
  ];

  const cellOptions: { id: CellAlign; label: string }[] = [
    { id: 'center', label: '置中對齊' },
    { id: 'left', label: '左上筆記' },
  ];

  const borderOptions: { id: GridBorderStyle; label: string }[] = [
    { id: 'auto', label: '依風格' },
    { id: 'none', label: '無格線' },
    { id: 'rows', label: '橫線' },
    { id: 'full', label: '全格線' },
  ];

  const isEmbedded = !onClose;

  return (
    <div
      className={
        isEmbedded
          ? 'space-y-4 text-xs text-zinc-200 w-full'
          : 'bg-[#141418]/95 backdrop-blur-xl border border-white/15 rounded-[12px] shadow-2xl p-4 space-y-4 text-xs text-zinc-200 w-full sm:w-[340px]'
      }
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-white/[0.08]">
        <span className="font-semibold text-white">
          {isEmbedded ? '板塊與格線設定' : '排版對齊與格線微調'}
        </span>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={resetLayout}
            className="text-[11px] text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer"
          >
            <RotateCcw className="w-3 h-3" />
            <span>重設</span>
          </button>
          {onClose && (
            <button
              type="button"
              onClick={onClose}
              className="p-1 rounded-md hover:bg-white/10 text-zinc-400 hover:text-white cursor-pointer"
              aria-label="關閉排版面板"
            >
              <X className="w-3.5 h-3.5" />
            </button>
          )}
        </div>
      </div>

      {/* 1. Header & Footer Alignment */}
      <div className="space-y-1.5">
        <div className="text-zinc-400 font-medium">標題與頁尾對齊</div>
        <div className="grid grid-cols-3 gap-1.5">
          {headerOptions.map((opt) => {
            const Icon = opt.icon;
            const active = config.headerAlign === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateConfig({ headerAlign: opt.id })}
                className={`min-h-[36px] px-2 py-1.5 rounded-lg border text-[11px] font-medium flex items-center justify-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white text-zinc-950 border-white'
                    : 'bg-white/[0.04] text-zinc-300 border-white/[0.08] hover:bg-white/[0.08]'
                }`}
              >
                <Icon className="w-3.5 h-3.5 shrink-0" />
                <span>{opt.label}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* 2. Date Cell Alignment */}
      <div className="space-y-1.5">
        <div className="text-zinc-400 font-medium">格內日期對齊</div>
        <div className="grid grid-cols-2 gap-1.5">
          {cellOptions.map((opt) => {
            const active = config.cellAlign === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateConfig({ cellAlign: opt.id })}
                className={`min-h-[36px] px-2.5 py-1.5 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white text-zinc-950 border-white'
                    : 'bg-white/[0.04] text-zinc-300 border-white/[0.08] hover:bg-white/[0.08]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 3. Grid Border Style */}
      <div className="space-y-1.5">
        <div className="text-zinc-400 font-medium">格線樣式</div>
        <div className="grid grid-cols-4 gap-1">
          {borderOptions.map((opt) => {
            const active = config.gridBorderStyle === opt.id;
            return (
              <button
                key={opt.id}
                type="button"
                onClick={() => onUpdateConfig({ gridBorderStyle: opt.id })}
                className={`min-h-[34px] px-1.5 py-1 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white text-zinc-950 border-white'
                    : 'bg-white/[0.04] text-zinc-300 border-white/[0.08] hover:bg-white/[0.08]'
                }`}
              >
                {opt.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 4. Grid Spacing Sliders */}
      <div className="space-y-3 pt-2 border-t border-white/[0.08]">
        <div className="space-y-1">
          <div className="flex justify-between">
            <span className="text-zinc-400">格線間距</span>
            <span className="tabular-nums text-zinc-200">{config.gridGapMm.toFixed(1)} mm</span>
          </div>
          <input
            type="range"
            min={0}
            max={2.4}
            step={0.2}
            value={config.gridGapMm}
            onChange={(e) => onUpdateConfig({ gridGapMm: Number(e.target.value) })}
            className="w-full accent-white cursor-pointer"
            aria-label="格線間距"
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between">
            <span className="text-zinc-400">日期列高倍率</span>
            <span className="tabular-nums text-zinc-200">{config.rowHeightScale.toFixed(2)}×</span>
          </div>
          <input
            type="range"
            min={0.85}
            max={1.15}
            step={0.05}
            value={config.rowHeightScale}
            onChange={(e) => onUpdateConfig({ rowHeightScale: Number(e.target.value) })}
            className="w-full accent-white cursor-pointer"
            aria-label="日期列高倍率"
          />
        </div>

        <div className="space-y-1">
          <div className="flex justify-between">
            <span className="text-zinc-400">區塊垂直留白</span>
            <span className="tabular-nums text-zinc-200">{config.sectionGapScale.toFixed(1)}×</span>
          </div>
          <input
            type="range"
            min={0.7}
            max={1.4}
            step={0.1}
            value={config.sectionGapScale}
            onChange={(e) => onUpdateConfig({ sectionGapScale: Number(e.target.value) })}
            className="w-full accent-white cursor-pointer"
            aria-label="區塊垂直留白"
          />
        </div>
      </div>

      {/* 5. Date Cell Sub-labels & Icons */}
      <div className="space-y-1.5 pt-2 border-t border-white/[0.08]">
        <div className="text-zinc-400 font-medium">日期格下方顯示項目</div>
        <div className="grid grid-cols-3 gap-1.5">
          {[
            { key: 'showLunar' as const, label: '農曆日期', value: config.showLunar },
            { key: 'showSolarTerms' as const, label: '二十四節氣', value: config.showSolarTerms },
            { key: 'showMoonPhase' as const, label: '月相圖示', value: config.showMoonPhase },
          ].map((item) => (
            <button
              key={item.key}
              type="button"
              onClick={() => onUpdateConfig({ [item.key]: !item.value })}
              className={`min-h-[34px] px-2 py-1 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                item.value
                  ? 'bg-white text-zinc-950 border-white'
                  : 'bg-white/[0.04] text-zinc-400 border-white/[0.08] hover:bg-white/[0.08] hover:text-zinc-200'
              }`}
            >
              {item.label}
            </button>
          ))}
        </div>
      </div>

      {/* 6. Quick Lunar Month Alias Switcher */}
      <div className="space-y-1.5 pt-2 border-t border-white/[0.08]">
        <div className="text-zinc-400 font-medium">農曆月份雅稱</div>
        <div className="grid grid-cols-3 gap-1">
          {(
            [
              { id: 'floral', label: '花月(端月)' },
              { id: 'zhi', label: '地支(寅月)' },
              { id: 'lulu', label: '律呂(太簇)' },
              { id: 'season', label: '季節(孟春)' },
              { id: 'poetic', label: '節令(新正)' },
              { id: 'none', label: '不顯示' },
            ] as { id: Exclude<MonthAliasPresetId, 'custom'>; label: string }[]
          ).map((item) => {
            const active = config.monthAliasPreset === item.id;
            return (
              <button
                key={item.id}
                type="button"
                onClick={() =>
                  onUpdateConfig({
                    monthAliasPreset: item.id,
                    monthAliases: [...MONTH_ALIAS_PRESETS[item.id].values],
                  })
                }
                className={`min-h-[32px] px-1.5 py-1 rounded-lg border text-[10px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                  active
                    ? 'bg-white text-zinc-950 border-white'
                    : 'bg-white/[0.04] text-zinc-300 border-white/[0.08] hover:bg-white/[0.08]'
                }`}
              >
                {item.label}
              </button>
            );
          })}
        </div>
      </div>

      {/* 7. Preview Safe Guides Toggle */}
      <div className="pt-2 border-t border-white/[0.08]">
        <label className="flex items-center justify-between py-1 cursor-pointer">
          <span className="flex items-center gap-1.5 text-zinc-300">
            <Ruler className="w-3.5 h-3.5 text-zinc-400" />
            <span>顯示對齊與安全邊距參考線</span>
          </span>
          <input
            type="checkbox"
            checked={showGuides}
            onChange={onToggleGuides}
            className="w-4 h-4 accent-white cursor-pointer"
          />
        </label>
      </div>
    </div>
  );
}
