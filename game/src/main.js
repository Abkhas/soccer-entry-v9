// GOLDCLIFF vs SEABREAK — Clifftop Cup Final, 2nd leg. Boot, game loop, wiring only.
import { ROSTERS, FORMATIONS, CONTROLS, CUP_NAME, STADIUM, PITCH } from './config.js';
import { MatchClock } from './match_clock.js';
import { TieAggregate } from './tie_aggregate.js';
import { Ball } from './ball.js';
import { Player } from './player.js';
import { TeamAI } from './team_ai.js';
import { Passing } from './passing.js';
import { Shooting } from './shooting.js';
import { Offside } from './offside.js';
import { VarReview } from './var_review.js';
import { PressTrap, TRAP_ZONE } from './press_trap.js';
import { Cards } from './cards.js';
import { SetPieces } from './set_pieces.js';
import { ExtraTime } from './extra_time.js';
import { Formation } from './formation.js';
import { Crowd } from './crowd.js';
import { Stats } from './stats.js';
import { Stamina } from './stamina.js';
import { AudioBank } from './audio.js';
import { Input } from './input.js';
import { Renderer } from './render.js';
import { Scoreboard } from './scoreboard.js';
import { SHOTS } from './shots.js';

function buildPlayers() {
  const players = [];
  for (const team of ['home', 'away']) {
    const dir = team === 'home' ? 1 : -1;
    const slots = FORMATIONS['4-3-3'];
    ROSTERS[team].forEach((def, i) => {
      const p = new Player(team, def, dir);
      const s = slots[i];
      p.homeX = s[0] * dir; p.homeZ = s[1] * dir;
      p.x = p.homeX; p.z = p.homeZ;
      players.push(p);
    });
  }
  return players;
}

class Game {
  constructor() {
    const params = new URLSearchParams(location.search);
    this.shotNum = parseInt(params.get('shot') || '0', 10);
    this.frozen = this.shotNum > 0;
    this.clock = new MatchClock();
    this.tie = new TieAggregate();
    this.stats = new Stats();
    this.cards = new Cards();
    this.varReview = new VarReview();
    this.trap = new PressTrap();
    this.setPieces = new SetPieces();
    this.extraTime = new ExtraTime();
    this.formation = new Formation();
    this.crowd = new Crowd();
    this.ball = new Ball();
    this.passing = new Passing();
    this.shooting = new Shooting();
    this.audio = new AudioBank();
    this.players = buildPlayers();
    this.score = { home: 0, away: 0 };
    this.scorers = [];
    this.phase = 'title'; // title | play | halftime | var | fulltime | proof | penalties
    this.carrier = null;
    this.controlled = null;
    this.lastKicker = null;
    this.freeBallUntil = 0;
    this.now = 0;
    this.timeScale = 6; // match seconds per real second
    this.presser = null;
    this.offsideLineX = null;
    this.flagged = null;
    this.banner = null;
    this.bannerSub = null;
    this.meters = { pass: null, shot: null };
    this.shotPending = null;
    this.proofOpen = false;
    this.varTimer = 0;
    this.bannerTimer = 0;
    this.trapTimer = 0;
    this.prevPassHeld = false;
    this.prevShootHeld = false;
    this.kickoff();
    this.renderer = new Renderer(document.getElementById('gl'));
    this.renderer.frozen = this.frozen;
    this.hud = new Scoreboard(document.getElementById('hud'));
    this.hud.frozen = this.frozen;
    this.input = new Input(document.getElementById('hud'));
    if (this.frozen) {
      SHOTS[this.shotNum](this);
      this.clock.pause();
    }
    window.__goldcliff = this;
    this.last = performance.now();
    requestAnimationFrame((t) => this.frame(t));
  }

  playersOf(team) { return this.players.filter((p) => p.team === team); }

