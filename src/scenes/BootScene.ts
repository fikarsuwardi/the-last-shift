import Phaser from 'phaser';
import { SCENES } from '../config';
import { paintAllArt } from '../art/textures';
import { tr } from '../i18n/text';
import { session } from '../systems/session';

/**
 * Paints the placeholder art into textures (src/art/textures.ts), then opens the title screen.
 * Real art can later be loaded here under the same keys.
 */
export class BootScene extends Phaser.Scene {
  constructor() {
    super(SCENES.boot);
  }

  create(): void {
    paintAllArt(this.textures, (key) => tr(session.lang, key));
    this.scene.start(SCENES.title);
  }
}
