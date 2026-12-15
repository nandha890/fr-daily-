import { useEffect, useState } from 'react';

export type DateFormatStandard = 'IN' | 'US';

export const DATE_FORMAT_STORAGE_KEY = 'frdaily_date_format';
export const CLIENT_SETTINGS_STORAGE_KEY = 'frdaily_client_company_settings';
const DATE_FORMAT_EVENT = 'frdaily_date_format_changed';

const MONTH_MAP: Record<string, number> = {
  jan: 1,
  january: 1,
  feb: 2,
  february: 2,
  mar: 3,
  march: 3,
  apr: 4,
  april: 4,
  may: 5,
  jun: 6,
  june: 6,
  jul: 7,
  july: 7,
  aug: 8,
  august: 8,
  sep: 9,
  sept: 9,
  september: 9,
  oct: 10,
  october: 10,
  nov: 11,
  november: 11,
  dec: 12,
  december: 12,
};

export function normalizeDateFormat(val?: string | null): DateFormatStandard {
  if (val && val.toUpperCase().startsWith('US')) return 'US';
  return 'IN';
}

export function getActiveDateFormat(): DateFormatStandard {
  try {
    const direct = localStorage.getItem(DATE_FORMAT_STORAGE_KEY);
    if (direct === 'IN' || direct === 'US') {
      return direct;
    }
    const rawSettings = localStorage.getItem(CLIENT_SETTINGS_STORAGE_KEY);
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings);
      if (parsed?.dateFormat === 'IN' || parsed?.dateFormat === 'US') {
        return parsed.dateFormat;
      }
    }
  } catch {}
  return 'IN';
}

export function setActiveDateFormat(format: DateFormatStandard): void {
  const normalized = normalizeDateFormat(format);
  try {
    localStorage.setItem(DATE_FORMAT_STORAGE_KEY, normalized);
    const rawSettings = localStorage.getItem(CLIENT_SETTINGS_STORAGE_KEY);
    if (rawSettings) {
      const parsed = JSON.parse(rawSettings);
      localStorage.setItem(
        CLIENT_SETTINGS_STORAGE_KEY,
        JSON.stringify({ ...parsed, dateFormat: normalized })
      );
    }
  } catch {}
  if (typeof window !== 'undefined') {
    window.dispatchEvent(new CustomEvent(DATE_FORMAT_EVENT, { detail: normalized }));
  }
}

export function useDateFormat(): DateFormatStandard {
  const [format, setFormat] = useState<DateFormatStandard>(() => getActiveDateFormat());

  useEffect(() => {
    const handleCustom = (ev: Event) => {
      const detail = (ev as CustomEvent<DateFormatStandard>).detail;
      setFormat(detail ? normalizeDateFormat(detail) : getActiveDateFormat());
    };
    const handleStorage = (ev: StorageEvent) => {
      if (ev.key === DATE_FORMAT_STORAGE_KEY || ev.key === CLIENT_SETTINGS_STORAGE_KEY) {
        setFormat(getActiveDateFormat());
      }
    };
    window.addEventListener(DATE_FORMAT_EVENT, handleCustom);
    window.addEventListener('storage', handleStorage);
    return () => {
      window.removeEventListener(DATE_FORMAT_EVENT, handleCustom);
      window.removeEventListener('storage', handleStorage);
    };
  }, []);

  return format;
}

interface ParsedDateParts {
  day: number;
  month: number;
  year: number;
  hours?: number;
  minutes?: number;
  seconds?: number;
}

