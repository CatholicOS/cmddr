# Acta-born ids kept, and the AAS creator ungated: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Pin every *Acta*-born id. Make a newly shelved act inherit its pinned id (#71). Then drop the AAS creator's shelf gate, widen its guard, and measure the result before committing it (#72).

**Architecture:**
- **The pin list.** A committed fixture, `tools/fixtures/acta/acta-born-ids.json`, read by a new module, `tools/src/acta/pins.ts`.
- **The id carry-over (#71).** `run.ts` calls `applyPins` straight after `applyActa`. When a match lands on a pinned minted reference, the matched shelf record takes the pinned id.
- **The guard after the collision pass.** If the pass changes a pinned id, the harvest fails.
- **The ungated creator (#72).** `createFromActa` takes the pins. For an AAS entry, a fire from one of the widened checks holds a new entry and only *flags* a pinned one.
- **The measurement.** A new generated report presents it to the owner before the new records are committed.

**Tech Stack:** TypeScript (tsx), vitest, `npm run check` (vitest, `tsc --noEmit`, the invariants).

**Spec:** `docs/superpowers/specs/2026-12-24-acta-born-permanence-and-ungated-aas-design.md`

## Global Constraints

- `npm run check` passes after every task.
- Running `npm run harvest && npm run render` twice gives identical `data/` and `registry/`.
- `npm run reports -- --skip-store` leaves every report unchanged, except where a task says it regenerates one.
- Report prose comes from generators and data, never from hand-typed counts (PR #64's audit).
- The harvest never reads the previous `data/` (spec §2 anti-goal). Only `acta-born-ids.json` remembers ids.
- A pinned id never changes silently. A deliberate change edits the pin list in the same commit (spec §4.2, owner 2026-12-24).
- Workflow:
  - work in a worktree under `.worktrees/` made from local `HEAD`, not `EnterWorktree`;
  - symlink `node_modules` from the primary checkout and never `git add -A`;
  - commit trailers: `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_01MsFmrFA9kFpwqGAmHsN6nJ`.
- **PR 1** is Tasks 1–3, on branch `feat/acta-born-pins`.
- **PR 2** is Tasks 4–8, on branch `feat/aas-ungated`, cut from `main` after PR 1 merges.

## Review Focus

1. **A reference shared by two pins.** 17 AAS references each carry two minted *Acta*-born records, among them `AAS 65 (1973) 237` and `AAS 70 (1978) 150`. `applyPins` must choose the pin by the slug the entry mints, and throw when neither pin fits. Tested in Task 2.
2. **Pinned full-date ids.** A pair minted to the full date, such as the two *Oblatis Nobis precibus* of 1902, must pass the collision pass unchanged and must not trip `assertPinnedIdsKept`. Tested in Task 3.
3. **Double volumes.** In 1917 and 1983, `pinKey` must carry `part`: `AAS:9-I:417` and `AAS:9:417` are different keys. Tested in Task 1.
4. **A provisional shelf record with no incipit, joined to a minted pin.** It becomes `idStatus: 'minted'` with the pin's incipit, so invariants 12 and 19 hold. Tested in Task 2.
5. **A *Nuntii televisifici* entry beside a World Day message (a record with `series`) on the same date.** It is held, not created. Tested in Task 5.

---

## PR 1: pins and #71

### Task 1: The pin list and its test

**Files:**
- Create: `tools/src/acta/pins.ts`
- Create: `tools/fixtures/acta/acta-born-ids.json`, generated once by a scratch script in `/tmp/claude-1000/s/812002598332/scratchpad/`, which is not committed
- Delete: `tools/fixtures/acta/ass-born-ids.json`
- Modify: `tools/test/acta-create.test.ts:728-750`, replacing the ASS pin test
- Test: `tools/test/acta-pins.test.ts` (new)

**Interfaces:**
- Produces, in `tools/src/acta/pins.ts`:
  - `interface ActaPin { id: string; idStatus: 'minted' | 'provisional'; incipit?: string; acta: { series: 'AAS' | 'ASS'; volume: number; year: number; part?: 'I' | 'II'; page: number } }`
  - `const ACTA_PINS_PATH = 'tools/fixtures/acta/acta-born-ids.json'`
  - `function loadActaPins(path?: string): ActaPin[]`
  - `const pinKey = (a: { series?: string; volume?: number; part?: 'I' | 'II'; page: number }) => string`, returning `` `${series}:${volume}${part ? '-' + part : ''}:${page}` ``
  - `function indexPins(pins: readonly ActaPin[]): Map<string, ActaPin[]>`, keyed by `pinKey(pin.acta)`
  - `function isActaBornIn(d: DocumentRecord): boolean`, true when `isActaShelf(d.source?.shelf)` or `d.source?.alsoShelvedAs` holds an `aas/` or `ass/` shelf

- [ ] **Step 1: Write the failing unit tests in `tools/test/acta-pins.test.ts`**
  - `pinKey` gives `'AAS:9-I:417'` for `{series:'AAS',volume:9,part:'I',page:417}` and `'ASS:20:215'` for `{series:'ASS',volume:20,page:215}`.
  - `indexPins` groups two pins that share `AAS:65:237` under one key, with length 2.
  - `loadActaPins()` returns rows sorted by `id` with no duplicates, and every `acta.series` is `'AAS'` or `'ASS'`.

- [ ] **Step 2: Run it to see it fail**
  Run `npx vitest run tools/test/acta-pins.test.ts`. Expected: it FAILS because the module is not found.

- [ ] **Step 3: Implement `pins.ts`, and generate the fixture**
  - The scratch script reads `data/documents/*.json`. It writes one row per record with `isActaShelf(source.shelf)`: `{ id, idStatus, incipit?, acta: { series, volume, year, part?, page } }`.
  - Rows are sorted by `id`, written with `JSON.stringify(rows, null, 1) + '\n'`, the existing fixture's style.
  - Expect 3,761 rows: 3,594 AAS and 167 ASS. Of those, 3,152 AAS rows are minted and 442 provisional.
  - Delete `ass-born-ids.json`.

- [ ] **Step 4: Replace the ASS pin test in `acta-create.test.ts`**
  The new test is `it('every pinned Acta-born id is in data/ on its reference, and every Acta-born record is pinned')`. Keep the existing comment block, reworded for both series and for the draft-phase rule: a deliberate change edits the fixture in the same commit. Its assertions:
  - The fixture is sorted and has no duplicates.
  - **Each minted pin:** a record of `data/` has `id === pin.id`. Its `acta` matches the pin's series, volume, year, part and page. `isActaBornIn(record)` is true, so the record is either *Acta*-born or a shelf record carrying the *Acta* shelf in `alsoShelvedAs`.
  - **Each provisional pin:** some record of `data/` has an `acta` with `pinKey` equal to the pin's.
  - **Each record with `isActaShelf(source.shelf)`:** if minted, its id is pinned. If provisional, its `pinKey(acta)` is the key of a provisional pin.
  - The `ASS-born ids` `describe` keeps its other tests, which read `born` as they do today.
  - Keep `acta-create.test.ts:796`, which checks that no shelf record's incipit prefixes an ASS-born record's opening (spec §4.2 asked for it to be relaxed or removed). Once #71 is in, a shelf act the join matches stops being ASS-born, so the test now detects only a *missed* join, which is exactly the duplicate it should catch. Reword its comment to say so.

- [ ] **Step 5: Run the tests**
  Run `npx vitest run tools/test/acta-pins.test.ts tools/test/acta-create.test.ts`. Expected: PASS.

- [ ] **Step 6: Run the full check**
  Run `npm run check`. Expected: PASS, with 0 validation failures.

- [ ] **Step 7: Commit**
  Message: "Pin every Acta-born id by its reference (3,761: AAS and ASS)"

### Task 2: `applyPins`, the id carry-over (#71)

**Files:**
- Modify: `tools/src/acta/pins.ts`
- Test: `tools/test/acta-pins.test.ts`

**Interfaces:**
- Consumes `ActaPin`, `pinKey` and `indexPins` (Task 1), `ActaMatch` (`tools/src/acta/match.ts:68`), `assIncipit` (`tools/src/acta/ass-incipit.ts`), `mintId` (`tools/src/ids.ts`) and `assShelf`/`actaShelf` (`create.ts`).
- Produces:
  - `interface PinJoin { key: string; shelfId: string; pinnedId: string; shelfIncipit?: string }`
  - `function pinFor(entry: ActaEntry, issuerId: string, pins: Map<string, ActaPin[]>): ActaPin | undefined`. It considers only the **minted** pins on `pinKey(entry)`:
    - with one, it returns that one;
    - with two, it returns the one whose id is `mintId(issuerId, inc, entry.date)` or the full-date form, where `inc` is `entry.incipit` for an AAS entry and `assIncipit(entry)?.incipit` for an ASS one;
    - when two pins are there and neither fits, it throws `Error` naming the key and both ids.
  - `function applyPins(matches: ActaMatch[], docs: DocumentRecord[], pins: Map<string, ActaPin[]>): PinJoin[]`. For each match with a pin, it changes the matched doc in place:
    - `id` becomes `pin.id` and `idStatus` becomes `'minted'`;
    - `incipit` becomes `pin.incipit`;
    - `source.alsoShelvedAs` becomes the sorted, de-duplicated list plus `assShelf(entry.year)` or `actaShelf(entry.year)`;
    - `m.documentId` becomes `pin.id`.
    
    It leaves everything else alone: `title`, `genre`, `characteristics`, `source.url`, `source.shelf` and `languages`. It returns one `PinJoin` per rewrite, with `shelfIncipit` set when the shelf's incipit slug differs from the pin's.

- [ ] **Step 1: Write the failing tests**, with synthetic records and the existing `entry({...})` style:
  - **`it('a shelf act newly matched to a pinned AAS reference takes the pinned id, keeps its own title, url and genre, and files aas/{year} in alsoShelvedAs')`**
    - Inputs: a shelf doc `mag:pius-xii/inter-cetera-nobis-1950` with shelf `letters`, incipit *Inter cetera Nobis* and title *Lettera …*; a match for `AAS 42 (1950) 512`; the pin `mag:pius-xii/inter-cetera-1950` with incipit *Inter cetera*.
    - Expected:
      - the doc's `id` is `mag:pius-xii/inter-cetera-1950` and its `incipit` is `'Inter cetera'`;
      - `source.shelf` is `'letters'` and `source.alsoShelvedAs` is `['aas/1950']`;
      - the title is unchanged and `m.documentId` is the pinned id;
      - the returned `PinJoin` has `shelfIncipit: 'Inter cetera Nobis'`.
  - **`it('the same for an ASS reference, filing ass/{year}')`**: an ASS pin on `ASS:20:209`, with expected `alsoShelvedAs` `['ass/1887']`.
  - **`it('a provisional shelf record with no incipit becomes minted with the pin\'s incipit')`**: a doc with `idStatus` `'provisional'` and no `incipit`. Afterwards it is `'minted'`, `incipit === pin.incipit`, and `slugify(incipit)` equals the slug segment of `parseId(id)` (invariant 12).
  - **`it('a provisional pin is never imposed: the shelf record keeps its own id')`**: the match's key has only a provisional pin. The doc is unchanged and `applyPins` returns `[]`.
  - **`it('two pins on one reference: the entry\'s slug chooses, and neither fitting throws')`**:
    - with pins `…/a-b-1973` and `…/c-d-1973` on `AAS:65:237` and an entry incipit `C d`, the result is `…/c-d-1973`;
    - with an entry incipit `E f`, it throws `/AAS:65:237/`.

- [ ] **Step 2: Run the tests to see them fail**
  Run `npx vitest run tools/test/acta-pins.test.ts`. Expected: FAIL, because `applyPins` is not exported.

- [ ] **Step 3: Implement `pinFor` and `applyPins` in `pins.ts`**

- [ ] **Step 4: Run the tests**
  Run `npx vitest run tools/test/acta-pins.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**
  Message: "Join a newly shelved act to its pinned Acta-born id (#71)"

### Task 3: Wire the pins into the harvest, and guard the collision pass

**Files:**
- Modify: `tools/src/acta/pins.ts`
- Modify: `tools/src/harvest/run.ts:336` (after `applyActa`) and `run.ts:404-411` (around the collision and ordinal passes)
- Modify: `SCHEMA.md:44`, the `source` paragraph: add one sentence on the join to a pinned id
- Test: `tools/test/acta-pins.test.ts`

**Interfaces:**
- Produces:
  - `function assertPinnedIdsKept(before: Map<DocumentRecord, string>, pinned: ReadonlySet<string>): void`. It throws `Error` when a doc whose `before` id is pinned now has another id. The message names the old and new ids and every doc of the issuer whose id now has the same full-date stem.
  - `interface PinCheck { unclaimed: ActaPin[]; changedProvisional: Array<{ pin: ActaPin; nowIds: string[] }> }`
  - `function checkPins(docs: DocumentRecord[], pins: readonly ActaPin[]): PinCheck`. A minted pin is unclaimed when no doc has its id. A provisional pin goes into `changedProvisional` when the docs on its reference carry ids other than `pin.id`.

- [ ] **Step 1: Write the failing tests**
  - **`it('assertPinnedIdsKept throws when the collision pass re-mints a pinned id, and passes a pinned full-date pair unchanged')`**
    - Run `resolveIncipitCollisions` on a pinned `mag:leo-xiii/x-y-1890` beside a new shelf doc that has the same issuer, incipit and year: it throws `/x-y-1890/`.
    - Run it on two pinned full-date ids that share one collision key: it does not throw.
  - **`it('checkPins lists an unclaimed minted pin and a provisional pin whose ordinal moved')`**
    - A docs array without pin A's id gives `unclaimed: [A]`.
    - A doc on provisional pin B's reference carrying `…-2` where the pin says `…-1` gives `changedProvisional: [{ pin: B, nowIds: ['…-2'] }]`.

- [ ] **Step 2: Run the tests to see them fail**
  Run `npx vitest run tools/test/acta-pins.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement both functions in `pins.ts`, and wire them in `run.ts`**
  - **After `applyActa`:** set `const pins = loadActaPins(); const pinIndex = indexPins(pins); const joins = applyPins(acta.result.matches, allDocs, pinIndex);`, then log `Pinned Acta ids carried to shelf records: N`, with one line per join (key, shelf id → pinned id, and the shelf incipit when it differs).
  - **Around the collision pass:** extend the existing `shelfIdsBefore` snapshot to every doc after `allDocs.push(...)`, and call `assertPinnedIdsKept(snapshot, new Set(pins.filter(p => p.idStatus === 'minted').map(p => p.id)))` after the collision and ordinal passes.
  - **At the end:** call `checkPins(allDocs, pins)` and `console.warn` each unclaimed pin (naming its reference and the fix, a curated `ACTA_MATCH_OVERRIDES` row or an owner ruling) and each changed provisional pin.

- [ ] **Step 4: Run the tests**
  Run `npx vitest run tools/test/acta-pins.test.ts`. Expected: PASS.

- [ ] **Step 5: Check that the harvest's data has not changed**
  Run `npm run harvest && npm run render && git status --short data registry`. Expected: no changes. Today no match lands on a pinned reference, so the log reads `Pinned Acta ids carried to shelf records: 0`, with no unclaimed or changed pins.

- [ ] **Step 6: Confirm the harvest is deterministic**
  Run `npm run harvest && npm run render && git status --short`. Expected: still clean, apart from the code changes.

- [ ] **Step 7: Run the full check and the reports**
  Run `npm run check && npm run reports -- --skip-store && git status --short docs`. Expected: PASS, with the reports unchanged.

- [ ] **Step 8: Commit, push and open PR 1**
  - Commit message: "Carry pinned Acta ids through the harvest; fail on a re-minted pin"
  - The PR body says: closes #71; pins 3,761 ids; data unchanged; the synthetic tests; the checks run.
  - Follow `waiting-for-coderabbit-reviews` for the review.

---

## PR 2: the ungated AAS creator (#72)

### Task 4: Drop the gate; create the three categories

**Files:**
- Modify: `tools/src/acta/create.ts`
  - the header comment, lines 9–13 (§2.2 no longer gates);
  - `CREATED_CATEGORIES`, lines 74–126: add *Epistulae Apostolicae*, *Litterae pastorales* and *Nuntii televisifici*;
  - `NOT_CREATED`, lines 127–180: remove the same three;
  - lines 661–667: remove the gate;
  - the `HoldReason` union at line 193: remove `'shelf-not-harvested'` once nothing emits it.
- Modify: `tools/test/acta-create.test.ts:126-140`, `:331-340` and `:470-479`
- Modify: `SCHEMA.md:44`, replacing "An AAS-born record is created only in a category whose vatican.va shelf is harvested for the pope" with the ungated rule

**Interfaces:**
- The note on each new `CREATED_CATEGORIES` row is a placeholder until Task 7 measures it. Its text: `'created without a shelf gate (#72); counts in the ungated report'`. Task 8 replaces it with the measured counts.

- [ ] **Step 1: Rewrite the three gate tests into the failing ungated form**
  - Line 134 becomes **`it('creates a decretal of Benedict XVI, whose bulls shelf is not harvested: no shelf gate (#72)')`**. The expected id is `'mag:benedictus-xvi/ego-autem-2010'`. The unknown-pope half stays.
  - Line 331 becomes **`it('creates an Epistula for any pope (#72)')`**. For Benedict XV (1917) and Francis (2023), the `created` ids are `quoniam-annus-1917` and `quoniam-annus-2023`.
  - Line 470: the two Benedict XVI / John Paul II entries are now created. The incipit-less *Ad Patriarchas* is created with a provisional `letter` id.
  - Line 126: *Epistulae Apostolicae* is now created. The `NUNTII` half still holds as `not-created-category`.
  - Add **`it('creates a Litterae pastorales and a Nuntius televisificus entry as letter and message')`**.

- [ ] **Step 2: Run the tests to see them fail**
  Run `npx vitest run tools/test/acta-create.test.ts`. Expected: these tests FAIL.

- [ ] **Step 3: Make the changes to `create.ts`**

- [ ] **Step 4: Run the tests**
  Run `npx vitest run tools/test/acta-create.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**
  Do not run the harvest yet, because it would commit new records before the measurement. Message: "Drop the AAS creator's shelf gate; create three categories it held by shelf (#72)"

### Task 5: The widened AAS guard, with pinned entries flagged

**Files:**
- Modify: `tools/src/acta/create.ts`
  - `createFromActa` (line 508) gains a `pins` parameter;
  - the AAS guard, lines 726–770;
  - `ActaCreation` (line 242).
- Test: `tools/test/acta-create.test.ts`

**Interfaces:**
- Consumes `pinFor` and `indexPins` (Task 2), and `ActaPin`.
- Produces:
  - `createFromActa(result, docs, retrieved?, assDistinct = ASS_DISTINCT, pins: Map<string, ActaPin[]> = indexPins(loadActaPins())): ActaCreation`
  - `interface ActaFlag { entry: ActaEntry; record: DocumentRecord; reason: 'same-incipit-elsewhere' | 'possible-identity'; note: string; candidates: ActaCandidate[] }`
  - `ActaCreation` becomes `{ created; held; flagged: ActaFlag[] }`
  - `const isPinnedCandidate = (entry: ActaEntry, record: DocumentRecord, pins: Map<string, ActaPin[]>): boolean`, which is true in either case:
    - `pinFor` returns a pin whose id is `record.id` or the full-date form of it;
    - the record is provisional and a provisional pin sits on `pinKey(entry)`.

**How the guard works:**
- **The existing checks hold as today, pinned or not.** These are class-mismatch, possible-identity (same date, no incipit), near-miss, the old same-incipit check (genre or year) and id-collision.
- **Then the widened checks run:**
  - *same incipit*: any record of the issuer, of any genre and any year, whose `incipitSlug` equals the entry's;
  - *possible identity*: any same-date record without an incipit, of any genre. This includes records with `series`, which the old guard already read.
- **When a widened check fires:** a pinned entry is created and pushed to `flagged`; any other entry is held with that reason.

- [ ] **Step 1: Write the failing tests**
  - **`it('holds a new AAS entry whose incipit a record of another genre and year carries (widened same-incipit)')`**: a shelf `encyclical` *Quas primas* of 1925, and an `EPISTULAE` entry *Quas primas* of 1930. It is held with `same-incipit-elsewhere`.
  - **`it('creates and flags a pinned AAS entry that only the widened check fires on')`**: the same inputs, with a pin on the entry's reference and id. The entry is in `created`, and `flagged[0].reason` is `'same-incipit-elsewhere'`.
  - **`it('still holds a pinned entry that an existing check fires on')`**: a class-mismatch on a pinned entry is held, as today.
  - **`it('holds a Nuntius televisificus beside a same-date World Day message with series')`**: a series record dated the same day with no incipit is held as `possible-identity` (Review Focus 5).

- [ ] **Step 2: Run the tests to see them fail**
  Run `npx vitest run tools/test/acta-create.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement the widened guard and flagging in `create.ts`**

- [ ] **Step 4: Run the tests**
  Run `npx vitest run tools/test/acta-create.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**
  Message: "Widen the AAS guard to every record of the pope; flag pinned acts, hold new ones (#72)"

### Task 6: The in-run guard across created candidates

**Files:**
- Modify: `tools/src/acta/create.ts`, the post-pass block, lines 772–849
- Test: `tools/test/acta-create.test.ts`

**Interfaces:**
- No new exports. The new reasons reuse `'same-incipit-elsewhere'` and `'possible-identity'`, with notes that name the other candidate's reference.

**How the in-run guard works:**
- It runs after the existing page-shared and id-collision passes, over the surviving `created` items of both series. The pins count as candidates.
- **Grouping:**
  - *same incipit*: by `issuerId` and `incipitSlug(record.incipit)`, for minted records, across different references;
  - *possible identity*: by `issuerId` and `date`, where one side has no incipit and the two are on different references.
- **In a group:** pinned members are flagged and other members are held. A group of pinned members only is flagged, not held.
- **A new entry whose `collisionKey` equals a pinned id's key on another reference** is held as `id-collision`, so the collision pass never re-mints a pinned id.

- [ ] **Step 1: Write the failing tests**
  - **`it('holds both of two new AAS entries of one pope with one incipit in different volumes')`**: both are held as `same-incipit-elsewhere`, and each note names the other's citation.
  - **`it('holds the new entry and flags the pinned one when they share an incipit')`**
  - **`it('holds a new entry whose slug and year a pinned id carries, rather than re-minting the pin')`**: the reason is `id-collision`, and the pinned record is still in `created` with its id.

- [ ] **Step 2: Run the tests to see them fail**
  Run `npx vitest run tools/test/acta-create.test.ts`. Expected: FAIL.

- [ ] **Step 3: Implement the in-run guard**

- [ ] **Step 4: Run the tests**
  Run `npx vitest run tools/test/acta-create.test.ts`. Expected: PASS.

- [ ] **Step 5: Commit**
  Message: "Guard created Acta candidates against one another and the pins (#72)"

### Task 7: The measurement report, then stop for the owner

**Files:**
- Create: `tools/aas-ungated-report.ts`. It reads the fixtures, `data/` and the pins, and not the store.
- Modify: `tools/regenerate-reports.ts:43-63`. Add `{ out: '2026-12-24-aas-ungated.md', generator: 'tools/aas-ungated-report.ts', args: [] }`.
- Create: `docs/superpowers/reports/2026-12-24-aas-ungated.md`, which the generator writes.

**Interfaces:**
- Consumes `createFromActa` (Tasks 5 and 6), `applyActa`, `loadActaPins` and `citeRef`.

**The report's sections, all generated:**
1. **Totals.** New AAS-born records (those not pinned) per pope and per category. The three new categories go in their own table. Held entries by reason. Flagged entries by reason.
2. **Created.** One row per new record: reference, id, genre, title.
3. **Held.** One row per newly held entry, meaning held now but not held before the gate fell, with its reason and candidate ids. Compute this by running `createFromActa` twice, the second time with a `legacyGate: true` option that restores the shelf gate for comparison. That option lives only on the internal signature, and the report is its only caller.
4. **Flagged.** One row per flagged pinned record, with the check that fired and the candidates.

- [ ] **Step 1: Write the generator, and register it in `REPORTS`**

- [ ] **Step 2: Run the harvest, the render and the reports, without committing the data**
  Run `npm run harvest && npm run render && npm run reports -- --skip-store`. Expected:
  - the harvest log prints the new count of *Acta*-born records;
  - `assertPinnedIdsKept` does not throw;
  - no pin is unclaimed.

- [ ] **Step 3: Run the full check**
  Run `npm run check`. Expected: the pin test **FAILS** and lists the new AAS-born records not yet pinned. That is right: they wait for the owner. Every other test passes.

- [ ] **Step 4: Commit the generator and the report only**
  Message: "Measure the ungated AAS creator (#72): report before applying". Do not commit `data/` or `registry/`.

- [ ] **Step 5: STOP. Bring the report to the owner**
  Bring the totals, the three new categories, the hold reasons and every flagged record. Wait for their ruling. Do not go on to Task 8 until they have ruled.

### Task 8: Apply the owner's ruling, pin the new ids, open PR 2

**Files:**
- Modify: `tools/src/acta/curation.ts`, for the curated rows the ruling asks for (`ACTA_HOLDS`, `ACTA_MATCH_OVERRIDES` and so on)
- Modify: `tools/fixtures/acta/acta-born-ids.json`, adding the ids the ruling admits, by hand or by a re-run of the scratch script restricted to records not yet pinned
- Modify: `tools/src/acta/create.ts`, the notes on the three new categories, now with the measured counts
- Modify: `data/`, `registry/`, and the regenerated `docs/superpowers/reports/*.md`

- [ ] **Step 1: Add the curated rows the ruling asks for, each quoting its evidence**

- [ ] **Step 2: Harvest, render and regenerate the reports, then add the new pins**
  Run `npm run harvest && npm run render && npm run reports -- --skip-store`, then add the new pins.

- [ ] **Step 3: Run the full check**
  Run `npm run check`. Expected: PASS, including the pin test both ways.

- [ ] **Step 4: Confirm the harvest is deterministic**
  Run `npm run harvest && npm run render && git status --short data registry`. Expected: no change since Step 2.

- [ ] **Step 5: Commit, push and open PR 2**
  - Commit message: "Create the AAS acts the shelves lack, ungated (#72)"
  - The PR body says: closes #72; the report's totals; the owner's rulings; the checks run.