  kickoff() {
    // Reset to formation, ball centre, home kick off.
    const slots = FORMATIONS[this.formation.shape];
    for (const team of ['home', 'away']) {
      const dir = team === 'home' ? 1 : -1;
      this.playersOf(team).forEach((p, i) => {
        if (!p.on) return;
        const s = slots[i] || slots[slots.length - 1];
        p.homeX = s[0] * dir; p.homeZ = s[1] * dir;
        p.x = p.homeX; p.z = p.homeZ;
        p.pressing = false;
      });
    }
    this.ball.place(0, 0);
    this.carrier = this.playersOf('home').find((p) => p.num === 8 && p.on);
    this.controlled = this.carrier;
    this.ball.free = false;
    this.offsideLineX = null;
    this.flagged = null;
    this.setPieces.active = null;
    this.passing.lane = null;
    this.passing.inFlight = null;
    this.shotPending = null;
  }

  // --- events ---
  onGoal(team, scorer) {
    this.score[team]++;
    this.scorers.push({ team, name: scorer.name, minute: this.clock.minute() });
    const dot = this.stats.shotDots[this.stats.shotDots.length - 1];
    if (dot && dot.team === team) dot.scored = true;
    this.tie.setLeg2(this.score.home, this.score.away);
    this.crowd.goal();
    this.audio.crowdSwell(1);
    this.audio.whistle();
    this.banner = 'GOAL!';
    this.bannerSub = `${scorer.name} ${this.clock.minute()}' — GOLDCLIFF ${this.score.home}–${this.score.away} SEABREAK`;
    this.bannerTimer = 2.5;
    this.phase = 'var';
    this.varReview.start(scorer.name, this.clock.minute(), false);
    this.varTimer = 0;
  }

  onDisallowedGoal() {
    const last = this.scorers[this.scorers.length - 1];
    if (last) { this.score[last.team]--; this.scorers.pop(); }
    this.tie.setLeg2(this.score.home, this.score.away);
    this.banner = 'OFFSIDE — NO GOAL';
    this.bannerSub = 'VAR: GOAL DISALLOWED — OFFSIDE';
    this.bannerTimer = 3;
    this.phase = 'play';
    this.clock.start();
    // Free-kick restart for the defending team at the offside spot.
    const spot = this.flagged || this.ball;
    this.setPieces.freeKick('away', spot.x, spot.z);
    this.ball.place(spot.x, spot.z);
    this.ball.free = true;
    this.carrier = null;
  }

  onOffsidePass(receiver, lineX) {
    this.banner = 'OFFSIDE — NO GOAL';
    this.bannerSub = `${receiver.name} BEYOND THE LINE — INDIRECT FREE KICK`;
    this.bannerTimer = 3;
    this.crowd.offside();
    this.audio.whistle();
    this.offsideLineX = lineX;
    this.flagged = receiver;
    this.setPieces.freeKick('away', this.ball.x, this.ball.z);
    this.ball.free = true;
    this.carrier = null;
  }

  onTackle(tackler, carrier) {
    if (Math.random() < 0.4) {
      // Won the ball.
      this.carrier = tackler;
      this.ball.free = false;
      this.controlled = tackler.team === 'home' ? tackler : this.controlled;
      return;
    }
    if (Math.random() < 0.3) {
      // Foul — reckless if the tackler was sprinting.
      const card = this.cards.tackle(tackler, tackler.pressing && Math.random() < 0.5);
      if (card) {
        this.banner = card === 'red' ? 'RED CARD — SENT OFF' : 'YELLOW CARD';
        this.bannerSub = `${tackler.name} — RECKLESS TACKLE`;
        this.bannerTimer = 2.5;
        this.audio.whistle();
      }
      this.setPieces.freeKick(carrier.team, this.ball.x, this.ball.z);
    }
  }

  // --- main loop ---
  frame(t) {
    const rawDt = Math.min(0.05, (t - this.last) / 1000 || 0.016);
    this.last = t;
    if (!this.frozen) this.update(rawDt);
    this.render();
    requestAnimationFrame((tt) => this.frame(tt));
  }

