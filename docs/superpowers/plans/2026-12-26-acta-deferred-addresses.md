# The Acta's deferred homilies and addresses: implementation plan

> **For agentic workers:** REQUIRED SUB-SKILL: Use superpowers:subagent-driven-development (recommended) or superpowers:executing-plans to implement this plan task-by-task. Steps use checkbox (`- [ ]`) syntax for tracking.

**Goal:** Resolve what PR #80 deferred, so that every homily and address the *Acta* prints becomes a record unless its date or identity cannot be established.

**Architecture:** Mostly curated rows in `tools/src/acta/curation.ts`, each quoting the index line and the store text. There are three code changes:
1. the 1971 heading variant;
2. the *Itinera Apostolica* create rule;
3. the ditto-chain date confirmation.

Each task measures its effect in the addresses report before the final harvest.

**Tech Stack:** TypeScript, vitest, tsx; data in `data/documents/*.json`; pins in `tools/fixtures/acta/acta-born-ids.json`.

**Spec:** `docs/superpowers/specs/2026-12-26-acta-deferred-addresses-design.md`

**Evidence:** `.superpowers/sdd/2026-12-26-acta-deferred-addresses/evidence/`. These are read-only measurements, with tables of every page, entry and quote:
- `item1-shared-pages.md`
- `item2-month-dates.md`
- `item3-itinera.md`
- `item4-canonisations.md`
- `findings.md`
- `scripts/`

That directory is git-ignored, so a fresh checkout does not have it. Every table in it is a section of the addresses report, which a fresh checkout regenerates: `npx tsx tools/acta-addresses-report.ts > docs/superpowers/reports/2026-12-26-acta-addresses.md` (or `npm run reports -- --skip-store`). It reads the fixtures, `data/` and the pins only. To see the measurements as they stood before these tasks, run the report at commit `91a765d`, where the plan was written. The sections, item by item:
- item 1, the shared pages: §7 *Page-shared groups*, and the `page-shared` and `curated` holds of §2.2;
- item 2, the month-only dates: the `unresolvable-date` and `curated` holds of §2.2;
- item 3, the journeys: §8.4 (the *Itinera* entries of 1979–1996 with no counterpart), §8.5 (the class rule, every one of the 505 lines with its class), the `itinera-rule` and `listed-twice` holds of §2.2, and §10;
- item 4, the canonisations: §8.1–§8.3, and the `fused-entry` holds of §2.2;
- `findings.md`: §1 (totals) and §2 (holds by reason).

The store quotes that each curated row gives (file and line) come from the volume store `~/development/sources/AAS/txt/` and `~/development/sources/ASS/txt/`. The store is not checked in: `tools/regenerate-reports.ts` names the generators that read it.

## Global Constraints

