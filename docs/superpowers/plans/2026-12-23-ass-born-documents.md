# ASS-born documents (phase 2c-iii) Implementation Plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Papal acts that the *Acta Sanctae Sedis* print and vatican.va lacks become registry
documents, after the scanner learns the briefs it misses.

**Architecture:** There are two PRs.
- **PR 1** is the scanner only. It keeps the dateline anchor as it is (Task 3's widening was
  measured and not adopted), records the subscription, strips formula openings, makes the summa check see brief rows outside the papal part, and
  writes a briefs-gap report. No document is created.
- **PR 2** extends `createFromActa` (`tools/src/acta/create.ts`). It lifts the ASS hold,
  drops the shelf gate for ASS entries, widens the duplicate guard, mints the incipit from
  `opening`, writes `source.shelf: ass/{year}`, and applies #66's rulings through a curated
  table checked by a rule.

**Tech Stack:** TypeScript (tsx), vitest, Node 20. Commands: `npm run check`, `npm run harvest`,
`npm run render`, `npm run reports`, `npm run scan-ass`.

**Spec:** `docs/superpowers/specs/2026-12-23-ass-born-documents-design.md`. Read it first, and
§4 and §6.1.1 in particular.

## Global Constraints

- The ids are permanent. Nothing is minted from an incipit the code judged. The incipit is
  the first two words of `opening`, run on past a word that cannot end a phrase (amended 2026-12-23), unless an `ASS_INCIPITS` row quotes a printed citation.
- Conciliar acts are never created from the ASS (`Constitutiones dogmaticae` stays in `NOT_CREATED`).
- Allocutions and chirographs are not created.
- No curial issuer is introduced.
- A rule that fires once becomes a curated row, not a branch (ASS spec discipline).
  Measure every rule's corpus-wide effect before accepting it, and state the counts in the
  commit message.
- `npm run harvest && npm run render` must leave `data/` and `registry/` unchanged after
  commit. `npm run reports -- --skip-store` must leave `docs/superpowers/reports/` unchanged
  after commit. This is CI's drift check.
- Every fixture change comes from `npm run scan-ass` against the store
  (`~/development/sources/ASS/txt`), never from a hand edit.
- Before branching: create a worktree under `.worktrees/` from local `main` (which carries
  the spec commit `d2069f7`), and symlink `node_modules` from the primary checkout. Never
  `git add -A` in the worktree.

## Review Focus

1. **A curial decree entering as papal.** A widened `DATUM_RE` must still require
   `PONTIFICATUS_RE`. A Congregation of Rites decree (`Datum Romae … ex Secretaria S. R. C.`,
   with no pontifical year) must not anchor. Owned by Task 3.
2. **A formula stripped from a real opening.** *Venerabilis Frater* with no *salutem* after
   it is the text (the registry has `mag:paulus-vi/venerabilis-frater-1975`), and it must
   survive. Owned by Task 2.
3. **An ASS-born record minted twice by a later harvest.** A later vatican.va shelf must not
   re-mint an act already ASS-born. The collision test of Task 9 pins this.
4. **The reports join against ASS-born documents.** `ass-era-report.ts` and
   `ass-volumes-report.ts` filter out `isActaShelf` records before joining. Once the
   predicate covers `ass/`, they must still exclude ASS-born records, or every created
   entry reports as matched to itself. Owned by Task 6.
5. **A reclassification of a matched shelf record that the evidence does not carry.** Every
   `ASS_BRIEF_FORM` row must quote fixture evidence, and the rule and the table must agree
   both ways. Owned by Task 8.

---

## PR 1: the scanner (branch `feat/ass-scan-briefs`)

### Task 1: The briefs-gap report

**Files:**
- Create: `tools/ass-briefs-report.ts`
- Modify: `tools/regenerate-reports.ts` (register `2026-12-23-ass-briefs.md`, `store: true`)
- Create (generated): `docs/superpowers/reports/2026-12-23-ass-briefs.md`

**Interfaces:**
- Consumes: `scanVolume`, `RING_RE` (`ass.ts`, `ass-headings.ts`), `parseSummaPapalPart`,
  `splitColumns` (`summa.ts`), the entries fixtures.
