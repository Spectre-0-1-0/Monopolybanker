// Web Audio API sound synthesizer for Monopoly Ultimate Banking
// Synthesizes all sounds required by GAME_SPEC.md section 5 without external audio files

class SoundEngine {
  private ctx: AudioContext | null = null;
  private isMuted: boolean = false;

  private getContext(): AudioContext | null {
    if (typeof window === 'undefined') return null;
    if (!this.ctx) {
      const AudioCtx =
        window.AudioContext ||
        (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
      if (AudioCtx) {
        this.ctx = new AudioCtx();
      }
    }
    if (this.ctx && this.ctx.state === 'suspended') {
      this.ctx.resume().catch(() => {});
    }
    return this.ctx;
  }

  public setMuted(muted: boolean) {
    this.isMuted = muted;
  }

  // Play a simple tone with envelope
  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'sine',
    startDelay: number = 0,
    volume: number = 0.2
  ) {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const startTime = ctx.currentTime + startDelay;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = type;
    osc.frequency.setValueAtTime(freq, startTime);

    gain.gain.setValueAtTime(0.001, startTime);
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.05);
  }

  // Subtle tap feedback
  public tap() {
    this.playTone(600, 0.04, 'sine', 0, 0.1);
  }

  // 1. Game start: chime / pulse - ascending arpeggio
  public gameStart() {
    if (this.isMuted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.25, 'triangle', idx * 0.08, 0.2);
    });
  }

  // 2. GO: Big +M200 coin chime (double coin ping)
  public go() {
    if (this.isMuted) return;
    this.playTone(987.77, 0.18, 'sine', 0, 0.25); // B5
    this.playTone(1318.51, 0.35, 'sine', 0.08, 0.3); // E6
  }

  // 3. Buy: "Ka-ching" register ring
  public buy() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    // Metallic chime
    this.playTone(1174.66, 0.15, 'triangle', 0, 0.2);
    this.playTone(1760.0, 0.35, 'sine', 0.06, 0.25);

    // Filtered noise for cash drawer sound
    const noiseBuffer = ctx.createBuffer(1, ctx.sampleRate * 0.15, ctx.sampleRate);
    const output = noiseBuffer.getChannelData(0);
    for (let i = 0; i < noiseBuffer.length; i++) {
      output[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = noiseBuffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'bandpass';
    filter.frequency.setValueAtTime(3000, ctx.currentTime);
    const noiseGain = ctx.createGain();
    noiseGain.gain.setValueAtTime(0.08, ctx.currentTime + 0.05);
    noiseGain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.2);

    noise.connect(filter);
    filter.connect(noiseGain);
    noiseGain.connect(ctx.destination);
    noise.start(ctx.currentTime + 0.05);
  }

  // 4. Rent: Coin stream (rapid sequence of metallic coin pings)
  public rent() {
    if (this.isMuted) return;
    const pings = [1046.5, 1174.66, 1318.51, 1567.98, 1760.0];
    pings.forEach((freq, idx) => {
      this.playTone(freq, 0.12, 'sine', idx * 0.07, 0.2);
    });
  }

  // 5. Owner landed: Rising blip (level +1)
  public ownLanding() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const startTime = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(450, startTime);
    osc.frequency.exponentialRampToValueAtTime(900, startTime + 0.2);

    gain.gain.setValueAtTime(0.01, startTime);
    gain.gain.linearRampToValueAtTime(0.25, startTime + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, startTime + 0.25);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(startTime);
    osc.stop(startTime + 0.26);
  }

  // 6. Colour set complete: Fanfare
  public colourSetComplete() {
    if (this.isMuted) return;
    const notes = [
      { f: 523.25, d: 0.1, t: 0 },
      { f: 659.25, d: 0.1, t: 0.1 },
      { f: 783.99, d: 0.1, t: 0.2 },
      { f: 1046.5, d: 0.4, t: 0.3 },
    ];
    notes.forEach(({ f, d, t }) => {
      this.playTone(f, d, 'triangle', t, 0.25);
    });
  }

  // 7. Auction tick & gavel
  public auctionTick() {
    if (this.isMuted) return;
    this.playTone(800, 0.03, 'sine', 0, 0.15);
  }

  public auctionGavel() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(200, t);
    osc.frequency.exponentialRampToValueAtTime(60, t + 0.25);

    gain.gain.setValueAtTime(0.4, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.3);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.3);
  }

  // 8. Event card: Card flip, rise or fall tones
  public eventCard(isPositive: boolean = true) {
    if (this.isMuted) return;
    // Flip whoosh
    this.playTone(300, 0.06, 'sine', 0, 0.1);
    // Result tone
    if (isPositive) {
      this.playTone(700, 0.15, 'triangle', 0.08, 0.2);
      this.playTone(950, 0.25, 'sine', 0.18, 0.25);
    } else {
      this.playTone(600, 0.15, 'triangle', 0.08, 0.2);
      this.playTone(400, 0.25, 'sawtooth', 0.18, 0.15);
    }
  }

  // 9. Rain and Storm: Thunder (low frequency rumble)
  public rainAndStorm() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.8, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < buffer.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(180, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + 0.7);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.4, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.8);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  // 10. Swap: Whoosh
  public swap() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(250, t);
    osc.frequency.exponentialRampToValueAtTime(700, t + 0.15);
    osc.frequency.exponentialRampToValueAtTime(200, t + 0.3);

    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(0.2, t + 0.15);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.35);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.36);
  }

  // 11. Location: Map pin drop
  public location() {
    if (this.isMuted) return;
    this.playTone(1400, 0.08, 'sine', 0, 0.25);
    this.playTone(900, 0.12, 'triangle', 0.09, 0.15);
  }

  // 12. Jail in: Heavy bars clang
  public jailIn() {
    if (this.isMuted) return;
    this.playTone(180, 0.35, 'sawtooth', 0, 0.3);
    this.playTone(120, 0.45, 'square', 0.05, 0.25);
  }

  // 13. Jail out: Unlock click
  public jailOut() {
    if (this.isMuted) return;
    this.playTone(800, 0.04, 'sine', 0, 0.2);
    this.playTone(1200, 0.08, 'triangle', 0.06, 0.25);
  }

  // 14. Debt: Warning buzz
  public debt() {
    if (this.isMuted) return;
    this.playTone(220, 0.15, 'sawtooth', 0, 0.25);
    this.playTone(205, 0.2, 'sawtooth', 0.15, 0.25);
  }

  // 15. Bankrupt: Low falling gloomy tone
  public bankrupt() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sawtooth';
    osc.frequency.setValueAtTime(300, t);
    osc.frequency.exponentialRampToValueAtTime(70, t + 0.6);

    gain.gain.setValueAtTime(0.3, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.65);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.66);
  }

  // 16. Winner: Victory fanfare
  public winner() {
    if (this.isMuted) return;
    const notes = [
      { f: 523.25, d: 0.12, t: 0 },
      { f: 659.25, d: 0.12, t: 0.12 },
      { f: 783.99, d: 0.12, t: 0.24 },
      { f: 1046.5, d: 0.2, t: 0.36 },
      { f: 880.0, d: 0.15, t: 0.56 },
      { f: 1046.5, d: 0.6, t: 0.71 },
    ];
    notes.forEach(({ f, d, t }) => {
      this.playTone(f, d, 'triangle', t, 0.25);
    });
  }

  // 17. Undo: Reverse whoosh sweep
  public undo() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'sine';
    osc.frequency.setValueAtTime(800, t);
    osc.frequency.exponentialRampToValueAtTime(250, t + 0.2);

    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(0.2, t + 0.05);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  // Pay/Collect generic money transfer chime
  public payCollect() {
    if (this.isMuted) return;
    this.playTone(880, 0.12, 'sine', 0, 0.2);
    this.playTone(1174.66, 0.2, 'sine', 0.07, 0.25);
  }
}

export const sound = new SoundEngine();