  update(dt) {
    this.now += dt;
    const input = this.input;
    const fast = input.keys.has('KeyF');
    const mdt = dt * (fast ? 60 : this.timeScale);
    // --- global keys ---
    if (input.wasPressed('Enter')) {
      if (this.phase === 'title') { this.phase = 'play'; this.clock.start(); }
      else if (this.phase === 'halftime') { this.phase = 'play'; this.clock.beginPeriod(); }
      else if (this.phase === 'fulltime') { this.resetMatch(); }
      else if (this.phase === 'penalties') { this.takePenaltyKick(); }
    }
    if (input.wasPressed('KeyP') && (this.phase === 'play' || this.phase === 'proof')) {
      this.proofOpen = !this.proofOpen;
      this.phase = this.proofOpen ? 'proof' : 'play';
      if (this.phase === 'play') this.clock.start(); else this.clock.pause();
    }
    if (input.wasPressed('KeyQ') && this.phase === 'play') this.switchControlled();
    if (input.wasPressed('KeyU') && this.phase === 'play') this.useSub();
    if (this.phase === 'halftime') {
      if (input.wasPressed('Digit1')) this.formation.choose('4-3-3', this.playersOf('home'), 'home');
      if (input.wasPressed('Digit2')) this.formation.choose('4-4-2', this.playersOf('home'), 'home');
      if (input.wasPressed('Digit3')) this.formation.choose('5-3-2', this.playersOf('home'), 'home');
    }
    // --- clock --- (paused during VAR: the review happens after the goal)
    if (this.phase === 'play') {
      const ev = this.clock.tick(mdt);
      if (ev === 'half') { this.phase = 'halftime'; Stamina.halftime(this.players); this.audio.whistle(true); }
      else if (ev === 'fulltime') { this.onFullTime(); }
      else if (ev === 'et') { this.phase = 'play'; this.clock.beginPeriod(); }
    }
    // --- VAR review ---
    if (this.phase === 'var') {
      this.varTimer += dt;
      const verdict = this.varReview.update(dt);
      if (verdict) {
        if (verdict.verdict === 'GOAL STANDS') {
          this.phase = 'play';
          this.clock.start();
          this.kickoff();
          this.banner = null;
        } else this.onDisallowedGoal();
      }
    }
    if (this.bannerTimer > 0) { this.bannerTimer -= dt; if (this.bannerTimer <= 0 && this.phase !== 'var') this.banner = null; }
    // --- trap ---
    if (this.phase === 'play' && this.carrier) {
      if (this.trap.update(this.carrier, dt) === 'sprung') {
        this.banner = 'TRAP SPRUNG!';
        this.bannerSub = 'TWO DEFENDERS CONVERGE IN THE TRAP ZONE';
        this.bannerTimer = 1.5;
        this.trapTimer = 1;
      }
      if (this.trapTimer > 0) {
        this.trapTimer -= dt;
        if (this.trapTimer <= 0 && this.trap.state === 'SPRUNG') {
          const won = this.trap.resolve(Math.random);
          if (won) {
            const foes = this.playersOf(this.carrier.team === 'home' ? 'away' : 'home').filter((p) => p.on && p.role === 'DF');
            foes.sort((a, b) => Math.hypot(a.x - this.ball.x, a.z - this.ball.z) - Math.hypot(b.x - this.ball.x, b.z - this.ball.z));
            if (foes[0]) { this.carrier = foes[0]; this.ball.free = false; }
            this.banner = 'TRAP WINS THE BALL';
            this.bannerSub = `TRAPS SPRUNG ${this.trap.sprung} · BALLS WON ${this.trap.won}`;
            this.bannerTimer = 2;
          }
        }
      }
    }
    // --- controlled player movement + charging ---
    if (this.phase === 'play' && this.controlled && this.controlled.team === 'home') {
      const mv = input.moveVec();
      if (mv.active) {
        this.controlled.stepToward(
          this.controlled.x + mv.x * 5, this.controlled.z + mv.z * 5, dt, input.sprint);
        if (input.sprint) Stamina.drainSprint(this.controlled, dt);
      }
      if (this.carrier === this.controlled) {
        // Dribble: ball stays at the carrier's feet.
        this.ball.x = this.controlled.x + 0.8 * this.controlled.dir;
        this.ball.z = this.controlled.z;
        this.ball.h = 0;
        this.stats.possession.home += dt;
        // Pass charge.
        if (input.passCharging) { this.passing.charge = Math.min(1, this.passing.charge + dt / 1.2); this.updatePassLane(); }
        else if (this.prevPassHeld) {
          const aim = this.renderer.screenToGround(input.mouse.x, input.mouse.y);
          const recv = this.passing.pickReceiver(this.players, this.controlled, aim.x, aim.z);
          this.passing.release(this, recv);
          this.audio.kick();
        }
        // Shot charge.
        if (input.shootCharging) { this.shooting.charge = Math.min(1, this.shooting.charge + dt / 1.2); }
        else if (this.prevShootHeld) {
          const aim = this.renderer.screenToGround(input.mouse.x, input.mouse.y);
          this.shooting.release(this, Math.max(-3, Math.min(3, aim.z)));
          this.crowd.shot();
          this.audio.kick();
        }
      }
      this.prevPassHeld = input.passCharging;
      this.prevShootHeld = input.shootCharging;
      // Tackle / press.
      if (input.pressing && this.presser) this.onTackle(this.controlled, this.presser);
    }
    // --- AI (both teams) ---
    if (this.phase === 'play') TeamAI.step(this, dt);
    // --- ball physics + pickup + pass/shot resolution ---
    if (this.ball.free) {
      this.ball.update(dt);
      const passOut = this.passing.resolve(this);
      if (passOut) {
        if (passOut.kind === 'offside') this.onOffsidePass(passOut.receiver, passOut.lineX);
        else if (passOut.kind === 'caught' && passOut.receiver.team === 'home') this.controlled = passOut.receiver;
      }
      const shotOut = this.shooting.resolveAtGoal(this);
      if (shotOut === 'goal' && this.shotPending === null) {
        // resolveAtGoal already cleared shotPending; scorer = last kicker.
        this.onGoal(this.lastKicker.team, this.lastKicker);
      } else if (shotOut === 'saved') {
        this.banner = 'SAVED!'; this.bannerSub = 'THE KEEPER GETS A HAND TO IT'; this.bannerTimer = 1.5;
        this.crowd.save();
        this.ball.place(this.ball.x, this.ball.z);
        this.ball.free = true;
      } else if (shotOut === 'wide') {
        this.banner = 'WIDE'; this.bannerTimer = 1.2;
        this.ball.free = true;
      }
      // Pickup: nearest player within range, not the last kicker inside the grace window.
      if (this.phase === 'play' && this.ball.speed < 12) {
        let best = null, bd = 1.4;
        for (const p of this.players) {
          if (!p.on) continue;
          if (p === this.lastKicker && this.now < this.freeBallUntil) continue;
          const d = Math.hypot(p.x - this.ball.x, p.z - this.ball.z);
          if (d < bd) { bd = d; best = p; }
        }
        if (best) {
          this.carrier = best;
          this.ball.free = false;
          if (best.team === 'home') this.controlled = best;
          // Opponent AI takes a shot from close range sometimes.
          if (best.team === 'away' && Math.abs(best.x + 52.5) < 26 && Math.random() < 0.02) {
            this.shooting.charge = 0.7;
            this.shooting.release(this, (Math.random() - 0.5) * 5);
          }
        }
      }
    } else if (this.carrier) {
      // Carried ball follows its carrier (AI carriers too).
      this.ball.x = this.carrier.x + 0.8 * this.carrier.dir;
      this.ball.z = this.carrier.z;
      this.ball.h = 0;
      this.stats.possession[this.carrier.team] += dt;
    }
    // --- stamina: slow recovery for everyone not sprinting/pressing ---
    for (const p of this.players) {
      if (!p.on) continue;
      if (p !== this.controlled && !p.pressing) Stamina.recover(p, dt * 0.4);
      p.pressing = false;
    }
    this.crowd.dull(dt);
    input.endFrame();
  }

