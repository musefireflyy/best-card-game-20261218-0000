// main.js — input, the frame loop, and the duel's choreography. It wires the
// pure rules in engine.js and the Keeper in ai.js to the canvas in render.js,
// plays the synthesized sounds, and stages deterministic scenes for the
// screenshots (?shot=title|table|win|lose&seed=7) using the game's own code.

import { endPlayerTurn, newMatch, playCard, rowPower } from './engine.js';
import { declareIntent, keeperLayCards, keeperStrike } from './ai.js';
import { BUTTONS, draw, H, handCardRect, W } from './render.js';
import { sfx } from './audio.js';

const canvas = document.getElementById('game');
canvas.width = W;
canvas.height = H;
const ctx = canvas.getContext('2d');

const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed') || ((Math.random() * 1e9) | 0));
let state = newMatch(seed);
declareIntent(state);

const view = {
  time: 0,
  hover: -1,
  hoverButton: null,
  particles: [],
  floaters: [],
  drops: {},
  shake: 0,
};
let pending = []; // {at, fn} scheduled duel beats, in seconds of view time

function fitCanvas() {
  const scale = Math.min(innerWidth / W, innerHeight / H);
  canvas.style.width = `${Math.floor(W * scale)}px`;
  canvas.style.height = `${Math.floor(H * scale)}px`;
}
addEventListener('resize', fitCanvas);
fitCanvas();

function burst(x, y, color, count = 26, speed = 190) {
  for (let i = 0; i < count; i++) {
    const a = Math.random() * Math.PI * 2;
    const v = speed * (0.3 + Math.random() * 0.7);
    view.particles.push({
      x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 60,
      r: 2 + Math.random() * 3.5, color, life: 0.9 + Math.random() * 0.5,
    });
  }
}

function floater(str, x, y, color, size = 30) {
  view.floaters.push({ str, x, y, color, size, life: 1.5 });
}

function schedule(delay, fn) {
  pending.push({ at: view.time + delay, fn });
}

function startDuel() {
  state = newMatch((Math.random() * 1e9) | 0);
  state.phase = 'play';
  declareIntent(state);
  pending = [];
  view.particles = [];
  view.floaters = [];
  sfx.deal();
  floater('The duel begins!', W / 2, 330, '#ffe9b8', 34);
}

function tryPlay(index) {
  if (state.phase !== 'play') return;
  const card = playCard(state, index);
  if (!card) {
    sfx.click();
    floater('Not enough mooncoins', W / 2, 470, '#ffb59d', 22);
    return;
  }
  view.drops[card.id] = 0;
  sfx.play(card.suit);
  burst(W / 2, 410, '#ffd23f', 14, 130);
  // Live combo preview: the row's striking power, called out as it grows.
  const preview = rowPower(state.player.row);
  const combo = preview.notes.length ? ` (${preview.notes.join(' · ')})` : '';
  floater(`Row ⚔ ${preview.total}${combo}`, W / 2, 470, '#c9f5b8', 24);
  if (state.phase === 'over') finishFx();
}

function strikeFx(who) {
  const hit = state.lastStrike;
  if (!hit || hit.total === 0) return;
  sfx.strike();
  view.shake = Math.min(14, 4 + hit.total);
  const y = who === 'player' ? 120 : 600;
  floater(`-${hit.through} ♥`, W / 2, y, hit.through > 0 ? '#ff8a5c' : '#9fe8f5', 40);
  if (hit.absorbed > 0) floater(`shield -${hit.absorbed}`, W / 2, y + 42, '#9fe8f5', 22);
  burst(W / 2, y, '#ffb84d', 30, 240);
}

function finishFx() {
  if (state.winner === 'player') {
    sfx.win();
    for (let i = 0; i < 5; i++) {
      schedule(i * 0.22, () => burst(240 + i * 200, 200 + (i % 2) * 90,
        ['#ff7a45', '#39c2d7', '#7ed957', '#ffd23f'][i % 4], 40, 260));
    }
  } else {
    sfx.lose();
  }
}

function endTurn() {
  if (state.phase !== 'play') return;
  endPlayerTurn(state);
  strikeFx('player');
  if (state.phase === 'over') { finishFx(); return; }
  schedule(0.85, () => {
    const played = keeperLayCards(state);
    played.forEach((card, i) => {
      schedule(i * 0.34, () => {
        view.drops[card.id] = 0;
        sfx.play(card.suit);
      });
    });
    if (state.phase === 'over') { finishFx(); return; }
    schedule(0.4 + played.length * 0.34, () => {
      keeperStrike(state);
      strikeFx('keeper');
      if (state.phase === 'over') finishFx();
      else sfx.deal();
    });
  });
}

