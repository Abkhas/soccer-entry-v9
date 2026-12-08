// Shooting: charged shot with aim, ball elevation, keeper reaction, goal detection.
import { PITCH } from './config.js';
import { Stamina } from './stamina.js';

export class Shooting {
  constructor() { this.charge = 0; }
  // Release a shot toward the opponent goal. aimZ: -3..3 across the goal mouth.
  release(engine, aimZ) {
    const carrier = engine.carrier;
    if (!carrier) return null;
    const dir = carrier.team === 'home' ? 1 : -1;
    const goalX = dir * (PITCH.W / 2);
    const power = 0.4 + this.charge * 0.6;
    const dist = Math.abs(goalX - carrier.x);
    const speed = 24 + power * 26;
    const acc = Stamina.accuracyFactor(carrier);
    const zErr = (1 - acc) * 2.5 * (Math.random() - 0.5);
    const lift = 3 + power * 7; // the ball rises; shadow separates
    engine.ball.kick(goalX - carrier.x, aimZ + zErr - carrier.z, speed, lift, true);
    engine.lastKicker = carrier;
    engine.freeBallUntil = engine.now + 0.6;
    engine.carrier = null;
    engine.shotPending = { team: carrier.team, fromX: carrier.x, fromZ: carrier.z, dist, power };
    this.charge = 0;
    return engine.shotPending;
  }
  // Keeper save chance: closer + harder = less likely to save. Returns 'goal' | 'saved' | 'wide' | null.
  resolveAtGoal(engine) {
    const s = engine.shotPending;
    if (!s || !engine.ball.free) return null;
    const dir = s.team === 'home' ? 1 : -1;
    const goalX = dir * (PITCH.W / 2);
    const crossed = dir > 0 ? engine.ball.x >= goalX : engine.ball.x <= goalX;
    if (!crossed) return null;
    engine.shotPending = null;
    const onTarget = Math.abs(engine.ball.z) <= PITCH.GOAL_W / 2 + 0.6 && engine.ball.h <= PITCH.GOAL_H + 0.4;
    engine.stats.recordShot(s.team, s.fromX, s.fromZ, onTarget, false);
    if (!onTarget) return 'wide';
    const saveChance = Math.max(0.08, 0.62 - s.dist * 0.008 - s.power * 0.25);
    if (Math.random() < saveChance) return 'saved';
    return 'goal';
  }
}
