# Soccer v9 build handoff — GOLDCLIFF vs SEABREAK, The Clifftop Cup Final, 2nd Leg

**BUILD COMPLETE, VERIFIED, PUSHED — NOT bundled, NOT gated, NOT submitted.**
Gate vs live v6 (bar ≥0.65) and submit are the parent's job. Do NOT submit from PC.

## Repo

- https://github.com/Abkhas/soccer-entry-v9 — public
- Local clone: `~/workspace/soccer-entry-v9`
- Bounty: `best-soccer-game-20261207-1600` ($100 FREE, top 50 paid). Final Tue 8 Dec 2026 23:00 WIB.
- Live entry to beat: v6 "HIGHFELL vs DUNMOOR" (submission 01a254b8, r3 rank 258/15,619, 71.6584%).
- Parallel challenger v8 (FB2, night-rain 3D 11v11) builds separately — gate picks the best; only one submits.

## Commit

- **Game commit (SUBMIT THIS): `554c09e782424066e4a5e863fc186607bc3f9b6b`** (main + master, identical, verified via GitHub API).
- 38 files. `main.ts` AND `.makefun/freshness.json` IN the pushed commit (verified, paths only, remote tree identical to local).
- Anchor: `f3bae7e9`, drand round 34641491, wallet `BJ7NWfrJ19RVtsJ89GScVVX4vGr9EvJb2QwFUSPDwTit` (must be an entry wallet at submit time).
- About set: homepage https://make.fun/competitions/best-soccer-game-20261207-1600, topics makefun, game, soccer.
- Handoff committed separately after verification (docs-only; does not change the dossier — dev/ is not part of the entry output). **Submit `--commit 554c09e782424066e4a5e863fc186607bc3f9b6b` (game commit).**

## ⚠️ TIE-RULE CORRECTION — the brief's away-goals arithmetic was internally inconsistent (fixed in the build, see below)

The brief said: at 80:26 (leg 2 1–1, AGG 3–3) "Seabreak lead 2–1 on away goals, so Goldcliff MUST score", and the panel's rule line said "IF LEVEL ON AGG + AWAY GOALS: EXTRA TIME". Both are wrong given leg 1 = SEABREAK 2–2 GOLDCLIFF at Seabreak:

1. Away goals are **GOL 2 – SEA 1** (Goldcliff scored 2 away in leg 1; Seabreak scored 1 away in leg 2). **Goldcliff** hold the away-goals edge, not Seabreak — "SEABREAK AHEAD" on the panel would be an arithmetic error the judge can spot.
2. Under "away goals decide at 90:00", a 1–1 leg 2 (AGG 3–3, away 2–1) means Goldcliff advance AT 90:00 — **no extra time, no 113' winner**. The brief's own rule line contradicts shot 4.

