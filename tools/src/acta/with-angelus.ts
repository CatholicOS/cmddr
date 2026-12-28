/**
 * The `with-angelus` characteristic (owner, 2026-12-27; venues-and-angelus-marker spec §3): an address or a
 * homily given with the Angelus or the Regina Caeli, from the curated WITH_ANGELUS table (curation.ts), one
 * row per act, each quoting the store's text. Applied by the harvest after every id is final.
 */
import { WITH_ANGELUS, type WithAngelusRow } from './curation.js';
import { setCharacteristics } from './ass-rulings.js';
import type { DocumentRecord } from '../types.js';

/** The genres that may bear the marker (data/genres.json `allowedCharacteristics`, invariant 22). */
const MARKED_GENRES = new Set(['discourse-address', 'homily']);

/** The reference a row is keyed by: `AAS:{volume}:{page}`. */
const refOf = (d: DocumentRecord): string | undefined =>
  d.acta === undefined ? undefined : `${d.acta.series}:${d.acta.volume}${d.acta.part ? `-${d.acta.part}` : ''}:${d.acta.page}`;

/** Add `with-angelus` to each record the table names; returns the ids marked. A stale row is a hard error. */
export function applyWithAngelus(docs: DocumentRecord[], table: Readonly<Record<string, WithAngelusRow>> = WITH_ANGELUS): string[] {
  const byId = new Map(docs.map((d) => [d.id, d]));
  const out: string[] = [];
  for (const [key, row] of Object.entries(table)) {
    const d = byId.get(row.documentId);
    if (d === undefined) throw new Error(`stale WITH_ANGELUS row ${key}: no record ${row.documentId}`);
    if (refOf(d) !== key) throw new Error(`WITH_ANGELUS ${key}: ${d.id} cites ${refOf(d) ?? 'no reference'}`);
    if (d.genre === null || !MARKED_GENRES.has(d.genre)) throw new Error(`WITH_ANGELUS ${key}: ${d.id} is of genre ${d.genre}`);
    if (d.characteristics !== undefined && !Array.isArray(d.characteristics)) throw new Error(`WITH_ANGELUS ${key}: ${d.id} has characteristics that are not an array`);
    setCharacteristics(d, [...new Set([...(d.characteristics ?? []), 'with-angelus'])].sort());
    out.push(d.id);
  }
  return out;
}

/**
 * A copy of the record without the enrichment the harvest writes after creation (`applyWithAngelus`): the
 * `with-angelus` characteristic taken off, and the characteristics with it where none is left -- only on a record
 * whose reference the table names, since only there does the harvest add it. The reports that compare the
 * creator's output with the data read both through it, so the marker the harvest adds is reported as expected
 * enrichment and not as a creator mismatch, and a marker on any other record stays a field difference.
 */
export function withoutPostCreationEnrichment(d: DocumentRecord, table: Readonly<Record<string, WithAngelusRow>> = WITH_ANGELUS): DocumentRecord {
  if (!Array.isArray(d.characteristics) || !d.characteristics.includes('with-angelus')) return d;
  const ref = refOf(d);
  if (ref === undefined || !Object.hasOwn(table, ref)) return d;
  const { characteristics, ...rest } = d;
  const kept = characteristics.filter((c) => c !== 'with-angelus');
  return (kept.length === 0 ? rest : { ...rest, characteristics: kept }) as DocumentRecord;
}
