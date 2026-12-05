/* Search across everything the site knows: every question with SIRI's answer
   and the written explanation, the values principles, and the stories.

   Built for the moment a learner half-remembers something ("Stauning",
   "spærregrænse", "1849") and wants the fact, not a drill. It runs on the
   data already loaded, so it is instant and works offline. Questions that
   teach one fact are shown once, the way the reading rooms show them.

   Wrong options are deliberately not searched: finding "Socialistisk
   Folkeparti" under a question it is the wrong answer to teaches the wrong
   thing. */
// Accents come off ("Félag" finds "felag") but å is a letter of its own in
// Danish, not an a with a ring, so it is set aside before decomposing.
const fold = (text) => String(text ?? '')
  .toLowerCase()
  .replace(/å/g, '\u0001')
  .normalize('NFD')
  .replace(/[\u0300-\u036f]/g, '')
  .replace(/\u0001/g, 'å')
  .replace(/[^a-z0-9æøå]+/g, ' ')
  .trim();

const escape = (text) => String(text ?? '').replace(/[&<>"']/g, (c) =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));

const stripTags = (html) => String(html ?? '').replace(/<[^>]+>/g, '');

function highlight(text, tokens) {
  let out = escape(text);
  for (const token of tokens) {
    if (token.length < 2) continue;
    const pattern = new RegExp(`(${token.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')})`, 'gi');
    out = out.replace(/(<[^>]*>)|([^<]+)/g, (part, tag, body) => tag ?? body.replace(pattern, '<mark>$1</mark>'));
  }
  return out;
}

/** The part of a long text where the first match sits, cut at word edges. */
function snippet(text, tokens, room = 230) {
  const plain = stripTags(text);
  if (plain.length <= room) return plain;
  const lower = plain.toLowerCase();
  const at = Math.min(...tokens.map((token) => lower.indexOf(token)).filter((index) => index >= 0), Infinity);
  if (!Number.isFinite(at) || at < room * 0.6) return `${plain.slice(0, room).replace(/\s+\S*$/, '')} …`;
  const start = plain.lastIndexOf(' ', Math.max(0, at - 70)) + 1;
  return `… ${plain.slice(start, start + room).replace(/\s+\S*$/, '')} …`;
}

export function createSearch({ state, usable, sitting, materialLink, materialSource, topicIcon, topicKey, topicLabel, openStory, warn }) {
  let index = null;
  const dialog = document.getElementById('search');
  const input = document.getElementById('searchInput');
  const results = document.getElementById('searchResults');
  const count = document.getElementById('searchCount');

  const build = () => {
    const seenGroups = new Set();
    const readings = [];
    for (const question of state.bank) {
      const group = state.kin?.get(question.id);
      if (group) {
        if (seenGroups.has(group)) continue;
        seenGroups.add(group);
        const kin = group.map((id) => state.bankById.get(id)).filter(Boolean);
        const lead = kin.reduce((best, item) =>
          (item.explain?.length ?? 0) > (best.explain?.length ?? 0) ? item : best, kin[0]);
        readings.push({ ...lead, seen: [...new Set(kin.flatMap((item) => item.seen))].sort() });
      } else readings.push(question);
    }
    const principleOf = (question) => state.principles.find((item) => item.questions.includes(question.id));
    index = [
      ...readings.map((question) => {
        const principle = question.section === 'vaerdier' ? principleOf(question) : null;
        const why = question.explain ?? (principle ? `${principle.title}. ${principle.rule} ${principle.detail}` : '');
        return {
          kind: 'question', question, principle, why,
          head: fold(`${question.q} ${question.answer}`),
          body: fold(why),
        };
      }),
      ...state.stories.map((story) => ({
        kind: 'story', story,
        head: fold(`${story.title} ${story.eyebrow ?? ''}`),
        body: fold(`${story.intro} ${(story.connections ?? []).join(' ')}`),
      })),
    ];
  };

  const score = (entry, tokens) => {
    let total = 0;
    for (const token of tokens) {
      const inHead = entry.head.includes(token);
      const inBody = entry.body.includes(token);
      if (!inHead && !inBody) return 0;
      const wordStart = new RegExp(`(^| )${token}`);
      total += (inHead ? 3 : 0) + (inBody ? 1 : 0) + (wordStart.test(entry.head) || wordStart.test(entry.body) ? 1 : 0);
    }
    if (entry.kind === 'story') total += 2;
    return total;
  };

  const sourceLine = (question) => {
    const pages = question.pages ?? (question.page ? [question.page] : []);
    const asked = question.seen.length > 1
      ? `Stillet ${question.seen.length} gange, senest ${sitting(question.seen.at(-1))}`
      : `Stillet ${sitting(question.seen[0])}`;
    const where = pages.length ? ` · ${pages.length === 1 ? materialLink(pages[0]) : materialSource(pages)}` : '';
    return `${asked}${where}`;
  };

  const renderQuestion = (entry, tokens, at) => {
    const { question, why } = entry;
    const topic = topicKey(question);
    const label = question.section === 'aktuelt' ? `Aktuelt fra ${sitting(question.seen.at(-1))}`
      : question.section === 'vaerdier' ? 'Værdier' : topicLabel(topic);
    const stale = question.status === 'outdated' || !usable(question);
    return `<li class="hit" style="--d:${Math.min(at, 8) * 0.03}s">
      <details>
        <summary>
          <span class="hit-topic">${topicIcon(topic)}${escape(label)}</span>
          <span class="hit-q">${highlight(question.q, tokens)}</span>
          <span class="hit-a"><small>Svar</small>${highlight(question.answer, tokens)}${stale ? '<em class="hit-stale">forældet</em>' : ''}</span>
          ${why ? `<span class="hit-why">${highlight(snippet(why, tokens), tokens)}</span>` : ''}
        </summary>
        <div class="hit-more">
          ${why ? `<p>${highlight(stripTags(why), tokens)}</p>` : ''}
          ${question.currency ? `<p class="hit-caution">${warn}<span>${escape(question.currency)}</span></p>` : ''}
          <p class="hit-src">${sourceLine(question)}</p>
        </div>
      </details>
    </li>`;
  };

  const renderStory = (entry, tokens, at) => `<li class="hit story-hit" style="--d:${Math.min(at, 8) * 0.03}s">
      <button type="button" data-story="${escape(entry.story.id)}">
        <span class="hit-topic">${topicIcon('book')}Fortælling</span>
        <span class="hit-q">${highlight(entry.story.title, tokens)}</span>
        <span class="hit-why">${highlight(snippet(entry.story.intro, tokens), tokens)}</span>
        <span class="hit-open">Læs fortællingen →</span>
      </button>
    </li>`;

  const run = () => {
    if (!index) build();
    const tokens = fold(input.value).split(' ').filter((token) => token.length >= 2);
    if (!tokens.length) {
      // With nothing typed, show what SIRI has asked most. That is a fact about
      // the papers, not a suggestion this site made up.
      const top = index.filter((entry) => entry.kind === 'question' && entry.question.section === 'laeremateriale' && usable(entry.question))
        .sort((a, b) => b.question.seen.length - a.question.seen.length).slice(0, 6);
      count.textContent = 'Oftest stillet af SIRI';
      results.innerHTML = top.map((entry, at) => renderQuestion(entry, [], at)).join('');
      return;
    }
    const found = index.map((entry) => ({ entry, score: score(entry, tokens) }))
      .filter((item) => item.score > 0)
      .sort((a, b) => b.score - a.score
        || (b.entry.question?.seen.length ?? 0) - (a.entry.question?.seen.length ?? 0))
      .slice(0, 30);
    count.textContent = found.length
      ? `${found.length === 30 ? 'De første 30' : found.length} ${found.length === 1 ? 'fund' : 'fund'}`
      : 'Intet fundet. Prøv et andet ord, et navn eller et årstal.';
    results.innerHTML = found.map(({ entry }, at) => (entry.kind === 'story'
      ? renderStory(entry, tokens, at)
      : renderQuestion(entry, tokens, at))).join('');
  };

  let timer = null;
  input.addEventListener('input', () => {
    clearTimeout(timer);
    timer = setTimeout(run, 60);
  });
  results.addEventListener('click', (event) => {
    const story = event.target.closest('[data-story]');
    if (!story) return;
    dialog.close();
    openStory(story.dataset.story);
  });
  dialog.addEventListener('click', (event) => {
    if (event.target === dialog) dialog.close();
  });
  document.getElementById('searchClose').addEventListener('click', () => dialog.close());

  const open = (query = '') => {
    if (dialog.open) return;
    input.value = query;
    run();
    dialog.showModal();
    input.focus();
    input.select();
  };

  return { open, refresh: () => { index = null; } };
}
