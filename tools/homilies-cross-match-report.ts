/**
 * The homilies cross-match, measured and applied (spec 2026-12-27-homilies-cross-match-design.md
 * §6; plan Tasks 4 and 6). NEVER run by the harvest, which applies the joins itself (run.ts, applyHomilyJoins). It reads the homilies shelves' fixtures
 * (loadHomilyShelfListing), the committed records of data/documents/, the gazetteer, and the held *Acta*
 * lines of a creator run as the harvest makes one (tools/src/harvest/run.ts: applyActa, applyPins,
 * createFromActa over the shelf records, then releaseCorroborated), each held line's place read by applyPlaces on a throwaway
 * `homily` record (toActaDocument). It runs joinHomilies once and reports what it decides, per pope.
 *
 * The committed records carry the applied joins (tools/src/crossmatch/apply.ts), which the join itself would read (a
 * `shelfUrl` joins by URL; a `vatican.va` place decides among a day's records). So the join reads them as the harvest
 * does, before the joins are written: `source.shelfUrl`, `shelfLanguages`, `shelfTitle`, `shelfRetrieved` and every
 * `vatican.va` place taken off (`unapplied`). The joins are then applied again on a copy, with applyPlaces' withheld
 * lists as reapplyPlaces gives them, and the copy must be the committed records exactly: measure() throws where it is not.
 *
 * Every number is computed; the output is sorted and carries no date of generation. It never writes
 * data/. `measure()` is exported for the test, and throws where a shelf item has two outcomes or none,
 * or an outcome names an item the shelves do not list.
 *
 * Usage: npx tsx tools/homilies-cross-match-report.ts > docs/superpowers/reports/2026-12-27-homilies-cross-match.md
 */
import { readFileSync, readdirSync } from 'node:fs';
import { pathToFileURL } from 'node:url';
import { ACTA_SOURCES, applyActa, citeRef } from './src/acta/join.js';
import { applyPins, indexPins, loadActaPins, pinSuccessor } from './src/acta/pins.js';
import { createFromActa, isActaShelf } from './src/acta/create.js';
import { reapplyPlaces } from './src/places/apply.js';
import { applyHomilyJoins } from './src/crossmatch/apply.js';
import { ACTA_POPES, popeForLabel } from './src/acta/popes.js';
import type { ActaEntry } from './src/acta/index.js';
import { loadGazetteer, type Gazetteer } from './src/places/gazetteer.js';
import {
  HOMILIES_RETRIEVED, HOMILY_SHELVES, loadHomilyShelfListing, type ShelfHomily, type SkippedShelfItem,
} from './src/crossmatch/shelf.js';
import { HOMILY_SHELF_JOINS, RELEASE_NAMES_THE_MASS } from './src/crossmatch/curation.js';
import { placedHolds, releaseCorroborated } from './src/crossmatch/release.js';
import {
  hasDateConflict, isHomilyTitle, shelfTitlePlaces, joinDate, joinHomilies, releasableLine, shelfKey, type HomilyJoinResult, type PlacedHold,
} from './src/crossmatch/join.js';
import type { DocumentRecord } from './src/types.js';

/** The outcomes an item can have; each item has exactly one. */
export const CATEGORIES = [
  'url', 'single', 'place', 'curated', 'releasable', 'ambiguous', 'dateConflict', 'dayOff', 'filedOtherwise',
  'notHomily', 'undated', 'unmatched', 'sameDocument',
] as const;
export type Category = (typeof CATEGORIES)[number];
export type PopeRow = Record<Category, number> & { read: number; skipped: number };

export interface Measurement {
  items: ShelfHomily[];
  skipped: SkippedShelfItem[];
  docs: DocumentRecord[];
  held: PlacedHold[];
  g: Gazetteer;
  result: HomilyJoinResult;
  /**
   * The lines the release pass created (releaseCorroborated), each with the shelf item that released it and the
   * committed record it became (its final id): the joins are given them, as the harvest's final join is (releasedByItem).
   */
  released: { entry: ActaEntry; item: ShelfHomily; recordId: string }[];
  /** What applying the joins writes (applyHomilyJoins): checked against the committed records. */
  applied: { written: number; placesAdded: number };
  /** Each item's one outcome. */
  outcome: Map<ShelfHomily, Category>;
  perPope: Map<string, PopeRow>;
  /** The ASS index entries (the parsed ones, as the join reads them) and their number matching /homil/i. */
  ass: { entries: number; homil: ActaEntry[]; summaLines: { source: string; line: string }[]; popes: string[] };
}

/** A record as the harvest's join reads it, before the joins are written: the four shelf fields and a join's vatican.va place taken off. */
export function unapplied(d: DocumentRecord): DocumentRecord {
  const c = structuredClone(d);
  if (c.source) {
    const { shelfUrl: _u, shelfLanguages: _l, shelfTitle: _t, shelfRetrieved: _r, ...rest } = c.source;
    c.source = rest;
  }
  // A common declaration's vatican.va place is its ACTA_COMMON_DECLARATIONS row's, written by the creator (spec §8.2), not a join's.
  if (c.place?.source === 'vatican.va' && c.genre !== 'common-declaration') delete c.place;
  return c;
}

const cmp = (x: string, y: string) => (x < y ? -1 : x > y ? 1 : 0);

const loadAll = (): DocumentRecord[] => readdirSync('data/documents').filter((f) => f.endsWith('.json'))
  .flatMap((f) => JSON.parse(readFileSync(`data/documents/${f}`, 'utf8')) as DocumentRecord[])
  .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

