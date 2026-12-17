import { CalendarPlus, Check, Trash2, X } from 'lucide-react';
import { useEffect, useState } from 'react';
import {
  EVENT_COLOR_PRESETS,
  LUNAR_2027,
  MONTH_DAYS,
} from '../data/calendar2027';
import type { CustomDateEvent, EventCategory } from '../types/calendar';

interface DateEventModalProps {
  isOpen: boolean;
  initialMonth: number; // 1..12
  initialDay: number; // 1..31
  existingEvents: Record<string, CustomDateEvent>;
  onClose: () => void;
  onSaveEvent: (event: CustomDateEvent) => void;
  onDeleteEvent: (month: number, day: number) => void;
}

const CATEGORY_OPTIONS: readonly { id: EventCategory; label: string }[] = [
  { id: 'holiday', label: '自訂節日' },
  { id: 'anniversary', label: '紀念日' },
  { id: 'memo', label: '備忘事項' },
];

const QUICK_TITLES: Record<EventCategory, readonly string[]> = {
  holiday: ['家庭日', '特休日', '校慶', '廟會'],
  anniversary: ['結婚紀念', '生日快樂', '週年紀念', '畢業紀念'],
  memo: ['旅行出發', '繳費日', '體檢預約', '聚餐'],
};

export function DateEventModal({
  isOpen,
  initialMonth,
  initialDay,
  existingEvents,
  onClose,
  onSaveEvent,
  onDeleteEvent,
}: DateEventModalProps) {
  const [month, setMonth] = useState(initialMonth);
  const [day, setDay] = useState(initialDay);
  const [title, setTitle] = useState('');
  const [category, setCategory] = useState<EventCategory>('anniversary');
  const [color, setColor] = useState('#E11D48');
  const [highlightDayNumber, setHighlightDayNumber] = useState(true);

  useEffect(() => {
    if (!isOpen) return;
    const m = Math.max(1, Math.min(12, initialMonth));
    const maxD = MONTH_DAYS[m];
    const d = Math.max(1, Math.min(maxD, initialDay));
    setMonth(m);
    setDay(d);

    const existing = existingEvents[`${m}-${d}`];
    if (existing) {
      setTitle(existing.title);
      setCategory(existing.category);
      setColor(existing.color);
      setHighlightDayNumber(existing.highlightDayNumber);
    } else {
      setTitle('');
      setCategory('anniversary');
      setColor('#E11D48');
      setHighlightDayNumber(true);
    }
  }, [isOpen, initialMonth, initialDay, existingEvents]);

  useEffect(() => {
    if (!isOpen) return;
    const onKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKeyDown);
    return () => window.removeEventListener('keydown', onKeyDown);
  }, [isOpen, onClose]);

  if (!isOpen) return null;

  const key = `${month}-${day}`;
  const hasExisting = Boolean(existingEvents[key]);
  const maxDays = MONTH_DAYS[month];
  const lunarStr = LUNAR_2027[month]?.[day - 1] ?? '';

  const handleMonthOrDayChange = (nextM: number, nextD: number) => {
    const safeD = Math.min(nextD, MONTH_DAYS[nextM]);
    setMonth(nextM);
    setDay(safeD);
    const existing = existingEvents[`${nextM}-${safeD}`];
    if (existing) {
      setTitle(existing.title);
      setCategory(existing.category);
      setColor(existing.color);
      setHighlightDayNumber(existing.highlightDayNumber);
    } else {
      setTitle('');
    }
  };

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    const cleaned = title.trim().slice(0, 12);
    if (!cleaned) return;
    onSaveEvent({
      month,
      day,
      title: cleaned,
      category,
      color,
      highlightDayNumber,
    });
    onClose();
  };

  return (
    <div
      className="no-print fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/75 backdrop-blur-sm p-0 sm:p-4"
      onClick={onClose}
      role="dialog"
      aria-modal="true"
      aria-label="編輯日期節日與備忘"
    >
      <form
        onSubmit={handleSubmit}
        onClick={(e) => e.stopPropagation()}
        className="w-full sm:max-w-md bg-[#141418]/95 backdrop-blur-xl border border-white/10 rounded-t-[24px] sm:rounded-[16px] shadow-2xl overflow-hidden flex flex-col max-h-[92vh]"
      >
        {/* Mobile Drag Handle */}
        <div className="sm:hidden flex justify-center pt-2.5 pb-1">
          <div className="w-10 h-1 rounded-full bg-white/20" />
        </div>

        {/* Header */}
        <div className="flex items-center justify-between px-4 py-3 border-b border-white/10">
          <div className="flex items-center gap-2 min-w-0">
            <CalendarPlus className="w-4 h-4 text-zinc-300 shrink-0" />
            <div className="min-w-0">
              <div className="text-sm font-semibold text-white truncate">
                2027 年 {month} 月 {day} 日
              </div>
              <div className="text-[11px] text-zinc-400">農曆 {lunarStr}</div>
            </div>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="min-h-[38px] min-w-[38px] flex items-center justify-center rounded-lg bg-white/5 hover:bg-white/10 text-zinc-300 cursor-pointer"
            aria-label="關閉視窗"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        {/* Body */}
        <div className="p-4 overflow-y-auto space-y-4 text-xs">
          {/* Date Selector */}
          <div className="grid grid-cols-2 gap-2.5">
            <label className="space-y-1">
              <span className="text-zinc-400 block">月份</span>
              <select
                value={month}
                onChange={(e) => handleMonthOrDayChange(Number(e.target.value), day)}
                className="w-full px-3 py-2 rounded-[10px] bg-white/[0.06] border border-white/[0.1] text-white focus:outline-none focus:border-white/40"
              >
                {Array.from({ length: 12 }, (_, idx) => idx + 1).map((m) => (
                  <option key={m} value={m} className="bg-zinc-900">
                    {m} 月
                  </option>
                ))}
              </select>
            </label>
            <label className="space-y-1">
              <span className="text-zinc-400 block">日期</span>
              <select
                value={day}
                onChange={(e) => handleMonthOrDayChange(month, Number(e.target.value))}
                className="w-full px-3 py-2 rounded-[10px] bg-white/[0.06] border border-white/[0.1] text-white focus:outline-none focus:border-white/40"
              >
                {Array.from({ length: maxDays }, (_, idx) => idx + 1).map((d) => (
                  <option key={d} value={d} className="bg-zinc-900">
                    {d} 日
                  </option>
                ))}
              </select>
            </label>
          </div>

          {/* Category */}
          <div className="space-y-1.5">
            <span className="text-zinc-400 block">標記類型</span>
            <div className="grid grid-cols-3 gap-1.5">
              {CATEGORY_OPTIONS.map((opt) => (
                <button
                  key={opt.id}
                  type="button"
                  onClick={() => setCategory(opt.id)}
                  className={`min-h-[38px] px-2.5 py-1.5 rounded-[10px] border font-medium transition-colors cursor-pointer ${
                    category === opt.id
                      ? 'bg-white text-zinc-950 border-white'
                      : 'bg-white/[0.04] text-zinc-300 border-white/[0.08] hover:bg-white/[0.08]'
                  }`}
                >
                  {opt.label}
                </button>
              ))}
            </div>
          </div>

          {/* Title Input + Quick Fill */}
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label htmlFor="event-title-input" className="text-zinc-400">
                顯示文字（最多 12 字，建議 2–6 字最佳）
              </label>
              <span className="text-[11px] text-zinc-500 tabular-nums">
                {Array.from(title).length}/12
              </span>
            </div>
            <input
              id="event-title-input"
              type="text"
              maxLength={12}
              autoFocus
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              placeholder="例如：結婚紀念、媽媽生日、日本旅遊"
              className="w-full px-3 py-2.5 rounded-[10px] bg-white/[0.06] border border-white/[0.12] text-sm text-white placeholder:text-zinc-500 focus:outline-none focus:border-white/40"
            />
            <div className="flex flex-wrap gap-1.5">
              {QUICK_TITLES[category].map((sample) => (
                <button
                  key={sample}
                  type="button"
                  onClick={() => setTitle(sample)}
                  className="px-2.5 py-1 rounded-md bg-white/[0.05] hover:bg-white/[0.12] border border-white/[0.08] text-[11px] text-zinc-300 cursor-pointer"
                >
                  {sample}
                </button>
              ))}
            </div>
          </div>

          {/* Custom Text Marker Color */}
          <div className="space-y-2 pt-1">
            <span className="text-zinc-400 block">文字與標記顏色</span>
            <div className="flex items-center justify-between gap-2 flex-wrap">
              <div className="flex items-center gap-2 flex-wrap">
                {EVENT_COLOR_PRESETS.map((preset) => (
                  <button
                    key={preset.hex}
                    type="button"
                    title={preset.name}
                    aria-label={preset.name}
                    onClick={() => setColor(preset.hex)}
                    className={`w-6 h-6 rounded-full border transition-transform cursor-pointer ${
                      color.toLowerCase() === preset.hex.toLowerCase()
                        ? 'border-white scale-110'
                        : 'border-white/20 hover:scale-105'
                    }`}
                    style={{ backgroundColor: preset.hex }}
                  />
                ))}
              </div>
              <label className="flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-white/[0.06] border border-white/10 text-zinc-200 cursor-pointer">
                <input
                  type="color"
                  value={color}
                  onChange={(e) => setColor(e.target.value)}
                  className="w-4 h-4 bg-transparent border-0 p-0 cursor-pointer"
                  aria-label="自訂標記顏色"
                />
                <span className="font-mono text-[11px]">{color.toUpperCase()}</span>
              </label>
            </div>

            <label className="flex items-center justify-between pt-1.5 cursor-pointer text-zinc-300">
              <span>日期數字同步使用此標記色</span>
              <input
                type="checkbox"
                checked={highlightDayNumber}
                onChange={(e) => setHighlightDayNumber(e.target.checked)}
                className="w-4 h-4 accent-white cursor-pointer"
              />
            </label>
          </div>

          {/* Live Mini Cell Preview */}
          <div className="p-3 rounded-[12px] bg-[#0A0A0C] border border-white/[0.08] flex items-center justify-between">
            <span className="text-zinc-400">格子預覽效果</span>
            <div className="w-16 py-1.5 px-2 rounded-lg bg-white text-center flex flex-col items-center">
              <span
                className="text-base font-semibold leading-none tabular-nums"
                style={{ color: highlightDayNumber ? color : '#222423' }}
              >
                {String(day).padStart(2, '0')}
              </span>
              <span className="text-[9px] text-zinc-500 mt-0.5">{lunarStr}</span>
              <span
                className="text-[9px] font-bold leading-tight mt-0.5 truncate max-w-full"
                style={{ color }}
              >
                {title.trim() || '自訂文字'}
              </span>
            </div>
          </div>
        </div>

        {/* Footer Actions */}
        <div className="p-4 border-t border-white/10 flex items-center justify-between gap-2 bg-[#141418]">
          {hasExisting ? (
            <button
              type="button"
              onClick={() => {
                onDeleteEvent(month, day);
                onClose();
              }}
              className="min-h-[42px] px-3.5 py-2 rounded-[10px] bg-red-500/15 hover:bg-red-500/25 border border-red-500/30 text-red-300 text-xs font-medium flex items-center gap-1.5 cursor-pointer"
            >
              <Trash2 className="w-3.5 h-3.5" />
              <span>刪除標記</span>
            </button>
          ) : (
            <div />
          )}

          <div className="flex items-center gap-2">
            <button
              type="button"
              onClick={onClose}
              className="min-h-[42px] px-3.5 py-2 rounded-[10px] bg-white/5 hover:bg-white/10 text-zinc-300 text-xs font-medium cursor-pointer"
            >
              取消
            </button>
            <button
              type="submit"
              disabled={!title.trim()}
              className="min-h-[42px] px-4 py-2 rounded-[10px] bg-white text-zinc-950 hover:bg-zinc-200 disabled:opacity-40 text-xs font-semibold flex items-center gap-1.5 cursor-pointer"
            >
              <Check className="w-3.5 h-3.5" />
              <span>儲存標記</span>
            </button>
          </div>
        </div>
      </form>
    </div>
  );
}
