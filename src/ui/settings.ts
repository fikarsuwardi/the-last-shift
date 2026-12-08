import { audio } from '../audio/sound';
import { KOFI_URL, TRAKTEER_URL } from '../config';
import { session } from '../systems/session';
import type { Settings } from '../systems/saveData';
import { h } from './dom';
import { applyLanguage, languageSwitch, setLanguage } from './language';
import { loadNickname } from '../nickname';
import { setBusy } from './busy';
import { openNickname } from './nickname';
import { openPanel } from './panels';
import { hasReview, openReview } from './review';
import { t } from './text';
import type { TextKey } from '../i18n/text';

type Switch = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings];

/**
 * Streamer Mode and Reduce flashing are classes on <html>; CSS and scenes read them. Sound
 * settings go to the sound engine; the language goes to the page.
 */
export function applySettings(): void {
  const root = document.documentElement;
  const s = session.settings;
  root.classList.toggle('streamer', s.streamerMode);
  root.classList.toggle('calm', session.calm);
  audio.applySettings({ enabled: s.sound, volume: s.volume, streamer: s.streamerMode });
  applyLanguage();
}

function toggle(key: Switch, titleKey: TextKey, textKey: TextKey): HTMLLabelElement {
  const title = t(titleKey);
  const text = t(textKey);
  const input = h('input', { type: 'checkbox' });
  input.checked = session.settings[key];
  input.addEventListener('change', () => {
    session.setSettings({ [key]: input.checked });
    applySettings();
  });
  return h('label', { class: 'toggle' }, input, h('div', {}, h('strong', {}, title), h('span', {}, text)));
}

function volumeSlider(): HTMLLabelElement {
  const input = h('input', { type: 'range', min: '0', max: '100', step: '5', 'aria-label': t('set.volume') });
  input.value = String(Math.round(session.settings.volume * 100));
  const value = h('span', { class: 'slider-value' }, `${input.value}%`);
  input.addEventListener('input', () => {
    value.textContent = `${input.value}%`;
    session.setSettings({ volume: Number(input.value) / 100 });
    applySettings();
  });
  // A short sample at the new level once the slider is let go.
  input.addEventListener('change', () => audio.play('chime'));
  return h('label', { class: 'slider' }, h('strong', {}, t('set.volume')), input, value);
}

/** Plain links to the owner's Ko-fi and Trakteer pages, both in every language; a new tab opens. */
function supportRow(): HTMLDivElement {
  const link = (href: string, label: string) =>
    h('a', { class: 'button', href, target: '_blank', rel: 'noopener' }, label);
  return h(
    'div',
    { class: 'setting-row support-row' },
    h('div', {}, h('strong', {}, t('set.support')), h('span', {}, t('set.supportText'))),
    h('div', { class: 'support-links' }, link(KOFI_URL, t('set.kofi')), link(TRAKTEER_URL, t('set.trakteer'))),
  );
}

/** The review form (owner request 2026-12-02). The button says Edit once a review was sent. */
function reviewRow(open: () => void): HTMLDivElement {
  return h(
    'div',
    { class: 'setting-row review-row' },
    h('div', {}, h('strong', {}, t('set.review')), h('span', {}, t('set.reviewText'))),
    h('button', { type: 'button', class: 'button review-open', onclick: open }, t(hasReview() ? 'set.reviewEdit' : 'set.reviewWrite')),
  );
}

/** The nickname (owner request 2026-12-08), once one is set: Change opens the nickname card. */
function nicknameRow(name: string, open: () => void): HTMLDivElement {
  return h(
    'div',
    { class: 'setting-row nickname-row' },
    h('div', {}, h('strong', {}, t('set.nick')), h('span', { class: 'nickname-current' }, name)),
    h('button', { type: 'button', class: 'button nickname-open', onclick: open }, t('set.nickChange')),
  );
}

/**
 * Settings: language, the nickname, sound, volume, Streamer Mode, Reduce flashing, the support
 * link and, once the player has started the story, the review form. Picking a language opens the
 * panel again in that language (the HUD and everything opened later follow on their own); the
 * review and nickname forms come back to Settings when they close.
 */
export function openSettings(onClose?: () => void): void {
  let reopening = false;
  const languages = languageSwitch((lang) => {
    if (!setLanguage(lang)) return;
    reopening = true;
    openSettings(onClose);
    document.querySelector<HTMLButtonElement>('.panel .lang-option.active')?.focus({ preventScroll: true });
  });
  const review = session.hasPlayed
    ? reviewRow(() => {
        reopening = true;
        openReview(() => {
          openSettings(onClose);
          document.querySelector<HTMLButtonElement>('.panel .review-open')?.focus();
        });
      })
    : null;
  const nickname = loadNickname();
  const name = nickname
    ? nicknameRow(nickname.name, () => {
        reopening = true;
        // Held until Settings is open again (see openReview): a waiting customer line would
        // otherwise start in the moment between the two panels.
        setBusy('nickname', true);
        openNickname({
          required: false,
          onClose: () => {
            openSettings(onClose);
            document.querySelector<HTMLButtonElement>('.panel .nickname-open')?.focus();
            setBusy('nickname', false);
          },
        });
      })
    : null;
  openPanel({
    title: t('ui.settings'),
    body: [
      h('div', { class: 'setting-row' }, h('strong', {}, t('ui.language')), languages),
      name,
      toggle('sound', 'set.sound', 'set.soundText'),
      volumeSlider(),
      toggle('streamerMode', 'set.streamer', 'set.streamerText'),
      toggle('reduceFlashing', 'set.calm', 'set.calmText'),
      supportRow(),
      review,
      h('p', { class: 'muted' }, t('set.local')),
      h('p', { class: 'muted' }, t('set.visits')),
      h('p', { class: 'muted' }, t('set.location')),
      h('p', { class: 'muted' }, t('set.nickNote')),
    ],
    actions: [{ label: t('ui.done'), primary: true }],
    // Reopening in another language or opening the review form replaces this panel: whatever
    // comes after Settings waits.
    onClose: () => {
      if (!reopening) onClose?.();
    },
  });
}
