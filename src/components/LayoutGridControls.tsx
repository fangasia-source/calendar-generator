import {
  AlignCenter,
  AlignLeft,
  ChevronDown,
  Columns2,
  RectangleHorizontal,
  RectangleVertical,
  RotateCcw,
  Ruler,
  Smartphone,
  X,
} from 'lucide-react';
import { useState } from 'react';
import { MONTH_ALIAS_PRESETS } from '../data/calendar2027';
import type {
  CalendarConfig,
  CellAlign,
  GridBorderStyle,
  HeaderAlign,
  MonthAliasPresetId,
  PaperSizeId,
} from '../types/calendar';
import { getPaperDimensions } from '../utils/sheetLayout';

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
  const [sizeOpen, setSizeOpen] = useState(false);
  const [sizePickerOpen, setSizePickerOpen] = useState(false);
  const [alignOpen, setAlignOpen] = useState(false);
  const [spacingOpen, setSpacingOpen] = useState(false);
  const [displayOpen, setDisplayOpen] = useState(false);

  const dims = getPaperDimensions(config.size, config.orientation);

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

  const headerSummaryMap: Record<HeaderAlign, string> = {
    center: '置中',
    left: '靠左',
    split: '分散',
  };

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

  const borderSummaryMap: Record<GridBorderStyle, string> = {
    auto: '依風格',
    none: '無格線',
    rows: '橫線',
    full: '全格線',
  };

  const isEmbedded = !onClose;

  return (
    <div
      className={
        isEmbedded
          ? 'space-y-2 text-xs text-zinc-200 w-full'
          : 'bg-[#141418] border border-white/15 rounded-[12px] shadow-2xl p-4 space-y-2.5 text-xs text-zinc-200 w-full sm:w-[330px]'
      }
    >
      {/* Header */}
      <div className="flex items-center justify-between pb-2 border-b border-white/[0.08]">
        <span className="font-semibold text-white">
          {isEmbedded ? '板塊與格線設定' : '排版與格線'}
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

      <div className="divide-y divide-white/[0.08] rounded-[12px] border border-white/[0.08] bg-white/[0.025] overflow-hidden">
        {/* 1. Orientation-first Paper Size (Default Collapsed) */}
        <div>
          <button
            type="button"
            aria-expanded={sizeOpen}
            onClick={() => {
              setSizeOpen((prev) => {
                const next = !prev;
                if (!next) setSizePickerOpen(false);
                return next;
              });
            }}
            className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-white/[0.03] cursor-pointer"
          >
            <span className="font-medium text-zinc-100 whitespace-nowrap">版型尺寸</span>
            <span className="flex items-center gap-1 text-[11px] text-zinc-400 min-w-0">
              <span className="truncate tabular-nums">{dims.label}</span>
              <ChevronDown
                className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                  sizeOpen ? 'rotate-180' : ''
                }`}
              />
            </span>
          </button>

          {sizeOpen && (
            <div className="px-3.5 pb-3 pt-1 space-y-2.5">
              <div className="space-y-1">
                <div className="text-[10px] text-zinc-400">① 選擇方向</div>
                <div className="grid grid-cols-2 gap-1.5">
                  <button
                    type="button"
                    aria-pressed={config.orientation === 'portrait'}
                    onClick={() => {
                      onUpdateConfig({ orientation: 'portrait' });
                      setSizePickerOpen(true);
                    }}
                    className={`min-h-[34px] px-2 py-1 rounded-lg border text-[11px] font-medium flex items-center justify-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                      config.orientation === 'portrait'
                        ? 'bg-white text-zinc-950 border-white'
                        : 'bg-white/[0.04] text-zinc-300 border-white/[0.08] hover:bg-white/[0.08]'
                    }`}
                  >
                    <RectangleVertical className="w-3.5 h-3.5 shrink-0" />
                    <span>直式版面</span>
                  </button>
                  <button
                    type="button"
                    aria-pressed={config.orientation === 'landscape'}
                    onClick={() => {
                      onUpdateConfig({ orientation: 'landscape' });
                      setSizePickerOpen(true);
                    }}
                    className={`min-h-[34px] px-2 py-1 rounded-lg border text-[11px] font-medium flex items-center justify-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                      config.orientation === 'landscape'
                        ? 'bg-white text-zinc-950 border-white'
                        : 'bg-white/[0.04] text-zinc-300 border-white/[0.08] hover:bg-white/[0.08]'
                    }`}
                  >
                    <RectangleHorizontal className="w-3.5 h-3.5 shrink-0" />
                    <span>橫式版面</span>
                  </button>
                </div>
              </div>

              <div className="pt-1.5 border-t border-white/[0.06] space-y-1.5">
                <button
                  type="button"
                  aria-expanded={sizePickerOpen}
                  onClick={() => setSizePickerOpen((prev) => !prev)}
                  className="w-full py-0.5 flex items-center justify-between text-[10px] text-zinc-400 hover:text-zinc-200 cursor-pointer"
                >
                  <span>② 選擇尺寸</span>
                  <span className="flex items-center gap-1 tabular-nums text-zinc-300">
                    <span>{dims.dimensionsText}</span>
                    <ChevronDown
                      className={`w-3 h-3 transition-transform ${
                        sizePickerOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </span>
                </button>

                {sizePickerOpen && (
                  <div className="grid grid-cols-2 gap-1.5">
                    {(['A4', 'A5', 'A6', 'MOBILE'] as PaperSizeId[]).map((sizeId) => {
                      const sizeDims = getPaperDimensions(sizeId, config.orientation);
                      const active = config.size === sizeId;
                      return (
                        <button
                          key={sizeId}
                          type="button"
                          onClick={() => onUpdateConfig({ size: sizeId })}
                          className={`min-h-[36px] px-2 py-1 rounded-lg border text-[11px] font-medium flex items-center justify-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                            active
                              ? 'bg-white text-zinc-950 border-white'
                              : 'bg-white/[0.04] text-zinc-300 border-white/[0.08] hover:bg-white/[0.08]'
                          }`}
                        >
                          {sizeId === 'MOBILE' && <Smartphone className="w-3 h-3 shrink-0" />}
                          <span>{sizeDims.label}</span>
                        </button>
                      );
                    })}
                  </div>
                )}
              </div>
            </div>
          )}
        </div>

        {/* 2. Alignment & Grid Style (Default Collapsed) */}
        <div>
          <button
            type="button"
            aria-expanded={alignOpen}
            onClick={() => setAlignOpen((prev) => !prev)}
            className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-white/[0.03] cursor-pointer"
          >
            <span className="font-medium text-zinc-100 whitespace-nowrap">對齊與格線</span>
            <span className="flex items-center gap-1 text-[11px] text-zinc-400">
              <span>
                {headerSummaryMap[config.headerAlign]} · {borderSummaryMap[config.gridBorderStyle]}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                  alignOpen ? 'rotate-180' : ''
                }`}
              />
            </span>
          </button>

          {alignOpen && (
            <div className="px-3.5 pb-3 pt-1 space-y-2.5">
              <div className="space-y-1">
                <div className="text-[10px] text-zinc-400">標題與頁尾對齊</div>
                <div className="grid grid-cols-3 gap-1">
                  {headerOptions.map((opt) => {
                    const Icon = opt.icon;
                    const active = config.headerAlign === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateConfig({ headerAlign: opt.id })}
                        className={`min-h-[34px] px-1.5 py-1 rounded-lg border text-[11px] font-medium flex items-center justify-center gap-1 transition-colors whitespace-nowrap cursor-pointer ${
                          active
                            ? 'bg-white text-zinc-950 border-white'
                            : 'bg-white/[0.04] text-zinc-300 border-white/[0.08] hover:bg-white/[0.08]'
                        }`}
                      >
                        <Icon className="w-3 h-3 shrink-0" />
                        <span>{opt.label}</span>
                      </button>
                    );
                  })}
                </div>
              </div>

              <div className="space-y-1">
                <div className="text-[10px] text-zinc-400">格內日期對齊</div>
                <div className="grid grid-cols-2 gap-1.5">
                  {cellOptions.map((opt) => {
                    const active = config.cellAlign === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateConfig({ cellAlign: opt.id })}
                        className={`min-h-[34px] px-2 py-1 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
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

              <div className="space-y-1">
                <div className="text-[10px] text-zinc-400">格線樣式</div>
                <div className="grid grid-cols-4 gap-1">
                  {borderOptions.map((opt) => {
                    const active = config.gridBorderStyle === opt.id;
                    return (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => onUpdateConfig({ gridBorderStyle: opt.id })}
                        className={`min-h-[32px] px-1 py-1 rounded-lg border text-[10px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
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
            </div>
          )}
        </div>

        {/* 3. Spacing Sliders (Default Collapsed) */}
        <div>
          <button
            type="button"
            aria-expanded={spacingOpen}
            onClick={() => setSpacingOpen((prev) => !prev)}
            className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-white/[0.03] cursor-pointer"
          >
            <span className="font-medium text-zinc-100 whitespace-nowrap">間距與列高</span>
            <span className="flex items-center gap-1 text-[11px] text-zinc-400 tabular-nums">
              <span>
                {config.gridGapMm.toFixed(1)}mm · {config.rowHeightScale.toFixed(2)}×
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                  spacingOpen ? 'rotate-180' : ''
                }`}
              />
            </span>
          </button>

          {spacingOpen && (
            <div className="px-3.5 pb-3 pt-1 space-y-2.5">
              <div className="space-y-1">
                <div className="flex justify-between text-[11px]">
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
                <div className="flex justify-between text-[11px]">
                  <span className="text-zinc-400">日期列高倍率</span>
                  <span className="tabular-nums text-zinc-200">
                    {config.rowHeightScale.toFixed(2)}×
                  </span>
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
                <div className="flex justify-between text-[11px]">
                  <span className="text-zinc-400">區塊垂直留白</span>
                  <span className="tabular-nums text-zinc-200">
                    {config.sectionGapScale.toFixed(1)}×
                  </span>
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
          )}
        </div>

        {/* 4. Sub-labels & Poetic Month Aliases (Default Collapsed) */}
        <div>
          <button
            type="button"
            aria-expanded={displayOpen}
            onClick={() => setDisplayOpen((prev) => !prev)}
            className="w-full px-3.5 py-2.5 flex items-center justify-between gap-2 text-left hover:bg-white/[0.03] cursor-pointer"
          >
            <span className="font-medium text-zinc-100 whitespace-nowrap">農曆與雅稱</span>
            <span className="flex items-center gap-1 text-[11px] text-zinc-400 min-w-0">
              <span className="truncate">
                {config.monthAliasPreset === 'custom'
                  ? '自選'
                  : MONTH_ALIAS_PRESETS[config.monthAliasPreset].label}
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 shrink-0 transition-transform ${
                  displayOpen ? 'rotate-180' : ''
                }`}
              />
            </span>
          </button>

          {displayOpen && (
            <div className="px-3.5 pb-3 pt-1 space-y-2.5">
              <div className="grid grid-cols-3 gap-1">
                {[
                  { key: 'showLunar' as const, label: '農曆日期', value: config.showLunar },
                  { key: 'showSolarTerms' as const, label: '二十四節氣', value: config.showSolarTerms },
                  { key: 'showMoonPhase' as const, label: '月相圖示', value: config.showMoonPhase },
                ].map((item) => (
                  <button
                    key={item.key}
                    type="button"
                    onClick={() => onUpdateConfig({ [item.key]: !item.value })}
                    className={`min-h-[32px] px-1.5 py-1 rounded-lg border text-[10px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      item.value
                        ? 'bg-white text-zinc-950 border-white'
                        : 'bg-white/[0.04] text-zinc-400 border-white/[0.08] hover:bg-white/[0.08] hover:text-zinc-200'
                    }`}
                  >
                    {item.label}
                  </button>
                ))}
              </div>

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
                      className={`min-h-[30px] px-1.5 py-1 rounded-lg border text-[10px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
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
          )}
        </div>
      </div>

      {/* Preview Safe Guides Toggle */}
      <label className="flex items-center justify-between px-1 pt-1 cursor-pointer">
        <span className="flex items-center gap-1.5 text-zinc-300">
          <Ruler className="w-3.5 h-3.5 text-zinc-400" />
          <span>對齊與安全邊距參考線</span>
        </span>
        <input
          type="checkbox"
          checked={showGuides}
          onChange={onToggleGuides}
          className="w-4 h-4 accent-white cursor-pointer"
        />
      </label>
    </div>
  );
}
