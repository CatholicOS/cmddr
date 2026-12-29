# Homilies: the vatican.va Cross-Match Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Join every vatican.va `homilies` shelf item to the *Acta*-born `homily` record it is, so the record carries the vatican.va URL, its languages and its vernacular title, and create a held *Acta* homily line only where the shelf corroborates it; also settle five date conflicts and five unplaced common declarations.

**Architecture:** The homilies shelves are read from checked-in fixtures by a reader of their own into a join-only stream (`tools/src/crossmatch/`), never through `toDocument`. A pure join (`joinHomilies`) pairs shelf items with records by pope and date, using place to decide between candidates, and a curated table settles the rest. The harvest runs the join twice: once after the *Acta* creation, to find the held lines the shelf corroborates (a second creation pass releases them), and once at the end, to write the joins onto the final records.

**Tech Stack:** TypeScript (tsx), vitest, cheerio, the existing Wikidata client (`tools/src/places/wikidata.ts`), curl for the one-time fixture fetch.

**Spec:** `docs/superpowers/specs/2026-12-27-homilies-cross-match-design.md` (approved; §8 added 2026-12-28).

## Global Constraints

- "Let's stick with what the Acta print, with vatican.va adding links only": the id, the AAS `title`, the incipit, the date and an *Acta* place are never changed by a join.
- "place should not be required, it should be considered additional intelligence": a join is made on pope and date; place only decides between candidates and is added where a source gives it.
- No record is created from vatican.va alone. A release creates an *Acta* line, never a shelf item.
- A join the reader cannot decide stays unjoined and is reported; two homilies of one day are never swapped.
- Never join automatically on a day off: report it; only a curated `HOMILY_SHELF_JOINS` row joins it.
- Joins are to `homily` records only; a shelf homily whose same-date record is another genre is reported as "filed otherwise by the *Acta*".
- Every count in a report is computed; none is written by hand.
- The harvest stays offline and byte-deterministic: fixtures are checked in; the only network steps are Task 1's fetch and Task 2's Wikidata labels, both cached.
- User-Agent for every vatican.va or Wikidata request: `cmddr-gazetteer/1.0`. No personal details in any request.
- Ids are drafts: an id may change by a reviewed change; every new *Acta*-born record is pinned in `tools/fixtures/acta/acta-born-ids.json`.
- Commands: `npm run gazetteer` (`-- --offline`), `npm run harvest`, `npm run render`, `npm run reports -- --skip-store`, `VITEST_MIN_THREADS=1 VITEST_MIN_FORKS=1 npm run check`; a single test: `VITEST_MIN_THREADS=1 VITEST_MIN_FORKS=1 npx vitest run tools/test/X.test.ts -t "name"`, from the worktree root.
- Never `git add -A`; commits are signed and end with the session's attribution lines.

## Review Focus

1. **A shelf item whose heading prints no date and whose URL carries none** (an item linking only a PDF, a Leo XIV page with a bare-date slug of another shape): it must be reported as undated, never dropped silently and never joined. Test in Task 1.
2. **The same document listed twice on a shelf** (one item in the year page and again in a neighbouring year page, or two language links to one document): it must join once, not produce two joins to one record or one join and one "unmatched". Test in Task 3.
3. **A record already a shelf record with that URL** (the eleven Consecrated Life homilies; a pinned shelf record): it must join by URL, gain only `homilies` in `alsoShelvedAs`, and keep its `source.url`. Test in Task 3.
4. **A held line at a shared or curated page** (`ACTA_CURATED_ENTRIES`, the comment on `pinFor`: "A later shelf match against the held line (phase 2, the vatican.va cross-match) must not take it"): a release must never create a record for a line `pinFor` refuses or a page `ACTA_SHARED_PAGES` governs. Test in Task 5.
5. **A vatican.va place on a record whose reader place is withheld** (two places, ambiguous, conflicting): the shelf's place must not be written where the *Acta* reader withheld one for a conflict, only where the *Acta* give none. Test in Task 6.

---

### Task 1: The homilies shelves, read into fixtures

**Files:**
- Create: `tools/src/crossmatch/shelf.ts`
- Modify: `tools/fetch-fixtures.sh` (a `homilies <pageSlug>` mode: the landing page and every year page it links)
- Create: `tools/fixtures/{pageSlug}-homilies.html`, `tools/fixtures/{pageSlug}-homilies-{YYYY}.html`
- Test: `tools/test/crossmatch-shelf.test.ts`

