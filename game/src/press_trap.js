// Press trap: a marked zone on the left touchline corridor. ARMED -> SPRUNG -> WON.
import { PITCH } from './config.js';

export const TRAP_ZONE = { x0: -52.5, x1: -20, z0: -34, z1: -10 }; // left touchline corridor

export class PressTrap {
  constructor() {
    this.state = 'ARMED'; // ARMED | SPRUNG | WON
    this.sprung = 0;
    this.won = 0;
    this.cooldown = 0;
  }
  inZone(x, z) {
    return x >= TRAP_ZONE.x0 && x <= TRAP_ZONE.x1 && z >= TRAP_ZONE.z0 && z <= TRAP_ZONE.z1;
  }
  // Called every frame with the carrier position. Returns 'sprung' once when it triggers.
  update(carrier, dt) {
    if (this.cooldown > 0) { this.cooldown -= dt; if (this.cooldown <= 0) this.state = 'ARMED'; return null; }
    if (carrier && this.state === 'ARMED' && this.inZone(carrier.x, carrier.z)) {
      this.state = 'SPRUNG';
      this.sprung++;
      return 'sprung';
    }
    return null;
  }
  // The duel after the trap springs: defenders converge; 55% the ball is won.
  resolve(rng) {
    const won = rng() < 0.55;
    if (won) { this.won++; this.state = 'WON'; } else { this.state = 'ARMED'; }
    this.cooldown = won ? 6 : 2;
    return won;
  }
  label() { return `TRAP ZONE — ${this.state}`; }
}
