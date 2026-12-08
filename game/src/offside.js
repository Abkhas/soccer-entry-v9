// Offside: live last-defender line, offside calls, flag. One job: the line.
export class Offside {
  // Second-last opponent (incl. keeper) x for the attacking direction dir (+1 home attacks +x).
  static lastDefenderLine(defenders, dir) {
    const xs = defenders.filter((p) => p.on).map((p) => p.x * dir).sort((a, b) => b - a);
    const second = xs.length > 1 ? xs[1] : xs[0] ?? 0;
    return second * dir;
  }
  // A receiver is offside if ahead of the ball AND ahead of the second-last defender,
  // in the attacking half.
  static isOffside(receiver, ballX, lineX, dir) {
    const rx = receiver.x * dir, bx = ballX * dir, lx = lineX * dir;
    return rx > bx && rx > lx && rx > 0;
  }
  // Pass-lane colour: the line as a live decision tool.
  static laneColour(offside) { return offside ? '#ff3b30' : '#ffffff'; }
}
