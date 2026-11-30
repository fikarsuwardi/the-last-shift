import { LANGS, LANG_NAMES, LANG_SHORT, type Lang } from '../i18n/lang';
import { session } from '../systems/session';
import { h } from './dom';
import { t } from './text';

/**
 * The page in the player's language: `<html lang>`, the tab title, the description and the labels
 * of the page's own regions. The static index.html stays English on purpose: search engines and
 * link previews read it without running the game, and English is the game's widest audience. The
 * Indonesian title and description only matter to someone already playing, so they are set here.
 */
export function applyLanguage(): void {
  const root = document.documentElement;
  root.lang = session.lang;
  document.title = t('doc.title');
  document.querySelector('meta[name="description"]')?.setAttribute('content', t('doc.description'));
  document.getElementById('stage')?.setAttribute('aria-label', t('doc.stage'));
  document.getElementById('hud-nav')?.setAttribute('aria-label', t('doc.nav'));
}

/**
 * A row of language buttons (the current one pressed). `short` shows "EN" and "ID" (the title
 * screen corner); otherwise each language's own name (Settings).
 */
export function languageSwitch(onPick: (lang: Lang) => void, short = false): HTMLElement {
  return h(
    'div',
    { class: `lang-switch${short ? ' short' : ''}`, role: 'group', 'aria-label': t('ui.language') },
    ...LANGS.map((lang) =>
      h(
        'button',
        {
          type: 'button',
          class: `lang-option${lang === session.lang ? ' active' : ''}`,
          lang,
          'aria-pressed': lang === session.lang ? 'true' : 'false',
          'aria-label': LANG_NAMES[lang],
          title: LANG_NAMES[lang],
          onclick: () => onPick(lang),
        },
        short ? LANG_SHORT[lang] : LANG_NAMES[lang],
      ),
    ),
  );
}

/** Switches the game's language (saved with the settings). Returns false if it already was. */
export function setLanguage(lang: Lang): boolean {
  if (lang === session.lang) return false;
  session.setSettings({ language: lang });
  applyLanguage();
  return true;
}
