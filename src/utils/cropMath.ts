import type { PhotoSlot, RotationDeg } from '../types/calendar';

export interface CoverCropRect {
  drawWidth: number;
  drawHeight: number;
  offsetX: number;
  offsetY: number;
  slackX: number;
  slackY: number;
  effectiveW: number;
  effectiveH: number;
}

/**
 * Computes exact draw dimensions & translation offsets for a rotated, zoomed, panned image
 * inside a target frame of size (frameWidth, frameHeight) using object-cover semantics.
 */
export function computeCropLayout(
  photo: Pick<PhotoSlot, 'w' | 'h' | 'zoom' | 'focusX' | 'focusY' | 'rotation'>,
  frameWidth: number,
  frameHeight: number
): CoverCropRect {
  const safeW = Math.max(1, photo.w || frameWidth);
  const safeH = Math.max(1, photo.h || frameHeight);
  const isQuarterTurn = photo.rotation === 90 || photo.rotation === 270;
  const effectiveW = isQuarterTurn ? safeH : safeW;
  const effectiveH = isQuarterTurn ? safeW : safeH;

  const baseScale = Math.max(frameWidth / effectiveW, frameHeight / effectiveH);
  const totalScale = baseScale * Math.max(1, photo.zoom);
  const drawWidth = effectiveW * totalScale;
  const drawHeight = effectiveH * totalScale;

  const slackX = Math.max(0, drawWidth - frameWidth);
  const slackY = Math.max(0, drawHeight - frameHeight);

  const clampedX = Math.max(0, Math.min(100, photo.focusX));
  const clampedY = Math.max(0, Math.min(100, photo.focusY));

  const offsetX = -(clampedX / 100) * slackX;
  const offsetY = -(clampedY / 100) * slackY;

  return {
    drawWidth,
    drawHeight,
    offsetX,
    offsetY,
    slackX,
    slackY,
    effectiveW,
    effectiveH,
  };
}

export function getNextRotation(current: RotationDeg): RotationDeg {
  return (((current + 90) % 360) as RotationDeg);
}