export function measure(): Measurement {
  const { items, skipped } = loadHomilyShelfListing();
  const g = loadGazetteer();

  // The creator's held lines, as the harvest's run makes them (run.ts), over the shelf records alone.
  const shelfDocs = loadAll().filter((d) => !isActaShelf(d.source?.shelf));
  const pinIndex = indexPins(loadActaPins());
  const acta = applyActa(shelfDocs, { successor: pinSuccessor(pinIndex) });
  applyPins(acta.result.matches, shelfDocs, pinIndex);
  // With the corroborated lines released, as the harvest releases them (releaseCorroborated).
  const release = releaseCorroborated(acta.result, shelfDocs, createFromActa(acta.result, shelfDocs, undefined, undefined, pinIndex),
    acta.entries, g, pinIndex, items);
  const { creation } = release;
  // Each held line's place, read as the harvest reads a homily's: on a throwaway record (placedHolds).
  const held: PlacedHold[] = placedHolds(creation.held, acta.entries, g);

  const committed = loadAll();
  const docs = committed.map(unapplied);
  // Each released record by its final id: the release ran before the harvest's collision and ordinal passes, so its
  // id may be provisional (Hong Kong's homily-1970-12-04 is homily-1970-12-04-1); the committed record of the same
  // pope, date and Acta page is the one it became.
  const released = release.released.map(({ url, created: { entry, record } }) => {
    const item = items.find((i) => i.url === url);
    if (item === undefined) throw new Error(`the release of ${citeRef(entry)} names no shelf item: ${url}`);
    const same = committed.filter((d) => d.genre === 'homily' && d.issuerId === record.issuerId && d.date === record.date
      && d.acta !== undefined && d.acta.series === record.acta?.series && d.acta.volume === record.acta.volume && d.acta.page === record.acta.page);
    if (same.length !== 1) throw new Error(`the release of ${citeRef(entry)} is ${same.length} committed records, not one: run npm run harvest`);
    return { entry, item, recordId: same[0]!.id };
  }).sort((a, b) => cmp(a.recordId, b.recordId));
  const byItem = new Map(released.map((x) => [shelfKey(x.item.url), x.recordId]));
  const result = joinHomilies(items, docs, held, g, HOMILY_SHELF_JOINS, byItem);

  // The joins applied again on a copy, as the harvest applies them, must give the committed records.
  // The join reads no `alsoShelvedAs`, so `unapplied` keeps it; on the copy, a joined record's `homilies` comes off
  // first, as the harvest's records have none before the join (save a ruling's, SHELF_INCIPIT_RULINGS, on no joined record).
  const copy = structuredClone(docs);
  const onCopy = joinHomilies(items, copy, held, g, HOMILY_SHELF_JOINS, byItem);
  for (const { record: { source: src } } of onCopy.joins) {
    const kept = (src?.alsoShelvedAs ?? []).filter((x) => x !== 'homilies');
    if (src !== undefined) { if (kept.length > 0) src.alsoShelvedAs = kept; else delete src.alsoShelvedAs; }
  }
  const applied = applyHomilyJoins(onCopy, HOMILIES_RETRIEVED, reapplyPlaces(copy, acta.entries, g).applied);
  const stale = copy.filter((d, i) => JSON.stringify(d) !== JSON.stringify(committed[i])).map((d) => d.id);
  if (stale.length > 0) throw new Error(`the committed records are not the joins applied (${stale.length}, e.g. ${stale.slice(0, 3).join(', ')}): run npm run harvest`);

  const outcome = new Map<ShelfHomily, Category>();
  const set = (item: ShelfHomily, c: Category) => {
    const was = outcome.get(item);
    if (was !== undefined) throw new Error(`shelf item ${item.url} has two outcomes: ${was} and ${c}`);
    outcome.set(item, c);
  };
  for (const j of result.joins) set(j.item, j.by);
  for (const x of result.releasable) set(x.item, 'releasable');
  for (const x of result.ambiguous) set(x.item, 'ambiguous');
  for (const x of result.dateConflict) set(x.item, 'dateConflict');
  for (const x of result.dayOff) set(x.item, 'dayOff');
  for (const x of result.filedOtherwise) set(x.item, 'filedOtherwise');
  for (const x of result.notHomily) set(x, 'notHomily');
  for (const x of result.undated) set(x, 'undated');
  for (const x of result.unmatched) set(x, 'unmatched');
  for (const x of result.sameDocument) set(x.item, 'sameDocument');

  const perPope = new Map<string, PopeRow>();
  for (const { issuerId } of HOMILY_SHELVES) {
    const row = { read: 0, skipped: 0 } as PopeRow;
    for (const c of CATEGORIES) row[c] = 0;
    perPope.set(issuerId, row);
  }
  for (const item of items) {
    const row = perPope.get(item.issuerId)!;
    row.read += 1;
    const c = outcome.get(item);
    if (c === undefined) throw new Error(`shelf item ${item.url} has no outcome`);
    row[c] += 1;
  }
  for (const s of skipped) perPope.get(HOMILY_SHELVES.find((h) => h.pageSlug === s.pageSlug)!.issuerId)!.skipped += 1;
  // The real guards: an item with two outcomes or none (above), or an outcome for an item the shelves do not list.
  if (outcome.size !== items.length) throw new Error(`${items.length} shelf items, ${outcome.size} outcomes`);

  // The ASS (spec §2): its parsed index entries, and the lines of its printed tables of contents (summa).
  const assEntries = acta.entries.filter((e) => e.series === 'ASS');
  const summaLines = ACTA_SOURCES.filter((s) => s.kind === 'ass' && s.summaFile !== undefined).flatMap((s) =>
    readFileSync(s.summaFile!, 'utf8').split('\n').filter((l) => /homil/i.test(l)).map((l) => ({ source: s.key, line: l.replace(/\s+/g, ' ').trim() })));
  const ass = {
    entries: assEntries.length,
    homil: assEntries.filter((e) => /homil/i.test(e.raw) || /homil/i.test(e.description ?? '')),
    summaLines,
    popes: [...new Set(assEntries.map((e) => popeForLabel(e.pope)?.issuerId ?? e.pope))].sort(),
  };
  return { items, skipped, docs, held, g, result, released, applied, outcome, perPope, ass };
}