function parseDateParts(input: string | Date): ParsedDateParts | null {
  if (input instanceof Date) {
    if (Number.isNaN(input.getTime())) return null;
    return {
      day: input.getDate(),
      month: input.getMonth() + 1,
      year: input.getFullYear(),
      hours: input.getHours(),
      minutes: input.getMinutes(),
      seconds: input.getSeconds(),
    };
  }

  const raw = String(input).trim();
  if (!raw) return null;

  // 1. YYYY-MM-DD (avoid timezone shift)
  const isoDateOnly = raw.match(/^(\d{4})-(\d{1,2})-(\d{1,2})$/);
  if (isoDateOnly) {
    return {
      year: Number(isoDateOnly[1]),
      month: Number(isoDateOnly[2]),
      day: Number(isoDateOnly[3]),
    };
  }

  // 2. DD/MM/YYYY or DD-MM-YYYY (when explicitly stored as day-first >= 13 or canonical)
  const dmyMatch = raw.match(/^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/);
  if (dmyMatch) {
    const first = Number(dmyMatch[1]);
    const second = Number(dmyMatch[2]);
    const year = Number(dmyMatch[3]);
    if (second <= 12) {
      return { day: first, month: second, year };
    }
    if (first <= 12) {
      return { day: second, month: first, year };
    }
  }

  // 3. Named day month year: "10 Jan 2026" or "10 January 2026"
  const dMonY = raw.match(/^(\d{1,2})\s+([A-Za-z]+),?\s+(\d{4})$/);
  if (dMonY) {
    const m = MONTH_MAP[dMonY[2].toLowerCase()];
    if (m) {
      return { day: Number(dMonY[1]), month: m, year: Number(dMonY[3]) };
    }
  }

  // 4. Named month day year: "Nov 30, 2027" or "November 30, 2027"
  const monDY = raw.match(/^([A-Za-z]+)\s+(\d{1,2}),?\s+(\d{4})$/);
  if (monDY) {
    const m = MONTH_MAP[monDY[1].toLowerCase()];
    if (m) {
      return { day: Number(monDY[2]), month: m, year: Number(monDY[3]) };
    }
  }

  // 5. Full ISO timestamp or general parseable date string
  const parsed = new Date(raw);
  if (!Number.isNaN(parsed.getTime())) {
    return {
      day: parsed.getDate(),
      month: parsed.getMonth() + 1,
      year: parsed.getFullYear(),
      hours: parsed.getHours(),
      minutes: parsed.getMinutes(),
      seconds: parsed.getSeconds(),
    };
  }

  return null;
}

/**
 * Formats a date using the configured standard:
 * - 'IN' (Indian Standard): DD/MM/YYYY (e.g. 15/12/2026)
 * - 'US' (US Standard): MM/DD/YYYY (e.g. 12/15/2026)
 */
export function formatDisplayDate(
  input?: string | Date | null,
  formatOverride?: DateFormatStandard
): string {
  if (input === null || input === undefined || input === '') return '--';
  const parts = parseDateParts(input);
  if (!parts) return String(input);

  const fmt = formatOverride || getActiveDateFormat();
  const dd = String(parts.day).padStart(2, '0');
  const mm = String(parts.month).padStart(2, '0');
  const yyyy = String(parts.year);

  return fmt === 'US' ? `${mm}/${dd}/${yyyy}` : `${dd}/${mm}/${yyyy}`;
}

/**
 * Formats a date alongside its weekday name (e.g. "Tuesday, 15/12/2026" or "Tuesday, 12/15/2026").
 */
export function formatDateWithWeekday(
  input: string | Date = new Date(),
  formatOverride?: DateFormatStandard
): string {
  const parts = parseDateParts(input);
  if (!parts) return formatDisplayDate(input, formatOverride);
  const dt = new Date(parts.year, parts.month - 1, parts.day);
  const weekday = dt.toLocaleDateString('en-US', { weekday: 'long' });
  return `${weekday}, ${formatDisplayDate(input, formatOverride)}`;
}

/**
 * Formats a timestamp with date (IN: DD/MM/YYYY, US: MM/DD/YYYY) and 12-hour time.
 */
export function formatDisplayDateTime(
  input?: string | Date | null,
  formatOverride?: DateFormatStandard
): string {
  if (input === null || input === undefined || input === '') return '--';
  const parts = parseDateParts(input);
  if (!parts) return String(input);

  const datePart = formatDisplayDate(input, formatOverride);
  if (parts.hours === undefined || parts.minutes === undefined) {
    return datePart;
  }
  const dt = new Date(parts.year, parts.month - 1, parts.day, parts.hours, parts.minutes, parts.seconds || 0);
  const timePart = dt.toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' });
  return `${datePart}, ${timePart}`;
}
