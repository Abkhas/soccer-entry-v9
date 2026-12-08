// Scoreboard + HUD overlay (2D canvas, 1280x720): score, clock, aggregate, stamina,
// meters, VAR panel, proof panel, full-time panel. All text drawn in screen space.
import { Stamina } from './stamina.js';

const NAVY = 'rgba(8,20,40,0.88)';
const GOLD = '#f5c542';
const BLUE = '#7fb3e8';
const WHITE = '#ffffff';

export class Scoreboard {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext('2d');
    this.chromeVisible = true;
    this.frozen = false; // staged shots: no wall-clock animation, byte-identical captures
  }
  setChromeVisible(v) { this.chromeVisible = v; }
  rr(x, y, w, h, r) {
    const c = this.ctx;
    c.beginPath();
    c.moveTo(x + r, y);
    c.arcTo(x + w, y, x + w, y + h, r);
    c.arcTo(x + w, y + h, x, y + h, r);
    c.arcTo(x, y + h, x, y, r);
    c.arcTo(x, y, x + w, y, r);
    c.closePath();
  }
  text(s, x, y, size, colour = WHITE, align = 'left', weight = 'bold') {
    const c = this.ctx;
    c.font = `${weight} ${size}px Arial, Helvetica, sans-serif`;
    c.textAlign = align; c.textBaseline = 'middle';
    c.fillStyle = colour;
    c.fillText(s, x, y);
  }
  panel(x, y, w, h) {
    const c = this.ctx;
    c.fillStyle = NAVY;
    this.rr(x, y, w, h, 10); c.fill();
    c.strokeStyle = 'rgba(245,197,66,0.55)'; c.lineWidth = 1.5; c.stroke();
  }

  // --- Top-centre scoreboard: match score HUGE, aggregate clearly labelled below.
  drawScoreboard(s) {
    if (!this.chromeVisible) return;
    const c = this.ctx;
    const cx = 640, w = 470;
    c.fillStyle = NAVY;
    this.rr(cx - w / 2, 10, w, 66, 12); c.fill();
    c.strokeStyle = 'rgba(245,197,66,0.6)'; c.lineWidth = 1.5; c.stroke();
    this.text('GOLDCLIFF', cx - 150, 32, 22, GOLD, 'center');
    this.text(String(s.score.home), cx - 52, 36, 34, WHITE, 'center');
    this.text('–', cx, 36, 30, WHITE, 'center');
    this.text(String(s.score.away), cx + 52, 36, 34, WHITE, 'center');
    this.text('SEABREAK', cx + 150, 32, 22, BLUE, 'center');
    this.text(`${s.clock}  ${s.half}`, cx, 62, 15, '#cfe0f2', 'center', 'bold');
    // Aggregate line: labelled, smaller, never confused with the match score.
    c.fillStyle = 'rgba(8,20,40,0.88)';
    this.rr(cx - 210, 82, 420, 26, 8); c.fill();
    this.text(s.aggregateLine, cx, 95, 14, GOLD, 'center');
    // Cards.
    let cx2 = cx + w / 2 + 12;
    if (s.cards.Y[0] + s.cards.Y[1] + s.cards.R[0] + s.cards.R[1] > 0) {
      c.fillStyle = NAVY; this.rr(cx2, 10, 96, 66, 10); c.fill();
      c.fillStyle = '#ffd600'; c.fillRect(cx2 + 10, 22, 12, 16);
      this.text(`${s.cards.Y[0]}–${s.cards.Y[1]}`, cx2 + 30, 30, 15, WHITE, 'left');
      c.fillStyle = '#e53935'; c.fillRect(cx2 + 10, 46, 12, 16);
      this.text(`${s.cards.R[0]}–${s.cards.R[1]}`, cx2 + 30, 54, 15, WHITE, 'left');
    }
    // Who advances chip: the aggregate leader, or the honest LEVEL line.
    const chip = s.whoAdvances === 'LEVEL'
      ? 'LEVEL ON AGGREGATE — EXTRA TIME IF IT STAYS LIKE THIS'
      : `WHO ADVANCES IF THE WHISTLE WENT NOW: ${s.whoAdvances}`;
    c.fillStyle = 'rgba(8,20,40,0.88)';
    this.rr(cx - 210, 112, 420, 22, 8); c.fill();
    this.text(chip, cx, 123, 12, '#cfe0f2', 'center');
  }

  // --- Stamina strip: near-ball players, bars + numbers, visible variation.
  drawStamina(list) {
    if (!this.chromeVisible || !list || !list.length) return;
    const c = this.ctx;
    this.panel(12, 120, 210, 30 + list.length * 30);
    this.text('STAMINA — NEAR BALL', 24, 136, 12, GOLD, 'left');
    list.forEach((p, i) => {
      const y = 158 + i * 30;
      this.text(`${p.name} #${p.num}`, 24, y, 13, p.team === 'home' ? GOLD : BLUE, 'left');
      c.fillStyle = 'rgba(255,255,255,0.18)';
      c.fillRect(118, y - 6, 62, 11);
      c.fillStyle = Stamina.barColour(p.stamina);
      c.fillRect(118, y - 6, 62 * (p.stamina / 100), 11);
      this.text(`ST ${Math.round(p.stamina)}`, 186, y, 13, WHITE, 'left');
    });
  }

  // --- Crowd meter, right edge.
  drawCrowd(level) {
    if (!this.chromeVisible) return;
    const c = this.ctx;
    this.panel(1228, 120, 40, 190);
    this.text('CROWD', 1248, 138, 11, GOLD, 'center');
    c.fillStyle = 'rgba(255,255,255,0.18)';
    c.fillRect(1240, 152, 16, 140);
    const h = 140 * (level / 100);
    c.fillStyle = level > 80 ? '#ff7043' : '#4caf50';
    c.fillRect(1240, 152 + 140 - h, 16, h);
    this.text(String(Math.round(level)), 1248, 302, 12, WHITE, 'center');
  }

  // --- Pass / shot power meters, bottom centre.
  drawMeters(m) {
    if (!this.chromeVisible) return;
    const c = this.ctx;
    const draw = (x, label, frac, red, note) => {
      c.fillStyle = NAVY; this.rr(x, 648, 300, 52, 10); c.fill();
      this.text(label, x + 14, 664, 13, GOLD, 'left');
      c.fillStyle = 'rgba(255,255,255,0.18)';
      c.fillRect(x + 14, 676, 272, 12);
      c.fillStyle = red ? '#ff3b30' : '#4caf50';
      c.fillRect(x + 14, 676, 272 * Math.max(0, Math.min(1, frac)), 12);
      // Value right-aligned so it never collides with the label; note on its own line.
      this.text(`${Math.round(frac * 100)}%`, x + 286, 664, 13, red ? '#ff6b60' : WHITE, 'right');
      if (note) this.text(note, x + 150, 664, 12, '#ff6b60', 'center');
    };
    if (m.pass !== null && m.pass !== undefined) draw(450, 'PASS POWER', m.pass, m.passOffside, m.passOffside ? 'OFFSIDE!' : '');
    if (m.shot !== null && m.shot !== undefined) draw(770, 'SHOT POWER', m.shot, false, m.shotNote || '');
  }

  // --- Centre banner (GOAL! / OFFSIDE — NO GOAL / ...). Top, below the aggregate chip.
  drawBanner(banner, sub) {
    if (!banner) return;
    const c = this.ctx;
    c.fillStyle = 'rgba(8,20,40,0.82)';
    this.rr(390, 150, 500, 92, 14); c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 2; c.stroke();
    this.text(banner, 640, 182, 44, GOLD, 'center');
    if (sub) this.text(sub, 640, 218, 16, WHITE, 'center');
  }

  // --- VAR review panel, left side below the stamina strip.
  drawVarPanel(v) {
    if (!v) return;
    const c = this.ctx;
    this.panel(30, 400, 300, 150);
    this.text('VAR — CHECKING OFFSIDE', 45, 420, 14, GOLD, 'left');
    const dots = this.frozen ? '...' : '.'.repeat(1 + Math.floor(performance.now() / 400) % 3);
    this.text(`Reviewing${dots}`, 45, 448, 14, WHITE, 'left');
    this.text('✓ OFFSIDE LINE', 45, 474, 13, '#9be29b', 'left');
    this.text('✓ GOAL-LINE', 45, 498, 13, '#9be29b', 'left');
    this.text(`Scorer: ${v.scorer}  ${v.minute}'`, 45, 524, 13, '#cfe0f2', 'left');
  }

  // --- Offside line: dashed line across the pitch (projected screen points).
  // Label sits at the NEAR end of the line, clear of the pass lane and the flag.
  drawOffsideLine(a, b) {
    if (!a || !b) return;
    const c = this.ctx;
    c.save();
    c.strokeStyle = '#ff3b30'; c.lineWidth = 3; c.setLineDash([12, 8]);
    c.beginPath(); c.moveTo(a.x, a.y); c.lineTo(b.x, b.y); c.stroke();
    c.restore();
    c.fillStyle = '#ff3b30';
    this.rr(b.x - 62, b.y + 8, 124, 22, 6); c.fill();
    this.text('OFFSIDE LINE', b.x, b.y + 19, 12, WHITE, 'center');
  }

  // --- Trap zone tag at the projected zone centre.
  drawTrapTag(p, state) {
    if (!p) return;
    const c = this.ctx;
    const label = `TRAP ZONE — ${state}`;
    c.fillStyle = state === 'SPRUNG' ? '#ff3b30' : 'rgba(8,20,40,0.88)';
    this.rr(p.x - 92, p.y - 12, 184, 24, 6); c.fill();
    c.strokeStyle = GOLD; c.lineWidth = 1.5; c.stroke();
    this.text(label, p.x, p.y, 12, WHITE, 'center');
  }

  // --- Set-piece setup tag.
  drawSetPiece(s) {
    if (!s) return;
    this.text(`${s.kind === 'corner' ? 'CORNER' : 'FREE KICK'} — ${s.team === 'home' ? 'GOLDCLIFF' : 'SEABREAK'} · AIM WITH MOUSE`, 640, 620, 15, GOLD, 'center');
  }

  // --- Halftime formation fork panel.
  drawHalftime(formation) {
    const c = this.ctx;
    c.fillStyle = 'rgba(4,10,22,0.86)';
    c.fillRect(0, 0, 1280, 720);
    this.text('HALF TIME — GOLDCLIFF 0–0 SEABREAK', 640, 120, 34, GOLD, 'center');
    this.text('PICK A SHAPE FOR THE 2ND HALF', 640, 168, 18, WHITE, 'center');
    const shapes = [
      ['4-3-3', 'ATTACK — press high, trap the left corridor'],
      ['4-4-2', 'BALANCED — hold the line, hit on the counter'],
      ['5-3-2', 'HOLD — protect the away-goals lead'],
    ];
    shapes.forEach(([name, desc], i) => {
      const y = 220 + i * 78;
      const chosen = formation.shape === name;
      c.fillStyle = chosen ? 'rgba(245,197,66,0.25)' : NAVY;
      this.rr(340, y, 600, 62, 10); c.fill();
      c.strokeStyle = chosen ? GOLD : 'rgba(255,255,255,0.25)'; c.lineWidth = 2; c.stroke();
      this.text(`${i + 1} · ${name}${chosen ? '  ✓ CHOSEN' : ''}`, 360, y + 22, 20, chosen ? GOLD : WHITE, 'left');
      this.text(desc, 360, y + 46, 13, '#cfe0f2', 'left');
    });
    this.text('SUBS (3): FELL · BIRCH · ROWAN — press U to use one', 640, 480, 16, WHITE, 'center');
    this.text('Press 1 / 2 / 3 to choose, then ENTER to resume', 640, 520, 14, '#cfe0f2', 'center');
  }

  // --- Proof panel (shot 3): the decision panel that does the arithmetic on screen.
  drawProof(d) {
    const c = this.ctx;
    c.fillStyle = 'rgba(4,10,22,0.88)';
    c.fillRect(0, 0, 1280, 720);
    this.text('CLIFFTOP CUP — FINAL, 2ND LEG · PROOF', 640, 44, 26, GOLD, 'center');
    this.text(`GOLDCLIFF ${d.score.home}–${d.score.away} SEABREAK  ·  ${d.clock}  ${d.half}`, 640, 78, 18, WHITE, 'center');
    // Tie arithmetic — the pinch, big.
    this.panel(90, 100, 1100, 118);
    this.text('THE TIE', 110, 122, 14, GOLD, 'left');
    this.text(`LEG 1 (AT SEABREAK)  2–2   +   LEG 2  ${d.score.home}–${d.score.away}   =   AGG ${d.agg.home}–${d.agg.away}`, 640, 148, 22, WHITE, 'center');
    this.text(`AWAY GOALS:  GOL ${d.awayGoals.home} – SEA ${d.awayGoals.away}   ·   ${d.awayEdge}`, 640, 182, 18, GOLD, 'center');
    this.text(d.pinch, 640, 206, 14, '#cfe0f2', 'center');
    // Stats grid.
    this.panel(90, 232, 540, 240);
    this.text('MATCH STATS', 110, 254, 14, GOLD, 'left');
    const rows = [
      ['POSSESSION', `${d.poss[0]}%  –  ${d.poss[1]}%`],
      ['PASS COMPLETION', `${d.passPct[0]}% (${d.passes[0]})  –  ${d.passPct[1]}% (${d.passes[1]})`],
      ['SHOTS (ON TARGET)', `${d.shots[0]} (${d.shotsOn[0]})  –  ${d.shots[1]} (${d.shotsOn[1]})`],
      ['STAMINA REMAINING', `${d.stamina[0]}  –  ${d.stamina[1]}`],
      ['CORNERS', `${d.corners[0]} – ${d.corners[1]}`],
      ['FREE KICKS', `${d.freeKicks[0]} – ${d.freeKicks[1]}`],
      ['CARDS  Y / R', `${d.cards.Y[0]}–${d.cards.Y[1]}  /  ${d.cards.R[0]}–${d.cards.R[1]}`],
      ['SUBS USED', `${d.subsUsed}/3  (${d.subLog})`],
      ['PRESS TRAP', `SPRUNG ${d.traps.sprung} · BALLS WON ${d.traps.won}`],
    ];
    rows.forEach(([k, v], i) => {
      this.text(k, 110, 282 + i * 22, 13, '#cfe0f2', 'left');
      this.text(v, 610, 282 + i * 22, 13, WHITE, 'right');
    });
    // VAR log + scorers + fork.
    this.panel(650, 232, 540, 240);
    this.text('VAR LOG', 670, 254, 14, GOLD, 'left');
    d.varLog.forEach((v, i) => this.text(v, 670, 282 + i * 22, 13, WHITE, 'left'));
    this.text('SCORERS (LEG 2)', 670, 332, 14, GOLD, 'left');
    d.scorers.forEach((s, i) => this.text(s, 670, 360 + i * 22, 13, WHITE, 'left'));
    this.text('HALFTIME FORK', 670, 410, 14, GOLD, 'left');
    this.text(d.fork, 670, 438, 13, WHITE, 'left');
    // Shot map mini-pitch.
    this.panel(90, 486, 540, 150);
    this.text('SHOT MAP', 110, 508, 14, GOLD, 'left');
    c.strokeStyle = 'rgba(255,255,255,0.5)'; c.lineWidth = 1.5;
    c.strokeRect(150, 528, 300, 92);
    c.beginPath(); c.moveTo(300, 528); c.lineTo(300, 620); c.stroke();
    c.beginPath(); c.arc(300, 574, 22, 0, Math.PI * 2); c.stroke();
    for (const dot of d.shotDots) {
      c.fillStyle = dot.team === 'home' ? GOLD : BLUE;
      c.beginPath(); c.arc(150 + ((dot.x + 52.5) / 105) * 300, 528 + ((dot.z + 34) / 68) * 92, dot.scored ? 6 : 4, 0, Math.PI * 2); c.fill();
    }
    this.text('● GOLDCLIFF   ● SEABREAK   ○ = GOAL', 300, 628, 11, '#cfe0f2', 'center');
    // Rule line.
    this.panel(650, 486, 540, 150);
    this.text('IF LEVEL ON AGGREGATE AT 90:00', 670, 508, 14, GOLD, 'left');
    this.text('EXTRA TIME 2×15 — THEN AWAY GOALS', 670, 538, 20, WHITE, 'left');
    this.text(d.ruleAway, 670, 572, 14, '#ff9d8a', 'left');
    this.text('IF STILL LEVEL AFTER ET: PENALTIES.', 670, 596, 14, '#ff9d8a', 'left');
    this.text('Press P to close', 640, 668, 13, '#cfe0f2', 'center');
  }

  // --- Full-time panel (shot 4): team names at 36px, the SCORELINE digits alone
  // in 120px bold gold (the full "GOLDCLIFF 2 – 1 SEABREAK" at 120px overflows).
  drawFullTime(d) {
    const c = this.ctx;
    c.fillStyle = 'rgba(4,10,22,0.82)';
    c.fillRect(0, 0, 1280, 720);
    this.text('FULL TIME (AET)', 640, 90, 40, WHITE, 'center');
    this.text(`CLOCK ${d.clock} · EXTRA TIME 2ND HALF`, 640, 128, 16, '#cfe0f2', 'center');
    this.text('GOLDCLIFF', 640, 185, 36, GOLD, 'center');
    this.text('2 – 1', 640, 285, 120, GOLD, 'center');
    this.text('SEABREAK', 640, 365, 36, BLUE, 'center');
    this.text(d.aggLine, 640, 415, 26, WHITE, 'center');
    this.text('SCORERS — LEG 2', 640, 460, 16, GOLD, 'center');
    d.scorers.forEach((s, i) => this.text(s, 640, 490 + i * 26, 17, WHITE, 'center'));
    this.text('LEG 1: SEABREAK 2–2 GOLDCLIFF (DRAY 23′, FENN 67′ · ASHFORD 41′, WREN 78′)', 640, 590, 14, '#cfe0f2', 'center');
    this.text('CROWD 100 — THE CLIFFTOP BOWL ERUPTS', 640, 625, 16, '#ff9d8a', 'center');
    this.text('Press ENTER to play again', 640, 680, 14, '#cfe0f2', 'center');
  }

  drawControls() {
    if (!this.chromeVisible) return;
    const c = this.ctx;
    c.fillStyle = 'rgba(8,20,40,0.80)';
    this.rr(8, 660, 420, 52, 8); c.fill();
    this.text('WASD MOVE · SPACE PASS · SHIFT SPRINT · MOUSE AIM', 18, 678, 13, WHITE, 'left');
    this.text('X SHOOT · Q SWITCH · T PRESS · U SUB · P PROOF', 18, 700, 13, '#cfe0f2', 'left');
  }
}
