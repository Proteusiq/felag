/* Danmark, årti for årti · Ud over SIRI.

   A culture and history timeline for someone new to Denmark: what Danes watch,
   sing along to, are proud of and talk about. It is deliberately kept apart
   from Félag's exam material. Every timeline entry carries a verification
   flag and the sources it was checked against; catalogue items that have not
   been looked up yet say so on their face. The page reads one written data
   file, data/danmark.json, and calls nothing outside the site. */

import * as scene from './danmark-scene.js';

const $ = (id) => document.getElementById(id);
const escape = (text) => String(text ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const number = (value) => Number(value).toLocaleString('da-DK');
const still = matchMedia('(prefers-reduced-motion: reduce)');

const CATEGORIES = {
  film: { label: 'Film', icon: '<path d="M4 6h16v12H4z"/><path d="M8 6v12M16 6v12M4 10h4m8 0h4M4 14h4m8 0h4"/>' },
  tv: { label: 'Tv', icon: '<rect x="3" y="6" width="18" height="12" rx="2"/><path d="m9 3 3 3 3-3"/>' },
  music: { label: 'Musik', icon: '<path d="M9 18V6l10-2v12"/><circle cx="6.5" cy="18" r="2.5"/><circle cx="16.5" cy="16" r="2.5"/>' },
  people: { label: 'Mennesker', icon: '<circle cx="12" cy="8" r="3.5"/><path d="M5 20c1-4 4-6 7-6s6 2 7 6"/>' },
  sport: { label: 'Sport', icon: '<circle cx="12" cy="12" r="8"/><path d="m12 7 3 2-1 4h-4l-1-4 3-2Zm0-3v3m5.5 3.5L15 9m-6 0-2.5 1.5M10 13l-2 4m6-4 2 4"/>' },
  politics: { label: 'Politik', icon: '<path d="M4 20h16M6 17V9m4 8V9m4 8V9m4 8V9M3 9l9-5 9 5"/>' },
  scandal: { label: 'Skandaler', icon: '<path d="M12 3 22 20H2L12 3Z"/><path d="M12 10v4m0 3h.01"/>' },
  'design-brand': { label: 'Design og brands', icon: '<path d="M7 20v-6h10v6M5 14h14l-1-5H6l-1 5Zm3-5V5h8v4"/>' },
  food: { label: 'Mad og drikke', icon: '<path d="M7 3v8a2 2 0 0 0 4 0V3M9 11v10m8-18c-2 1-3 4-3 7h3v11"/>' },
  place: { label: 'Steder', icon: '<path d="M12 21s-7-6.5-7-12a7 7 0 0 1 14 0c0 5.5-7 12-7 12Z"/><circle cx="12" cy="9" r="2.5"/>' },
  tradition: { label: 'Traditioner', icon: '<path d="M12 3c2 3 4 4 4 7a4 4 0 0 1-8 0c0-3 2-4 4-7Z"/><path d="M6 21h12M9 21v-4h6v4"/>' },
  milestone: { label: 'Milepæle', icon: '<path d="M5 21V4m0 0h11l-2 4 2 4H5"/>' },
};
const LAYERS = {
  'must-see': 'Se det først',
  'sing-along': 'Syng med',
  hit: 'Danske hits',
  critical: 'Kritikerrost',
};
const EXTRA_ICONS = {
  star: '<path d="m12 3 2.7 5.6 6.1.9-4.4 4.3 1 6.1L12 17l-5.4 2.9 1-6.1-4.4-4.3 6.1-.9L12 3Z"/>',
  headphones: '<path d="M4 15v-3a8 8 0 0 1 16 0v3"/><rect x="3" y="14" width="5" height="7" rx="2"/><rect x="16" y="14" width="5" height="7" rx="2"/>',
  calendar: '<rect x="4" y="5" width="16" height="16" rx="2"/><path d="M4 10h16M9 3v4m6-4v4"/>',
  check: '<circle cx="12" cy="12" r="9"/><path d="m8 12 3 3 5-6"/>',
  timeline: '<path d="M4 12h16"/><circle cx="7" cy="12" r="2"/><circle cx="13" cy="12" r="2"/><circle cx="19" cy="12" r="2"/><path d="M7 6v4m6-6v6m6-3v3"/>',
};

/* The page in order. The bar, the index in the hero and the "next chapter"
   links all read this, so a section added here appears in all three. */
const CHAPTERS = [
  { id: 'must', label: 'Start her', icon: 'star', sub: (d) => `${d.catalogs.mustSee.length} ting alle har set` },
  { id: 'tidslinjen', label: 'Tidslinjen', icon: 'timeline', sub: (d) => `${d.entries.length} punkter, årti for årti` },
  { id: 'billetter', label: 'Billetkongerne', icon: 'film', sub: (d) => `${d.catalogs.boxOffice.length} mest sete film` },
  { id: 'syng', label: 'Syng med', icon: 'music', sub: () => 'Sangene, alle kan udenad' },
  { id: 'streaming', label: 'Streaming', icon: 'headphones', sub: () => 'Det, danskerne lytter til nu' },
  { id: 'mennesker', label: 'Mennesker', icon: 'people', sub: (d) => `Ti navne i ${Object.keys(d.catalogs.people).length} årtier` },
  { id: 'aaret', label: 'Året rundt', icon: 'calendar', sub: (d) => `${d.catalogs.year.length} faste punkter i året` },
  { id: 'design', label: 'Design', icon: 'design-brand', sub: (d) => `${d.catalogs.design.length} klassikere og brands` },
  { id: 'mad', label: 'Mad', icon: 'food', sub: () => 'Fra pølsevogn til Michelin' },
  { id: 'steder', label: 'Steder', icon: 'place', sub: (d) => `${d.catalogs.places.length} egne af landet` },
  { id: 'kilder', label: 'Kilder', icon: 'check', sub: (d) => `${d.catalogs.conflicts.length} uenigheder, åbent fortalt` },
];

/* The backdrop for each stretch of history. */
const eraOf = (decade) => decade <= 1910 ? 'dawn' : decade <= 1940 ? 'harbour' : decade <= 1970 ? 'city' : decade <= 2000 ? 'dusk' : 'night';

const BADGE = {
  V: ['v', 'Kilde'],
  M: ['m', 'Ikke efterprøvet'],
  '?': ['q', 'Skal tjekkes'],
};
const MONTHS = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december'];

const icon = (key, className = 'dk-icon') =>
  `<svg class="${className}" viewBox="0 0 24 24" fill="none" aria-hidden="true">${CATEGORIES[key]?.icon ?? EXTRA_ICONS[key] ?? ''}</svg>`;
const badge = (flag) => {
  const [kind, label] = BADGE[flag] ?? BADGE['?'];
  return `<span class="dk-badge ${kind}" title="${flag === 'V' ? 'Efterprøvet mod en kilde' : flag === 'M' ? 'Ikke slået efter endnu' : 'Kilderne er uenige eller usikre'}">${label}</span>`;
};
const host = (url) => {
  try { return new URL(url).hostname.replace(/^www\./, ''); } catch { return url; }
};

/** "1968-10-11" reads as 11. oktober 1968; a bare year as itself; a label wins. */
function when(entry) {
  if (entry.label) return entry.label;
  const [year, month, day] = entry.date.split('-');
  if (day) return `${Number(day)}. ${MONTHS[Number(month) - 1]} ${year}`;
  if (month) return `${MONTHS[Number(month) - 1]} ${year}`;
  return year;
}
const decadeOf = (entry) => Math.floor(Number(entry.date.slice(0, 4)) / 10) * 10;
const decadeName = (decade) => decade < 1900 ? 'Før 1900' : `${decade}'erne`;
const decadeKey = (decade) => (decade < 1900 ? 1890 : decade);

const fold = (text) => String(text ?? '').toLowerCase().normalize('NFD').replace(/[\u0300-\u036f]/g, '');

const state = { q: '', cats: new Set(), layers: new Set() };

function readHash() {
  const params = new URLSearchParams(location.hash.slice(1));
  state.q = params.get('q') ?? '';
  state.cats = new Set((params.get('c') ?? '').split(',').filter((key) => CATEGORIES[key]));
  state.layers = new Set((params.get('l') ?? '').split(',').filter((key) => LAYERS[key]));
}
function writeHash() {
  const params = new URLSearchParams();
  if (state.q) params.set('q', state.q);
  if (state.cats.size) params.set('c', [...state.cats].join(','));
  if (state.layers.size) params.set('l', [...state.layers].join(','));
  const next = params.toString();
  history.replaceState(null, '', next ? `#${next}` : location.pathname + location.search);
}

function matches(entry) {
  if (state.cats.size && !state.cats.has(entry.category)) return false;
  if (state.layers.size && ![...state.layers].some((layer) => entry.layers?.includes(layer))) return false;
  if (!state.q) return true;
  const haystack = fold([entry.title, entry.en, entry.summary, entry.metrics, ...(entry.people ?? []), entry.date, when(entry)].join(' '));
  return fold(state.q).split(/\s+/).filter(Boolean).every((word) => haystack.includes(word));
}

/* A summary that only restates its figure ("859.383 billetter.") is said once,
   in the figure's own box. */
const repeats = (entry) => Boolean(entry.metrics)
  && fold(entry.summary).replace(/[^a-z0-9]/g, '') === fold(entry.metrics).replace(/[^a-z0-9]/g, '');

function card(entry) {
  const cat = CATEGORIES[entry.category] ?? CATEGORIES.milestone;
  const sources = entry.sources ?? [];
  const layers = (entry.layers ?? []).filter((layer) => LAYERS[layer]);
  // A checked entry says so once, beside the sources that checked it. Only an
  // unchecked or disputed one earns a badge at the top, where it is seen first.
  const proof = entry.verified === 'V'
    ? `<span class="dk-proof" title="Efterprøvet mod en kilde">✓</span>`
    : badge(entry.verified);
  return `<li class="dk-entry${layers.includes('must-see') ? ' must' : ''}" id="e-${entry.id}" style="--cat:var(--c-${entry.category})">
    <article>
      <header>
        <span class="dk-cat">${icon(entry.category)}${cat.label}</span>
        <time datetime="${escape(entry.date)}">${escape(when(entry))}</time>
        ${entry.verified === 'V' ? '' : badge(entry.verified)}
      </header>
      <h4>${escape(entry.title)}${entry.en ? ` <span class="dk-en">${escape(entry.en)}</span>` : ''}</h4>
      ${repeats(entry) ? '' : `<p>${escape(entry.summary)}</p>`}
      ${entry.metrics ? `<p class="dk-metrics">${escape(entry.metrics)}</p>` : ''}
      ${entry.conflict ? `<p class="dk-conflict"><b>Kilder er uenige:</b> ${escape(entry.conflict)}</p>` : ''}
      ${layers.length ? `<p class="dk-layers-line">${layers.map((layer) => `<span class="dk-layer ${layer}">${LAYERS[layer]}</span>`).join('')}</p>` : ''}
      <footer>
        ${entry.people?.length ? `<span class="dk-people-chips">${entry.people.map((person) => `<button type="button" data-person="${escape(person)}" title="Find ${escape(person)} på tidslinjen">${escape(person)}</button>`).join('')}</span>` : ''}
        <span class="dk-sources">${entry.verified === 'V' ? proof : ''}${sources.length
          ? sources.map((url) => `<a href="${escape(url)}" target="_blank" rel="noopener">${escape(host(url))}</a>`).join('')
          : entry.source_hint ? `<span>${escape(entry.source_hint)}</span>` : ''}</span>
      </footer>
    </article>
  </li>`;
}

/* An unfiltered decade shows its six most telling entries (four on a phone)
   and folds the rest behind one button, so the 2020s are minutes away rather
   than forty screens.
   "Telling" is read from the data, not judged here: what Danes should see
   first, then the hits, the critics' picks and the songs, then the rest, each
   kept in date order. A filter or a search always shows everything it finds. */
const FOLD = matchMedia('(max-width: 640px)').matches ? 4 : 6;
const RANK = { 'must-see': 0, hit: 1, critical: 2, 'sing-along': 3 };
const weight = (entry) => Math.min(9, ...(entry.layers ?? []).map((layer) => RANK[layer] ?? 9));
const opened = new Set();
const filtering = () => Boolean(state.q || state.cats.size || state.layers.size);

function visible(items, decade) {
  if (filtering() || opened.has(String(decade)) || items.length <= FOLD + 2) return items;
  const ranked = items.map((entry, index) => [entry, index])
    .sort((a, b) => weight(a[0]) - weight(b[0]) || a[1] - b[1])
    .map(([entry]) => entry);
  // At most two from one subject on the first pass, so a decade of films
  // still shows its song, its match and its scandal before a third film.
  const keep = new Set();
  const per = new Map();
  for (const entry of ranked) {
    if (keep.size === FOLD) break;
    if ((per.get(entry.category) ?? 0) >= 2) continue;
    keep.add(entry);
    per.set(entry.category, (per.get(entry.category) ?? 0) + 1);
  }
  for (const entry of ranked) if (keep.size < FOLD) keep.add(entry);
  return items.filter((entry) => keep.has(entry));
}

/* A thin bar of the decade's subjects, in their colours: film-heavy, music-heavy
   or political at a glance. */
function mix(items) {
  const counts = new Map();
  items.forEach((entry) => counts.set(entry.category, (counts.get(entry.category) ?? 0) + 1));
  const parts = [...counts].sort((a, b) => b[1] - a[1]);
  const label = parts.map(([key, count]) => `${CATEGORIES[key]?.label ?? key} ${count}`).join(', ');
  return `<span class="dk-mix" role="img" aria-label="${escape(label)}">${parts.map(([key, count]) =>
    `<i style="flex:${count}; background:var(--c-${key})" title="${escape(CATEGORIES[key]?.label ?? key)}: ${count}"></i>`).join('')}</span>`;
}

function renderTimeline(entries) {
  const shown = entries.filter(matches);
  const decades = new Map();
  for (const entry of shown) {
    const key = decadeKey(decadeOf(entry));
    if (!decades.has(key)) decades.set(key, []);
    decades.get(key).push(entry);
  }
  $('dkCount').textContent = shown.length === entries.length
    ? `${entries.length} punkter`
    : `${shown.length} af ${entries.length} punkter`;
  $('dkTimeline').innerHTML = shown.length ? [...decades].map(([decade, items]) => {
    const list = visible(items, decade);
    const hidden = items.length - list.length;
    const isOpen = opened.has(String(decade)) && !filtering() && items.length > FOLD + 2;
    return `<section class="dk-decade era-${eraOf(decade)}" id="d-${decade}" data-decade="${decade}">
      <header class="dk-decade-head">
        <h3 class="dk-decade-title">${decadeName(decade)}</h3>
        <p class="dk-decade-meta"><b>${items.length}</b> ${items.length === 1 ? 'punkt' : 'punkter'}</p>
        ${mix(items)}
      </header>
      <ol class="dk-cards">${list.map(card).join('')}</ol>
      ${hidden ? `<button type="button" class="dk-more" data-open="${decade}">Vis alle ${items.length} fra ${decadeName(decade).toLowerCase()} <small>${hidden} mere</small></button>` : ''}
      ${isOpen ? `<button type="button" class="dk-more less" data-close="${decade}">Vis færre fra ${decadeName(decade).toLowerCase()}</button>` : ''}
    </section>`;
  }).join('')
    : `<p class="dk-empty">Intet matcher. <button type="button" id="dkReset">Nulstil filtrene</button></p>`;
  document.getElementById('dkReset')?.addEventListener('click', reset);

  // The decade rail shows how the filtered entries spread over time, so a
  // filter for "Sport" or "Syng med" draws its own shape before you scroll.
  const all = [...new Set(entries.map((entry) => decadeKey(decadeOf(entry))))].sort((a, b) => a - b);
  const most = Math.max(1, ...all.map((decade) => decades.get(decade)?.length ?? 0));
  $('dkRail').innerHTML = all.map((decade) => {
    const count = decades.get(decade)?.length ?? 0;
    return `<button type="button" data-decade="${decade}" ${count ? '' : 'disabled'} aria-label="${decadeName(decade)}, ${count} punkter">
      <i style="--h:${Math.round((count / most) * 100)}%"></i><span>${decade < 1900 ? 'Før' : decade}</span>
    </button>`;
  }).join('');
  $('dkRailCount').textContent = $('dkCount').textContent;
  follow();
}

/* One pass per frame on scroll: which chapter is being read, which decade
   inside the timeline, how far down the page, and so which backdrop. */
function follow() {
  const bar = $('dkBar').getBoundingClientRect().bottom;
  const line = bar + innerHeight * 0.3;
  let chapter = 'start';
  document.querySelectorAll('main > section[data-era]').forEach((section) => {
    if (section.getBoundingClientRect().top < line) chapter = section.id;
  });
  let decade = null;
  const railLine = Math.max($('dkDecades').getBoundingClientRect().bottom + 40, innerHeight * 0.4);
  document.querySelectorAll('.dk-decade').forEach((section) => {
    if (section.getBoundingClientRect().top < railLine) decade = section.dataset.decade;
  });

  const section = document.getElementById(chapter);
  const era = section?.dataset.era === 'decade' ? eraOf(Number(decade ?? 1890)) : section?.dataset.era;
  scene.set(era ?? 'dawn');

  $('dkChapters').querySelectorAll('a').forEach((link) => {
    const here = link.hash === `#${chapter}`;
    if (here && !link.classList.contains('here')) {
      const nav = $('dkChapters');
      if (nav.scrollWidth > nav.clientWidth) nav.scrollTo({ left: link.offsetLeft - nav.clientWidth / 2 + link.offsetWidth / 2, behavior: still.matches ? 'auto' : 'smooth' });
    }
    link.classList.toggle('here', here);
    if (here) link.setAttribute('aria-current', 'true'); else link.removeAttribute('aria-current');
  });
  document.body.classList.toggle('at-top', scrollY < innerHeight * 0.45);
  const max = document.documentElement.scrollHeight - innerHeight;
  $('dkProgress').style.transform = `scaleX(${max > 0 ? Math.min(1, scrollY / max).toFixed(4) : 0})`;

  const rail = $('dkRail');
  rail.querySelectorAll('button').forEach((button) => {
    const here = chapter === 'tidslinjen' && button.dataset.decade === decade;
    if (here && !button.classList.contains('here') && rail.scrollWidth > rail.clientWidth) {
      // Keep the decade being read in view on a narrow rail, without moving the page.
      rail.scrollTo({ left: button.offsetLeft - rail.clientWidth / 2 + button.offsetWidth / 2, behavior: still.matches ? 'auto' : 'smooth' });
    }
    button.classList.toggle('here', here);
    if (here) button.setAttribute('aria-current', 'true'); else button.removeAttribute('aria-current');
  });
}

function renderChips() {
  $('dkCats').innerHTML = Object.entries(CATEGORIES).map(([key, cat]) => `
    <button type="button" class="dk-chip" data-cat="${key}" aria-pressed="${state.cats.has(key)}" style="--cat:var(--c-${key})">${icon(key)}${cat.label}</button>`).join('');
  $('dkLayers').innerHTML = Object.entries(LAYERS).map(([key, label]) => `
    <button type="button" class="dk-chip dk-layer-chip ${key}" data-layer="${key}" aria-pressed="${state.layers.has(key)}">${label}</button>`).join('');
}

let entries = [];
function update() {
  writeHash();
  renderChips();
  renderTimeline(entries);
}
function reset() {
  state.q = '';
  state.cats.clear();
  state.layers.clear();
  $('dkQuery').value = '';
  update();
}

function jumpTo(id) {
  if (filtering()) reset();
  const entry = entries.find((item) => item.id === id);
  if (entry && !document.getElementById(`e-${id}`)) {
    opened.add(String(decadeKey(decadeOf(entry))));
    renderTimeline(entries);
  }
  const target = document.getElementById(`e-${id}`);
  if (!target) return;
  target.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'center' });
  target.classList.remove('flash');
  void target.offsetWidth;
  target.classList.add('flash');
}

