// art.js — original inline-SVG creatures and card icons. No image files,
// no network: every shape below is drawn by the game's own code.
const PALETTES = {
  wraith: ['#7fd4c1', '#1d5c52'], knight: ['#d8c9a3', '#6b5a35'], eel: ['#9be15d', '#2f6b2f'],
  scribe: ['#c9b8e8', '#4a3a75'], crab: ['#bfe9ff', '#3a7ca5'], jelly: ['#ffb7d5', '#8a3a68'],
  revenant: ['#8fd0ff', '#274b73'], golem: ['#e8d28a', '#7a5c1e'], harpy: ['#ffd28a', '#8a5a1e'],
  angler: ['#6b7fd4', '#232a52'], leviathan: ['#5dd4b8', '#14524a'], widow: ['#e8e8f2', '#3a3a52'],
  bellboss: ['#f2d98a', '#6b4d12'], shrine: ['#bfe9ff', '#3a7ca5'], crate: ['#d8a35d', '#6b4423'],
};

function eyes(x1, x2, y, r = 4) {
  return `<circle cx="${x1}" cy="${y}" r="${r}" fill="#0b1c26"/><circle cx="${x2}" cy="${y}" r="${r}" fill="#0b1c26"/>` +
    `<circle cx="${x1 + 1.5}" cy="${y - 1.5}" r="${r / 2.4}" fill="#fff"/><circle cx="${x2 + 1.5}" cy="${y - 1.5}" r="${r / 2.4}" fill="#fff"/>`;
}