- Produces: the report, with three sections whose counts later tasks quote:
  1. **Ring datelines.** Every line of the store text matching `RING_RE`, per volume: whether
     an entry's `evidence.dateline` contains it, and, if not, why. The reason is one of
     `not-at-rome`, `no-pontificatus`, `defect:<reason>` (from the scan's defect rows on
     that page), or `unexplained`, with the quoted lines.
  2. **Brief rows of the summa outside the papal part.** Rows whose description starts with
     `Breve`, `Litterae in forma brevis` or `Litterae decretales`, under any heading, with
     the heading, and whether a scanned entry claims the page. *As built:* rows whose page
     token is unreadable (`parseSummaUnreadBriefRows`) are counted as *page unresolved*.
     This holds here and in section 3.
  3. **Saints' acts.** The rows of section 2 and of the papal part that name `beatific`,
     `canoniz` or `decretal`, plus ASS 38–39's *Index alphabeticus* BEATIFICATIONES and
     CANONIZATIONES pages, each claimed or not.

Measured while planning (2026-12-23, `main`), as the report's first baseline:
- about 185 ring datelines in the store against about 140 scanned;
- 10 `Breve … beatificationis` summa rows, 8 under `EX SECRETARIA BREVIUM` (ASS 37, 40, 41)
  and 2 under `EX SACRO CONSISTORIO` (ASS 38);
- 3 saints' rows in the papal part, all unclaimed (ASS 36:257 and 36:641 under
  `Litterae Apostolicae Canonizationis`, ASS 39:513 under `Litterae Decretales`).

The report states, from its own counts, which volume holds the earliest beatification brief
row and which list none. (As built: ASS 27 (1894) p. 75, *Ioannes de Avila*; ASS 1–26 list none.)

- [ ] **Step 1:** Write `tools/ass-briefs-report.ts`, which prints Markdown to stdout like
  the other generators. Register it in `regenerate-reports.ts` with `store: true`.
- [ ] **Step 2:** Run `npm run reports` and read the report. The section 1 total must be
  within ±10 of the baseline above. If it isn't, find why before going on.
- [ ] **Step 3:** Commit (`Report the ASS briefs the scan misses`), with the three section
  totals in the message.

### Task 2: Formula openings are salutations

**Files:**
- Modify: `tools/src/acta/ass-headings.ts` (`GREETING_RE`, `INLINE_GREETING_RE`, or a new
  `stripFormula`)
- Modify: `tools/src/acta/ass.ts` (where `opening` is cut)
- Test: `tools/test/acta-ass.test.ts`, new `describe('formula openings are salutations (2c-iii spec §4.1)')`

**Interfaces:**
- Produces: `export function stripFormula(opening: string): string` in `ass-headings.ts`.
  It removes a leading perpetuity clause or a greeting-closed address, once, and returns
  the rest unchanged.

- [ ] **Step 1: Write the failing tests.** Each `expect(stripFormula(in)).toBe(out)`:
  - `'Ad perpetuam rei memoriam. Iam alias ab hac'` → `'Iam alias ab hac'`
  - `'Ad futuram rei memoriam. Cum sicuti'` → `'Cum sicuti'`
  - `'Universis Christifidelibus praesentes Litteras inspecturis salutem et Apostolicam Benedictionem. Quo frequentius'` → `'Quo frequentius'`
  - `'Dilecte Fili Noster, Venerabiles Fratres, salutem et Apostolicam Benedictionem. Ex quo'` → `'Ex quo'`
  - `'Vénérables Frères, très chers Fils, salut et Bénédiction Apostolique. Nous avons'` → `'Nous avons'`
  - unchanged: `'Venerabilis Frater, quas ad Nos'`, `'Dilectus filius Bonaventura Marrani'`, `'Nunquam certe fore putavissemus'`

  Add a fixture-level test: no entry of any `ass-*.entries.json` has an `opening` matching
  `/^(Ad (perpetuam|futuram) rei memoriam|Universis Christifidelibus)/i`, or containing
  `salutem et Apostolicam` within its first eight words.
