// Team AI: positioning, pressing, defensive line, keeper, runs against the offside line.
import { Stamina } from './stamina.js';
import { Offside } from './offside.js';
import { PITCH } from './config.js';

export class TeamAI {
  // One step for every non-controlled player.
  static step(engine, dt) {
    const ball = engine.ball;
    for (const p of engine.players) {
      if (!p.on || p === engine.controlled) continue;
      if (p.role === 'GK') { this.keeper(p, ball, engine, dt); continue; }
      if (p === engine.carrier) continue; // carrier is driven by input
      const hasBall = engine.carrier && engine.carrier.team === p.team;
      if (hasBall) this.supportRun(p, engine, dt);
      else this.defend(p, engine, dt);
    }
    // Nearest opponent presses the carrier (pressing is a state with a stamina cost).
    const carrier = engine.carrier;
    if (carrier) {
      const foes = engine.players.filter((q) => q.on && q.team !== carrier.team && q.role !== 'GK');
      foes.sort((a, b) => Math.hypot(a.x - carrier.x, a.z - carrier.z) - Math.hypot(b.x - carrier.x, b.z - carrier.z));
      const presser = foes[0];
      if (presser) {
        presser.pressing = true;
        const d = presser.stepToward(carrier.x, carrier.z, dt, true);
        Stamina.drainPress(presser, dt);
        // Presser close enough + carrier tired = tackle chance (may foul).
        if (d < 1.1 && Math.random() < 0.02) engine.onTackle(presser, carrier);
        engine.presser = presser;
      }
      for (const q of foes.slice(1)) q.pressing = false;
    }
  }
  static keeper(p, ball, engine, dt) {
    const dir = p.team === 'home' ? -1 : 1; // keeper guards own goal
    const gx = dir * (PITCH.W / 2 - 1.5);
    const tz = Math.max(-4, Math.min(4, ball.z * 0.6));
    p.stepToward(gx, tz, dt);
    // Dive at a fast incoming shot.
    if (ball.free && ball.isShot && Math.abs(ball.x - gx) < 14 && Math.abs(ball.z - p.z) < 6) {
      p.stepToward(ball.x, ball.z, dt, true);
    }
  }
  // Teammate runs: time the run against the offside line — never stray beyond it.
  static supportRun(p, engine, dt) {
    const dir = p.dir;
    const carrier = engine.carrier;
    const foes = engine.playersOf(carrier.team === 'home' ? 'away' : 'home');
    const lineX = Offside.lastDefenderLine(foes, dir);
    let tx = p.homeX + dir * 14, tz = p.homeZ;
    if (p.role === 'FW') {
      // Make a run ahead, but stop a yard short of the offside line.
      tx = Math.min(p.homeX + dir * 26, (lineX - 1.5) * dir);
      tz = p.homeZ + Math.sin(engine.now * 0.4 + p.num) * 6;
    }
    if (p.role === 'MF') { tx = carrier.x + dir * 10; tz = p.homeZ * 0.8; }
    p.stepToward(tx, tz, dt);
  }
  static defend(p, engine, dt) {
    const ball = engine.ball;
    // Hold the defensive line: stay goal-side of the ball, keep shape.
    const tx = p.homeX * 0.85 + ball.x * 0.15;
    const tz = p.homeZ * 0.85 + ball.z * 0.15;
    // Trap zone: two nearest defenders converge when the carrier enters it.
    if (engine.trap.state === 'SPRUNG' && engine.trap.inZone(ball.x, ball.z) && p.role === 'DF') {
      p.stepToward(ball.x, ball.z, dt, true);
      Stamina.drainPress(p, dt);
      return;
    }
    p.stepToward(tx, tz, dt);
  }
}
