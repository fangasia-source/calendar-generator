import { useEffect, useRef, useState } from 'react';
import type { PhotoSlot } from '../types/calendar';
import { computeCropLayout } from '../utils/cropMath';

interface CroppedImageProps {
  photo: PhotoSlot;
  alt: string;
  fallbackWidthPx?: number;
  fallbackHeightPx?: number;
  className?: string;
}

export function CroppedImage({
  photo,
  alt,
  fallbackWidthPx = 480,
  fallbackHeightPx = 300,
  className = '',
}: CroppedImageProps) {
  const boxRef = useRef<HTMLDivElement>(null);
  const [boxSize, setBoxSize] = useState<{ w: number; h: number }>({
    w: fallbackWidthPx,
    h: fallbackHeightPx,
  });
  const [loadFailed, setLoadFailed] = useState(false);

  useEffect(() => {
    setLoadFailed(false);
  }, [photo.url]);

  useEffect(() => {
    const node = boxRef.current;
    if (!node) return;

    const update = () => {
      const w = node.clientWidth;
      const h = node.clientHeight;
      if (w > 0 && h > 0) {
        setBoxSize((prev) => (prev.w === w && prev.h === h ? prev : { w, h }));
      }
    };

    update();
    const observer = new ResizeObserver(update);
    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  if (!photo.url || loadFailed) {
    return (
      <div
        ref={boxRef}
        className={`relative w-full h-full overflow-hidden flex items-center justify-center bg-zinc-200/80 text-zinc-500 ${className}`}
      >
        <span className="photo-placeholder-text text-xs tracking-wide select-none px-2 text-center">
          {alt}
        </span>
      </div>
    );
  }

  const layout = computeCropLayout(photo, boxSize.w, boxSize.h);
  const isQuarterTurn = photo.rotation === 90 || photo.rotation === 270;
  const imgW = isQuarterTurn ? layout.drawHeight : layout.drawWidth;
  const imgH = isQuarterTurn ? layout.drawWidth : layout.drawHeight;

  return (
    <div ref={boxRef} className={`relative w-full h-full overflow-hidden ${className}`}>
      <div
        style={{
          position: 'absolute',
          left: `${layout.offsetX}px`,
          top: `${layout.offsetY}px`,
          width: `${layout.drawWidth}px`,
          height: `${layout.drawHeight}px`,
          pointerEvents: 'none',
        }}
      >
        <img
          src={photo.url}
          alt={alt}
          draggable={false}
          referrerPolicy="no-referrer"
          onError={() => setLoadFailed(true)}
          style={{
            position: 'absolute',
            left: '50%',
            top: '50%',
            width: `${imgW}px`,
            height: `${imgH}px`,
            maxWidth: 'none',
            maxHeight: 'none',
            transform: `translate(-50%, -50%) rotate(${photo.rotation}deg)`,
            objectFit: 'fill',
            display: 'block',
          }}
        />
      </div>
    </div>
  );
}
