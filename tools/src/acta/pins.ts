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
import { collisionKey } from '../harvest/collisions.js';
import type { ActaEntry } from './index.js';
import type { AssEntry } from './ass.js';
import { assIncipit } from './ass-incipit.js';
import { addressIncipit } from './address.js';
import { ACTA_ADDRESS_INCIPITS, ACTA_CURATED_ENTRIES, curationKey, type AddressIncipitRow } from './curation.js';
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

const FULL_DATE_SUFFIX = /-\d{4}-\d{2}-\d{2}$/;

/** One shelf record that took a pinned id: the reference, both ids, and the shelf's incipit where its slug differed from the pin's. */
export interface PinJoin { key: string; shelfId: string; pinnedId: string; shelfIncipit?: string }

/**
 * The minted pin an entry's reference carries, if any. A provisional pin is never imposed
 * (a shelf record with an id of its own keeps it). Where a shared page carries two minted
 * pins, the entry's own incipit slug (AAS; an address's addressIncipit) or the opening's computed one (ASS) picks the
 * pin whose id it would mint, by year or by full date; two or more pins none fits throws. With no
 * incipit, or a lone pin the entry would not mint, there is no pin (undefined).
 *
 * A parsed line read beside a curated entry at its key (AAS:12:585: the held line of the 1920
 * consistory, and the allocution *Cum multa hoc tempore*) takes no pin: both read the one curated
 * incipit row, and the pin there is the curated entry's. A later shelf match against the held line
 * (phase 2, the vatican.va cross-match) must not take it.
 *
 * `addressIncipits` is the table addressIncipit reads, as in createFromActa's option of that name.
 */
export function pinFor(
  entry: ActaEntry, issuerId: string, pins: Map<string, ActaPin[]>,
  addressIncipits: Readonly<Record<string, AddressIncipitRow>> = ACTA_ADDRESS_INCIPITS,
): ActaPin | undefined {
  if (entry.pageSource !== 'curated' && ACTA_CURATED_ENTRIES[curationKey(entry)] !== undefined) return undefined;
  const key = pinKey(entry);
  const minted = (pins.get(key) ?? []).filter((p) => p.idStatus === 'minted');
  if (minted.length === 0) return undefined;
  // An address reads the incipit the creator mints from (addressIncipit: a curated row's, the
  // OCR corrected -- *È piaciuto*, not the index's `F piaciuto` -- or none), not the parser's head.
  const inc = entry.series === 'ASS' ? assIncipit(entry as AssEntry)?.incipit : addressIncipit(entry, addressIncipits) ?? undefined;
  // With no incipit to test there is nothing to say the pin is this entry's: a shelf record
  // matching another incipit-less entry on the same page must not take it. Returning
  // undefined stays loud: the shelf keeps its own id, and either the pinned entry stays
  // unmatched and is created under its pin, or the pin goes unclaimed and the harvest warns.
  if (!inc) return undefined;
  const fits = new Set([mintId(issuerId, inc, entry.date), mintId(issuerId, inc, entry.date, { fullDate: true })]);
  const hit = minted.find((p) => fits.has(p.id));
  if (hit) return hit;
  // A lone pin the entry would not mint belongs to another act on the page: undefined, loud
  // for the same reason (the shelf keeps its id; the pin is created or reported unclaimed,
  // and the data test fails on an unclaimed pin). Two or more pins and none fits is ambiguous.
  if (minted.length === 1) return undefined;
  throw new Error(`${key}: ${minted.length} minted pins (${minted.map((p) => p.id).join(', ')}) and the entry's incipit fits none`);
}

/** The lookup matchActa takes (MatchOptions.successor): the id of the minted pin pinFor gives the entry. */
export const pinSuccessor = (pins: Map<string, ActaPin[]>) =>
  (entry: ActaEntry, issuerId: string): string | undefined => pinFor(entry, issuerId, pins)?.id;