export function creatureSVG(kind) {
  const [light, dark] = PALETTES[kind] || PALETTES.wraith;
  const body = {
    wraith: `<path d="M50 8 Q86 30 80 78 L68 66 L58 82 L48 66 L38 82 L28 66 L20 78 Q14 30 50 8Z" fill="${light}" opacity=".92"/>
      <path d="M30 40 Q50 28 70 40" stroke="${dark}" stroke-width="5" fill="none" stroke-linecap="round"/>${eyes(38, 62, 36, 5)}
      <ellipse cx="50" cy="54" rx="7" ry="10" fill="${dark}"/>`,
    knight: `<path d="M28 88 L32 34 Q50 14 68 34 L72 88Z" fill="${light}"/>
      <path d="M32 34 L68 34 L64 52 L36 52Z" fill="${dark}"/><rect x="44" y="40" width="12" height="5" rx="2" fill="#0b1c26"/>
      <circle cx="34" cy="62" r="7" fill="${dark}"/><circle cx="58" cy="72" r="9" fill="${dark}"/><circle cx="66" cy="56" r="5" fill="${dark}"/>
      <path d="M72 50 L92 22 L96 26 L80 58Z" fill="#cfd8dc"/>`,
    eel: `<path d="M14 66 Q34 30 54 58 Q72 84 90 44" stroke="${light}" stroke-width="15" fill="none" stroke-linecap="round"/>
      <path d="M14 66 Q34 30 54 58 Q72 84 90 44" stroke="${dark}" stroke-width="15" fill="none" stroke-linecap="round" stroke-dasharray="3 14" opacity=".55"/>
      <circle cx="90" cy="42" r="11" fill="${light}"/>${eyes(86, 95, 40, 3)}
      <path d="M84 50 L90 56 L96 50" stroke="#fff" stroke-width="3" fill="none"/>`,
    scribe: `<path d="M26 90 L30 30 Q50 12 70 30 L74 90Z" fill="${light}"/>
      <circle cx="50" cy="34" r="15" fill="#efe6ff"/>${eyes(44, 56, 32, 3.4)}
      <path d="M42 46 Q50 42 58 46" stroke="${dark}" stroke-width="3" fill="none"/>
      <rect x="34" y="58" width="32" height="24" rx="3" fill="#fff8e6" transform="rotate(-5 50 70)"/>
      <path d="M40 66 H62 M40 73 H58" stroke="${dark}" stroke-width="2.4"/>`,
    crab: `<ellipse cx="50" cy="60" rx="30" ry="21" fill="${light}" opacity=".94"/>
      <path d="M24 52 Q6 44 8 26 Q24 24 30 40Z" fill="${light}"/><path d="M76 52 Q94 44 92 26 Q76 24 70 40Z" fill="${light}"/>
      <path d="M26 76 L12 90 M38 80 L30 94 M62 80 L70 94 M74 76 L88 90" stroke="${dark}" stroke-width="5" stroke-linecap="round"/>
      <path d="M42 42 L38 30 M58 42 L62 30" stroke="${dark}" stroke-width="4"/>${eyes(38, 62, 28, 4.6)}
      <path d="M36 58 Q50 50 64 58" stroke="${dark}" stroke-width="3" fill="none"/>`,
    jelly: `<path d="M18 52 Q20 14 50 12 Q80 14 82 52 Q66 44 50 52 Q34 44 18 52Z" fill="${light}" opacity=".92"/>
      <path d="M30 52 Q26 72 32 90 M46 54 Q44 74 48 92 M62 54 Q64 74 60 92 M74 50 Q78 68 72 86" stroke="${light}" stroke-width="5" fill="none" stroke-linecap="round"/>
      ${eyes(40, 60, 36, 4)}<circle cx="50" cy="26" r="5" fill="#fff" opacity=".7"/>`,
    revenant: `<path d="M50 6 Q84 26 78 84 L64 70 L54 88 L44 70 L34 88 L24 72 Q18 26 50 6Z" fill="${light}" opacity=".9"/>
      <path d="M28 44 L72 44 L66 62 L34 62Z" fill="${dark}"/>${eyes(38, 62, 34, 5)}
      <path d="M76 40 L94 14 L98 18 L84 48Z" fill="#dfe9f2"/><path d="M36 76 Q50 68 64 76" stroke="${dark}" stroke-width="4" fill="none"/>`,
    golem: `<path d="M30 90 L34 36 Q50 16 66 36 L70 90Z" fill="${light}"/>
      <path d="M34 36 Q50 26 66 36 L62 50 L38 50Z" fill="${dark}"/>${eyes(43, 57, 42, 3.6)}
      <circle cx="50" cy="68" r="11" fill="${dark}"/><circle cx="50" cy="68" r="5" fill="#0b1c26"/>
      <path d="M30 52 L12 74 M70 52 L88 74" stroke="${light}" stroke-width="13" stroke-linecap="round"/>`,
    harpy: `<path d="M50 34 Q22 10 6 34 Q26 40 34 56Z" fill="${light}"/><path d="M50 34 Q78 10 94 34 Q74 40 66 56Z" fill="${light}"/>
      <ellipse cx="50" cy="58" rx="17" ry="26" fill="${dark}"/><circle cx="50" cy="30" r="13" fill="#ffe3b3"/>
      ${eyes(45, 55, 28, 3)}<path d="M46 36 L54 36 L50 44Z" fill="#e08a2e"/>
      <path d="M42 84 L38 96 M58 84 L62 96" stroke="#e08a2e" stroke-width="4" stroke-linecap="round"/>`,
    angler: `<ellipse cx="48" cy="58" rx="34" ry="26" fill="${light}"/>
      <path d="M78 58 L96 40 L94 76Z" fill="${dark}"/><path d="M40 34 Q52 12 72 18" stroke="${dark}" stroke-width="4" fill="none"/>
      <circle cx="74" cy="19" r="7" fill="#ffe98a"/><circle cx="74" cy="19" r="13" fill="#ffe98a" opacity=".3"/>
      ${eyes(34, 52, 50, 4)}<path d="M22 68 Q40 80 62 68 L56 76 L48 68 L40 76 L32 68Z" fill="#fff"/>`,
    leviathan: `<path d="M8 70 Q30 26 62 34 Q92 42 90 66 Q70 86 38 84 Q14 82 8 70Z" fill="${light}"/>
      <path d="M86 52 L98 34 L96 66Z" fill="${dark}"/><path d="M30 36 L40 16 L50 34Z" fill="${dark}"/>
      ${eyes(30, 48, 54, 4.6)}<path d="M14 72 Q34 84 58 74 L50 82 L42 74 L34 82 L26 74Z" fill="#fff"/>`,
    widow: `<path d="M50 10 Q80 30 74 88 L62 74 L52 90 L42 74 L30 88 Q24 30 50 10Z" fill="${light}" opacity=".95"/>
      <circle cx="50" cy="34" r="14" fill="#f4f4fa"/>${eyes(44, 56, 32, 3.4)}
      <path d="M42 46 Q50 52 58 46" stroke="${dark}" stroke-width="3" fill="none"/>
      <path d="M30 56 Q14 66 10 84 M70 56 Q86 66 90 84" stroke="${dark}" stroke-width="5" fill="none" stroke-linecap="round"/>`,
    bellboss: `<rect x="44" y="4" width="12" height="12" rx="4" fill="${dark}"/>
      <path d="M50 16 Q72 22 74 52 Q75 72 86 84 L14 84 Q25 72 26 52 Q28 22 50 16Z" fill="${light}"/>
      <path d="M20 74 Q50 64 80 74" stroke="${dark}" stroke-width="6" fill="none"/>
      <path d="M32 34 Q50 26 68 34" stroke="${dark}" stroke-width="4" fill="none" opacity=".6"/>
      ${eyes(41, 59, 48, 4.6)}<ellipse cx="50" cy="62" rx="8" ry="6" fill="${dark}"/>
      <circle cx="50" cy="90" r="7" fill="${dark}"/>`,
    shrine: `<path d="M24 92 L30 40 L50 16 L70 40 L76 92Z" fill="${light}" opacity=".9"/>
      <circle cx="50" cy="52" r="13" fill="#fff" opacity=".85"/><path d="M36 78 H64" stroke="${dark}" stroke-width="5"/>`,
    crate: `<rect x="18" y="34" width="64" height="52" rx="5" fill="${light}"/>
      <path d="M18 52 H82 M34 34 V86 M66 34 V86" stroke="${dark}" stroke-width="5"/>`,
  };
  return `<svg viewBox="0 0 100 100" class="creature" aria-hidden="true">${body[kind] || body.wraith}</svg>`;
}

