import { CALENDAR_STYLES, DEFAULT_BLESSINGS, DEFAULT_CONFIG, FONT_PAIRINGS, PAPER_SIZES } from '../data/calendar2027';
import type { CalendarConfig, FontId, PaperSizeId, PhotoSlot, StyleId, WeekStart } from '../types/calendar';

export function encodeConfigToShareUrl(config: CalendarConfig): string {
  const payload = {
    s: config.size,
    st: config.style,
    f: config.font,
    c: config.accentColor,
    cc: config.colorCustomized ? 1 : 0,
    b: config.blessings,
    sig: config.signature,
    cv: config.includeCover ? 1 : 0,
    ct: config.coverTitle,
    bd: config.includeBinding ? 1 : 0,
    ws: config.weekStart,
    ln: config.showLunar ? 1 : 0,
    bl: config.showBlessing ? 1 : 0,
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
      typeof parsed.s === 'string' && parsed.s in PAPER_SIZES ? (parsed.s as PaperSizeId) : DEFAULT_CONFIG.size;
    const style: StyleId =
      typeof parsed.st === 'string' && parsed.st in CALENDAR_STYLES
        ? (parsed.st as StyleId)
        : DEFAULT_CONFIG.style;
    const font: FontId =
      typeof parsed.f === 'string' && parsed.f in FONT_PAIRINGS ? (parsed.f as FontId) : DEFAULT_CONFIG.font;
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

    return {
      size,
      style,
      font,
      accentColor,
      colorCustomized: parsed.cc === 1,
      blessings,
      signature: typeof parsed.sig === 'string' ? parsed.sig.slice(0, 40) : DEFAULT_CONFIG.signature,
      includeCover: parsed.cv !== 0,
      coverTitle: typeof parsed.ct === 'string' ? parsed.ct.slice(0, 20) : DEFAULT_CONFIG.coverTitle,
      includeBinding: parsed.bd !== 0,
      weekStart: parsed.ws === 'monday' ? ('monday' as WeekStart) : 'sunday',
      showLunar: parsed.ln !== 0,
      showBlessing: parsed.bl !== 0,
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
