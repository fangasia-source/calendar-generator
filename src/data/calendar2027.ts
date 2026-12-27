import type {
  CalendarConfig,
  CalendarStyleSpec,
  DaySlot,
  FontId,
  FontPairingSpec,
  MonthAliasPresetId,
  MoonPhaseKind,
  PaperSizeId,
  PaperSpec,
  PhotoSlot,
  StyleId,
  WeekStart,
} from '../types/calendar';
import {
  getDaysInMonth,
  getMonthFirstWeekday,
  getWeekdayUtc,
} from '../utils/calendarDate';

export const CALENDAR_YEAR = 2027;

export const MONTH_START: Record<number, number> = Object.fromEntries(
  Array.from({ length: 12 }, (_, idx) => {
    const m = idx + 1;
    return [m, getMonthFirstWeekday(CALENDAR_YEAR, m)];
  })
);

export const MONTH_DAYS: Record<number, number> = Object.fromEntries(
  Array.from({ length: 12 }, (_, idx) => {
    const m = idx + 1;
    return [m, getDaysInMonth(CALENDAR_YEAR, m)];
  })
);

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

export const MONTH_ZHI = ['寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑'] as const;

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

export const SEASON = ['春', '春', '春', '夏', '夏', '夏', '秋', '秋', '秋', '冬', '冬', '冬'] as const;

export const MONTH_ALIAS_PRESETS: Record<
  Exclude<MonthAliasPresetId, 'custom'>,
  { label: string; sample: string; values: readonly string[] }
> = {
  floral: {
    label: '常見花月雅稱',
    sample: '端月 · 杏月 · 桃月…',
    values: ['端月', '杏月', '桃月', '槐月', '蒲月', '荷月', '瓜月', '桂月', '菊月', '良月', '葭月', '臘月'],
  },
  zhi: {
    label: '十二地支（月建）',
    sample: '寅月 · 卯月 · 辰月…',
    values: ['寅月', '卯月', '辰月', '巳月', '午月', '未月', '申月', '酉月', '戌月', '亥月', '子月', '丑月'],
  },
  zhiShort: {
    label: '地支單字',
    sample: '寅 · 卯 · 辰…',
    values: ['寅', '卯', '辰', '巳', '午', '未', '申', '酉', '戌', '亥', '子', '丑'],
  },
  lulu: {
    label: '十二律呂',
    sample: '太簇 · 夾鍾 · 姑洗…',
    values: ['太簇', '夾鍾', '姑洗', '仲呂', '蕤賓', '林鍾', '夷則', '南呂', '無射', '應鍾', '黃鍾', '大呂'],
  },
  season: {
    label: '季節別稱（孟仲季）',
    sample: '孟春 · 仲春 · 季春…',
    values: ['孟春', '仲春', '季春', '孟夏', '仲夏', '季夏', '孟秋', '仲秋', '季秋', '孟冬', '仲冬', '季冬'],
  },
  poetic: {
    label: '物候節令精選',
    sample: '新正 · 花朝 · 清和…',
    values: ['新正', '花朝', '暮春', '清和', '端陽', '伏月', '巧月', '仲秋', '授衣', '小陽春', '冬月', '歲杪'],
  },
  none: {
    label: '不顯示副稱',
    sample: '僅顯示壹月 · January',
    values: ['', '', '', '', '', '', '', '', '', '', '', ''],
  },
};

