/**
 * The `place` field of a document (places and journeys spec §5.2, §7, §7a; places phase 1 plan, Task 3):
 * the place the AAS index prints for a homily or an address, read by placesForEntries (read.ts) and
 * resolved through the gazetteer (resolveReading, gazetteer.ts), written on the record the entry cites.
 *
 * - Only a record of genre `homily` or `discourse-address` takes a place (spec §2).
 * - A record is matched to its index entries by its `acta` reference (`AAS:71:100`, as actaRefOf
 *   spells it): the entries citing that page, the entries citing it as one of their further pages
 *   (`alsoPages`), and the later printings ACTA_REPRINTS ties to it (`citationOf`). Where two entries
 *   cite the page itself, those of the record's date are kept (two short acts on one page).
 * - One place per act. Its entries naming one place (or one place and a place it lies within, spec §7a:
 *   Fatima against Ourém is no conflict) give it; entries naming two different places, or a place beside a
 *   reading that does not resolve, give none and the record is listed in `conflicting` (plan, Review Focus 4).
 * - A reading that is unresolved, ambiguous (a form two places share) or names two places gives no place,
 *   and is listed (spec §5.2: "If that is unclear, it is held").
 * - `place.source` is `aas-index`; `carried: true` marks a place carried from a group lead (§7a); `near:
 *   true` a place read after *apud*, the act given near it (the owner's ruling).
 *
 * Purely additive (plan, Global Constraints): `place` is set and no other field of any record is touched.
 * Reads the gazetteer it is given; never the network.
 */
import { ACTA_REPRINTS, overrideKey } from '../acta/curation.js';
import type { ActaEntry } from '../acta/index.js';
import type { DocumentPlace, DocumentRecord } from '../types.js';
import { liesWithin, resolveReading, type GazetteerEntry, type Resolved } from './gazetteer.js';
import { placeKey, placesForEntries } from './read.js';
import { PLACE_GENRES } from '../validate/invariants.js';


/** The reference a record or an entry is matched by: `AAS:71:100`, `AAS:9-I:417`. */
const refOf = (a: { series: string; volume: number; part?: string; page: number }, page = a.page): string =>
  `${a.series}:${a.volume}${a.part ? `-${a.part}` : ''}:${page}`;

export interface PlacesApplied {
  /** Records given a place. */
  placed: number;
  /** Of them, those whose place was carried from a lead line, and those read after *apud*. */
  carried: number;
  near: number;
  /** Records whose one reading's form no gazetteer entry resolves (or awaits review). */
  unresolved: Array<{ id: string; printed: string }>;
  /** Records whose one reading's form two places share and no curated row settles (Review Focus 3). */
  ambiguous: Array<{ id: string; printed: string }>;
  /** Records whose one reading names two places that do not collapse to one. */
  twoPlaces: Array<{ id: string; printed: string[] }>;
  /** Records whose entries read different places, or a place beside a reading that does not resolve (Review Focus 4). */
  conflicting: string[];
}

/** The entries each record cites, by its reference: the page's own entries, and those that cite it as a further page or reprint it. */
function entriesByRef(entries: readonly ActaEntry[]): { own: Map<string, ActaEntry[]>; further: Map<string, ActaEntry[]> } {
  const own = new Map<string, ActaEntry[]>();
  const further = new Map<string, ActaEntry[]>();
  const add = (m: Map<string, ActaEntry[]>, k: string, e: ActaEntry) => m.set(k, [...(m.get(k) ?? []), e]);
  for (const e of entries) {
    add(own, refOf(e), e);
    for (const pg of e.alsoPages ?? []) add(further, refOf(e, pg), e);
    const row = ACTA_REPRINTS[overrideKey(e)];
    // ACTA_REPRINTS keys carry no part; the two-part volumes print no reprint of an address.
    if (row !== undefined) add(further, row.citationOf, e);
  }
  return { own, further };
}

/** The place a record's resolved readings give, or why none: `conflicting` where they disagree. */
function decide(g: Map<string, GazetteerEntry>, resolved: readonly Resolved[]):
  | { kind: 'place'; place: Extract<Resolved, { kind: 'place' }> }
  | { kind: 'none' }
  | { kind: 'withheld'; resolved: Exclude<Resolved, { kind: 'place' }> }
  | { kind: 'conflicting' } {
  if (resolved.length === 0) return { kind: 'none' };
  const places = resolved.filter((r): r is Extract<Resolved, { kind: 'place' }> => r.kind === 'place');
  const others = resolved.filter((r): r is Exclude<Resolved, { kind: 'place' }> => r.kind !== 'place');
  // The same reading twice (a reprint's line printed alike) is one reading.
  const distinct = new Set(others.map((r) => `${r.kind}|${String(r.printed)}`));
  if (places.length === 0) return distinct.size === 1 ? { kind: 'withheld', resolved: others[0]! } : { kind: 'conflicting' };
  if (others.length > 0) return { kind: 'conflicting' };
  // The most specific of places each lying within the next: the one all the others contain or equal.
  const ids = [...new Set(places.map((p) => p.id))];
  const inner = ids.find((a) => ids.every((b) => a === b || liesWithin(g, a, b)));
  if (inner === undefined) return { kind: 'conflicting' };
  return { kind: 'place', place: places.find((p) => p.id === inner)! };
}

/** Write `place` on the homilies and addresses whose index entries print one; see the module comment. */
export function applyPlaces(docs: DocumentRecord[], entries: readonly ActaEntry[], gazetteer: Map<string, GazetteerEntry>): PlacesApplied {
  const readings = placesForEntries(entries);
  const { own, further } = entriesByRef(entries);
  const out: PlacesApplied = { placed: 0, carried: 0, near: 0, unresolved: [], ambiguous: [], twoPlaces: [], conflicting: [] };
  for (const d of docs) {
    if (d.acta === undefined || d.genre === null || !PLACE_GENRES.has(d.genre)) continue;
    const ref = refOf(d.acta);
    let primary = own.get(ref) ?? [];
    if (primary.length > 1 && primary.some((e) => e.date === d.date)) primary = primary.filter((e) => e.date === d.date);
    const cited = [...new Set([...primary, ...(further.get(ref) ?? [])])];
    const resolved: Resolved[] = [];
    for (const e of cited) {
      const r = readings.get(placeKey(e));
      if (r !== undefined) resolved.push(resolveReading(gazetteer, r, e));
    }
    const decision = decide(gazetteer, resolved);
    if (decision.kind === 'none') continue;
    if (decision.kind === 'conflicting') { out.conflicting.push(d.id); continue; }
    if (decision.kind === 'withheld') {
      const r = decision.resolved;
      if (r.kind === 'two-places') out.twoPlaces.push({ id: d.id, printed: r.printed });
      else (r.kind === 'ambiguous' ? out.ambiguous : out.unresolved).push({ id: d.id, printed: r.printed });
      continue;
    }
    const p = decision.place;
    const place: DocumentPlace = {
      id: p.id, printed: p.printed, source: 'aas-index',
      ...(p.venue !== undefined ? { venue: p.venue } : {}),
      ...(p.near ? { near: true as const } : {}),
      ...(p.carried ? { carried: true as const } : {}),
    };
    d.place = place;
    out.placed++;
    if (place.carried) out.carried++;
    if (place.near) out.near++;
  }
  return out;
}
