import { CALENDAR_STYLES, PAPER_SIZES } from '../data/calendar2027';
import type { CalendarConfig } from '../types/calendar';

export interface ComputedSheetMetrics {
  bindingMm: number;
  contentHeightMm: number;
  yearLineMm: number;
  photoMarginTopMm: number;
  photoHeightMm: number;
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
  useRowDividers: boolean;
  useFullGrid: boolean;
}

export function computeSheetMetrics(config: CalendarConfig): ComputedSheetMetrics {
  const paper = PAPER_SIZES[config.size];
  const styleSpec = CALENDAR_STYLES[config.style];
  const bindingMm = config.includeBinding ? paper.binding : 0;
  const contentHeightMm = paper.h - paper.margin * 2 - bindingMm;

  const sectionScale = Math.max(0.7, Math.min(1.4, config.sectionGapScale));
  const rowScale = Math.max(0.85, Math.min(1.15, config.rowHeightScale));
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

  const useRowDividers =
    config.gridBorderStyle === 'rows' ||
    (config.gridBorderStyle === 'auto' && styleSpec.rowDivider);

  const useFullGrid =
    config.gridBorderStyle === 'full' ||
    (config.gridBorderStyle === 'auto' && styleSpec.gridCells);

  return {
    bindingMm,
    contentHeightMm,
    yearLineMm,
    photoMarginTopMm,
    photoHeightMm,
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
    useRowDividers,
    useFullGrid,
  };
}
