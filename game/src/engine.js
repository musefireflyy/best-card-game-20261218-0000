// engine.js — the rules of the duel. Pure state transitions, no drawing:
// a match is two lantern-keepers trading rows of cards across a bazaar table.
// Each turn you spend mooncoins to lay cards in your row, then the row strikes:
// its power burns through the rival's shield into their lanterns. Suit gifts and
// suit combinations (pairs, triads, a full bazaar of four) reward mixed hands.

import { buildDeck, makeRng, shuffle } from './cards.js';

export const START_LIFE = 30;
export const HAND_SIZE = 5;
export const ROW_MAX = 5;

export function newMatch(seed = (Math.random() * 1e9) | 0) {
  const rng = makeRng(seed);
  const deck = shuffle(buildDeck(), rng);
  const state = {
    seed,
    rng,
    phase: 'title', // title | play | ai | over
    turn: 1,
    coins: 3,
    maxCoins: 3,
    player: { life: START_LIFE, shield: 0, hand: [], row: [] },
    keeper: { life: START_LIFE, shield: 3, hand: [], row: [], intent: 'gather' },
    deck,
    discard: [],
    log: ['The bazaar opens. Nine lanterns hang over the table.'],
    winner: null,
    lastStrike: null,
  };
  drawCards(state, state.player, HAND_SIZE);
  drawCards(state, state.keeper, HAND_SIZE);
  return state;
}

export function drawCards(state, who, count) {
  for (let i = 0; i < count; i++) {
    if (state.deck.length === 0) {
      state.deck = shuffle(state.discard.splice(0), state.rng);
      if (state.deck.length === 0) return;
      state.log.push('The discard is shuffled back into the deck.');
    }
    who.hand.push(state.deck.pop());
  }
}

// The power a row strikes with, and why: base power plus combination bonuses.
export function rowPower(row) {
  const base = row.reduce((sum, c) => sum + c.power, 0);
  const suits = new Set(row.map((c) => c.suit));
  const counts = {};
  for (const c of row) counts[c.suit] = (counts[c.suit] || 0) + 1;
  const pairs = Object.values(counts).filter((n) => n >= 2).length;
  let bonus = 0;
  const notes = [];
  if (pairs > 0) { bonus += pairs * 2; notes.push(`Pair +${pairs * 2}`); }
  if (suits.size === 3) { bonus += 3; notes.push('Triad +3'); }
  if (suits.size === 4) { bonus += 6; notes.push('Full Bazaar +6'); }
  const stars = row.filter((c) => c.suit === 'star').length;
  if (stars > 0 && suits.size >= 3) { bonus += stars; notes.push(`Starlight +${stars}`); }
  return { base, bonus, total: base + bonus, notes };
}

export function canPlay(state, card) {
  return state.phase === 'play'
    && card.cost <= state.coins
    && state.player.row.length < ROW_MAX;
}

// Lay one of the player's hand cards into their row, paying its mooncoin cost.
export function playCard(state, handIndex) {
  const card = state.player.hand[handIndex];
  if (!card || !canPlay(state, card)) return null;
  state.player.hand.splice(handIndex, 1);
  state.coins -= card.cost;
  state.player.row.push(card);
  applyGift(state, state.player, state.keeper, card, 'You');
  return card;
}

// Suit gifts resolve the moment a card is laid, before the row strikes.
export function applyGift(state, self, rival, card, who) {
  if (card.suit === 'ember') {
    dealDamage(state, rival, 1);
    state.log.push(`${who} played ${card.name}: Ember burns 1.`);
  } else if (card.suit === 'tide') {
    self.shield += 2;
    state.log.push(`${who} played ${card.name}: Tide shield +2.`);
  } else if (card.suit === 'leaf') {
    self.life = Math.min(START_LIFE + 5, self.life + 1);
    state.log.push(`${who} played ${card.name}: Leaf mends 1.`);
  } else {
    state.log.push(`${who} played ${card.name}: Starlight gathers.`);
  }
  checkEnd(state);
}

export function dealDamage(state, target, amount) {
  const absorbed = Math.min(target.shield, amount);
  target.shield -= absorbed;
  const through = amount - absorbed;
  target.life -= through;
  return { absorbed, through };
}

// A row strikes the rival, then its cards fall to the discard.
export function strikeRow(state, attacker, defender, who) {
  const power = rowPower(attacker.row);
  const hit = power.total > 0 ? dealDamage(state, defender, power.total) : { absorbed: 0, through: 0 };
  state.lastStrike = { who, ...power, ...hit };
  if (power.total > 0) {
    const combo = power.notes.length ? ` (${power.notes.join(', ')})` : '';
    state.log.push(`${who} row strikes for ${power.total}${combo}: ${hit.through} through, ${hit.absorbed} shielded.`);
  } else {
    state.log.push(`${who} row is empty. The lanterns sway, unharmed.`);
  }
  state.discard.push(...attacker.row.splice(0));
  checkEnd(state);
  return state.lastStrike;
}

// End the player's turn: their row strikes, hands refill, coins grow by one.
export function endPlayerTurn(state) {
  if (state.phase !== 'play') return;
  strikeRow(state, state.player, state.keeper, 'Your');
  if (state.phase === 'over') return;
  state.phase = 'ai';
}

export function beginPlayerTurn(state) {
  state.turn += 1;
  state.maxCoins = Math.min(7, state.maxCoins + 1);
  state.coins = state.maxCoins;
  drawCards(state, state.player, Math.max(0, HAND_SIZE - state.player.hand.length));
  drawCards(state, state.keeper, Math.max(0, HAND_SIZE - state.keeper.hand.length));
  state.phase = 'play';
  state.log.push(`Turn ${state.turn}: ${state.coins} mooncoins to spend.`);
}

export function checkEnd(state) {
  if (state.keeper.life <= 0 && state.player.life > 0) {
    state.winner = 'player';
    state.phase = 'over';
    state.log.push('The Keeper\'s last lantern goes dark. The bazaar is yours.');
  } else if (state.player.life <= 0) {
    state.winner = 'keeper';
    state.phase = 'over';
    state.log.push('Your last lantern gutters out over the bazaar.');
  }
}
