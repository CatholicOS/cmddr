import type { DocumentRecord } from '../types.js';
import type { GazetteerEntry } from '../places/gazetteer.js';

/** Escape a Markdown table cell's own column separator; the source is scraped text. */
export const cell = (s: string): string => s.replace(/\|/g, '\\|');

/** Codepoint order, not locale collation -- see ordinals.ts for why: this sort feeds
 *  checked-in rendered files (registry/documents/**), so it must produce the same byte
 *  output on every machine and CI runner regardless of ICU data or LANG. Both `date`
 *  (ISO, all-ASCII) and `id` are plain ASCII, so `<`/`>` is equivalent to a correct
 *  string sort here and carries no locale dependency at all. */
const cmp = (a: string, b: string): number => (a < b ? -1 : a > b ? 1 : 0);

/** Chronological, with the id as a stable tie-break. Shared by both views. */
export const byDateThenId = (a: DocumentRecord, b: DocumentRecord): number =>
  a.date === b.date ? cmp(a.id, b.id) : cmp(a.date, b.date);

/** The labels of a list, English-joined: `A`, `A and B`, `A, B and C`. */
const joinAnd = (xs: readonly string[]): string => (xs.length <= 1 ? xs.join('') : `${xs.slice(0, -1).join(', ')} and ${xs[xs.length - 1]}`);

/** The title cell: a common declaration's co-signatories follow its title, `(with Bartholomew I)` (invariant 28). */
export const titleCell = (d: DocumentRecord): string =>
  cell(d.coSignatories !== undefined && d.coSignatories.length > 0
    ? `${d.title} (with ${joinAnd(d.coSignatories.map((c) => c.label))})`
    : d.title);

/** A provisional id is daggered so the distinction is visible without consulting idStatus. */
export const idCell = (d: DocumentRecord): string =>
  d.idStatus === 'provisional' ? `\`${d.id}\` †` : `\`${d.id}\``;

/** A record marked `with-angelus` (an address or a homily given with the Angelus or the Regina Caeli). */
const withAngelus = (d: DocumentRecord): boolean => Array.isArray(d.characteristics) && d.characteristics.includes('with-angelus');

export const genreCell = (d: DocumentRecord): string =>
  d.genre === null ? `— (${cell(d.sourceGenreLabel ?? 'unmapped')})` : `${d.genre}${withAngelus(d) ? ' (with the Angelus)' : ''}`;

/** The conventional short citation, `AAS 115 (2023) 1041`; empty when no reference is recorded. */
export const actaCell = (d: DocumentRecord): string =>
  d.acta ? `${d.acta.series} ${d.acta.volume}${d.acta.part ? `/${d.acta.part}` : ''} (${d.acta.year}) ${d.acta.page}` : '';

export const FOOTNOTE =
  '† A provisional identifier: the source prints no incipit for this document, '
  + 'so the id is genre-and-date based and may be re-minted if a conventional name '
  + 'is established. See the design spec §3.5.';

/** The gazetteer as the render reads it: entries by place id (data/gazetteer.json, loadGazetteer). */
export type Places = ReadonlyMap<string, GazetteerEntry>;

/** Whether any of `docs` carries a place: a view shows its Place column only then. */
export const hasPlaces = (docs: readonly DocumentRecord[]): boolean => docs.some((d) => d.place !== undefined);

const MONTH_NAMES = ['January', 'February', 'March', 'April', 'May', 'June', 'July', 'August', 'September',
  'October', 'November', 'December'];
/** `1979-01-28` as `28 January 1979`; any other shape as it stands. */
export const longDate = (iso: string): string => {
  const m = /^(\d{4})-(\d{2})-(\d{2})$/u.exec(iso);
  return m ? `${Number(m[3])} ${MONTH_NAMES[Number(m[2]) - 1]} ${m[1]}` : iso;
};
/** The act's noun in its citation: a homily is a Homily, a discourse-address an Address, an angelus an Angelus. */
const CITED_AS: Readonly<Record<string, string>> = { homily: 'Homily', 'discourse-address': 'Address', angelus: 'Angelus', 'common-declaration': 'Common declaration' };

/**
 * The citation of a placed act (places and journeys spec §5.4), with the gazetteer label: *Homily at Puebla,
 * 28 January 1979*; *near* in place of *at* for a place the line reads after *apud* (*Address near Geneva*);
 * *in* for a place at a country's or a region's level (`level`: *Address in Malta*).
 * `label` renders the place (a link in a table cell); plain text by default. `null` for a record with no place.
 */
export const placeCitation = (d: DocumentRecord, g: Places, label: (id: string, text: string) => string = (_id, t) => t): string | null => {
  const p = d.place;
  if (p === undefined) return null;
  const e = g.get(p.id);
  const prep = p.near ? 'near' : e?.level !== undefined ? 'in' : 'at';
  return `${CITED_AS[d.genre ?? ''] ?? 'Act'}${withAngelus(d) ? ' with the Angelus' : ''} ${prep} ${label(p.id, e?.label ?? p.id)}, ${longDate(d.date)}`;
};

/**
 * The Place cell (places and journeys spec §5.4): the act's citation in italics, *Homily at Puebla, 28 January
 * 1979*, its place linked to the place's page by `href`; the venue after it, as printed; and ‡ where the place
 * is carried from a line before (PLACE_FOOTNOTE). Empty for a record with no place.
 */
export const placeCell = (d: DocumentRecord, g: Places, href: (id: string) => string): string => {
  const p = d.place;
  if (p === undefined) return '';
  const cited = placeCitation(d, g, (id, text) => `[${cell(text)}](${href(id)})`)!;
  return `*${cited}*${p.venue ? `, ${cell(p.venue)}` : ''}${p.carried ? ' ‡' : ''}`;
};

/** The link to a place's page from a page of registry/documents/ (by-issuer, by-genre, by-keyword). */
export const placeHrefFromDocuments = (id: string): string => `../../places/by-place/${id}.md`;

export const PLACE_FOOTNOTE =
  '‡ A carried place: the record\'s own line in the AAS index prints no place, and the place is carried from '
  + 'a line before it (the lead of its group of acts, *Mexicopoli habitae allocutiones*, or the line a curated '
  + 'row names). See the places and journeys spec §7a.';

/** The footnotes of a view: the provisional dagger always, the carried mark where a row carries one. */
export const footnotes = (docs: readonly DocumentRecord[]): string =>
  docs.some((d) => d.place?.carried) ? `${FOOTNOTE}\n\n${PLACE_FOOTNOTE}` : FOOTNOTE;
