/**
 * The join of vatican.va's homilies shelves with the registry's homily records (spec
 * 2026-12-27-homilies-cross-match-design.md §5.2, §5.3, §5.3a). Pure: it reads the shelf items,
 * the records, the held *Acta* lines and the gazetteer it is given, and decides, per item, a join,
 * a release of a held line, or the report category the item belongs to. It writes nothing.
 *
 * The order, per item:
 * 1. a curated row (HOMILY_SHELF_JOINS) decides first: `not-homily`, `join` (even a day off), or
 *    `forbid`, which takes a record out of the item's candidates;
 * 2. a record whose `source.url` or `source.shelfUrl` is the item's page (by `shelfKey`) joins `by: 'url'`;
 * 3. the same pope's `homily` records on the item's date are its candidates: one joins (`single`);
 *    several are decided by the shelf title's place (`place`), or the item is `ambiguous`;
 * 4. with none: a held homily-shaped line that day (the release, step 6) first; then, unreleased,
 *    a same-day `discourse-address` record or held `listed-twice` line (`filedOtherwise`, §5.3a; no
 *    other genre captures an item, the controller's ruling of 2026-12-28), a homily one day either
 *    side (`dayOff`, never joined automatically), or `unmatched`;
 * 5. several items reaching one record: the one `isHomilyTitle` marks joins, the rest are `notHomily`;
 *    none or several marked, all are `ambiguous`;
 * 6. the release (§5.3): one unjoined item and one held homily-shaped line on the pope's day, their
 *    places not contradicting; several of either, paired by place where the place pairs them one to one;
 * 7. `placeDisagreements`: a join whose record's *Acta* place and the title's one place are unrelated.
 *
 * Records joined by a curated row or by URL (steps 1-2) are taken before step 3 and are no
 * other item's candidate (the implementer's call: those joins are decisive, so a second item of
 * the day does not compete for the record).
 */
import { HOMILIES_RETRIEVED, type ShelfHomily } from './shelf.js';
import { HOMILY_SHELF_JOINS, type ShelfJoinRow } from './curation.js';
import { liesWithin, type GazetteerEntry } from '../places/gazetteer.js';
import { itineraClass, type ItineraUnread } from '../acta/address.js';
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

/** Step 5: several items reaching one record; `chosen` is the one item `isHomilyTitle` marks, absent where none or several are (all then ambiguous). */
export interface TitleGroup {
  record: DocumentRecord;
  items: ShelfHomily[];
  chosen?: ShelfHomily;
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
}

const CONTENT_URL = /^https?:\/\/[^/]+\/content\/[^/]+\/[^/]+\/(.+)$/;

/**
 * The key of a shelf page: its URL path without `https://www.vatican.va/content/{pageSlug}/{lang}/`,
 * so the `it` and `pt` links of one document share it. A URL of another shape is its own key.
 */
export function shelfKey(url: string): string {
  return url.match(CONTENT_URL)?.[1] ?? url;
}

/**
 * The date the join reads an item at: its `date`, except that a heading date later than the
 * shelves' retrieval (an impossible one: `16 giugno 2109` for the URL's 2019-06-16) gives way
 * to the URL's date. Nothing else is second-guessed; the report lists the heading/URL mismatches.
 */
export function joinDate(item: ShelfHomily): string | null {
  return item.headingDate !== null && item.headingDate > HOMILIES_RETRIEVED ? item.slugDate : item.date;
}

