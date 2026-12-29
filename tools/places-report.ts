/**
 * The places the AAS index prints for its homilies and addresses, measured before they are applied
 * (places and journeys spec §4.1, §8: "the extraction rule for Latin place phrases, measured against
 * every journey line, with its blast radius reported"; places phase 1 plan, Task 1). NEVER run by the
 * harvest. It reads the index fixtures only, as the join loads them (loadActaIndexes over every
 * source, in index order), and the reader of tools/src/places/read.ts over every entry the address
 * rule covers (addressRuled): the AAS entries of the address categories and those ACTA_CREATE_AS names.
 *
 * It reports what the reader reads, what it carries, what it gives `two-places`, and what it leaves
 * unread: by category, by decade, every distinct printed form with three sample lines, and the most
 * frequent shapes of the unread lines, so that a form the reader misses is visible. Every number is
 * computed; the output is sorted and carries no date of generation. It never writes data/; of data/ it
 * reads the gazetteer and its review queue (§7, Task 2), which tools/gazetteer.ts writes, and, for §8
 * only, the harvested records (data/documents/, Task 3): the places the harvest wrote, and what
 * applyPlaces withholds, recomputed on a copy of the records with their places taken off.
 *
 * Usage: npx tsx tools/places-report.ts > docs/superpowers/reports/2026-12-26-places.md
 */
import { citeRef, loadActaIndexes } from './src/acta/join.js';
import { addressRuled } from './src/acta/address.js';
import { categoryForHeading } from './src/acta/categories.js';
import { entryText, lineWords, placeKey, placesForEntries, placeText, readPlaceForms, type PlaceReading } from './src/places/read.js';
import { formStatus, loadGazetteer, resolveForm, resolveReading, resolveUnread, resolveVenues, venueCandidates, REVIEW_PATH, type ReviewItem } from './src/places/gazetteer.js';
import { PLACE_OVERRIDES, PLACE_ROWS } from './src/places/curation.js';
import { readFileSync, readdirSync } from 'node:fs';
import { decide, reapplyPlaces } from './src/places/apply.js';
import { ACTA_COMMON_DECLARATIONS, ACTA_REPRINTS, overrideKey } from './src/acta/curation.js';
import { PLACE_GENRES, type DocumentRecord } from './src/types.js';
import type { ActaEntry } from './src/acta/index.js';

const { parsed } = loadActaIndexes();
const all = [...parsed.values()].flatMap((p) => p.entries);
const entries = all.filter(addressRuled);
const places = placesForEntries(all);