// Small glyphs for cards, relics and map rooms, drawn as paths so they render
// the same in every browser (no emoji font needed).
const GLYPHS = {
  harpoon: 'M20 84 L76 28 M62 18 L80 20 L78 38 M30 62 L44 76',
  shield: 'M50 10 L82 22 V50 Q82 78 50 92 Q18 78 18 50 V22Z',
  lantern: 'M38 22 H62 M34 34 H66 L62 78 H38Z M50 44 a9 12 0 1 0 .1 0',
  rope: 'M32 32 a18 18 0 1 0 36 0 a18 18 0 1 0 -36 0 M40 40 a10 10 0 1 0 20 0 a10 10 0 1 0 -20 0 M62 62 L82 82',
  dart: 'M18 82 L74 26 M56 20 L80 20 L80 44',
  wall: 'M14 32 H86 M14 54 H86 M14 76 H86 M32 32 V54 M58 54 V76 M70 32 V54 M28 54 V76',
  wave: 'M8 40 Q24 22 40 40 T72 40 T104 40 M8 66 Q24 48 40 66 T72 66 T104 66',
  net: 'M20 20 H80 V80 H20Z M20 40 H80 M20 60 H80 M40 20 V80 M60 20 V80',
  kelp: 'M50 92 Q34 66 50 44 Q66 24 50 8 M50 60 Q32 54 24 38 M50 44 Q68 38 76 22',
  anchor: 'M50 14 V78 M28 34 H72 M18 58 Q20 84 50 86 Q80 84 82 58 M18 58 L12 44 M18 58 L32 52 M82 58 L88 44 M82 58 L68 52',
  ripple: 'M50 50 m-8 0 a8 8 0 1 0 16 0 a8 8 0 1 0 -16 0 M50 50 m-20 0 a20 20 0 1 0 40 0 a20 20 0 1 0 -40 0 M50 50 m-32 0 a32 32 0 1 0 64 0 a32 32 0 1 0 -64 0',
  eel: 'M14 66 Q34 30 54 58 Q72 84 90 44',
  bell: 'M34 78 Q32 40 50 24 Q68 40 66 78 L76 86 H24Z M50 92 a5 5 0 1 0 .1 0',
  glass: 'M50 10 L78 44 L50 90 L22 44Z M22 44 H78 M50 10 L38 44 L50 90 L62 44',
  bubble: 'M38 62 m-16 0 a16 16 0 1 0 32 0 a16 16 0 1 0 -32 0 M68 34 m-11 0 a11 11 0 1 0 22 0 a11 11 0 1 0 -22 0',
  coral: 'M50 92 V48 M50 64 Q34 60 28 42 M50 56 Q66 52 72 34 M28 42 V26 M72 34 V18 M50 48 V30',
  thorn: 'M50 92 Q46 58 56 30 M56 30 L40 36 M54 48 L38 50 M52 66 L68 60 M56 30 L70 22',
  pressure: 'M50 12 V58 M34 42 L50 60 L66 42 M16 78 H84 M16 90 H84',
  crate: 'M18 34 H82 V86 H18Z M18 56 H82 M50 34 V86',
  drop: 'M50 10 Q72 42 72 62 a22 22 0 1 1 -44 0 Q28 42 50 10Z',
  rain: 'M24 16 L18 44 M50 12 L44 44 M76 16 L70 44 M32 58 L26 86 M62 58 L56 86',
  jaw: 'M14 34 Q50 58 86 34 L78 52 L68 38 L58 54 L48 38 L38 54 L28 38 L20 52Z M20 78 Q50 62 80 78',
  heart: 'M50 86 Q14 58 22 32 Q30 14 50 30 Q70 14 78 32 Q86 58 50 86Z',
  wind: 'M12 38 H62 a12 12 0 1 0 -12 -12 M12 62 H76 a12 12 0 1 1 -12 12',
  spiral: 'M50 50 m-6 0 a6 6 0 1 1 6 6 a14 14 0 1 1 -14 -14 a24 24 0 1 1 24 24 a36 36 0 1 1 -36 -36',
  flag: 'M26 92 V12 M26 16 Q50 6 76 18 Q50 30 26 22',
  gem: 'M30 22 H70 L86 44 L50 88 L14 44Z M14 44 H86 M30 22 L42 44 L50 88 L58 44 L70 22',
  compass: 'M50 50 m-36 0 a36 36 0 1 0 72 0 a36 36 0 1 0 -72 0 M64 36 L54 54 L36 64 L46 46Z',
  shell: 'M18 74 Q18 34 50 24 Q82 34 82 74 Q66 64 50 74 Q34 64 18 74Z M50 24 V74 M32 32 L38 70 M68 32 L62 70',
  coin: 'M50 50 m-34 0 a34 34 0 1 0 68 0 a34 34 0 1 0 -68 0 M50 32 V68 M38 42 Q50 34 62 42 Q62 54 50 56 Q38 58 38 66',
  eye: 'M8 50 Q50 14 92 50 Q50 86 8 50Z M50 50 m-13 0 a13 13 0 1 0 26 0 a13 13 0 1 0 -26 0',
  flask: 'M42 12 H58 M46 12 V38 L30 76 a8 8 0 0 0 8 12 H62 a8 8 0 0 0 8 -12 L54 38 V12 M36 62 H64',
  sword: 'M28 72 L72 28 M72 28 L86 14 M72 28 L86 30 M72 28 L70 14 M20 64 L36 80 M28 72 L16 84',
  skull: 'M28 66 Q20 30 50 22 Q80 30 72 66 L64 66 V80 H36 V66Z M40 52 a6 7 0 1 0 .1 0 M60 52 a6 7 0 1 0 .1 0',
  shop: 'M20 38 L28 18 H72 L80 38 M20 38 a10 10 0 0 0 20 0 a10 10 0 0 0 20 0 a10 10 0 0 0 20 0 M26 56 V86 H74 V56',
  rest: 'M50 12 Q68 36 62 56 a14 14 0 1 1 -24 0 Q32 38 50 12Z M26 88 H74',
  treasure: 'M16 44 H84 V84 H16Z M16 44 Q50 22 84 44 M42 44 H58 V60 H42Z',
  event: 'M50 18 a14 14 0 1 1 14 14 Q50 44 50 56 M50 74 a4 4 0 1 0 .1 0',
  map: 'M14 24 L38 16 L62 24 L86 16 V76 L62 84 L38 76 L14 84Z M38 16 V76 M62 24 V84',
  deck: 'M30 18 H74 V84 H30Z M20 28 H30 V84 M74 28 L84 38',
};

export function iconSVG(name, cls = 'icon') {
  const d = GLYPHS[name] || GLYPHS.wave;
  return `<svg viewBox="0 0 100 100" class="${cls}" aria-hidden="true"><path d="${d}" fill="none" stroke="currentColor" stroke-width="6" stroke-linecap="round" stroke-linejoin="round"/></svg>`;
}
