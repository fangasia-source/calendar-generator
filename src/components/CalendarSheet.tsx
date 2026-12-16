import { Crop, Upload } from 'lucide-react';
import { useRef, useState } from 'react';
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
import { computeCropLayout } from '../utils/cropMath';
import { CroppedImage } from './CroppedImage';

const MM_TO_PX = 96 / 25.4;

interface CalendarSheetProps {
  pageIndex: number; // 0 = cover, 1..12 = months
  config: CalendarConfig;
  photos: PhotoSlot[];
  zoomScale: number;
  activeMonth: number; // 0..11
  onSelectMonth: (monthIndex: number) => void;
  onUpdatePhotoFocus: (monthIndex: number, focusX: number, focusY: number) => void;
  onOpenCropModal: (monthIndex: number) => void;
  onTriggerUploadMonth: (monthIndex: number) => void;
}

export function CalendarSheet({
  pageIndex,
  config,
  photos,
  zoomScale,
  activeMonth,
  onSelectMonth,
  onUpdatePhotoFocus,
  onOpenCropModal,
  onTriggerUploadMonth,
}: CalendarSheetProps) {
  const paper = PAPER_SIZES[config.size];
  const styleSpec = CALENDAR_STYLES[config.style];
  const fontSpec = FONT_PAIRINGS[config.font];
  const bindingMm = config.includeBinding ? paper.binding : 0;

  const sheetCssVars = {
    '--cal-w': `${paper.w}mm`,
    '--cal-h': `${paper.h}mm`,
    '--cal-margin': `${paper.margin}mm`,
    '--cal-binding': `${bindingMm}mm`,
    '--cal-paper': styleSpec.paperBg,
    '--cal-ink': styleSpec.inkColor,
    '--cal-muted': styleSpec.mutedInkColor,
    '--cal-border': styleSpec.borderColor,
    '--cal-accent': config.accentColor,
    '--cal-zh': fontSpec.zhFamily,
    '--cal-en': fontSpec.enFamily,
    '--cal-num': fontSpec.numFamily,
    '--cal-zoom': zoomScale,
  } as React.CSSProperties;

  if (pageIndex === 0) {
    const contentWpx = (paper.w - paper.margin * 2) * MM_TO_PX;
    const contentHpx = (paper.h - paper.margin * 2 - bindingMm) * MM_TO_PX;
    const tileWpx = contentWpx / 3;
    const tileHpx = (contentHpx * 0.52) / 4;

    return (
      <div className="calendar-sheet-wrap" style={sheetCssVars}>
        <section
          aria-label="2027 封面頁"
          className="calendar-sheet flex flex-col"
          style={{
            border: styleSpec.doubleFrame ? `1pt solid ${styleSpec.borderColor}` : undefined,
          }}
        >
          <div
            className="grid grid-cols-3 grid-rows-4 shrink-0"
            style={{
              gap: `${2 * paper.ratio}mm`,
              height: '52%',
            }}
          >
            {photos.map((photo, idx) => (
              <button
                key={idx}
                type="button"
                onClick={() => {
                  onSelectMonth(idx);
                  onOpenCropModal(idx);
                }}
                title={`編輯 ${idx + 1} 月照片`}
                className="relative overflow-hidden min-h-0 w-full h-full group cursor-pointer focus-visible:outline-2 focus-visible:outline-offset-1"
                style={{
                  borderRadius: `${Math.min(styleSpec.photoRadiusMm, 2)}mm`,
                  backgroundColor: styleSpec.isDarkPaper ? '#222228' : '#ECECE8',
                }}
              >
                <CroppedImage
                  photo={photo}
                  alt={`${idx + 1} 月`}
                  fallbackWidthPx={tileWpx}
                  fallbackHeightPx={tileHpx}
                />
                <span className="no-print absolute inset-0 bg-black/0 group-hover:bg-black/35 transition-colors flex items-center justify-center opacity-0 group-hover:opacity-100 text-white text-[10px] font-medium">
                  {idx + 1} 月
                </span>
              </button>
            ))}
          </div>

          <div className="flex-1 flex flex-col items-center justify-center text-center min-h-0">
            {config.coverTitle && (
              <h2
                className="m-0 break-words"
                style={{
                  fontFamily: fontSpec.zhFamily,
                  fontSize: `${17 * paper.ratio}pt`,
                  lineHeight: 1.55,
                  fontWeight: fontSpec.zhWeight,
                  color: styleSpec.inkColor,
                  marginBottom: `${3 * paper.ratio}mm`,
                }}
              >
                {config.coverTitle}
              </h2>
            )}
            <div
              className="tabular-nums"
              style={{
                fontFamily: fontSpec.numFamily,
                fontSize: `${68 * paper.ratio}pt`,
                lineHeight: 1.08,
                fontWeight: fontSpec.numWeight,
                color: config.accentColor,
                letterSpacing: '-0.02em',
              }}
            >
              2027
            </div>
            {config.signature && (
              <div
                style={{
                  fontFamily: fontSpec.enFamily,
                  fontSize: `${paper.fonts.credit}pt`,
                  color: styleSpec.mutedInkColor,
                  marginTop: `${6 * paper.ratio}mm`,
                  letterSpacing: '0.06em',
                }}
              >
                © {config.signature}
              </div>
            )}
          </div>
        </section>
      </div>
    );
  }

  return (
    <MonthSheet
      month={pageIndex}
      config={config}
      photo={photos[pageIndex - 1]}
      isSelected={activeMonth === pageIndex - 1}
      sheetCssVars={sheetCssVars}
      onSelectMonth={() => onSelectMonth(pageIndex - 1)}
      onUpdatePhotoFocus={(fx, fy) => onUpdatePhotoFocus(pageIndex - 1, fx, fy)}
      onOpenCropModal={() => onOpenCropModal(pageIndex - 1)}
      onTriggerUpload={() => onTriggerUploadMonth(pageIndex - 1)}
    />
  );
}

