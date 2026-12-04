import { describe, expect, it } from 'vitest';
import { EN } from './en';
import { LANGS } from './lang';
import { TABLES, slotsOf, tr, txt, type TextKey } from './text';

const DASH = /[\u2013\u2014]/;
const KEYS = Object.keys(EN) as TextKey[];

/** Names that stay the same in every language (the brief: the store's name and the cast). */
const NAMES = ['Evergreen 24', 'EVERGREEN 24', 'Daniel', 'Sam', 'SAM', 'Ray', 'RAY', 'Doyle', 'Hale', 'HALE', 'Priya', 'PRIYA', 'OKAFOR', 'Noor', 'Leo', 'Ivy', 'Margaret'];

/** Longest text per kind of key: buttons and names stay short, lines stay one breath. */
function limitFor(key: string): number {
  if (key.startsWith('nav.')) return 16;
  if (key.startsWith('sp.') || key.startsWith('sign.') || key.startsWith('cam.')) return 26;
  if (key.startsWith('wait.') || (key.startsWith('end.') && !key.includes('.', 4))) return 40;
  if (key.startsWith('obj.') || key.startsWith('after.') || key.startsWith('sum.')) return 90;
  // Close-up descriptions and what a recording shows: two or three sentences.
  if (key.startsWith('doc.') || key.startsWith('clue.') || key.startsWith('clip.')) return 200;
  return 140;
}

/** Every source file except the tables and the tests, to see which keys the game uses. */
const SOURCES = import.meta.glob(['../**/*.ts', '!./*.ts', '!../**/*.test.ts'], { query: '?raw', import: 'default', eager: true }) as Record<
  string,
  string
>;

describe('languages', () => {
  it('have exactly the same keys, none empty', () => {
    for (const lang of LANGS) {
      const table = TABLES[lang];
      expect(Object.keys(table).sort()).toEqual([...KEYS].sort());
      for (const key of KEYS) expect(table[key].trim().length, `${lang} ${key}`).toBeGreaterThan(0);
    }
  });

  it('fill the same {slots} in every language', () => {
    for (const lang of LANGS) for (const key of KEYS) expect(slotsOf(TABLES[lang][key]), `${lang} ${key}`).toEqual(slotsOf(EN[key]));
  });

  it('never use an em dash or an en dash', () => {
    for (const lang of LANGS) for (const key of KEYS) expect(TABLES[lang][key], `${lang} ${key}`).not.toMatch(DASH);
  });

  it('keep every line short', () => {
    for (const lang of LANGS) {
      for (const key of KEYS) expect(TABLES[lang][key].length, `${lang} ${key}`).toBeLessThanOrEqual(limitFor(key));
    }
  });

  it('keep the names of the store and the cast as they are', () => {
    for (const lang of LANGS) {
      for (const key of KEYS) {
        for (const name of NAMES) {
          const word = new RegExp(`\\b${name}\\b`);
          if (word.test(EN[key])) expect(TABLES[lang][key], `${lang} ${key} keeps ${name}`).toMatch(word);
        }
      }
    }
    expect(tr('id', 'rc.dontLet')).toBe('JANGAN BIARKAN DIA PERGI');
  });

  it('only hold text the game uses', () => {
    const code = Object.values(SOURCES).join('\n');
    expect(code.length).toBeGreaterThan(1000);
    // Clue keys are built from the clue id (`clue.${id}`).
    const unused = KEYS.filter((key) => !/^clue\.[CONX]\d(\.text)?$/.test(key) && !code.includes(`'${key}'`));
    expect(unused).toEqual([]);
  });

  it('writes values the way each language does', () => {
    const ref = txt('cap.paidCash', { money: { money: 2.95 } });
    expect(tr('en', ref)).toBe('Paid $2.95 in cash');
    expect(tr('id', ref)).toBe('Dibayar tunai $2,95');
    const clock = txt('int.clock', { time: { clock: 247 } });
    expect(tr('en', clock)).toBe('It says 03:07 AM. Your shift ends at 4:00 AM.');
    expect(tr('id', clock)).toBe('Jamnya menunjukkan 03:07. Shift-mu selesai jam 04:00.');
    const nested = txt('int.counterWaiting', { name: { t: 'name.hale' } });
    expect(tr('en', nested)).toBe('Mrs. Hale is waiting at the end of the counter.');
    expect(tr('id', nested)).toBe('Bu Hale menunggu di ujung meja kasir.');
    expect(tr('id', { raw: '03:58' })).toBe('03:58');
  });
});
