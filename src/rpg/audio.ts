export type SfxName =
  | 'slash'
  | 'heavySlash'
  | 'blast'
  | 'flame'
  | 'dodge'
  | 'shield'
  | 'hit'
  | 'hurt'
  | 'pickup'
  | 'craft'
  | 'breakthrough'
  | 'bossVictory';

export type BgmMood = 'town' | 'wild' | 'boss' | 'silent';

const MUTE_KEY = 'doupo_rpg_muted';

const PENTATONIC: Record<Exclude<BgmMood, 'silent'>, number[]> = {
  town: [261.63, 293.66, 329.63, 392.0, 440.0, 523.25],
  wild: [220.0, 261.63, 293.66, 329.63, 392.0, 440.0],
  boss: [196.0, 233.08, 261.63, 293.66, 349.23, 392.0],
};

export class RpgAudio {
  private ctx: AudioContext | null = null;
  private muted: boolean;
  private mood: BgmMood = 'silent';
  private bgmTimer: number | null = null;
  private stepIdx = 0;

  constructor() {
    try {
      this.muted = localStorage.getItem(MUTE_KEY) === '1';
    } catch {
      this.muted = false;
    }
  }

  get isMuted(): boolean {
    return this.muted;
  }

  unlock() {
    if (this.muted) return;
    try {
      const AC =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext?: typeof AudioContext }).webkitAudioContext;
      if (!AC) return;
      if (!this.ctx) this.ctx = new AC();
      if (this.ctx.state === 'suspended') {
        void this.ctx.resume().catch(() => {});
      }
    } catch {
      /* ignore audio unlock errors on headless browsers */
    }
  }

  toggleMute(): boolean {
    this.muted = !this.muted;
    try {
      localStorage.setItem(MUTE_KEY, this.muted ? '1' : '0');
    } catch {
      /* ignore storage errors */
    }
    if (this.muted) {
      this.stopBgm();
    } else {
      this.unlock();
      if (this.mood !== 'silent') this.startBgmLoop();
    }
    return this.muted;
  }

  setBgm(mood: BgmMood) {
    if (this.mood === mood) return;
    this.mood = mood;
    this.stopBgm();
    if (mood !== 'silent' && !this.muted) {
      this.startBgmLoop();
    }
  }

  private startBgmLoop() {
    if (this.bgmTimer !== null || this.mood === 'silent') return;
    const tempo = this.mood === 'boss' ? 320 : this.mood === 'wild' ? 520 : 680;
    const pattern = this.mood === 'boss' ? [0, 2, 1, 4, 0, 3, 2, 5] : [0, 2, 3, 4, 2, 1, 3, 0];
    this.bgmTimer = window.setInterval(() => {
      if (this.muted || this.mood === 'silent' || !this.ctx || this.ctx.state !== 'running') return;
      const scale = PENTATONIC[this.mood];
      const freq = scale[pattern[this.stepIdx % pattern.length]];
      this.stepIdx += 1;
      this.tone(freq, this.mood === 'boss' ? 'triangle' : 'sine', this.mood === 'boss' ? 0.16 : 0.24, 0.025);
    }, tempo);
  }

  private stopBgm() {
    if (this.bgmTimer !== null) {
      window.clearInterval(this.bgmTimer);
      this.bgmTimer = null;
    }
  }

  dispose() {
    this.stopBgm();
    try {
      void this.ctx?.close().catch(() => {});
    } catch {
      /* ignore */
    }
    this.ctx = null;
  }

  vibrate(pattern: number | number[]) {
    if (this.muted) return;
    try {
      navigator.vibrate?.(pattern);
    } catch {
      /* ignore unsupported vibration */
    }
  }

  private tone(
    freq: number,
    type: OscillatorType,
    dur: number,
    vol = 0.08,
    endFreq?: number,
    delay = 0,
  ) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    try {
      const t0 = this.ctx.currentTime + delay;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = type;
      osc.frequency.setValueAtTime(freq, t0);
      if (endFreq !== undefined) {
        osc.frequency.exponentialRampToValueAtTime(Math.max(20, endFreq), t0 + dur);
      }
      gain.gain.setValueAtTime(0.0001, t0);
      gain.gain.linearRampToValueAtTime(vol, t0 + 0.01);
      gain.gain.exponentialRampToValueAtTime(0.0001, t0 + dur);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(t0);
      osc.stop(t0 + dur + 0.02);
    } catch {
      /* ignore transient synth errors */
    }
  }

  play(sfx: SfxName) {
    this.unlock();
    if (this.muted) return;
    switch (sfx) {
      case 'slash':
        this.tone(420, 'triangle', 0.09, 0.08, 130);
        break;
      case 'heavySlash':
        this.tone(320, 'sawtooth', 0.14, 0.09, 80);
        this.vibrate(24);
        break;
      case 'blast':
        this.tone(180, 'sawtooth', 0.22, 0.11, 55);
        this.tone(90, 'square', 0.18, 0.06, 40, 0.03);
        this.vibrate(38);
        break;
      case 'flame':
        this.tone(520, 'triangle', 0.24, 0.09, 260);
        this.tone(780, 'sine', 0.3, 0.06, 420, 0.05);
        this.vibrate([20, 30, 30]);
        break;
      case 'dodge':
        this.tone(660, 'sine', 0.1, 0.06, 980);
        break;
      case 'shield':
        this.tone(330, 'triangle', 0.18, 0.08, 660);
        this.tone(523.25, 'sine', 0.22, 0.05, 783.99, 0.05);
        this.vibrate(18);
        break;
      case 'hit':
        this.tone(240, 'square', 0.06, 0.05, 110);
        this.vibrate(12);
        break;
      case 'hurt':
        this.tone(150, 'sawtooth', 0.15, 0.09, 65);
        this.vibrate(45);
        break;
      case 'pickup':
        this.tone(660, 'sine', 0.07, 0.06, 880);
        this.tone(880, 'sine', 0.09, 0.05, 1046.5, 0.04);
        break;
      case 'craft':
        this.tone(440, 'triangle', 0.12, 0.07, 660);
        this.tone(660, 'triangle', 0.16, 0.07, 880, 0.08);
        break;
      case 'breakthrough':
        [261.63, 329.63, 392.0, 523.25, 659.25].forEach((f, i) => {
          this.tone(f, 'triangle', 0.24, 0.09, f * 1.03, i * 0.08);
        });
        this.vibrate([30, 40, 60]);
        break;
      case 'bossVictory':
        [392.0, 523.25, 659.25, 783.99, 1046.5].forEach((f, i) => {
          this.tone(f, 'triangle', 0.3, 0.1, undefined, i * 0.1);
        });
        this.vibrate([40, 40, 80, 40, 100]);
        break;
    }
  }
}
