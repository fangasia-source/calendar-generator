import {
  AlertTriangle,
  ArrowLeft,
  ArrowRight,
  CalendarPlus,
  Check,
  CheckCircle2,
  ChevronDown,
  Crop,
  Download,
  Eye,
  FileText,
  Grid2X2,
  Image as ImageIcon,
  Link2,
  Palette,
  Pencil,
  Printer,
  RectangleHorizontal,
  RectangleVertical,
  RotateCcw,
  Smartphone,
  Sparkles,
  Trash2,
  Type,
  Upload,
} from 'lucide-react';
import { useRef, useState } from 'react';
import {
  ACCENT_PRESETS,
  CALENDAR_STYLES,
  DEFAULT_BLESSINGS,
  FONT_PAIRINGS,
  MONTH_ALIAS_OPTIONS,
  MONTH_ALIAS_PRESETS,
  PAPER_SIZES,
} from '../data/calendar2027';
import type {
  CalendarConfig,
  EventCategory,
  FontId,
  MonthAliasPresetId,
  PaperSizeId,
  PhotoSlot,
  StyleId,
  WizardStep,
} from '../types/calendar';
import { getPaperDimensions } from '../utils/sheetLayout';
import { BottomSheet } from './BottomSheet';
import { CapsulePageStrip } from './CapsulePageStrip';
import { CroppedImage } from './CroppedImage';

interface ControlSidebarProps {
  currentStep: WizardStep;
  onChangeStep: (step: WizardStep) => void;
  config: CalendarConfig;
  photos: PhotoSlot[];
  activeMonth: number; // 0..11
  processing: boolean;
  exportingPng: boolean;
  onUpdateConfig: (patch: Partial<CalendarConfig>) => void;
  onSelectStyle: (styleId: StyleId) => void;
  onSelectFont: (fontId: FontId) => void;
  onSelectMonth: (monthIndex: number) => void;
  onPreviewCover: () => void;
  onOpenCropModal: (monthIndex: number) => void;
  onTriggerBulkUpload: () => void;
  onTriggerSingleUpload: (monthIndex: number) => void;
  onUpdatePhoto: (monthIndex: number, patch: Partial<PhotoSlot>) => void;
  onLoadSamplePhotos: () => void;
  onClearAllPhotos: () => void;
  onUpdateBlessing: (monthIndex: number, value: string) => void;
  onResetBlessings: () => void;
  onResetAll: () => void;
  onOpenExportPreview: () => void;
  onPrint: () => void;
  onDownloadActivePng: () => void;
  onShareLink: () => void;
  onOpenDateEventModal: (month: number, day: number) => void;
  onDeleteCustomEvent: (month: number, day: number) => void;
}

const STEP_META: Record<
  WizardStep,
  { short: string; title: string; nextLabel: string; icon: typeof Palette }
> = {
  1: {
    short: '風格',
    title: '選擇紙張、版型與字型',
    nextLabel: '下一步：匯入照片',
    icon: Palette,
  },
  2: {
    short: '照片',
    title: '匯入 12 張照片與裁切',
    nextLabel: '下一步：封面文字',
    icon: ImageIcon,
  },
  3: {
    short: '文字',
    title: '設定封面、署名與祝語',
    nextLabel: '下一步：預覽輸出',
    icon: Type,
  },
  4: {
    short: '輸出',
    title: '印前檢查與匯出分享',
    nextLabel: '開啟全頁預覽視窗',
    icon: Printer,
  },
};

