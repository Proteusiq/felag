/* Authored Fortællinger are data. This module turns that data into the story
   mode, the river of time, the codex of cards and the reading view; app.js
   keeps navigation, persistence and DOM ownership. */

const escape = (text) => String(text ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

export function mode(story, bankById, usable) {
  return {
    id: `story-${story.id}`,
    da: story.title,
    accent: '--astrid',
    story,
    build: () => story.questions
      .map((id) => bankById.get(id))
      .filter((question) => question && usable(question)),
  };
}

/* The years a story covers, read from its own dated moments. "Ca. 955–80"
   and "5. maj 1945 / foråret 1946" both carry their years as digits, so only
   three- and four-digit numbers in a plausible range count. A story told in
   steps rather than dates (Hvem hjælper dig) has no span and is placed in the
   present, which is what it describes. */
export function span(story) {
  const years = story.moments.flatMap((moment) => {
    const text = String(moment.year);
    // "1978–82" and "955–80" end in the same century they start in; the
    // short end is completed from the start, or the span stops short.
    const ranges = [...text.matchAll(/(\d{3,4})\s*[–-]\s*(\d{2,4})\b/g)].map(([, start, end]) => {
      const from = Number(start);
      const to = end.length >= start.length ? Number(end) : Number(start.slice(0, start.length - end.length) + end);
      return [from, to < from ? to + 100 : to];
    });
    return [...ranges.flat(), ...(text.match(/\d{3,4}/g) ?? []).map(Number)];
  }).filter((year) => year >= 700 && year <= 2100);
  if (!years.length) return null;
  return { from: Math.min(...years), to: Math.max(...years), points: [...new Set(years)].sort((a, b) => a - b) };
}

export const spanLabel = (range) => !range ? 'I dag'
  : range.from === range.to ? `${range.from}`
  : Math.floor(range.from / 100) === Math.floor(range.to / 100) ? `${range.from}–${String(range.to).slice(-2)}`
  : `${range.from}–${range.to}`;

/* Reading time at 150 words a minute: slower than a native reader, because
   most people here are reading Danish as a second language. */
export function minutes(story) {
  const words = story.sections.flatMap((section) => section.body).join(' ').split(/\s+/).length
    + story.moments.map((moment) => moment.text).join(' ').split(/\s+/).length;
  return Math.max(1, Math.round(words / 150));
}

/** Chronological order by where a story begins; the present comes last. */
export const chronological = (stories) => [...stories].sort((a, b) =>
  (span(a)?.from ?? 9999) - (span(b)?.from ?? 9999) || (span(a)?.to ?? 9999) - (span(b)?.to ?? 9999));

/* History is not evenly spread over the material: most stories crowd the last
   two centuries. A linear axis would squash them into a sliver, so time is
   drawn in stretches, each given the room its stories need. */
const ANCHORS = [[900, 0], [1500, 0.15], [1800, 0.32], [1900, 0.5], [1950, 0.67], [2000, 0.86], [2030, 1]];
function along(year) {
  for (let i = 1; i < ANCHORS.length; i++) {
    const [y1, x1] = ANCHORS[i];
    const [y0, x0] = ANCHORS[i - 1];
    if (year <= y1) return x0 + ((year - y0) / (y1 - y0)) * (x1 - x0);
  }
  return 1;
}

export function river(stories, halls, now = new Date().getFullYear()) {
  const width = 1000;
  const pad = 26;
  const usable = width - pad * 2;
  const placed = chronological(stories).map((story) => {
    const range = span(story);
    const from = range?.from ?? now;
    const to = range?.to ?? now;
    const hall = halls.find((item) => item.chapter === story.chapter) ?? halls[0];
    return {
      story, range, hall,
      x0: pad + along(from) * usable,
      x1: Math.max(pad + along(to) * usable, pad + along(from) * usable + 10),
      points: (range?.points ?? [now]).map((year) => pad + along(year) * usable),
    };
  });
  // Greedy lanes: each ribbon takes the first lane where it does not touch the
  // one before it, so overlapping stories stack and the river stays readable.
  const lanes = [];
  for (const item of placed) {
    let lane = lanes.findIndex((end) => end + 14 < item.x0);
    if (lane < 0) { lane = lanes.length; lanes.push(0); }
    lanes[lane] = item.x1;
    item.lane = lane;
  }
  const laneHeight = 22;
  const top = 18;
  const height = top + lanes.length * laneHeight + 38;
  const ticks = [1000, 1500, 1800, 1900, 1950, 2000];
  return `<svg class="river-svg" viewBox="0 0 ${width} ${height}" aria-hidden="true" focusable="false">
    <g class="river-ticks">${ticks.map((year) => {
      const x = pad + along(year) * usable;
      return `<line x1="${x}" y1="${top - 8}" x2="${x}" y2="${height - 26}"/><text x="${x}" y="${height - 8}">${year === 1000 ? 'År 1000' : year}</text>`;
    }).join('')}
      <line class="now" x1="${pad + along(now) * usable}" y1="${top - 8}" x2="${pad + along(now) * usable}" y2="${height - 26}"/>
      <text class="now" x="${pad + along(now) * usable}" y="${height - 8}">I dag</text>
    </g>
    ${placed.map((item, index) => {
      const y = top + item.lane * laneHeight;
      return `<g class="river-tale" data-story="${escape(item.story.id)}" style="--accent:var(${item.hall.accent}); --d:${(index * 0.05).toFixed(2)}s">
        <title>${escape(item.story.title)} · ${spanLabel(item.range)}</title>
        <rect class="river-hit" x="${(item.x0 - 6).toFixed(1)}" y="${y - 9}" width="${(item.x1 - item.x0 + 12).toFixed(1)}" height="18" rx="9"/>
        <rect class="river-bar" x="${item.x0.toFixed(1)}" y="${y - 3}" width="${(item.x1 - item.x0).toFixed(1)}" height="6" rx="3"/>
        ${item.points.map((x) => `<circle class="river-point" cx="${x.toFixed(1)}" cy="${y}" r="3.4"/>`).join('')}
      </g>`;
    }).join('')}
  </svg>`;
}

export function codex(stories, halls, { best, read }) {
  return chronological(stories).map((story, index) => {
    const hall = halls.find((item) => item.chapter === story.chapter) ?? halls[0];
    const range = span(story);
    const score = best[`story-${story.id}`];
    const total = story.questions.length;
    const status = Number.isFinite(score)
      ? `<span class="tale-state scored">Bedste ${score}/${total}</span>`
      : read[story.id]
      ? '<span class="tale-state read">Læst</span>'
      : '<span class="tale-state new">Ny</span>';
    return `<li style="--d:${(index * 0.05).toFixed(2)}s">
      <button class="tale" type="button" data-story="${escape(story.id)}" style="--accent:var(${hall.accent})">
        <span class="tale-emblem" aria-hidden="true">
          <i class="tale-numeral">${hall.numeral}</i>
          <b style="font-size:${Math.min(21, Math.floor(150 / spanLabel(range).length))}px">${spanLabel(range)}</b>
          <small>${escape(hall.da)}</small>
        </span>
        <span class="tale-body">
          <span class="tale-eyebrow">${escape(story.eyebrow)}</span>
          <span class="tale-title">${escape(story.title)}</span>
          <span class="tale-intro">${escape(story.intro)}</span>
          <span class="tale-meta">${story.sections.length} kapitler · ca. ${minutes(story)} min · ${total} spørgsmål ${status}</span>
        </span>
      </button>
    </li>`;
  }).join('');
}

export function content(story, materialSource, topicIcon) {
  const pages = [...new Set(story.sections.flatMap((section) => section.pages)
    .concat(story.moments.flatMap((moment) => moment.pages)))].sort((a, b) => a - b);
  const groups = new Map();
  for (const item of story.further ?? []) {
    const divider = item.label.indexOf(': ');
    const source = divider < 0 ? item.label : item.label.slice(0, divider);
    const label = divider < 0 ? item.label : item.label.slice(divider + 2);
    groups.set(source, [...(groups.get(source) ?? []), { ...item, label }]);
  }
  const further = groups.size ? `<div class="story-further">
    <h3>Læs videre</h3>
    <p>Frivillig baggrund fra museer og myndigheder. SIRI er fortsat kilden til spørgsmål, svar og forklaringer.</p>
    <ul>${[...groups].map(([source, links]) => `<li><b>${source}</b><span>${links.map((link) => `<a href="${link.url}" target="_blank" rel="noopener">${link.label}</a>`).join('')}</span></li>`).join('')}</ul>
  </div>` : '';
  const speaker = `<svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><path d="M4 10v4h4l5 4V6l-5 4H4Z"/><path class="wave1" d="M16 9c1 .8 1.5 1.8 1.5 3s-.5 2.2-1.5 3"/><path class="wave2" d="M18.5 6.5C20.2 8 21 9.8 21 12s-.8 4-2.5 5.5"/></svg>`;

  return {
    // Each connection is a door into the question bank: the words the story
    // uses to tie things together are the words to search for.
    connections: story.connections.map((connection) =>
      `<button type="button" data-search="${escape(connection)}"><svg viewBox="0 0 24 24" fill="none" aria-hidden="true"><circle cx="10.5" cy="10.5" r="6.5"/><path d="m15.5 15.5 5 5"/></svg>${escape(connection)}</button>`).join(''),
    timeline: story.moments.map((moment, index) => `<li class="story-moment" style="--d:${(index * 0.06).toFixed(2)}s">
      <time>${moment.year}</time><p>${moment.text}</p>
      <small>${materialSource(moment.pages)}</small>
    </li>`).join(''),
    toc: story.sections.map((section, index) =>
      `<a href="#story-section-${index + 1}" data-section="${index + 1}"><span>${String(index + 1).padStart(2, '0')}</span>${section.title}</a>`).join(''),
    sections: story.sections.map((section, index) => `<section class="story-section" id="story-section-${index + 1}">
      <header>
        <span class="story-section-number">${String(index + 1).padStart(2, '0')}</span>
        <h3>${section.title}</h3>
        <button class="story-speak" type="button" data-speak="${index}" aria-pressed="false" aria-label="Læs kapitlet op" data-tooltip="Læs op" hidden>${speaker}</button>
      </header>
      <div class="story-prose">${section.body.map((paragraph) => `<p>${paragraph}</p>`).join('')}</div>
      <p class="story-source">${materialSource(section.pages)}</p>
    </section>`).join(''),
    sources: `<h3>Kilder til fortællingen</h3><p>${materialSource(pages)}</p>${further}`,
    quiz: `${topicIcon('book')}Prøv det, du har lært · ${story.questions.length} spørgsmål`,
  };
}