export const MONTH_ALIAS_OPTIONS: readonly {
  monthLabel: string;
  floral: readonly string[];
  branchAndPitch: readonly string[];
  seasonal: readonly string[];
}[] = [
  {
    monthLabel: '正月（一月）',
    floral: ['端月', '元月', '陬月', '嘉月', '新正', '王正'],
    branchAndPitch: ['寅月', '寅', '太簇'],
    seasonal: ['孟春', '開歲', '初春'],
  },
  {
    monthLabel: '二月',
    floral: ['杏月', '花朝', '令月', '麗月', '如月', '仲陽'],
    branchAndPitch: ['卯月', '卯', '夾鍾'],
    seasonal: ['仲春', '芳春'],
  },
  {
    monthLabel: '三月',
    floral: ['桃月', '桐月', '寎月', '蠶月', '暮春', '上巳'],
    branchAndPitch: ['辰月', '辰', '姑洗'],
    seasonal: ['季春', '晚春'],
  },
  {
    monthLabel: '四月',
    floral: ['槐月', '梅月', '余月', '清和', '麥秋', '正陽'],
    branchAndPitch: ['巳月', '巳', '仲呂'],
    seasonal: ['孟夏', '初夏'],
  },
  {
    monthLabel: '五月',
    floral: ['蒲月', '榴月', '皋月', '端陽', '鬱蒸', '鳴蜩'],
    branchAndPitch: ['午月', '午', '蕤賓'],
    seasonal: ['仲夏', '中夏'],
  },
  {
    monthLabel: '六月',
    floral: ['荷月', '荔月', '且月', '伏月', '季暑', '精陽'],
    branchAndPitch: ['未月', '未', '林鍾'],
    seasonal: ['季夏', '晚夏'],
  },
  {
    monthLabel: '七月',
    floral: ['瓜月', '蘭月', '相月', '巧月', '新秋', '桐秋'],
    branchAndPitch: ['申月', '申', '夷則'],
    seasonal: ['孟秋', '初秋'],
  },
  {
    monthLabel: '八月',
    floral: ['桂月', '壯月', '仲商', '竹小春', '獲月'],
    branchAndPitch: ['酉月', '酉', '南呂'],
    seasonal: ['仲秋', '中秋'],
  },
  {
    monthLabel: '九月',
    floral: ['菊月', '玄月', '授衣', '朽月', '霜序', '剝月'],
    branchAndPitch: ['戌月', '戌', '無射'],
    seasonal: ['季秋', '暮秋', '晚秋'],
  },
  {
    monthLabel: '十月',
    floral: ['良月', '陽月', '吉月', '小陽春', '坤月', '開冬'],
    branchAndPitch: ['亥月', '亥', '應鍾'],
    seasonal: ['孟冬', '初冬'],
  },
  {
    monthLabel: '十一月',
    floral: ['葭月', '辜月', '暢月', '冬月', '復月', '一陽'],
    branchAndPitch: ['子月', '子', '黃鍾'],
    seasonal: ['仲冬', '中冬'],
  },
  {
    monthLabel: '十二月',
    floral: ['臘月', '涂月', '嘉平', '冰月', '臨月', '除月'],
    branchAndPitch: ['丑月', '丑', '大呂'],
    seasonal: ['季冬', '暮冬', '歲杪'],
  },
];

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

const SOLAR_TERM_KEYS = new Set<string>([
  '1-5',
  '1-20',
  '2-4',
  '2-19',
  '3-6',
  '3-21',
  '4-5',
  '4-20',
  '5-6',
  '5-21',
  '6-6',
  '6-21',
  '7-7',
  '7-23',
  '8-23',
  '9-8',
  '9-23',
  '10-8',
  '10-23',
  '11-7',
  '11-22',
  '12-7',
  '12-22',
]);