- The harvest is deterministic and never reads the previous `data/`. Pre-existing records and pins (those before PR #80) are unchanged.
- Every curated row quotes its index line, and the store evidence with file and line numbers; where vatican.va is used, it is quoted. Each table keeps its liveness test.
- Report prose is generated, never hand-typed counts. `tools/aas-ungated-report.ts` keeps measuring #72 alone. The addresses report's comparison run reproduces the pre-#80 data.
- Disputed dates (issue #81, part 1) and undatable acts (part 3) stay held. Dates only vatican.va gives (part 2) are applied, citing vatican.va.
- Commits are signed and added by path, never with `git add -A` (`node_modules` is a symlink). The trailers are `Co-Authored-By: Claude Opus 5.5 <noreply@anthropic.com>` and `Claude-Session: https://claude.ai/code/session_01MsFmrFA9kFpwqGAmHsN6nJ`.
- Tasks 1–4 gate on unit tests, `tsc` and the liveness tests. Data tests comparing against committed `data/` may fail until Task 5.

## Review Focus

1. A correction row that moves an entry onto a page another record cites. Expected: invariant 25 holds, or an `ACTA_SHARED_PAGES` row exists.
2. An *Itinera* entry that names both a homily and an address word, such as "Homilia … et allocutio". Expected: it is held as ambiguous, not classed by the first word.
3. A ditto chain whose confirmed row sits mid-chain. Expected: only the entries the chain's year covers are confirmed, and no entry outside it.
4. An entry whose day is applied, landing on a stem with an existing provisional sibling. Expected: the renumbering is listed, never silent.
5. A canonisation homily curated at a page that a parsed entry also reads. Expected: the curated-line guard throws unless the parsed entry is held.

---

### Task 1: The 1971 heading and the *Itinera Apostolica* rule

**Files:** `tools/src/acta/categories.ts` (the *Allocutiones* row gains `XÍII - ALLOCUTIONES`, or the heading normaliser maps `Í` in numerals, whichever is narrower; measure both). `tools/src/acta/create.ts` or `address.ts`: an *Itinera* class rule. `tools/acta-addresses-report.ts`: a section measuring the rule. Tests in `tools/test/acta-create.test.ts` and `acta-match.test.ts`.

- [ ] **Step 1:** Write failing tests:
  - an AAS 63 (1971) line under `XÍII - ALLOCUTIONES` is filed under *Allocutiones*;
  - an *Itinera* line naming *Homilia* or *In Missa* is created as `homily`;
  - an *Itinera* line naming *Allocutio*, *Occursus* or an addressee from the evidence's list is created as `discourse-address`;
  - an *Itinera* line naming both kinds is held as ambiguous (Review Focus 2);
  - crowd, summary and journey-list lines are held;
  - an *Itinera* entry sharing date and page with an entry under the address categories is held as a duplicate.
- [ ] **Step 2:** Implement. *Itinera* becomes create-only, as the address categories are, and its class comes from the rule. Unmatched lines are held with a reason naming the rule.
- [ ] **Step 3:** Regenerate the addresses report twice and `cmp`. Record: entries moved by the heading (expected 75); *Itinera* created by class; held by reason; and any renumbered stems.
- [ ] **Step 4:** Run `tsc` and the focused tests, then commit.

### Task 2: Shared pages

**Files:** `tools/src/acta/curation.ts` (`ACTA_SHARED_PAGES`, `ACTA_PAGE_CORRECTIONS`, `ACTA_HOLDS`), from `evidence/item1-shared-pages.md`.

- [ ] **Step 1:** Add one row per page, in the class the evidence gives:
  - 11 pages where two acts begin: shared-page rows;
  - 17 pages with a wrong page: correction rows;
  - 4 pages listing an act twice (69:47, 109:605, 109:607, 110:315): duplicate holds;
  - 2 pages with no store text: no row.

  Each row quotes the store lines. Before adding a correction row, check that its corrected page is not cited by another record (Review Focus 1).
- [ ] **Step 2:** Regenerate the report. The §7 shared-page holds should fall to the 2 unreadable pages. Three of the four §4.1 flags clear (32:116 → 146, 47:755 → 775, 68:489 → 498), and 51:190 gets a shared-page row.
- [ ] **Step 3:** Run the liveness tests and `tsc`, then commit.

### Task 3: Entries dated only to the month

**Files:** `tools/src/acta/curation.ts` (`ACTA_INDEX_CORRECTIONS` for the AAS, `ASS_READINGS.date` for the ASS), the ditto-chain confirmation in the index parser or join, from `evidence/item2-month-dates.md`.

- [ ] **Step 1:**
  - Add a correction row for each store-dated AAS entry (89 less the 3 in conflict).
  - Add an `ASS_READINGS` date for each store-dated ASS entry (36 less the 3 in conflict).
  - Apply the vatican.va-only dates, citing vatican.va: AAS 5 (1913) 147 → 1913-02-23; AAS 59 (1967) 960 → 1967-09-22; ASS 36 (1903) 268, 36 (1903) 273 and 37 (1904) 677. ASS 36 (1903) 544 is tentative: hold it.
  - The disputed acts of issue #81 part 1 stay held, each with a reason naming #81.
  - Also apply the index errors the evidence lists: 1963:746/750, 1963:330, 1976:126, the four 1985 entries listed as October that are November, and 1988:15.
- [ ] **Step 2:** Write a failing test, then implement the ditto-chain confirmation: one confirmed row confirms the year of every entry in its ditto chain (Review Focus 3). Apply it to AAS 55 (1963). Measure the 71 holds it reaches.
- [ ] **Step 3:** Regenerate the report. Record how many unresolvable-date holds remain, by reason, and the renumbered stems (Review Focus 4). Commit.

### Task 4: Canonisation homilies and fused entries

**Files:** `tools/src/acta/curation.ts`, from `evidence/item4-canonisations.md` and the fused-entry table in report §2.2.

- [ ] **Step 1:** Add the 12 missing canonisation homilies as `ACTA_CURATED_ENTRIES` rows at their homily pages, each quoting the store page (the 1964:903 precedent; Review Focus 5). Give the 16 decree holds the final reason: the formula is not a document of its own, and the decretal letter is the instrument (owner, 2026-12-26).
- [ ] **Step 2:** For each of the eight fused entries (report §2.2 and the 1976:179 hold), read the store pages. Where the store gives both acts' dates and pages, add an `ACTA_INDEX_SPLITS` row (the 1919:111 shape) creating both. Otherwise leave it held and say why.
- [ ] **Step 3:** Regenerate the report and run the liveness tests and `tsc`, then commit.

### Task 5: Harvest, pin, regenerate

- [ ] **Step 1:** Run `npm run harvest && npm run render`.
  - Expected: only added records, and the renumbered provisional stems that Tasks 1–4 listed.
  - Any change to a pre-#80 record is a STOP.
- [ ] **Step 2:** Re-pin: one pin per *Acta*-born record, with the pre-#80 rows byte-identical.
- [ ] **Step 3:** Run `npm run reports -- --skip-store`. Generate any hand-typed number that became false, and list every changed sentence.
- [ ] **Step 4:** Run `npm run check`. Update count tests only where the rulings change them, listing old → new.
- [ ] **Step 5:** Commit the first generation. Then check determinism by running the harvest, render and reports again: against that commit, `git status` must show only `node_modules`.
