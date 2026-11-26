import '@fontsource/inter/400.css';
import '@fontsource/inter/600.css';
import '@fontsource/inter/700.css';
import '@fontsource/special-elite/400.css';
import './styles.css';
import { audio } from './audio/sound';
import { bridge } from './bridge';
import { DEBUG, FONT_DISPLAY, FONT_UI } from './config';
import { attachDisplay } from './display';
import { createGame } from './game';
import { session } from './systems/session';
import { byId } from './ui/dom';
import { mountHoverLabel } from './ui/feedback';
import { mountHud } from './ui/hud';
import { mountInspect } from './ui/inspect';
import { mountServe } from './ui/serve';
import { applySettings } from './ui/settings';

/**
 * The placeholder art paints text (store signs) into canvases, so the fonts must be ready first.
 * They are bundled, so this takes milliseconds; the timeout keeps the game starting regardless.
 */
async function waitForFonts(timeoutMs = 2000): Promise<void> {
  if (!('fonts' in document)) return;
  const load = Promise.all([
    document.fonts.load(`400 30px "${FONT_DISPLAY}"`),
    document.fonts.load(`700 16px "${FONT_UI}"`),
    document.fonts.load(`600 16px "${FONT_UI}"`),
    document.fonts.load(`400 16px "${FONT_UI}"`),
  ]).then(() => undefined);
  const timeout = new Promise<void>((resolve) => window.setTimeout(resolve, timeoutMs));
  await Promise.race([load, timeout]).catch(() => undefined);
}

function fail(): void {
  byId('stage').textContent = 'The Last Shift could not start in this browser. Try reloading the page.';
}

// Sound waits for the first tap or key; the lights stuttering in the story make a small buzz.
audio.arm();
bridge.on('fx', ({ kind }) => {
  if (kind === 'flicker') audio.play('flicker');
});
applySettings();
mountHud();
mountHoverLabel();
mountInspect();
mountServe();

// Offline play after the first visit (production builds only; the dev server stays uncached).
if (import.meta.env.PROD && 'serviceWorker' in navigator) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('./sw.js').catch(() => undefined);
  });
}

void waitForFonts().then(() => {
  try {
    const stage = byId('stage');
    const game = createGame(stage);
    attachDisplay(game, stage);
    if (DEBUG || import.meta.env.DEV) {
      Object.assign(window, { __game: game, __session: session, __bridge: bridge, __audio: audio });
    }
  } catch {
    fail();
  }
});