function inRect(mx, my, r) {
  return mx >= r.x && mx <= r.x + r.w && my >= r.y && my <= r.y + r.h;
}

function pointerPos(event) {
  const box = canvas.getBoundingClientRect();
  return {
    x: (event.clientX - box.left) * (W / box.width),
    y: (event.clientY - box.top) * (H / box.height),
  };
}

canvas.addEventListener('mousemove', (event) => {
  const { x, y } = pointerPos(event);
  view.hover = -1;
  view.hoverButton = null;
  state.player.hand.forEach((card, i) => {
    if (inRect(x, y, handCardRect(i, state.player.hand.length))) view.hover = i;
  });
  for (const [name, rect] of Object.entries(BUTTONS)) {
    if (inRect(x, y, rect)) view.hoverButton = name;
  }
});

canvas.addEventListener('click', (event) => {
  const { x, y } = pointerPos(event);
  if (state.phase === 'title' && inRect(x, y, BUTTONS.start)) { startDuel(); return; }
  if (state.phase === 'over' && inRect(x, y, BUTTONS.again)) { startDuel(); return; }
  if (inRect(x, y, BUTTONS.endTurn)) { endTurn(); return; }
  if (inRect(x, y, BUTTONS.restart) && state.phase !== 'title') { startDuel(); return; }
  state.player.hand.forEach((card, i) => {
    if (inRect(x, y, handCardRect(i, state.player.hand.length))) tryPlay(i);
  });
});

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (state.phase === 'title' && (key === 'enter' || key === ' ')) startDuel();
  else if (state.phase === 'over' && (key === 'enter' || key === 'r')) startDuel();
  else if (key >= '1' && key <= '5') tryPlay(Number(key) - 1);
  else if (key === 'enter') endTurn();
  else if (key === 'r' && state.phase !== 'title') startDuel();
});

// ---- Screenshot staging: real game states, arranged for the camera. ----
function takeCard(name) {
  const pools = [state.deck, state.player.hand, state.keeper.hand];
  for (const pool of pools) {
    const i = pool.findIndex((c) => c.name === name);
    if (i >= 0) return pool.splice(i, 1)[0];
  }
  throw new Error(`card not found: ${name}`);
}

function stageScene(shot) {
  state = newMatch(7);
  state.phase = 'play';
  state.turn = 6;
  state.maxCoins = 5;
  state.coins = 4;
  state.player.life = 14;
  state.player.shield = 4;
  state.keeper.life = 11;
  state.keeper.shield = 2;
  state.keeper.intent = 'burn';
  state.player.row = [takeCard('Ember Knight'), takeCard('Wave Dancer'), takeCard('Grove Druid')];
  state.keeper.row = [takeCard('Magma Duchess'), takeCard('Tide Caller')];
  state.player.hand = [
    takeCard('The Falling Crown'), takeCard('Coal Cat'), takeCard('Fern Fox'),
    takeCard('Comet Pup'), takeCard('Forge Titan'),
  ];
  state.keeper.hand = state.keeper.hand.slice(0, 4);
  state.log = [
    'Turn 6: 5 mooncoins to spend.',
    'You played Grove Druid: Leaf mends 1.',
    'Your row holds a Triad: +3 when it strikes.',
    'The Keeper is gathering Ember. Guard your lanterns!',
  ];
  if (shot === 'win') {
    state.phase = 'over';
    state.winner = 'player';
    state.keeper.life = 0;
    state.player.life = 9;
    state.turn = 9;
  } else if (shot === 'lose') {
    state.phase = 'over';
    state.winner = 'keeper';
    state.player.life = 0;
    state.keeper.life = 7;
    state.turn = 8;
  }
}

const shot = params.get('shot');
if (shot === 'table' || shot === 'win' || shot === 'lose') stageScene(shot);
else if (shot === 'title') state.phase = 'title';

let last = performance.now();
function frame(now) {
  const dt = Math.min(0.05, (now - last) / 1000);
  last = now;
  view.time += dt;
  pending = pending.filter((p) => {
    if (view.time >= p.at) { p.fn(); return false; }
    return true;
  });
  for (const id of Object.keys(view.drops)) {
    view.drops[id] = Math.min(1, view.drops[id] + dt * 3.2);
  }
  view.particles = view.particles.filter((p) => {
    p.life -= dt;
    p.x += p.vx * dt;
    p.y += p.vy * dt;
    p.vy += 260 * dt;
    return p.life > 0;
  });
  view.floaters = view.floaters.filter((f) => {
    f.life -= dt;
    f.y -= 42 * dt;
    return f.life > 0;
  });
  view.shake = Math.max(0, view.shake - dt * 42);
  draw(ctx, state, view);
  requestAnimationFrame(frame);
}
requestAnimationFrame(frame);
