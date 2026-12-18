// cards.js — the four suits of the Comet Bazaar and the deck they are dealt from.
// Every card carries a cost in mooncoins, a power value, and one suit gift:
//   Ember burns the rival lanterns directly, Tide raises a shield of water,
//   Leaf mends your own lanterns, and Star pays out when suits combine.

export const SUITS = {
  ember: { key: 'ember', name: 'Ember', color: '#ff7a45', deep: '#8f2d12', pale: '#ffe3d3', gift: 'Burn 1' },
  tide:  { key: 'tide',  name: 'Tide',  color: '#39c2d7', deep: '#0d5a6e', pale: '#d8f6fb', gift: 'Shield +2' },
  leaf:  { key: 'leaf',  name: 'Leaf',  color: '#7ed957', deep: '#2e6b1e', pale: '#e6f9d8', gift: 'Mend 1' },
  star:  { key: 'star',  name: 'Star',  color: '#ffd23f', deep: '#8a6108', pale: '#fff3c4', gift: 'Combo +1' },
};

export const SUIT_KEYS = Object.keys(SUITS);

// The named faces of the bazaar: one row per rank, read across the suits.
const FACES = [
  { rank: '2',  cost: 1, power: 2, names: ['Cinder Imp', 'Puddle Sprite', 'Sprout', 'Spark Moth'] },
  { rank: '3',  cost: 1, power: 3, names: ['Coal Cat', 'Reed Fisher', 'Fern Fox', 'Comet Pup'] },
  { rank: '4',  cost: 2, power: 4, names: ['Kiln Guard', 'Tide Caller', 'Thorn Warden', 'Astral Bard'] },
  { rank: '5',  cost: 2, power: 5, names: ['Ember Knight', 'Wave Dancer', 'Grove Druid', 'Nova Herald'] },
  { rank: '6',  cost: 2, power: 6, names: ['Forge Titan', 'Abyss Oracle', 'Elder Treant', 'Star Cartographer'] },
  { rank: '7',  cost: 3, power: 7, names: ['Magma Duchess', 'Storm Leviathan', 'Worldroot Sage', 'Comet Sovereign'] },
  { rank: '8',  cost: 3, power: 8, names: ['Phoenix Broker', 'Maelstrom Queen', 'Verdant Colossus', 'Eclipse Auctioneer'] },
  { rank: '9',  cost: 4, power: 10, names: ['The Ninth Lantern', 'The Drowned Bell', 'The First Seed', 'The Falling Crown'] },
];

let nextId = 1;

// Build one fresh 36-card bazaar deck: 8 ranks in 4 suits, plus 4 wild bazaar tokens.
export function buildDeck() {
  const deck = [];
  for (const face of FACES) {
    SUIT_KEYS.forEach((suit, i) => {
      deck.push({
        id: nextId++,
        suit,
        rank: face.rank,
        cost: face.cost,
        power: face.power,
        name: face.names[i],
        gift: SUITS[suit].gift,
      });
    });
  }
  for (const suit of SUIT_KEYS) {
    deck.push({
      id: nextId++,
      suit,
      rank: 'A',
      cost: 1,
      power: 1,
      name: 'Bazaar Token',
      gift: SUITS[suit].gift,
    });
  }
  return deck;
}

// A small seeded generator so screenshot scenes and tests deal the same hands every time.
export function makeRng(seed) {
  let s = (seed >>> 0) || 1;
  return function rng() {
    s = (s * 1664525 + 1013904223) >>> 0;
    return s / 4294967296;
  };
}

export function shuffle(deck, rng) {
  const cards = deck.slice();
  for (let i = cards.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1));
    [cards[i], cards[j]] = [cards[j], cards[i]];
  }
  return cards;
}
