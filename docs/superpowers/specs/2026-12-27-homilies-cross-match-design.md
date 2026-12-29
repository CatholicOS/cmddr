# Homilies: the vatican.va cross-match: design

**Status:** approved by the owner (2026-12-27: "Homilies cross match design approved"); §8 added 2026-12-28. This is phase 2 of the homilies work, which [the homilies spec](2026-12-26-acta-homilies-and-addresses-design.md) §1.2 deferred.

## 1. Intent

The owner wants every papal homily that the *Acta* print to have a registry record, and each one linked to its vatican.va page wherever vatican.va publishes it. A homily cited by its AAS reference then also carries a URL and its vernacular title.

The owner's rulings (2026-12-27):
- "we should harvest all homilies from every Pope published in ASS and AAS, and cross reference them to the vatican.va shelves for any that are published there"
- "Let's stick with what the Acta print, with vatican.va adding links only"
- "Yes": approval of the approach in §4 and of the three calls in §5.3, §5.5 and §2 (homilies only).
- "place should not be required, it should be considered additional intelligence added to records where we have evidence in the source documents or on the vatican.va sources" (§5.2, §5.3, §5.5).

## 2. Goals, non-goals, anti-goals

**Goals**
- Read the vatican.va `homilies` shelf of every pope who has one into checked-in fixtures, so the harvest stays offline and byte-deterministic.
- Join each shelf homily to the *Acta*-born `homily` record it is (§5.2). A joined record gains the vatican.va URL, its languages, its vernacular title, and the `homilies` shelf.
- Use a vatican.va match as the corroboration that releases a held *Acta* homily line (§5.3).
- Report every shelf homily that joins nothing, every ambiguous join, and every join off by a day (§6).

