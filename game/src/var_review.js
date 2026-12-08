// VAR: checks every goal (offside / goal-line), short review, verdict, persistent log.
export class VarReview {
  constructor() {
    this.log = []; // { minute, scorer, verdict } verdict: 'GOAL STANDS' | 'OFFSIDE — NO GOAL'
    this.active = null; // { scorer, minute, checks: [..], t }
    this.lastVerdict = null;
  }
  // Begin a review after a goal. scorerOffside=true means the goal was offside (staged 74').
  start(scorer, minute, scorerOffside) {
    this.active = { scorer, minute, scorerOffside, t: 0, checks: ['OFFSIDE', 'GOAL-LINE'] };
    return this.active;
  }
  update(dt) {
    if (!this.active) return null;
    this.active.t += dt;
    if (this.active.t >= 2.5) {
      const v = this.active.scorerOffside ? 'OFFSIDE — NO GOAL' : 'GOAL STANDS';
      const entry = { minute: this.active.minute, scorer: this.active.scorer, verdict: v };
      this.log.push(entry);
      this.lastVerdict = entry;
      this.active = null;
      return entry;
    }
    return null;
  }
  get reviewing() { return this.active !== null; }
}