export function ControlSidebar({
  currentStep,
  onChangeStep,
  config,
  photos,
  activeMonth,
  processing,
  exportingPng,
  onUpdateConfig,
  onSelectStyle,
  onSelectFont,
  onSelectMonth,
  onPreviewCover,
  onOpenCropModal,
  onTriggerBulkUpload,
  onTriggerSingleUpload,
  onUpdatePhoto,
  onLoadSamplePhotos,
  onClearAllPhotos,
  onUpdateBlessing,
  onResetBlessings,
  onResetAll,
  onOpenExportPreview,
  onPrint,
  onDownloadActivePng,
  onShareLink,
  onOpenDateEventModal,
  onDeleteCustomEvent,
}: ControlSidebarProps) {
  const [sizeOpen, setSizeOpen] = useState(false);
  const [sizePickerOpen, setSizePickerOpen] = useState(false);
  const [styleOpen, setStyleOpen] = useState(false);
  const [fontOpen, setFontOpen] = useState(false);
  const [colorOpen, setColorOpen] = useState(false);
  const [step1AliasOpen, setStep1AliasOpen] = useState(false);
  const [advancedPaperOpen, setAdvancedPaperOpen] = useState(false);
  const [photoPositionOpen, setPhotoPositionOpen] = useState(false);
  const [allMonthsSheetOpen, setAllMonthsSheetOpen] = useState(false);
  const [step3AliasSectionOpen, setStep3AliasSectionOpen] = useState(false);
  const [aliasesOpen, setAliasesOpen] = useState(false);
  const [blessingsOpen, setBlessingsOpen] = useState(false);
  const [eventsOpen, setEventsOpen] = useState(false);
  const [step4SpecsOpen, setStep4SpecsOpen] = useState(false);
  const [step4CheckOpen, setStep4CheckOpen] = useState(false);
  const [resetConfirmOpen, setResetConfirmOpen] = useState(false);
  const [composingIdx, setComposingIdx] = useState<number | null>(null);
  const scrollBodyRef = useRef<HTMLDivElement>(null);

  const paper = PAPER_SIZES[config.size];
  const dims = getPaperDimensions(config.size, config.orientation);
  const currentStyle = CALENDAR_STYLES[config.style];
  const currentFont = FONT_PAIRINGS[config.font];
  const activePhoto = photos[activeMonth];

  const activeDisplayFlags = [
    config.showLunar ? '農曆' : null,
    config.showSolarTerms ? '節氣' : null,
    config.showMoonPhase ? '月相' : null,
    config.showBlessing ? '祝語' : null,
  ].filter((item): item is string => item !== null);

  const uploadedCount = photos.filter((p) => Boolean(p.url)).length;
  const customCount = photos.filter((p) => Boolean(p.url) && !p.isSample).length;
  const lowResMonths = photos
    .map((p, idx) =>
      p.url && !p.isSample && Math.min(p.w, p.h) < paper.minPx ? idx + 1 : null
    )
    .filter((v): v is number => v !== null);
  const missingMonths = photos
    .map((p, idx) => (!p.url ? idx + 1 : null))
    .filter((v): v is number => v !== null);

  const goToStep = (step: WizardStep) => {
    onChangeStep(step);
    scrollBodyRef.current?.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const pageCount = config.includeCover ? 13 : 12;

  return (
    <aside
      aria-label="引導式桌曆設計步驟"
      className="no-print w-full lg:w-[392px] shrink-0 bg-[#121216]/85 backdrop-blur-xl border-b lg:border-b-0 lg:border-r border-white/[0.08] flex flex-col lg:h-[calc(100vh-3.5rem)] lg:sticky lg:top-14"
    >
      {/* Guided Step Progress Header */}
      <div className="p-4 border-b border-white/[0.08] space-y-3">
        <div className="flex items-center justify-between gap-2">
          <span className="text-sm font-semibold text-white truncate">
            {STEP_META[currentStep].title}
          </span>
          <span className="text-xs text-zinc-400 tabular-nums whitespace-nowrap shrink-0">
            步驟 {currentStep} / 4
          </span>
        </div>

        {/* 4-Step Interactive Progress Bar */}
        <div className="grid grid-cols-4 gap-1.5" role="tablist" aria-label="製作步驟">
          {([1, 2, 3, 4] as WizardStep[]).map((step) => {
            const meta = STEP_META[step];
            const Icon = meta.icon;
            const isCurrent = currentStep === step;
            const isCompleted = currentStep > step;

            return (
              <button
                key={step}
                type="button"
                role="tab"
                aria-selected={isCurrent}
                onClick={() => goToStep(step)}
                className={`min-h-[40px] px-2 py-1.5 rounded-[10px] text-xs font-medium flex items-center justify-center gap-1 transition-all whitespace-nowrap cursor-pointer border ${
                  isCurrent
                    ? 'bg-white text-zinc-950 border-white shadow-sm'
                    : isCompleted
                      ? 'bg-white/[0.08] text-zinc-100 border-white/[0.14] hover:bg-white/[0.12]'
                      : 'bg-white/[0.02] text-zinc-400 border-white/[0.06] hover:text-zinc-200 hover:bg-white/[0.05]'
                }`}
              >
                {isCompleted ? (
                  <Check className="w-3.5 h-3.5 shrink-0 text-emerald-400" />
                ) : (
                  <Icon className="w-3.5 h-3.5 shrink-0" />
                )}
                <span>{meta.short}</span>
              </button>
            );
          })}
        </div>
      </div>

      {/* Scrollable Step Body */}
      <div
        ref={scrollBodyRef}
        className="flex-1 overflow-y-auto p-4 pb-28 lg:pb-6 space-y-3"
      >
        {currentStep === 1 && (
          <div className="divide-y divide-white/[0.08] rounded-[12px] border border-white/[0.08] bg-white/[0.025] overflow-hidden">
            {/* 01. Orientation-first Paper Size (Default Collapsed) */}
            <section>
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
                className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
              >
                <span className="text-xs font-semibold text-zinc-100 whitespace-nowrap">
                  01. 版型尺寸
                </span>
                <span className="flex items-center gap-1.5 min-w-0 text-[11px] text-zinc-400">
                  <span className="truncate tabular-nums">
                    {dims.label} · {dims.dimensionsText}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      sizeOpen ? 'rotate-180' : ''
                    }`}
                  />
                </span>
              </button>

              {sizeOpen && (
                <div className="px-4 pb-4 pt-1 space-y-3">
                  {/* Step A: Pick Orientation First */}
                  <div className="space-y-1.5">
                    <div className="flex items-center justify-between text-[11px]">
                      <span className="text-zinc-400 font-medium">① 選擇方向</span>
                      <span className="text-zinc-500">
                        {config.orientation === 'landscape' ? '橫式雙欄' : '直式經典'}
                      </span>
                    </div>
                    <div
                      className="grid grid-cols-2 gap-1.5 p-1 rounded-[10px] bg-white/[0.04] border border-white/[0.08]"
                      role="group"
                      aria-label="版面方向"
                    >
                      <button
                        type="button"
                        aria-pressed={config.orientation === 'portrait'}
                        onClick={() => {
                          onUpdateConfig({ orientation: 'portrait' });
                          setSizePickerOpen(true);
                        }}
                        className={`min-h-[38px] px-2.5 py-1.5 rounded-[8px] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                          config.orientation === 'portrait'
                            ? 'bg-white text-zinc-950 font-semibold shadow-sm'
                            : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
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
                        className={`min-h-[38px] px-2.5 py-1.5 rounded-[8px] text-xs font-medium flex items-center justify-center gap-1.5 transition-colors whitespace-nowrap cursor-pointer ${
                          config.orientation === 'landscape'
                            ? 'bg-white text-zinc-950 font-semibold shadow-sm'
                            : 'text-zinc-300 hover:bg-white/[0.06] hover:text-white'
                        }`}
                      >
                        <RectangleHorizontal className="w-3.5 h-3.5 shrink-0" />
                        <span>橫式版面</span>
                      </button>
                    </div>
                  </div>

                  {/* Step B: Pick Size (Collapsed until orientation chosen or toggled) */}
                  <div className="pt-2 border-t border-white/[0.06] space-y-2">
                    <button
                      type="button"
                      aria-expanded={sizePickerOpen}
                      onClick={() => setSizePickerOpen((prev) => !prev)}
                      className="w-full py-1 flex items-center justify-between gap-2 text-[11px] cursor-pointer"
                    >
                      <span className="text-zinc-400 font-medium">② 選擇尺寸</span>
                      <span className="flex items-center gap-1 text-zinc-300 tabular-nums">
                        <span>{dims.shortLabel}</span>
                        <ChevronDown
                          className={`w-3.5 h-3.5 text-zinc-400 transition-transform ${
                            sizePickerOpen ? 'rotate-180' : ''
                          }`}
                        />
                      </span>
                    </button>

                    {sizePickerOpen && (
                      <div className="grid grid-cols-2 gap-2">
                        {(['A4', 'A5', 'A6', 'MOBILE'] as PaperSizeId[]).map((sizeId) => {
                          const sizeDims = getPaperDimensions(sizeId, config.orientation);
                          const active = config.size === sizeId;
                          return (
                            <button
                              key={sizeId}
                              type="button"
                              onClick={() => onUpdateConfig({ size: sizeId })}
                              className={`min-h-[46px] px-3 py-2 rounded-[10px] border text-left transition-colors cursor-pointer flex flex-col justify-center ${
                                active
                                  ? 'bg-white text-zinc-950 border-white'
                                  : 'bg-white/[0.04] text-zinc-200 border-white/[0.08] hover:bg-white/[0.08]'
                              }`}
                            >
                              <span className="text-xs font-medium flex items-center gap-1 whitespace-nowrap">
                                {sizeId === 'MOBILE' && (
                                  <Smartphone className="w-3.5 h-3.5 shrink-0" />
                                )}
                                <span>{sizeDims.label}</span>
                              </span>
                              <span
                                className={`text-[10px] tabular-nums ${
                                  active ? 'text-zinc-600' : 'text-zinc-400'
                                }`}
                              >
                                {sizeDims.dimensionsText}
                              </span>
                            </button>
                          );
                        })}
                      </div>
                    )}
                  </div>
                </div>
              )}
            </section>

            {/* 02. Calendar Visual Styles (Default Collapsed) */}
            <section>
              <button
                type="button"
                aria-expanded={styleOpen}
                onClick={() => setStyleOpen((prev) => !prev)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
              >
                <span className="text-xs font-semibold text-zinc-100 whitespace-nowrap">
                  02. 版型風格
                </span>
                <span className="flex items-center gap-2 min-w-0 text-[11px] text-zinc-400">
                  <span
                    aria-hidden="true"
                    className="w-3.5 h-3.5 rounded-full border border-white/20 shrink-0"
                    style={{ backgroundColor: currentStyle.paperBg }}
                  />
                  <span className="truncate">{currentStyle.name}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      styleOpen ? 'rotate-180' : ''
                    }`}
                  />
                </span>
              </button>

              {styleOpen && (
                <div className="px-4 pb-4 pt-1 grid grid-cols-2 gap-2">
                  {Object.values(CALENDAR_STYLES).map((st) => {
                    const selected = config.style === st.id;
                    return (
                      <button
                        key={st.id}
                        type="button"
                        onClick={() => onSelectStyle(st.id)}
                        className={`px-3 py-2.5 rounded-[10px] text-left border transition-all cursor-pointer flex items-center gap-2 ${
                          selected
                            ? 'bg-white/[0.12] border-white/40 text-white'
                            : 'bg-white/[0.03] border-white/[0.08] text-zinc-300 hover:bg-white/[0.06]'
                        }`}
                      >
                        <span
                          aria-hidden="true"
                          className="w-5 h-5 rounded-md shrink-0 border border-white/15 flex items-center justify-center"
                          style={{ backgroundColor: st.paperBg }}
                        >
                          <span
                            className="w-2 h-2 rounded-full"
                            style={{ backgroundColor: st.defaultColor }}
                          />
                        </span>
                        <span className="text-xs font-medium truncate">{st.name}</span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* 03. Typography Pairings (Default Collapsed) */}
            <section>
              <button
                type="button"
                aria-expanded={fontOpen}
                onClick={() => setFontOpen((prev) => !prev)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
              >
                <span className="text-xs font-semibold text-zinc-100 whitespace-nowrap">
                  03. 字型設計
                </span>
                <span className="flex items-center gap-1.5 min-w-0 text-[11px] text-zinc-400">
                  <span className="truncate">{currentFont.name}</span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      fontOpen ? 'rotate-180' : ''
                    }`}
                  />
                </span>
              </button>

              {fontOpen && (
                <div className="px-4 pb-4 pt-1 grid grid-cols-2 gap-2">
                  {Object.values(FONT_PAIRINGS).map((fp) => {
                    const selected = config.font === fp.id;
                    return (
                      <button
                        key={fp.id}
                        type="button"
                        onClick={() => onSelectFont(fp.id)}
                        className={`px-3 py-2.5 rounded-[10px] text-left border transition-all cursor-pointer flex items-center justify-between gap-2 ${
                          selected
                            ? 'bg-white/[0.12] border-white/40 text-white'
                            : 'bg-white/[0.03] border-white/[0.08] text-zinc-300 hover:bg-white/[0.06]'
                        }`}
                      >
                        <span className="text-xs font-medium truncate">{fp.name}</span>
                        <span
                          className="text-sm shrink-0 text-zinc-100"
                          style={{ fontFamily: fp.zhFamily }}
                        >
                          {fp.sampleZh}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </section>

            {/* 04. Accent Color (Default Collapsed) */}
            <section>
              <button
                type="button"
                aria-expanded={colorOpen}
                onClick={() => setColorOpen((prev) => !prev)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
              >
                <span className="text-xs font-semibold text-zinc-100 whitespace-nowrap">
                  04. 假日重點色
                </span>
                <span className="flex items-center gap-2 min-w-0 text-[11px] text-zinc-400">
                  <span
                    aria-hidden="true"
                    className="w-3.5 h-3.5 rounded-full border border-white/25 shrink-0"
                    style={{ backgroundColor: config.accentColor }}
                  />
                  <span className="tabular-nums font-mono">
                    {config.accentColor.toUpperCase()}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      colorOpen ? 'rotate-180' : ''
                    }`}
                  />
                </span>
              </button>

              {colorOpen && (
                <div className="px-4 pb-4 pt-1 space-y-2.5">
                  <div className="flex items-center justify-between gap-2 flex-wrap">
                    <div className="flex items-center gap-2">
                      {ACCENT_PRESETS.map((preset) => (
                        <button
                          key={preset.hex}
                          type="button"
                          title={preset.name}
                          aria-label={preset.name}
                          onClick={() =>
                            onUpdateConfig({ accentColor: preset.hex, colorCustomized: true })
                          }
                          className={`w-7 h-7 rounded-full border transition-transform cursor-pointer ${
                            config.accentColor.toLowerCase() === preset.hex.toLowerCase()
                              ? 'border-white scale-110'
                              : 'border-white/20 hover:scale-105'
                          }`}
                          style={{ backgroundColor: preset.hex }}
                        />
                      ))}
                    </div>
                    <label className="relative flex items-center gap-1.5 px-2.5 py-1.5 rounded-lg bg-white/[0.06] border border-white/10 text-xs text-zinc-200 cursor-pointer">
                      <input
                        type="color"
                        value={config.accentColor}
                        onChange={(e) =>
                          onUpdateConfig({ accentColor: e.target.value, colorCustomized: true })
                        }
                        className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
                        aria-label="自訂主色"
                      />
                      <span className="tabular-nums font-mono text-[11px]">
                        {config.accentColor.toUpperCase()}
                      </span>
                    </label>
                  </div>
                  <div className="flex justify-end">
                    <button
                      type="button"
                      onClick={() =>
                        onUpdateConfig({
                          accentColor: currentStyle.defaultColor,
                          colorCustomized: false,
                        })
                      }
                      className="text-[11px] text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer"
                    >
                      <RotateCcw className="w-3 h-3" />
                      <span>還原風格預設色</span>
                    </button>
                  </div>
                </div>
              )}
            </section>

            {/* 05. Lunar Month Poetic Aliases (Default Collapsed) */}
            <section>
              <button
                type="button"
                aria-expanded={step1AliasOpen}
                onClick={() => setStep1AliasOpen((prev) => !prev)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
              >
                <span className="text-xs font-semibold text-zinc-100 whitespace-nowrap">
                  05. 月份雅稱
                </span>
                <span className="flex items-center gap-1.5 min-w-0 text-[11px] text-zinc-400">
                  <span className="truncate">
                    {config.monthAliasPreset === 'custom'
                      ? '自選搭配'
                      : MONTH_ALIAS_PRESETS[config.monthAliasPreset].label}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      step1AliasOpen ? 'rotate-180' : ''
                    }`}
                  />
                </span>
              </button>

              {step1AliasOpen && (
                <div className="px-4 pb-4 pt-1 space-y-2.5">
                  <button
                    type="button"
                    onClick={() =>
                      onUpdateConfig({
                        monthAliasPreset: 'floral',
                        monthAliases: [...MONTH_ALIAS_PRESETS.floral.values],
                      })
                    }
                    className={`w-full min-h-[38px] px-3 py-1.5 rounded-[10px] border text-xs font-medium flex items-center justify-between gap-2 transition-colors cursor-pointer ${
                      config.monthAliasPreset === 'floral'
                        ? 'bg-white text-zinc-950 border-white font-semibold'
                        : 'bg-white/[0.05] hover:bg-white/[0.09] border-white/[0.1] text-white'
                    }`}
                  >
                    <span className="flex items-center gap-1.5 truncate">
                      <Sparkles className="w-3.5 h-3.5 shrink-0" />
                      <span className="truncate">套用花月雅稱（端月、杏月…）</span>
                    </span>
                    {config.monthAliasPreset === 'floral' && (
                      <Check className="w-3.5 h-3.5 shrink-0" />
                    )}
                  </button>

                  <div className="grid grid-cols-3 gap-1.5">
                    {(
                      [
                        { id: 'zhi', label: '十二地支' },
                        { id: 'lulu', label: '十二律呂' },
                        { id: 'season', label: '季節孟仲季' },
                        { id: 'poetic', label: '節令雅韻' },
                        { id: 'zhiShort', label: '地支單字' },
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
                          className={`min-h-[34px] px-2 py-1 rounded-lg border text-[11px] font-medium transition-colors whitespace-nowrap cursor-pointer ${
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

                  <button
                    type="button"
                    onClick={() => {
                      setStep3AliasSectionOpen(true);
                      setAliasesOpen(true);
                      goToStep(3);
                    }}
                    className="text-[11px] text-zinc-400 hover:text-white underline underline-offset-4 cursor-pointer"
                  >
                    前往逐月挑選個別雅稱
                  </button>
                </div>
              )}
            </section>

            {/* 06. Calendar Display & Binding Options (Default Collapsed) */}
            <section>
              <button
                type="button"
                aria-expanded={advancedPaperOpen}
                onClick={() => setAdvancedPaperOpen((prev) => !prev)}
                className="w-full px-4 py-3.5 flex items-center justify-between gap-2 text-left hover:bg-white/[0.03] transition-colors cursor-pointer"
              >
                <span className="text-xs font-semibold text-zinc-100 whitespace-nowrap">
                  06. 顯示與裝訂
                </span>
                <span className="flex items-center gap-1.5 min-w-0 text-[11px] text-zinc-400">
                  <span className="truncate">
                    {activeDisplayFlags.length > 0 ? activeDisplayFlags.join(' · ') : '精簡數字'}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 shrink-0 transition-transform ${
                      advancedPaperOpen ? 'rotate-180' : ''
                    }`}
                  />
                </span>
              </button>

              {advancedPaperOpen && (
                <div className="px-4 pb-4 pt-1 space-y-2.5 text-xs text-zinc-300">
                  <label className="flex items-center justify-between py-1 cursor-pointer">
                    <span>
                      {config.size === 'MOBILE'
                        ? config.orientation === 'landscape'
                          ? `預留安全邊 (${dims.bindingMm} mm)`
                          : `頂部時鐘空間 (${dims.bindingMm} mm)`
                        : `頂端裝訂邊 (${dims.bindingMm} mm)`}
                    </span>
                    <input
                      type="checkbox"
                      checked={config.includeBinding}
                      onChange={(e) => onUpdateConfig({ includeBinding: e.target.checked })}
                      className="w-4 h-4 accent-white cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between py-1 cursor-pointer">
                    <span>農曆日期</span>
                    <input
                      type="checkbox"
                      checked={config.showLunar}
                      onChange={(e) => onUpdateConfig({ showLunar: e.target.checked })}
                      className="w-4 h-4 accent-white cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between py-1 cursor-pointer">
                    <span>二十四節氣</span>
                    <input
                      type="checkbox"
                      checked={config.showSolarTerms}
                      onChange={(e) => onUpdateConfig({ showSolarTerms: e.target.checked })}
                      className="w-4 h-4 accent-white cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between py-1 cursor-pointer">
                    <span>月相圖示</span>
                    <input
                      type="checkbox"
                      checked={config.showMoonPhase}
                      onChange={(e) => onUpdateConfig({ showMoonPhase: e.target.checked })}
                      className="w-4 h-4 accent-white cursor-pointer"
                    />
                  </label>
                  <label className="flex items-center justify-between py-1 cursor-pointer">
                    <span>四字吉祥語</span>
                    <input
                      type="checkbox"
                      checked={config.showBlessing}
                      onChange={(e) => onUpdateConfig({ showBlessing: e.target.checked })}
                      className="w-4 h-4 accent-white cursor-pointer"
                    />
                  </label>
                  <div className="flex items-center justify-between py-1">
                    <span>每週起始日</span>
                    <div className="flex items-center gap-1 p-0.5 rounded-lg bg-white/[0.05] border border-white/[0.08]">
                      <button
                        type="button"
                        onClick={() => onUpdateConfig({ weekStart: 'sunday' })}
                        className={`px-2.5 py-1 rounded-md text-[11px] cursor-pointer ${
                          config.weekStart === 'sunday'
                            ? 'bg-white text-zinc-950 font-medium'
                            : 'text-zinc-400'
                        }`}
                      >
                        週日
                      </button>
                      <button
                        type="button"
                        onClick={() => onUpdateConfig({ weekStart: 'monday' })}
                        className={`px-2.5 py-1 rounded-md text-[11px] cursor-pointer ${
                          config.weekStart === 'monday'
                            ? 'bg-white text-zinc-950 font-medium'
                            : 'text-zinc-400'
                        }`}
                      >
                        週一
                      </button>
                    </div>
                  </div>
                </div>
              )}
            </section>
          </div>
        )}

        {currentStep === 2 && (
          <>
            {/* Status Summary + Bulk Upload */}
            <section className="space-y-2.5">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-300 font-medium">
                  已就緒 <span className="text-white tabular-nums">{uploadedCount} / 12</span>
                </span>
                <span className="text-zinc-400">
                  {customCount > 0 ? `含 ${customCount} 張自訂` : '使用預設照片'}
                </span>
              </div>

              <button
                type="button"
                disabled={processing}
                onClick={onTriggerBulkUpload}
                className="w-full min-h-[42px] px-4 py-2 rounded-[12px] bg-white text-zinc-950 hover:bg-zinc-200 font-semibold text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
              >
                <Upload className="w-4 h-4" />
                <span>一次匯入 12 張照片</span>
              </button>

              <div className="grid grid-cols-3 gap-1.5">
                <button
                  type="button"
                  onClick={() => setAllMonthsSheetOpen(true)}
                  className="min-h-[36px] px-2 py-1.5 rounded-[10px] bg-white/[0.06] hover:bg-white/[0.1] border border-white/[0.08] text-[11px] text-zinc-200 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Grid2X2 className="w-3.5 h-3.5 shrink-0" />
                  <span>12 月總覽</span>
                </button>
                <button
                  type="button"
                  disabled={processing}
                  onClick={onLoadSamplePhotos}
                  className="min-h-[36px] px-2 py-1.5 rounded-[10px] bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08] text-[11px] text-zinc-200 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Sparkles className="w-3.5 h-3.5 shrink-0" />
                  <span>回復預設</span>
                </button>
                <button
                  type="button"
                  disabled={processing}
                  onClick={onClearAllPhotos}
                  className="min-h-[36px] px-2 py-1.5 rounded-[10px] bg-white/[0.05] hover:bg-white/[0.09] border border-white/[0.08] text-[11px] text-zinc-300 flex items-center justify-center gap-1 cursor-pointer whitespace-nowrap"
                >
                  <Trash2 className="w-3.5 h-3.5 shrink-0" />
                  <span>清空</span>
                </button>
              </div>
            </section>

            {/* Fixed-Width Capsule Month Strip + Active Month Large Preview & Crop */}
            <section className="pt-4 border-t border-white/[0.08] space-y-3">
              <CapsulePageStrip
                items={photos.map((p, idx) => ({
                  id: idx,
                  label: `${idx + 1} 月`,
                  hasDot: !p.url || (!p.isSample && Math.min(p.w, p.h) < paper.minPx),
                }))}
                activeId={activeMonth}
                onSelect={onSelectMonth}
                ariaLabel="選擇編輯月份"
              />

              {/* Maximized Active Month Photo Preview */}
              <div className="rounded-[12px] bg-[#0A0A0C] border border-white/[0.08] p-3 space-y-3">
                <div className="relative w-full aspect-[4/3] rounded-[10px] overflow-hidden bg-zinc-900 flex items-center justify-center">
                  {activePhoto.url ? (
                    <CroppedImage
                      photo={activePhoto}
                      alt={`${activeMonth + 1} 月預覽`}
                      fallbackWidthPx={320}
                      fallbackHeightPx={240}
                    />
                  ) : (
                    <button
                      type="button"
                      onClick={() => onTriggerSingleUpload(activeMonth)}
                      className="text-xs text-zinc-400 hover:text-white flex flex-col items-center gap-1.5 cursor-pointer"
                    >
                      <Upload className="w-5 h-5" />
                      <span>點擊上傳 {activeMonth + 1} 月照片</span>
                    </button>
                  )}
                </div>

                <div className="grid grid-cols-2 gap-2">
                  <button
                    type="button"
                    disabled={!activePhoto.url}
                    onClick={() => onOpenCropModal(activeMonth)}
                    className="min-h-[38px] px-3 py-1.5 rounded-[10px] bg-white text-zinc-950 hover:bg-zinc-200 disabled:opacity-40 text-xs font-semibold flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Crop className="w-3.5 h-3.5" />
                    <span>裁切範圍</span>
                  </button>
                  <button
                    type="button"
                    disabled={processing}
                    onClick={() => onTriggerSingleUpload(activeMonth)}
                    className="min-h-[38px] px-3 py-1.5 rounded-[10px] bg-white/[0.07] hover:bg-white/[0.12] border border-white/[0.1] text-xs text-zinc-100 font-medium flex items-center justify-center gap-1.5 cursor-pointer"
                  >
                    <Upload className="w-3.5 h-3.5" />
                    <span>更換本月</span>
                  </button>
                </div>

                {/* Collapsible Zoom & Focus Fine-Tune */}
                <button
                  type="button"
                  aria-expanded={photoPositionOpen}
                  onClick={() => setPhotoPositionOpen((prev) => !prev)}
                  className="w-full pt-2 border-t border-white/[0.08] flex items-center justify-between text-[11px] text-zinc-400 hover:text-zinc-200 cursor-pointer"
                >
                  <span className="tabular-nums">
                    縮放與構圖微調（{Math.round(activePhoto.zoom * 100)}%）
                  </span>
                  <ChevronDown
                    className={`w-3.5 h-3.5 transition-transform ${
                      photoPositionOpen ? 'rotate-180' : ''
                    }`}
                  />
                </button>

                {photoPositionOpen && (
                  <div className="space-y-3 pt-1">
                    <div className="space-y-1 text-xs">
                      <div className="flex items-center justify-between text-zinc-400 text-[11px]">
                        <span>縮放倍率</span>
                        <span className="tabular-nums text-zinc-200">
                          {Math.round(activePhoto.zoom * 100)}%
                        </span>
                      </div>
                      <input
                        type="range"
                        min={1}
                        max={3}
                        step={0.02}
                        disabled={!activePhoto.url}
                        value={activePhoto.zoom}
                        onChange={(e) =>
                          onUpdatePhoto(activeMonth, { zoom: Number(e.target.value) })
                        }
                        className="w-full accent-white cursor-pointer"
                        aria-label="縮放倍率"
                      />
                    </div>
                    <div className="grid grid-cols-2 gap-3">
                      <div className="space-y-1">
                        <div className="flex justify-between text-zinc-400 text-[11px]">
                          <span>水平</span>
                          <span className="tabular-nums">{Math.round(activePhoto.focusX)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={0.5}
                          disabled={!activePhoto.url}
                          value={activePhoto.focusX}
                          onChange={(e) =>
                            onUpdatePhoto(activeMonth, { focusX: Number(e.target.value) })
                          }
                          className="w-full accent-white cursor-pointer"
                          aria-label="水平對焦"
                        />
                      </div>
                      <div className="space-y-1">
                        <div className="flex justify-between text-zinc-400 text-[11px]">
                          <span>垂直</span>
                          <span className="tabular-nums">{Math.round(activePhoto.focusY)}%</span>
                        </div>
                        <input
                          type="range"
                          min={0}
                          max={100}
                          step={0.5}
                          disabled={!activePhoto.url}
                          value={activePhoto.focusY}
                          onChange={(e) =>
                            onUpdatePhoto(activeMonth, { focusY: Number(e.target.value) })
                          }
                          className="w-full accent-white cursor-pointer"
                          aria-label="垂直對焦"
                        />
                      </div>
                    </div>
                  </div>
                )}
              </div>
            </section>
          </>
        )}

        {currentStep === 3 && (
          <>
            {/* Cover & Signature */}
            <section className="space-y-3">
              <div className="flex items-center justify-between">
                <h2 className="text-xs font-semibold text-zinc-200">封面與署名</h2>
                <div className="flex items-center gap-3">
                  {config.includeCover && (
                    <button
                      type="button"
                      onClick={onPreviewCover}
                      className="text-xs text-zinc-300 hover:text-white underline underline-offset-4 cursor-pointer"
                    >
                      查看封面
                    </button>
                  )}
                  <label className="flex items-center gap-2 text-xs text-zinc-300 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={config.includeCover}
                      onChange={(e) => onUpdateConfig({ includeCover: e.target.checked })}
                      className="w-4 h-4 accent-white cursor-pointer"
                    />
                    <span>加入封面</span>
                  </label>
                </div>
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs text-zinc-400" htmlFor="cover-title-input">
                    封面標題
                  </label>
                  <span className="text-[11px] text-zinc-500 tabular-nums">
                    {Array.from(config.coverTitle).length}/20
                  </span>
                </div>
                <input
                  id="cover-title-input"
                  type="text"
                  maxLength={20}
                  disabled={!config.includeCover}
                  value={config.coverTitle}
                  onChange={(e) => onUpdateConfig({ coverTitle: e.target.value })}
                  placeholder="例如：丁未羊年、我們的一年"
                  className="w-full px-3 py-2.5 rounded-[10px] bg-white/[0.05] border border-white/[0.1] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/40 disabled:opacity-40"
                />
                {config.includeCover && !config.coverTitle.trim() && (
                  <p className="text-[11px] text-amber-400">
                    封面標題目前空白，封面將僅顯示 2027 年份。
                  </p>
                )}
              </div>

              <div className="space-y-1.5">
                <div className="flex items-center justify-between">
                  <label className="block text-xs text-zinc-400" htmlFor="signature-input">
                    頁尾署名
                  </label>
                  <span className="text-[11px] text-zinc-500 tabular-nums">
                    {Array.from(config.signature).length}/40
                  </span>
                </div>
                <input
                  id="signature-input"
                  type="text"
                  maxLength={40}
                  value={config.signature}
                  onChange={(e) => onUpdateConfig({ signature: e.target.value })}
                  placeholder="例如：My 2027 Calendar"
                  className="w-full px-3 py-2.5 rounded-[10px] bg-white/[0.05] border border-white/[0.1] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/40"
                />
              </div>
            </section>

            {/* Month Poetic Aliases Accordion */}
            <section className="pt-4 border-t border-white/[0.08] space-y-2.5">
              <button
                type="button"
                onClick={() => setStep3AliasSectionOpen((prev) => !prev)}
                className="w-full py-1.5 flex items-center justify-between text-xs font-semibold text-zinc-200 cursor-pointer"
              >
                <span>月份雅稱與別稱</span>
                <span className="flex items-center gap-1.5 text-[11px] font-normal text-zinc-400">
                  <span>
                    {config.monthAliasPreset === 'custom'
                      ? '自選搭配'
                      : MONTH_ALIAS_PRESETS[config.monthAliasPreset].label}
                  </span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${
                      step3AliasSectionOpen ? 'rotate-180' : ''
                    }`}
                  />
                </span>
              </button>

              {step3AliasSectionOpen && (
                <div className="space-y-2.5 pt-1">
                  <div className="grid grid-cols-2 gap-1.5">
                    {(
                      [
                        'floral',
                        'zhi',
                        'zhiShort',
                        'lulu',
                        'season',
                        'poetic',
                        'none',
                      ] as Exclude<MonthAliasPresetId, 'custom'>[]
                    ).map((presetId) => {
                      const preset = MONTH_ALIAS_PRESETS[presetId];
                      const active = config.monthAliasPreset === presetId;
                      return (
                        <button
                          key={presetId}
                          type="button"
                          onClick={() =>
                            onUpdateConfig({
                              monthAliasPreset: presetId,
                              monthAliases: [...preset.values],
                            })
                          }
                          className={`px-2.5 py-2 rounded-[10px] border text-left transition-colors cursor-pointer ${
                            presetId === 'none' ? 'col-span-2' : ''
                          } ${
                            active
                              ? 'bg-white text-zinc-950 border-white'
                              : 'bg-white/[0.04] text-zinc-200 border-white/[0.08] hover:bg-white/[0.08]'
                          }`}
                        >
                          <div className="text-[11px] font-semibold truncate">{preset.label}</div>
                          <div
                            className={`text-[10px] truncate ${
                              active ? 'text-zinc-600' : 'text-zinc-400'
                            }`}
                          >
                            {preset.sample}
                          </div>
                        </button>
                      );
                    })}
                  </div>

                  <button
                    type="button"
                    onClick={() => setAliasesOpen((prev) => !prev)}
                    className="w-full py-1.5 flex items-center justify-between text-xs font-medium text-zinc-300 hover:text-white cursor-pointer"
                  >
                    <span>
                      逐月挑選雅稱（{MONTH_ALIAS_OPTIONS[activeMonth].monthLabel}：
                      {config.monthAliases[activeMonth] || '不顯示'}）
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-zinc-400 transition-transform shrink-0 ${
                        aliasesOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </button>

                  {aliasesOpen && (
                    <div className="p-3 rounded-[12px] bg-white/[0.03] border border-white/[0.08] space-y-3">
                      <CapsulePageStrip
                        items={Array.from({ length: 12 }, (_, idx) => ({
                          id: idx,
                          label: `${idx + 1} 月`,
                        }))}
                        activeId={activeMonth}
                        onSelect={onSelectMonth}
                        ariaLabel="切換雅稱編輯月份"
                      />

                      {(() => {
                        const currentOption = MONTH_ALIAS_OPTIONS[activeMonth];
                        const currentVal = config.monthAliases[activeMonth] ?? '';
                        const pickAlias = (val: string) => {
                          const next = config.monthAliases.map((item, idx) =>
                            idx === activeMonth ? val : item
                          );
                          onUpdateConfig({
                            monthAliasPreset: 'custom',
                            monthAliases: next,
                          });
                        };

                        const groups = [
                          { title: '物候／節令雅稱', items: currentOption.floral },
                          { title: '地支／十二律呂', items: currentOption.branchAndPitch },
                          { title: '季節別稱（孟仲季）', items: currentOption.seasonal },
                        ];

                        return (
                          <div className="space-y-2.5 text-[11px]">
                            {groups.map((grp) => (
                              <div key={grp.title} className="space-y-1">
                                <div className="text-zinc-400">{grp.title}</div>
                                <div className="flex flex-wrap gap-1.5">
                                  {grp.items.map((alias) => {
                                    const selected = currentVal === alias;
                                    return (
                                      <button
                                        key={alias}
                                        type="button"
                                        onClick={() => pickAlias(alias)}
                                        className={`px-2.5 py-1 rounded-md border transition-colors cursor-pointer ${
                                          selected
                                            ? 'bg-white text-zinc-950 border-white font-semibold'
                                            : 'bg-white/[0.05] text-zinc-200 border-white/[0.08] hover:bg-white/[0.12]'
                                        }`}
                                      >
                                        {alias}
                                      </button>
                                    );
                                  })}
                                </div>
                              </div>
                            ))}
                            <div className="pt-1 flex items-center justify-end">
                              <button
                                type="button"
                                onClick={() => pickAlias('')}
                                className="text-zinc-400 hover:text-white underline underline-offset-2 cursor-pointer"
                              >
                                本月不顯示
                              </button>
                            </div>
                          </div>
                        );
                      })()}
                    </div>
                  )}
                </div>
              )}
            </section>

            {/* Monthly 4-character Blessings Accordion */}
            <section className="pt-4 border-t border-white/[0.08] space-y-2.5">
              <button
                type="button"
                onClick={() => setBlessingsOpen((prev) => !prev)}
                className="w-full py-1.5 flex items-center justify-between text-xs font-semibold text-zinc-200 cursor-pointer"
              >
                <span>每月四字吉祥語</span>
                <span className="flex items-center gap-1.5 text-[11px] font-normal text-zinc-400">
                  <span>{config.blessings[0]}…</span>
                  <ChevronDown
                    className={`w-4 h-4 transition-transform ${
                      blessingsOpen ? 'rotate-180' : ''
                    }`}
                  />
                </span>
              </button>

              {blessingsOpen && (
                <div className="space-y-3 pt-1">
                  <div className="grid grid-cols-2 gap-2">
                    {config.blessings.map((val, idx) => (
                      <label key={idx} className="flex items-center gap-2 text-xs text-zinc-300">
                        <span className="w-8 shrink-0 text-zinc-400 tabular-nums">{idx + 1}月</span>
                        <input
                          type="text"
                          value={val}
                          maxLength={8}
                          onCompositionStart={() => setComposingIdx(idx)}
                          onCompositionEnd={(e) => {
                            setComposingIdx(null);
                            const trimmed = Array.from(e.currentTarget.value).slice(0, 4).join('');
                            onUpdateBlessing(idx, trimmed);
                          }}
                          onChange={(e) => {
                            const raw = e.target.value;
                            if (composingIdx === idx) {
                              onUpdateBlessing(idx, raw);
                            } else {
                              onUpdateBlessing(idx, Array.from(raw).slice(0, 4).join(''));
                            }
                          }}
                          placeholder={DEFAULT_BLESSINGS[idx]}
                          className="w-full min-w-0 px-2.5 py-1.5 rounded-lg bg-white/[0.05] border border-white/[0.1] text-xs text-white focus:outline-none focus:border-white/40"
                        />
                      </label>
                    ))}
                  </div>
                  <button
                    type="button"
                    onClick={onResetBlessings}
                    className="text-xs text-zinc-400 hover:text-white flex items-center gap-1 cursor-pointer"
                  >
                    <RotateCcw className="w-3 h-3" />
                    <span>恢復預設 12 句吉祥語</span>
                  </button>
                </div>
              )}
            </section>

            {/* Custom Date Holidays, Anniversaries & Memos Accordion */}
            <section className="pt-4 border-t border-white/[0.08] space-y-2.5">
              {(() => {
                const categoryLabel: Record<EventCategory, string> = {
                  holiday: '節日',
                  anniversary: '紀念',
                  memo: '備忘',
                };
                const sortedEvents = Object.values(config.customEvents).sort(
                  (a, b) => a.month * 100 + a.day - (b.month * 100 + b.day)
                );

                return (
                  <>
                    <div className="flex items-center justify-between gap-2">
                      <button
                        type="button"
                        onClick={() => setEventsOpen((prev) => !prev)}
                        className="flex-1 py-1.5 flex items-center justify-between text-xs font-semibold text-zinc-200 cursor-pointer min-w-0"
                      >
                        <span className="truncate">自訂節日、紀念日與備忘</span>
                        <span className="flex items-center gap-1.5 text-[11px] font-normal text-zinc-400 shrink-0 ml-2">
                          <span>{sortedEvents.length} 筆</span>
                          <ChevronDown
                            className={`w-4 h-4 transition-transform ${
                              eventsOpen ? 'rotate-180' : ''
                            }`}
                          />
                        </span>
                      </button>

                      <button
                        type="button"
                        onClick={() => onOpenDateEventModal(activeMonth + 1, 1)}
                        className="px-2.5 py-1.5 rounded-lg bg-white text-zinc-950 hover:bg-zinc-200 text-[11px] font-semibold flex items-center gap-1 whitespace-nowrap cursor-pointer shrink-0"
                      >
                        <CalendarPlus className="w-3.5 h-3.5" />
                        <span>新增</span>
                      </button>
                    </div>

                    {eventsOpen && (
                      <div className="space-y-1.5 max-h-56 overflow-y-auto pr-0.5 pt-1">
                        {sortedEvents.length === 0 ? (
                          <div className="px-3 py-2 rounded-[10px] bg-white/[0.03] border border-white/[0.06] text-[11px] text-zinc-400">
                            尚未新增標記，可直接點擊日曆格子或點右上角「新增」。
                          </div>
                        ) : (
                          sortedEvents.map((ev) => (
                            <div
                              key={`${ev.month}-${ev.day}`}
                              className="flex items-center justify-between gap-2 px-3 py-2 rounded-[10px] bg-white/[0.04] border border-white/[0.08] text-xs"
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span
                                  className="w-2.5 h-2.5 rounded-full shrink-0"
                                  style={{ backgroundColor: ev.color }}
                                />
                                <span className="text-zinc-400 tabular-nums shrink-0">
                                  {ev.month}/{ev.day}
                                </span>
                                <span className="text-[10px] text-zinc-400 shrink-0">
                                  {categoryLabel[ev.category]}
                                </span>
                                <span
                                  className="font-medium truncate"
                                  style={{ color: ev.color }}
                                >
                                  {ev.title}
                                </span>
                              </div>
                              <div className="flex items-center gap-1 shrink-0">
                                <button
                                  type="button"
                                  onClick={() => onOpenDateEventModal(ev.month, ev.day)}
                                  className="p-1.5 rounded-md hover:bg-white/10 text-zinc-400 hover:text-white cursor-pointer"
                                  aria-label={`編輯 ${ev.month} 月 ${ev.day} 日標記`}
                                >
                                  <Pencil className="w-3 h-3" />
                                </button>
                                <button
                                  type="button"
                                  onClick={() => onDeleteCustomEvent(ev.month, ev.day)}
                                  className="p-1.5 rounded-md hover:bg-red-500/20 text-zinc-400 hover:text-red-300 cursor-pointer"
                                  aria-label={`刪除 ${ev.month} 月 ${ev.day} 日標記`}
                                >
                                  <Trash2 className="w-3 h-3" />
                                </button>
                              </div>
                            </div>
                          ))
                        )}
                      </div>
                    )}
                  </>
                );
              })()}
            </section>
          </>
        )}

        {currentStep === 4 && (
          <>
            {/* Default-Collapsed Export Specs Summary & Pre-flight Check */}
            <section className="space-y-2">
              <div className="rounded-[12px] bg-white/[0.04] border border-white/[0.08] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setStep4SpecsOpen((prev) => !prev)}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-medium text-zinc-200 hover:bg-white/[0.04] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    <FileText className="w-3.5 h-3.5 text-zinc-400" />
                    <span>輸出規格摘要</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-[11px] text-zinc-400 tabular-nums">
                    <span>
                      {dims.label} · {pageCount}頁
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 transition-transform ${
                        step4SpecsOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </span>
                </button>
                {step4SpecsOpen && (
                  <div className="px-3.5 pb-3 pt-1 border-t border-white/[0.06] space-y-2 text-xs">
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-400">紙張與頁數</span>
                      <span className="text-zinc-100 font-medium tabular-nums">
                        {dims.label} ({dims.dimensionsText}) · {pageCount} 頁
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-400">版型與字型</span>
                      <span className="text-zinc-100 font-medium">
                        {currentStyle.name} · {currentFont.name}
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-zinc-400">
                        {config.size === 'MOBILE'
                          ? config.orientation === 'landscape'
                            ? '頂部安全區'
                            : '鎖定畫面時鐘區'
                          : '裝訂預留邊'}
                      </span>
                      <span className="text-zinc-100">
                        {config.includeBinding ? `頂端 ${dims.bindingMm} mm` : '無預留'}
                      </span>
                    </div>
                  </div>
                )}
              </div>

              <div className="rounded-[12px] bg-white/[0.04] border border-white/[0.08] overflow-hidden">
                <button
                  type="button"
                  onClick={() => setStep4CheckOpen((prev) => !prev)}
                  className="w-full px-3.5 py-2.5 flex items-center justify-between text-xs font-medium text-zinc-200 hover:bg-white/[0.04] cursor-pointer"
                >
                  <span className="flex items-center gap-2">
                    {missingMonths.length > 0 || lowResMonths.length > 0 ? (
                      <AlertTriangle className="w-3.5 h-3.5 text-amber-400" />
                    ) : (
                      <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400" />
                    )}
                    <span>輸出前檢查</span>
                  </span>
                  <span className="flex items-center gap-1.5 text-[11px]">
                    <span
                      className={
                        missingMonths.length > 0 || lowResMonths.length > 0
                          ? 'text-amber-400'
                          : 'text-emerald-400'
                      }
                    >
                      {missingMonths.length > 0 || lowResMonths.length > 0 ? '有提醒' : '全部就緒'}
                    </span>
                    <ChevronDown
                      className={`w-4 h-4 text-zinc-400 transition-transform ${
                        step4CheckOpen ? 'rotate-180' : ''
                      }`}
                    />
                  </span>
                </button>
                {step4CheckOpen && (
                  <div className="px-3.5 pb-3 pt-2 border-t border-white/[0.06] space-y-2 text-xs">
                    {missingMonths.length === 0 ? (
                      <div className="flex items-center gap-2 text-emerald-400">
                        <CheckCircle2 className="w-4 h-4 shrink-0" />
                        <span>12 個月份圖片皆已備妥</span>
                      </div>
                    ) : (
                      <div className="flex items-start gap-2 text-amber-400">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>尚有 {missingMonths.join('、')} 月未上傳圖片</span>
                      </div>
                    )}

                    {lowResMonths.length > 0 && (
                      <div className="flex items-start gap-2 text-amber-400">
                        <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
                        <span>
                          {lowResMonths.join('、')} 月解析度低於 {paper.minPx}px，建議確認輸出清晰度
                        </span>
                      </div>
                    )}

                    <p className="text-[11px] text-zinc-400 leading-relaxed pt-1 border-t border-white/[0.06]">
                      列印建議：邊界「無」、勾選「背景圖形」、縮放 100%，並關閉頁首及頁尾。
                    </p>
                  </div>
                )}
              </div>
            </section>

            {/* Quick Export & Share Actions */}
            <section className="pt-4 border-t border-white/[0.08] space-y-2.5">
              <button
                type="button"
                onClick={onOpenExportPreview}
                className="w-full min-h-[44px] px-4 py-2.5 rounded-[12px] bg-white text-zinc-950 hover:bg-zinc-200 font-semibold text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
              >
                <Eye className="w-4 h-4" />
                <span>預覽與輸出</span>
              </button>

              {config.size === 'MOBILE' ? (
                <button
                  type="button"
                  disabled={exportingPng}
                  onClick={onDownloadActivePng}
                  className="w-full min-h-[42px] px-4 py-2 rounded-[12px] bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-white font-medium text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer"
                >
                  <Download className="w-4 h-4" />
                  <span>
                    {exportingPng
                      ? '正在合成桌布…'
                      : `下載 ${activeMonth + 1} 月手機桌布`}
                  </span>
                </button>
              ) : (
                <button
                  type="button"
                  onClick={onPrint}
                  className="w-full min-h-[42px] px-4 py-2 rounded-[12px] bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-white font-medium text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer"
                >
                  <Printer className="w-4 h-4" />
                  <span>一鍵列印 / 存成 PDF</span>
                </button>
              )}

              <div className="grid grid-cols-2 gap-2">
                {config.size === 'MOBILE' ? (
                  <button
                    type="button"
                    onClick={onPrint}
                    className="min-h-[40px] px-3 py-2 rounded-[12px] bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-zinc-200 font-medium text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                  >
                    <Printer className="w-3.5 h-3.5" />
                    <span>列印 / PDF</span>
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={exportingPng}
                    onClick={onDownloadActivePng}
                    className="min-h-[40px] px-3 py-2 rounded-[12px] bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-zinc-200 font-medium text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer"
                  >
                    <Download className="w-3.5 h-3.5" />
                    <span>
                      {exportingPng ? '合成中…' : `下載 ${activeMonth + 1} 月 PNG`}
                    </span>
                  </button>
                )}
                <button
                  type="button"
                  onClick={onShareLink}
                  className="min-h-[40px] px-3 py-2 rounded-[12px] bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-zinc-200 font-medium text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer"
                >
                  <Link2 className="w-3.5 h-3.5" />
                  <span>複製設定連結</span>
                </button>
              </div>

              <div className="pt-2 flex justify-end">
                <button
                  type="button"
                  onClick={() => setResetConfirmOpen(true)}
                  className="text-[11px] text-zinc-400 hover:text-red-300 flex items-center gap-1 py-1 cursor-pointer transition-colors"
                >
                  <RotateCcw className="w-3 h-3" />
                  <span>重設全部設定為預設值</span>
                </button>
              </div>
            </section>
          </>
        )}
      </div>

      {/* Bottom Sheet: Reset All Confirmation */}
      <BottomSheet
        isOpen={resetConfirmOpen}
        title="重設全部桌曆設定"
        subtitle="將恢復出廠預設版型、文字與範例照片"
        onClose={() => setResetConfirmOpen(false)}
        footer={
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => setResetConfirmOpen(false)}
              className="min-h-[42px] px-3 py-2 rounded-[12px] bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-zinc-200 text-xs font-medium cursor-pointer"
            >
              保留目前設定
            </button>
            <button
              type="button"
              onClick={() => {
                setResetConfirmOpen(false);
                onResetAll();
              }}
              className="min-h-[42px] px-3 py-2 rounded-[12px] bg-red-500 hover:bg-red-400 text-white text-xs font-semibold cursor-pointer"
            >
              確認全部重設
            </button>
          </div>
        }
      >
        <p className="text-xs text-zinc-300 leading-relaxed">
          執行重設後，目前的尺寸、版型風格、字型、格線設定、自訂節日標記與匯入的圖片都會還原為預設狀態，無法復原。
        </p>
      </BottomSheet>

      {/* Bottom Sheet: All 12 Months Photo Overview */}
      <BottomSheet
        isOpen={allMonthsSheetOpen}
        title="12 個月份照片總覽"
        subtitle="點選任一月份即可更換或開啟裁切"
        onClose={() => setAllMonthsSheetOpen(false)}
      >
        <div className="grid grid-cols-3 gap-2">
          {photos.map((p, idx) => {
            const selected = idx === activeMonth;
            const lowRes =
              Boolean(p.url) && !p.isSample && Math.min(p.w, p.h) < paper.minPx;

            return (
              <div
                key={idx}
                onClick={() => {
                  onSelectMonth(idx);
                  setAllMonthsSheetOpen(false);
                }}
                className={`rounded-[12px] p-2 border transition-colors cursor-pointer ${
                  selected
                    ? 'bg-white/[0.1] border-white/40'
                    : 'bg-white/[0.03] border-white/[0.08] hover:bg-white/[0.06]'
                }`}
              >
                <div className="flex items-center justify-between mb-1.5">
                  <span className="text-[11px] font-semibold text-zinc-200">
                    {idx + 1} 月
                  </span>
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      onTriggerSingleUpload(idx);
                    }}
                    className="text-[10px] text-zinc-400 hover:text-white cursor-pointer"
                  >
                    更換
                  </button>
                </div>

                <div className="relative h-14 rounded-md overflow-hidden bg-zinc-900 flex items-center justify-center">
                  {p.url ? (
                    <CroppedImage
                      photo={p}
                      alt={`${idx + 1} 月縮圖`}
                      fallbackWidthPx={96}
                      fallbackHeightPx={56}
                    />
                  ) : (
                    <span className="text-[10px] text-zinc-500">未上傳</span>
                  )}
                </div>

                <div className="mt-1.5 flex items-center justify-between">
                  {p.url ? (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onSelectMonth(idx);
                        setAllMonthsSheetOpen(false);
                        onOpenCropModal(idx);
                      }}
                      className="w-full py-1 rounded text-[10px] font-medium bg-white/[0.07] hover:bg-white/[0.14] text-zinc-200 flex items-center justify-center gap-1 cursor-pointer"
                    >
                      <Crop className="w-2.5 h-2.5" />
                      <span>裁切</span>
                    </button>
                  ) : (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        onTriggerSingleUpload(idx);
                      }}
                      className="w-full py-1 rounded text-[10px] font-medium bg-white/[0.07] hover:bg-white/[0.14] text-zinc-200 cursor-pointer"
                    >
                      上傳
                    </button>
                  )}
                </div>
                {lowRes && (
                  <div className="mt-1 text-[10px] text-amber-400 text-center leading-tight">
                    解析偏低
                  </div>
                )}
              </div>
            );
          })}
        </div>
      </BottomSheet>

      {/* Desktop Sticky Wizard Stepper Footer */}
      <div className="hidden lg:flex items-center gap-2 p-4 border-t border-white/[0.08] bg-[#121216]/95">
        {currentStep > 1 && (
          <button
            type="button"
            onClick={() => goToStep((currentStep - 1) as WizardStep)}
            className="min-h-[44px] px-3.5 py-2 rounded-[12px] bg-white/[0.06] hover:bg-white/[0.12] border border-white/[0.1] text-zinc-200 text-xs font-medium flex items-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            <span>上一步</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            if (currentStep < 4) {
              goToStep((currentStep + 1) as WizardStep);
            } else {
              onOpenExportPreview();
            }
          }}
          className="flex-1 min-h-[44px] px-4 py-2.5 rounded-[12px] bg-white text-zinc-950 hover:bg-zinc-200 text-xs sm:text-sm font-semibold flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
        >
          <span>{STEP_META[currentStep].nextLabel}</span>
          {currentStep < 4 ? (
            <ArrowRight className="w-4 h-4" />
          ) : (
            <Eye className="w-4 h-4" />
          )}
        </button>
      </div>
    </aside>
  );
}
