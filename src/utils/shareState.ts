import {
  CALENDAR_STYLES,
  DEFAULT_BLESSINGS,
  DEFAULT_CONFIG,
  FONT_PAIRINGS,
  MONTH_ALIAS_PRESETS,
  PAPER_SIZES,
} from '../data/calendar2027';
import type {
  CalendarConfig,
  CellAlign,
  CustomDateEvent,
  EventCategory,
  FontId,
  GridBorderStyle,
  HeaderAlign,
  MonthAliasPresetId,
  PaperSizeId,
  PhotoSlot,
  StyleId,
  WeekStart,
} from '../types/calendar';

const LOCAL_EVENTS_KEY = 'calendar2027_custom_events_v1';

export function loadStoredCustomEvents(): Record<string, CustomDateEvent> {
  try {
    const raw = window.localStorage.getItem(LOCAL_EVENTS_KEY);
    if (!raw) return {};
    const parsed = JSON.parse(raw) as Record<string, unknown>;
    return sanitizeCustomEvents(parsed);
  } catch {
    return {};
  }
}

export function saveStoredCustomEvents(events: Record<string, CustomDateEvent>): void {
  try {
    window.localStorage.setItem(LOCAL_EVENTS_KEY, JSON.stringify(events));
  } catch {
    // Ignore storage quota errors
  }
}

function sanitizeCustomEvents(raw: unknown): Record<string, CustomDateEvent> {
  if (!raw || typeof raw !== 'object') return {};
  const out: Record<string, CustomDateEvent> = {};
  for (const [key, val] of Object.entries(raw as Record<string, unknown>)) {
    if (!val || typeof val !== 'object') continue;
    const item = val as Record<string, unknown>;
    const month = typeof item.month === 'number' ? item.month : 0;
    const day = typeof item.day === 'number' ? item.day : 0;
    const title = typeof item.title === 'string' ? item.title.trim().slice(0, 12) : '';
    const category: EventCategory =
      item.category === 'holiday' || item.category === 'anniversary' || item.category === 'memo'
        ? item.category
        : 'memo';
    const color =
      typeof item.color === 'string' && /^#[0-9a-fA-F]{6}$/.test(item.color)
        ? item.color
        : '#E11D48';
    const highlightDayNumber = Boolean(item.highlightDayNumber);
    if (month >= 1 && month <= 12 && day >= 1 && day <= 31 && title.length > 0) {
      out[key] = { month, day, title, category, color, highlightDayNumber };
    }
  }
  return out;
}

export function encodeConfigToShareUrl(config: CalendarConfig): string {
  const payload = {
    s: config.size,
    st: config.style,
    f: config.font,
    c: config.accentColor,
    cc: config.colorCustomized ? 1 : 0,
    b: config.blessings,
    ap: config.monthAliasPreset,
    ma: config.monthAliases,
    sig: config.signature,
    cv: config.includeCover ? 1 : 0,
    ct: config.coverTitle,
    bd: config.includeBinding ? 1 : 0,
    ws: config.weekStart,
    ln: config.showLunar ? 1 : 0,
    sr: config.showSolarTerms ? 1 : 0,
    mp: config.showMoonPhase ? 1 : 0,
    bl: config.showBlessing ? 1 : 0,
    ha: config.headerAlign,
    ca: config.cellAlign,
    gb: config.gridBorderStyle,
    gg: config.gridGapMm,
    rh: config.rowHeightScale,
    sg: config.sectionGapScale,
    ev: config.customEvents,
  };

  const json = JSON.stringify(payload);
  const bytes = new TextEncoder().encode(json);
  let bin = '';
  for (let i = 0; i < bytes.length; i++) {
    bin += String.fromCharCode(bytes[i]);
  }
  const encoded = btoa(bin).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
  const url = new URL(window.location.href);
  url.searchParams.set('cfg', encoded);
  return url.toString();
}

