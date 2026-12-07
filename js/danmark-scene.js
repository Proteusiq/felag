/* The backdrop behind Danmark, årti for årti.

   Same idea as Félag's own scenes (js/scenes.js): a landscape drawn as data,
   lit by where you are. Here the light follows history instead of the journey.
   The village at dawn holds the oldest entries, the harbour the interwar years,
   the copper-roofed city the post-war decades, the bridge at dusk the turn of
   the millennium and the turbines at night the present. Every era is a whole
   picture, sky to foreground, so a crossfade never shows a hole.

   It is decoration, not content. Nothing here is a claim about a date; the
   landmarks are silhouettes of things any visitor sees, not entries. */

export const still = matchMedia('(prefers-reduced-motion: reduce)');

/* Same family as Félag's dawn/day/dusk/night palettes: dark enough that
   parchment text stays readable wherever it lands. */
const SKY = {
  dawn: ['#1c2638', '#3f3648', '#9c5f48'],
  harbour: ['#1b2c3b', '#34495a', '#8a7a5c'],
  city: ['#1d3042', '#36505f', '#6f8288'],
  dusk: ['#1e1828', '#45293a', '#a8502f'],
  night: ['#070c16', '#0d1626', '#1b2840'],
};

const sky = (era) => `<rect width="1440" height="900" fill="url(#sky-${era})"/>`;

const glow = (x, y, r, colour, o) =>
  `<circle cx="${x}" cy="${y}" r="${r}" fill="${colour}" opacity="${o}" filter="url(#soft)"/>`;

/* Waterline with two slow ripples. */
const water = (y, fill = '#101b25', line = '#2a3d48') => `<rect x="0" y="${y}" width="1440" height="${900 - y}" fill="${fill}"/>
  <path d="M0,${y + 16} Q120,${y + 10} 240,${y + 16} T480,${y + 16} T720,${y + 16} T960,${y + 16} T1200,${y + 16} T1440,${y + 16}" stroke="${line}" stroke-width="2" fill="none" opacity=".45"/>
  <path d="M0,${y + 48} Q150,${y + 40} 300,${y + 48} T600,${y + 48} T900,${y + 48} T1200,${y + 48} T1500,${y + 48}" stroke="${line}" stroke-width="2" fill="none" opacity=".3"/>`;

/* Beech, not conifer, as on the shore in the main app. */
const beech = (fill, list) => list.map(([x, y, r]) =>
  `<ellipse cx="${x}" cy="${y}" rx="${r}" ry="${r * 0.56}" fill="${fill}"/>`).join('');

/* Dannebrog on a garden flagpole: the most Danish object in any landscape.
   Eight strips of the same flag, each bobbing a little later and a little
   further than the one nearer the pole, read as cloth in the wind. */
function flagpole(x, base, height) {
  const top = base - height;
  const strips = Array.from({ length: 8 }, (_, i) => {
    const amp = (i * 0.75).toFixed(2);
    return `<g clip-path="url(#strip${i})"><use href="#dannebrog"/>
      <animateTransform attributeName="transform" type="translate" values="0 0;0 ${-amp};0 0;0 ${amp};0 0" dur="2.6s" begin="${(-i * 0.16).toFixed(2)}s" repeatCount="indefinite"/></g>`;
  }).join('');
  return `<g>
    <line x1="${x}" y1="${base}" x2="${x}" y2="${top}" stroke="#9a9384" stroke-width="3"/>
    <circle cx="${x}" cy="${top - 3}" r="4" fill="#c9b98f"/>
    <g transform="translate(${x + 1},${top + 2})">${strips}<rect width="74" height="56" fill="url(#cloth)" opacity=".5"/></g>
  </g>`;
}

