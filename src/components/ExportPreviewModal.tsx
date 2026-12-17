import {
  Check,
  ChevronLeft,
  ChevronRight,
  Download,
  Link2,
  Printer,
  Share2,
  X,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CALENDAR_STYLES, FONT_PAIRINGS, PAPER_SIZES } from '../data/calendar2027';
import type { CalendarConfig, PhotoSlot } from '../types/calendar';
import { renderCalendarPageToPngBlob } from '../utils/canvasExport';
import { encodeConfigToShareUrl } from '../utils/shareState';
import { CalendarSheet } from './CalendarSheet';

interface ExportPreviewModalProps {
  isOpen: boolean;
  initialPageIndex: number;
  config: CalendarConfig;
  photos: PhotoSlot[];
  onClose: () => void;
  onPrint: () => void;
  onSelectMonth: (monthIndex: number) => void;
  onUpdatePhotoFocus: (monthIndex: number, fx: number, fy: number) => void;
  onOpenCropModal: (monthIndex: number) => void;
  onTriggerUploadMonth: (monthIndex: number) => void;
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
  const [busyAction, setBusyAction] = useState<'png' | 'share' | null>(null);
  const [feedback, setFeedback] = useState<string>('');
  const [copiedLink, setCopiedLink] = useState(false);
  const [previewScale, setPreviewScale] = useState<number>(0.6);
  const previewContainerRef = useRef<HTMLDivElement>(null);

  const pageList = config.includeCover
    ? [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12]
    : [1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12];