  updatePassLane() {
    if (!this.carrier) return;
    const aim = this.renderer.screenToGround(this.input.mouse.x, this.input.mouse.y);
    const recv = this.passing.pickReceiver(this.players, this.carrier, aim.x, aim.z);
    if (!recv) { this.passing.lane = null; this.meters.passOffside = false; return; }
    const dir = this.carrier.team === 'home' ? 1 : -1;
    const foes = this.playersOf(this.carrier.team === 'home' ? 'away' : 'home');
    const lineX = Offside.lastDefenderLine(foes, dir);
    const offside = Offside.isOffside(recv, this.ball.x, lineX, dir);
    this.passing.lane = { from: { x: this.carrier.x, z: this.carrier.z }, to: { x: recv.x, z: recv.z }, offside };
    this.meters.passOffside = offside;
    this.offsideLineX = lineX;
  }

  switchControlled() {
    const home = this.playersOf('home').filter((p) => p.on);
    home.sort((a, b) => Math.hypot(a.x - this.ball.x, a.z - this.ball.z) - Math.hypot(b.x - this.ball.x, b.z - this.ball.z));
    this.controlled = home[0] || this.controlled;
  }

  useSub() {
    if (this.formation.subsUsed >= 3) return;
    const tired = this.playersOf('home').filter((p) => p.on && p.role !== 'GK')
      .sort((a, b) => a.stamina - b.stamina)[0];
    if (!tired) return;
    const fresh = this.formation.substitute(this.players, 'home', tired.num, this.clock.minute());
    if (fresh) {
      this.banner = `SUBSTITUTION — ${fresh.name} ON`;
      this.bannerSub = `${tired.name} OFF · ${3 - this.formation.subsUsed} SUBS LEFT`;
      this.bannerTimer = 2.5;
      this.renderer.playerMesh(fresh);
    }
  }

