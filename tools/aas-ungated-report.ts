/**
 * The ungated AAS creator, measured before it is applied (#72, PR 2): what the creator makes
 * of the committed shelf records once the shelf gate is gone and the widened and in-run
 * guards stand. NEVER run by the harvest. It reads data/documents/ (the shelf records only:
 * the Acta-born records are set aside, as the harvest builds them afresh), the index
 * fixtures and the pins -- not the store -- re-runs the join and the creator as the harvest
 * did when #72 measured it (without the curated entries of ACTA_CURATED_ENTRIES, added later), and runs the creator a second time with the shelf gate restored (`legacyGate`), so
 * the holds the gate's fall causes can be told from the holds that stood before. Every
 * number is computed; the output is sorted and carries no date of generation.
 *
 * Usage: npx tsx tools/aas-ungated-report.ts > docs/superpowers/reports/2026-12-24-aas-ungated.md
 */
import { readFileSync, readdirSync } from 'node:fs';
import { applyActa, citeRef } from './src/acta/join.js';
import { ACTA_PINS_PATH, applyPins, indexPins, loadActaPins, pinSuccessor } from './src/acta/pins.js';
import {
  candidateKey, createFromActa, heldCandidate, HELD_NOT_MINTED_MARK, isAasShelf, isActaShelf, isAssShelf, isReviewFirstFlag, PONTIFICATE_BEGAN,
  type ActaCreated, type ActaFlag, type ActaHoldRow,
} from './src/acta/create.js';
import { categoryForHeading } from './src/acta/categories.js';
import { resolveIncipitCollisions } from './src/harvest/collisions.js';
import { assignProvisionalOrdinals } from './src/harvest/ordinals.js';
import type { ActaEntry } from './src/acta/index.js';
import type { ActaCandidate } from './src/acta/match.js';
import type { DocumentRecord } from './src/types.js';

// Sorted by id: readdirSync's order is the platform's.
const allDocs = readdirSync('data/documents').filter((f) => f.endsWith('.json'))
  .flatMap((f) => JSON.parse(readFileSync(`data/documents/${f}`, 'utf8')) as DocumentRecord[])
  .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
/** The shelf records: what the join and the creator see, as in the harvest. */
const docs = allDocs.filter((d) => !isActaShelf(d.source?.shelf));
const bornAas = allDocs.filter((d) => isAasShelf(d.source?.shelf)).length;
const bornAss = allDocs.filter((d) => isAssShelf(d.source?.shelf)).length;

const pins = loadActaPins();
const pinIndex = indexPins(pins);
// The report measures #72 alone: both runs read the homilies, sermons and allocutions as before
// that spec (the join skips them, `noCreateOnly`; the creator holds the Lenten addresses,
// `withoutAddresses`), so the output stands as committed. tools/acta-addresses-report.ts measures them.
// Both runs stand as #72 measured them (PR #79): without the curated entries the homilies and
// addresses spec later adds to the index (ACTA_CURATED_ENTRIES), which no run of #72 could read, and without the
// common declarations spec's route (`withoutDeclarations`, PR #90's review), which neither run of #72 took.
const acta = applyActa(docs, { successor: pinSuccessor(pinIndex), noCreateOnly: true, withoutDeclarations: true }, { withoutCuratedEntries: true });
// The harvest's pin transfer (run.ts), with its throws: a pin the harvest would refuse to carry
// (a shelf record of another day, a series record) fails the report as it fails the harvest (PR #79).
// Idempotent on the committed records, which the last harvest already carried.
applyPins(acta.result.matches, docs, pinIndex);
// The comparison first: the creator with the shelf gate restored, over the same join.
const legacy = createFromActa(acta.result, docs, undefined, undefined, pinIndex, { legacyGate: true, withoutAddresses: true, withoutDeclarations: true });
const now = createFromActa(acta.result, docs, undefined, undefined, pinIndex, { withoutAddresses: true, withoutDeclarations: true });

