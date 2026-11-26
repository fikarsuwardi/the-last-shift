import { audio } from '../audio/sound';
import { session } from '../systems/session';
import type { Settings } from '../systems/saveData';
import { h } from './dom';
import { openPanel } from './panels';

type Switch = { [K in keyof Settings]: Settings[K] extends boolean ? K : never }[keyof Settings];

/**
 * Streamer Mode and Reduce flashing are classes on <html>; CSS and scenes read them. Sound
 * settings go to the sound engine.
 */
export function applySettings(): void {
  const root = document.documentElement;
  const s = session.settings;
  root.classList.toggle('streamer', s.streamerMode);
  root.classList.toggle('calm', session.calm);
  audio.applySettings({ enabled: s.sound, volume: s.volume, streamer: s.streamerMode });
}

function toggle(key: Switch, title: string, text: string): HTMLLabelElement {
  const input = h('input', { type: 'checkbox' });
  input.checked = session.settings[key];
  input.addEventListener('change', () => {
    session.setSettings({ [key]: input.checked });
    applySettings();
  });
  return h('label', { class: 'toggle' }, input, h('div', {}, h('strong', {}, title), h('span', {}, text)));
}

function volumeSlider(): HTMLLabelElement {
  const input = h('input', { type: 'range', min: '0', max: '100', step: '5', 'aria-label': 'Volume' });
  input.value = String(Math.round(session.settings.volume * 100));
  const value = h('span', { class: 'slider-value' }, `${input.value}%`);
  input.addEventListener('input', () => {
    value.textContent = `${input.value}%`;
    session.setSettings({ volume: Number(input.value) / 100 });
    applySettings();
  });
  // A short sample at the new level once the slider is let go.
  input.addEventListener('change', () => audio.play('chime'));
  return h('label', { class: 'slider' }, h('strong', {}, 'Volume'), input, value);
}

export function openSettings(onClose?: () => void): void {
  openPanel({
    title: 'Settings',
    body: [
      toggle('sound', 'Sound', 'Rain, the store hum and sound cues. Every sound also shows as a caption.'),
      volumeSlider(),
      toggle(
        'streamerMode',
        'Streamer Mode',
        'Larger text, fewer flashes and clearer sound cues. Nothing personal is shown on screen.',
      ),
      toggle('reduceFlashing', 'Reduce flashing', 'Turns off the flickering lights and calms the CCTV static.'),
      h('p', { class: 'muted' }, 'Settings and your progress are saved in this browser only.'),
    ],
    actions: [{ label: 'Done', primary: true }],
    onClose,
  });
}
