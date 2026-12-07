<div align="center">

# Félag

**Free training for the Danish citizenship test, Indfødsretsprøven.**

[![Open the site](https://img.shields.io/badge/Begynd%20vandringen-proteusiq.github.io%2Ffelag-d3a24c?style=for-the-badge)](https://proteusiq.github.io/felag/)

[![Version](https://img.shields.io/badge/version-0.0.68-d3a24c?style=flat-square)](https://github.com/Proteusiq/felag/releases)
[![Questions](https://img.shields.io/badge/spørgsmål-544-223448?style=flat-square)](data/questions.jsonl)
[![Papers](https://img.shields.io/badge/prøver-14%20(2020–2026)-223448?style=flat-square)](https://danskogproever.dk/borger/indfoedsretsproeve-statsborgerskab/forberedelse-til-indfoedsretsproeven/)
[![Price](https://img.shields.io/badge/pris-0%20kr-8fae8c?style=flat-square)](#)

[![Félag](assets/hero.png)](https://proteusiq.github.io/felag/)

</div>

*Félag* is Old Norse for a fellowship: people who put what they have into one
pot. The test material and past papers are already free, so this is free too.
No accounts, no ads, no paywall.

> If it served you well, you can buy us coffee, a MobilePay box Félag: 1845MC, or not 🫣.

## What is in it

Every question was asked in a real paper, and every answer is SIRI's own, from
the *retteark*. Nothing is invented or reworded.

```
615 questions asked across 14 papers, from 2020 to 2026
-> 544 that differ
   425 laeremateriale   35 of the 45 you will face
    49 vaerdier          5 you will face, and 4 you must answer
    70 aktuelt           5 historical examples of the half-year news format
```

| Kind | Returns between papers | How it is trained |
|---|---|---|
| Læremateriale | 13 in 100 | Drilled. How often a thing is asked is worth knowing. |
| Værdier | 11 in 100 | Taught as principles, not answers. |
| Aktuelt | none | Shown only in the full mock, as examples of the format. |

## Features

**Six halls**, one per chapter of the læremateriale. Clearing a hall opens the
next; the full tests and all the reading are open from day one.

| | Hall | Questions |
|---|---|---|
| I | Danmarks historie | 138 |
| II | Det danske demokrati | 71 |
| III | Den danske økonomi | 23 |
| IV | Danmark og omverdenen | 24 |
| V | Dansk kulturliv | 50 |
| VI | Temaopslag | 111 |

- **Altinget**: the full paper on the clock, with an overview, free movement
  between questions, and a result split by hall.
- **Tidligere prøver**: every published paper as it was sat, with its own
  clock and pass mark.
- **Tinget**: the five values questions, taught as ten principles.
- **Dysten**: race Bjørn or a friend. A challenge is just a link; the seed
  rebuilds the identical paper, so no server is needed.
- **Dagens genbesøg**: spaced review of facts that are due.
- **Tidslinjen**: chapter 1 period by period, from the vikings to now.
- **Fortællinger**: cited stories that connect people, periods and questions.
- **Sagaerne**: explanations from the læremateriale, cut into 58 stretches and
  sized by how often the exam drew on them.
- **Stjernehimlen**: every material question as a star that lights up as you
  learn it.
- **Kortet**: the same road drawn as a map.
- **Din stilling**: what you have actually done, and how many days remain. No
  invented pass probability.
- **Søg i runerne** (<kbd>/</kbd> or <kbd>⌘</kbd>/<kbd>Ctrl</kbd> <kbd>K</kbd>),
  **Læs op** in Danish (<kbd>L</kbd>), full keyboard play (<kbd>A</kbd>
  <kbd>B</kbd> <kbd>C</kbd>, <kbd>Enter</kbd>, <kbd>←</kbd>), and offline use
  after one visit.
- A countdown to the next sitting, read from SIRI's published dates.

### Ud over SIRI

**[Danmark, årti for årti](https://proteusiq.github.io/felag/danmark.html)** is
a separate page about what living here asks beyond the exam: the films everyone
has seen, the songs sung at a julefrokost, the traditions of the year. It is
marked as not exam material and never feeds the question bank. All 201 timeline
entries link to the sources they were checked against; lists not yet checked
carry a visible badge.

## Worth knowing about the test

Forty-five questions in forty-five minutes. Pass with 36 correct **and** at
least 4 of the 5 values questions. The values requirement stands on its own:
you can score well overall and still fail on it.

> [!IMPORTANT]
> **The same stem can have a different answer.** *"Hvilken rettighed er sikret i
> grundloven?"* was *retten til at danne en forening* in 2020 and *retten til at
> ytre sig* in 2026. Félag treats a question as its stem and its choices together.

> [!TIP]
> **C is right a little more often than chance**: 38.7 of 100 three-choice
> questions, against 33.3 by chance. It is weak and will not carry you, so Félag
> shuffles the choices every time.

> [!WARNING]
> **Facts age.** Current-affairs answers that have gone stale (who is in
> government, who is on the throne) are checked by hand and left out of every
> draw rather than footnoted.

## Running it locally

The site is live at **[proteusiq.github.io/felag](https://proteusiq.github.io/felag/)**.
It is plain static files with nothing to build or install:

```sh
python3 -m http.server 8765
```

Rebuilding the question bank needs [uv](https://docs.astral.sh/uv/); each tool
declares its own dependencies.

```sh
uv run tools/content.py all --force # fetch the PDFs and rebuild the bank
uv run tools/kinship.py --propose   # near-duplicate pairs to rule on
uv run tools/kinship.py             # check data/kinship.jsonl
uv run tools/stories.py             # check stories and citations
uv run tools/dates.py               # read the coming sittings off SIRI's page
```

A monthly workflow runs the same steps and opens a pull request when SIRI
publishes a new paper or new dates. Source PDFs land in `data/raw/` and are
never committed. [`AGENTS.md`](AGENTS.md) has the full routine and the rules for
the hand-written data.

<details>
<summary><strong>Project layout</strong></summary>

```
index.html               the app
danmark.html             Ud over SIRI (not exam material)
sw.js                    offline cache, network first; keep its file list whole
css/                     fonts.css, app.css, danmark.css
js/app.js                orchestration, training, quizzes and results
js/content.js            loads and joins generated and written data
js/halls.js              gates, progress and the hall modes
js/explanations.js       citations, feedback and exam review
js/reading.js            Sagaerne
js/stories.js            Fortællinger
js/review.js             spaced review
js/search.js             Søg i runerne
js/sky.js                Stjernehimlen
js/map.js                Kortet
js/scenes.js, cast.js    backdrops and the six guides
js/speech.js, sound.js   read-aloud and answer sounds
js/ceremony.js           passing a paper or opening a gate
js/navigation.js         history, edge controls and swipes
js/profiles.js           device-local profiles
js/random.js             reproducible ordering
js/icons.js              shared icons and topic classification
js/danmark.js            the Ud over SIRI page
js/danmark-scene.js      its backdrop
tools/                   content, kinship, stories and dates scripts
data/questions.jsonl     generated from the papers, never edited by hand
data/explanations.jsonl  written by hand, joined by id
data/kinship.jsonl       questions that teach one fact, written by hand
data/stories.jsonl       written and cited by hand
data/danmark.json        Ud over SIRI entries, written by hand
data/exams.json          the coming sittings
RESEARCH.md              background reading for reviewers, never an answer source
llms.txt                 for AI assistants
```

</details>

## Source

The material and past papers are published by
[Styrelsen for International Rekruttering og Integration (SIRI)](https://danskogproever.dk/borger/indfoedsretsproeve-statsborgerskab/forberedelse-til-indfoedsretsproeven/).

> [!NOTE]
> Félag is **not affiliated with or endorsed by SIRI**. It is an independent
> study aid. Trust the official source over this one, and follow Danish news for
> the current-affairs questions.

*Kun spørgsmål der er stillet. Kun svar der er givet.*