// The ids the harvest would write: the collision and ordinal passes over the merged set, as
// run.ts runs them. A candidate's id was captured before them, so it is printed as final.
const merged = [...docs, ...now.created.map((c) => c.record)];
const idsBefore = new Map(merged.map((d) => [d, d.id]));
resolveIncipitCollisions(merged);
const byIssuer = new Map<string, DocumentRecord[]>();
for (const d of merged) byIssuer.set(d.issuerId, [...(byIssuer.get(d.issuerId) ?? []), d]);
for (const g of byIssuer.values()) assignProvisionalOrdinals(g);
const shelfReminted = docs.filter((d) => d.id !== idsBefore.get(d));
// Keyed as a candidate is (candidateKey: the id before the passes, the date and the title).
const finalIds = new Map<string, string[]>();
for (const [d, before] of idsBefore) {
  const k = candidateKey({ ...d, id: before });
  finalIds.set(k, [...(finalIds.get(k) ?? []), d.id]);
}
const finalId = (c: ActaCandidate) => (finalIds.get(candidateKey(c)) ?? [c.id]).join(' or ');

const md = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' / ');
const code = (s: string) => `\`${s}\``;
const out: string[] = [];
const p = (s = '') => out.push(s);
const genreOf = (d: DocumentRecord) => `${d.genre}${d.characteristics?.length ? '+' + d.characteristics.join('+') : ''}`;
const cands = (cs: ActaCandidate[]) => cs.length ? cs.map((c) => `${code(finalId(c))}${heldCandidate(c, finalIds) ? ` ${HELD_NOT_MINTED_MARK}` : ''}`).join(', ') : '—';
/** What *held, not minted* means, for the prose of §3 and §4. */
const HELD_NOT_MINTED = 'a candidate marked *held, not minted* is another entry of the run, held: its id is never written, and the one shown is the id it would carry before the collision pass';
const catId = (e: ActaEntry) => categoryForHeading(e.category)?.id ?? e.category;
/** The entry as the index prints it, short: its incipit, its toponym, or the head of its description. */
const label = (e: ActaEntry) => e.incipit !== null ? `*${md(e.incipit)}*` : e.toponym !== null ? md(e.toponym) : md(e.description.slice(0, 70));
const refOrder = (a: ActaEntry, b: ActaEntry) =>
  (a.series === b.series ? 0 : a.series === 'ASS' ? -1 : 1)
  || a.volume - b.volume || (a.part ?? '').localeCompare(b.part ?? '') || a.page - b.page
  || (a.date < b.date ? -1 : a.date > b.date ? 1 : 0);
/** Popes in the order of their pontificates. */
const byPope = (a: string, b: string) => {
  const x = PONTIFICATE_BEGAN[a] ?? '9999'; const y = PONTIFICATE_BEGAN[b] ?? '9999';
  return x < y ? -1 : x > y ? 1 : a < b ? -1 : a > b ? 1 : 0;
};
const count = <T>(xs: T[], key: (x: T) => string) => {
  const m = new Map<string, number>();
  for (const x of xs) m.set(key(x), (m.get(key(x)) ?? 0) + 1);
  return m;
};
const sortedKeys = (m: Map<string, number>) => [...m.keys()].sort();

// New records: created by the ungated creator and not by the comparison run (the gate restored).
// The rest are re-created: both runs make them. The definition reads no pin, so the report says
// the same before the harvest that applies the ruling and after it, when the pins carry the new
// records too. An entry is known by its reference, date and printed line, which both runs
// correct alike (match.ts `correctedEntry`).
const runKey = (e: ActaEntry) => `${citeRef(e)}|${e.date}|${e.raw}`;
const legacyCreatedKeys = new Set(legacy.created.map((c) => runKey(c.entry)));
const isNew = (c: ActaCreated) => !legacyCreatedKeys.has(runKey(c.entry));
const fresh = now.created.filter(isNew).sort((a, b) => refOrder(a.entry, b.entry));
const recreated = now.created.length - fresh.length;
// The two runs must know an entry by one key: every key the comparison run creates is unique and
// is created or held now. An entry created with the gate and held now is a legitimate outcome
// (PR #79): `lostCreated` below reports it.
{
  const nowKeys = new Set([...now.created.map((c) => runKey(c.entry)), ...now.held.map((h) => runKey(h.entry))]);
  const keys = legacy.created.map((c) => runKey(c.entry));
  const missing = keys.filter((k) => !nowKeys.has(k));
  if (new Set(keys).size !== keys.length || missing.length) {
    throw new Error(`the runs disagree on an entry's key: ${keys.length - new Set(keys).size} duplicate key(s) among the ${keys.length} records created with the gate, ${missing.length} neither created nor held now`);
  }
}
const freshAas = fresh.filter((c) => c.entry.series !== 'ASS');
const freshAss = fresh.filter((c) => c.entry.series === 'ASS');
const NEW_CATEGORIES = ['Epistulae Apostolicae', 'Litterae pastorales', 'Nuntii televisifici'];

