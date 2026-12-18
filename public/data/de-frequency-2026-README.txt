Shiberu German Word Frequency List 2026
=======================================

https://shiberu.app/german-frequency-list

The 80,000 most frequent German words (lemmas, dictionary forms), most
frequent first, counted by Shiberu with its own analyzer.

Files
-----

  de-frequency-2026.tsv         UTF-8, tab-separated, one header row
  de-frequency-2026.tsv.gz      the same file, gzip-compressed
  de-frequency-2026-README.txt  this file
  LICENSE-CC-BY-SA-4.0.txt      Creative Commons Attribution-ShareAlike 4.0 legal code

Stable links to the newest version: https://shiberu.app/data/frequency/de-frequency-latest.tsv
and https://shiberu.app/data/frequency/de-frequency-latest.tsv.gz

Columns
-------

  rank         1 = most frequent
  lemma        the word in its dictionary form
  per_million  blended occurrences per million word tokens

How it was made
---------------

Sources (share of the blend):

  - FineWeb-2 (deu_Latn) (web pages, 17.5%): ODC-By 1.0; Common Crawl terms of use. https://huggingface.co/datasets/HuggingFaceFW/fineweb-2
  - HPLT 2.0 (deu_Latn) (web pages, 17.5%): CC0 1.0 (packaging); the texts belong to their authors. https://huggingface.co/datasets/HPLT/HPLT2.0_cleaned
  - Forums and Q&A (FineWeb-2, HPLT 2.0) (online comments, 25%): ODC-By 1.0; CC0 1.0 (HPLT packaging). https://huggingface.co/datasets/HuggingFaceFW/fineweb-2
  - OpenSubtitles 2018 (OPUS) (film and TV subtitles, 17.5%): OPUS: credit opensubtitles.org and cite Lison & Tiedemann 2016. https://opus.nlpl.eu/OpenSubtitles/corpus/version/OpenSubtitles
  - YouTube captions (YODAS) (transcribed speech and video captions, 7.5%): CC BY 3.0. https://huggingface.co/datasets/espnet/yodas
  - German Wikipedia (encyclopedia, 15%): CC BY-SA 4.0. https://de.wikipedia.org/

Every text was run through Shiberu's German analyzer (simplemma with
Shiberu's own corrections, the same lemma rule the Shiberu Reader uses),
so each key is a dictionary form as Shiberu shows it: ging -> gehen,
Häuser -> Haus, hast -> haben. Case is part of the key: the noun Essen
and the verb essen are two lemmas. Compounds are keys of their own; a
separable verb written apart counts as its stem verb and particle.

Each corpus gives a per-million rate for every lemma. The blend is a
weighted median: a lemma's score is the highest rate that corpora holding
at least half of the weight reach, so the written side (web + Wikipedia)
or the informal side (forums + subtitles + captions) can carry a word,
but no single corpus can lift its own oddities. A lemma must occur in at
least two corpora and at least 3 times. The web is read as the crawls
have it (Germany-weighted; Austria and Switzerland 12-13% of the
ccTLD-labelled text); a forum host counts at most 15 M characters and a
repeated line is read once. per_million is the blended rate.

Left out: web and e-mail addresses, English lines and English function
words, single letters, anything with a digit or non-Latin letters,
mojibake, subtitle OCR errors (lhr, lch), subtitle credit lines, and
dictionary, conjugation-table, translator and adult sites.

Only counts are published: no text from any source is in these files.

Licence
-------

CC BY-SA 4.0 (https://creativecommons.org/licenses/by-sa/4.0/); the legal code is in LICENSE-CC-BY-SA-4.0.txt.
You may copy, share and adapt the list for any purpose, including
commercially, as long as you give credit and share what you adapt from
it (for example a list built from this one) under the same licence.
Please credit it as:

  Shiberu German Word Frequency List 2026 by Shiberu (https://shiberu.app/german-frequency-list), licensed under CC BY-SA 4.0.

Source credits (please keep them with redistributed copies):

  - Contains information from FineWeb-2 (Hugging Face), made available under the Open Data Commons Attribution License (ODC-By) v1.0, built from Common Crawl.
  - HPLT 2.0 cleaned web data (High Performance Language Technologies project), packaging released under CC0 1.0, built from the Internet Archive and Common Crawl.
  - FineWeb-2 and HPLT 2.0 pages on forum and Q&A addresses (see above).
  - OpenSubtitles 2018, the German side of the English-German pairs, from OPUS (http://www.opensubtitles.org/; P. Lison and J. Tiedemann, 2016, "OpenSubtitles2016: Extracting Large Parallel Corpora from Movie and TV Subtitles", LREC 2016).
  - YODAS (ESPnet; X. Li et al., 2023, "YODAS: Youtube-Oriented Dataset for Audio and Speech"), the uploaders' own German captions (de000) of Creative Commons videos, CC BY 3.0.
  - German Wikipedia (Wikimedia dump 20231101.de), CC BY-SA 4.0.

The sources are credited as their licences and terms ask. The list holds
statistics about the texts (which words occur and how often), not the texts.

Questions and corrections: support@shiberu.app