function findPerson(name) {
  state.q = name;
  state.cats.clear();
  state.layers.clear();
  $('dkQuery').value = name;
  update();
  $('tidslinjen').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' });
}

/* ---------- the rest of the page ---------- */

function renderHero(data) {
  const counts = { V: 0, M: 0, '?': 0 };
  data.entries.forEach((entry) => { counts[entry.verified] = (counts[entry.verified] ?? 0) + 1; });
  const sources = new Set(data.entries.flatMap((entry) => entry.sources ?? []));
  const share = Math.round((counts.V / data.entries.length) * 100);
  $('dkTrust').innerHTML = `
    <div class="dk-trust-meter" role="img" aria-label="${counts.V} af ${data.entries.length} punkter på tidslinjen er efterprøvet">
      <i style="--p:${share}%"></i>
    </div>
    <p><b>${counts.V} af ${data.entries.length}</b> punkter på tidslinjen er efterprøvet mod ${sources.size} kilder, du selv kan åbne.
    ${counts.M ? `${counts.M} er ikke slået efter endnu og er mærket.` : 'Lister længere nede, der ikke er slået efter endnu, er mærket.'}
    <a href="#kilder">Se, hvor kilderne er uenige →</a></p>`;
}

function renderChapters(data) {
  $('dkChapters').innerHTML = CHAPTERS.map((chapter) =>
    `<a href="#${chapter.id}">${escape(chapter.label)}</a>`).join('');
  // Kilder is reached from the trust note right above the index instead.
  $('dkIndex').innerHTML = CHAPTERS.filter((chapter) => chapter.id !== 'kilder').map((chapter, index) => `
    <a href="#${chapter.id}" style="--d:${(index * 0.04).toFixed(2)}s">
      <span class="dk-index-icon">${icon(chapter.icon)}</span>
      <b>${escape(chapter.label)}</b>
      <small>${escape(chapter.sub(data))}</small>
    </a>`).join('');
  // Every chapter ends by pointing at the next, so the page reads on without
  // a trip back to the top.
  CHAPTERS.forEach((chapter, index) => {
    const next = CHAPTERS[index + 1];
    const section = document.getElementById(chapter.id);
    if (!section || section.querySelector(':scope > .dk-next')) return;
    section.insertAdjacentHTML('beforeend', next
      ? `<a class="dk-next" href="#${next.id}"><span>Næste kapitel</span><b>${icon(next.icon)}${escape(next.label)}</b><small>${escape(next.sub(data))}</small><i aria-hidden="true">→</i></a>`
      : `<a class="dk-next" href="./"><span>Det var Danmark ud over SIRI</span><b>${icon('star')}Tilbage til Félag</b><small>Og videre med træningen til prøven</small><i aria-hidden="true">→</i></a>`);
  });
}

