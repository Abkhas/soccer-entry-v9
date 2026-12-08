// Stamina: drain on sprint/press, slow recovery, halftime top-up, sub effects.
export class Stamina {
  static drainSprint(p, dt) { p.stamina = Math.max(0, p.stamina - 9 * dt); }
  static drainPress(p, dt) { p.stamina = Math.max(0, p.stamina - 7 * dt); }
  static drainPlay(p, dt) { p.stamina = Math.max(0, p.stamina - 0.35 * dt); }
  static recover(p, dt) { p.stamina = Math.min(100, p.stamina + 1.2 * dt); }
  static halftime(players) { for (const p of players) p.stamina = Math.min(100, p.stamina + 18); }
  // Speed factor: drained players are slower and less accurate.
  static speedFactor(p) { return 0.55 + 0.45 * (p.stamina / 100); }
  static accuracyFactor(p) { return 0.6 + 0.4 * (p.stamina / 100); }
  static barColour(v) { return v > 60 ? '#4caf50' : v > 30 ? '#ffb300' : '#e53935'; }
  static teamTotal(players) {
    const on = players.filter((p) => p.on);
    return Math.round(on.reduce((s, p) => s + p.stamina, 0) / on.length);
  }
}