  onFullTime() {
    if (this.clock.period === 2 && this.tie.needsExtraTime()) {
      this.banner = 'EXTRA TIME — 2×15';
      this.bannerSub = 'LEVEL ON AGGREGATE + AWAY GOALS';
      this.bannerTimer = 3;
      this.clock.beginExtraTime();
      this.phase = 'play';
      this.kickoff();
      return;
    }
    if (this.clock.period === 4 && this.tie.needsExtraTime()) {
      // Still level on aggregate after extra time: away goals decide, then penalties.
      const w = this.tie.afterExtraTime();
      if (w !== 'LEVEL') {
        this.phase = 'fulltime';
        this.clock.ended = true;
        this.banner = `${w} WIN ON AWAY GOALS`;
        this.bannerSub = `AGGREGATE LEVEL AFTER EXTRA TIME · AWAY GOALS ${this.tie.awayGoals().home}–${this.tie.awayGoals().away}`;
        this.audio.whistle(true);
        return;
      }
      this.phase = 'penalties';
      this.extraTime.startShootout();
      this.banner = 'PENALTIES — 5 EACH';
      this.bannerSub = 'PRESS ENTER TO TAKE A KICK';
      this.bannerTimer = 0;
      return;
    }
    this.phase = 'fulltime';
    this.clock.ended = true;
    this.audio.whistle(true);
    this.crowd.nudge(30);
  }

