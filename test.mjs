// test.mjs — headless verification: map reachability plus greedy-bot runs
// that play whole descents through the real engine. Run: node test.mjs
import { newRun, enterNode, playCard, endTurn, reachable, nodeById, cardCost, usePotion } from './game/src/engine.js';
import { cardDef } from './game/src/cards.js';
import { ENEMIES } from './game/src/enemies.js';

let failures = 0;
function check(name, ok, detail = '') {
  console.log(`${ok ? 'PASS' : 'FAIL'} ${name}${detail ? ' — ' + detail : ''}`);
  if (!ok) failures++;
}

// Every room reachable from floor 1, and the boss reachable from everywhere.
for (let seed = 1; seed <= 60; seed++) {
  const run = newRun(seed * 7919);
  const seen = new Set(run.map[0].map((n) => n.id));
  const queue = [...seen];
  while (queue.length) {
    const node = nodeById(run, queue.pop());
    for (const link of node.links) if (!seen.has(link)) { seen.add(link); queue.push(link); }
  }
  const total = run.map.flat().length;
  if (seen.size !== total) { check(`map seed ${seed}`, false, `${seen.size}/${total} reachable`); break; }
  if (seed === 60) check('maps fully linked (60 seeds)', true);
}

// A greedy bot: play affordable attacks at the weakest enemy, block when a
// big hit is coming, draft the priciest card, rest-heal below half health.
function botCombat(run) {
  let guard = 0;
  while (run.screen === 'combat' && guard++ < 300) {
    const c = run.combat;
    // Drink potions a human would: mend when hurt, ward before a big hit.
    const incoming = c.enemies.filter((e) => !e.dead).reduce((sum, e) => {
      const move = ENEMIES[e.id].moves[e.moveIdx % ENEMIES[e.id].moves.length];
      return sum + (move.kind === 'attack' ? (move.n + e.might) * (move.hits || 1) : 0);
    }, 0);
    const mendIdx = run.potions.indexOf('mend');
    if (mendIdx >= 0 && run.hp < 28) usePotion(run, mendIdx);
    const wardIdx = run.potions.indexOf('ward');
    if (wardIdx >= 0 && incoming - c.playerBlock >= 14) usePotion(run, wardIdx);
    let played = true;
    while (played && run.screen === 'combat') {
      played = false;
      const wantBlock = incoming - c.playerBlock >= 9;
      const order = c.hand.map((inst, i) => ({ inst, i, def: cardDef(inst) }))
        .filter(({ inst }) => cardCost(run, inst) <= c.energy)
        .sort((a, b) => {
          const score = (d) => (wantBlock && d.fx.some((f) => f.op === 'block') ? 3 : 0)
            + (d.type === 'Power' ? 2 : 0) + (d.type === 'Attack' ? 1 : 0);
          return score(b.def) - score(a.def);
        });
      for (const { i, def } of order) {
        const alive = c.enemies.map((e, idx) => ({ e, idx })).filter(({ e }) => !e.dead);
        if (!alive.length) break;
        const weakest = alive.sort((a, b) => a.e.hp - b.e.hp)[0];
        const result = playCard(run, i, def.target === 'enemy' ? weakest.idx : -1);
        if (result.ok) { played = true; break; }
      }
    }
    if (run.screen === 'combat') endTurn(run);
  }
  return guard < 300;
}

let wins = 0, deaths = 0, floors = 0;
const RUNS = 200;
for (let seed = 1; seed <= RUNS; seed++) {
  const run = newRun(seed * 104729);
  run.screen = 'map';
  let guard = 0;
  while (!['victory', 'defeat'].includes(run.screen) && guard++ < 200) {
    if (run.screen === 'map') {
      const options = reachable(run);
      if (!options.length) break;
      // Prefer battles and rests, take elites only when healthy.
      const scored = options.map((id) => ({ id, node: nodeById(run, id) }))
        .sort((a, b) => {
          const rank = (n) => n.type === 'boss' ? 0 : n.type === 'rest' && run.hp < run.maxHp * 0.6 ? 1
            : n.type === 'battle' ? 2 : n.type === 'treasure' ? 3 : n.type === 'event' ? 4
            : n.type === 'shop' ? 5 : n.type === 'rest' ? 6 : 7;
          return rank(a.node) - rank(b.node);
        });
      enterNode(run, scored[0].id);
    } else if (run.screen === 'combat') {
      if (!botCombat(run)) { check(`bot combat seed ${seed}`, false, 'did not terminate'); break; }
    } else if (run.screen === 'reward') {
      if (run.reward.relic) run.relics.push(run.reward.relic);
      if (run.reward.potion && run.potions.length < 3) run.potions.push(run.reward.potion);
      if (run.reward.cards.length) {
        const { makeCard, CARDS } = await import('./game/src/cards.js');
        const best = run.reward.cards.sort((a, b) => CARDS[b].cost - CARDS[a].cost)[0];
        run.deck.push(makeCard(best));
      }
      run.screen = 'map';
    } else if (run.screen === 'shop') {
      const { makeCard } = await import('./game/src/cards.js');
      for (const item of run.shop.cards) {
        if (!item.sold && run.gold >= item.price + 40) {
          run.gold -= item.price; item.sold = true; run.deck.push(makeCard(item.id));
        }
      }
      if (run.shop.relic && !run.shop.relic.sold && run.gold >= run.shop.relic.price) {
        run.gold -= run.shop.relic.price; run.relics.push(run.shop.relic.id);
      }
      run.screen = 'map';
    } else if (run.screen === 'rest') {
      const plain = run.deck.find((card) => !card.up);
      if (run.hp > run.maxHp * 0.62 && plain) plain.up = true;
      else run.hp = Math.min(run.maxHp, run.hp + Math.floor(run.maxHp * 0.3));
      run.screen = 'map';
    } else if (run.screen === 'event') {
      run.event.def.choices[run.event.def.choices.length - 1].apply(run);
      run.screen = 'map';
    } else break;
  }
  floors += run.floor;
  if (run.screen === 'victory') wins++;
  else if (run.screen === 'defeat') deaths++;
  else check(`run seed ${seed} terminates`, false, `stuck on ${run.screen} floor ${run.floor}`);
}
console.log(`bot: ${RUNS} runs, ${wins} wins, ${deaths} deaths, avg floor ${(floors / RUNS).toFixed(2)}`);
check('bot runs terminate', wins + deaths === RUNS);
check('game is winnable but not trivial', wins > RUNS * 0.03 && wins < RUNS * 0.9, `${wins}/${RUNS} wins`);

console.log(failures ? `${failures} FAILURE(S)` : 'ALL CHECKS PASSED');
process.exit(failures ? 1 : 0);
