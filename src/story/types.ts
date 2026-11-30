import type { TextKey, TextRef } from '../i18n/text';

/** Shapes shared by story data and the UI that plays it (the dialogue box accepts these). */

export interface StoryLine {
  /** Who speaks (a speaker key, `sp.*`). Leave out for narration. */
  speaker?: TextKey;
  text: TextRef;
}

export interface StoryChoice {
  id: string;
  label: TextRef;
}
