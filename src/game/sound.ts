/**
 * 完全フロントエンド完結の Web Audio API ベース RPG BGM & SE エンジン。
 * 外部音声ファイル不要で、シーンに応じた複数トラック（王宮/城門/迷宮/戦闘/魔王戦/勝利/敗北）を
 * シームレスにループ演奏し、遭遇・アイテム獲得・隠し通路開通・SOSなどのSEも鳴らす。
 */

export type BgmTrack =
  | 'NONE'
  | 'LOBBY'
  | 'GATE_INTRO'
  | 'EXPLORING'
  | 'EXPLORING_LATE'
  | 'COMBAT'
  | 'BOSS_BATTLE'
  | 'VICTORY'
  | 'DEFEAT';

interface TrackScore {
  bpm: number;
  leadWave: OscillatorType;
  bassWave: OscillatorType;
  leadGain: number;
  bassGain: number;
  arpGain: number;
  drums: boolean;
  /** 16分音符または8分音符ステップのMIDIノート配列 (null = 休符) */
  lead: Array<number | null>;
  bass: Array<number | null>;
  arp: Array<number | null>;
}

function midiToFreq(midi: number): number {
  return 440 * Math.pow(2, (midi - 69) / 12);
}

// === 各シーンのオリジナルRPG楽曲スコア（8分音符単位 32ステップループ） ===
const SCORES: Record<Exclude<BgmTrack, 'NONE'>, TrackScore> = {
  // 王宮・作戦会議（堂々としつつ少しコミカルな王宮マーチ / Cメジャー）
  LOBBY: {
    bpm: 112,
    leadWave: 'triangle',
    bassWave: 'triangle',
    leadGain: 0.14,
    bassGain: 0.13,
    arpGain: 0.06,
    drums: false,
    lead: [
      72, null, 76, 79, 84, null, 79, null,
      81, 79, 76, 72, 74, null, null, null,
      74, null, 77, 81, 83, null, 79, null,
      76, 74, 72, 74, 72, null, null, null,
    ],
    bass: [
      48, null, 55, null, 48, null, 55, null,
      53, null, 48, null, 50, null, 55, null,
      50, null, 57, null, 55, null, 47, null,
      48, null, 55, null, 48, null, null, null,
    ],
    arp: [
      60, 64, 67, 64, 60, 64, 67, 64,
      65, 69, 72, 69, 62, 67, 71, 67,
      62, 65, 69, 65, 59, 62, 67, 62,
      60, 64, 67, 72, 67, 64, 60, null,
    ],
  },

  // 魔王城・大城門開門ファンファーレ（重厚＆勇壮）
  GATE_INTRO: {
    bpm: 120,
    leadWave: 'sawtooth',
    bassWave: 'sawtooth',
    leadGain: 0.12,
    bassGain: 0.14,
    arpGain: 0.06,
    drums: true,
    lead: [
      62, null, 62, 62, 69, null, null, null,
      67, null, 65, 64, 62, null, 69, null,
      74, null, 74, 74, 76, null, 77, null,
      81, null, null, null, 74, null, null, null,
    ],
    bass: [
      38, 38, 38, null, 45, 45, 45, null,
      43, null, 41, null, 38, null, 45, null,
      50, 50, 50, null, 48, null, 46, null,
      45, 45, 45, 45, 50, null, null, null,
    ],
    arp: [
      50, 53, 57, 62, 57, 53, 50, 57,
      55, 58, 62, 55, 50, 53, 57, 62,
      50, 57, 62, 65, 60, 64, 67, 60,
      57, 61, 64, 69, 62, 65, 69, 74,
    ],
  },

  // 100×100 大迷宮探索（ミステリアスでワクワクするダンジョン曲 / Dマイナー）
  EXPLORING: {
    bpm: 118,
    leadWave: 'triangle',
    bassWave: 'triangle',
    leadGain: 0.13,
    bassGain: 0.14,
    arpGain: 0.06,
    drums: true,
    lead: [
      62, null, 65, null, 69, 67, 65, 64,
      62, null, 57, null, 60, null, null, null,
      62, null, 65, 69, 70, null, 69, 67,
      69, null, 64, null, 62, null, null, null,
    ],
    bass: [
      38, null, 45, null, 38, null, 45, null,
      41, null, 48, null, 43, null, 45, null,
      46, null, 53, null, 43, null, 50, null,
      45, null, 40, null, 38, null, 45, null,
    ],
    arp: [
      50, 57, 62, 57, 50, 57, 62, 57,
      53, 57, 60, 57, 55, 60, 64, 60,
      58, 62, 65, 62, 55, 58, 62, 58,
      57, 61, 64, 61, 50, 57, 62, 57,
    ],
  },

  // 終盤テンポアップ探索（3:30〜 緊張感MAX）
  EXPLORING_LATE: {
    bpm: 138,
    leadWave: 'square',
    bassWave: 'sawtooth',
    leadGain: 0.09,
    bassGain: 0.12,
    arpGain: 0.055,
    drums: true,
    lead: [
      62, 65, 69, null, 70, 69, 65, 64,
      62, null, 69, 67, 65, 64, 62, null,
      70, null, 69, 67, 69, null, 65, 64,
      61, 64, 69, 73, 74, null, null, null,
    ],
    bass: [
      38, 38, 45, 38, 38, 38, 45, 38,
      41, 41, 48, 41, 43, 43, 45, 43,
      46, 46, 53, 46, 43, 43, 50, 43,
      45, 45, 49, 45, 38, 38, 45, 38,
    ],
    arp: [
      50, 53, 57, 62, 50, 53, 57, 62,
      53, 57, 60, 65, 55, 58, 62, 67,
      58, 62, 65, 70, 55, 58, 62, 67,
      57, 61, 64, 69, 50, 53, 57, 62,
    ],
  },

  // 魔物遭遇・通常＆強敵バトル（疾走感ある戦闘BGM / Eマイナー）
  COMBAT: {
    bpm: 152,
    leadWave: 'square',
    bassWave: 'sawtooth',
    leadGain: 0.095,
    bassGain: 0.13,
    arpGain: 0.055,
    drums: true,
    lead: [
      64, 67, 71, null, 71, 72, 71, 67,
      69, null, 67, 66, 64, null, 59, null,
      64, 67, 71, 74, 76, null, 74, 72,
      71, 69, 67, 66, 64, null, null, null,
    ],
    bass: [
      40, 40, 47, 40, 40, 40, 47, 40,
      43, 43, 50, 43, 45, 45, 47, 45,
      48, 48, 55, 48, 47, 47, 54, 47,
      45, 45, 47, 47, 40, 40, 47, 40,
    ],
    arp: [
      52, 55, 59, 64, 52, 55, 59, 64,
      55, 59, 62, 67, 57, 60, 64, 69,
      60, 64, 67, 72, 59, 63, 66, 71,
      57, 60, 64, 59, 52, 55, 59, 64,
    ],
  },

  // 魔王ヴァルゴス最終決戦（壮大ラスボス戦 / F#マイナー〜激しい旋律）
  BOSS_BATTLE: {
    bpm: 164,
    leadWave: 'sawtooth',
    bassWave: 'sawtooth',
    leadGain: 0.11,
    bassGain: 0.14,
    arpGain: 0.065,
    drums: true,
    lead: [
      66, null, 69, 73, 74, null, 73, 71,
      73, 71, 69, 68, 66, null, 61, null,
      74, null, 73, 71, 73, null, 69, 66,
      71, 73, 74, 76, 78, null, 73, null,
    ],
    bass: [
      42, 42, 49, 42, 42, 42, 49, 42,
      45, 45, 52, 45, 44, 44, 49, 44,
      47, 47, 54, 47, 45, 45, 52, 45,
      47, 47, 49, 49, 42, 42, 49, 42,
    ],
    arp: [
      54, 57, 61, 66, 61, 57, 54, 61,
      57, 61, 64, 69, 56, 61, 64, 68,
      59, 62, 66, 71, 57, 61, 64, 69,
      59, 62, 66, 61, 54, 57, 61, 66,
    ],
  },

  // 勝利ファンファーレ＆凱旋マーチ
  VICTORY: {
    bpm: 128,
    leadWave: 'triangle',
    bassWave: 'triangle',
    leadGain: 0.14,
    bassGain: 0.12,
    arpGain: 0.07,
    drums: true,
    lead: [
      72, 72, 72, 76, 79, null, 76, 79,
      84, null, null, null, 79, null, null, null,
      81, 83, 84, 79, 76, null, 74, 76,
      72, null, null, null, null, null, null, null,
    ],
    bass: [
      48, null, 55, null, 48, null, 55, null,
      48, null, 52, null, 55, null, 48, null,
      53, null, 55, null, 48, null, 50, null,
      48, null, 55, null, 48, null, null, null,
    ],
    arp: [
      60, 64, 67, 72, 60, 64, 67, 72,
      60, 64, 67, 72, 64, 67, 72, 76,
      65, 69, 72, 67, 60, 64, 67, 62,
      60, 64, 67, 72, 76, null, null, null,
    ],
  },

  // 敗北レクイエム
  DEFEAT: {
    bpm: 84,
    leadWave: 'sine',
    bassWave: 'triangle',
    leadGain: 0.13,
    bassGain: 0.12,
    arpGain: 0.05,
    drums: false,
    lead: [
      69, null, 67, null, 65, null, 64, null,
      62, null, null, null, 60, null, null, null,
      64, null, 62, null, 60, null, 59, null,
      57, null, null, null, null, null, null, null,
    ],
    bass: [
      45, null, null, null, 41, null, null, null,
      38, null, null, null, 48, null, null, null,
      40, null, null, null, 43, null, null, null,
      45, null, null, null, null, null, null, null,
    ],
    arp: [
      57, null, 60, null, 53, null, 57, null,
      50, null, 53, null, 48, null, 52, null,
      52, null, 55, null, 50, null, 55, null,
      45, null, 52, null, 57, null, null, null,
    ],
  },
};

