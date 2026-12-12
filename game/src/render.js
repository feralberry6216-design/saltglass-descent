// render.js — every screen as HTML the main module binds clicks to.
// Screenshots are real renders of exactly this markup.
import { CARDS, RELICS, POTIONS, cardDef } from './cards.js';
import { ENEMIES, intentLabel, intentCaption } from './enemies.js';
import { cardCost, reachable, FLOORS } from './engine.js';
import { creatureSVG, iconSVG } from './art.js';

export function esc(s) {
  return String(s).replace(/[&<>"]/g, (ch) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[ch]));
}

export function cardHTML(inst, run, opts = {}) {
  const def = cardDef(inst);
  const cost = run && run.combat ? cardCost(run, inst) : def.cost;
  const afford = !run || !run.combat || cost <= run.combat.energy;
  const cls = ['card', `rarity-${def.rarity}`, `type-${def.type.toLowerCase()}`,
    opts.selected ? 'selected' : '', afford ? '' : 'unaffordable', opts.small ? 'small' : ''].join(' ');
  const key = opts.key ? `<span class="card-key">${opts.key}</span>` : '';
  return `<button class="${cls}" data-action="${opts.action || 'card'}" data-i="${opts.i ?? ''}" ${opts.disabled ? 'disabled' : ''}
      title="${esc(def.name)} — ${esc(def.text)}">
    <span class="cost-orb">${cost}</span>${key}
    <span class="card-name">${esc(def.name)}</span>
    <span class="card-art">${iconSVG(def.icon, 'card-icon')}</span>
    <span class="card-type">${def.type}${def.exhaust ? ' · Exhaust' : ''}</span>
    <span class="card-text">${esc(def.text)}</span>
  </button>`;
}

function topBar(run, ui) {
  const relics = run.relics.map((id) =>
    `<span class="relic-chip" title="${esc(RELICS[id].name)} — ${esc(RELICS[id].text)}">${iconSVG(RELICS[id].icon, 'chip-icon')}${esc(RELICS[id].name)}</span>`).join('');
  const potions = run.potions.map((id, i) =>
    `<button class="potion-chip" data-action="potion" data-i="${i}" title="${esc(POTIONS[id].name)} — ${esc(POTIONS[id].text)} (click in combat to use)">${iconSVG(POTIONS[id].icon, 'chip-icon')}${esc(POTIONS[id].name)}</button>`).join('');
  return `<header class="topbar">
    <div class="brand">${iconSVG('bell', 'brand-icon')}<span>Saltglass Descent</span></div>
    <div class="stat hp-stat" title="Health">♥ ${run.hp}<span class="dim">/${run.maxHp}</span>
      <span class="hp-bar"><span style="width:${Math.max(0, run.hp / run.maxHp * 100)}%"></span></span></div>
    <div class="stat" title="Gold">◉ ${run.gold}</div>
    <div class="stat" title="Floor">Floor ${Math.max(1, run.floor)}<span class="dim">/${FLOORS}</span></div>
    <button class="stat deck-btn" data-action="deck" title="View your deck">${iconSVG('deck', 'chip-icon')} Deck ${run.deck.length}</button>
    <div class="topbar-spacer"></div>
    <div class="chips">${relics}${potions}</div>
    <button class="stat mute-btn" data-action="mute" title="Toggle sound (M)">${ui.muted ? '♪ off' : '♪ on'}</button>
  </header>`;
}

function titleScreen(run) {
  return `<section class="title-screen">
    <div class="title-bell">${creatureSVG('bellboss')}</div>
    <h1>Saltglass Descent</h1>
    <p class="tagline">Nine flooded floors. One drowned bell. Your deck is the only dry thing left.</p>
    <p class="story">You are the tide-cartographer of the Saltglass tower. The sea took the lower
      floors and the great Bell with them, and now it tolls under water, calling the tide higher
      every night. Descend room by room, build a deck from what the water gives up, read every
      enemy's intent, and silence the Bell before the tower drowns.</p>
    <div class="howto">
      <div>${iconSVG('map', 'how-icon')}<b>Choose your descent</b><span>Branching rooms: battles, elites, shops, rests, events, treasure — the Bell waits on floor 9.</span></div>
      <div>${iconSVG('deck', 'how-icon')}<b>Build the deck</b><span>30 cards, every one upgradeable. Brine melts armour, Exposed doubles down, Powers change the rules.</span></div>
      <div>${iconSVG('eye', 'how-icon')}<b>Read the intent</b><span>Every enemy shows its next move. Block the big hit, race the buff, punish the defend.</span></div>
    </div>
    <button class="big-btn" data-action="start">Begin the descent</button>
    <p class="controls-line">Mouse or keys <b>1–9</b> play cards · <b>Enter</b> ends the turn · <b>Esc</b> cancels · <b>M</b> mutes · seed ${run.seed}</p>
  </section>`;
}

const NODE_META = {
  battle: { icon: 'sword', label: 'Battle' }, elite: { icon: 'skull', label: 'Elite' },
  shop: { icon: 'shop', label: 'Shop' }, rest: { icon: 'rest', label: 'Rest' },
  event: { icon: 'event', label: 'Event' }, treasure: { icon: 'treasure', label: 'Treasure' },
  boss: { icon: 'bell', label: 'The Drowned Bell' },
};

function mapScreen(run) {
  const canGo = new Set(reachable(run));
  const H = 600;
  const pos = (node) => {
    const row = run.map[node.floor - 1];
    return { x: (node.col + 0.5) / row.length * 100, y: (node.floor - 0.5) / FLOORS * H };
  };
  let lines = '';
  for (const row of run.map) for (const node of row) {
    const a = pos(node);
    for (const linkId of node.links) {
      const target = run.map.flat().find((n) => n.id === linkId);
      const b = pos(target);
      const live = canGo.has(linkId) && run.nodeId === node.id;
      lines += `<line x1="${a.x}%" y1="${a.y}" x2="${b.x}%" y2="${b.y}" class="map-line ${live ? 'live' : ''} ${node.done ? 'walked' : ''}"/>`;
    }
  }
  let nodes = '';
  for (const row of run.map) for (const node of row) {
    const p = pos(node);
    const meta = NODE_META[node.type];
    const state = node.done ? 'done' : canGo.has(node.id) ? 'open' : 'locked';
    nodes += `<button class="map-node ${node.type} ${state}" style="left:${p.x}%;top:${p.y}px"
      data-action="node" data-i="${node.id}" ${state === 'open' ? '' : 'disabled'}
      title="Floor ${node.floor} — ${meta.label}${state === 'open' ? ' (click to enter)' : ''}">
      ${iconSVG(meta.icon, 'node-icon')}<span>${meta.label}</span></button>`;
  }
  const floorLabels = run.map.map((row, i) =>
    `<span class="floor-label" style="top:${(i + 0.5) / FLOORS * H}px">F${i + 1}</span>`).join('');
  return `<section class="map-screen">
    <h2>The flooded tower</h2>
    <p class="screen-sub">${run.nodeId ? 'Choose the next room down. Elites drop relics; rests heal or upgrade.' : 'Pick a door on floor 1. Every path ends at the Bell.'}</p>
    <div class="map-board" style="height:${H}px">
      <svg class="map-lines" width="100%" height="${H}">${lines}</svg>${floorLabels}${nodes}
    </div>
  </section>`;
}

function statusChips(e) {
  const chips = [];
  if (e.block > 0) chips.push(`<span class="chip block-chip">🛡 ${e.block}</span>`);
  if (e.brine > 0) chips.push(`<span class="chip brine-chip" title="Brine: takes this much damage at the start of its turn, then fades by 1">Brine ${e.brine}</span>`);
  if (e.exposed > 0) chips.push(`<span class="chip exposed-chip" title="Exposed: takes 50% more damage">Exposed ${e.exposed}</span>`);
  if (e.weak > 0) chips.push(`<span class="chip weak-chip" title="Weak: deals 25% less damage">Weak ${e.weak}</span>`);
  if (e.might > 0) chips.push(`<span class="chip might-chip" title="Might: +damage on every attack">Might +${e.might}</span>`);
  return chips.join('');
}

function enemyHTML(run, enemy, i, ui) {
  const def = ENEMIES[enemy.id];
  const move = def.moves[enemy.moveIdx % def.moves.length];
  const targeting = ui.selected !== null && !enemy.dead;
  return `<div class="enemy ${enemy.dead ? 'dead' : ''} ${enemy.boss ? 'boss' : ''} ${enemy.elite ? 'elite' : ''} ${targeting ? 'targetable' : ''}"
      data-action="enemy" data-i="${i}" title="${esc(intentCaption(move))}">
    <div class="intent" title="${esc(intentCaption(move))}">${enemy.dead ? '—' : esc(intentLabel(move, enemy))}</div>
    <div class="enemy-art">${creatureSVG(enemy.art)}</div>
    <div class="enemy-name">${esc(enemy.name)}${enemy.elite ? ' ★' : ''}</div>
    <div class="enemy-hpbar"><span style="width:${Math.max(0, enemy.hp / enemy.maxHp * 100)}%"></span>
      <b>${enemy.hp} / ${enemy.maxHp}</b></div>
    <div class="chips-row">${statusChips(enemy)}</div>
  </div>`;
}

function combatScreen(run, ui) {
  const c = run.combat;
  const powers = Object.entries(c.powers).map(([id, n]) =>
    `<span class="chip power-chip">${id === 'coral' ? `Coral Armour ${n}` : id === 'thorns' ? `Thorn Kelp ${n}` : id === 'regen' ? `Glass Heart ${n}` : 'Stillwater Heart'}</span>`).join('');
  const playerChips = [
    c.playerBlock > 0 ? `<span class="chip block-chip">🛡 ${c.playerBlock} Block</span>` : '',
    c.might > 0 ? `<span class="chip might-chip">Might +${c.might}</span>` : '',
    c.weak > 0 ? `<span class="chip weak-chip">Weak ${c.weak}</span>` : '',
    c.frail > 0 ? `<span class="chip weak-chip">Frail ${c.frail}</span>` : '',
    powers,
  ].join('');
  const hand = c.hand.map((inst, i) =>
    cardHTML(inst, run, { i, key: i + 1, selected: ui.selected === i })).join('');
  const mapStrip = run.map.map((row, i) =>
    `<span class="strip-floor ${run.floor === i + 1 ? 'here' : run.floor > i + 1 ? 'past' : ''}" title="Floor ${i + 1}">${i + 1}</span>`).join('');
  return `<section class="combat-screen">
    <div class="combat-main">
      <aside class="player-panel">
        <div class="keeper-art">${iconSVG('lantern', 'keeper-icon')}</div>
        <div class="keeper-name">The Tide-Cartographer</div>
        <div class="keeper-hp">♥ ${run.hp} / ${run.maxHp}</div>
        <div class="chips-row">${playerChips || '<span class="dim">No Block — brace yourself.</span>'}</div>
        <div class="map-strip" title="Descent progress">${mapStrip}</div>
        <div class="turn-line">Turn ${c.turn} · Floor ${run.floor} ${c.kind === 'boss' ? '· THE BELL' : c.kind === 'elite' ? '· ELITE' : ''}</div>
      </aside>
      <div class="enemy-row">${c.enemies.map((e, i) => enemyHTML(run, e, i, ui)).join('')}</div>
      <aside class="log-panel">
        <h3>Battle log</h3>
        ${run.log.map((line) => `<p>${esc(line)}</p>`).join('')}
        <div class="legend">Intents are honest: ⚔ attack · 🛡 defend · ▲ buff · ▼ debuff.<br>
        Brine burns at the start of an enemy turn. Exposed = +50% damage taken.</div>
      </aside>
    </div>
    <div class="hand-row">
      <div class="pile" title="Draw pile">${iconSVG('deck', 'pile-icon')}<b>${c.drawPile.length}</b><span>Draw</span></div>
      <div class="energy-orb" title="Energy: refreshes each turn">${c.energy}<span>/${c.maxEnergy}</span></div>
      <div class="hand">${hand || '<p class="dim hand-empty">Hand empty — end the turn.</p>'}</div>
      <div class="pile" title="Discard pile">${iconSVG('deck', 'pile-icon')}<b>${c.discard.length}</b><span>Discard</span></div>
      <button class="end-turn" data-action="endturn">End Turn<br><span>Enter</span></button>
    </div>
    ${ui.message ? `<div class="toast">${esc(ui.message)}</div>` : ''}
    ${ui.selected !== null ? '<div class="toast target-toast">Choose a target — Esc to cancel</div>' : ''}
  </section>`;
}

function rewardScreen(run, ui) {
  const r = run.reward;
  const cards = r.cards.map((id, i) =>
    cardHTML({ id, up: false }, null, { i, action: 'reward-card' })).join('');
  return `<section class="panel-screen">
    <h2>${r.treasure ? 'A drowned strongbox' : 'The room falls quiet'}</h2>
    <p class="screen-sub">You gain <b class="gold">◉ ${r.gold} gold</b>${r.relic && !ui.claimedRelic ? ` and find a relic` : ''}${r.potion && !ui.claimedPotion ? ` and a potion` : ''}.</p>
    <div class="claim-row">
      ${r.relic && !ui.claimedRelic ? `<button class="claim-btn" data-action="claim-relic">${iconSVG(RELICS[r.relic].icon, 'chip-icon')} Take ${esc(RELICS[r.relic].name)}<span>${esc(RELICS[r.relic].text)}</span></button>` : ''}
      ${r.potion && !ui.claimedPotion ? `<button class="claim-btn" data-action="claim-potion">${iconSVG(POTIONS[r.potion].icon, 'chip-icon')} Take ${esc(POTIONS[r.potion].name)}<span>${esc(POTIONS[r.potion].text)}</span></button>` : ''}
    </div>
    ${r.cards.length ? `<h3>Add a card to your deck</h3><div class="choice-row">${cards}</div>
      <button class="ghost-btn" data-action="skip-card">Skip — keep the deck lean</button>`
      : '<button class="big-btn" data-action="continue">Continue down</button>'}
  </section>`;
}

function shopScreen(run, ui) {
  const s = run.shop;
  const cards = s.cards.map((item, i) => item.sold
    ? '<div class="sold-slot">Sold</div>'
    : `<div class="shop-item">${cardHTML({ id: item.id, up: false }, null, { i, action: 'buy-card', small: true })}
       <button class="price-btn" data-action="buy-card" data-i="${i}" ${run.gold < item.price ? 'disabled' : ''}>◉ ${item.price}</button></div>`).join('');
  const deckList = ui.removeMode ? `<h3>Choose a card to remove (◉ ${s.removePrice})</h3>
    <div class="deck-grid">${run.deck.map((inst, i) =>
      cardHTML(inst, null, { i, action: 'remove-card', small: true })).join('')}</div>` : '';
  return `<section class="panel-screen shop-screen">
    <h2>The ferryman's stall</h2>
    <p class="screen-sub">“Coin for the crossing, cartographer. Everything here was someone's, once.” You hold <b class="gold">◉ ${run.gold}</b>.</p>
    <div class="choice-row">${cards}</div>
    <div class="claim-row">
      ${s.relic && !s.relic.sold ? `<button class="claim-btn" data-action="buy-relic" ${run.gold < s.relic.price ? 'disabled' : ''}>${iconSVG(RELICS[s.relic.id].icon, 'chip-icon')} ${esc(RELICS[s.relic.id].name)} — ◉ ${s.relic.price}<span>${esc(RELICS[s.relic.id].text)}</span></button>` : ''}
      ${s.potion && !s.potion.sold ? `<button class="claim-btn" data-action="buy-potion" ${run.gold < s.potion.price || run.potions.length >= 3 ? 'disabled' : ''}>${iconSVG(POTIONS[s.potion.id].icon, 'chip-icon')} ${esc(POTIONS[s.potion.id].name)} — ◉ ${s.potion.price}<span>${esc(POTIONS[s.potion.id].text)}</span></button>` : ''}
      ${!s.removed ? `<button class="claim-btn" data-action="remove-mode" ${run.gold < s.removePrice ? 'disabled' : ''}>${iconSVG('deck', 'chip-icon')} Remove a card — ◉ ${s.removePrice}<span>Thin the deck so the good cards come sooner.</span></button>` : ''}
    </div>
    ${deckList}
    <button class="big-btn" data-action="continue">Leave the stall</button>
  </section>`;
}

function restScreen(run, ui) {
  const healAmt = Math.floor(run.maxHp * 0.3);
  const upgradeList = ui.upgradeMode ? `<h3>Choose a card to upgrade</h3>
    <div class="deck-grid">${run.deck.map((inst, i) => inst.up
      ? cardHTML(inst, null, { i, small: true, disabled: true })
      : cardHTML(inst, null, { i, action: 'upgrade-card', small: true })).join('')}</div>` : '';
  return `<section class="panel-screen">
    <h2>A dry landing</h2>
    <p class="screen-sub">Salt crust, a brazier, and a moment where the water is only ankle-deep. ♥ ${run.hp}/${run.maxHp}</p>
    ${ui.restDone ? `<p class="result-line">${esc(ui.restDone)}</p><button class="big-btn" data-action="continue">Continue down</button>`
      : `<div class="claim-row">
          <button class="claim-btn" data-action="rest-heal">${iconSVG('rest', 'chip-icon')} Rest<span>Heal ${healAmt} HP (30% of max).</span></button>
          <button class="claim-btn" data-action="upgrade-mode">${iconSVG('gem', 'chip-icon')} Sharpen<span>Upgrade a card in your deck, permanently.</span></button>
        </div>${upgradeList}`}
  </section>`;
}

function eventScreen(run) {
  const ev = run.event;
  return `<section class="panel-screen event-screen">
    <div class="event-art">${creatureSVG(ev.def.art)}</div>
    <h2>${esc(ev.def.title)}</h2>
    <p class="story">${esc(ev.def.text)}</p>
    ${ev.result ? `<p class="result-line">${esc(ev.result)}</p><button class="big-btn" data-action="continue">Continue down</button>`
      : `<div class="event-choices">${ev.def.choices.map((choice, i) =>
          `<button class="event-choice" data-action="event-choice" data-i="${i}">${esc(choice.label)}</button>`).join('')}</div>`}
  </section>`;
}

function endScreen(run, won) {
  const s = run.stats;
  return `<section class="panel-screen end-screen ${won ? 'won' : 'lost'}">
    <div class="title-bell">${creatureSVG(won ? 'shrine' : 'bellboss')}</div>
    <h1>${won ? 'The tide goes out' : 'The Bell keeps tolling'}</h1>
    <p class="story">${won
      ? 'The last toll cracks the salt glass, and the sea — politely, all at once — gives the tower back. Somewhere below, a dry floor. You start a new chart.'
      : `The water closes over floor ${run.floor}. Your chart drifts up without you, still mostly accurate.`}</p>
    <div class="stats-grid">
      <div><b>${run.floor}</b><span>floor reached</span></div>
      <div><b>${s.kills}</b><span>enemies dissolved</span></div>
      <div><b>${s.cardsPlayed}</b><span>cards played</span></div>
      <div><b>${s.turns}</b><span>turns taken</span></div>
      <div><b>${run.deck.length}</b><span>cards in deck</span></div>
      <div><b>◉ ${s.goldEarned}</b><span>gold earned</span></div>
    </div>
    <button class="big-btn" data-action="again">Descend again</button>
    <button class="ghost-btn" data-action="title">Back to title</button>
  </section>`;
}

function deckOverlay(run) {
  const sorted = [...run.deck].sort((a, b) => CARDS[a.id].name.localeCompare(CARDS[b.id].name));
  return `<div class="overlay" data-action="close-deck">
    <div class="overlay-box">
      <h2>Your deck (${run.deck.length} cards)</h2>
      <div class="deck-grid">${sorted.map((inst) => cardHTML(inst, null, { small: true, disabled: true })).join('')}</div>
      <button class="big-btn" data-action="close-deck">Close</button>
    </div>
  </div>`;
}

export function renderRoot(run, ui) {
  let body = '';
  if (run.screen === 'title') body = titleScreen(run);
  else if (run.screen === 'map') body = mapScreen(run);
  else if (run.screen === 'combat') body = combatScreen(run, ui);
  else if (run.screen === 'reward') body = rewardScreen(run, ui);
  else if (run.screen === 'shop') body = shopScreen(run, ui);
  else if (run.screen === 'rest') body = restScreen(run, ui);
  else if (run.screen === 'event') body = eventScreen(run);
  else if (run.screen === 'victory') body = endScreen(run, true);
  else if (run.screen === 'defeat') body = endScreen(run, false);
  const bar = run.screen === 'title' ? '' : topBar(run, ui);
  return `${bar}<main class="stage">${body}</main>${ui.deckOpen ? deckOverlay(run) : ''}`;
}