function renderMust(data) {
  $('dkMust').innerHTML = data.catalogs.mustSee.map((item, index) => `
    <li style="--d:${index * 0.06}s">
      <button type="button" data-ref="${escape(item.ref)}">
        <span class="dk-must-n">${index + 1}</span>
        <span class="dk-must-year">${escape(item.year)}</span>
        <b>${escape(item.title)}</b>
        ${item.alt ? `<small>eller ${escape(item.alt)}</small>` : ''}
        <span class="dk-must-why">${escape(item.why)}</span>
        <span class="dk-must-go">Se på tidslinjen →</span>
      </button>
    </li>`).join('');
}

function renderBox(data) {
  const rows = [...data.catalogs.boxOffice].sort((a, b) => (b.high ?? b.low) - (a.high ?? a.low));
  const top = Math.max(...rows.map((row) => row.high ?? row.low));
  $('dkBox').innerHTML = rows.map((row, index) => {
    const low = (row.low / top) * 100;
    const high = ((row.high ?? row.low) / top) * 100;
    const figure = row.high ? `${number(row.low)}-${number(row.high)}` : `${row.note === 'over 1 mio.' ? 'over ' : row.note === 'ca.' ? 'ca. ' : ''}${number(row.low)}`;
    const olsen = row.title.startsWith('Olsen-band');
    return `<li class="${olsen ? 'olsen' : ''}" style="--low:${low.toFixed(1)}%; --high:${high.toFixed(1)}%; --d:${(index * 0.03).toFixed(2)}s">
      <span class="dk-bar-label"><b>${escape(row.title)}</b><small>${row.year}</small></span>
      <span class="dk-bar-track" aria-hidden="true"><i class="low"></i><i class="high"></i></span>
      <span class="dk-bar-value">${figure}${row.note === 'skøn' ? ' <small>skøn</small>' : ''}</span>
    </li>`;
  }).join('') + '<li class="dk-bar-legend"><span><i class="olsen"></i>Olsen-banden</span><span><i></i>Andre danske film</span></li>';
}

