// GOLDCLIFF vs SEABREAK — Clifftop Cup Final, 2nd leg.
// Shared constants: teams, rosters, leg-1 result, pitch geometry, controls.
export const PITCH = { W: 105, H: 68, GOAL_W: 7.32, GOAL_H: 2.44 };

export const LEG1 = { home: 2, away: 2 }; // 1st leg at Seabreak: SEABREAK 2-2 GOLDCLIFF
// Leg-1 scorers (for the proof panel): SEABREAK DRAY 23', FENN 67'; GOLDCLIFF ASHFORD 41', WREN 78'.
export const LEG1_SCORERS = [
  { team: 'away', name: 'DRAY', minute: 23 },
  { team: 'home', name: 'ASHFORD', minute: 41 },
  { team: 'away', name: 'FENN', minute: 67 },
  { team: 'home', name: 'WREN', minute: 78 },
];

export const TEAMS = {
  home: { key: 'home', name: 'GOLDCLIFF', short: 'GOL', colour: 0xf2c230, trim: 0xffffff, kit: '#f2c230' },
  away: { key: 'away', name: 'SEABREAK', short: 'SEA', colour: 0x14558f, trim: 0xf2c230, kit: '#14558f' },
};

// Invented surnames only — no real footballers.
function roster(home) {
  const gold = [
    ['KESTREL', 1, 'GK'], ['BRINE', 2, 'DF'], ['CLIFF', 3, 'DF'], ['MARLOW', 4, 'DF'], ['SABLE', 5, 'DF'],
    ['FENN', 6, 'MF'], ['ASHFORD', 7, 'MF'], ['DRAY', 8, 'MF'], ['WREN', 9, 'FW'], ['HARLOW', 10, 'FW'], ['TAMSIN', 11, 'FW'],
  ];
  const sea = [
    ['ORRIN', 1, 'GK'], ['VOSS', 2, 'DF'], ['KELPIE', 3, 'DF'], ['DUNNE', 4, 'DF'], ['SALTBURN', 5, 'DF'],
    ['MERROW', 6, 'MF'], ['CORBIN', 7, 'MF'], ['FENN', 8, 'MF'], ['DRAY', 9, 'FW'], ['HAVEN', 10, 'FW'], ['LOCK', 11, 'FW'],
  ];
  // FENN and DRAY appear on both sides in the brief story as Seabreak scorers; keep the
  // Goldcliff midfielders distinct to avoid confusion on the proof panel.
  const goldFixed = gold.map(([n, num, role]) => (n === 'FENN' ? ['PELHAM', num, role] : n === 'DRAY' ? ['QUILL', num, role] : [n, num, role]));
  const list = home ? goldFixed : sea;
  return list.map(([name, num, role]) => ({ name, num, role, stamina: 100, on: true }));
}

export const ROSTERS = { home: roster(true), away: roster(false) };

export const BENCH = {
  home: [
    { name: 'FELL', num: 14, role: 'FW', stamina: 100 },
    { name: 'BIRCH', num: 15, role: 'MF', stamina: 100 },
    { name: 'ROWAN', num: 16, role: 'DF', stamina: 100 },
  ],
  away: [
    { name: 'PIKE', num: 14, role: 'FW', stamina: 100 },
    { name: 'GULL', num: 15, role: 'MF', stamina: 100 },
    { name: 'SHORE', num: 16, role: 'DF', stamina: 100 },
  ],
};

export const FORMATIONS = {
  '4-3-3': [[-48, 0], [-30, -20], [-32, -7], [-32, 7], [-30, 20], [-12, -14], [-10, 0], [-12, 14], [12, -18], [16, 0], [12, 18]],
  '4-4-2': [[-48, 0], [-30, -20], [-32, -7], [-32, 7], [-30, 20], [-14, -22], [-12, -8], [-12, 8], [-14, 22], [14, -10], [14, 10]],
  '5-3-2': [[-48, 0], [-30, -24], [-32, -12], [-32, 0], [-32, 12], [-30, 24], [-10, -12], [-10, 0], [-10, 12], [16, -9], [16, 9]],
};

export const CONTROLS = 'WASD MOVE · SPACE PASS · SHIFT SPRINT · MOUSE AIM';
export const CUP_NAME = 'THE CLIFFTOP CUP — FINAL, 2ND LEG';
export const STADIUM = 'CLIFFTOP BOWL, GOLDCLIFF';
