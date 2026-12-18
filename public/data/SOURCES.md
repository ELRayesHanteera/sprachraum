# Offline vocabulary

Shiberu German Word Frequency List 2026 by Shiberu (https://shiberu.app/german-frequency-list), licensed under CC BY-SA 4.0. Original README included. The rank is the source rank, before filtering. We took the first 5,000 eligible words up to rank 6,004 that had usable dictionary entries, excluding many names, variants and non-headwords. It is a mixed-source approximation of frequent German. Words separated from a verbal prefix can be undercounted.

Definitions and morphological information adapted from English Wiktionary contributors via [Kaikki German](https://kaikki.org/dictionary/German/index.html), extracted with Wiktextract by Tatu Ylonen and contributors. Source pages and author histories at https://en.wiktionary.org/wiki/WORD#German where WORD is the individual headword. Licensed under [CC BY-SA 4.0](https://creativecommons.org/licenses/by-sa/4.0/). Senses are shortened, filtered, merged and sometimes rewritten. The adapted ranking and dictionary are distributed under the same licence. An individual lemma may have more meanings, articles or plurals. Example matching is by word form and may match a different sense.

Sentences are by the credited contributors of [Tatoeba](https://tatoeba.org/en/downloads), under [CC BY 2.0 FR](https://creativecommons.org/licenses/by/2.0/fr/). Each original example carries its author, source sentence ID and matched token. See https://tatoeba.org/en/sentences/show/ID for that contribution. No audio is redistributed. The separate phrase collection and examples without an ID (from tools/examples.txt) were written for practice. These are labeled separately from Tatoeba contributions.

The offline file contains only reference material. It never includes study history.

## Rebuilding

Save the three downloads below to the ignored .tmp directory, plus the original de-frequency-2026-README.txt from Shiberu. Use an empty .tmp directory for a new snapshot, since senses.json caches the dictionary extraction. Run tools/vocabulary.py then tools/finalize.py with Python 3.12. The upstream files change over time.

- https://shiberu.app/data/frequency/de-frequency-2026.tsv (SHA256 0fd054e7695fa588a07b8957f3cde2703455b8dd63a1babd40734edf783b40ed)
- https://kaikki.org/dictionary/German/kaikki.org-dictionary-German.jsonl.gz as kaikki.gz (SHA256 e16ea346863a1d0bc9e0533f83015b3847ec8b0a065ad2620b76a19bb005b520)
- https://downloads.tatoeba.org/exports/per_language/deu/deu_sentences_detailed.tsv.bz2 (SHA256 cf02aef03ce5421c1cc5733788492f7879388d9725851605ed47013b91cc9c46)
- https://shiberu.app/data/frequency/de-frequency-2026-README.txt