export function decodeConfigFromUrl(): CalendarConfig | null {
  try {
    const params = new URLSearchParams(window.location.search);
    const raw = params.get('cfg');
    if (!raw) return null;

    let b64 = raw.replace(/-/g, '+').replace(/_/g, '/');
    while (b64.length % 4 !== 0) b64 += '=';
    const bin = atob(b64);
    const bytes = new Uint8Array(bin.length);
    for (let i = 0; i < bin.length; i++) {
      bytes[i] = bin.charCodeAt(i);
    }
    const parsed = JSON.parse(new TextDecoder().decode(bytes)) as Record<string, unknown>;

    const size: PaperSizeId =
      typeof parsed.s === 'string' && parsed.s in PAPER_SIZES
        ? (parsed.s as PaperSizeId)
        : DEFAULT_CONFIG.size;
    const style: StyleId =
      typeof parsed.st === 'string' && parsed.st in CALENDAR_STYLES
        ? (parsed.st as StyleId)
        : DEFAULT_CONFIG.style;
    const font: FontId =
      typeof parsed.f === 'string' && parsed.f in FONT_PAIRINGS
        ? (parsed.f as FontId)
        : DEFAULT_CONFIG.font;
    const accentColor =
      typeof parsed.c === 'string' && /^#[0-9a-fA-F]{6}$/.test(parsed.c)
        ? parsed.c
        : CALENDAR_STYLES[style].defaultColor;
    const blessings =
      Array.isArray(parsed.b) && parsed.b.length === 12
        ? parsed.b.map((item, idx) =>
            typeof item === 'string' ? Array.from(item).slice(0, 4).join('') : DEFAULT_BLESSINGS[idx]
          )
        : [...DEFAULT_BLESSINGS];

    const validPresetIds: readonly MonthAliasPresetId[] = [
      'floral',
      'zhi',
      'zhiShort',
      'lulu',
      'season',
      'poetic',
      'none',
      'custom',
    ];
    const monthAliasPreset: MonthAliasPresetId =
      typeof parsed.ap === 'string' && validPresetIds.includes(parsed.ap as MonthAliasPresetId)
        ? (parsed.ap as MonthAliasPresetId)
        : DEFAULT_CONFIG.monthAliasPreset;
    const fallbackAliases =
      monthAliasPreset !== 'custom'
        ? MONTH_ALIAS_PRESETS[monthAliasPreset].values
        : DEFAULT_CONFIG.monthAliases;
    const monthAliases =
      Array.isArray(parsed.ma) && parsed.ma.length === 12
        ? parsed.ma.map((item, idx) =>
            typeof item === 'string' ? Array.from(item).slice(0, 4).join('') : fallbackAliases[idx]
          )
        : [...fallbackAliases];

    const headerAlign: HeaderAlign =
      parsed.ha === 'left' || parsed.ha === 'split' || parsed.ha === 'center'
        ? parsed.ha
        : DEFAULT_CONFIG.headerAlign;
    const cellAlign: CellAlign =
      parsed.ca === 'left' || parsed.ca === 'center'
        ? parsed.ca
        : DEFAULT_CONFIG.cellAlign;
    const gridBorderStyle: GridBorderStyle =
      parsed.gb === 'none' || parsed.gb === 'rows' || parsed.gb === 'full' || parsed.gb === 'auto'
        ? parsed.gb
        : DEFAULT_CONFIG.gridBorderStyle;

    const gridGapMm =
      typeof parsed.gg === 'number' && parsed.gg >= 0 && parsed.gg <= 2.4
        ? parsed.gg
        : DEFAULT_CONFIG.gridGapMm;
    const rowHeightScale =
      typeof parsed.rh === 'number' && parsed.rh >= 0.85 && parsed.rh <= 1.15
        ? parsed.rh
        : DEFAULT_CONFIG.rowHeightScale;
    const sectionGapScale =
      typeof parsed.sg === 'number' && parsed.sg >= 0.7 && parsed.sg <= 1.4
        ? parsed.sg
        : DEFAULT_CONFIG.sectionGapScale;

    return {
      size,
      style,
      font,
      accentColor,
      colorCustomized: parsed.cc === 1,
      blessings,
      monthAliasPreset,
      monthAliases,
      signature: typeof parsed.sig === 'string' ? parsed.sig.slice(0, 40) : DEFAULT_CONFIG.signature,
      includeCover: parsed.cv !== 0,
      coverTitle: typeof parsed.ct === 'string' ? parsed.ct.slice(0, 20) : DEFAULT_CONFIG.coverTitle,
      includeBinding: parsed.bd !== 0,
      weekStart: parsed.ws === 'monday' ? ('monday' as WeekStart) : 'sunday',
      showLunar: parsed.ln !== 0,
      showSolarTerms: parsed.sr !== 0,
      showMoonPhase: parsed.mp === 1,
      showBlessing: parsed.bl !== 0,
      headerAlign,
      cellAlign,
      gridBorderStyle,
      gridGapMm,
      rowHeightScale,
      sectionGapScale,
      customEvents: sanitizeCustomEvents(parsed.ev),
    };
  } catch {
    return null;
  }
}

export async function processImageFile(file: File): Promise<PhotoSlot> {
  const source = URL.createObjectURL(file);
  const img = new Image();
  try {
    img.src = source;
    await img.decode();
    const w = img.naturalWidth;
    const h = img.naturalHeight;
    if (!w || !h) {
      throw new Error('無法讀取圖片尺寸');
    }

    const scale = Math.min(1, 2400 / Math.max(w, h));
    const canvas = document.createElement('canvas');
    canvas.width = Math.max(1, Math.round(w * scale));
    canvas.height = Math.max(1, Math.round(h * scale));
    const ctx = canvas.getContext('2d');
    if (!ctx) {
      throw new Error('瀏覽器不支援圖片處理');
    }

    ctx.fillStyle = '#ffffff';
    ctx.fillRect(0, 0, canvas.width, canvas.height);
    ctx.drawImage(img, 0, 0, canvas.width, canvas.height);

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (b) => {
          if (b) resolve(b);
          else reject(new Error('圖片壓縮失敗'));
        },
        'image/jpeg',
        0.92
      );
    });

    return {
      url: URL.createObjectURL(blob),
      w: canvas.width,
      h: canvas.height,
      zoom: 1,
      focusX: 50,
      focusY: 50,
      rotation: 0,
      isSample: false,
      fileName: file.name,
    };
  } finally {
    URL.revokeObjectURL(source);
    img.src = '';
  }
}
