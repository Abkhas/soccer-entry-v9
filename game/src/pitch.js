// Clifftop Bowl: isometric 2.5D stadium in three.js (orthographic diorama).
// Pitch + markings, goals, stands + crowd, sea + cliffs, white cliff town, golden-hour sun.
import { PITCH } from './config.js';

const GREEN_A = 0x4da244, GREEN_B = 0x57b04e;
const LINE = 0xffffff;

export class ClifftopPitch {
  constructor() {
    this.group = new THREE.Group();
    this.crowdMesh = null;
    this.crowdBase = [];
    this.ballShadow = null;
    this.playerShadows = new Map();
    this.buildGround();
    this.buildMarkings();
    this.buildGoals();
    this.buildStands();
    this.buildSeaAndCliffs();
    this.buildTown();
    this.buildBallShadow();
  }

  mat(color, opts = {}) { return new THREE.MeshLambertMaterial({ color, ...opts }); }

  box(w, h, d, color, x, y, z) {
    const m = new THREE.Mesh(new THREE.BoxGeometry(w, h, d), this.mat(color));
    m.position.set(x, y, z);
    this.group.add(m);
    return m;
  }

  flat(w, d, color, x, z, y = 0.02) {
    const m = new THREE.Mesh(new THREE.PlaneGeometry(w, d), this.mat(color));
    m.rotation.x = -Math.PI / 2;
    m.position.set(x, y, z);
    this.group.add(m);
    return m;
  }

  buildGround() {
    // Wide warm ground so the frame is filled, not void: dry golden grass.
    // Stops short of the cliffs (x=62) so the sea shows beyond them.
    this.flat(232, 230, 0xc9ab72, -54, 0, -0.06);
    // Base grass + mow stripes along the length.
    this.flat(PITCH.W + 16, PITCH.H + 12, GREEN_A, 0, 0, 0);
    const stripeW = (PITCH.W + 16) / 14;
    for (let i = 0; i < 14; i += 2) {
      this.flat(stripeW, PITCH.H + 12, GREEN_B, -((PITCH.W + 16) / 2) + stripeW * (i + 0.5), 0, 0.01);
    }
    // Apron around the pitch (warm sand-coloured run-off).
    this.flat(PITCH.W + 30, PITCH.H + 26, 0xc9a86a, 0, 0, -0.01);
    this.flat(PITCH.W + 16, PITCH.H + 12, GREEN_A, 0, 0, 0);
    for (let i = 0; i < 14; i += 2) {
      this.flat(stripeW, PITCH.H + 12, GREEN_B, -((PITCH.W + 16) / 2) + stripeW * (i + 0.5), 0, 0.01);
    }
  }

  buildMarkings() {
    const y = 0.03, t = 0.35; // line thickness
    const W = PITCH.W, H = PITCH.H;
    // Touchlines + goal lines.
    this.flat(W, t, LINE, 0, -H / 2, y); this.flat(W, t, LINE, 0, H / 2, y);
    this.flat(t, H, LINE, -W / 2, 0, y); this.flat(t, H, LINE, W / 2, 0, y);
    // Halfway line + centre circle + spot.
    this.flat(t, H, LINE, 0, 0, y);
    const ring = new THREE.Mesh(new THREE.RingGeometry(9.15 - t / 2, 9.15 + t / 2, 48), this.mat(LINE));
    ring.rotation.x = -Math.PI / 2; ring.position.set(0, y, 0); this.group.add(ring);
    const spot = new THREE.Mesh(new THREE.CircleGeometry(0.4, 16), this.mat(LINE));
    spot.rotation.x = -Math.PI / 2; spot.position.set(0, y, 0); this.group.add(spot);
    // Boxes at both ends.
    for (const s of [-1, 1]) {
      const gx = s * W / 2;
      const box = (depth, width) => {
        // Two side lines (run in x at z = +/-width/2) + one end line (thin in x).
        this.flat(depth, t, LINE, gx - s * depth / 2, -width / 2, y);
        this.flat(depth, t, LINE, gx - s * depth / 2, width / 2, y);
        this.flat(t, width, LINE, gx - s * depth, 0, y);
      };
      box(16.5, 40); box(5.5, 18);
      // Penalty spot + arc.
      const ps = new THREE.Mesh(new THREE.CircleGeometry(0.35, 12), this.mat(LINE));
      ps.rotation.x = -Math.PI / 2; ps.position.set(gx - s * 11, y, 0); this.group.add(ps);
      const arc = new THREE.Mesh(new THREE.RingGeometry(9.15 - t / 2, 9.15 + t / 2, 24, 1, s > 0 ? Math.PI / 2 : -Math.PI / 2, Math.PI), this.mat(LINE));
      arc.rotation.x = -Math.PI / 2; arc.position.set(gx - s * 11, y, 0); this.group.add(arc);
      // Corner arcs: quarter ring facing into the pitch (local +Y maps to world -Z).
      for (const cz of [-1, 1]) {
        const start = s > 0 ? (cz > 0 ? Math.PI / 2 : Math.PI) : (cz > 0 ? 0 : Math.PI * 1.5);
        const ca = new THREE.Mesh(new THREE.RingGeometry(1 - t / 2, 1 + t / 2, 12, 1, start, Math.PI / 2), this.mat(LINE));
        ca.rotation.x = -Math.PI / 2; ca.position.set(gx, y, cz * H / 2); this.group.add(ca);
      }
    }
  }

