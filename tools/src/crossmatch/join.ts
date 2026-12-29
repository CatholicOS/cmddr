/**
 * The join of vatican.va's homilies shelves with the registry's homily records (spec
 * 2026-12-27-homilies-cross-match-design.md §5.2, §5.3, §5.3a). Pure: it reads the shelf items,
 * the records, the held *Acta* lines and the gazetteer it is given, and decides, per item, a join,
 * a release of a held line, or the report category the item belongs to. It writes nothing.
 *
 * The order, per item:
 * 1. a curated row (HOMILY_SHELF_JOINS) decides first: `not-homily`, `join` (even a day off, never more: a
 *    `join` row naming a record of another pope or more than a day from the item's dates is a curation error), or
 *    `forbid`, which takes a record out of the item's candidates;
 * 1a. an item whose heading date and URL date are both present and differ (`dateConflict`; the owner's
 *    ruling R2 of 2026-12-29) is joined by nothing else: only a curated `join` row joins it. A heading date
 *    after the shelves' retrieval is an impossible one and gives way to the URL's (joinDate): no conflict;
 * 2. a record whose `source.url` or `source.shelfUrl` is the item's page (by `shelfKey`) joins `by: 'url'`; failing
 *    one, a record whose page is the same pope's file of the same name on another shelf (by `documentKey`: vatican.va
 *    files Francis's Consecrated Life homilies under messages/consecrated_life/documents/ and homilies/{year}/documents/);
 * 3. the same pope's `homily` records on the item's date are its candidates: one joins (`single`);
 *    several are decided by the shelf title's place (`place`), or the item is `ambiguous`;
 * 4. with none: a held homily-shaped line that day (the release, step 6) first; then, unreleased,
 *    a same-day `discourse-address` record or held `listed-twice` line (`filedOtherwise`, §5.3a; no
 *    other genre captures an item, the controller's ruling of 2026-12-28), a homily one day either
 *    side (`dayOff`, never joined automatically), or `unmatched`;
 * 5. several items reaching one record: the record's *Acta* place first (the owner's ruling R3 of
 *    2026-12-29): an item whose title place contradicts it cannot take the record and falls through
 *    (step 4's order); exactly one item whose title place agrees joins. Where the place cannot decide,
 *    the one item `isHomilyTitle` marks joins, the rest are `notHomily`; none or several marked, all are `ambiguous`;
 * 6. the release (§5.3): one unjoined item and one held line naming the Mass (releasableLine, the owner's
 *    ruling R1 of 2026-12-29) on the pope's day, their places not contradicting; several of either,
 *    paired by place where the place pairs them one to one;
 * 7. `placeDisagreements`: a join whose record's *Acta* place and the title's one place are unrelated.
 *
 * The harvest's final join is given `released` (the release pass's records, by the shelfKey of the item that
 * released each): such an item joins its record first, with the curated rows, `by: 'single'` (the record was made
 * for it alone: its one record). Without it, the item could meet its released record and a record of the day whose
 * place it contradicts (the step-5 fall-through that released it) and be ambiguous, the released record left unjoined.
 *
 * Records joined by a curated row, a release or by URL (steps 1-2) are taken before step 3 and are no
 * other item's candidate (the implementer's call: those joins are decisive, so a second item of
 * the day does not compete for the record).
 */
import { HOMILIES_RETRIEVED, type ShelfHomily } from './shelf.js';
import { HOMILY_SHELF_JOINS, type ShelfJoinRow } from './curation.js';
import { liesWithin, type GazetteerEntry } from '../places/gazetteer.js';
import { itineraClass } from '../acta/address.js';
import { popeForLabel } from '../acta/popes.js';
import type { ActaHoldRow } from '../acta/create.js';
import type { DocumentPlace, DocumentRecord } from '../types.js';

export type { ShelfJoinRow } from './curation.js';

/** A held line as the join takes it: its place, where Task 5 has read one for it (`applyPlaces` on a throwaway record). */
export type PlacedHold = ActaHoldRow & { place?: DocumentPlace };

export interface HomilyJoin {
  item: ShelfHomily;
  record: DocumentRecord;
  by: 'url' | 'single' | 'place' | 'curated';
  /** The shelf title's place, where it resolves to exactly one gazetteer id (shelfPlaceOf). */
  place?: { id: string; printed: string };
  /** For a join `by: 'place'`, the day's homily records the title's place chose among (for the report). */
  candidates?: DocumentRecord[];
}

/**
 * Step 5: several items reaching one record. `chosen` is the item that joins, `by` what chose it: the
 * record's place (the one item agreeing with it), or `isHomilyTitle` where the place could not decide;
 * both absent where nothing chose (the items then ambiguous). `contradicting`: the items whose title
 * place contradicts the record's, which fell through.
 */
