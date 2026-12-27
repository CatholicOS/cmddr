# Places, phase 1 (from the AAS index) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Give every homily and discourse-address whose AAS index line states a place a `place` that quotes the line and resolves to a reviewed gazetteer entry (Wikidata item, label, country), searchable by country and place in the registry.

**Architecture:** A reader (`tools/src/places/read.ts`) extracts the printed place phrase from each index entry, in index order, carrying a lead line's place to its dittos. A committed gazetteer (`data/gazetteer.json`, written offline by `tools/gazetteer.ts` from cached Wikidata responses and curated rows) maps every printed form to one place. A harvest post-pass (`applyPlaces`) adds `place` to the records; the renderer adds a place column and `by-country` / `by-place` pages.

**Tech Stack:** TypeScript (tsx), vitest, ajv (schema), the Wikidata API (`wbsearchentities` / `wbgetentities`) in the offline tool only.

**Spec:** docs/superpowers/specs/2026-12-26-places-and-journeys-design.md (§§4.1, 5.1, 5.2, 5.4, 7, 7a). Journeys (§4.2, §5.3) are phase 2, after the vatican.va cross-match (§7.1), and are out of this plan.

**Base:** before Task 1, rebase feat/places-journeys onto feat/acta-deferred (which carries the *Itinera* records); if that branch has merged, onto main.

## Global Constraints

- `place` is purely additive: no id, title, date, genre, `acta` or other field of any record changes (§3, §7.3). The harvest's id set before and after this plan is identical.
- `place` only on genre `homily` and `discourse-address` (§2).
- One place per act; a line naming two places, or a form resolving to two places, gives no place and is reported (§5.2, §5.1).
- The harvest never calls the network; `tools/gazetteer.ts` does, and only it writes `data/gazetteer.json` and `data/gazetteer-review.json` (§2 anti-goals).
- Gazetteer `status` ∈ `auto` | `reviewed` | `unresolved`; `country` ISO 3166-1 alpha-2 or `null` with `countries` (Jerusalem: `null`, `["IL", "PS"]`) (§5.1, §7a).
- Rome and the Vatican: St Peter's Basilica and the Apostolic Palace `within` Vatican City (`VA`); the Lateran, St Mary Major, St Paul's Outside the Walls `within` Rome (`IT`); Castel Gandolfo its own place (`IT`) (§7.2).
- A site carries `within` its municipality; a region- or country-only reading is a place at that level (§7a).
- `place.source` is `aas-index` for every value this plan writes; `carried: true` marks a place carried from a lead line (§7a).
- Every curated row quotes its source; every curated table has a liveness test; reports are generated and deterministic (repository practice).
- Signed commits, staged by path; trailers `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_01MsFmrFA9kFpwqGAmHsN6nJ`.

## Review Focus

1. **An addressee read as a place.** *Ad episcopos Poloniae* names whom, not where: an addressee's genitive or adjective never gives a place unless the line also says where (*Varsaviae*, *in urbe …*). Test in Task 1.
2. **A carried place running past its scope.** It stops at a line naming another place, at a new journey heading, at a new category heading and at a new dated stop line whose own text names a place. Test in Task 1.
3. **A form shared by two places** (*Santiago*, *Sancti Iacobi*, *Alexandria*): it resolves to no place unless a curated row names one, with the line quoted. Test in Task 2.
4. **A record with two index entries** (a reprint, `alsoPages`) whose entries give different places: no place, reported. Test in Task 3.
5. **A venue taken for the place**: *in aëroportu*, *in cathedrali templo* go to `venue`, never to the gazetteer. Test in Task 1.

---

### Task 1: The place reader and the measurement

**Files:**
- Create: `tools/src/places/read.ts`
- Create: `tools/places-report.ts` → `docs/superpowers/reports/2026-12-26-places.md`
- Modify: `package.json` (add `places-report` to the `reports` script, in the existing pattern)
- Test: `tools/test/places-read.test.ts`

**Interfaces:**
- Consumes: `ActaEntry` (tools/src/acta/index.ts), the parsed entries of every AAS fixture in index order (as `tools/acta-addresses-report.ts` loads them).
- Produces:
  - `interface PlaceReading { printed: string; venue?: string; carried?: true; line: string }`
  - `readPlace(description: string): { printed: string; venue?: string } | null | 'two-places'`
  - `placesForEntries(entries: readonly ActaEntry[]): Map<string, PlaceReading | 'two-places'>`, keyed by `pagelessKey(entry)` + `|` + page, for entries of the categories `addressRuled` covers (tools/src/acta/address.ts).

