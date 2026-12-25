/**
 * The pins of Acta-born ids (draft phase of the registry). Every record created from the
 * *Acta* (`source.shelf` `aas/{year}` or `ass/{year}`) has its id pinned by its *Acta*
 * reference in tools/fixtures/acta/acta-born-ids.json, so that a later shelf, reading or
 * curation change cannot silently drop or move one. The pin is keyed by the reference
 * (`series:volume[-part]:page`), which is what outlives a change of id.
 */
import { readFileSync } from 'node:fs';
import type { DocumentRecord } from '../types.js';
import { mintId } from '../ids.js';
import type { ActaEntry } from './index.js';
import type { AssEntry } from './ass.js';
import { assIncipit } from './ass-incipit.js';
import { incipitSlug, type ActaMatch } from './match.js';
import { actaShelf, assShelf, isActaShelf, isAasShelf, isAssShelf } from './shelves.js';

export interface ActaPin {
  id: string;
  idStatus: 'minted' | 'provisional';
  incipit?: string;
  acta: { series: 'AAS' | 'ASS'; volume: number; year: number; part?: 'I' | 'II'; page: number };
}

export const ACTA_PINS_PATH = 'tools/fixtures/acta/acta-born-ids.json';

export function loadActaPins(path: string = ACTA_PINS_PATH): ActaPin[] {
  return JSON.parse(readFileSync(path, 'utf8')) as ActaPin[];
}

/** The reference a pin is keyed by: `AAS:9-I:417`, `ASS:20:215`. */
export const pinKey = (a: { series?: string; volume?: number; part?: 'I' | 'II'; page: number }): string =>
  `${a.series}:${a.volume}${a.part ? '-' + a.part : ''}:${a.page}`;

/** Pins grouped by reference; one reference can carry more than one act (a shared page). */
export function indexPins(pins: readonly ActaPin[]): Map<string, ActaPin[]> {
  const m = new Map<string, ActaPin[]>();
  for (const p of pins) {
    const k = pinKey(p.acta);
    const g = m.get(k);
    if (g) g.push(p); else m.set(k, [p]);
  }
  return m;
}

/** True for a record born of the *Acta*, or a shelf record that carries an *Acta* shelf in `alsoShelvedAs`. */
export function isActaBornIn(d: DocumentRecord): boolean {
  return isActaShelf(d.source?.shelf) || (d.source?.alsoShelvedAs ?? []).some((s) => isAasShelf(s) || isAssShelf(s));
}

/** One shelf record that took a pinned id: the reference, both ids, and the shelf's incipit where its slug differed from the pin's. */
export interface PinJoin { key: string; shelfId: string; pinnedId: string; shelfIncipit?: string }

/**
 * The minted pin an entry's reference carries, if any. A provisional pin is never imposed
 * (a shelf record with an id of its own keeps it). Where a shared page carries two minted
 * pins, the entry's own incipit slug (AAS) or the opening's computed one (ASS) picks the
 * pin whose id it would mint, by year or by full date; a pair no entry fits throws.
 */
export function pinFor(entry: ActaEntry, issuerId: string, pins: Map<string, ActaPin[]>): ActaPin | undefined {
  const key = pinKey(entry);
  const minted = (pins.get(key) ?? []).filter((p) => p.idStatus === 'minted');
  if (minted.length === 0) return undefined;
  const inc = entry.series === 'ASS' ? assIncipit(entry as AssEntry)?.incipit : entry.incipit ?? undefined;
  if (minted.length === 1) {
    // The key is a page: a lone pin is the entry's only if the entry would mint it. With no
    // incipit to test, the lone pin stands.
    const [only] = minted as [ActaPin];
    if (!inc) return only;
    const would = mintId(issuerId, inc, entry.date);
    if (only.id === would || only.id === mintId(issuerId, inc, entry.date, { fullDate: true })) return only;
    throw new Error(`${key}: the pin ${only.id} does not fit this entry, which would mint ${would}`);
  }
  if (inc) {
    const fits = new Set([mintId(issuerId, inc, entry.date), mintId(issuerId, inc, entry.date, { fullDate: true })]);
    const hit = minted.find((p) => fits.has(p.id));
    if (hit) return hit;
  }
  throw new Error(`${key}: ${minted.length} minted pins (${minted.map((p) => p.id).join(', ')}) and the entry's incipit fits none`);
}