/* A Dutch-style windmill on a mound, sails turning on a long clock. */
function windmill(x, base) {
  const sail = (angle) => `<g transform="rotate(${angle})">
    <path d="M-2,-6 L-2,-104 L13,-104 L13,-10 Z" fill="#2b2a2a" opacity=".9"/>
    <path d="M2,-20 H13 M2,-38 H13 M2,-56 H13 M2,-74 H13 M2,-92 H13" stroke="#45403a" stroke-width="1.5"/></g>`;
  return `<g>
    <path d="M${x - 70},${base} Q${x},${base - 26} ${x + 70},${base} Z" fill="#18222a"/>
    <path d="M${x - 26},${base - 14} L${x - 15},${base - 118} L${x + 15},${base - 118} L${x + 26},${base - 14} Z" fill="#2a3034"/>
    <path d="M${x - 19},${base - 116} Q${x},${base - 142} ${x + 19},${base - 116} Z" fill="#21262a"/>
    <rect x="${x - 6}" y="${base - 46}" width="12" height="30" rx="6" fill="#1a1f22"/>
    <g transform="translate(${x},${base - 124})">
      <g>${sail(0)}${sail(90)}${sail(180)}${sail(270)}
        <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="46s" repeatCount="indefinite"/></g>
      <circle r="5" fill="#45403a"/>
    </g>
  </g>`;
}

/* A white village church: long nave, west tower with crow-stepped gables. */
function church(x, base) {
  const left = x + 120;
  const right = x + 176;
  const eave = base - 112;
  let up = `M${left},${eave}`;
  let down = '';
  for (let i = 1; i <= 4; i += 1) {
    up += ` V${eave - i * 9} H${left + i * 6}`;
    down = ` H${right - (i - 1) * 6} V${eave - (i - 1) * 9}` + down;
  }
  const gable = `${up} V${eave - 45} H${right - 24} V${eave - 36}${down} Z`;
  return `<g>
    <rect x="${x}" y="${base - 58}" width="124" height="58" fill="#3b4045"/>
    <path d="M${x - 6},${base - 56} L${x + 8},${base - 80} L${x + 118},${base - 80} L${x + 124},${base - 56} Z" fill="#3a2a2b"/>
    <rect x="${left}" y="${eave}" width="56" height="112" fill="#43484d"/>
    <path d="${gable}" fill="#43484d"/>
    ${[18, 50, 82].map((dx) => `<path d="M${x + dx},${base - 22} V${base - 40} Q${x + dx + 6},${base - 48} ${x + dx + 12},${base - 40} V${base - 22} Z" fill="#20262b"/>`).join('')}
    <path d="M${x + 142},${base - 74} V${base - 90} Q${x + 148},${base - 98} ${x + 154},${base - 90} V${base - 74} Z" fill="#20262b"/>
  </g>`;
}

/* A long thatched farmhouse, the roof heavier than the walls. */
function farmhouse(x, base) {
  return `<g>
    <rect x="${x}" y="${base - 40}" width="176" height="40" fill="#3a3832"/>
    ${[22, 52, 82, 112, 142].map((dx) => `<rect x="${x + dx}" y="${base - 28}" width="12" height="12" fill="#e2b56e" opacity=".32"/>`).join('')}
    <path d="M${x - 10},${base - 38} Q${x - 2},${base - 70} ${x + 24},${base - 74} L${x + 152},${base - 74} Q${x + 178},${base - 70} ${x + 186},${base - 38} Z" fill="#2d2820"/>
    <path d="M${x + 4},${base - 50} H${x + 172}" stroke="#3c352a" stroke-width="2"/>
  </g>`;
}

/* A row of harbour houses, each a different height and colour, some with
   stepped gables. Deterministic, so the row is the same on every visit. */
function gables(from, to, base, seed) {
  const colours = ['#4a3c2b', '#47302e', '#2e3e49', '#4a4530', '#3c2f3e', '#2e4238', '#4d3726'];
  let out = '';
  let x = from;
  let n = seed;
  while (x < to) {
    n = (n * 9301 + 49297) % 233280;
    const w = 42 + (n % 26);
    const h = 78 + (n % 64);
    const fill = colours[n % colours.length];
    const top = base - h;
    const stepped = n % 3 === 0;
    out += `<rect x="${x}" y="${top}" width="${w}" height="${h}" fill="${fill}"/>`;
    out += stepped
      ? `<path d="M${x},${top} V${top - 8} H${x + w * 0.2} V${top - 16} H${x + w * 0.4} V${top - 24} H${x + w * 0.6} V${top - 16} H${x + w * 0.8} V${top - 8} H${x + w} V${top} Z" fill="${fill}"/>`
      : `<path d="M${x - 2},${top} L${x + w / 2},${top - 22} L${x + w + 2},${top} Z" fill="#2a1f22"/>`;
    for (let row = top + 14; row < base - 18; row += 22) {
      for (let col = x + 8; col < x + w - 10; col += 14) {
        n = (n * 9301 + 49297) % 233280;
        out += `<rect x="${col}" y="${row}" width="7" height="10" fill="#f2c77c" opacity="${n % 4 ? 0.12 : 0.42}"/>`;
      }
    }
    x += w + 2;
  }
  return out;
}

