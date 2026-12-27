import {
  AlertTriangle,
  Check,
  CheckCircle2,
  Download,
  FileText,
  Layers,
  Link2,
  Printer,
  Share2,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { useEffect, useMemo, useRef, useState } from 'react';
import { CALENDAR_STYLES, FONT_PAIRINGS, PAPER_SIZES } from '../data/calendar2027';
import type { CalendarConfig, PhotoSlot } from '../types/calendar';
import { renderCalendarPageToPngBlob } from '../utils/canvasExport';
import {
  blobToDataUrl,
  buildZipBlob,
  triggerBlobDownload,
  type DownloadFileEntry,
} from '../utils/downloadHelper';
import { getPaperDimensions } from '../utils/sheetLayout';
import { encodeConfigToShareUrl } from '../utils/shareState';
import { BottomSheet } from './BottomSheet';
import { CalendarSheet } from './CalendarSheet';
import { CapsulePageStrip } from './CapsulePageStrip';

interface ExportPreviewModalProps {
  isOpen: boolean;
  initialPageIndex: number;
  config: CalendarConfig;
  photos: PhotoSlot[];
  onClose: () => void;
  onPrint: (selectedPages?: number[]) => void;
  onSelectMonth: (monthIndex: number) => void;
  onUpdatePhotoFocus: (monthIndex: number, fx: number, fy: number) => void;
  onOpenCropModal: (monthIndex: number) => void;
  onTriggerUploadMonth: (monthIndex: number) => void;
}

type ActiveDetailSheet = 'specs' | 'check' | 'custom-export' | 'saved-image' | null;

interface SavedImagePreview {
  title: string;
  fileName: string;
  dataUrl: string;
  blob: Blob;
}

export function ExportPreviewModal({
  isOpen,
  initialPageIndex,
  config,
  photos,
  onClose,
  onPrint,
  onSelectMonth,
  onUpdatePhotoFocus,
  onOpenCropModal,
  onTriggerUploadMonth,
}: ExportPreviewModalProps) {
  const [pageIdx, setPageIdx] = useState(initialPageIndex);
  const [busyAction, setBusyAction] = useState<'png' | 'batch' | 'share' | null>(null);
  const [batchProgress, setBatchProgress] = useState<{ done: number; total: number } | null>(null);
  const [feedback, setFeedback] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [previewScale, setPreviewScale] = useState<number>(0.6);
  const [detailSheet, setDetailSheet] = useState<ActiveDetailSheet>(null);
  const [selectedPages, setSelectedPages] = useState<number[]>([]);
  const [savedImage, setSavedImage] = useState<SavedImagePreview | null>(null);
  const previewContainerRef = useRef<HTMLDivElement>(null);

  const pageList = useMemo(
    () =>
      config.includeCover
        ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
        : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12],
    [config.includeCover]
  );

  useEffect(() => {
    if (!isOpen) return;
    if (!config.includeCover && initialPageIndex === 0) {
      setPageIdx(1);
    } else {
      setPageIdx(initialPageIndex);
    }
    setFeedback('');
    setCopiedLink(false);
    setDetailSheet(null);
    setBatchProgress(null);
    setSavedImage(null);
    setSelectedPages(pageList);
  }, [isOpen, initialPageIndex, config.includeCover, pageList]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (detailSheet !== null) return;
      if (e.key === 'Escape') onClose();
      if (e.key === 'ArrowLeft') {
        setPageIdx((prev) => {
          const i = pageList.indexOf(prev);
          return pageList[(i - 1 + pageList.length) % pageList.length];
        });
      }
      if (e.key === 'ArrowRight') {
        setPageIdx((prev) => {
          const i = pageList.indexOf(prev);
          return pageList[(i + 1) % pageList.length];
        });
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose, pageList, detailSheet]);

  useEffect(() => {
    if (!isOpen) return;
    const el = previewContainerRef.current;
    if (!el) return;

    const updateScale = () => {
      const dims = getPaperDimensions(config.size, config.orientation);
      const mmToPx = 96 / 25.4;
      const sheetW = dims.w * mmToPx;
      const sheetH = dims.h * mmToPx;
      const maxW = Math.max(150, el.clientWidth - 20);
      const maxH = Math.max(150, el.clientHeight - 10);
      const scale = Math.min(1.06, maxW / sheetW, maxH / sheetH);
      setPreviewScale(Math.max(0.2, Number(scale.toFixed(3))));
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    window.addEventListener('resize', updateScale);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, [isOpen, config.size, config.orientation]);

  if (!isOpen) return null;

  const paper = PAPER_SIZES[config.size];
  const dims = getPaperDimensions(config.size, config.orientation);
  const styleSpec = CALENDAR_STYLES[config.style];
  const fontSpec = FONT_PAIRINGS[config.font];

  const lowResMonths = photos
    .map((p, idx) =>
      p.url && !p.isSample && Math.min(p.w, p.h) < paper.minPx ? idx + 1 : null
    )
    .filter((v): v is number => v !== null);

  const missingMonths = photos
    .map((p, idx) => (!p.url ? idx + 1 : null))
    .filter((v): v is number => v !== null);

  const checkIssueCount = (missingMonths.length > 0 ? 1 : 0) + (lowResMonths.length > 0 ? 1 : 0);

  const currentPos = Math.max(0, pageList.indexOf(pageIdx));
  const pageTitle = pageIdx === 0 ? '封面' : `${pageIdx} 月`;

  const capsuleItems = pageList.map((p) => ({
    id: p,
    label: p === 0 ? '封面' : `${p} 月`,
    hasDot: p > 0 && (!photos[p - 1].url || (!photos[p - 1].isSample && Math.min(photos[p - 1].w, photos[p - 1].h) < paper.minPx)),
  }));

  const handleDownloadCurrentPng = async () => {
    if (busyAction) return;
    setBusyAction('png');
    setFeedback(`正在合成「${pageTitle}」PNG…`);
    try {
      const blob = await renderCalendarPageToPngBlob(pageIdx, config, photos);
      const orientSuffix = config.orientation === 'landscape' ? '-landscape' : '';
      const fileName = `2027-calendar-${pageIdx === 0 ? 'cover' : `m${String(pageIdx).padStart(2, '0')}`}-${config.size}${orientSuffix}.png`;
      const dataUrl = await blobToDataUrl(blob);
      setSavedImage({ title: pageTitle, fileName, dataUrl, blob });
      triggerBlobDownload(blob, fileName);
      setFeedback(`已送出下載「${pageTitle}」PNG`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : '匯出失敗');
    } finally {
      setBusyAction(null);
    }
  };

  const handleBatchDownloadPng = async (targets: number[]) => {
    if (busyAction || targets.length === 0) return;
    const orderedTargets = pageList.filter((p) => targets.includes(p));
    if (orderedTargets.length === 1) {
      const target = orderedTargets[0];
      const label = target === 0 ? '封面' : `${target} 月`;
      setBusyAction('batch');
      setDetailSheet(null);
      setFeedback(`正在合成「${label}」PNG…`);
      try {
        const blob = await renderCalendarPageToPngBlob(target, config, photos);
        const orientSuffix = config.orientation === 'landscape' ? '-landscape' : '';
        const fileName = `2027-calendar-${target === 0 ? 'cover' : `m${String(target).padStart(2, '0')}`}-${config.size}${orientSuffix}.png`;
        const dataUrl = await blobToDataUrl(blob);
        setSavedImage({ title: label, fileName, dataUrl, blob });
        triggerBlobDownload(blob, fileName);
        setFeedback(`已送出下載「${label}」PNG`);
      } catch (err) {
        setFeedback(err instanceof Error ? err.message : '匯出失敗');
      } finally {
        setBusyAction(null);
        setBatchProgress(null);
      }
      return;
    }

    setBusyAction('batch');
    setSavedImage(null);
    setBatchProgress({ done: 0, total: orderedTargets.length });
    setDetailSheet(null);
    const orientSuffix = config.orientation === 'landscape' ? '-landscape' : '';
    const entries: DownloadFileEntry[] = [];
    try {
      for (let i = 0; i < orderedTargets.length; i++) {
        const target = orderedTargets[i];
        const label = target === 0 ? '封面' : `${target} 月`;
        setFeedback(`正在合成 ${label}（${i + 1} / ${orderedTargets.length}）…`);
        const blob = await renderCalendarPageToPngBlob(target, config, photos);
        const fileName = `2027-calendar-${target === 0 ? 'cover' : `m${String(target).padStart(2, '0')}`}-${config.size}${orientSuffix}.png`;
        entries.push({ fileName, blob });
        setBatchProgress({ done: i + 1, total: orderedTargets.length });
      }
      setFeedback(`正在打包 ZIP（${entries.length} 頁）…`);
      const zipBlob = await buildZipBlob(entries, (pct) => {
        setFeedback(`正在打包 ZIP（${pct}%）…`);
      });
      const zipName = `2027-calendar-${config.size}${orientSuffix}-${entries.length}pages.zip`;
      triggerBlobDownload(zipBlob, zipName);
      setFeedback(`已下載 ZIP 壓縮包（含 ${entries.length} 頁 PNG）`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : '批次匯出失敗');
    } finally {
      setBusyAction(null);
      setBatchProgress(null);
    }
  };

  const handleSavePreviewImageAgain = async () => {
    if (!savedImage) return;
    try {
      const file = new File([savedImage.blob], savedImage.fileName, { type: 'image/png' });
      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `2027 客製桌曆 · ${savedImage.title}`,
          files: [file],
        });
        setFeedback('分享完成');
        return;
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') return;
    }
    triggerBlobDownload(savedImage.blob, savedImage.fileName);
    setFeedback(`已重新送出下載「${savedImage.title}」PNG`);
  };

  const handleCopyShareLink = async () => {
    try {
      const shareUrl = encodeConfigToShareUrl(config);
      await navigator.clipboard.writeText(shareUrl);
      setCopiedLink(true);
      setFeedback('已複製版型與設定分享連結');
      setTimeout(() => setCopiedLink(false), 2500);
    } catch {
      setFeedback('無法存取剪貼簿，請直接複製瀏覽器網址');
    }
  };

  const handleNativeShare = async () => {
    if (busyAction) return;
    setBusyAction('share');
    setFeedback('正在準備分享圖卡...');
    try {
      const blob = await renderCalendarPageToPngBlob(pageIdx, config, photos);
      const fileName = `2027-calendar-${pageIdx === 0 ? 'cover' : `m${String(pageIdx).padStart(2, '0')}`}.png`;
      const file = new File([blob], fileName, { type: 'image/png' });
      const shareUrl = encodeConfigToShareUrl(config);

      if (navigator.canShare && navigator.canShare({ files: [file] })) {
        await navigator.share({
          title: `2027 客製桌曆 · ${pageTitle}`,
          text: `${config.coverTitle || '2027 客製桌曆'}（${styleSpec.name} · ${fontSpec.name}）`,
          files: [file],
        });
        setFeedback('分享完成');
      } else if (navigator.share) {
        await navigator.share({
          title: `2027 客製桌曆 · ${pageTitle}`,
          text: `${config.coverTitle || '2027 客製桌曆'}（${styleSpec.name}）`,
          url: shareUrl,
        });
        setFeedback('已開啟分享面板');
      } else {
        await navigator.clipboard.writeText(shareUrl);
        triggerBlobDownload(blob, fileName);
        setFeedback('已下載分享圖卡並複製設定連結');
      }
    } catch (err) {
      if (err instanceof Error && err.name === 'AbortError') {
        setFeedback('');
      } else {
        setFeedback('已準備好連結與圖片，可直接使用下方按鈕下載或複製');
      }
    } finally {
      setBusyAction(null);
    }
  };

  const togglePageSelection = (p: number) => {
    setSelectedPages((prev) =>
      prev.includes(p) ? prev.filter((item) => item !== p) : [...prev, p]
    );
  };

  return (
    <>
      <div
        className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md p-0 sm:p-5"
        onClick={onClose}
        role="dialog"
        aria-modal="true"
        aria-label="輸出前預覽與分享"
      >
        <div
          className="w-full sm:max-w-5xl bg-[#121216]/95 backdrop-blur-xl border border-white/10 rounded-t-[24px] sm:rounded-[16px] shadow-2xl overflow-hidden flex flex-col h-[93dvh] sm:h-[88vh] max-h-[93dvh]"
          onClick={(e) => e.stopPropagation()}
        >
          {/* Mobile Drag Handle */}
          <div className="sm:hidden flex justify-center pt-2 pb-0.5 shrink-0">
            <div className="w-10 h-1 rounded-full bg-white/20" />
          </div>

          {/* Minimal Header */}
          <div className="flex items-center justify-between px-4 py-2.5 border-b border-white/10 shrink-0">
            <div className="flex items-center gap-2.5 min-w-0">
              <h2 className="text-sm sm:text-base font-semibold text-white whitespace-nowrap">
                預覽與輸出
              </h2>
              <span className="text-xs text-zinc-400 truncate tabular-nums">
                {dims.label} · {pageTitle} ({currentPos + 1}/{pageList.length})
              </span>
            </div>
            <button
              type="button"
              onClick={onClose}
              className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full bg-white/[0.06] hover:bg-white/[0.14] text-zinc-300 cursor-pointer"
              aria-label="關閉預覽"
            >
              <X className="w-4 h-4" />
            </button>
          </div>

          {/* Main Body: Maximized Preview Stage + Compact Action Panel */}
          <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-hidden">
            {/* Preview Stage */}
            <div className="flex-1 min-w-0 min-h-0 bg-[#0A0A0C] flex flex-col items-center justify-between px-3 sm:px-5 pt-2 pb-2.5 overflow-hidden">
              {/* Maximized Calendar Sheet Area */}
              <div
                ref={previewContainerRef}
                className="w-full flex-1 min-h-0 flex items-center justify-center py-1 overflow-hidden"
              >
                <CalendarSheet
                  pageIndex={pageIdx}
                  config={config}
                  photos={photos}
                  zoomScale={previewScale}
                  activeMonth={pageIdx === 0 ? -1 : pageIdx - 1}
                  onSelectMonth={onSelectMonth}
                  onUpdatePhotoFocus={onUpdatePhotoFocus}
                  onOpenCropModal={onOpenCropModal}
                  onTriggerUploadMonth={onTriggerUploadMonth}
                />
              </div>

              {/* Unified Single-Row Prev/Next + Fixed-Width Capsule Swipe Bar */}
              <div className="w-full pt-2 shrink-0">
                <CapsulePageStrip
                  items={capsuleItems}
                  activeId={pageIdx}
                  onSelect={setPageIdx}
                  showArrows
                  ariaLabel="預覽頁面切換"
                />
              </div>
            </div>

          {/* Right / Bottom Compact Action Rail */}
          <div className="w-full lg:w-80 shrink-0 border-t lg:border-t-0 lg:border-l border-white/10 p-3.5 sm:p-4 pb-[calc(14px+env(safe-area-inset-bottom))] lg:pb-4 flex flex-col justify-between gap-3 bg-[#141418]/90">
            {/* Collapsed Accordion Triggers (Open Bottom Sheet without shifting preview!) */}
            <div className="grid grid-cols-2 lg:grid-cols-1 gap-2">
              <button
                type="button"
                onClick={() => setDetailSheet('specs')}
                className="w-full min-h-[40px] px-3 py-2 rounded-[12px] bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-left flex items-center justify-between gap-2 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  <FileText className="w-3.5 h-3.5 text-zinc-400 shrink-0" />
                  <span className="text-xs font-medium text-zinc-200 truncate">輸出規格摘要</span>
                </span>
                <span className="text-[11px] text-zinc-400 shrink-0 tabular-nums">
                  {dims.shortLabel} · {pageList.length}頁
                </span>
              </button>

              <button
                type="button"
                onClick={() => setDetailSheet('check')}
                className="w-full min-h-[40px] px-3 py-2 rounded-[12px] bg-white/[0.04] hover:bg-white/[0.08] border border-white/[0.08] text-left flex items-center justify-between gap-2 transition-colors cursor-pointer"
              >
                <span className="flex items-center gap-1.5 min-w-0">
                  {checkIssueCount > 0 ? (
                    <AlertTriangle className="w-3.5 h-3.5 text-amber-400 shrink-0" />
                  ) : (
                    <CheckCircle2 className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                  )}
                  <span className="text-xs font-medium text-zinc-200 truncate">輸出前檢查</span>
                </span>
                <span
                  className={`text-[11px] shrink-0 ${
                    checkIssueCount > 0 ? 'text-amber-400' : 'text-emerald-400'
                  }`}
                >
                  {checkIssueCount > 0 ? `${checkIssueCount} 項提醒` : '全部就緒'}
                </span>
              </button>
            </div>

            {/* Export & Share Actions (All or Custom Selection) */}
            <div className="space-y-2">
              {feedback && (
                <div className="text-xs text-zinc-200 bg-white/[0.06] border border-white/10 rounded-[10px] px-3 py-2 flex items-center justify-between gap-2">
                  <span className="truncate">{feedback}</span>
                  {batchProgress ? (
                    <span className="tabular-nums text-[11px] text-zinc-400 shrink-0">
                      {batchProgress.done}/{batchProgress.total}
                    </span>
                  ) : savedImage && !busyAction ? (
                    <button
                      type="button"
                      onClick={() => setDetailSheet('saved-image')}
                      className="text-[11px] font-medium text-white underline underline-offset-2 shrink-0 cursor-pointer whitespace-nowrap"
                    >
                      長按儲存
                    </button>
                  ) : null}
                </div>
              )}

              {config.size === 'MOBILE' ? (
                <>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={() => void handleBatchDownloadPng(pageList)}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-[12px] bg-white text-zinc-950 hover:bg-zinc-200 font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-4 h-4" />
                    <span>全部下載 ZIP（{pageList.length} 張）</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={handleDownloadCurrentPng}
                      className="min-h-[40px] px-3 py-2 rounded-[12px] bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-white font-medium text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>下載{pageTitle}</span>
                    </button>

                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => setDetailSheet('custom-export')}
                      className="min-h-[40px] px-3 py-2 rounded-[12px] bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-white font-medium text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      <Layers className="w-3.5 h-3.5" />
                      <span>自選頁面</span>
                    </button>
                  </div>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={() => onPrint()}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-[12px] bg-white text-zinc-950 hover:bg-zinc-200 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-4 h-4" />
                    <span>列印 / PDF（{pageList.length} 頁）</span>
                  </button>

                  <div className="grid grid-cols-2 gap-2">
                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => void handleBatchDownloadPng(pageList)}
                      className="min-h-[40px] px-3 py-2 rounded-[12px] bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-white font-medium text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>全部 ZIP</span>
                    </button>

                    <button
                      type="button"
                      disabled={busyAction !== null}
                      onClick={() => setDetailSheet('custom-export')}
                      className="min-h-[40px] px-3 py-2 rounded-[12px] bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.12] text-white font-medium text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                    >
                      <SlidersHorizontal className="w-3.5 h-3.5" />
                      <span>自選頁面</span>
                    </button>
                  </div>
                </>
              )}

              <div className="grid grid-cols-3 gap-2">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleDownloadCurrentPng}
                  className="min-h-[38px] px-2.5 py-2 rounded-[12px] bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 font-medium text-xs flex items-center justify-center gap-1 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <Download className="w-3.5 h-3.5 shrink-0" />
                  <span>本頁</span>
                </button>

                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleNativeShare}
                  className="min-h-[38px] px-2.5 py-2 rounded-[12px] bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 font-medium text-xs flex items-center justify-center gap-1 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <Share2 className="w-3.5 h-3.5 shrink-0" />
                  <span>分享</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="min-h-[38px] px-2.5 py-2 rounded-[12px] bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 font-medium text-xs flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400 shrink-0" />
                      <span>已複製</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="w-3.5 h-3.5 shrink-0" />
                      <span>連結</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>

      {/* Bottom Sheet 1: Export Specs Summary */}
      <BottomSheet
        isOpen={detailSheet === 'specs'}
        title="輸出規格摘要"
        subtitle={`${dims.label} · 共 ${pageList.length} 頁`}
        onClose={() => setDetailSheet(null)}
      >
        <div className="rounded-[12px] bg-white/[0.04] border border-white/[0.08] p-4 space-y-2.5">
          <div className="flex justify-between">
            <span className="text-zinc-400">紙張 / 畫布規格</span>
            <span className="text-zinc-100 tabular-nums font-medium">
              {dims.label} ({dims.dimensionsText})
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">
              {config.size === 'MOBILE'
                ? config.orientation === 'landscape'
                  ? '頂部安全區'
                  : '頂部時鐘空間'
                : '線圈裝訂邊'}
            </span>
            <span className="text-zinc-100">
              {config.includeBinding ? `預留 ${dims.bindingMm} mm` : '不預留'}
            </span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">視覺風格</span>
            <span className="text-zinc-100">{styleSpec.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">字型組合</span>
            <span className="text-zinc-100">{fontSpec.name}</span>
          </div>
          <div className="flex justify-between">
            <span className="text-zinc-400">包含頁面</span>
            <span className="text-zinc-100">
              {config.includeCover ? '封面 + 1–12 月（13 頁）' : '1–12 月（12 頁）'}
            </span>
          </div>
        </div>
      </BottomSheet>

      {/* Bottom Sheet 2: Pre-export Inspection & Print Tips */}
      <BottomSheet
        isOpen={detailSheet === 'check'}
        title="輸出前檢查"
        subtitle={checkIssueCount > 0 ? `偵測到 ${checkIssueCount} 項提醒` : '圖片與規格皆已就緒'}
        onClose={() => setDetailSheet(null)}
      >
        <div className="rounded-[12px] bg-white/[0.04] border border-white/[0.08] p-4 space-y-3">
          {missingMonths.length > 0 ? (
            <div className="flex items-start gap-2 text-amber-400 leading-relaxed">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                尚有 {missingMonths.join('、')} 月未上傳圖片（匯出時該月圖片區將留白）。
              </span>
            </div>
          ) : (
            <div className="flex items-center gap-2 text-emerald-400">
              <CheckCircle2 className="w-4 h-4 shrink-0" />
              <span>12 個月份圖片皆已就緒。</span>
            </div>
          )}

          {lowResMonths.length > 0 && (
            <div className="flex items-start gap-2 text-amber-400 leading-relaxed">
              <AlertTriangle className="w-4 h-4 shrink-0 mt-0.5" />
              <span>
                {lowResMonths.join('、')} 月解析度低於 {paper.minPx}px，放大輸出可能略微模糊。
              </span>
            </div>
          )}

          <div className="pt-2 border-t border-white/[0.08] text-zinc-400 leading-relaxed">
            {config.size === 'MOBILE'
              ? config.orientation === 'landscape'
                ? '橫式桌布為 19.5:9 高解析比例 (2808×1296 px)，適合平板或電腦／橫向螢幕桌布。'
                : '手機桌布為 9:19.5 高解析直幅比例 (1296×2808 px)，下載 PNG 後可直接設為鎖定或主畫面桌布。'
              : `列印 PDF 建議：方向選「${config.orientation === 'landscape' ? '橫向' : '直向'}」、邊界設為「無」、勾選「背景圖形」、縮放 100%，並關閉頁首與頁尾。`}
          </div>
        </div>
      </BottomSheet>

      {/* Bottom Sheet 3: Custom Page Selection Export */}
      <BottomSheet
        isOpen={detailSheet === 'custom-export'}
        title="自選頁面匯出"
        subtitle={`已選 ${selectedPages.length} / ${pageList.length} 頁`}
        onClose={() => setDetailSheet(null)}
        footer={
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              disabled={selectedPages.length === 0 || busyAction !== null}
              onClick={() => void handleBatchDownloadPng(selectedPages)}
              className="min-h-[44px] px-3 py-2 rounded-[12px] bg-white text-zinc-950 hover:bg-zinc-200 disabled:opacity-40 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>
                {selectedPages.length > 1
                  ? `下載 ZIP（${selectedPages.length}）`
                  : `下載 PNG（${selectedPages.length}）`}
              </span>
            </button>
            <button
              type="button"
              disabled={selectedPages.length === 0}
              onClick={() => {
                const ordered = pageList.filter((p) => selectedPages.includes(p));
                setDetailSheet(null);
                onPrint(ordered);
              }}
              className="min-h-[44px] px-3 py-2 rounded-[12px] bg-white/10 hover:bg-white/15 border border-white/15 text-white disabled:opacity-40 font-medium text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Printer className="w-4 h-4" />
              <span>列印 / PDF（{selectedPages.length}）</span>
            </button>
          </div>
        }
      >
        <div className="flex items-center justify-between gap-2 pb-1">
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              onClick={() => setSelectedPages(pageList)}
              className="px-2.5 py-1 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-[11px] text-zinc-200 cursor-pointer"
            >
              全選
            </button>
            <button
              type="button"
              onClick={() => setSelectedPages([pageIdx])}
              className="px-2.5 py-1 rounded-full bg-white/[0.08] hover:bg-white/[0.14] text-[11px] text-zinc-200 cursor-pointer"
            >
              僅選本頁
            </button>
            <button
              type="button"
              onClick={() => setSelectedPages([])}
              className="px-2.5 py-1 rounded-full bg-white/[0.05] hover:bg-white/[0.1] text-[11px] text-zinc-400 cursor-pointer"
            >
              清除
            </button>
          </div>
        </div>

        <div className="grid grid-cols-4 sm:grid-cols-5 gap-2 pt-1">
          {pageList.map((p) => {
            const checked = selectedPages.includes(p);
            return (
              <button
                key={p}
                type="button"
                onClick={() => togglePageSelection(p)}
                className={`min-h-[38px] px-2 py-1.5 rounded-full border text-xs font-medium flex items-center justify-center gap-1 transition-colors cursor-pointer whitespace-nowrap ${
                  checked
                    ? 'bg-white text-zinc-950 border-white font-semibold'
                    : 'bg-white/[0.04] text-zinc-300 border-white/[0.08] hover:bg-white/[0.1]'
                }`}
              >
                {checked && <Check className="w-3 h-3 shrink-0" />}
                <span>{p === 0 ? '封面' : `${p} 月`}</span>
              </button>
            );
          })}
        </div>
      </BottomSheet>

      {/* Bottom Sheet 4: Long-Press / Native Share Fallback for Single PNG */}
      <BottomSheet
        isOpen={detailSheet === 'saved-image' && savedImage !== null}
        title={savedImage ? `儲存「${savedImage.title}」` : '儲存圖片'}
        subtitle="若瀏覽器未自動下載，請長按下方圖片儲存"
        onClose={() => setDetailSheet(null)}
        footer={
          <div className="grid grid-cols-2 gap-2">
            <button
              type="button"
              onClick={() => void handleSavePreviewImageAgain()}
              className="min-h-[44px] px-3 py-2 rounded-[12px] bg-white text-zinc-950 hover:bg-zinc-200 font-semibold text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Share2 className="w-4 h-4" />
              <span>分享 / 存相簿</span>
            </button>
            <button
              type="button"
              onClick={() => {
                if (savedImage) {
                  triggerBlobDownload(savedImage.blob, savedImage.fileName);
                }
              }}
              className="min-h-[44px] px-3 py-2 rounded-[12px] bg-white/10 hover:bg-white/15 border border-white/15 text-white font-medium text-xs flex items-center justify-center gap-1.5 cursor-pointer"
            >
              <Download className="w-4 h-4" />
              <span>重新下載</span>
            </button>
          </div>
        }
      >
        {savedImage && (
          <div className="flex flex-col items-center gap-2">
            <img
              src={savedImage.dataUrl}
              alt={savedImage.title}
              className="max-h-[55vh] w-auto rounded-[10px] border border-white/10 shadow-xl select-auto"
            />
            <span className="text-[11px] text-zinc-400 break-all text-center">
              {savedImage.fileName}
            </span>
          </div>
        )}
      </BottomSheet>
    </>
  );
}
