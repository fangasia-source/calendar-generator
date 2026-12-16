import {
  CALENDAR_STYLES,
  FONT_PAIRINGS,
  MONTH_EN,
  MONTH_ZH,
  MONTH_ZHI,
  PAPER_SIZES,
  SEASON,
  makeMonthSlots,
} from '../data/calendar2027';
import type { CalendarConfig, PhotoSlot } from '../types/calendar';
import { computeCropLayout } from './cropMath';

async function loadImageElement(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const img = new Image();
    img.crossOrigin = 'anonymous';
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
  await document.fonts.ready;

  const paper = PAPER_SIZES[config.size];
  const styleSpec = CALENDAR_STYLES[config.style];
  const fontSpec = FONT_PAIRINGS[config.font];
  const bindingMm = config.includeBinding ? paper.binding : 0;

  // High-resolution scale: ~10 px per mm (e.g. A5 1480 x 2100 px)
  const pxPerMm = 10;
  const ptToPx = (pt: number) => (pt * 25.4) / 72 * pxPerMm;
  const mm = (val: number) => val * pxPerMm;

  const canvas = document.createElement('canvas');
  canvas.width = Math.round(mm(paper.w));
  canvas.height = Math.round(mm(paper.h));
  const ctx = canvas.getContext('2d');
  if (!ctx) throw new Error('無法建立畫布');

  // Paper background
  ctx.fillStyle = styleSpec.paperBg;
  ctx.fillRect(0, 0, canvas.width, canvas.height);

  const marginPx = mm(paper.margin);
  const topPadPx = mm(paper.margin + bindingMm);
  const contentW = canvas.width - marginPx * 2;
  const contentH = canvas.height - topPadPx - marginPx;

  if (styleSpec.doubleFrame) {
    ctx.strokeStyle = styleSpec.borderColor;
    ctx.lineWidth = 2;
    ctx.strokeRect(marginPx, topPadPx, contentW, contentH);
  }

  if (pageIndex === 0) {
    const gap = mm(2 * paper.ratio);
    const gridH = contentH * 0.52;
    const tileW = (contentW - gap * 2) / 3;
    const tileH = (gridH - gap * 3) / 4;
    const tileRadius = mm(Math.min(styleSpec.photoRadiusMm, 2));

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

    const centerX = canvas.width / 2;
    const bottomCenterY = topPadPx + gridH + (contentH - gridH) * 0.48;

    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';

    if (config.coverTitle) {
      ctx.fillStyle = styleSpec.inkColor;
      ctx.font = `${fontSpec.zhWeight} ${ptToPx(17 * paper.ratio)}px ${fontSpec.zhFamily}`;
      ctx.fillText(config.coverTitle, centerX, bottomCenterY - mm(22 * paper.ratio));
    }

    ctx.fillStyle = config.accentColor;
    ctx.font = `${fontSpec.numWeight} ${ptToPx(68 * paper.ratio)}px ${fontSpec.numFamily}`;
    ctx.fillText('2027', centerX, bottomCenterY + mm(4 * paper.ratio));

    if (config.signature) {
      ctx.fillStyle = styleSpec.mutedInkColor;
      ctx.font = `400 ${ptToPx(paper.fonts.credit)}px ${fontSpec.enFamily}`;
      ctx.fillText(`© ${config.signature}`, centerX, bottomCenterY + mm(24 * paper.ratio));
    }
  } else {
    const month = pageIndex;
    const slotPhoto = photos[month - 1];

    // Year line
    ctx.textAlign = 'center';
    ctx.textBaseline = 'middle';
    ctx.fillStyle = styleSpec.mutedInkColor;
    ctx.font = `400 ${ptToPx(paper.fonts.year)}px ${fontSpec.enFamily}`;
    ctx.fillText('2027 · 丁未羊', canvas.width / 2, topPadPx + mm(2 * paper.ratio));

    // Photo frame
    const contentHeightMm = paper.h - paper.margin * 2 - bindingMm;
    const fixedChromeMm =
      4 * paper.ratio +
      2 * paper.ratio +
      5 * paper.ratio +
      10.5 * paper.ratio +
      9 * paper.ratio +
      paper.row * 5 +
      9.5 * paper.ratio;
    const adjustedPhotoMm = Math.max(
      paper.photo * 0.88,
      Math.min(paper.photo, contentHeightMm - fixedChromeMm)
    );

    const photoY = topPadPx + mm(5.5 * paper.ratio);
    const photoH = mm(adjustedPhotoMm);
    const framePad = mm(styleSpec.photoFramePaddingMm);

    if (framePad > 0) {
      ctx.fillStyle = '#FFFFFF';
      ctx.fillRect(marginPx, photoY, contentW, photoH);
      ctx.strokeStyle = styleSpec.borderColor;
      ctx.lineWidth = 1.5;
      ctx.strokeRect(marginPx, photoY, contentW, photoH);
    }

    await drawCroppedPhotoOnCanvas(
      ctx,
      slotPhoto,
      marginPx + framePad,
      photoY + framePad,
      contentW - framePad * 2,
      photoH - framePad * 2,
      framePad > 0 ? 0 : mm(styleSpec.photoRadiusMm),
      styleSpec.isDarkPaper ? '#23232A' : '#EEEEEC'
    );

    // 4-character blessing
    let cursorY = photoY + photoH + mm(4 * paper.ratio);
    if (config.showBlessing) {
      const chars = Array.from(config.blessings[month - 1] ?? '');
      ctx.fillStyle = styleSpec.mutedInkColor;
      ctx.font = `400 ${ptToPx(paper.fonts.bless)}px ${fontSpec.zhFamily}`;
      const colW = contentW / 4;
      for (let i = 0; i < 4; i++) {
        if (chars[i]) {
          ctx.fillText(chars[i], marginPx + colW * (i + 0.5), cursorY);
        }
      }
    }

    // Month heading
    cursorY += mm(8 * paper.ratio);
    const zhText = MONTH_ZH[month - 1];
    const zhiText = ` / ${MONTH_ZHI[month - 1]}`;
    const enText = ` · ${MONTH_EN[month - 1]}`;

    ctx.font = `${fontSpec.zhWeight} ${ptToPx(paper.fonts.month)}px ${fontSpec.zhFamily}`;
    const zhW = ctx.measureText(zhText).width;
    ctx.font = `400 ${ptToPx(paper.fonts.english * 0.55)}px ${fontSpec.zhFamily}`;
    const zhiW = ctx.measureText(zhiText).width;
    ctx.font = `${config.style === 'minimal' ? 500 : 600} ${ptToPx(paper.fonts.english)}px ${fontSpec.enFamily}`;
    const enW = ctx.measureText(enText).width;

    const totalHeadingW = zhW + zhiW + enW;
    let hx = canvas.width / 2 - totalHeadingW / 2;
    ctx.textAlign = 'left';

    ctx.fillStyle = styleSpec.inkColor;
    ctx.font = `${fontSpec.zhWeight} ${ptToPx(paper.fonts.month)}px ${fontSpec.zhFamily}`;
    ctx.fillText(zhText, hx, cursorY);
    hx += zhW;

    ctx.fillStyle = styleSpec.mutedInkColor;
    ctx.font = `400 ${ptToPx(paper.fonts.english * 0.55)}px ${fontSpec.zhFamily}`;
    ctx.fillText(zhiText, hx, cursorY + mm(1 * paper.ratio));
    hx += zhiW;

    ctx.fillStyle = styleSpec.inkColor;
    ctx.font = `${config.style === 'minimal' ? 500 : 600} ${ptToPx(paper.fonts.english)}px ${fontSpec.enFamily}`;
    ctx.fillText(enText, hx, cursorY + mm(0.5 * paper.ratio));

    // Weekdays
    cursorY += mm(8.5 * paper.ratio);
    ctx.textAlign = 'center';
    const weekHeaders =
      config.weekStart === 'sunday'
        ? [
            { en: styleSpec.uppercaseWeeks ? 'SUN' : 'Sun.', zh: '日', weekend: true },
            { en: styleSpec.uppercaseWeeks ? 'MON' : 'Mon.', zh: '一', weekend: false },
            { en: styleSpec.uppercaseWeeks ? 'TUE' : 'Tues.', zh: '二', weekend: false },
            { en: styleSpec.uppercaseWeeks ? 'WED' : 'Wed.', zh: '三', weekend: false },
            { en: styleSpec.uppercaseWeeks ? 'THU' : 'Thur.', zh: '四', weekend: false },
            { en: styleSpec.uppercaseWeeks ? 'FRI' : 'Fri.', zh: '五', weekend: false },
            { en: styleSpec.uppercaseWeeks ? 'SAT' : 'Sat.', zh: '六', weekend: true },
          ]
        : [
            { en: styleSpec.uppercaseWeeks ? 'MON' : 'Mon.', zh: '一', weekend: false },
            { en: styleSpec.uppercaseWeeks ? 'TUE' : 'Tues.', zh: '二', weekend: false },
            { en: styleSpec.uppercaseWeeks ? 'WED' : 'Wed.', zh: '三', weekend: false },
            { en: styleSpec.uppercaseWeeks ? 'THU' : 'Thur.', zh: '四', weekend: false },
            { en: styleSpec.uppercaseWeeks ? 'FRI' : 'Fri.', zh: '五', weekend: false },
            { en: styleSpec.uppercaseWeeks ? 'SAT' : 'Sat.', zh: '六', weekend: true },
            { en: styleSpec.uppercaseWeeks ? 'SUN' : 'Sun.', zh: '日', weekend: true },
          ];

    const cellW = contentW / 7;
    const cellH = mm(paper.row);

    for (let i = 0; i < 7; i++) {
      const cx = marginPx + cellW * (i + 0.5);
      ctx.fillStyle = weekHeaders[i].weekend ? config.accentColor : styleSpec.inkColor;
      ctx.font = `400 ${ptToPx(paper.fonts.weekEn)}px ${fontSpec.enFamily}`;
      ctx.fillText(weekHeaders[i].en, cx, cursorY);
      ctx.font = `400 ${ptToPx(paper.fonts.weekZh)}px ${fontSpec.zhFamily}`;
      ctx.fillText(weekHeaders[i].zh, cx, cursorY + mm(3.3 * paper.ratio));
    }

    const gridTop = cursorY + mm(5.8 * paper.ratio);
    if (styleSpec.gridCells) {
      ctx.strokeStyle = styleSpec.borderColor;
      ctx.lineWidth = 1;
      ctx.beginPath();
      ctx.moveTo(marginPx, gridTop);
      ctx.lineTo(marginPx + contentW, gridTop);
      ctx.stroke();
    }

    const slots = makeMonthSlots(month, config.weekStart);
    for (let idx = 0; idx < slots.length; idx++) {
      const col = idx % 7;
      const row = Math.floor(idx / 7);
      const cellLeft = marginPx + col * cellW;
      const cellTop = gridTop + row * cellH;
      const cx = cellLeft + cellW / 2;

      if (styleSpec.rowDivider && row > 0 && col === 0) {
        ctx.strokeStyle = styleSpec.borderColor;
        ctx.lineWidth = 1;
        ctx.beginPath();
        ctx.moveTo(marginPx, cellTop);
        ctx.lineTo(marginPx + contentW, cellTop);
        ctx.stroke();
      }

      if (styleSpec.gridCells) {
        ctx.strokeStyle = styleSpec.borderColor;
        ctx.lineWidth = 1;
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

      const entry = slots[idx];
      if (!entry) continue;

      const isRed = entry.isWeekend || entry.isOffDay;
      const numY = cellTop + mm(3.6 * paper.ratio);

      if (styleSpec.holidayBubble && isRed) {
        ctx.save();
        ctx.fillStyle = config.accentColor;
        ctx.globalAlpha = 0.14;
        ctx.beginPath();
        ctx.arc(cx, numY, mm(3.4 * paper.ratio), 0, Math.PI * 2);
        ctx.fill();
        ctx.restore();
      }

      ctx.fillStyle = isRed ? config.accentColor : styleSpec.inkColor;
      ctx.font = `${fontSpec.numWeight} ${ptToPx(paper.fonts.date)}px ${fontSpec.numFamily}`;
      ctx.fillText(entry.displayText, cx, numY);

      if (config.showLunar) {
        ctx.fillStyle = styleSpec.mutedInkColor;
        ctx.font = `400 ${ptToPx(paper.fonts.lunar)}px ${fontSpec.zhFamily}`;
        ctx.fillText(entry.lunarText, cx, cellTop + mm(7.8 * paper.ratio));
      }

      const hText = config.size === 'A6' ? entry.holidayShort : entry.holidayFull;
      if (hText) {
        ctx.fillStyle = config.accentColor;
        ctx.font = `${entry.isHolidayOfficial ? 700 : 400} ${ptToPx(paper.fonts.label)}px ${fontSpec.zhFamily}`;
        ctx.fillText(hText, cx, cellTop + mm(10.3 * paper.ratio));
      }
    }

    // Footer
    const footerBottom = canvas.height - marginPx;
    if (config.signature) {
      ctx.fillStyle = styleSpec.mutedInkColor;
      ctx.font = `400 ${ptToPx(paper.fonts.credit)}px ${fontSpec.enFamily}`;
      ctx.fillText(`© ${config.signature}`, canvas.width / 2, footerBottom - mm(1.5 * paper.ratio));
    }

    ctx.fillStyle = styleSpec.inkColor;
    ctx.font = `400 ${ptToPx(paper.fonts.season)}px ${fontSpec.zhFamily}`;
    ctx.fillText(SEASON[month - 1], canvas.width / 2, footerBottom - mm(5.5 * paper.ratio));
  }

  return new Promise<Blob>((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob);
        else reject(new Error('PNG 匯出失敗'));
      },
      'image/png',
      1.0
    );
  });
}
