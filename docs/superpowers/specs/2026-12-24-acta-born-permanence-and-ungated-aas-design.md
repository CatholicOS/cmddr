# Acta-born ids kept, and the AAS creator ungated (#71, #72)

## 1. Intent

The owner ruled on 2026-12-23 that vatican.va's shelves are accessory data, not a taxonomy.
The Genre Registry decides where an act is registered. The only real question a shelf ever
answered was whether an act is already registered. Phase 2c-iii applied this ruling to the
*Acta Sanctae Sedis* creator (spec `2026-12-23-ass-born-documents-design.md` §6.1.1). This
phase applies it to the AAS creator (`tools/src/acta/create.ts`, phase 2a), which is #72.

Without a shelf gate, the registry will hold many acts that vatican.va does not shelve
today. When vatican.va later shelves one of them, that act must keep its id. This is #71:
the harvester joins the new shelf record to the *Acta*-born id and never mints a second.

These ids need protecting first. The harvest rebuilds every *Acta*-born record from the
fixtures on every run. The 167 ASS-born ids are pinned in `tools/fixtures/acta/ass-born-ids.json`
and a test fails if any of them disappears. The **3,594 AAS-born records (3,152 minted, 442
provisional) are not pinned.** A change to a shelf, a reading or a guard could drop one of
them or re-mint it without any warning. The owner asked for these to be pinned first
(2026-12-24).

## 2. Goals, non-goals, anti-goals

Goals:
- Pin every *Acta*-born id (AAS and ASS) by its *Acta* reference, so that losing one fails
  `npm run check`.
- #71: a harvested shelf record that the join matches to a pinned reference takes the
  pinned id.
- #72: AAS entries pass no shelf gate. The duplicate guard is widened as it was for the ASS.
  The three not-created categories whose only reason is an unharvested shelf are created too.
- Measure what #72 creates, holds and flags, and report it to the owner **before** the new
  records are committed.

Non-goals:
- The 2025–2026 fascicles, which have no index. They are a later phase with a scanner of their own.
- Releasing the holds of #39, other than as the measurement below reports them.
- Adding vatican.va shelves to `pontiffs.ts`. #71 is tested with a synthetic shelf act.

Anti-goals (a failure even if it runs):
- A pinned id leaves `data/`, changes, or is re-minted to the full date **silently**, with no
  curated row and no owner ruling. The ids are not yet published (the registry is a draft), so a
  deliberate, reviewed change is allowed, and it edits the pin list in the same commit.
- One act ends up with two records, the shelf's and the *Acta*'s.
- `npm run harvest` stops being byte-deterministic from the fixtures, for example because it
  reads the previous `data/`.

## 3. Approaches

**How the join finds the old id.**
- **Chosen: a committed pin list keyed by *Acta* reference.** The harvest stays a pure
  function of the committed fixtures.
- Rejected: reading the previous `data/` during the harvest. The output would then depend on
  the last run.
- Rejected: reordering the pipeline so that the creator runs before the shelf harvest. It is
  a larger change and gives nothing the pin list does not.

**What the joined record looks like** (the owner chose A, 2026-12-24):
- **A, chosen.** It becomes a shelf record that keeps the *Acta*-born id. It takes
  vatican.va's url, languages and title, and the AAS (or ASS) shelf moves into `alsoShelvedAs`.
- B, rejected. The record would stay *Acta*-born, with vatican.va's shelf in `alsoShelvedAs`.
  It would never gain vatican.va's link or languages.

**The not-created categories** (owner, 2026-12-24):
- *Epistulae Apostolicae*, *Nuntii televisifici* and *Litterae pastorales* are created, and
  measured separately in the report.
- *Nuntii* and *Nuntii radiophonici* stay out: each maps to two genre classes, so the
  taxonomy cannot place them.

## 4. Decisions

### 4.1 The pin list (PR 1, first)

- `tools/fixtures/acta/ass-born-ids.json` becomes `tools/fixtures/acta/acta-born-ids.json`.
  It holds one row per *Acta*-born record in `data/`:
  `{ id, idStatus, acta: { series, volume, year, part?, page } }`. Rows are sorted by id and
  hold no duplicates. **An *Acta* reference is not unique to one record:** 17 references are
  each shared by two *Acta*-born records (`AAS 65 (1973) 237`, `AAS 70 (1978) 150`, …; all
  34 are minted). A pin is therefore keyed by reference *and* id, and the join tells the two
  apart by the slug the entry would mint.
