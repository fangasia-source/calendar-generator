import { CALENDAR_STYLES, PAPER_SIZES } from '../data/calendar2027';
import type { CalendarConfig, Orientation, PaperSizeId, PaperSpec } from '../types/calendar';

export interface PaperDimensions {
  w: number;
  h: number;
  label: string;
  shortLabel: string;
  dimensionsText: string;
  bindingMm: number;
}

export function getPaperDimensions(
  size: PaperSizeId,
  orientation: Orientation
): PaperDimensions {
  const paper = PAPER_SIZES[size];
  if (orientation === 'portrait') {
    return {
      w: paper.w,
      h: paper.h,
      label: paper.label,
      shortLabel: size === 'MOBILE' ? '桌布' : size,
      dimensionsText: paper.dimensionsText,
      bindingMm: paper.binding,
    };
  }

  return {
    w: paper.h,
    h: paper.w,
    label: size === 'MOBILE' ? '橫式桌布' : `${size} 橫式`,
    shortLabel: size === 'MOBILE' ? '橫桌布' : `${size} 橫`,
    dimensionsText: size === 'MOBILE' ? '2808 × 1296 px' : `${paper.h} × ${paper.w} mm`,
    // On landscape mobile wallpaper (72mm tall), reserve a subtle 4mm safe area instead of 28mm clock area
    bindingMm: size === 'MOBILE' ? 4 : paper.binding,
  };
}

export interface ComputedSheetMetrics {
  orientation: Orientation;
  sheetW: number;
  sheetH: number;
  marginMm: number;
  bindingMm: number;
  contentWidthMm: number;
  contentHeightMm: number;
  yearLineMm: number;
  photoMarginTopMm: number;
  photoWidthMm: number;
  photoHeightMm: number;
  calendarWidthMm: number;
  columnGapMm: number;
  blessingMarginTopMm: number;
  blessingHeightMm: number;
  headingMarginTopMm: number;
  headingHeightMm: number;
  weekdaysMarginTopMm: number;
  weekdaysHeightMm: number;
  rowHeightMm: number;
  gridGapMm: number;
  gridTotalHeightMm: number;
  footerHeightMm: number;
  scaleRatio: number;
  fonts: PaperSpec['fonts'];
  useRowDividers: boolean;
  useFullGrid: boolean;
}

