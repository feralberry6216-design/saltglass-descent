// shots.js — screenshot presets. Each poses a real mid-run state through the
// engine, so the dossier screenshots are honest renders of the game's code.
import { startCombat } from './engine.js';
import { makeCard } from './cards.js';
import { ENEMIES } from './enemies.js';

function foe(id, hp, extra = {}) {
  const def = ENEMIES[id];
  return {
    id, name: def.name, art: def.art, hp, maxHp: def.hp[1], block: 0,
    brine: 0, exposed: 0, weak: 0, might: 0, moveIdx: 0,
    elite: !!def.elite, boss: !!def.boss, dead: false, ...extra,
  };
}

function seasoned(run) {
  run.deck.push(makeCard('dart', true), makeCard('belltoll'), makeCard('coral'),
    makeCard('shards'), makeCard('saltwall'), makeCard('bloodtide'));
  run.relics = ['compass', 'barnacle', 'glassEye'];
  run.potions = ['ward', 'surge'];
  run.gold = 143;
}

export function applyShot(run, shot, resetUi) {
  resetUi();
  if (shot === 'cover') {
    seasoned(run);
    run.floor = 3; run.hp = 58;
    startCombat(run, 'battle');
    run.combat.enemies = [
      foe('glassCrab', 31, { brine: 4, exposed: 2, moveIdx: 0 }),
      foe('eelCantor', 19, { brine: 2, weak: 1, moveIdx: 2 }),
    ];
    run.combat.hand = [makeCard('maelstrom'), makeCard('dart', true), makeCard('snare'),
      makeCard('saltwall'), makeCard('shards')];
    run.combat.energy = 3; run.combat.playerBlock = 8; run.combat.turn = 3;
    run.combat.drawPile = run.deck.slice(0, 7).map((c) => ({ ...c }));
    run.combat.discard = run.deck.slice(7, 11).map((c) => ({ ...c }));
    run.log = ['Glass Crab is Exposed — hit it now.', 'You play Brine Dart+.', 'Eel Cantor drags at your limbs.'];
  } else if (shot === 'map') {
    seasoned(run);
    run.hp = 64; run.floor = 3;
    for (let f = 0; f < 3; f++) run.map[f][1].done = true;
    run.nodeId = run.map[2][1].id;
    run.screen = 'map';
  } else if (shot === 'reward') {
    seasoned(run);
    run.hp = 47; run.floor = 5;
    run.reward = { gold: 67, cards: ['bite', 'stillwater', 'rain'], relic: 'anchorCharm', potion: 'venom' };
    run.screen = 'reward';
  } else if (shot === 'boss') {
    seasoned(run);
    run.relics.push('anchorCharm');
    run.floor = 9; run.hp = 41;
    startCombat(run, 'boss');
    run.combat.enemies = [foe('drownedBell', 121, { brine: 6, exposed: 2, moveIdx: 2 })];
    run.combat.hand = [makeCard('burst'), makeCard('finaltoll'), makeCard('orders'),
      makeCard('ripple'), makeCard('knots', true)];
    run.combat.energy = 3; run.combat.playerBlock = 11; run.combat.turn = 6;
    run.combat.powers = { coral: 3, thorns: 3 };
    run.combat.might = 2;
    run.log = ['The Drowned Bell tolls below.', 'Brine eats at the bronze.', 'You play Captain\'s Orders.'];
  } else if (shot === 'title') {
    run.screen = 'title';
  }
  run.fxQueue = [];
}
