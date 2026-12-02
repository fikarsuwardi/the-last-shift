import { describe, expect, it } from 'vitest';
import { version } from '../package.json';
import { GAME_ID, ITCH_HOST, LIVE_HOST, VISIT_ENDPOINT, randomDeviceId, shouldSend, visitPayload } from './visitLog';

describe('visit log', () => {
  it('sends only from the live site, online, outside debug and the dev server', () => {
    expect(shouldSend(LIVE_HOST, true, false, false)).toBe(true);
    expect(shouldSend('localhost', true, false, false)).toBe(false);
    expect(shouldSend(`abc123.${LIVE_HOST}`, true, false, false)).toBe(false);
    expect(shouldSend(LIVE_HOST, false, false, false)).toBe(false);
    expect(shouldSend(LIVE_HOST, true, true, false)).toBe(false);
    expect(shouldSend(LIVE_HOST, true, false, true)).toBe(false);
  });

  it('also sends from the itch.io copy, and from no other itch host', () => {
    expect(ITCH_HOST).toBe('html-classic.itch.zone');
    expect(shouldSend(ITCH_HOST, true, false, false)).toBe(true);
    expect(shouldSend(ITCH_HOST, true, true, false)).toBe(false);
    expect(shouldSend('img.itch.zone', true, false, false)).toBe(false);
  });

  it('goes to the owner report over https', () => {
    expect(VISIT_ENDPOINT).toBe('https://laporan-game.pages.dev/api/visit');
  });

  it('makes a device id the report accepts', () => {
    const id = randomDeviceId();
    expect(id).toMatch(/^[a-z0-9]{20}$/);
    expect(randomDeviceId(() => 0)).toBe('a'.repeat(20));
  });

  it('builds the record without anything personal beyond the device', () => {
    const body = visitPayload(
      {
        navigator: { userAgent: 'UA', platform: 'iPhone', language: 'id-ID', hardwareConcurrency: 6, maxTouchPoints: 5 },
        screen: { width: 390, height: 844 },
        window: { innerWidth: 390, innerHeight: 700 },
        timeZone: 'Asia/Jakarta',
      },
      'abcdefghij0123456789',
      null,
    );
    expect(body).toMatchObject({
      game: GAME_ID,
      device: 'abcdefghij0123456789',
      version,
      ua: 'UA',
      model: null,
      lang: 'id-ID',
      tz: 'Asia/Jakarta',
      screenW: 390,
      touch: 5,
      memoryGb: null,
    });
    expect(Object.keys(body)).not.toContain('ip');
    expect(JSON.stringify(body).length).toBeLessThan(4096);
  });
});
