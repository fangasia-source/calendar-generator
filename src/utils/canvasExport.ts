import {
  CALENDAR_STYLES,
  FONT_PAIRINGS,
  MONTH_EN,
  MONTH_ZH,
  SEASON,
  makeMonthSlots,
} from '../data/calendar2027';
import type { CalendarConfig, MoonPhaseKind, PhotoSlot } from '../types/calendar';
import { getWeekHeaders, resolveBuiltInDayLabel } from './calendarDate';
import { computeCropLayout } from './cropMath';
import { canvasToPngBlob } from './downloadHelper';
import { computeSheetMetrics } from './sheetLayout';

function isCrossOriginHttpUrl(url: string): boolean {
  if (!/^https?:\/\//i.test(url)) return false;
  if (typeof window === 'undefined') return false;
  try {
    return new URL(url, window.location.href).origin !== window.location.origin;
  } catch {
    return false;
  }
}

async function waitForFontsWithTimeout(timeoutMs = 2500): Promise<void> {
  if (typeof document === 'undefined' || !('fonts' in document)) return;
  try {
    await Promise.race([
      document.fonts.ready.then(() => undefined),
      new Promise<void>((resolve) => {
        window.setTimeout(resolve, timeoutMs);
      }),
    ]);
  } catch {
    // Proceed with fallback fonts if font loading throws
  }
}

async function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    if (isCrossOriginHttpUrl(url)) {
      img.crossOrigin = 'anonymous';
    }
    img.decoding = 'async';
    img.onload = () => resolve(img);
    img.onerror = () => reject(new Error('圖片載入失敗'));
    img.src = url;
  });
}

function drawRoundedRectPath(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  const radius = Math.min(r, w / 2, h / 2);
  ctx.beginPath();
  ctx.moveTo(x + radius, y);
  ctx.lineTo(x + w - radius, y);
  ctx.quadraticCurveTo(x + w, y, x + w, y + radius);
  ctx.lineTo(x + w, y + h - radius);
  ctx.quadraticCurveTo(x + w, y + h, x + w - radius, y + h);
  ctx.lineTo(x + radius, y + h);
  ctx.quadraticCurveTo(x, y + h, x, y + h - radius);
  ctx.lineTo(x, y + radius);
  ctx.quadraticCurveTo(x, y, x + radius, y);
  ctx.closePath();
}

