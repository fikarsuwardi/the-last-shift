import type { AmbienceId, CueId } from './cues';

/**
 * All sound in the game, made with the Web Audio API: no files to download, nothing licensed.
 * Nothing is created or played before the player's first tap or key press (browsers require it,
 * and the game should never start making noise on its own). The background is four loops whose
 * levels move with the place: rain, rain through a wall, the store's electrical hum, the fridge.
 * Sound cues are short one-shots, always paired with a caption on screen.
 */

type Layer = 'rain' | 'muffled' | 'hum' | 'fridge';

/** How much of each loop plays in each place (0 to 1). */
const MIX: Record<AmbienceId, Record<Layer, number>> = {
  title: { rain: 1, muffled: 0, hum: 0, fridge: 0 },
  store: { rain: 0.55, muffled: 0, hum: 1, fridge: 1 },
  backroom: { rain: 0, muffled: 1, hum: 0.5, fridge: 0 },
  quiet: { rain: 0.4, muffled: 0, hum: 0, fridge: 0 },
};

export interface SoundSettings {
  enabled: boolean;
  /** 0 to 1. */
  volume: number;
  /** Streamer Mode: quieter background, louder cues. */
  streamer: boolean;
}

interface ToneOptions {
  type?: OscillatorType;
  gain: number;
  attack?: number;
  /** Glide to this frequency by the end. */
  to?: number;
  filter?: { type: BiquadFilterType; freq: number; q?: number };
}

interface NoiseOptions {
  filter: BiquadFilterType;
  freq: number;
  q?: number;
  gain: number;
  attack?: number;
  /** Sweep the filter to this frequency by the end. */
  sweepTo?: number;
}

class SoundEngine {
  private ctx: AudioContext | null = null;
  private master: GainNode | null = null;
  private background: GainNode | null = null;
  private cues: GainNode | null = null;
  private layers = new Map<Layer, GainNode>();
  private noise: AudioBuffer | null = null;
  private place: AmbienceId = 'quiet';
  private settings: SoundSettings = { enabled: true, volume: 0.7, streamer: false };
  private armed = false;

  /** Waits for the first tap or key press, then starts. Call once at startup. */
  arm(): void {
    if (this.armed || typeof window === 'undefined') return;
    this.armed = true;
    const events = ['pointerdown', 'keydown', 'touchend'] as const;
    const unlock = (): void => {
      this.start();
      if (this.ctx) for (const e of events) window.removeEventListener(e, unlock, true);
    };
    for (const e of events) window.addEventListener(e, unlock, true);
    // No sound from a tab in the background.
    document.addEventListener('visibilitychange', () => this.syncRunning());
  }

  applySettings(settings: SoundSettings): void {
    this.settings = settings;
    this.syncLevels();
    this.syncRunning();
  }

  /** The place the player is in: the loops fade over a second or two. */
  setAmbience(place: AmbienceId): void {
    this.place = place;
    this.syncLayers();
  }

  play(cue: CueId): void {
    const ctx = this.ctx;
    if (!ctx || !this.settings.enabled || ctx.state !== 'running') return;
    const t = ctx.currentTime + 0.02;
    try {
      this.cue(cue, t);
    } catch {
      // A sound that cannot play is never worth breaking the game for.
    }
  }

  // Setup.

