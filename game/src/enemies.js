// enemies.js — the drowned things that guard the bell tower, and how they act.
// Each foe cycles a move pattern; the intent shown to the player is honest.
export const ENEMIES = {
  kelpWraith: { name: 'Kelp Wraith', hp: [26, 32], art: 'wraith', tier: 1,
    moves: [{ kind: 'attack', n: 7 }, { kind: 'attack', n: 5, hits: 2 }, { kind: 'buff', n: 2 }] },
  barnacleKnight: { name: 'Barnacle Knight', hp: [34, 40], art: 'knight', tier: 1,
    moves: [{ kind: 'defend', n: 8 }, { kind: 'attack', n: 9 }, { kind: 'attack', n: 12 }] },
  eelCantor: { name: 'Eel Cantor', hp: [24, 30], art: 'eel', tier: 1,
    moves: [{ kind: 'debuff', weak: 1 }, { kind: 'attack', n: 8 }, { kind: 'attack', n: 4, hits: 3 }] },
  drownedScribe: { name: 'Drowned Scribe', hp: [28, 34], art: 'scribe', tier: 1,
    moves: [{ kind: 'attack', n: 6 }, { kind: 'defend', n: 6 }, { kind: 'attack', n: 10 }] },
  glassCrab: { name: 'Glass Crab', hp: [38, 46], art: 'crab', tier: 2,
    moves: [{ kind: 'attack', n: 11 }, { kind: 'defend', n: 12 }, { kind: 'attack', n: 7, hits: 2 }] },
  choirJelly: { name: 'Choir Jellyfish', hp: [30, 36], art: 'jelly', tier: 2,
    moves: [{ kind: 'debuff', frail: 1 }, { kind: 'attack', n: 9 }, { kind: 'buff', n: 3 }] },
  tideRevenant: { name: 'Tide Revenant', hp: [42, 50], art: 'revenant', tier: 2,
    moves: [{ kind: 'attack', n: 13 }, { kind: 'attack', n: 6, hits: 2 }, { kind: 'defend', n: 10 }] },
  bellGolem: { name: 'Bell Golem', hp: [52, 60], art: 'golem', tier: 2,
    moves: [{ kind: 'attack', n: 15 }, { kind: 'defend', n: 14 }, { kind: 'attack', n: 8, hits: 2 }] },
  stormHarpy: { name: 'Storm Harpy', hp: [36, 44], art: 'harpy', tier: 2,
    moves: [{ kind: 'attack', n: 5, hits: 3 }, { kind: 'debuff', weak: 2 }, { kind: 'attack', n: 14 }] },
  abyssAngler: { name: 'Abyss Angler', hp: [46, 54], art: 'angler', tier: 2,
    moves: [{ kind: 'attack', n: 12 }, { kind: 'buff', n: 2 }, { kind: 'attack', n: 16 }] },
  // Elites: bigger, meaner, and they drop a relic.
  leviathanSpawn: { name: 'Leviathan Spawn', hp: [88, 96], art: 'leviathan', tier: 3, elite: true,
    moves: [{ kind: 'attack', n: 16 }, { kind: 'attack', n: 8, hits: 2 }, { kind: 'buff', n: 3 }, { kind: 'attack', n: 20 }] },
  widowOfTides: { name: 'Widow of Tides', hp: [80, 88], art: 'widow', tier: 3, elite: true,
    moves: [{ kind: 'debuff', weak: 2, frail: 1 }, { kind: 'attack', n: 7, hits: 3 }, { kind: 'attack', n: 18 }, { kind: 'defend', n: 16 }] },
  // The boss on floor 9: silence it and the tide goes out.
  drownedBell: { name: 'The Drowned Bell', hp: [142, 142], art: 'bellboss', tier: 4, boss: true,
    moves: [
      { kind: 'attack', n: 16 }, { kind: 'debuff', weak: 2, frail: 2 },
      { kind: 'attack', n: 8, hits: 3 }, { kind: 'buff', n: 3 },
      { kind: 'attack', n: 21 }, { kind: 'defend', n: 18 },
    ] },
};

export function intentLabel(move, enemy) {
  const might = enemy.might || 0;
  if (move.kind === 'attack') {
    let n = move.n + might;
    if (enemy.weak > 0) n = Math.floor(n * 0.75);
    return move.hits > 1 ? `⚔ ${n}×${move.hits}` : `⚔ ${n}`;
  }
  if (move.kind === 'defend') return `🛡 ${move.n}`;
  if (move.kind === 'buff') return `▲ Might +${move.n}`;
  if (move.kind === 'debuff') {
    const parts = [];
    if (move.weak) parts.push(`Weak ${move.weak}`);
    if (move.frail) parts.push(`Frail ${move.frail}`);
    return `▼ ${parts.join(', ')}`;
  }
  return '?';
}

export function intentCaption(move) {
  if (move.kind === 'attack') return move.hits > 1 ? 'It will strike several times — Block is spent per hit.' : 'It will attack you.';
  if (move.kind === 'defend') return 'It will gain Block. Hit it now or wait it out.';
  if (move.kind === 'buff') return 'It will grow stronger. Kill it before it scales.';
  if (move.kind === 'debuff') return 'It will weaken you. Weak cuts your damage; Frail cuts your Block.';
  return '';
}

// Encounter tables by floor band. Returns a list of enemy ids.
export function encounterFor(floor, rng, kind) {
  const pick = (arr) => arr[Math.floor(rng() * arr.length)];
  if (kind === 'boss') return ['drownedBell'];
  if (kind === 'elite') return [pick(['leviathanSpawn', 'widowOfTides'])];
  const early = [['kelpWraith'], ['barnacleKnight'], ['eelCantor', 'kelpWraith'], ['drownedScribe'], ['kelpWraith', 'kelpWraith']];
  const mid = [['glassCrab'], ['choirJelly', 'eelCantor'], ['tideRevenant'], ['stormHarpy'], ['drownedScribe', 'barnacleKnight']];
  const late = [['bellGolem'], ['abyssAngler', 'choirJelly'], ['tideRevenant', 'stormHarpy'], ['glassCrab', 'glassCrab'], ['abyssAngler']];
  if (floor <= 3) return pick(early);
  if (floor <= 6) return pick(mid);
  return pick(late);
}
