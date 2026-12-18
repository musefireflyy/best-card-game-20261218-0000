// render.js — every pixel of the Comet Bazaar is drawn here on one canvas:
// a moonlit market table, nine hanging lanterns, code-drawn cards with suit
// shapes told apart by colour and silhouette, and the title / victory /
// defeat screens. Layout helpers are exported so input hit-testing in main.js
// always agrees with what is on screen.

import { SUITS } from './cards.js';
import { rowPower, START_LIFE } from './engine.js';
import { INTENTS } from './ai.js';

export const W = 1280;
export const H = 720;

const HAND_W = 138;
const HAND_H = 192;
const ROW_W = 100;
const ROW_H = 128;

export function handCardRect(index, count) {
  const gap = 14;
  const total = count * HAND_W + (count - 1) * gap;
  return { x: (W - total) / 2 + index * (HAND_W + gap), y: 502, w: HAND_W, h: HAND_H };
}

export function keeperHandRect(index, count) {
  const w = 66;
  const h = 92;
  const gap = 10;
  const total = count * w + (count - 1) * gap;
  return { x: (W - total) / 2 + index * (w + gap), y: 48, w, h };
}

export function rowCardRect(side, index, count) {
  const gap = 12;
  const total = Math.max(count, 1) * ROW_W + (Math.max(count, 1) - 1) * gap;
  const y = side === 'keeper' ? 162 : 334;
  return { x: (W - total) / 2 + index * (ROW_W + gap), y, w: ROW_W, h: ROW_H };
}

export const BUTTONS = {
  endTurn: { x: 1072, y: 560, w: 176, h: 62, label: 'END TURN ▸' },
  restart: { x: 1072, y: 636, w: 176, h: 48, label: '↺ New duel' },
  start: { x: 490, y: 560, w: 300, h: 68, label: '✦  ENTER THE BAZAAR' },
  again: { x: 490, y: 566, w: 300, h: 64, label: '↺  DUEL AGAIN' },
};

function rr(ctx, x, y, w, h, r) {
  ctx.beginPath();
  ctx.moveTo(x + r, y);
  ctx.arcTo(x + w, y, x + w, y + h, r);
  ctx.arcTo(x + w, y + h, x, y + h, r);
  ctx.arcTo(x, y + h, x, y, r);
  ctx.arcTo(x, y, x + w, y, r);
  ctx.closePath();
}

function text(ctx, str, x, y, size, color, align = 'center', weight = '700', font = 'Georgia, serif') {
  ctx.fillStyle = color;
  ctx.font = `${weight} ${size}px ${font}`;
  ctx.textAlign = align;
  ctx.textBaseline = 'middle';
  ctx.fillText(str, x, y);
}

// Suit silhouettes: flame, droplet, leaf, four-point star — shape as well as colour.
function suitShape(ctx, suit, cx, cy, s, color) {
  ctx.save();
  ctx.fillStyle = color;
  ctx.translate(cx, cy);
  ctx.beginPath();
  if (suit === 'ember') {
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.75, -s * 0.25, s * 0.55, s * 0.55, 0, s * 0.85);
    ctx.bezierCurveTo(-s * 0.55, s * 0.55, -s * 0.75, -s * 0.25, 0, -s);
  } else if (suit === 'tide') {
    ctx.moveTo(0, -s);
    ctx.bezierCurveTo(s * 0.7, s * 0.1, s * 0.62, s * 0.85, 0, s * 0.85);
    ctx.bezierCurveTo(-s * 0.62, s * 0.85, -s * 0.7, s * 0.1, 0, -s);
  } else if (suit === 'leaf') {
    ctx.moveTo(-s * 0.7, s * 0.8);
    ctx.bezierCurveTo(-s * 0.8, -s * 0.5, s * 0.2, -s * 0.95, s * 0.85, -s * 0.85);
    ctx.bezierCurveTo(s * 0.8, s * 0.35, -s * 0.1, s * 0.85, -s * 0.7, s * 0.8);
  } else {
    for (let i = 0; i < 8; i++) {
      const a = (i * Math.PI) / 4 - Math.PI / 2;
      const rad = i % 2 === 0 ? s : s * 0.38;
      const px = Math.cos(a) * rad;
      const py = Math.sin(a) * rad;
      if (i === 0) ctx.moveTo(px, py); else ctx.lineTo(px, py);
    }
    ctx.closePath();
  }
  ctx.fill();
  ctx.restore();
}

