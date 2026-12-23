import type { AssEntry } from './ass.js';
import { ASS_INCIPITS, overrideKey, type AssIncipitRow } from './curation.js';

/**
 * The words that cannot end an incipit (owner ruling 2026-12-23, following the AAS index's
 * precedent; ASS-born documents spec §4.1), lower case, per language of the opening: a
 * preposition placed before its object, an article (the elided `l'` as the word-edge strip
 * leaves it, `l`), the coordinators *et / ac / atque* (Italian *e / ed*) and *non*. After
 * one of these the AAS index runs on 651 times in 663 (98%), and it ends an incipit on one
 * 17 times in 7,422.
 *
 * Latin lists only the prepositions that stand before their object. *inter, intra, ante,
 * post, erga, usque…* are left out: in second place they mostly follow their noun or stand
 * as adverbs (*Tot inter*, *Biennio ante*, *Praeclara inter monumenta*), and the index splits
 * on them (42 stop at two words, 34 run on), so they end the incipit at two words like every
 * other second word: a pronoun, a possessive, a particle, a relative or a demonstrative.
 */
const LATIN = [
  'a', 'ab', 'abs', 'ad', 'cum', 'coram', 'de', 'e', 'ex', 'in', 'ob', 'per', 'prae', 'pro', 'sine', 'sub', 'super',
  'et', 'ac', 'atque',
  'non',
];
const ITALIAN = [
  // prepositions and their articulated forms
  'di', 'd', 'a', 'ad', 'da', 'in', 'con', 'su', 'per', 'tra', 'fra',
  'del', 'dello', 'della', 'dei', 'degli', 'delle', 'dell', 'al', 'allo', 'alla', 'ai', 'agli', 'alle', 'all',
  'dal', 'dallo', 'dalla', 'dai', 'dagli', 'dalle', 'dall', 'nel', 'nello', 'nella', 'nei', 'negli', 'nelle', 'nell',
  'sul', 'sullo', 'sulla', 'sui', 'sugli', 'sulle', 'sull', 'col', 'coi',
  // articles
  'il', 'lo', 'la', 'i', 'gli', 'le', 'l', 'un', 'uno', 'una',
  'e', 'ed',
  'non',
];
const FRENCH = [
  // prepositions and their contracted forms
  'de', 'd', 'à', 'a', 'en', 'dans', 'par', 'pour', 'sur', 'avec', 'sans', 'sous', 'vers', 'chez', 'entre', 'parmi', 'du', 'des', 'au', 'aux',
  // articles
  'le', 'la', 'les', 'l', 'un', 'une',
  'et',
];

/** The words of each language of the openings that cannot end an incipit. */
export const ASS_RUN_ON_WORDS: Readonly<Record<'la' | 'it' | 'fr', ReadonlySet<string>>> = {
  la: new Set(LATIN), it: new Set(ITALIAN), fr: new Set(FRENCH),
};

/**
 * Words only an Italian or a French opening uses (no Latin word is spelled so), by which the
 * language of an opening is told; an opening with none is Latin. The lists cannot be pooled:
 * Italian *dei*, *di*, *da* are Latin *Dei*, *di*, *da*, and *Postquam Dei* is two words.
 */
const ITALIAN_MARKERS = new Set(['il', 'gli', 'lo', 'della', 'delle', 'degli', 'dello', 'alla', 'alle', 'agli', 'allo', 'nella', 'nelle', 'negli', 'nello', 'sulla', 'che', 'di', 'del', 'fra', 'tra', 'mentre', 'è', 'é', 'perché', 'perchè', 'più']);
const FRENCH_MARKERS = new Set(['les', 'des', 'du', 'une', 'dans', 'nous', 'vous', 'pour', 'sur', 'avec', 'au', 'aux', 'cette', 'à', 'avons', 'été']);

/** The language of an opening, told by its words. */
export function openingLanguage(words: readonly string[]): 'la' | 'it' | 'fr' {
  const lower = words.map((w) => w.toLowerCase());
  if (lower.some((w) => FRENCH_MARKERS.has(w))) return 'fr';
  if (lower.some((w) => ITALIAN_MARKERS.has(w))) return 'it';
  return 'la';
}

/**
 * The incipit of an ASS entry (ASS-born documents spec §4.1): the first two words of its
 * `opening` (the scanner has already stripped the salutation formulas), with punctuation
 * and guillemets dropped from each word's edges -- unless an `ASS_INCIPITS` row, which
 * quotes a printed citation of the act by incipit or an owner ruling, overrides the cut.
 *
 * When the second word cannot end a phrase (ASS_RUN_ON_WORDS: a preposition before its
 * object, an article, *et / ac / atque*, *non*), the incipit takes the next word too, and
 * goes on while each new word is again one of these (*Quod e re*, *Fra le tante*, *Non sine
 * magna*). Any other second word ends it at two words (*In mezzo*, *Cum Nobis*, *Ut te*).
 * `null` when the opening has fewer than two words. Ids are permanent, so nothing else is
 * judged here.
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
  const runOn = ASS_RUN_ON_WORDS[openingLanguage(words)];
  let n = 2;
  while (n < words.length && runOn.has(words[n - 1]!.toLowerCase())) n++;
  return { incipit: words.slice(0, n).join(' '), curated: false };
}