  takePenaltyKick() {
    const s = this.extraTime.shootout;
    if (!s || s.over) return;
    const team = s.kicks.length % 2 === 0 ? 'home' : 'away';
    const scored = Math.random() < 0.62;
    this.extraTime.kick(team, scored, Math.random);
    if (s.over) {
      this.banner = `${s.winner === 'home' ? 'GOLDCLIFF' : 'SEABREAK'} WIN THE SHOOTOUT ${s.home}–${s.away}`;
      this.bannerSub = 'PRESS ENTER TO PLAY AGAIN';
      this.phase = 'fulltime';
      this.clock.ended = true;
    }
  }

  resetMatch() {
    this.score = { home: 0, away: 0 };
    this.scorers = [];
    this.tie.setLeg2(0, 0);
    this.clock = new MatchClock();
    this.phase = 'play';
    this.clock.start();
    this.kickoff();
  }

  // --- HUD data ---
  hudState() {
    return {
      score: this.score,
      clock: this.clock.display(),
      half: this.phase === 'fulltime' ? 'FULL TIME (AET)' : this.clock.halfLabel(),
      aggregateLine: this.tie.line(),
      whoAdvances: this.tie.whoAdvances(this.clock.period),
      cards: this.cards.counts(),
    };
  }

  nearBallStamina(n = 6) {
    const ps = this.players.filter((p) => p.on);
    ps.sort((a, b) => Math.hypot(a.x - this.ball.x, a.z - this.ball.z) - Math.hypot(b.x - this.ball.x, b.z - this.ball.z));
    return ps.slice(0, n);
  }

  proofData() {
    const agg = this.tie.aggregate(), aw = this.tie.awayGoals();
    const poss = this.stats.possessionPct();
    const rem = Math.max(0, 90 * 60 - this.clock.total);
    const remStr = `${Math.floor(rem / 60)}:${String(Math.floor(rem % 60)).padStart(2, '0')}`;
    const edge = this.tie.awayGoalsLeader();
    return {
      score: this.score, clock: this.clock.display(), half: this.clock.halfLabel(),
      agg, awayGoals: aw, whoAdvances: this.tie.whoAdvances(this.clock.period),
      awayEdge: edge === 'LEVEL' ? 'AWAY GOALS LEVEL — PENALTIES IF STILL LEVEL AFTER ET' : `${edge} HOLD THE AWAY-GOALS EDGE`,
      ruleAway: edge === 'LEVEL' ? 'AWAY GOALS ARE LEVEL TOO.' : `${edge} HOLD THE AWAY-GOALS EDGE ${aw.home}–${aw.away}.`,
      pinch: this.tie.pinchLine(remStr, this.clock.period),
      poss,
      passPct: [this.stats.passPct('home'), this.stats.passPct('away')],
      passes: [`${this.stats.passes.home.comp}/${this.stats.passes.home.att}`, `${this.stats.passes.away.comp}/${this.stats.passes.away.att}`],
      shots: [this.stats.shots.home.total, this.stats.shots.away.total],
      shotsOn: [this.stats.shots.home.on, this.stats.shots.away.on],
      stamina: [Stamina.teamTotal(this.playersOf('home')), Stamina.teamTotal(this.playersOf('away'))],
      corners: [this.setPieces.corners.home, this.setPieces.corners.away],
      freeKicks: [this.setPieces.freeKicks.home, this.setPieces.freeKicks.away],
      cards: this.cards.counts(),
      subsUsed: this.formation.subsUsed,
      subLog: this.formation.subLog.map((s) => `${s.in} ${s.minute}'`).join(' · ') || 'NONE YET',
      traps: { sprung: this.trap.sprung, won: this.trap.won },
      varLog: this.varReview.log.map((v) => `VAR ${v.minute}' — ${v.verdict} (${v.scorer})`),
      scorers: this.scorers.map((s) => `${s.minute}' ${s.name} (${s.team === 'home' ? 'GOL' : 'SEA'})`),
      fork: `${this.formation.shape} CHOSEN AT HALF TIME · BENCH: FELL · BIRCH · ROWAN`,
      shotDots: this.stats.shotDots,
    };
  }