function renderSing(data) {
  const sing = data.catalogs.singAlong;
  $('dkSing').innerHTML = `
    <article class="dk-panel dk-panel-wide">
      <h3>Danmarks top 100 ${badge('V')}</h3>
      <ol class="dk-ranks">${sing.top100.map(([rank, song, artist]) => `<li><b>${rank}</b><span>${escape(song)}<small>${escape(artist)}</small></span></li>`).join('')}</ol>
      <p class="dk-note">${escape(sing.top100Note)}</p>
    </article>
    <article class="dk-panel">
      <h3>Karaoke og julefrokost ${badge('V')}</h3>
      <dl class="dk-karaoke">${sing.karaoke.map(([artist, songs]) => `<dt>${escape(artist)}</dt><dd>${songs.map(escape).join(' · ')}</dd>`).join('')}</dl>
    </article>
    <article class="dk-panel">
      <h3>Fra Højskolesangbogen ${badge('V')}</h3>
      <ul class="dk-list">${sing.hojskole.map((song) => `<li>${escape(song)}</li>`).join('')}</ul>
      <p class="dk-note">${escape(sing.hojskoleNote)}</p>
      <h4>Til jul</h4>
      <ul class="dk-list">${sing.christmas.map(([song, flag]) => `<li>${escape(song)} ${badge(flag)}</li>`).join('')}</ul>
    </article>`;
}