  private start(): void {
    if (this.ctx) {
      this.syncRunning();
      return;
    }
    const Ctor = window.AudioContext ?? (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
    if (!Ctor) return;
    try {
      this.ctx = new Ctor();
    } catch {
      return;
    }
    const ctx = this.ctx;
    this.master = ctx.createGain();
    this.master.connect(ctx.destination);
    this.background = ctx.createGain();
    this.background.connect(this.master);
    this.cues = ctx.createGain();
    this.cues.connect(this.master);
    this.noise = this.makeNoise(ctx, 3);
    this.buildLayers(ctx);
    this.syncLevels();
    this.syncLayers();
    this.syncRunning();
  }

  private makeNoise(ctx: AudioContext, seconds: number): AudioBuffer {
    const buffer = ctx.createBuffer(1, Math.floor(ctx.sampleRate * seconds), ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < data.length; i++) data[i] = Math.random() * 2 - 1;
    return buffer;
  }

  private loopNoise(ctx: AudioContext): AudioBufferSourceNode {
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    src.loop = true;
    src.start(0, Math.random() * 2.5);
    return src;
  }

  private filter(ctx: AudioContext, type: BiquadFilterType, freq: number, q = 0.7): BiquadFilterNode {
    const f = ctx.createBiquadFilter();
    f.type = type;
    f.frequency.value = freq;
    f.Q.value = q;
    return f;
  }

  private layerOut(ctx: AudioContext, layer: Layer, level: number): GainNode {
    const out = ctx.createGain();
    out.gain.value = 0;
    const trim = ctx.createGain();
    trim.gain.value = level;
    out.connect(trim);
    trim.connect(this.background!);
    this.layers.set(layer, out);
    return out;
  }

  private buildLayers(ctx: AudioContext): void {
    // Rain on the glass: bright, wide noise.
    const rain = this.layerOut(ctx, 'rain', 0.2);
    this.loopNoise(ctx).connect(this.filter(ctx, 'highpass', 450)).connect(this.filter(ctx, 'lowpass', 5200)).connect(rain);
    // Rain heard through the back room wall: dull.
    const muffled = this.layerOut(ctx, 'muffled', 0.4);
    this.loopNoise(ctx).connect(this.filter(ctx, 'lowpass', 420)).connect(muffled);
    // The store's electrical hum: mains tone and two harmonics.
    const hum = this.layerOut(ctx, 'hum', 1);
    for (const [freq, level] of [[60, 0.04], [120, 0.028], [180, 0.01]] as const) {
      const osc = ctx.createOscillator();
      osc.frequency.value = freq;
      const g = ctx.createGain();
      g.gain.value = level;
      osc.connect(g).connect(hum);
      osc.start();
    }
    // The fridge compressor: a low rumble that slowly swells and settles.
    const fridge = this.layerOut(ctx, 'fridge', 0.55);
    const swell = ctx.createGain();
    swell.gain.value = 0.75;
    const lfo = ctx.createOscillator();
    lfo.frequency.value = 0.07;
    const depth = ctx.createGain();
    depth.gain.value = 0.25;
    lfo.connect(depth).connect(swell.gain);
    lfo.start();
    this.loopNoise(ctx).connect(this.filter(ctx, 'lowpass', 150)).connect(swell).connect(fridge);
  }

  private syncLevels(): void {
    const ctx = this.ctx;
    if (!ctx || !this.master || !this.background || !this.cues) return;
    const { enabled, volume, streamer } = this.settings;
    const now = ctx.currentTime;
    this.master.gain.setTargetAtTime(enabled ? Math.max(0, Math.min(1, volume)) : 0, now, 0.05);
    this.background.gain.setTargetAtTime(streamer ? 0.35 : 0.6, now, 0.2);
    this.cues.gain.setTargetAtTime(streamer ? 1 : 0.75, now, 0.05);
  }

  private syncLayers(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const mix = MIX[this.place];
    for (const [layer, node] of this.layers) node.gain.setTargetAtTime(mix[layer], ctx.currentTime, 0.6);
  }

  private syncRunning(): void {
    const ctx = this.ctx;
    if (!ctx) return;
    const want = this.settings.enabled && !document.hidden;
    if (want && ctx.state === 'suspended') void ctx.resume().catch(() => undefined);
    if (!want && ctx.state === 'running') void ctx.suspend().catch(() => undefined);
  }

  // Building blocks.

  private tone(freq: number, start: number, dur: number, o: ToneOptions): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = o.type ?? 'sine';
    osc.frequency.setValueAtTime(freq, start);
    if (o.to) osc.frequency.exponentialRampToValueAtTime(o.to, start + dur);
    const env = ctx.createGain();
    const attack = o.attack ?? 0.005;
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(o.gain, start + attack);
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    let node: AudioNode = osc;
    if (o.filter) node = node.connect(this.filter(ctx, o.filter.type, o.filter.freq, o.filter.q));
    node.connect(env).connect(this.cues!);
    osc.start(start);
    osc.stop(start + dur + 0.05);
  }

