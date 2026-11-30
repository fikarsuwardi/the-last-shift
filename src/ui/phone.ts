import { advance } from '../play';
import { callState } from '../story/calls';
import { markAllRead, pendingReply, reply, revealContact, visibleMessages } from '../story/messages';
import { txt } from '../i18n/text';
import { session } from '../systems/session';
import { startCall } from './call';
import { clueFound, cluesSince } from './clueNote';
import { h } from './dom';
import { closePanel, openPanel } from './panels';
import { clockText, t } from './text';

/** Clock minute Mr. Doyle calls (3:35 AM). */
const CALL_AT = 275;

/**
 * Your phone: one thread per contact, read on opening. A reply waiting for you shows as buttons
 * under the last message (no timer; you can close the phone and answer later). A sender you do not
 * know can be looked up; a missed call can be returned. Clues the phone reveals show as cards.
 */
export function openPhone(since?: readonly string[]): void {
  if (!session.run) return;
  const before = since ?? session.run.clues;
  advance(markAllRead);
  const run = session.run;
  const messages = visibleMessages(run);
  const thread = h('div', { class: 'phone-thread' });
  for (const m of messages) {
    thread.append(
      h('div', { class: 'bubble them' }, h('div', { class: 'bubble-meta' }, `${t(m.from)} · ${clockText(m.at)}`), ...m.lines.map((line) => h('p', {}, t(line)))),
    );
    const picked = m.replyKey ? run.choices[m.replyKey] : undefined;
    const sent = m.replies?.find((r) => r.id === picked)?.sent;
    if (sent) thread.append(h('div', { class: 'bubble me' }, h('p', {}, t(sent))));
    if (m.contact) {
      const contact = m.contact;
      thread.append(
        run.flags[`contact:${m.id}`] === true
          ? h('p', { class: 'phone-contact' }, `${contact.number}. ${t(contact.reveal)}`)
          : h('button', {
              type: 'button',
              class: 'button phone-lookup',
              onclick: () => {
                const clues = session.run?.clues ?? [];
                advance((current) => revealContact(current, m.id));
                openPhone(clues);
              },
            }, t('phone.lookup')),
      );
    }
  }

  const call = callState(run);
  const callRow =
    call === 'ringing' || call === 'missed'
      ? h(
          'div',
          { class: 'phone-call' },
          h('p', {}, t(call === 'ringing' ? 'phone.incoming' : txt('phone.missed', { time: { clock: CALL_AT } }))),
          h('button', {
            type: 'button',
            class: 'button primary',
            onclick: () => {
              // The call's dialogue opens first, then the phone closes behind it.
              void startCall();
              closePanel();
            },
          }, t(call === 'ringing' ? 'phone.answer' : 'phone.callBack')),
        )
      : call === 'done'
        ? h('p', { class: 'phone-contact' }, t(txt('phone.callDone', { time: { clock: CALL_AT } })))
        : null;

  const waiting = pendingReply(run);
  const replies = waiting
    ? h(
        'div',
        { class: 'phone-replies' },
        ...waiting.replies!.map((r) =>
          h('button', {
            type: 'button',
            class: 'button',
            onclick: () => {
              advance((current) => reply(current, waiting.id, r.id));
              openPhone();
            },
          }, t(r.label)),
        ),
      )
    : null;
  openPanel({
    tag: t('phone.tag'),
    title: t(messages.length ? messages[messages.length - 1].from : 'phone.none'),
    className: 'phone',
    body: [thread, replies, callRow, ...cluesSince(before).map(clueFound)],
  });
}
