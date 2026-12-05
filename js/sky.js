/* Stjernehimlen · the material as a night sky.

   Every question SIRI has drawn from the læremateriale is a star, set in the
   constellation of its hall and clustered with the others from the same stretch
   of the book. A star's size is how often it has been asked. Its light is what
   this learner has done with it, read from the same review record the daily
   revisit uses:

     dark   not met yet
     ember  answered wrong last time
     lit    answered right
     gold   answered right on three separate days in a row

   Nothing is estimated. The picture fills in as the learner works, which is
   the point: four hundred facts are hard to feel, a sky lighting up is not.

   Layout is deterministic, seeded by question id, so the sky never reshuffles
   between visits and a star stays where it was learned. */
import { hash, rng } from './random.js';

const GOLDEN = Math.PI * (3 - Math.sqrt(5));
const NS = 'http://www.w3.org/2000/svg';

const escape = (text) => String(text ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export const lightOf = (entry) => !entry ? 'dark'
  : !entry.correct ? 'ember'
  : (entry.step ?? 0) >= 2 ? 'gold'
  : 'lit';

/** Prim's minimum spanning tree: the shortest lines that join a cluster. */
function spanning(points) {
  if (points.length < 2) return [];
  const inTree = new Set([0]);
  const edges = [];
  while (inTree.size < points.length) {
    let best = null;
    for (const a of inTree) {
      for (let b = 0; b < points.length; b++) {
        if (inTree.has(b)) continue;
        const d = (points[a].x - points[b].x) ** 2 + (points[a].y - points[b].y) ** 2;
        if (!best || d < best.d) best = { a, b, d };
      }
    }
    inTree.add(best.b);
    edges.push([points[best.a], points[best.b]]);
  }
  return edges;
}

export function createSky({ state, $, halls, usable, onReadHall }) {
  let pinned = null;

  const layout = (columns) => {
    const rows = Math.ceil(halls.length / columns);
    const cell = { w: 400, h: columns === 3 ? 360 : 400 };
    const width = cell.w * columns;
    const height = cell.h * rows;
    const stars = [];
    const lines = [];
    const labels = [];
    halls.forEach((hall, h) => {
      const cx = (h % columns) * cell.w + cell.w / 2;
      const cy = Math.floor(h / columns) * cell.h + cell.h / 2 - 22;
      const sagas = (state.sagas ?? []).filter((saga) => saga.chapter === hall.chapter)
        .map((saga) => saga.questions.map((id) => state.bankById.get(id)).filter((q) => q && usable(q)))
        .filter((group) => group.length);
      const total = sagas.reduce((sum, group) => sum + group.length, 0);
      const reach = 128;
      let lit = 0;
      sagas.forEach((group, s) => {
        // Settlements spiral out from the hall's centre; the biggest sit inside.
        const t = (s + 0.5) / sagas.length;
        const sr = reach * 0.78 * Math.sqrt(t);
        const sx = cx + Math.cos(s * GOLDEN + h) * sr;
        const sy = cy + Math.sin(s * GOLDEN + h) * sr * 0.86;
        const spread = Math.min(46, 9 + Math.sqrt(group.length) * 8.5);
        const placed = group.map((question, k) => {
          const random = rng(hash(question.id));
          const r = spread * Math.sqrt((k + 0.5) / group.length);
          const a = k * GOLDEN + random() * 0.9;
          const light = lightOf(state.review?.[question.id]);
          if (light === 'lit' || light === 'gold') lit++;
          const star = {
            question, hall, light,
            x: sx + Math.cos(a) * r + (random() - 0.5) * 6,
            y: sy + Math.sin(a) * r + (random() - 0.5) * 6,
            size: (1.7 + Math.min(question.seen.length - 1, 3) * 1.05) * (columns === 2 ? 1.5 : 1),
            delay: (h * 0.12 + random() * 0.6).toFixed(2),
          };
          stars.push(star);
          return star;
        });
        spanning(placed).forEach(([a, b]) => lines.push({ a, b, hall }));
      });
      labels.push({ hall, x: cx, y: cy + reach + 16, lit, total });
    });
    return { width, height, stars, lines, labels };
  };

  const dust = (width, height) => {
    const random = rng(1844);
    return Array.from({ length: Math.round((width * height) / 5200) }, () =>
      `<circle cx="${(random() * width).toFixed(1)}" cy="${(random() * height).toFixed(1)}" r="${(random() * 0.9 + 0.2).toFixed(2)}" opacity="${(random() * 0.35 + 0.08).toFixed(2)}"/>`).join('');
  };

  const card = (star, x, y, pin) => {
    const box = $('skyCard');
    const q = star.question;
    const met = star.light !== 'dark';
    const word = { dark: 'Ikke mødt endnu', ember: 'Forkert sidst', lit: 'Rigtigt besvaret', gold: 'Sidder fast · rigtigt tre dage i træk' }[star.light];
    box.innerHTML = `
      <p class="sky-card-hall" style="--accent:var(${star.hall.accent})">Hal ${star.hall.numeral} · ${escape(star.hall.da)}</p>
      <p class="sky-card-q">${q.q}</p>
      <p class="sky-card-state ${star.light}"><i aria-hidden="true"></i>${word} · stillet ${q.seen.length === 1 ? 'én gang' : `${q.seen.length} gange`}</p>
      ${pin ? `<details class="sky-card-more"${met ? ' open' : ''}>
        <summary>${met ? 'Svar og forklaring' : 'Vis svar og forklaring'}</summary>
        <p class="sky-card-a">${q.answer}</p>
        ${q.explain ? `<p class="sky-card-why">${q.explain}</p>` : ''}
      </details>
      <button class="sky-card-read" type="button" data-read="${star.hall.chapter}">Læs sagaen om ${escape(star.hall.da.startsWith('Danmark') ? star.hall.da : star.hall.da.replace(/^./, (c) => c.toLowerCase()))} →</button>` : '<p class="sky-card-hint">Klik for svar og forklaring</p>'}`;
    box.hidden = false;
    box.classList.toggle('pinned', pin);
    const host = $('skyChart').getBoundingClientRect();
    const width = Math.min(340, host.width - 16);
    box.style.width = `${width}px`;
    const left = Math.max(8, Math.min(x - host.left + 14, host.width - width - 8));
    const room = host.height - (y - host.top);
    box.style.left = `${left}px`;
    box.style.top = room < 260 ? 'auto' : `${y - host.top + 14}px`;
    box.style.bottom = room < 260 ? `${host.height - (y - host.top) + 14}px` : 'auto';
  };

  // Read from the window, not the chart: the view may still be mid-transition
  // and zero wide when the first frame asks.
  const shapeFor = () => (innerWidth < 700 ? 2 : 3);

  const render = () => {
    const chart = $('skyChart');
    const columns = shapeFor();
    shape = columns;
    const { width, height, stars, lines, labels } = layout(columns);
    const sure = stars.filter((star) => star.light === 'gold').length;
    const lit = stars.filter((star) => star.light === 'lit').length;
    const ember = stars.filter((star) => star.light === 'ember').length;
    $('skySummary').innerHTML = `
      <span class="gold"><b>${sure}</b>sidder fast</span>
      <span class="lit"><b>${lit}</b>lyser</span>
      <span class="ember"><b>${ember}</b>gløder rødt</span>
      <span class="dark"><b>${stars.length - sure - lit - ember}</b>venter</span>`;
    chart.innerHTML = `
      <svg class="sky-svg${columns === 2 ? ' narrow' : ''}" viewBox="0 0 ${width} ${height}" role="img" aria-label="Stjernehimlen: ${stars.length} spørgsmål fra lærematerialet, ${sure + lit} besvaret rigtigt, ${ember} forkert sidst.">
        <defs>
          <radialGradient id="skyGlow"><stop offset="0" stop-color="#f6d48b" stop-opacity=".9"/><stop offset="1" stop-color="#f6d48b" stop-opacity="0"/></radialGradient>
          <radialGradient id="skyNebula"><stop offset="0" stop-color="#3a5a78" stop-opacity=".35"/><stop offset="1" stop-color="#3a5a78" stop-opacity="0"/></radialGradient>
        </defs>
        <g class="sky-dust" aria-hidden="true">${dust(width, height)}</g>
        ${labels.map((label) => `<ellipse class="sky-nebula" cx="${label.x}" cy="${label.y - 150}" rx="175" ry="150" fill="url(#skyNebula)"/>`).join('')}
        <g class="sky-lines">${lines.map(({ a, b, hall }) => {
          const on = a.light !== 'dark' && b.light !== 'dark';
          return `<line x1="${a.x.toFixed(1)}" y1="${a.y.toFixed(1)}" x2="${b.x.toFixed(1)}" y2="${b.y.toFixed(1)}" class="${on ? 'on' : ''}" style="--accent:var(${hall.accent})"/>`;
        }).join('')}</g>
        <g class="sky-stars">${stars.map((star, index) => `
          <g class="star ${star.light}" data-i="${index}" style="--delay:${star.delay}s">
            ${star.light === 'gold' ? `<circle class="halo" cx="${star.x.toFixed(1)}" cy="${star.y.toFixed(1)}" r="${(star.size * 4.2).toFixed(1)}" fill="url(#skyGlow)"/>` : ''}
            <circle class="core" cx="${star.x.toFixed(1)}" cy="${star.y.toFixed(1)}" r="${star.size.toFixed(2)}"/>
            <circle class="hit" cx="${star.x.toFixed(1)}" cy="${star.y.toFixed(1)}" r="${columns === 2 ? 14 : 9}"/>
          </g>`).join('')}</g>
        <g class="sky-labels">${labels.map((label) => `
          <text x="${label.x}" y="${label.y}" class="numeral" style="--accent:var(${label.hall.accent})">${label.hall.numeral}</text>
          <text x="${label.x}" y="${label.y + (columns === 2 ? 32 : 22)}" class="name">${escape(label.hall.da)}</text>
          <text x="${label.x}" y="${label.y + (columns === 2 ? 58 : 40)}" class="count">${label.lit} af ${label.total} lyser</text>`).join('')}</g>
      </svg>`;
    chart._stars = stars;
    $('skyHalls').innerHTML = labels.map((label) => `
      <button type="button" data-read="${label.hall.chapter}" style="--accent:var(${label.hall.accent}); --p:${Math.round((label.lit / label.total) * 100)}%">
        <b>${label.hall.numeral}</b><span>${escape(label.hall.da)}<small>${label.lit} af ${label.total} lyser</small></span><i aria-hidden="true"></i>
      </button>`).join('');
    $('skyCard').hidden = true;
    pinned = null;
  };

  const starAt = (event) => {
    const group = event.target.closest?.('.star');
    return group ? $('skyChart')._stars?.[Number(group.dataset.i)] : null;
  };

  const chart = $('skyChart');
  chart.addEventListener('pointermove', (event) => {
    if (pinned || event.pointerType === 'touch') return;
    const star = starAt(event);
    if (star) card(star, event.clientX, event.clientY, false);
    else $('skyCard').hidden = true;
  });
  chart.addEventListener('pointerleave', () => { if (!pinned) $('skyCard').hidden = true; });
  chart.addEventListener('click', (event) => {
    if (event.target.closest('.sky-card')) return;
    const star = starAt(event);
    if (!star) {
      pinned = null;
      $('skyCard').hidden = true;
      return;
    }
    pinned = star;
    card(star, event.clientX, event.clientY, true);
  });
  const readHall = (event) => {
    const button = event.target.closest('[data-read]');
    if (!button) return;
    const hall = halls.find((item) => item.chapter === Number(button.dataset.read));
    if (hall) onReadHall(hall);
  };
  $('skyCard').addEventListener('click', readHall);
  $('skyHalls').addEventListener('click', readHall);
  // Only a change of shape redraws: phones fire resize as the address bar
  // slides, and redrawing then would drop a star the learner just opened.
  let shape = null;
  addEventListener('resize', () => {
    if ($('viewSky').hidden) return;
    const next = shapeFor();
    if (next !== shape) render();
  }, { passive: true });

  return { render };
}
