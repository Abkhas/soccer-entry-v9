// Stats: possession, passes, shots, shot map, proof-panel data. One job: the numbers.
export class Stats {
  constructor() {
    this.possession = { home: 0, away: 0 }; // seconds
    this.passes = { home: { att: 0, comp: 0 }, away: { att: 0, comp: 0 } };
    this.shots = { home: { total: 0, on: 0 }, away: { total: 0, on: 0 } };
    this.shotDots = []; // { x, z, team, scored } on the mini-pitch
  }
  possessionPct() {
    const t = this.possession.home + this.possession.away || 1;
    return [Math.round((this.possession.home / t) * 100), Math.round((this.possession.away / t) * 100)];
  }
  passPct(team) {
    const p = this.passes[team];
    return p.att === 0 ? 100 : Math.round((p.comp / p.att) * 100);
  }
  recordPass(team, completed) {
    this.passes[team].att++;
    if (completed) this.passes[team].comp++;
  }
  recordShot(team, x, z, onTarget, scored) {
    this.shots[team].total++;
    if (onTarget) this.shots[team].on++;
    this.shotDots.push({ x, z, team, scored });
  }
}
