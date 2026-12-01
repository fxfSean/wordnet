# Word list sources

The extra word lists are snapshots from the New General Service List Project and
are redistributed under **Creative Commons Attribution-ShareAlike 4.0
International (CC BY-SA 4.0)**. The full license text is in
`LICENSE-CC-BY-SA-4.0.txt`.

| Book | Source | Version | Authors | URL |
| --- | --- | --- | --- | --- |
| Academic English | New Academic Word List (NAWL) | 1.2 | Browne, Culligan & Phillips | https://www.newgeneralservicelist.com/new-academic-word-list |
| TOEIC English | TOEIC Service List (TSL) | 1.2 | Browne & Culligan | https://www.newgeneralservicelist.com/toeic-service-list |
| Business English | Business Service List (BSL) | 1.2 | Browne & Culligan | https://www.newgeneralservicelist.com/business-service-list |
| Spoken English | NGSL-Spoken | 1.2 | New General Service List Project | https://www.newgeneralservicelist.com/ngsl-spoken |
| Children's English | New Dolch List | 1.1 | New General Service List Project | https://www.newgeneralservicelist.com/new-dolch-list |

The existing General English book uses NGSL 1.2:

- Browne, C., Culligan, B., & Phillips, J. (2013). *New General Service List*.
  https://www.newgeneralservicelist.com/new-general-service-list

## Changes made in this project

- Normalized lemmas to lowercase ASCII for WordNet matching.
- Removed duplicate lemmas and words without a matching WordNet sense.
- Re-ranked the matched words sequentially for unit generation.
- Joined WordNet 3.0 definitions, examples, synonyms, antonyms and derivatives.
- Licensed the derived catalog under CC BY-SA 4.0 as required by the source
  licenses.

WordNet 3.0 is © Princeton University and is used under the WordNet 3.0 license:
https://wordnet.princeton.edu/license-and-commercial-use

## Exam word lists

| Book | Source | License | URL |
| --- | --- | --- | --- |
| CET-4 | KyleBing/english-vocabulary | BSD-3-Clause | https://github.com/KyleBing/english-vocabulary |
| CET-6 | KyleBing/english-vocabulary | BSD-3-Clause | https://github.com/KyleBing/english-vocabulary |
| Postgraduate (考研) | KyleBing/english-vocabulary | BSD-3-Clause | https://github.com/KyleBing/english-vocabulary |
| TOEFL | KyleBing/english-vocabulary | BSD-3-Clause | https://github.com/KyleBing/english-vocabulary |
| IELTS | hefengxian/ielts-vocabulary | MIT | https://github.com/hefengxian/ielts-vocabulary |

Only the headwords and their order are retained in `exam_*.csv`. The upstream
translations/examples are not copied. Run `python scripts/fetch_exam_wordlists.py`
to refresh the compact snapshots. License texts are stored next to the CSVs:

- `LICENSE-CC-BY-SA-4.0.txt`
- `LICENSE-KyleBing-BSD-3-Clause.txt`
- `LICENSE-hefengxian-MIT.txt`
- `LICENSE-pep-english-words-MIT.txt`
- `LICENSE-CEFR-J.txt`

## Primary and Cambridge wordbooks

| Book | Source | License | URL |
| --- | --- | --- | --- |
| PEP Primary | cyforkk/pep-english-words | MIT (repo); headwords community-curated from PEP textbooks | https://github.com/cyforkk/pep-english-words |
| Primary Starter / Mover / Flyer | Cambridge YLE 2018 via ozbonus/cambridge-english-test-vocabulary | CC BY-SA 4.0 | https://github.com/ozbonus/cambridge-english-test-vocabulary |
| KET | Cambridge A2 Key (August 2025) via ozbonus | CC BY-SA 4.0 | https://github.com/ozbonus/cambridge-english-test-vocabulary |
| PET | CEFR-J Vocabulary Profile 1.5 · B1 | Free for research/commercial use with citation | https://github.com/openlanguageprofiles/olp-en-cefrj |
| Original English | CEFR-J Vocabulary Profile 1.5 · B2 | Free for research/commercial use with citation | https://github.com/openlanguageprofiles/olp-en-cefrj |

The PEP word list is a community transcription; textbook titles, unit names and
all textbook content remain the copyright of 人民教育出版社 (People's Education
Press). This project stores only English headwords and a rank, not the textbook
text, illustrations or exercises.

CEFR-J attribution: Tono Laboratory, Tokyo University of Foreign Studies.
Please cite the CEFR-J Handbook when using the B1/B2 bands.

The "Original English" book is the CEFR-J B2 vocabulary band. It is not a
reproduction of any specific commercial series (Power Up, Think, Unlock, etc.);
those series' word lists require their publishers' permission.

Run `python scripts/fetch_cambridge_wordlists.py` to refresh the compact
snapshots (`pep_primary.csv`, `yle_*.csv`, `exam_ket.csv`, `cefrj_b1.csv`,
`cefrj_b2.csv`). Definitions, examples and phrases still come from WordNet and
the open content package.


## Collocations (词组搭配)

`phrases.json` contains up to four collocations per headword extracted from the
`phrases` field of KyleBing/english-vocabulary (BSD-3-Clause). Only the English
phrase and its Chinese translation are kept. The upstream project states that
the data is for learning purposes; see
https://github.com/KyleBing/english-vocabulary for details.

The runtime package keeps up to six phrases per word and is built with
`python scripts/build_content_package.py`.

## Word roots (词根)

`morphemes.csv` and `decode.csv` are snapshots from
[jupsh/anki-word-roots](https://github.com/jupsh/anki-word-roots), licensed under
**CC BY-SA 4.0**. The morpheme data is adapted from Wikipedia's
*List of Greek and Latin roots in English* by Wikipedia contributors, also
CC BY-SA 4.0; the upstream `LICENSE.md` lists the exact revisions.

`scripts/roots_data.py` combines those snapshots with a curated list of common
learnable prefixes, suffixes and roots, then `scripts/prepare_data.py` embeds
matches in the main catalog. The same roots are also included in the shared
content package built by `python scripts/build_content_package.py`.

The spelling check (`src/segments.ts`) uses these morphemes for known
prefixes/roots/suffixes and falls back to a light syllable heuristic for the
remaining stem. It is a memory aid, not a strict etymological analysis; generic
suffix matches can be false positives. For higher-quality syllabification, open
resources such as the CMU Pronouncing Dictionary (BSD-style), TeX `hyph-en-us`
hyphenation patterns (LPPL), or academic morpheme datasets such as MorphoLex /
MorphoChallenge can be added after checking their licenses.

The derived phrases/roots data is distributed under CC BY-SA 4.0.

## Pronunciation (IPA)

`ipa_us.json` is derived from
[open-dict-data/ipa-dict](https://github.com/open-dict-data/ipa-dict), which is
released under the **MIT License**. Only US English transcriptions are kept,
only the first pronunciation variant is used, and the data is filtered to the
words in the bundled catalog and word-list snapshots.

Run `python scripts/fetch_ipa.py` to refresh it after adding a new wordbook.
UK audio is still available through the pronunciation endpoint; the displayed
IPA is the US reference. The MIT license text is stored in
`LICENSE-ipa-dict-MIT.txt`.