// ---------------------------------------------------------------------------------------------------
// The report.

const md = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' / ');
const code = (s: string) => `\`${s.replace(/`/g, "'")}\``;
const cut = (s: string, n = 200) => (s.length > n ? `${s.slice(0, n)}…` : s);
const plural = (n: number, one: string, many = `${one}s`) => `${n} ${n === 1 ? one : many}`;
const popeName = (issuerId: string): string => ACTA_POPES.find((p) => p.issuerId === issuerId)?.pope
  ?? issuerId.replace(/^rp:/, '').split('-').map((w) => (/^[ivxl]+$/.test(w) ? w.toUpperCase() : w[0]!.toUpperCase() + w.slice(1))).join(' ');
const shelfUrlOf = (d: DocumentRecord): string | undefined => d.source?.shelfUrl;
const link = (i: ShelfHomily) => `[${shelfKey(i.url)}](${i.url})`;
const itemCell = (i: ShelfHomily) => `${i.date ?? '—'} | ${md(i.title)} | ${link(i)}`;
const placeOf = (d: DocumentRecord) => (d.place ? `${d.place.id} (${md(d.place.printed)})` : 'none');
const actaLine = (e: ActaEntry) => code(cut(e.raw.replace(/\s+/g, ' ').trim(), 240));

const COLUMN: Record<Category, string> = {
  url: 'By URL', single: 'Single', place: 'By place', curated: 'Curated', releasable: 'Releasable',
  ambiguous: 'Ambiguous', dateConflict: 'Date conflict', dayOff: 'Day off', filedOtherwise: 'Filed otherwise', notHomily: 'Not a homily',
  undated: 'Undated', unmatched: 'Unmatched', sameDocument: 'Same document',
};

