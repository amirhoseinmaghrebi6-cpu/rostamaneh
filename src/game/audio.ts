export type MusicThemeId =
  | 'menu'
  | 'khan1'
  | 'khan2'
  | 'khan3'
  | 'khan4'
  | 'khan5'
  | 'khan6'
  | 'khan7'
  | 'boss';

interface MusicThemeDef {
  stepMs: number;
  melody: number[];
  bass: number[];
  dumSteps: number[];
  bakSteps: number[];
  leadWave: OscillatorType;
  leadFilter: number;
  leadGain: number;
  drumFreq: number;
  drumGain: number;
  bassGain: number;
}

const MUSIC_THEMES: Record<MusicThemeId, MusicThemeDef> = {
  // Noble, dignified Shahnameh overture for Home & Chapter Map
  menu: {
    stepMs: 320,
    melody: [293.66, 0, 329.63, 369.99, 392.0, 0, 369.99, 0, 293.66, 0, 220.0, 0, 293.66, 329.63, 369.99, 0],
    bass: [73.42, 0, 0, 0, 98.0, 0, 0, 0],
    dumSteps: [0, 8],
    bakSteps: [4, 12],
    leadWave: 'triangle',
    leadFilter: 900,
    leadGain: 0.022,
    drumFreq: 105,
    drumGain: 0.04,
    bassGain: 0.03,
  },
  // Khan 1 (بیشهٔ شیران): Warm heroic D Hijaz + Daf 6/8 groove
  khan1: {
    stepMs: 255,
    melody: [293.66, 0, 311.13, 369.99, 392.0, 0, 369.99, 311.13, 293.66, 0, 220.0, 293.66, 369.99, 392.0, 440.0, 0],
    bass: [73.42, 0, 0, 73.42, 92.5, 0, 73.42, 0],
    dumSteps: [0, 3, 8, 11],
    bakSteps: [2, 6, 10, 14],
    leadWave: 'sawtooth',
    leadFilter: 1100,
    leadGain: 0.018,
    drumFreq: 118,
    drumGain: 0.055,
    bassGain: 0.032,
  },
  // Khan 2 (بیابانِ تشنگی): Mysterious shimmering desert mirage (E Phrygian Dominant)
  khan2: {
    stepMs: 290,
    melody: [329.63, 349.23, 0, 415.3, 440.0, 0, 415.3, 349.23, 329.63, 0, 246.94, 0, 349.23, 329.63, 293.66, 0],
    bass: [82.41, 0, 0, 0, 87.31, 0, 82.41, 0],
    dumSteps: [0, 6, 10],
    bakSteps: [3, 7, 12, 15],
    leadWave: 'sine',
    leadFilter: 1400,
    leadGain: 0.024,
    drumFreq: 132,
    drumGain: 0.042,
    bassGain: 0.03,
  },
  // Khan 3 (اژدهای خفته): Heavy volcanic cavern drums & low ominous C minor/Hijaz
  khan3: {
    stepMs: 245,
    melody: [261.63, 0, 277.18, 329.63, 261.63, 0, 196.0, 0, 261.63, 277.18, 329.63, 349.23, 329.63, 0, 261.63, 0],
    bass: [65.41, 65.41, 0, 69.3, 65.41, 0, 49.0, 0],
    dumSteps: [0, 2, 8, 10, 13],
    bakSteps: [4, 7, 12, 15],
    leadWave: 'sawtooth',
    leadFilter: 760,
    leadGain: 0.02,
    drumFreq: 92,
    drumGain: 0.068,
    bassGain: 0.04,
  },
  // Khan 4 (زنِ جادوگر): Enchanted crystalline sorceress arpeggios (A harmonic minor)
  khan4: {
    stepMs: 260,
    melody: [440.0, 523.25, 493.88, 415.3, 440.0, 0, 523.25, 587.33, 659.25, 0, 523.25, 493.88, 440.0, 415.3, 329.63, 0],
    bass: [110.0, 0, 0, 103.83, 110.0, 0, 82.41, 0],
    dumSteps: [0, 8],
    bakSteps: [2, 5, 10, 13, 15],
    leadWave: 'sine',
    leadFilter: 2200,
    leadGain: 0.02,
    drumFreq: 145,
    drumGain: 0.036,
    bassGain: 0.028,
  },
  // Khan 5 (اولادِ دلیر): Fast relentless fortress war march (G Dorian)
  khan5: {
    stepMs: 220,
    melody: [392.0, 392.0, 440.0, 466.16, 392.0, 0, 523.25, 466.16, 440.0, 392.0, 349.23, 392.0, 466.16, 0, 440.0, 0],
    bass: [98.0, 0, 98.0, 0, 116.54, 0, 87.31, 0],
    dumSteps: [0, 4, 8, 12, 14],
    bakSteps: [2, 6, 10, 13, 15],
    leadWave: 'square',
    leadFilter: 920,
    leadGain: 0.011,
    drumFreq: 112,
    drumGain: 0.06,
    bassGain: 0.034,
  },
  // Khan 6 (ارژنگِ دیو): Urgent tense high-speed pulse (F# Phrygian)
  khan6: {
    stepMs: 195,
    melody: [369.99, 392.0, 369.99, 0, 440.0, 392.0, 369.99, 329.63, 369.99, 0, 493.88, 440.0, 392.0, 369.99, 329.63, 0],
    bass: [92.5, 0, 98.0, 0, 92.5, 92.5, 82.41, 0],
    dumSteps: [0, 3, 6, 8, 11, 14],
    bakSteps: [1, 4, 7, 10, 13, 15],
    leadWave: 'sawtooth',
    leadFilter: 1250,
    leadGain: 0.016,
    drumFreq: 100,
    drumGain: 0.058,
    bassGain: 0.034,
  },
  // Khan 7 (دیوِ سپید): Deep icy obsidian finale anthem (D minor / majestic)
  khan7: {
    stepMs: 265,
    melody: [293.66, 0, 440.0, 415.3, 349.23, 0, 329.63, 293.66, 587.33, 0, 523.25, 440.0, 349.23, 329.63, 293.66, 0],
    bass: [73.42, 0, 58.27, 0, 65.41, 0, 55.0, 0],
    dumSteps: [0, 6, 12],
    bakSteps: [4, 10, 14],
    leadWave: 'triangle',
    leadFilter: 1650,
    leadGain: 0.025,
    drumFreq: 86,
    drumGain: 0.062,
    bassGain: 0.04,
  },
  // Boss Battles: Driving high-adrenaline climax drums & fiery Hijaz lead
  boss: {
    stepMs: 175,
    melody: [293.66, 311.13, 369.99, 440.0, 392.0, 369.99, 311.13, 293.66, 587.33, 0, 554.37, 440.0, 369.99, 311.13, 293.66, 0],
    bass: [73.42, 73.42, 77.78, 73.42, 92.5, 92.5, 110.0, 73.42],
    dumSteps: [0, 2, 4, 6, 8, 10, 12, 14],
    bakSteps: [1, 3, 5, 7, 9, 11, 13, 15],
    leadWave: 'sawtooth',
    leadFilter: 1450,
    leadGain: 0.017,
    drumFreq: 108,
    drumGain: 0.065,
    bassGain: 0.036,
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private muted = false;
  private musicMuted = false;
  private musicTimer: number | null = null;
  private musicStep = 0;
  private currentTheme: MusicThemeId = 'menu';

  setMuted(muted: boolean) {
    this.muted = muted;
  }

  isMuted(): boolean {
    return this.muted;
  }

  setMusicMuted(muted: boolean) {
    this.musicMuted = muted;
    if (muted) {
      this.stopMusic();
    } else if (this.ctx && this.ctx.state === 'running') {
      this.startMusic();
    }
  }

  setMusicTheme(theme: MusicThemeId) {
    if (this.currentTheme === theme) return;
    this.currentTheme = theme;
    this.musicStep = 0;
    if (!this.musicMuted && this.musicTimer !== null) {
      this.stopMusic();
      this.startMusic();
    }
  }

  unlock() {
    if (!this.ctx) {
      const AC =
        window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AC) {
        this.ctx = new AC();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    if (!this.musicMuted) {
      this.startMusic();
    }
  }

  /** Lightweight procedural soundtrack switching cleanly across Menu, Khans 1–7, and Boss Fights */
  startMusic() {
    if (this.musicMuted || this.musicTimer !== null || !this.ctx) return;
    const def = MUSIC_THEMES[this.currentTheme];
    this.musicTimer = window.setInterval(() => {
      if (this.musicMuted || !this.ctx || this.ctx.state !== 'running') return;
      const now = this.ctx.currentTime;
      const step16 = this.musicStep % 16;

      // Daf / Tombak drum pattern
      if (def.dumSteps.includes(step16)) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'sine';
        osc.frequency.setValueAtTime(def.drumFreq, now);
        osc.frequency.exponentialRampToValueAtTime(42, now + 0.16);
        g.gain.setValueAtTime(def.drumGain, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.18);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.19);
      } else if (def.bakSteps.includes(step16)) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(def.drumFreq * 2.1, now);
        osc.frequency.exponentialRampToValueAtTime(110, now + 0.06);
        g.gain.setValueAtTime(def.drumGain * 0.45, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.07);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.08);
      }

      // Theme lead motif
      const mFreq = def.melody[step16];
      if (mFreq > 0) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        const filter = this.ctx.createBiquadFilter();
        filter.type = 'lowpass';
        filter.frequency.setValueAtTime(def.leadFilter, now);
        osc.type = def.leadWave;
        osc.frequency.setValueAtTime(mFreq, now);
        g.gain.setValueAtTime(def.leadGain, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + def.stepMs / 1000 * 0.92);
        osc.connect(filter);
        filter.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + def.stepMs / 1000);
      }

      // Low mythic drone bass
      const bFreq = def.bass[step16 % def.bass.length];
      if (bFreq > 0) {
        const osc = this.ctx.createOscillator();
        const g = this.ctx.createGain();
        osc.type = 'triangle';
        osc.frequency.setValueAtTime(bFreq, now);
        g.gain.setValueAtTime(def.bassGain, now);
        g.gain.exponentialRampToValueAtTime(0.001, now + 0.34);
        osc.connect(g);
        g.connect(this.ctx.destination);
        osc.start(now);
        osc.stop(now + 0.35);
      }

      this.musicStep = (this.musicStep + 1) % 32;
    }, def.stepMs);
  }

  stopMusic() {
    if (this.musicTimer !== null) {
      window.clearInterval(this.musicTimer);
      this.musicTimer = null;
    }
  }

  private tone(
    freqStart: number,
    freqEnd: number,
    duration: number,
    type: OscillatorType = 'sine',
    gainVal = 0.14
  ) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const now = this.ctx.currentTime;
    const osc = this.ctx.createOscillator();
    const gain = this.ctx.createGain();
    osc.type = type;
    osc.frequency.setValueAtTime(Math.max(40, freqStart), now);
    osc.frequency.exponentialRampToValueAtTime(Math.max(40, freqEnd), now + duration);
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);
    osc.connect(gain);
    gain.connect(this.ctx.destination);
    osc.start(now);
    osc.stop(now + duration + 0.02);
  }

  private noise(duration: number, gainVal = 0.12, highpass = 900) {
    if (this.muted || !this.ctx || this.ctx.state !== 'running') return;
    const bufferSize = Math.floor(this.ctx.sampleRate * duration);
    const buffer = this.ctx.createBuffer(1, bufferSize, this.ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const src = this.ctx.createBufferSource();
    src.buffer = buffer;

    const filter = this.ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = highpass;

    const gain = this.ctx.createGain();
    const now = this.ctx.currentTime;
    gain.gain.setValueAtTime(gainVal, now);
    gain.gain.exponentialRampToValueAtTime(0.001, now + duration);

    src.connect(filter);
    filter.connect(gain);
    gain.connect(this.ctx.destination);
    src.start(now);
  }

  playSlowMoEnter() {
    this.tone(420, 130, 0.18, 'triangle', 0.08);
  }

  playDash() {
    this.tone(240, 980, 0.12, 'sawtooth', 0.11);
    this.noise(0.09, 0.09, 1400);
  }

  playRicochet(bounceIndex: number) {
    const base = 360 + bounceIndex * 90;
    this.tone(base, base * 1.35, 0.08, 'triangle', 0.12);
  }

  playKill(combo: number) {
    const pitch = Math.min(1200, 440 + combo * 95);
    this.tone(pitch, pitch * 1.5, 0.14, 'sawtooth', 0.13);
    this.tone(pitch * 0.5, 90, 0.16, 'sine', 0.16);
    this.noise(0.11, 0.13, 1800);
  }

  playShieldBounce() {
    this.tone(760, 290, 0.14, 'square', 0.12);
    this.noise(0.07, 0.1, 2400);
  }

  playPortal() {
    this.tone(280, 920, 0.18, 'sine', 0.13);
    this.tone(560, 180, 0.18, 'triangle', 0.09);
  }

  playSwitch() {
    this.tone(520, 880, 0.1, 'square', 0.1);
    this.tone(880, 1180, 0.12, 'sine', 0.1);
  }

  playGlassBreak() {
    this.noise(0.18, 0.16, 2200);
    this.tone(1400, 520, 0.14, 'triangle', 0.09);
  }

  playExplosion() {
    this.tone(140, 42, 0.34, 'sawtooth', 0.2);
    this.noise(0.28, 0.22, 320);
  }

  playBulletSlice() {
    this.tone(920, 1750, 0.08, 'sine', 0.11);
    this.noise(0.06, 0.08, 3000);
  }

  playBossHit() {
    this.tone(220, 75, 0.22, 'sawtooth', 0.18);
    this.tone(660, 440, 0.16, 'square', 0.09);
    this.noise(0.14, 0.14, 1100);
  }

  playDeath() {
    this.tone(280, 55, 0.38, 'sawtooth', 0.18);
    this.noise(0.24, 0.16, 600);
  }

  playHurt() {
    this.tone(190, 72, 0.18, 'sawtooth', 0.16);
    this.noise(0.11, 0.14, 900);
  }

  playHeal() {
    this.tone(520, 880, 0.16, 'sine', 0.13);
    this.tone(780, 1180, 0.22, 'triangle', 0.11);
  }

  playVictory() {
    const notes = [523.25, 659.25, 783.99, 1046.5];
    notes.forEach((n, idx) => {
      if (!this.ctx || this.muted) return;
      const now = this.ctx.currentTime + idx * 0.085;
      const osc = this.ctx.createOscillator();
      const gain = this.ctx.createGain();
      osc.type = 'triangle';
      osc.frequency.setValueAtTime(n, now);
      gain.gain.setValueAtTime(0.12, now);
      gain.gain.exponentialRampToValueAtTime(0.001, now + 0.32);
      osc.connect(gain);
      gain.connect(this.ctx.destination);
      osc.start(now);
      osc.stop(now + 0.34);
    });
  }
}

export const soundEngine = new SoundEngine();
