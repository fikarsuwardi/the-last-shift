import { CAMERAS, actorAt, clipsFor, detailsAt, hitDetail, liveFigure, stamp, type Actor, type Clip, type Detail } from '../cctv/clips';
import { drawFeed } from '../cctv/render';
import { audio } from '../audio/sound';
import { advance } from '../play';
import { withClue, withFlag } from '../systems/runState';
import { session } from '../systems/session';
import { setBusy } from './busy';
import { clueFound } from './clueNote';
import { h } from './dom';

/**
 * The CCTV monitor, full screen: four live feeds; tap one to watch it large, pick a recording to
 * rewind, scrub or play it. Anything odd in a recording is outlined in red while it is on screen;
 * tapping it explains what you see. Live feeds show the current time with ticking seconds.
 */

/** You, standing behind the counter on camera 3 (live). */
const YOU_AT_COUNTER: Actor = { id: 'you', kind: 'clerk', keys: [{ t: 0, x: 0.5, y: 0.6 }] };

interface View {
  focus: number | null;
  clip: Clip | null;
  t: number;
  playing: boolean;
}

let root: HTMLElement | null = null;

export function isCctvOpen(): boolean {
  return root !== null;
}

function sizeCanvas(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
  const dpr = Math.min(2, window.devicePixelRatio || 1);
  const w = Math.max(1, Math.round(canvas.clientWidth * dpr));
  const h = Math.max(1, Math.round(canvas.clientHeight * dpr));
  if (canvas.width !== w || canvas.height !== h) {
    canvas.width = w;
    canvas.height = h;
  }
  return canvas.getContext('2d');
}