**Interfaces:**
- Produces:
  - `interface ShelfHomily { pageSlug: string; issuerId: string; year: string; title: string; date: string | null; headingDate: string | null; slugDate: string | null; url: string; languages: string[] }`. `title` is the heading without its leading date; `date` is `headingDate ?? slugDate`.
  - `const HOMILY_SHELVES: readonly { pageSlug: string; issuerId: string }[]`: every pope whose vatican.va page links `/{lang}/homilies.index.html`, checked on the live page (expected Pius XII to Leo XIV; record which ones were found in a comment).
  - `const HOMILIES_RETRIEVED: string`: the fetch date.
  - `function parseHomilyShelf(html: string, pageSlug: string, issuerId: string, year: string): ShelfHomily[]`
  - `function loadHomilyShelves(): ShelfHomily[]`: every fixture of every `HOMILY_SHELVES` pope, the year pages taken from `resolveShelfPages(landing, 'homilies')` (an aggregate landing is read directly).

- [ ] **Step 1: Check the shelves live and fetch the fixtures.** For each pope in `POPES` (era `shelf`), look for `homilies.index.html` on `https://www.vatican.va/content/{pageSlug}/it.html`, then fetch the landing page and every year page with the new `homilies` mode. Expected: about a few hundred pages in all. Commit the fixtures in this task's commit.
- [ ] **Step 2: Write the failing tests** in `tools/test/crossmatch-shelf.test.ts`:
  - `reads the leading date of a heading`: from the John Paul II 1980 fixture, the item whose URL ends `hf_jp-ii_hom_19800701_giovani-belo-horizonte.html` (or the 1 July Belo Horizonte item, by its title) has `headingDate === '1980-07-01'`, `title` starting `Santa Messa per i giovani a Belo Horizonte`. Its `date` is `'1980-07-01'`.
  - `dates a heading that prints none by its URL`: the item titled `Omelia nella Santa Messa all'arrivo a Brasilia` has `headingDate === null`, and its `slugDate` is the URL's date. Its `date` equals that `slugDate`.
  - `reports an undated item, never drops it` (Review Focus 1): a synthetic page with one `div.item` whose heading has no date and whose link has no date group gives one `ShelfHomily` with `date === null`.
  - `reads every homilies shelf`: `loadHomilyShelves()` returns at least one item for every `HOMILY_SHELVES` pope; every item's `url` is absolute `https://www.vatican.va/content/…`; no `(pageSlug, url)` pair repeats within one year page.
  - `keeps the homilies out of the minting harvest`: no `POPES[].shelves` lists `homilies`.
- [ ] **Step 3: Run them.** `VITEST_MIN_THREADS=1 VITEST_MIN_FORKS=1 npx vitest run tools/test/crossmatch-shelf.test.ts`. Expected: FAIL, module not found.
- [ ] **Step 4: Implement `tools/src/crossmatch/shelf.ts`.** The heading's leading date: `^(\d{1,2})°?\s+(gennaio|…|dicembre)\s+(\d{4}),\s*`, the Italian months, `1°` read as 1. Use `resolveItemUrl` and `extractLanguages` from `tools/src/harvest/dom.ts`. The URL date: the same two shapes `slugDateReadings` reads (`_YYYYMMDD_`, and a bare `/YYYYMMDD-…html`), `YYYYMMDD` order.
- [ ] **Step 5: Run the tests.** Expected: PASS. Then `VITEST_MIN_THREADS=1 VITEST_MIN_FORKS=1 npm run check`. Expected: every test passes; `tsc` clean; validator 0 failures. The data is unchanged: `git status` shows no `data/` change after `npm run harvest`.
- [ ] **Step 6: Commit** the fixtures, the fetch script, the module and the test: "Homilies shelves: fixtures and a reader of their own (join-only)".

### Task 2: Shelf names in the gazetteer

