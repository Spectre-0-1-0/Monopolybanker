// Web Audio API sound synthesizer for Monopoly Ultimate Banking (Retro Banking Unit)
// Uses crisp square & triangle waves without external audio files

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

  private playTone(
    freq: number,
    duration: number,
    type: OscillatorType = 'square',
    startDelay: number = 0,
    volume: number = 0.14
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
    gain.gain.exponentialRampToValueAtTime(volume, startTime + 0.008);
    gain.gain.exponentialRampToValueAtTime(0.0001, startTime + duration);

    osc.connect(gain);
    gain.connect(ctx.destination);

    osc.start(startTime);
    osc.stop(startTime + duration + 0.02);
  }

  // Short retro tactile key click on every key press
  public keyClick() {
    if (this.isMuted) return;
    this.playTone(960, 0.028, 'triangle', 0, 0.12);
  }

  public tap() {
    this.keyClick();
  }

  // Buzzer on errors (invalid tap / cannot afford)
  public error() {
    if (this.isMuted) return;
    this.playTone(150, 0.12, 'square', 0, 0.14);
    this.playTone(130, 0.16, 'square', 0.11, 0.14);
  }

  // 1. Game start: ascending retro chime
  public gameStart() {
    if (this.isMuted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5, E5, G5, C6
    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.18, 'square', idx * 0.075, 0.11);
    });
  }

  // 2. GO: Big +M200 coin chime
  public go() {
    if (this.isMuted) return;
    this.playTone(987.77, 0.11, 'square', 0, 0.13); // B5
    this.playTone(1318.51, 0.28, 'triangle', 0.08, 0.22); // E6
  }

  // 3. Buy: Two-tone "ka-ching"
  public buy() {
    if (this.isMuted) return;
    this.playTone(1046.5, 0.09, 'square', 0, 0.12); // C6
    this.playTone(1567.98, 0.26, 'triangle', 0.08, 0.2); // G6
  }

  // 4. Rent: Descending coin arpeggio
  public rent() {
    if (this.isMuted) return;
    const notes = [1318.51, 1046.5, 880.0, 659.25]; // E6 -> C6 -> A5 -> E5
    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.11, 'square', idx * 0.065, 0.11);
    });
  }

  // 5. Owner landed / Level up: Rising arpeggio
  public ownLanding() {
    if (this.isMuted) return;
    const notes = [523.25, 659.25, 783.99, 1046.5]; // C5 -> E5 -> G5 -> C6
    notes.forEach((freq, idx) => {
      this.playTone(freq, 0.11, 'triangle', idx * 0.06, 0.18);
    });
  }

  // 6. Colour set complete: Retro fanfare
  public colourSetComplete() {
    if (this.isMuted) return;
    const notes = [
      { f: 523.25, d: 0.09, t: 0 },
      { f: 659.25, d: 0.09, t: 0.09 },
      { f: 783.99, d: 0.09, t: 0.18 },
      { f: 1046.5, d: 0.34, t: 0.27 },
    ];
    notes.forEach(({ f, d, t }) => {
      this.playTone(f, d, 'square', t, 0.13);
      this.playTone(f * 0.5, d, 'triangle', t, 0.14);
    });
  }

  // 7. Auction tick & gavel
  public auctionTick() {
    if (this.isMuted) return;
    this.playTone(880, 0.03, 'square', 0, 0.1);
  }

  public auctionGavel() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(220, t);
    osc.frequency.exponentialRampToValueAtTime(65, t + 0.22);

    gain.gain.setValueAtTime(0.32, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.25);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.26);
  }

  // 8. Event card: Card flip, rise or fall tones
  public eventCard(isPositive: boolean = true) {
    if (this.isMuted) return;
    this.playTone(340, 0.05, 'triangle', 0, 0.14);
    if (isPositive) {
      this.playTone(740, 0.12, 'triangle', 0.06, 0.16);
      this.playTone(987.77, 0.22, 'square', 0.15, 0.11);
    } else {
      this.playTone(587.33, 0.12, 'triangle', 0.06, 0.16);
      this.playTone(392.0, 0.22, 'square', 0.15, 0.11);
    }
  }

  // 9. Rain and Storm: Thunder
  public rainAndStorm() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;

    const buffer = ctx.createBuffer(1, ctx.sampleRate * 0.7, ctx.sampleRate);
    const data = buffer.getChannelData(0);
    for (let i = 0; i < buffer.length; i++) {
      data[i] = Math.random() * 2 - 1;
    }
    const noise = ctx.createBufferSource();
    noise.buffer = buffer;
    const filter = ctx.createBiquadFilter();
    filter.type = 'lowpass';
    filter.frequency.setValueAtTime(190, ctx.currentTime);
    filter.frequency.exponentialRampToValueAtTime(60, ctx.currentTime + 0.65);

    const gain = ctx.createGain();
    gain.gain.setValueAtTime(0.32, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.001, ctx.currentTime + 0.7);

    noise.connect(filter);
    filter.connect(gain);
    gain.connect(ctx.destination);
    noise.start();
  }

  // 10. Swap: Retro triangle whoosh
  public swap() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(280, t);
    osc.frequency.exponentialRampToValueAtTime(760, t + 0.14);
    osc.frequency.exponentialRampToValueAtTime(240, t + 0.28);

    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(0.22, t + 0.14);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.32);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.34);
  }

  // 11. Location: Map pin drop
  public location() {
    if (this.isMuted) return;
    this.playTone(1318.5, 0.06, 'triangle', 0, 0.18);
    this.playTone(880, 0.1, 'square', 0.07, 0.11);
  }

  // 12. Jail in: Heavy bars clang
  public jailIn() {
    if (this.isMuted) return;
    this.playTone(185, 0.26, 'square', 0, 0.16);
    this.playTone(125, 0.38, 'square', 0.05, 0.16);
  }

  // 13. Jail out: Unlock click
  public jailOut() {
    if (this.isMuted) return;
    this.playTone(820, 0.04, 'triangle', 0, 0.18);
    this.playTone(1240, 0.09, 'square', 0.06, 0.12);
  }

  // 14. Debt: Warning buzz
  public debt() {
    if (this.isMuted) return;
    this.playTone(190, 0.14, 'square', 0, 0.15);
    this.playTone(170, 0.2, 'square', 0.15, 0.15);
  }

  // 15. Bankrupt: Low falling tone
  public bankrupt() {
    if (this.isMuted) return;
    const ctx = this.getContext();
    if (!ctx) return;
    const t = ctx.currentTime;
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();

    osc.type = 'square';
    osc.frequency.setValueAtTime(280, t);
    osc.frequency.exponentialRampToValueAtTime(75, t + 0.55);

    gain.gain.setValueAtTime(0.16, t);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.6);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.62);
  }

  // 16. Winner: Victory fanfare
  public winner() {
    if (this.isMuted) return;
    const notes = [
      { f: 523.25, d: 0.11, t: 0 },
      { f: 659.25, d: 0.11, t: 0.11 },
      { f: 783.99, d: 0.11, t: 0.22 },
      { f: 1046.5, d: 0.18, t: 0.33 },
      { f: 880.0, d: 0.14, t: 0.52 },
      { f: 1046.5, d: 0.5, t: 0.66 },
    ];
    notes.forEach(({ f, d, t }) => {
      this.playTone(f, d, 'square', t, 0.13);
      this.playTone(f * 0.5, d, 'triangle', t, 0.15);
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

    osc.type = 'triangle';
    osc.frequency.setValueAtTime(840, t);
    osc.frequency.exponentialRampToValueAtTime(260, t + 0.18);

    gain.gain.setValueAtTime(0.01, t);
    gain.gain.linearRampToValueAtTime(0.22, t + 0.04);
    gain.gain.exponentialRampToValueAtTime(0.001, t + 0.22);

    osc.connect(gain);
    gain.connect(ctx.destination);
    osc.start(t);
    osc.stop(t + 0.24);
  }

  // Pay/Collect generic money transfer chime
  public payCollect() {
    if (this.isMuted) return;
    this.playTone(880, 0.1, 'triangle', 0, 0.18);
    this.playTone(1174.66, 0.18, 'square', 0.07, 0.12);
  }
}

export const sound = new SoundEngine();
