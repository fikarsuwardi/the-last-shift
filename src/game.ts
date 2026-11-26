import Phaser from 'phaser';
import { RENDER_SCALE } from './config';
import { BackRoomScene } from './scenes/BackRoomScene';
import { BootScene } from './scenes/BootScene';
import { StoreScene } from './scenes/StoreScene';
import { TitleScene } from './scenes/TitleScene';

/**
 * Phaser draws the store; the HTML around it (src/ui) draws the text. The canvas size is managed
 * by src/display.ts: it renders at RENDER_SCALE and is shown at CSS size (zoom 1 / RENDER_SCALE).
 */
export function createGame(parent: HTMLElement): Phaser.Game {
  return new Phaser.Game({
    type: Phaser.AUTO,
    parent,
    backgroundColor: '#101B2D',
    banner: false,
    disableContextMenu: true,
    scale: {
      mode: Phaser.Scale.NONE,
      width: Math.max(1, Math.round(parent.clientWidth * RENDER_SCALE)),
      height: Math.max(1, Math.round(parent.clientHeight * RENDER_SCALE)),
      zoom: 1 / RENDER_SCALE,
    },
    input: {
      activePointers: 2,
    },
    render: {
      antialias: true,
    },
    // Audio arrives in Milestone 6 (our own Web Audio, nothing before the first tap).
    audio: {
      noAudio: true,
    },
    scene: [BootScene, TitleScene, StoreScene, BackRoomScene],
  });
}
