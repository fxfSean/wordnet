"""Primary school and Cambridge English wordbooks.

The compact CSV snapshots are produced by ``fetch_cambridge_wordlists.py``.
Only the headwords are stored; definitions/examples still come from WordNet.

Sources
-------
* PEP Primary: cyforkk/pep-english-words (MIT; community-curated PEP headwords)
* Cambridge YLE / A2 Key: ozbonus/cambridge-english-test-vocabulary (CC BY-SA 4.0)
* B1/B2 bands: CEFR-J Vocabulary Profile 1.5 (free with citation)

``core_size`` controls how many words are merged into the main package for
instant offline use.  The complete book is downloaded from the cloud package
built by ``build_book_packages.py``.
"""
from __future__ import annotations

import csv
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WORDLIST_DIR = ROOT / "data/wordlists"

BOOKS = [
    {
        "id": "pep_primary",
        "title": "PEP Primary",
        "subtitle": "人教版小学 3–6 · Core",
        "description": "人教版小学英语三至六年级高频词汇，适合课内同步与拼写练习。",
        "file": "pep_primary.csv",
        "core_size": 320,
        "new_word_budget": 80,
        "order": "source",
        "source": {
            "name": "cyforkk/pep-english-words",
            "version": "main",
            "license": "MIT",
            "url": "https://github.com/cyforkk/pep-english-words",
            "authors": "pep2019-english-words contributors",
        },
    },
    {
        "id": "yle_starters",
        "title": "Primary Starter",
        "subtitle": "Cambridge YLE Pre-A1 · Core",
        "description": "Cambridge Starters vocabulary for first words, listening and spelling.",
        "file": "yle_starters.csv",
        "core_size": 260,
        "new_word_budget": 40,
        "order": "source",
        "source": {
            "name": "Cambridge English YLE Starters (via ozbonus)",
            "version": "2018",
            "license": "CC-BY-SA-4.0",
            "url": "https://github.com/ozbonus/cambridge-english-test-vocabulary",
            "authors": "ozbonus",
        },
    },
    {
        "id": "yle_movers",
        "title": "Primary Mover",
        "subtitle": "Cambridge YLE A1 · Core",
        "description": "Cambridge Movers vocabulary for young learners building independence.",
        "file": "yle_movers.csv",
        "core_size": 220,
        "new_word_budget": 35,
        "order": "source",
        "source": {
            "name": "Cambridge English YLE Movers (via ozbonus)",
            "version": "2018",
            "license": "CC-BY-SA-4.0",
            "url": "https://github.com/ozbonus/cambridge-english-test-vocabulary",
            "authors": "ozbonus",
        },
    },
    {
        "id": "yle_flyers",
        "title": "Primary Flyer",
        "subtitle": "Cambridge YLE A2 · Core",
        "description": "Cambridge Flyers vocabulary bridging primary school and KET.",
        "file": "yle_flyers.csv",
        "core_size": 260,
        "new_word_budget": 40,
        "order": "source",
        "source": {
            "name": "Cambridge English YLE Flyers (via ozbonus)",
            "version": "2018",
            "license": "CC-BY-SA-4.0",
            "url": "https://github.com/ozbonus/cambridge-english-test-vocabulary",
            "authors": "ozbonus",
        },
    },
    {
        "id": "ket",
        "title": "KET",
        "subtitle": "A2 Key · Core",
        "description": "Cambridge A2 Key vocabulary for everyday reading, listening and writing.",
        "file": "exam_ket.csv",
        "core_size": 420,
        "new_word_budget": 40,
        "source": {
            "name": "Cambridge A2 Key vocabulary (via ozbonus)",
            "version": "2025",
            "license": "CC-BY-SA-4.0",
            "url": "https://github.com/ozbonus/cambridge-english-test-vocabulary",
            "authors": "ozbonus",
        },
    },
    {
        "id": "pet",
        "title": "PET",
        "subtitle": "B1 Preliminary · Core",
        "description": "B1 vocabulary for Cambridge PET reading, listening and writing.",
        "file": "cefrj_b1.csv",
        "core_size": 420,
        "new_word_budget": 40,
        "source": {
            "name": "CEFR-J Vocabulary Profile 1.5 · B1",
            "version": "1.5",
            "license": "CEFR-J terms (free with citation)",
            "url": "https://github.com/openlanguageprofiles/olp-en-cefrj",
            "authors": "Tono Laboratory, TUFS",
        },
    },
    {
        "id": "original_b2",
        "title": "Original English",
        "subtitle": "B2 Reading Band · Core",
        "description": "B2 vocabulary common in international textbooks, graded readers and original reading.",
        "file": "cefrj_b2.csv",
        "core_size": 360,
        "new_word_budget": 40,
        "source": {
            "name": "CEFR-J Vocabulary Profile 1.5 · B2",
            "version": "1.5",
            "license": "CEFR-J terms (free with citation)",
            "url": "https://github.com/openlanguageprofiles/olp-en-cefrj",
            "authors": "Tono Laboratory, TUFS",
        },
    },
]


def read_rows(book: dict) -> list[tuple[str, int]]:
    path = WORDLIST_DIR / book["file"]
    rows: dict[str, int] = {}
    with path.open(encoding="utf-8-sig", newline="") as file:
        for index, row in enumerate(csv.DictReader(file)):
            word = (row.get("word") or "").strip().lower()
            if not word:
                continue
            try:
                rank = int(row.get("rank") or index + 1)
            except ValueError:
                rank = index + 1
            if word not in rows or rank < rows[word]:
                rows[word] = rank
    return sorted(rows.items(), key=lambda item: (item[1], item[0]))
