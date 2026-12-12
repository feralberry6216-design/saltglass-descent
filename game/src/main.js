// main.js — input, screen flow, floating combat numbers and sound cues.
import { newRun, enterNode, playCard, endTurn, usePotion, reachable } from './engine.js';
import { CARDS, RELICS, POTIONS, cardDef, makeCard } from './cards.js';
import { renderRoot } from './render.js';
import { sfx, setMuted, isMuted, startDrone } from './audio.js';
import { applyShot } from './shots.js';

const root = document.getElementById('app');
const params = new URLSearchParams(location.search);
const seed = Number(params.get('seed')) || Math.floor(Math.random() * 900000 + 100000);
let run = newRun(seed);
const ui = {
  selected: null, message: '', deckOpen: false, muted: false,
  claimedRelic: false, claimedPotion: false, removeMode: false,
  upgradeMode: false, restDone: '',
};

function resetUi() {
  ui.selected = null; ui.message = ''; ui.deckOpen = false;
  ui.claimedRelic = false; ui.claimedPotion = false;
  ui.removeMode = false; ui.upgradeMode = false; ui.restDone = '';
}

function draw() {
  root.innerHTML = renderRoot(run, ui);
  spawnFloaters();
}

function spawnFloaters() {
  const queue = run.fxQueue.splice(0);
  queue.forEach((item, i) => {
    const anchor = item.target === 'player'
      ? document.querySelector('.player-panel')
      : [...document.querySelectorAll('.enemy')].find((el) =>
          el.querySelector('.enemy-name')?.textContent.startsWith(item.target));
    if (item.kind === 'dmg' || item.kind === 'kill') sfx.hit();
    else if (item.kind === 'hurt') sfx.hurt();
    else if (item.kind === 'block') sfx.block();
    else if (item.kind === 'heal') sfx.heal();
    else if (item.kind === 'brine') sfx.brine();
    else if (item.kind === 'buff' || item.kind === 'energy') sfx.buff();
    else if (item.kind === 'debuff') sfx.debuff();
    if (!anchor) return;
    const el = document.createElement('div');
    el.className = `floater fx-${item.kind}`;
    el.textContent = item.text;
    el.style.animationDelay = `${i * 90}ms`;
    el.style.left = `${38 + Math.random() * 24}%`;
    anchor.appendChild(el);
    setTimeout(() => el.remove(), 1500 + i * 90);
  });
}

function say(message) {
  ui.message = message;
  draw();
  setTimeout(() => { if (ui.message === message) { ui.message = ''; draw(); } }, 2200);
}

function tryPlay(handIdx, targetIdx = -1) {
  const inst = run.combat.hand[handIdx];
  if (!inst) return;
  const def = cardDef(inst);
  const alive = run.combat.enemies.map((e, i) => (e.dead ? -1 : i)).filter((i) => i >= 0);
  if (def.target === 'enemy' && targetIdx < 0) {
    if (alive.length === 1) targetIdx = alive[0];
    else { ui.selected = ui.selected === handIdx ? null : handIdx; draw(); return; }
  }
  const result = playCard(run, handIdx, targetIdx);
  ui.selected = null;
  if (!result.ok) { say(result.msg); return; }
  sfx.play();
  if (run.screen === 'victory') sfx.victory();
  else if (run.screen === 'reward') sfx.coin();
  draw();
}

function toMap() {
  resetUi();
  run.screen = 'map';
  draw();
}

