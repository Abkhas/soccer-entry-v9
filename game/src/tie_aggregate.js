// Two-legged tie: leg-1 result, aggregate, away goals, who advances. One job: the tie.
//
// RULE (applied honestly, and printed on the proof panel): level on aggregate at 90:00
// means EXTRA TIME 2x15; if still level after extra time, AWAY GOALS decide; if away
// goals are also level, penalties. (Away goals decide AFTER extra time, not at 90:00 —
// the format used by cups that keep the away-goals rule past full time.)
import { LEG1 } from './config.js';

export class TieAggregate {
  constructor() {
    this.leg1 = { ...LEG1 }; // SEABREAK 2 - 2 GOLDCLIFF (leg 1 at Seabreak)
    this.leg2 = { home: 0, away: 0 }; // this match: GOLDCLIFF home, SEABREAK away
  }
  setLeg2(home, away) { this.leg2 = { home, away }; }
  // Aggregate: leg1 home team was SEABREAK, so leg1 "home" goals belong to SEABREAK.
  aggregate() {
    // Goldcliff total = leg1 away goals (2) + leg2 home goals; Seabreak total = leg1 home (2) + leg2 away.
    return { home: this.leg1.away + this.leg2.home, away: this.leg1.home + this.leg2.away };
  }
  // Away goals: Goldcliff scored 2 away in leg 1; Seabreak score away in leg 2.
  awayGoals() { return { home: this.leg1.away, away: this.leg2.away }; }
  awayGoalsLeader() {
    const w = this.awayGoals();
    if (w.home > w.away) return 'GOLDCLIFF';
    if (w.away > w.home) return 'SEABREAK';
    return 'LEVEL';
  }
  line() {
    const a = this.aggregate(), w = this.awayGoals();
    return `AGG ${a.home}–${a.away} · AWAY: GOL ${w.home} – SEA ${w.away}`;
  }
  // Who advances if the whistle went now. Periods 1-2: aggregate leader, else LEVEL
  // (extra time follows). Periods 3-4 (extra time): aggregate leader, else the
  // away-goals leader, else LEVEL (penalties follow).
  whoAdvances(period = 2) {
    const a = this.aggregate();
    if (a.home > a.away) return 'GOLDCLIFF';
    if (a.away > a.home) return 'SEABREAK';
    if (period >= 3) return this.awayGoalsLeader();
    return 'LEVEL';
  }
  needsExtraTime() { const a = this.aggregate(); return a.home === a.away; }
  // At the end of extra time, if still level on aggregate, away goals decide.
  afterExtraTime() {
    const a = this.aggregate();
    if (a.home !== a.away) return a.home > a.away ? 'GOLDCLIFF' : 'SEABREAK';
    return this.awayGoalsLeader();
  }
  // Plain-English pinch line for the proof panel.
  pinchLine(remaining, period = 2) {
    const a = this.aggregate();
    if (a.home !== a.away) {
      const l = a.home > a.away ? 'GOLDCLIFF' : 'SEABREAK';
      return `${l} AHEAD ON AGGREGATE ${a.home}–${a.away} — SEE IT OUT`;
    }
    if (period >= 3) {
      const e = this.awayGoalsLeader();
      return e === 'LEVEL'
        ? `LEVEL ON AGG + AWAY GOALS — PENALTIES IF IT STAYS LIKE THIS`
        : `LEVEL ON AGGREGATE — ${e} HOLD THE AWAY-GOALS EDGE`;
    }
    return `LEVEL ON AGGREGATE — A GOAL NOW WINS IT · ${remaining} LEFT, THEN EXTRA TIME 2×15`;
  }
}
