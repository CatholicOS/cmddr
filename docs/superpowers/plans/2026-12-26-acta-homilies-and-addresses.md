# Homilies, Sermons and Allocutions from the *Acta*: Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Create a record, citable by its *Acta* reference, for every AAS and ASS index entry under *Homiliae*, *Sermones* and *Allocutiones*, plus Pius XII's Lenten addresses under *Hortationes*. The new records are measured, and the owner rules on them, before any is committed.

**Architecture:** The *Acta* creator (`tools/src/acta/create.ts`, `createFromActa`) gains the three categories. In them, an entry takes a provisional id unless a curated row names its head as a true incipit. The ordinal pass numbers *Acta*-born provisional records by page. A generated report compares the creator with and without the new categories, and the plan STOPs there for the owner's rulings. The rulings become curated rows, and then the harvest is run and the new ids are pinned.

**Tech Stack:** TypeScript (tsx), vitest; `npm run harvest`, `npm run render`, `npm run reports -- --skip-store`, `npm run check`.

**Spec:** `docs/superpowers/specs/2026-12-26-acta-homilies-and-addresses-design.md`

## Global Constraints

- The harvest and the reports are deterministic: running them twice gives no diff. The harvest never reads the previous `data/`.
- A pinned id never changes silently. Existing rows of `tools/fixtures/acta/acta-born-ids.json` stay byte-unchanged; only rows are added.
- No existing record changes except by the owner's ruling (§5.2's joins).
- Report prose comes from data. No count is typed by hand.
- Curated rows quote their evidence (the index line, plus the store text where it is needed), and each table has a liveness test. A rule's corpus-wide effect is counted before the rule is accepted.
- The owner's rulings are quoted where they are applied: "owner, 2026-12-26".
- Never `git add -A`. `node_modules` is a symlink.
- Branch `feat/acta-addresses`, stacked on `feat/aas-ungated` (PR #79). Rebase on `main` once #79 merges.
- Commit trailers: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_01MsFmrFA9kFpwqGAmHsN6nJ`.
- Tasks 1–3 gate on the unit tests and `tsc`. Data tests that compare a re-run with the committed `data/` may fail until Task 5. #72 set this precedent; the implementer lists each such failure and shows it is only that.

## Review Focus

1. **A same-date shelf record with no incipit holds every address of that day.** The possible-identity rule (`create.ts`, about line 822) holds an entry beside *any* same-date record with no incipit, such as a provisional message. Expected: the report breaks the `possible-identity` holds down by the candidate's genre, so the owner can rule where a message and an address cannot be one act (Task 3).
2. **Two entries of one stem on one page.** Page order ties. Expected: the tie is broken by title in codepoint order, deterministically (Task 1 test).
3. **An entry with a month-only or unprinted date.** Expected: held `unresolvable-date`, as today, never given a provisional id with a guessed day (Task 2 test).
4. **An ASS `ALLOCUTIO` entry.** Its incipit comes from the act's own opening (`assIncipit`), which is a true incipit. Expected: it mints from it, untouched by the address-incipit rule (Task 2 test).
5. **Pius XII's 1948 *Hortationes* heading.** Expected: the Lenten address of AAS 40 (1948) 315 is created as `discourse-address`, while *Ad clerum indigenam*, AAS 40 (1948) 374, stays matched to `mag:pius-xii/in-auspicando-super-1948` (Task 2 test).

---

### Task 1: Ordinals by page for *Acta*-born records

**Files:**
- Modify: `tools/src/harvest/ordinals.ts` (`assignProvisionalOrdinals`, and its doc comment)
- Modify: the comment at `tools/src/harvest/run.ts:306`
- Test: `tools/test/ordinals.test.ts` (create it if no ordinals test file exists; otherwise extend the existing one)

**Interfaces:**
- Produces: `assignProvisionalOrdinals(docs: DocumentRecord[]): void`. The signature is unchanged. Within a group, *Acta*-born records come first. A record is *Acta*-born when `source.shelf` matches `/^(aas|ass)\//` and it carries `acta`. They are ordered by `acta`: `series` (ASS before AAS), `volume`, `part` (absent < `I` < `II`), `page`, then title in codepoint order. All other records follow, in title order, as today.
- Exports `actaOrder(a: DocumentRecord, b: DocumentRecord): number`, for the tests.

- [ ] **Step 1: Write the failing tests**

```ts
it('numbers the Acta-born records of one stem by page, before shelf records', () => {
  const docs = [
    prov('mag:pius-xii/discourse-address-1948-01-08', 'Zeta', { shelf: 'aas/1948', page: 80 }),
    prov('mag:pius-xii/discourse-address-1948-01-08', 'Alpha', { shelf: 'aas/1948', page: 73 }),
    prov('mag:pius-xii/discourse-address-1948-01-08', 'Beta', { shelf: 'speeches' }),
  ];
  assignProvisionalOrdinals(docs);
  expect(docs.map((d) => [d.title, d.id.split('-').pop()])).toEqual([['Zeta', '2'], ['Alpha', '1'], ['Beta', '3']]);
});
it('breaks a page tie by title, in codepoint order', () => { /* two aas records at one page, titles 'Ád' and 'Ad': 'Ad' is -1 */ });
it('leaves a group with no Acta-born record in title order, as before', () => { /* three shelf records: -1,-2,-3 by title */ });
```

- [ ] **Step 2: Run them and see them fail.** Run `npx vitest run tools/test/ordinals.test.ts`. Expected: the first test FAILS, because title order gives Alpha -1, Beta -2, Zeta -3.
- [ ] **Step 3: Implement the order** in `assignProvisionalOrdinals`, keeping the codepoint comparison for titles.
- [ ] **Step 4: Run them and see them pass.** Run the same command. Expected: PASS.
- [ ] **Step 5: Measure on today's data.** Run `npm run harvest && npm run render && git status --short data registry`.
  - Expected: no change. Every existing *Acta*-born group of two or more either has page order equal to title order or does not exist.
  - If any id changes, STOP and report NEEDS_CONTEXT, listing each changed id and its group (spec §5.1: no existing pinned id is renumbered without a ruling). Restore with `git checkout data registry` before stopping.
- [ ] **Step 6: Run `npm run check` (PASS), then commit** "Number Acta-born provisional records by page (spec §5.1, owner 2026-12-26)".

### Task 2: The address categories in the creator

**Files:**
- Modify: `tools/src/acta/create.ts`, which gets:
  - `CREATED_CATEGORIES` +3;
  - `ADDRESS_CATEGORIES`;
  - `addressIncipit`, used in `toActaDocument` and in the guard reads of `entry.incipit` for these categories;
  - `ActaCreateOptions.withoutAddresses`;
  - the `ACTA_CREATE_AS` class override.
- Modify: `tools/src/acta/curation.ts`, which gets the `ACTA_ADDRESS_INCIPITS` and `ACTA_CREATE_AS` tables.
- Modify: `SCHEMA.md` and `README.md`, the sentence listing the created categories.
- Test: `tools/test/acta-create.test.ts`, and the liveness tests in `tools/test/harvest-data.test.ts` next to the `ACTA_HOLDS` loop (about line 3177).

**Interfaces:**
- Produces, in `create.ts`:
  - `export const ADDRESS_CATEGORIES: ReadonlySet<string> = new Set(['Homiliae', 'Sermones', 'Allocutiones'])`;
  - `export function addressIncipit(entry: ActaEntry): string | null`. For an AAS entry whose category is in `ADDRESS_CATEGORIES`, or which has an `ACTA_CREATE_AS` row, it returns `ACTA_ADDRESS_INCIPITS[curationKey(entry)]?.incipit ?? null`. For any other entry it returns `entry.incipit`. ASS entries are never affected.
  - `ActaCreateOptions.withoutAddresses?: boolean`: holds the three categories and the `ACTA_CREATE_AS` entries as `not-created-category`, with the note `` `${ADDRESSES_OFF_NOTE}: ${category.id} was not created from the Acta` `` and `ADDRESSES_OFF_NOTE = 'before the homilies and addresses spec'`. This is the comparison run of Task 3. The harvest never passes it.
- Produces, in `curation.ts`:
  - `export interface AddressIncipitRow { indexLine: string; incipit: string; evidence: string }` and `export const ACTA_ADDRESS_INCIPITS: Readonly<Record<string, AddressIncipitRow>> = {}`. It is empty until Task 4.
  - `export interface CreateAsRow { indexLine: string; genre: 'discourse-address'; evidence: string }` and `export const ACTA_CREATE_AS: Readonly<Record<string, CreateAsRow>>`, with the four Lenten addresses of spec §5.1 keyed by `curationKey`: `1945:33`, `1946:182`, `1948:315` and the 1949 entry. Read the 1949 page from `tools/fixtures/acta/aas-41-1949.txt`, about line 475. Each `indexLine` is quoted from its fixture, and each `evidence` names the 1954 address under *Allocutiones*, AAS 46 (1954) 99.
- The three `CREATED_CATEGORIES` rows: `shelves: ['speeches']` for *Allocutiones* and *Sermones*, and `['homilies']` for *Homiliae*. The shelves are now informational only. Each `note` points to the new report through a constant `ADDRESSES_REPORT = 'docs/superpowers/reports/2026-12-26-acta-addresses.md'`, as `UNGATED_REPORT` does for #72; no counts.
- An `ACTA_CREATE_AS` entry is created with `{ genre: row.genre }` as its class, whatever its heading's class. A held entry of its heading stays held. The heading's mapping in `categories.ts` does not change.

- [ ] **Step 1: Write the failing tests** in `acta-create.test.ts`. Use the file's existing `run()`/fixture helpers, and pass empty pins.

```ts
it('creates an Allocutiones entry with no curated incipit under a provisional id, its head kept in the title', () => {
  // AAS entry, category 'ALLOCUTIONES', head 'Ad novum Legatum Reipublicae Dominicanae', 1948-01-08, p. 73
  expect(rec.id).toBe('mag:pius-xii/discourse-address-1948-01-08');
  expect(rec.idStatus).toBe('provisional');
  expect(rec.genre).toBe('discourse-address');
  expect(rec.title).toContain('Ad novum Legatum');
});
it('mints a Homiliae entry from its curated incipit only', () => { /* a row in a test ACTA_ADDRESS_INCIPITS for the key -> minted id from the row's incipit; without it -> homily-YYYY-MM-DD */ });
it('mints an ASS ALLOCUTIO entry from its opening (assIncipit), untouched by the address rule', () => { /* ASS 1 (1865) 193 shape: id mag:pius-ix/multiplices-inter-1865 */ });
it('holds an Allocutiones entry with a month-only date as unresolvable-date', () => {});
it('creates the 1948 Lenten address as discourse-address and leaves Ad clerum indigenam matched', () => {});
it('holds the three categories as not-created-category with withoutAddresses', () => {});
```

  Where `addressIncipit` needs a test table, add an `addressIncipits?` option to `ActaCreateOptions`, mirroring `actaDistinct`.
- [ ] **Step 2: Run the tests and see them fail.** Run `npx vitest run tools/test/acta-create.test.ts`. Expected: the new tests FAIL.
- [ ] **Step 3: Implement** the interfaces above. Every read of `entry.incipit` in the creator's guards and in `toActaDocument` for an AAS entry goes through `addressIncipit`. That keeps a heads-only entry in the incipit-less class of the possible-identity rule (spec §5.2). Grep `entry.incipit` in `create.ts` and list in the report each site you routed, or left alone and why.
- [ ] **Step 4: Run the tests and see them pass.** Run the same file, then `npx tsc --noEmit -p .`. Expected: PASS, and `tsc` clean.
- [ ] **Step 5: Add the liveness tests** in `harvest-data.test.ts`: every `ACTA_CREATE_AS` and `ACTA_ADDRESS_INCIPITS` key names a parsed AAS entry, and its `indexLine` occurs in that entry's raw text. Run `npm run check`. Expected: unit tests and `tsc` pass. Data tests that compare with the committed `data/` may fail, per the Global Constraints; list them.
- [ ] **Step 6: Commit** "Create the Acta's homilies, sermons and allocutions, provisional by default (spec §5.1)".

### Task 3: The measurement report — then STOP

**Files:**
- Create: `tools/acta-addresses-report.ts` → `docs/superpowers/reports/2026-12-26-acta-addresses.md`, modelled on `tools/aas-ungated-report.ts`: the same data loading, `applyActa`, `applyPins` and pins.
- Modify: `tools/regenerate-reports.ts` (`REPORTS`: add `{ out: '2026-12-26-acta-addresses.md', generator: 'tools/acta-addresses-report.ts', args: [] }`)

**Interfaces:**
- Consumes: `createFromActa(…, pins, {})` and `createFromActa(…, pins, { withoutAddresses: true })` (Task 2); `ADDRESS_CATEGORIES`; `addressIncipit`; `isReviewFirstFlag`, `heldCandidate`, `HELD_NOT_MINTED_MARK` (create.ts); `assignProvisionalOrdinals` (Task 1).
- **New** means created by the plain run and not by the `withoutAddresses` run. The generator throws if a key of the comparison run is neither created nor held in the plain run.

The report's sections, every number generated:
1. **Totals:** new records by pope × category, and minted vs provisional; also held entries, flags, and the `ACTA_CREATE_AS` rows created.
2. **Held by reason.** `possible-identity` is broken down by the candidate's genre and shelf (Review Focus 1), with up to 5 example rows per candidate genre.
3. **Heads to sort (ruling 1):** every distinct head the parser reads (`entry.incipit !== null`) under the three categories. Give its count, references and one index line each, sorted by count descending.
4. **Entries that may be no address, homily or sermon (ruling 2).** Group the entries whose head or description matches one of these keyword patterns:
   - consistory: `Consistorium`, `Provisio Ecclesiarum`, `Pallii`, `Camerariatus`;
   - press: `Colloquium`, `diurnariis`;
   - excerpt: `Ex allocutione`;
   - undelivered: `paraverat`, `habendam`.
   
   List every entry per group. This is a report filter, not a rule, and the report says so.
5. **Ordinals:** the 20 largest same-day stems, with their ids, pages and titles; and every existing provisional stem whose ordinals the new records push. A pushed stem is one where an existing record's id differs between the two runs after `assignProvisionalOrdinals` over shelf plus created records. Expected: none, because *Acta*-born records sort first and an existing stem's members are older *Acta*-born or shelf records. A non-empty table is a finding.
6. **Candidate joins (ruling 5):** each held entry whose candidate is an existing `homily` or `discourse-address` record, or a member of the `consecrated-life` series. Give the entry, the candidate id, and the evidence for an `ACTA_MATCH_OVERRIDES` row.
7. **Page-shared groups:** every group the plain run holds `page-shared`, with both entries.
8. **Sibling headings (ruling 4):** for `Concilium Vaticanum II (ritus)`, `Sollemnes canonizationes` and `Itinera Apostolica`, give the entries per pope and year. Give also how many share issuer, date and page with an entry of the three categories, and how many share only issuer and date. Then list the `Itinera Apostolica` entries of 1979–1996 with no such counterpart, by year.
9. **A sample of 30 provisional ids,** each with its index line, chosen deterministically (every *n*th by id).

- [ ] **Step 1: Write the generator and register it.** Run `npx tsx tools/acta-addresses-report.ts`, then the same again, and `cmp` the two outputs. Expected: identical.
- [ ] **Step 2: Cross-check.** The new count of §1 must equal the total of the per-pope table. Spot-check 3 rows of §3, 3 of §6 and 3 of §8 against their fixture lines, and record the result in the report file.
- [ ] **Step 3: Commit the generator and the report** "Measure the Acta's homilies, sermons and allocutions before applying (spec §5.3)".
- [ ] **Step 4: STOP.** Report the totals and the open questions of §§2–8 to the controller, for the owner's rulings. Do not start Task 4.

### Task 4a: Rulings A and D in code, then re-measure

(This task is the plan amendment Task 4 Step 3 calls for, owner 2026-12-26; spec §5.7.)

**Files:** `tools/src/acta/create.ts` (the in-run guard and the possible-identity rule for address entries); `tools/src/acta/categories.ts` (`createOnly: true` on *Concilium Vaticanum II (ritus)* and *Sollemnes canonizationes*, the latter classed `homily`); `ADDRESS_CATEGORIES` (+2); `tools/acta-addresses-report.ts` (re-measure); tests in `tools/test/acta-create.test.ts` and `acta-match.test.ts`.

- [ ] **Step 1: Failing tests (rule A).**
  - Two *Allocutiones* entries of one pope and one date, on pages 25 and 28, are both created (`-1`, `-2` by page).
  - An *Allocutiones* entry beside a pinned Acta-born `letter` of the same date is created, and the letter gets no flag.
  - A *Homiliae* entry beside a shelf `homily` of the same date with no incipit is held as `possible-identity`.
  - An *Allocutiones* entry beside a shelf `message` of the same date is created.
- [ ] **Step 2: Failing tests (rule D).**
  - A *Concilium Vaticanum II (ritus)* entry is created as `discourse-address`.
  - A *Sollemnes canonizationes* entry printing `Proclamatio 211 Homilia 212` is created as a `homily` at p. 212. Read the parser's handling of the two page numbers first; if it reads only one, report what it reads before choosing.
- [ ] **Step 3:** Implement. Rule A applies only to entries for which `addressRuled` holds, now including the two new categories. Every other entry keeps today's guards.
- [ ] **Step 4:** Regenerate the report, run it twice and `cmp`, and check that `aas-ungated` is still identical. Record the new headline numbers: new records, held by reason, same-day groups created, and flags. Run `tsc` and the focused tests, then commit.

### Task 4b: The owner's rulings as curated rows

*(Written from the owner's rulings on Task 3. Its exact rows are not known before them.)*

**Files:** `tools/src/acta/curation.ts`: `ACTA_ADDRESS_INCIPITS`, `ACTA_HOLDS`, `ACTA_MATCH_OVERRIDES`, `ACTA_SHARED_PAGES`, `ACTA_DISTINCT`, as ruled. Any rule the owner accepts in place of rows is measured first, and its corpus-wide effect is listed.

- [ ] **Step 1:** Add one row per ruled entry in the table the ruling names. Each row quotes its index line and the ruling ("owner, 2026-12-26/…").
- [ ] **Step 2:** Regenerate the Task 3 report. Every ruled question in it now reads resolved, and the rows' effects match the rulings one for one. Run the liveness tests.
- [ ] **Step 3:** Rulings C, E and G (spec §5.7):
  - C: `ACTA_HOLDS` rows for the consistory and press entries, listed in report §4.
  - E: `ACTA_MATCH_OVERRIDES` rows for the 13 joins, each ASS row checked against the store text and quoted.
  - G: curated entries for the 1945 and 1949 Lenten addresses, via the existing curated-entry mechanism if one creates an entry; otherwise report NEEDS_CONTEXT.
- [ ] **Step 3b (ruling B):** Write the draft list of true incipits from report §3, one line per head with its references and the proposed verdict, to `<workspace>/incipit-draft.md`. STOP for the owner's confirmation. Only after it, add the confirmed rows to `ACTA_ADDRESS_INCIPITS`.
- [ ] **Step 4:** Commit "Apply the owner's rulings on the Acta's homilies and addresses".

### Task 5: Harvest, pin, regenerate

- [ ] **Step 1:** Run `npm run harvest && npm run render`.
  - Expected changes: the new records, and only the joined existing records gaining `acta`.
  - Diff the id sets before and after: any removed id, or any changed existing record that is not a ruled join, is a STOP.
- [ ] **Step 2:** Add a pin for every new *Acta*-born record to `acta-born-ids.json`, in the fixture's sorted shape. Check with a JSON comparison that the existing rows are identical.
- [ ] **Step 3:** Run `npm run reports -- --skip-store`. Read every changed prose sentence, and generate any hand-typed number the harvest made false. List each change.
- [ ] **Step 4:** Run `npx tsc --noEmit -p .` and `npm run check`; both must PASS. Update count tests only where the rulings change them, listing old → new.
- [ ] **Step 5:** Check determinism: run harvest, render and reports again; `git status` must show nothing but `node_modules`.
- [ ] **Step 6:** Commit "Create the Acta's homilies, sermons and allocutions" (data, registry, pins, reports, tests, by path).
