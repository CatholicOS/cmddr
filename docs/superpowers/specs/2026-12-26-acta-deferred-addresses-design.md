# The Acta's deferred homilies and addresses: design

This follows the homilies and addresses spec of 2026-12-26 (`2026-12-26-acta-homilies-and-addresses-design.md`, PR #80) and resolves what that spec deferred. The owner ruled each item on 2026-12-26, accepting the picks below.

The evidence was gathered read-only and is reproduced under Evidence in each task's brief. It comes from three sources: the index fixtures, the AAS store text (`~/development/sources/AAS/txt/`), and vatican.va.

## Goal

Every homily and address the *Acta* prints becomes a record citable by its AAS or ASS reference. The exceptions are acts whose date or identity cannot be established. Each act is resolved by a curated row that quotes its evidence, following the precedents of PR #80. The owner's standing rules apply:
- the AAS is the authority, and vatican.va corroborates where the AAS is silent or doubtful;
- disputed dates wait for a third source (issue #81);
- ids are drafts, and a pinned id changes only by a reviewed change.

## Rulings (owner, 2026-12-26)

1. **The 1971 heading.** AAS 63 (1971) heads *Allocutiones* `XÍII - ALLOCUTIONES`, with an accented numeral that no heading row matches. The variant is added to the *Allocutiones* row, so its 75 entries leave *Itinera Apostolica* and become addresses.
2. **Shared pages (34 pages, 59 holds).** Each page is resolved by what the store shows:
   - two acts really begin on the page: an `ACTA_SHARED_PAGES` row;
   - one entry's page is wrong: an `ACTA_PAGE_CORRECTIONS` row with the right page, which also releases its neighbour;
   - the same act is listed twice: an `ACTA_HOLDS` row on the duplicate line;
   - no store text (2003–2009): stays held.
3. **Entries dated only to the month.** The store's date is applied:
   - for the AAS, by `ACTA_INDEX_CORRECTIONS` (precedent `'1918:473'`);
   - for the ASS, by the `date` field of `ASS_READINGS`;
   - for the seven entries with confirmed incipits, likewise.

   A date only vatican.va gives is applied, citing it (the precedent of 1919:111 and 1945:33), and is listed in issue #81 for confirmation. Dates in conflict, and acts with no date in either source, stay held under issue #81. AAS 55 (1963), a single chain of 37 entries under an unreadable year, gets a code change: one confirmed row confirms its whole ditto chain.
4. ***Itinera Apostolica.*** A record is created only where the line names the act:
   - a homily word (*Homilia*, *In Missa*, *in celebratione eucharistica* …) → `homily`;
   - *Allocutio*, *Sermo*, *Occursus* or a named addressee → `discourse-address`.

   Held, for later curated rows:
   - the 37 entries that duplicate an entry under the address categories (same date and page);
   - crowd lines (*ad christifideles / iuvenes …*);
   - summaries, journey lists and ambiguous lines.

   The remaining "ad …" lines are checked by hand in a later round.
5. **Decrees of canonisation.** The formula pronounced in the rite is not a document of its own: the decretal letter (`papal-bull`) is the instrument. The 16 held lines stay held, with a final reason. The 12 homilies of those rites that have no record are created as `ACTA_CURATED_ENTRIES` at their homily pages (the 1964:903 precedent), each quoting the store page.
6. **Fused entries** (PR #80, CodeRabbit). The eight held entries are split by `ACTA_INDEX_SPLITS` rows wherever the store gives both acts' dates and pages; otherwise they stay held.

## Constraints

- The harvest is deterministic and never reads the previous `data/`. Pre-existing records and their pins are unchanged, except the records a curated row joins.
- Every curated row quotes its index line and its store evidence, with file and line numbers. Each table keeps its liveness test.
- Report prose is generated; no counts are typed by hand. The measurement report (`tools/acta-addresses-report.ts`) is extended or regenerated.
- A provisional id may renumber when a stem gains a member at an earlier page. This is listed in the PR, never silent.

## Left to the builder

The exact detection rule for *Itinera* homily and address words (measured, with its blast radius listed before data is written), and the shape of the ditto-chain confirmation.
