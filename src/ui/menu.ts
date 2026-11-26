import { bridge } from '../bridge';
import { formatClock } from '../systems/clock';
import { session } from '../systems/session';
import { h } from './dom';
import { openPanel } from './panels';
import { openSettings } from './settings';

/** Pause menu in the store. The game waits behind it. */
export function openMenu(): void {
  const run = session.run;
  openPanel({
    title: 'Paused',
    body: [
      run ? h('p', {}, `It is ${formatClock(run.clock)}. Your progress saves on its own every time something changes.`) : null,
    ],
    actions: [
      { label: 'Save and quit to title', onClick: () => bridge.emit('quitToTitle') },
      { label: 'Settings', onClick: () => openSettings(() => openMenu()) },
      { label: 'Resume', primary: true },
    ],
  });
}
