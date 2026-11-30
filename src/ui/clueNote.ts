import { txt } from '../i18n/text';
import { clueById, isClueId } from '../story/clues';
import { session } from '../systems/session';
import { h } from './dom';
import { toast } from './feedback';
import { t } from './text';

/** The "NEW CLUE" card inside a panel (inspect, receipt, phone, CCTV). */
export function clueFound(id: string): HTMLElement | null {
  const clue = isClueId(id) ? clueById(id) : undefined;
  if (!clue) return null;
  return h('div', { class: 'clue-found' }, h('span', { class: 'clue-found-tag' }, t('clue.newTag')), h('strong', {}, t(clue.title)), h('span', {}, t('clue.pinned')));
}

/** Clues pinned since `before`. */
export function cluesSince(before: readonly string[]): string[] {
  return (session.run?.clues ?? []).filter((id) => !before.includes(id));
}

/** A short note for clues pinned outside a panel (in dialogue, at the register, on a call). */
export function announceClues(before: readonly string[]): void {
  for (const id of cluesSince(before)) {
    const clue = isClueId(id) ? clueById(id) : undefined;
    if (clue) toast(t(txt('clue.toast', { title: { t: clue.title } })), 3200);
  }
}