/* A two-masted schooner, cream sails, drifting the width of the harbour. */
const schooner = (x, y, s) => `<g transform="translate(${x},${y}) scale(${s})">
  <path d="M-70,0 L70,0 L56,18 L-60,18 Z" fill="#1f2a31"/>
  <rect x="-24" y="-118" width="3" height="118" fill="#2a3237"/><rect x="22" y="-104" width="3" height="104" fill="#2a3237"/>
  <path d="M-20,-112 L-20,-6 L18,-6 Z" fill="#d8ccb0" opacity=".55"/>
  <path d="M26,-98 L26,-6 L62,-6 Z" fill="#d8ccb0" opacity=".45"/>
  <path d="M-24,-110 L-66,-4 L-24,-4 Z" fill="#d8ccb0" opacity=".35"/>
  <animateTransform attributeName="transform" type="translate" additive="sum" values="0 0;-80 0;0 0" dur="140s" repeatCount="indefinite"/>
</g>`;

/* Copenhagen in outline: Vor Frelsers corkscrew, Rundetårn, the
   Christiansborg tower and the copper dome of Marmorkirken. */
function skyline(base) {
  const roofs = `<path d="M0,${base} V${base - 40} L40,${base - 62} L80,${base - 40} V${base - 52} H150 L176,${base - 74} L202,${base - 52} H260 V${base - 34} H520 L548,${base - 58} L576,${base - 34} H640 V${base - 48} H760 L790,${base - 70} L820,${base - 48} H900 V${base - 40} H1000 V${base - 56} H1060 L1080,${base - 72} L1100,${base - 56} H1220 L1250,${base - 80} L1280,${base - 56} H1360 V${base - 44} H1440 V${base} Z" fill="#17232c"/>`;
  const spiral = Array.from({ length: 9 }, (_, i) => {
    const y = base - 150 - i * 13;
    const half = 15 - i * 1.5;
    return `<path d="M${300 - half},${y} L${300 + half},${y - 9}" stroke="#b38d48" stroke-width="2" opacity=".8"/>`;
  }).join('');
  return `<g fill="#1c2a34">
    <rect x="284" y="${base - 150}" width="32" height="150"/>
    <path d="M285,${base - 148} L300,${base - 278} L315,${base - 148} Z"/>
    ${spiral}
    <circle cx="300" cy="${base - 282}" r="4" fill="#b38d48"/>
    <path d="M396,${base} V${base - 112} Q431,${base - 124} 466,${base - 112} V${base} Z"/>
    <path d="M420,${base - 118} Q431,${base - 136} 442,${base - 118} Z" fill="#3e6a60"/>
    <rect x="944" y="${base - 170}" width="36" height="170"/>
    <path d="M940,${base - 168} L962,${base - 206} L984,${base - 168} Z" fill="#3e6a60"/>
    <path d="M950,${base - 200} L962,${base - 238} L974,${base - 200} Z" fill="#3e6a60"/>
    <rect x="960" y="${base - 262}" width="4" height="26" fill="#3e6a60"/>
    <rect x="1082" y="${base - 100}" width="96" height="100"/>
    <rect x="1092" y="${base - 116}" width="76" height="18"/>
    <path d="M1086,${base - 114} Q1130,${base - 212} 1174,${base - 114} Z" fill="#3e6a60"/>
    <rect x="1124" y="${base - 186}" width="12" height="22" fill="#3e6a60"/>
    <path d="M1122,${base - 184} Q1130,${base - 200} 1138,${base - 184} Z" fill="#3e6a60"/>
  </g>${roofs}`;
}

const clouds = (list, fill, o) => list.map(([x, y, s, dur]) => `<g opacity="${o}" fill="${fill}">
  <g transform="translate(${x},${y}) scale(${s})"><ellipse cx="0" cy="0" rx="90" ry="20"/><ellipse cx="-36" cy="-12" rx="44" ry="22"/><ellipse cx="30" cy="-16" rx="52" ry="26"/>
  <animateTransform attributeName="transform" type="translate" additive="sum" values="0 0;160 0;0 0" dur="${dur}s" repeatCount="indefinite"/></g></g>`).join('');