- [ ] **Step 1: Write the failing tests** in `tools/test/places-read.test.ts`, each on a quoted fixture line:
  - `readPlace('In urbe Puebla habita homilia')` → `{ printed: 'Puebla' }`
  - `readPlace('Mexicopoli habitae allocutiones')` → `{ printed: 'Mexicopoli' }`
  - `readPlace('Statio Dominicopoli, in Reipublicae Dominicanae urbe principe, ibique habitae allocutiones et homiliae')` → `{ printed: 'Dominicopoli' }`
  - Review Focus 1: `readPlace('Ad episcopos Poloniae')` → `null`
  - Review Focus 5: a line with *in aëroportu* and a city → `printed` is the city, `venue: 'in aëroportu'`
  - a line naming two cities → `'two-places'`
  - Review Focus 2: `placesForEntries` over the fixture run of AAS 71 (1979) *Itinera* (aas-71-1979.txt from l. 522): the `» »` entries after *Mexicopoli habitae allocutiones* carry `Mexicopoli` with `carried: true`, and the carry stops at *In urbe Puebla habita homilia* and at the next category heading.
- [ ] **Step 2: Run** `npx vitest run tools/test/places-read.test.ts` — expected: FAIL (module not found).
- [ ] **Step 3: Implement** `readPlace` and `placesForEntries` in `tools/src/places/read.ts`. The forms to read: *in urbe X*, *X-i/-ae* locative before *habit-*, *Statio X*, *in X* after the act noun, *apud X*. Forms not read give `null`, never a guess. The carry follows the four stops of Review Focus 2.
- [ ] **Step 4: Run** the test — expected: PASS.
- [ ] **Step 5: Write the measuring report** `tools/places-report.ts`. Over every AAS fixture, for homily and address entries:
  - entries read, carried, `two-places` and unread, by category and by decade;
  - every distinct printed form with its count and three sample lines, sorted by count;
  - the 30 most frequent unread line shapes, so that a missed form is visible.

  Generate it twice and check with `cmp` that the outputs are identical.
- [ ] **Step 6: Commit** the reader, the test, the report generator, the report and package.json.

### Task 2: The gazetteer

**Files:**
- Create: `tools/src/places/gazetteer.ts` (types, loading, `resolveForm`)
- Create: `tools/gazetteer.ts` (the offline builder; npm script `gazetteer`)
- Create: `tools/src/places/curation.ts` (`PLACE_ROWS`: curated entries, forms and overrides)
- Create: `data/gazetteer.json`, `data/gazetteer-review.json`, `tools/fixtures/gazetteer/wikidata/` (cached API responses)
- Test: `tools/test/gazetteer.test.ts`

**Interfaces:**
- Consumes: Task 1's report data: every distinct printed form, from `placesForEntries`.
- Produces:
  - `interface GazetteerEntry { wikidata: string; label: string; country: string | null; countries?: string[]; within?: string; forms: string[]; status: 'auto' | 'reviewed' | 'unresolved'; note?: string }`
  - `loadGazetteer(path?: string): Map<string, GazetteerEntry>`
  - `resolveForm(gazetteer, printed: string): string | null | 'ambiguous'`, which returns a place id.

- [ ] **Step 1: Write the failing tests:**
  - every form appears in exactly one entry;
  - every `within` resolves to an entry;
  - `country` matches `/^[A-Z]{2}$/` or is `null` with `countries`;
  - every `wikidata` matches `/^Q\d+$/`.
  - Ruling 2:
    - `st-peters-basilica.within === 'vatican-city'`, `vatican-city.country === 'VA'`;
    - `lateran-basilica.within === 'rome'`, `rome.country === 'IT'`;
    - `castel-gandolfo.country === 'IT'`.
  - Jerusalem: `country === null`, `countries` = `['IL', 'PS']`.
  - Review Focus 3: `resolveForm(g, 'Santiago')` → `'ambiguous'` unless a `PLACE_ROWS` row names one place.
  - Liveness: every `PLACE_ROWS` row's form is read at least once by `placesForEntries`.