**Fix applied (keeps every brief number — scores, aggregates, away-goal counts, 113' winner):** the cup rule is now **level on aggregate at 90:00 → extra time 2×15; if still level after ET, away goals decide; if away goals are also level, penalties** (a real format — away goals applied after extra time). Every line agrees now:
- Shot 1 (0–0, AGG 2–2): chip "LEVEL ON AGGREGATE — EXTRA TIME IF IT STAYS LIKE THIS".
- Shot 2 (1–0, AGG 3–2): chip "WHO ADVANCES IF THE WHISTLE WENT NOW: GOLDCLIFF".
- Shot 3 (1–1, AGG 3–3): "AWAY GOALS: GOL 2 – SEA 1 · GOLDCLIFF HOLD THE AWAY-GOALS EDGE" + "LEVEL ON AGGREGATE — A GOAL NOW WINS IT · 9:34 LEFT, THEN EXTRA TIME 2×15" + rule box "IF LEVEL ON AGGREGATE AT 90:00 / EXTRA TIME 2×15 — THEN AWAY GOALS / GOLDCLIFF HOLD THE AWAY-GOALS EDGE 2–1. / IF STILL LEVEL AFTER ET: PENALTIES."
- Shot 4 (2–1 AET, AGG 4–3): the ET winner decides it outright.
- Live game implements the same rule: `TieAggregate.whoAdvances(period)`, `needsExtraTime()` (aggregate level), `afterExtraTime()` (away goals decide), penalties if also level. Playtest verified: level at 90:00 → ET; end of ET level on agg → "GOLDCLIFF WIN ON AWAY GOALS" → full time.
- If the parent prefers the brief's literal (wrong) wording, the panel must be re-briefed — do NOT just flip the arrow back; the arithmetic will not survive the judge.

## Kit check (fresh kit 159, commit 554c09e)

**5 passed, 1 failed, 17 skipped, 3 checked at submission.**
Passed: `competition_open`, `snapshot` (38 files, 1,316,929 bytes), `license_osi` (MIT), `entrypoint` (main.ts, node22), `repo_created_after_open` (beacon root f3bae7e9, drand 34641491).
Failed (expected before bundling): `transcripts_present` only.

## Run-gate (exactly as the grader does, as user `nobody`)

- Two runs of `MAKEFUN_OUTPUT_DIR=out node main.ts` on a /tmp copy, exit 0: **PASS**, outputs byte-identical.
- Dossier **750,090 B**, sha256 `e010579efecb06860f67409f8f8cb03c215b62b3b0759441b610ee70efd6907c` (same both runs). Under the 1,572,864 B cap.
- All 4 screenshots embedded byte-identical in the dossier. Dossier text 102,797 B.

## Playtest (live, CDP headless shell) — 16/16 PASS, 0 page errors

Boot → title; Enter starts; WASD moves + sprint drains stamina 100 → 94.6; charged pass released (passes att 1); charged shot from close **scores** (1–0, VAR review → "GOAL STANDS", kickoff resets, varLog 1); offside pass to a receiver beyond the line flags "OFFSIDE — NO GOAL" + free kick (away FK 1); trap springs in the zone (SPRUNG, sprung 1); reckless tackle = yellow; U uses a named sub once (FELL, subs 1); P opens proof panel; halftime panel at 45:00, fork 4-4-2 chosen, resume works; level at 90:00 → EXTRA TIME (period 3); end of ET level on agg → "GOLDCLIFF WIN ON AWAY GOALS" → FULL TIME.

**Bug found + fixed in-session (playtest caught it):** `Formation.substitute` built the fresh sub as a plain object (no `stepToward`), so the next AI step threw `TypeError: p.stepToward is not a function` in `TeamAI.supportRun` and the game loop froze (rAF never rescheduled). Fixed: subs are now real `Player` instances. Re-ran: 16/16 PASS.

## Screenshots (1280×720 PNG, all ≤256 KiB, byte-deterministic — identical hashes across two captures)

- `01-cover.png` 106,499 B, sha256 `34b1b6b59be19edcd0014dae8bd1927e6cf3d3c82a18d12bada6d206dd037c3b` — 21:07 1ST HALF 0–0, AGG 2–2 · AWAY: GOL 2 – SEA 0, rising shot (BALL H 2.1m, trail), keeper full stretch, whole pitch + both goals + sea/cliffs/white town/stands/crowd, controls printed, stamina strip (8 players), SHOT POWER 85%.
- `02-var.png` 136,399 B, sha256 `933f84dfd45cbcded5b75e459056ef32e2310b59b31b85e50613681a6f2bf726` — 74:12 2ND HALF 1–0, AGG 3–2, OFFSIDE — NO GOAL + VAR panel "CHECKING OFFSIDE / Scorer: FENN 74'", dashed OFFSIDE LINE (label at the near end), flagged WREN beyond it, TRAP ZONE — ARMED, PRESSING defender tagged, red pass lane to the offside receiver, PASS POWER 62% OFFSIDE!, stamina ST 58 (ASHFORD #7) vs ST 91 (VOSS #2), wall forming + aim arrow, crowd 62.
- `03-proof.png` 142,224 B, sha256 `d08d62a2a2f6072054b36ae78097b141979fc8842909dd119df6e25044928515` — 80:26 2ND HALF 1–1, proof panel (LEG 1 2–2 + LEG 2 1–1 = AGG 3–3; AWAY GOALS GOL 2 – SEA 1, GOLDCLIFF HOLD THE EDGE; pinch "LEVEL ON AGGREGATE — A GOAL NOW WINS IT · 9:34 LEFT, THEN EXTRA TIME 2×15"; poss 54/46; passes 87% (40/46) – 79% (30/38); shots 7 (5) – 4 (3); stamina 76 – 74; corners 6–4; free kicks 9–7; cards Y 2–1 R 0–0; subs 2/3 FELL 71' · BIRCH 78'; TRAPS SPRUNG 3 · BALLS WON 2; VAR log 74'/80'; scorers 61'/80'; fork 4-4-2 chosen; shot map 11 dots; rule box as above).
- `04-fulltime.png` 97,834 B, sha256 `73b32e756a6285608fe9b288dd826da6b6db481c87cba24e0e00462cfd1deca3` — 120:00 FULL TIME (AET), **2 – 1** in 120px bold gold digits (team names at 36px — the full line at 120px overflowed; fixed), AGG 4–3 — GOLDCLIFF WIN THE CLIFFTOP CUP, scorers 61' ASHFORD · 80' DRAY · 113' WREN, crowd 100.
- Eye-check: 3 rounds over the 4 shots + contact-sheet (1280×960) + 320×180 thumbnail — pass. Contact sheet `/tmp/v9test/sheet.jpg`.

## Concept (one match, shot story)

21:07 0–0 (AGG 2–2) → 74:12 1–0 (AGG 3–2, VAR disallowal) → 80:26 1–1 (AGG 3–3, away goals 2–1) → 120:00 (AET) 2–1 (AGG 4–3). Isometric 2.5D three.js orthographic diorama, golden-hour clifftop: sea + cliffs east, white cliff town + lighthouse west, stands on all four sides, warm low sun. Systems: tie aggregate + away goals (after ET), press trap, offside line + VAR log, cards, set pieces (wall + aim arrow), stamina, charged pass (red lane when offside) + shot (elevation + shadow separation), pressing state, crowd meter, extra time + penalties, halftime formation fork + 3 named subs. Controls: WASD move, Space pass (hold to charge), X shoot (hold to charge), Shift sprint, Q switch, T press, U sub, P proof, 1/2/3 formation, F fast-forward, mouse aim.

## Builder session + model (3-way same-key test)

- Builder session/agent: `d0b105b3-759c-499f-bee0-aa03fa7b4b54`, native model **ipnext/avocado-5.17-v2** (verified live from `agent.agents`; the runtime label "Muse Spark 1.3" is wrong — DB record supersedes it).
- **Jerouter `deepseek-unrestricted` (Builder B model): NO 429 observed.** What happened instead: the three 8,000-token draft calls (pitch scene, match engine, HUD) each ran ~5.5 min and then failed with `{"error": "All providers busy. Try again in a moment."}` at ~18:10–18:16 WIB — provider-side overload under the 3-way shared load, NOT a 429. **No Jerouter draft content was ever received or used** — every line of game code was written natively in-session (ipnext) via the write/edit tools, per the authorship doctrine. One retry (small call, ~18:20 WIB) succeeded in ~5 s ("OK retry"), so the provider recovered after the build was already written. The 3-way same-key test's finding: large Jerouter calls stall/fail under shared load at this hour; small calls recover quickly.
- **Bundle model flag:** because no Jerouter content entered the build, the truthful bundle declaration is `--model ipnext/avocado-5.17-v2 --provider meta` (matching the session that authored the code and its usage rows) — NOT `--model deepseek-unrestricted --provider jerouter` as the brief suggested. The coordinator may override, but misdeclaring the model risks the transcript checks. Usage rows will be under agent `d0b105b3-759c-499f-bee0-aa03fa7b4b54` (ipnext).

## BUNDLE — COMPLETE (coordinator, 8 Dec ~18:35–18:45 WIB)

- `dev/transcripts-soccer.tar.gz`, **588,275 B**, sha256 `5bab43f847ba413dc81353bef9e0881eba5a1578d5b4c5516c7cc107e33d0dcd`.
- Usage file: `dev/muse-usage.jsonl` — 1 row (builder session d0b105b3, ipnext/avocado-5.17-v2, input 14,383,556, output 138,307) — same 1-row pattern as v3/v4/v5/v6, which passed.
- Prompt file: `dev/prompt-file.txt` (49,409 B, copy of the v9 brief) — passed with `--prompt-file` + `--prompt-origin scheduled`.
- Bundle auto-discovered 3 sessions (builder d0b105b3, 82 turns, 397 lines + coordinator e07b70b7, 31 turns, 106 lines kept + parent c85339b8); usage rows cover only the builder — warning only, same pattern as v4/v5/v6. Repo was dirty at bundle time (dev/muse-usage.jsonl + dev/prompt-file.txt + dev/transcripts-soccer.tar.gz uncommitted) — recorded as repo.dirty, harmless; the submit commit is unaffected.
- **Bundle model flags (truthful, per builder): `--model ipnext/avocado-5.17-v2 --provider meta`** — NOT deepseek-unrestricted/jerouter, because no Jerouter content entered the build (see below). Command: `node ~/workspace/soccer-kit-fresh/kit-159-fresh-v9/best-soccer-game-20261207-1600-kit/cli/makefun.mjs bundle --repo ~/workspace/soccer-entry-v9 --out ~/workspace/soccer-entry-v9/dev/transcripts-soccer.tar.gz --muse-usage ~/workspace/soccer-entry-v9/dev/muse-usage.jsonl --prompt-file ~/workspace/soccer-entry-v9/dev/prompt-file.txt --prompt-origin scheduled --prompt-via "soccer-rolling-loop (2h cron)" --model ipnext/avocado-5.17-v2 --provider meta --effort default --mcp none`.
- **Kit check with transcripts (fresh kit 162, commit 554c09e): 15 passed, 0 failed, 8 skipped, 3 checked at submission.** `thinking_reproduces` **99.7%** (1985/1989 authored, 0 copied, 0 pasted, 0 read; entrypoint main.ts 10 authored lines); `thinking_revised` passes (game/src/scoreboard.js from 7 messages); `thinking_turns` 107; `thinking_fresh` is a SKIP/note only (same as v4/v5/v6 — coordinator ran init before spawning the builder; entry NOT rejected). Live level moved 159 → 162 during the build (kit-159 note at first check); bundle made with kit-159 CLI, re-checked on fresh kit 162 (tarball sha256 ae6e9382…) — same 15/0. The bundle is kit-version-independent (same precedent as the v7 gate verifying a kit-157 bundle on kit 159); submit runs from the fresh 162 kit CLI.
- **Run-gate (coordinator independent re-run, as nobody, from a clean git-archive copy of 554c09e): PASS, exit 0, dossier 750,090 B, sha256 `e010579efecb06860f67409f8f8cb03c215b62b3b0759441b610ee70efd6907c` — EXACT match with the builder's two runs.** Dossier embeds all 4 screenshots byte-identical to disk (verified by decoding: 106,499 / 136,399 / 142,224 / 97,834 B, hashes match).
- **Jerouter 3-way test finding (coordinator-verified from the builder report): NO 429.** Three 8,000-token draft calls ~18:10–18:16 WIB each ran ~5.5 min then failed `{"error": "All providers busy. Try again in a moment."}` — provider-side overload under the 3-way shared load, NOT a 429. No Jerouter content was ever received or used; the whole entry was written natively in-session. One small retry ~18:20 WIB succeeded in 5 s (provider recovered). **The 3-way same-key test's answer: large Jerouter calls stall/fail under shared load at this hour; small calls recover quickly.** No split to ipnext was needed as a fallback because the builder never depended on Jerouter output — it wrote natively from the start of the failures. (The two failed exec events in the builder session record are those timed-out provider-busy calls.)
- **Tie-rule correction stands (parent awareness):** the build applies away-goals-after-ET (the brief's literal "Seabreak lead 2–1 on away goals" is arithmetically wrong given leg 1 — Goldcliff scored 2 away). Every panel line agrees under the corrected rule; the gate judges the entry as built. Do NOT flip the arrow back without a re-brief.
- Submit `--commit 554c09e782424066e4a5e863fc186607bc3f9b6b` (game commit; head is the docs-only handoff commit on top). Anchor wallet `BJ7NWfrJ19RVtsJ89GScVVX4vGr9EvJb2QwFUSPDwTit` must be an entry wallet at submit time. Do NOT submit from the PC.

## BUNDLE — resume steps (executed above; kept as the record)

1. `muse.db` — `SELECT u.agent_id, u.message_id, u.created_at, u.input_tokens, u.output_tokens, a.model FROM agent.agent_message_token_usage u JOIN agent.agents a ON a.agent_id = u.agent_id WHERE u.agent_id IN ('d0b105b3-759c-499f-bee0-aa03fa7b4b54') ORDER BY u.created_at DESC LIMIT 500` — write the rows to `dev/muse-usage.jsonl` (one JSON object per line).
2. Copy this brief to `dev/prompt-file.txt` (`~/workspace/goals/make-fun-bounty-and-leaderboard-watch/hidden_files/soccer-brief-v9-challenger-20261208.md`) — the brief's tie-rule section is superseded by the correction above; note that in the handoff if the bundle asks.
3. Bundle with fresh kit 159: `node ~/workspace/soccer-kit-fresh/kit-159-fresh-v9/best-soccer-game-20261207-1600-kit/cli/makefun.mjs bundle --repo ~/workspace/soccer-entry-v9 --out ~/workspace/soccer-entry-v9/dev/transcripts-soccer.tar.gz --muse-usage ~/workspace/soccer-entry-v9/dev/muse-usage.jsonl --prompt-file ~/workspace/soccer-entry-v9/dev/prompt-file.txt --prompt-origin scheduled --prompt-via "soccer-rolling-loop (2h cron)" --model ipnext/avocado-5.17-v2 --provider meta --effort default --mcp none` (dry-run first if wanted: add `--dry-run`. No MCP server was used in this session, no system-prompt file exists separate from the session). Re-check kit level first; if the live level moved past 159, re-download fresh before bundling.
4. Re-run the kit check with `--transcripts dev/transcripts-soccer.tar.gz` — expect `transcripts_present` to pass.
5. Gate vs v6 (bar ≥0.65), then submit `--commit 554c09e782424066e4a5e863fc186607bc3f9b6b` (from the coordinator's machine, NOT the PC). Anchor wallet `BJ7NWfrJ19RVtsJ89GScVVX4vGr9EvJb2QwFUSPDwTit` must be an entry wallet at submit time. Submit by ~20:30 WIB for the final (23:00 WIB).
