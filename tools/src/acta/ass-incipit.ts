import type { AssEntry } from './ass.js';
import { ASS_INCIPITS, overrideKey, type AssIncipitRow } from './curation.js';

/**
 * The function words of the noun rule (owner ruling 2026-12-23, "Continue until we have a
 * noun"; ASS-born documents spec §4.1), lower case, for the three languages the ASS openings
 * are in: prepositions, articles (with the elided forms as the word-edge strip leaves them,
 * `l'` -> `l`), personal, relative and demonstrative pronouns, conjunctions and the common
 * particles. A second word in this set extends the incipit. Possessives (*Nostri*, *tuam*),
 * indefinites (*quodam*), adverbs (*nuper*, *sane*) and *tot* are not in it: they are words of
 * content, and a second word of that kind leaves the two words as they stand.
 */
const LATIN = [
  // prepositions
  'a', 'ab', 'abs', 'ad', 'ante', 'apud', 'circa', 'circum', 'contra', 'coram', 'cum', 'de', 'e', 'ex', 'erga',
  'in', 'infra', 'inter', 'intra', 'iuxta', 'ob', 'penes', 'per', 'post', 'prae', 'praeter', 'pro', 'prope',
  'propter', 'sine', 'sub', 'super', 'supra', 'trans', 'ultra', 'usque',
  // conjunctions
  'ac', 'atque', 'et', 'aut', 'vel', 'sed', 'nec', 'neque', 'ut', 'uti', 'utque', 'quum', 'dum', 'si', 'nisi',
  'quia', 'quoniam', 'quamvis', 'quamquam', 'quanquam', 'etsi', 'etiamsi', 'sicut', 'sicuti', 'velut', 'veluti',
  'quam', 'quando', 'quandoquidem', 'postquam', 'antequam', 'priusquam', 'ubi', 'nam', 'namque', 'enim', 'autem',
  'tamen', 'vero', 'igitur', 'ergo', 'itaque', 'quare', 'quapropter', 'quemadmodum', 'seu', 'sive', 'an',
  // particles
  'non', 'ne', 'num', 'nonne', 'quidem', 'iam', 'jam', 'etiam', 'quoque', 'tam', 'ita', 'sic',
  // personal pronouns
  'ego', 'me', 'mihi', 'nos', 'nobis', 'nostrum', 'tu', 'te', 'tibi', 'vos', 'vobis',
  'vestrum', 'se', 'sese', 'sibi',
  // demonstrative pronouns (is, hic, ille, iste, ipse, idem)
  'is', 'ea', 'id', 'eius', 'ejus', 'ei', 'eum', 'eam', 'eo', 'ii', 'eae', 'eorum', 'earum', 'eis', 'iis', 'eos', 'eas',
  'hic', 'haec', 'hoc', 'huius', 'hujus', 'huic', 'hunc', 'hanc', 'hac', 'hi', 'hae', 'horum', 'harum', 'his', 'hos', 'has',
  'ille', 'illa', 'illud', 'illius', 'illi', 'illum', 'illam', 'illo', 'illae', 'illorum', 'illarum', 'illis', 'illos', 'illas',
  'iste', 'ista', 'istud', 'istius', 'isti', 'istum', 'istam', 'isto', 'istae', 'istorum', 'istis', 'istos', 'istas',
  'ipse', 'ipsa', 'ipsum', 'ipsius', 'ipsi', 'ipsam', 'ipso', 'ipsae', 'ipsorum', 'ipsarum', 'ipsis', 'ipsos', 'ipsas',
  'idem', 'eadem', 'eiusdem', 'eidem', 'eundem', 'eandem', 'eodem', 'iidem', 'eaedem', 'eorundem', 'earundem', 'eosdem', 'easdem',
  // relative pronouns
  'qui', 'quae', 'quod', 'cuius', 'cujus', 'cui', 'quem', 'quo', 'qua', 'quorum', 'quarum', 'quibus', 'quos', 'quas',
];
const ITALIAN = [
  // articles and articulated prepositions (elided forms without the apostrophe)
  'il', 'lo', 'la', 'i', 'gli', 'le', 'l', 'un', 'uno', 'una',
  'del', 'dello', 'della', 'dei', 'degli', 'delle', 'dell', 'al', 'allo', 'alla', 'ai', 'agli', 'alle', 'all',
  'dal', 'dallo', 'dalla', 'dai', 'dagli', 'dalle', 'dall', 'nel', 'nello', 'nella', 'nei', 'negli', 'nelle', 'nell',
  'sul', 'sullo', 'sulla', 'sui', 'sugli', 'sulle', 'sull', 'col', 'coi',
  // prepositions
  'di', 'd', 'a', 'ad', 'da', 'in', 'con', 'su', 'per', 'tra', 'fra', 'verso', 'presso',
  // conjunctions
  'e', 'ed', 'o', 'od', 'ma', 'che', 'se', 'mentre', 'come', 'quando', 'perché', 'poiché', 'onde', 'né', 'pure',
  // particles
  'non', 'già',
  // personal pronouns
  'io', 'mi', 'me', 'tu', 'ti', 'te', 'egli', 'ella', 'lui', 'lei', 'noi', 'ci', 'ce', 'voi', 'vi', 've', 'essi', 'esse', 'loro', 'si', 'sé', 'ne',
  // relative and demonstrative pronouns
  'cui', 'chi', 'quale', 'quali', 'questo', 'questa', 'questi', 'queste', 'quello', 'quella', 'quelli', 'quelle', 'quel', 'quei', 'quegli', 'ciò',
];
const FRENCH = [
  // articles and contracted prepositions
  'le', 'la', 'les', 'l', 'un', 'une', 'des', 'du', 'au', 'aux',
  // prepositions
  'de', 'd', 'à', 'en', 'dans', 'par', 'pour', 'sur', 'avec', 'sans', 'sous', 'vers', 'chez', 'entre', 'parmi',
  // conjunctions
  'et', 'ou', 'mais', 'que', 'qu', 'si', 'comme', 'quand', 'lorsque', 'puisque', 'car', 'ni', 'donc', 'or',
  // particles
  'ne', 'n', 'pas',
  // personal pronouns
  'je', 'j', 'me', 'm', 'moi', 'tu', 'te', 't', 'toi', 'il', 'elle', 'nous', 'vous', 'ils', 'elles', 'se', 's', 'lui', 'leur', 'eux', 'y',
  // relative and demonstrative pronouns
  'qui', 'dont', 'lequel', 'laquelle', 'lesquels', 'lesquelles', 'ce', 'cet', 'cette', 'ces', 'celui', 'celle', 'ceux', 'celles', 'ceci', 'cela',
];
/** The function words of each language of the openings. */
export const ASS_FUNCTION_WORDS: Readonly<Record<'la' | 'it' | 'fr', ReadonlySet<string>>> = {
  la: new Set(LATIN), it: new Set(ITALIAN), fr: new Set(FRENCH),
};

