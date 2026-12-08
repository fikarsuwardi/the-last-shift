import { DEBUG } from '../config';
import { NICKNAME_MAX, cleanNickname, isNickname, loadNickname, markSent, nicknameBody, saveNickname, sendNickname } from '../nickname';
import { deviceId, shouldSend } from '../visitLog';
import { byId, h } from './dom';
import { openPanel } from './panels';
import { t } from './text';

/**
 * The nickname card (owner request 2026-12-08, logic in `src/nickname.ts`). Before a run starts
 * it is required: no Cancel, Esc and the backdrop do nothing, Continue works from 2 characters.
 * From Settings it changes the name and can be cancelled. It is a panel, so the game waits
 * behind it, keys typed into it stay out of the game, and the location card (which only shows
 * 15 s after a run starts) never shows with it.
 */

let queue: Promise<void> = Promise.resolve();

async function sendStored(): Promise<void> {
  const stored = loadNickname();
  if (!stored || stored.sent) return;
  if (!shouldSend(location.hostname, navigator.onLine !== false, DEBUG, import.meta.env.DEV)) return;
  const outcome = await sendNickname(nicknameBody(deviceId(), stored.name), (url, init) => fetch(url, init), true);
  if (outcome === 'sent') markSent(stored.name);
}

/**
 * Sends the nickname when the report does not have it yet: after it is set or changed, and on
 * every page load until a send works (offline, 429 and 500 try again next time). Live site and
 * itch.io only. One send at a time, so a quick change never arrives before the name it replaced.
 */
export function syncNickname(): void {
  queue = queue.then(sendStored).catch(() => undefined);
}

interface NicknameOptions {
  /** Before a run: the player has to pick one. */
  required: boolean;
  /** Runs when the card closes; `saved` is false when it was cancelled. */
  onClose: (saved: boolean) => void;
}

export function openNickname({ required, onClose }: NicknameOptions): void {
  const input = h('input', {
    type: 'text',
    class: 'review-input nickname-input',
    maxlength: NICKNAME_MAX,
    placeholder: t('nick.hint'),
    'aria-label': t('set.nick'),
    autocomplete: 'nickname',
    autocapitalize: 'words',
    spellcheck: 'false',
    enterkeyhint: 'done',
  });
  input.value = loadNickname()?.name ?? '';

  let saveButton: HTMLButtonElement | null = null;
  let saved = false;
  let close: () => void = () => undefined;
  const update = (): void => {
    if (saveButton) saveButton.disabled = !isNickname(cleanNickname(input.value));
  };
  const save = (): void => {
    const name = cleanNickname(input.value);
    if (!isNickname(name)) return;
    saveNickname(name);
    saved = true;
    close();
    syncNickname();
  };
  input.addEventListener('input', update);

  // A form, so Enter on a phone keyboard or a desktop saves too (the panel stops key presses
  // from reaching the game, which also keeps them from a keydown handler here).
  const form = h(
    'form',
    {
      class: 'nickname-form',
      onsubmit: (event: Event) => {
        event.preventDefault();
        save();
      },
      onkeyup: (event: Event) => event.stopPropagation(),
    },
    // "Type a nickname to start playing" only before a run; from Settings the title says enough.
    required ? h('p', {}, t('nick.text')) : null,
    input,
    h('p', { class: 'muted nickname-note' }, t('nick.note')),
  );

  close = openPanel({
    title: t('nick.title'),
    className: 'nickname',
    dismissible: !required,
    body: form,
    actions: [
      ...(required ? [] : [{ label: t('ui.cancel') }]),
      { label: t(required ? 'nick.start' : 'nick.save'), primary: true, keepOpen: true, className: 'nickname-save', onClick: save },
    ],
    onClose: () => onClose(saved),
  });
  saveButton = byId('overlay').querySelector<HTMLButtonElement>('.nickname-save');
  update();
  input.focus({ preventScroll: true });
}

/**
 * Runs `then` once this device has a nickname: at once when it has one, otherwise after the
 * player picks one on the required card. Wraps every way into a run on the title screen.
 */
export function ensureNickname(then: () => void): void {
  if (loadNickname()) {
    then();
    return;
  }
  openNickname({
    required: true,
    onClose: (saved) => {
      if (saved) then();
    },
  });
}
