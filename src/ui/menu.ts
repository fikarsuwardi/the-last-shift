import { bridge } from '../bridge';
import { txt } from '../i18n/text';
import { session } from '../systems/session';
import { h } from './dom';
import { openPanel } from './panels';
import { openSettings } from './settings';
import { t } from './text';

/** Pause menu in the store. The game waits behind it. */
export function openMenu(): void {
  const run = session.run;
  openPanel({
    title: t('menu.title'),
    body: [run ? h('p', {}, t(txt('menu.time', { time: { clock: run.clock } }))) : null],
    actions: [
      { label: t('menu.quit'), onClick: () => bridge.emit('quitToTitle') },
      { label: t('ui.settings'), onClick: () => openSettings(() => openMenu()) },
      { label: t('menu.resume'), primary: true },
    ],
  });
}