function drawMoonPhaseOnCanvas(
  ctx: CanvasRenderingContext2D,
  phase: MoonPhaseKind,
  cx: number,
  cy: number,
  radius: number,
  inkColor: string,
  mutedColor: string,
  paperBg: string,
  isDarkPaper: boolean
) {
  const brightFill = isDarkPaper ? inkColor : '#FFF9E6';
  const darkFill = isDarkPaper ? paperBg : mutedColor;

  ctx.save();
  ctx.lineWidth = Math.max(1.2, radius * 0.18);
  ctx.strokeStyle = mutedColor;

  if (phase === 'new') {
    ctx.fillStyle = darkFill;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else if (phase === 'full') {
    ctx.fillStyle = brightFill;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();
    ctx.stroke();
  } else {
    ctx.fillStyle = darkFill;
    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.fill();

    ctx.fillStyle = brightFill;
    ctx.beginPath();
    if (phase === 'first-quarter') {
      ctx.arc(cx, cy, radius, -Math.PI / 2, Math.PI / 2, false);
    } else {
      ctx.arc(cx, cy, radius, Math.PI / 2, -Math.PI / 2, false);
    }
    ctx.closePath();
    ctx.fill();

    ctx.beginPath();
    ctx.arc(cx, cy, radius, 0, Math.PI * 2);
    ctx.stroke();
  }

  ctx.restore();
}

async function drawCroppedPhotoOnCanvas(
  ctx: CanvasRenderingContext2D,
  photo: PhotoSlot,
  x: number,
  y: number,
  w: number,
  h: number,
  radius: number,
  fallbackBg: string
) {
  ctx.save();
  drawRoundedRectPath(ctx, x, y, w, h, radius);
  ctx.clip();

  ctx.fillStyle = fallbackBg;
  ctx.fillRect(x, y, w, h);

  if (photo.url) {
    try {
      const img = await loadImageElement(photo.url);
      const layout = computeCropLayout(
        {
          w: photo.w || img.naturalWidth,
          h: photo.h || img.naturalHeight,
          zoom: photo.zoom,
          focusX: photo.focusX,
          focusY: photo.focusY,
          rotation: photo.rotation,
        },
        w,
        h
      );

      const centerX = x + layout.offsetX + layout.drawWidth / 2;
      const centerY = y + layout.offsetY + layout.drawHeight / 2;
      const isQuarter = photo.rotation === 90 || photo.rotation === 270;
      const targetW = isQuarter ? layout.drawHeight : layout.drawWidth;
      const targetH = isQuarter ? layout.drawWidth : layout.drawHeight;

      ctx.translate(centerX, centerY);
      ctx.rotate((photo.rotation * Math.PI) / 180);
      ctx.drawImage(img, -targetW / 2, -targetH / 2, targetW, targetH);
    } catch {
      // Leave fallback background
    }
  }

  ctx.restore();
}

export async function renderCalendarPageToPngBlob(
  pageIndex: number, // 0 = cover, 1..12 = month
  config: CalendarConfig,
  photos: PhotoSlot[]
): Promise<Blob> {
  await waitForFontsWithTimeout(2500);

  const styleSpec = CALENDAR_STYLES[config.style];
  const fontSpec = FONT_PAIRINGS[config.font];
  const metrics = computeSheetMetrics(config);
  const isLandscape = metrics.orientation === 'landscape';
  const r = metrics.scaleRatio;
  const f = metrics.fonts;

  const pxPerMm = config.size === 'MOBILE' ? 18 : 10;
  const ptToPx = (pt: number) => ((pt * 25.4) / 72) * pxPerMm;
  const mm = (val: number) => val * pxPerMm;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(mm(metrics.sheetW));
  canvas.height = Math.round(mm(metrics.sheetH));
  const ctx = canvas.getContext('2d');
  if (!ctx) {
    canvas.width = 0;
    canvas.height = 0;
    throw new Error('無法建立畫布');
  }

  try {
  ctx.fillStyle = styleSpec.paperBg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const marginPx = mm(metrics.marginMm);
  const topPadPx = mm(metrics.marginMm + metrics.bindingMm);
  const contentW = canvas.width - marginPx * 2;
  const contentH = canvas.height - topPadPx - marginPx;

  if (styleSpec.doubleFrame) {
    ctx.strokeStyle = styleSpec.borderColor;
    ctx.lineWidth = pageIndex === 0 ? 2 : 1.5;
    ctx.strokeRect(marginPx, topPadPx, contentW, contentH);
  }

  const frameInset = pageIndex > 0 && styleSpec.doubleFrame ? mm(2.2 * r) : 0;
  const innerX = marginPx + frameInset;
  const innerY = topPadPx + frameInset;
  const innerW = contentW - frameInset * 2;
  const innerH = contentH - frameInset * 2;

  if (pageIndex === 0) {
    const gap = mm(Math.max(1.2, 2 * r + metrics.gridGapMm * 0.45));
    const tileRadius = mm(Math.min(styleSpec.photoRadiusMm, 2));
    const isLeftCover = config.headerAlign === 'left';

    if (isLandscape) {
      const gridW = contentW * 0.58;
      const tileW = (gridW - gap * 3) / 4;
      const tileH = (contentH - gap * 2) / 3;

      for (let i = 0; i < 12; i++) {
        const col = i % 4;
        const row = Math.floor(i / 4);
        const tx = marginPx + col * (tileW + gap);
        const ty = topPadPx + row * (tileH + gap);
        await drawCroppedPhotoOnCanvas(
          ctx,
          photos[i],
          tx,
          ty,
          tileW,
          tileH,
          tileRadius,
          styleSpec.isDarkPaper ? '#222228' : '#ECECE8'
        );
      }

      const colGapPx = mm(metrics.columnGapMm);
      const textLeft = marginPx + gridW + colGapPx;
      const textColW = Math.max(20, contentW - gridW - colGapPx);
      const anchorX = isLeftCover ? textLeft : textLeft + textColW / 2;
      const centerY = topPadPx + contentH / 2;

      ctx.textAlign = isLeftCover ? 'left' : 'center';
      ctx.textBaseline = 'middle';

      if (config.coverTitle) {
        ctx.fillStyle = styleSpec.inkColor;
        ctx.font = `${fontSpec.zhWeight} ${ptToPx(14 * r)}px ${fontSpec.zhFamily}`;
        ctx.fillText(config.coverTitle, anchorX, centerY - mm(17 * r), textColW);
      }

      ctx.fillStyle = config.accentColor;
      ctx.font = `${fontSpec.numWeight} ${ptToPx(54 * r)}px ${fontSpec.numFamily}`;
      ctx.fillText('2027', anchorX, centerY + mm(1 * r), textColW);

      if (config.signature) {
        ctx.fillStyle = styleSpec.mutedInkColor;
        ctx.font = `400 ${ptToPx(f.credit)}px ${fontSpec.enFamily}`;
        ctx.fillText(`© ${config.signature}`, anchorX, centerY + mm(16.5 * r), textColW);
      }
    } else {
      const gridH = contentH * 0.52;
      const tileW = (contentW - gap * 2) / 3;
      const tileH = (gridH - gap * 3) / 4;

      for (let i = 0; i < 12; i++) {
        const col = i % 3;
        const row = Math.floor(i / 3);
        const tx = marginPx + col * (tileW + gap);
        const ty = topPadPx + row * (tileH + gap);
        await drawCroppedPhotoOnCanvas(
          ctx,
          photos[i],
          tx,
          ty,
          tileW,
          tileH,
          tileRadius,
          styleSpec.isDarkPaper ? '#222228' : '#ECECE8'
        );
      }

      const anchorX = isLeftCover ? marginPx : canvas.width / 2;
      const bottomCenterY = topPadPx + gridH + (contentH - gridH) * 0.48;

      ctx.textAlign = isLeftCover ? 'left' : 'center';
      ctx.textBaseline = 'middle';

      if (config.coverTitle) {
        ctx.fillStyle = styleSpec.inkColor;
        ctx.font = `${fontSpec.zhWeight} ${ptToPx(17 * r)}px ${fontSpec.zhFamily}`;
        ctx.fillText(config.coverTitle, anchorX, bottomCenterY - mm(22 * r));
      }

      ctx.fillStyle = config.accentColor;
      ctx.font = `${fontSpec.numWeight} ${ptToPx(68 * r)}px ${fontSpec.numFamily}`;
      ctx.fillText('2027', anchorX, bottomCenterY + mm(4 * r));

      if (config.signature) {
        ctx.fillStyle = styleSpec.mutedInkColor;
        ctx.font = `400 ${ptToPx(f.credit)}px ${fontSpec.enFamily}`;
        ctx.fillText(`© ${config.signature}`, anchorX, bottomCenterY + mm(24 * r));
      }
    }
  } else {
    const month = pageIndex;
    const slotPhoto = photos[month - 1];
    const framePad = mm(styleSpec.photoFramePaddingMm);

    const colGapPx = isLandscape ? mm(metrics.columnGapMm) : 0;
    const photoX = innerX;
    const photoW = isLandscape ? mm(metrics.photoWidthMm) : innerW;
    const photoY = isLandscape ? innerY : innerY + mm(metrics.yearLineMm + metrics.photoMarginTopMm);
    const photoH = isLandscape ? innerH : mm(metrics.photoHeightMm);

    const calX = isLandscape ? innerX + photoW + colGapPx : innerX;
    const calW = isLandscape ? Math.max(40, innerW - photoW - colGapPx) : innerW;
    const calCenterX = calX + calW / 2;

    if (framePad > 0) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(photoX, photoY, photoW, photoH);
      ctx.strokeStyle = styleSpec.borderColor;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(photoX, photoY, photoW, photoH);
    }

    await drawCroppedPhotoOnCanvas(
      ctx,
      slotPhoto,
      photoX + framePad,
      photoY + framePad,
      photoW - framePad * 2,
      photoH - framePad * 2,
      framePad > 0 ? 0 : mm(styleSpec.photoRadiusMm),
      styleSpec.isDarkPaper ? '#23232A' : '#EEEEEC'
    );

    ctx.textBaseline = 'middle';
    ctx.fillStyle = styleSpec.mutedInkColor;
    ctx.font = `400 ${ptToPx(f.year)}px ${fontSpec.enFamily}`;
    const yearY = innerY + mm(metrics.yearLineMm / 2);

    if (config.headerAlign === 'left') {
      ctx.textAlign = 'left';
      ctx.fillText('2027 · 丁未羊', calX, yearY);
    } else if (config.headerAlign === 'split') {
      ctx.textAlign = 'left';
      ctx.fillText('2027', calX, yearY);
      ctx.textAlign = 'right';
      ctx.fillText('丁未羊年', calX + calW, yearY);
    } else {
      ctx.textAlign = 'center';
      ctx.fillText('2027 · 丁未羊', calCenterX, yearY);
    }

    let cursorY = isLandscape ? innerY + mm(metrics.yearLineMm) : photoY + photoH;

    if (config.showBlessing) {
      cursorY += mm(metrics.blessingMarginTopMm + metrics.blessingHeightMm / 2);
      const chars = Array.from(config.blessings[month - 1] ?? '');
      ctx.textAlign = 'center';
      ctx.fillStyle = styleSpec.mutedInkColor;
      ctx.font = `400 ${ptToPx(f.bless)}px ${fontSpec.zhFamily}`;
      const colW = calW / 4;
      for (let i = 0; i < 4; i++) {
        if (chars[i]) {
          ctx.fillText(chars[i], calX + colW * (i + 0.5), cursorY);
        }
      }
      cursorY += mm(metrics.blessingHeightMm / 2);
    }

    cursorY += mm(metrics.headingMarginTopMm + metrics.headingHeightMm / 2);
    const zhText = MONTH_ZH[month - 1];
    const aliasText = (config.monthAliases[month - 1] ?? '').trim();
    const zhiText = aliasText ? ` / ${aliasText}` : '';
    const enText =
      config.headerAlign === 'split' ? MONTH_EN[month - 1] : ` · ${MONTH_EN[month - 1]}`;

    ctx.font = `${fontSpec.zhWeight} ${ptToPx(f.month)}px ${fontSpec.zhFamily}`;
    const zhW = ctx.measureText(zhText).width;
    ctx.font = `400 ${ptToPx(f.english * 0.52)}px ${fontSpec.zhFamily}`;
    const zhiW = zhiText ? ctx.measureText(zhiText).width : 0;
    ctx.font = `${config.style === 'minimal' ? 500 : 600} ${ptToPx(f.english)}px ${fontSpec.enFamily}`;
    const enW = ctx.measureText(enText).width;

    if (config.headerAlign === 'split') {
      ctx.textAlign = 'left';
      ctx.fillStyle = styleSpec.inkColor;
      ctx.font = `${fontSpec.zhWeight} ${ptToPx(f.month)}px ${fontSpec.zhFamily}`;
      ctx.fillText(zhText, calX, cursorY);

      if (zhiText) {
        ctx.fillStyle = styleSpec.mutedInkColor;
        ctx.font = `400 ${ptToPx(f.english * 0.52)}px ${fontSpec.zhFamily}`;
        ctx.fillText(zhiText, calX + zhW, cursorY + mm(1 * r));
      }

      ctx.textAlign = 'right';
      ctx.fillStyle = styleSpec.inkColor;
      ctx.font = `${config.style === 'minimal' ? 500 : 600} ${ptToPx(f.english)}px ${fontSpec.enFamily}`;
      ctx.fillText(enText, calX + calW, cursorY + mm(0.5 * r));
    } else {
      const totalHeadingW = zhW + zhiW + enW;
      let hx = config.headerAlign === 'left' ? calX : calCenterX - totalHeadingW / 2;
      ctx.textAlign = 'left';

      ctx.fillStyle = styleSpec.inkColor;
      ctx.font = `${fontSpec.zhWeight} ${ptToPx(f.month)}px ${fontSpec.zhFamily}`;
      ctx.fillText(zhText, hx, cursorY);
      hx += zhW;

      if (zhiText) {
        ctx.fillStyle = styleSpec.mutedInkColor;
        ctx.font = `400 ${ptToPx(f.english * 0.52)}px ${fontSpec.zhFamily}`;
        ctx.fillText(zhiText, hx, cursorY + mm(1 * r));
        hx += zhiW;
      }

      ctx.fillStyle = styleSpec.inkColor;
      ctx.font = `${config.style === 'minimal' ? 500 : 600} ${ptToPx(f.english)}px ${fontSpec.enFamily}`;
      ctx.fillText(enText, hx, cursorY + mm(0.5 * r));
    }

    cursorY += mm(metrics.headingHeightMm / 2 + metrics.weekdaysMarginTopMm + (isLandscape ? 2.3 : 2.6) * r);
    const isCellLeft = config.cellAlign === 'left';
    ctx.textAlign = isCellLeft ? 'left' : 'center';
    const weekHeaders = getWeekHeaders(config.weekStart, styleSpec.uppercaseWeeks);

    const gapPx = mm(metrics.gridGapMm);
    const cellW = (calW - gapPx * 6) / 7;
    const cellH = mm(metrics.rowHeightMm);
    const hasGap = metrics.gridGapMm > 0.05;
    const compactLabel = config.size === 'A6' || config.size === 'MOBILE';

    for (let i = 0; i < 7; i++) {
      const cellLeft = calX + i * (cellW + gapPx);
      const wx = isCellLeft ? cellLeft + mm(1) : cellLeft + cellW / 2;
      ctx.fillStyle = weekHeaders[i].weekend ? config.accentColor : styleSpec.inkColor;
      ctx.font = `400 ${ptToPx(f.weekEn)}px ${fontSpec.enFamily}`;
      ctx.fillText(weekHeaders[i].en, wx, cursorY);
      ctx.font = `400 ${ptToPx(f.weekZh)}px ${fontSpec.zhFamily}`;
      ctx.fillText(weekHeaders[i].zh, wx, cursorY + mm((isLandscape ? 3.0 : 3.3) * r));
    }

    const gridTop = cursorY + mm((isLandscape ? 5.2 : 5.9) * r);
    if (metrics.useFullGrid && !hasGap) {
      ctx.strokeStyle = styleSpec.borderColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(calX, gridTop);
      ctx.lineTo(calX + calW, gridTop);
      ctx.stroke();
    }

    const numOffsetMm = isLandscape ? 3.1 : 3.5;
    const row2OffsetMm = isLandscape ? 6.7 : 7.6;
    const labelOffsetMm = isLandscape ? 9.0 : 10.1;

    const slots = makeMonthSlots(month, config.weekStart);
    for (let idx = 0; idx < slots.length; idx++) {
      const col = idx % 7;
      const row = Math.floor(idx / 7);
      const cellLeft = calX + col * (cellW + gapPx);
      const cellTop = gridTop + row * (cellH + gapPx);
      const cx = cellLeft + cellW / 2;
      const textX = isCellLeft ? cellLeft + mm(1) : cx;

      if (metrics.useRowDividers && row > 0 && col === 0) {
        ctx.strokeStyle = styleSpec.borderColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(calX, cellTop - gapPx / 2);
        ctx.lineTo(calX + calW, cellTop - gapPx / 2);
        ctx.stroke();
      }

      if (metrics.useFullGrid) {
        ctx.strokeStyle = styleSpec.borderColor;
        ctx.lineWidth = 1;
        if (hasGap) {
          drawRoundedRectPath(
            ctx,
            cellLeft,
            cellTop,
            cellW,
            cellH,
            mm(Math.min(styleSpec.photoRadiusMm, 1.5))
          );
          ctx.stroke();
        } else {
          if (col < 6) {
            ctx.beginPath();
            ctx.moveTo(cellLeft + cellW, cellTop);
            ctx.lineTo(cellLeft + cellW, cellTop + cellH);
            ctx.stroke();
          }
          ctx.beginPath();
          ctx.moveTo(cellLeft, cellTop + cellH);
          ctx.lineTo(cellLeft + cellW, cellTop + cellH);
          ctx.stroke();
        }
      }

      const entry = slots[idx];
      if (!entry) continue;

      const customEvent = config.customEvents[`${month}-${entry.day}`];
      const isRed = entry.isWeekend || entry.isOffDay;
      const numColor =
        customEvent && customEvent.highlightDayNumber
          ? customEvent.color
          : isRed
            ? config.accentColor
            : styleSpec.inkColor;
      const numY = cellTop + mm(numOffsetMm * r);

      if (styleSpec.holidayBubble && (isRed || (customEvent && customEvent.highlightDayNumber))) {
        ctx.save();
        ctx.fillStyle =
          customEvent && customEvent.highlightDayNumber ? customEvent.color : config.accentColor;
        ctx.globalAlpha = 0.14;
        ctx.beginPath();
        ctx.arc(
          isCellLeft ? textX + mm(2.8 * r) : cx,
          numY,
          mm((isLandscape ? 3.0 : 3.4) * r),
          0,
          Math.PI * 2
        );
        ctx.fill();
        ctx.restore();
      }

      ctx.textAlign = isCellLeft ? 'left' : 'center';
      ctx.fillStyle = numColor;
      ctx.font = `${fontSpec.numWeight} ${ptToPx(f.date)}px ${fontSpec.numFamily}`;
      ctx.fillText(entry.displayText, textX, numY);

      const showMoon = config.showMoonPhase && entry.moonPhase !== null;
      const row2Y = cellTop + mm(row2OffsetMm * r);

      if (showMoon || config.showLunar) {
        const moonRadius = mm(Math.max(0.65, 0.9 * r));
        const moonGap = mm(0.45);
        ctx.font = `400 ${ptToPx(f.lunar)}px ${fontSpec.zhFamily}`;

        if (showMoon && entry.moonPhase && config.showLunar) {
          const textW = ctx.measureText(entry.lunarText).width;
          const totalW = moonRadius * 2 + moonGap + textW;
          const startX = isCellLeft ? textX : cx - totalW / 2;
          drawMoonPhaseOnCanvas(
            ctx,
            entry.moonPhase,
            startX + moonRadius,
            row2Y,
            moonRadius,
            styleSpec.inkColor,
            styleSpec.mutedInkColor,
            styleSpec.paperBg,
            styleSpec.isDarkPaper
          );
          ctx.textAlign = 'left';
          ctx.fillStyle = styleSpec.mutedInkColor;
          ctx.fillText(entry.lunarText, startX + moonRadius * 2 + moonGap, row2Y);
        } else if (showMoon && entry.moonPhase) {
          drawMoonPhaseOnCanvas(
            ctx,
            entry.moonPhase,
            isCellLeft ? textX + moonRadius : cx,
            row2Y,
            moonRadius,
            styleSpec.inkColor,
            styleSpec.mutedInkColor,
            styleSpec.paperBg,
            styleSpec.isDarkPaper
          );
        } else if (config.showLunar) {
          ctx.fillStyle = styleSpec.mutedInkColor;
          ctx.fillText(entry.lunarText, textX, row2Y);
        }
      }

      const builtInLabel = resolveBuiltInDayLabel(
        month,
        entry,
        compactLabel,
        config.showSolarTerms
      );

      const bottomLabelText = customEvent ? customEvent.title : builtInLabel;
      const bottomLabelColor = customEvent ? customEvent.color : config.accentColor;
      const bottomIsBold = customEvent ? true : entry.isHolidayOfficial;

      if (bottomLabelText) {
        ctx.textAlign = isCellLeft ? 'left' : 'center';
        ctx.fillStyle = bottomLabelColor;
        ctx.font = `${bottomIsBold ? 700 : 400} ${ptToPx(f.label)}px ${fontSpec.zhFamily}`;
        ctx.fillText(bottomLabelText, textX, cellTop + mm(labelOffsetMm * r));
      }
    }

    const footerBottom = innerY + innerH;
    if (config.headerAlign === 'split') {
      ctx.textAlign = 'left';
      ctx.fillStyle = styleSpec.inkColor;
      ctx.font = `400 ${ptToPx(f.season)}px ${fontSpec.zhFamily}`;
      ctx.fillText(SEASON[month - 1], calX, footerBottom - mm(2.2 * r));

      if (config.signature) {
        ctx.textAlign = 'right';
        ctx.fillStyle = styleSpec.mutedInkColor;
        ctx.font = `400 ${ptToPx(f.credit)}px ${fontSpec.enFamily}`;
        ctx.fillText(`© ${config.signature}`, calX + calW, footerBottom - mm(2.2 * r));
      }
    } else {
      const fx = config.headerAlign === 'left' ? calX : calCenterX;
      ctx.textAlign = config.headerAlign === 'left' ? 'left' : 'center';

      if (config.signature) {
        ctx.fillStyle = styleSpec.mutedInkColor;
        ctx.font = `400 ${ptToPx(f.credit)}px ${fontSpec.enFamily}`;
        ctx.fillText(`© ${config.signature}`, fx, footerBottom - mm(1.5 * r));
      }

      ctx.fillStyle = styleSpec.inkColor;
      ctx.font = `400 ${ptToPx(f.season)}px ${fontSpec.zhFamily}`;
      ctx.fillText(SEASON[month - 1], fx, footerBottom - mm(5.2 * r));
    }
  }

  return await canvasToPngBlob(canvas);
  } finally {
    // Release backing-store memory promptly so iOS Safari doesn't hit canvas RAM limits.
    canvas.width = 0;
    canvas.height = 0;
  }
}
