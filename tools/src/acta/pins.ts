/**
 * The pins of Acta-born ids (draft phase of the registry). Every record created from the
 * *Acta* (`source.shelf` `aas/{year}` or `ass/{year}`) has its id pinned by its *Acta*
 * reference in tools/fixtures/acta/acta-born-ids.json, so that a later shelf, reading or
 * curation change cannot silently drop or move one. The pin is keyed by the reference
 * (`series:volume[-part]:page`), which is what outlives a change of id.
 */
import { readFileSync } from 'node:fs';
import type { DocumentRecord } from '../types.js';
import { isActaShelf, isAasShelf, isAssShelf } from './shelves.js';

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
