# GOLDCLIFF vs SEABREAK — The Clifftop Cup Final, 2nd Leg

An isometric 2.5D 11-a-side full-rules soccer game in a golden-hour clifftop stadium,
built for the make.fun "Make the best soccer game" bounty (`best-soccer-game-20261207-1600`).

## The match

Leg 1 at Seabreak ended **SEABREAK 2–2 GOLDCLIFF** — Goldcliff carry 2 away goals into
the 2nd leg at home. The tie is live on the scoreboard: aggregate, away goals, and who
advances if the whistle went now. Level on aggregate at 90:00 means extra time (2×15);
if still level after extra time, away goals decide, then penalties.

## Systems

- **Two-legged tie** — aggregate + away-goals rule, live on the HUD and the proof screen.
- **Press trap** — a marked zone on the left touchline corridor; enter it and two
  defenders converge. ARMED / SPRUNG / WON, counted on the proof screen.
- **Offside** — a live last-defender line drawn dashed across the pitch; a pass to a
  receiver beyond it turns the lane red and flags OFFSIDE — NO GOAL.
- **VAR** — every goal is reviewed (offside / goal-line); a disallowed goal returns the
  match to the pre-goal state. The VAR log persists to the proof screen.
- **Cards, set pieces, stamina, pressing, charged passing/shooting, crowd meter,
  extra time + penalties, halftime formation fork (4-3-3 / 4-4-2 / 5-3-2), 3 named subs.**

## Controls

WASD move · Space pass (hold to charge) · X shoot (hold to charge) · Shift sprint ·
mouse aim / click a receiver · Q switch · T press/tackle · U sub · P proof panel ·
1/2/3 formation at half time · F fast-forward clock · Enter kick off / resume.

## Shots

1. `01-cover.png` — 21:07, 1ST HALF, 0–0 (AGG 2–2), rising shot, keeper full stretch.
2. `02-var.png` — 74:12, 2ND HALF, 1–0, VAR offside disallowal, trap armed, red pass lane.
3. `03-proof.png` — 80:26, 2ND HALF, 1–1, full proof panel (tie arithmetic, VAR log).
4. `04-fulltime.png` — 120:00, FULL TIME (AET), 2–1 (AGG 4–3), WREN 113' winner.

## Run

`node serve.ts` → http://localhost:8080 — `?shot=1..4` loads a staged screenshot state.