/**
 * Words only an Italian or a French opening uses (no Latin word is spelled so), by which the
 * language of an opening is told; an opening with none is Latin. The lists cannot be pooled:
 * Italian *dei*, *di*, *da* and *vi* are Latin *Dei*, *di*, *da*, *vi*, and *Postquam Dei* is
 * two words of content.
 */
const ITALIAN_MARKERS = new Set(['il', 'gli', 'lo', 'della', 'delle', 'degli', 'dello', 'alla', 'alle', 'agli', 'allo', 'nella', 'nelle', 'negli', 'nello', 'sulla', 'che', 'di', 'del', 'fra', 'tra', 'mentre', 'è', 'é', 'perché', 'perchè', 'più']);
const FRENCH_MARKERS = new Set(['les', 'des', 'du', 'une', 'dans', 'nous', 'vous', 'pour', 'sur', 'avec', 'au', 'aux', 'cette', 'à']);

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
 * The noun rule (owner ruling 2026-12-23, "Continue until we have a noun"): when the second
 * word is a function word (ASS_FUNCTION_WORDS), the cut goes on word by word and stops at the
 * first word that is not one (*Opus a Praeservatione*, *Quod e re*). The code cannot tell a
 * noun from an adjective, a verb or an adverb, so where that word is not a noun (*Fra le
 * tante*) an ASS_INCIPITS row carries the incipit on to the noun. `null` when the opening has
 * fewer than two words. Ids are permanent, so nothing else is judged here.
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
  const fn = ASS_FUNCTION_WORDS[openingLanguage(words)];
  let n = 2;
  while (fn.has(words[n - 1]!.toLowerCase()) && n < words.length) n++;
  return { incipit: words.slice(0, n).join(' '), curated: false };
}
