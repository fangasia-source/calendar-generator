import type { DaySlot, WeekStart } from '../types/calendar';

export interface WeekHeaderSpec {
  en: string;
  zh: string;
  weekend: boolean;
}

/**
 * Pure Gregorian leap year check (no local Date/DST involvement).
 */
export function isLeapYear(year: number): boolean {
  if (!Number.isInteger(year)) return false;
  return (year % 4 === 0 && year % 100 !== 0) || year % 400 === 0;
}

/**
 * Returns exact number of days in a month (1..12) for any Gregorian year,
 * immune to local timezone and Daylight Saving Time shifts.
 */
export function getDaysInMonth(year: number, month: number): number {
  if (!Number.isInteger(month) || month < 1 || month > 12) {
    throw new RangeError(`Invalid month: ${month}. Expected 1..12.`);
  }
  if (month === 2) {
    return isLeapYear(year) ? 29 : 28;
  }
  if (month === 4 || month === 6 || month === 9 || month === 11) {
    return 30;
  }
  return 31;
}

/**
 * Returns weekday index (0 = Sunday .. 6 = Saturday) using UTC midnight,
 * preventing any local timezone offset or DST transition errors.
 */
export function getWeekdayUtc(year: number, month: number, day: number): number {
  const days = getDaysInMonth(year, month);
  if (!Number.isInteger(day) || day < 1 || day > days) {
    throw new RangeError(`Invalid day ${day} for ${year}-${month} (max ${days}).`);
  }
  return new Date(Date.UTC(year, month - 1, day)).getUTCDay();
}

/**
 * Returns the weekday index (0 = Sunday .. 6 = Saturday) of the 1st of the given month.
 */
export function getMonthFirstWeekday(year: number, month: number): number {
  return getWeekdayUtc(year, month, 1);
}

/**
 * Returns formatted 7-column weekday headers respecting weekStart and uppercase style.
 * Shared across DOM renderer (CalendarSheet) and Canvas PNG exporter (canvasExport).
 */
export function getWeekHeaders(
  weekStart: WeekStart,
  uppercaseWeeks: boolean
): readonly WeekHeaderSpec[] {
  if (weekStart === 'sunday') {
    return [
      { en: uppercaseWeeks ? 'SUN' : 'Sun.', zh: '日', weekend: true },
      { en: uppercaseWeeks ? 'MON' : 'Mon.', zh: '一', weekend: false },
      { en: uppercaseWeeks ? 'TUE' : 'Tues.', zh: '二', weekend: false },
      { en: uppercaseWeeks ? 'WED' : 'Wed.', zh: '三', weekend: false },
      { en: uppercaseWeeks ? 'THU' : 'Thur.', zh: '四', weekend: false },
      { en: uppercaseWeeks ? 'FRI' : 'Fri.', zh: '五', weekend: false },
      { en: uppercaseWeeks ? 'SAT' : 'Sat.', zh: '六', weekend: true },
    ];
  }

  return [
    { en: uppercaseWeeks ? 'MON' : 'Mon.', zh: '一', weekend: false },
    { en: uppercaseWeeks ? 'TUE' : 'Tues.', zh: '二', weekend: false },
    { en: uppercaseWeeks ? 'WED' : 'Wed.', zh: '三', weekend: false },
    { en: uppercaseWeeks ? 'THU' : 'Thur.', zh: '四', weekend: false },
    { en: uppercaseWeeks ? 'FRI' : 'Fri.', zh: '五', weekend: false },
    { en: uppercaseWeeks ? 'SAT' : 'Sat.', zh: '六', weekend: true },
    { en: uppercaseWeeks ? 'SUN' : 'Sun.', zh: '日', weekend: true },
  ];
}

/**
 * Resolves built-in holiday / solar-term label consistently for both DOM preview and PNG export.
 */
export function resolveBuiltInDayLabel(
  month: number,
  entry: DaySlot,
  compactLabel: boolean,
  showSolarTerms: boolean
): string {
  let label = compactLabel ? entry.holidayShort : entry.holidayFull;
  if (entry.isSolarTerm && !showSolarTerms) {
    if (!entry.isHolidayOfficial) {
      return '';
    }
    // 2027-02-04 combines 立春 (solar term) and 小年夜 (official off-day)
    if (month === 2 && entry.day === 4) {
      label = '小年夜';
    }
  }
  return label;
}