**Files:**
- Modify: `tools/src/places/gazetteer.ts` (`GazetteerEntry.shelfNames?: string[]`)
- Modify: `tools/src/places/wikidata.ts` (`labelsOf(qids: readonly string[], langs: readonly string[]): Promise<Map<string, string[]>>`, cached under `CACHE_DIR` like the other queries)
- Modify: `tools/gazetteer.ts` (writes `shelfNames`: the entry's Wikidata labels in `it` and `en`, deduplicated, sorted)
- Modify: `tools/src/places/curation.ts` (`SHELF_NAME_ROWS: Readonly<Record<string, { names: string[]; evidence: string }>>`, extra names for fixed sites: `st-peters-basilica` ← `Basilica Vaticana`, `Basilica di San Pietro`; `st-peters-square` ← `Piazza San Pietro`; others as the Task 4 report shows the need)
- Modify: `data/gazetteer.json`, `tools/fixtures/gazetteer/wikidata/*.json`
- Test: `tools/test/gazetteer.test.ts`

**Interfaces:**
- Produces: `GazetteerEntry.shelfNames?: string[]`, used only by the shelf-title reader (Task 3), never by the *Acta* reader.

- [ ] **Step 1: Write the failing tests** in `tools/test/gazetteer.test.ts`:
  - `gives each place its Italian and English names for the shelf titles`: `g.get('warsaw')!.shelfNames` contains `'Varsavia'` and `'Warsaw'`; `g.get('st-peters-square')!.shelfNames` contains `'Piazza San Pietro'`.
  - `never reads a shelf name in the Acta`: `resolveForm(g, 'Varsavia')` is `null` (the *Acta* reader reads `forms` only).
- [ ] **Step 2: Run them.** Expected: FAIL (`shelfNames` undefined).
- [ ] **Step 3: Implement** `labelsOf` (one SPARQL query per bucket of QIDs, `rdfs:label` filtered to the given languages) and the gazetteer write, then run `npm run gazetteer` (network, cached). Merge in `SHELF_NAME_ROWS`.
- [ ] **Step 4: Run** `npm run gazetteer -- --offline` twice. Expected: the second run changes no file (deterministic). Then the tests: PASS; `npm run check` passes.
- [ ] **Step 5: Commit**: "Gazetteer: the places' Italian and English names, for reading the shelf titles".

### Task 3: The join

**Files:**
- Create: `tools/src/crossmatch/join.ts`
- Create: `tools/src/crossmatch/curation.ts` (`HOMILY_SHELF_JOINS`)
- Test: `tools/test/crossmatch-join.test.ts`

**Interfaces:**
- Consumes: `ShelfHomily` (Task 1), `GazetteerEntry.shelfNames` (Task 2), `liesWithin` (`tools/src/places/gazetteer.ts`), `ActaHoldRow` (`tools/src/acta/create.ts`).
- Produces:
  - `type ShelfJoinRow = { action: 'join'; recordId: string; evidence: string } | { action: 'forbid'; recordId: string; evidence: string } | { action: 'not-homily'; evidence: string }`
  - `const HOMILY_SHELF_JOINS: Readonly<Record<string, ShelfJoinRow>>`: keyed by `shelfKey(url)`, the URL path without `/content/{pageSlug}/{lang}/`, so all language links of one document share a key.
  - `function shelfKey(url: string): string`
  - `function shelfTitlePlaces(title: string, g: Map<string, GazetteerEntry>): string[]`: the gazetteer ids whose `shelfNames`, `label` or `forms` occur in the folded title as whole words, longest first, a name inside a longer matched name dropped.
  - `function isHomilyTitle(title: string): boolean`: used only to choose among several items for one record.
  - `interface HomilyJoin { item: ShelfHomily; record: DocumentRecord; by: 'url' | 'single' | 'place' | 'curated'; place?: { id: string; printed: string } }`. `place` is the shelf title's place, set when it resolves to exactly one id.
  - `interface HomilyJoinResult { joins: HomilyJoin[]; ambiguous: { item: ShelfHomily; candidates: DocumentRecord[] }[]; dayOff: { item: ShelfHomily; records: DocumentRecord[] }[]; filedOtherwise: { item: ShelfHomily; records: DocumentRecord[] }[]; notHomily: ShelfHomily[]; undated: ShelfHomily[]; unmatched: ShelfHomily[]; releasable: { item: ShelfHomily; hold: ActaHoldRow }[]; placeDisagreements: { record: DocumentRecord; shelfPlace: string }[] }`
  - `function joinHomilies(items: readonly ShelfHomily[], docs: readonly DocumentRecord[], held: readonly ActaHoldRow[], g: Map<string, GazetteerEntry>, rows?: Readonly<Record<string, ShelfJoinRow>>): HomilyJoinResult`. `docs` carry their places; Task 5 places a held line's entry before the call.

The order of the join, per item (spec §5.2, §5.3, §5.3a):
1. A curated row decides first: `not-homily` → `notHomily`; `join` → join to `recordId` (`by: 'curated'`), even a day off; `forbid` removes `recordId` from the candidates.
2. A record whose `source.url` or `source.shelfUrl` has the item's `shelfKey` → join `by: 'url'`.
3. The candidates are the same pope's `homily` records on the item's date. One → `single`. Several → the place: candidates whose place id equals, or lies within, or contains a `shelfTitlePlaces` id (`liesWithin` either way); exactly one → `place`; otherwise → `ambiguous`.
4. None: a record of another genre that day → `filedOtherwise`; a homily record one day either side → `dayOff`; a held homily-shaped line of the pope that day (`hold.reason === 'itinera-rule'`, its `itineraClass` unread `rite-only`, `crowd` or `no-act`) → see the release rule; else → `unmatched`.
5. Several items for one record: join only the one `isHomilyTitle` marks; the others go to `notHomily`. If none or several are marked, all go to `ambiguous`.
6. The release (spec §5.3): `releasable` gets `(item, hold)` only where, after steps 1-5, the day has exactly one unjoined item of the pope and exactly one held homily-shaped line, and their places do not contradict (a missing place on either side does not stop it). Where several of either fall on the day, the place decides as in step 3; the rest → `ambiguous`.
7. `placeDisagreements`: a join whose record has an *Acta* place and whose item resolves to exactly one shelf place, neither within the other.

- [ ] **Step 1: Write the failing tests** with synthetic records and items (`tools/test/crossmatch-join.test.ts`):
  - `joins the one homily of the day` → `by: 'single'`.
  - `decides two homilies of one day by place, never swaps them`: records at `krakow` and `warsaw` on one date; items titled `… a Cracovia` and `… a Varsavia` join crosswise correctly; with both titles naming no place → both `ambiguous`, no join.
  - `never joins a day off by itself`: a record on 1981-02-19, an item on 1981-02-20 → `dayOff`, no join; with a `join` row for the item's key → `by: 'curated'`, and the record's date is untouched.
  - `files another genre's same-day record as filed otherwise`: only a `discourse-address` that day → `filedOtherwise`.
  - `joins one document listed twice once` (Review Focus 2): two items with the same `shelfKey` (an `it` and a `pt` link) → one join.
  - `joins a shelf record by its URL and keeps its url` (Review Focus 3): a record with `source.url` = the item's `it` URL → `by: 'url'`.
  - `releases a held line only on one-to-one corroboration`: one held `rite-only` line and one unjoined item on its date → `releasable` has it; two held lines with no place → `ambiguous`, nothing releasable; a held line whose place contradicts the item's → nothing releasable.
  - `chooses the homily among a homily and its greeting`: items `Saluto ai fedeli …` and `Santa Messa …` on one record's date → the `Santa Messa` item joins, the greeting goes to `notHomily`.
  - `keeps HOMILY_SHELF_JOINS live`: every key is the `shelfKey` of an item `loadHomilyShelves()` returns, and every `recordId` names a record in `data/documents/`.
- [ ] **Step 2: Run them.** Expected: FAIL, module not found.
- [ ] **Step 3: Implement** `join.ts` and `curation.ts` (an empty table with its doc comment, conventions as `ACTA_MATCH_OVERRIDES`: each row quotes both sides). `isHomilyTitle`: true where the title names the Mass or a homily (`Omelia`, `Santa Messa`, `Messa`, `Celebrazione eucaristica`, `Divina Liturgia`, `Eucaristia`, `Vespri` included); Task 4 measures it over every title and brings it to the owner if unclear.
- [ ] **Step 4: Run the tests.** Expected: PASS; `npm run check` passes; no `data/` change.
- [ ] **Step 5: Commit**: "Homilies cross-match: the join, the shelf-title places and the curated table".

### Task 4: The measurement report (STOP after this task for the owner)

**Files:**
- Create: `tools/homilies-cross-match-report.ts`
- Modify: `tools/regenerate-reports.ts` (register `2026-12-27-homilies-cross-match.md`)
- Create: `docs/superpowers/reports/2026-12-27-homilies-cross-match.md`
- Test: `tools/test/crossmatch-report.test.ts`

**Interfaces:**
- Consumes: `loadHomilyShelves`, `joinHomilies`, `loadGazetteer`; the committed `data/documents/`; the held lines from a `createFromActa` run as `tools/acta-addresses-report.ts` makes one (its plain run: `applyActa`, `applyPins`, `createFromActa` over the shelf records), with the held lines' places read by `applyPlaces` on throwaway `toActaDocument(entry, issuerId, { genre: 'homily' }, category)` records.

The report, every count computed (spec §6): per pope, shelf items read; joined by url, single, place and curated; releasable lines (each with its line, the shelf title and the URL); ambiguous; day off; filed otherwise (by the record's genre); not a homily; undated; unmatched, listed in full; *Acta* homily records left without a shelf URL; shelf places that would be added; place disagreements. It also gives the counts behind `isHomilyTitle`: titles it marks, titles it does not, and the competing-item groups it decided. It also gives the ASS measurement: the number of ASS index entries whose text matches `/homil/i`, and that no ASS-era pope has a homilies shelf.

- [ ] **Step 1: Write the failing test** `tools/test/crossmatch-report.test.ts`: `accounts for every shelf item once`: the per-pope categories sum to `loadHomilyShelves().length` (the generator throws where they differ, and the test runs the generator's exported `measure()`).
- [ ] **Step 2: Run it.** Expected: FAIL.
- [ ] **Step 3: Implement** the report with an exported `measure(): Measurement`, register it, and run `npm run reports -- --skip-store`.
- [ ] **Step 4: Run** `npm run check`. Expected: PASS, no `data/` change.
- [ ] **Step 5: Commit**: "Homilies cross-match: measured before it is applied".
- [ ] **Step 6: STOP.** Bring the owner the report's counts, the `isHomilyTitle` measurement, the releasable lines, and the ambiguous and day-off lists. Only the owner's rulings, recorded as `HOMILY_SHELF_JOINS` rows or as a changed rule, let Task 5 start.

### Task 5: Releasing the corroborated lines in the harvest

**Files:**
- Modify: `tools/src/acta/create.ts` (`ActaCreateOptions.corroborated?: ReadonlyMap<string, { url: string; title: string }>`: keyed by `curationKey(entry)`)
- Modify: `tools/src/harvest/run.ts`
- Modify: `tools/fixtures/acta/acta-born-ids.json` (a pin per released record)
- Test: `tools/test/crossmatch-release.test.ts`, `tools/test/harvest-data.test.ts` (counts)

**Interfaces:**
- Consumes: `joinHomilies(...).releasable` (Task 3).
- Produces: `createFromActa(..., { corroborated })` creates a line in `corroborated` as a `homily` instead of holding it by `itinera-rule`, and its record's note names the shelf URL. Every other guard still runs before it: the duplicate guard, `listed-twice`, the shared page, the date, and the reprint. The creator ignores a `corroborated` key that `ACTA_CURATED_ENTRIES` or `ACTA_SHARED_PAGES` names (Review Focus 4).

- [ ] **Step 1: Write the failing tests** (`tools/test/crossmatch-release.test.ts`):
  - `creates a corroborated line as a homily, through the guards`: an `itinera-rule` hold, re-run with its key in `corroborated` → created, `genre: 'homily'`; the same key on an entry the duplicate guard holds → still held.
  - `never releases a curated or shared page` (Review Focus 4): a key in `ACTA_CURATED_ENTRIES` or `ACTA_SHARED_PAGES` given in `corroborated` → not created (the release never reaches it); `pinFor` returns `undefined` for it.
  - `pins every released record`: every Acta-born homily record whose creation note names a shelf URL has a pin at its reference.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement.** In `run.ts`, after the first `createFromActa`: place a `structuredClone` of the shelf and created records with `applyPlaces`, run `joinHomilies` over them and the held lines, and if `releasable` is non-empty, run `createFromActa` again with `corroborated` built from it, and use that result. Print the releases (`Released by vatican.va: N`, each line's key, id and URL). Then run `npm run harvest`, append a pin per released record (`{ id, idStatus, acta }`, as the file's entries are), and harvest again.
- [ ] **Step 4: Run** `npm run harvest` twice. Expected: the second run changes nothing. Then `npm run render && npm run reports -- --skip-store` and `npm run check`. Expected: PASS. In the counts tests in `harvest-data.test.ts`, every number moves by exactly the release count. Every pre-existing record is byte-identical: check with a `node` comparison against `origin/main`'s `data/documents/` (records added: only the releases; changed: none).
- [ ] **Step 5: Commit**: "Homilies cross-match: create the held lines vatican.va's homilies shelf corroborates".

### Task 6: Writing the joins

**Files:**
- Modify: `tools/src/types.ts` (`source.shelfUrl?`, `source.shelfLanguages?`, `source.shelfTitle?`, `source.shelfRetrieved?`; `DocumentPlace.source` adds `'vatican.va'`)
- Create: `tools/src/crossmatch/apply.ts` (`applyHomilyJoins(result: HomilyJoinResult, retrieved: string): { written: number; placesAdded: number }`)
- Modify: `tools/src/harvest/run.ts` (the final join and `applyHomilyJoins`, after `applyPlaces`)
- Modify: `tools/src/places/apply.ts` (`reapplyPlaces` strips `aas-index` places only, as now; confirm a `vatican.va` place survives)
- Modify: `tools/src/validate/invariants.ts` (rule 26: `vatican.va` on `homily` and on `common-declaration`; a new rule: `shelfUrl`, `shelfLanguages`, `shelfTitle` and `shelfRetrieved` stand together, only with `'homilies'` in `alsoShelvedAs`)
- Modify: `schema/document.schema.json`, `SCHEMA.md` (the four fields beside `shelfIncipit`; place source `vatican.va`; invariant 26 and the new rule's text)
- Modify: `tools/homilies-cross-match-report.ts` (it now reads the applied joins)
- Test: `tools/test/crossmatch-apply.test.ts`, `tools/test/harvest-data.test.ts`

What a join writes (spec §5.5, §5.6):
- `url`, `single`, `place` and `curated` joins: `alsoShelvedAs` gains `'homilies'` (once, sorted as the field is elsewhere).
- Non-`url` joins only: `shelfUrl` (the item's URL), `shelfLanguages` (the item's languages), `shelfTitle` (the item's title as printed, its leading date included), `shelfRetrieved` (`HOMILIES_RETRIEVED`). `url` joins keep their `source.url`, and get no `shelfUrl`.
- A place, `{ id, printed, source: 'vatican.va' }`, only where the record has no `place`, the reader gave none (it is not in `applyPlaces`' withheld lists), and the item's title resolves to exactly one id; `printed` is the name as the title prints it.
- Nothing else changes.

- [ ] **Step 1: Write the failing tests** (`tools/test/crossmatch-apply.test.ts`):
  - `writes only the shelf fields`: after `applyHomilyJoins`, a joined record differs from its copy before only in `source.shelfUrl`, `source.shelfLanguages`, `source.shelfTitle`, `source.shelfRetrieved`, `source.alsoShelvedAs` and, where added, `place`.
  - `never replaces or overrides a withheld Acta place` (Review Focus 5): a record with an `aas-index` place keeps it, and the disagreement is reported. A record the reader withheld as `twoPlaces` or `conflicting` gets no `vatican.va` place.
  - `is refused by invariant 26 on another genre`: a `vatican.va` place on a `discourse-address` fails rule 26.
  - `adds homilies to the Consecrated Life records' alsoShelvedAs, keeping their url`: for each of the eleven `world-day-for-consecrated-life-*` records the homilies shelf lists.
  - `keeps the additivity check`: `reapplyPlaces` drift is empty over the data.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Implement** the types, `apply.ts`, the run.ts wiring, the validator, the schema and SCHEMA.md; then `npm run harvest && npm run render && npm run reports -- --skip-store`.
- [ ] **Step 4: Run** `npm run harvest` twice (the second run changes nothing) and `npm run check`. Expected: PASS. Against `origin/main`'s data, only the shelf fields, `alsoShelvedAs` and the added places change, plus Task 5's releases.
- [ ] **Step 5: Commit**: "Homilies cross-match: each joined record carries its vatican.va page".

### Task 7: The five date conflicts (spec §8.1)

**Files:**
- Modify: `tools/src/acta/curation.ts` (`ACTA_INDEX_CORRECTIONS`: `'1983:940'` and `'1989:218'`, each `{ printed, date, indexLine, evidence }` as the rows of commit 5c5e8c9 are)
- Modify: `tools/src/crossmatch/curation.ts` (three `HOMILY_SHELF_JOINS` `join` rows: Fortaleza, AAS 72 (1980) 937, `mag:ioannes-paulus-ii/homily-1980-07-08-2`, vatican.va `hf_jp-ii_hom_19800709_fortaleza-brazil`; San Salvador, AAS 75-I (1983) 729; Lomé, AAS 78 (1986) 28)
- Modify: `tools/fixtures/acta/acta-born-ids.json` (the two corrected records' pins follow their new ids)
- Test: `tools/test/crossmatch-join.test.ts`, `tools/test/acta-create.test.ts`

The rows' evidence: read the AAS page in the cached PDF (`/home/johnrdorazio/development/sources/AAS/pdf/`, `pdftotext` to the scratchpad) and quote its date note. Expected notes (from spec §8.1, PR #89): 940 *Die 19 m. Iunii a. 1983*; 218 *Die 24 m. Iunii a. 1988*; 937 *Die 8 m. Iulii a. 1980*; 729 *Die 5 m. Martii a. 1983*; 28 *Die 9 m. Augusti a. 1985*. Quote the vatican.va URL from the fixture. A note that differs from these expected values is a STOP: bring it to the owner.

- [ ] **Step 1: Write the failing tests**:
  - `dates Jasna Góra and Vienna by their pages`: the record at AAS 75-I 940 has `date: '1983-06-19'`, and the one at AAS 81 218 `date: '1988-06-24'`.
  - `joins Fortaleza, San Salvador and Lomé a day off and keeps the Acta's dates`: their records carry `source.shelfUrl` and keep the dates `1980-07-08`, `1983-03-05` and `1985-08-09`.
- [ ] **Step 2: Run them.** Expected: FAIL.
- [ ] **Step 3: Add the rows**, harvest, update the two pins, harvest again, render, regenerate the reports.
- [ ] **Step 4: Run** `npm run check`. Expected: PASS; the report's day-off list shows the three as joined by a curated row.
- [ ] **Step 5: Commit**: "Date the Jasna Góra and Vienna addresses by their pages; join Fortaleza, San Salvador and Lomé a day off".

### Task 8: The five unplaced common declarations (spec §8.2)

**Files:**
- Modify: `tools/src/acta/curation.ts` (`CommonDeclarationRow.shelfPlace?: { id: string; printed: string; evidence: string }`, or a `placeNone` note)
- Modify: `tools/src/acta/create.ts` (`toCommonDeclarationDocument` writes `{ id, printed, source: 'vatican.va' }` from `shelfPlace` where the row has no `place`)
- Modify: `tools/src/places/curation.ts` (a gazetteer row if a place is new)
- Test: `tools/test/common-declarations.test.ts`

- [ ] **Step 1: Read** the five rows' `vatican` pages (1965-12-07, 1967-10-28, 1995-06-29, 2000-11-09, 2002-06-10), with User-Agent `cmddr-gazetteer/1.0`. Note each page's place of signing as printed.
- [ ] **Step 2: Write the failing tests**: `places from vatican.va the declarations whose page names one place`, with the exact expectations Step 1 found: `source: 'vatican.va'`, and `printed` as the page prints it. `leaves unplaced a declaration whose page names none or two`: the remaining dates, each row carrying a note quoting why. Update the existing `places none where the text names no place` test's date list to the remaining ones.
- [ ] **Step 3: Run them.** Expected: FAIL.
- [ ] **Step 4: Implement**, harvest, render, and regenerate the reports. The places report's text-place check reads `place.source` `acta-text` only; make it check `vatican.va` declaration places against their rows too.
- [ ] **Step 5: Run** `npm run check`. Expected: PASS.
- [ ] **Step 6: Commit**: "Common declarations: the place vatican.va gives where the Acta print none".
