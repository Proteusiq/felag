/* Danmark, årti for årti · Ud over SIRI.

   A culture and history timeline for someone new to Denmark: what Danes watch,
   sing along to, are proud of and talk about. It is deliberately kept apart
   from Félag's exam material. Every timeline entry carries a verification
   flag and the sources it was checked against; catalogue items that have not
   been looked up yet say so on their face. The page reads one written data
   file, data/danmark.json, and calls nothing outside the site. */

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
const BADGE = {
  V: ['v', 'Kilde'],
  M: ['m', 'Ikke efterprøvet'],
  '?': ['q', 'Skal tjekkes'],
};
const MONTHS = ['januar', 'februar', 'marts', 'april', 'maj', 'juni', 'juli', 'august', 'september', 'oktober', 'november', 'december'];

const icon = (key, className = 'dk-icon') =>
  `<svg class="${className}" viewBox="0 0 24 24" fill="none" aria-hidden="true">${CATEGORIES[key]?.icon ?? ''}</svg>`;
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
  return `<li class="dk-entry" id="e-${entry.id}" style="--cat:var(--c-${entry.category})">
    <span class="dk-dot" aria-hidden="true">${icon(entry.category)}</span>
    <article>
      <header>
        <time datetime="${escape(entry.date)}">${escape(when(entry))}</time>
        <span class="dk-cat">${cat.label}</span>
        ${badge(entry.verified)}
      </header>
      <h3>${escape(entry.title)}${entry.en ? ` <span class="dk-en">(${escape(entry.en)})</span>` : ''}</h3>
      ${repeats(entry) ? '' : `<p>${escape(entry.summary)}</p>`}
      ${entry.metrics ? `<p class="dk-metrics">${escape(entry.metrics)}</p>` : ''}
      ${entry.conflict ? `<p class="dk-conflict"><b>Kilder er uenige:</b> ${escape(entry.conflict)}</p>` : ''}
      ${entry.people?.length ? `<p class="dk-people-chips">${entry.people.map((person) => `<button type="button" data-person="${escape(person)}">${escape(person)}</button>`).join('')}</p>` : ''}
      <footer>
        ${(entry.layers ?? []).filter((layer) => LAYERS[layer]).map((layer) => `<span class="dk-layer ${layer}">${LAYERS[layer]}</span>`).join('')}
        ${sources.length
          ? `<span class="dk-sources">${sources.map((url) => `<a href="${escape(url)}" target="_blank" rel="noopener">${escape(host(url))}</a>`).join('')}</span>`
          : entry.source_hint ? `<span class="dk-sources"><span>${escape(entry.source_hint)}</span></span>` : ''}
      </footer>
    </article>
  </li>`;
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
  $('dkTimeline').innerHTML = shown.length ? [...decades].map(([decade, items]) => `
    <section class="dk-decade" id="d-${decade}" data-decade="${decade}">
      <h3 class="dk-decade-title"><span>${decadeName(decade)}</span><small>${items.length} ${items.length === 1 ? 'punkt' : 'punkter'}</small></h3>
      <ol>${items.map(card).join('')}</ol>
    </section>`).join('')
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
  markDecade();
}

/* The decade being read is the last one whose heading has passed the rail. */
function markDecade() {
  const line = $('dkDecades').getBoundingClientRect().bottom + 40;
  let current = null;
  document.querySelectorAll('.dk-decade').forEach((section) => {
    if (section.getBoundingClientRect().top < line) current = section.dataset.decade;
  });
  const rail = $('dkRail');
  rail.querySelectorAll('button').forEach((button) => {
    const here = button.dataset.decade === current;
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
  if (state.q || state.cats.size || state.layers.size) reset();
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
    ${counts.M ? `${counts.M} er ikke slået efter endnu og er mærket.` : 'Lister længere nede, der ikke er slået efter endnu, er mærket.'}</p>`;
  const first = Math.min(...data.entries.map((entry) => Number(entry.date.slice(0, 4))));
  $('dkStats').innerHTML = [
    [data.entries.length, 'punkter'],
    [new Set(data.entries.map((entry) => entry.category)).size, 'emner'],
    [`${new Date().getFullYear() - first}`, 'års historie'],
    [data.catalogs.boxOffice.length, 'billetkonger'],
  ].map(([value, label]) => `<span><b>${value}</b>${label}</span>`).join('');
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

  renderHero(data);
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
  addEventListener('scroll', () => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(markDecade);
  }, { passive: true });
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