/** Case, accents and apostrophes folded, with each folded unit's index in the original. */
function fold(s: string): { text: string; at: number[] } {
  let text = '';
  const at: number[] = [];
  for (let i = 0; i < s.length;) {
    const ch = String.fromCodePoint(s.codePointAt(i)!);
    let f = ch.normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().replace(/[\u2018\u2019\u02bc`\u00b4]/gu, "'");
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
interface TitleMatch { id: string; printed: string }

/** Every gazetteer name the title prints as whole words, longest first, a name inside a longer matched name dropped. */
function titleMatches(title: string, g: Map<string, GazetteerEntry>): TitleMatch[] {
  const { text, at } = fold(title);
  const found: { id: string | null; start: number; end: number }[] = [];
  for (const { name, id } of namesOf(g)) {
    for (let i = text.indexOf(name); i >= 0; i = text.indexOf(name, i + 1)) {
      const end = i + name.length;
      if ((i === 0 || !WORD.test(text[i - 1]!)) && (end === text.length || !WORD.test(text[end]!))) found.push({ id, start: i, end });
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
 * and accents folded), longest first, a name inside a longer matched name dropped.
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

/** The held lines that may be released as a homily (§5.3): an *Itinera* line naming only the rite, a crowd, or no act. */
const HOMILY_SHAPED: ReadonlySet<ItineraUnread> = new Set(['rite-only', 'crowd', 'no-act']);
function homilyShaped(h: ActaHoldRow): boolean {
  if (h.reason !== 'itinera-rule') return false;
  const c = itineraClass(h.entry);
  return 'unread' in c && HOMILY_SHAPED.has(c.unread);
}

function addDays(iso: string, n: number): string {
  const d = new Date(`${iso}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + n);
  return d.toISOString().slice(0, 10);
}

const shelfUrlOf = (d: DocumentRecord): string | undefined => (d.source as { shelfUrl?: string } | undefined)?.shelfUrl;

export function joinHomilies(
  items: readonly ShelfHomily[],
  docs: readonly DocumentRecord[],
  held: readonly PlacedHold[],
  g: Map<string, GazetteerEntry>,
  rows: Readonly<Record<string, ShelfJoinRow>> = HOMILY_SHELF_JOINS,
): HomilyJoinResult {
  const r: HomilyJoinResult = {
    joins: [], ambiguous: [], dayOff: [], filedOtherwise: [], notHomily: [], undated: [], unmatched: [],
    releasable: [], placeDisagreements: [], sameDocument: [], titleGroups: [],
  };
  const byId = new Map(docs.map((d) => [d.id, d]));
  const byKey = new Map<string, DocumentRecord[]>();
  const byDay = new Map<string, DocumentRecord[]>();
  const push = <T>(m: Map<string, T[]>, k: string, v: T) => { const a = m.get(k); if (a) a.push(v); else m.set(k, [v]); };
  for (const d of docs) {
    for (const u of new Set([d.source?.url, shelfUrlOf(d)])) if (u && CONTENT_URL.test(u)) push(byKey, shelfKey(u), d);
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
      join(item, record, 'curated');
      claimed.add(record.id);
      continue;
    }
    afterRows.push(item);
  }
  for (const item of afterRows) {
    const key = shelfKey(item.url);
    const row = rows[key];
    const forbidden = new Set(row?.action === 'forbid' ? [row.recordId] : []);
    const byUrl = (byKey.get(key) ?? []).filter((d) => !forbidden.has(d.id));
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
  const tentative = new Map<string, { item: ShelfHomily; by: 'single' | 'place'; candidates: DocumentRecord[] }[]>();
  const noCandidate = new Map<string, Pending[]>();
  for (const p of rest) {
    const { item, date, forbidden } = p;
    const homilies = open(item, date, forbidden).filter((d) => d.genre === 'homily');
    if (homilies.length === 1) { push(tentative, homilies[0]!.id, { item, by: 'single', candidates: homilies }); continue; }
    if (homilies.length > 1) {
      const ids = specificPlaces(item.title, g).map((m) => m.id);
      const agree = homilies.filter((d) => d.place !== undefined && ids.some((p) => related(g, p, d.place!.id)));
      if (agree.length === 1) push(tentative, agree[0]!.id, { item, by: 'place', candidates: homilies });
      else r.ambiguous.push({ item, candidates: homilies });
      continue;
    }
    push(noCandidate, `${item.issuerId}|${date}`, p);
  }

  // Step 5: several items reaching one record.
  for (const [id, group] of tentative) {
    const record = byId.get(id)!;
    if (group.length === 1) { join(group[0]!.item, record, group[0]!.by, group[0]!.candidates); continue; }
    const marked = group.filter((t) => isHomilyTitle(t.item.title));
    r.titleGroups.push({ record, items: group.map((t) => t.item), ...(marked.length === 1 ? { chosen: marked[0]!.item } : {}) });
    if (marked.length === 1) {
      join(marked[0]!.item, record, marked[0]!.by, marked[0]!.candidates);
      for (const t of group) if (t !== marked[0]) r.notHomily.push(t.item);
    } else for (const t of group) r.ambiguous.push({ item: t.item, candidates: t.candidates });
  }

  // Steps 4 and 6: an item with no candidate is first offered to the held homily-shaped lines of
  // its day (the release, §5.3); what is not released falls through to filedOtherwise, dayOff, unmatched.
  const holdsByDay = new Map<string, PlacedHold[]>();
  const listedTwiceByDay = new Map<string, PlacedHold[]>();
  for (const h of held) {
    const issuer = popeForLabel(h.entry.pope)?.issuerId;
    if (issuer === undefined) continue;
    if (homilyShaped(h)) push(holdsByDay, `${issuer}|${h.entry.date}`, h);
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
  for (const [day, pending] of noCandidate) {
    const holds = holdsByDay.get(day) ?? [];
    if (holds.length === 0) { pending.forEach(fallThrough); continue; }
    const placesOf = new Map(pending.map((p) => [p.item, specificPlaces(p.item.title, g).map((m) => m.id)]));
    if (pending.length === 1 && holds.length === 1) {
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
      if (hs.length === 1 && pending.filter((q) => agrees(q.item, hs[0]!)).length === 1) {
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

  // Step 7: an Acta place the shelf title's one place does not agree with.
  for (const j of r.joins) {
    const own = j.record.place;
    if (own === undefined || (own.source !== 'aas-index' && own.source !== 'acta-text') || j.place === undefined) continue;
    if (!related(g, own.id, j.place.id)) r.placeDisagreements.push({ record: j.record, shelfPlace: j.place.id });
  }
  return r;
}