interface MonthSheetProps {
  month: number; // 1..12
  config: CalendarConfig;
  photo: PhotoSlot;
  isSelected: boolean;
  sheetCssVars: React.CSSProperties;
  onSelectMonth: () => void;
  onUpdatePhotoFocus: (focusX: number, focusY: number) => void;
  onOpenCropModal: () => void;
  onTriggerUpload: () => void;
}

function MonthSheet({
  month,
  config,
  photo,
  isSelected,
  sheetCssVars,
  onSelectMonth,
  onUpdatePhotoFocus,
  onOpenCropModal,
  onTriggerUpload,
}: MonthSheetProps) {
  const paper = PAPER_SIZES[config.size];
  const styleSpec = CALENDAR_STYLES[config.style];
  const fontSpec = FONT_PAIRINGS[config.font];
  const bindingMm = config.includeBinding ? paper.binding : 0;

  const photoRef = useRef<HTMLDivElement>(null);
  const [dragging, setDragging] = useState(false);
  const dragStateRef = useRef<{
    pointerId: number;
    startX: number;
    startY: number;
    startFocusX: number;
    startFocusY: number;
    slackX: number;
    slackY: number;
    moved: boolean;
  } | null>(null);

  const slots = makeMonthSlots(month, config.weekStart);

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

  const blessingChars = Array.from(config.blessings[month - 1] ?? '');

  // Slightly reduce photo height if paper height is tight (e.g. A6 with binding)
  const contentHeightMm = paper.h - paper.margin * 2 - bindingMm;
  const fixedChromeMm =
    4 * paper.ratio + // year-line
    2 * paper.ratio + // photo margin
    5 * paper.ratio + // blessing
    10.5 * paper.ratio + // month heading
    9 * paper.ratio + // weekdays
    paper.row * 5 + // 5 rows
    9.5 * paper.ratio; // footer
  const adjustedPhotoMm = Math.max(
    paper.photo * 0.88,
    Math.min(paper.photo, contentHeightMm - fixedChromeMm)
  );

  const photoWidthPx = (paper.w - paper.margin * 2 - styleSpec.photoFramePaddingMm * 2) * MM_TO_PX;
  const photoHeightPx = (adjustedPhotoMm - styleSpec.photoFramePaddingMm * 2) * MM_TO_PX;

  const handlePointerDown = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.button !== 0) return;
    onSelectMonth();
    if (!photo.url || !photoRef.current) return;

    const rect = photoRef.current.getBoundingClientRect();
    const layout = computeCropLayout(photo, rect.width, rect.height);
    dragStateRef.current = {
      pointerId: e.pointerId,
      startX: e.clientX,
      startY: e.clientY,
      startFocusX: photo.focusX,
      startFocusY: photo.focusY,
      slackX: layout.slackX,
      slackY: layout.slackY,
      moved: false,
    };
    photoRef.current.setPointerCapture(e.pointerId);
    setDragging(true);
    e.preventDefault();
  };

  const handlePointerMove = (e: React.PointerEvent<HTMLDivElement>) => {
    const ds = dragStateRef.current;
    if (!ds || ds.pointerId !== e.pointerId) return;
    const dx = e.clientX - ds.startX;
    const dy = e.clientY - ds.startY;
    if (Math.abs(dx) > 2 || Math.abs(dy) > 2) ds.moved = true;

    const nextX =
      ds.slackX > 0.5
        ? Math.max(0, Math.min(100, ds.startFocusX - (dx / ds.slackX) * 100))
        : ds.startFocusX;
    const nextY =
      ds.slackY > 0.5
        ? Math.max(0, Math.min(100, ds.startFocusY - (dy / ds.slackY) * 100))
        : ds.startFocusY;

    onUpdatePhotoFocus(nextX, nextY);
  };

  const handlePointerUp = () => {
    dragStateRef.current = null;
    setDragging(false);
  };

  return (
    <div className="calendar-sheet-wrap" style={sheetCssVars}>
      <section
        aria-label={`2027 年 ${month} 月`}
        onClick={onSelectMonth}
        className="calendar-sheet flex flex-col"
        style={{
          outline:
            isSelected
              ? `2px solid ${config.accentColor}`
              : undefined,
          outlineOffset: isSelected ? '-2px' : undefined,
        }}
      >
        <div
          className="h-full flex flex-col"
          style={{
            border: styleSpec.doubleFrame ? `0.5pt solid ${styleSpec.borderColor}` : undefined,
            padding: styleSpec.doubleFrame ? `${2.2 * paper.ratio}mm` : undefined,
          }}
        >
          {/* Top Year & Zodiac Line */}
          <div
            className="text-center shrink-0 flex items-center justify-center"
            style={{
              height: `${4 * paper.ratio}mm`,
              fontFamily: fontSpec.enFamily,
              fontSize: `${paper.fonts.year}pt`,
              letterSpacing: '0.18em',
              color: styleSpec.mutedInkColor,
            }}
          >
            2027 · 丁未羊
          </div>

          {/* Photo Frame */}
          <div
            ref={photoRef}
            onPointerDown={handlePointerDown}
            onPointerMove={handlePointerMove}
            onPointerUp={handlePointerUp}
            onPointerCancel={handlePointerUp}
            className={`relative w-full shrink-0 overflow-hidden group ${
              photo.url ? (dragging ? 'cursor-grabbing' : 'cursor-grab') : 'cursor-pointer'
            }`}
            style={{
              height: `${adjustedPhotoMm}mm`,
              marginTop: `${1.5 * paper.ratio}mm`,
              borderRadius: `${styleSpec.photoRadiusMm}mm`,
              padding: styleSpec.photoFramePaddingMm > 0 ? `${styleSpec.photoFramePaddingMm}mm` : undefined,
              backgroundColor:
                styleSpec.photoFramePaddingMm > 0
                  ? '#FFFFFF'
                  : styleSpec.isDarkPaper
                    ? '#23232A'
                    : '#EEEEEC',
              border:
                styleSpec.photoFramePaddingMm > 0
                  ? `0.35pt solid ${styleSpec.borderColor}`
                  : undefined,
            }}
          >
            <div
              className="w-full h-full overflow-hidden relative"
              style={{
                borderRadius:
                  styleSpec.photoFramePaddingMm > 0 ? '0px' : `${styleSpec.photoRadiusMm}mm`,
              }}
            >
              <CroppedImage
                photo={photo}
                alt={`點擊上傳 ${month} 月圖片`}
                fallbackWidthPx={photoWidthPx}
                fallbackHeightPx={photoHeightPx}
              />
            </div>

            {/* Interactive Hover Toolbar (never printed) */}
            <div
              className="no-print absolute bottom-2 right-2 flex items-center gap-1.5 opacity-0 group-hover:opacity-100 transition-opacity duration-150"
              onPointerDown={(e) => e.stopPropagation()}
            >
              {photo.url && (
                <button
                  type="button"
                  onClick={(e) => {
                    e.stopPropagation();
                    onOpenCropModal();
                  }}
                  className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-950/80 backdrop-blur-md text-white text-[11px] font-medium border border-white/15 hover:bg-zinc-900 shadow-lg cursor-pointer"
                >
                  <Crop className="w-3 h-3" />
                  <span>裁切縮放</span>
                </button>
              )}
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onTriggerUpload();
                }}
                className="flex items-center gap-1 px-2.5 py-1.5 rounded-lg bg-zinc-950/80 backdrop-blur-md text-white text-[11px] font-medium border border-white/15 hover:bg-zinc-900 shadow-lg cursor-pointer"
              >
                <Upload className="w-3 h-3" />
                <span>更換</span>
              </button>
            </div>
          </div>

          {/* 4-character Monthly Blessing */}
          <div
            className="shrink-0 grid grid-cols-4 items-center text-center"
            style={{
              height: `${5 * paper.ratio}mm`,
              marginTop: `${1.5 * paper.ratio}mm`,
              fontSize: `${paper.fonts.bless}pt`,
              color: styleSpec.mutedInkColor,
              letterSpacing: config.style === 'washi' ? '0.18em' : '0.08em',
            }}
          >
            {config.showBlessing &&
              [0, 1, 2, 3].map((idx) => (
                <span key={idx}>{blessingChars[idx] ?? ''}</span>
              ))}
          </div>

          {/* Month Heading */}
          <div
            className="shrink-0 flex items-baseline justify-center gap-2 whitespace-nowrap"
            style={{
              height: `${9.5 * paper.ratio}mm`,
              marginTop: `${0.5 * paper.ratio}mm`,
            }}
          >
            <div
              className="flex items-baseline"
              style={{
                fontFamily: fontSpec.zhFamily,
                fontSize: `${paper.fonts.month}pt`,
                fontWeight: fontSpec.zhWeight,
                lineHeight: 1.15,
                color: styleSpec.inkColor,
              }}
            >
              <span>{MONTH_ZH[month - 1]}</span>
              <span
                style={{
                  fontSize: `${paper.fonts.english * 0.55}pt`,
                  fontWeight: 400,
                  color: styleSpec.mutedInkColor,
                  marginLeft: `${1.5 * paper.ratio}mm`,
                }}
              >
                / {MONTH_ZHI[month - 1]}
              </span>
            </div>
            <div
              style={{
                fontFamily: fontSpec.enFamily,
                fontSize: `${paper.fonts.english}pt`,
                fontWeight: config.style === 'minimal' ? 500 : 600,
                lineHeight: 1.2,
                color: styleSpec.inkColor,
              }}
            >
              · {MONTH_EN[month - 1]}
            </div>
          </div>

          {/* Weekdays Row */}
          <div
            className="grid grid-cols-7 shrink-0"
            style={{
              marginTop: `${1 * paper.ratio}mm`,
              height: `${8.5 * paper.ratio}mm`,
              borderBottom: styleSpec.gridCells ? `0.35pt solid ${styleSpec.borderColor}` : undefined,
            }}
          >
            {weekHeaders.map((w, idx) => (
              <div
                key={idx}
                className="flex flex-col items-center justify-center text-center"
                style={{ color: w.weekend ? config.accentColor : styleSpec.inkColor }}
              >
                <span
                  style={{
                    fontFamily: fontSpec.enFamily,
                    fontSize: `${paper.fonts.weekEn}pt`,
                    lineHeight: 1.25,
                    letterSpacing: styleSpec.uppercaseWeeks ? '0.08em' : undefined,
                  }}
                >
                  {w.en}
                </span>
                <span
                  style={{
                    fontFamily: fontSpec.zhFamily,
                    fontSize: `${paper.fonts.weekZh}pt`,
                    lineHeight: 1.25,
                  }}
                >
                  {w.zh}
                </span>
              </div>
            ))}
          </div>

          {/* 7x5 Date Grid */}
          <div
            className="grid grid-cols-7 shrink-0"
            style={{
              gridTemplateRows: `repeat(5, ${paper.row}mm)`,
            }}
          >
            {slots.map((entry, idx) => {
              const showTopRowBorder = styleSpec.rowDivider && idx >= 7;
              const cellBorderStyle = styleSpec.gridCells
                ? {
                    borderRight: idx % 7 !== 6 ? `0.25pt solid ${styleSpec.borderColor}` : undefined,
                    borderBottom: `0.25pt solid ${styleSpec.borderColor}`,
                  }
                : showTopRowBorder
                  ? {
                      borderTop: `0.3pt solid ${styleSpec.borderColor}`,
                    }
                  : undefined;

              if (!entry) {
                return (
                  <div
                    key={idx}
                    className="min-w-0"
                    style={{ height: `${paper.row}mm`, ...cellBorderStyle }}
                  />
                );
              }

              const isRed = entry.isWeekend || entry.isOffDay;
              const holidayText = config.size === 'A6' ? entry.holidayShort : entry.holidayFull;

              return (
                <div
                  key={idx}
                  className="min-w-0 flex flex-col items-center justify-start text-center pt-[0.6mm]"
                  style={{
                    height: `${paper.row}mm`,
                    ...cellBorderStyle,
                  }}
                >
                  <div
                    className="relative flex items-center justify-center whitespace-nowrap tabular-nums"
                    style={{
                      fontFamily: fontSpec.numFamily,
                      fontSize: `${paper.fonts.date}pt`,
                      fontWeight: fontSpec.numWeight,
                      lineHeight: 1,
                      height: `${6.1 * paper.ratio}mm`,
                      color: isRed ? config.accentColor : styleSpec.inkColor,
                      isolation: 'isolate',
                    }}
                  >
                    {styleSpec.holidayBubble && isRed && (
                      <span
                        aria-hidden="true"
                        style={{
                          position: 'absolute',
                          width: '1.35em',
                          height: '1.35em',
                          borderRadius: '9999px',
                          backgroundColor: config.accentColor,
                          opacity: 0.14,
                          zIndex: -1,
                        }}
                      />
                    )}
                    {entry.displayText}
                  </div>
                  {config.showLunar && (
                    <div
                      className="whitespace-nowrap truncate max-w-full"
                      style={{
                        fontFamily: fontSpec.zhFamily,
                        fontSize: `${paper.fonts.lunar}pt`,
                        lineHeight: 1.15,
                        color: styleSpec.mutedInkColor,
                      }}
                    >
                      {entry.lunarText}
                    </div>
                  )}
                  <div
                    className="whitespace-nowrap truncate max-w-full"
                    style={{
                      fontFamily: fontSpec.zhFamily,
                      fontSize: `${paper.fonts.label}pt`,
                      lineHeight: 1.15,
                      minHeight: '1.15em',
                      color: config.accentColor,
                      fontWeight: entry.isHolidayOfficial ? 700 : 400,
                    }}
                  >
                    {holidayText}
                  </div>
                </div>
              );
            })}
          </div>

          {/* Footer: Season & Credit */}
          <footer
            className="mt-auto text-center shrink-0 flex flex-col items-center justify-end"
            style={{ paddingTop: `${1 * paper.ratio}mm` }}
          >
            <div
              style={{
                height: `${4.5 * paper.ratio}mm`,
                lineHeight: `${4.5 * paper.ratio}mm`,
                fontFamily: fontSpec.zhFamily,
                fontSize: `${paper.fonts.season}pt`,
                color: styleSpec.inkColor,
              }}
            >
              {SEASON[month - 1]}
            </div>
            {config.signature && (
              <div
                className="whitespace-nowrap"
                style={{
                  height: `${3 * paper.ratio}mm`,
                  lineHeight: `${3 * paper.ratio}mm`,
                  fontFamily: fontSpec.enFamily,
                  fontSize: `${paper.fonts.credit}pt`,
                  color: styleSpec.mutedInkColor,
                }}
              >
                © {config.signature}
              </div>
            )}
          </footer>
        </div>
      </section>
    </div>
  );
}
