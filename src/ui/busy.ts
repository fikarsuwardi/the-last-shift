/**
 * Which HTML layers are open over the canvas (panels, dialogue, CCTV). While any is open the
 * scenes ignore taps, hovers and keys, so the store never reacts behind a menu.
 */

const open = new Set<string>();
const listeners = new Set<(busy: boolean) => void>();

export function setBusy(layer: string, isOpen: boolean): void {
  const before = open.size > 0;
  if (isOpen) open.add(layer);
  else open.delete(layer);
  const after = open.size > 0;
  if (before !== after) for (const listener of listeners) listener(after);
}

export function isBusy(): boolean {
  return open.size > 0;
}

export function onBusyChange(listener: (busy: boolean) => void): () => void {
  listeners.add(listener);
  return () => listeners.delete(listener);
}