export const EVENT_COLOR_PRESETS: readonly { name: string; hex: string }[] = [
  { name: '玫瑰紅', hex: '#E11D48' },
  { name: '珊瑚橘', hex: '#EA580C' },
  { name: '暖琥珀', hex: '#D97706' },
  { name: '翡翠綠', hex: '#059669' },
  { name: '湖水青', hex: '#0D9488' },
  { name: '靛藍', hex: '#2563EB' },
  { name: '紫羅蘭', hex: '#7C3AED' },
  { name: '墨灰', hex: '#3F3F46' },
];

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
  MOBILE: {
    id: 'MOBILE',
    label: '手機桌面',
    dimensionsText: '1296 × 2808 px',
    w: 72,
    h: 156,
    margin: 5.5,
    binding: 28,
    photo: 46,
    row: 7.2,
    ratio: 0.62,
    minPx: 1000,
    fonts: {
      year: 4.5,
      bless: 5,
      month: 11.5,
      english: 10.5,
      weekEn: 5,
      weekZh: 4.5,
      date: 8.2,
      lunar: 4,
      label: 4,
      season: 5,
      credit: 4.5,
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

export interface SamplePhotoSpec {
  url: string;
  w: number;
  h: number;
  focusX: number;
  focusY: number;
  fileName: string;
}

export const DEFAULT_SAMPLE_PHOTOS: readonly SamplePhotoSpec[] = [
  {
    // 1月：木地板打哈欠萌照
    url: '/assets/aistudio/20338E59-451E-490F-AFD6-950ED637C82B_ccd91270.jpg',
    w: 1217,
    h: 2153,
    focusX: 50,
    focusY: 40,
    fileName: 'sample-01.jpg',
  },
  {
    // 2月：喜氣紅背景側顏
    url: '/assets/aistudio/77F85A0B-41D4-41A3-95F9-FAB16EF63008_129d6454.jpg',
    w: 3024,
    h: 4032,
    focusX: 50,
    focusY: 38,
    fileName: 'sample-02.jpg',
  },
  {
    // 3月：粉紅杜鵑花畔燦笑
    url: '/assets/aistudio/F0219A05-AC18-4025-82B1-20EE6621440D_bd752ca7.jpg',
    w: 3024,
    h: 4032,
    focusX: 50,
    focusY: 28,
    fileName: 'sample-03.jpg',
  },
  {
    // 4月：綠草花叢愜意時光
    url: '/assets/aistudio/3669F082-0C95-4DA8-8C13-317366A6FFC2_f8f13705.jpg',
    w: 2744,
    h: 3662,
    focusX: 50,
    focusY: 30,
    fileName: 'sample-04.jpg',
  },
  {
    // 5月：晴空步道吐舌探險
    url: '/assets/aistudio/5E769D39-75F0-40BB-9341-884A9D506ADB_1b647b4c.jpg',
    w: 2744,
    h: 3662,
    focusX: 50,
    focusY: 26,
    fileName: 'sample-05.jpg',
  },
  {
    // 6月：竹棚光影燦笑
    url: '/assets/aistudio/280BEBF4-DA58-4AE8-ABBA-C4B818DEE6A9_82fc0ef1.jpg',
    w: 3024,
    h: 4032,
    focusX: 50,
    focusY: 30,
    fileName: 'sample-06.jpg',
  },
  {
    // 7月：彩虹階梯晴朗散步
    url: '/assets/aistudio/65670F98-B4F2-44A1-B2E9-BE8DC0859ACF_5e3ec551.jpg',
    w: 2448,
    h: 3264,
    focusX: 50,
    focusY: 25,
    fileName: 'sample-07.jpg',
  },
  {
    // 8月：粉紅愛心拱門甜蜜笑容
    url: '/assets/aistudio/D52303FA-3F6B-4C11-83F2-9B1F080464B6_f9707ba1.jpg',
    w: 2448,
    h: 2448,
    focusX: 50,
    focusY: 70,
    fileName: 'sample-08.jpg',
  },
  {
    // 9月：木地板溫暖微笑肖像
    url: '/assets/aistudio/F44D0A00-9FCF-4696-AA74-F194B7E0031B_e4605639.jpg',
    w: 2767,
    h: 3900,
    focusX: 50,
    focusY: 35,
    fileName: 'sample-09.jpg',
  },
  {
    // 10月：暖橘沙發秋日日常
    url: '/assets/aistudio/2BF02503-0F96-4932-B32B-3C5F4A83435B_8b0d82c3.jpg',
    w: 3264,
    h: 2448,
    focusX: 50,
    focusY: 48,
    fileName: 'sample-10.jpg',
  },
  {
    // 11月：金黃萬壽菊花海微笑
    url: '/assets/aistudio/439DDD07-F423-47C9-8705-BA799442C6E8_82183de9.jpg',
    w: 2448,
    h: 3264,
    focusX: 50,
    focusY: 38,
    fileName: 'sample-11.jpg',
  },
  {
    // 12月：紅沙發歲末歡笑
    url: '/assets/aistudio/DBA91797-0EF7-4FF5-939C-3092DE6672B3_c1d66390.jpg',
    w: 3264,
    h: 2448,
    focusX: 50,
    focusY: 48,
    fileName: 'sample-12.jpg',
  },
];

export function createSamplePhotos(): PhotoSlot[] {
  return DEFAULT_SAMPLE_PHOTOS.map((item) => ({
    url: item.url,
    w: item.w,
    h: item.h,
    zoom: 1,
    focusX: item.focusX,
    focusY: item.focusY,
    rotation: 0,
    isSample: true,
    fileName: item.fileName,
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
  orientation: 'portrait',
  style: 'classic',
  font: 'serif-classic',
  accentColor: '#C8235A',
  colorCustomized: false,
  blessings: [...DEFAULT_BLESSINGS],
  monthAliasPreset: 'floral',
  monthAliases: [...MONTH_ALIAS_PRESETS.floral.values],
  signature: 'My 2027 Calendar',
  includeCover: true,
  coverTitle: '丁未羊年',
  includeBinding: true,
  weekStart: 'sunday',
  showLunar: true,
  showSolarTerms: true,
  showMoonPhase: false,
  showBlessing: true,
  headerAlign: 'center',
  cellAlign: 'center',
  gridBorderStyle: 'auto',
  gridGapMm: 0,
  rowHeightScale: 1,
  sectionGapScale: 1,
  customEvents: {},
};

function getMoonPhaseFromLunar(lunarText: string): MoonPhaseKind | null {
  if (lunarText.endsWith('初一')) return 'new';
  if (lunarText === '初八') return 'first-quarter';
  if (lunarText === '十五') return 'full';
  if (lunarText === '廿三') return 'last-quarter';
  return null;
}

export function makeMonthSlots(
  month: number,
  weekStart: WeekStart,
  year: number = CALENDAR_YEAR
): (DaySlot | null)[] {
  const safeMonth = Math.max(1, Math.min(12, Math.trunc(month)));
  const slots: (DaySlot | null)[] = Array(35).fill(null);
  const sundayStart = getMonthFirstWeekday(year, safeMonth);
  const start = weekStart === 'sunday' ? sundayStart : (sundayStart + 6) % 7;
  const count = getDaysInMonth(year, safeMonth);
  const folds = start + count > 35;
  const lunarArr = year === CALENDAR_YEAR ? (LUNAR_2027[safeMonth] ?? []) : [];

  for (let d = 1; d <= count; d++) {
    const raw = start + d - 1;
    const index = raw >= 35 ? raw - 35 : raw;
    let displayText = String(d).padStart(2, '0');
    if (raw >= 35) displayText = '-' + displayText;
    if (folds && raw === 34) displayText += '-';

    const realWeekday = getWeekdayUtc(year, safeMonth, d); // 0 = Sun, 6 = Sat
    const isSunday = realWeekday === 0;
    const isSaturday = realWeekday === 6;
    const isWeekend = isSunday || isSaturday;

    const key = `${safeMonth}-${d}`;
    const label = year === CALENDAR_YEAR ? HOLIDAY_MAP.get(key) : undefined;
    const isOffDay = year === CALENDAR_YEAR ? OFF_DAYS.has(key) : false;
    const lunarText = lunarArr[d - 1] ?? '';

    slots[index] = {
      day: d,
      displayText,
      isSunday,
      isSaturday,
      isWeekend,
      isOffDay,
      lunarText,
      holidayFull: label ? label[2] : '',
      holidayShort: label ? label[3] : '',
      isHolidayOfficial: label ? label[4] : false,
      isSolarTerm: year === CALENDAR_YEAR ? SOLAR_TERM_KEYS.has(key) : false,
      moonPhase: lunarText ? getMoonPhaseFromLunar(lunarText) : null,
    };
  }

  return slots;
}