- [ ] **Step 2:** Run `npx vitest run tools/test/acta-ass.test.ts`. Expect FAIL.
- [ ] **Step 3:** Implement `stripFormula`. Apply it where `scanVolume` / `readAct` set
  `opening`. When the formula fills the whole line, the opening continues on the next line,
  as `pastPreamble` already does.
- [ ] **Step 4:** Run `npm run scan-ass` (all volumes), then `npm run check`. Expect PASS.
  Run `git diff --stat tools/fixtures/acta/`. Only `opening` fields of the roughly 30
  entries listed in spec §4.1 should change. Inspect any other change.
- [ ] **Step 5:** Commit, with the count of changed openings.

### Task 3: Datelines outside Rome

**Files:**
- Modify: `tools/src/acta/ass.ts:99` (`DATUM_RE`)
- Test: `tools/test/acta-ass.test.ts`, `describe('findAnchors (spec §3)')`

> **As built: not adopted.** The widening was measured over all 41 volumes: it added 0 acts and
> 1 false anchor (ASS 5 (1869) p. 42). `DATUM_RE` is unchanged, and the measurement is recorded
> in spec §5.2 and on `DATUM_RE`. The steps below are kept as the plan was written.

- [ ] **Step 1: Write the failing tests** for `findAnchors`:
  - anchors: `['Datum Bononiae die xv Maii MDCCCLXXII,', 'Pontificatus Nostri anno vigesimo sexto.']`
  - anchors: `['Datum Castelli Gandulphi die …', 'Pontificatus Nostri anno …']`
  - does not anchor: `['Datum Romae ex Secretaria S. Rituum Congregationis die 3 Maii 1906.', 'A. Card. TRIPEPI Praefectus.']`
- [ ] **Step 2:** Run the tests. Expect the first two to FAIL.
- [ ] **Step 3:** Widen `DATUM_RE` to `Dat(?:um|\.)\s+` followed by a capitalised place word
  (any, not only Roma). Leave `PONTIFICATUS_RE` and the window unchanged.
- [ ] **Step 4:** Rescan and run `npm run check`. Expect PASS. Re-run `npm run reports`.
  Section 1's `not-at-rome` count of Task 1 must fall to 0, or every remaining row must be
  explained in the commit message.
- [ ] **Step 5:** Commit, with the entries added per volume.

### Task 4: Record the subscription

**Files:**
- Modify: `tools/src/acta/ass.ts` (`AssEvidence`, `readAct`)
- Test: `tools/test/acta-ass.test.ts`

**Interfaces:**
- Produces: `AssEvidence.subscription: string | null`. This is the first line, within the
  four after the dateline, that names an office or a cardinal (`/\bCARD\b|\bCard\b|a Brev|a Secretis|Secretari/`),
  trimmed, or `null`. It is recorded and never interpreted here. *As built:* the dateline
  ends at the line that completes `Pontificatus Nostri`, or the line after it when the year
  runs on (`datelineEnd`). The search stops at the next act's heading.

- [ ] **Step 1: Write the failing tests**, from the store reading of ASS 8 (`ASS:8:622`,
  `ASS:8:623`):
  - for 623, `evidence.subscription` is `'F. CARD. ASQUINIUS'`;
  - for 622, it contains `'a Brev. ad Pr.'`;
  - for an act signed by the pope alone, it is `null`.

  *As built:* those `ASS_READINGS` rows come with #65, which is not yet merged, so the tests differ:
  - the **scanned** ASS 8 p. 622 entry (read from the store) expects `'F. CARD. ASQUINIUS.'`;
  - the office phrase `'a Brev. ad Pr.'` (with `FRANCISCUS MERCURIALI` joined across the OCR's
    break) is tested on a **synthetic** page, and so are a cardinal's countersignature, the
    four-line bound, the next-heading stop and the dateline's end;
  - the pope-alone `null` is tested on the synthetic encyclical fixture, together with a
    curated reading's subscription taken from its quoted evidence.
- [ ] **Step 2:** Run the tests. Expect FAIL.
- [ ] **Step 3:** Implement. Curated readings (`anchor: 'reading'`) take the subscription
  from their quoted lines when present, and `null` otherwise.
