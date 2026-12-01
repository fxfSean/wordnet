"""Refresh the primary / Cambridge word-list snapshots.

Sources
-------
* ``ozbonus/cambridge-english-test-vocabulary`` (CC BY-SA 4.0)
  - A2 Key (KET) list, August 2025
  - Cambridge Young Learners (YLE) Starters / Movers / Flyers, 2018
* ``openlanguageprofiles/olp-en-cefrj`` (CEFR-J terms, free with citation)
  - B1 band is used as the PET-level wordbook
  - B2 band is used as the "Original English" reading band
* ``cyforkk/pep-english-words`` (MIT; word data community-curated from PEP
  textbooks) - 人教版小学英语 3-6 年级, 8 volumes

Only headwords are kept.  Definitions, examples, phrases and roots still come
from WordNet / the open content package at build time.
"""
from __future__ import annotations

import csv
import io
import json
import unicodedata
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
OUT = ROOT / "data/wordlists"

OZBONUS = "https://raw.githubusercontent.com/ozbonus/cambridge-english-test-vocabulary/main/"
CEFRJ = "https://raw.githubusercontent.com/openlanguageprofiles/olp-en-cefrj/master/cefrj-vocabulary-profile-1.5.csv"
PEP = "https://raw.githubusercontent.com/cyforkk/pep-english-words/main/public/data/textbooks/"
PEP_VOLUMES = [
    f"pep-primary-g{grade}-s{semester}" for grade in (3, 4, 5, 6) for semester in (1, 2)
]


def normalize(word: str) -> str:
    word = unicodedata.normalize("NFKD", word)
    word = "".join(char for char in word if not unicodedata.combining(char))
    return " ".join(word.replace("_", " ").split()).strip().lower()


def fetch(url: str) -> bytes:
    return urllib.request.urlopen(urllib.request.Request(url, headers={"User-Agent": "opencode"}), timeout=120).read()


def write_rows(name: str, words: list[str]) -> None:
    seen: set[str] = set()
    rows: list[str] = []
    for word in words:
        word = normalize(word)
        if not word or " " in word or word in seen:
            continue
        seen.add(word)
        rows.append(word)
    with (OUT / name).open("w", encoding="utf-8", newline="") as file:
        writer = csv.writer(file)
        writer.writerow(["word", "rank"])
        for index, word in enumerate(rows, 1):
            writer.writerow([word, index])
    print(name, len(rows))


def ozbonus_rows(filename: str) -> list[dict]:
    text = fetch(OZBONUS + filename).decode("utf-8-sig")
    return list(csv.DictReader(io.StringIO(text)))


def main() -> None:
    OUT.mkdir(parents=True, exist_ok=True)

    ket = ozbonus_rows("ket-vocabulary-dataset.csv")
    write_rows("exam_ket.csv", [row.get("british") or "" for row in ket])

    yle = ozbonus_rows("yle-vocabulary-dataset.csv")
    for level in ("starters", "movers", "flyers"):
        write_rows(f"yle_{level}.csv", [
            row.get("british") or "" for row in yle if row.get(level) == "TRUE"
        ])

    cefrj = list(csv.DictReader(io.StringIO(fetch(CEFRJ).decode("utf-8-sig"))))
    for level in ("B1", "B2"):
        write_rows(f"cefrj_{level.lower()}.csv", [
            row.get("headword") or "" for row in cefrj if row.get("CEFR") == level
        ])

    words: list[str] = []
    for volume in PEP_VOLUMES:
        data = json.loads(fetch(PEP + volume + ".json").decode("utf-8"))
        for unit in data.get("units", []):
            for row in unit.get("words", []):
                words.append(row.get("en") or "")
    write_rows("pep_primary.csv", words)

    (OUT / "LICENSE-CEFR-J.txt").write_text(
        "CEFR-J Vocabulary Profile (ver 1.5)\n\n"
        "Copyright belongs to Tono Laboratory at Tokyo University of Foreign Studies.\n"
        "The CEFR-J vocabulary and grammar profile datasets can be used for research and\n"
        "commercial purposes with no charge, provided that the dataset is cited properly.\n\n"
        "Cite: Tono, Y. (ed.) The CEFR-J Handbook. Taishukan Publishing.\n"
        "https://www.cefr-j.org/\n"
        "https://github.com/openlanguageprofiles/olp-en-cefrj\n",
        encoding="utf-8",
    )
    (OUT / "LICENSE-pep-english-words-MIT.txt").write_text(
        fetch("https://raw.githubusercontent.com/cyforkk/pep-english-words/main/LICENSE").decode("utf-8"),
        encoding="utf-8",
    )


if __name__ == "__main__":
    main()