// Holds: an entry held now is *newly held* when the legacy run did not hold it, or held it
// only by the restored gate (it was the gate, not a guard, that kept it out).
const isGateHold = (h: ActaHoldRow) => h.legacyGate === true;
// Keyed by runKey, not by the entry object: the creator returns a copy of an entry whose page curation corrects
// (the Lesbos declaration, indexed at 534 and created at 531), a distinct object in each run (PR #90's review).
const legacyHeldBy = new Map<string, ActaHoldRow[]>();
for (const h of legacy.held) legacyHeldBy.set(runKey(h.entry), [...(legacyHeldBy.get(runKey(h.entry)) ?? []), h]);
const legacyCreated = new Set(legacy.created.map((c) => runKey(c.entry)));
const before = (e: ActaEntry): 'created' | 'gate' | 'guard' | 'none' => {
  const hs = legacyHeldBy.get(runKey(e));
  if (hs !== undefined) return hs.every(isGateHold) ? 'gate' : 'guard';
  return legacyCreated.has(runKey(e)) ? 'created' : 'none';
};
const newlyHeld = now.held.filter((h) => before(h.entry) === 'gate' || before(h.entry) === 'created' || before(h.entry) === 'none')
  .sort((a, b) => refOrder(a.entry, b.entry) || (a.reason < b.reason ? -1 : a.reason > b.reason ? 1 : 0));
const nowHeld = new Set(now.held.map((h) => runKey(h.entry)));
const nowCreated = new Set(now.created.map((c) => runKey(c.entry)));
/** Held before by a guard (not the gate) and no longer held: expected none. */
const released = legacy.held.filter((h) => !isGateHold(h) && !nowHeld.has(runKey(h.entry)));
/** Created before and not created now. */
const lostCreated = legacy.created.filter((c) => !nowCreated.has(runKey(c.entry)));
const legacyGateHolds = legacy.held.filter(isGateHold);
const gateFreedCreated = legacyGateHolds.filter((h) => nowCreated.has(runKey(h.entry))).length;
const gateFreedHeld = legacyGateHolds.filter((h) => nowHeld.has(runKey(h.entry))).length;

p('# The ungated AAS creator, measured before it is applied (#72)');
p();
p(`Generated by \`tools/aas-ungated-report.ts\` from the index fixtures, the pins (\`${ACTA_PINS_PATH}\`) and the shelf records of the committed \`data/documents/\` (the *Acta*-born records set aside: the harvest builds them afresh). It reproduces what the next harvest would do with the shelf gate gone (PR 2 of #72): the join, the creator with the widened duplicate guard and the in-run guard, and the collision and ordinal passes. The owner ruled on 2026-12-26 and the harvest of #72 applied the ruling; the report reads the same before and after that harvest, a *new* record being defined against the comparison run, not against the pins.`);
p();
p(`The comparison run is the creator with the shelf gate **restored** (\`legacyGate\`): an AAS entry whose category's shelves (CREATED_CATEGORIES) none of the pope's harvested shelves carries is held, and the three categories #72 began creating (${NEW_CATEGORIES.map((c) => `*${c}*`).join(', ')}) are not created, as before PR 2 of #72 (commit 552627b). That run keeps the widened and the in-run guards, so it is "the gate restored, with the new guards" — not the creator of \`main\` as it stood. Every *new* record below is one the ungated creator makes and the comparison run does not; a *re-created* record is one both runs make (before the harvest of #72, exactly the pinned *Acta*-born records, made again with their ids).`);
p();
p(`- Shelf records read: ${docs.length}. *Acta*-born records in the committed data: ${bornAas} AAS-born, ${bornAss} ASS-born (${bornAas + bornAss}); pins: ${pins.length}.`);
p(`- Created by the ungated creator: ${now.created.length} — ${recreated} re-created (created by both runs), **${fresh.length} new** (${freshAas.length} AAS-born, ${freshAss.length} ASS-born). Held: ${now.held.length}. Flags on pinned records: ${now.flagged.length} on ${new Set(now.flagged.map((f) => f.record)).size} records.`);
p(`- With the gate restored: ${legacy.created.length} created, ${legacy.held.length} held (${legacyGateHolds.length} by the gate), ${legacy.flagged.length} flags on ${new Set(legacy.flagged.map((f) => f.record)).size} records.`);
p(`- Of the ${legacyGateHolds.length} entries the gate held: ${gateFreedCreated} are created now, ${gateFreedHeld} are held by a guard. Entries created with the gate and not created now: ${lostCreated.length}. Entries a guard held with the gate and not held now: ${released.length}.`);
p(`- Shelf ids the collision pass would re-mint beside the new records: ${shelfReminted.length}${shelfReminted.length ? ` (${shelfReminted.map((d) => `${code(idsBefore.get(d)!)} → ${code(d.id)}`).join(', ')})` : ''}.`);
p();

