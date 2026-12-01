"""Build a compact US IPA map for the words used by the app.

Source: open-dict-data/ipa-dict (MIT), file ``data/en_US.txt``.
The full upstream file is ~3 MB; this script keeps only the words that appear
in the bundled catalog or in the word-list snapshots, and only the first
pronunciation variant.  Re-run after adding a new wordbook:

    python scripts/fetch_ipa.py
"""
from __future__ import annotations

import base64
import csv
import gzip
import json
import urllib.request
from pathlib import Path

ROOT = Path(__file__).resolve().parents[1]
WORDLIST_DIR = ROOT / "data/wordlists"
CATALOG = ROOT / "miniprogram/data/catalog.gz.js"
OUT = WORDLIST_DIR / "ipa_us.json"
URL = "https://cdn.jsdelivr.net/gh/open-dict-data/ipa-dict@master/data/en_US.txt"


def catalog_words() -> set[str]:
    if not CATALOG.exists():
        return set()
    payload = json.loads(gzip.decompress(base64.b64decode(CATALOG.read_text().split('"')[1])))
    return {word["word"] for word in payload["words"]}


def wordlist_words() -> set[str]:
    words: set[str] = set()
    for path in WORDLIST_DIR.glob("*.csv"):
        if path.name in {"morphemes.csv", "decode.csv"}:
            continue
        try:
            with path.open(encoding="utf-8-sig", newline="") as file:
                for row in csv.DictReader(file):
                    value = (row.get("word") or "").strip().lower()
                    if value:
                        words.add(value)
        except (UnicodeDecodeError, csv.Error):
            continue
    return words


def main() -> None:
    wanted = catalog_words() | wordlist_words()
    print("target words:", len(wanted))
    request = urllib.request.Request(URL, headers={"User-Agent": "opencode"})
    text = urllib.request.urlopen(request, timeout=300).read().decode("utf-8", "replace")
    mapping: dict[str, str] = {}
    for line in text.splitlines():
        if "\t" not in line:
            continue
        word, ipa = line.split("\t", 1)
        word = word.strip().lower()
        if word not in wanted or word in mapping:
            continue
        value = ipa.strip().split(",")[0].strip().strip("/").strip()
        if value:
            mapping[word] = value
    OUT.write_text(
        json.dumps(dict(sorted(mapping.items())), ensure_ascii=False, separators=(",", ":")),
        encoding="utf-8",
    )
    (WORDLIST_DIR / "LICENSE-ipa-dict-MIT.txt").write_text(
        "The MIT License (MIT)\n\n"
        "Copyright (c) 2016 dohliam\n\n"
        "Permission is hereby granted, free of charge, to any person obtaining a copy\n"
        "of this software and associated documentation files (the \"Software\"), to deal\n"
        "in the Software without restriction, including without limitation the rights\n"
        "to use, copy, modify, merge, publish, distribute, sublicense, and/or sell\n"
        "copies of the Software, and to permit persons to whom the Software is\n"
        "furnished to do so, subject to the following conditions:\n\n"
        "The above copyright notice and this permission notice shall be included in all\n"
        "copies or substantial portions of the Software.\n\n"
        "https://github.com/open-dict-data/ipa-dict\n",
        encoding="utf-8",
    )
    print("ipa entries:", len(mapping), "bytes:", OUT.stat().st_size)


if __name__ == "__main__":
    main()