/**
 * The id carry-over (#71): where the Acta join matched a shelf record to an entry whose
 * reference carries a minted pin, the record takes the pinned id and incipit and files the
 * Acta shelf in `alsoShelvedAs`. Title, genre, characteristics, url, shelf and languages
 * stay the shelf's own; a shelf incipit of another slug than the pin's is kept as
 * `source.shelfIncipit`. Rewrites the records and `m.documentId` in place.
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
    // A series record's id is keyed by its occasion (invariant 23), not by an incipit: an
    // incipit pin cannot replace it without a ruling on which identity the act keeps.
    if (d.series) {
      throw new Error(`${pinKey(m.entry)}: the series record ${d.id} matched the entry pinned as ${pin.id}. Rule on the series identity or on the pin before the harvest carries it.`);
    }
    // The pin was chosen by the entry's date; the record keeps its shelf date. Where the two
    // would not mint the same id (another year, or another day for a full-date pin: a match a
    // curated override forced across a date disagreement), carrying the pin would break
    // invariants 10 and 11. That needs a ruling on the date or on the pin, never a silent carry.
    if (pin.incipit !== undefined) {
      const own = [mintId(d.issuerId, pin.incipit, d.date), mintId(d.issuerId, pin.incipit, d.date, { fullDate: true })];
      if (!own.includes(pin.id)) {
        throw new Error(
          `${pinKey(m.entry)}: ${d.id} (dated ${d.date}) matched the entry pinned as ${pin.id}, which the record's own date does not mint. `
          + 'Rule on the date (a DATE_CORRECTIONS row) or on the pin before the harvest carries it.',
        );
      }
    }
    const shelfIncipit = d.incipit !== undefined && pin.incipit !== undefined && incipitSlug(d.incipit) !== incipitSlug(pin.incipit) ? d.incipit : undefined;
    const filed = m.entry.series === 'ASS' ? assShelf(m.entry.year) : actaShelf(m.entry.year);
    const join: PinJoin = { key: pinKey(m.entry), shelfId: d.id, pinnedId: pin.id };
    if (shelfIncipit !== undefined) join.shelfIncipit = shelfIncipit;
    d.id = pin.id;
    d.idStatus = 'minted';
    if (pin.incipit !== undefined) d.incipit = pin.incipit;
    // The shelf's own incipit, where the pin's replaces one of another slug, stays on the record
    // as evidence (`source.shelfIncipit`, ruling 6 of 2026-12-26): what vatican.va calls the act.
    // `...src` carries an existing shelfIncipit forward; harmless, as the harvest builds every record from fresh fixtures.
    d.source = {
      ...src, alsoShelvedAs: [...new Set([...(src.alsoShelvedAs ?? []), filed])].sort(),
      ...(shelfIncipit !== undefined ? { shelfIncipit } : {}),
    };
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
  const sharing = (d: DocumentRecord): string[] => {
    const key = collisionKey(d);
    return all.filter((o) => o.idStatus === 'minted' && !o.series && collisionKey(o) === key).map((o) => o.id);
  };
  for (const [d, was] of before) {
    if (pinned.has(was) && d.id !== was) {
      const stem = d.id.replace(FULL_DATE_SUFFIX, '');
      const same = all.filter((o) => o.issuerId === d.issuerId && o.id.replace(FULL_DATE_SUFFIX, '') === stem).map((o) => o.id);
      throw new Error(
        `the collision pass re-minted the pinned id ${was} as ${d.id}; docs of ${d.issuerId} now sharing the stem ${stem}: ${same.join(', ')}. `
        + 'Decide by owner ruling (edit the pin) or a curated row; the harvest does not move a pin.',
      );
    }
    // The snapshot holds year-form ids, so a pinned full-date id is guarded here: the doc
    // that would mint it must end with it.
    if (d.idStatus !== 'minted' || d.series || !d.incipit) continue;
    const fullId = mintId(d.issuerId, d.incipit, d.date, { fullDate: true });
    if (pinned.has(fullId) && d.id !== fullId) {
      throw new Error(
        `the pinned full-date id ${fullId} was lost: the doc that mints it ended as ${d.id}; docs sharing its collision key: ${sharing(d).join(', ')}. `
        + 'Decide by owner ruling (edit the pin) or a curated row; the harvest does not move a pin.',
      );
    }
  }
}

/** A curated override's subject as the join resolved it: the row's key, the id it names, the record. */
export interface OverrideSubject { key: string; named: string; doc: DocumentRecord }

/**
 * A curated override names its record by id, and the reports and data tests re-run the join
 * over the saved records. A record the final passes renumbered (a provisional ordinal that
 * moved when another act of its group took a pin) would leave the row naming another act:
 * this throws for a ruling. The record's own pin (#71, `joins`) is the one change the replay
 * follows (MatchOptions.successor).
 */
export function assertOverrideSubjectsKept(subjects: readonly OverrideSubject[], joins: readonly PinJoin[]): void {
  const carried = new Map(joins.map((j) => [j.shelfId, j.pinnedId]));
  const moved = subjects.filter((o) => o.doc.id !== o.named && o.doc.id !== carried.get(o.named));
  if (moved.length) {
    throw new Error(
      'ACTA_MATCH_OVERRIDES rows whose record changed id after the join: '
      + moved.map((o) => `${o.key} names ${o.named}, now ${o.doc.id}`).join('; ')
      + ". Rule on the record's id (a curated row, or the pin) so the row and the data name one act.",
    );
  }
}

export interface PinCheck { unclaimed: ActaPin[]; goneProvisional: ActaPin[]; changedProvisional: Array<{ pin: ActaPin; nowIds: string[] }> }

/** Pins no record answers to: a minted pin whose id no doc carries on the pin's reference, a provisional pin whose reference now carries other ids (changed) or no doc at all (gone). */
export function checkPins(docs: DocumentRecord[], pins: readonly ActaPin[]): PinCheck {
  // A minted pin is claimed by a record carrying its id on its own reference: a record of
  // another reference that minted the same id does not answer to it.
  const claimed = new Set(docs.filter((d) => d.acta).map((d) => `${d.id}|${pinKey(d.acta!)}`));
  const byRef = new Map<string, string[]>();
  for (const d of docs) {
    if (!d.acta) continue;
    const k = pinKey(d.acta);
    const g = byRef.get(k);
    if (g) g.push(d.id); else byRef.set(k, [d.id]);
  }
  const unclaimed: ActaPin[] = [];
  const goneProvisional: ActaPin[] = [];
  const changedProvisional: PinCheck['changedProvisional'] = [];
  for (const p of pins) {
    if (p.idStatus === 'minted') {
      if (!claimed.has(`${p.id}|${pinKey(p.acta)}`)) unclaimed.push(p);
    } else {
      const now = byRef.get(pinKey(p.acta)) ?? [];
      const others = now.filter((i) => i !== p.id);
      if (now.length === 0) goneProvisional.push(p);
      else if (others.length && !now.includes(p.id)) changedProvisional.push({ pin: p, nowIds: others });
    }
  }
  return { unclaimed, goneProvisional, changedProvisional };
}
