import type { TextKey } from '../i18n/text';
import { EMPTY_DRAFT, NAME_MAX, SCORES, TEXT_MAX, loadReview, reviewBody, saveReview, sendReview, type ReviewDraft, type ReviewOutcome } from '../review';
import { session } from '../systems/session';
import { deviceId } from '../visitLog';
import { byId, h } from './dom';
import { setBusy } from './busy';
import { openPanel } from './panels';
import { t } from './text';

/**
 * The review form (owner request 2026-12-02), opened only from the Review row in Settings. It is a
 * panel, so the game waits behind it and keys typed into it stay out of the game (the panel stops
 * key presses; the form stops key releases). What the player types is kept for this page load, so
 * a failed send or closing the form by accident loses nothing; once a review is sent the form
 * starts from it (`tls:review`, see src/review.ts).
 */

let draft: ReviewDraft | null = null;

const PROBLEMS: Record<Exclude<ReviewOutcome, 'sent'>, TextKey> = {
  offline: 'rev.offline',
  busy: 'rev.busy',
  failed: 'rev.failed',
};

/** True once this device has sent a review: Settings then offers to edit it. */
export function hasReview(): boolean {
  return loadReview() !== null;
}

function startingDraft(): ReviewDraft {
  if (draft) return { ...draft };
  const saved = loadReview();
  return saved ? { score: saved.score, text: saved.text, name: saved.name, anonymous: saved.anonymous } : { ...EMPTY_DRAFT };
}

/** The thank-you, in place of the form. Done goes where the form would have gone. */
function openThanks(onClose: () => void): void {
  openPanel({
    title: t('rev.title'),
    className: 'review',
    body: [h('p', { class: 'review-message', role: 'status' }, t('rev.sent'))],
    actions: [{ label: t('ui.done'), primary: true }],
    onClose,
  });
}

/** Opens the form. `onClose` runs when it closes, sent or not (Settings opens again). */
export function openReview(onClose: () => void): void {
  // Held until Settings is open again: closing a panel makes the store idle for a moment, and a
  // waiting customer line would then start under the reopened Settings.
  setBusy('review', true);
  const done = (): void => {
    onClose();
    setBusy('review', false);
  };
  const form = startingDraft();
  const keep = (): void => {
    draft = { ...form };
  };

  const message = h('p', { class: 'review-message', role: 'status', 'aria-live': 'polite' });
  const say = (key: TextKey | null): void => {
    message.textContent = key ? t(key) : '';
  };

  // Native radio buttons: arrow keys move between them on their own, and they read as a group.
  const radios = SCORES.map((score) => {
    const input = h('input', { type: 'radio', name: 'review-score', value: String(score), required: true });
    input.checked = form.score === score;
    input.addEventListener('change', () => {
      form.score = score;
      keep();
      say(null);
    });
    return input;
  });
  const scores = h(
    'div',
    { class: 'review-scores', role: 'radiogroup', 'aria-labelledby': 'review-score-label', 'aria-required': 'true' },
    ...radios.map((input) => h('label', { class: 'review-score', 'data-score': input.value }, input, h('span', {}, input.value))),
  );

  const text = h('textarea', { class: 'review-input review-text', rows: 4, maxlength: TEXT_MAX, placeholder: t('rev.textHint') });
  text.value = form.text;
  text.addEventListener('input', () => {
    form.text = text.value;
    keep();
  });

  const name = h('input', { type: 'text', class: 'review-input review-name', maxlength: NAME_MAX, placeholder: t('rev.nameHint'), autocomplete: 'off' });
  name.value = form.name;
  name.disabled = form.anonymous;
  name.addEventListener('input', () => {
    form.name = name.value;
    keep();
  });

  const anonymous = h('input', { type: 'checkbox', class: 'review-anonymous' });
  anonymous.checked = form.anonymous;
  anonymous.addEventListener('change', () => {
    form.anonymous = anonymous.checked;
    name.disabled = anonymous.checked;
    keep();
  });

  // Honeypot: hidden from people and screen readers, filled in by form bots. The report drops those.
  const website = h('input', { type: 'text', name: 'website', tabindex: '-1', autocomplete: 'off', 'aria-hidden': 'true' });

  let sendButton: HTMLButtonElement | null = null;
  let sending = false;
  let closed = false;
  let thanked = false;
  const send = async (): Promise<void> => {
    if (sending) return;
    const body = reviewBody(form, deviceId(), session.lang, website.value);
    if (!body) {
      say('rev.needScore');
      radios[0].focus({ preventScroll: true });
      return;
    }
    sending = true;
    if (sendButton) sendButton.disabled = true;
    say(null);
    const outcome = await sendReview(body, (url, init) => fetch(url, init), navigator.onLine !== false);
    sending = false;
    if (sendButton) sendButton.disabled = false;
    if (outcome !== 'sent') {
      say(PROBLEMS[outcome]);
      return;
    }
    saveReview(body, Date.now());
    draft = null;
    // Closed while it was sending: it is saved, nothing pops up.
    if (closed) return;
    thanked = true;
    openThanks(done);
  };

  openPanel({
    title: t('rev.title'),
    className: 'review',
    body: h(
      'div',
      // Key releases typed here must not reach the game either (presses are stopped by the panel).
      { class: 'review-form', onkeyup: (event: Event) => event.stopPropagation() },
      h('p', { class: 'review-label', id: 'review-score-label' }, t('rev.score')),
      scores,
      h('label', { class: 'review-field' }, h('span', { class: 'review-label' }, t('rev.text')), text),
      h('label', { class: 'review-field' }, h('span', { class: 'review-label' }, t('rev.name')), name),
      h('label', { class: 'review-check' }, anonymous, h('span', {}, t('rev.anonymous'))),
      h('div', { class: 'review-trap', 'aria-hidden': 'true' }, website),
      h('p', { class: 'muted review-note' }, t('rev.note')),
      message,
    ),
    actions: [
      { label: t('ui.cancel') },
      { label: t('rev.send'), primary: true, keepOpen: true, className: 'review-send', onClick: () => void send() },
    ],
    onClose: () => {
      closed = true;
      if (!thanked) done();
    },
  });
  sendButton = byId('overlay').querySelector<HTMLButtonElement>('.review-send');
  // Start at the score (the panel would focus Send).
  (radios.find((r) => r.checked) ?? radios[0]).focus({ preventScroll: true });
}
