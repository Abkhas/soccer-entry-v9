// Player: movement, stamina hooks, home position, carrier flag.
import { Stamina } from './stamina.js';

export class Player {
  constructor(team, def, dir) {
    this.team = team;
    this.name = def.name; this.num = def.num; this.role = def.role;
    this.stamina = def.stamina; this.on = true;
    this.dir = dir; // attacking direction: home +1 (attacks +x), away -1
    this.x = 0; this.z = 0; this.homeX = 0; this.homeZ = 0;
    this.speed = def.role === 'GK' ? 5.2 : def.role === 'FW' ? 7.6 : 7.0;
    this.pressing = false;
    this.carrier = false;
  }
  // Move toward a target at speed, scaled by stamina. Returns distance left.
  stepToward(tx, tz, dt, sprint = false) {
    const dx = tx - this.x, dz = tz - this.z;
    const d = Math.hypot(dx, dz);
    if (d < 0.05) return 0;
    const v = this.speed * Stamina.speedFactor(this) * (sprint ? 1.35 : 1);
    const s = Math.min(d, v * dt);
    this.x += (dx / d) * s; this.z += (dz / d) * s;
    if (sprint) Stamina.drainSprint(this, dt);
    return d - s;
  }
  // Drift back toward the home slot (formation shape).
  holdShape(dt) { this.stepToward(this.homeX, this.homeZ, dt); }
  get tired() { return this.stamina < 35; }
}