- [ ] **Step 2: Run** `npx vitest run tools/test/gazetteer.test.ts`. Expected: FAIL.
- [ ] **Step 3: Implement the builder** `tools/gazetteer.ts`. For each printed form it uses curated rows first. Otherwise it looks up the cached Wikidata response, fetching and caching it when it is absent, under a generic User-Agent `cmddr-gazetteer/1.0`. It looks up the Latin then the English label and aliases. The form passes as `auto` only when exactly one candidate is an instance of human settlement (Q486972) or its subclasses, or a country, and that candidate has one country (P17). Anything else goes to `data/gazetteer-review.json`. Curated rows (`PLACE_ROWS`) give `reviewed` entries: the Rome and Vatican sites of ruling 2, Jerusalem, and every form the review queue resolves by hand, each row quoting the line.
- [ ] **Step 4: Run** `npm run gazetteer`, then run it again with the network off: the output must be byte-identical. Then run the tests: PASS.
- [ ] **Step 5: Commit** the builder, the curation table, the cache, both data files and the test.

### Task 3: The `place` field

**Files:**
- Modify: `schema/document.schema.json` (add `place`), `tools/src/types.ts` (`place?: DocumentPlace`)
- Create: `tools/src/places/apply.ts`
- Modify: `tools/src/harvest/run.ts` (call `applyPlaces` after creation and the ordinal passes, before writing)
- Modify: `tools/src/validate/invariants.ts` (a new invariant: `place.id` resolves in the gazetteer; `place` only on homily and discourse-address)
- Test: `tools/test/places-apply.test.ts`, `tools/test/invariants.test.ts`

**Interfaces:**
- Consumes: `placesForEntries` (Task 1), `loadGazetteer`, `resolveForm` (Task 2).
- Produces:
  - `interface DocumentPlace { id: string; printed: string; source: 'aas-index'; venue?: string; carried?: true }`
  - `applyPlaces(docs: DocumentRecord[], entries: readonly ActaEntry[], gazetteer): { placed: number; unresolved: Array<{ id: string; printed: string }>; conflicting: string[] }`

- [ ] **Step 1: Write the failing tests:**
  - A record whose entry reads *In urbe Puebla* gets `place: { id: 'puebla', printed: 'Puebla', source: 'aas-index' }`.
  - A record of genre `apostolic-letter` gets no place.
  - Review Focus 4: a record whose two entries (`alsoPages` or `ACTA_REPRINTS`) read different places gets no place and is listed in `conflicting`.
  - An unresolved form gives no place and is listed in `unresolved`.
  - `applyPlaces` changes no other field: deep-equal the record without `place` before and after.
  - Invariant: `place.id` absent from the gazetteer fails validation.
- [ ] **Step 2: Run** the tests. Expected: FAIL.
- [ ] **Step 3: Implement** `applyPlaces` and the invariant. Match a record to its entries by its `acta` reference (as `actaRefOf` reads it), plus the reprint entries an `ACTA_REPRINTS` row ties to it and the entry's own `alsoPages`. Add the schema field.
- [ ] **Step 4: Run** the tests: PASS. Then run `npx tsc --noEmit`: clean.
- [ ] **Step 5: Commit.**

### Task 4: Harvest, registry pages and documentation

**Files:**
- Modify: `tools/src/render/table.ts` (a Place column showing the gazetteer label, with the `venue` after it)
- Create: `tools/src/render/placeMd.ts` (`registry/places/by-country/{CC}.md`, `registry/places/by-place/{id}.md`)
- Modify: `tools/src/render/run.ts`, `tools/src/render/indexMd.ts` (links to the new pages)
- Modify: `README.md`, `SCHEMA.md` (the `place` field, the gazetteer, ruling 2, the `npm run gazetteer` step)
- Modify: `data/documents/**`, `registry/**` (regenerated)
- Test: `tools/test/render.test.ts`, `tools/test/harvest-data.test.ts`

- [ ] **Step 1: Write the failing tests:**
  - The render puts the label *Puebla* in the Place column of a placed record.
  - `by-country/MX.md` lists it; a page for a site lists the site; a country's page lists the acts at its sites too (resolved through `within`).
  - harvest-data:
    - the id set equals that of the base commit (the Global Constraint);
    - the number of placed records equals the report's count;
    - no record outside homily and discourse-address has a place.
- [ ] **Step 2: Run** the tests. Expected: FAIL.
- [ ] **Step 3: Implement** the renderer pages.
- [ ] **Step 4: Run** `npm run harvest`, `npm run render` and `npm run reports -- --skip-store` twice and confirm the outputs are identical, then `VITEST_MIN_THREADS=1 VITEST_MIN_FORKS=1 npm run check`. Expected: all pass, and a second run leaves the tree clean.
- [ ] **Step 5: Update** README.md and SCHEMA.md in the existing style, and add a §1 summary to the places report: placed, carried, unresolved and conflicting, by pope.
- [ ] **Step 6: Commit** the code and docs first, then the regenerated data, registry and reports in a separate commit.
