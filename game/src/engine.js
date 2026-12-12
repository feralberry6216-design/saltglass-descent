// engine.js — run state, the branching map, and every combat rule.
// Pure logic, no DOM: the same code drives the page and the headless tests.
import { CARDS, STARTER_DECK, DRAFT_POOL, RELICS, POTIONS, cardDef, makeCard } from './cards.js';
import { ENEMIES, encounterFor } from './enemies.js';

export function mulberry32(seed) {
  let a = seed >>> 0;
  return function next() {
    a |= 0; a = (a + 0x6D2B79F5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

export const FLOORS = 9;
const NODE_TYPES = ['battle', 'battle', 'battle', 'elite', 'shop', 'rest', 'event', 'treasure'];

export function newRun(seed) {
  const rng = mulberry32(seed);
  const run = {
    seed, rng, screen: 'title', hp: 84, maxHp: 84, gold: 99,
    deck: STARTER_DECK.map((id) => makeCard(id)),
    relics: [], potions: ['ward'], floor: 0, nodeId: null,
    map: null, combat: null, reward: null, shop: null, event: null,
    stats: { kills: 0, cardsPlayed: 0, turns: 0, goldEarned: 0, floorsCleared: 0 },
    fxQueue: [], log: [],
  };
  run.map = genMap(rng);
  return run;
}

export function genMap(rng) {
  const floors = [];
  for (let f = 1; f <= FLOORS; f++) {
    if (f === FLOORS) {
      floors.push([{ id: `f${f}n0`, floor: f, col: 0, type: 'boss', links: [], done: false }]);
      continue;
    }
    const count = f === 1 ? 3 : 3 + Math.floor(rng() * 2); // 3–4 rooms
    const row = [];
    for (let i = 0; i < count; i++) {
      let type = NODE_TYPES[Math.floor(rng() * NODE_TYPES.length)];
      if (f === 1) type = 'battle';
      if (f === 8 && i === 0) type = 'rest'; // a breather before the Bell
      if (type === 'elite' && f < 3) type = 'battle';
      row.push({ id: `f${f}n${i}`, floor: f, col: i, type, links: [], done: false });
    }
    floors.push(row);
  }
  // Link each room to 1–2 rooms on the next floor, then repair orphans so
  // every room is reachable and every path can reach the boss.
  for (let f = 0; f < FLOORS - 1; f++) {
    const cur = floors[f], nxt = floors[f + 1];
    for (const node of cur) {
      const span = nxt.length / cur.length;
      const centre = Math.min(nxt.length - 1, Math.floor((node.col + 0.5) * span));
      node.links = [nxt[centre].id];
      if (rng() < 0.45) {
        const alt = nxt[Math.max(0, Math.min(nxt.length - 1, centre + (rng() < 0.5 ? -1 : 1)))];
        if (!node.links.includes(alt.id)) node.links.push(alt.id);
      }
    }
    for (const target of nxt) {
      if (!cur.some((n) => n.links.includes(target.id))) {
        const nearest = cur[Math.min(cur.length - 1, Math.floor(target.col * cur.length / nxt.length))];
        nearest.links.push(target.id);
      }
    }
  }
  return floors;
}

export function nodeById(run, id) {
  for (const row of run.map) for (const n of row) if (n.id === id) return n;
  return null;
}
export function reachable(run) {
  if (!run.nodeId) return run.map[0].map((n) => n.id);
  const cur = nodeById(run, run.nodeId);
  return cur && cur.done ? cur.links : [];
}

function shuffle(run, arr) {
  for (let i = arr.length - 1; i > 0; i--) {
    const j = Math.floor(run.rng() * (i + 1));
    [arr[i], arr[j]] = [arr[j], arr[i]];
  }
  return arr;
}
function log(run, text) { run.log.unshift(text); run.log = run.log.slice(0, 7); }
function fx(run, kind, text, target) { run.fxQueue.push({ kind, text, target }); }

export function startCombat(run, kind) {
  const ids = encounterFor(run.floor, run.rng, kind);
  const scale = 1 + Math.max(0, run.floor - 4) * 0.03;
  const enemies = ids.map((id) => {
    const def = ENEMIES[id];
    const hp = Math.round((def.hp[0] + run.rng() * (def.hp[1] - def.hp[0])) * (def.boss ? 1 : scale));
    return {
      id, name: def.name, art: def.art, hp, maxHp: hp, block: 0,
      brine: 0, exposed: run.relics.includes('glassEye') ? 1 : 0, weak: 0, might: 0,
      moveIdx: Math.floor(run.rng() * def.moves.length),
      elite: !!def.elite, boss: !!def.boss, dead: false,
    };
  });
  run.combat = {
    kind, enemies, hand: [], drawPile: shuffle(run, run.deck.map((c) => ({ ...c }))),
    discard: [], exhaustPile: [], energy: 3, maxEnergy: 3, turn: 0,
    playerBlock: run.relics.includes('barnacle') ? 6 : 0,
    powers: {}, weak: 0, frail: 0, might: 0, firstAttackUsed: false, over: false,
  };
  run.screen = 'combat';
  log(run, kind === 'boss' ? 'The Drowned Bell tolls below.' : 'Something stirs in the flooded dark.');
  beginPlayerTurn(run, true);
}

function drawCards(run, n) {
  const c = run.combat;
  for (let i = 0; i < n; i++) {
    if (c.hand.length >= 10) return;
    if (!c.drawPile.length) {
      if (!c.discard.length) return;
      c.drawPile = shuffle(run, c.discard); c.discard = [];
      log(run, 'Discard pile reshuffled into the deck.');
    }
    c.hand.push(c.drawPile.pop());
  }
}

function beginPlayerTurn(run, first = false) {
  const c = run.combat;
  c.turn++; run.stats.turns++;
  if (!c.powers.stillwater) c.playerBlock = first ? c.playerBlock : 0;
  c.energy = c.maxEnergy + (first && run.relics.includes('compass') ? 1 : 0);
  if (c.powers.coral) gainBlock(run, c.powers.coral);
  if (c.powers.regen) heal(run, c.powers.regen);
  let draw = 5 + (c.powers.stillwater ? 1 : 0) + (first && run.relics.includes('lanternOil') ? 1 : 0);
  drawCards(run, draw);
}

function gainBlock(run, n) {
  const c = run.combat;
  const real = c.frail > 0 ? Math.floor(n * 0.75) : n;
  c.playerBlock += real;
  fx(run, 'block', `+${real} 🛡`, 'player');
}
function heal(run, n) {
  const real = Math.min(n, run.maxHp - run.hp);
  run.hp += real;
  if (real > 0) fx(run, 'heal', `+${real} HP`, 'player');
}

function hurtEnemy(run, enemy, base, source) {
  const c = run.combat;
  let n = base + (source === 'card' ? c.might : 0);
  if (source === 'card' && c.weak > 0) n = Math.floor(n * 0.75);
  if (enemy.exposed > 0) n = Math.floor(n * 1.5);
  const blocked = Math.min(enemy.block, n);
  enemy.block -= blocked;
  const dealt = n - blocked;
  enemy.hp -= dealt;
  fx(run, 'dmg', dealt > 0 ? `-${dealt}` : 'Blocked', enemy.name);
  if (enemy.hp <= 0 && !enemy.dead) {
    enemy.dead = true; enemy.hp = 0; run.stats.kills++;
    log(run, `${enemy.name} dissolves into the tide.`);
    fx(run, 'kill', '☠', enemy.name);
  }
  return dealt;
}

function hurtPlayer(run, base, attacker) {
  const c = run.combat;
  let n = base;
  const blocked = Math.min(c.playerBlock, n);
  c.playerBlock -= blocked;
  const dealt = n - blocked;
  run.hp -= dealt;
  fx(run, 'hurt', dealt > 0 ? `-${dealt}` : 'Blocked', 'player');
  if (attacker && c.powers.thorns && !attacker.dead) hurtEnemy(run, attacker, c.powers.thorns, 'thorns');
  if (run.hp <= 0) { run.hp = 0; c.over = true; run.screen = 'defeat'; }
  return dealt;
}

export function cardCost(run, inst) {
  const def = cardDef(inst);
  if (def.type === 'Power' && run.relics.includes('bellClapper')) return Math.max(0, def.cost - 1);
  return def.cost;
}

export function playCard(run, handIdx, targetIdx) {
  const c = run.combat;
  const inst = c.hand[handIdx];
  if (!inst || c.over) return { ok: false, msg: 'No card there.' };
  const def = cardDef(inst);
  const cost = cardCost(run, inst);
  if (cost > c.energy) return { ok: false, msg: 'Not enough Energy.' };
  const alive = c.enemies.filter((e) => !e.dead);
  let target = null;
  if (def.target === 'enemy') {
    target = c.enemies[targetIdx];
    if (!target || target.dead) return { ok: false, msg: 'Choose a target.' };
  }
  c.energy -= cost;
  c.hand.splice(handIdx, 1);
  run.stats.cardsPlayed++;
  const anchorBonus = def.type === 'Attack' && !c.firstAttackUsed && run.relics.includes('anchorCharm');
  if (def.type === 'Attack') c.firstAttackUsed = true;
  log(run, `You play ${def.name}.`);
  for (const f of def.fx) {
    switch (f.op) {
      case 'dmg': for (let h = 0; h < (f.hits || 1); h++) if (!target.dead) hurtEnemy(run, target, f.n + (anchorBonus && h === 0 ? 6 : 0), 'card'); break;
      case 'dmgAll': for (const e of alive) hurtEnemy(run, e, f.n + (anchorBonus ? 6 : 0), 'card'); break;
      case 'brineBurst': hurtEnemy(run, target, f.n * target.brine, 'card'); break;
      case 'block': gainBlock(run, f.n); break;
      case 'draw': drawCards(run, f.n); break;
      case 'energy': c.energy += f.n; fx(run, 'energy', `+${f.n} ⚡`, 'player'); break;
      case 'energyIfBrine': if (target && target.brine > 0) { c.energy += f.n; fx(run, 'energy', `+${f.n} ⚡`, 'player'); } break;
      case 'brine': target.brine += f.n; fx(run, 'brine', `Brine +${f.n}`, target.name); break;
      case 'brineAll': for (const e of alive) { e.brine += f.n; fx(run, 'brine', `Brine +${f.n}`, e.name); } break;
      case 'exposed': target.exposed += f.n; fx(run, 'debuff', `Exposed +${f.n}`, target.name); break;
      case 'exposedAll': for (const e of alive) { e.exposed += f.n; fx(run, 'debuff', `Exposed +${f.n}`, e.name); } break;
      case 'weak': target.weak += f.n; fx(run, 'debuff', `Weak +${f.n}`, target.name); break;
      case 'might': c.might += f.n; fx(run, 'buff', `Might +${f.n}`, 'player'); break;
      case 'heal': heal(run, f.n); break;
      case 'loseHp': run.hp = Math.max(1, run.hp - f.n); fx(run, 'hurt', `-${f.n}`, 'player'); break;
      case 'power': c.powers[f.id] = (c.powers[f.id] || 0) + f.n; fx(run, 'buff', def.name, 'player'); log(run, `${def.name} takes hold.`); break;
      default: break;
    }
  }
  if (def.type === 'Power' || def.exhaust) c.exhaustPile.push(inst); else c.discard.push(inst);
  checkCombatEnd(run);
  return { ok: true };
}

export function usePotion(run, idx) {
  const id = run.potions[idx];
  if (!id || !run.combat || run.combat.over) return { ok: false };
  run.potions.splice(idx, 1);
  const c = run.combat;
  log(run, `You use ${POTIONS[id].name}.`);
  if (id === 'surge') { c.energy += 2; fx(run, 'energy', '+2 ⚡', 'player'); }
  if (id === 'ward') gainBlock(run, 12);
  if (id === 'mend') heal(run, 12);
  if (id === 'venom') {
    const alive = c.enemies.filter((e) => !e.dead);
    if (alive.length) { const t = alive[Math.floor(run.rng() * alive.length)]; t.brine += 6; fx(run, 'brine', 'Brine +6', t.name); }
  }
  return { ok: true };
}

export function endTurn(run) {
  const c = run.combat;
  if (!c || c.over) return;
  c.discard.push(...c.hand); c.hand = [];
  if (c.weak > 0) c.weak--;
  if (c.frail > 0) c.frail--;
  for (const enemy of c.enemies) {
    if (enemy.dead || run.hp <= 0) continue;
    // Brine burns at the start of the enemy's turn, then fades by one.
    if (enemy.brine > 0) {
      enemy.hp -= enemy.brine;
      fx(run, 'brine', `-${enemy.brine} Brine`, enemy.name);
      enemy.brine = Math.max(0, enemy.brine - 1);
      if (enemy.hp <= 0) { enemy.dead = true; enemy.hp = 0; run.stats.kills++; log(run, `${enemy.name} dissolves into the tide.`); continue; }
    }
    enemy.block = 0;
    const def = ENEMIES[enemy.id];
    const move = def.moves[enemy.moveIdx % def.moves.length];
    enemy.moveIdx++;
    if (move.kind === 'attack') {
      let n = move.n + enemy.might;
      if (enemy.weak > 0) n = Math.floor(n * 0.75);
      for (let h = 0; h < (move.hits || 1); h++) {
        if (run.hp <= 0 || enemy.dead) break;
        hurtPlayer(run, n, enemy);
      }
      log(run, `${enemy.name} attacks for ${n}${move.hits > 1 ? `×${move.hits}` : ''}.`);
    } else if (move.kind === 'defend') {
      enemy.block += move.n; fx(run, 'block', `+${move.n} 🛡`, enemy.name);
      log(run, `${enemy.name} braces behind salt and shell.`);
    } else if (move.kind === 'buff') {
      enemy.might += move.n; fx(run, 'buff', `Might +${move.n}`, enemy.name);
      log(run, `${enemy.name} swells with the tide.`);
    } else if (move.kind === 'debuff') {
      if (move.weak) c.weak += move.weak;
      if (move.frail) c.frail += move.frail;
      fx(run, 'debuff', 'Weakened', 'player');
      log(run, `${enemy.name} drags at your limbs.`);
    }
    if (enemy.weak > 0) enemy.weak--;
    if (enemy.exposed > 0) enemy.exposed--;
  }
  if (run.hp <= 0) return;
  if (checkCombatEnd(run)) return;
  beginPlayerTurn(run);
}

function draftChoices(run, count = 3) {
  const pool = shuffle(run, [...DRAFT_POOL]);
  const weighted = [];
  for (const id of pool) {
    const r = CARDS[id].rarity;
    const w = r === 'rare' ? 1 : r === 'uncommon' ? 3 : 6;
    for (let i = 0; i < w; i++) weighted.push(id);
  }
  const picks = [];
  while (picks.length < count && weighted.length) {
    const id = weighted[Math.floor(run.rng() * weighted.length)];
    if (!picks.includes(id)) picks.push(id);
  }
  return picks;
}

function unownedRelic(run) {
  const left = Object.keys(RELICS).filter((id) => !run.relics.includes(id));
  return left.length ? left[Math.floor(run.rng() * left.length)] : null;
}

export function checkCombatEnd(run) {
  const c = run.combat;
  if (!c || c.over) return false;
  if (!c.enemies.every((e) => e.dead)) return false;
  c.over = true;
  run.stats.floorsCleared = Math.max(run.stats.floorsCleared, run.floor);
  if (run.relics.includes('eelSkin')) heal(run, 2);
  if (c.kind === 'boss') { run.screen = 'victory'; return true; }
  let gold = c.kind === 'elite' ? 45 + Math.floor(run.rng() * 25) : 18 + Math.floor(run.rng() * 18);
  if (run.relics.includes('tideCoin')) gold = Math.round(gold * 1.25);
  run.gold += gold; run.stats.goldEarned += gold;
  const potionIds = Object.keys(POTIONS);
  run.reward = {
    gold,
    cards: draftChoices(run),
    relic: c.kind === 'elite' ? unownedRelic(run) : null,
    potion: run.rng() < 0.35 && run.potions.length < 3 ? potionIds[Math.floor(run.rng() * potionIds.length)] : null,
  };
  run.screen = 'reward';
  return true;
}

export function makeShop(run) {
  const cards = draftChoices(run, 5).map((id) => ({
    id, price: CARDS[id].rarity === 'rare' ? 150 : CARDS[id].rarity === 'uncommon' ? 95 : 55,
  }));
  const relic = unownedRelic(run);
  const potionIds = Object.keys(POTIONS);
  run.shop = {
    cards, relic: relic ? { id: relic, price: 160 } : null,
    potion: { id: potionIds[Math.floor(run.rng() * potionIds.length)], price: 45 },
    removePrice: 75, removed: false,
  };
  run.screen = 'shop';
}

export const EVENTS = [
  { id: 'shrine', title: 'The Salt Shrine', art: 'shrine',
    text: 'A shrine of fused salt glass hums with trapped tide-song. Offerings of blood and coin glitter in its basin.',
    choices: [
      { label: 'Offer 8 HP — gain a relic', apply(run) { run.hp = Math.max(1, run.hp - 8); const r = unownedRelic(run); if (r) run.relics.push(r); return r ? `The shrine gives up ${RELICS[r].name}.` : 'The shrine only sighs.'; } },
      { label: 'Pray — heal 14 HP', apply(run) { heal(run, 14); return 'Warmth, briefly, like sun on shallow water.'; } },
      { label: 'Leave it be', apply() { return 'You back away from the humming glass.'; } },
    ] },
  { id: 'wreck', title: 'The Wrecked Cart', art: 'crate',
    text: 'A merchant\'s cart lies splintered across the flooded stair, its strongbox half-buried in silt. Something ticks inside.',
    choices: [
      { label: 'Pry it open — gain 90 gold, take 6 damage', apply(run) { run.gold += 90; run.hp = Math.max(1, run.hp - 6); return 'Coin, and a splinter of glass for your trouble.'; } },
      { label: 'Search the wreck — gain a random card', apply(run) { const id = draftChoices(run, 1)[0]; run.deck.push(makeCard(id)); return `You salvage ${CARDS[id].name}.`; } },
      { label: 'Walk on', apply() { return 'The ticking fades behind you.'; } },
    ] },
  { id: 'choir', title: 'The Drowned Choir', art: 'jelly',
    text: 'Translucent singers drift in a flooded chapel, harmonising with the Bell far below. They turn toward you, expectant.',
    choices: [
      { label: 'Sing with them — upgrade a random card', apply(run) { const plain = run.deck.filter((c) => !c.up); if (plain.length) { const c = plain[Math.floor(run.rng() * plain.length)]; c.up = true; return `Your ${CARDS[c.id].name} rings clearer now.`; } return 'Every note already rings true.'; } },
      { label: 'Listen to the harmony — heal 8 HP', apply(run) { heal(run, 8); return 'The harmony settles your breathing.'; } },
      { label: 'Cover your ears and go', apply() { return 'Silence, of a kind.'; } },
    ] },
];

export function makeEvent(run) {
  run.event = { def: EVENTS[Math.floor(run.rng() * EVENTS.length)], result: null };
  run.screen = 'event';
}

export function enterNode(run, nodeId) {
  const node = nodeById(run, nodeId);
  if (!node) return;
  run.nodeId = nodeId;
  run.floor = node.floor;
  node.done = true;
  if (node.type === 'battle' || node.type === 'elite' || node.type === 'boss') startCombat(run, node.type);
  else if (node.type === 'shop') makeShop(run);
  else if (node.type === 'event') makeEvent(run);
  else if (node.type === 'treasure') {
    const relic = unownedRelic(run);
    run.reward = { gold: 40, cards: [], relic, potion: null, treasure: true };
    run.gold += 40; run.stats.goldEarned += 40;
    run.screen = 'reward';
  } else run.screen = 'rest';
}
