import type { Lang } from '../i18n/lang';

/**
 * The in-game clock. Stored as minutes after the shift starts at 11:00 PM; the shift ends at
 * 4:00 AM (300 minutes later). It only moves at story beats, never in real time.
 */

export const SHIFT_START = 23 * 60;
export const SHIFT_LENGTH = 5 * 60;

/** "11:00 PM", "12:15 AM", "03:07 AM" in English; "23:00", "00:15", "03:07" in Indonesian. */
export function formatClock(minutesAfterStart: number, lang: Lang = 'en'): string {
  const total = (((SHIFT_START + Math.round(minutesAfterStart)) % 1440) + 1440) % 1440;
  const h24 = Math.floor(total / 60);
  const m = total % 60;
  if (lang === 'id') return `${String(h24).padStart(2, '0')}:${String(m).padStart(2, '0')}`;
  const h12 = h24 % 12 === 0 ? 12 : h24 % 12;
  const suffix = h24 >= 12 ? 'PM' : 'AM';
  return `${String(h12).padStart(2, '0')}:${String(m).padStart(2, '0')} ${suffix}`;
}

/** Minutes after the shift start for a time of night given on a 24 hour clock (3:07 is 247). */
export function clockAt(hour24: number, minute: number): number {
  const total = hour24 * 60 + minute;
  return total >= SHIFT_START ? total - SHIFT_START : total + (1440 - SHIFT_START);
}