p('## 1. Totals');
p();
p('### New records per pope');
p();
const perPope = count(fresh, (c) => c.record.issuerId);
const perPopeSeries = (issuer: string, ass: boolean) => fresh.filter((c) => c.record.issuerId === issuer && (c.entry.series === 'ASS') === ass).length;
p('| Pope | AAS-born | ASS-born | New records |');
p('|---|---:|---:|---:|');
for (const k of [...perPope.keys()].sort(byPope)) p(`| ${code(k)} | ${perPopeSeries(k, false)} | ${perPopeSeries(k, true)} | ${perPope.get(k)} |`);
p(`| **Total** | ${freshAas.length} | ${freshAss.length} | ${fresh.length} |`);
p();
p('### New records per category');
p();
const perCat = count(fresh, (c) => catId(c.entry));
p('| Category | New records |');
p('|---|---:|');
for (const k of sortedKeys(perCat)) p(`| ${md(k)} | ${perCat.get(k)} |`);
p(`| **Total** | ${fresh.length} |`);
p();
p('### Per pope and category');
p();
p('| Pope | Category | New records |');
p('|---|---|---:|');
const perPopeCat = count(fresh, (c) => `${c.record.issuerId}\u0000${catId(c.entry)}`);
for (const k of [...perPopeCat.keys()].sort((a, b) => byPope(a.split('\u0000')[0]!, b.split('\u0000')[0]!) || (a < b ? -1 : a > b ? 1 : 0))) {
  const [issuer, category] = k.split('\u0000') as [string, string];
  p(`| ${code(issuer)} | ${md(category)} | ${perPopeCat.get(k)} |`);
}
p();
p('### The three categories the gate held');
p();
p('Every entry of the three headings in the fixtures, by what the ungated creator does with it.');
p();
const entriesOf = (category: string) => acta.entries.filter((e) => catId(e) === category);
// The join and the creator hold the entry as corrected (a curated date, a re-pointed page:
// match.ts `correctedEntry`, `citedAt`), a copy of the index's entry: an entry is known here
// by its volume and its line as printed, which no correction touches.
const lineKey = (e: ActaEntry) => `${e.series}|${e.volume}|${e.part ?? ''}|${e.raw}`;
{
  const keys = NEW_CATEGORIES.flatMap(entriesOf).map(lineKey);
  if (new Set(keys).size !== keys.length) throw new Error('two index entries of the three categories share a volume and a printed line');
}
const matchedEntries = new Set(acta.result.matches.map((m) => lineKey(m.entry)));
p('| Category | Pope | Index entries | Matched to a shelf record | New records | Re-created | Held |');
p('|---|---|---:|---:|---:|---:|---:|');
/** One row of the table, which must reconcile: every index entry is matched, created (new or re-created) or held. */
const categoryRow = (es: ActaEntry[], category: string, pope: string) => {
  const set = new Set(es.map(lineKey));
  const created = now.created.filter((c) => set.has(lineKey(c.entry)));
  const row = {
    entries: es.length, matched: es.filter((e) => matchedEntries.has(lineKey(e))).length, fresh: created.filter(isNew).length,
    recreated: created.filter((c) => !isNew(c)).length, held: new Set(now.held.filter((h) => set.has(lineKey(h.entry))).map((h) => lineKey(h.entry))).size,
  };
  if (row.matched + row.fresh + row.recreated + row.held !== row.entries) {
    throw new Error(`the three-categories table does not reconcile for ${category}, ${pope}: ${row.matched} matched + ${row.fresh} new + ${row.recreated} re-created + ${row.held} held != ${row.entries} index entries`);
  }
  return row;
};
for (const category of NEW_CATEGORIES) {
  const es = entriesOf(category);
  const popes = [...new Set(es.map((e) => e.pope))].sort();
  for (const pope of popes) {
    const r = categoryRow(es.filter((e) => e.pope === pope), category, pope);
    p(`| ${md(category)} | ${md(pope)} | ${r.entries} | ${r.matched} | ${r.fresh} | ${r.recreated} | ${r.held} |`);
  }
  const r = categoryRow(es, category, 'all');
  p(`| **${md(category)}** | **all** | ${r.entries} | ${r.matched} | ${r.fresh} | ${r.recreated} | ${r.held} |`);
}
p();
p('Every row reconciles: matched + new + re-created + held = index entries (the generator throws on a row that does not).');
p();
p('### Held entries by reason');
p();
p('*Now* is the ungated creator; *with the gate* the comparison run (its gate holds counted apart); *newly held* the rows of §3. An entry can be held under more than one reason.');
p();
const nowByReason = count(now.held, (h) => h.reason);
const legacyByReason = count(legacy.held.filter((h) => !isGateHold(h)), (h) => h.reason);
const newByReason = count(newlyHeld, (h) => h.reason);
const reasons = [...new Set([...nowByReason.keys(), ...legacyByReason.keys()])].sort();
p('| Reason | Now | With the gate | Newly held |');
p('|---|---:|---:|---:|');
for (const r of reasons) p(`| ${r} | ${nowByReason.get(r) ?? 0} | ${legacyByReason.get(r) ?? 0} | ${newByReason.get(r) ?? 0} |`);
p(`| the shelf gate | — | ${legacyGateHolds.length} | — |`);
p(`| **Total** | ${now.held.length} | ${legacy.held.length} | ${newlyHeld.length} |`);
p();
p('### Flags on pinned records, by reason');
p();
// §4's two subsections (the owner's ruling of 2026-12-26, option (c)): a flag with any
// candidate that is a shelf record or a held new entry of the run is §4.1; a flag whose
// candidates are all other pinned records of the run is §4.2 (ActaFlag.pinnedOnly).
const reviewFirst = now.flagged.filter(isReviewFirstFlag);
const audit = now.flagged.filter((f) => !isReviewFirstFlag(f));
const flagByReason = count(now.flagged, (f) => f.reason);
const reviewByReason = count(reviewFirst, (f) => f.reason);
const auditByReason = count(audit, (f) => f.reason);
const legacyFlagByReason = count(legacy.flagged, (f) => f.reason);
p('*§4.1* counts the flags against a shelf record or a held new entry of the run, *§4.2* those against other pinned records of the run only; *with the gate* the same check firing on the comparison run.');
p();
p('| Reason | §4.1 | §4.2 | Now | With the gate |');
p('|---|---:|---:|---:|---:|');
for (const r of [...new Set([...flagByReason.keys(), ...legacyFlagByReason.keys()])].sort()) {
  p(`| ${r} | ${reviewByReason.get(r) ?? 0} | ${auditByReason.get(r) ?? 0} | ${flagByReason.get(r) ?? 0} | ${legacyFlagByReason.get(r) ?? 0} |`);
}
p(`| **Total** | ${reviewFirst.length} | ${audit.length} | ${now.flagged.length} | ${legacy.flagged.length} |`);
p();

