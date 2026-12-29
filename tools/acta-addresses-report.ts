/**
 * The *Acta*'s homilies, sermons and allocutions, measured before they are applied (homilies
 * and addresses spec §5.3): what the creator makes of the index's *Homiliae*, *Sermones* and
 * *Allocutiones*, and of the entries ACTA_CREATE_AS creates under another class (the Lenten
 * addresses under *Hortationes*, the journeys' homilies under *Itinera Apostolica*), for
 * the owner's rulings of §5.6. NEVER run by the harvest. Built as tools/aas-ungated-report.ts
 * is: it reads data/documents/ (the shelf records only: the Acta-born records are set aside,
 * as the harvest builds them afresh), the index fixtures and the pins -- not the store -- and
 * runs the join, the pin transfer, the creator and the collision and ordinal passes twice:
 *
 * - the **plain run**, as the next harvest would;
 * - the **comparison run**, as the harvest stood before the spec: the join skips the address
 *   categories (`noCreateOnly`) and the creator holds the ACTA_CREATE_AS entries
 *   (`withoutAddresses`). Before the harvest that applies the spec it must reproduce the committed
 *   Acta-born records; after it, the plain run must. §0 checks which.
 *
 * A *new* record is one the plain run creates and the comparison run does not. Every number
 * is computed; the output is sorted and carries no date of generation. It never writes data/.
 *
 * Usage: npx tsx tools/acta-addresses-report.ts > docs/superpowers/reports/2026-12-26-acta-addresses.md
 */
import { releaseCorroborated } from './src/crossmatch/release.js';
import { loadHomilyShelves } from './src/crossmatch/shelf.js';
import { loadGazetteer } from './src/places/gazetteer.js';
import { readFileSync, readdirSync } from 'node:fs';
import { ACTA_SOURCES, applyActa, citeRef, type ActaJoin } from './src/acta/join.js';
import { ACTA_PINS_PATH, applyPins, indexPins, loadActaPins, pinKey, pinSuccessor, type ActaPin } from './src/acta/pins.js';
import {
  actaRefOf, actaTitle, CORROBORATED_NOTE, ADDRESS_CATEGORIES, ADDRESSES_OFF_NOTE, candidateKey, IN_RUN_DATE_NOTE, createFromActa, heldCandidate, HELD_NOT_MINTED_MARK, isActaShelf, isReviewFirstFlag, PONTIFICATE_BEGAN,
  type ActaCreated, type ActaCreation, type ActaFlag, type ActaHoldRow,
} from './src/acta/create.js';
import { categoryForHeading, PRINTED_HEADING_LINES } from './src/acta/categories.js';
import { createAsRow, ITINERA, ITINERA_UNREAD, ITINERA_WORDS, itineraClass, type ItineraUnread } from './src/acta/address.js';
import { parseActaIndex } from './src/acta/index.js';
import { ACTA_CREATE_AS, ACTA_CURATED_ENTRIES, ACTA_HOLDS, ACTA_MATCH_OVERRIDES, curationKey, overrideKey } from './src/acta/curation.js';
import { citedAt, correctedEntries, correctedEntry } from './src/acta/match.js';
import { resolveIncipitCollisions } from './src/harvest/collisions.js';
import { assignProvisionalOrdinals, bareProvisionalId } from './src/harvest/ordinals.js';
import type { ActaEntry } from './src/acta/index.js';
import type { AssEntry } from './src/acta/ass.js';
import type { ActaCandidate } from './src/acta/match.js';
import type { DocumentRecord } from './src/types.js';

const pins = loadActaPins();

/** The committed records, sorted by id (readdirSync's order is the platform's); a fresh copy per call, as every run mutates its own. */
const loadAll = (): DocumentRecord[] => readdirSync('data/documents').filter((f) => f.endsWith('.json'))
  .flatMap((f) => JSON.parse(readFileSync(`data/documents/${f}`, 'utf8')) as DocumentRecord[])
  .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));

interface Run {
  /** The shelf records the run read, mutated by the join, the pins and the passes. */
  docs: DocumentRecord[];
  /** Each shelf record's id as committed, before the pins and the passes. */
  committedId: Map<DocumentRecord, string>;
  acta: ActaJoin;
  creation: ActaCreation;
  /** The shelf and created records after the collision and ordinal passes. */
  merged: DocumentRecord[];
  /** A candidate's key (candidateKey, its id before the passes) -> the ids it carries after them. */
  finalIds: Map<string, string[]>;
  /** A candidate's key -> the record it names, shelf or created. */
  byCandidateKey: Map<string, DocumentRecord>;
}

const gazetteer = loadGazetteer();
const homilyShelves = loadHomilyShelves();
/** One run: the join, the pin transfer and the creator as run.ts runs them, then the final passes. */
const run = (comparison: boolean, extra: { withoutRuleA?: boolean } = {}, runPins: readonly ActaPin[] = pins): Run => {
  const docs = loadAll().filter((d) => !isActaShelf(d.source?.shelf));
  const committedId = new Map(docs.map((d) => [d, d.id]));
  const pinIndex = indexPins(runPins);
  const acta = applyActa(docs, { successor: pinSuccessor(pinIndex), noCreateOnly: comparison, withoutDeclarations: true });  // the declarations' route off in both runs: §0 sets them aside
  applyPins(acta.result.matches, docs, pinIndex);
  const options = { withoutAddresses: comparison, withoutDeclarations: true, ...extra };
  const first = createFromActa(acta.result, docs, undefined, undefined, pinIndex, options);
  // The plain runs release the held lines vatican.va's homilies shelf corroborates, as the harvest does
  // (tools/src/crossmatch/release.ts); the comparison run, before the addresses, holds every journeys line.
  const creation = comparison ? first : releaseCorroborated(acta.result, docs, first, acta.entries, gazetteer, pinIndex, homilyShelves, undefined, options).creation;
  const merged = [...docs, ...creation.created.map((c) => c.record)];
  const idsBefore = new Map(merged.map((d) => [d, d.id]));
  const byCandidateKey = new Map(merged.map((d) => [candidateKey(d), d]));
  resolveIncipitCollisions(merged);
  const byIssuer = new Map<string, DocumentRecord[]>();
  for (const d of merged) byIssuer.set(d.issuerId, [...(byIssuer.get(d.issuerId) ?? []), d]);
  for (const g of byIssuer.values()) assignProvisionalOrdinals(g);
  const finalIds = new Map<string, string[]>();
  for (const [d, before] of idsBefore) {
    const k = candidateKey({ ...d, id: before });
    finalIds.set(k, [...(finalIds.get(k) ?? []), d.id]);
  }
  return { docs, committedId, acta, creation, merged, finalIds, byCandidateKey };
};

const before = run(true);
const now = run(false);
/**
 * The plain run with the possible-identity rules as before the owner's rule A (spec §5.7): what the rule releases (§1.7).
 * It reads the pins of the comparison run's records only: once the harvest has pinned the new records, their pins would
 * keep them against the older rules, and the measure would change with the harvest. Before that harvest these are all the pins.
 */
const comparisonPinned = new Set(before.creation.created.map((c) => `${c.record.id}|${pinKey(c.record.acta!)}`));
const noRuleA = run(false, { withoutRuleA: true }, pins.filter((p) => comparisonPinned.has(`${p.id}|${pinKey(p.acta)}`)));
// The common declarations aside: both runs read the index without their route (\`withoutDeclarations\`), the report
// measuring the addresses alone (PR #90's review); tools/test/common-declarations.test.ts holds them to their rows.
const committedBorn = loadAll().filter((d) => isActaShelf(d.source?.shelf) && d.genre !== 'common-declaration');

const md = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' / ');
const code = (s: string) => `\`${s}\``;
const cmp = (x: string, y: string) => (x < y ? -1 : x > y ? 1 : 0);
const out: string[] = [];
const p = (s = '') => out.push(s);
const genreOf = (d: { genre: string | null; characteristics?: string[] }) => `${d.genre ?? '—'}${d.characteristics?.length ? '+' + d.characteristics.join('+') : ''}`;
const catId = (e: ActaEntry) => categoryForHeading(e.category)?.id ?? e.category;
/** The entry's printed line, whitespace run together, cut at 240 characters (the ASS entries carry their page evidence). */
const line = (e: ActaEntry) => {
  const t = e.raw.replace(/\s+/g, ' ').trim().replace(/`/g, "'");
  return code(t.length > 240 ? `${t.slice(0, 240)}…` : t);
};
const finalId = (r: Run, c: ActaCandidate) => (r.finalIds.get(candidateKey(c)) ?? [c.id]).join(' or ');
const cands = (r: Run, cs: ActaCandidate[]) => cs.length ? cs.map((c) => `${code(finalId(r, c))}${heldCandidate(c, r.finalIds) ? ` ${HELD_NOT_MINTED_MARK}` : ''}`).join(', ') : '—';
const HELD_NOT_MINTED = 'a candidate marked *held, not minted* is another entry of the run, held: its id is never written, and the one shown is the id it would carry before the collision pass';
const refOrder = (a: ActaEntry, b: ActaEntry) =>
  (a.series === b.series ? 0 : a.series === 'ASS' ? -1 : 1)
  || a.volume - b.volume || (a.part ?? '').localeCompare(b.part ?? '') || a.page - b.page
  || cmp(a.date, b.date) || cmp(a.raw, b.raw);
const byPope = (a: string, b: string) => {
  const x = PONTIFICATE_BEGAN[a] ?? '9999'; const y = PONTIFICATE_BEGAN[b] ?? '9999';
  return x < y ? -1 : x > y ? 1 : cmp(a, b);
};
const count = <T>(xs: T[], key: (x: T) => string) => {
  const m = new Map<string, number>();
  for (const x of xs) m.set(key(x), (m.get(key(x)) ?? 0) + 1);
  return m;
};
/**
 * An entry as both runs know it: its reference, date, printed line and category, which both runs read
 * alike. The category tells apart one line the index prints under two headings (a journeys line and its
 * *Homiliae* twin, `listed-twice`).
 */
const runKey = (e: ActaEntry) => `${citeRef(e)}|${e.date}|${e.raw}|${catId(e)}`;
/** An entry by its volume, its line as printed, which no correction touches, and its category; a curated entry (ACTA_CURATED_ENTRIES) may quote the line another entry is read from, and is told apart. */
const lineKey = (e: ActaEntry) => `${e.series}|${e.volume}|${e.part ?? ''}|${e.raw}|${catId(e)}${e.pageSource === 'curated' ? '|curated' : ''}`;
const pageKey = (e: ActaEntry) => `${e.series}:${e.volume}${e.part ? `-${e.part}` : ''}:${e.page}`;
/** The entries the spec brings in: the address categories, and the ACTA_CREATE_AS entries. */
const isAddressEntry = (e: ActaEntry) => ADDRESS_CATEGORIES.has(catId(e)) || createAsRow(e) !== undefined;
const ADDRESS_LIST = [...ADDRESS_CATEGORIES].sort();
const NUMBER_WORDS = ['no', 'one', 'two', 'three', 'four', 'five', 'six', 'seven', 'eight', 'nine'];
/** The address categories as the prose names them, their number generated. */
const CATS = `the ${NUMBER_WORDS[ADDRESS_LIST.length] ?? ADDRESS_LIST.length} address categories`;
/** The sibling headings of §5.3 (ruling 4); those the owner ruled in (ruling D, spec §5.7) are among ADDRESS_CATEGORIES. */
const SIBLINGS = ['Concilium Vaticanum II (ritus)', 'Sollemnes canonizationes', 'Itinera Apostolica'];
/** The categories the spec began with, against which a sibling heading's entries are compared (§8). */
const CORE = ADDRESS_LIST.filter((c) => !SIBLINGS.includes(c));

// New: created by the plain run and not by the comparison run.
const beforeCreatedKeys = new Set(before.creation.created.map((c) => runKey(c.entry)));
const isNew = (c: ActaCreated) => !beforeCreatedKeys.has(runKey(c.entry));
const fresh = now.creation.created.filter(isNew).sort((a, b) => refOrder(a.entry, b.entry));
const recreated = now.creation.created.filter((c) => !isNew(c));
{
  // The runs must know an entry by one key: every key the comparison run creates is unique and
  // is created or held by the plain run.
  const nowKeys = new Set([...now.creation.created.map((c) => runKey(c.entry)), ...now.creation.held.map((h) => runKey(h.entry))]);
  const keys = before.creation.created.map((c) => runKey(c.entry));
  const missing = keys.filter((k) => !nowKeys.has(k));
  if (new Set(keys).size !== keys.length || missing.length) {
    throw new Error(`the runs disagree on an entry's key: ${keys.length - new Set(keys).size} duplicate key(s) among the ${keys.length} records of the comparison run, ${missing.length} neither created nor held by the plain run`);
  }
}
const nowCreatedKeys = new Set(now.creation.created.map((c) => runKey(c.entry)));
const lostCreated = before.creation.created.filter((c) => !nowCreatedKeys.has(runKey(c.entry))).sort((a, b) => refOrder(a.entry, b.entry));
const freshNotAddress = fresh.filter((c) => !isAddressEntry(c.entry));

