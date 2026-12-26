/**
 * The ungated AAS creator, measured before it is applied (#72, PR 2): what the creator makes
 * of the committed shelf records once the shelf gate is gone and the widened and in-run
 * guards stand. NEVER run by the harvest. It reads data/documents/ (the shelf records only:
 * the Acta-born records are set aside, as the harvest builds them afresh), the index
 * fixtures and the pins -- not the store -- re-runs the join and the creator as the harvest
 * does, and runs the creator a second time with the shelf gate restored (`legacyGate`), so
 * the holds the gate's fall causes can be told from the holds that stood before. Every
 * number is computed; the output is sorted and carries no date of generation.
 *
 * Usage: npx tsx tools/aas-ungated-report.ts > docs/superpowers/reports/2026-12-24-aas-ungated.md
 */
import { readFileSync, readdirSync } from 'node:fs';
import { applyActa, citeRef } from './src/acta/join.js';
import { ACTA_PINS_PATH, indexPins, loadActaPins, pinSuccessor } from './src/acta/pins.js';
import {
  createFromActa, isAasShelf, isActaShelf, isAssShelf, isPinnedCandidate, LEGACY_GATE_NOTE, PONTIFICATE_BEGAN,
  type ActaCreated, type ActaHoldRow,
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
const acta = applyActa(docs, { successor: pinSuccessor(pinIndex) });
// The comparison first: the creator with the shelf gate restored, over the same join.
const legacy = createFromActa(acta.result, docs, undefined, undefined, pinIndex, { legacyGate: true });
const now = createFromActa(acta.result, docs, undefined, undefined, pinIndex);

// The ids the harvest would write: the collision and ordinal passes over the merged set, as
// run.ts runs them. A candidate's id was captured before them, so it is printed as final.
const merged = [...docs, ...now.created.map((c) => c.record)];
const idsBefore = new Map(merged.map((d) => [d, d.id]));
resolveIncipitCollisions(merged);
const byIssuer = new Map<string, DocumentRecord[]>();
for (const d of merged) byIssuer.set(d.issuerId, [...(byIssuer.get(d.issuerId) ?? []), d]);
for (const g of byIssuer.values()) assignProvisionalOrdinals(g);
const shelfReminted = docs.filter((d) => d.id !== idsBefore.get(d));
// Keyed by the id, the date and the title: two candidates of one year-form id differ by date
// (the pass gives each its full date), two provisional ones of one date by title.
const finalKey = (id: string, d: { date: string; title: string }) => `${id}|${d.date}|${d.title}`;
const finalIds = new Map<string, string[]>();
for (const [d, before] of idsBefore) finalIds.set(finalKey(before, d), [...(finalIds.get(finalKey(before, d)) ?? []), d.id]);
const finalId = (c: ActaCandidate) => (finalIds.get(finalKey(c.id, c)) ?? [c.id]).join(' or ');
/** A candidate that is neither a shelf record nor a created one: an entry of the run held, whose id is never minted. */
const heldCandidate = (c: ActaCandidate) => !finalIds.has(finalKey(c.id, c));

const md = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' / ');
const code = (s: string) => `\`${s}\``;
const out: string[] = [];
const p = (s = '') => out.push(s);
const genreOf = (d: DocumentRecord) => `${d.genre}${d.characteristics?.length ? '+' + d.characteristics.join('+') : ''}`;
const cands = (cs: ActaCandidate[]) => cs.length ? cs.map((c) => `${code(finalId(c))}${heldCandidate(c) ? ' (held, not minted)' : ''}`).join(', ') : '—';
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

// New records: created now and not pinned. Pinned ones are today's Acta-born records, re-created.
const isNew = (c: ActaCreated) => !isPinnedCandidate(c.entry, c.record, pinIndex);
const fresh = now.created.filter(isNew).sort((a, b) => refOrder(a.entry, b.entry));
const pinnedNow = now.created.length - fresh.length;
const freshAas = fresh.filter((c) => c.entry.series !== 'ASS');
const freshAss = fresh.filter((c) => c.entry.series === 'ASS');
const NEW_CATEGORIES = ['Epistulae Apostolicae', 'Litterae pastorales', 'Nuntii televisifici'];