p('## 2. Created');
p();
p(`One row per new record (${fresh.length}), by reference. The id is the one the harvest would write, after the collision and ordinal passes.`);
p();
p('| Reference | Id | Genre | Title |');
p('|---|---|---|---|');
for (const c of fresh) p(`| ${citeRef(c.entry)} | ${code(c.record.id)} | ${genreOf(c.record)} | ${md(c.record.title)} |`);
p();

p('## 3. Held');
p();
const beforeLabel: Record<ReturnType<typeof before>, string> = { gate: 'held by the gate', created: 'created', none: 'not reached', guard: 'held by a guard' };
p(`One row per newly held entry (${newlyHeld.length} rows, ${new Set(newlyHeld.map((h) => h.entry)).size} entries): held now, and with the gate restored either held by the gate alone (${newlyHeld.filter((h) => before(h.entry) === 'gate').length} rows) or created (${newlyHeld.filter((h) => before(h.entry) === 'created').length} rows: the in-run guard, reading the records the gate's fall adds).${newlyHeld.some((h) => before(h.entry) === 'none') ? ` ${newlyHeld.filter((h) => before(h.entry) === 'none').length} rows the comparison run did not reach.` : ''} Candidate ids are final; ${HELD_NOT_MINTED}.`);
p();
p('| Reference | Date | Entry | Pope | Category | With the gate | Reason | Candidates | Note |');
p('|---|---|---|---|---|---|---|---|---|');
for (const h of newlyHeld) {
  p(`| ${citeRef(h.entry)} | ${h.entry.date} | ${label(h.entry)} | ${md(h.entry.pope)} | ${md(catId(h.entry))} | ${beforeLabel[before(h.entry)]} | ${h.reason} | ${cands(h.candidates)} | ${md(h.note)} |`);
}
p();
if (released.length || lostCreated.length) {
  p('### Outcomes the gate restored would change the other way');
  p();
  p('| Reference | With the gate | Now |');
  p('|---|---|---|');
  for (const h of [...released].sort((a, b) => refOrder(a.entry, b.entry))) p(`| ${citeRef(h.entry)} | held: ${h.reason} | ${nowCreated.has(runKey(h.entry)) ? 'created' : 'not reached'} |`);
  for (const c of [...lostCreated].sort((a, b) => refOrder(a.entry, b.entry))) p(`| ${citeRef(c.entry)} | created ${code(c.record.id)} | ${nowHeld.has(runKey(c.entry)) ? 'held' : 'not reached'} |`);
  p();
}

