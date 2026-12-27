export type PaperSizeId = 'A4' | 'A5' | 'A6' | 'MOBILE';
export type Orientation = 'portrait' | 'landscape';

export type StyleId =
  | 'classic'
  | 'minimal'
  | 'washi'
  | 'rounded'
  | 'gallery'
  | 'retro'
  | 'nocturne'
  | 'nordic';

export type FontId =
  | 'serif-classic'
  | 'sans-modern'
  | 'wenkai-hand'
  | 'huninn-cute'
  | 'editorial-playfair'
  | 'bauhaus-outfit';

export type WeekStart = 'sunday' | 'monday';

export type RotationDeg = 0 | 90 | 180 | 270;

export interface PhotoSlot {
  url: string | null;
  w: number;
  h: number;
  zoom: number;
  focusX: number;
  focusY: number;
  rotation: RotationDeg;
  isSample: boolean;
  fileName?: string;
}

export interface PaperSpec {
  id: PaperSizeId;
  label: string;
  dimensionsText: string;
  w: number;
  h: number;
  margin: number;
  binding: number;
  photo: number;
  row: number;
  ratio: number;
  minPx: number;
  fonts: {
    year: number;
    bless: number;
    month: number;
    english: number;
    weekEn: number;
    weekZh: number;
    date: number;
    lunar: number;
    label: number;
    season: number;
    credit: number;
  };
}

export interface CalendarStyleSpec {
  id: StyleId;
  name: string;
  subtitle: string;
  defaultFont: FontId;
  defaultColor: string;
  paperBg: string;
  inkColor: string;
  mutedInkColor: string;
  borderColor: string;
  photoRadiusMm: number;
  photoFramePaddingMm: number;
  isDarkPaper: boolean;
  holidayBubble: boolean;
  rowDivider: boolean;
  doubleFrame: boolean;
  gridCells: boolean;
  uppercaseWeeks: boolean;
}

export interface FontPairingSpec {
  id: FontId;
  name: string;
  subtitle: string;
  zhFamily: string;
  enFamily: string;
  numFamily: string;
  zhWeight: number;
  numWeight: number;
  sampleZh: string;
  sampleEn: string;
}

export type MoonPhaseKind = 'new' | 'first-quarter' | 'full' | 'last-quarter';

export type EventCategory = 'holiday' | 'anniversary' | 'memo';

export interface CustomDateEvent {
  month: number;
  day: number;
  title: string;
  category: EventCategory;
  color: string;
  highlightDayNumber: boolean;
}

export interface DaySlot {
  day: number;
  displayText: string;
  isSunday: boolean;
  isSaturday: boolean;
  isWeekend: boolean;
  isOffDay: boolean;
  lunarText: string;
  holidayFull: string;
  holidayShort: string;
  isHolidayOfficial: boolean;
  isSolarTerm: boolean;
  moonPhase: MoonPhaseKind | null;
}

export type HeaderAlign = 'center' | 'left' | 'split';
export type CellAlign = 'center' | 'left';
export type GridBorderStyle = 'auto' | 'none' | 'rows' | 'full';
export type MonthAliasPresetId =
  | 'floral'
  | 'zhi'
  | 'zhiShort'
  | 'lulu'
  | 'season'
  | 'poetic'
  | 'none'
  | 'custom';

export interface CalendarConfig {
  size: PaperSizeId;
  orientation: Orientation;
  style: StyleId;
  font: FontId;
  accentColor: string;
  colorCustomized: boolean;
  blessings: string[];
  monthAliasPreset: MonthAliasPresetId;
  monthAliases: string[];
  signature: string;
  includeCover: boolean;
  coverTitle: string;
  includeBinding: boolean;
  weekStart: WeekStart;
  showLunar: boolean;
  showSolarTerms: boolean;
  showMoonPhase: boolean;
  showBlessing: boolean;
  headerAlign: HeaderAlign;
  cellAlign: CellAlign;
  gridBorderStyle: GridBorderStyle;
  gridGapMm: number;
  rowHeightScale: number;
  sectionGapScale: number;
  customEvents: Record<string, CustomDateEvent>;
}

export type WizardStep = 1 | 2 | 3 | 4;
export type ViewMode = 'grid' | 'single';
