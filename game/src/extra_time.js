// Extra time + penalties: 2x15 if level on agg + away goals, then a shootout.
import { ET_LEN } from './match_clock.js';

export class ExtraTime {
  constructor() {
    this.shootout = null; // { kicks: [{team, scored}], home: 0, away: 0, round: 1 }
  }
  // Decide at 90:00 from the tie object.
  static needed(tie) { return tie.needsExtraTime(); }
  startShootout() {
    this.shootout = { kicks: [], home: 0, away: 0, round: 1, over: false, winner: null };
    return this.shootout;
  }
  // One penalty kick: scored boolean. Alternating, 5 each, then sudden death.
  kick(team, scored, rng) {
    const s = this.shootout; if (!s || s.over) return null;
    s.kicks.push({ team, scored, round: s.round });
    if (scored) s[team]++;
    const total = s.kicks.length;
    if (total % 2 === 0) s.round = total / 2 + 1;
    if (total >= 10) {
      if (s.home !== s.away) { s.over = true; s.winner = s.home > s.away ? 'home' : 'away'; }
    } else if (total >= 6) {
      // Early clinch: one side cannot catch up in the remaining kicks.
      const homeLeft = 5 - Math.ceil(total / 2), awayLeft = 5 - Math.floor(total / 2);
      if (s.home > s.away + awayLeft) { s.over = true; s.winner = 'home'; }
      if (s.away > s.home + homeLeft) { s.over = true; s.winner = 'away'; }
    }
    return s;
  }
}
