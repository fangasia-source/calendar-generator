import { ArrowLeft, ArrowRight, Crop, Eye, SlidersHorizontal, ZoomIn, ZoomOut } from 'lucide-react';
import { useCallback, useEffect, useRef, useState } from 'react';
import { BottomSheet } from './components/BottomSheet';
import { CalendarSheet } from './components/CalendarSheet';
import { CapsulePageStrip } from './components/CapsulePageStrip';
import { ControlSidebar } from './components/ControlSidebar';
import { DateEventModal } from './components/DateEventModal';
import { ExportPreviewModal } from './components/ExportPreviewModal';
import { LayoutGridControls } from './components/LayoutGridControls';
import { PhotoCropModal } from './components/PhotoCropModal';
import { TopBar } from './components/TopBar';
import {
  CALENDAR_STYLES,
  DEFAULT_BLESSINGS,
  DEFAULT_CONFIG,
  createEmptyPhotos,
  createSamplePhotos,
} from './data/calendar2027';
import type {
  CalendarConfig,
  CustomDateEvent,
  FontId,
  PhotoSlot,
  StyleId,
  ViewMode,
  WizardStep,
} from './types/calendar';
import { renderCalendarPageToPngBlob } from './utils/canvasExport';
import { getPaperDimensions } from './utils/sheetLayout';
import {
  clearStoredAppState,
  decodeConfigFromUrl,
  encodeConfigToShareUrl,
  loadStoredConfig,
  loadStoredCustomEvents,
  processImageFile,
  saveStoredConfig,
  saveStoredCustomEvents,
} from './utils/shareState';

const MOBILE_NEXT_LABELS: Record<WizardStep, string> = {
  1: '下一步：匯入照片',
  2: '下一步：封面文字',
  3: '下一步：預覽輸出',
  4: '開啟預覽與輸出',
};

