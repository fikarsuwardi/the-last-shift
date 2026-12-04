/**
 * Names of every sound in the game. Pure (no audio code), so story data can name a sound for a
 * beat. The sounds themselves are made in src/audio/sound.ts; real recordings can replace any of
 * them later under the same name.
 */

export type CueId =
  | 'chime'
  | 'beep'
  | 'register'
  | 'printer'
  | 'buzz'
  | 'ring'
  | 'static'
  | 'flicker'
  | 'sting'
  | 'brakes'
  | 'glass'
  | 'ending-prevented'
  | 'ending-failed'
  | 'ending-loop'
  | 'ending-secret'
  | 'ending-again'
  | 'ending-ordinary'
  | 'ending-oranges';

/** Background loops per place: the title street, the store, the back room, or quiet. */
export type AmbienceId = 'title' | 'store' | 'backroom' | 'quiet';
