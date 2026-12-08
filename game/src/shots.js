// Staged states for the 4 screenshots: one consistent save state, exact numbers,
// deterministic (seeded PRNG — no Math.random here, so re-captures are byte-identical).
import { FORMATIONS } from './config.js';

// Deterministic PRNG (mulberry32).
export function seeded(seed) {
  let a = seed >>> 0;
  return () => {
    a |= 0; a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

// Place all 22 players on formation slots with seeded jitter. dir: home attacks +x.
function placeAll(game, rng, shape = '4-3-3') {
  const slots = FORMATIONS[shape];
  for (const team of ['home', 'away']) {
    const dir = team === 'home' ? 1 : -1;
    const players = game.players.filter((p) => p.team === team && p.on);
    players.forEach((p, i) => {
      const s = slots[i] || slots[slots.length - 1];
      p.homeX = s[0] * dir; p.homeZ = s[1] * dir;
      p.x = p.homeX + (rng() - 0.5) * 6;
      p.z = p.homeZ + (rng() - 0.5) * 8;
    });
  }
}

function setStamina(game, rng, base, spread) {
  for (const p of game.players) {
    if (!p.on) continue;
    p.stamina = Math.max(30, Math.min(100, base + (rng() - 0.5) * spread));
  }
}

function find(game, team, num) { return game.players.find((p) => p.team === team && p.num === num); }

export const SHOTS = {
  // 01-cover: 21:07 1ST HALF 0-0, AGG 2-2, rising shot to the top corner.
  1(game) {
    const rng = seeded(2107);
    game.clock.setAbsolute(21 * 60 + 7, 1);
    game.score = { home: 0, away: 0 };
    game.scorers = [];
    game.tie.setLeg2(0, 0);
    game.phase = 'play';
    game.banner = null;
    game.varReview.log = [];
    game.stats.possession = { home: 640, away: 560 };
    game.stats.passes = { home: { att: 21, comp: 18 }, away: { att: 19, comp: 15 } };
    game.stats.shots = { home: { total: 2, on: 1 }, away: { total: 1, on: 0 } };
    game.crowd.level = 55;
    game.trap.state = 'ARMED';
    game.formation.shape = '4-3-3';
    game.formation.subsUsed = 0;
    placeAll(game, rng);
    setStamina(game, rng, 92, 12);
    // The spectacle: ASHFORD (#7) has just shot; ball rising to the top corner.
    const shooter = find(game, 'home', 7);
    shooter.x = 34; shooter.z = 4; shooter.stamina = 88;
    const keeper = find(game, 'away', 1);
    keeper.x = 50.5; keeper.z = 2.4; // full stretch toward the top corner
    game.ball.place(44, 1.5);
    game.ball.h = 2.1; game.ball.vh = 6; game.ball.vx = 14; game.ball.vz = 0.5;
    game.ball.trail = [{ x: 34, z: 4, h: 0.4 }, { x: 37, z: 3.2, h: 1.1 }, { x: 40, z: 2.4, h: 1.7 }, { x: 44, z: 1.5, h: 2.1 }];
    game.ball.free = true;
    game.carrier = null;
    game.controlled = shooter;
    game.shotPending = { team: 'home', fromX: 34, fromZ: 4, dist: 18, power: 0.85 };
    game.meters = { pass: null, shot: 0.85, shotNote: '' };
  },
  // 02-var: 74:12 2ND HALF 1-0, VAR offside disallowal, trap armed, red pass lane.
  2(game) {
    const rng = seeded(7412);
    game.clock.setAbsolute(74 * 60 + 12, 2);
    game.score = { home: 1, away: 0 };
    game.scorers = [{ team: 'home', name: 'ASHFORD', minute: 61 }];
    game.tie.setLeg2(1, 0);
    game.phase = 'var';
    game.banner = 'OFFSIDE — NO GOAL';
    game.bannerSub = 'FENN BEYOND THE LINE · VAR CHECKING';
    game.varReview.active = { scorer: 'FENN', minute: 74, scorerOffside: true, t: 1.2, checks: ['OFFSIDE', 'GOAL-LINE'] };
    game.varReview.log = [];
    game.stats.possession = { home: 700, away: 620 };
    game.stats.passes = { home: { att: 41, comp: 35 }, away: { att: 34, comp: 26 } };
    game.stats.shots = { home: { total: 6, on: 4 }, away: { total: 3, on: 1 } };
    game.cards.yellows = { home: 1, away: 1 };
    game.crowd.level = 62;
    game.trap.state = 'ARMED';
    game.trap.sprung = 2; game.trap.won = 1;
    game.formation.shape = '4-3-3';
    game.formation.subsUsed = 0;
    placeAll(game, rng);
    setStamina(game, rng, 68, 34);
    // Stamina anchors from the brief: one player ST 58, another ST 91.
    find(game, 'home', 7).stamina = 58;
    find(game, 'away', 2).stamina = 91;
    // Offside line at x=18; flagged forward WREN (#9) beyond it at x=24.
    game.offsideLineX = 18;
    const carrier = find(game, 'home', 7);
    carrier.x = 8; carrier.z = -6;
    const receiver = find(game, 'home', 9);
    receiver.x = 24; receiver.z = 8; // beyond the line — flagged
    game.flagged = receiver;
    game.ball.place(8, -6);
    game.ball.free = false;
    game.carrier = carrier;
    game.controlled = carrier;
    // Pass charging mid-way, lane to the offside receiver (red).
    game.passing.charge = 0.62;
    game.passing.lane = { from: { x: 8, z: -6 }, to: { x: 24, z: 8 }, offside: true };
    game.meters = { pass: 0.62, passOffside: true, shot: null };
    // Pressing defender highlighted.
    const presser = find(game, 'away', 6);
    presser.x = 10.5; presser.z = -4; presser.pressing = true;
    game.presser = presser;
    // Free-kick wall forming near the ball + aim arrow (the restart being set up).
    game.setPieces.active = { kind: 'freekick', team: 'away', x: 8, z: -6, aimZ: 2 };
    for (const [num, dz] of [[3, -3], [4, 0], [5, 3], [2, 6]]) {
      const w = find(game, 'away', num);
      w.x = 13; w.z = -6 + dz;
    }
  },
  // 03-proof: 80:26 2ND HALF 1-1, full proof panel. Numbers must all check out.
  3(game) {
    const rng = seeded(8026);
    game.clock.setAbsolute(80 * 60 + 26, 2);
    game.score = { home: 1, away: 1 };
    game.scorers = [
      { team: 'home', name: 'ASHFORD', minute: 61 },
      { team: 'away', name: 'DRAY', minute: 80 },
    ];
    game.tie.setLeg2(1, 1);
    game.phase = 'proof';
    game.banner = null;
    game.varReview.log = [
      { minute: 74, scorer: 'FENN', verdict: 'OFFSIDE — NO GOAL' },
      { minute: 80, scorer: 'DRAY', verdict: 'GOAL STANDS' },
    ];
    game.varReview.active = null;
    // Proof numbers (all sums check out): possession 54/46; passes GOL 46 att/40 comp = 87%,
    // SEA 38 att/30 comp = 79%; shots 7-4, on target 5-3; stamina totals 76/74.
    game.stats.possession = { home: 2592, away: 2208 }; // 54% / 46%
    game.stats.passes = { home: { att: 46, comp: 40 }, away: { att: 38, comp: 30 } };
    game.stats.shots = { home: { total: 7, on: 5 }, away: { total: 4, on: 3 } };
    game.stats.shotDots = [
      { x: 30, z: 4, team: 'home', scored: true }, { x: 38, z: -8, team: 'home', scored: false },
      { x: 22, z: 12, team: 'home', scored: false }, { x: 44, z: 2, team: 'home', scored: false },
      { x: 18, z: -14, team: 'home', scored: false }, { x: 40, z: 10, team: 'home', scored: false },
      { x: 28, z: -2, team: 'home', scored: false },
      { x: -28, z: 6, team: 'away', scored: true }, { x: -36, z: -10, team: 'away', scored: false },
      { x: -20, z: -4, team: 'away', scored: false }, { x: -42, z: 8, team: 'away', scored: false },
    ];
    game.cards.yellows = { home: 2, away: 1 };
    game.cards.reds = { home: 0, away: 0 };
    game.setPieces.corners = { home: 6, away: 4 };
    game.setPieces.freeKicks = { home: 9, away: 7 };
    game.trap.sprung = 3; game.trap.won = 2;
    game.formation.shape = '4-4-2';
    game.formation.subsUsed = 2;
    game.formation.subLog = [{ minute: 71, in: 'FELL', out: 'HARLOW' }, { minute: 78, in: 'BIRCH', out: 'PELHAM' }];
    game.crowd.level = 74;
    placeAll(game, rng, '4-4-2');
    setStamina(game, rng, 70, 30);
    // Stamina totals must read exactly 76 / 74: set every player to the exact value.
    const setTeam = (team, total) => {
      const ps = game.players.filter((p) => p.team === team && p.on);
      ps.forEach((p) => { p.stamina = total; });
    };
    setTeam('home', 76); setTeam('away', 74);
    game.ball.place(12, 6);
    game.ball.free = false;
    game.carrier = find(game, 'home', 9);
    game.controlled = game.carrier;
    game.meters = { pass: null, shot: null };
  },
  // 04-fulltime: 120:00 FULL TIME (AET) 2-1, AGG 4-3, WREN 113' winner.
  4(game) {
    const rng = seeded(12000);
    game.clock.setAbsolute(120 * 60, 4);
    game.clock.ended = true;
    game.score = { home: 2, away: 1 };
    game.scorers = [
      { team: 'home', name: 'ASHFORD', minute: 61 },
      { team: 'away', name: 'DRAY', minute: 80 },
      { team: 'home', name: 'WREN', minute: 113 },
    ];
    game.tie.setLeg2(2, 1);
    game.phase = 'fulltime';
    game.banner = null;
    game.varReview.log = [
      { minute: 74, scorer: 'FENN', verdict: 'OFFSIDE — NO GOAL' },
      { minute: 80, scorer: 'DRAY', verdict: 'GOAL STANDS' },
      { minute: 113, scorer: 'WREN', verdict: 'GOAL STANDS' },
    ];
    game.stats.possession = { home: 3888, away: 3312 };
    game.stats.passes = { home: { att: 58, comp: 49 }, away: { att: 51, comp: 39 } };
    game.stats.shots = { home: { total: 11, on: 7 }, away: { total: 6, on: 4 } };
    game.cards.yellows = { home: 2, away: 1 };
    game.setPieces.corners = { home: 8, away: 5 };
    game.setPieces.freeKicks = { home: 12, away: 9 };
    game.trap.sprung = 4; game.trap.won = 3;
    game.formation.shape = '4-4-2';
    game.formation.subsUsed = 2;
    game.formation.subLog = [{ minute: 71, in: 'FELL', out: 'HARLOW' }, { minute: 78, in: 'BIRCH', out: 'PELHAM' }];
    game.crowd.level = 100;
    game.crowd.banner = 'GOAL!';
    placeAll(game, rng, '4-4-2');
    setStamina(game, rng, 52, 30);
    // Celebration: Goldcliff players cluster near the corner; keeper on the ground.
    const wren = find(game, 'home', 9);
    wren.x = 40; wren.z = 18;
    const ash = find(game, 'home', 7);
    ash.x = 38; ash.z = 14;
    const keeper = find(game, 'away', 1);
    keeper.x = 50; keeper.z = 3;
    game.ball.place(46, 12);
    game.ball.free = true;
    game.carrier = null;
    game.controlled = wren;
    game.meters = { pass: null, shot: null };
  },
};