export interface TitleGroup {
  record: DocumentRecord;
  items: ShelfHomily[];
  chosen?: ShelfHomily;
  by?: 'place' | 'title';
  contradicting: ShelfHomily[];
}

/** R2: an item whose heading and URL print two dates, with the pope's homily records on each. */
export interface DateConflict {
  item: ShelfHomily;
  headingRecords: DocumentRecord[];
  slugRecords: DocumentRecord[];
}

export interface HomilyJoinResult {
  joins: HomilyJoin[];
  /** `holds`: the held lines of the day the place could not pair (the release, step 6); absent for a record ambiguity. */
  ambiguous: { item: ShelfHomily; candidates: DocumentRecord[]; holds?: PlacedHold[] }[];
  dayOff: { item: ShelfHomily; records: DocumentRecord[] }[];
  /** §5.3a: a same-day `discourse-address` record, or a same-day held `listed-twice` line (`holds`). */
  filedOtherwise: { item: ShelfHomily; records: DocumentRecord[]; holds?: PlacedHold[] }[];
  notHomily: ShelfHomily[];
  undated: ShelfHomily[];
  unmatched: ShelfHomily[];
  releasable: { item: ShelfHomily; hold: PlacedHold }[];
  placeDisagreements: { record: DocumentRecord; shelfPlace: string }[];
  /** An item whose `shelfKey` an earlier item has (one document linked in two languages): decided as that item, never twice. */
  sameDocument: { item: ShelfHomily; as: ShelfHomily }[];
  /** Every step-5 group, decided or not: the measure of `isHomilyTitle` (for the report). */
  titleGroups: TitleGroup[];
  /** R2: an item whose heading and URL dates differ, joined only by a curated row. */
  dateConflict: DateConflict[];
}

const CONTENT_URL = /^https?:\/\/[^/]+\/content\/[^/]+\/[^/]+\/(.+)$/;

/**
 * The key of a shelf page: its URL path without `https://www.vatican.va/content/{pageSlug}/{lang}/`,
 * so the `it` and `pt` links of one document share it. A URL of another shape is its own key.
 */
export function shelfKey(url: string): string {
  return url.match(CONTENT_URL)?.[1] ?? url;
}

const DOCUMENT_FILE = /^https?:\/\/[^/]+\/content\/([^/]+)\/[^/]+\/.*\/documents\/([^/]+\.html)$/;

/**
 * The key of a page's file whatever shelf files it: `{pageSlug}/{file name}` for a vatican.va page under a
 * `documents/` folder, or null. One pope's file of one name is one document on every shelf that lists it: measured on
 * the homilies shelves' items and data/documents/ (2026-12-29), no two records share a key, and the only items whose
 * key reaches a record their shelfKey does not are the ten Consecrated Life homilies of Francis the shelf files twice.
 */
export function documentKey(url: string): string | null {
  const m = url.match(DOCUMENT_FILE);
  return m ? `${m[1]}/${m[2]}` : null;
}

/**
 * The date the join reads an item at: its `date`, except that a heading date later than the
 * shelves' retrieval (an impossible one: `16 giugno 2109` for the URL's 2019-06-16) gives way
 * to the URL's date. Nothing else is second-guessed; the report lists the heading/URL mismatches.
 */
export function joinDate(item: ShelfHomily): string | null {
  return item.headingDate !== null && item.headingDate > HOMILIES_RETRIEVED ? item.slugDate : item.date;
}

/**
 * Whether the item prints two dates (the owner's ruling R2 of 2026-12-29): a heading date and a URL
 * date, both present and different, the heading's not an impossible one (joinDate). Such an item is
 * never joined, released or paired automatically.
 */
export function hasDateConflict(item: ShelfHomily): boolean {
  return item.headingDate !== null && item.slugDate !== null && item.headingDate !== item.slugDate
    && item.headingDate <= HOMILIES_RETRIEVED;
}

/** Letters NFD does not decompose, folded as a title printed without them spells them: `Lodz` for Łódź. */
const LETTERS: Readonly<Record<string, string>> = { 'ł': 'l', 'ø': 'o', 'đ': 'd', 'ß': 'ss', 'æ': 'ae', 'œ': 'oe', 'ı': 'i' };

