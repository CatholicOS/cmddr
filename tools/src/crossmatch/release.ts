/**
 * The release of the held lines vatican.va's homilies shelf corroborates (spec
 * 2026-12-27-homilies-cross-match-design.md §5.3; plan Task 5), run by the harvest after its first
 * createFromActa: the shelf items are joined (joinHomilies) to the shelf and created records and to the
 * held lines, each placed as the harvest places a homily, and the lines the join finds releasable are
 * created by a second createFromActa, `corroborated` naming them, every other guard still running.
 *
 * Nothing here writes a record it is given: the places are read on clones and throwaway records.
 */
import { createFromActa, toActaDocument, type ActaCreated, type ActaCreateOptions, type ActaCreation, type ActaHoldRow } from '../acta/create.js';
import { categoryForHeading } from '../acta/categories.js';
import { curationKey } from '../acta/curation.js';
import { popeForLabel } from '../acta/popes.js';
import type { ActaEntry } from '../acta/index.js';
import type { ActaMatchResult } from '../acta/match.js';
import type { ActaPin } from '../acta/pins.js';
import { applyPlaces } from '../places/apply.js';
import type { Gazetteer } from '../places/gazetteer.js';
import type { DocumentRecord } from '../types.js';
import { joinHomilies, type PlacedHold } from './join.js';
import type { ShelfHomily } from './shelf.js';

/** Each held line with the place applyPlaces reads for it on a throwaway `homily` record, as the harvest reads a homily's. */
export function placedHolds(held: readonly ActaHoldRow[], entries: readonly ActaEntry[], g: Gazetteer): PlacedHold[] {
  const throwaway = held.map((h) => {
    const issuerId = popeForLabel(h.entry.pope)?.issuerId;
    const category = categoryForHeading(h.entry.category);
    return issuerId && category ? toActaDocument(h.entry, issuerId, { genre: 'homily' }, category) : undefined;
  });
  applyPlaces(throwaway.filter((d): d is DocumentRecord => d !== undefined), entries, g);
  return held.map((h, i) => (throwaway[i]?.place ? { ...h, place: throwaway[i]!.place } : h));
}

/** A released line: its curationKey, the shelf item's page and title, and what the creator made of it. */
export interface Release { key: string; url: string; title: string; created: ActaCreated }

/**
 * The creation with the corroborated lines released: `first` itself where the join finds none, else a
 * second createFromActa over the same match result and shelf records with `corroborated` built from the
 * join's `releasable`. `released` lists each line the second run created, by curationKey. `options` are the
 * first run's own (a report's comparison options), passed to the second with `corroborated` added.
 */
export function releaseCorroborated(
  result: ActaMatchResult, docs: DocumentRecord[], first: ActaCreation, entries: readonly ActaEntry[], g: Gazetteer,
  pins: Map<string, ActaPin[]>, items: readonly ShelfHomily[], retrieved?: string, options: ActaCreateOptions = {},
): { creation: ActaCreation; released: Release[] } {
  const records = structuredClone([...docs, ...first.created.map((c) => c.record)]);
  applyPlaces(records, entries, g);
  const join = joinHomilies(items, records, placedHolds(first.held, entries, g), g);
  if (join.releasable.length === 0) return { creation: first, released: [] };
  const corroborated = new Map<string, { url: string; title: string; entry: ActaEntry }>();
  for (const x of join.releasable) {
    const key = curationKey(x.hold.entry);
    // One page, two releasable lines: the creator's map takes one line a page, so it is a ruling, never a silent choice.
    if (corroborated.has(key)) throw new Error(`releaseCorroborated: two releasable lines at ${key}; rule on the page before the harvest releases either`);
    corroborated.set(key, { url: x.item.url, title: x.item.title, entry: x.hold.entry });
  }
  const creation = createFromActa(result, docs, retrieved, undefined, pins, { ...options, corroborated });
  const released = creation.created.filter((c) => c.entry.series !== 'ASS' && corroborated.get(curationKey(c.entry))?.entry === c.entry)
    .map((c) => { const { url, title } = corroborated.get(curationKey(c.entry))!; return { key: curationKey(c.entry), url, title, created: c }; });
  return { creation, released };
}