/* A suspension bridge in side view: two pylons, the cable hanging between them
   and the hangers dropping to the deck, lights along it. */
function bridge(deck) {
  const left = 380;
  const right = 1060;
  const top = deck - 290;
  const sag = 2 * (deck - 14) - top;
  const cable = (x) => {
    const t = (x - left) / (right - left);
    return (1 - t) ** 2 * top + 2 * (1 - t) * t * sag + t ** 2 * top;
  };
  let hangers = '';
  for (let x = left + 26; x < right; x += 26) hangers += `<line x1="${x}" y1="${cable(x).toFixed(1)}" x2="${x}" y2="${deck}"/>`;
  let lamps = '';
  for (let x = 20; x < 1440; x += 46) {
    lamps += `<circle cx="${x}" cy="${deck - 3}" r="1.8" fill="#ffcf7a" opacity=".7"><animate attributeName="opacity" values=".35;.85;.35" dur="${3 + (x % 5)}s" repeatCount="indefinite"/></circle>`;
  }
  return `<g>
    <g stroke="#3a2c34" stroke-width="1.2" opacity=".9">${hangers}</g>
    <path d="M-20,${deck - 30} Q${left - 150},${deck - 40} ${left},${top} M${left},${top} Q720,${sag} ${right},${top} M${right},${top} Q${right + 150},${deck - 40} 1460,${deck - 30}" stroke="#3a2c34" stroke-width="3" fill="none"/>
    ${[left, right].map((x) => `<rect x="${x - 9}" y="${top - 6}" width="18" height="${deck - top + 60}" fill="#1c1720"/>
      <rect x="${x - 12}" y="${top + 70}" width="24" height="7" fill="#1c1720"/><rect x="${x - 12}" y="${top + 170}" width="24" height="7" fill="#1c1720"/>
      <circle cx="${x}" cy="${top - 9}" r="3.5" fill="#ff5a4a"><animate attributeName="opacity" values="1;.15;1" dur="2.4s" repeatCount="indefinite"/></circle>`).join('')}
    <rect x="-20" y="${deck}" width="1480" height="9" fill="#17131b"/>
    ${lamps}
  </g>`;
}

/* An offshore wind turbine, blades turning, red light on the nacelle. */
function turbine(x, base, s, dur) {
  const h = 300 * s;
  const blade = (angle) => `<path transform="rotate(${angle})" d="M-2.5,0 Q-4,${-48 * s} 0,${-118 * s} Q3,${-48 * s} 2.5,0 Z" fill="#c9cfd8" opacity=".55"/>`;
  return `<g>
    <path d="M${x - 4 * s},${base} L${x - 1.6 * s},${base - h} L${x + 1.6 * s},${base - h} L${x + 4 * s},${base} Z" fill="#a7b0bd" opacity=".45"/>
    <rect x="${x - 4 * s}" y="${base - h - 4 * s}" width="${14 * s}" height="${7 * s}" rx="${2 * s}" fill="#a7b0bd" opacity=".55"/>
    <g transform="translate(${x},${base - h})"><g>${blade(0)}${blade(120)}${blade(240)}
      <animateTransform attributeName="transform" type="rotate" from="0" to="360" dur="${dur}s" repeatCount="indefinite"/></g>
      <circle r="${3 * s}" fill="#c9cfd8" opacity=".7"/></g>
    <circle cx="${x + 5 * s}" cy="${base - h - 7 * s}" r="${2.6 * s + 0.6}" fill="#ff4a3a"><animate attributeName="opacity" values="1;.1;1" dur="2s" begin="${(x % 7) / 7}s" repeatCount="indefinite"/></circle>
  </g>`;
}

const stars = (count, height) => Array.from({ length: count }, (_, i) =>
  `<circle cx="${(i * 397) % 1440}" cy="${(i * 233) % height}" r="${1 + (i % 3) * 0.45}" fill="#efe3c8" opacity="${0.14 + (i % 5) * 0.07}">${i % 6 === 0 ? `<animate attributeName="opacity" values=".1;.6;.1" dur="${4 + (i % 5)}s" repeatCount="indefinite"/>` : ''}</circle>`).join('');