- [ ] **Step 4:** Rescan and run `npm run check`. Expect PASS.
- [ ] **Step 5:** Commit, with counts: non-null subscriptions; and how many contain
  `a Brev` / `a Secretis`.

### Task 5: Brief rows outside the papal part

**Files:**
- Modify: `tools/src/acta/summa.ts` (`SummaCheck`, `checkSumma`; add `parseSummaBriefRows`)
- Modify: `tools/scan-ass.ts` (pass the brief rows; print their counts)
- Test: `tools/test/acta-summa.test.ts`

**Interfaces:**
- Produces: `export function parseSummaBriefRows(text: string): (SummaRow & { heading: string })[]`.
  These are the rows of any non-papal section whose description starts with `Breve`,
  `Litterae in forma brevis` or `Litterae decretales`. `SummaCheck` gains
  `briefs: { claimed: SummaRow[]; unclaimed: SummaRow[] }`.
- **Do not touch `PAPAL_HEAD_RE` or the pause/reopen logic.** Its single-reopening
  measurement must stay 1 (see the comment in `parseSummaPapalPart`).

- [ ] **Step 1: Write the failing tests.** On the ASS 40 summa fixture, `parseSummaBriefRows`
  returns rows at pages 195, 203 and 457 with heading `EX SECRETARIA BREVIUM`. On ASS 38,
  it returns 2 rows under `EX SACRO CONSISTORIO`. On ASS 23, it returns none.
- [ ] **Step 2:** Run the tests. Expect FAIL.
- [ ] **Step 3:** Implement, reusing `splitColumns`, `ROW_END_RE` and `normalisePage`.
- [ ] **Step 4:** Rescan, `npm run check`, then `npm run reports`. Task 1's section 2 now
  reads from `summa.briefs`. (*As built:* the report calls `parseSummaBriefRows` and
  `parseSummaUnreadBriefRows` on the summa fixtures directly. `summa.briefs` is the scan's
  own check, which `scan-ass` prints.) Each unclaimed brief row either gets a curated reading
  (`ASS_READINGS`, quoting the page) or is listed in the report with its reason.
