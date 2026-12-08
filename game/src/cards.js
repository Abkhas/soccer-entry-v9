// Cards: fouls counted per side and per player; reckless tackle = yellow, second = red.
export class Cards {
  constructor() {
    this.fouls = { home: 0, away: 0 };
    this.yellows = { home: 0, away: 0 };
    this.reds = { home: 0, away: 0 };
    this.booked = new Map(); // player id -> yellow count
    this.log = [];
  }
  // A tackle. reckless=true when sprinting into a tackle from behind / at full press.
  tackle(player, reckless) {
    const team = player.team;
    this.fouls[team]++;
    if (!reckless) return null;
    const id = player.team + ':' + player.num;
    const n = (this.booked.get(id) || 0) + 1;
    this.booked.set(id, n);
    if (n >= 2) {
      this.reds[team]++;
      player.on = false; // sent off: 10 men
      this.log.push(`${player.name} (${team === 'home' ? 'GOL' : 'SEA'}) — 2ND YELLOW, SENT OFF`);
      return 'red';
    }
    this.yellows[team]++;
    this.log.push(`${player.name} (${team === 'home' ? 'GOL' : 'SEA'}) — YELLOW, RECKLESS TACKLE`);
    return 'yellow';
  }
  counts() { return { Y: [this.yellows.home, this.yellows.away], R: [this.reds.home, this.reds.away] }; }
}