// §0 -- the reproduction check: the committed Acta-born records against the runs' created ones.
// Before the harvest that applies the spec, the comparison run reproduces them; after it, the plain
// run does (as tools/aas-ungated-report.ts, the report reads the same in both states but for §0).
const beforeIds = before.creation.created.map((c) => c.record.id).sort();
const nowIds = now.creation.created.map((c) => c.record.id).sort();
const bornIds = committedBorn.map((d) => d.id).sort();
const sameIds = (xs: string[], ys: string[]) => xs.length === ys.length && xs.every((x, i) => x === ys[i]);
// A third state, between two harvests: the code has moved on (the Acta's deferred addresses spec,
// 2026-12-26) and the data not yet. Every committed record's act -- its reference, date and genre --
// is still created by the plain run, a provisional one possibly renumbered (the spec's constraints),
// and the plain run adds the records the next harvest writes: both listed in §0.
const actKey = (d: DocumentRecord) => `${pinKey(d.acta!)}|${d.date}|${d.genre}`;
/** A record as the pending check reads it: its id, its status and its act (reference, date and genre). */
interface PendingRecord { id: string; idStatus: string; act: string }
/**
 * The pending state, or why the committed records are not one: null where the data is not between two
 * harvests (an act the plain run no longer creates, a minted id that moved, nothing to add), and a throw
 * where it looks pending but a harvest went wrong -- a renumbering to another stem, a committed id with
 * no new id to take (one act committed twice), or more committed records of an act than the run creates.
 */
function pendingState(committed: readonly PendingRecord[], run: readonly PendingRecord[], redated: ReadonlySet<string> = new Set()): { renumbered: { from: string; to: string[] }[]; redated: { from: string; to: string[] }[]; added: PendingRecord[] } | null {
  const runActs = new Map<string, string[]>();
  for (const r of run) runActs.set(r.act, [...(runActs.get(r.act) ?? []), r.id]);
  // The committed ids their own records keep: an id whose record moves (renumbered or re-dated) is free
  // for another record of its stem to take.
  const committedIds = new Set(committed.filter((d) => runActs.get(d.act)?.includes(d.id)).map((d) => d.id));
  const renumbered: { from: string; to: string[] }[] = [];
  const moved: { from: string; to: string[] }[] = [];
  for (const d of committed) {
    const ids = runActs.get(d.act);
    if (ids === undefined) return null;   // an act of the data the plain run no longer creates
    if (ids.includes(d.id)) continue;   // its act keeps its id (another act may take an id this one gives up)
    if (d.idStatus !== 'provisional') return null;   // a minted id never moves
    const to = ids.filter((id) => !committedIds.has(id));
    if (to.length === 0) throw new Error(`pending check: the committed ${d.id} has no new id to take on its act (${d.act}); the act is committed twice`);
    // A record the corrections re-date (ACTA_INDEX_CORRECTIONS, the ditto-chain confirmation) takes the
    // stem of its new date: listed apart, the stem check reading every other record.
    // The new id is the old one's stem with the act's new date in place of the printed one.
    if (redated.has(d.id)) {
      const date = d.act.split('|').slice(-2, -1)[0]!;
      const stem = bareProvisionalId(d.id).replace(/\d{4}-\d{2}-\d{2}$/, date);
      const off = to.filter((id) => bareProvisionalId(id) !== stem);
      if (off.length) throw new Error(`pending check: the re-dated ${d.id} would take another stem than ${stem} (${off.join(', ')})`);
      moved.push({ from: d.id, to });
      continue;
    }
    const off = to.filter((id) => bareProvisionalId(id) !== bareProvisionalId(d.id));
    if (off.length) throw new Error(`pending check: the committed ${d.id} would be renumbered to another stem (${off.join(', ')})`);
    renumbered.push({ from: d.id, to });
  }
  const committedActs = count([...committed], (d) => d.act);
  const runCount = count([...run], (r) => r.act);
  for (const [act, n] of committedActs) {
    if (n > (runCount.get(act) ?? 0)) throw new Error(`pending check: ${n} committed records of the act ${act}, and the run creates ${runCount.get(act) ?? 0}`);
  }
  const seen = new Map<string, number>();
  const added: PendingRecord[] = [];
  for (const r of run) {
    seen.set(r.act, (seen.get(r.act) ?? 0) + 1);
    if (seen.get(r.act)! > (committedActs.get(r.act) ?? 0)) added.push(r);
  }
  if (added.length === 0) return null;   // nothing to add: a harvest has run, and the plain state's check applies
  return { renumbered: renumbered.sort((x, y) => cmp(x.from, y.from)), redated: moved.sort((x, y) => cmp(x.from, y.from)), added };
}
const asPending = (d: DocumentRecord): PendingRecord => ({ id: d.id, idStatus: d.idStatus, act: actKey(d) });
// A committed record citing the page the index prints, where ACTA_PAGE_CORRECTIONS gives the page the volume
// opens the act at (the run's entry carries both): its act is the corrected one, and §0 lists it as a reference
// the next harvest corrects -- its id unchanged but for an ordinal, its pin moved by the re-pin.
const correctedAct = new Map<string, string>();
for (const c of now.creation.created) {
  if (c.entry.pageSource !== 'corrected' || c.entry.printedPage === undefined) continue;
  correctedAct.set(actKey({ ...c.record, acta: { ...c.record.acta!, page: c.entry.printedPage } }), actKey(c.record));
}
// A committed record dated as the index prints, where ACTA_INDEX_CORRECTIONS or the ditto-chain confirmation
// (match.ts correctedEntries) re-dates the entry: its act is the re-dated one, and §0 lists its id, which
// takes the new date's stem.
const printedDate = new Map<string, string>();
{
  const out = correctedEntries(now.acta.entries);
  now.acta.entries.forEach((e, i) => {
    const c = out[i]!;
    if (c.date !== e.date && e.date !== null) printedDate.set(`${curationKey(c)}|${c.category}|${c.date}`, e.date);
  });
}
for (const c of now.creation.created) {
  const was = printedDate.get(`${curationKey(c.entry)}|${c.entry.category}|${c.entry.date}`);
  if (was === undefined) continue;
  correctedAct.set(`${pinKey(c.record.acta!)}|${was}|${c.record.genre}`, actKey(c.record));
}
/**
 * The committed records read through the corrections: a record whose act is a corrected entry's printed one
 * takes the corrected act -- unless the run also creates a record under the printed act itself, a different act
 * committed at that page, which is not relabelled (the check then throws, or lists it as added).
 */
