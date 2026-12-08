// Halftime formation fork + 3 named subs. One job: the roster fork.
import { FORMATIONS, BENCH } from './config.js';
import { Player } from './player.js';

export class Formation {
  constructor() {
    this.shape = '4-3-3';
    this.subsUsed = 0;
    this.subLog = []; // { minute, in: name, out: name }
    this.bench = { home: BENCH.home.map((b) => ({ ...b, used: false })), away: BENCH.away.map((b) => ({ ...b, used: false })) };
  }
  // Apply a halftime shape: returns the new [x,z] slots (home attacks +x; away mirrored).
  choose(shape, players, team) {
    if (!FORMATIONS[shape]) return null;
    this.shape = shape;
    const slots = FORMATIONS[shape];
    const field = players.filter((p) => p.role !== 'GK' && p.on);
    const dir = team === 'home' ? 1 : -1;
    field.forEach((p, i) => {
      const s = slots[i + 1] || slots[slots.length - 1];
      p.homeX = s[0] * dir; p.homeZ = s[1] * dir;
    });
    return shape;
  }
  // Swap a drained player for a fresh named sub. Once used, gone.
  substitute(players, team, outNum, minute) {
    if (this.subsUsed >= 3) return null;
    const sub = this.bench[team].find((b) => !b.used);
    if (!sub) return null;
    const out = players.find((p) => p.num === outNum && p.on);
    if (!out) return null;
    sub.used = true;
    this.subsUsed++;
    out.on = false;
    // A real Player instance (not a plain object) — the AI calls stepToward on it.
    const fresh = new Player(team, sub, team === 'home' ? 1 : -1);
    fresh.x = out.x; fresh.z = out.z; fresh.homeX = out.homeX; fresh.homeZ = out.homeZ;
    players.push(fresh);
    this.subLog.push({ minute, in: sub.name, out: out.name });
    return fresh;
  }
}
