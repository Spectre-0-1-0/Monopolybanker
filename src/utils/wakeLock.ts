// Screen Wake Lock API helper for Monopoly Ultimate Banking
// Keeps screen awake during active gameplay per GAME_SPEC.md Milestone 7

class WakeLockHelper {
  private sentinel: WakeLockSentinel | null = null;
  private isActive: boolean = false;

  public async requestLock(): Promise<boolean> {
    if (typeof window === 'undefined' || !('wakeLock' in navigator)) {
      return false;
    }

    try {
      this.sentinel = await navigator.wakeLock.request('screen');
      this.isActive = true;

      this.sentinel.addEventListener('release', () => {
        this.isActive = false;
        this.sentinel = null;
      });

      return true;
    } catch {
      // Browsers may reject wake lock (e.g. low battery, background tab)
      this.isActive = false;
      this.sentinel = null;
      return false;
    }
  }

  public async releaseLock(): Promise<void> {
    if (this.sentinel) {
      try {
        await this.sentinel.release();
      } catch {}
      this.sentinel = null;
    }
    this.isActive = false;
  }

  public isLocked(): boolean {
    return this.isActive;
  }
}

export const wakeLock = new WakeLockHelper();
