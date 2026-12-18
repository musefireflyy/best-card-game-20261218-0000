// ai.js — The Keeper, the bazaar's lantern-keeper and your opponent.
// The Keeper is readable on purpose: an intent banner tells you what kind of
// turn is coming (Burn, Guard, or Gather), and the Keeper plays to that plan,
// favouring suit combinations the same way the player is rewarded for them.

import { applyGift, beginPlayerTurn, rowPower, strikeRow } from './engine.js';

export const INTENTS = {
  burn: { label: 'Intent: BURN', hint: 'Ember first — expect direct damage', color: '#ff7a45' },
  guard: { label: 'Intent: GUARD', hint: 'Tide first — a shield is coming', color: '#39c2d7' },
  gather: { label: 'Intent: GATHER', hint: 'Star and Leaf — building a combination', color: '#ffd23f' },
};

// Read the Keeper's hand and declare next turn's intent from its strongest suit.
export function declareIntent(state) {
  const counts = {};
  for (const c of state.keeper.hand) counts[c.suit] = (counts[c.suit] || 0) + c.power;
  if ((counts.ember || 0) >= 7) state.keeper.intent = 'burn';
  else if ((counts.tide || 0) >= 6 && state.keeper.life <= 12) state.keeper.intent = 'guard';
  else if ((counts.star || 0) + (counts.leaf || 0) >= 7) state.keeper.intent = 'gather';
  else state.keeper.intent = state.keeper.life < state.player.life ? 'burn' : 'gather';
  return state.keeper.intent;
}

// Score a candidate card for the Keeper: power per coin, intent fit, combo growth.
function cardScore(state, card, coinsLeft) {
  if (card.cost > coinsLeft) return -Infinity;
  let score = card.power * 2 - card.cost;
  const intent = state.keeper.intent;
  if (intent === 'burn' && card.suit === 'ember') score += 5;
  if (intent === 'guard' && card.suit === 'tide') score += 5;
  if (intent === 'gather' && (card.suit === 'star' || card.suit === 'leaf')) score += 4;
  const rowSuits = new Set(state.keeper.row.map((c) => c.suit));
  if (!rowSuits.has(card.suit)) score += 3; // chase the Triad / Full Bazaar bonus
  if (state.keeper.row.some((c) => c.suit === card.suit)) score += 2; // or complete a pair
  if (card.suit === 'leaf' && state.keeper.life <= 8) score += 4;
  if (card.suit === 'tide' && state.player.row.length >= 3) score += 3;
  return score;
}

// Lay the Keeper's row card by card, returning the cards in play order so the
// renderer can animate them one at a time before the row strikes.
export function keeperLayCards(state) {
  const played = [];
  let coins = state.maxCoins;
  while (state.keeper.row.length < 5) {
    let best = -1;
    let bestScore = 0; // the Keeper sometimes holds a weak hand back
    state.keeper.hand.forEach((card, i) => {
      const s = cardScore(state, card, coins);
      if (s > bestScore) { bestScore = s; best = i; }
    });
    if (best < 0) break;
    const [card] = state.keeper.hand.splice(best, 1);
    coins -= card.cost;
    state.keeper.row.push(card);
    applyGift(state, state.keeper, state.player, card, 'The Keeper');
    played.push(card);
    if (state.phase === 'over') break;
  }
  return played;
}

// The Keeper's row strikes, a fresh intent is declared, and the turn passes back.
export function keeperStrike(state) {
  if (state.phase === 'over') return;
  strikeRow(state, state.keeper, state.player, 'The Keeper\'s');
  if (state.phase !== 'over') {
    declareIntent(state);
    beginPlayerTurn(state);
  }
}

// The Keeper's whole turn in one call, for headless tests and simulations.
export function keeperTurn(state) {
  const played = keeperLayCards(state);
  keeperStrike(state);
  return played;
}

// A one-line read of the threat in the Keeper's row, for the table banner.
export function threatLine(state) {
  const power = rowPower(state.keeper.row);
  if (power.total === 0) return 'The Keeper watches you over the lanterns.';
  return `The Keeper's row threatens ${power.total} — your shield holds ${state.player.shield}.`;
}