  buildGoals() {
    for (const s of [-1, 1]) {
      const gx = s * (PITCH.W / 2);
      const postMat = this.mat(0xffffff);
      for (const pz of [-PITCH.GOAL_W / 2, PITCH.GOAL_W / 2]) {
        const post = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, PITCH.GOAL_H, 10), postMat);
        post.position.set(gx, PITCH.GOAL_H / 2, pz);
        this.group.add(post);
      }
      const bar = new THREE.Mesh(new THREE.CylinderGeometry(0.12, 0.12, PITCH.GOAL_W + 0.24, 10), postMat);
      bar.rotation.x = Math.PI / 2; bar.position.set(gx, PITCH.GOAL_H, 0);
      this.group.add(bar);
      // Net: translucent back + sides.
      const net = new THREE.Mesh(new THREE.BoxGeometry(2, PITCH.GOAL_H, PITCH.GOAL_W),
        new THREE.MeshBasicMaterial({ color: 0xffffff, transparent: true, opacity: 0.18 }));
      net.position.set(gx + s * 1, PITCH.GOAL_H / 2, 0);
      this.group.add(net);
    }
  }

  buildStands() {
    // Stands: explicit step boxes per side, lowest step nearest the pitch, rising away.
    // North/south stands full height; east/west stands LOW so the sea (east) and the
    // white cliff town (west) stay visible above them.
    const stepH = 1.6, stepD = 2.6;
    const addStep = (cx, cz, w, d, y) => {
      const step = new THREE.Mesh(new THREE.BoxGeometry(w, stepH, d), this.mat(0x2e3a4d));
      step.position.set(cx, y, cz);
      this.group.add(step);
    };
    const crowdSpots = []; // {x, y, z} step tops for the crowd
    const side = (axis, sign, len, steps) => {
      for (let i = 0; i < steps; i++) {
        const off = (axis === 'z' ? PITCH.H / 2 : PITCH.W / 2) + 14 + i * stepD;
        const y = stepH / 2 + i * stepH;
        if (axis === 'z') {
          addStep(0, sign * off, len, stepD, y);
          for (let k = 0; k < 60; k++) crowdSpots.push({ x: -len / 2 + 3 + (k / 60) * (len - 6), y: y + stepH / 2 + 0.55, z: sign * off });
        } else {
          addStep(sign * off, 0, stepD, len, y);
          for (let k = 0; k < 40; k++) crowdSpots.push({ x: sign * off, y: y + stepH / 2 + 0.55, z: -len / 2 + 3 + (k / 40) * (len - 6) });
        }
      }
    };
    side('z', -1, PITCH.W + 40, 4); // north stand
    side('z', 1, PITCH.W + 40, 4); // south stand
    side('x', -1, PITCH.H + 24, 2); // west stand (low — town above it)
    side('x', 1, PITCH.H + 24, 2); // east stand (low — sea above it)
    // Crowd: instanced small boxes on the step tops, warm varied colours.
    const count = crowdSpots.length;
    const geo = new THREE.BoxGeometry(0.9, 1.1, 0.9);
    const mat = new THREE.MeshLambertMaterial({ color: 0xffffff });
    const mesh = new THREE.InstancedMesh(geo, mat, count);
    const dummy = new THREE.Object3D();
    const palette = [0xf2c230, 0x14558f, 0xe8e0d0, 0xc46a3a, 0x7a9a4a, 0xd94f4f, 0xffffff, 0x3a6a8a];
    crowdSpots.forEach((s, i) => {
      dummy.position.set(s.x, s.y, s.z);
      dummy.updateMatrix();
      mesh.setMatrixAt(i, dummy.matrix);
      mesh.setColorAt(i, new THREE.Color(palette[(i * 7) % palette.length]));
      this.crowdBase.push({ x: s.x, y: s.y, z: s.z, phase: (i % 20) / 20 });
    });
    mesh.instanceMatrix.needsUpdate = true;
    this.crowdMesh = mesh;
    this.group.add(mesh);
  }

  buildSeaAndCliffs() {
    // Sea beyond the +X end, cliffs between pitch and sea (close enough to read).
    const sea = new THREE.Mesh(new THREE.PlaneGeometry(70, 170), this.mat(0x2a6f8f));
    sea.rotation.x = -Math.PI / 2; sea.position.set(98, -0.4, 0);
    this.group.add(sea);
    const sea2 = new THREE.Mesh(new THREE.PlaneGeometry(50, 170), this.mat(0x3a86a8));
    sea2.rotation.x = -Math.PI / 2; sea2.position.set(140, -0.4, 0);
    this.group.add(sea2);
    // Cliff band: brown rock steps dropping to the sea.
    for (let i = 0; i < 4; i++) {
      this.box(8, 3.5 - i * 0.6, 150, 0x8a6a4a, 66 + i * 7, 1.4 - i * 0.4, 0);
    }
    // Golden-hour sun glint strip on the sea.
    const glint = new THREE.Mesh(new THREE.PlaneGeometry(34, 7), new THREE.MeshBasicMaterial({ color: 0xffd98a, transparent: true, opacity: 0.5 }));
    glint.rotation.x = -Math.PI / 2; glint.position.set(98, -0.3, 6);
    this.group.add(glint);
  }

  buildTown() {
    // White cliff town behind the -X end, on a raised plateau.
    this.box(22, 5, 120, 0x9a7a58, -72, 1.5, 0);
    const roofs = [0xc46a3a, 0xb85a30, 0xd98a4a];
    let n = 0;
    for (let rx = -81; rx < -63; rx += 6) {
      for (let rz = -48; rz <= 48; rz += 9) {
        if ((n * 13) % 5 === 0) { n++; continue; } // gaps = streets
        const h = 3 + ((n * 7) % 4);
        this.box(4.5, h, 5.5, 0xf5efe2, rx, 4 + h / 2, rz);
        const roof = new THREE.Mesh(new THREE.ConeGeometry(3.6, 1.8, 4), this.mat(roofs[n % 3]));
        roof.position.set(rx, 4 + h + 0.9, rz);
        roof.rotation.y = Math.PI / 4;
        this.group.add(roof);
        n++;
      }
    }
    // A little lighthouse on the town cliff edge.
    const lh = new THREE.Mesh(new THREE.CylinderGeometry(1.2, 1.6, 9, 10), this.mat(0xffffff));
    lh.position.set(-64, 8.5, -52); this.group.add(lh);
    const top = new THREE.Mesh(new THREE.CylinderGeometry(1.5, 1.5, 1.6, 10), this.mat(0xd94f4f));
    top.position.set(-64, 13.5, -52); this.group.add(top);
  }

  buildBallShadow() {
    const g = new THREE.CircleGeometry(0.9, 20);
    const m = new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.35 });
    this.ballShadow = new THREE.Mesh(g, m);
    this.ballShadow.rotation.x = -Math.PI / 2;
    this.ballShadow.position.set(0, 0.04, 0);
    this.group.add(this.ballShadow);
  }

  // Fake blob shadow per player (cheap, deterministic, no shadow maps).
  shadowFor(player) {
    if (!this.playerShadows.has(player)) {
      const s = new THREE.Mesh(new THREE.CircleGeometry(0.85, 16),
        new THREE.MeshBasicMaterial({ color: 0x000000, transparent: true, opacity: 0.28 }));
      s.rotation.x = -Math.PI / 2;
      this.group.add(s);
      this.playerShadows.set(player, s);
    }
    return this.playerShadows.get(player);
  }

  // Crowd bob: excitement 0..1 scales the bounce.
  update(dt, excitement) {
    if (!this.crowdMesh) return;
    const dummy = new THREE.Object3D();
    const t = performance.now() / 1000;
    for (let i = 0; i < this.crowdBase.length; i++) {
      const b = this.crowdBase[i];
      const bob = Math.sin(t * 3 + b.phase * 12) * 0.35 * excitement;
      dummy.position.set(b.x, b.y + Math.max(0, bob), b.z);
      dummy.updateMatrix();
      this.crowdMesh.setMatrixAt(i, dummy.matrix);
    }
    this.crowdMesh.instanceMatrix.needsUpdate = true;
  }
}