const actions = {
  start() { startDrone(); sfx.bell(); run.screen = 'map'; draw(); },
  again() { run = newRun(Math.floor(Math.random() * 900000 + 100000)); resetUi(); run.screen = 'map'; draw(); },
  title() { run = newRun(seed); resetUi(); draw(); },
  mute() { ui.muted = !ui.muted; setMuted(ui.muted); draw(); },
  deck() { ui.deckOpen = true; draw(); },
  'close-deck'() { ui.deckOpen = false; draw(); },
  node(el) {
    const id = el.dataset.i;
    if (!reachable(run).includes(id)) return;
    resetUi();
    enterNode(run, id);
    if (run.screen === 'combat' && run.combat.kind === 'boss') sfx.bell();
    draw();
  },
  card(el) { if (run.screen === 'combat') tryPlay(Number(el.dataset.i)); },
  enemy(el) {
    if (ui.selected !== null) tryPlay(ui.selected, Number(el.dataset.i));
  },
  endturn() {
    if (run.screen !== 'combat') return;
    ui.selected = null;
    endTurn(run);
    if (run.screen === 'defeat') sfx.defeat();
    else if (run.screen === 'reward') sfx.coin();
    else sfx.turn();
    draw();
  },
  potion(el) {
    if (run.screen !== 'combat') { say('Potions are for combat.'); return; }
    if (usePotion(run, Number(el.dataset.i)).ok) draw();
  },
  'claim-relic'() {
    if (run.reward.relic) { run.relics.push(run.reward.relic); ui.claimedRelic = true; sfx.coin(); draw(); }
  },
  'claim-potion'() {
    if (run.reward.potion && run.potions.length < 3) { run.potions.push(run.reward.potion); ui.claimedPotion = true; draw(); }
  },
  'reward-card'(el) {
    const id = run.reward.cards[Number(el.dataset.i)];
    if (id) { run.deck.push(makeCard(id)); sfx.coin(); }
    toMap();
  },
  'skip-card'() { toMap(); },
  continue() { toMap(); },
  'buy-card'(el) {
    const item = run.shop.cards[Number(el.dataset.i)];
    if (!item || item.sold || run.gold < item.price) return;
    run.gold -= item.price; item.sold = true;
    run.deck.push(makeCard(item.id)); sfx.coin(); draw();
  },
  'buy-relic'() {
    const item = run.shop.relic;
    if (!item || item.sold || run.gold < item.price) return;
    run.gold -= item.price; item.sold = true;
    run.relics.push(item.id); sfx.coin(); draw();
  },
  'buy-potion'() {
    const item = run.shop.potion;
    if (!item || item.sold || run.gold < item.price || run.potions.length >= 3) return;
    run.gold -= item.price; item.sold = true;
    run.potions.push(item.id); sfx.coin(); draw();
  },
  'remove-mode'() { ui.removeMode = !ui.removeMode; draw(); },
  'remove-card'(el) {
    const idx = Number(el.dataset.i);
    if (run.shop.removed || run.gold < run.shop.removePrice || !run.deck[idx]) return;
    run.gold -= run.shop.removePrice;
    run.deck.splice(idx, 1);
    run.shop.removed = true; ui.removeMode = false; sfx.coin(); draw();
  },
  'rest-heal'() {
    const amount = Math.floor(run.maxHp * 0.3);
    run.hp = Math.min(run.maxHp, run.hp + amount);
    ui.restDone = `You rest by the brazier and heal ${amount} HP.`;
    sfx.heal(); draw();
  },
  'upgrade-mode'() { ui.upgradeMode = !ui.upgradeMode; draw(); },
  'upgrade-card'(el) {
    const inst = run.deck[Number(el.dataset.i)];
    if (!inst || inst.up) return;
    inst.up = true;
    ui.upgradeMode = false;
    ui.restDone = `${CARDS[inst.id].name} is upgraded to ${CARDS[inst.id].name}+.`;
    sfx.buff(); draw();
  },
  'event-choice'(el) {
    const choice = run.event.def.choices[Number(el.dataset.i)];
    if (!choice || run.event.result) return;
    run.event.result = choice.apply(run);
    draw();
  },
};

root.addEventListener('click', (event) => {
  const el = event.target.closest('[data-action]');
  if (!el || el.disabled) return;
  const fn = actions[el.dataset.action];
  if (fn) { event.stopPropagation(); fn(el, event); }
});

document.addEventListener('keydown', (event) => {
  if (event.key === 'm' || event.key === 'M') { actions.mute(); return; }
  if (event.key === 'Escape') { ui.selected = null; ui.deckOpen = false; draw(); return; }
  if (run.screen === 'title' && (event.key === 'Enter' || event.key === ' ')) { actions.start(); return; }
  if (run.screen !== 'combat') return;
  if (event.key === 'Enter') { actions.endturn(); return; }
  const n = Number(event.key);
  if (n >= 1 && n <= 9 && run.combat.hand[n - 1]) tryPlay(n - 1);
});

// Screenshot presets (?shot=cover|map|reward|boss) pose real game states.
const shot = params.get('shot');
if (shot) applyShot(run, shot, resetUi);
draw();
