import { setBusy } from './busy';
import { byId, h, type Child } from './dom';
import { t } from './text';

export interface PanelAction {
  label: string;
  primary?: boolean;
  danger?: boolean;
  /** Extra class on the button, for a panel that changes it later (the review form's Send). */
  className?: string;
  /** Runs after the panel closes (unless keepOpen). */
  onClick?: () => void;
  keepOpen?: boolean;
}

export interface PanelOptions {
  title: string;
  /** Small label above the title (for example the place). */
  tag?: string;
  body?: Child | Child[];
  actions?: PanelAction[];
  /** Extra classes on the panel (`phone`, `board`, `wide`). */
  className?: string;
  /** Esc, the backdrop and the default Close button close it. False for questions that need an answer. */
  dismissible?: boolean;
  onClose?: () => void;
}

interface OpenPanel {
  close: () => void;
}

let current: OpenPanel | null = null;
let holding = 0;

/**
 * Runs `fn` with the store held busy. Closing a panel and what follows it (Menu to Settings,
 * Settings back to the Menu) run inside, so the store never looks idle in between: a customer
 * waiting at the counter would otherwise start talking on top of the next panel.
 */
function held(fn: () => void): void {
  if (holding++ === 0) setBusy('panel-switch', true);
  try {
    fn();
  } finally {
    if (--holding === 0) setBusy('panel-switch', false);
  }
}

export function isPanelOpen(): boolean {
  return current !== null;
}

export function closePanel(): void {
  current?.close();
}

/**
 * Shows one panel over everything. Opening another replaces it. Returns a function that closes
 * it. Focus moves into the panel and back to where it was afterwards.
 */
export function openPanel(options: PanelOptions): () => void {
  const previous = current;
  current = null;
  previous?.close();
  const overlay = byId('overlay');
  const dismissible = options.dismissible ?? true;
  const previousFocus = document.activeElement instanceof HTMLElement ? document.activeElement : null;
  const actions = options.actions ?? [{ label: t('ui.close'), primary: true }];

  const titleId = `panel-title-${Math.random().toString(36).slice(2, 8)}`;
  const panel = h('section', {
    class: ['panel', options.className].filter(Boolean).join(' '),
    role: 'dialog',
    'aria-modal': 'true',
    'aria-labelledby': titleId,
  });
  if (options.tag) panel.append(h('span', { class: 'panel-tag' }, options.tag));
  panel.append(h('h2', { id: titleId }, options.title));
  const body = options.body === undefined ? [] : Array.isArray(options.body) ? options.body : [options.body];
  for (const part of body) {
    if (part === null || part === undefined || part === false) continue;
    panel.append(typeof part === 'string' || typeof part === 'number' ? h('p', {}, part) : part);
  }

  const row = h('div', { class: 'panel-actions' });
  let closed = false;
  const close = (): void => {
    if (closed) return;
    closed = true;
    document.removeEventListener('keydown', onKey, true);
    overlay.removeEventListener('pointerdown', onBackdrop);
    held(() => {
      if (current === handle) {
        current = null;
        overlay.classList.remove('open');
        overlay.replaceChildren();
        setBusy('panel', false);
      }
      options.onClose?.();
      if (!current) previousFocus?.focus({ preventScroll: true });
    });
  };
  // A tap that opened this panel must not also press one of its buttons (see SETTLE_MS in
  // dialogue.ts): clicks from a mouse or finger right after opening are ignored.
  const openedAt = performance.now();
  for (const action of actions) {
    const cls = ['button', action.primary ? 'primary' : '', action.danger ? 'danger' : '', action.className].filter(Boolean).join(' ');
    row.append(
      h('button', {
        type: 'button',
        class: cls,
        onclick: (event: Event) => {
          if (event instanceof MouseEvent && event.detail > 0 && performance.now() - openedAt < 350) return;
          held(() => {
            if (!action.keepOpen) close();
            action.onClick?.();
          });
        },
      }, action.label),
    );
  }
  panel.append(row);

  const onKey = (event: KeyboardEvent): void => {
    event.stopPropagation();
    if (event.key === 'Escape' && dismissible) {
      event.preventDefault();
      close();
    }
  };
  const onBackdrop = (event: PointerEvent): void => {
    if (event.target === overlay && dismissible) close();
  };

  const handle: OpenPanel = { close };
  current = handle;
  overlay.replaceChildren(panel);
  overlay.classList.add('open');
  document.addEventListener('keydown', onKey, true);
  overlay.addEventListener('pointerdown', onBackdrop);
  setBusy('panel', true);
  const first = row.querySelector<HTMLButtonElement>('.button.primary') ?? row.querySelector<HTMLButtonElement>('button');
  first?.focus({ preventScroll: true });
  return close;
}