function renderStream(data) {
  const stream = data.catalogs.streaming;
  const top = Math.max(...stream.global.map(([, value]) => value));
  $('dkStream').innerHTML = `
    <article class="dk-panel">
      <h3>Spotify Wrapped 2026 · kunstnere ${badge('V')}</h3>
      <ol class="dk-ranks compact">${stream.artists.map((artist, index) => `<li><b>${index + 1}</b><span>${escape(artist)}</span></li>`).join('')}</ol>
    </article>
    <article class="dk-panel">
      <h3>Spotify Wrapped 2026 · sange ${badge('V')}</h3>
      <ol class="dk-ranks compact">${stream.songs.map(([song, artist], index) => `<li><b>${index + 1}</b><span>${escape(song)}<small>${escape(artist)}</small></span></li>`).join('')}</ol>
      <p class="dk-note">${escape(stream.note)}</p>
    </article>
    <article class="dk-panel dk-panel-wide">
      <h3>Danske navne i verden · månedlige lyttere på Spotify ${badge('V')}</h3>
      <ol class="dk-mini-bars">${stream.global.map(([artist, value]) => `<li style="--w:${((value / top) * 100).toFixed(1)}%"><span>${escape(artist)}</span><i aria-hidden="true"></i><b>${String(value).replace('.', ',')} mio.</b></li>`).join('')}</ol>
    </article>`;
}

