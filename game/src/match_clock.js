// Match clock: halves, halftime, full time, extra time. One job: time.
export const HALF_LEN = 45 * 60; // seconds of match time per half
export const ET_LEN = 15 * 60; // seconds per extra-time period

export class MatchClock {
  constructor() {
    this.seconds = 0; // seconds elapsed in the current period
    this.period = 1; // 1 | 2 | 3 (ET1) | 4 (ET2)
    this.total = 0; // total match seconds played (for minute display)
    this.running = false;
    this.ended = false;
  }
  start() { this.running = true; }
  pause() { this.running = false; }
  // Advance by dt match-seconds. Returns 'half' | 'fulltime' | 'et' | null.
  tick(dt) {
    if (!this.running || this.ended) return null;
    this.seconds += dt;
    this.total += dt;
    const len = this.period <= 2 ? HALF_LEN : ET_LEN;
    if (this.seconds >= len) {
      this.seconds = len;
      this.running = false;
      if (this.period === 1) { this.period = 2; return 'half'; }
      if (this.period === 2) return 'fulltime';
      if (this.period === 3) { this.period = 4; return 'et'; }
      return 'fulltime';
    }
    return null;
  }
  beginPeriod() { this.seconds = 0; this.running = true; }
  beginExtraTime() { this.period = 3; this.seconds = 0; this.running = true; }
  // Display minute of the whole match (1..120).
  minute() { return Math.min(120, Math.floor(this.total / 60) + 1); }
  // "74:12" — football clocks show total elapsed time, not period time.
  display() {
    const s = Math.floor(this.total);
    return String(Math.floor(s / 60)).padStart(2, '0') + ':' + String(s % 60).padStart(2, '0');
  }
  halfLabel() {
    if (this.period === 1) return '1ST HALF';
    if (this.period === 2) return '2ND HALF';
    if (this.period === 3) return 'EXTRA TIME 1ST';
    return 'EXTRA TIME 2ND';
  }
  // Absolute match minute for a staged state, e.g. 80:26 -> total 80*60+26.
  setAbsolute(totalSeconds, period) {
    this.total = totalSeconds;
    this.period = period;
    this.seconds = period === 1 ? totalSeconds : period === 2 ? totalSeconds - HALF_LEN
      : period === 3 ? totalSeconds - 2 * HALF_LEN : totalSeconds - 2 * HALF_LEN - ET_LEN;
    this.running = false;
  }
}
