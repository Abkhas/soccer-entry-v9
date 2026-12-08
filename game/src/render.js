// Renderer: three.js orthographic camera, lights, player/ball meshes, world->screen.
import { ClifftopPitch } from './pitch.js';
import { PITCH, TEAMS } from './config.js';

export class Renderer {
  constructor(canvas) {
    this.canvas = canvas;
    this.renderer = new THREE.WebGLRenderer({ canvas, antialias: true });
    this.renderer.setSize(1280, 720, false);
    this.renderer.setClearColor(0xffe7c4, 1);
    this.scene = new THREE.Scene();
    // Golden-hour sky: warm gradient via scene background colour + fog for depth.
    this.scene.background = new THREE.Color(0xffdfae);
    this.scene.fog = new THREE.Fog(0xffdfae, 160, 320);
    // Orthographic isometric-ish camera: elevated, looking down the Z axis so the
    // pitch long axis (X) reads horizontal on screen; both goals in frame.
    const aspect = 1280 / 720;
    const halfW = 88, halfH = halfW / aspect;
    this.camera = new THREE.OrthographicCamera(-halfW, halfW, halfH, -halfH, 0.1, 500);
    this.camera.position.set(0, 58, 86);
    this.camera.lookAt(0, 0, -2);
    this.camera.updateProjectionMatrix();
    // Lights: warm low sun + soft sky fill.
    const sun = new THREE.DirectionalLight(0xffd9a0, 1.7);
    sun.position.set(-60, 45, 30);
    this.scene.add(sun);
    const hemi = new THREE.HemisphereLight(0xffe7c4, 0x4a7a3a, 0.9);
    this.scene.add(hemi);
    this.pitch = new ClifftopPitch();
    this.scene.add(this.pitch.group);
    this.playerMeshes = new Map();
    this.ballMesh = this.buildBall();
    this.scene.add(this.ballMesh);
    this.trailLine = null;
    this.frozen = false;
  }

  buildBall() {
    const g = new THREE.Group();
    const sphere = new THREE.Mesh(new THREE.SphereGeometry(0.85, 20, 14),
      new THREE.MeshLambertMaterial({ color: 0xffffff }));
    g.add(sphere);
    // Dark patches so the ball reads at speed against warm grass.
    const patch = new THREE.MeshBasicMaterial({ color: 0x1a1a1a });
    for (let i = 0; i < 5; i++) {
      const p = new THREE.Mesh(new THREE.BoxGeometry(0.5, 0.14, 0.5), patch);
      const a = (i / 5) * Math.PI * 2;
      p.position.set(Math.cos(a) * 0.78, Math.sin(a * 2) * 0.45, Math.sin(a) * 0.78);
      p.rotation.set(a, a, 0);
      g.add(p);
    }
    return g;
  }

  playerMesh(player) {
    if (this.playerMeshes.has(player)) return this.playerMeshes.get(player);
    const g = new THREE.Group();
    const team = TEAMS[player.team];
    const body = new THREE.Mesh(new THREE.CylinderGeometry(0.5, 0.62, 1.5, 10),
      new THREE.MeshLambertMaterial({ color: team.colour }));
    body.position.y = 0.95;
    g.add(body);
    const head = new THREE.Mesh(new THREE.SphereGeometry(0.36, 12, 10),
      new THREE.MeshLambertMaterial({ color: 0xe8b98a }));
    head.position.y = 2.0;
    g.add(head);
    const shorts = new THREE.Mesh(new THREE.CylinderGeometry(0.52, 0.55, 0.5, 10),
      new THREE.MeshLambertMaterial({ color: player.team === 'home' ? 0xffffff : 0x0d2f52 }));
    shorts.position.y = 0.35;
    g.add(shorts);
    // Number disc on the chest: a small white circle with the number drawn on a canvas.
    const numTex = this.numberTexture(player.num);
    const disc = new THREE.Mesh(new THREE.PlaneGeometry(0.7, 0.7),
      new THREE.MeshBasicMaterial({ map: numTex, transparent: true }));
    disc.position.set(0, 1.25, 0.56);
    g.add(disc);
    // Stylised scale-up: figures read at diorama distance.
    g.scale.set(1.5, 1.5, 1.5);
    this.scene.add(g);
    this.playerMeshes.set(player, g);
    return g;
  }

  numberTexture(num) {
    const cv = document.createElement('canvas');
    cv.width = 64; cv.height = 64;
    const c = cv.getContext('2d');
    c.fillStyle = '#ffffff';
    c.beginPath(); c.arc(32, 32, 30, 0, Math.PI * 2); c.fill();
    c.fillStyle = '#111111';
    c.font = 'bold 38px Arial';
    c.textAlign = 'center'; c.textBaseline = 'middle';
    c.fillText(String(num), 32, 34);
    const tex = new THREE.CanvasTexture(cv);
    return tex;
  }

  // Screen position of a world point (1280x720 canvas).
  project(x, y, z) {
    const v = new THREE.Vector3(x, y, z).project(this.camera);
    return { x: (v.x + 1) / 2 * 1280, y: (1 - v.y) / 2 * 720 };
  }

  // Mouse screen point -> ground-plane world point.
  screenToGround(sx, sy) {
    const v = new THREE.Vector3((sx / 1280) * 2 - 1, -(sy / 720) * 2 + 1, 0.5).unproject(this.camera);
    const dir = v.sub(this.camera.position).normalize();
    const t = -this.camera.position.y / dir.y;
    return { x: this.camera.position.x + dir.x * t, z: this.camera.position.z + dir.z * t };
  }

  render(state) {
    // Players.
    for (const p of state.players) {
      if (!p.on) { const m = this.playerMeshes.get(p); if (m) m.visible = false; continue; }
      const m = this.playerMesh(p);
      m.visible = true;
      m.position.set(p.x, 0, p.z);
      // Face the ball.
      const dx = state.ball.x - p.x, dz = state.ball.z - p.z;
      if (Math.hypot(dx, dz) > 0.5) m.rotation.y = Math.atan2(dx, dz);
      // Pressing players lean forward (visible state).
      m.rotation.x = p.pressing ? 0.18 : 0;
      const sh = this.pitch.shadowFor(p);
      sh.position.set(p.x, 0.04, p.z);
      sh.visible = true;
    }
    // Ball + shadow + trail.
    const b = state.ball;
    this.ballMesh.position.set(b.x, b.h + 0.55, b.z);
    if (!this.frozen) { // staged shots: fixed ball orientation, byte-identical captures
      this.ballMesh.rotation.x += b.speed * 0.02;
      this.ballMesh.rotation.z += b.speed * 0.013;
    }
    const bs = this.pitch.ballShadow;
    bs.position.set(b.x, 0.04, b.z);
    const shrink = Math.max(0.45, 1 - b.h * 0.12);
    bs.scale.set(shrink, shrink, shrink);
    bs.material.opacity = Math.max(0.12, 0.35 - b.h * 0.05);
    if (this.trailLine) { this.scene.remove(this.trailLine); this.trailLine = null; }
    // (Ball trail is drawn in screen space on the HUD canvas — see main.js — so it
    // stays thick and readable at diorama distance.)
    // Crowd bob (frozen for staged shots so captures are byte-identical).
    if (!this.frozen) this.pitch.update(0, state.crowd.excitement);
    this.renderer.render(this.scene, this.camera);
  }
}
