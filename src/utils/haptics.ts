// Haptic feedback helper for Monopoly Ultimate Banking
// Uses navigator.vibrate on Android Chrome with try/catch wrapping

class HapticsEngine {
  private isEnabled: boolean = true;

  public setEnabled(enabled: boolean) {
    this.isEnabled = enabled;
  }

  public vibrate(pattern: number | number[]) {
    if (!this.isEnabled) return;
    try {
      if (typeof window !== 'undefined' && 'navigator' in window && 'vibrate' in navigator) {
        navigator.vibrate(pattern);
      }
    } catch {
      // Ignore vibration failures silently
    }
  }

  public keyClick() {
    this.vibrate(10);
  }

  public tap() {
    this.vibrate(10);
  }

  public pulse() {
    this.vibrate(50);
  }

  public doublePulse() {
    this.vibrate([40, 60, 40]);
  }

  public strongPulse() {
    this.vibrate(90);
  }

  public longPattern() {
    this.vibrate([60, 40, 60, 40, 100]);
  }

  public heavyBuzz() {
    this.vibrate(150);
  }

  public warningBuzz() {
    this.vibrate([80, 50, 80]);
  }
}

export const haptics = new HapticsEngine();