function lowCity(from, to, base) {
  let out = '';
  let n = 7;
  for (let x = from; x < to;) {
    n = (n * 9301 + 49297) % 233280;
    const w = 22 + (n % 30);
    const h = 18 + (n % 46);
    out += `<rect x="${x}" y="${base - h}" width="${w}" height="${h}" fill="#111a29"/>`;
    for (let y = base - h + 6; y < base - 4; y += 9) {
      n = (n * 9301 + 49297) % 233280;
      if (n % 3) out += `<rect x="${x + 4 + (n % Math.max(1, w - 10))}" y="${y}" width="3" height="3" fill="#ffd58a" opacity=".55"/>`;
    }
    x += w + 3;
  }
  return out;
}

/* Each era is two groups: far things barely move with the pointer, near
   things a little more. That is all the parallax there is. */
const ERAS = {
  dawn: {
    far: `${sky('dawn')}${glow(300, 640, 230, '#e8a26a', 0.28)}<circle cx="300" cy="648" r="44" fill="#f0b47c" opacity=".55"/>
      ${clouds([[200, 230, 1.2, 180], [900, 170, 0.9, 220]], '#7a5560', 0.25)}
      <path d="M0,662 Q240,636 520,652 T1040,644 T1440,654 V900 H0 Z" fill="#19242c"/>
      ${beech('#17212a', [[470, 650, 40], [540, 656, 30], [610, 650, 38], [820, 652, 34], [900, 648, 42]])}`,
    near: `${windmill(170, 668)}${church(1010, 664)}${farmhouse(1252, 670)}${flagpole(1222, 670, 196)}
      ${beech('#1b2730', [[1430, 650, 44], [960, 662, 30]])}
      <path d="M0,700 Q400,680 800,700 T1440,694 V900 H0 Z" fill="#111a21"/>
      <g stroke="#1b2730" stroke-width="2" opacity=".7">${Array.from({ length: 9 }, (_, i) => `<path d="M${-40 + i * 180},900 L${380 + i * 110},702" fill="none"/>`).join('')}</g>`,
  },
  harbour: {
    far: `${sky('harbour')}${glow(1110, 340, 200, '#e8c48a', 0.22)}<circle cx="1110" cy="340" r="34" fill="#efd39a" opacity=".45"/>
      ${clouds([[300, 200, 1, 200], [1240, 240, 0.8, 160]], '#6e7b82', 0.22)}`,
    near: `${water(690, '#121e28', '#2c4250')}
      ${gables(-10, 420, 690, 11)}${gables(990, 1450, 690, 29)}
      <g transform="translate(0,1380) scale(1,-1)" opacity=".16">${gables(-10, 420, 690, 11)}${gables(990, 1450, 690, 29)}</g>
      <rect x="0" y="688" width="1440" height="4" fill="#2a2a28"/>
      ${schooner(660, 712, 0.9)}`,
  },
  city: {
    far: `${sky('city')}${clouds([[160, 160, 1.3, 240], [760, 120, 1, 200], [1220, 210, 1.1, 260]], '#8a9aa2', 0.2)}
      ${glow(980, 300, 260, '#dfe3d2', 0.12)}`,
    near: `${skyline(694)}${water(694, '#111c25', '#2a3c46')}
      <g transform="translate(0,1388) scale(1,-1)" opacity=".13">${skyline(694)}</g>`,
  },
  dusk: {
    far: `${sky('dusk')}${glow(1180, 640, 300, '#f0884a', 0.35)}<circle cx="1180" cy="640" r="50" fill="#f6a160" opacity=".75"/>
      ${clouds([[420, 250, 1.4, 260], [980, 300, 1, 200]], '#7a3f45', 0.35)}`,
    near: `${water(650, '#15121b', '#4a2f33')}
      <g stroke="#f0a060" stroke-width="3" opacity=".35">${[0, 1, 2, 3, 4, 5].map((i) => `<line x1="${1150 - i * 6}" y1="${670 + i * 26}" x2="${1210 + i * 6}" y2="${670 + i * 26}"><animate attributeName="opacity" values=".2;.7;.2" dur="${3 + i * 0.4}s" repeatCount="indefinite"/></line>`).join('')}</g>
      ${bridge(626)}`,
  },
  night: {
    far: `${sky('night')}${stars(90, 460)}${glow(1300, 150, 170, '#c7d2ee', 0.22)}
      <circle cx="1300" cy="150" r="30" fill="#f4eedc"/><circle cx="1290" cy="142" r="6" fill="#d9d0b6" opacity=".6"/><circle cx="1310" cy="160" r="4" fill="#d9d0b6" opacity=".6"/>`,
    near: `${water(640, '#0a101b', '#1d2b40')}
      <g stroke="#e9e2cc" stroke-width="2" opacity=".25">${[0, 1, 2, 3].map((i) => `<line x1="${1170 - i * 8}" y1="${664 + i * 34}" x2="${1210 + i * 8}" y2="${664 + i * 34}"/>`).join('')}</g>
      ${lowCity(0, 520, 642)}
      ${turbine(700, 640, 0.95, 9)}${turbine(850, 640, 0.78, 11)}${turbine(985, 640, 0.64, 8)}${turbine(1100, 640, 0.53, 12)}${turbine(1290, 640, 0.44, 10)}${turbine(1390, 640, 0.38, 9.5)}`,
  },
};