function remapCorrected(committed: readonly PendingRecord[], run: readonly PendingRecord[], printedToCorrected: ReadonlyMap<string, string>): { pending: PendingRecord[]; moved: { id: string; from: string; to: string }[] } {
  const runActs = new Set(run.map((r) => r.act));
  const moved: { id: string; from: string; to: string }[] = [];
  const pending = committed.map((d) => {
    const to = printedToCorrected.get(d.act);
    if (to === undefined || runActs.has(d.act)) return d;
    moved.push({ id: d.id, from: d.act, to });
    return { ...d, act: to };
  });
  return { pending, moved: moved.sort((x, y) => cmp(x.id, y.id)) };
}
const runPending = now.creation.created.map((c) => asPending(c.record));
const remapped = remapCorrected(committedBorn.map(asPending), runPending, correctedAct);
const committedPending = remapped.pending;
/** The page of an act key's reference (`AAS:80:1543|…`). */
const actRef = (act: string) => ({ page: act.split('|')[0]!.split(':').pop()! });
const bornById = new Map(committedBorn.map((d) => [d.id, d]));
const referenceCorrected = remapped.moved.filter((m) => actRef(m.from).page !== actRef(m.to).page).map((m) => ({ id: m.id, from: bornById.get(m.id)!.acta!, to: actRef(m.to) }));
// The remap's self-test: a committed record at a printed act is relabelled, but not where the run also creates that act.
{
  const r = runPending[0]!;
  const map = new Map([['printed|act', r.act]]);
  const committed = [{ ...r, act: 'printed|act' }];
  if (remapCorrected(committed, runPending, map).pending[0]!.act !== r.act) throw new Error('remap self-test: a committed record at the printed act is not relabelled');
  if (remapCorrected(committed, [...runPending, { ...r, id: `${r.id}-other`, act: 'printed|act' }], map).pending[0]!.act !== 'printed|act') throw new Error('remap self-test: a different act the run creates at the printed page is relabelled');
}
// The check's self-test: each way a botched harvest can look pending fails, on the run's own records.
{
  // A case expected to throw names the message it must throw (the check's own reason), so a throw for
  // another reason -- a bug on the way to the one tested -- fails the self-test too.
  const throws = (label: string, committed: PendingRecord[], run: PendingRecord[], expect: 'null' | 'pending' | RegExp, redated?: ReadonlySet<string>) => {
    let got: 'throw' | 'null' | 'pending';
    let message = '';
    try { got = pendingState(committed, run, redated) === null ? 'null' : 'pending'; } catch (e) { got = 'throw'; message = (e as Error).message; }
    const want = expect instanceof RegExp ? 'throw' : expect;
    if (got !== want) throw new Error(`pending check self-test (${label}): expected ${want}, got ${got}${message ? ` (${message})` : ''}`);
    if (expect instanceof RegExp && !expect.test(message)) throw new Error(`pending check self-test (${label}): threw for another reason: ${message}`);
  };
  const otherStem = /^pending check: the committed \S+ would be renumbered to another stem /;
  /** The first record of the run the predicate accepts, or a named error: the self-test has no record of the shape it needs. */
  const pick = (shape: string, pred: (r: PendingRecord) => boolean): PendingRecord => {
    const r = runPending.find(pred);
    if (r === undefined) throw new Error(`pending self-test: no record of shape ${shape} to test on`);
    return r;
  };
  const stateOf = (committed: PendingRecord[], redated?: ReadonlySet<string>) => pendingState(committed, runPending, redated)!;
  const dateOf = (r: PendingRecord) => r.act.split('|').slice(-2, -1)[0]!;
  // A record of the run, dated, whose id carries its date (a provisional stem), and another record to leave
  // uncommitted, so the state is pending (something to add).
  const dated = pick('provisional, its id ending in its date', (r) => r.idStatus === 'provisional' && bareProvisionalId(r.id).endsWith(dateOf(r)));
  const spare = pick('another act than the dated record', (r) => r !== dated && r.act !== dated.act);
  const less = runPending.filter((r) => r !== spare);
  // (a) A re-dated record (committed under the printed date, which the corrections change) is listed apart,
  // its new id on the stem of the new date; one that would land on another stem throws.
  {
    const was = `${bareProvisionalId(dated.id).slice(0, -dateOf(dated).length)}1000-01-01`;
    const committed = less.map((r) => (r === dated ? { ...r, id: was } : r));
    const st = stateOf(committed, new Set([was]));
    if (st.redated.length !== 1 || st.redated[0]!.from !== was || st.redated[0]!.to.join() !== dated.id || st.renumbered.some((x) => x.from === was)) {
      throw new Error('pending check self-test (re-dated): the re-dated record is not listed apart on its new date\'s stem');
    }
    const elsewhere = `mag:self-test/other-stem-1000-01-01`;
    throws('re-dated onto another stem', less.map((r) => (r === dated ? { ...r, id: elsewhere } : r)), runPending, /^pending check: the re-dated \S+ would take another stem than /, new Set([elsewhere]));
    // (b) A cross-stem id the corrections did not re-date still throws, whatever else is re-dated.
    throws('cross-stem, not re-dated', committed, runPending, otherStem, new Set(['mag:self-test/another-record']));
  }
  // (c) Two records of one stem whose ids the run swaps between their acts: each id is kept by the other
  // act, and both are listed as renumbered, not passed as kept.
  {
    const pair = runPending.filter((r) => r.idStatus === 'provisional' && r !== spare);
    const byStem = new Map<string, PendingRecord[]>();
    for (const r of pair) byStem.set(bareProvisionalId(r.id), [...(byStem.get(bareProvisionalId(r.id)) ?? []), r]);
    const group = [...byStem.values()].find((g) => g.length >= 2 && g[0]!.act !== g[1]!.act);
    if (group === undefined) throw new Error('pending self-test: no record of shape two provisional records of one stem on two acts to test on');
    const [x, y] = [group[0]!, group[1]!];
    const swapped = less.map((r) => (r === x ? { ...r, id: y.id } : r === y ? { ...r, id: x.id } : r));
    const st = stateOf(swapped);
    const listed = new Map(st.renumbered.map((z) => [z.from, z.to.join()]));
    if (listed.get(x.id) !== y.id || listed.get(y.id) !== x.id) throw new Error('pending check self-test (cross-act swap): the swapped ids are not listed as renumbered');
  }
  const prov = pick('provisional', (r) => r.idStatus === 'provisional');
  // A harvest that wrote every record: nothing to add, so no pending state (the plain state's check then applies).
  throws('nothing added', runPending, runPending, 'null');
  // A committed provisional id on another stem than the run gives its act.
  throws('wrong stem', runPending.map((r) => (r === prov ? { ...r, id: `${prov.id}x-1` } : r)), runPending, otherStem);
  // One act committed twice: the second record has no new id to take.
  throws('duplicate', [...runPending, { ...prov, id: `${bareProvisionalId(prov.id)}-99` }], runPending, /^pending check: the committed \S+ has no new id to take on its act /);
  // One record committed twice under its own id (a harvest that wrote it twice): each copy keeps the id, so
  // only the count of the act's records tells them apart -- more committed than the run creates.
  const once = less.find((r) => runPending.filter((x) => x.act === r.act).length === 1);
  if (once === undefined) throw new Error('pending self-test: no record of shape the only record of its act to test on');
  throws('more committed than created', [...less, once], runPending, /^pending check: 2 committed records of the act .*, and the run creates 1$/);
  // A harvest that wrote the new records but skipped a renumbering (a bare id where the run gives `-1`): nothing to add, so not pending.
  const suffixed = pick('provisional, its id ending in -1', (r) => r.idStatus === 'provisional' && r.id.endsWith('-1'));
  throws('skipped renumbering', runPending.map((r) => (r === suffixed ? { ...r, id: bareProvisionalId(r.id) } : r)), runPending, 'null');
  // A minted id that moved: not pending.
  const minted = pick('minted', (r) => r.idStatus === 'minted');
  throws('minted moved', runPending.map((r) => (r === minted ? { ...r, id: `${minted.id}-moved` } : r)), runPending, 'null');
}
const redatedIds = new Set(remapped.moved.filter((m) => m.from.split('|').slice(-2, -1)[0] !== m.to.split('|').slice(-2, -1)[0]).map((m) => m.id));
const pendingRaw = pendingState(committedPending, runPending, redatedIds);
const createdById = new Map(now.creation.created.map((c) => [c.record.id, c]));
const pending = pendingRaw === null ? null : {
  renumbered: pendingRaw.renumbered,
  redated: pendingRaw.redated,
  added: pendingRaw.added.map((r) => createdById.get(r.id)!).sort((a, b) => refOrder(a.entry, b.entry)),
};
const reproducedBy: 'comparison' | 'plain' | 'pending' | null = sameIds(bornIds, beforeIds) ? 'comparison' : sameIds(bornIds, nowIds) ? 'plain' : pending !== null ? 'pending' : null;
if (reproducedBy === null) {
  const bornSet = new Set(bornIds);
  const diff = (ids: string[]) => { const s = new Set(ids); return `${ids.filter((id) => !bornSet.has(id)).slice(0, 10).join(', ') || 'none'} only in the run, ${bornIds.filter((id) => !s.has(id)).slice(0, 10).join(', ') || 'none'} only in data/`; };
  throw new Error(`neither run reproduces the committed Acta-born records, the common declarations excluded (${bornIds.length} committed): the comparison run creates ${beforeIds.length} (${diff(beforeIds)}); the plain run creates ${nowIds.length} (${diff(nowIds)})`);
}
// After the harvest, the comparison run's records are still all committed, and the new records are
// exactly the committed ones it does not create: the plain run adds, and moves or drops nothing.
if (reproducedBy === 'plain') {
  const bornSet = new Set(bornIds);
  const beforeSet = new Set(beforeIds);
  const missing = beforeIds.filter((id) => !bornSet.has(id));
  if (missing.length) throw new Error(`the comparison run creates ${missing.length} records not committed: ${missing.slice(0, 10).join(', ')}`);
  const added = bornIds.filter((id) => !beforeSet.has(id));
  const freshIds = fresh.map((c) => c.record.id).sort();
  if (!sameIds(added, freshIds)) throw new Error(`the committed records beyond the comparison run's (${added.length}) are not the plain run's new ones (${freshIds.length})`);
}

const nowFlagKeys = (fs: ActaFlag[]) => new Set(fs.map((f) => `${runKey(f.entry)}|${f.reason}`));
const beforeFlags = nowFlagKeys(before.creation.flagged);
const newFlags = now.creation.flagged.filter((f) => !beforeFlags.has(`${runKey(f.entry)}|${f.reason}`))
  .sort((a, b) => refOrder(a.entry, b.entry) || cmp(a.reason, b.reason) || cmp(a.record.id, b.record.id));
const addressHeld = now.creation.held.filter((h) => isAddressEntry(h.entry))
  .sort((a, b) => refOrder(a.entry, b.entry) || cmp(a.reason, b.reason));
const addressHeldEntries = new Set(addressHeld.map((h) => runKey(h.entry)));
// Holds of other entries the plain run makes and the comparison run did not (the in-run guard reading the new records).
const beforeHeldKeys = new Set(before.creation.held.map((h) => `${runKey(h.entry)}|${h.reason}`));
const otherNewlyHeld = now.creation.held.filter((h) => !isAddressEntry(h.entry) && !beforeHeldKeys.has(`${runKey(h.entry)}|${h.reason}`))
  .sort((a, b) => refOrder(a.entry, b.entry) || cmp(a.reason, b.reason));

/** What the plain run does with an entry: the id it writes, the reasons it holds it, or the record it matches. */
const nowCreatedBy = new Map(now.creation.created.map((c) => [runKey(c.entry), c]));
const nowHeldBy = new Map<string, ActaHoldRow[]>();
for (const h of now.creation.held) nowHeldBy.set(runKey(h.entry), [...(nowHeldBy.get(runKey(h.entry)) ?? []), h]);
const nowMatchedBy = new Map(now.acta.result.matches.map((m) => [runKey(m.entry), m]));
/**
 * The plain run's entries are the join's, as corrected (correctedEntries) and re-pointed (citedAt): an entry
 * is looked up by the key of the entry the join reads (`effective`), whichever form the caller holds -- the
 * parsed entry, or one already corrected (both steps are idempotent: a correction fires only on the printed
 * date, a re-pointing only on the page it re-points from). Before, a parsed entry the join had re-dated read
 * "not reached" (CodeRabbit, PR #83, third review).
 */
const outcome = (e: ActaEntry): string => {
  const k = runKey(effective(e));
  const c = nowCreatedBy.get(k);
  if (c !== undefined) return `created ${code(c.record.id)}`;
  const hs = nowHeldBy.get(k);
  if (hs !== undefined) return `held: ${[...new Set(hs.map((h) => h.reason))].join(', ')}`;
  const m = nowMatchedBy.get(k);
  if (m !== undefined) return `matched ${code(m.documentId)}`;
  return 'not reached';
};
/** An entry as the join corrects it: the curated rows, then the ditto-chain confirmation (match.ts correctedEntries), which reads the whole run. */
const correctedOf = ((raw: ActaEntry[]) => { const out = correctedEntries(raw); return new Map(raw.map((e, i) => [e, out[i]!])); })(now.acta.entries);
const corrected = (e: ActaEntry) => correctedOf.get(e) ?? correctedEntry(e);
/** The entry the join reads: corrected, then re-pointed (match.ts matchActa); a reprint keeps its corrected form. */
const effective = (e: ActaEntry) => citedAt(corrected(e)).entry;
/** A hold of the in-run guard's possible-identity rule (create.ts IN_RUN_DATE_NOTE). */
const isInRunDateHold = (h: ActaHoldRow) => h.reason === 'possible-identity' && h.note.startsWith(IN_RUN_DATE_NOTE);
/** The title the creator gives an entry's record (toActaDocument), by which a held candidate is traced to its entry. */
const recordTitle = (e: ActaEntry) => (e.series === 'ASS' ? e.description.trim() || (e as AssEntry).opening.trim() : actaTitle(e));
const heldByDateTitle = new Map<string, ActaEntry[]>();
for (const h of now.creation.held) {
  const k = `${h.entry.date}|${recordTitle(h.entry)}`;
  if (!(heldByDateTitle.get(k) ?? []).some((e) => runKey(e) === runKey(h.entry))) heldByDateTitle.set(k, [...(heldByDateTitle.get(k) ?? []), h.entry]);
}
/** Whether a held candidate (held, not minted) is an entry of the address categories or ACTA_CREATE_AS; throws where it traces to no held entry, or to entries that disagree. */
const heldIsAddress = (c: ActaCandidate): boolean => {
  const es = heldByDateTitle.get(`${c.date}|${c.title}`) ?? [];
  if (!es.length) throw new Error(`the held candidate ${c.id} (${c.date}, ${c.title}) traces to no held entry of the run`);
  const kinds = new Set(es.map(isAddressEntry));
  if (kinds.size > 1) throw new Error(`the held candidate ${c.id} (${c.date}) traces to entries of and outside the address categories`);
  return es.some(isAddressEntry);
};
/** An in-run hold by its candidates: other address entries only, held entries of another category among them, or a pinned record of the run among them. */
const inRunKind = (h: ActaHoldRow): 'address' | 'other-held' | 'pinned' =>
  h.candidates.some((c) => !heldCandidate(c, now.finalIds)) ? 'pinned' : h.candidates.every(heldIsAddress) ? 'address' : 'other-held';