// Holds: an entry held now is *newly held* when the legacy run did not hold it, or held it
// only by the restored gate (it was the gate, not a guard, that kept it out).
const isGateHold = (h: ActaHoldRow) => h.note.startsWith(LEGACY_GATE_NOTE);
const legacyHeldBy = new Map<ActaEntry, ActaHoldRow[]>();
for (const h of legacy.held) legacyHeldBy.set(h.entry, [...(legacyHeldBy.get(h.entry) ?? []), h]);
const legacyCreated = new Set(legacy.created.map((c) => c.entry));
const before = (e: ActaEntry): 'created' | 'gate' | 'guard' | 'none' => {
  const hs = legacyHeldBy.get(e);
  if (hs !== undefined) return hs.every(isGateHold) ? 'gate' : 'guard';
  return legacyCreated.has(e) ? 'created' : 'none';
};
const newlyHeld = now.held.filter((h) => before(h.entry) === 'gate' || before(h.entry) === 'created' || before(h.entry) === 'none')
  .sort((a, b) => refOrder(a.entry, b.entry) || (a.reason < b.reason ? -1 : a.reason > b.reason ? 1 : 0));
const nowHeld = new Set(now.held.map((h) => h.entry));
const nowCreated = new Set(now.created.map((c) => c.entry));
/** Held before by a guard (not the gate) and no longer held: expected none. */
const released = legacy.held.filter((h) => !isGateHold(h) && !nowHeld.has(h.entry));
/** Created before and not created now. */
const lostCreated = legacy.created.filter((c) => !nowCreated.has(c.entry));
const legacyGateHolds = legacy.held.filter(isGateHold);
const gateFreedCreated = legacyGateHolds.filter((h) => nowCreated.has(h.entry)).length;
const gateFreedHeld = legacyGateHolds.filter((h) => nowHeld.has(h.entry)).length;