const defs = `<defs>
  ${Object.entries(SKY).map(([era, [hi, mid, lo]]) => `<linearGradient id="sky-${era}" x1="0" y1="0" x2="0" y2="1">
    <stop offset="0" stop-color="${hi}"/><stop offset=".5" stop-color="${mid}"/><stop offset=".76" stop-color="${lo}"/><stop offset="1" stop-color="${lo}"/></linearGradient>`).join('')}
  <filter id="soft" x="-50%" y="-50%" width="200%" height="200%"><feGaussianBlur stdDeviation="40"/></filter>
  <g id="dannebrog"><rect width="74" height="56" fill="#b3172f"/><rect x="24" width="8" height="56" fill="#efe3c8"/><rect y="24" width="74" height="8" fill="#efe3c8"/></g>
  ${Array.from({ length: 8 }, (_, i) => `<clipPath id="strip${i}"><rect x="${i * 9.25 - 0.3}" y="-10" width="9.85" height="76"/></clipPath>`).join('')}
  <linearGradient id="cloth" x1="0" y1="0" x2="1" y2="0">
    <stop offset="0" stop-color="#000" stop-opacity=".25"/><stop offset=".3" stop-color="#fff" stop-opacity=".08"/>
    <stop offset=".55" stop-color="#000" stop-opacity=".2"/><stop offset=".8" stop-color="#fff" stop-opacity=".06"/><stop offset="1" stop-color="#000" stop-opacity=".3"/>
  </linearGradient>
</defs>`;

let host = null;
let current = null;

export function mount(element, era = 'dawn') {
  host = element;
  host.innerHTML = `<svg viewBox="0 0 1440 900" preserveAspectRatio="xMidYMax slice" xmlns="http://www.w3.org/2000/svg">${defs}${
    Object.entries(ERAS).map(([name, layers]) => `<g class="dk-era" data-era="${name}"><g class="far">${layers.far}</g><g class="near">${layers.near}</g></g>`).join('')}</svg>`;
  // The sails, turbines and flag are SMIL, which no CSS media query reaches.
  if (still.matches) host.firstChild.pauseAnimations();
  // Every landmark that matters stands right of centre: the church and the
  // flag, the harbour row, the copper dome, the second pylon, the turbines.
  // A portrait screen sees a sliver of the picture, so it sees that side.
  const frame = () => host.firstChild.setAttribute('preserveAspectRatio',
    innerWidth / innerHeight < 1 ? 'xMaxYMax slice' : 'xMidYMax slice');
  addEventListener('resize', frame, { passive: true });
  frame();
  set(era);
  addEventListener('pointermove', (event) => {
    if (still.matches || !matchMedia('(pointer:fine)').matches) return;
    const x = (event.clientX / innerWidth - 0.5) * 2;
    const y = (event.clientY / innerHeight - 0.5) * 2;
    host.style.setProperty('--px', x.toFixed(3));
    host.style.setProperty('--py', y.toFixed(3));
  }, { passive: true });
}

export function set(era) {
  if (!host || era === current || !ERAS[era]) return;
  current = era;
  host.querySelectorAll('.dk-era').forEach((group) => group.classList.toggle('on', group.dataset.era === era));
  document.body.dataset.era = era;
}