  private burst(start: number, dur: number, o: NoiseOptions): void {
    const ctx = this.ctx!;
    const src = ctx.createBufferSource();
    src.buffer = this.noise;
    const f = this.filter(ctx, o.filter, o.freq, o.q);
    if (o.sweepTo) {
      f.frequency.setValueAtTime(o.freq, start);
      f.frequency.exponentialRampToValueAtTime(o.sweepTo, start + dur);
    }
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, start);
    env.gain.linearRampToValueAtTime(o.gain, start + (o.attack ?? 0.004));
    env.gain.exponentialRampToValueAtTime(0.0001, start + dur);
    src.connect(f).connect(env).connect(this.cues!);
    src.start(start, Math.random() * 2);
    src.stop(start + dur + 0.05);
  }

  /** A tone switched on and off in a pattern (a phone vibrating, a tube light failing). */
  private gated(freq: number, start: number, pattern: [number, number][], o: ToneOptions): void {
    const ctx = this.ctx!;
    const osc = ctx.createOscillator();
    osc.type = o.type ?? 'square';
    osc.frequency.value = freq;
    const env = ctx.createGain();
    env.gain.setValueAtTime(0, start);
    let end = start;
    for (const [on, off] of pattern) {
      env.gain.setValueAtTime(o.gain, start + on);
      env.gain.setValueAtTime(0, start + off);
      end = Math.max(end, start + off);
    }
    let node: AudioNode = osc;
    if (o.filter) node = node.connect(this.filter(ctx, o.filter.type, o.filter.freq, o.filter.q));
    node.connect(env).connect(this.cues!);
    osc.start(start);
    osc.stop(end + 0.05);
  }

  private bell(freq: number, start: number, level: number): void {
    this.tone(freq, start, 1.5, { gain: level });
    this.tone(freq * 2.76, start, 0.45, { gain: level * 0.18 });
    this.tone(freq * 5.4, start, 0.18, { gain: level * 0.06 });
  }

  // The sounds.

  private cue(cue: CueId, t: number): void {
    switch (cue) {
      case 'chime':
        this.bell(1318.5, t, 0.2);
        this.bell(1046.5, t + 0.32, 0.18);
        return;
      case 'beep':
        this.tone(1760, t, 0.1, { type: 'square', gain: 0.045, filter: { type: 'lowpass', freq: 4000 } });
        return;
      case 'register':
        this.tone(1320, t, 0.07, { type: 'square', gain: 0.035, filter: { type: 'lowpass', freq: 3500 } });
        this.tone(990, t + 0.09, 0.09, { type: 'square', gain: 0.035, filter: { type: 'lowpass', freq: 3500 } });
        this.burst(t + 0.22, 0.16, { filter: 'lowpass', freq: 300, gain: 0.6 });
        this.tone(85, t + 0.22, 0.22, { gain: 0.3 });
        return;
      case 'printer':
        this.tone(95, t, 1.7, { type: 'sawtooth', gain: 0.03, attack: 0.08, filter: { type: 'lowpass', freq: 420 } });
        for (let i = 0; i < 18; i++) this.burst(t + 0.05 + i * 0.088, 0.03, { filter: 'bandpass', freq: 2600, q: 1.4, gain: 0.3 });
        return;
      case 'buzz':
        for (const s of [0, 0.55]) {
          const pattern: [number, number][] = [];
          for (let k = 0; k < 9; k++) pattern.push([s + k * 0.04, s + k * 0.04 + 0.025]);
          this.gated(150, t, pattern, { type: 'square', gain: 0.09, filter: { type: 'lowpass', freq: 380 } });
        }
        return;
      case 'ring':
        for (const r of [0, 0.95]) for (let i = 0; i < 8; i++) this.tone(i % 2 ? 1480 : 1175, t + r + i * 0.055, 0.06, { gain: 0.06 });
        return;
      case 'static':
        this.burst(t, 0.6, { filter: 'bandpass', freq: 3200, q: 0.7, gain: 0.35 });
        for (let i = 0; i < 7; i++) this.burst(t + Math.random() * 0.55, 0.02, { filter: 'highpass', freq: 5000, gain: 0.5 });
        return;
      case 'flicker':
        this.gated(100, t, [[0, 0.07], [0.15, 0.2]], { type: 'sawtooth', gain: 0.05, filter: { type: 'bandpass', freq: 1300, q: 2 } });
        return;
      case 'sting':
        for (const f of [55, 58.27, 110]) this.tone(f, t, 4.2, { gain: 0.11, attack: 1.2 });
        this.tone(1760, t + 0.4, 3.2, { gain: 0.014, attack: 0.8 });
        this.tone(1864.7, t + 0.4, 3.2, { gain: 0.011, attack: 0.8 });
        return;
      case 'brakes':
        this.burst(t, 1.4, { filter: 'bandpass', freq: 2600, q: 4, gain: 0.7, attack: 0.05, sweepTo: 850 });
        this.tone(1900, t, 1.25, { type: 'sawtooth', gain: 0.02, attack: 0.05, to: 1300, filter: { type: 'bandpass', freq: 1800, q: 3 } });
        return;
      case 'glass':
        this.tone(70, t, 0.55, { gain: 0.35 });
        this.burst(t, 0.3, { filter: 'lowpass', freq: 420, gain: 0.55 });
        for (let i = 0; i < 16; i++) this.burst(t + Math.random() * 0.75, 0.03 + Math.random() * 0.06, { filter: 'highpass', freq: 3400, gain: 0.35 + Math.random() * 0.35 });
        return;
      case 'ending-prevented':
        for (const f of [130.81, 164.81, 196, 261.63]) this.tone(f, t, 6, { gain: 0.055, attack: 1.6 });
        this.tone(523.25, t + 0.8, 5, { type: 'triangle', gain: 0.02, attack: 1.2 });
        return;
      case 'ending-failed':
        for (const f of [110, 111.3, 130.81, 164.81]) this.tone(f, t, 6.5, { gain: 0.06, attack: 2 });
        return;
      case 'ending-loop':
        this.tone(220, t, 3.6, { gain: 0.05, attack: 0.8, to: 440 });
        this.tone(330, t, 3.6, { gain: 0.03, attack: 0.8, to: 660 });
        this.bell(1318.5, t + 3.4, 0.16);
        this.bell(1046.5, t + 3.72, 0.14);
        return;
      case 'ending-secret':
        // A warm open chord, then three bells climbing: the night lets go.
        for (const f of [146.83, 220, 293.66, 369.99]) this.tone(f, t, 6.5, { gain: 0.05, attack: 1.4 });
        this.bell(1174.66, t + 1.2, 0.12);
        this.bell(1479.98, t + 1.6, 0.11);
        this.bell(1760, t + 2, 0.1);
        return;
      case 'ending-again':
        // Like the loop, but lower: the night falls back to the start.
        this.tone(330, t, 3.4, { gain: 0.05, attack: 0.6, to: 165 });
        this.tone(220, t, 3.4, { gain: 0.03, attack: 0.6, to: 110 });
        this.bell(1046.5, t + 3.2, 0.14);
        this.bell(1046.5, t + 3.52, 0.12);
        return;
      case 'ending-ordinary':
        // A plain major chord, nothing more.
        for (const f of [174.61, 220, 261.63]) this.tone(f, t, 5.5, { gain: 0.05, attack: 1.4 });
        return;
      case 'ending-oranges':
        // Warm and open, then two soft bells: two oranges.
        for (const f of [130.81, 196, 261.63, 329.63]) this.tone(f, t, 7, { gain: 0.05, attack: 1.8 });
        this.bell(1318.5, t + 1.6, 0.11);
        this.bell(1567.98, t + 2.2, 0.1);
        return;
    }
  }
}

/** The game's one sound engine. (Not named `sound`: that is a Phaser scene property.) */
export const audio = new SoundEngine();