function renderPeople(data, decade) {
  const decades = Object.keys(data.catalogs.people);
  const current = decade ?? decades.at(-1);
  $('dkPeopleTabs').innerHTML = decades.map((key) => `
    <button type="button" role="tab" data-decade="${key}" aria-selected="${key === current}">${key}'erne</button>`).join('');
  $('dkPeople').innerHTML = `<p class="dk-panel-flag">${badge('M')} Listerne er ikke slået efter som helhed. Navne, der også står på tidslinjen, er efterprøvet dér.</p>
    <ol class="dk-names">${data.catalogs.people[current].map((name, index) => `<li style="--d:${index * 0.03}s"><button type="button" data-person="${escape(name)}"><b>${index + 1}</b>${escape(name)}</button></li>`).join('')}</ol>`;
  // The newest decade opens first and sits at the far end of the row; bring
  // it into view without moving the page.
  const tabs = $('dkPeopleTabs');
  const chosen = tabs.querySelector('[aria-selected="true"]');
  if (chosen) tabs.scrollLeft = chosen.offsetLeft + chosen.offsetWidth - tabs.clientWidth + 8;
}

function renderYear(data) {
  $('dkYear').innerHTML = data.catalogs.year.map((item, index) => `
    <li style="--d:${index * 0.05}s">
      <time>${escape(item.when)}</time>
      <b>${escape(item.title)}</b>
      <span class="dk-year-what">${escape(item.what)}</span>
      <span class="dk-year-meta">${badge(item.v)}${item.source ? `<a class="dk-src" href="${escape(item.source)}" target="_blank" rel="noopener">${escape(host(item.source))}</a>` : ''}</span>
    </li>`).join('');
  $('dkTalk').innerHTML = `<h3>Når samtalen går i stå ${badge('M')}</h3>
    <p>${data.catalogs.smalltalk.map((topic) => `<span>${escape(topic)}</span>`).join('')}</p>`;
}

