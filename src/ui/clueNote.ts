import { clueById, isClueId } from '../story/clues';
import { session } from '../systems/session';
import { h } from './dom';
import { toast } from './feedback';

/** The "NEW CLUE" card inside a panel (inspect, receipt, phone, CCTV). */
export function clueFound(id: string): HTMLElement | null {
  const clue = isClueId(id) ? clueById(id) : undefined;
  if (!clue) return null;
  return h('div', { class: 'clue-found' }, h('span', { class: 'clue-found-tag' }, 'NEW CLUE'), h('strong', {}, clue.title), h('span', {}, 'Pinned to your clue board.'));
}

/** Clues pinned since `before`. */
export function cluesSince(before: readonly string[]): string[] {
  return (session.run?.clues ?? []).filter((id) => !before.includes(id));
}

/** A short note for clues pinned outside a panel (in dialogue, at the register, on a call). */
export function announceClues(before: readonly string[]): void {
  for (const id of cluesSince(before)) {
    const clue = isClueId(id) ? clueById(id) : undefined;
    if (clue) toast(`New clue: ${clue.title}`, 3200);
  }
}
