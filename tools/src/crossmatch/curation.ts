/**
 * The homilies cross-match's curated decisions (spec 2026-12-27-homilies-cross-match-design.md
 * §5.4): one row per decision the join (join.ts, joinHomilies) cannot make, or must not make, on
 * its own.
 *
 * - `join`: join the shelf item to `recordId`, whatever the reader says: a day off (the Davao
 *   Mass the *Acta* date 19 February 1981 and vatican.va 20 February), or a place the reader
 *   cannot compare. The record's date stays the *Acta*'s; only a correction row changes it.
 * - `forbid`: never join the item to `recordId`; the record leaves its candidates.
 * - `not-homily`: the item is not a homily (a greeting, an address the shelf files here).
 *
 * Keyed by `shelfKey(url)` (join.ts): the item's URL path without `/content/{pageSlug}/{lang}/`,
 * so every language link of one document shares the row. Conventions as ACTA_MATCH_OVERRIDES
 * (tools/src/acta/curation.ts): each row's `evidence` quotes both sides, the shelf's heading as
 * vatican.va prints it and the *Acta*'s line (or the record's title, date and place), and says
 * what agrees and what disagrees. The test `keeps HOMILY_SHELF_JOINS live` holds every key to an
 * item of the committed shelves and every `recordId` to a record of data/documents/.
 */
export type ShelfJoinRow =
  | { action: 'join'; recordId: string; evidence: string }
  | { action: 'forbid'; recordId: string; evidence: string }
  | { action: 'not-homily'; evidence: string };

export const HOMILY_SHELF_JOINS: Readonly<Record<string, ShelfJoinRow>> = {};