export default function App() {
  const [config, setConfig] = useState<CalendarConfig>(() => {
    const fromUrl = decodeConfigFromUrl();
    if (fromUrl) return fromUrl;
    const fromStorage = loadStoredConfig();
    if (fromStorage) return fromStorage;
    return {
      ...DEFAULT_CONFIG,
      customEvents: loadStoredCustomEvents(),
    };
  });
  const [photos, setPhotos] = useState<PhotoSlot[]>(() => createSamplePhotos());
  const [currentStep, setCurrentStep] = useState<WizardStep>(1);
  const [viewMode, setViewMode] = useState<ViewMode>('grid');
  const [activeMonth, setActiveMonth] = useState<number>(0); // 0..11
  const [singlePageIndex, setSinglePageIndex] = useState<number>(0); // 0=cover, 1..12=month
  const [zoomPercent, setZoomPercent] = useState<number>(75);
  const [userZoomed, setUserZoomed] = useState<boolean>(false);
  const [processing, setProcessing] = useState<boolean>(false);
  const [exportingPng, setExportingPng] = useState<boolean>(false);
  const [toastMessage, setToastMessage] = useState<string>('');

  const [cropModalOpen, setCropModalOpen] = useState<boolean>(false);
  const [cropMonthIndex, setCropMonthIndex] = useState<number>(0);
  const [exportModalOpen, setExportModalOpen] = useState<boolean>(false);
  const [layoutPanelOpen, setLayoutPanelOpen] = useState<boolean>(false);
  const [showGuides, setShowGuides] = useState<boolean>(false);
  const [printPageFilter, setPrintPageFilter] = useState<number[] | null>(null);
  const [dateModalOpen, setDateModalOpen] = useState<boolean>(false);
  const [editingDate, setEditingDate] = useState<{ month: number; day: number }>({
    month: 1,
    day: 1,
  });

  const bulkInputRef = useRef<HTMLInputElement>(null);
  const singleInputRef = useRef<HTMLInputElement>(null);
  const pendingMonthRef = useRef<number>(0);
  const stageRef = useRef<HTMLDivElement>(null);
  const printingRef = useRef<boolean>(false);

  const showToast = useCallback((msg: string) => {
    setToastMessage(msg);
  }, []);

  useEffect(() => {
    if (!toastMessage) return;
    const timer = setTimeout(() => setToastMessage(''), 3200);
    return () => clearTimeout(timer);
  }, [toastMessage]);

  useEffect(() => {
    saveStoredCustomEvents(config.customEvents);
  }, [config.customEvents]);

  useEffect(() => {
    saveStoredConfig(config);
  }, [config]);

  useEffect(() => {
    const styleEl = document.getElementById('print-page-style');
    if (styleEl) {
      const dims = getPaperDimensions(config.size, config.orientation);
      styleEl.textContent =
        config.size === 'MOBILE'
          ? `@page { size: ${dims.w}mm ${dims.h}mm; margin: 0; }`
          : `@page { size: ${config.size} ${config.orientation}; margin: 0; }`;
    }
  }, [config.size, config.orientation]);

  useEffect(() => {
    if (userZoomed) return;
    const el = stageRef.current;
    if (!el) return;

    const fit = () => {
      const dims = getPaperDimensions(config.size, config.orientation);
      const mmPx = (dims.w * 96) / 25.4;
      const isMobileViewport = window.innerWidth < 640;
      const horizontalPad = isMobileViewport ? 40 : 64;
      const available = el.clientWidth - horizontalPad;
      if (available <= 0) return;

      const targetCols =
        viewMode === 'grid' && config.orientation === 'portrait' && available > 900
          ? config.size === 'MOBILE'
            ? 3
            : 2
          : viewMode === 'grid' && config.orientation === 'landscape' && available > 1100
            ? config.size === 'A6'
              ? 2
              : 1
            : 1;
      const perSheetAvail =
        targetCols > 1 ? (available - 28 * (targetCols - 1)) / targetCols : available;
      const maxAutoZoom = config.size === 'MOBILE' ? 120 : 100;
      const computed = Math.max(
        25,
        Math.min(maxAutoZoom, Math.floor((perSheetAvail / mmPx) * 100))
      );
      setZoomPercent(computed);
    };

    fit();
    const observer = new ResizeObserver(fit);
    observer.observe(el);
    window.addEventListener('resize', fit);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', fit);
    };
  }, [config.size, config.orientation, viewMode, userZoomed]);

  useEffect(() => {
    const hasCustom = photos.some((p) => p.url && !p.isSample);
    if (!hasCustom) return;
    const onBeforeUnload = (e: BeforeUnloadEvent) => {
      e.preventDefault();
      e.returnValue = '';
    };
    window.addEventListener('beforeunload', onBeforeUnload);
    return () => window.removeEventListener('beforeunload', onBeforeUnload);
  }, [photos]);

  const handleUpdateConfig = (patch: Partial<CalendarConfig>) => {
    setConfig((prev) => ({ ...prev, ...patch }));
  };

  const handleSelectStyle = (styleId: StyleId) => {
    const styleSpec = CALENDAR_STYLES[styleId];
    setConfig((prev) => ({
      ...prev,
      style: styleId,
      font: styleSpec.defaultFont,
      accentColor: prev.colorCustomized ? prev.accentColor : styleSpec.defaultColor,
    }));
  };

  const handleSelectFont = (fontId: FontId) => {
    setConfig((prev) => ({ ...prev, font: fontId }));
  };

  const handleUpdatePhoto = (monthIndex: number, patch: Partial<PhotoSlot>) => {
    setPhotos((prev) =>
      prev.map((item, idx) => (idx === monthIndex ? { ...item, ...patch } : item))
    );
  };

  const handleSelectSheetMonth = useCallback((m: number) => {
    setActiveMonth(m);
    setSinglePageIndex(m + 1);
  }, []);

  const handleUpdatePhotoFocus = useCallback(
    (monthIndex: number, focusX: number, focusY: number) => {
      setPhotos((prev) =>
        prev.map((item, idx) =>
          idx === monthIndex ? { ...item, focusX, focusY } : item
        )
      );
    },
    []
  );

  const handleTriggerSingleUpload = useCallback(
    (monthIndex: number) => {
      if (processing) return;
      pendingMonthRef.current = monthIndex;
      singleInputRef.current?.click();
    },
    [processing]
  );

  const handleFilesSelected = async (files: FileList | null, onlyMonth: number | null) => {
    if (!files || files.length === 0 || processing) return;

    if (onlyMonth === null && files.length !== 12) {
      showToast(`請一次選擇 12 張圖片；目前選取了 ${files.length} 張。`);
      return;
    }

    setProcessing(true);
    const ordered =
      onlyMonth === null
        ? Array.from(files).sort((a, b) =>
            a.name.localeCompare(b.name, 'zh-Hant', { numeric: true, sensitivity: 'base' })
          )
        : [files[0]];

    const failures: string[] = [];
    const nextPhotos = [...photos];

    try {
      for (let i = 0; i < ordered.length; i++) {
        const targetIdx = onlyMonth === null ? i : onlyMonth;
        showToast(`正在處理第 ${targetIdx + 1} 月圖片…`);
        try {
          const processed = await processImageFile(ordered[i]);
          const prevUrl = nextPhotos[targetIdx].url;
          if (prevUrl && prevUrl.startsWith('blob:')) {
            URL.revokeObjectURL(prevUrl);
          }
          nextPhotos[targetIdx] = processed;
        } catch {
          failures.push(`${targetIdx + 1} 月`);
        }
      }
      setPhotos(nextPhotos);
      if (onlyMonth !== null) {
        setActiveMonth(onlyMonth);
        setSinglePageIndex(onlyMonth + 1);
      }
      showToast(
        failures.length > 0
          ? `${failures.join('、')} 無法讀取，請確認為 JPEG、PNG 或 WebP 格式。`
          : '圖片已套用，可拖曳主圖或開啟裁切調整範圍。'
      );
    } finally {
      setProcessing(false);
    }
  };

  const handleLoadSamplePhotos = () => {
    photos.forEach((p) => {
      if (p.url && p.url.startsWith('blob:')) URL.revokeObjectURL(p.url);
    });
    setPhotos(createSamplePhotos());
    showToast('已載入 12 個月份預設照片');
  };

  const handleClearAllPhotos = () => {
    photos.forEach((p) => {
      if (p.url && p.url.startsWith('blob:')) URL.revokeObjectURL(p.url);
    });
    setPhotos(createEmptyPhotos());
    showToast('已清空所有月份圖片');
  };

  const handleOpenCropModal = useCallback((monthIndex: number) => {
    setActiveMonth(monthIndex);
    setCropMonthIndex(monthIndex);
    setCropModalOpen(true);
  }, []);

  const handleOpenDateEventModal = useCallback((month: number, day: number) => {
    setActiveMonth(month - 1);
    setEditingDate({ month, day });
    setDateModalOpen(true);
  }, []);

  const handleSaveCustomEvent = (event: CustomDateEvent) => {
    const key = `${event.month}-${event.day}`;
    setConfig((prev) => ({
      ...prev,
      customEvents: {
        ...prev.customEvents,
        [key]: event,
      },
    }));
    showToast(`已儲存 ${event.month} 月 ${event.day} 日「${event.title}」`);
  };

  const handleDeleteCustomEvent = (month: number, day: number) => {
    const key = `${month}-${day}`;
    setConfig((prev) => {
      const next = { ...prev.customEvents };
      delete next[key];
      return { ...prev, customEvents: next };
    });
    showToast(`已刪除 ${month} 月 ${day} 日標記`);
  };

  const handleShareLink = async () => {
    try {
      const shareUrl = encodeConfigToShareUrl(config);
      await navigator.clipboard.writeText(shareUrl);
      showToast('已複製版型與設定分享連結');
    } catch {
      showToast('已更新網址，請點擊「預覽與輸出」分享圖卡');
    }
  };

  const handleResetAll = () => {
    photos.forEach((p) => {
      if (p.url && p.url.startsWith('blob:')) URL.revokeObjectURL(p.url);
    });
    clearStoredAppState();
    setConfig({
      ...DEFAULT_CONFIG,
      blessings: [...DEFAULT_BLESSINGS],
      monthAliases: [...DEFAULT_CONFIG.monthAliases],
      customEvents: {},
    });
    setPhotos(createSamplePhotos());
    setActiveMonth(0);
    setSinglePageIndex(0);
    setShowGuides(false);
    setUserZoomed(false);
    setCurrentStep(1);
    try {
      const url = new URL(window.location.href);
      if (url.searchParams.has('cfg')) {
        url.searchParams.delete('cfg');
        window.history.replaceState({}, '', url.toString());
      }
    } catch {
      // Ignore history errors
    }
    showToast('已重設為預設桌曆設定');
  };

  const handleDownloadActivePng = async () => {
    if (exportingPng) return;
    setExportingPng(true);
    showToast(`正在合成 ${activeMonth + 1} 月高畫質 PNG…`);
    try {
      const blob = await renderCalendarPageToPngBlob(activeMonth + 1, config, photos);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      const orientSuffix = config.orientation === 'landscape' ? '-landscape' : '';
      a.download = `2027-calendar-m${String(activeMonth + 1).padStart(2, '0')}-${config.size}${orientSuffix}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(url), 1200);
      showToast(`已下載 ${activeMonth + 1} 月高畫質 PNG`);
    } catch {
      showToast('PNG 下載失敗，請稍後再試');
    } finally {
      setExportingPng(false);
    }
  };

  const handlePrint = async (selectedPages?: number[]) => {
    if (printingRef.current) return;
    printingRef.current = true;
    setPrintPageFilter(selectedPages && selectedPages.length > 0 ? selectedPages : null);
    const cleanup = () => {
      printingRef.current = false;
      setPrintPageFilter(null);
      window.removeEventListener('afterprint', cleanup);
    };
    window.addEventListener('afterprint', cleanup);
    try {
      await document.fonts.ready;
      requestAnimationFrame(() => {
        requestAnimationFrame(() => {
          window.print();
          setTimeout(cleanup, 1500);
        });
      });
    } catch {
      window.print();
      setTimeout(cleanup, 1500);
    }
  };

  const pageIndices = config.includeCover
    ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
    : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  const effectiveSinglePage =
    !config.includeCover && singlePageIndex === 0 ? 1 : singlePageIndex;

  return (
    <div className="min-h-screen bg-[#0A0A0C] text-zinc-100 flex flex-col overflow-x-clip">
      {/* Hidden File Inputs */}
      <input
        ref={bulkInputRef}
        type="file"
        accept="image/*"
        multiple
        className="hidden"
        onChange={(e) => {
          void handleFilesSelected(e.target.files, null);
          e.target.value = '';
        }}
      />
      <input
        ref={singleInputRef}
        type="file"
        accept="image/*"
        className="hidden"
        onChange={(e) => {
          void handleFilesSelected(e.target.files, pendingMonthRef.current);
          e.target.value = '';
        }}
      />

      {/* Top Navigation Bar */}
      <TopBar
        viewMode={viewMode}
        onChangeViewMode={(mode) => {
          setViewMode(mode);
          setUserZoomed(false);
        }}
        onOpenCropActive={() => handleOpenCropModal(activeMonth)}
        onShareLink={() => void handleShareLink()}
        onOpenExportPreview={() => setExportModalOpen(true)}
      />

      {/* Main Studio Workspace */}
      <div className="flex-1 flex flex-col lg:flex-row">
        <ControlSidebar
          currentStep={currentStep}
          onChangeStep={setCurrentStep}
          config={config}
          photos={photos}
          activeMonth={activeMonth}
          processing={processing}
          exportingPng={exportingPng}
          onUpdateConfig={handleUpdateConfig}
          onSelectStyle={handleSelectStyle}
          onSelectFont={handleSelectFont}
          onSelectMonth={handleSelectSheetMonth}
          onPreviewCover={() => {
            setViewMode('single');
            setSinglePageIndex(0);
          }}
          onOpenCropModal={handleOpenCropModal}
          onTriggerBulkUpload={() => bulkInputRef.current?.click()}
          onTriggerSingleUpload={handleTriggerSingleUpload}
          onUpdatePhoto={handleUpdatePhoto}
          onLoadSamplePhotos={handleLoadSamplePhotos}
          onClearAllPhotos={handleClearAllPhotos}
          onUpdateBlessing={(idx, val) => {
            setConfig((prev) => ({
              ...prev,
              blessings: prev.blessings.map((b, i) => (i === idx ? val : b)),
            }));
          }}
          onResetBlessings={() =>
            handleUpdateConfig({ blessings: [...DEFAULT_BLESSINGS] })
          }
          onResetAll={handleResetAll}
          onOpenExportPreview={() => setExportModalOpen(true)}
          onPrint={() => void handlePrint()}
          onDownloadActivePng={() => void handleDownloadActivePng()}
          onShareLink={() => void handleShareLink()}
          onOpenDateEventModal={handleOpenDateEventModal}
          onDeleteCustomEvent={handleDeleteCustomEvent}
        />

        {/* Preview Stage */}
        <main ref={stageRef} className="flex-1 min-w-0 flex flex-col overflow-x-clip print-only-container">
          {/* Unified Sticky Preview Toolbar (+ Capsule Strip in Single Mode) */}
          <div className="no-print sticky top-14 z-20 bg-[#0A0A0C]/90 backdrop-blur-md border-b border-white/[0.06]">
            <div className="px-4 sm:px-6 py-2.5 flex flex-wrap items-center justify-between gap-3">
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex items-center p-0.5 rounded-lg bg-white/[0.05] border border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('grid');
                    setUserZoomed(false);
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    viewMode === 'grid'
                      ? 'bg-white text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  全部頁面
                </button>
                <button
                  type="button"
                  onClick={() => {
                    setViewMode('single');
                    setUserZoomed(false);
                  }}
                  className={`px-2.5 py-1 rounded-md text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                    viewMode === 'single'
                      ? 'bg-white text-zinc-950'
                      : 'text-zinc-400 hover:text-zinc-200'
                  }`}
                >
                  單頁檢視
                </button>
              </div>

              <span className="text-xs text-zinc-400 whitespace-nowrap tabular-nums">
                {pageIndices.length} 頁 · {getPaperDimensions(config.size, config.orientation).label}
              </span>
            </div>

            <div className="relative flex items-center gap-2">
              <button
                type="button"
                onClick={() => setLayoutPanelOpen((prev) => !prev)}
                className={`min-h-[34px] px-2.5 py-1 rounded-lg border text-xs flex items-center gap-1.5 whitespace-nowrap cursor-pointer transition-colors ${
                  layoutPanelOpen ||
                  showGuides ||
                  config.orientation !== 'portrait' ||
                  config.headerAlign !== 'center' ||
                  config.cellAlign !== 'center' ||
                  config.gridBorderStyle !== 'auto' ||
                  config.gridGapMm > 0 ||
                  config.rowHeightScale !== 1 ||
                  config.sectionGapScale !== 1
                    ? 'bg-white text-zinc-950 border-white font-medium'
                    : 'bg-white/[0.05] hover:bg-white/[0.1] border-white/[0.08] text-zinc-200'
                }`}
              >
                <SlidersHorizontal className="w-3.5 h-3.5" />
                <span>排版格線</span>
              </button>

              <button
                type="button"
                onClick={() => handleOpenCropModal(activeMonth)}
                className="min-h-[34px] px-2.5 py-1 rounded-lg bg-white/[0.05] hover:bg-white/[0.1] border border-white/[0.08] text-xs text-zinc-200 flex items-center gap-1.5 whitespace-nowrap cursor-pointer"
              >
                <Crop className="w-3.5 h-3.5" />
                <span>裁切 {activeMonth + 1} 月</span>
              </button>

              <div className="hidden sm:flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.04] border border-white/[0.08]">
                <button
                  type="button"
                  onClick={() => {
                    setUserZoomed(true);
                    setZoomPercent((z) => Math.max(30, z - 10));
                  }}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                  aria-label="縮小預覽"
                >
                  <ZoomOut className="w-3.5 h-3.5" />
                </button>
                <input
                  type="range"
                  min={30}
                  max={120}
                  value={zoomPercent}
                  onChange={(e) => {
                    setUserZoomed(true);
                    setZoomPercent(Number(e.target.value));
                  }}
                  className="w-20 accent-white cursor-pointer"
                  aria-label="預覽縮放"
                />
                <button
                  type="button"
                  onClick={() => {
                    setUserZoomed(true);
                    setZoomPercent((z) => Math.min(120, z + 10));
                  }}
                  className="text-zinc-400 hover:text-white cursor-pointer"
                  aria-label="放大預覽"
                >
                  <ZoomIn className="w-3.5 h-3.5" />
                </button>
                <span className="text-[11px] text-zinc-300 tabular-nums w-8 text-right">
                  {zoomPercent}%
                </span>
              </div>

              {layoutPanelOpen && (
                <>
                  {/* Desktop Popover */}
                  <div className="hidden sm:block sm:absolute sm:right-0 sm:top-11 z-40">
                    <LayoutGridControls
                      config={config}
                      showGuides={showGuides}
                      onToggleGuides={() => setShowGuides((prev) => !prev)}
                      onUpdateConfig={handleUpdateConfig}
                      onClose={() => setLayoutPanelOpen(false)}
                    />
                  </div>

                  {/* Mobile Bottom-Up Sheet */}
                  <div className="sm:hidden">
                    <BottomSheet
                      isOpen={layoutPanelOpen}
                      title="排版對齊與格線微調"
                      onClose={() => setLayoutPanelOpen(false)}
                    >
                      <LayoutGridControls
                        config={config}
                        showGuides={showGuides}
                        onToggleGuides={() => setShowGuides((prev) => !prev)}
                        onUpdateConfig={handleUpdateConfig}
                      />
                    </BottomSheet>
                  </div>
                </>
              )}
            </div>
            </div>

            {/* Fixed-Width Horizontal Swipeable Capsule Bar in Single Page Mode */}
            {viewMode === 'single' && (
              <div className="px-3 sm:px-4 py-2 border-t border-white/[0.06] bg-[#0E0E12]/90">
                <CapsulePageStrip
                  items={pageIndices.map((idx) => ({
                    id: idx,
                    label: idx === 0 ? '封面' : `${idx} 月`,
                  }))}
                  activeId={effectiveSinglePage}
                  onSelect={(idx) => {
                    setSinglePageIndex(idx);
                    if (idx > 0) setActiveMonth(idx - 1);
                  }}
                  showArrows
                  ariaLabel="預覽月份膠囊選單"
                />
              </div>
            )}
          </div>

          {/* Sheets Canvas */}
          <div className="flex-1 w-full min-w-0 overflow-x-clip px-4 py-5 sm:p-7 pb-32 lg:pb-12 flex flex-wrap justify-center items-start gap-6 print:block print:p-0">
            {pageIndices.map((pageIdx) => {
              const hiddenInSingleMode =
                viewMode === 'single' && effectiveSinglePage !== pageIdx;
              const excludedFromPrint =
                printPageFilter !== null && !printPageFilter.includes(pageIdx);

              const visibilityClass = excludedFromPrint
                ? hiddenInSingleMode
                  ? 'hidden'
                  : 'block print:hidden'
                : hiddenInSingleMode
                  ? 'hidden print:block'
                  : 'block';

              return (
                <div key={pageIdx} className={visibilityClass}>
                  <CalendarSheet
                    pageIndex={pageIdx}
                    config={config}
                    photos={photos}
                    zoomScale={zoomPercent / 100}
                    activeMonth={activeMonth}
                    showGuides={showGuides}
                    onSelectMonth={handleSelectSheetMonth}
                    onUpdatePhotoFocus={handleUpdatePhotoFocus}
                    onOpenCropModal={handleOpenCropModal}
                    onTriggerUploadMonth={handleTriggerSingleUpload}
                    onEditDate={handleOpenDateEventModal}
                  />
                </div>
              );
            })}
          </div>
        </main>
      </div>

      {/* Mobile Thumb-Zone Sticky Guided Wizard Bar */}
      <div className="no-print lg:hidden fixed bottom-0 left-0 right-0 z-30 bg-[#0A0A0C]/90 backdrop-blur-xl border-t border-white/[0.08] px-4 pt-2.5 pb-[calc(12px+env(safe-area-inset-bottom))] flex items-center gap-2">
        {currentStep > 1 && (
          <button
            type="button"
            onClick={() => setCurrentStep((s) => (s - 1) as WizardStep)}
            className="min-h-[44px] px-3.5 rounded-[12px] bg-white/[0.08] border border-white/[0.1] text-white text-xs font-medium flex items-center gap-1 whitespace-nowrap cursor-pointer"
          >
            <ArrowLeft className="w-4 h-4" />
            <span>上一步</span>
          </button>
        )}
        <button
          type="button"
          onClick={() => {
            if (currentStep < 4) {
              setCurrentStep((s) => (s + 1) as WizardStep);
            } else {
              setExportModalOpen(true);
            }
          }}
          className="flex-1 min-h-[44px] px-4 rounded-[12px] bg-white text-zinc-950 font-semibold text-sm flex items-center justify-center gap-2 whitespace-nowrap cursor-pointer"
        >
          <span>{MOBILE_NEXT_LABELS[currentStep]}</span>
          {currentStep < 4 ? (
            <ArrowRight className="w-4 h-4" />
          ) : (
            <Eye className="w-4 h-4" />
          )}
        </button>
      </div>

      {/* Toast Notification */}
      {toastMessage && (
        <div
          role="status"
          aria-live="polite"
          className="no-print fixed bottom-20 lg:bottom-6 right-4 sm:right-6 z-40 max-w-sm px-4 py-2.5 rounded-[12px] bg-zinc-900/95 backdrop-blur-xl border border-white/15 text-xs text-zinc-100 shadow-2xl"
        >
          {toastMessage}
        </div>
      )}

      {/* Photo Crop & Zoom Modal */}
      <PhotoCropModal
        isOpen={cropModalOpen}
        monthIndex={cropMonthIndex}
        photos={photos}
        paperSize={config.size}
        orientation={config.orientation}
        styleId={config.style}
        onClose={() => setCropModalOpen(false)}
        onChangeMonth={(idx) => {
          setCropMonthIndex(idx);
          setActiveMonth(idx);
          setSinglePageIndex(idx + 1);
        }}
        onUpdatePhoto={handleUpdatePhoto}
        onTriggerUpload={handleTriggerSingleUpload}
      />

      {/* Pre-Output Preview, PNG Export & Share Modal */}
      <ExportPreviewModal
        isOpen={exportModalOpen}
        initialPageIndex={viewMode === 'single' ? effectiveSinglePage : config.includeCover ? 0 : 1}
        config={config}
        photos={photos}
        onClose={() => setExportModalOpen(false)}
        onPrint={(pages) => void handlePrint(pages)}
        onSelectMonth={(idx) => {
          setActiveMonth(idx);
          setSinglePageIndex(idx + 1);
        }}
        onUpdatePhotoFocus={handleUpdatePhotoFocus}
        onOpenCropModal={handleOpenCropModal}
        onTriggerUploadMonth={handleTriggerSingleUpload}
      />

      {/* Custom Holiday, Anniversary & Memo Editor Modal */}
      <DateEventModal
        isOpen={dateModalOpen}
        initialMonth={editingDate.month}
        initialDay={editingDate.day}
        existingEvents={config.customEvents}
        onClose={() => setDateModalOpen(false)}
        onSaveEvent={handleSaveCustomEvent}
        onDeleteEvent={handleDeleteCustomEvent}
      />
    </div>
  );
}