p('## 4. Flagged');
p();
p(`One row per flag (${now.flagged.length} flags on ${new Set(now.flagged.map((f) => f.record)).size} pinned records, a record flagged by two checks taking two rows): each record created, its id being permanent, and named for the owner. The check is the widened guard (another record of the pope, of any genre and year, with the incipit) or the in-run guard (another entry of the run). Every flag is kept, in two subsections: §4.1 (${reviewFirst.length}), a pinned record against a shelf record or a held new entry of the run — the flags the ungating and the widened guard raise, to review first — and §4.2 (${audit.length}), a pinned record whose only candidates are other pinned records of the run — an audit of the existing *Acta*-born records, two acts being free to share a stock incipit. A flag with candidates of both kinds is in §4.1. ${HELD_NOT_MINTED[0]!.toUpperCase()}${HELD_NOT_MINTED.slice(1)}.`);
p();
// By entry and reason (the entries are the join's, shared by both runs): the ids of `now`
// are final, the comparison run's are not.
const legacyFlags = new Map<string, Set<string>>();
for (const f of legacy.flagged) legacyFlags.set(runKey(f.entry), new Set([...(legacyFlags.get(runKey(f.entry)) ?? []), f.reason]));
const flaggedBefore = (f: { entry: ActaEntry; reason: string }) => legacyFlags.get(runKey(f.entry))?.has(f.reason) ?? false;
p(`The *with the gate* column says whether the same check fired on the comparison run (the shelf gate restored): *flagged* where it did, *new flag* where it fires only now, on the records the gate's fall adds — ${now.flagged.filter((f) => !flaggedBefore(f)).length} of the ${now.flagged.length} (${reviewFirst.filter((f) => !flaggedBefore(f)).length} in §4.1, ${audit.filter((f) => !flaggedBefore(f)).length} in §4.2).`);
p();
const flagTable = (fs: ActaFlag[]) => {
  p('| Reference | Id | Check | With the gate | Candidates | Note |');
  p('|---|---|---|---|---|---|');
  // A total order: the reference, then the reason, the citation and the id (two flags of one entry differ by reason).
  const cmp = (x: string, y: string) => (x < y ? -1 : x > y ? 1 : 0);
  for (const f of [...fs].sort((a, b) => refOrder(a.entry, b.entry) || cmp(a.reason, b.reason) || cmp(citeRef(a.entry), citeRef(b.entry)) || cmp(a.record.id, b.record.id))) {
    p(`| ${citeRef(f.entry)} | ${code(f.record.id)} | ${f.reason} | ${flaggedBefore(f) ? 'flagged' : 'new flag'} | ${cands(f.candidates)} | ${md(f.note)} |`);
  }
  p();
};
p(`### 4.1 Against a shelf record or a held new entry (${reviewFirst.length})`);
p();
flagTable(reviewFirst);
p(`### 4.2 Against other pinned records of the run only (${audit.length})`);
p();
flagTable(audit);

process.stdout.write(out.join('\n'));
