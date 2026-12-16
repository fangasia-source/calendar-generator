import type {
  CalendarConfig,
  CalendarStyleSpec,
  DaySlot,
  FontId,
  FontPairingSpec,
  PaperSizeId,
  PaperSpec,
  PhotoSlot,
  StyleId,
  WeekStart,
} from '../types/calendar';

export const MONTH_START: Record<number, number> = {
  1: 5,
  2: 1,
  3: 1,
  4: 4,
  5: 6,
  6: 2,
  7: 4,
  8: 0,
  9: 3,
  10: 5,
  11: 1,
  12: 3,
};

export const MONTH_DAYS: Record<number, number> = {
  1: 31,
  2: 28,
  3: 31,
  4: 30,
  5: 31,
  6: 30,
  7: 31,
  8: 31,
  9: 30,
  10: 31,
  11: 30,
  12: 31,
};

export const MONTH_ZH = [
  '壹月',
  '貳月',
  '參月',
  '肆月',
  '伍月',
  '陸月',
  '柒月',
  '捌月',
  '玖月',
  '拾月',
  '拾壹月',
  '拾貳月',
] as const;

export const MONTH_ZHI = ['丑', '寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子'] as const;

export const MONTH_EN = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const;

export const SEASON = ['冬', '春', '春', '春', '夏', '夏', '夏', '秋', '秋', '秋', '冬', '冬'] as const;

export const DEFAULT_BLESSINGS: string[] = [
  '元旦迎新',
  '新春納福',
  '春暖花開',
  '清明踏青',
  '立夏安康',
  '端午平安',
  '盛夏晴好',
  '七夕佳期',
  '中秋團圓',
  '秋高氣爽',
  '秋收冬藏',
  '歲末安好',
];

export const LUNAR_2027: Record<number, string[]> = {
  1: '廿四 廿五 廿六 廿七 廿八 廿九 三十 臘月·初一 初二 初三 初四 初五 初六 初七 初八 初九 初十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十 廿一 廿二 廿三 廿四'.split(' '),
  2: '廿五 廿六 廿七 廿八 廿九 正月·初一 初二 初三 初四 初五 初六 初七 初八 初九 初十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十 廿一 廿二 廿三'.split(' '),
  3: '廿四 廿五 廿六 廿七 廿八 廿九 三十 二月·初一 初二 初三 初四 初五 初六 初七 初八 初九 初十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十 廿一 廿二 廿三 廿四'.split(' '),
  4: '廿五 廿六 廿七 廿八 廿九 三十 三月·初一 初二 初三 初四 初五 初六 初七 初八 初九 初十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十 廿一 廿二 廿三 廿四'.split(' '),
  5: '廿五 廿六 廿七 廿八 廿九 四月·初一 初二 初三 初四 初五 初六 初七 初八 初九 初十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十 廿一 廿二 廿三 廿四 廿五 廿六'.split(' '),
  6: '廿七 廿八 廿九 三十 五月·初一 初二 初三 初四 初五 初六 初七 初八 初九 初十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十 廿一 廿二 廿三 廿四 廿五 廿六'.split(' '),
  7: '廿七 廿八 廿九 六月·初一 初二 初三 初四 初五 初六 初七 初八 初九 初十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十 廿一 廿二 廿三 廿四 廿五 廿六 廿七 廿八'.split(' '),
  8: '廿九 七月·初一 初二 初三 初四 初五 初六 初七 初八 初九 初十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十 廿一 廿二 廿三 廿四 廿五 廿六 廿七 廿八 廿九 三十'.split(' '),
  9: '八月·初一 初二 初三 初四 初五 初六 初七 初八 初九 初十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十 廿一 廿二 廿三 廿四 廿五 廿六 廿七 廿八 廿九 九月·初一'.split(' '),
  10: '初二 初三 初四 初五 初六 初七 初八 初九 初十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十 廿一 廿二 廿三 廿四 廿五 廿六 廿七 廿八 廿九 十月·初一 初二 初三'.split(' '),
  11: '初四 初五 初六 初七 初八 初九 初十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十 廿一 廿二 廿三 廿四 廿五 廿六 廿七 廿八 廿九 三十 冬月·初一 初二 初三'.split(' '),
  12: '初四 初五 初六 初七 初八 初九 初十 十一 十二 十三 十四 十五 十六 十七 十八 十九 二十 廿一 廿二 廿三 廿四 廿五 廿六 廿七 廿八 廿九 三十 臘月·初一 初二 初三 初四'.split(' '),
};