export function openCctv(): void {
  if (root || !session.run) return;
  setBusy('cctv', true);
  const view: View = { focus: null, clip: null, t: 0, playing: false };
  const started = performance.now();
  let raf = 0;
  let last = performance.now();

  const header = h('div', { class: 'cctv-header' });
  const body = h('div', { class: 'cctv-body' });
  const close = h('button', { type: 'button', class: 'button', onclick: () => back() }, 'Back');
  root = h('div', { class: 'cctv', role: 'dialog', 'aria-label': 'CCTV monitor' }, header, body);
  document.body.append(root);

  const liveSeconds = (): number => ((performance.now() - started) / 1000 + 17) % 60;

  const frameFor = (camera: number, live: boolean): Parameters<typeof drawFeed>[3] => {
    const run = session.run!;
    const cam = CAMERAS[camera];
    const calm = session.calm;
    const pulse = calm ? 1 : (Math.sin(performance.now() / 180) + 1) / 2;
    if (live || !view.clip) {
      const people = camera === 2 && run.room === 'store' ? [{ actor: YOU_AT_COUNTER, x: 0.5, y: 0.6 }] : [];
      // Someone who should not be there, standing still in a live feed.
      const figure = liveFigure(run, camera);
      if (figure) people.push({ actor: figure, x: figure.keys[0].x, y: figure.keys[0].y });
      return {
        camera,
        label: `${cam.label} ${cam.name.toUpperCase()}`,
        stamp: stamp(run.clock, liveSeconds()),
        people,
        noise: camera === 3 ? (calm ? 0.55 : 1) : calm ? 0.12 : 0.25,
        recording: true,
        highlights: [],
        pulse,
      };
    }
    const clip = view.clip;
    const people = clip.actors.flatMap((actor) => {
      const p = actorAt(actor, view.t);
      return p ? [{ actor, ...p }] : [];
    });
    return {
      camera,
      label: `${cam.label} ${cam.name.toUpperCase()}`,
      stamp: stamp(clip.at, view.t),
      people,
      noise: calm ? 0.12 : 0.3,
      recording: false,
      highlights: detailsAt(clip, view.t),
      pulse,
    };
  };

  // Grid of four live feeds.
  const renderGrid = (): void => {
    header.replaceChildren(h('strong', {}, 'CCTV'), h('span', { class: 'cctv-sub' }, 'Tap a camera to watch it'), close);
    body.replaceChildren(
      h(
        'div',
        { class: 'cctv-grid' },
        ...CAMERAS.map((cam) =>
          h('button', { type: 'button', class: 'cctv-tile', 'aria-label': `${cam.label} ${cam.name}`, onclick: () => focus(cam.id) }, h('canvas', { 'data-camera': String(cam.id) })),
        ),
      ),
    );
  };

  // One camera, large, with its recordings.
  const detailText = h('div', { class: 'cctv-detail', 'aria-live': 'polite' });
  let redHint: HTMLElement | null = null;
  const scrub = h('input', { type: 'range', min: '0', max: '1', step: '0.05', value: '0', 'aria-label': 'Recording position' });
  const playButton = h('button', { type: 'button', class: 'button' }, 'Play');
  const timeLabel = h('span', { class: 'cctv-time' });

  const renderFocus = (): void => {
    const camera = view.focus!;
    const cam = CAMERAS[camera];
    const run = session.run!;
    const clips = clipsFor(run, camera);
    header.replaceChildren(h('strong', {}, `${cam.label} · ${cam.name}`), h('span', { class: 'cctv-sub' }, view.clip ? `Recording: ${view.clip.title}` : 'Live'), close);
    const canvas = h('canvas', { class: 'cctv-big', 'data-camera': String(camera) });
    canvas.addEventListener('pointerdown', (event) => tapFeed(canvas, event));
    const chips = h(
      'div',
      { class: 'cctv-chips' },
      h('button', { type: 'button', class: `chip${view.clip ? '' : ' active'}`, onclick: () => pick(null) }, 'Live'),
      ...clips.map((clip) => h('button', { type: 'button', class: `chip${view.clip?.id === clip.id ? ' active' : ''}`, onclick: () => pick(clip) }, `${stamp(clip.at, 0).replace(/:\d\d /, ' ')} · ${clip.title}`)),
    );
    const controls = view.clip
      ? h('div', { class: 'cctv-controls' }, playButton, scrub, timeLabel)
      : h('p', { class: 'cctv-note' }, clips.length ? 'Pick a recording to rewind.' : 'No recordings on this camera yet.');
    // A nudge while something in this recording has not been looked at yet.
    const unseen = view.clip?.details.some((d) => run.flags[`detail:${d.id}`] !== true) ?? false;
    redHint = unseen ? h('p', { class: 'cctv-note' }, 'Something in this recording is outlined in red. Tap it.') : null;
    body.replaceChildren(h('div', { class: 'cctv-focus' }, canvas, chips, controls, redHint, detailText));
    syncControls();
  };

  const syncControls = (): void => {
    if (!view.clip) return;
    scrub.max = String(view.clip.seconds);
    scrub.value = String(view.t);
    playButton.textContent = view.playing ? 'Pause' : view.t >= view.clip.seconds ? 'Replay' : 'Play';
    timeLabel.textContent = stamp(view.clip.at, view.t);
  };

  scrub.addEventListener('input', () => {
    view.t = Number(scrub.value);
    view.playing = false;
    syncControls();
  });
  playButton.addEventListener('click', () => {
    if (!view.clip) return;
    if (view.t >= view.clip.seconds) view.t = 0;
    view.playing = !view.playing;
    syncControls();
  });

  const showDetail = (d: Detail): void => {
    const clue = d.clue;
    const isNew = !!clue && !session.run!.clues.includes(clue);
    if (isNew) audio.play('sting');
    // A clue can finish a story step, so it goes through advance.
    advance((run) => {
      const seen = withFlag(run, `detail:${d.id}`, true);
      return clue ? withClue(seen, clue) : seen;
    });
    const card = isNew && clue ? clueFound(clue) : null;
    detailText.replaceChildren(h('strong', {}, d.title), h('p', {}, d.text), ...(card ? [card] : []));
    redHint?.remove();
    detailText.scrollIntoView({ block: 'nearest', behavior: session.calm ? 'auto' : 'smooth' });
  };

  const tapFeed = (canvas: HTMLCanvasElement, event: PointerEvent): void => {
    if (!view.clip) {
      // The live figure on camera 4 cannot be tapped: point the player to the recording.
      if (view.focus !== null && liveFigure(session.run!, view.focus)) {
        detailText.replaceChildren(h('strong', {}, 'It does not move while you watch'), h('p', {}, 'Pick the 3:12 recording below and watch what it was doing.'));
      }
      return;
    }
    const r = canvas.getBoundingClientRect();
    const hit = hitDetail(detailsAt(view.clip, view.t), (event.clientX - r.left) / r.width, (event.clientY - r.top) / r.height);
    if (hit) showDetail(hit);
  };

  const focus = (camera: number): void => {
    view.focus = camera;
    view.clip = null;
    detailText.replaceChildren();
    renderFocus();
  };

  const pick = (clip: Clip | null): void => {
    view.clip = clip;
    view.t = 0;
    view.playing = clip !== null;
    detailText.replaceChildren();
    renderFocus();
  };

  const back = (): void => {
    if (view.focus !== null) {
      view.focus = null;
      view.clip = null;
      view.playing = false;
      renderGrid();
    } else shut();
  };

  const onKey = (event: KeyboardEvent): void => {
    event.stopPropagation();
    if (event.key === 'Escape') {
      event.preventDefault();
      back();
    }
  };

  const shut = (): void => {
    window.cancelAnimationFrame(raf);
    document.removeEventListener('keydown', onKey, true);
    root?.remove();
    root = null;
    setBusy('cctv', false);
  };

  const tick = (now: number): void => {
    const dt = Math.min(0.1, (now - last) / 1000);
    last = now;
    if (view.clip && view.playing) {
      view.t = Math.min(view.clip.seconds, view.t + dt);
      if (view.t >= view.clip.seconds) view.playing = false;
      syncControls();
    }
    for (const canvas of root?.querySelectorAll<HTMLCanvasElement>('canvas') ?? []) {
      const ctx = sizeCanvas(canvas);
      if (!ctx) continue;
      const camera = Number(canvas.dataset.camera);
      drawFeed(ctx, canvas.width, canvas.height, frameFor(camera, view.focus === null));
    }
    raf = window.requestAnimationFrame(tick);
  };

  document.addEventListener('keydown', onKey, true);
  renderGrid();
  raf = window.requestAnimationFrame(tick);
}
