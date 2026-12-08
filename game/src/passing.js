// Passing: charged pass, lane to the aimed receiver, offside-lane colour, completion.
import { Offside } from './offside.js';
import { Stamina } from './stamina.js';

export class Passing {
  constructor() {
    this.charge = 0; // 0..1 while SPACE held
    this.aim = null; // { x, z } receiver position at release
    this.lane = null; // { from, to, offside } for the HUD lane
    this.inFlight = null; // { target, team, t }
  }
  // Pick the best receiver: teammate roughly in the aim direction, nearest to the mouse ray.
  pickReceiver(players, carrier, aimX, aimZ) {
    let best = null, bestScore = Infinity;
    for (const p of players) {
      if (p.team !== carrier.team || !p.on || p === carrier) continue;
      const dx = p.x - carrier.x, dz = p.z - carrier.z;
      const d = Math.hypot(dx, dz);
      if (d < 3 || d > 55) continue;
      const ax = aimX - carrier.x, az = aimZ - carrier.z;
      const ad = Math.hypot(ax, az) || 1;
      const dot = (dx * ax + dz * az) / (d * ad);
      const score = d - dot * 12;
      if (dot > 0.2 && score < bestScore) { best = p; bestScore = score; }
    }
    return best;
  }
  // Charge while held; release passes to the picked receiver.
  release(engine, receiver) {
    const carrier = engine.carrier;
    if (!carrier || !receiver) return null;
    const power = 0.35 + this.charge * 0.65;
    const dir = carrier.team === 'home' ? 1 : -1;
    const lineX = Offside.lastDefenderLine(engine.playersOf(receiver.team === 'home' ? 'away' : 'home'), dir);
    const offside = Offside.isOffside(receiver, engine.ball.x, lineX, dir);
    const speed = 26 + power * 22;
    const acc = Stamina.accuracyFactor(carrier);
    const wobble = (1 - acc) * 6;
    engine.ball.kick(receiver.x - carrier.x + (Math.random() - 0.5) * wobble,
      receiver.z - carrier.z + (Math.random() - 0.5) * wobble, speed, 1.5);
    engine.stats.recordPass(carrier.team, !offside);
    engine.lastKicker = carrier;
    engine.freeBallUntil = engine.now + 0.6; // grace: kicker cannot instantly re-grab
    engine.carrier = null;
    this.inFlight = { target: receiver, team: carrier.team, offside, lineX };
    this.lane = { from: { x: carrier.x, z: carrier.z }, to: { x: receiver.x, z: receiver.z }, offside };
    this.charge = 0;
    return this.inFlight;
  }
  // Ball arrives near the receiver: catch, or offside flag if the lane was offside.
  resolve(engine) {
    const f = this.inFlight;
    if (!f) return null;
    const d = Math.hypot(engine.ball.x - f.target.x, engine.ball.z - f.target.z);
    if (d < 2.2 || engine.ball.speed < 1.5) {
      this.inFlight = null;
      if (f.offside) return { kind: 'offside', receiver: f.target, lineX: f.lineX };
      engine.carrier = f.target;
      engine.ball.free = false;
      return { kind: 'caught', receiver: f.target };
    }
    return null;
  }
}