export const OFF_DAYS = new Set<string>([
  '1-1',
  '2-4',
  '2-5',
  '2-8',
  '2-9',
  '2-10',
  '3-1',
  '4-5',
  '4-6',
  '4-30',
  '6-9',
  '9-15',
  '9-28',
  '10-11',
  '10-25',
  '12-24',
  '12-31',
]);

type HolidayEntry = readonly [number, number, string, string, boolean];

const HOLIDAY_LABELS: readonly HolidayEntry[] = [
  [1, 1, '元旦', '元旦', true],
  [1, 5, '小寒', '小寒', false],
  [1, 15, '臘八', '臘八', false],
  [1, 20, '大寒', '大寒', false],
  [1, 23, '尾牙', '尾牙', false],
  [2, 4, '立春·小年夜', '小年夜', true],
  [2, 5, '除夕', '除夕', true],
  [2, 6, '春節', '春節', true],
  [2, 8, '春節假期', '春節', true],
  [2, 9, '春節補假', '補假', true],
  [2, 10, '春節補假', '補假', true],
  [2, 14, '情人節', '情人節', false],
  [2, 19, '雨水', '雨水', false],
  [2, 20, '元宵節', '元宵', false],
  [2, 28, '和平紀念日', '228', true],
  [3, 1, '補假', '補假', true],
  [3, 6, '驚蟄', '驚蟄', false],
  [3, 8, '婦女節', '婦女節', false],
  [3, 21, '春分', '春分', false],
  [4, 4, '兒童節', '兒童節', true],
  [4, 5, '清明節', '清明', true],
  [4, 6, '兒童節補假', '補假', true],
  [4, 20, '穀雨', '穀雨', false],
  [4, 30, '勞動節補假', '補假', true],
  [5, 1, '勞動節', '勞動節', true],
  [5, 6, '立夏', '立夏', false],
  [5, 9, '母親節', '母親節', false],
  [5, 21, '小滿', '小滿', false],
  [6, 6, '芒種', '芒種', false],
  [6, 9, '端午節', '端午', true],
  [6, 21, '夏至', '夏至', false],
  [7, 7, '小暑', '小暑', false],
  [7, 23, '大暑', '大暑', false],
  [8, 8, '七夕·父親節', '父親節', false],
  [8, 16, '中元節', '中元', false],
  [8, 23, '處暑', '處暑', false],
  [9, 8, '白露', '白露', false],
  [9, 15, '中秋節', '中秋', true],
  [9, 23, '秋分', '秋分', false],
  [9, 28, '教師節', '教師節', true],
  [10, 8, '寒露·重陽節', '重陽', false],
  [10, 10, '國慶日', '國慶', true],
  [10, 11, '國慶補假', '補假', true],
  [10, 23, '霜降', '霜降', false],
  [10, 25, '光復節', '光復節', true],
  [11, 7, '立冬', '立冬', false],
  [11, 22, '小雪', '小雪', false],
  [12, 7, '大雪', '大雪', false],
  [12, 22, '冬至', '冬至', false],
  [12, 24, '行憲補假', '補假', true],
  [12, 25, '行憲·聖誕節', '行憲', true],
  [12, 31, '元旦補假', '補假', true],
];

const HOLIDAY_MAP = new Map<string, HolidayEntry>(
  HOLIDAY_LABELS.map((entry) => [`${entry[0]}-${entry[1]}`, entry])
);