export function render(m: Measurement): string {
  const { items, skipped, docs, held, g, result: r, perPope } = m;
  const out: string[] = [];
  const p = (s = '') => out.push(s);
  const total = (c: Category) => [...perPope.values()].reduce((n, row) => n + row[c], 0);
  const joined = r.joins.length;
  const shelfIssuers = new Set(HOMILY_SHELVES.map((s) => s.issuerId));
  const byPope = <T>(xs: readonly T[], item: (x: T) => ShelfHomily) =>
    HOMILY_SHELVES.map(({ issuerId }) => ({ issuerId, xs: xs.filter((x) => item(x).issuerId === issuerId) })).filter((x) => x.xs.length > 0);

  p('# The homilies cross-match');
  p();
  p(`Generated by \`tools/homilies-cross-match-report.ts\` (spec \`docs/superpowers/specs/2026-12-27-homilies-cross-match-design.md\` §6). It reads the vatican.va *homilies* shelves of ${HOMILY_SHELVES.length} popes, as the fixtures fetched on ${HOMILIES_RETRIEVED} list them; the committed records of \`data/documents/\`; the gazetteer; and the *Acta* lines the creator holds in a run made as the harvest makes one (\`applyActa\`, \`applyPins\`, \`createFromActa\` over the shelf records, then the release of the lines the shelf corroborates, \`releaseCorroborated\`), each held line's place read as a homily's would be. It runs the join (\`joinHomilies\`, \`tools/src/crossmatch/join.ts\`) with the curated table as it stands (${plural(Object.keys(HOMILY_SHELF_JOINS).length, 'row')}) and reports what the join decides. The records are read as the harvest's join reads them, before the joins are written (the shelf fields and the places from vatican.va taken off). The harvest releases the lines the join finds releasable (\`tools/src/crossmatch/release.ts\`); once released, a line is a record, and its shelf item joins it. The harvest then writes each join (\`tools/src/crossmatch/apply.ts\`, spec §5.5): \`homilies\` in the record's \`alsoShelvedAs\`; where the join is not by the record's own page, the shelf page as \`shelfUrl\`, with \`shelfLanguages\`, \`shelfTitle\` and \`shelfRetrieved\`; and a place from the shelf title where the record has none and the *Acta*'s reader withheld none. This generator applies them again on a copy and checks the copy against \`data/documents/\`.`);
  p();
  p(`Every shelf item has exactly one outcome. **By URL**: a record already carries the item's page. **Single**: the pope has exactly one homily record on the item's date. **By place**: he has several, and the place the shelf title names agrees with exactly one. **Curated**: a row of \`HOMILY_SHELF_JOINS\` decides. **Releasable**: no record, but exactly one held *Acta* line of the day naming the Mass (its rite, or *Sacrum*) that the shelf item corroborates (spec §5.3; the owner's ruling of 2026-12-29). **Ambiguous**: the join cannot choose. **Date conflict**: the item's heading and URL print two dates; only a curated row joins it (the owner's ruling of 2026-12-29). **Day off**: no homily that day, but one a day before or after (never joined automatically). **Filed otherwise**: no homily that day, but an address record of the day, or an *Acta* line held as listed twice (spec §5.3a). **Not a homily**: a curated row says so, or another item of the day took the record (its title's place agreeing with the record's, or, the place not deciding, its title naming the Mass). **Undated**: no date in the heading or the URL. **Unmatched**: none of these. **Same document**: the item's page is another item's in another language.`);
  p();

  // §1 Totals
  p('## 1. Per pope');
  p();
  p(`| Pope | Items read | ${CATEGORIES.map((c) => COLUMN[c]).join(' | ')} |`);
  p(`|---|${'---:|'.repeat(CATEGORIES.length + 1)}`);
  for (const [issuerId, row] of perPope) p(`| ${popeName(issuerId)} | ${row.read} | ${CATEGORIES.map((c) => row[c]).join(' | ')} |`);
  p(`| **All** | ${items.length} | ${CATEGORIES.map((c) => total(c)).join(' | ')} |`);
  p();
  p(`The ${items.length} items read join ${joined} records (${total('url')} by URL, ${total('single')} single, ${total('place')} by place, ${total('curated')} curated), and corroborate ${plural(total('releasable'), 'held line')} for release. Applied, the joins write ${plural(m.applied.written, 'record')} (${r.joins.filter((j) => j.by !== 'url').length} gaining the shelf page, ${total('url')} by URL only \`homilies\` in \`alsoShelvedAs\`) and add ${plural(m.applied.placesAdded, 'place')} from vatican.va (§9). Every item has exactly one outcome (the generator stops on an item with two or none), so each pope's outcomes sum to the items read.`);
  p();
  p(`### 1.1 Listed on the shelf without a link`);
  p();
  p(`${plural(skipped.length, 'heading')} on the shelves ${skipped.length === 1 ? 'is' : 'are'} not read as items: ${skipped.filter((s) => s.reason === 'unlinked').length} link nowhere, so there is no page to add to a record, and ${skipped.filter((s) => s.reason === 'no-heading').length} have no heading. They are not in the counts above.`);
  p();
  if (skipped.length > 0) {
    p('| Shelf | Year page | Why | Heading as printed |');
    p('|---|---|---|---|');
    for (const s of skipped) p(`| ${s.pageSlug} | ${s.year || '—'} | ${s.reason === 'unlinked' ? 'no link' : 'no heading'} | ${md(s.text)} |`);
    p();
  }

  // §2 How the join reads
  p('## 2. How the join decides, measured');
  p();
  const placeJoins = r.joins.filter((j) => j.by === 'place');
  const placeNoPlace = placeJoins.filter((j) => (j.candidates ?? []).some((d) => d !== j.record && d.place === undefined));
  p(`**The place rule.** When the pope has several homily records on the item's date, the join takes the one whose place agrees with the place the shelf title names (the same place, or one lying within the other). A candidate record with no place counts as not agreeing: so where one candidate agrees and the others have no place, the one that agrees is taken. Of the ${plural(placeJoins.length, 'join')} decided by place, ${placeNoPlace.length} ${placeNoPlace.length === 1 ? 'was' : 'were'} chosen over a competing record that has no place.`);
  p();
  if (placeNoPlace.length > 0) {
    p('| Date | Shelf title | Joined | Competing records with no place |');
    p('|---|---|---|---|');
    for (const j of placeNoPlace) {
      p(`| ${j.item.date} | ${md(j.item.title)} | ${code(j.record.id)}, ${placeOf(j.record)} | ${(j.candidates ?? []).filter((d) => d !== j.record && d.place === undefined).map((d) => code(d.id)).join(', ')} |`);
    }
    p();
  }
  const urlJoins = r.joins.filter((j) => j.by === 'url');
  const urlNotHomily = urlJoins.filter((j) => j.record.genre !== 'homily');
  const byFileName = urlJoins.filter((j) => shelfKey(j.record.source?.url ?? '') !== shelfKey(j.item.url) && shelfKey(shelfUrlOf(j.record) ?? '') !== shelfKey(j.item.url));
  p(`**The URL.** An item joins by URL a record carrying its page or, failing one, the same pope's file of the same name on another shelf (\`documentKey\`): ${byFileName.length} of the ${plural(urlJoins.length, 'join')} by URL are by the file name${byFileName.length > 0 ? `, to records of ${[...new Set(byFileName.map((j) => code(String(j.record.source?.shelf))))].join(', ')}` : ''}. A join by URL does not check the record's genre. Of the ${plural(urlJoins.length, 'join')} by URL, ${urlNotHomily.length} ${urlNotHomily.length === 1 ? 'is' : 'are'} to a record that is not a \`homily\`${urlNotHomily.length > 0 ? `: ${urlNotHomily.map((j) => `${code(j.record.id)} (${j.record.genre ?? 'no genre'})`).join(', ')}` : ''}.`);
  p();

  // isHomilyTitle
  const marked = items.filter((i) => isHomilyTitle(i.title));
  p(`**\`isHomilyTitle\`.** It marks a title that names the Mass or a homily (\`omeli\`, \`messa\`, \`celebrazione eucaristica\`, \`divina liturgia\`, \`eucaristia\`, \`vespri\`, case and accents folded), and is used only when several items of a day reach one record and the record's place does not decide among them (below). It marks ${marked.length} of the ${items.length} titles and leaves ${items.length - marked.length} unmarked.`);
  p();
  p('| Pope | Titles | Marked | Not marked |');
  p('|---|---:|---:|---:|');
  for (const { issuerId } of HOMILY_SHELVES) {
    const xs = items.filter((i) => i.issuerId === issuerId);
    const k = xs.filter((i) => isHomilyTitle(i.title)).length;
    p(`| ${popeName(issuerId)} | ${xs.length} | ${k} | ${xs.length - k} |`);
  }
  p();
  const decided = r.titleGroups.filter((t) => t.chosen !== undefined);
  const byPlace = decided.filter((t) => t.by === 'place');
  const byTitle = decided.filter((t) => t.by === 'title');
  const undecided = r.titleGroups.filter((t) => t.chosen === undefined);
  const contradicting = r.titleGroups.flatMap((t) => t.contradicting);
  const setAside = (t: (typeof r.titleGroups)[number]) => t.items.filter((i) => i !== t.chosen && !t.contradicting.includes(i));
  p(`**Several items, one record.** ${plural(r.titleGroups.length, 'group')} of items reach one record. The record's *Acta* place decides first: an item whose title names a place unrelated to it cannot take the record, and falls through as an item with no candidate does (${plural(contradicting.length, 'item')}: ${CATEGORIES.filter((c) => contradicting.some((i) => m.outcome.get(i) === c)).map((c) => `${contradicting.filter((i) => m.outcome.get(i) === c).length} ${COLUMN[c].toLowerCase()}`).join(', ')}); where exactly one item's title place agrees with it, that item joins (${byPlace.length} groups). Where the place cannot decide (the record has none, or no item or several agree), \`isHomilyTitle\` chooses: it decided ${byTitle.length}. In the ${decided.length} decided, ${decided.reduce((n, t) => n + setAside(t).length, 0)} items are set aside as *not a homily*. ${undecided.length} ${undecided.length === 1 ? 'group was' : 'groups were'} not decided; ${undecided.length === 1 ? 'its' : 'their'} items are ambiguous (§5).`);
  p();
  if (decided.length > 0) {
    p('| Date | Record | *Acta* place | Chosen by | Title chosen | Titles set aside | Titles whose place contradicts (fell through) |');
    p('|---|---|---|---|---|---|---|');
    for (const t of decided) {
      p(`| ${joinDate(t.chosen!)} | ${code(t.record.id)} | ${placeOf(t.record)} | ${t.by} | ${md(t.chosen!.title)} | ${setAside(t).map((i) => md(i.title)).join('<br>') || '—'} | ${t.contradicting.map((i) => `${md(i.title)} (${COLUMN[m.outcome.get(i)!].toLowerCase()})`).join('<br>') || '—'} |`);
    }
    p();
  }
  // A Mass item the place set aside only because no place is read from its own title.
  const unreadMass = byPlace.flatMap((t) => setAside(t).filter((i) => isHomilyTitle(i.title) && shelfTitlePlaces(i.title, g).length === 0)
    .map((i) => ({ t, i })));
  p(`**A Mass set aside for want of a place.** In ${plural(new Set(unreadMass.map((x) => x.t)).size, 'group')} decided by place, ${plural(unreadMass.length, 'item')} whose title names the Mass ${unreadMass.length === 1 ? 'was' : 'were'} set aside as *not a homily* only because no place is read from ${unreadMass.length === 1 ? 'its' : 'their'} own title (a place the gazetteer lacks, or none printed): had ${unreadMass.length === 1 ? 'it' : 'they'} been read, ${unreadMass.length === 1 ? 'it' : 'each'} would have agreed with the record or fallen through.${unreadMass.length > 0 ? ' Listed in full (§13).' : ''}`);
  p();
  if (unreadMass.length > 0) {
    p('| Date | Record | *Acta* place | Title chosen by place | Mass item set aside |');
    p('|---|---|---|---|---|');
    for (const { t, i } of unreadMass) p(`| ${joinDate(t.chosen!)} | ${code(t.record.id)} | ${placeOf(t.record)} | ${md(t.chosen!.title)} | ${md(i.title)} |`);
    p();
  }
  if (undecided.length > 0) {
    p('Groups not decided:');
    p();
    p('| Date | Record | Titles (marked ones in bold) | Titles whose place contradicts (fell through) |');
    p('|---|---|---|---|');
    for (const t of undecided) {
      p(`| ${joinDate(t.items[0]!)} | ${code(t.record.id)} | ${t.items.filter((i) => !t.contradicting.includes(i)).map((i) => (isHomilyTitle(i.title) ? `**${md(i.title)}**` : md(i.title))).join('<br>')} | ${t.contradicting.map((i) => `${md(i.title)} (${COLUMN[m.outcome.get(i)!].toLowerCase()})`).join('<br>') || '—'} |`);
    }
    p();
  }

  // §3 Releasable
  p('## 3. Held *Acta* lines the shelf corroborates (releasable)');
  p();
  p(`The creator holds ${plural(held.length, 'line')} in this run (${held.filter((h) => h.place !== undefined).length} with a place read). Only a held line that names the Mass may be released (the owner's ruling of 2026-12-29): a journeys line of class \`rite-only\`, or one of the ${plural(Object.keys(RELEASE_NAMES_THE_MASS).length, 'line')} a curated row of \`RELEASE_NAMES_THE_MASS\` (tools/src/crossmatch/curation.ts) names, quoting the line's own words for the Mass; any other line naming a crowd or no act (an address to students, an airport arrival) is never released. ${held.filter((h) => releasableLine(h)).length} of the held lines are of that kind. The harvest released ${plural(m.released.length, 'line')} on the shelf's corroboration (spec §5.3): one shelf item left unjoined on the pope's day, and one such held line of the day, their places not contradicting. Each is now a record, pinned, and its shelf item joins it.`);
  p();
  if (m.released.length > 0) {
    p('### Released by the harvest');
    p();
    p('| *Acta* | Date | Line | Record | Shelf title | Shelf page |');
    p('|---|---|---|---|---|---|');
    for (const { entry, item, recordId } of m.released) {
      p(`| ${citeRef(entry)} | ${entry.date} | ${actaLine(entry)} | ${code(recordId)} | ${md(item.title)} | ${link(item)} |`);
    }
    p();
  }
  p(`${plural(r.releasable.length, 'held line')} would still be released (a line the release pass did not create, a finding for review).`);
  p();
  if (r.releasable.length > 0) {
    p('### Still awaiting release');
    p();
    p('| *Acta* | Date | Held line | Its place | Shelf title | Shelf page |');
    p('|---|---|---|---|---|---|');
    for (const { item, hold } of r.releasable) {
      p(`| ${citeRef(hold.entry)} | ${hold.entry.date} | ${actaLine(hold.entry)} | ${hold.place ? `${hold.place.id} (${md(hold.place.printed)})` : 'none read'} | ${md(item.title)} | ${link(item)} |`);
    }
    p();
  }

  // §4 Filed otherwise
  p('## 4. Filed otherwise');
  p();
  const fo = r.filedOtherwise;
  const genres = new Map<string, number>();
  for (const f of fo) for (const d of f.records) genres.set(d.genre ?? 'no genre', (genres.get(d.genre ?? 'no genre') ?? 0) + 1);
  const withRecord = fo.filter((f) => f.records.length > 0).length;
  const withTwice = fo.filter((f) => (f.holds ?? []).length > 0).length;
  p(`${plural(fo.length, 'item')} have no homily record on their day but are not unmatched: ${withRecord} have an address record of the day, and ${withTwice} an *Acta* line held as listed twice (${fo.filter((f) => f.records.length > 0 && (f.holds ?? []).length > 0).length} both). The shelf may file an address among the homilies, or the *Acta* may print the homily as an address; the join does not decide which. By the genre of the records of the day:`);
  p();
  p('| Genre | Records |');
  p('|---|---:|');
  for (const [k, n] of [...genres].sort((a, b) => b[1] - a[1] || (a[0] < b[0] ? -1 : 1))) p(`| ${k} | ${n} |`);
  p();
  p('| Pope | Items filed otherwise |');
  p('|---|---:|');
  for (const { issuerId, xs } of byPope(fo, (f) => f.item)) p(`| ${popeName(issuerId)} | ${xs.length} |`);
  p();

  // §5 Ambiguous
  p('## 5. Ambiguous');
  p();
  const ambRecords = r.ambiguous.filter((a) => a.candidates.length > 0);
  const ambHolds = r.ambiguous.filter((a) => a.candidates.length === 0);
  p(`${plural(r.ambiguous.length, 'item')} the join cannot decide: ${ambRecords.length} between records (several homilies of the day that the title's place does not tell apart, or a group \`isHomilyTitle\` did not decide), and ${ambHolds.length} between held lines (several of the day that the place does not pair one to one). Listed in full.`);
  p();
  for (const { issuerId, xs } of byPope(r.ambiguous, (a) => a.item)) {
    p(`### ${popeName(issuerId)} (${xs.length})`);
    p();
    p('| Date | Shelf title | Shelf page | Candidates |');
    p('|---|---|---|---|');
    for (const a of xs) {
      const cs = a.candidates.length > 0
        ? a.candidates.map((d) => `${code(d.id)}, ${placeOf(d)}`).join('<br>')
        : (a.holds ?? []).map((h) => `held: ${citeRef(h.entry)} ${actaLine(h.entry)}, ${h.place ? h.place.id : 'no place read'}`).join('<br>');
      p(`| ${itemCell(a.item)} | ${cs} |`);
    }
    p();
  }

  // §6 Day off
  p('## 6. A day off');
  p();
  p(`${plural(r.dayOff.length, 'item')} have no homily on their date but one a day before or after. The join never takes these on its own: a curated row may. Listed in full.`);
  p();
  for (const { issuerId, xs } of byPope(r.dayOff, (a) => a.item)) {
    p(`### ${popeName(issuerId)} (${xs.length})`);
    p();
    p('| Shelf date | Shelf title | Shelf page | Homilies a day off |');
    p('|---|---|---|---|');
    for (const d of xs) p(`| ${itemCell(d.item)} | ${d.records.map((x) => `${code(x.id)} (${x.date}), ${placeOf(x)}`).join('<br>')} |`);
    p();
  }
  // Spec §8.1: the day-off items a curated row joins, each a date disagreement settled for the *Acta*.
  const curatedOff = r.joins.filter((j) => j.by === 'curated' && joinDate(j.item) !== null && joinDate(j.item) !== j.record.date)
    .sort((a, b) => cmp(a.record.date, b.record.date) || cmp(a.record.id, b.record.id));
  p('### Joined a day off by a curated row');
  p();
  p(`${plural(curatedOff.length, 'item')} ${curatedOff.length === 1 ? 'is' : 'are'} joined by a \`HOMILY_SHELF_JOINS\` row to a record of another date: a date disagreement settled for the *Acta*, whose date the record keeps (spec §8.1).`);
  p();
  if (curatedOff.length > 0) {
    p('| Shelf date | Shelf title | Shelf page | Record (the *Acta*\'s date) |');
    p('|---|---|---|---|');
    for (const j of curatedOff) p(`| ${itemCell(j.item)} | ${code(j.record.id)} (${j.record.date}), ${placeOf(j.record)} |`);
    p();
  }

  // §7 Not a homily, undated, same document
  p('## 7. Not a homily, undated, the same document twice');
  p();
  const nhRow = r.notHomily.filter((i) => HOMILY_SHELF_JOINS[shelfKey(i.url)]?.action === 'not-homily');
  p(`${plural(r.notHomily.length, 'item')} are counted *not a homily*: ${nhRow.length} by a curated row, ${r.notHomily.length - nhRow.length} set aside by \`isHomilyTitle\` (§2).`);
  p();
  p(`${plural(r.undated.length, 'item')} ${r.undated.length === 1 ? 'has' : 'have'} no date in the heading or the URL${r.undated.length > 0 ? ':' : '.'}`);
  p();
  for (const i of r.undated) p(`- ${md(i.title)}: ${link(i)}`);
  if (r.undated.length > 0) p();
  p(`${plural(r.sameDocument.length, 'item')} ${r.sameDocument.length === 1 ? 'is' : 'are'} another item's page in another language${r.sameDocument.length > 0 ? ':' : '.'}`);
  p();
  for (const s of r.sameDocument) p(`- ${link(s.item)}, as ${link(s.as)}`);
  if (r.sameDocument.length > 0) p();

  // §8 Dates
  p('## 8. Two dates: the date conflicts');
  p();
  const differ = items.filter((i) => i.headingDate !== null && i.slugDate !== null && i.headingDate !== i.slugDate);
  const impossible = differ.filter((i) => !hasDateConflict(i));
  const dc = r.dateConflict;
  const recs = (xs: DocumentRecord[]) => (xs.length > 0 ? xs.map((d) => code(d.id)).join('<br>') : 'none');
  p(`${plural(differ.length, 'item')} print a heading date that differs from the URL date. ${plural(impossible.length, 'heading date')} ${impossible.length === 1 ? 'is' : 'are'} after the shelves' retrieval (${HOMILIES_RETRIEVED}), an impossible one, and ${impossible.length === 1 ? 'gives' : 'give'} way to the URL's${impossible.length > 0 ? ` (${impossible.map((i) => `${i.headingDate} for ${i.slugDate}: ${md(i.title)}, ${COLUMN[m.outcome.get(i)!].toLowerCase()}`).join('; ')})` : ''}. The other ${plural(dc.length, 'item')} ${dc.length === 1 ? 'is a date conflict' : 'are date conflicts'}: never joined, released or paired automatically, only by a curated \`join\` row (the owner's ruling of 2026-12-29). ${dc.filter((c) => c.headingRecords.length > 0).length} have a homily record of the pope on the heading's date, ${dc.filter((c) => c.slugRecords.length > 0).length} on the URL's date, ${dc.filter((c) => c.headingRecords.length > 0 && c.slugRecords.length > 0).length} on both, ${dc.filter((c) => c.headingRecords.length === 0 && c.slugRecords.length === 0).length} on neither. Listed in full.`);
  p();
  for (const { issuerId, xs } of byPope(dc, (c) => c.item)) {
    p(`### ${popeName(issuerId)} (${xs.length})`);
    p();
    p('| Heading date | URL date | Year page | Shelf title | Shelf page | Homilies on the heading date | Homilies on the URL date |');
    p('|---|---|---|---|---|---|---|');
    for (const c of xs) p(`| ${c.item.headingDate} | ${c.item.slugDate} | ${c.item.year || '—'} | ${md(c.item.title)} | ${link(c.item)} | ${recs(c.headingRecords)} | ${recs(c.slugRecords)} |`);
    p();
  }

  // §9 Places
  p('## 9. Places');
  p();
  const adds = r.joins.filter((j) => j.record.place === undefined && j.place !== undefined);
  p(`Of the ${joined} joins, ${r.joins.filter((j) => j.place !== undefined).length} carry one place read from the shelf title. ${plural(adds.length, 'joined record')} ${adds.length === 1 ? 'has' : 'have'} no place of ${adds.length === 1 ? 'its' : 'their'} own (spec §5.5: added where the record has none, never replacing the *Acta*'s): ${m.applied.placesAdded} gain it, with \`place.source: "vatican.va"\`, and ${adds.length - m.applied.placesAdded} ${adds.length - m.applied.placesAdded === 1 ? 'is a record' : 'are records'} the *Acta*'s reader withheld a place for (unresolved, ambiguous, two places, conflicting or a shared page), left unplaced.`);
  p();
  p('| Pope | Joined records without a place whose shelf title names one |');
  p('|---|---:|');
  for (const { issuerId, xs } of byPope(adds, (j) => j.item)) p(`| ${popeName(issuerId)} | ${xs.length} |`);
  p();
  p('<details><summary>The joined records without a place whose shelf title names one</summary>');
  p();
  p('| Record | Place | As the title prints it | Shelf title |');
  p('|---|---|---|---|');
  for (const j of adds) p(`| ${code(j.record.id)} | ${j.place!.id} | ${md(j.place!.printed)} | ${md(j.item.title)} |`);
  p();
  p('</details>');
  p();
  const joinOf = new Map(r.joins.map((j) => [j.record.id, j]));
  p(`**Disagreements.** ${plural(r.placeDisagreements.length, 'join')} ${r.placeDisagreements.length === 1 ? 'has' : 'have'} a record whose *Acta* place and the shelf title's place are unrelated (neither the same place nor lying within the other). Some may be a wrong join; some may be a title the place reader misreads (a saint's epithet, a basilica's name). Listed in full; nothing here changes a record's place.`);
  p();
  p('| Date | Record | How joined | *Acta* place | Shelf place | Shelf title |');
  p('|---|---|---|---|---|---|');
  for (const d of r.placeDisagreements) {
    const j = joinOf.get(d.record.id)!;
    p(`| ${d.record.date} | ${code(d.record.id)} | ${COLUMN[j.by]} | ${placeOf(d.record)} | ${d.shelfPlace} (${md(j.place!.printed)}) | ${md(j.item.title)} |`);
  }
  p();

  // §10 Acta homily records without a shelf URL
  p('## 10. *Acta* homily records left without a shelf page');
  p();
  const joinedIds = new Set(r.joins.map((j) => j.record.id));
  const born = docs.filter((d) => d.genre === 'homily' && isActaShelf(d.source?.shelf) && shelfIssuers.has(d.issuerId));
  const left = born.filter((d) => !joinedIds.has(d.id)).sort((a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : 1));
  p(`Of the ${born.length} *Acta*-born homily records of these popes, ${left.length} join no shelf item.`);
  p();
  p('| Pope | *Acta* homily records | Joined | Left without a shelf page |');
  p('|---|---:|---:|---:|');
  for (const { issuerId } of HOMILY_SHELVES) {
    const b = born.filter((d) => d.issuerId === issuerId);
    const l = left.filter((d) => d.issuerId === issuerId);
    p(`| ${popeName(issuerId)} | ${b.length} | ${b.length - l.length} | ${l.length} |`);
  }
  p();
  p('<details><summary>The records left without a shelf page</summary>');
  p();
  p('| Date | Record | Place | Title |');
  p('|---|---|---|---|');
  for (const d of left) p(`| ${d.date} | ${code(d.id)} | ${placeOf(d)} | ${md(cut(d.title))} |`);
  p();
  p('</details>');
  p();

  // §11 Unmatched
  const bornless = HOMILY_SHELVES.map((s) => s.issuerId).filter((x) => !born.some((d) => d.issuerId === x));
  p('## 11. Unmatched shelf items');
  p();
  p(`${plural(r.unmatched.length, 'item')} join nothing: no record by URL, no homily, address or listed-twice line on the day, no homily a day either side, no held line to release. A shelf homily that joins nothing may point to an *Acta* line misread, or to one the index does not print.${bornless.length > 0 ? ` ${plural(r.unmatched.filter((i) => bornless.includes(i.issuerId)).length, 'item')} ${r.unmatched.filter((i) => bornless.includes(i.issuerId)).length === 1 ? 'is' : 'are'} of ${bornless.map(popeName).join(', ')}, who ${bornless.length === 1 ? 'has' : 'have'} no *Acta*-born homily record yet (spec §2: the index is not in the fixtures).` : ''} Listed in full, by pope.`);
  p();
  for (const { issuerId, xs } of byPope(r.unmatched, (i) => i)) {
    p(`### ${popeName(issuerId)} (${xs.length})`);
    p();
    p('| Date | Shelf title | Shelf page |');
    p('|---|---|---|');
    for (const i of xs) p(`| ${itemCell(i)} |`);
    p();
  }

  // §12 ASS
  p('## 12. The *Acta Sanctae Sedis*');
  p();
  const assShelf = m.ass.popes.filter((x) => shelfIssuers.has(x));
  p(`Of the ${m.ass.entries} ASS index entries the join reads (1865–1908), ${m.ass.homil.length} ${m.ass.homil.length === 1 ? 'matches' : 'match'} \`/homil/i\` in its line or description. In the volumes' printed tables of contents (the \`summa\` fixtures), ${plural(m.ass.summaLines.length, 'line')} ${m.ass.summaLines.length === 1 ? 'does' : 'do'}:`);
  p();
  for (const s of m.ass.summaLines) p(`- ${s.source}: ${code(s.line)}`);
  p();
  p(`The ASS entries name ${plural(m.ass.popes.length, 'pope')} (${m.ass.popes.map(popeName).join(', ')}); ${assShelf.length === 0 ? 'none of them has' : `${assShelf.map(popeName).join(', ')} ${assShelf.length === 1 ? 'has' : 'have'}`} a vatican.va homilies shelf. The ASS adds nothing to this cross-match.`);
  p();

  // §13 For the owner
  p('## 13. For the owner');
  p();
  p('Ruled on 2026-12-29, and applied above:');
  p();
  p(`- **The releasable lines.** Only a held line whose own words name the Mass (its rite, class \`rite-only\`, or the words a curated row of \`RELEASE_NAMES_THE_MASS\` quotes from it) is released; any other line naming a crowd or no act never is (§3: ${plural(r.releasable.length, 'line')} now).`);
  p(`- **The dates.** An item whose heading and URL print two dates is never joined automatically; only a curated row joins it (§8: ${plural(dc.length, 'date conflict')}).`);
  p(`- **\`isHomilyTitle\` and place.** Among several items reaching one record, the record's place decides first, and the title rule only where it cannot (§2: ${byPlace.length} groups decided by place, ${byTitle.length} by title).`);
  p(`- **The place rule.** A candidate record with no place counts as not agreeing, as before: of the ${plural(placeJoins.length, 'join')} the title's place decided among several homily records of the day (step 3, *by place*), ${placeNoPlace.length} chose over a placeless record. (The ${byPlace.length} groups of several items for one record that the record's place decided, step 5, are the ruling above.)`);
  p(`- **Three title misreadings.** A place name after a saint's epithet (\`Santa Teresa d'Avila\`), \`Rosario per la pace\` and \`Basilica di San Paolo\` are not read as places (§9: ${plural(r.placeDisagreements.length, 'disagreement')} now).`);
  p();
  p('These questions remain. None is answered here; each awaits your ruling, recorded as a `HOMILY_SHELF_JOINS` row or a changed rule, before anything is applied.');
  p();
  const qs: { q: string; sub?: string[] }[] = [];
  qs.push({ q: `**The date conflicts (§8, ${dc.length}).** Which, if any, should a curated row join, and to the record of which date?` });
  qs.push({ q: `**The ambiguous items (§5, ${r.ambiguous.length}).** Which, if any, should a curated row join, forbid, or mark not a homily?` });
  qs.push({ q: `**A day off (§6, ${r.dayOff.length}).** Where the *Acta* and vatican.va differ by a day, is it the same homily, to be joined by a row?` });
  qs.push({ q: `**Filed otherwise (§4, ${fo.length}).** Are these addresses the shelf files among the homilies, or homilies the *Acta* print as addresses? Should any join the address record?` });
  qs.push({ q: `**The place disagreements (§9, ${r.placeDisagreements.length}).** Which are title misreadings for the gazetteer to correct, and which wrong joins to forbid?` });
  qs.push({
    q: `**A Mass set aside for want of a place (§2, ${unreadMass.length}).** Place-first set these Mass items aside only because no place is read from their own titles. Should the gazetteer read their places, or a curated row decide?`,
    sub: unreadMass.map(({ t, i }) => `${t.record.date} ${code(t.record.id)}, *Acta* place ${placeOf(t.record)}: chosen ${md(t.chosen!.title)}; set aside ${md(i.title)}`),
  });
  qs.push({ q: `**The items set aside (§2, ${decided.reduce((n, t) => n + setAside(t).length, 0)}).** Are the items set aside as *not a homily* truly not the homily of the record, and how should the ${undecided.length} undecided groups be settled?` });
  qs.push({ q: `**The headings without a link (§1.1, ${skipped.length}).** Is there anything to do with them?` });
  qs.push({ q: `**The unmatched items (§11, ${r.unmatched.length}) and the records left without a shelf page (§10, ${left.length}).** Do any point to an *Acta* line misread?` });
  if (urlNotHomily.length > 0) qs.push({ q: `**URL joins to records that are not homilies (§2, ${urlNotHomily.length}).** Should the join check the genre?` });
  qs.forEach(({ q, sub }, i) => {
    p(`${i + 1}. ${q}`);
    for (const x of sub ?? []) p(`   - ${x}`);
  });
  p();
  return out.join('\n');
}

if (process.argv[1] && import.meta.url === pathToFileURL(process.argv[1]).href) process.stdout.write(render(measure()));
