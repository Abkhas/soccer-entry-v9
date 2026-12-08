// Crowd: noise meter driven by match events, reactions on goals.
export class Crowd {
  constructor() {
    this.level = 42; // 0..100, starts mid-match hum
    this.excitement = 0.3; // 0..1, drives stand bobbing
    this.banner = null;
  }
  nudge(d) { this.level = Math.max(0, Math.min(100, this.level + d)); this.excitement = this.level / 100; }
  shot() { this.nudge(6); }
  goal() { this.nudge(45); this.banner = 'GOAL!'; }
  save() { this.nudge(10); }
  offside() { this.nudge(-4); }
  dull(dt) { this.nudge(-0.4 * dt); }
  resetBanner() { this.banner = null; }
}
