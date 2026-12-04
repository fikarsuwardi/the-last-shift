import type { TextKey } from './i18n/text';
import type { LocationId } from './store/hotspots';
import type { ChapterId, RoomId } from './systems/runState';

/**
 * Typed events between the Phaser scenes and the HTML UI. Scenes emit what the player did on
 * the canvas; the UI emits what the player chose in menus. Neither side reaches into the other.
 */
export interface BridgeEvents {
  /** The player tapped an object on the canvas. */
  inspect: { id: string };
  /** The pointer is over an object (desktop), or left it (null). Client coordinates. */
  hover: { name: TextKey; seen: boolean; x: number; y: number } | null;
  /** Navigation bar: Counter or Back Room. The store pans or enters; the back room leaves. */
  focus: { location: LocationId };
  /** Go through a door to another room. */
  enterRoom: { room: RoomId };
  /** A visual effect in the current room (skipped when calm). */
  fx: { kind: 'flicker' };
  /** Title menu and pause menu. */
  /** A new run of a chapter (New Game, Chapter 2, Replay). */
  newGame: { chapter: ChapterId };
  continueGame: undefined;
  quitToTitle: undefined;
}

type Handler<T> = (payload: T) => void;

class Bridge {
  private handlers = new Map<keyof BridgeEvents, Set<Handler<never>>>();

  on<K extends keyof BridgeEvents>(event: K, handler: Handler<BridgeEvents[K]>): () => void {
    let set = this.handlers.get(event);
    if (!set) {
      set = new Set();
      this.handlers.set(event, set);
    }
    set.add(handler as Handler<never>);
    return () => set.delete(handler as Handler<never>);
  }

  emit<K extends keyof BridgeEvents>(event: K, ...payload: BridgeEvents[K] extends undefined ? [] : [BridgeEvents[K]]): void {
    for (const handler of this.handlers.get(event) ?? []) (handler as Handler<BridgeEvents[K] | undefined>)(payload[0]);
  }
}

export const bridge = new Bridge();