- PR 1 writes the fixture once, from today's `data/`, with a script that is not kept. After
  that it changes only by hand, under the rule in the test's comment: add the ids that a
  reviewed change created, and never edit a row away without the owner's ruling.
- **The test**, which generalises the ASS pin test in `tools/test/acta-create.test.ts`, checks
  both ways:
  - every pinned id is in `data/` with its `acta` reference;
  - every *Acta*-born record in `data/` is pinned.
  
  Under #71, "in `data/`" also counts a **shelf** record carrying the pinned id and reference,
  with the *Acta* shelf in `alsoShelvedAs`.
- **A provisional pin** (442) records the reference and does not freeze the id. The registry's
  rule says provisional ids may be re-minted (`registry/documents.md`). The pin is satisfied
  by any record on that reference: its provisional id, a renumbered ordinal of it (176 of the
  442 carry one, and `assignProvisionalOrdinals` renumbers a group, dense and in title order
  (invariant 20), whenever the group changes), or a minted id. The test lists every such
  change and does not fail on it. *(My call: freezing ordinals would break invariant 20's
  title order for nothing the registry promises.)*
- **An id that is pinned is protected from the collision pass.** If a new *Acta* entry would
  share a pinned id's issuer, slug and year, the entry is held (`id-collision`).
  The pinned id is never extended to the full date. A *shelf* record cannot be held (run.ts
  writes every shelf record). If a newly harvested shelf record is a different act that
  shares a pinned minted id's issuer, slug and year, the harvest fails and names both. A
  curated row then settles the case. No such case exists today, and it can arise only when a
  shelf is added. *(My call: build no general hold for shelf records until a case exists.)*

### 4.2 The join (#71, PR 1)

- `run.ts` reads the pin list. After `applyActa` matches, each match whose entry's reference is
  pinned **with a minted id** is rewritten in place on the shelf record. A **provisional** pin
  is never imposed on a shelf record. The shelf record keeps the id it mints by its own rules
  (a minted id if it prints an incipit, a provisional one of its own genre if not), and the pin
  test lists the change. This also settles invariant 19: a provisional id carries its genre
  slug, and a minted id carries none. The rewrite of a minted pin:
  - `id` becomes the pinned id and `idStatus` the pin's status;
  - `source.alsoShelvedAs` gains `aas/{year}` (or `ass/{year}`), sorted;
  - everything else stays the shelf's: url, shelf, languages, title, genre and characteristics.