function renderDesign(data) {
  $('dkDesign').innerHTML = `
    <article class="dk-panel dk-panel-wide">
      <h3>Klassikerne</h3>
      <ul class="dk-designers">${data.catalogs.design.map((item) => `<li><b>${escape(item.name)}</b><span>${escape(item.what)}</span>${badge(item.v)}</li>`).join('')}</ul>
    </article>
    ${data.catalogs.brands.map((group) => `<article class="dk-panel">
      <h3>${escape(group.group)} ${badge(group.v)}</h3>
      <p class="dk-tags">${group.items.map((item) => `<span>${escape(item)}</span>`).join('')}</p>
    </article>`).join('')}`;
}

function renderFood(data) {
  const michelin = data.catalogs.michelin;
  const rows = (list) => list.map(([name, where, note]) => `<li><b>${escape(name)}</b><span>${escape(where)}${note ? ` · ${escape(note)}` : ''}</span></li>`).join('');
  $('dkFood').innerHTML = `
    <article class="dk-panel dk-michelin dk-panel-wide">
      <h3>Michelin 2026 ${badge('V')}</h3>
      <div class="dk-stars">
        <div><h4><span aria-hidden="true">✶✶✶</span> Tre stjerner</h4><ul>${rows(michelin.three)}</ul></div>
        <div><h4><span aria-hidden="true">✶✶</span> To stjerner</h4><ul>${rows(michelin.two)}</ul></div>
      </div>
      <p class="dk-note">${escape(michelin.note)} <a href="${escape(michelin.source)}" target="_blank" rel="noopener">${escape(host(michelin.source))}</a></p>
    </article>
    ${data.catalogs.food.map((group) => `<article class="dk-panel">
      <h3>${escape(group.group)} ${badge(group.v)}</h3>
      <p class="dk-tags">${group.items.map((item) => `<span>${escape(item)}</span>`).join('')}</p>
    </article>`).join('')}`;
}

