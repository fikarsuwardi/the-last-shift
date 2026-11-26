/** Shapes shared by story data and the UI that plays it (the dialogue box accepts these). */

export interface StoryLine {
  /** Who speaks. Leave out for narration. */
  speaker?: string;
  text: string;
}

export interface StoryChoice {
  id: string;
  label: string;
}