  fullTimeData() {
    const agg = this.tie.aggregate();
    return {
      clock: this.clock.display(),
      aggLine: `AGG ${agg.home}–${agg.away} — GOLDCLIFF WIN THE CLIFFTOP CUP`,
      scorers: this.scorers.map((s) => `${s.minute}' ${s.name} — ${s.team === 'home' ? 'GOLDCLIFF' : 'SEABREAK'}`),
    };
  }

  // --- render ---
  render() {
    this.renderer.render(this);
    const hud = this.hud, ctx = hud.ctx;
    ctx.clearRect(0, 0, 1280, 720);
    if (this.phase === 'title' && !this.frozen) {
      ctx.fillStyle = 'rgba(4,10,22,0.55)';
      ctx.fillRect(0, 0, 1280, 720);
      hud.text('GOLDCLIFF vs SEABREAK', 640, 260, 56, '#f5c542', 'center');
      hud.text(CUP_NAME, 640, 320, 22, '#ffffff', 'center');
      hud.text(STADIUM, 640, 352, 16, '#cfe0f2', 'center');
      hud.text('LEG 1: SEABREAK 2–2 GOLDCLIFF · GOLDCLIFF HOLD 2 AWAY GOALS', 640, 392, 16, '#f5c542', 'center');
      hud.text('PRESS ENTER TO KICK OFF', 640, 460, 20, '#ffffff', 'center');
      hud.text(CONTROLS, 640, 500, 14, '#cfe0f2', 'center');
      return;
    }
    if (this.phase === 'proof') { hud.drawProof(this.proofData()); return; }
    if (this.phase === 'fulltime') { hud.drawFullTime(this.fullTimeData()); return; }
    if (this.phase === 'halftime') { hud.drawHalftime(this.formation); return; }
    // Live HUD.
    const s = this.hudState();
    hud.drawScoreboard(s);
    hud.drawStamina(this.nearBallStamina(8));
    hud.drawCrowd(this.crowd.level);
    // Ball trail in screen space (thick, readable at diorama distance).
    if (this.ball.trail.length > 2 && this.ball.speed > 8) {
      ctx.save();
      ctx.strokeStyle = 'rgba(255,255,255,0.85)';
      ctx.lineWidth = 3;
      ctx.beginPath();
      this.ball.trail.forEach((t, i) => {
        const p = this.renderer.project(t.x, t.h + 0.55, t.z);
        if (i === 0) ctx.moveTo(p.x, p.y); else ctx.lineTo(p.x, p.y);
      });
      ctx.stroke();
      ctx.restore();
    }
    // Pass lane (red when the receiver is offside). Visible in play and in the VAR frame.
    if (this.passing.lane && (this.phase === 'play' || this.phase === 'var')) {
      const a = this.renderer.project(this.passing.lane.from.x, 0.5, this.passing.lane.from.z);
      const b = this.renderer.project(this.passing.lane.to.x, 0.5, this.passing.lane.to.z);
      ctx.save();
      ctx.strokeStyle = this.passing.lane.offside ? '#ff3b30' : '#ffffff';
      ctx.lineWidth = 3; ctx.setLineDash([10, 6]);
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.restore();
      // (The meter already says OFFSIDE! — no text on the lane itself, it collides
      // with the flag marker and the OFFSIDE LINE label.)
    }
    // Offside line (projected across the pitch).
    if (this.offsideLineX !== null && this.phase !== 'proof') {
      const a = this.renderer.project(this.offsideLineX, 0.1, -34);
      const b = this.renderer.project(this.offsideLineX, 0.1, 34);
      hud.drawOffsideLine(a, b);
    }
    // Flagged forward marker: circle on the player, OFFSIDE text to its right.
    if (this.flagged && this.phase === 'var') {
      const p = this.renderer.project(this.flagged.x, 3, this.flagged.z);
      ctx.fillStyle = '#ff3b30';
      ctx.beginPath(); ctx.arc(p.x, p.y, 14, 0, Math.PI * 2); ctx.fill();
      hud.text('⚑', p.x, p.y + 1, 18, '#ffffff', 'center');
      hud.text('OFFSIDE', p.x + 22, p.y, 12, '#ff6b60', 'left');
    }
    // Trap zone outline (projected polygon) + tag.
    if (this.phase === 'play' || this.phase === 'var') {
      const corners = [
        [TRAP_ZONE.x0, TRAP_ZONE.z0], [TRAP_ZONE.x1, TRAP_ZONE.z0],
        [TRAP_ZONE.x1, TRAP_ZONE.z1], [TRAP_ZONE.x0, TRAP_ZONE.z1],
      ].map(([x, z]) => this.renderer.project(x, 0.1, z));
      ctx.save();
      ctx.strokeStyle = this.trap.state === 'SPRUNG' ? '#ff3b30' : '#f5c542';
      ctx.lineWidth = 2; ctx.setLineDash([8, 6]);
      ctx.beginPath();
      ctx.moveTo(corners[0].x, corners[0].y);
      for (let i = 1; i < 4; i++) ctx.lineTo(corners[i].x, corners[i].y);
      ctx.closePath(); ctx.stroke();
      ctx.restore();
      const mid = this.renderer.project((TRAP_ZONE.x0 + TRAP_ZONE.x1) / 2, 0.1, (TRAP_ZONE.z0 + TRAP_ZONE.z1) / 2);
      hud.drawTrapTag({ x: mid.x, y: mid.y }, this.trap.state);
    }
    // Pressing defender tag (play + the VAR frame, where the presser is part of the story).
    if (this.presser && (this.phase === 'play' || this.phase === 'var')) {
      const p = this.renderer.project(this.presser.x, 3.2, this.presser.z);
      hud.text('PRESSING', p.x, p.y - 12, 11, '#ffb300', 'center');
    }
    // Aim arrow for set pieces (screen-space line from ball toward the aim point).
    if (this.setPieces.active) {
      const sp = this.setPieces.active;
      const a = this.renderer.project(this.ball.x, 0.5, this.ball.z);
      const b = this.renderer.project(this.ball.x + (sp.team === 'home' ? 18 : -18), 1.5, sp.aimZ);
      ctx.save();
      ctx.strokeStyle = '#f5c542'; ctx.lineWidth = 3;
      ctx.beginPath(); ctx.moveTo(a.x, a.y); ctx.lineTo(b.x, b.y); ctx.stroke();
      ctx.restore();
      hud.drawSetPiece(sp);
    }
    // Meters: live charge values override staged ones when playing.
    const meters = { ...this.meters };
    if (this.phase === 'play' && !this.frozen) {
      if (this.input.passCharging) { meters.pass = this.passing.charge; meters.passOffside = this.meters.passOffside; }
      else meters.pass = null;
      if (this.input.shootCharging) { meters.shot = this.shooting.charge; meters.shotNote = ''; }
      else meters.shot = null;
    }
    hud.drawMeters(meters);
    if (this.varReview.reviewing) hud.drawVarPanel(this.varReview.active);
    if (this.banner) hud.drawBanner(this.banner, this.bannerSub);
    hud.drawControls();
    // Shot height readout (the ball rising, shadow separating).
    if (this.ball.h > 0.8 && this.phase === 'play') {
      const p = this.renderer.project(this.ball.x, this.ball.h + 1.5, this.ball.z);
      hud.text(`BALL H ${this.ball.h.toFixed(1)}m`, p.x, p.y, 13, '#ffffff', 'center');
    }
  }
}

new Game();