function renderPlaces(data) {
  $('dkPlaces').innerHTML = data.catalogs.places.map((region) => `
    <article class="dk-panel">
      <h3>${escape(region.region)}</h3>
      <ul class="dk-place-list">${region.items.map(([name, flag]) => `<li><span>${escape(name)}</span>${badge(flag)}</li>`).join('')}</ul>
    </article>`).join('');
}

function renderConflicts(data) {
  $('dkConflicts').innerHTML = data.catalogs.conflicts.map((line) => `<li>${escape(line)}</li>`).join('');
}

/* ---------- boot ---------- */

async function main() {
  const response = await fetch('./data/danmark.json');
  if (!response.ok) throw new Error('Mangler data/danmark.json');
  const data = await response.json();
  entries = data.entries;
  readHash();
  $('dkQuery').value = state.q;

  scene.mount($('dkScene'));
  renderHero(data);
  renderChapters(data);
  renderMust(data);
  update();
  renderBox(data);
  renderSing(data);
  renderStream(data);
  renderPeople(data);
  renderYear(data);
  renderDesign(data);
  renderFood(data);
  renderPlaces(data);
  renderConflicts(data);

  let frame = 0;
  const soon = () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(follow);
  };
  addEventListener('scroll', soon, { passive: true });
  // The bar grows a second row on a phone; everything pinned below it, and
  // every jump to an anchor, has to know how tall it really is.
  new ResizeObserver(() => {
    document.documentElement.style.setProperty('--bar-h', `${$('dkBar').offsetHeight}px`);
    soon();
  }).observe($('dkBar'));
  $('dkTimeline').addEventListener('click', (event) => {
    const more = event.target.closest('[data-open]')?.dataset.open;
    const less = event.target.closest('[data-close]')?.dataset.close;
    if (more) {
      opened.add(more);
      renderTimeline(entries);
      document.querySelector(`[data-close="${more}"]`)?.focus({ preventScroll: true });
    }
    if (less) {
      opened.delete(less);
      renderTimeline(entries);
      document.getElementById(`d-${less}`)?.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
    }
  });
  $('dkToFilters').addEventListener('click', () => {
    $('dkControls').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
    setTimeout(() => $('dkQuery').focus({ preventScroll: true }), still.matches ? 0 : 400);
  });

  let typing = null;
  $('dkQuery').addEventListener('input', (event) => {
    clearTimeout(typing);
    typing = setTimeout(() => { state.q = event.target.value.trim(); update(); }, 120);
  });
  $('dkCats').addEventListener('click', (event) => {
    const key = event.target.closest('[data-cat]')?.dataset.cat;
    if (!key) return;
    state.cats.has(key) ? state.cats.delete(key) : state.cats.add(key);
    update();
  });
  $('dkLayers').addEventListener('click', (event) => {
    const key = event.target.closest('[data-layer]')?.dataset.layer;
    if (!key) return;
    state.layers.has(key) ? state.layers.delete(key) : state.layers.add(key);
    update();
  });
  $('dkRail').addEventListener('click', (event) => {
    const decade = event.target.closest('[data-decade]')?.dataset.decade;
    document.getElementById(`d-${decade}`)?.scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth', block: 'start' });
  });
  $('dkMust').addEventListener('click', (event) => {
    const ref = event.target.closest('[data-ref]')?.dataset.ref;
    if (ref) jumpTo(ref);
  });
  document.addEventListener('click', (event) => {
    const person = event.target.closest('[data-person]')?.dataset.person;
    if (person) findPerson(person);
  });
  $('dkPeopleTabs').addEventListener('click', (event) => {
    const decade = event.target.closest('[data-decade]')?.dataset.decade;
    if (decade) renderPeople(data, decade);
  });
  addEventListener('hashchange', () => {
    readHash();
    $('dkQuery').value = state.q;
    renderChips();
    renderTimeline(entries);
  });
  addEventListener('keydown', (event) => {
    if (event.key !== '/' || event.target.closest('input, textarea')) return;
    event.preventDefault();
    $('dkQuery').focus();
    $('tidslinjen').scrollIntoView({ behavior: still.matches ? 'auto' : 'smooth' });
  });
}

main().catch((error) => {
  $('dkTimeline').innerHTML = `<p class="dk-empty">Siden kunne ikke indlæses: ${escape(error.message)}</p>`;
});
