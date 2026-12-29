/**
 * What a homilies cross-match join writes (spec 2026-12-27-homilies-cross-match-design.md §5.5, §5.6; plan Task 6),
 * run by the harvest after applyPlaces, on the join of the final records (tools/src/harvest/run.ts).
 *
 * - Every join: `source.alsoShelvedAs` gains `homilies`, once, the field sorted as elsewhere.
 * - A join not made by the record's own page (`single`, `place`, `curated`): `source.shelfUrl` (the item's page),
 *   `source.shelfLanguages` (its languages), `source.shelfTitle` (its heading as printed, the leading date included)
 *   and `source.shelfRetrieved` (the shelf fixtures' date). A `url` join keeps its `source.url` and gains none:
 *   the record already carries the page, or the same file on another shelf (§5.6, the Consecrated Life homilies).
 * - A place, `{ id, printed, source: 'vatican.va' }`, only where the record has none, the reader withheld none
 *   (it is in none of applyPlaces' withheld lists), the genre takes one (VATICAN_PLACE_GENRES, invariant 26) and the
 *   shelf title resolves to exactly one place (HomilyJoin.place). An *Acta* place is never replaced: where the two
 *   disagree the join reports it (HomilyJoinResult.placeDisagreements).
 *
 * Nothing else of any record changes: no id, title, incipit, date, `source.url`, `source.shelf` or `source.retrieved`.
 */
import type { PlacesApplied } from '../places/apply.js';
import { VATICAN_PLACE_GENRES, type DocumentRecord } from '../types.js';
import type { HomilyJoinResult } from './join.js';

/** applyPlaces' withheld lists: a record in any of them is one the reader gave no place, on purpose. */
export type Withheld = Pick<PlacesApplied, 'unresolved' | 'ambiguous' | 'twoPlaces' | 'conflicting' | 'sharedPage'>;

const withheldIds = (w: Withheld): Set<string> => new Set([
  ...w.unresolved.map((x) => x.id), ...w.ambiguous.map((x) => x.id), ...w.twoPlaces.map((x) => x.id),
  ...w.conflicting, ...w.sharedPage,
]);

/**
 * Write each join on its record (see the module comment). `retrieved` is the shelf fixtures' date (HOMILIES_RETRIEVED);
 * `withheld`, the lists applyPlaces returned for these records. Returns the records changed and the places added.
 */
export function applyHomilyJoins(
  result: HomilyJoinResult, retrieved: string, withheld: Withheld,
): { written: number; placesAdded: number } {
  const held = withheldIds(withheld);
  let written = 0;
  let placesAdded = 0;
  for (const j of result.joins) {
    const d: DocumentRecord = j.record;
    const s = d.source;
    if (s === undefined) throw new Error(`applyHomilyJoins: joined record ${d.id} has no source`);
    const before = JSON.stringify(d);
    s.alsoShelvedAs = [...new Set([...(s.alsoShelvedAs ?? []), 'homilies'])].sort();
    if (j.by !== 'url') {
      s.shelfUrl = j.item.url;
      s.shelfLanguages = [...j.item.languages];
      s.shelfTitle = j.item.heading;
      s.shelfRetrieved = retrieved;
    }
    if (d.place === undefined && j.place !== undefined && !held.has(d.id) && d.genre !== null && VATICAN_PLACE_GENRES.has(d.genre)) {
      d.place = { id: j.place.id, printed: j.place.printed, source: 'vatican.va' };
      placesAdded++;
    }
    if (JSON.stringify(d) !== before) written++;
  }
  return { written, placesAdded };
}

/**
 * A record with what a join not by its own page wrote taken off: the four shelf fields and, with them, `homilies` in
 * `alsoShelvedAs` (the field dropped if left empty). The place is not touched: the reports that compare the creator's
 * records with the data set the place aside already. A `homilies` written without a page (a url join's, a ruling's)
 * stays, so that it is still a field difference there. Returns the record itself where there is nothing to take off.
 */
export function withoutHomilyJoin(d: DocumentRecord): DocumentRecord {
  const s = d.source;
  if (s === undefined || s.shelfUrl === undefined) return d;
  const { shelfUrl: _u, shelfLanguages: _l, shelfTitle: _t, shelfRetrieved: _r, alsoShelvedAs, ...rest } = s;
  const kept = (alsoShelvedAs ?? []).filter((x) => x !== 'homilies');
  return { ...d, source: kept.length > 0 ? { ...rest, alsoShelvedAs: kept } : rest };
}