/** Case, accents and apostrophes folded (and the LETTERS), with each folded unit's index in the original. */
function fold(s: string): { text: string; at: number[] } {
  let text = '';
  const at: number[] = [];
  for (let i = 0; i < s.length;) {
    const ch = String.fromCodePoint(s.codePointAt(i)!);
    let f = ch.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[\u2018\u2019\u02bc`\u00b4]/gu, "'");
    f = LETTERS[f] ?? f;
    if (/^\s+$/u.test(f)) f = ' ';
    for (let k = 0; k < f.length; k += 1) at.push(i);
    text += f;
    i += ch.length;
  }
  return { text, at };
}

/**
 * Longer names of other places that contain a gazetteer name, read as no place: a gazetteer name
 * inside one is dropped as a name inside a longer matched name. Kept small; each quotes the title.
 */
const NOT_THE_PLACE: readonly { name: string; evidence: string }[] = [
  {
    name: 'Beata Vergine di Lourdes',
    evidence: "a saint's epithet after *di* (EPITHET_BEFORE takes only *d'* and *da*), the owner's ruling R5 of 2026-12-29: "
      + "Our Lady's title, not Lourdes: 'Festa della Beata Vergine di Lourdes' (1979-02-11) and 'Vigilia della Festa della Beata Vergine di Lourdes' (1979-02-10), John Paul II's homilies shelf.",
  },
  {
    name: 'San Carlo di Nancy',
    evidence: "a saint's epithet after *di* (EPITHET_BEFORE takes only *d'* and *da*), the owner's ruling R5 of 2026-12-29: "
      + "the Roman hospital's patron: 'Visita ai degenti dell'Ospedale romano San Carlo di Nancy' (1986-03-16).",
  },
  {
    name: "Sant'Antonio di Padova",
    evidence: "a saint's epithet after *di* (EPITHET_BEFORE takes only *d'* and *da*), the owner's ruling R5 of 2026-12-29: "
      + "the Roman parish's patron: 'Visita pastorale alla Parrocchia romana di Sant'Antonio di Padova a Settebagni' (1993-01-24).",
  },
  {
    name: 'San Nicola di Bari',
    evidence: "a saint's epithet after *di* (EPITHET_BEFORE takes only *d'* and *da*), the owner's ruling R5 of 2026-12-29: "
      + "the Roman parish's patron: 'Visita pastorale alla Parrocchia romana di San Nicola di Bari' (1998-06-07).",
  },
  {
    name: "Sant'Agostino di Canterbury",
    evidence: "a saint's epithet after *di* (EPITHET_BEFORE takes only *d'* and *da*), the owner's ruling R5 of 2026-12-29: "
      + "the Roman parish's patron: 'Visita pastorale alla Parrocchia romana di Nostra Signora del Suffragio e Sant’Agostino di Canterbury' (2001-04-01).",
  },
  {
    name: 'Teresa di Calcutta',
    evidence: "a saint's epithet after *di* (EPITHET_BEFORE takes only *d'* and *da*), the owner's ruling R5 of 2026-12-29: "
      + "the saint beatified and canonised in Rome: 'Beatificazione di Madre Teresa di Calcutta' (2003-10-19) and 'Santa Messa e Canonizzazione della Beata Teresa di Calcutta (4 settembre 2016)'.",
  },
  {
    name: 'Colonia «Patria Nueva»',
    evidence: "a Mexican colonia (a neighbourhood), not Cologne: 'Liturgia della Parola nella Colonia «Patria Nueva» a Tuxtla Gutiérrez "
      + "(Messico)' (1990-05-11). The narrowest form: of the 5 shelf titles printing 'Colonia', the other 4 are Cologne "
      + "('Colonia', 1980-11-15; 'visita a Colonia', 1982-11-24; 'sacerdote di Colonia Adolph Kolping', 1991-10-27; 'Viaggio Apostolico a Colonia', 2005-08-21).",
  },
  {
    name: 'Rosario per la pace',
    evidence: "the prayer, not Rosario (Argentina): 'Rosario per la pace (6 ottobre 2024)' (Francis's homilies shelf), "
      + 'at St Mary Major (the record mag:franciscus-i/homily-2024-10-06, *Acta* place st-mary-major); the owner, 2026-12-29 (R5).',
  },
  {
    name: 'Basilica di San Paolo',
    evidence: "St Paul's Outside the Walls, not São Paulo: 'Conclusione dell'ottavario di Preghiera per l'Unità dei Cristiani nella "
      + "Basilica di San Paolo' (1986-01-25) and 'Santa Messa nella Basilica di San Paolo a conclusione dell'Ottavario per l'Unità "
      + "dei Cristiani' (1988-01-25), whose records' *Acta* place is basilica Ostiensi; the owner, 2026-12-29 (R5). "
      + "The gazetteer's 'basilica di San Paolo fuori le mura' is longer and still reads.",
  },
  {
    name: "Basilica di San Pietro in Ciel d'Oro",
    evidence: "Pavia's basilica, not St Peter's: 'Celebrazione dei Vespri nella Basilica di San Pietro in Ciel d'Oro' and "
      + "'Visita Pastorale a Pavia: … (Basilica di San Pietro in Ciel d’Oro, 20 giugno 2026)' (Leo XIV's homilies shelf). "
      + "The gazetteer has no entry for it; Pavia's names are only 'Pavia'.",
  },
];

const namesCache = new WeakMap<Map<string, GazetteerEntry>, { name: string; id: string | null }[]>();
function namesOf(g: Map<string, GazetteerEntry>): { name: string; id: string | null }[] {
  let names = namesCache.get(g);
  if (names === undefined) {
    const seen = new Set<string>();
    names = [];
    for (const [id, e] of g) {
      if (e.status === 'unresolved') continue;
      for (const n of [...(e.shelfNames ?? []), e.label, ...e.forms]) {
        const name = fold(n).text.trim();
        if (name.length < 2 || seen.has(`${id}\t${name}`)) continue;
        seen.add(`${id}\t${name}`);
        names.push({ name, id });
      }
    }
    for (const m of NOT_THE_PLACE) names.push({ name: fold(m.name).text, id: null });
    namesCache.set(g, names);
  }
  return names;
}

const WORD = /[\p{L}\p{N}]/u;

/**
 * A saint's or a beatus's epithet just before a name: `Santa Teresa d'`, `Beato Giovanni d'`, `Beato
 * Crispino da ` (folded). A place name directly after one is the saint's, not the act's place (the
 * owner's ruling R5 of 2026-12-29): `Proclamazione di Santa Teresa d'Avila Dottore della Chiesa`
 * (1970-09-27, at St Peter's), `Canonizzazione del Beato Crispino da Viterbo` (1982-06-20, at St Peter's).
 *
 * Only *d'* and *da*: measured on the shelves' titles, in all 15 titles with a place name after `San … d'`
 * or `San … da` it is the saint's (Siena, Avila, Padova, Viterbo, Assisi), while after `San … di` 5 of 12 are
 * the act's own place (`Chiesa della Missione di San Fernando di Los Angeles`, `Chiesa del Santo Sepolcro di
 * Gerusalemme`, `Piazza San Francesco di Assisi`, `Cattedrale di Santa Maria Assunta e San Gottardo di Asti`,
 * `Cattedrale di San Michele e San Floriano di Varsavia-Praga`). The *di* epithets are NOT_THE_PLACE rows.
 */
const EPITHET_BEFORE = /(?:^|[^\p{L}])(?:(?:san|santa|santo|santi|beato|beata|beati)\s+|sant')\p{L}+\s+(?:d'\s*|da\s+)$/u;
interface TitleMatch { id: string; printed: string }

/** Every gazetteer name the title prints as whole words, longest first, a name inside a longer matched name dropped. */
function titleMatches(title: string, g: Map<string, GazetteerEntry>): TitleMatch[] {
  const { text, at } = fold(title);
  const found: { id: string | null; start: number; end: number }[] = [];
  for (const { name, id } of namesOf(g)) {
    for (let i = text.indexOf(name); i >= 0; i = text.indexOf(name, i + 1)) {
      const end = i + name.length;
      if ((i === 0 || !WORD.test(text[i - 1]!)) && (end === text.length || !WORD.test(text[end]!))) {
        found.push({ id: id !== null && EPITHET_BEFORE.test(text.slice(0, i)) ? null : id, start: i, end });
      }
    }
  }
  found.sort((a, b) => (b.end - b.start) - (a.end - a.start) || a.start - b.start);
  const taken: typeof found = [];
  for (const f of found) {
    if (taken.some((t) => t.end - t.start > f.end - f.start && t.start <= f.start && f.end <= t.end)) continue;
    taken.push(f);
  }
  return taken.filter((t): t is { id: string; start: number; end: number } => t.id !== null).map((t) => ({
    id: t.id, printed: title.slice(at[t.start], t.end < at.length ? at[t.end] : title.length),
  }));
}

/**
 * The gazetteer ids whose `shelfNames`, `label` or `forms` the title prints as whole words (case
 * and accents folded), longest first, a name inside a longer matched name dropped; a name of
 * NOT_THE_PLACE, or a name directly after a saint's epithet (EPITHET_BEFORE), reads as no place.
 */
export function shelfTitlePlaces(title: string, g: Map<string, GazetteerEntry>): string[] {
  return [...new Set(titleMatches(title, g).map((m) => m.id))];
}

const related = (g: Map<string, GazetteerEntry>, a: string, b: string): boolean =>
  a === b || liesWithin(g, a, b) || liesWithin(g, b, a);

/**
 * The title's places with any place another of them lies within dropped (the implementer's call,
 * as resolveReading collapses a place and the place it lies in): `Viaggio Apostolico in Polonia:
 * Santa Messa a Cracovia` is Kraków, not Kraków and Poland, so a country never matches every
 * candidate of a journey day.
 */
function specificPlaces(title: string, g: Map<string, GazetteerEntry>): TitleMatch[] {
  const ms = titleMatches(title, g);
  const ids = new Set(ms.map((m) => m.id));
  const kept = ms.filter((m) => ![...ids].some((y) => y !== m.id && liesWithin(g, y, m.id)));
  const seen = new Set<string>();
  return kept.filter((m) => !seen.has(m.id) && (seen.add(m.id), true));
}

/** The title's one place, where it resolves to exactly one id. */
function shelfPlaceOf(title: string, g: Map<string, GazetteerEntry>): { id: string; printed: string } | undefined {
  const ps = specificPlaces(title, g);
  return ps.length === 1 ? { id: ps[0]!.id, printed: ps[0]!.printed } : undefined;
}

const HOMILY_TITLE = /omeli|\bmessa\b|celebrazione eucaristica|divina liturgia|\beucaristia\b|\bvespri\b/u;

/** Whether a shelf title names the Mass or a homily: used only to choose among several items for one record. */
export function isHomilyTitle(title: string): boolean {
  return HOMILY_TITLE.test(fold(title).text);
}

/**
 * The Mass named by *Sacrum* (*Sacro*), capitalised as the index prints it, in a construction naming the rite: a
 * verb of celebrating within a few words, `cum Sacrum Beatissimus Pater perageret` (AAS 59 (1967) 593, Fátima),
 * `ad omnes qui Sacro a Summo Pontifice peracto intererant` (AAS 63 (1971) 78, Hong Kong), `Sacrum faciens`; or
 * the Mass named outright (`Missa`, `Eucharistica celebratio`, `Sacrificium Eucharisticum`). The journeys' class
 * rule reads it as no act word (ITINERA_WORDS: it names the setting); the release reads it as naming the rite.
 * Not a capitalised adjective, `Sacrum Cor`, `Sacro Cordi`, `Sacro Collegio`, `Sacro Militari Ordini`, nor a venue
 * with no verb, `In Sacro Specu Sublacensi` (the review of PR #91). The report's test pins the lines it releases.
 */
const SACRUM_WORD = String.raw`\bSacr(?:um|o)\b(?!\s+(?:Cor\b|Cordi|Collegi|Militar))`;
const CELEBRATING = String.raw`(?:perag|perac|celebr|litan|litav|litat|operan|operat|faciens|facient|facere|faceret|fecit)\p{L}*`;
const SACRUM = new RegExp([
  String.raw`${SACRUM_WORD}(?:\s+[\p{L}.,]+){0,4}?\s+${CELEBRATING}`,
  String.raw`\b${CELEBRATING}(?:\s+[\p{L}.,]+){0,3}?\s+${SACRUM_WORD}`,
  String.raw`\bMiss(?:a|ae|am)\b`,
  String.raw`\bEucharistic\p{L}*\s+(?:[Cc]elebratio|[Ss]acrifici)|\b(?:[Cc]elebratio|[Ss]acrifici)\p{L}*\s+Eucharistic`,
].join('|'), 'u');
/** A line opening on its addressee in the dative, before `habita`: `Infirmis habita …, Beatissimo Patre Sacrum ibidem peragente` (AAS 60 (1968) 635, an address to the sick; the owner, 2026-12-26). */
const ADDRESSEE_FIRST = /^\p{L}+(?:is|ibus)\s+habit/u;

/**
 * The held lines that may be released as a homily (§5.3; the owner's ruling R1 of 2026-12-29: "release
 * only a line that names the Mass"): an *Itinera* line naming the rite (`rite-only`), or one naming no act
 * whose words name the Mass by *Sacrum* and no addressee (SACRUM, ADDRESSEE_FIRST). A line naming a crowd
 * (`crowd`) or no act at all (`no-act`: an airport arrival or departure) is never released.
 */
export function releasableLine(h: ActaHoldRow): boolean {
  if (h.reason !== 'itinera-rule') return false;
  const c = itineraClass(h.entry);
  if (!('unread' in c)) return false;
  if (c.unread === 'rite-only') return true;
  const t = [h.entry.incipit, h.entry.description].filter((x): x is string => x !== null && x !== '').join(' ').replace(/\s+/g, ' ').trim();
  return c.unread === 'no-act' && SACRUM.test(t) && !ADDRESSEE_FIRST.test(t);
}

function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

export function joinHomilies(
  items: readonly ShelfHomily[],
  docs: readonly DocumentRecord[],
  held: readonly PlacedHold[],
  g: Map<string, GazetteerEntry>,
  rows: Readonly<Record<string, ShelfJoinRow>> = HOMILY_SHELF_JOINS,
  released: ReadonlyMap<string, string> = new Map(),
): HomilyJoinResult {
  const r: HomilyJoinResult = {
    joins: [], ambiguous: [], dayOff: [], filedOtherwise: [], notHomily: [], undated: [], unmatched: [],
    releasable: [], placeDisagreements: [], sameDocument: [], titleGroups: [], dateConflict: [],
  };
  const byId = new Map(docs.map((d) => [d.id, d]));
  const byKey = new Map<string, DocumentRecord[]>();
  const byFile = new Map<string, DocumentRecord[]>();
  const byDay = new Map<string, DocumentRecord[]>();
  const push = <T>(m: Map<string, T[]>, k: string, v: T) => { const a = m.get(k); if (a) a.push(v); else m.set(k, [v]); };
  for (const d of docs) {
    for (const u of new Set([d.source?.url, d.source?.shelfUrl])) if (u && CONTENT_URL.test(u)) push(byKey, shelfKey(u), d);
    for (const k of new Set([d.source?.url, d.source?.shelfUrl].map((u) => (u ? documentKey(u) : null)))) if (k !== null) push(byFile, k, d);
    push(byDay, `${d.issuerId}|${d.date}`, d);
  }
  const join = (item: ShelfHomily, record: DocumentRecord, by: HomilyJoin['by'], candidates?: DocumentRecord[]) => {
    const place = shelfPlaceOf(item.title, g);
    r.joins.push({ item, record, by, ...(place ? { place } : {}), ...(by === 'place' && candidates ? { candidates } : {}) });
  };

  // One document listed in two languages is one item.
  const reps: ShelfHomily[] = [];
  const firstOf = new Map<string, ShelfHomily>();
  for (const item of items) {
    const k = shelfKey(item.url);
    const first = firstOf.get(k);
    if (first) r.sameDocument.push({ item, as: first });
    else { firstOf.set(k, item); reps.push(item); }
  }

  // Steps 1-2: the curated rows, then the URL, decisive. A record joins once: two curated rows on
  // one record, or a curated row on a record that is not a homily, is a curation error; an item whose
  // URL record is already taken (by a curated row, or another item's URL) is ambiguous.
  const claimed = new Set<string>();
  const rest: { item: ShelfHomily; date: string; forbidden: ReadonlySet<string> }[] = [];
  const afterRows: ShelfHomily[] = [];
  for (const item of reps) {
    const key = shelfKey(item.url);
    const row = rows[key];
    if (row?.action === 'not-homily') { r.notHomily.push(item); continue; }
    if (row?.action === 'join') {
      const record = byId.get(row.recordId);
      if (!record) throw new Error(`HOMILY_SHELF_JOINS '${key}' names no record: ${row.recordId}`);
      if (record.genre !== 'homily') throw new Error(`HOMILY_SHELF_JOINS '${key}' joins ${row.recordId}, a ${record.genre ?? 'genre-less'} record: joins are to homily records only`);
      if (claimed.has(record.id)) throw new Error(`HOMILY_SHELF_JOINS '${key}' joins ${row.recordId}, which another row already joins`);
      if (record.issuerId !== item.issuerId) throw new Error(`HOMILY_SHELF_JOINS '${key}' joins ${row.recordId}, a record of another pope (${record.issuerId}, the item's ${item.issuerId})`);
      const dates = [joinDate(item), item.headingDate, item.slugDate].filter((x): x is string => x !== null);
      if (!dates.some((x) => [-1, 0, 1].some((k) => addDays(x, k) === record.date))) {
        throw new Error(`HOMILY_SHELF_JOINS '${key}' joins ${row.recordId} of ${record.date}, not within one day of the item's ${dates.join(' or ') || 'no date'}`);
      }
      join(item, record, 'curated');
      claimed.add(record.id);
      continue;
    }
    const releasedId = released.get(key);
    if (releasedId !== undefined) {
      const record = byId.get(releasedId);
      if (!record) throw new Error(`joinHomilies: the release of '${key}' names no record: ${releasedId}`);
      if (claimed.has(record.id)) throw new Error(`joinHomilies: the release of '${key}' names ${releasedId}, which a curated row or another release already joins`);
      join(item, record, 'single');
      claimed.add(record.id);
      continue;
    }
    afterRows.push(item);
  }
  const homiliesOn = (issuerId: string, date: string | null) =>
    date === null ? [] : (byDay.get(`${issuerId}|${date}`) ?? []).filter((d) => d.genre === 'homily');
  for (const item of afterRows) {
    // R2: two dates, no automatic join; only a curated `join` row (above) joins it.
    if (hasDateConflict(item)) {
      r.dateConflict.push({ item, headingRecords: homiliesOn(item.issuerId, item.headingDate), slugRecords: homiliesOn(item.issuerId, item.slugDate) });
      continue;
    }
    const key = shelfKey(item.url);
    const row = rows[key];
    const forbidden = new Set(row?.action === 'forbid' ? [row.recordId] : []);
    const fileKey = documentKey(item.url);
    let byUrl = (byKey.get(key) ?? []).filter((d) => !forbidden.has(d.id));
    if (byUrl.length === 0 && fileKey !== null) byUrl = (byFile.get(fileKey) ?? []).filter((d) => !forbidden.has(d.id));
    if (byUrl.length === 1 && !claimed.has(byUrl[0]!.id)) { join(item, byUrl[0]!, 'url'); claimed.add(byUrl[0]!.id); continue; }
    if (byUrl.length > 0) { r.ambiguous.push({ item, candidates: byUrl }); continue; }
    const date = joinDate(item);
    if (date === null) { r.undated.push(item); continue; }
    rest.push({ item, date, forbidden });
  }

  // Step 3: the candidates of the day.
  const open = (item: ShelfHomily, date: string, forbidden: ReadonlySet<string>) =>
    (byDay.get(`${item.issuerId}|${date}`) ?? []).filter((d) => !forbidden.has(d.id) && !claimed.has(d.id));
  type Pending = (typeof rest)[number];
  const tentative = new Map<string, { p: Pending; item: ShelfHomily; by: 'single' | 'place'; candidates: DocumentRecord[] }[]>();
  const noCandidate = new Map<string, Pending[]>();
  for (const p of rest) {
    const { item, date, forbidden } = p;
    const homilies = open(item, date, forbidden).filter((d) => d.genre === 'homily');
    if (homilies.length === 1) { push(tentative, homilies[0]!.id, { p, item, by: 'single', candidates: homilies }); continue; }
    if (homilies.length > 1) {
      const ids = specificPlaces(item.title, g).map((m) => m.id);
      const agree = homilies.filter((d) => d.place !== undefined && ids.some((p) => related(g, p, d.place!.id)));
      if (agree.length === 1) push(tentative, agree[0]!.id, { p, item, by: 'place', candidates: homilies });
      else r.ambiguous.push({ item, candidates: homilies });
      continue;
    }
    push(noCandidate, `${item.issuerId}|${date}`, p);
  }

  // Step 5: several items reaching one record. The record's place first (R3): an item whose title
  // place contradicts it falls through with the items that have no candidate (steps 4 and 6, below);
  // exactly one item agreeing joins (the others not contradicting are notHomily). Several agreeing,
  // isHomilyTitle chooses among them. None agreeing, isHomilyTitle reads the whole group, as before the
  // ruling, so that taking out a contradicting item never turns an undecided group into a join: the one
  // item it marks joins only if it does not contradict. The rest not contradicting are notHomily where
  // one joins, ambiguous where none does.
  for (const [id, group] of tentative) {
    const record = byId.get(id)!;
    if (group.length === 1) { join(group[0]!.item, record, group[0]!.by, group[0]!.candidates); continue; }
    const own = record.place;
    const idsOf = (t: (typeof group)[number]) => specificPlaces(t.item.title, g).map((m) => m.id);
    const agrees = own === undefined ? [] : group.filter((t) => idsOf(t).some((x) => related(g, x, own.id)));
    const contradicts = own === undefined ? [] : group.filter((t) => !agrees.includes(t) && idsOf(t).length > 0);
    for (const t of contradicts) push(noCandidate, `${t.item.issuerId}|${t.p.date}`, t.p);
    const base = { record, items: group.map((t) => t.item), contradicting: contradicts.map((t) => t.item) };
    if (agrees.length === 1) {
      const t = agrees[0]!;
      r.titleGroups.push({ ...base, chosen: t.item, by: 'place' });
      join(t.item, record, t.by, t.candidates);
      for (const x of group) if (x !== t && !contradicts.includes(x)) r.notHomily.push(x.item);
      continue;
    }
    const pool = agrees.length > 0 ? agrees : group;
    const marked = pool.filter((t) => isHomilyTitle(t.item.title));
    const ok = marked.length === 1 && !contradicts.includes(marked[0]!);
    r.titleGroups.push({ ...base, ...(ok ? { chosen: marked[0]!.item, by: 'title' as const } : {}) });
    if (ok) {
      join(marked[0]!.item, record, marked[0]!.by, marked[0]!.candidates);
      for (const t of group) if (t !== marked[0] && !contradicts.includes(t)) r.notHomily.push(t.item);
    } else for (const t of group) if (!contradicts.includes(t)) r.ambiguous.push({ item: t.item, candidates: t.candidates });
  }

  // Steps 4 and 6: an item with no candidate is first offered to the held homily-shaped lines of
  // its day (the release, §5.3); what is not released falls through to filedOtherwise, dayOff, unmatched.
  const holdsByDay = new Map<string, PlacedHold[]>();
  const listedTwiceByDay = new Map<string, PlacedHold[]>();
  for (const h of held) {
    const issuer = popeForLabel(h.entry.pope)?.issuerId;
    if (issuer === undefined) continue;
    if (releasableLine(h)) push(holdsByDay, `${issuer}|${h.entry.date}`, h);
    if (h.reason === 'listed-twice') push(listedTwiceByDay, `${issuer}|${h.entry.date}`, h);
  }
  /**
   * After the release: an address of the day, or a listed-twice line, files it otherwise (§5.3a: only
   * those, the controller's ruling; a letter or bull of a canonisation day does not); then a homily
   * one day either side; then unmatched.
   */
  const fallThrough = ({ item, date, forbidden }: Pending) => {
    const addresses = open(item, date, forbidden).filter((d) => d.genre === 'discourse-address');
    const twice = listedTwiceByDay.get(`${item.issuerId}|${date}`) ?? [];
    if (addresses.length > 0 || twice.length > 0) {
      r.filedOtherwise.push({ item, records: addresses, ...(twice.length > 0 ? { holds: twice } : {}) });
      return;
    }
    const near = [-1, 1].flatMap((n) => open(item, addDays(date, n), forbidden)).filter((d) => d.genre === 'homily');
    if (near.length > 0) r.dayOff.push({ item, records: near });
    else r.unmatched.push(item);
  };
  // The items of each day already left ambiguous (steps 1-5) are unjoined too (§5.3: exactly one unjoined item of
  // the pope that day): they are rivals for the day's line, which only the place can then pair (the review of PR #91).
  const rivalsByDay = new Map<string, ShelfHomily[]>();
  for (const { item } of r.ambiguous) { const d = joinDate(item); if (d !== null) push(rivalsByDay, `${item.issuerId}|${d}`, item); }
  for (const [day, pending] of noCandidate) {
    const holds = holdsByDay.get(day) ?? [];
    if (holds.length === 0) { pending.forEach(fallThrough); continue; }
    const rivals = rivalsByDay.get(day) ?? [];
    const placesOf = new Map([...pending.map((p) => p.item), ...rivals].map((i) => [i, specificPlaces(i.title, g).map((m) => m.id)]));
    if (pending.length === 1 && holds.length === 1 && rivals.length === 0) {
      const [p, h] = [pending[0]!, holds[0]!];
      const ids = placesOf.get(p.item)!;
      // A missing place on either side does not stop it; a contradiction does.
      if (ids.length === 0 || h.place === undefined || ids.some((x) => related(g, x, h.place!.id))) r.releasable.push({ item: p.item, hold: h });
      else fallThrough(p);
      continue;
    }
    const agrees = (i: ShelfHomily, h: PlacedHold) => h.place !== undefined && placesOf.get(i)!.some((x) => related(g, x, h.place!.id));
    const paired = new Set<PlacedHold>();
    const released = new Set<ShelfHomily>();
    for (const { item } of pending) {
      const hs = holds.filter((h) => agrees(item, h));
      if (hs.length === 1 && [...pending.map((q) => q.item), ...rivals].filter((i) => agrees(i, hs[0]!)).length === 1) {
        r.releasable.push({ item, hold: hs[0]! });
        paired.add(hs[0]!);
        released.add(item);
      }
    }
    const left = holds.filter((h) => !paired.has(h));
    // An item left over once every line is paired has no line to be ambiguous between: it falls through.
    for (const p of pending) {
      if (released.has(p.item)) continue;
      if (left.length > 0) r.ambiguous.push({ item: p.item, candidates: [], holds: left });
      else fallThrough(p);
    }
  }

  // Every list in the shelves' own order.
  const order = new Map(items.map((i, n) => [i, n]));
  const byItem = <T>(get: (x: T) => ShelfHomily) => (a: T, b: T) => order.get(get(a))! - order.get(get(b))!;
  r.joins.sort(byItem((x) => x.item));
  r.ambiguous.sort(byItem((x) => x.item));
  r.dayOff.sort(byItem((x) => x.item));
  r.filedOtherwise.sort(byItem((x) => x.item));
  r.notHomily.sort(byItem((x) => x));
  r.undated.sort(byItem((x) => x));
  r.unmatched.sort(byItem((x) => x));
  r.releasable.sort(byItem((x) => x.item));
  r.titleGroups.sort(byItem((x) => x.items[0]!));
  r.dateConflict.sort(byItem((x) => x.item));

  // Step 7: an Acta place the shelf title's one place does not agree with.
  for (const j of r.joins) {
    const own = j.record.place;
    if (own === undefined || (own.source !== 'aas-index' && own.source !== 'acta-text') || j.place === undefined) continue;
    if (!related(g, own.id, j.place.id)) r.placeDisagreements.push({ record: j.record, shelfPlace: j.place.id });
  }
  return r;
}
