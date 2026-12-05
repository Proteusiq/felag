#!/usr/bin/env -S uv run --script
# /// script
# requires-python = ">=3.12"
# dependencies = ["httpx>=0.28", "pymupdf>=1.25"]
# ///
"""Read the coming Indfødsretsprøven dates off SIRI's own pages.

    uv run tools/dates.py    fetch and write data/exams.json

SIRI holds the test twice a year and publishes the following year's dates by
1 October, as a PDF linked from the page below ("Prøvedatoer 2027 (pdf)"). The
monthly workflow runs this, so the next year's sittings land in a pull request
without anybody having to remember to look them up.

Design notes that are easy to get wrong:

* A year SIRI still publishes is authoritative: its dates replace what the file
  held for that year, so a moved sitting cannot linger beside its replacement.
  Years SIRI has taken down are kept, so the file never loses a date it once had.
* The page's own sentence, "Indfødsretsprøven afholdes næste gang den ...", is a
  second witness. If it names a date the PDFs do not hold, the run fails rather
  than ship a countdown to the wrong day.
* No date is ever guessed. A PDF that yields none means the layout changed, and
  that is a failure for a human, not a reason to keep an old date quietly.
"""

from __future__ import annotations

import json
import re
import sys
from datetime import date
from html import unescape
from pathlib import Path

import httpx
import pymupdf

PAGE = "https://danskogproever.dk/tilmeldingsfrister-og-proevedatoer/"
ORIGIN = "https://danskogproever.dk"
EXAMS = Path("data/exams.json")

PDF = re.compile(r'href="(/media/[^"]+/proevedatoer-(\d{4})\.pdf)"')
MONTHS = ("januar", "februar", "marts", "april", "maj", "juni", "juli", "august",
          "september", "oktober", "november", "december")
MONTH = "|".join(MONTHS)
# The PDF names the test beside Medborgerskabsprøven and hyphenates it across a
# line ("Indfødsrets-\nprøven"), so the text is welded back together first.
SITTING = re.compile(rf"Indfødsretsprøven\s+(\d{{1,2}})\.\s*({MONTH})", re.I)
NEXT = re.compile(rf"Indfødsretsprøven afholdes næste gang den (\d{{1,2}})\.\s*({MONTH})\s+(\d{{4}})", re.I)


def when(day: str, month: str, year: int) -> str:
    return date(year, MONTHS.index(month.lower()) + 1, int(day)).isoformat()


def flatten(text: str) -> str:
    text = re.sub(r"-\s*\n\s*", "", text)
    return re.sub(r"\s+", " ", text)


def sittings(pdf: bytes, year: int) -> list[str]:
    with pymupdf.open(stream=pdf, filetype="pdf") as document:
        text = flatten("\n".join(page.get_text() for page in document))
    return sorted({when(day, month, year) for day, month in SITTING.findall(text)})


def main() -> int:
    with httpx.Client(follow_redirects=True, timeout=60) as client:
        html = client.get(PAGE).raise_for_status().text
        links = sorted(set(PDF.findall(html)), key=lambda link: link[1])
        if not links:
            print("no Prøvedatoer PDF linked on the page; the page structure changed",
                  file=sys.stderr)
            return 1

        published: dict[int, list[str]] = {}
        for href, year in links:
            found = sittings(client.get(ORIGIN + href).raise_for_status().content, int(year))
            if not found:
                print(f"no Indfødsretsprøven date in {href}; the PDF layout changed",
                      file=sys.stderr)
                return 1
            published[int(year)] = found
            print(f"  {year}: {', '.join(found)}")

    text = flatten(unescape(re.sub(r"<[^>]+>", " ", html)))
    if match := NEXT.search(text):
        stated = when(match.group(1), match.group(2), int(match.group(3)))
        if not any(stated in found for found in published.values()):
            print(f"the page says the next sitting is {stated}, which no PDF holds",
                  file=sys.stderr)
            return 1
    else:
        print("the page no longer states the next sitting; the PDFs alone were used",
              file=sys.stderr)

    try:
        known = json.loads(EXAMS.read_text("utf-8")).get("dates", [])
    except FileNotFoundError:
        known = []
    kept = [d for d in known if int(d[:4]) not in published]
    dates = sorted(set(kept) | {d for found in published.values() for d in found})

    EXAMS.write_text(
        json.dumps({"dates": dates, "source": PAGE}, ensure_ascii=False, indent=1) + "\n",
        encoding="utf-8")
    print(f"{len(dates)} sittings -> {EXAMS}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