- [ ] **Step 5:** Commit. Then push the branch, open PR 1 ("Teach the ASS scan the briefs it
  misses (2c-iii, part 1)"), and give the before and after counts of all three report
  sections. Wait for CI and CodeRabbit before starting PR 2.

---

## PR 2: creation (branch `feat/ass-born-documents`, from `main` after PR 1 merges)

**Prerequisite:** #65 (ASS 8's transposed leaves) must also be merged. Its `ASS_READINGS` rows
`ASS:8:622` and `ASS:8:623` are the curated inputs of Task 8's tests and of the two rulings;
neither row exists on `main` without it.

### Task 6: The `ass/` shelf

**Files:**
- Modify: `tools/src/acta/create.ts:42-46`
- Modify: `tools/src/render/indexMd.ts:51,66`, `tools/ass-era-report.ts:37`, `tools/ass-volumes-report.ts:27`
- Modify: `SCHEMA.md` (`source` paragraph: describe `ass/{volume-year}` beside `aas/{volume-year}`)
- Test: `tools/test/acta-create.test.ts`

**Interfaces:**
- Produces: `ASS_SHELF_PREFIX = 'ass/'` and `assShelf(volumeYear: number): string`.
  `isActaShelf(shelf)` is true for `aas/` **or** `ass/`. Add
  `isAssShelf(shelf): shelf is string` as the ASS-only form.

- [ ] **Step 1: Write the failing tests:**
  - `isActaShelf('ass/1900')` is true;
  - `isAssShelf('aas/1923')` is false;
  - `assShelf(1900)` is `'ass/1900'`.
- [ ] **Step 2:** Run the tests. Expect FAIL.
- [ ] **Step 3:** Implement. Check that the reports still exclude every Acta-born record
  before joining (Review Focus 4). The registry's count line in `indexMd.ts` names both series.
- [ ] **Step 4:** Run `npm run check`. Expect PASS.
- [ ] **Step 5:** Commit.

### Task 7: The ASS incipit

**Files:**
- Create: `tools/src/acta/ass-incipit.ts`
- Modify: `tools/src/acta/curation.ts` (add `ASS_INCIPITS`, empty unless a printed citation exists)
- Test: `tools/test/acta-ass-incipit.test.ts`

**Interfaces:**
- Produces:
  `export function assIncipit(entry: AssEntry): { incipit: string; curated: boolean } | null`.
  An `ASS_INCIPITS[citeKey(entry)]` row wins, and is `{ incipit: string; citation: string }`
  with the citation quoted. Otherwise the result is the first two words of `entry.opening` (run on past a word that cannot end a phrase, per the amended spec §4.1),
  with punctuation and guillemets dropped. It is `null` when the opening has fewer than two
  words.

- [ ] **Step 1: Write the failing tests:**
  - `'Christiani nominis dum nullo quidem tempore acerrimi desunt'` → `'Christiani nominis'`
  - `'«Dei Filius et generis'` → `'Dei Filius'`
  - `'Dilectus filius Bonaventura Marrani'` → `'Dilectus filius'`
  - `'Nunquam'` → `null`
  - a stubbed `ASS_INCIPITS` row overrides the cut and sets `curated: true`.
- [ ] **Step 2:** Run the tests. Expect FAIL.
- [ ] **Step 3:** Implement.
- [ ] **Step 4:** Run the tests. Expect PASS.
- [ ] **Step 5:** Commit.

### Task 8: #66's rulings, as a curated table checked by a rule

**Files:**
- Create: `tools/src/acta/ass-rulings.ts`
- Modify: `tools/src/acta/curation.ts` (add `ASS_BRIEF_FORM`)
- Modify: `tools/src/harvest/run.ts` (apply `ASS_BRIEF_FORM` to matched records after the join)
- Test: `tools/test/acta-ass-rulings.test.ts`

**Interfaces:**
- Produces:
  - `export type BriefEvidence = 'ring' | 'nomine' | 'office'`, and
    `export function briefEvidence(entry: AssEntry): BriefEvidence | null`, with these rules:
    - `ring`: `RING_RE` matches `evidence.dateline`;
    - `nomine`: the heading matches `/NOMINE\b.*\bMISS/`;
    - `office`: `evidence.subscription` matches `/a\s+Brev|a\s+Brevibus|a\s+Secretis\s+Brevium/`;
    - a cardinal's name alone gives `null` (spec §4.4).
  - `ASS_BRIEF_FORM: Record<citeKey, { evidence: string; was: string }>`. It holds one row per
    **matched** shelf record whose entry has `briefEvidence` and whose genre is not already
    `apostolic-letter` with `in-forma-brevis`, with the fixture line quoted. Applying a row
    sets `genre: 'apostolic-letter'` and adds `in-forma-brevis`.

- [ ] **Step 1: Write the failing tests:**
  - `briefEvidence` on the ASS 8:623 fixture entry is `'ring'`, and on ASS 8:622 it is
    `'nomine'` or `'office'`;
  - an entry subscribed `R. Card. MERRY DEL VAL` with no ring is `null`;
  - **agreement both ways:** the set of matched entries with non-null `briefEvidence` and
    a non-brief genre equals `Object.keys(ASS_BRIEF_FORM)`.
- [ ] **Step 2:** Run the tests. Expect FAIL.
- [ ] **Step 3:** Implement `briefEvidence`. Run the agreement test, which prints the
  missing keys. Write one `ASS_BRIEF_FORM` row per key, quoting the evidence line, and read
  each in the store before adding it. Apply the table in `run.ts`.
- [ ] **Step 4:** Run `npm run check`, then `npm run harvest && npm run render`. Expect PASS.
  Check whether #53's three acts are reached. Say so in the commit message.
- [ ] **Step 5:** Commit, with the row count and the genre counts before and after.

### Task 9: Create ASS-born documents

**Files:**
- Modify: `tools/src/acta/create.ts` (unmatched loop at the `series === 'ASS'` hold;
  `CREATED_CATEGORIES`; `NOT_CREATED`; the guard; `toActaDocument`; `HoldReason`)
- Test: `tools/test/acta-create.test.ts`, new `describe('ASS-born documents (2c-iii spec §6)')`

**Interfaces:**
- Consumes: `assIncipit` (Task 7), `briefEvidence` (Task 8), `assShelf` (Task 6).
- Produces: `createFromActa` creates ASS papal entries. `HoldReason` keeps
  `series-not-created` only for the conciliar category. `toActaDocument` for an `AssEntry`
  sets:
  - `incipit` from `assIncipit`, or the provisional id when it is null;
  - `title`: the entry's description;
  - `source: { url, shelf: assShelf(entry.year), retrieved }`, with no `languages`;
  - `acta` as the join writes it;
  - genre and characteristics from the category, overridden to `apostolic-letter` +
    `in-forma-brevis` when `briefEvidence` is non-null.

- [ ] **Step 1: Write the failing tests**, each on a synthetic `AssEntry` with `docs` stubbed:
  - Pius IX `BREVE` entry, no shelf record on the date → created, `source.shelf === 'ass/1874'`,
    characteristics include `in-forma-brevis` (no shelf gate, although `shelves: []`);
  - Pius X `BREVE` *Christiani nominis* 1908-01-22 → `mag:pius-x/christiani-nominis-1908`;
  - an entry whose opening starts with a shelf record's incipit of another genre, on
    another date in the pontificate → held `same-incipit-elsewhere`;
  - two entries of one year, one slug → both take the full-date form;
  - `LITTERAE` entry with `briefEvidence` `'nomine'` → genre `apostolic-letter` + `in-forma-brevis`;
  - `Constitutiones dogmaticae` entry → still held `series-not-created`;
  - `ALLOCUTIO` entry → held `not-created-category`;
  - **re-derivable incipits (spec §6.4):** for every ASS-born document of the real corpus,
    the id slug is `slugify` of `assIncipit(entry).incipit`, and `curated` is false unless
    `ASS_INCIPITS` names it;
  - **future-shelf collision guard (Review Focus 3):** for every ASS-born document of the
    real corpus, no shelf record of the same issuer and date has an incipit slug that
    prefixes its `opening` slug. This test reads `data/documents/`.
- [ ] **Step 2:** Run the tests. Expect FAIL.
- [ ] **Step 3:** Implement. Move `Brevia` from `NOT_CREATED` to `CREATED_CATEGORIES`, with
  a note giving the measured count. Skip the shelf gate when `entry.series === 'ASS'`.
  Widen the ASS guard to every record of the issuer (spec §6.1.1): "possible identity"
  across genres on the date, and "same incipit" across the pontificate by word-boundary
  prefix of the `opening` slug.
- [ ] **Step 4:** Run `npm run harvest && npm run render && npm run check`. Expect PASS
  (0 failures). Record the counts: created, held by reason, and created by pope and genre.
- [ ] **Step 5:** Commit `data/`, `registry/` and the code together, with those counts.

### Task 10: Reports, issues, PR

**Files:**
- Modify: `tools/ass-era-report.ts`, `tools/ass-volumes-report.ts` (a *Created* section:
  id, incipit with a curated mark, reference, quoted opening; and a *Reclassified* section
  for `ASS_BRIEF_FORM`)
- Regenerate: `docs/superpowers/reports/*` (`npm run reports`)

- [ ] **Step 1:** Add the sections. Run `npm run reports`, then
  `npm run reports -- --skip-store && git diff --exit-code docs/superpowers/reports/`.
  Expect a clean diff after commit.
- [ ] **Step 2:** Comment on #66, and on #53 if it was reached, with what was applied. Open
  two issues:
  1. "The harvester joins a newly harvested shelf act to its ASS/AAS-born document" (spec §6.1.1);
  2. "Drop the shelf gate of the AAS-only creator" (spec §6.1.1, last point).
- [ ] **Step 3:** Commit, push, and open PR 2 ("Create the ASS-born documents (2c-iii, part
  2)", closes #66). Its body gives the counts of Task 9 and of the saints' acts section.
  Wait for CI and CodeRabbit.
