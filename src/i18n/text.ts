import { formatClock } from '../systems/clock';
import { EN } from './en';
import { ID } from './id';
import type { Lang } from './lang';

/**
 * Text by key, per language. Story data and the UI only hold keys (`TextKey`) or references with
 * values to fill in (`TextRef`); the words live in the tables (src/i18n/en.ts, src/i18n/id.ts),
 * which must have exactly the same keys. Resolving is pure: the caller says which language.
 */

export type TextKey = keyof typeof EN;

/**
 * A value filled into a `{name}` slot: plain text or a number as it is, another text, a clock
 * time (minutes after 11:00 PM) or an amount of money, each written the way the language writes it.
 */
export type Param = string | number | { t: TextRef } | { clock: number } | { money: number };

export type TextRef =
  | TextKey
  | { key: TextKey; params: Record<string, Param> }
  /** Text that is the same in every language (a time on a slip, a phone number). */
  | { raw: string };

export const TABLES: Record<Lang, Record<TextKey, string>> = { en: EN, id: ID };

/** A text with values for its slots. */
export function txt(key: TextKey, params: Record<string, Param>): TextRef {
  return { key, params };
}

/** "$2.95" in English, "$2,95" in Indonesian (the store is in a city that pays in dollars). */
export function formatMoney(value: number, lang: Lang): string {
  return `$${formatAmount(value, lang)}`;
}

/** "6.40" or "6,40": an amount with two decimals, no currency sign (receipt rows). */
export function formatAmount(value: number, lang: Lang): string {
  const fixed = value.toFixed(2);
  return lang === 'id' ? fixed.replace('.', ',') : fixed;
}

function param(lang: Lang, value: Param): string {
  if (typeof value === 'string') return value;
  if (typeof value === 'number') return String(value);
  if ('t' in value) return tr(lang, value.t);
  if ('clock' in value) return formatClock(value.clock, lang);
  return formatMoney(value.money, lang);
}

/** The words for a key or reference in a language (English when a table somehow lacks it). */
export function tr(lang: Lang, ref: TextRef): string {
  if (typeof ref === 'string') return TABLES[lang][ref] ?? EN[ref] ?? ref;
  if ('raw' in ref) return ref.raw;
  const template = TABLES[lang][ref.key] ?? EN[ref.key] ?? ref.key;
  return template.replace(/\{(\w+)\}/g, (slot: string, name: string) => {
    const value = ref.params[name];
    return value === undefined ? slot : param(lang, value);
  });
}

/** The `{name}` slots a text has, in order (the tests check every language has the same). */
export function slotsOf(template: string): string[] {
  return [...template.matchAll(/\{(\w+)\}/g)].map((m) => m[1]).sort();
}