const cmp = (x: string, y: string) => (x < y ? -1 : x > y ? 1 : 0);
const md = (s: string) => s.replace(/\|/g, '\\|').replace(/`/g, "'");
const code = (s: string) => `\`${md(s)}\``;
const cut = (s: string, n = 160) => (s.length > n ? `${s.slice(0, n)}…` : s);
const catId = (e: ActaEntry) => categoryForHeading(e.category)?.id ?? e.category;
const decade = (e: ActaEntry) => `${e.year - (e.year % 10)}s`;
const ref = (e: ActaEntry) => citeRef(e);
const sample = (e: ActaEntry) => `${ref(e)}: ${code(cut(lineWords(e.raw)))}`;

type Kind = 'read' | 'carried' | 'two-places' | 'unread';
const kindOf = (p: PlaceReading | 'two-places' | undefined): Kind =>
  p === undefined ? 'unread' : p === 'two-places' ? 'two-places' : p.carried ? 'carried' : 'read';
const KINDS: readonly Kind[] = ['read', 'carried', 'two-places', 'unread'];
const reading = (e: ActaEntry) => places.get(placeKey(e));

// Keys must be unique among the entries the reader covers, or the harvest could not find an entry's place.
const keyCount = new Map<string, number>();
for (const e of entries) keyCount.set(placeKey(e), (keyCount.get(placeKey(e)) ?? 0) + 1);
const dupKeys = [...keyCount].filter(([, n]) => n > 1).map(([k]) => k).sort(cmp);

const out: string[] = [];
const p = (s = '') => out.push(s);

const tally = (label: string, group: (e: ActaEntry) => string, order: (a: string, b: string) => number = cmp) => {
  const rows = new Map<string, Record<Kind, number>>();
  for (const e of entries) {
    const g = group(e);
    const r = rows.get(g) ?? { read: 0, carried: 0, 'two-places': 0, unread: 0 };
    r[kindOf(reading(e))]++;
    rows.set(g, r);
  }
  p(`| ${label} | Entries | Read | Carried | Two places | Unread |`);
  p('|---|---:|---:|---:|---:|---:|');
  const total: Record<Kind, number> = { read: 0, carried: 0, 'two-places': 0, unread: 0 };
  for (const g of [...rows.keys()].sort(order)) {
    const r = rows.get(g)!;
    for (const k of KINDS) total[k] += r[k];
    p(`| ${md(g)} | ${KINDS.reduce((n, k) => n + r[k], 0)} | ${r.read} | ${r.carried} | ${r['two-places']} | ${r.unread} |`);
  }
  p(`| **All** | ${entries.length} | ${total.read} | ${total.carried} | ${total['two-places']} | ${total.unread} |`);
};

const counts: Record<Kind, number> = { read: 0, carried: 0, 'two-places': 0, unread: 0 };
for (const e of entries) counts[kindOf(reading(e))]++;
const withVenue = entries.filter((e) => { const r = reading(e); return r !== undefined && r !== 'two-places' && r.venue !== undefined; });

p('# The places the AAS index prints for its homilies and addresses');
p();
p('Generated by `tools/places-report.ts` from the index fixtures, as the join loads them, in index order. It measures the place reader of `tools/src/places/read.ts` (places and journeys spec §4.1, §7a; places phase 1 plan, Task 1) over every entry the address rule covers (`addressRuled`: the AAS entries of the address categories, and those ACTA_CREATE_AS names), before any place is applied to a record. Of `data/` it reads the gazetteer and its review queue (§7), and, for §1.3 and §8 alone, the records the harvest wrote.');
p();
p('The reader reads a place only in the forms whose meaning is certain, and a line in no such form is **unread**: a locative opening the line (*Manilae, ad sacros Praesules habita*) with the region it prints (*Iacobopoli Chiliae*); a locative before the act\'s own verb (*Mexicopoli habitae allocutiones*, not *Romae habito*, which agrees with a congress); *in urbe X* and its kin (*in oppido*, *in pago*, *in insula*, *in Nassaviensi urbe*) closing their clause; *Statio X*; *In X* with a noun of geography (*In Portu Principis*); *apud X*, X a city (not the Holy See, not a building, not in an envoy\'s title); a city\'s adjective on a building (*in cathedrali templo Varsaviensi*); an airport by its city\'s genitive (*In urbis Romae aëronavium portu*); a building dedicated and then its city (*dicato Bononiae*); a locative in brackets closing the line (*(Veronae)*); and the sites of Rome, the Vatican and Castel Gandolfo, kept as printed (*in Basilica Vaticana*, *in Arce Gandulfi*; spec §7.2). A building beside a place is its `venue`, never the place. An addressee is never a place (*Ad episcopos Poloniae*).');
p();
p('A **carried** place is a group lead\'s (a line naming several acts, *Mexicopoli habitae allocutiones*; a stop and the acts there, *Statio X … ibique …*; or *eadem in urbe*: a single act\'s line never leads, AAS 76 (1984) 1010), given to an *Itinera Apostolica* line after it that prints no place of its own (spec §7a), only while the line is under the same heading, has the lead line\'s date (a new dated stop stops the carry: AAS 71 (1979) 1096, *Allocutiones et homiliae* of 30 September, follows *Statio in urbe Dublino* of the 29th, and the Pope was at Galway and Knock that day), and names no place in a form not read (travel, a city\'s noun or adjective, an airport, *extra*, *apud*, a locative closing the line); a lead line that also travels leads none; a carried line keeps the venue it prints. A place a participle agreeing with a congress earlier in the clause gives (*Congressioni … Romae habitae*, *conventui … in Civitate Vaticana habito*), or the city of a congress the addressees attended, is the congress\'s, not read. A canonisation\'s homily takes the place its entry\'s proclamation line prints. A line whose only place is *eadem in urbe* takes the line before\'s, on whatever day. A line\'s opening journey name (*Iter Apostolicum in Lusitaniam:*) is the journey\'s destination, not the act\'s place: it is set aside and the rest of the line read. A line of the year\'s list of journeys (*SUMMUS PONTIFEX HAS NATIONES INVISIT*) is no act and is not read. **Two places** is a line naming two (spec §5.2), *eadem in urbe* beside another place included: it gives no place.');
p();
p('## 1. Totals');
p();
p(`- Entries the address rule covers: ${entries.length}, in ${new Set(entries.map((e) => `${e.series}|${e.volume}|${e.part ?? ''}`)).size} volumes.`);
p(`- **Read:** ${counts.read}; **carried:** ${counts.carried}; **two places:** ${counts['two-places']}; **unread:** ${counts.unread}.`);
p(`- Of the read and carried, with a venue: ${withVenue.length}.`);
p(`- Distinct printed forms: ${new Set(entries.flatMap((e) => { const r = reading(e); return r === undefined || r === 'two-places' ? [] : [r.printed]; })).size}.`);
p(`- Entries sharing a key (\`pagelessKey\` and page) with another: ${dupKeys.length === 0 ? 'none' : dupKeys.map(code).join(', ')}.`);
p();
p('### 1.1 By category');
p();
tally('Category', catId);
p();
p('### 1.2 By decade');
p();
tally('Decade', decade);
p();
// §1.3 is written with §8, which reads the records: its lines are spliced in here.
const recordsSummaryAt = out.length;

// 2. Every distinct printed form.
const forms = new Map<string, ActaEntry[]>();
for (const e of entries) {
  const r = reading(e);
  if (r === undefined || r === 'two-places') continue;
  forms.set(r.printed, [...(forms.get(r.printed) ?? []), e]);
}
p('## 2. Every printed form');
p();
p('Every distinct printed place, by the number of entries that carry it (read or carried), then alphabetically, with up to three sample lines in index order. A carried entry is marked *(carried)*; the venue, where there is one, follows the line.');
p();
p('| Printed | Entries | Of them carried | Sample lines |');
p('|---|---:|---:|---|');
for (const [form, es] of [...forms].sort((a, b) => b[1].length - a[1].length || cmp(a[0], b[0]))) {
  const carried = es.filter((e) => (reading(e) as PlaceReading).carried).length;
  const lines = es.slice(0, 3).map((e) => {
    const r = reading(e) as PlaceReading;
    return `${sample(e)}${r.carried ? ' *(carried)*' : ''}${r.venue ? ` — venue ${code(r.venue)}` : ''}`;
  });
  p(`| ${code(form)} | ${es.length} | ${carried} | ${lines.join('<br>')} |`);
}
p();

// 3. Two places, and the carried.
p('## 3. The lines naming two places');
p();
const two = entries.filter((e) => reading(e) === 'two-places');
if (two.length === 0) p('None.');
for (const e of two) p(`- ${sample(e)}`);
p();
p('## 4. The carried places');
p();
const carried = entries.filter((e) => kindOf(reading(e)) === 'carried');
if (carried.length === 0) p('None.');
for (const e of carried) p(`- ${code((reading(e) as PlaceReading).printed)} — ${sample(e)}`);
p();

// 5. The unread line shapes.
/** A line's shape: its first five words, a capitalised word (but the first) written X, a number N. */
const shape = (e: ActaEntry): string => entryText(e).replace(/[«»"“”]/g, ' ').split(/\s+/).filter((w) => w !== '').slice(0, 5)
  .map((w, i) => (/^\d/u.test(w) ? 'N' : i > 0 && /^\p{Lu}/u.test(w) ? 'X' : w.replace(/[,;:.]+$/u, ''))).join(' ');
const unread = entries.filter((e) => kindOf(reading(e)) === 'unread');
const shapes = new Map<string, ActaEntry[]>();
for (const e of unread) shapes.set(shape(e), [...(shapes.get(shape(e)) ?? []), e]);
// 4a. Known misreadings by the index: lines the reader reads as the index prints them, where the index is wrong.
/** The index prints *(Romae)* after a prison outside Rome; Task 2 overrides these by curated rows (the coordinator's ruling, Task 1 review). */
const KNOWN_MISREADINGS: readonly { ref: string; printed: string; why: string }[] = [
  { ref: 'AAS 111 (2019) 693', printed: 'Romae', why: 'the prison of Velletri (*Domum Detentionis Velitrarum*), outside Rome' },
  { ref: 'AAS 114 (2022) 563', printed: 'Romae', why: 'the prison of Civitavecchia (*Institutum Paenitentiarium Centumcellarum*), outside Rome' },
];
p('## 4a. Known misreadings by the index');
p();
p('Lines the reader reads as the index prints them, where the index itself is wrong. Task 2 overrides them with curated rows; the generator checks that each still reads as listed.');
p();
for (const k of KNOWN_MISREADINGS) {
  const es = entries.filter((e) => ref(e) === k.ref && (reading(e) as PlaceReading | undefined)?.printed === k.printed);
  if (es.length === 0) throw new Error(`known misreading ${k.ref} no longer reads ${k.printed}`);
  for (const e of es) p(`- ${sample(e)}: read ${code(k.printed)}; ${k.why}.`);
}
p();
p('## 5. The most frequent unread line shapes');
p();
p(`The 30 most frequent shapes of the ${unread.length} unread lines (a line\'s first five words, a capitalised word but the first written X, a number N), with the number of lines and of *Itinera Apostolica* lines of each, and two sample lines. A form the reader misses shows here.`);
p();
p('| Shape | Lines | Itinera | Sample lines |');
p('|---|---:|---:|---|');
for (const [s, es] of [...shapes].sort((a, b) => b[1].length - a[1].length || cmp(a[0], b[0])).slice(0, 30)) {
  p(`| ${code(s)} | ${es.length} | ${es.filter((e) => catId(e) === 'Itinera Apostolica').length} | ${es.slice(0, 2).map(sample).join('<br>')} |`);
}
p();
p('## 6. The unread *Itinera Apostolica* lines');
p();
const unreadItinera = unread.filter((e) => catId(e) === 'Itinera Apostolica');
p(`Every unread line of the journeys\' heading (${unreadItinera.length}), in index order: where the reader reads none of the forms above, or the line names no place.`);
p();
for (const e of unreadItinera) p(`- ${sample(e)}`);


// 7. The gazetteer (Task 2).
const g = loadGazetteer();
const queue = (JSON.parse(readFileSync(REVIEW_PATH, 'utf8')) as { forms: ReviewItem[] }).forms;
const formsOfEntry = (e: ActaEntry): string[] => {
  const r = reading(e);
  return r === undefined ? [] : r === 'two-places' ? readPlaceForms(placeText(e)).forms.map((f) => f.printed) : [r.printed];
};
const formReadings = new Map<string, number>();
for (const e of entries) for (const f of formsOfEntry(e)) formReadings.set(f, (formReadings.get(f) ?? 0) + 1);
const curatedForms = new Set(PLACE_ROWS.flatMap((r) => Object.keys(r.forms)));
type FormKind = 'auto' | 'reviewed' | 'ambiguous' | 'unresolved';
const formKind = (f: string): FormKind => {
  const st = formStatus(g, f);
  if (st !== null) return st;
  return g.ambiguous.has(f) ? 'ambiguous' : 'unresolved';
};
const autoInReviewed = [...g.values()].reduce((n, e) => n + (e.autoForms?.length ?? 0), 0);
const fk: Record<FormKind, { forms: number; readings: number }> = { auto: { forms: 0, readings: 0 }, reviewed: { forms: 0, readings: 0 }, ambiguous: { forms: 0, readings: 0 }, unresolved: { forms: 0, readings: 0 } };
for (const [f, n] of formReadings) { fk[formKind(f)].forms++; fk[formKind(f)].readings += n; }
const outcomes = { place: 0, unresolved: 0, ambiguous: 0, 'two-places': 0 };
const collapsed: string[] = [];
const overridden: string[] = [];
const byCountry = new Map<string, number>();
for (const e of entries) {
  const r = reading(e);
  if (r === undefined) continue;
  const x = resolveReading(g, r, e);
  outcomes[x.kind]++;
  if (x.kind !== 'place') continue;
  const place = g.get(x.id)!;
  const c = place.country ?? (place.countries ?? []).join('/');
  byCountry.set(c, (byCountry.get(c) ?? 0) + 1);
  if (x.collapsed) collapsed.push(`- ${sample(e)}: ${x.collapsed.map(code).join(' and ')} give ${code(x.id)}`);
  // An override whose form resolves to the place it gives sets nothing aside: it drops the `near` an *apud* would give.
  if (x.override) {
    overridden.push(resolveForm(g, x.printed) === x.id
      ? `- ${sample(e)}: ${code(x.printed)} resolves to ${code(x.id)}; the override gives it without \`near\` (PLACE_OVERRIDES ${code(x.override)})`
      : `- ${sample(e)}: ${code(x.printed)} set aside for ${code(x.id)} (PLACE_OVERRIDES ${code(x.override)})`);
  }
}
// The overrides of lines the reader reads no place for (`printed: null`): the place of the line before.
for (const e of entries) {
  if (reading(e) !== undefined) continue;
  const x = resolveUnread(g, e);
  if (x !== null) overridden.push(`- ${sample(e)}: no place read; ${code(x.id)} given, as ${code(x.printed)}${x.venue ? `, ${code(x.venue)}` : ''} (PLACE_OVERRIDES ${code(x.override!)})`);
}
// The venue rule (resolveVenues): the cities closing a building phrase on a line the reader reads no place for and no
// override places. Every candidate of such a line is counted, whether or not another candidate of the line resolves:
// those the gazetteer does not know are refused, those it holds as ambiguous are withheld, and the resolved ones go to
// the conflict check (decide), which places the line or, naming two different places, leaves it unplaced.
const byVenue: string[] = [];
const venueConflicting: string[] = [];
const venueRefused: string[] = [];
const venueAmbiguous: string[] = [];
for (const e of entries) {
  if (reading(e) !== undefined || resolveUnread(g, e) !== null) continue;
  for (const c of venueCandidates(g, e)) {
    if (c.resolves === null) venueRefused.push(c.printed);
    else if (c.resolves === 'ambiguous') venueAmbiguous.push(c.printed);
  }
  const resolved = resolveVenues(g, e);
  const x = decide(g, resolved);
  if (x.kind === 'place') byVenue.push(`- ${sample(e)}: ${code(x.place.printed)} gives ${code(x.place.id)}, venue ${code(x.place.venue!)}`);
  else if (x.kind === 'conflicting') venueConflicting.push(`- ${sample(e)}: ${resolved.map((r) => `${code(r.printed)} (${code(r.id)})`).join(' and ')} name different places; none given`);
}
const venueRefusedForms = [...new Set(venueRefused)].sort(cmp);
const venueAmbiguousForms = [...new Set(venueAmbiguous)].sort(cmp);
const occurrences = (n: number, forms: string[], what: string, verb: string): string =>
  `${n} candidate ${n === 1 ? 'occurrence' : 'occurrences'}, of ${forms.length} distinct ${forms.length === 1 ? 'form' : 'forms'} ${what}, ${n === 1 ? 'is' : 'are'} ${verb}${forms.length === 0 ? '' : ` (${forms.map(code).join(', ')})`}`;
const status = { auto: 0, reviewed: 0, unresolved: 0 };
for (const e of g.values()) status[e.status]++;
p('');
p('## 7. The gazetteer');
p();
p('Measured from `data/gazetteer.json` and `data/gazetteer-review.json`, which `tools/gazetteer.ts` writes (places phase 1 plan, Task 2): every printed form above, and every form of a line naming two places, mapped to a place by a curated row (`tools/src/places/curation.ts`, **reviewed**) or by the evidence bar (**auto**: exactly one candidate on Wikidata is a human settlement or a country, with one country, the qualifier\'s where the line prints one, and bears a Latin label or alias equal to a nominative of the form, or failing that an English one equal to the form as printed), or left in the review queue: **ambiguous** where two or more candidates pass, **unresolved** where none does. A reading resolves through `resolveReading`: a curated override first, then the form; a line naming two places collapses to one where one lies within the other or one is a city after *apud* beside the site the line names.');
p();
p(`- Entries: ${g.size} (auto ${status.auto}, reviewed ${status.reviewed}, unresolved ${status.unresolved}); of them sites with \`within\`: ${[...g.values()].filter((e) => e.within).length}, countries: ${[...g.values()].filter((e) => e.level === 'country').length}, regions: ${[...g.values()].filter((e) => e.level === 'region').length}.`);
p(`- Forms: ${formReadings.size}, each counted by its own status (\`formStatus\`). **Auto:** ${fk.auto.forms} (${fk.auto.readings} readings; of them ${autoInReviewed} in a reviewed entry, its \`autoForms\`); **reviewed:** ${fk.reviewed.forms} (${fk.reviewed.readings}); **ambiguous:** ${fk.ambiguous.forms} (${fk.ambiguous.readings}); **unresolved:** ${fk.unresolved.forms} (${fk.unresolved.readings}).`);
p(`- Readings (read, carried and two-places entries): ${KINDS.slice(0, 3).reduce((n, k) => n + counts[k], 0)}. **Resolved to a place:** ${outcomes.place}; unresolved: ${outcomes.unresolved}; ambiguous: ${outcomes.ambiguous}; two places kept: ${outcomes['two-places']}.`);
p(`- Curated rows: ${PLACE_ROWS.length} (${curatedForms.size} forms); overrides: ${PLACE_OVERRIDES.length}; review queue: ${queue.length} forms.`);
p();
p('### 7.1 The lines naming two places, collapsed to one');
p();
if (collapsed.length === 0) p('None.');
for (const l of collapsed) p(l);
p();
p('### 7.2 The overrides');
p();
if (overridden.length === 0) p('None.');
for (const l of overridden) p(l);
p();
p('### 7.2a The venue rule');
p();
p(`A line the reader reads no place for, and no override places, is read once more for a city closing a building phrase, \`in <building> (up to four words) <City>\` (*in Platea Maiore Bononiae*; \`readVenueCity\`, read.ts): the place is given only where the gazetteer already knows the form (\`resolveVenues\`, gazetteer.ts), so the rule adds no form to the gazetteer and never sets a reading aside (owner, 2026-12-27; venues-and-angelus-marker spec §2). ${byVenue.length} ${byVenue.length === 1 ? 'entry is' : 'entries are'} placed so; ${venueConflicting.length} ${venueConflicting.length === 1 ? 'entry names' : 'entries name'} two different places so and ${venueConflicting.length === 1 ? 'is' : 'are'} left unplaced; ${occurrences(venueRefused.length, venueRefusedForms, 'the gazetteer does not know', 'refused')}; ${occurrences(venueAmbiguous.length, venueAmbiguousForms, 'the gazetteer holds as ambiguous', 'withheld')}. Every candidate of a line is counted, also those before or after the one that places it.`);
p();
for (const l of byVenue) p(l);
for (const l of venueConflicting) p(l);
p();
p('### 7.3 Resolved readings by country');
p();
p('| Country | Readings |');
p('|---|---:|');
for (const [c, n] of [...byCountry].sort((a, b) => b[1] - a[1] || cmp(a[0], b[0]))) p(`| ${md(c)} | ${n} |`);
p();
p('### 7.4 The forms left unresolved or ambiguous');
p();
p('Every form of the review queue, by the number of readings it holds back, with its reason, the candidates the evidence bar saw (settlements first; a matching name marked), and the first line that reads it.');
p();
p('| Form | Readings | Reason | Candidates | Sample |');
p('|---|---:|---|---|---|');
for (const r of queue) {
  const cands = r.candidates.slice(0, 4).map((c) => `${c.wikidata} ${md(c.label)}${c.countries.length ? ` (${c.countries.join('/')})` : ''}${c.settlement ? '' : ' [not a settlement]'}${c.matched ? ` [${c.matched}]` : ''}`).join('; ');
  p(`| ${code(r.form)} | ${r.readings} | ${r.reason} | ${cands || '—'} | ${md(cut(r.sample, 120))} |`);
}


// 8. The records (Task 3): the places the harvest wrote, and what it withheld.
const docs = readdirSync('data/documents').filter((f) => f.endsWith('.json')).sort(cmp)
  .flatMap((f) => JSON.parse(readFileSync(`data/documents/${f}`, 'utf8')) as DocumentRecord[]);
const { applied, drift } = reapplyPlaces(docs, all, g);
const placedDocs = docs.filter((d) => d.place !== undefined);
// The places a common declaration's own text gives (place.source `acta-text`), or its vatican.va page where the Acta print none
// (`vatican.va`, homilies cross-match spec §8.2): reapplyPlaces carries them as written and the index reader never reads them,
// so they are verified here against their ACTA_COMMON_DECLARATIONS rows (PR #90's review).
const textPlaced = placedDocs.filter((d) => d.place!.source === 'acta-text');
const shelfPlacedDeclarations = placedDocs.filter((d) => d.genre === 'common-declaration' && d.place!.source === 'vatican.va');
const declarationAt = new Map(docs.filter((d) => d.genre === 'common-declaration' && d.acta?.series === 'AAS')
  .map((d) => [`${d.acta!.volume + 1908}:${d.acta!.page}`, d]));
const textDrift = Object.entries(ACTA_COMMON_DECLARATIONS).flatMap(([key, row]) => {
  const [year, page] = key.split(':');
  const d = declarationAt.get(`${year}:${row.page ?? page}`);
  // A row's Acta place (`acta-text`), or, where the Acta print none, the one its vatican.va page names (`vatican.va`, homilies cross-match spec §8.2).
  const want = row.place !== undefined
    ? JSON.stringify({ id: row.place.id, printed: row.place.printed, source: 'acta-text', ...(row.place.venue !== undefined ? { venue: row.place.venue } : {}) })
    : row.shelfPlace !== undefined ? JSON.stringify({ id: row.shelfPlace.id, printed: row.shelfPlace.printed, source: 'vatican.va' }) : undefined;
  const got = d?.place === undefined ? undefined : JSON.stringify({ id: d.place.id, printed: d.place.printed, source: d.place.source, ...(d.place.venue !== undefined ? { venue: d.place.venue } : {}) });
  return d === undefined || want !== got ? [key] : [];
});
const placedBy = new Map<string, number>();
for (const d of placedDocs) placedBy.set(d.genre!, (placedBy.get(d.genre!) ?? 0) + 1);
const eligible = docs.filter((d) => d.genre !== null && PLACE_GENRES.has(d.genre));
p();
p('## 8. The records');
p();
p('The `place` field the harvest writes (`tools/src/places/apply.ts`, places phase 1 plan, Task 3), read from `data/documents/`: from the index, on homilies and addresses only (a common declaration\'s place is its own text\'s, below), matched to the index entries each record cites by its `acta` reference (the page\'s own entries, an entry citing it among its further pages, a later printing `ACTA_REPRINTS` ties to it), and resolved as §7. A record whose entries read different places, or a place beside a reading that does not resolve, is **conflicting** (plan, Review Focus 4); a record on a page `ACTA_SHARED_PAGES` curates as opening two acts, whose own entry of the day its title does not tell apart, takes neither act\'s place (two entries of one page and day elsewhere are one act the index lists twice, and both are read); a reading unresolved, ambiguous or naming two places gives no place. The withheld are recomputed here on a copy of the records with their places taken off; a record whose recomputed place differs from the one written is listed as drift (expected none).');
p();
p(`- Homilies, addresses and Angelus addresses (PLACE_GENRES): ${eligible.length}; with an \`acta\` reference: ${eligible.filter((d) => d.acta !== undefined).length}.`);
p(`- **Placed:** ${placedDocs.length} (${[...placedBy].sort((a, b) => cmp(a[0], b[0])).map(([k, n]) => `${k} ${n}`).join(', ')}); carried: ${placedDocs.filter((d) => d.place!.carried).length}; near (*apud*): ${placedDocs.filter((d) => d.place!.near).length}; with a venue: ${placedDocs.filter((d) => d.place!.venue !== undefined).length}.`);
p(`- **Withheld:** unresolved ${applied.unresolved.length}, ambiguous ${applied.ambiguous.length}, two places ${applied.twoPlaces.length}, conflicting ${applied.conflicting.length}, on a page another act of the day shares ${applied.sharedPage.length}.`);
p(`- Drift between the written index places (\`aas-index\`) and applyPlaces: ${drift.length === 0 ? 'none' : drift.join(', ')}.`);
const joinPlaced = placedDocs.filter((d) => d.place!.source === 'vatican.va' && d.genre !== 'common-declaration');
p(`- The places from vatican.va (\`vatican.va\`; ${joinPlaced.length} placed, ${[...new Set(joinPlaced.map((d) => d.genre))].sort().join(', ') || 'none'}): the homilies cross-match's (\`tools/src/crossmatch/apply.ts\`, its spec §5.5), added from the shelf title only on a joined homily the index gave no place and withheld none for, and listed in its report (\`docs/superpowers/reports/2026-12-27-homilies-cross-match.md\` §9); reapplyPlaces carries them as written. A common declaration's vatican.va place is its row's, counted in the next line. All are counted in *Placed* above and in §1.`);
p(`- The common declarations' places, read from the act's own text (\`acta-text\`; ${textPlaced.length} placed), or, where the Acta print none, from the one place of signing its vatican.va page names (\`vatican.va\`, its row's \`shelfPlace\`; ${shelfPlacedDeclarations.length} placed; homilies cross-match spec §8.2): not recomputed by applyPlaces, which carries them as written; their drift from the \`ACTA_COMMON_DECLARATIONS\` rows: ${textDrift.length === 0 ? 'none' : textDrift.map(code).join(', ')}.`);
p();
p('### 8.1 The withheld records');
p();
const withheld = [
  ...applied.unresolved.map((x) => `- ${code(x.id)}: unresolved ${code(x.printed)}`),
  ...applied.ambiguous.map((x) => `- ${code(x.id)}: ambiguous ${code(x.printed)}`),
  ...applied.twoPlaces.map((x) => `- ${code(x.id)}: two places ${x.printed.map(code).join(', ')}`),
  ...applied.conflicting.map((id) => `- ${code(id)}: conflicting`),
  ...applied.sharedPage.map((id) => `- ${code(id)}: on a page another act of the day shares`),
].sort(cmp);
if (withheld.length === 0) p('None.');
for (const l of withheld) p(l);
p();
p('### 8.2 The places read after *apud*');
p();
const near = placedDocs.filter((d) => d.place!.near).sort((a, b) => cmp(a.id, b.id));
if (near.length === 0) p('None.');
for (const d of near) p(`- ${code(d.id)} (${citeRef(d.acta!)}): ${code(d.place!.printed)} → ${code(d.place!.id)}`);
p();
p('### 8.3 Readings no record takes');
p();
p('Entries whose reading resolves to a place but whose reference no homily or address of the registry carries: the acts the creator holds (most of them *Itinera Apostolica* lines), or a record of another genre. By category.');
p();
const carriedRefs = new Set(eligible.filter((d) => d.acta !== undefined).map((d) => `${d.acta!.series}:${d.acta!.volume}${d.acta!.part ? `-${d.acta!.part}` : ''}:${d.acta!.page}`));
const untaken = new Map<string, number>();
for (const e of entries) {
  const r = reading(e);
  // A two-places reading counts where resolveReading collapses it to one place (§7.1).
  if (r === undefined || resolveReading(g, r, e).kind !== 'place') continue;
  const refs = [e.page, ...(e.alsoPages ?? [])].map((pg) => `${e.series}:${e.volume}${e.part ? `-${e.part}` : ''}:${pg}`);
  const reprint = ACTA_REPRINTS[overrideKey(e)];
  if (reprint !== undefined) refs.push(reprint.citationOf);
  if (refs.some((k) => carriedRefs.has(k))) continue;
  untaken.set(catId(e), (untaken.get(catId(e)) ?? 0) + 1);
}
p('| Category | Entries |');
p('|---|---:|');
for (const [c, n] of [...untaken].sort((a, b) => b[1] - a[1] || cmp(a[0], b[0]))) p(`| ${md(c)} | ${n} |`);
p(`| **All** | ${[...untaken.values()].reduce((a, b) => a + b, 0)} |`);

// 1.3 The records by pope: the summary of §8, spliced into §1.
{
  const first = new Map<string, string>();
  for (const d of eligible) if (!first.has(d.issuerId) || d.date < first.get(d.issuerId)!) first.set(d.issuerId, d.date);
  const row = () => ({ eligible: 0, placed: 0, carried: 0, unresolved: 0, ambiguous: 0, twoPlaces: 0, conflicting: 0, sharedPage: 0 });
  const by = new Map<string, ReturnType<typeof row>>();
  const of = (issuer: string) => { const r = by.get(issuer) ?? row(); by.set(issuer, r); return r; };
  const issuerOf = new Map(docs.map((d) => [d.id, d.issuerId]));
  for (const d of eligible) {
    const r = of(d.issuerId);
    r.eligible++;
    if (d.place !== undefined) { r.placed++; if (d.place.carried) r.carried++; }
  }
  for (const x of applied.unresolved) of(issuerOf.get(x.id)!).unresolved++;
  for (const x of applied.ambiguous) of(issuerOf.get(x.id)!).ambiguous++;
  for (const x of applied.twoPlaces) of(issuerOf.get(x.id)!).twoPlaces++;
  for (const id of applied.conflicting) of(issuerOf.get(id)!).conflicting++;
  for (const id of applied.sharedPage) of(issuerOf.get(id)!).sharedPage++;
  const lines: string[] = ['### 1.3 The records, by pope', ''];
  lines.push('The `place` the harvest wrote on the homilies and addresses of each issuer (§8), and the records it withheld one from: a reading **unresolved** or **ambiguous**, a line naming **two places**, entries reading different places (**conflicting**), or a page another act of the day shares. By the date of the issuer\'s first homily or address.');
  lines.push('');
  lines.push('| Issuer | Homilies and addresses (Angelus included) | Placed | Of them carried | Unresolved | Ambiguous | Two places | Conflicting | Shared page |');
  lines.push('|---|---:|---:|---:|---:|---:|---:|---:|---:|');
  const total = row();
  for (const [issuer, r] of [...by].sort((a, b) => cmp(first.get(a[0]) ?? '', first.get(b[0]) ?? '') || cmp(a[0], b[0]))) {
    for (const k of Object.keys(total) as Array<keyof typeof total>) total[k] += r[k];
    lines.push(`| \`${issuer}\` | ${r.eligible} | ${r.placed} | ${r.carried} | ${r.unresolved} | ${r.ambiguous} | ${r.twoPlaces} | ${r.conflicting} | ${r.sharedPage} |`);
  }
  lines.push(`| **All** | ${total.eligible} | ${total.placed} | ${total.carried} | ${total.unresolved} | ${total.ambiguous} | ${total.twoPlaces} | ${total.conflicting} | ${total.sharedPage} |`);
  lines.push('');
  out.splice(recordsSummaryAt, 0, ...lines);
}

process.stdout.write(`${out.join('\n')}\n`);