/**
 * The id carry-over (#71): where the Acta join matched a shelf record to an entry whose
 * reference carries a minted pin, the record takes the pinned id and incipit and files the
 * Acta shelf in `alsoShelvedAs`. Title, genre, characteristics, url, shelf and languages
 * stay the shelf's own. Rewrites the records and `m.documentId` in place.
 */
export function applyPins(matches: ActaMatch[], docs: DocumentRecord[], pins: Map<string, ActaPin[]>): PinJoin[] {
  const byId = new Map(docs.map((d) => [d.id, d]));
  const joins: PinJoin[] = [];
  for (const m of matches) {
    const d = byId.get(m.documentId);
    if (!d) throw new Error(`applyPins: match on ${pinKey(m.entry)} names ${m.documentId}, which is not among the documents`);
    const src = d.source;
    if (!src || isActaShelf(src.shelf)) continue; // no source to file under; or an Acta-born record, already its pin
    const pin = pinFor(m.entry, d.issuerId, pins);
    if (!pin) continue;
    const shelfIncipit = d.incipit !== undefined && pin.incipit !== undefined && incipitSlug(d.incipit) !== incipitSlug(pin.incipit) ? d.incipit : undefined;
    const filed = m.entry.series === 'ASS' ? assShelf(m.entry.year) : actaShelf(m.entry.year);
    const join: PinJoin = { key: pinKey(m.entry), shelfId: d.id, pinnedId: pin.id };
    if (shelfIncipit !== undefined) join.shelfIncipit = shelfIncipit;
    d.id = pin.id;
    d.idStatus = 'minted';
    if (pin.incipit !== undefined) d.incipit = pin.incipit;
    d.source = { ...src, alsoShelvedAs: [...new Set([...(src.alsoShelvedAs ?? []), filed])].sort() };
    m.documentId = pin.id;
    if (join.shelfId !== pin.id) joins.push(join);
  }
  return joins;
}

/**
 * Guard for the collision pass: a pinned (minted) id must come through
 * `resolveIncipitCollisions` unchanged. A new shelf record sharing a pinned record's
 * issuer, incipit and year would make the pass re-mint the pinned id with its full date;
 * this throws, naming the old and new ids and every doc of the issuer now carrying the
 * same full-date stem, so the owner can decide (a pin edit is a ruling, never automatic).
 */
export function assertPinnedIdsKept(before: Map<DocumentRecord, string>, pinned: ReadonlySet<string>): void {
  const all = [...before.keys()];
  for (const [d, was] of before) {
    if (!pinned.has(was) || d.id === was) continue;
    const stem = d.id.replace(/-\d{4}-\d{2}-\d{2}$/, '');
    const sharing = all.filter((o) => o.issuerId === d.issuerId && o.id.replace(/-\d{4}-\d{2}-\d{2}$/, '') === stem).map((o) => o.id);
    throw new Error(
      `the collision pass re-minted the pinned id ${was} as ${d.id}; docs of ${d.issuerId} now sharing the stem ${stem}: ${sharing.join(', ')}. `
      + 'Decide by owner ruling (edit the pin) or a curated row; the harvest does not move a pin.',
    );
  }
}

export interface PinCheck { unclaimed: ActaPin[]; changedProvisional: Array<{ pin: ActaPin; nowIds: string[] }> }

/** Pins no record answers to: a minted pin whose id no doc has, a provisional pin whose reference now carries other ids. */
export function checkPins(docs: DocumentRecord[], pins: readonly ActaPin[]): PinCheck {
  const ids = new Set(docs.map((d) => d.id));
  const byRef = new Map<string, string[]>();
  for (const d of docs) {
    if (!d.acta) continue;
    const k = pinKey(d.acta);
    const g = byRef.get(k);
    if (g) g.push(d.id); else byRef.set(k, [d.id]);
  }
  const unclaimed: ActaPin[] = [];
  const changedProvisional: PinCheck['changedProvisional'] = [];
  for (const p of pins) {
    if (p.idStatus === 'minted') {
      if (!ids.has(p.id)) unclaimed.push(p);
    } else {
      const now = byRef.get(pinKey(p.acta)) ?? [];
      const others = now.filter((i) => i !== p.id);
      if (others.length && !now.includes(p.id)) changedProvisional.push({ pin: p, nowIds: others });
    }
  }
  return { unclaimed, changedProvisional };
}