export const PAPER_SIZES: Record<PaperSizeId, PaperSpec> = {
  A4: {
    id: 'A4',
    label: 'A4 直式',
    dimensionsText: '210 × 297 mm',
    w: 210,
    h: 297,
    margin: 12,
    binding: 8,
    photo: 112,
    row: 17,
    ratio: 1.42,
    minPx: 1400,
    fonts: {
      year: 8,
      bless: 9,
      month: 28,
      english: 26,
      weekEn: 11,
      weekZh: 8,
      date: 20,
      lunar: 7.5,
      label: 7,
      season: 11,
      credit: 6.5,
    },
  },
  A5: {
    id: 'A5',
    label: 'A5 直式',
    dimensionsText: '148 × 210 mm',
    w: 148,
    h: 210,
    margin: 9,
    binding: 6,
    photo: 79,
    row: 12,
    ratio: 1,
    minPx: 1000,
    fonts: {
      year: 6.5,
      bless: 7,
      month: 20,
      english: 18,
      weekEn: 8,
      weekZh: 6.5,
      date: 14,
      lunar: 6,
      label: 5.5,
      season: 8,
      credit: 5.5,
    },
  },
  A6: {
    id: 'A6',
    label: 'A6 直式',
    dimensionsText: '105 × 148 mm',
    w: 105,
    h: 148,
    margin: 6,
    binding: 5,
    photo: 56,
    row: 8.5,
    ratio: 0.71,
    minPx: 700,
    fonts: {
      year: 5,
      bless: 5.5,
      month: 14,
      english: 13,
      weekEn: 6,
      weekZh: 5,
      date: 10,
      lunar: 5,
      label: 5,
      season: 6,
      credit: 5,
    },
  },
};

export const FONT_PAIRINGS: Record<FontId, FontPairingSpec> = {
  'serif-classic': {
    id: 'serif-classic',
    name: '經典明朝',
    subtitle: 'Noto Serif TC · Cormorant',
    zhFamily: "'Noto Serif TC', serif",
    enFamily: "'Cormorant Garamond', serif",
    numFamily: "'Cormorant Garamond', serif",
    zhWeight: 700,
    numWeight: 600,
    sampleZh: '晴好',
    sampleEn: '27',
  },
  'sans-modern': {
    id: 'sans-modern',
    name: '現代極簡',
    subtitle: 'Noto Sans TC · Montserrat',
    zhFamily: "'Noto Sans TC', sans-serif",
    enFamily: "'Montserrat', sans-serif",
    numFamily: "'Montserrat', sans-serif",
    zhWeight: 500,
    numWeight: 300,
    sampleZh: '晴好',
    sampleEn: '27',
  },
  'wenkai-hand': {
    id: 'wenkai-hand',
    name: '溫潤文楷',
    subtitle: 'LXGW WenKai · Caveat',
    zhFamily: "'LXGW WenKai TC', serif",
    enFamily: "'Caveat', cursive",
    numFamily: "'LXGW WenKai TC', serif",
    zhWeight: 700,
    numWeight: 400,
    sampleZh: '晴好',
    sampleEn: '27',
  },
  'huninn-cute': {
    id: 'huninn-cute',
    name: '粉圓可愛',
    subtitle: 'Huninn · Quicksand',
    zhFamily: "'Huninn', sans-serif",
    enFamily: "'Quicksand', sans-serif",
    numFamily: "'Quicksand', sans-serif",
    zhWeight: 400,
    numWeight: 600,
    sampleZh: '晴好',
    sampleEn: '27',
  },
  'editorial-playfair': {
    id: 'editorial-playfair',
    name: '雜誌畫報',
    subtitle: 'Noto Serif TC · Playfair',
    zhFamily: "'Noto Serif TC', serif",
    enFamily: "'Playfair Display', serif",
    numFamily: "'Playfair Display', serif",
    zhWeight: 600,
    numWeight: 600,
    sampleZh: '晴好',
    sampleEn: '27',
  },
  'bauhaus-outfit': {
    id: 'bauhaus-outfit',
    name: '幾何建築',
    subtitle: 'Noto Sans TC · Outfit',
    zhFamily: "'Noto Sans TC', sans-serif",
    enFamily: "'Outfit', sans-serif",
    numFamily: "'Outfit', sans-serif",
    zhWeight: 700,
    numWeight: 500,
    sampleZh: '晴好',
    sampleEn: '27',
  },
};

