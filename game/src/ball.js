// Ball: physics, elevation, ground shadow, trail. One job: the ball.
export class Ball {
  constructor() {
    this.x = 0; this.z = 0; this.h = 0; // height above the pitch
    this.vx = 0; this.vz = 0; this.vh = 0;
    this.free = true; // not carried
    this.trail = [];
  }
  place(x, z) { this.x = x; this.z = z; this.h = 0; this.vx = this.vz = this.vh = 0; this.free = true; }
  // Kick with horizontal speed + vertical lift. isShot marks a shot for the stats.
  kick(dx, dz, speed, lift, isShot = false) {
    const len = Math.hypot(dx, dz) || 1;
    this.vx = (dx / len) * speed; this.vz = (dz / len) * speed; this.vh = lift;
    this.free = true;
    this.isShot = isShot;
  }
  update(dt) {
    if (!this.free) return;
    this.x += this.vx * dt; this.z += this.vz * dt; this.h += this.vh * dt;
    this.vh -= 22 * dt; // gravity
    if (this.h <= 0) { this.h = 0; this.vh = Math.abs(this.vh) > 3 ? -this.vh * 0.35 : 0; }
    const drag = Math.max(0, 1 - 0.9 * dt);
    this.vx *= drag; this.vz *= drag;
    if (Math.hypot(this.vx, this.vz) < 0.4 && this.h === 0) { this.vx = 0; this.vz = 0; }
    // Keep inside the bowl.
    this.x = Math.max(-56, Math.min(56, this.x));
    this.z = Math.max(-38, Math.min(38, this.z));
    this.trail.push({ x: this.x, z: this.z, h: this.h });
    if (this.trail.length > 14) this.trail.shift();
  }
  get speed() { return Math.hypot(this.vx, this.vz); }
  get moving() { return this.speed > 0.5 || this.h > 0.05; }
}
