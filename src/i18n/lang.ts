/**
 * The languages the game speaks. English is the source; every other language has the same keys
 * (src/i18n/en.ts and the tables next to it). Pure: no DOM, no storage.
 */

export type Lang = 'en' | 'id';

export const LANGS: readonly Lang[] = ['en', 'id'];

/** Each language named in itself, for the language picker. */
export const LANG_NAMES: Record<Lang, string> = { en: 'English', id: 'Bahasa Indonesia' };

/** Short codes for the quick picker on the title screen. */
export const LANG_SHORT: Record<Lang, string> = { en: 'EN', id: 'ID' };

export function isLang(value: unknown): value is Lang {
  return typeof value === 'string' && (LANGS as readonly string[]).includes(value);
}

/**
 * The language for a first visit, from the browser's language: Indonesian ("id", "id-ID", or the
 * old code "in") plays in Indonesian, everything else in English.
 */
export function detectLang(language: string | undefined | null): Lang {
  const code = (language ?? '').toLowerCase().split(/[-_]/)[0];
  return code === 'id' || code === 'in' ? 'id' : 'en';
}
