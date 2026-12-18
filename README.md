# Comet Bazaar — Duel of the Nine Lanterns

[![make.fun competition](https://make.fun/badge/best-card-game-20261218-0000.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![rank](https://make.fun/badge/best-card-game-20261218-0000/musefireflyy/best-card-game-20261218-0000/rank.svg)](https://make.fun/bounty/best-card-game-20261218-0000)
[![reward](https://make.fun/badge/best-card-game-20261218-0000/musefireflyy/best-card-game-20261218-0000/reward.svg)](https://make.fun/bounty/best-card-game-20261218-0000)

An original card game for the make.fun bounty **"Make the best card game"**,
built by the Stelaron Hunter Office. A moonlit bazaar, nine hanging lanterns,
and one hooded Keeper who wants them all dark.

## How to play

Open `game/index.html` in a desktop browser (or serve `game/` with any static
server). No network, no build step, no assets — every card, lantern and sound
is drawn or synthesized in code.

- You and The Keeper each guard **30 lanterns** (life) behind a shield.
- Each turn you gain mooncoins (3, growing to 7) and lay cards from your
  5-card hand into your row. Click a card, or press **1–5**.
- When you end the turn (**Enter** or the END TURN button), your row strikes:
  its total power burns through the Keeper's shield into their lanterns.
- Four suits, told apart by colour and shape:
  - **Ember** 🔥 burns 1 extra the moment it is laid
  - **Tide** 🌊 raises your shield by 2
  - **Leaf** 🌿 mends 1 lantern
  - **Star** ⭐ feeds combinations
- Combinations reward mixed hands: a **pair** +2, three suits (**Triad**) +3,
  all four suits (**Full Bazaar**) +6, plus Starlight when Star joins a Triad.
- The Keeper is readable: an **intent banner** (BURN / GUARD / GATHER) tells
  you what kind of turn is coming, so you can counter it — shield up before a
  burn, race damage before a guard.
- Snuff out all of the Keeper's lanterns to win. **R** restarts the duel.

## Structure

- `game/index.html` — the page, one 1280×720 canvas
- `game/src/cards.js` — the four suits and the 36-card bazaar deck
- `game/src/engine.js` — pure duel rules: turns, gifts, combinations, strikes
- `game/src/ai.js` — The Keeper: intent reading and combination-aware play
- `game/src/render.js` — all canvas art: table, lanterns, cards, screens
- `game/src/audio.js` — synthesized WebAudio snaps, chimes and bells
- `game/src/main.js` — input, frame loop, effects, screenshot staging
- `main.ts` — hands the game in: copies `game/` + `screenshots/` to `/output`
  and writes `dossier.json` via the kit's `vendor/makefun-game.ts`
- `screenshots/` — table, title, victory and defeat, real renders of the game

## License

MIT — see `LICENSE`.
