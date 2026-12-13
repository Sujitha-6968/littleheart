import type { Translate } from './i18n';

export const MINUTE = 60_000;
export const HOUR = 60 * MINUTE;
export const DAY = 24 * HOUR;

const pad = (n: number): string => String(n).padStart(2, '0');

/** `YYYY-MM-DDTHH:mm` in *local* time – the format <input type="datetime-local"> uses. */
export function toLocalInput(date: Date = new Date()): string {
  return `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}T${pad(date.getHours())}:${pad(date.getMinutes())}`;
}

/** `YYYY-MM-DD` in local time. */
export function toDateInput(date: Date = new Date()): string {
  return toLocalInput(date).slice(0, 10);
}

/** Parses `YYYY-MM-DD` and `YYYY-MM-DDTHH:mm` consistently as local time. */
export function toMs(value: string): number {
  return new Date(value.length === 10 ? `${value}T00:00` : value).getTime();
}

export function startOfDay(ms: number): number {
  const d = new Date(ms);
  d.setHours(0, 0, 0, 0);
  return d.getTime();
}

/** DST-safe day arithmetic (adding 24 h is not always one calendar day). */
export function addDays(ms: number, days: number): number {
  const d = new Date(ms);
  d.setDate(d.getDate() + days);
  return d.getTime();
}

/** Timestamp of "HH:mm" on the day that starts at `dayStart`. */
export function atTime(dayStart: number, hhmm: string): number {
  const [h, m] = hhmm.split(':').map(Number);
  const d = new Date(dayStart);
  d.setHours(h || 0, m || 0, 0, 0);
  return d.getTime();
}

export function fmtTime(ms: number, locale?: string): string {
  return new Date(ms).toLocaleTimeString(locale, { hour: '2-digit', minute: '2-digit', hourCycle: 'h23' });
}

export function timeAgo(ms: number, now: number, t: Translate): string {
  const mins = Math.max(0, Math.floor((now - ms) / MINUTE));
  if (mins < 1) return t('just now');
  if (mins < 60) return t('{n} min ago', { n: mins });
  const hours = Math.floor(mins / 60);
  if (hours < 24) return t('{h} h {m} min ago', { h: hours, m: mins % 60 });
  return t('{n} d ago', { n: Math.floor(hours / 24) });
}

export function timeUntil(ms: number, now: number, t: Translate): string {
  const mins = Math.floor((ms - now) / MINUTE);
  if (mins < 1) return t('now');
  if (mins < 60) return t('in {n} min', { n: mins });
  const hours = Math.floor(mins / 60);
  if (hours < 24) return t('in {h} h {m} min', { h: hours, m: mins % 60 });
  return t('in {n} d', { n: Math.floor(hours / 24) });
}

/** Human age such as "9 days", "6 weeks" or "4 months". */
export function ageLabel(dob: string, at: number, t: Translate): string {
  const days = Math.floor((at - toMs(dob)) / DAY);
  if (Number.isNaN(days) || days < 0) return '';
  if (days < 14) return days === 1 ? t('1 day') : t('{n} days', { n: days });
  if (days < 84) return t('{n} weeks', { n: Math.floor(days / 7) });
  return t('{n} months', { n: Math.floor(days / 30.44) });
}