  useEffect(() => {
    if (!isOpen) return;
    if (!config.includeCover && initialPageIndex === 0) {
      setPageIdx(1);
    } else {
      setPageIdx(initialPageIndex);
    }
    setFeedback('');
    setCopiedLink(false);
  }, [isOpen, initialPageIndex, config.includeCover]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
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
  }, [isOpen, onClose, pageList]);

  useEffect(() => {
    if (!isOpen) return;
    const el = previewContainerRef.current;
    if (!el) return;

    const updateScale = () => {
      const paper = PAPER_SIZES[config.size];
      const mmToPx = 96 / 25.4;
      const sheetW = paper.w * mmToPx;
      const sheetH = paper.h * mmToPx;
      const isDesktop = window.innerWidth >= 1024;
      const maxW = Math.max(160, el.clientWidth - 28);
      const maxH = isDesktop
        ? Math.max(240, el.clientHeight - 16)
        : Math.max(240, Math.min(440, window.innerHeight * 0.48));
      const scale = Math.min(1.06, maxW / sheetW, maxH / sheetH);
      setPreviewScale(Math.max(0.24, Number(scale.toFixed(3))));
    };

    updateScale();
    const observer = new ResizeObserver(updateScale);
    observer.observe(el);
    window.addEventListener('resize', updateScale);
    return () => {
      observer.disconnect();
      window.removeEventListener('resize', updateScale);
    };
  }, [isOpen, config.size]);

  if (!isOpen) return null;

  const paper = PAPER_SIZES[config.size];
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

  const currentPos = Math.max(0, pageList.indexOf(pageIdx));
  const pageTitle = pageIdx === 0 ? '封面頁' : `${pageIdx} 月`;

  const handleDownloadPng = async () => {
    if (busyAction) return;
    setBusyAction('png');
    setFeedback('正在合成高畫質 PNG...');
    try {
      const blob = await renderCalendarPageToPngBlob(pageIdx, config, photos);
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `2027-calendar-${pageIdx === 0 ? 'cover' : `m${String(pageIdx).padStart(2, '0')}`}-${config.size}.png`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      URL.revokeObjectURL(url);
      setFeedback(`已下載「${pageTitle}」高畫質 PNG`);
    } catch (err) {
      setFeedback(err instanceof Error ? err.message : '匯出失敗');
    } finally {
      setBusyAction(null);
    }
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
        const url = URL.createObjectURL(blob);
        const a = document.createElement('a');
        a.href = url;
        a.download = fileName;
        document.body.appendChild(a);
        a.click();
        a.remove();
        URL.revokeObjectURL(url);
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

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/80 backdrop-blur-md p-0 sm:p-5"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="輸出前預覽與分享"
    >
      <div
        className="w-full sm:max-w-5xl bg-[#121216]/95 backdrop-blur-xl border border-white/10 rounded-t-[24px] sm:rounded-[16px] shadow-2xl overflow-hidden flex flex-col max-h-[94vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div className="flex items-center gap-3 min-w-0">
            <h2 className="text-sm sm:text-base font-semibold text-white whitespace-nowrap">
              輸出預覽與分享
            </h2>
            <span className="hidden sm:inline text-xs text-zinc-400 truncate">
              {paper.label} · {pageList.length} 頁 · {styleSpec.name} · {fontSpec.name}
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[40px] min-w-[40px] flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 cursor-pointer"
            aria-label="關閉預覽"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Main Body: Preview Stage + Right Summary */}
        <div className="flex-1 min-h-0 flex flex-col lg:flex-row overflow-y-auto overflow-x-hidden lg:overflow-hidden">
          {/* Preview Stage */}
          <div className="flex-1 min-w-0 bg-[#0A0A0C] flex flex-col items-center justify-between p-4 overflow-x-hidden lg:overflow-hidden">
            <div className="flex items-center justify-between w-full max-w-lg mb-2">
              <button
                type="button"
                onClick={() =>
                  setPageIdx(pageList[(currentPos - 1 + pageList.length) % pageList.length])
                }
                className="min-h-[38px] px-3 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-200 text-xs flex items-center gap-1 cursor-pointer"
              >
                <ChevronLeft className="w-4 h-4" />
                <span>上一頁</span>
              </button>
              <span className="text-xs font-medium text-zinc-200 tabular-nums">
                {pageTitle}（{currentPos + 1} / {pageList.length}）
              </span>
              <button
                type="button"
                onClick={() => setPageIdx(pageList[(currentPos + 1) % pageList.length])}
                className="min-h-[38px] px-3 rounded-lg bg-white/5 hover:bg-white/10 text-zinc-200 text-xs flex items-center gap-1 cursor-pointer"
              >
                <span>下一頁</span>
                <ChevronRight className="w-4 h-4" />
              </button>
            </div>

            <div
              ref={previewContainerRef}
              className="w-full flex-1 flex items-center justify-center py-2 overflow-hidden"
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

            {/* Wrapped Page Strip (No Horizontal Scroll) */}
            <div className="w-full pt-2 pb-1">
              <div className="flex flex-wrap items-center justify-center gap-1 mx-auto">
                {pageList.map((p) => (
                  <button
                    key={p}
                    type="button"
                    onClick={() => setPageIdx(p)}
                    className={`px-2.5 py-1 rounded-lg text-xs font-medium transition-colors whitespace-nowrap cursor-pointer ${
                      pageIdx === p
                        ? 'bg-white text-zinc-950'
                        : 'bg-white/5 text-zinc-400 hover:text-zinc-200 hover:bg-white/10'
                    }`}
                  >
                    {p === 0 ? '封面' : `${p}月`}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {/* Action & Checklist Panel */}
          <div className="w-full lg:w-80 shrink-0 border-t lg:border-t-0 lg:border-l border-white/10 p-4 flex flex-col justify-between gap-4 bg-[#141418]/90 lg:overflow-y-auto">
            <div className="space-y-4">
              <div className="space-y-1.5 text-xs">
                <div className="text-zinc-300 font-medium">輸出規格摘要</div>
                <div className="text-zinc-400 space-y-1 pt-1">
                  <div className="flex justify-between">
                    <span>紙張規格</span>
                    <span className="text-zinc-200 tabular-nums">
                      {paper.label} ({paper.dimensionsText})
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>{config.size === 'MOBILE' ? '頂部時鐘空間' : '線圈裝訂邊'}</span>
                    <span className="text-zinc-200">
                      {config.includeBinding ? `預留 ${paper.binding} mm` : '不預留'}
                    </span>
                  </div>
                  <div className="flex justify-between">
                    <span>視覺風格</span>
                    <span className="text-zinc-200">{styleSpec.name}</span>
                  </div>
                  <div className="flex justify-between">
                    <span>字型組合</span>
                    <span className="text-zinc-200">{fontSpec.name}</span>
                  </div>
                </div>
              </div>

              <div className="border-t border-white/10 pt-3 space-y-1.5 text-xs">
                <div className="text-zinc-300 font-medium">輸出前檢查</div>
                {missingMonths.length > 0 ? (
                  <p className="text-amber-400 leading-relaxed">
                    尚有 {missingMonths.join('、')} 月未上傳圖片（匯出時該月圖片區將留白）。
                  </p>
                ) : (
                  <p className="text-zinc-400">12 個月份圖片皆已就緒。</p>
                )}
                {lowResMonths.length > 0 && (
                  <p className="text-amber-400 leading-relaxed">
                    {lowResMonths.join('、')} 月解析度低於 {paper.minPx}px，放大輸出可能略微模糊。
                  </p>
                )}
                <p className="text-zinc-500 leading-relaxed">
                  {config.size === 'MOBILE'
                    ? '手機桌布為 9:19.5 高解析直幅比例 (1296×2808 px)，下載 PNG 後可直接設為鎖定或主畫面桌布。'
                    : '列印 PDF 建議：邊界設為「無」、勾選「背景圖形」、縮放 100%，並關閉頁首與頁尾。'}
                </p>
              </div>
            </div>

            <div className="space-y-2.5 pt-2 border-t border-white/10">
              {feedback && (
                <div className="text-xs text-zinc-200 bg-white/[0.06] border border-white/10 rounded-lg px-3 py-2">
                  {feedback}
                </div>
              )}

              {config.size === 'MOBILE' ? (
                <>
                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={handleDownloadPng}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-[12px] bg-white text-zinc-950 hover:bg-zinc-200 font-semibold text-sm flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-4 h-4" />
                    <span>下載「{pageTitle}」手機桌布</span>
                  </button>

                  <button
                    type="button"
                    onClick={onPrint}
                    className="w-full min-h-[42px] px-4 py-2 rounded-[12px] bg-white/10 hover:bg-white/15 border border-white/15 text-white font-medium text-xs flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-4 h-4" />
                    <span>列印 / 存成 PDF</span>
                  </button>
                </>
              ) : (
                <>
                  <button
                    type="button"
                    onClick={onPrint}
                    className="w-full min-h-[44px] px-4 py-2.5 rounded-[12px] bg-white text-zinc-950 hover:bg-zinc-200 font-semibold text-sm flex items-center justify-center gap-2 transition-colors cursor-pointer whitespace-nowrap"
                  >
                    <Printer className="w-4 h-4" />
                    <span>列印 / 存成 PDF</span>
                  </button>

                  <button
                    type="button"
                    disabled={busyAction !== null}
                    onClick={handleDownloadPng}
                    className="w-full min-h-[42px] px-4 py-2 rounded-[12px] bg-white/10 hover:bg-white/15 border border-white/15 text-white font-medium text-xs flex items-center justify-center gap-2 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                  >
                    <Download className="w-4 h-4" />
                    <span>下載「{pageTitle}」PNG 圖檔</span>
                  </button>
                </>
              )}

              <div className="grid grid-cols-2 gap-2">
                <button
                  type="button"
                  disabled={busyAction !== null}
                  onClick={handleNativeShare}
                  className="min-h-[40px] px-3 py-2 rounded-[12px] bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 font-medium text-xs flex items-center justify-center gap-1.5 transition-colors disabled:opacity-50 cursor-pointer whitespace-nowrap"
                >
                  <Share2 className="w-3.5 h-3.5" />
                  <span>分享圖卡</span>
                </button>

                <button
                  type="button"
                  onClick={handleCopyShareLink}
                  className="min-h-[40px] px-3 py-2 rounded-[12px] bg-white/5 hover:bg-white/10 border border-white/10 text-zinc-200 font-medium text-xs flex items-center justify-center gap-1.5 transition-colors cursor-pointer whitespace-nowrap"
                >
                  {copiedLink ? (
                    <>
                      <Check className="w-3.5 h-3.5 text-emerald-400" />
                      <span>已複製</span>
                    </>
                  ) : (
                    <>
                      <Link2 className="w-3.5 h-3.5" />
                      <span>複製連結</span>
                    </>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