p('# The *Acta*\'s homilies, sermons and allocutions, measured before they are applied');
p();
p(`Generated by \`tools/acta-addresses-report.ts\` from the index fixtures, the pins (\`${ACTA_PINS_PATH}\`) and the shelf records of the committed \`data/documents/\` (the *Acta*-born records set aside: the harvest builds them afresh). It measures what creating the index's ${ADDRESS_LIST.map((c) => `*${c}*`).join(', ')}, and the ${Object.keys(ACTA_CREATE_AS).length} entries ACTA_CREATE_AS creates under another class than their heading's (§10: the Lenten addresses under *Hortationes*, the journeys' homilies under *Itinera Apostolica*), would do (homilies and addresses spec §5.3), for the owner's rulings of §5.6. ${reproducedBy === 'comparison' ? 'Nothing here is committed to `data/`.' : reproducedBy === 'pending' ? 'The owner ruled (spec §5.7) and a harvest applied the rulings; the code has moved on since (§0 lists what the next harvest writes), and the report reads the plain run as that harvest will write it, a *new* record being defined against the comparison run, not against the pins.' : 'The owner ruled (spec §5.7) and the harvest applied the rulings; the report reads the same before and after that harvest but for §0, a *new* record being defined against the comparison run, not against the pins.'}`);
p();
p(`The **plain run** is the next harvest: the join (which runs no class rule for ${CATS}, so their entries reach the creator unmatched unless an ACTA_MATCH_OVERRIDES row joins them), the pin transfer, the creator and the collision and ordinal passes. The **comparison run** is the harvest as it stood before the spec: the join skips ${CATS} as not harvested (\`noCreateOnly\`) and the creator holds the ACTA_CREATE_AS entries (\`withoutAddresses\`, note *${ADDRESSES_OFF_NOTE}*). A **new** record is one the plain run creates and the comparison run does not; the ids are the ones the harvest would write, after the collision and ordinal passes. ${HELD_NOT_MINTED[0]!.toUpperCase()}${HELD_NOT_MINTED.slice(1)}.`);
p();

p('## 0. The committed data is reproduced');
p();
p(`- *Acta*-born records in the committed \`data/documents/\`, excluding common declarations (both runs read the index without their route, \`withoutDeclarations\`): ${bornIds.length}. Created by the comparison run: ${beforeIds.length}; by the plain run: ${nowIds.length}.`);
if (reproducedBy === 'pending') {
  p(`- **Pending the next harvest:** the code has moved on since the data was harvested (the *Acta*'s deferred addresses spec, 2026-12-26). Every committed *Acta*-born record's act (reference, date and genre), the common declarations excluded, is created by the plain run; the plain run adds **${pending!.added.length} records** the next harvest writes, and renumbers ${pending!.renumbered.length} provisional id${pending!.renumbered.length === 1 ? '' : 's'}, a stem having gained a member (the spec's constraints: listed, never silent): ${pending!.renumbered.map((r) => `${code(r.from)} → ${r.to.map(code).join(' or ')}`).join('; ') || 'none'}. The added records, by category: ${[...count(pending!.added, (c) => catId(c.entry))].sort((a, b) => cmp(a[0], b[0])).map(([k, n]) => `${md(k)} ${n}`).join(', ')}.`);
  {
    // The added records an ACTA_CREATE_AS row creates, by id (the deferred addresses, Task 4b): each
    // is listed, as the renumbered ids are, so a row's effect on the data is never silent.
    const byRow = pending!.added.filter((c) => createAsRow(c.entry) !== undefined)
      .sort((a, b) => a.entry.year - b.entry.year || a.entry.page - b.entry.page);
    p(`- **Added by ACTA_CREATE_AS** (§10): ${byRow.length} of the added records, each an entry a row creates under another class than its heading's: ${byRow.map((c) => `${code(curationKey(c.entry))} → ${code(c.record.id)} (\`${createAsRow(c.entry)!.genre}\`, ${c.entry.date})`).join('; ') || 'none'}.`);
  }
  {
    // The entries the parser dates through a journey's dated line with no words (index.ts
    // `wordless`, the deferred addresses, Task 4b fix round): before it, their dittos inherited
    // the date of the entries before the journey's heading. Each is listed with what the plain
    // run does with it, and whether its record is committed (a committed id that moves is listed).
    const born = new Set(bornIds);
    const through = now.acta.entries.filter((e) => e.series === 'AAS' && e.dateFromWordless !== undefined)
      .sort((a, b) => a.year - b.year || a.page - b.page);
    const committedHere = through.filter((e) => { const c = nowCreatedBy.get(runKey(e)); return c !== undefined && born.has(c.record.id); });
    p(`- **Dated through a journey's wordless line** (index.ts: a dated line with no words but its page, under *Itinera Apostolica*, sets the date its dittos inherit): ${through.length} entries, of which ${committedHere.length} carry a committed id${committedHere.length ? ` (${committedHere.map((e) => code(nowCreatedBy.get(runKey(e))!.record.id)).join(', ')})` : ''}: ${through.map((e) => `${citeRef(e)} ${corrected(e).date} (through \`${e.dateFromWordless}\`) ${outcome(e)}`).join('; ')}.`);
  }
  p(`- **Re-dated** (ACTA_INDEX_CORRECTIONS, the ditto-chain confirmation; ids are draft): ${pending!.redated.length} committed record${pending!.redated.length === 1 ? ' carries' : 's carry'} the date the index prints where the volume dates the act otherwise; the next harvest writes the volume's date and the id takes its stem: ${pending!.redated.map((r) => `${code(r.from)} → ${r.to.map(code).join(' or ')}`).join('; ') || 'none'}.`);
  p(`- **Reference corrected** (ACTA_PAGE_CORRECTIONS): ${referenceCorrected.length} committed record${referenceCorrected.length === 1 ? ' cites' : 's cite'} the page the index prints where the volume opens the act at another; the next harvest writes the corrected reference and the re-pin moves the pin: ${referenceCorrected.map((r) => `${code(r.id)} ${r.from.series} ${r.from.volume} (${r.from.year}) ${r.from.page} → ${r.to.page}`).join('; ') || 'none'}.`);
}
p(reproducedBy === 'pending' ? '- The rest of this report reads the plain run as the next harvest will write it.'
  : reproducedBy === 'comparison'
  ? '- **Reproduced by the comparison run:** its created ids equal the committed *Acta*-born ids, excluding common declarations, by count and by id: the harvest stands as before the spec (the generator throws where neither run reproduces them).'
  : '- **Reproduced by the plain run:** its created ids equal the committed *Acta*-born ids, excluding common declarations, by count and by id: the harvest has applied the spec, and the new records below are committed and pinned. Every id the comparison run creates is committed, and the committed ids it does not create are exactly the plain run\'s new records (the generator throws where neither run reproduces them, or where either of these fails).');
p(`- Shelf records read: ${now.docs.length}. Pins: ${pins.length}.`);
p();