- **The incipit stays the pin's.** Invariant 12 requires `slugify(incipit)` to equal the id's
  slug, so the shelf record's `incipit` is set to the pinned record's incipit, which the id
  carries. If the shelf's incipit differs, it is kept in a note on the match in the join
  report. It is never stored as the incipit.
  - This narrows what the owner was shown in the conversation ("its title and stored incipit
    can change"). In fact only the title can change.
- The creator does not create a matched entry, as today, so no second record is possible. The
  creator also skips entries whose reference the join has already given a pinned id.
- **If the join misses**, for example because vatican.va's incipit or date disagrees, the pin
  test fails and names the reference. The way to resolve it is a curated
  `ACTA_MATCH_OVERRIDES` row, which forces the match, or an owner ruling. The harvest also
  prints a warning that names the pinned reference left unclaimed.
- A pinned id that the guard would now hold, because a shelf record has appeared beside it,
  falls under the same case: it is reported, and the test fails.
- **When a curated row or a matcher fix joins a pinned reference to a shelf record that already
  has an id of its own**, one act holds two ids: the shelf's and the *Acta*-born one. The
  curated row names which id survives, and the other is simply dropped, with the pin list
  edited by hand in the same change. No ids are published yet, because the registry is still a
  draft (owner, 2026-12-24), so an id can change without being deprecated. No retired-ids list
  or alias field is built. The pins exist to stop an id changing **silently**, not to stop a
  deliberate, reviewed change.
- **Tests:** a synthetic shelf act for a pinned AAS reference and one for a pinned ASS
  reference, each showing that the id is inherited, the shelf moves, the incipit is kept and
  only one record results. A synthetic miss shows that the test and the warning name it.
- The guard test of the ASS phase (§6.1.1, which blocks a new shelf for Pius IX, Leo XIII and
  Pius X) is relaxed to what the join now covers, or removed if it covers all of it.

### 4.3 The ungated AAS creator (#72, PR 2)

- **The gate goes.** `!ass && !row.shelves.some(...)` is removed, along with the
  `shelf-not-harvested` reason if nothing else uses it.
- **`CREATED_CATEGORIES` gains three rows**, *Epistulae Apostolicae* (apostolic-letter, plain),
  *Litterae pastorales* (letter) and *Nuntii televisifici* (message), and they leave
  `NOT_CREATED`. Each row's note records the measured counts.
  - The `shelves` field, which only fed the gate, is dropped or kept for documentation, as the
    builder sees fit.
- **The guard is widened for AAS entries to the ASS guard's reach** (§6.1.1 there):
  - *same incipit*: any record of the pontificate, of any genre, on any shelf, whose incipit
    slug equals the entry's. This replaces "of the genre or of the year". For an AAS entry the
    incipit is the index's own, so equality is used, not the ASS prefix rule;
  - *possible identity*: any same-date record without an incipit, of any genre, as today;
  - the class-mismatch, near-miss and id-collision checks stay as they are.
- **The guard also reads the *Acta*-born records of the run.** Today `createFromActa` indexes
  the shelf records only, and the created records are appended afterwards (run.ts 389–402).
  Once *Epistulae* is ungated for every pope and three categories are added, an act the index
  prints under two headings or in two volumes could be minted twice. So the widened checks
  also compare each candidate with the other candidates and with the pinned records. A new
  entry they fire on is held. A pinned one is flagged, as below.
- **Records that already exist are not re-held.** An entry whose reference is pinned is
  created whatever the widened guard says, because an existing id is permanent. Any widened
  check that would have held it is listed under **Flagged** in the report, for the owner to
  review. A flagged act that proves to be a duplicate is resolved by a curated ruling, never
  by the guard on its own.
- **A *Nuntii televisifici* entry against a series record.** The guard also reads records that
  carry `series` (the World Day messages). A same-date or same-incipit series record holds the
  entry.

### 4.4 Measure before applying (PR 2)

PR 2 is built on a branch, and the new records are not committed until the owner has read the
measurement. The measurement is a section added to the generated AAS creation report, or a new
report beside the era reports, as the builder sees fit. It gives:
- the counts of entries created, held and flagged, per pope and per category, with the three
  new categories shown apart;
- every hold, with its reason and candidate ids;
- every flagged pinned record, with the widened check that fired and its candidates.

Each of these is a table, so the owner can read the list and not only the totals.

After the owner rules on it, the new ids are added to the pin list by hand, and the PR goes up.

## 5. Constraints

- `npm run check` passes: the tests, `tsc` and the validation invariants (12, 10, 11, 25 in
  particular).
- Running `npm run harvest && npm run render` twice gives identical data, and
  `npm run reports -- --skip-store` leaves the reports unchanged.
- Report prose is generated from data, never typed by hand (PR #64's audit).
- Workflow: commit this spec to `main`, build in a worktree under `.worktrees/`, and open two
  PRs (pins and #71, then #72), each reviewed by CodeRabbit.

## 6. Left to the builder

- Where the pin rewrite lives (`join.ts` or a new `pins.ts`), and how `run.ts` orders it
  against the collision and ordinal passes. The collision pass must see the pinned ids.
- The report's exact layout.
- Whether `shelves` stays in `CREATED_CATEGORIES`.

## 7. Calls made in writing this up (the owner may overturn them)

1. Provisional pins may be re-minted to a minted id on the same reference (§4.1).
2. The joined record keeps the pinned incipit, which invariant 12 requires (§4.2).
3. Pinned records are exempt from the widened guard and flagged instead (§4.3).
4. An AAS entry's same-incipit check uses slug equality, not the ASS prefix rule (§4.3).
5. Two PRs: pins and #71 first, then #72.
6. A provisional pin protects the reference, not the id or its ordinal (§4.1, §4.2).
7. A new shelf record that collides with a pinned minted id fails the harvest and needs a
   curated row; no general hold for shelf records (§4.1).
8. The widened guard reads the other created and pinned *Acta*-born records too (§4.3).