class SoundEngine {
  private ctx: AudioContext | null = null;
  private masterGain: GainNode | null = null;
  private muted = false;
  private volume = 0.42;
  private currentTrack: BgmTrack = 'NONE';
  private stepIndex = 0;
  private timerId: number | null = null;

  private ensureContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (!AudioCtx) return null;
      this.ctx = new AudioCtx();
      this.masterGain = this.ctx.createGain();
      this.masterGain.gain.value = this.muted ? 0 : this.volume;
      this.masterGain.connect(this.ctx.destination);
    }
    if (this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {
        /* ユーザー操作前は待機 */
      });
    }
    return this.ctx;
  }

  public unlock(): void {
    const ctx = this.ensureContext();
    if (ctx && ctx.state === 'suspended') {
      ctx.resume().catch(() => {});
    }
  }

  public isMuted(): boolean {
    return this.muted;
  }

  public setMuted(muted: boolean): void {
    this.muted = muted;
    if (this.masterGain && this.ctx) {
      this.masterGain.gain.setTargetAtTime(muted ? 0 : this.volume, this.ctx.currentTime, 0.04);
    }
    if (!muted) {
      this.unlock();
    }
  }

  public toggleMute(): boolean {
    this.setMuted(!this.muted);
    return this.muted;
  }

  public playBgm(track: BgmTrack): void {
    if (this.currentTrack === track) return;
    this.currentTrack = track;
    this.stepIndex = 0;

    if (this.timerId !== null) {
      window.clearInterval(this.timerId);
      this.timerId = null;
    }

    if (track === 'NONE') return;
    const score = SCORES[track];
    // 8分音符の間隔(ms)
    const stepMs = (60 / score.bpm / 2) * 1000;

    const tick = () => {
      if (this.muted) return;
      const ctx = this.ensureContext();
      if (!ctx || !this.masterGain || ctx.state !== 'running') return;

      const idx = this.stepIndex % score.lead.length;
      const now = ctx.currentTime;
      const dur = (stepMs / 1000) * 0.92;

      const leadNote = score.lead[idx];
      if (leadNote !== null) {
        this.playTone(ctx, midiToFreq(leadNote), score.leadWave, score.leadGain, now, dur * 1.15);
      }
      const bassNote = score.bass[idx];
      if (bassNote !== null) {
        this.playTone(ctx, midiToFreq(bassNote), score.bassWave, score.bassGain, now, dur * 0.95);
      }
      const arpNote = score.arp[idx];
      if (arpNote !== null) {
        this.playTone(ctx, midiToFreq(arpNote), 'triangle', score.arpGain, now, dur * 0.65);
      }

      if (score.drums) {
        if (idx % 4 === 0) {
          this.playKick(ctx, now);
        } else if (idx % 4 === 2) {
          this.playSnare(ctx, now);
        } else if (idx % 2 === 1) {
          this.playHiHat(ctx, now);
        }
      }

      this.stepIndex = (this.stepIndex + 1) % score.lead.length;
    };

    tick();
    this.timerId = window.setInterval(tick, stepMs);
  }

  private playTone(
    ctx: AudioContext,
    freq: number,
    wave: OscillatorType,
    gainLevel: number,
    startTime: number,
    duration: number
  ): void {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = wave;
    osc.frequency.setValueAtTime(freq, startTime);

    // 聞き心地の良い柔らかいローパスフィルター
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(wave === 'sawtooth' || wave === 'square' ? 1850 : 3200, startTime);

    g.gain.setValueAtTime(0.0001, startTime);
    g.gain.linearRampToValueAtTime(gainLevel, startTime + 0.015);
    g.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  private playKick(ctx: AudioContext, time: number): void {
    if (!this.masterGain) return;
    const osc = ctx.createOscillator();
    const g = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.setValueAtTime(125, time);
    osc.frequency.exponentialRampToValueAtTime(42, time + 0.11);
    g.gain.setValueAtTime(0.18, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.12);
    osc.connect(g);
    g.connect(this.masterGain);
    osc.start(time);
    osc.stop(time + 0.13);
  }

  private playSnare(ctx: AudioContext, time: number): void {
    if (!this.masterGain) return;
    const bufferSize = Math.floor(ctx.sampleRate * 0.08);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 1100;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.09, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.08);

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(time);
  }

  private playHiHat(ctx: AudioContext, time: number): void {
    if (!this.masterGain) return;
    const bufferSize = Math.floor(ctx.sampleRate * 0.03);
    const buffer = ctx.createBuffer(1, bufferSize, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < bufferSize; i++) {
      data[i] = (Math.random() * 2 - 1) * (1 - i / bufferSize);
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;

    const filter = ctx.createBiquadFilter();
    filter.type = 'highpass';
    filter.frequency.value = 6000;

    const g = ctx.createGain();
    g.gain.setValueAtTime(0.035, time);
    g.gain.exponentialRampToValueAtTime(0.001, time + 0.03);

    noise.connect(filter);
    filter.connect(g);
    g.connect(this.masterGain);
    noise.start(time);
  }

  // === ゲームイベント効果音 (SE) ===

  public playSeItemGet(isEquip: boolean): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const notes = isEquip ? [64, 68, 71, 76, 80, 83] : [67, 71, 74, 79];
    notes.forEach((m, i) => {
      this.playTone(ctx, midiToFreq(m), 'triangle', 0.2, now + i * 0.065, 0.22);
    });
  }

  public playSeEncounter(isStrong: boolean): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    const notes = isStrong ? [48, 51, 54, 42] : [52, 55, 50];
    notes.forEach((m, i) => {
      this.playTone(ctx, midiToFreq(m), 'sawtooth', 0.18, now + i * 0.08, 0.24);
    });
  }

  public playSeCommand(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    this.playTone(ctx, 740, 'triangle', 0.14, now, 0.07);
    this.playTone(ctx, 980, 'triangle', 0.14, now + 0.055, 0.09);
  }

  public playSeSos(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    this.playTone(ctx, 880, 'square', 0.12, now, 0.1);
    this.playTone(ctx, 660, 'square', 0.12, now + 0.12, 0.12);
    this.playTone(ctx, 880, 'square', 0.12, now + 0.25, 0.12);
  }

  public playSeLevelUp(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    [60, 64, 67, 72, 76].forEach((m, i) => {
      this.playTone(ctx, midiToFreq(m), 'triangle', 0.18, now + i * 0.055, 0.18);
    });
  }

  public playSeTrap(): void {
    if (this.muted) return;
    const ctx = this.ensureContext();
    if (!ctx || !this.masterGain || ctx.state !== 'running') return;
    const now = ctx.currentTime;
    [56, 51, 46, 40].forEach((m, i) => {
      this.playTone(ctx, midiToFreq(m), 'sawtooth', 0.14, now + i * 0.06, 0.16);
    });
  }
}

export const soundEngine = new SoundEngine();
