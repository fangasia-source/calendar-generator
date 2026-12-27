import {
  ChevronDown,
  Grid3X3,
  RotateCw,
  RotateCcw,
  Upload,
  X,
  ZoomIn,
  ZoomOut,
} from 'lucide-react';
import { useEffect, useRef, useState } from 'react';
import { CALENDAR_STYLES, DEFAULT_CONFIG, PAPER_SIZES } from '../data/calendar2027';
import type { Orientation, PaperSizeId, PhotoSlot, StyleId } from '../types/calendar';
import { computeCropLayout, getNextRotation } from '../utils/cropMath';
import { computeSheetMetrics } from '../utils/sheetLayout';
import { CapsulePageStrip } from './CapsulePageStrip';
import { CroppedImage } from './CroppedImage';

interface PhotoCropModalProps {
  isOpen: boolean;
  monthIndex: number; // 0..11
  photos: PhotoSlot[];
  paperSize: PaperSizeId;
  orientation: Orientation;
  styleId: StyleId;
  onClose: () => void;
  onChangeMonth: (monthIndex: number) => void;
  onUpdatePhoto: (monthIndex: number, patch: Partial<PhotoSlot>) => void;
  onTriggerUpload: (monthIndex: number) => void;
}

export function PhotoCropModal({
  isOpen,
  monthIndex,
  photos,
  paperSize,
  orientation,
  styleId,
  onClose,
  onChangeMonth,
  onUpdatePhoto,
  onTriggerUpload,
}: PhotoCropModalProps) {
  const frameRef = useRef<HTMLDivElement>(null);
  const [showGrid, setShowGrid] = useState(true);
  const [fineTuneOpen, setFineTuneOpen] = useState(false);
  const [dragging, setDragging] = useState(false);

  const dragRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startFocusX: number;
    startFocusY: number;
    slackX: number;
    slackY: number;
  } | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const photo = photos[monthIndex];
  const paper = PAPER_SIZES[paperSize];
  const styleSpec = CALENDAR_STYLES[styleId];
  const metrics = computeSheetMetrics({
    ...DEFAULT_CONFIG,
    size: paperSize,
    orientation,
    style: styleId,
  });
  const innerPhotoW = Math.max(10, metrics.photoWidthMm - styleSpec.photoFramePaddingMm * 2);
  const innerPhotoH = Math.max(10, metrics.photoHeightMm - styleSpec.photoFramePaddingMm * 2);
  const frameAspect = innerPhotoW / innerPhotoH;

  const isLowRes =
    Boolean(photo.url) && !photo.isSample && Math.min(photo.w, photo.h) < paper.minPx;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (!photo.url || !frameRef.current || e.button !== 0) return;
    const rect = frameRef.current.getBoundingClientRect();
    const layout = computeCropLayout(photo, rect.width, rect.height);
    dragRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startFocusX: photo.focusX,
      startFocusY: photo.focusY,
      slackX: layout.slackX,
      slackY: layout.slackY,
    };
    frameRef.current.setPointerCapture(e.pointerId);
    setDragging(true);
    e.preventDefault();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragRef.current;
    if (!ds || ds.pointerId !== e.pointerId) return;
    const dx = e.clientX - ds.startX;
    const dy = e.clientY - ds.startY;
    const nextX =
      ds.slackX > 0.5
        ? Math.max(0, Math.min(100, ds.startFocusX - (dx / ds.slackX) * 100))
        : ds.startFocusX;
    const nextY =
      ds.slackY > 0.5
        ? Math.max(0, Math.min(100, ds.startFocusY - (dy / ds.slackY) * 100))
        : ds.startFocusY;
    onUpdatePhoto(monthIndex, { focusX: nextX, focusY: nextY });
  };

  const handlePointerUp = () => {
    dragRef.current = null;
    setDragging(false);
  };

  const handleWheel = (e: React.WheelEvent<HTMLDivElement>) => {
    if (!photo.url) return;
    e.preventDefault();
    const delta = e.deltaY < 0 ? 0.1 : -0.1;
    const nextZoom = Math.max(1, Math.min(3, Number((photo.zoom + delta).toFixed(2))));
    onUpdatePhoto(monthIndex, { zoom: nextZoom });
  };

  const resetCrop = () => {
    onUpdatePhoto(monthIndex, {
      zoom: 1,
      focusX: 50,
      focusY: 50,
      rotation: 0,
    });
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label={`${monthIndex + 1} 月圖片裁切與縮放`}
    >
      <div
        className="w-full sm:max-w-2xl bg-[#141418]/95 backdrop-blur-xl border border-white/10 rounded-t-[24px] sm:rounded-[16px] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
        onClick={(e) => e.stopPropagation()}
      >
        {/* Drag Handle (Mobile) */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <div className="w-10 h-1 rounded-full bg-white/20" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div className="whitespace-nowrap">
            <span className="text-sm font-semibold text-white">{monthIndex + 1} 月裁切</span>
            <span className="text-xs text-zinc-400 ml-2 tabular-nums">
              {paper.id} {orientation === 'landscape' ? '橫式' : '直式'} · {photo.zoom.toFixed(2)}×
            </span>
          </div>

          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-full bg-white/5 hover:bg-white/10 text-zinc-300 transition-colors cursor-pointer"
            aria-label="關閉裁切視窗"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Unified Single-Row Prev/Next + Fixed-Width Capsule Month Selector */}
        <div className="px-3 py-2 border-b border-white/[0.06] bg-[#0E0E12]">
          <CapsulePageStrip
            items={Array.from({ length: 12 }, (_, idx) => ({
              id: idx,
              label: `${idx + 1} 月`,
            }))}
            activeId={monthIndex}
            onSelect={onChangeMonth}
            showArrows
            ariaLabel="裁切月份快速切換"
          />
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-3">
          {/* Interactive Crop Frame (Maximized) */}
          <div className="bg-[#0A0A0C] rounded-[12px] p-3 sm:p-4 border border-white/10 flex flex-col items-center">
            <div
              ref={frameRef}
              onPointerDown={handlePointerDown}
              onPointerMove={handlePointerMove}
              onPointerUp={handlePointerUp}
              onPointerCancel={handlePointerUp}
              onWheel={handleWheel}
              style={{
                aspectRatio: `${frameAspect}`,
                borderRadius: `${styleSpec.photoRadiusMm * 3}px`,
              }}
              className={`relative w-full max-w-[480px] overflow-hidden border border-white/25 select-none touch-none ${
                photo.url ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-pointer'
              }`}
              onClick={() => {
                if (!photo.url) onTriggerUpload(monthIndex);
              }}
            >
              <CroppedImage
                photo={photo}
                alt={`點擊上傳 ${monthIndex + 1} 月照片`}
                fallbackWidthPx={480}
                fallbackHeightPx={Math.round(480 / frameAspect)}
              />

              {/* Rule of Thirds Grid Overlay */}
              {showGrid && photo.url && (
                <div className="pointer-events-none absolute inset-0">
                  <div className="absolute left-1/3 top-0 bottom-0 w-px bg-white/25" />
                  <div className="absolute left-2/3 top-0 bottom-0 w-px bg-white/25" />
                  <div className="absolute top-1/3 left-0 right-0 h-px bg-white/25" />
                  <div className="absolute top-2/3 left-0 right-0 h-px bg-white/25" />
                </div>
              )}
            </div>

            <div className="mt-2 flex items-center justify-between w-full max-w-[480px] text-[11px] text-zinc-400">
              <span>拖曳或滾輪調整構圖</span>
              {isLowRes ? (
                <span className="text-amber-400">解析偏低（建議 ≥ {paper.minPx}px）</span>
              ) : (
                <span className="tabular-nums">
                  {photo.w > 0 ? `${photo.w} × ${photo.h} px` : '尚未上傳'}
                </span>
              )}
            </div>
          </div>

          {/* Zoom Slider + Collapsible Fine-Tune X/Y */}
          <div className="bg-white/[0.04] border border-white/[0.08] rounded-[12px] p-3.5 space-y-2.5">
            <div className="space-y-1">
              <div className="flex items-center justify-between text-xs">
                <span className="text-zinc-300 font-medium">縮放範圍</span>
                <span className="text-zinc-400 tabular-nums">{Math.round(photo.zoom * 100)}%</span>
              </div>
              <div className="flex items-center gap-2.5">
                <button
                  type="button"
                  disabled={!photo.url}
                  onClick={() =>
                    onUpdatePhoto(monthIndex, {
                      zoom: Math.max(1, Number((photo.zoom - 0.15).toFixed(2))),
                    })
                  }
                  className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-40 text-zinc-200 cursor-pointer"
                  aria-label="縮小"
                >
                  <ZoomOut className="w-4 h-4" />
                </button>
                <input
                  type="range"
                  min={1}
                  max={3}
                  step={0.02}
                  disabled={!photo.url}
                  value={photo.zoom}
                  onChange={(e) =>
                    onUpdatePhoto(monthIndex, { zoom: Number(e.target.value) })
                  }
                  className="w-full accent-white cursor-pointer"
                  aria-label="圖片縮放倍率"
                />
                <button
                  type="button"
                  disabled={!photo.url}
                  onClick={() =>
                    onUpdatePhoto(monthIndex, {
                      zoom: Math.min(3, Number((photo.zoom + 0.15).toFixed(2))),
                    })
                  }
                  className="min-h-[34px] min-w-[34px] flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 disabled:opacity-40 text-zinc-200 cursor-pointer"
                  aria-label="放大"
                >
                  <ZoomIn className="w-4 h-4" />
                </button>
              </div>
            </div>

            <button
              type="button"
              onClick={() => setFineTuneOpen((prev) => !prev)}
              className="w-full pt-2 border-t border-white/[0.08] flex items-center justify-between text-[11px] text-zinc-400 hover:text-zinc-200 cursor-pointer"
            >
              <span>
                座標微調（水平 {Math.round(photo.focusX)}% · 垂直 {Math.round(photo.focusY)}%）
              </span>
              <ChevronDown
                className={`w-3.5 h-3.5 transition-transform ${
                  fineTuneOpen ? 'rotate-180' : ''
                }`}
              />
            </button>

            {fineTuneOpen && (
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 pt-1">
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">水平裁切位置</span>
                    <span className="text-zinc-400 tabular-nums">{Math.round(photo.focusX)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={0.5}
                    disabled={!photo.url}
                    value={photo.focusX}
                    onChange={(e) =>
                      onUpdatePhoto(monthIndex, { focusX: Number(e.target.value) })
                    }
                    className="w-full accent-white cursor-pointer"
                    aria-label="水平裁切位置"
                  />
                </div>
                <div className="space-y-1">
                  <div className="flex items-center justify-between text-xs">
                    <span className="text-zinc-400">垂直裁切位置</span>
                    <span className="text-zinc-400 tabular-nums">{Math.round(photo.focusY)}%</span>
                  </div>
                  <input
                    type="range"
                    min={0}
                    max={100}
                    step={0.5}
                    disabled={!photo.url}
                    value={photo.focusY}
                    onChange={(e) =>
                      onUpdatePhoto(monthIndex, { focusY: Number(e.target.value) })
                    }
                    className="w-full accent-white cursor-pointer"
                    aria-label="垂直裁切位置"
                  />
                </div>
              </div>
            )}
          </div>

          {/* Secondary Actions */}
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => setShowGrid((prev) => !prev)}
                className={`min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 border transition-colors whitespace-nowrap cursor-pointer ${
                  showGrid
                    ? 'bg-white/15 border-white/25 text-white'
                    : 'bg-white/5 border-white/10 text-zinc-300 hover:bg-white/10'
                }`}
              >
                <Grid3X3 className="w-3.5 h-3.5" />
                <span>輔助線</span>
              </button>

              <button
                type="button"
                disabled={!photo.url}
                onClick={() =>
                  onUpdatePhoto(monthIndex, { rotation: getNextRotation(photo.rotation) })
                }
                className="min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 bg-white/5 border border-white/10 text-zinc-200 hover:bg-white/10 disabled:opacity-40 whitespace-nowrap cursor-pointer"
              >
                <RotateCw className="w-3.5 h-3.5" />
                <span>旋轉 90°</span>
              </button>

              <button
                type="button"
                disabled={!photo.url}
                onClick={resetCrop}
                className="min-h-[40px] px-3 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 bg-white/5 border border-white/10 text-zinc-200 hover:bg-white/10 disabled:opacity-40 whitespace-nowrap cursor-pointer"
              >
                <RotateCcw className="w-3.5 h-3.5" />
                <span>重設</span>
              </button>
            </div>

            <div className="flex items-center gap-2">
              <button
                type="button"
                onClick={() => onTriggerUpload(monthIndex)}
                className="min-h-[40px] px-3.5 py-2 rounded-lg text-xs font-medium flex items-center gap-1.5 bg-white/10 border border-white/15 text-white hover:bg-white/15 whitespace-nowrap cursor-pointer"
              >
                <Upload className="w-3.5 h-3.5" />
                <span>更換照片</span>
              </button>
              <button
                type="button"
                onClick={onClose}
                className="min-h-[40px] px-4 py-2 rounded-lg text-xs font-semibold bg-white text-zinc-950 hover:bg-zinc-200 whitespace-nowrap cursor-pointer"
              >
                完成
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}