export function computeSheetMetrics(config: CalendarConfig): ComputedSheetMetrics {
  const paper = PAPER_SIZES[config.size];
  const styleSpec = CALENDAR_STYLES[config.style];
  const dims = getPaperDimensions(config.size, config.orientation);
  const bindingMm = config.includeBinding ? dims.bindingMm : 0;
  const marginMm = config.orientation === 'landscape' && config.size === 'MOBILE' ? 5 : paper.margin;
  const contentWidthMm = dims.w - marginMm * 2;
  const contentHeightMm = dims.h - marginMm * 2 - bindingMm;

  const sectionScale = Math.max(0.7, Math.min(1.4, config.sectionGapScale));
  const rowScale = Math.max(0.85, Math.min(1.15, config.rowHeightScale));

  const useRowDividers =
    config.gridBorderStyle === 'rows' ||
    (config.gridBorderStyle === 'auto' && styleSpec.rowDivider);

  const useFullGrid =
    config.gridBorderStyle === 'full' ||
    (config.gridBorderStyle === 'auto' && styleSpec.gridCells);

  if (config.orientation === 'portrait') {
    const gridGapMm = Math.max(0, Math.min(2.4, config.gridGapMm)) * paper.ratio;

    const yearLineMm = 4 * paper.ratio;
    const photoMarginTopMm = 1.5 * paper.ratio * sectionScale;
    const blessingMarginTopMm = 1.5 * paper.ratio * sectionScale;
    const blessingHeightMm = config.showBlessing ? 5 * paper.ratio : 0;
    const headingMarginTopMm = 0.5 * paper.ratio * sectionScale;
    const headingHeightMm = 9.5 * paper.ratio;
    const weekdaysMarginTopMm = 1.0 * paper.ratio * sectionScale;
    const weekdaysHeightMm = 8.5 * paper.ratio;

    const rowHeightMm = paper.row * rowScale;
    const gridTotalHeightMm = rowHeightMm * 5 + gridGapMm * 4;
    const footerHeightMm = 8.5 * paper.ratio;

    const nonPhotoTotal =
      yearLineMm +
      photoMarginTopMm +
      blessingMarginTopMm +
      blessingHeightMm +
      headingMarginTopMm +
      headingHeightMm +
      weekdaysMarginTopMm +
      weekdaysHeightMm +
      gridTotalHeightMm +
      footerHeightMm;

    const remainingForPhoto = contentHeightMm - nonPhotoTotal;
    const photoHeightMm = Math.max(
      paper.photo * 0.62,
      Math.min(paper.photo * 1.1, remainingForPhoto)
    );

    return {
      orientation: 'portrait',
      sheetW: dims.w,
      sheetH: dims.h,
      marginMm,
      bindingMm,
      contentWidthMm,
      contentHeightMm,
      yearLineMm,
      photoMarginTopMm,
      photoWidthMm: contentWidthMm,
      photoHeightMm,
      calendarWidthMm: contentWidthMm,
      columnGapMm: 0,
      blessingMarginTopMm,
      blessingHeightMm,
      headingMarginTopMm,
      headingHeightMm,
      weekdaysMarginTopMm,
      weekdaysHeightMm,
      rowHeightMm,
      gridGapMm,
      gridTotalHeightMm,
      footerHeightMm,
      scaleRatio: paper.ratio,
      fonts: paper.fonts,
      useRowDividers,
      useFullGrid,
    };
  }

  // Landscape 2-column horizontal desk-calendar layout (Photo Left | Calendar Right)
  const colRatio = config.size === 'MOBILE' ? 0.44 : 0.46;
  const columnGapMm = Math.max(4, Math.min(11, contentWidthMm * 0.038));
  const photoWidthMm = Number(((contentWidthMm - columnGapMm) * colRatio).toFixed(2));
  const calendarWidthMm = Number((contentWidthMm - columnGapMm - photoWidthMm).toFixed(2));
  const photoHeightMm = contentHeightMm;

  // Scale relative to A5 landscape right column (98 x 124 mm)
  const ls = Math.max(0.48, Math.min(1.5, Math.min(calendarWidthMm / 98, contentHeightMm / 124)));
  const fontScale = Math.max(0.55, Math.min(1.5, ls));
  const gridGapMm = Math.max(0, Math.min(2.4, config.gridGapMm)) * Math.max(0.55, ls);

  const yearLineMm = 3.8 * ls;
  const blessingMarginTopMm = config.showBlessing ? 0.9 * ls * Math.min(sectionScale, 1.2) : 0;
  const blessingHeightMm = config.showBlessing ? 4.4 * ls : 0;
  const headingMarginTopMm = 0.8 * ls * Math.min(sectionScale, 1.2);
  const headingHeightMm = 9.5 * ls;
  const weekdaysMarginTopMm = 1.0 * ls * Math.min(sectionScale, 1.25);
  const weekdaysHeightMm = 7.8 * ls;
  const footerHeightMm = 7.2 * ls;

  const fixedOverhead =
    yearLineMm +
    blessingMarginTopMm +
    blessingHeightMm +
    headingMarginTopMm +
    headingHeightMm +
    weekdaysMarginTopMm +
    weekdaysHeightMm +
    footerHeightMm;

  const availForGrid = Math.max(20, contentHeightMm - fixedOverhead);
  const maxRowMm = Math.max(3.5, (availForGrid - gridGapMm * 4) / 5);
  const rowHeightMm = maxRowMm * Math.min(1, rowScale);
  const gridTotalHeightMm = rowHeightMm * 5 + gridGapMm * 4;

  const fonts: PaperSpec['fonts'] = {
    year: Number((6.2 * fontScale).toFixed(2)),
    bless: Number((6.4 * fontScale).toFixed(2)),
    month: Number((16.5 * fontScale).toFixed(2)),
    english: Number((14.5 * fontScale).toFixed(2)),
    weekEn: Number((7.2 * fontScale).toFixed(2)),
    weekZh: Number((5.8 * fontScale).toFixed(2)),
    date: Number((12.4 * fontScale).toFixed(2)),
    lunar: Number((5.2 * fontScale).toFixed(2)),
    label: Number((4.8 * fontScale).toFixed(2)),
    season: Number((7.8 * fontScale).toFixed(2)),
    credit: Number((5.2 * fontScale).toFixed(2)),
  };

  return {
    orientation: 'landscape',
    sheetW: dims.w,
    sheetH: dims.h,
    marginMm,
    bindingMm,
    contentWidthMm,
    contentHeightMm,
    yearLineMm,
    photoMarginTopMm: 0,
    photoWidthMm,
    photoHeightMm,
    calendarWidthMm,
    columnGapMm,
    blessingMarginTopMm,
    blessingHeightMm,
    headingMarginTopMm,
    headingHeightMm,
    weekdaysMarginTopMm,
    weekdaysHeightMm,
    rowHeightMm,
    gridGapMm,
    gridTotalHeightMm,
    footerHeightMm,
    scaleRatio: ls,
    fonts,
    useRowDividers,
    useFullGrid,
  };
}