export const CALENDAR_STYLES: Record<StyleId, CalendarStyleSpec> = {
  classic: {
    id: 'classic',
    name: '經典明朝',
    subtitle: '雅緻襯線 · 純白紙感',
    defaultFont: 'serif-classic',
    defaultColor: '#C8235A',
    paperBg: '#FFFFFF',
    inkColor: '#222423',
    mutedInkColor: '#666967',
    borderColor: '#D6D6D1',
    photoRadiusMm: 0,
    photoFramePaddingMm: 0,
    isDarkPaper: false,
    holidayBubble: false,
    rowDivider: false,
    doubleFrame: false,
    gridCells: false,
    uppercaseWeeks: false,
  },
  minimal: {
    id: 'minimal',
    name: '現代極簡',
    subtitle: '瑞士網格 · 橫線分隔',
    defaultFont: 'sans-modern',
    defaultColor: '#D2453B',
    paperBg: '#FFFFFF',
    inkColor: '#1E2022',
    mutedInkColor: '#727579',
    borderColor: '#E2E3E5',
    photoRadiusMm: 0,
    photoFramePaddingMm: 0,
    isDarkPaper: false,
    holidayBubble: false,
    rowDivider: true,
    doubleFrame: false,
    gridCells: false,
    uppercaseWeeks: true,
  },
  washi: {
    id: 'washi',
    name: '溫潤和紙',
    subtitle: '米白紙韻 · 溫柔手書',
    defaultFont: 'wenkai-hand',
    defaultColor: '#B5532F',
    paperBg: '#FBF8F2',
    inkColor: '#2E2824',
    mutedInkColor: '#776D66',
    borderColor: '#E4DCD1',
    photoRadiusMm: 1.5,
    photoFramePaddingMm: 0,
    isDarkPaper: false,
    holidayBubble: false,
    rowDivider: false,
    doubleFrame: false,
    gridCells: false,
    uppercaseWeeks: false,
  },
  rounded: {
    id: 'rounded',
    name: '圓潤日常',
    subtitle: '圓角相框 · 假日圓點',
    defaultFont: 'huninn-cute',
    defaultColor: '#E0457B',
    paperBg: '#FFFFFF',
    inkColor: '#2D2A32',
    mutedInkColor: '#7A7480',
    borderColor: '#EAE6EC',
    photoRadiusMm: 4,
    photoFramePaddingMm: 0,
    isDarkPaper: false,
    holidayBubble: true,
    rowDivider: false,
    doubleFrame: false,
    gridCells: false,
    uppercaseWeeks: false,
  },
  gallery: {
    id: 'gallery',
    name: '藝廊白框',
    subtitle: '博物館卡紙留白相框',
    defaultFont: 'editorial-playfair',
    defaultColor: '#1F4E5F',
    paperBg: '#F9F9F7',
    inkColor: '#1A1C1E',
    mutedInkColor: '#6C7075',
    borderColor: '#DCDCD7',
    photoRadiusMm: 0,
    photoFramePaddingMm: 2.5,
    isDarkPaper: false,
    holidayBubble: false,
    rowDivider: true,
    doubleFrame: false,
    gridCells: false,
    uppercaseWeeks: true,
  },
  retro: {
    id: 'retro',
    name: '昭和復古',
    subtitle: '暖杏紙色 · 雙線框格',
    defaultFont: 'serif-classic',
    defaultColor: '#8E352E',
    paperBg: '#F5EFE2',
    inkColor: '#2B231E',
    mutedInkColor: '#6E6157',
    borderColor: '#CBBFA9',
    photoRadiusMm: 0,
    photoFramePaddingMm: 0,
    isDarkPaper: false,
    holidayBubble: false,
    rowDivider: false,
    doubleFrame: true,
    gridCells: false,
    uppercaseWeeks: false,
  },
  nocturne: {
    id: 'nocturne',
    name: '墨夜典藏',
    subtitle: '深曜紙質 · 高對比攝影',
    defaultFont: 'editorial-playfair',
    defaultColor: '#E8A87C',
    paperBg: '#16161A',
    inkColor: '#F3F1EC',
    mutedInkColor: '#9E9CA4',
    borderColor: '#2D2D35',
    photoRadiusMm: 1,
    photoFramePaddingMm: 0,
    isDarkPaper: true,
    holidayBubble: false,
    rowDivider: true,
    doubleFrame: false,
    gridCells: false,
    uppercaseWeeks: true,
  },
  nordic: {
    id: 'nordic',
    name: '北歐格線',
    subtitle: '建築結構 · 完整格線',
    defaultFont: 'bauhaus-outfit',
    defaultColor: '#2A5C45',
    paperBg: '#FFFFFF',
    inkColor: '#181D1A',
    mutedInkColor: '#666E6A',
    borderColor: '#D4DBD7',
    photoRadiusMm: 1.5,
    photoFramePaddingMm: 0,
    isDarkPaper: false,
    holidayBubble: true,
    rowDivider: false,
    doubleFrame: false,
    gridCells: true,
    uppercaseWeeks: true,
  },
};

