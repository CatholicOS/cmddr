import type { AssEntry } from './ass.js';
import { ASS_INCIPITS, overrideKey, type AssIncipitRow } from './curation.js';

/**
 * The incipit of an ASS entry (ASS-born documents spec §4.1): the first two words of its
 * `opening` (the scanner has already stripped the salutation formulas), with punctuation
 * and guillemets dropped from each word's edges -- unless an `ASS_INCIPITS` row, which
 * quotes a printed citation of the act by incipit, overrides the cut. `null` when the
 * opening has fewer than two words. Ids are permanent, so nothing else is judged here.
 */
export function assIncipit(
  entry: Pick<AssEntry, 'series' | 'volume' | 'page' | 'opening'>,
  table: Readonly<Record<string, AssIncipitRow>> = ASS_INCIPITS,
): { incipit: string; curated: boolean } | null {
  const row = table[overrideKey(entry)];
  if (row) return { incipit: row.incipit, curated: true };
  const words = entry.opening
    .split(/\s+/)
    .map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, ''))
    .filter((w) => w !== '');
  if (words.length < 2) return null;
  return { incipit: `${words[0]} ${words[1]}`, curated: false };
}
