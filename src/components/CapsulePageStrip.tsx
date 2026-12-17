import { ChevronLeft, ChevronRight } from 'lucide-react';
import { useEffect, useRef } from 'react';

export interface CapsuleItem {
  id: number;
  label: string;
  hasDot?: boolean;
}

interface CapsulePageStripProps {
  items: readonly CapsuleItem[];
  activeId: number;
  onSelect: (id: number) => void;
  showArrows?: boolean;
  ariaLabel?: string;
  className?: string;
}

/**
 * Unified single-row fixed-width horizontal swipeable capsule strip ("封面", "1 月", "2 月"...)
 * Optionally flanked by compact prev/next chevrons so there is only ONE unified page switcher bar.
 */
export function CapsulePageStrip({
  items,
  activeId,
  onSelect,
  showArrows = false,
  ariaLabel = '頁面快速切換',
  className = '',
}: CapsulePageStripProps) {
  const containerRef = useRef<HTMLDivElement>(null);
  const itemRefs = useRef<Record<number, HTMLButtonElement | null>>({});

  useEffect(() => {
    const activeEl = itemRefs.current[activeId];
    if (!activeEl) return;
    activeEl.scrollIntoView({
      behavior: 'smooth',
      inline: 'center',
      block: 'nearest',
    });
  }, [activeId]);

  const currentIdx = items.findIndex((it) => it.id === activeId);
  const handlePrev = () => {
    if (items.length === 0) return;
    const prevIdx = (currentIdx - 1 + items.length) % items.length;
    onSelect(items[prevIdx].id);
  };
  const handleNext = () => {
    if (items.length === 0) return;
    const nextIdx = (currentIdx + 1) % items.length;
    onSelect(items[nextIdx].id);
  };

  return (
    <div className={`w-full min-w-0 max-w-full flex items-center gap-1.5 ${className}`}>
      {showArrows && (
        <button
          type="button"
          onClick={handlePrev}
          aria-label="上一頁"
          className="w-8 h-8 shrink-0 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/[0.08] text-zinc-200 flex items-center justify-center transition-colors cursor-pointer"
        >
          <ChevronLeft className="w-4 h-4" />
        </button>
      )}

      <div
        ref={containerRef}
        role="tablist"
        aria-label={ariaLabel}
        className="flex-1 min-w-0 overflow-x-auto no-scrollbar scroll-smooth"
      >
        <div className="inline-flex flex-nowrap items-center gap-1.5 px-0.5 py-0.5 min-w-full justify-start sm:justify-center">
          {items.map((item) => {
            const isActive = item.id === activeId;
            return (
              <button
                key={item.id}
                ref={(el) => {
                  itemRefs.current[item.id] = el;
                }}
                type="button"
                role="tab"
                aria-selected={isActive}
                onClick={() => onSelect(item.id)}
                className={`relative w-[68px] shrink-0 min-h-[34px] px-2 py-1 rounded-full text-xs font-medium transition-all whitespace-nowrap flex items-center justify-center gap-1 cursor-pointer border ${
                  isActive
                    ? 'bg-white text-zinc-950 border-white font-semibold shadow-sm'
                    : 'bg-white/[0.06] text-zinc-300 border-white/[0.08] hover:bg-white/[0.12] hover:text-white'
                }`}
              >
                <span>{item.label}</span>
                {item.hasDot && (
                  <span
                    aria-hidden="true"
                    className={`w-1.5 h-1.5 rounded-full shrink-0 ${
                      isActive ? 'bg-amber-600' : 'bg-amber-400'
                    }`}
                  />
                )}
              </button>
            );
          })}
        </div>
      </div>

      {showArrows && (
        <button
          type="button"
          onClick={handleNext}
          aria-label="下一頁"
          className="w-8 h-8 shrink-0 rounded-full bg-white/[0.06] hover:bg-white/[0.14] border border-white/[0.08] text-zinc-200 flex items-center justify-center transition-colors cursor-pointer"
        >
          <ChevronRight className="w-4 h-4" />
        </button>
      )}
    </div>
  );
}