function drawBackground(ctx, time) {
  const sky = ctx.createLinearGradient(0, 0, 0, H);
  sky.addColorStop(0, '#0b1026');
  sky.addColorStop(0.45, '#1b2450');
  sky.addColorStop(0.75, '#3a2a5e');
  sky.addColorStop(1, '#241a3f');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, W, H);

  // Stars, twinkling on a fixed lattice so the sky never swims.
  for (let i = 0; i < 140; i++) {
    const x = (i * 173) % W;
    const y = (i * 97) % 380;
    const tw = 0.35 + 0.65 * Math.abs(Math.sin(time * 0.7 + i * 1.7));
    ctx.fillStyle = `rgba(255,244,200,${0.25 + 0.55 * tw})`;
    ctx.beginPath();
    ctx.arc(x, y, i % 9 === 0 ? 2.1 : 1.2, 0, Math.PI * 2);
    ctx.fill();
  }

  // The comet the bazaar is named for, arcing over the rooftops.
  const cx = 1010 + Math.sin(time * 0.11) * 26;
  const cy = 96 + Math.cos(time * 0.09) * 10;
  const tail = ctx.createLinearGradient(cx, cy, cx - 190, cy + 74);
  tail.addColorStop(0, 'rgba(255,240,190,0.95)');
  tail.addColorStop(1, 'rgba(255,240,190,0)');
  ctx.strokeStyle = tail;
  ctx.lineWidth = 5;
  ctx.lineCap = 'round';
  ctx.beginPath();
  ctx.moveTo(cx, cy);
  ctx.lineTo(cx - 190, cy + 74);
  ctx.stroke();
  ctx.fillStyle = '#fff6d8';
  ctx.beginPath();
  ctx.arc(cx, cy, 7, 0, Math.PI * 2);
  ctx.fill();

  // Crescent moon, top left.
  ctx.fillStyle = '#f7e8b0';
  ctx.beginPath();
  ctx.arc(96, 84, 34, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#141c42';
  ctx.beginPath();
  ctx.arc(114, 74, 30, 0, Math.PI * 2);
  ctx.fill();

  // Market rooftops and awnings along the horizon.
  ctx.fillStyle = '#171233';
  const roofs = [0, 150, 320, 470, 640, 800, 960, 1110];
  roofs.forEach((x, i) => {
    const hgt = 120 + ((i * 53) % 70);
    ctx.fillRect(x, H - hgt - 130, 170, hgt + 130);
    ctx.beginPath();
    ctx.moveTo(x - 8, H - hgt - 130);
    ctx.lineTo(x + 85, H - hgt - 178);
    ctx.lineTo(x + 178, H - hgt - 130);
    ctx.closePath();
    ctx.fill();
  });
  for (let i = 0; i < 46; i++) {
    const x = 24 + ((i * 131) % (W - 48));
    const y = 430 + ((i * 67) % 150);
    ctx.fillStyle = i % 3 === 0 ? 'rgba(255,190,90,0.85)' : 'rgba(255,220,150,0.5)';
    ctx.fillRect(x, y, 7, 10);
  }

  // Nine lanterns on a swaying string — the prize of the duel.
  ctx.strokeStyle = 'rgba(20,14,40,0.9)';
  ctx.lineWidth = 2.5;
  ctx.beginPath();
  ctx.moveTo(-10, 18);
  ctx.quadraticCurveTo(W / 2, 74, W + 10, 18);
  ctx.stroke();
  const lanternColors = ['#ff7a45', '#39c2d7', '#7ed957', '#ffd23f'];
  for (let i = 0; i < 9; i++) {
    const t = (i + 0.5) / 9;
    const x = t * W;
    const y = 18 + Math.sin(t * Math.PI) * 30 + Math.sin(time * 1.3 + i) * 2.5;
    const glow = ctx.createRadialGradient(x, y + 16, 2, x, y + 16, 42);
    const col = lanternColors[i % 4];
    glow.addColorStop(0, col + 'cc');
    glow.addColorStop(1, col + '00');
    ctx.fillStyle = glow;
    ctx.beginPath();
    ctx.arc(x, y + 16, 42, 0, Math.PI * 2);
    ctx.fill();
    ctx.strokeStyle = 'rgba(20,14,40,0.9)';
    ctx.beginPath();
    ctx.moveTo(x, y - 8);
    ctx.lineTo(x, y + 2);
    ctx.stroke();
    ctx.fillStyle = col;
    rr(ctx, x - 11, y + 2, 22, 28, 9);
    ctx.fill();
    ctx.fillStyle = 'rgba(255,255,255,0.35)';
    rr(ctx, x - 6, y + 6, 5, 20, 3);
    ctx.fill();
  }

  // The great round table, deep teal felt with a gold rim.
  const table = ctx.createRadialGradient(W / 2, 392, 80, W / 2, 392, 560);
  table.addColorStop(0, '#17616b');
  table.addColorStop(0.7, '#0e4750');
  table.addColorStop(1, '#083038');
  ctx.fillStyle = table;
  ctx.beginPath();
  ctx.ellipse(W / 2, 398, 520, 252, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#c9a24b';
  ctx.lineWidth = 5;
  ctx.beginPath();
  ctx.ellipse(W / 2, 398, 520, 252, 0, 0, Math.PI * 2);
  ctx.stroke();
  ctx.strokeStyle = 'rgba(201,162,75,0.35)';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.ellipse(W / 2, 398, 478, 224, 0, 0, Math.PI * 2);
  ctx.stroke();
  // A faint compass rose at the table's heart.
  ctx.save();
  ctx.translate(W / 2, 398);
  ctx.rotate(time * 0.02);
  for (let i = 0; i < 4; i++) {
    suitShape(ctx, ['ember', 'tide', 'leaf', 'star'][i], Math.cos(i * Math.PI / 2) * 58, Math.sin(i * Math.PI / 2) * 30, 13, 'rgba(255,235,190,0.20)');
  }
  ctx.restore();
}

function drawCardFace(ctx, card, rect, opts = {}) {
  const suit = SUITS[card.suit];
  const { x, y, w, h } = rect;
  const lift = opts.lift || 0;
  ctx.save();
  ctx.translate(0, -lift);
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = opts.hover ? 22 : 12;
  ctx.shadowOffsetY = 6;
  const body = ctx.createLinearGradient(x, y, x, y + h);
  body.addColorStop(0, '#fffdf4');
  body.addColorStop(1, suit.pale);
  ctx.fillStyle = body;
  rr(ctx, x, y, w, h, 13);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = opts.selected ? '#ffd23f' : suit.deep;
  ctx.lineWidth = opts.selected ? 4 : 2.5;
  rr(ctx, x, y, w, h, 13);
  ctx.stroke();

  // Suit banner across the top.
  ctx.save();
  rr(ctx, x, y, w, h, 13);
  ctx.clip();
  ctx.fillStyle = suit.color;
  ctx.fillRect(x, y, w, h * 0.34);
  ctx.fillStyle = 'rgba(255,255,255,0.22)';
  ctx.beginPath();
  ctx.ellipse(x + w * 0.72, y + h * 0.1, w * 0.42, h * 0.16, -0.4, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
  suitShape(ctx, card.suit, x + w / 2, y + h * 0.17, h * 0.115, '#ffffff');
  suitShape(ctx, card.suit, x + w / 2, y + h * 0.17, h * 0.085, suit.deep);

  // Rank, big and readable at thumbnail size.
  text(ctx, card.rank, x + w * 0.19, y + h * 0.47, h * 0.28, suit.deep);
  text(ctx, suit.name.toUpperCase(), x + w * 0.68, y + h * 0.44, Math.max(11, h * 0.08), suit.deep, 'center', '800', 'Verdana, sans-serif');

  // Mooncoin cost, a gold coin in the top-left corner.
  ctx.fillStyle = '#f4b942';
  ctx.beginPath();
  ctx.arc(x + 17, y + 17, 14, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#9a6a12';
  ctx.lineWidth = 2;
  ctx.stroke();
  text(ctx, String(card.cost), x + 17, y + 18, 17, '#5e3f05', 'center', '900', 'Verdana, sans-serif');

  // Power, bottom right with a crossed-swords mark.
  text(ctx, '⚔', x + w - 40, y + h - 24, h * 0.13, suit.deep);
  text(ctx, String(card.power), x + w - 18, y + h - 24, h * 0.2, suit.deep, 'center', '900', 'Verdana, sans-serif');

  // Name and gift, wrapped to the card.
  const nameSize = w > 120 ? 14.5 : 12;
  const words = card.name.split(' ');
  const lines = [];
  let line = '';
  ctx.font = `700 ${nameSize}px Georgia, serif`;
  for (const word of words) {
    if (ctx.measureText(`${line} ${word}`).width > w - 16 && line) { lines.push(line); line = word; }
    else line = line ? `${line} ${word}` : word;
  }
  lines.push(line);
  lines.slice(0, 2).forEach((l, i) => text(ctx, l, x + w / 2, y + h * 0.6 + i * (nameSize + 2), nameSize, '#33241a'));
  // Gift bottom-left, power bottom-right: the two never collide.
  text(ctx, card.gift, x + 10, y + h - 22, Math.max(10.5, h * 0.072), '#6b543a', 'left', '700', 'Verdana, sans-serif');

  if (opts.dim) {
    ctx.fillStyle = 'rgba(30,24,60,0.45)';
    rr(ctx, x, y, w, h, 13);
    ctx.fill();
  }
  ctx.restore();
}

function drawCardBack(ctx, rect) {
  const { x, y, w, h } = rect;
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.5)';
  ctx.shadowBlur = 10;
  ctx.shadowOffsetY = 5;
  const body = ctx.createLinearGradient(x, y, x + w, y + h);
  body.addColorStop(0, '#2c2a6e');
  body.addColorStop(1, '#171244');
  ctx.fillStyle = body;
  rr(ctx, x, y, w, h, 10);
  ctx.fill();
  ctx.shadowBlur = 0;
  ctx.shadowOffsetY = 0;
  ctx.strokeStyle = '#c9a24b';
  ctx.lineWidth = 2;
  rr(ctx, x + 5, y + 5, w - 10, h - 10, 8);
  ctx.stroke();
  // A lit lantern at the centre of the back.
  const glow = ctx.createRadialGradient(x + w / 2, y + h / 2, 2, x + w / 2, y + h / 2, w * 0.45);
  glow.addColorStop(0, 'rgba(255,190,90,0.8)');
  glow.addColorStop(1, 'rgba(255,190,90,0)');
  ctx.fillStyle = glow;
  ctx.beginPath();
  ctx.arc(x + w / 2, y + h / 2, w * 0.45, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#ffb84d';
  rr(ctx, x + w / 2 - 11, y + h / 2 - 15, 22, 30, 9);
  ctx.fill();
  suitShape(ctx, 'star', x + w / 2, y + h / 2, 8, '#7a4a08');
  ctx.restore();
}

function lifePips(ctx, x, y, life, color) {
  const total = START_LIFE;
  for (let i = 0; i < total; i++) {
    const px = x + (i % 15) * 10.5;
    const py = y + Math.floor(i / 15) * 15;
    ctx.fillStyle = i < life ? color : 'rgba(255,255,255,0.14)';
    rr(ctx, px, py, 6.5, 11, 3);
    ctx.fill();
  }
}

function drawKeeperPanel(ctx, state) {
  ctx.fillStyle = 'rgba(16,12,44,0.78)';
  rr(ctx, 28, 52, 252, 118, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(201,162,75,0.7)';
  ctx.lineWidth = 2;
  rr(ctx, 28, 52, 252, 118, 16);
  ctx.stroke();
  // The Keeper's hooded portrait, drawn in profile of shapes.
  ctx.save();
  ctx.translate(76, 104);
  ctx.fillStyle = '#3a2a6e';
  ctx.beginPath();
  ctx.moveTo(-30, 46);
  ctx.quadraticCurveTo(-34, -28, 0, -40);
  ctx.quadraticCurveTo(34, -28, 30, 46);
  ctx.closePath();
  ctx.fill();
  ctx.fillStyle = '#f2c894';
  ctx.beginPath();
  ctx.ellipse(0, -2, 17, 21, 0, 0, Math.PI * 2);
  ctx.fill();
  ctx.fillStyle = '#241a3f';
  ctx.beginPath();
  ctx.arc(-6, -6, 2.6, 0, Math.PI * 2);
  ctx.arc(7, -6, 2.6, 0, Math.PI * 2);
  ctx.fill();
  ctx.strokeStyle = '#8a5a3a';
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.arc(0, 6, 7, 0.25, Math.PI - 0.25);
  ctx.stroke();
  ctx.fillStyle = '#ffb84d';
  rr(ctx, 22, 12, 15, 20, 6);
  ctx.fill();
  ctx.restore();
  text(ctx, 'THE KEEPER', 196, 76, 21, '#ffe9b8', 'center', '800');
  text(ctx, `♥ ${Math.max(0, state.keeper.life)} lanterns`, 196, 104, 19, '#ff9d7a', 'center', '800', 'Verdana, sans-serif');
  text(ctx, `🛡 shield ${state.keeper.shield}`, 196, 130, 16, '#9fe8f5', 'center', '700', 'Verdana, sans-serif');
  lifePips(ctx, 122, 144, Math.max(0, Math.min(START_LIFE, state.keeper.life)), '#ff7a45');

  const intent = INTENTS[state.keeper.intent];
  ctx.fillStyle = 'rgba(16,12,44,0.78)';
  rr(ctx, 1000, 52, 252, 84, 16);
  ctx.fill();
  ctx.strokeStyle = intent.color;
  ctx.lineWidth = 2;
  rr(ctx, 1000, 52, 252, 84, 16);
  ctx.stroke();
  text(ctx, intent.label, 1126, 80, 20, intent.color, 'center', '900', 'Verdana, sans-serif');
  text(ctx, intent.hint, 1126, 110, 13.5, '#e8e2ff', 'center', '600', 'Verdana, sans-serif');
}

function drawPlayerPanel(ctx, state) {
  ctx.fillStyle = 'rgba(16,12,44,0.78)';
  rr(ctx, 28, 548, 252, 146, 16);
  ctx.fill();
  ctx.strokeStyle = 'rgba(201,162,75,0.7)';
  ctx.lineWidth = 2;
  rr(ctx, 28, 548, 252, 146, 16);
  ctx.stroke();
  text(ctx, 'YOU — LANTERN DUELIST', 154, 574, 17, '#ffe9b8', 'center', '800');
  text(ctx, `♥ ${Math.max(0, state.player.life)} lanterns`, 154, 604, 20, '#a8ec8f', 'center', '800', 'Verdana, sans-serif');
  text(ctx, `🛡 shield ${state.player.shield}`, 154, 632, 16, '#9fe8f5', 'center', '700', 'Verdana, sans-serif');
  lifePips(ctx, 80, 648, Math.max(0, Math.min(START_LIFE, state.player.life)), '#7ed957');
  // Mooncoins for this turn.
  for (let i = 0; i < state.maxCoins; i++) {
    const x = 196 + i * 24;
    ctx.fillStyle = i < state.coins ? '#f4b942' : 'rgba(255,255,255,0.15)';
    ctx.beginPath();
    ctx.arc(x, 676, 9, 0, Math.PI * 2);
    ctx.fill();
    if (i < state.coins) {
      ctx.strokeStyle = '#9a6a12';
      ctx.lineWidth = 1.5;
      ctx.stroke();
    }
  }
  text(ctx, 'mooncoins', 96, 676, 13, '#e8e2ff', 'center', '600', 'Verdana, sans-serif');
}

function drawButton(ctx, rect, hover, enabled = true) {
  const grad = ctx.createLinearGradient(rect.x, rect.y, rect.x, rect.y + rect.h);
  if (!enabled) { grad.addColorStop(0, '#4a4566'); grad.addColorStop(1, '#353152'); }
  else if (hover) { grad.addColorStop(0, '#ffd76a'); grad.addColorStop(1, '#e89b2e'); }
  else { grad.addColorStop(0, '#f4b942'); grad.addColorStop(1, '#c97e1e'); }
  ctx.save();
  ctx.shadowColor = 'rgba(0,0,0,0.45)';
  ctx.shadowBlur = 14;
  ctx.shadowOffsetY = 5;
  ctx.fillStyle = grad;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 16);
  ctx.fill();
  ctx.restore();
  ctx.strokeStyle = '#7a4a08';
  ctx.lineWidth = 2;
  rr(ctx, rect.x, rect.y, rect.w, rect.h, 16);
  ctx.stroke();
  text(ctx, rect.label, rect.x + rect.w / 2, rect.y + rect.h / 2 + 1, rect.h > 56 ? 23 : 18,
    enabled ? '#4a2c04' : '#b9b3d9', 'center', '900', 'Verdana, sans-serif');
}

function drawTable(ctx, state, view) {
  // Empty row slots, so the shape of the duel reads even before cards land.
  for (const side of ['keeper', 'player']) {
    const row = side === 'keeper' ? state.keeper.row : state.player.row;
    for (let i = 0; i < 5; i++) {
      const slot = rowCardRect(side, i, 5);
      ctx.strokeStyle = 'rgba(255,240,200,0.28)';
      ctx.lineWidth = 2;
      ctx.setLineDash([7, 6]);
      rr(ctx, slot.x, slot.y, slot.w, slot.h, 12);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    row.forEach((card, i) => {
      const rect = rowCardRect(side, i, 5);
      const drop = view.drops && view.drops[card.id];
      const lift = drop ? Math.max(0, 1 - drop) * 26 : 0;
      drawCardFace(ctx, card, rect, { lift });
    });
    const power = rowPower(row);
    if (row.length > 0) {
      const labelY = side === 'keeper' ? 150 : 478;
      const combo = power.notes.length ? `  ·  ${power.notes.join(' · ')}` : '';
      ctx.fillStyle = 'rgba(10,8,34,0.72)';
      const label = `${side === 'keeper' ? 'Keeper row' : 'Your row'}  ⚔ ${power.total}${combo}`;
      ctx.font = '800 16px Verdana, sans-serif';
      const wdt = ctx.measureText(label).width + 34;
      rr(ctx, W / 2 - wdt / 2, labelY - 15, wdt, 30, 15);
      ctx.fill();
      text(ctx, label, W / 2, labelY + 1, 16, side === 'keeper' ? '#ffb59d' : '#c9f5b8', 'center', '800', 'Verdana, sans-serif');
    }
  }

  // Centre banner: whose move it is, between the two rows.
  if (state.phase === 'play' || state.phase === 'ai') {
    ctx.fillStyle = 'rgba(10,8,34,0.66)';
    rr(ctx, 340, 296, 600, 32, 16);
    ctx.fill();
    const banner = state.phase === 'play'
      ? `Turn ${state.turn} — lay cards (click or 1–5), then END TURN`
      : 'The Keeper lays their row…';
    text(ctx, banner, W / 2, 313, 16.5, '#fff3c4', 'center', '700', 'Verdana, sans-serif');
  }
}

function drawHands(ctx, state, view) {
  state.keeper.hand.forEach((card, i) => {
    drawCardBack(ctx, keeperHandRect(i, state.keeper.hand.length));
  });
  text(ctx, `deck ${state.deck.length}`, 392, 94, 13, 'rgba(232,226,255,0.85)', 'center', '600', 'Verdana, sans-serif');
  state.player.hand.forEach((card, i) => {
    const rect = handCardRect(i, state.player.hand.length);
    const affordable = state.phase === 'play' && card.cost <= state.coins;
    drawCardFace(ctx, card, rect, {
      hover: view.hover === i,
      lift: view.hover === i ? 16 : 0,
      dim: state.phase === 'play' && !affordable,
    });
    text(ctx, String(i + 1), rect.x + rect.w - 14, rect.y + 16, 14, 'rgba(51,36,26,0.65)', 'center', '800', 'Verdana, sans-serif');
  });
}

function drawLog(ctx, state) {
  ctx.fillStyle = 'rgba(10,8,34,0.6)';
  rr(ctx, 28, 196, 252, 132, 14);
  ctx.fill();
  text(ctx, 'DUEL LOG', 154, 216, 14, '#c9a24b', 'center', '900', 'Verdana, sans-serif');
  const lines = state.log.slice(-3);
  lines.forEach((line, i) => {
    const words = line.split(' ');
    let cur = '';
    const wrapped = [];
    ctx.font = '600 12.5px Verdana, sans-serif';
    for (const word of words) {
      if (ctx.measureText(`${cur} ${word}`).width > 228 && cur) { wrapped.push(cur); cur = word; }
      else cur = cur ? `${cur} ${word}` : word;
    }
    wrapped.push(cur);
    wrapped.slice(0, 2).forEach((l, j) => {
      text(ctx, l, 42, 242 + i * 32 + j * 14, 12.5, i === lines.length - 1 ? '#fff3c4' : 'rgba(232,226,255,0.75)', 'left', '600', 'Verdana, sans-serif');
    });
  });
}

function drawFx(ctx, view) {
  for (const p of view.particles) {
    ctx.fillStyle = p.color;
    ctx.globalAlpha = Math.max(0, p.life);
    ctx.beginPath();
    ctx.arc(p.x, p.y, p.r, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
  for (const f of view.floaters) {
    ctx.globalAlpha = Math.max(0, Math.min(1, f.life * 1.6));
    text(ctx, f.str, f.x, f.y, f.size, f.color, 'center', '900', 'Verdana, sans-serif');
  }
  ctx.globalAlpha = 1;
}

function drawTitle(ctx, state, view) {
  ctx.fillStyle = 'rgba(8,6,28,0.55)';
  ctx.fillRect(0, 0, W, H);
  // A fan of the four suits behind the title.
  ['ember', 'tide', 'leaf', 'star'].forEach((suit, i) => {
    const sample = { suit, rank: ['9', '8', '7', '9'][i], cost: [4, 3, 3, 4][i], power: [10, 8, 7, 10][i],
      name: ['The Ninth Lantern', 'Maelstrom Queen', 'Worldroot Sage', 'The Falling Crown'][i], gift: SUITS[suit].gift };
    ctx.save();
    ctx.translate(W / 2 + (i - 1.5) * 128, 252);
    ctx.rotate((i - 1.5) * 0.14);
    drawCardFace(ctx, sample, { x: -62, y: -86, w: 124, h: 172 }, {});
    ctx.restore();
  });
  text(ctx, '✦ COMET BAZAAR ✦', W / 2, 92, 64, '#ffe9b8', 'center', '900');
  text(ctx, 'Duel of the Nine Lanterns', W / 2, 142, 30, '#ffd23f', 'center', '700');
  ctx.fillStyle = 'rgba(12,9,38,0.85)';
  rr(ctx, 290, 368, 700, 168, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(201,162,75,0.8)';
  ctx.lineWidth = 2;
  rr(ctx, 290, 368, 700, 168, 18);
  ctx.stroke();
  const rules = [
    'Spend mooncoins to lay cards in your row — then the row strikes.',
    '🔥 Ember burns · 🌊 Tide shields · 🌿 Leaf mends · ⭐ Star combos',
    'Pairs +2 · three suits (Triad) +3 · all four (Full Bazaar) +6',
    'Read the Keeper\'s intent, guard your lanterns, snuff out theirs.',
    'Click a card or press 1–5 · Enter ends the turn · R restarts',
  ];
  rules.forEach((line, i) => text(ctx, line, W / 2, 398 + i * 30, 18.5, '#f3edff', 'center', '600', 'Verdana, sans-serif'));
  drawButton(ctx, BUTTONS.start, view.hoverButton === 'start');
}

function drawEnd(ctx, state, view) {
  const won = state.winner === 'player';
  ctx.fillStyle = won ? 'rgba(30,24,4,0.45)' : 'rgba(6,6,24,0.62)';
  ctx.fillRect(0, 0, W, H);
  if (won) {
    for (let i = 0; i < 9; i++) {
      const x = 190 + i * 112;
      const y = 150 + Math.sin(view.time * 1.6 + i) * 8;
      const col = ['#ff7a45', '#39c2d7', '#7ed957', '#ffd23f'][i % 4];
      const glow = ctx.createRadialGradient(x, y, 2, x, y, 56);
      glow.addColorStop(0, col + 'dd');
      glow.addColorStop(1, col + '00');
      ctx.fillStyle = glow;
      ctx.beginPath();
      ctx.arc(x, y, 56, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = col;
      rr(ctx, x - 16, y - 22, 32, 44, 13);
      ctx.fill();
      suitShape(ctx, 'star', x, y, 10, 'rgba(255,255,255,0.85)');
    }
  }
  text(ctx, won ? '🏮 VICTORY 🏮' : '✦ DEFEAT ✦', W / 2, 268, 72, won ? '#ffe9b8' : '#b9b3d9', 'center', '900');
  text(ctx, won
    ? 'All nine lanterns burn for you, Lantern Duelist.'
    : 'The Keeper dims the last lantern. The bazaar sleeps.',
    W / 2, 330, 24, '#f3edff');
  ctx.fillStyle = 'rgba(12,9,38,0.85)';
  rr(ctx, 420, 372, 440, 150, 18);
  ctx.fill();
  ctx.strokeStyle = 'rgba(201,162,75,0.8)';
  ctx.lineWidth = 2;
  rr(ctx, 420, 372, 440, 150, 18);
  ctx.stroke();
  text(ctx, `Turns played: ${state.turn}`, W / 2, 406, 20, '#e8e2ff', 'center', '700', 'Verdana, sans-serif');
  text(ctx, `Your lanterns: ${Math.max(0, state.player.life)} ♥    Keeper's: ${Math.max(0, state.keeper.life)} ♥`,
    W / 2, 442, 20, '#e8e2ff', 'center', '700', 'Verdana, sans-serif');
  text(ctx, won ? 'The comet lingers a little longer tonight.' : 'Shuffle the deck and bargain again.',
    W / 2, 480, 17, '#ffd23f', 'center', '600', 'Verdana, sans-serif');
  drawButton(ctx, BUTTONS.again, view.hoverButton === 'again');
}

// One full frame: background, table, hands, panels, effects, overlays.
export function draw(ctx, state, view) {
  ctx.save();
  if (view.shake > 0) {
    ctx.translate((Math.random() - 0.5) * view.shake, (Math.random() - 0.5) * view.shake);
  }
  drawBackground(ctx, view.time);
  if (state.phase === 'title') {
    // The title screen stands alone over the bazaar rooftops.
    drawFx(ctx, view);
    drawTitle(ctx, state, view);
    ctx.restore();
    return;
  }
  drawTable(ctx, state, view);
  drawHands(ctx, state, view);
  drawKeeperPanel(ctx, state);
  drawPlayerPanel(ctx, state);
  drawLog(ctx, state);
  if (state.phase === 'play' || state.phase === 'ai') {
    drawButton(ctx, BUTTONS.endTurn, view.hoverButton === 'endTurn', state.phase === 'play');
    drawButton(ctx, BUTTONS.restart, view.hoverButton === 'restart');
  }
  drawFx(ctx, view);
  if (state.phase === 'over') drawEnd(ctx, state, view);
  ctx.restore();
}