export const ACCENT_PRESETS: readonly { name: string; hex: string }[] = [
  { name: '胭脂紅', hex: '#C8235A' },
  { name: '朱紅', hex: '#D2453B' },
  { name: '柿陶橘', hex: '#B5532F' },
  { name: '墨松綠', hex: '#2A5C45' },
  { name: '海潮藍', hex: '#1F4E5F' },
  { name: '暖琥珀', hex: '#C9843B' },
];

export const SAMPLE_SEASON_IMAGES = {
  spring: '/src/assets/images/season_spring_blossom_1797000513754.jpg',
  summer: '/src/assets/images/season_summer_coast_1797000514239.jpg',
  autumn: '/src/assets/images/season_autumn_maple_1797000513108.jpg',
  winter: '/src/assets/images/season_winter_mist_1797000515189.jpg',
} as const;

export function createSamplePhotos(): PhotoSlot[] {
  const seasonalOrder = [
    SAMPLE_SEASON_IMAGES.winter, // Jan
    SAMPLE_SEASON_IMAGES.winter, // Feb
    SAMPLE_SEASON_IMAGES.spring, // Mar
    SAMPLE_SEASON_IMAGES.spring, // Apr
    SAMPLE_SEASON_IMAGES.spring, // May
    SAMPLE_SEASON_IMAGES.summer, // Jun
    SAMPLE_SEASON_IMAGES.summer, // Jul
    SAMPLE_SEASON_IMAGES.summer, // Aug
    SAMPLE_SEASON_IMAGES.autumn, // Sep
    SAMPLE_SEASON_IMAGES.autumn, // Oct
    SAMPLE_SEASON_IMAGES.autumn, // Nov
    SAMPLE_SEASON_IMAGES.winter, // Dec
  ];

  return seasonalOrder.map((url, idx) => ({
    url,
    w: 1600,
    h: 1200,
    zoom: 1,
    focusX: 50,
    focusY: 50,
    rotation: 0,
    isSample: true,
    fileName: `sample-${idx + 1}.jpg`,
  }));
}

export function createEmptyPhotos(): PhotoSlot[] {
  return Array.from({ length: 12 }, () => ({
    url: null,
    w: 0,
    h: 0,
    zoom: 1,
    focusX: 50,
    focusY: 50,
    rotation: 0,
    isSample: false,
  }));
}

export const DEFAULT_CONFIG: CalendarConfig = {
  size: 'A5',
  style: 'classic',
  font: 'serif-classic',
  accentColor: '#C8235A',
  colorCustomized: false,
  blessings: [...DEFAULT_BLESSINGS],
  signature: 'My 2027 Calendar',
  includeCover: true,
  coverTitle: '丁未羊年',
  includeBinding: true,
  weekStart: 'sunday',
  showLunar: true,
  showBlessing: true,
};

export function makeMonthSlots(month: number, weekStart: WeekStart): (DaySlot | null)[] {
  const slots: (DaySlot | null)[] = Array(35).fill(null);
  const sundayStart = MONTH_START[month];
  const start = weekStart === 'sunday' ? sundayStart : (sundayStart + 6) % 7;
  const count = MONTH_DAYS[month];
  const folds = start + count > 35;
  const lunarArr = LUNAR_2027[month];

  for (let d = 1; d <= count; d++) {
    const raw = start + d - 1;
    const index = raw >= 35 ? raw - 35 : raw;
    let displayText = String(d).padStart(2, '0');
    if (raw === 35) displayText = '-' + displayText;
    if (folds && raw === 34) displayText += '-';

    const realWeekday = (sundayStart + d - 1) % 7; // 0 = Sun, 6 = Sat
    const isSunday = realWeekday === 0;
    const isSaturday = realWeekday === 6;
    const isWeekend = isSunday || isSaturday;

    const key = `${month}-${d}`;
    const label = HOLIDAY_MAP.get(key);
    const isOffDay = OFF_DAYS.has(key);

    slots[index] = {
      day: d,
      displayText,
      isSunday,
      isSaturday,
      isWeekend,
      isOffDay,
      lunarText: lunarArr[d - 1] ?? '',
      holidayFull: label ? label[2] : '',
      holidayShort: label ? label[3] : '',
      isHolidayOfficial: label ? label[4] : false,
    };
  }

  return slots;
}
