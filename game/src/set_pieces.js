// Set pieces: corners + free kicks with a wall and an aim arrow. Dead-ball phase.
export class SetPieces {
  constructor() {
    this.corners = { home: 0, away: 0 };
    this.freeKicks = { home: 0, away: 0 };
    this.active = null; // { kind: 'corner'|'freekick', team, x, z, aimZ }
  }
  corner(team, x, z) {
    this.corners[team]++;
    this.active = { kind: 'corner', team, x, z, aimZ: 0 };
    return this.active;
  }
  freeKick(team, x, z) {
    this.freeKicks[team]++;
    this.active = { kind: 'freekick', team, x, z, aimZ: 0 };
    return this.active;
  }
  aim(dz) { if (this.active) this.active.aimZ = Math.max(-20, Math.min(20, this.active.aimZ + dz)); }
  take() { const s = this.active; this.active = null; return s; }
  counts() { return { corners: [this.corners.home, this.corners.away], freeKicks: [this.freeKicks.home, this.freeKicks.away] }; }
}