p('## 1. Totals');
p();
const freshMinted = fresh.filter((c) => c.record.idStatus === 'minted').length;
const freshProvisional = fresh.length - freshMinted;
p(`- Created by the plain run: ${now.creation.created.length} — ${recreated.length} re-created (created by both runs), **${fresh.length} new** (${freshMinted} minted, ${freshProvisional} provisional). Of the new, ${fresh.length - freshNotAddress.length} are entries of ${CATS} or ACTA_CREATE_AS, ${freshNotAddress.length} other entries.`);
p(`- Records the comparison run creates and the plain run does not: ${lostCreated.length}.${lostCreated.length ? ` (${lostCreated.map((c) => `${citeRef(c.entry)} ${code(c.record.id)}: ${outcome(c.entry)}`).join('; ')})` : ''}`);
p(`- Held by the plain run: ${now.creation.held.length} rows on ${new Set(now.creation.held.map((h) => runKey(h.entry))).size} entries; of these, ${addressHeld.length} rows on ${addressHeldEntries.size} entries of ${CATS} or ACTA_CREATE_AS (§2). Holds of other entries the comparison run did not make: ${otherNewlyHeld.length}. Held by the comparison run: ${before.creation.held.length} rows.`);
p(`- Flags on pinned records: ${now.creation.flagged.length} by the plain run (${now.creation.flagged.filter(isReviewFirstFlag).length} §4.1, ${now.creation.flagged.filter((f) => !isReviewFirstFlag(f)).length} §4.2 of the ungated report's split), ${before.creation.flagged.length} by the comparison run; new flags: ${newFlags.length} (§1.4).`);
const createAsCreated = now.creation.created.filter((c) => createAsRow(c.entry) !== undefined);
p(`- ACTA_CREATE_AS rows: ${Object.keys(ACTA_CREATE_AS).length}; created by the plain run: ${createAsCreated.length} (§10).`);
p();
p('### 1.1 New records per issuer and category');
p();
const popes = [...new Set(fresh.map((c) => c.record.issuerId))].sort(byPope);
const freshCats = [...new Set(fresh.map((c) => catId(c.entry)))].sort();
p(`| Issuer | ${freshCats.map(md).join(' | ')} | Minted | Provisional | New records |`);
p(`|---|${freshCats.map(() => '---:').join('|')}|---:|---:|---:|`);
let tableTotal = 0;
for (const pope of popes) {
  const of = fresh.filter((c) => c.record.issuerId === pope);
  tableTotal += of.length;
  p(`| ${code(pope)} | ${freshCats.map((k) => of.filter((c) => catId(c.entry) === k).length).join(' | ')} | ${of.filter((c) => c.record.idStatus === 'minted').length} | ${of.filter((c) => c.record.idStatus !== 'minted').length} | ${of.length} |`);
}
p(`| **Total** | ${freshCats.map((k) => fresh.filter((c) => catId(c.entry) === k).length).join(' | ')} | ${freshMinted} | ${freshProvisional} | ${fresh.length} |`);
if (tableTotal !== fresh.length) throw new Error(`the per-issuer table totals ${tableTotal}, not the ${fresh.length} new records`);
p();
{
  // A synod's own acts (issuerType `synod`, ACTA_SYNOD_ACTS) are rows of their own: issued by the synod, not the pope (PR #88's second review).
  const synodFresh = fresh.filter((c) => c.record.issuerType === 'synod');
  p(`The per-issuer rows total ${tableTotal}, the new count (the generator throws where they differ)${synodFresh.length ? `: ${tableTotal - synodFresh.length} of the popes and ${synodFresh.length} of ${new Set(synodFresh.map((c) => c.record.issuerId)).size} synods (\`syn:\`, the synods' own acts of their sections, created by ACTA_SYNOD_ACTS rows)` : ''}.`);
}
p();
p(`### 1.2 Every entry of ${CATS}, by outcome`);
p();
p('Every row reconciles: matched + new + re-created + held = index entries (the generator throws on a row that does not). A row is the pope\'s part of the index the entries are printed in: a synod section is read under the volume\'s pope, and its *New* count includes the synod\'s own acts, created under the synod (§1.1).');
p();
p('| Category | Pope\'s part | Index entries | Matched | New | Re-created | Held |');
p('|---|---|---:|---:|---:|---:|---:|');
{
  const matched = new Set(now.acta.result.matches.map((m) => lineKey(m.entry)));
  const heldLines = new Set(now.creation.held.map((h) => lineKey(h.entry)));
  const row = (es: ActaEntry[], label: string) => {
    const set = new Set(es.map(lineKey));
    if (set.size !== es.length) throw new Error(`two index entries of ${label} share a volume and a printed line`);
    const created = now.creation.created.filter((c) => set.has(lineKey(c.entry)));
    const r = {
      // A dossier line (ACTA_DOSSIER_ACTS) creates several acts from one entry: the row counts the entry once.
      entries: es.length, matched: es.filter((e) => matched.has(lineKey(e))).length, fresh: new Set(created.filter(isNew).map((c) => lineKey(c.entry))).size,
      recreated: new Set(created.filter((c) => !isNew(c)).map((c) => lineKey(c.entry))).size, held: es.filter((e) => heldLines.has(lineKey(e))).length,
    };
    if (r.matched + r.fresh + r.recreated + r.held !== r.entries) {
      throw new Error(`${label} does not reconcile: ${r.matched} + ${r.fresh} + ${r.recreated} + ${r.held} != ${r.entries}`);
    }
    return `${r.entries} | ${r.matched} | ${r.fresh} | ${r.recreated} | ${r.held}`;
  };
  for (const cat of ADDRESS_LIST) {
    const es = now.acta.entries.filter((e) => catId(e) === cat);
    for (const pope of [...new Set(es.map((e) => e.pope))].sort()) p(`| ${cat} | ${md(pope)} | ${row(es.filter((e) => e.pope === pope), `${cat}, ${pope}`)} |`);
    p(`| **${cat}** | **all** | ${row(es, cat)} |`);
  }
}
p();
p('### 1.3 Held entries and flags by reason');
p();
p(`*Address entries* are the plain run's holds of ${CATS} and ACTA_CREATE_AS; an entry can be held under more than one reason.`);
p();
{
  const nowBy = count(now.creation.held, (h) => h.reason);
  const beforeBy = count(before.creation.held, (h) => h.reason);
  const addrBy = count(addressHeld, (h) => h.reason);
  p('| Reason | Plain run | Comparison run | Address entries (plain run) |');
  p('|---|---:|---:|---:|');
  for (const r of [...new Set([...nowBy.keys(), ...beforeBy.keys()])].sort()) p(`| ${r} | ${nowBy.get(r) ?? 0} | ${beforeBy.get(r) ?? 0} | ${addrBy.get(r) ?? 0} |`);
  p(`| **Total** | ${now.creation.held.length} | ${before.creation.held.length} | ${addressHeld.length} |`);
  p();
  const fl = (fs: ActaFlag[], first: boolean) => count(fs.filter((f) => isReviewFirstFlag(f) === first), (f) => f.reason);
  const n1 = fl(now.creation.flagged, true), n2 = fl(now.creation.flagged, false), b1 = fl(before.creation.flagged, true), b2 = fl(before.creation.flagged, false);
  p('| Flag reason | Plain §4.1 | Plain §4.2 | Comparison §4.1 | Comparison §4.2 |');
  p('|---|---:|---:|---:|---:|');
  for (const r of [...new Set([...now.creation.flagged, ...before.creation.flagged].map((f) => f.reason))].sort()) {
    p(`| ${r} | ${n1.get(r) ?? 0} | ${n2.get(r) ?? 0} | ${b1.get(r) ?? 0} | ${b2.get(r) ?? 0} |`);
  }
  p();
}
p(`### 1.4 New flags (${newFlags.length})`);
p();
if (newFlags.length) {
  const byGenre = count(newFlags, (f) => `${genreOf(f.record)}\u0000${isReviewFirstFlag(f) ? '§4.1' : '§4.2'}`);
  p('By the flagged record\'s genre:');
  p();
  p('| Genre | Split | New flags |');
  p('|---|---|---:|');
  for (const k of [...byGenre.keys()].sort((a, b) => (byGenre.get(b)! - byGenre.get(a)!) || cmp(a, b))) {
    const [g, sp] = k.split('\u0000') as [string, string];
    p(`| ${md(g)} | ${sp} | ${byGenre.get(k)} |`);
  }
  p();
  p('| Reference | Id | Check | Split | Candidates | Note |');
  p('|---|---|---|---|---|---|');
  for (const f of newFlags) p(`| ${citeRef(f.entry)} | ${code(f.record.id)} | ${f.reason} | ${isReviewFirstFlag(f) ? '§4.1' : '§4.2'} | ${cands(now, f.candidates)} | ${md(f.note)} |`);
} else p('None: every flag of the plain run is raised by the comparison run too.');
p();
{
  const minted = fresh.filter((c) => c.record.idStatus === 'minted');
  p(`### 1.5 New minted records (${minted.length})`);
  p();
  p(`Ruling 1 gives an AAS entry of ${CATS} a provisional id; a minted new record is an ASS entry, whose incipit is the scanner's (assIncipit), or an AAS one an ACTA_ADDRESS_INCIPITS row names.`);
  p();
  p('| Reference | Id | Category | Index line |');
  p('|---|---|---|---|');
  for (const c of minted) p(`| ${citeRef(c.entry)} | ${code(c.record.id)} | ${md(catId(c.entry))} | ${line(c.entry)} |`);
  p();
}
if (otherNewlyHeld.length) {
  p(`### 1.6 Holds of other entries the comparison run did not make (${otherNewlyHeld.length})`);
  p();
  p('| Reference | Category | Reason | Candidates | Note |');
  p('|---|---|---|---|---|');
  for (const h of otherNewlyHeld) p(`| ${citeRef(h.entry)} | ${md(catId(h.entry))} | ${h.reason} | ${cands(now, h.candidates)} | ${md(h.note)} |`);
  p();
}

{
  // §1.7 -- what rule A releases: the plain run against the same run with the possible-identity rules as before the rule.
  const keysOf = (r: Run) => new Set(r.creation.created.map((c) => runKey(c.entry)));
  const withA = keysOf(now), withoutA = keysOf(noRuleA);
  const released = now.creation.created.filter((c) => !withoutA.has(runKey(c.entry))).sort((a, b) => refOrder(a.entry, b.entry));
  const lost = noRuleA.creation.created.filter((c) => !withA.has(runKey(c.entry))).sort((a, b) => refOrder(a.entry, b.entry));
  const releasedOther = released.filter((c) => !isAddressEntry(c.entry));
  const heldBy = new Map<string, ActaHoldRow[]>();
  for (const h of noRuleA.creation.held) heldBy.set(runKey(h.entry), [...(heldBy.get(runKey(h.entry)) ?? []), h]);
  const flagKeys = (r: Run) => new Set(r.creation.flagged.map((f) => `${runKey(f.entry)}|${f.reason}`));
  const flagsWithA = flagKeys(now);
  const unflagged = noRuleA.creation.flagged.filter((f) => !flagsWithA.has(`${runKey(f.entry)}|${f.reason}`));
  p(`### 1.7 What rule A releases (${released.length})`);
  p();
  p(`The plain run against the same run with the possible-identity rules as they stood before the owner's rule A (spec §5.7; \`withoutRuleA\`, for this measure only). Entries the rule releases: ${released.length}, of which ${released.length - releasedOther.length} of ${CATS} or ACTA_CREATE_AS and **${releasedOther.length} of other categories**. Entries the run without the rule creates and the plain run does not: ${lost.length}. Flags the rule removes from pinned records: ${unflagged.length}.`);
  // The homilies cross-match's release (tools/src/crossmatch/release.ts) moves this count: a released line the run
  // without the rule holds, and each same-day partner the in-run guard holds there beside it (a hold whose candidate is
  // the released line's reference).
  const corroborated = released.filter((c) => c.notes.some((n) => n.startsWith(CORROBORATED_NOTE)));
  const corroboratedRefs = new Set(corroborated.map((c) => actaRefOf(c.record)).filter((r): r is string => r !== undefined));
  const partners = released.filter((c) => !corroborated.includes(c)
    && (heldBy.get(runKey(c.entry)) ?? []).some((h) => h.candidates.some((x) => x.actaRef !== undefined && corroboratedRefs.has(x.actaRef))));
  const nOf = (n: number, one: string) => `${n} ${one}${n === 1 ? '' : 's'}`;
  if (corroborated.length) {
    p();
    p(`The release of the lines vatican.va's homilies shelf corroborates moves the count by ${corroborated.length + partners.length}: the ${nOf(corroborated.length, 'released line')} (${corroborated.map((c) => citeRef(c.entry)).join(', ')}), which the run without the rule holds, and ${nOf(partners.length, 'same-day partner')} the in-run guard would hold beside ${corroborated.length === 1 ? 'it' : 'them'} there (${partners.map((c) => citeRef(c.entry)).join(', ') || 'none'}).`);
  }
  p();
  if (releasedOther.length) {
    p('The released entries of other categories, with the holds the run without the rule made:');
    p();
    p('| Reference | Category | Id | Index line | Held without rule A | Candidates |');
    p('|---|---|---|---|---|---|');
    for (const c of releasedOther) {
      const hs = heldBy.get(runKey(c.entry)) ?? [];
      p(`| ${citeRef(c.entry)} | ${md(catId(c.entry))} | ${code(c.record.id)} | ${line(c.entry)} | ${[...new Set(hs.map((h) => h.reason))].join(', ') || '—'} | ${hs.map((h) => cands(noRuleA, h.candidates)).join('; ') || '—'} |`);
    }
    p();
  }
}

p('## 2. Held, by reason');
p();
p(`The plain run's ${addressHeld.length} holds of ${CATS} and ACTA_CREATE_AS, by reason (§1.3 gives the counts). The *possible-identity* holds are broken down by the candidates' genre and shelf (review focus 1): a same-date record of the pope that prints no incipit, or of the genre, which only the texts can tell from the entry.`);
p();
/** A candidate's genre and shelf, looked up in the plain run's records. */
const shelfOf = (c: ActaCandidate): string => {
  const d = now.byCandidateKey.get(candidateKey(c));
  if (d === undefined) return HELD_NOT_MINTED_MARK;
  const s = d.source?.shelf ?? '(none)';
  return isActaShelf(s) ? `${s.split('/')[0]} (Acta-born)` : s;
};
const candGenre = (c: ActaCandidate) => genreOf(c);
const pi = addressHeld.filter((h) => h.reason === 'possible-identity');
{
  const byGS = count(pi.flatMap((h) => [...new Set(h.candidates.map((c) => `${candGenre(c)}\u0000${shelfOf(c)}`))]), (x) => x);
  p(`### 2.1 *possible-identity* (${pi.length}), by candidate genre and shelf`);
  p();
  p('A hold with several candidates counts once under each distinct genre and shelf among them.');
  p();
  p('| Candidate genre | Candidate shelf | Holds |');
  p('|---|---|---:|');
  for (const k of [...byGS.keys()].sort((a, b) => (byGS.get(b)! - byGS.get(a)!) || cmp(a, b))) {
    const [g, s] = k.split('\u0000') as [string, string];
    p(`| ${md(g)} | ${md(s)} | ${byGS.get(k)} |`);
  }
  p();
  const inRun = pi.filter(isInRunDateHold);
  const byKind = count(inRun, inRunKind);
  const otherHeld = inRun.filter((h) => inRunKind(h) === 'other-held');
  p(`By guard: ${pi.length - inRun.length} by the shelf guard (a same-date shelf record of the pope, of the entry's genre by rule A); ${inRun.length} by the in-run guard (another entry of the run on the date, one of the two printing no incipit; by rule A, spec §5.7, never two entries of ${CATS}, nor one of them and a record of another genre). Of the in-run holds, by their candidates: ${byKind.get('address') ?? 0} against other held entries of ${CATS} or ACTA_CREATE_AS only; ${byKind.get('other-held') ?? 0} against held entries of other categories among them (every candidate *held, not minted*, one at least outside the address categories); ${byKind.get('pinned') ?? 0} against a pinned *Acta*-born record of the run among them (which is kept and flagged, §1.4).`);
  p();
  if (otherHeld.length) {
    p('The in-run holds against held entries of other categories:');
    p();
    p('| Reference | Date | Category | Index line | Candidates |');
    p('|---|---|---|---|---|');
    for (const h of otherHeld) p(`| ${citeRef(h.entry)} | ${h.entry.date} | ${md(catId(h.entry))} | ${line(h.entry)} | ${cands(now, h.candidates)} |`);
    p();
  }
  p('Up to 5 examples per candidate genre, by reference:');
  p();
  p('| Candidate genre | Reference | Date | Category | Index line | Candidates |');
  p('|---|---|---|---|---|---|');
  const genres = [...new Set(pi.flatMap((h) => h.candidates.map(candGenre)))].sort();
  for (const g of genres) {
    for (const h of pi.filter((x) => x.candidates.some((c) => candGenre(c) === g)).slice(0, 5)) {
      p(`| ${md(g)} | ${citeRef(h.entry)} | ${h.entry.date} | ${md(catId(h.entry))} | ${line(h.entry)} | ${cands(now, h.candidates)} |`);
    }
  }
  p();
}
p('### 2.2 The other reasons');
p();
{
  const rest = addressHeld.filter((h) => h.reason !== 'possible-identity');
  const byR = count(rest, (h) => h.reason);
  for (const r of [...byR.keys()].sort()) {
    const rows = rest.filter((h) => h.reason === r);
    p(`#### ${r} (${rows.length})`);
    p();
    if (r === 'page-shared') { p('Listed by group in §7.'); p(); continue; }
    p('| Reference | Date | Category | Index line | Candidates | Note |');
    p('|---|---|---|---|---|---|');
    for (const h of rows) p(`| ${citeRef(h.entry)} | ${h.entry.date} | ${md(catId(h.entry))} | ${line(h.entry)} | ${cands(now, h.candidates)} | ${md(h.note)} |`);
    p();
  }
}

p('## 3. Heads to sort (ruling 1)');
p();
const headed = now.acta.entries.filter((e) => ADDRESS_CATEGORIES.has(catId(e)) && e.incipit !== null);
const heads = new Map<string, ActaEntry[]>();
for (const e of headed) heads.set(e.incipit!, [...(heads.get(e.incipit!) ?? []), e]);
const headOrder = [...heads.keys()].sort((a, b) => (heads.get(b)!.length - heads.get(a)!.length) || cmp(a, b));
p(`Every distinct head the parser reads as an incipit (\`entry.incipit\`) under ${CATS}: **${heads.size} heads on ${headed.length} entries**, by count, then head. By ruling 1 none is an incipit until a curated ACTA_ADDRESS_INCIPITS row names it one: the owner sorts them into true incipits (the opening words of the text) and the rest (occasions, addressees, journeys). One index line each, the first by reference.`);
p();
p('| Head | Entries | References | Index line |');
p('|---|---:|---|---|');
for (const h of headOrder) {
  const es = [...heads.get(h)!].sort(refOrder);
  p(`| *${md(h)}* | ${es.length} | ${es.map(citeRef).join('; ')} | ${line(es[0]!)} |`);
}
p();

p('## 4. Entries that may be no address, homily or sermon (ruling 2)');
p();
const KINDS: { kind: string; words: string[] }[] = [
  { kind: 'consistory', words: ['Consistorium', 'Provisio Ecclesiarum', 'Pallii', 'Camerariatus'] },
  { kind: 'press', words: ['Colloquium', 'diurnariis'] },
  { kind: 'excerpt', words: ['Ex allocutione'] },
  { kind: 'undelivered', words: ['paraverat', 'habendam'] },
];
const addressEntries = now.acta.entries.filter((e) => ADDRESS_CATEGORIES.has(catId(e))).sort(refOrder);
p(`A report filter, not a rule: an entry of ${CATS} is listed under a kind where its head or its description contains one of the kind's words, case ignored. A listed entry may well be an address; an unlisted one may not be. The owner rules kind by kind (create, or hold with a curated reason); the *plain run* column says what the creator would do today.`);
p();
for (const k of KINDS) {
  const re = new RegExp(k.words.map((w) => w.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')).join('|'), 'i');
  const es = addressEntries.filter((e) => re.test(`${e.incipit ?? ''} ${e.description}`));
  p(`### ${k.kind} (${es.length}): ${k.words.map((w) => `\`${w}\``).join(', ')}`);
  p();
  if (!es.length) { p('None.'); p(); continue; }
  p('| Reference | Date | Pope | Category | Index line | Plain run |');
  p('|---|---|---|---|---|---|');
  for (const e of es) p(`| ${citeRef(e)} | ${corrected(e).date} | ${md(e.pope)} | ${catId(e)} | ${line(e)} | ${outcome(corrected(e))} |`);
  p();
}

p('## 5. Ordinals (ruling 3)');
p();
{
  const freshRecords = new Set(fresh.map((c) => c.record));
  const stems = new Map<string, DocumentRecord[]>();
  for (const d of now.merged.filter((x) => x.idStatus === 'provisional')) {
    const s = bareProvisionalId(d.id);
    stems.set(s, [...(stems.get(s) ?? []), d]);
  }
  const withNew = [...stems.entries()].filter(([, g]) => g.some((d) => freshRecords.has(d)) && g.length > 1)
    .sort((a, b) => (b[1].length - a[1].length) || cmp(a[0], b[0]));
  const addrReached = [...now.creation.created.map((c) => c.entry), ...now.creation.held.map((h) => h.entry)]
    .filter((e, i, a) => isAddressEntry(e) && a.findIndex((x) => runKey(x) === runKey(e)) === i);
  const days = new Map<string, ActaEntry[]>();
  for (const e of addrReached) days.set(`${e.pope}|${e.date}`, [...(days.get(`${e.pope}|${e.date}`) ?? []), e]);
  const multi = [...days.values()].filter((g) => g.length > 1);
  const inMulti = multi.flat();
  const heldInRun = inMulti.filter((e) => (nowHeldBy.get(runKey(e)) ?? []).some(isInRunDateHold)).length;
  const createdInMulti = inMulti.filter((e) => nowCreatedBy.has(runKey(e))).length;
  const allCreated = multi.filter((g) => g.every((e) => nowCreatedBy.has(runKey(e)))).length;
  const noneCreated = multi.filter((g) => g.every((e) => !nowCreatedBy.has(runKey(e)))).length;
  p(`Same-day groups of ${CATS} and ACTA_CREATE_AS (one pope, one date, two or more entries reaching the creator): ${multi.length} groups, ${inMulti.length} entries, the largest of ${Math.max(0, ...multi.map((g) => g.length))}. By the owner's rule A (spec §5.7) two such entries on different pages are distinct acts, and the in-run guard holds neither against the other. Of these entries, ${createdInMulti} are created and ${inMulti.length - createdInMulti} held (${heldInRun} of them \`possible-identity\` by the in-run guard). Of the groups, ${allCreated} are created whole, ${noneCreated} held whole, and ${multi.length - allCreated - noneCreated} created in part. Page-ordered ordinals number the members of a stem that are created.`);
  p();
  p(`Provisional stems (genre and date) with more than one record and at least one new: ${withNew.length}. The 20 largest, every member in ordinal order (*Acta*-born records by page, then shelf records by title: ordinals.ts \`actaOrder\`):`);
  p();
  p('| Stem | Records | Id | Reference | Title |');
  p('|---|---:|---|---|---|');
  for (const [s, g] of withNew.slice(0, 20)) {
    const ord = (d: DocumentRecord) => (d.id === s ? 0 : Number(d.id.slice(s.length + 1)));
    const members = [...g].sort((a, b) => ord(a) - ord(b));
    for (const [i, d] of members.entries()) {
      p(`| ${i === 0 ? code(s) : ''} | ${i === 0 ? g.length : ''} | ${code(d.id)}${freshRecords.has(d) ? '' : ' (existing)'} | ${d.acta ? citeRef(d.acta) : '—'} | ${md(d.title)} |`);
    }
  }
  p();
  // Pushed stems: an existing record (a shelf record, or one both runs create) whose id differs between the runs.
  const existingIds = (r: Run) => {
    const m = new Map<string, string>();
    for (const [d, id] of r.committedId) m.set(`shelf|${id}`, d.id);
    for (const c of r.creation.created) m.set(`acta|${runKey(c.entry)}`, c.record.id);
    return m;
  };
  const b = existingIds(before), n = existingIds(now);
  const pushed = [...b.entries()].filter(([k, id]) => n.has(k) && n.get(k) !== id).sort((x, y) => cmp(x[1], y[1]));
  p(`### 5.1 Existing records whose id the new records move (${pushed.length})`);
  p();
  p('An existing record is a shelf record or one both runs create; it is pushed where its id after the collision and ordinal passes differs between the runs. Expected none: *Acta*-born records sort first in a page-ordered stem, and an existing stem\'s members are older *Acta*-born or shelf records. A non-empty table is a finding.');
  p();
  if (pushed.length) {
    p('| Comparison run | Plain run | Record |');
    p('|---|---|---|');
    for (const [k, id] of pushed) p(`| ${code(id)} | ${code(n.get(k)!)} | ${md(k.split('|').slice(1).join('|'))} |`);
  } else p('None.');
  p();
}

{
  // §5.2 -- the cross-volume case rule A lets through: one pope, one date, one category, created in more than one volume or part.
  const vol = (e: ActaEntry) => `${e.series} ${e.volume}${e.part ? `-${e.part}` : ''}`;
  const groups = new Map<string, ActaCreated[]>();
  // A synod's own act is no pope's address (PR #88's second review): outside the groups.
  for (const c of now.creation.created.filter((x) => isAddressEntry(x.entry) && x.record.issuerType !== 'synod')) {
    const k = `${c.record.issuerId}|${c.record.date}|${catId(c.entry)}`;
    groups.set(k, [...(groups.get(k) ?? []), c]);
  }
  const across = [...groups.values()].filter((g) => new Set(g.map((c) => vol(c.entry))).size > 1)
    .map((g) => [...g].sort((a, b) => refOrder(a.entry, b.entry)))
    .sort((a, b) => refOrder(a[0]!.entry, b[0]!.entry));
  p(`### 5.2 One pope, date and category created in more than one volume or part (${across.length} groups, ${across.reduce((n, g) => n + g.length, 0)} records)`);
  p();
  p('Rule A holds no two address entries of one date against each other where they begin on different pages, and pages of different volumes are different pages: an act a later volume prints again under the same date and heading is created twice unless an ACTA_REPRINTS row names it. Every such group of the plain run, each member with its index line:');
  p();
  if (across.length) {
    p('| Pope | Date | Category | Reference | Id | Index line |');
    p('|---|---|---|---|---|---|');
    for (const g of across) {
      for (const [i, c] of g.entries()) {
        p(`| ${i === 0 ? code(c.record.issuerId) : ''} | ${i === 0 ? c.record.date : ''} | ${i === 0 ? md(catId(c.entry)) : ''} | ${citeRef(c.entry)} | ${code(c.record.id)} | ${line(c.entry)} |`);
      }
    }
  } else p('None.');
  p();
}

p('## 6. Candidate joins (ruling 5)');
p();
{
  const isSeries = (d: DocumentRecord | undefined) => d?.series?.id === 'world-day-for-consecrated-life';
  const joinable = (c: ActaCandidate) => {
    const d = now.byCandidateKey.get(candidateKey(c));
    return d !== undefined && !isActaShelf(d.source?.shelf) && (d.genre === 'homily' || d.genre === 'discourse-address' || isSeries(d));
  };
  const rows = addressHeld.filter((h) => h.candidates.some(joinable));
  p(`Each hold of ${CATS} or ACTA_CREATE_AS whose candidate is a shelf record of the genre \`homily\` or \`discourse-address\`, or a member of the \`world-day-for-consecrated-life\` series: ${rows.length} rows on ${new Set(rows.map((h) => runKey(h.entry))).size} entries. The evidence an ACTA_MATCH_OVERRIDES row would quote: the override key, the index line, and the candidate's date, genre, shelf and title. A row already in ACTA_MATCH_OVERRIDES is marked.`);
  p();
  p('| Override key | Reference | Date | Index line | Reason | Candidate | Candidate date | Genre | Shelf | Candidate title |');
  p('|---|---|---|---|---|---|---|---|---|---|');
  for (const h of rows) {
    for (const c of h.candidates.filter(joinable)) {
      const d = now.byCandidateKey.get(candidateKey(c))!;
      const key = overrideKey(h.entry);
      p(`| ${code(key)}${key in ACTA_MATCH_OVERRIDES ? ' (row exists)' : ''} | ${citeRef(h.entry)} | ${h.entry.date} | ${line(h.entry)} | ${h.reason} | ${code(finalId(now, c))} | ${d.date} | ${genreOf(d)}${isSeries(d) ? ` (series ${d.series!.year})` : ''} | ${md(d.source?.shelf ?? '—')} | ${md(d.title)} |`);
    }
  }
  p();
}

p('## 7. Page-shared groups');
p();
{
  const shared = now.creation.held.filter((h) => h.reason === 'page-shared');
  const groups = [...new Set(shared.map((h) => pageKey(h.entry)))];
  const entriesAt = new Map<string, ActaEntry[]>();
  const seen = new Set<string>();
  const add = (e: ActaEntry) => {
    const k = runKey(e);
    if (seen.has(k) || !groups.includes(pageKey(e))) return;
    seen.add(k);
    entriesAt.set(pageKey(e), [...(entriesAt.get(pageKey(e)) ?? []), e]);
  };
  for (const m of now.acta.result.matches) add(m.entry);
  for (const c of now.creation.created) add(c.entry);
  for (const h of now.creation.held) add(h.entry);
  const sortedGroups = groups.sort((a, b) => refOrder(entriesAt.get(a)![0]!, entriesAt.get(b)![0]!));
  const beforeShared = new Set(before.creation.held.filter((h) => h.reason === 'page-shared').map((h) => runKey(h.entry)));
  p(`Every page the plain run holds \`page-shared\` (${sortedGroups.length} pages, ${shared.length} holds), with every entry of the run that cites it and what the run does with it. One page opens one act (rule 25) unless an ACTA_SHARED_PAGES row quotes the page: the owner rules each, a curated row where both acts are real, or a hold. *Held before* marks an entry the comparison run held \`page-shared\` too.`);
  p();
  p('| Page | Reference | Date | Category | Index line | Plain run |');
  p('|---|---|---|---|---|---|');
  for (const g of sortedGroups) {
    for (const [i, e] of [...entriesAt.get(g)!].sort(refOrder).entries()) {
      p(`| ${i === 0 ? code(g) : ''} | ${citeRef(e)} | ${e.date} | ${md(catId(e))} | ${line(e)} | ${outcome(e)}${beforeShared.has(runKey(e)) ? ' (held before)' : ''} |`);
    }
  }
  p();
}

p('## 8. Sibling headings (ruling 4)');
p();
{
  const addr = now.acta.entries.filter((e) => CORE.includes(catId(e))).map(corrected);
  const onDatePage = new Set(addr.map((e) => `${e.pope}|${e.date}|${e.series}|${e.volume}|${e.part ?? ''}|${e.page}`));
  const onDate = new Set(addr.map((e) => `${e.pope}|${e.date}`));
  const counterpart = (e: ActaEntry): 'page' | 'date' | 'none' =>
    onDatePage.has(`${e.pope}|${e.date}|${e.series}|${e.volume}|${e.part ?? ''}|${e.page}`) ? 'page' : onDate.has(`${e.pope}|${e.date}`) ? 'date' : 'none';
  const ruledIn = SIBLINGS.filter((h) => ADDRESS_CATEGORIES.has(h));
  const measured = SIBLINGS.filter((h) => !ADDRESS_CATEGORIES.has(h));
  /** The ruling that brought a sibling heading in. */
  const ruling = (h: string) => (h === ITINERA ? "the owner's ruling 4 of the deferred addresses (2026-12-26; §8.5)" : "the owner's ruling D (spec §5.7)");
  const byRuling = [...new Set(ruledIn.map(ruling))].map((r) => `${ruledIn.filter((h) => ruling(h) === r).map((h) => `*${h}*`).join(', ')} by ${r}`);
  p(`${ruledIn.length ? `Created, and counted among ${CATS} in the sections above: ${byRuling.join('; ')}. ` : ''}${measured.length ? `Measured, not created: ${measured.map((h) => `*${h}*`).join(', ')}, a follow-up. ` : ''}For each heading, its entries per pope and year, and how many share pope, date and page with an entry of ${CORE.map((c) => `*${c}*`).join(', ')} (the same act listed twice), and how many share only pope and date.`);
  p();
  p('| Heading | Pope | Year | Entries | Same date and page | Same date only | No counterpart |');
  p('|---|---|---|---:|---:|---:|---:|');
  const itinera: ActaEntry[] = [];
  for (const h of SIBLINGS) {
    const es = now.acta.entries.filter((e) => catId(e) === h).map(corrected);
    if (h === 'Itinera Apostolica') itinera.push(...es);
    const keys = [...new Set(es.map((e) => `${e.pope}\u0000${e.year}`))].sort((a, b) => {
      const [pa, ya] = a.split('\u0000'); const [pb, yb] = b.split('\u0000');
      return Number(ya) - Number(yb) || cmp(pa!, pb!);
    });
    for (const k of keys) {
      const [pope, year] = k.split('\u0000') as [string, string];
      const g = es.filter((e) => e.pope === pope && String(e.year) === year);
      p(`| ${md(h)} | ${md(pope)} | ${year} | ${g.length} | ${g.filter((e) => counterpart(e) === 'page').length} | ${g.filter((e) => counterpart(e) === 'date').length} | ${g.filter((e) => counterpart(e) === 'none').length} |`);
    }
    p(`| **${md(h)}** | **all** | | ${es.length} | ${es.filter((e) => counterpart(e) === 'page').length} | ${es.filter((e) => counterpart(e) === 'date').length} | ${es.filter((e) => counterpart(e) === 'none').length} |`);
  }
  p();
  /**
   * The pages a *Sollemnes canonizationes* line prints (ruling D: the homily at the homily's page): the parser
   * reads the line's last number. `homily page` where a `Homilia` page follows another (`Proclamatio 211
   * Homilia 212`), `shared page` where the two are one (`Proclamatio 290 II. Homilia 290`), `Proclamatio
   * only` where no `Homilia` is printed, `Proclamatio; Homilia on the next line, dropped` where the index prints
   * it on a line the parser drops (a curated entry quotes it), and `one page for the rite` where the line prints neither word.
   */
  const pagesPrinted = (e: ActaEntry): string => {
    // A homily the index gives no page of its own, curated at its page (ACTA_CURATED_ENTRIES).
    if (e.pageSource === 'curated') return 'homily page (curated entry)';
    const raw = e.raw.replace(/\s+/g, ' ');
    const at = raw.search(/Homilia/);
    if (at < 0) {
      if (!/Proclamatio/.test(raw)) return 'one page for the rite';
      // The index prints `Homilia N` on the next line, which the parser drops (1947:281, 1950:369, 1950:579): a
      // curated entry quotes the rite's lines and that one.
      const lines = e.raw.split('\n').map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => l !== '').join(' / ');
      const next = Object.values(ACTA_CURATED_ENTRIES).some((c) => c.indexLine.startsWith(`${lines} / Homilia`));
      return next ? 'Proclamatio; Homilia on the next line, dropped' : 'Proclamatio only';
    }
    const before = [...raw.slice(0, at).matchAll(/(?:Proclamatio|formula)[^\d]*(\d+)/g)].map((m) => Number(m[1]));
    return before.length && before[before.length - 1] === e.page ? 'shared page' : 'homily page';
  };
  const canon = now.acta.entries.filter((x) => catId(x) === 'Sollemnes canonizationes').map(corrected).sort(refOrder);
  p('### 8.1 Every entry of *Concilium Vaticanum II (ritus)* and *Sollemnes canonizationes*');
  p();
  p('*Pages printed*, for a canonisation line (§8.2): the page the parser reads is the line\'s last number.');
  p();
  p('| Heading | Reference | Date | Pope | Index line | Pages printed | Counterpart | Plain run |');
  p('|---|---|---|---|---|---|---|---|');
  for (const h of SIBLINGS.slice(0, 2)) {
    for (const e of now.acta.entries.filter((x) => catId(x) === h).map(corrected).sort(refOrder)) {
      p(`| ${md(h)} | ${citeRef(e)} | ${e.date} | ${md(e.pope)} | ${line(e)} | ${h === 'Sollemnes canonizationes' ? pagesPrinted(e) : '—'} | ${counterpart(e)} | ${outcome(e)} |`);
    }
  }
  p();
  {
    const split = count(canon, pagesPrinted);
    p(`### 8.2 The pages a canonisation line prints (${canon.length} entries)`);
    p();
    // Whether the line itself prints the homily's page; a curated entry takes it from the volume (ACTA_CURATED_ENTRIES).
    const KINDS: readonly [string, 'line' | 'curated' | 'none'][] = [
      ['homily page', 'line'], ['homily page (curated entry)', 'curated'], ['shared page', 'line'], ['Proclamatio; Homilia on the next line, dropped', 'none'], ['Proclamatio only', 'none'], ['one page for the rite', 'none'],
    ];
    const list = (w: 'line' | 'curated' | 'none') => KINDS.filter(([, x]) => x === w).map(([k]) => `*${k}*`).join(' and ');
    p(`Ruling D creates the canonisation homily at the homily's page. The line prints that page for ${list('line')}; for ${list('curated')} the homily's page is given by a curated entry (ACTA_CURATED_ENTRIES), read from the volume where the line prints only the rite's, or from the index's next line, which the parser drops; for ${list('none')} the page the parser reads is the proclamation's or the rite's, and the entry is the decree of canonisation, held (the owner's second rulings, spec §5.7).`);
    p();
    p('| Pages printed | Entries |');
    p('|---|---:|');
    for (const [k] of KINDS) p(`| ${k} | ${split.get(k) ?? 0} |`);
    if ([...split.keys()].some((k) => !KINDS.some(([x]) => x === k))) throw new Error('a canonisation line of an unlisted kind');
    // The prose says the kinds without the homily's page are the held decrees: every such entry has an ACTA_HOLDS row.
    for (const e of canon) {
      if (KINDS.find(([k]) => k === pagesPrinted(e))![1] === 'none' && ACTA_HOLDS[curationKey(e)] === undefined) throw new Error(`${citeRef(e)}: a canonisation line without the homily's page, and no hold`);
    }
    p(`| **Total** | ${canon.length} |`);
    p();
    // Every canonisation entry beside a same-date entry of the core categories: one act indexed twice, or two acts.
    const core = now.acta.entries.filter((x) => CORE.includes(catId(x))).map(corrected);
    const pairs = canon.flatMap((e) => core.filter((o) => o.pope === e.pope && o.date === e.date).sort(refOrder).map((o) => [e, o] as const));
    const state = (e: ActaEntry, o: ActaEntry) => {
      const n = [e, o].filter((x) => nowCreatedBy.has(runKey(x))).length;
      return n === 2 ? 'created both' : n === 1 ? 'one held' : 'both held';
    };
    const states = count(pairs, ([e, o]) => state(e, o));
    p(`### 8.3 Canonisation entries beside a same-date entry of ${CORE.map((c) => `*${c}*`).join(', ')} (${pairs.length} pairs)`);
    p();
    p(`The same homily indexed under two headings, or two acts of the day: only the texts can say, and rule A creates both where they begin on different pages. By outcome: ${['created both', 'one held', 'both held'].map((k) => `${k} ${states.get(k) ?? 0}`).join(', ')}.`);
    p();
    if (pairs.length) {
      p('| Date | Canonisation entry | Index line | Plain run | Other entry | Category | Index line | Plain run | Pair |');
      p('|---|---|---|---|---|---|---|---|---|');
      for (const [e, o] of pairs) {
        p(`| ${e.date} | ${citeRef(e)} | ${line(e)} | ${outcome(e)} | ${citeRef(o)} | ${md(catId(o))} | ${line(o)} | ${outcome(o)} | ${state(e, o)} |`);
      }
      p();
    }
  }
  const lone = itinera.filter((e) => e.year >= 1979 && e.year <= 1996 && counterpart(e) === 'none').sort(refOrder);
  const byYear = count(lone, (e) => String(e.year));
  p(`### 8.4 *Itinera Apostolica* entries of 1979–1996 with no counterpart (${lone.length})`);
  p();
  p(`No entry of ${CORE.map((c) => `*${c}*`).join(', ')} shares the pope and the date: the acts the index lists only under the journeys. By year: ${[...byYear.keys()].sort().map((y) => `${y} ${byYear.get(y)}`).join(', ') || 'none'}.`);
  p();
  p('| Year | Reference | Date | Pope | Index line |');
  p('|---|---|---|---|---|');
  for (const e of lone) p(`| ${e.year} | ${citeRef(e)} | ${e.date} | ${md(e.pope)} | ${line(e)} |`);
  p();

  // §8.5 -- the journeys' class rule (ruling 4 of the deferred addresses).
  p(`### 8.5 The *Itinera Apostolica* class rule (${itinera.length} entries)`);
  p();
  {
    // The heading lines read as printed (categories.ts `printedHeadingLines`): each source whose fixture
    // prints one is parsed again without them, and its entries compared line by line.
    const movedRows: { ref: string; from: string; to: string }[] = [];
    for (const s of ACTA_SOURCES.filter((x) => x.kind !== 'ass')) {
      const text = readFileSync(s.file, 'utf8');
      if (!text.split('\n').some((l) => PRINTED_HEADING_LINES.has(l.trim()))) continue;
      const opts = { year: s.year, volume: s.volume, ...(s.part ? { part: s.part } : {}), ...s.parse };
      const without = new Map(parseActaIndex(text, { ...opts, printedHeadingLines: new Set() }).entries.map((e) => [`${e.date}|${e.raw}`, catId(e)]));
      for (const e of parseActaIndex(text, opts).entries) {
        const was = without.get(`${e.date}|${e.raw}`);
        if (was !== undefined && was !== catId(e)) movedRows.push({ ref: citeRef(e), from: was, to: catId(e) });
      }
    }
    const moves = count(movedRows, (r) => `${r.from} → ${r.to}`);
    p(`**The heading read as printed.** ${[...PRINTED_HEADING_LINES].map(code).join(', ')} (categories.ts \`printedHeadingLines\`; AAS 63 (1971), the OCR's accented numeral) moves ${movedRows.length} entries: ${[...moves].map(([k, n]) => `${n} ${k}`).join(', ') || 'none'}. Read line by line, not by widening the numeral: over every fixture an accented numeral opens one other line, AAS 12 (1920) 602 \`ÍV. - PONTIFICIA COMMISSIO\`, outside a pope's part.`);
    p();
    const words = Object.entries(ITINERA_WORDS).map(([k, re]) => `*${k}* ${code(re.source)}`);
    p(`**The rule** (address.ts \`itineraClass\`): a line is created only where its own words name the act -- \`homily\` for a homily word, \`discourse-address\` for an address word or a named addressee -- or, its words naming neither, where its journey's sub-heading names the address (\`DELECTAE ALLOCUTIONES\`, *ALLOCUTIONES_SUB_HEADING*; the owner's ruling 2 of 2026-12-28): \`discourse-address\`, unless the line names a summary or an act of another kind; a line of the journey list, a summary, a line naming an act of another kind or both kinds, a rite without its act, or a crowd alone is held (\`itinera-rule\`), and so is a line an address category lists at its date and page (\`listed-twice\`). The words, tested in this order (summary, other kind -- a prayer that is only the setting of a line naming an address, *prayerContext*, set aside first -- homily and address, rite, crowd): ${words.join('; ')}.`);
    p();
    const cls = (e: ActaEntry) => { const r = itineraClass(e); return 'genre' in r ? r.genre : r.unread; };
    const outcomeKind = (e: ActaEntry) => {
      const k = runKey(e);
      if (nowCreatedBy.has(k)) return 'created';
      const hs = nowHeldBy.get(k);
      if (hs !== undefined) return `held: ${[...new Set(hs.map((h) => h.reason))].join(', ')}`;
      return nowMatchedBy.has(k) ? 'matched' : 'not reached';
    };
    const classes: string[] = ['homily', 'discourse-address', ...(Object.keys(ITINERA_UNREAD) as ItineraUnread[])];
    const outcomes = [...new Set(itinera.map(outcomeKind))].sort();
    p(`By the line's class and the plain run's outcome (a line the rule creates can still be held by the guards, or as listed twice):`);
    p();
    p(`| Class | ${outcomes.map(md).join(' | ')} | Entries |`);
    p(`|---|${outcomes.map(() => '---:').join('|')}|---:|`);
    for (const c of classes) {
      const g = itinera.filter((e) => cls(e) === c);
      p(`| ${c}${c in ITINERA_UNREAD ? `: ${md(ITINERA_UNREAD[c as ItineraUnread])}` : ''} | ${outcomes.map((o) => g.filter((e) => outcomeKind(e) === o).length).join(' | ')} | ${g.length} |`);
    }
    p(`| **Total** | ${outcomes.map((o) => itinera.filter((e) => outcomeKind(e) === o).length).join(' | ')} | ${itinera.length} |`);
    p();
    p('Every entry, with its class and outcome:');
    p();
    p('| Reference | Date | Pope | Class | Index line | Plain run |');
    p('|---|---|---|---|---|---|');
    for (const e of [...itinera].sort(refOrder)) p(`| ${citeRef(e)} | ${e.date} | ${md(e.pope)} | ${cls(e)} | ${line(e)} | ${outcome(e)} |`);
    p();
  }
}

p('## 9. A sample of 30 provisional ids');
p();
{
  const prov = fresh.filter((c) => c.record.idStatus === 'provisional').sort((a, b) => cmp(a.record.id, b.record.id));
  const n = Math.max(1, Math.floor(prov.length / 30));
  const sample = prov.filter((_, i) => i % n === 0).slice(0, 30);
  p(`Every ${n}th of the ${prov.length} new provisional records, by id, from the first.`);
  p();
  p('| Id | Reference | Index line |');
  p('|---|---|---|');
  for (const c of sample) p(`| ${code(c.record.id)} | ${citeRef(c.entry)} | ${line(c.entry)} |`);
  p();
}

p('## 10. The entries ACTA_CREATE_AS creates under another class');
p();
{
  // Grouped by the index heading each row's entry is printed under (catId): the rows are not all
  // Lenten addresses under *Hortationes*.
  const rows = Object.entries(ACTA_CREATE_AS).sort((a, b) => cmp(a[0], b[0])).map(([key, row]) => {
    // The entry whose line carries the row's quote (createAsRow): AAS 109 (2017) 1082 has a journeys twin beside it.
    const e = now.acta.entries.map(corrected).find((x) => x.series !== 'ASS' && curationKey(x) === key && createAsRow(x) !== undefined);
    if (e === undefined) throw new Error(`ACTA_CREATE_AS ${key} names no parsed entry`);
    return { key, row, e };
  });
  const groups = new Map<string, typeof rows>();
  for (const r of rows) groups.set(catId(r.e), [...(groups.get(catId(r.e)) ?? []), r]);
  const byGenre = (rs: typeof rows) => [...new Set(rs.map((r) => r.row.genre))].sort(cmp)
    .map((g) => `${rs.filter((r) => r.row.genre === g).length} \`${g}\``).join(', ');
  p(`The ACTA_CREATE_AS rows (curation.ts), ${rows.length}, each creating its entry under another class than its heading maps to, by the heading the index prints it under: ${[...groups].map(([h, rs]) => `*${h}* ${rs.length} (${byGenre(rs)})`).join('; ')}. Under *Hortationes*, Pius XII's Lenten addresses to the parish priests of Rome, created as \`discourse-address\` (owner 2026-12-26). Under *Itinera Apostolica*, the journeys' lines whose words name the setting or the rite, not the act, created as the homily the store prints, the row outranking the journeys' class rule: the Sydney cathedral and the Colombo airport Mass, 1970 (the deferred addresses, Task 4 review), and the lines the rule holds as rite-only whose page is the Pope's homily, vatican.va filing it among the homilies (owner, 2026-12-26: 'If they are homilies yes'; Task 4b). Under *Allocutiones*, the journeys and *Homiliae*, the Angelus and Regina Caeli addresses, created as \`angelus\`, a kind of prayer (owner, 2026-12-27: 'Yes let\'s create an Angelus genre'). What the plain run does with each:`);
  for (const [h, rs] of [...groups].sort((a, b) => cmp(a[0], b[0]))) {
    p();
    p(`### *${h}* (${rs.length})`);
    p();
    p('| Key | Index line (the row\'s) | Genre | Plain run | Candidates | Note |');
    p('|---|---|---|---|---|---|');
    for (const { key, row, e } of rs) {
      const hs = nowHeldBy.get(runKey(e)) ?? [];
      p(`| ${code(key)} | ${code(row.indexLine)} | \`${row.genre}\` | ${outcome(e)} | ${hs.length ? hs.map((x) => cands(now, x.candidates)).join('; ') : '—'} | ${hs.length ? hs.map((x) => md(x.note)).join('; ') : '—'} |`);
    }
  }
}
p();
{
  /** The heading line and the lines after it up to the next heading, from the fixture. */
  const quote = (file: string, heading: RegExp, year: number, page: number) => {
    const lines = readFileSync(`tools/fixtures/acta/${file}`, 'utf8').split('\n');
    const at = lines.findIndex((l) => heading.test(l));
    if (at < 0) throw new Error(`${file}: no line matches ${heading}`);
    const rows: string[] = [];
    for (let i = at; i < lines.length && rows.length < 6; i++) {
      if (i > at && /^\s*[IVXL]+\s+-\s/.test(lines[i]!)) break;
      if (lines[i]!.trim() !== '') rows.push(`l. ${i + 1}: '${lines[i]!.replace(/\s+/g, ' ').trim()}'`);
    }
    const volume = Number(file.split('-')[1]);
    const onPage = now.acta.entries.filter((e) => e.series === 'AAS' && e.volume === volume && e.page === page);
    const parsed = onPage.filter((e) => e.pageSource !== 'curated');
    const curated = onPage.filter((e) => e.pageSource === 'curated');
    const fate = curated.length ? ` Curated entry (ACTA_CURATED_ENTRIES): ${curated.map((e) => `${catId(e)}: ${line(e)}, ${outcome(e)}`).join('; ')}.`
      : ' Curated entry (ACTA_CURATED_ENTRIES): none.';
    return `${file} ${rows.join('; ')}. Entries the parser reads at ${citeRef({ series: 'AAS', volume, year, page })}, of any category: ${parsed.length}${parsed.length ? ` (${parsed.map((e) => `${catId(e)}: ${line(e)}`).join('; ')})` : ''}.${fate}`;
  };
  const unread = [
    { label: `**AAS 37 (1945) 33**, heading \`IUSTRUCTIO PASTORALIS\` (the OCR's *Instructio*), no date on the line`, file: 'aas-37-1945.txt', heading: /IUSTRUCTIO PASTORALIS/, year: 1945, page: 33 },
    { label: '**AAS 41 (1949) 182**, 23 March, a date and a page but no head', file: 'aas-41-1949.txt', heading: /XII - HORTATIO\s*$/, year: 1949, page: 182 },
  ];
  const lines = unread.map((u) => quote(u.file, u.heading, u.year, u.page));
  const nCurated = unread.filter((u) => `${u.year}:${u.page}` in ACTA_CURATED_ENTRIES).length;
  const WORDS = ['no', 'one', 'two', 'three', 'four', 'five'];
  const word = (n: number) => WORDS[n] ?? String(n);
  const cap = (t: string) => t[0]!.toUpperCase() + t.slice(1);
  p(`${cap(word(unread.length))} more addresses of the series the parser reads no entry for: ${word(nCurated)} by a curated entry (ACTA_CURATED_ENTRIES, the owner's second rulings, spec §5.7 G), which an ACTA_CREATE_AS row then names (the 1945 one dated from vatican.va, the act printing no date: the owner's ruling of 2026-12-26)${unread.length - nCurated ? `, and ${word(unread.length - nCurated)} with none` : ''}. The fixture lines, quoted, and what the join reads at each:`);
  p();
  unread.forEach((u, i) => p(`- ${u.label}: ${lines[i]}`));
}
p();

process.stdout.write(out.join('\n'));
