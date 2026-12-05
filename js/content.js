const FILES = [
  'questions', 'explanations', 'currency', 'principles', 'eras', 'sagas',
  'stories', 'further', 'kinship', 'sources', 'exams', 'papers',
];

const EXAM_SOURCE = 'https://danskogproever.dk/tilmeldingsfrister-og-proevedatoer/';

const lines = (text) => text.split('\n').filter(Boolean).map((line) => JSON.parse(line));

async function grab(name) {
  const extension = ['further', 'sources', 'exams'].includes(name) ? 'json' : 'jsonl';
  const path = `./data/${name}.${extension}`;
  const response = await fetch(path);
  if (!response.ok) throw new Error(`Mangler ${path}`);
  const text = await response.text();
  if (!text.trim()) throw new Error(`${path} er tom`);
  return text;
}

export async function loadContent() {
  const loaded = await Promise.all(FILES.map(grab));
  const data = Object.fromEntries(FILES.map((name, index) => [name, loaded[index]]));
  const sources = JSON.parse(data.sources);
  const principles = lines(data.principles);
  const eras = lines(data.eras);
  const sagas = lines(data.sagas);
  const further = JSON.parse(data.further);
  // Written by tools/dates.py, but still the only thing here that becomes a
  // number on the page with a deadline behind it, so a malformed entry is
  // dropped rather than counted down to.
  const exams = JSON.parse(data.exams);
  const examDates = (Array.isArray(exams.dates) ? exams.dates : [])
    .filter((date) => /^\d{4}-\d{2}-\d{2}$/.test(date) && !Number.isNaN(Date.parse(date)))
    .sort();
  const stories = lines(data.stories).map((story) => ({
    ...story,
    further: further[story.id] ?? [],
  }));
  const kin = new Map();
  for (const group of lines(data.kinship)) {
    for (const id of group.questions ?? []) kin.set(id, group.questions);
  }

  const explanations = new Map(lines(data.explanations).map((entry) => [entry.id, entry]));
  const currency = new Map(lines(data.currency).map((entry) => [entry.id, entry]));
  const bank = lines(data.questions).map((question) => {
    const written = explanations.get(question.id);
    const merged = { ...question };
    if (written?.explain) merged.explain = written.explain;
    if (written?.dated) merged.dated = written.dated;
    if (written?.page) merged.page = written.page;
    else if (question.section === 'aktuelt') delete merged.page;
    if (written?.pages) merged.pages = written.pages;
    const status = currency.get(question.id);
    return status ? { ...merged, status: status.status, currency: status.note } : merged;
  });
  const unexplained = bank.filter((question) => question.section !== 'vaerdier' && !question.explain);
  if (unexplained.length) throw new Error(`${unexplained.length} spørgsmål mangler en gennemgået forklaring`);

  const papers = new Set(bank.flatMap((question) => question.seen.map((seen) => seen.split('#')[0])));
  // Each past paper rebuilt in SIRI's own order from the `seen` tags. A paper
  // that does not come back whole is left out rather than sat with gaps.
  const order = new Map();
  for (const question of bank) {
    for (const tag of question.seen) {
      const [sitting, number] = tag.split('#');
      if (!order.has(sitting)) order.set(sitting, []);
      order.get(sitting)[Number(number) - 1] = question;
    }
  }
  const pastPapers = lines(data.papers)
    .map((paper) => ({ ...paper, questions: order.get(paper.sitting) ?? [] }))
    .filter((paper) => paper.questions.length === paper.total && paper.questions.every(Boolean))
    .sort((a, b) => b.sitting.localeCompare(a.sitting));
  const values = bank.filter((question) => question.section === 'vaerdier');
  return {
    bank,
    bankById: new Map(bank.map((question) => [question.id, question])),
    sources,
    exams: { dates: examDates, source: EXAM_SOURCE },
    principles,
    eras,
    sagas,
    stories,
    kin,
    paperCount: papers.size,
    pastPapers,
    valuesAsked: values.reduce((count, question) => count + question.seen.length, 0),
    valuesUnique: values.length,
  };
}