p('# The ungated AAS creator, measured before it is applied (#72)');
p();
p(`Generated by \`tools/aas-ungated-report.ts\` from the index fixtures, the pins (\`${ACTA_PINS_PATH}\`) and the shelf records of the committed \`data/documents/\` (the *Acta*-born records set aside: the harvest builds them afresh). It reproduces what the next harvest would do with the shelf gate gone (PR 2 of #72): the join, the creator with the widened duplicate guard and the in-run guard, and the collision and ordinal passes. No record has been harvested from it; the owner rules first.`);
p();
p(`The comparison run is the creator with the shelf gate **restored** (\`legacyGate\`): an AAS entry whose category's shelves (CREATED_CATEGORIES) none of the pope's harvested shelves carries is held, and the three categories #72 began creating (${NEW_CATEGORIES.map((c) => `*${c}*`).join(', ')}) are not created, as before Task 4. That run keeps the widened and the in-run guards, so it is "the gate restored, with the new guards" — not the creator of \`main\` as it stood. Every *new* record below is one the ungated creator makes and no pin carries; a pinned record is one of today's *Acta*-born records, made again with its id.`);
p();
p(`- Shelf records read: ${docs.length}. *Acta*-born records in the committed data: ${bornAas} AAS-born, ${bornAss} ASS-born (${bornAas + bornAss}); pins: ${pins.length}.`);
p(`- Created by the ungated creator: ${now.created.length} — ${pinnedNow} pinned (re-created), **${fresh.length} new** (${freshAas.length} AAS-born, ${freshAss.length} ASS-born). Held: ${now.held.length}. Flagged pinned records: ${now.flagged.length}.`);
p(`- With the gate restored: ${legacy.created.length} created, ${legacy.held.length} held (${legacyGateHolds.length} by the gate), ${legacy.flagged.length} flagged.`);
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
const matchedEntries = new Set(acta.result.matches.map((m) => m.entry));
p('| Category | Pope | Index entries | Matched to a shelf record | New records | Pinned | Held |');
p('|---|---|---:|---:|---:|---:|---:|');
for (const category of NEW_CATEGORIES) {
  const es = entriesOf(category);
  const popes = [...new Set(es.map((e) => e.pope))].sort();
  for (const pope of popes) {
    const ofPope = es.filter((e) => e.pope === pope);
    const set = new Set(ofPope);
    const created = now.created.filter((c) => set.has(c.entry));
    p(`| ${md(category)} | ${md(pope)} | ${ofPope.length} | ${ofPope.filter((e) => matchedEntries.has(e)).length} | ${created.filter(isNew).length} | ${created.filter((c) => !isNew(c)).length} | ${new Set(now.held.filter((h) => set.has(h.entry)).map((h) => h.entry)).size} |`);
  }
  const set = new Set(es);
  const created = now.created.filter((c) => set.has(c.entry));
  p(`| **${md(category)}** | **all** | ${es.length} | ${es.filter((e) => matchedEntries.has(e)).length} | ${created.filter(isNew).length} | ${created.filter((c) => !isNew(c)).length} | ${new Set(now.held.filter((h) => set.has(h.entry)).map((h) => h.entry)).size} |`);
}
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
p('### Flagged pinned records by reason');
p();
const flagByReason = count(now.flagged, (f) => f.reason);
const legacyFlagByReason = count(legacy.flagged, (f) => f.reason);
p('| Reason | Now | With the gate |');
p('|---|---:|---:|');
for (const r of [...new Set([...flagByReason.keys(), ...legacyFlagByReason.keys()])].sort()) p(`| ${r} | ${flagByReason.get(r) ?? 0} | ${legacyFlagByReason.get(r) ?? 0} |`);
p(`| **Total** | ${now.flagged.length} | ${legacy.flagged.length} |`);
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
p(`One row per newly held entry (${newlyHeld.length} rows, ${new Set(newlyHeld.map((h) => h.entry)).size} entries): held now, and with the gate restored either held by the gate alone (${newlyHeld.filter((h) => before(h.entry) === 'gate').length} rows) or created (${newlyHeld.filter((h) => before(h.entry) === 'created').length} rows: the in-run guard, reading the records the gate's fall adds).${newlyHeld.some((h) => before(h.entry) === 'none') ? ` ${newlyHeld.filter((h) => before(h.entry) === 'none').length} rows the comparison run did not reach.` : ''} Candidate ids are final; a candidate marked *held, not minted* is another entry of the run, held, whose id would be the one shown.`);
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
  for (const h of [...released].sort((a, b) => refOrder(a.entry, b.entry))) p(`| ${citeRef(h.entry)} | held: ${h.reason} | ${nowCreated.has(h.entry) ? 'created' : 'not reached'} |`);
  for (const c of [...lostCreated].sort((a, b) => refOrder(a.entry, b.entry))) p(`| ${citeRef(c.entry)} | created ${code(c.record.id)} | ${nowHeld.has(c.entry) ? 'held' : 'not reached'} |`);
  p();
}

p('## 4. Flagged');
p();
p(`One row per flagged pinned record (${now.flagged.length}): created, its id being permanent, and named for the owner. The check is the widened guard (another record of the pope, of any genre and year, with the incipit) or the in-run guard (another entry of the run). A candidate marked *held, not minted* is an entry of the run the guards hold: its id, shown as it would be minted, is never written.`);
p();
// By entry and reason (the entries are the join's, shared by both runs): the ids of `now`
// are final, the comparison run's are not.
const legacyFlags = new Map<ActaEntry, Set<string>>();
for (const f of legacy.flagged) legacyFlags.set(f.entry, new Set([...(legacyFlags.get(f.entry) ?? []), f.reason]));
const flaggedBefore = (f: { entry: ActaEntry; reason: string }) => legacyFlags.get(f.entry)?.has(f.reason) ?? false;
p(`*With the gate* says whether the comparison run raises the same flag: ${now.flagged.filter((f) => !flaggedBefore(f)).length} of the ${now.flagged.length} are raised only now, by the records the gate's fall adds.`);
p();
p('| Reference | Id | Check | With the gate | Candidates | Note |');
p('|---|---|---|---|---|---|');
for (const f of [...now.flagged].sort((a, b) => refOrder(a.entry, b.entry) || (a.reason < b.reason ? -1 : 1))) {
  p(`| ${citeRef(f.entry)} | ${code(f.record.id)} | ${f.reason} | ${flaggedBefore(f) ? 'flagged' : 'new flag'} | ${cands(f.candidates)} | ${md(f.note)} |`);
}
p();

process.stdout.write(out.join('\n'));
