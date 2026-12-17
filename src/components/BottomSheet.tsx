import { X } from 'lucide-react';
import { useEffect, useRef, useState } from 'react';

interface BottomSheetProps {
  isOpen: boolean;
  title: string;
  subtitle?: string;
  onClose: () => void;
  children: React.ReactNode;
  footer?: React.ReactNode;
  zIndexClass?: string;
}

/**
 * iOS HIG bottom-up sheet ("由下向上彈出式頁面") supporting backdrop tap, Escape key,
 * top-right close button, bottom close button (when no custom footer), and swipe-down on drag handle.
 */
export function BottomSheet({
  isOpen,
  title,
  subtitle,
  onClose,
  children,
  footer,
  zIndexClass = 'z-[60]',
}: BottomSheetProps) {
  const [dragOffsetY, setDragOffsetY] = useState(0);
  const pointerStartYRef = useRef<number | null>(null);

  useEffect(() => {
    if (!isOpen) return;
    setDragOffsetY(0);
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onClose();
      }
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const handleHandlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    pointerStartYRef.current = e.clientY;
    e.currentTarget.setPointerCapture(e.pointerId);
  };

  const handleHandlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartYRef.current === null) return;
    const dy = Math.max(0, e.clientY - pointerStartYRef.current);
    setDragOffsetY(dy);
  };

  const handleHandlePointerUp = (e: React.PointerEvent<HTMLDivElement>) => {
    if (pointerStartYRef.current === null) return;
    if (e.currentTarget.hasPointerCapture(e.pointerId)) {
      e.currentTarget.releasePointerCapture(e.pointerId);
    }
    if (dragOffsetY > 64) {
      onClose();
    }
    pointerStartYRef.current = null;
    setDragOffsetY(0);
  };

  return (
    <div
      className={`no-print fixed inset-0 ${zIndexClass} flex items-end sm:items-center justify-center bg-black/70 backdrop-blur-sm p-0 sm:p-4`}
      onClick={(e) => {
        e.stopPropagation();
        onClose();
      }}
      role="dialog"
      aria-modal="true"
      aria-label={title}
    >
      <div
        onClick={(e) => e.stopPropagation()}
        style={
          dragOffsetY > 0
            ? { transform: `translateY(${dragOffsetY}px)`, transition: 'none' }
            : undefined
        }
        className="w-full sm:max-w-md bg-[#141418]/95 backdrop-blur-xl border border-white/12 rounded-t-[24px] sm:rounded-[16px] shadow-2xl overflow-hidden flex flex-col max-h-[84vh] animate-[fadeIn_0.16s_ease-out]"
      >
        {/* Dedicated Drag Handle (swipe down to dismiss, isolated from close button) */}
        <div
          onPointerDown={handleHandlePointerDown}
          onPointerMove={handleHandlePointerMove}
          onPointerUp={handleHandlePointerUp}
          onPointerCancel={handleHandlePointerUp}
          className="flex justify-center pt-3 pb-1.5 touch-none select-none cursor-grab active:cursor-grabbing"
          aria-hidden="true"
        >
          <div className="w-10 h-1 rounded-full bg-white/25" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-4 pb-2.5 pt-0.5 border-b border-white/10">
          <div className="min-w-0">
            <h3 className="text-sm font-semibold text-white truncate">{title}</h3>
            {subtitle && (
              <p className="text-[11px] text-zinc-400 truncate mt-0.5">{subtitle}</p>
            )}
          </div>
          <button
            type="button"
            onClick={(e) => {
              e.stopPropagation();
              onClose();
            }}
            className="min-h-[36px] min-w-[36px] flex items-center justify-center rounded-full bg-white/[0.08] hover:bg-white/[0.16] text-zinc-200 cursor-pointer shrink-0"
            aria-label="關閉面板"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Scrollable Content */}
        <div className="flex-1 overflow-y-auto p-4 space-y-3 text-xs">{children}</div>

        {/* Sticky Footer (custom footer or thumb-friendly close button) */}
        <div className="px-4 pt-3 pb-[calc(14px+env(safe-area-inset-bottom))] border-t border-white/10 bg-[#141418]">
          {footer ?? (
            <button
              type="button"
              onClick={(e) => {
                e.stopPropagation();
                onClose();
              }}
              className="w-full min-h-[42px] px-4 py-2 rounded-[12px] bg-white/[0.08] hover:bg-white/[0.14] border border-white/[0.1] text-white text-xs font-medium cursor-pointer transition-colors"
            >
              關閉
            </button>
          )}
        </div>
      </div>
    </div>
  );
}