**Non-goals**
- **A record for a homily that the *Acta* do not print** (the owner's ruling). An unmatched shelf homily appears only in the report.
- **The `speeches` shelves.** They use the same machinery and come next, as a separate piece of work. The address records get their links then.
- **The ASS.** Its 41 volumes (1865–1908) print almost no homilies: the word appears twice in the store. It has no vatican.va homilies shelf to match either. The ASS is measured in §6 and adds nothing new.
- **Leo XIV.** His AAS index (2025–26) is not in the fixtures yet (the fascicle scanner is pending). His shelf is fetched, but every item is reported unmatched until his *Acta* records exist.
- **Fetching each homily's own page.** Only the shelves' year pages are read.

**Anti-goals** (the work fails if it does any of these)
- It creates a record from vatican.va alone.
- It joins a shelf homily to the wrong *Acta* record. Two homilies on the same day, for example in two cities, must never be swapped. A join it cannot decide stays unjoined and is reported.
- It changes an id or an incipit. The id, the AAS `title`, the incipit, the date and a place the *Acta* give stay as the *Acta* give them. The AAS is the authority, and vatican.va only adds to the record: a place where the record has none (§5.5), never a replacement for the *Acta*'s place.
- It writes a count by hand in report prose.

## 3. What exists today

- **The records** (main at 2080299, after PRs #85-#90): 1,232 `homily` records, 1,221 of them created from the AAS index: Benedict XV 1, Pius XI 5, Pius XII 22, John XXIII 13, Paul VI 65, John Paul I 1, John Paul II 386, Benedict XVI 282, Francis 456. 407 have a `place`. Eleven of Francis's (the World Day for Consecrated Life) come from the `messages/consecrated_life` shelf, and they are the only homilies with a vatican.va shelf URL.
- **The homilies shelves' year pages are not the formal shelves' shape.** An item's heading opens with the date, or prints none (`1° luglio 1980, Santa Messa per i giovani a Belo Horizonte`; `Omelia nella Santa Messa all'arrivo a Brasilia`), where `parseShelfIndex` reads a trailing `(date)`. The homilies need their own item reader; the URL's `_YYYYMMDD_` group dates an item whose heading prints none.
- **The holds:** some *Acta* homily lines are held. They are mostly *Itinera* lines that name only the rite (`itinera-rule`), and some are curated holds (see the join report and the addresses report).
- **The harvest:** `tools/src/mappings/pontiffs.ts` lists the shelves harvested for each pope (`POPES[].shelves`), and no pope's list has `homilies`. `tools/src/harvest/shelfPages.ts` already resolves year-partitioned shelves (a landing page that links to `/{shelf}/YYYY.index.html`), and `shelf.ts` parses the items of a page. Fixtures are named by `fixtureName(pageSlug, shelf, year)`.
- **The precedent for joining an *Acta*-born record:** SCHEMA, `source`, says: "When vatican.va later shelves an act the registry created from the *Acta*, the shelf record takes the pinned *Acta*-born id … and files the `aas/` or `ass/` shelf in `alsoShelvedAs`." This phase reverses the direction. The *Acta*-born record stays the record, and the shelf adds its fields to it, because no shelf homily may become a record of its own.

## 4. Approaches

1. **Read the shelves' year pages into fixtures, then join offline (chosen).** It reuses the existing shelf parser, page resolver and fixtures. It is deterministic in CI. It costs a one-time fetch of each pope's year pages, a few hundred pages in all.
2. **Guess each record's URL from its date.** Rejected: vatican.va URLs carry the date (`hf_jp-ii_hom_19790128_…`) but not a predictable slug, so the year pages must be read anyway.
3. **Search vatican.va record by record.** Rejected: thousands of live requests, results that cannot be reproduced, and nothing cached for CI.

## 5. Design

### 5.1 Fetching
- Add `homilies` to `POPES[].shelves` for every pope whose vatican.va page links a homilies shelf. Verify each on the live page, and do not infer it: Pius XII and later are expected, and each shelf's spelling is checked.
- Fetch the landing page and every year page into `tools/fixtures/` under the existing naming, and commit them.
- Shelf items go into a join-only stream. They do not enter the ordinary `toDocument` path that mints records.

### 5.2 The join
For each shelf homily, the candidates are the *Acta*-born `homily` records of the same pope with the same date.
- **One candidate:** join.
- **Place is never required** (the owner's ruling). A match is made on pope and date. Place is extra evidence: it decides between candidates where it can, and it is added where a source gives it (§5.5).
- **Several candidates** (two homilies on one day): decide by the place where both sides give one. Compare the shelf title's place (vatican.va titles name the occasion and usually the city or church) with the record's `place` and `venue`. If exactly one candidate agrees, join. Otherwise leave it unjoined and report it as ambiguous.
  - *My call: how places are compared.* The gazetteer holds only the Latin forms the AAS prints, plus an English label, while the shelf titles are in the shelf page's language (Italian for the existing shelf records). So each gazetteer entry gains `shelfNames`: the Wikidata label in the shelf language and in English. The builder already fetches these as review suggestions; now they are kept and cached like the other answers. `shelfNames` are used only to compare shelf titles, never to read the AAS. Fixed sites (Basilica Vaticana, Piazza San Pietro) are compared through their own gazetteer rows. A name that still fails goes to the ambiguous report, and a curated row (§5.4) settles it.
- **No candidate on that date:** look one day either side. Never join automatically on a day off: report it as a date disagreement (§6), for the owner. The Davao Mass of 19/20 Feb 1981 is the known example. A curated row (§5.4) may then join it, and the record's date stays the *Acta*'s unless a correction row rules otherwise.
- **Several shelf items for one record** (vatican.va sometimes splits a homily from its greeting): join only the item whose title marks a homily, and report the others.

### 5.3 Releasing a held line (the owner's approved call, as ruled 2026-12-27)
Some held *Acta* lines name only the rite, mostly journey lines. Such a line is created as a `homily` when vatican.va's homilies shelf corroborates it. That means:
- exactly one shelf homily of the same pope on the line's date is left unjoined after §5.2;
- that day has exactly one held homily-shaped line;
- where both sides name a place, the places do not contradict each other. A missing place on either side does not stop the release.

Where several held lines or several shelf items fall on one day, the place decides as in §5.2, and what it cannot decide is reported as ambiguous.
- Each release is listed in the report, with the line, the shelf title and the URL.
- None is silent. The new ids are pinned.
- A line that still has no unique corroborating item stays held.

### 5.3a A shelf homily matching another genre
*My call:* joins are made to `homily` records only. A shelf homily whose same-date record the *Acta* file as a `discourse-address`, or hold as `listed-twice`, gets no link here. It is reported in its own category, "filed otherwise by the *Acta*", not as unmatched. That category is evidence for a genre review, and it is input to the `speeches` phase.

### 5.4 Curation
A curated table `HOMILY_SHELF_JOINS` decides joins by hand, with one row per decision and evidence quoting both sides, following the conventions of `ACTA_MATCH_OVERRIDES`:
- force a join (a day off, a place the reader cannot compare);
- forbid a join;
- mark a shelf item as not a homily.

### 5.5 What a join writes
- On the record (my call: nothing an *Acta*-born record already says is overwritten):
  - `source.url` stays the *Acta* PDF, or `null` in the fascicle era, as SCHEMA defines it for an `aas/` shelf. `source.retrieved` stays the *Acta* fixture's date.
  - `source.shelfUrl`, new and optional: the vatican.va page.
  - `source.shelfLanguages`, new and optional: the page's languages.
  - `source.shelfRetrieved`, new and optional: the shelf fixture's date.
  - `alsoShelvedAs`: add `homilies`.
  - The record's own `shelf` stays `aas/{year}`, since the *Acta* are its source of record.
  - The new fields are documented in SCHEMA beside `shelfIncipit` and in the JSON schema, and checked by the validator. A field is filled only when a join wrote it.
- **A place from vatican.va** (the owner's ruling): when a joined record has no `place`, and the shelf title names a place that resolves through the gazetteer (`shelfNames`, §5.2), the record gains it with `source: 'vatican.va'`. That is a new value of `DocumentPlace.source`, documented in SCHEMA. `printed` is the name as the shelf title prints it. An *Acta* place is never replaced. Where both exist and disagree, the record keeps the *Acta*'s place, and the disagreement is reported (§6).
- `source.shelfTitle`, a new optional field: the vatican.va title as the shelf prints it, e.g. "Santa Messa nella Solennità dell'Immacolata Concezione". Document it in SCHEMA beside `shelfIncipit`.
- **Unchanged:** the `title` (the AAS's own line), the id, the incipit, the date and the place.
- Which language page `source.url` points to follows what the existing shelf records do.

### 5.6 The eleven Consecrated Life homilies
These are already shelf records on `messages/consecrated_life`. They join by the existing series path and are not touched, except that `homilies` is added to `alsoShelvedAs` where vatican.va also files them there.

## 6. Reporting
A generated report at `docs/superpowers/reports/2026-12-27-homilies-cross-match.md`, with every count computed. Per pope:
- shelf items read;
- joined: one candidate, decided by place, or by curated row;
- *Acta* lines released by corroboration;
- ambiguous;
- date disagreements;
- unmatched shelf items, listed in full, since a shelf homily that joins nothing may point to an *Acta* line we misread;
- *Acta* homily records left without a URL;
- places added from vatican.va, and places where vatican.va and the *Acta* disagree.

The report also states the ASS measurement (§2) as a computed count.

## 7. Left to the builder
- How the join-only stream is wired: beside `toDocument`, or as a pass after the harvest.
- How a homily is told from a greeting in a shelf title (§5.2, last point). Derive the rule from the titles, with counts, and stop to bring it to the owner if it is unclear.
- The fixture layout within the existing naming, and whether the fetch is a mode of the existing fetch tool or a new one.
- The order of the tasks, and measuring before applying as phase 1 did: a measurement report first, then the joins.

## 8. Also in this phase (2026-12-28)

The owner asked for the plan to cover two open items from PR #89 and PR #90 ("Yes" to the plan covering them).

### 8.1 The date conflicts
- **The page prints another day than the index** (AAS 75-I (1983) 940, the Polish bishops at Jasna Góra: record 18 June, page 19 June; AAS 81 (1989) 218, *Vindobonae Iudaeis*: record 23 June, page and vatican.va 24 June). The act's page decides, as for the six journey acts PR #89 dated by their pages: an `ACTA_INDEX_CORRECTIONS` row each, quoting the page's date note, vatican.va as corroboration. The ids follow the date (drafts).
- **Only vatican.va gives another day** (AAS 72 (1980) 937, Fortaleza: the page *Die 8 m. Iulii*, vatican.va 9 July; AAS 75-I (1983) 729, San Salvador: *Die 5 m. Martii*, vatican.va 6 March; AAS 78 (1986) 28, Lomé: *Die 9 m. Augusti*, vatican.va 8 August). The *Acta*'s date stands ("Let's stick with what the Acta print, with vatican.va adding links only"). Each is joined by a curated `HOMILY_SHELF_JOINS` row (§5.4, a day off), and the report lists it as a date disagreement settled for the *Acta*.

### 8.2 The five common declarations without a place
The declarations of 1965-12-07, 1967-10-28, 1995-06-29, 2000-11-09 and 2002-06-10 print no place, or two (PR #90). Their vatican.va pages are read: where a page names exactly one place of signing, the record gains it with `place.source: "vatican.va"` (§5.5), quoted on the `ACTA_COMMON_DECLARATIONS` row; where it names none or two, the record stays unplaced and the row says why. Invariant 26 admits a `vatican.va` place on a homily (§5.5) and on a common declaration.
