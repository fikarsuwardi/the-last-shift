import { DEBUG } from '../config';
import { ASK_DELAY_MS, GEO_OPTIONS, loadAnswer, locationBody, saveAnswer, sendLocation, shouldAsk, shouldSendLocation, type LocationAnswer } from '../location';
import { deviceId } from '../visitLog';
import { byId, h } from './dom';
import { t } from './text';

/** A tap that lands right as the card appears (meant for what was there) is ignored. */
const GUARD_MS = 350;

let scheduled = false;

/** After "Sure": the browser asks for its permission; a position goes out once (live site only). */
function locate(): void {
  try {
    navigator.geolocation.getCurrentPosition(
      (position) => {
        const body = locationBody(deviceId(), position.coords);
        if (body && shouldSendLocation(location.hostname, DEBUG, import.meta.env.DEV)) void sendLocation(body, fetch);
      },
      () => undefined,
      GEO_OPTIONS,
    );
  } catch {
    // The location is optional.
  }
}

function show(): void {
  if (loadAnswer() !== null) return;
  const shownAt = Date.now();
  const card = h('div', { class: 'location-card', role: 'group', 'aria-label': t('loc.ask') });
  const answer = (choice: LocationAnswer) => {
    if (Date.now() - shownAt < GUARD_MS) return;
    saveAnswer(choice);
    card.remove();
    if (choice === 'yes') locate();
  };
  card.append(
    h('p', {}, t('loc.ask')),
    h(
      'div',
      { class: 'location-actions' },
      h('button', { type: 'button', class: 'button', onclick: () => answer('no') }, t('loc.no')),
      h('button', { type: 'button', class: 'button primary', onclick: () => answer('yes') }, t('loc.yes')),
    ),
  );
  byId('stage').append(card);
}

/**
 * The small card asking for a rough location (see `src/location.ts`): once per page load, a little
 * after the first run starts, until the player answers. It sits at the top of the stage (the
 * dialogue box is at the bottom) and never blocks the game; the game never waits for it.
 */
export function scheduleLocationCard(): void {
  if (scheduled) return;
  scheduled = true;
  if (!shouldAsk(location.hostname, 'geolocation' in navigator, loadAnswer())) return;
  window.setTimeout(show, ASK_DELAY_MS);
}
