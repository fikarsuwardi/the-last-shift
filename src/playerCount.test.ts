import { describe, expect, it } from 'vitest';
import { tr } from './i18n/text';
import { PLAYERS_URL, playersRef, readMilestone } from './playerCount';

describe('player count on the title screen', () => {
  it('reads from the owner report site over https', () => {
    expect(PLAYERS_URL).toBe('https://laporan-game.pages.dev/api/pemain?game=the-last-shift');
  });

  it('accepts only whole numbers from 100 up', () => {
    expect(readMilestone(400)).toBe(400);
    expect(readMilestone('1000')).toBe(1000);
    expect(readMilestone(0)).toBe(0);
    expect(readMilestone(99)).toBe(0);
    expect(readMilestone(450.5)).toBe(0);
    expect(readMilestone('')).toBe(0);
    expect(readMilestone(null)).toBe(0);
  });

  it('writes the line in both languages with their own thousands separator', () => {
    expect(playersRef(0, 'en')).toBeNull();
    expect(tr('en', playersRef(400, 'en')!)).toBe('Played by 400+ people');
    expect(tr('en', playersRef(2000, 'en')!)).toBe('Played by 2,000+ people');
    expect(tr('id', playersRef(400, 'id')!)).toBe('Sudah dimainkan 400+ orang');
    expect(tr('id', playersRef(2000, 'id')!)).toBe('Sudah dimainkan 2.000+ orang');
  });
});
