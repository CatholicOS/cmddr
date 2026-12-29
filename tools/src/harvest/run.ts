import { readFileSync, writeFileSync, mkdirSync, existsSync, rmSync } from 'node:fs';
import { parseFlatIndex } from './flat.js';
import { parseShelfIndex } from './shelf.js';
import { resolveShelfPages } from './shelfPages.js';
import { toDocument, MissingOccasionYearError } from './toDocument.js';
import { fixtureName } from './fixtures.js';
import { keepMoreSpecific } from './merge.js';
import { parseCouncilIndex } from './council.js';
import { assignProvisionalOrdinals } from './ordinals.js';
import { assertIdsUnique, resolveIncipitCollisions } from './collisions.js';
import {
  POPES, COUNCILS, DATE_CORRECTIONS, DUPLICATE_MERGES, ADJUDICATED_DISTINCT, isErectionCandidate,
  isMessagesShelf,
} from '../mappings/index.js';
import { issuerLocalPart, mintId } from '../ids.js';
import { slugify } from '../slug.js';
import { applyActa, citeKey, citeRef } from '../acta/join.js';
import { categoryForHeading } from '../acta/categories.js';
import { candidateKey, createFromActa, isReviewFirstFlag } from '../acta/create.js';
import type { ActaCandidate } from '../acta/match.js';
import { loadActaPins, indexPins, applyPins, assertPinnedIdsKept, assertOverrideSubjectsKept, checkPins, pinKey, pinSuccessor } from '../acta/pins.js';
import { applyAssBriefForm } from '../acta/ass-rulings.js';
import { applyPlaces } from '../places/apply.js';
import { applyWithAngelus } from '../acta/with-angelus.js';
import { loadGazetteer } from '../places/gazetteer.js';
import { assertReleasesJoined, placedHolds, releaseCorroborated, releasedByItem } from '../crossmatch/release.js';
import { HOMILIES_RETRIEVED, loadHomilyShelves } from '../crossmatch/shelf.js';
import { joinHomilies } from '../crossmatch/join.js';
import { applyHomilyJoins } from '../crossmatch/apply.js';
import { HOMILY_SHELF_JOINS } from '../crossmatch/curation.js';
import type { DocumentRecord, HarvestItem } from '../types.js';


/** The trailing document slug of a resolved vatican.va URL, e.g. `hf_..._05051888_in-plurimis.html`
 *  -> `in-plurimis`. Null when the URL is absent or does not carry the `_{DDMMYYYY|YYYYMMDD}_` shape. */
function urlDocSlug(url: string | null): string | null {
  const m = url?.match(/_\d{8}_([a-z0-9-]+)\.html/);
  return m ? m[1]! : null;
}

/** The document-type marker of a resolved vatican.va URL -- the segment immediately before the
 *  date, e.g. `hf_j-xxiii_apl_19610929_religioso-convegno.html` -> `apl`. Across shelves this
 *  merely restates the shelf (`enc` on encyclicals, `lett` on letters), which is why it cannot
 *  be part of pass 2's key; within one shelf it is the only thing separating a letter from a
 *  different text published alongside it (`apl` against `meditation`). */
function urlDocType(url: string | null): string | null {
  const m = url?.match(/_([a-z-]+)_\d{8}_[a-z0-9-]+\.html/);
  return m ? m[1]! : null;
}

/** The date the checked-in *pope* fixtures in tools/fixtures/ were fetched from vatican.va.
 *  This is the source-of-truth default for pope fixtures; must be updated whenever those
 *  fixtures are refreshed. A council fixture's retrieval date lives on its own COUNCILS row
 *  (tools/src/mappings/councils.ts) instead and must be updated there -- see retrievedFor
 *  below, which never restamps this value onto a council's records.
 *  Can be overridden with the RETRIEVED env var for testing or when refreshing fixtures. */
const FIXTURES_RETRIEVED = '2026-09-12';
/**
 * The fetch date to stamp on one item's record. A council is fetched separately from the
 * pope pages and carries its own date, so FIXTURES_RETRIEVED is not restamped onto it and
 * it is not stamped with a date a day before its own fixture was fetched. An explicit
 * RETRIEVED override still wins over both, for a whole-corpus refresh.
 */
const retrievedFor = (item: HarvestItem): string =>
  process.env.RETRIEVED
  ?? COUNCILS.find((c) => c.pageSlug === item.pageSlug)?.retrieved
  ?? FIXTURES_RETRIEVED;
const fixture = (n: string) => readFileSync(`tools/fixtures/${n}.html`, 'utf8');

const items: HarvestItem[] = [];
for (const pope of POPES) {
  if (pope.era === 'flat') {
    items.push(...parseFlatIndex(fixture(pope.pageSlug), pope.pageSlug));
  } else {
    for (const shelf of pope.shelves) {
      const index = fixture(fixtureName(pope.pageSlug, shelf));
      const pages = resolveShelfPages(index, shelf);
      if (pages.kind === 'aggregate') {
        items.push(...parseShelfIndex(index, pope.pageSlug, shelf));
      } else {
        for (const year of pages.years) {
          items.push(...parseShelfIndex(
            fixture(fixtureName(pope.pageSlug, shelf, year)), pope.pageSlug, shelf));
        }
      }
    }
  }
}

// Councils are read from their own archive index, not from a pope's page. Their items
// carry `shelf: null` and a council pageSlug, so the three dedupe passes below -- all
// keyed on pageSlug -- can never merge a conciliar act with a papal one.
for (const council of COUNCILS) {
  items.push(...parseCouncilIndex(fixture(council.pageSlug), council));
}

// Hand-curated corrections to demonstrable transcription errors on the source pages
// (spec §5.2, mapping tables). Applied before dedupe so the corrected date participates
// in the merge key; the adapters themselves stay pure readers of what the page prints.
// DATE_CORRECTIONS keys on the *printed* date (what the adapters emit above);
// CONCILIAR_REASSIGNMENTS (applied later, in toDocument) keys on the *corrected* one.
for (const [i, item] of items.entries()) {
  const correctionKey = `${item.pageSlug}|${item.shelf}|${slugify(item.incipit ?? item.title)}|${item.date}`;
  const correction = DATE_CORRECTIONS[correctionKey];
  if (correction) items[i] = { ...item, date: correction.date };
}

// The vatican.va shelves are not disjoint. Pass 1: a document filed under the same
// incipit and date on two shelves (seven Leo XIII cases) merges on (pageSlug, incipit-slug,
// date). Keep the most specific shelf and remember the rest.
//
// The merge key deliberately omits shelf, since its whole purpose is to catch the same
// act filed twice *across* shelves. But that means two genuinely distinct documents
// sharing (pageSlug, incipit-slug, date) on the *same* shelf collide here too -- and
// keepMoreSpecific, seeing equal shelf rank, silently keeps whichever was seen first in
// iteration order and drops the other with no trace (review finding, 2026-09-07; this is
// the mechanism the BARE_GENRE_SLUGS 'sub-plumbo' entry patches around for the three
// "sub plumbo" cardinalatial-title erections that would otherwise all collide on this
// same key). Warn whenever the two colliding items share a shelf, so a same-shelf
// collision is never mistaken for the intentional cross-shelf case this pass exists for.
const merged = new Map<string, HarvestItem>();
for (const item of items) {
  const key = `${item.pageSlug}|${slugify(item.incipit ?? item.title)}|${item.date}`;
  const held = merged.get(key);
  if (held && held.shelf === item.shelf) {
    console.warn(
      `Same-shelf merge collision on ${item.pageSlug}/${item.shelf ?? 'flat'} (${item.date}): `
      + `'${held.incipit ?? held.title}' and '${item.incipit ?? item.title}' share a merge `
      + 'key -- one is being silently dropped unless genuinely a duplicate',
    );
  }
  merged.set(key, held ? keepMoreSpecific(item, held) : item);
}

// Pass 2 (mechanical): two more Leo XIII documents are the same act filed under
// *different* printed incipits on the encyclicals and letters shelves (In Plurimis /
// In plurimis maximisque; Non mediocri / Non mediocri cura), so pass 1's incipit key
// misses them. Proven instead by the shared trailing slug of their vatican.va document
// URL. Falls back to the pass-1 key (already unique) when no URL slug is available.
const byUrlSlug = new Map<string, HarvestItem[]>();
for (const [key1, item] of merged) {
  const docSlug = urlDocSlug(item.url);
  const key2 = docSlug ? `${item.pageSlug}|${item.date}|${docSlug}` : key1;
  byUrlSlug.set(key2, [...(byUrlSlug.get(key2) ?? []), item]);
}
const mergedByUrlSlug = new Map<string, HarvestItem>();
for (const [key2, group] of byUrlSlug) {
  // Two items sharing a shelf *and* a URL document slug are separated only by the URL's
  // document-type marker. John XXIII's Rosary letter and the meditations published to
  // accompany it are both on apost_letters and both end in `religioso-convegno`, differing
  // only as `apl` against `meditation` -- two genuinely different texts, 15.9k and 25.4k
  // characters, which pass 2 silently collapsed into one. John Paul II's 1989 pairs share a
  // shelf too, but also share their type marker, and are byte-identical pages published under
  // two date spellings: those are the duplicates this pass exists to remove.
  const conflict = group.some((a) => group.some((b) =>
    a !== b && a.shelf === b.shelf && urlDocType(a.url) !== urlDocType(b.url)));
  if (!conflict) {
    // reduce as (newcomer, held) to preserve the original sequential merge order exactly:
    // this pass's winner must not change as a side effect of restructuring it.
    mergedByUrlSlug.set(key2, group.reduce((held, item) => keepMoreSpecific(item, held)));
    continue;
  }
  const byType = new Map<string | null, HarvestItem[]>();
  for (const item of group) {
    const type = urlDocType(item.url);
    byType.set(type, [...(byType.get(type) ?? []), item]);
  }
  console.warn(
    `Same-shelf URL-slug collision on ${group[0]!.pageSlug} (${group[0]!.date}): `
    + [...byType.keys()].map((t) => `${t}`).join(' vs ')
    + ' -- kept apart, since only the URL document-type marker distinguishes them',
  );
  for (const [type, items] of byType) {
    mergedByUrlSlug.set(`${key2}|${type}`, items.reduce((held, item) => keepMoreSpecific(item, held)));
  }
}

// Pass 3 (hand-curated): three more Leo XIII documents are the same act filed under
// entirely different printed incipits on the encyclicals/letters shelves, with
// different URL document-slugs too -- so neither pass 1 nor pass 2 catches them.
// Proven instead by comparing the full texts against vatican.va (DUPLICATE_MERGES,
// mapping tables). Re-keys every item on its own canonical (pageSlug, incipit-slug,
// date) -- substituting the dropped item's incipit for the kept one's where the table
// says so -- rather than reusing pass 2's map key, whose format varies depending on
// whether a URL document-slug was found and so cannot be relied on to already agree
// between a dup-table hit and its untouched merge partner.
const mergedByDuplicateTable = new Map<string, HarvestItem>();
for (const item of mergedByUrlSlug.values()) {
  const dupKey = `${item.pageSlug}|${item.shelf}|${slugify(item.incipit ?? item.title)}|${item.date}`;
  const dup = DUPLICATE_MERGES[dupKey];
  const canonicalIncipit = dup ? dup.mergeIntoIncipit : (item.incipit ?? item.title);
  const key3 = `${item.pageSlug}|${slugify(canonicalIncipit)}|${item.date}`;
  const held = mergedByDuplicateTable.get(key3);
  mergedByDuplicateTable.set(key3, held ? keepMoreSpecific(item, held) : item);
}
console.log(`${items.length} items -> ${mergedByDuplicateTable.size} documents after cross-shelf dedupe`);

// Anything still sharing (pageSlug, date) across two different shelves escaped all
// three merge passes above: neither the printed incipit, the URL slug, nor the
// hand-curated duplicate table accounted for it. That does not mean they are the same
// document -- it means a human must look. Surface every such pair loudly rather than
// silently keeping (or silently dropping) either one, unless the pair has been adjudicated
// as genuinely distinct and should not warn.
const byPageDate = new Map<string, HarvestItem[]>();
for (const item of mergedByDuplicateTable.values()) {
  const key = `${item.pageSlug}|${item.date}`;
  byPageDate.set(key, [...(byPageDate.get(key) ?? []), item]);
}
// A pair involving a *Messaggi* shelf is counted but not warned: no *Messaggi* heading
// prints an incipit (shelf.ts), so this incipit-keyed check has nothing to compare there,
// and pass 2's URL-slug comparison is the identity check that applies to those items. The
// count is reported so the exemption's reach is visible in every harvest log.
let messagesPairs = 0;
for (const group of byPageDate.values()) {
  for (let i = 0; i < group.length; i++) {
    for (let j = i + 1; j < group.length; j++) {
      const a = group[i]!, b = group[j]!;
      if (a.shelf === b.shelf) continue;
      if (isMessagesShelf(a.shelf) || isMessagesShelf(b.shelf)) { messagesPairs++; continue; }
      // Check if this pair is adjudicated as genuinely distinct (and should not warn)
      const slugA = slugify(a.incipit ?? a.title);
      const slugB = slugify(b.incipit ?? b.title);
      // Key uses sorted order of incipits to ensure consistent lookup
      const [slug1, slug2] = slugA < slugB ? [slugA, slugB] : [slugB, slugA];
      const adjudicatedKey = `${a.pageSlug}|${a.date}|${slug1}|${slug2}`;
      if (ADJUDICATED_DISTINCT[adjudicatedKey]) continue;
      console.warn(
        `Unmerged same-date cross-shelf pair on ${a.pageSlug} (${a.date}): `
        + `'${a.incipit ?? a.title}' (${a.shelf}) vs '${b.incipit ?? b.title}' (${b.shelf})`,
      );
    }
  }
}

if (messagesPairs) {
  console.log(
    `${messagesPairs} same-date cross-shelf pair(s) involve a messages/* shelf and are not `
    + 'compared by incipit (none is printed there); pass 2 compared their URL slugs',
  );
}

// Circumscription erections filed under a bare Latin toponym with no textual marker
// (Paul VI, John Paul II, Benedict XVI, Pius XII) cannot be tagged from the index page --
// only flagged for a human to confirm into CIRCUMSCRIPTION_ERECTIONS (spec §4.5). This
// warns; it never writes a keyword itself (that happens, if at all, in toDocument via
// keywordsFor, driven only by the heading text or the curated table).
const candidates = [...mergedByDuplicateTable.values()].filter(isErectionCandidate);
for (const c of candidates) {
  console.warn(
    `Circumscription-erection candidate ${c.pageSlug} ${c.shelf} ${c.date}: '${c.title}'`,
  );
}
if (candidates.length) {
  console.warn(`  ${candidates.length} candidates await confirmation into the circumscription tables`);
}

// A series item that neither the title parser nor a curated SERIES_OCCASION_YEARS row can
// give an occasion year has no id (messages spec §3.2.5, §5.3). Every such item is
// reported, not just the first, and then the run fails: a message minted under a guessed
// year would enter a permanent id's neighbourhood.
const allDocs: DocumentRecord[] = [];
const missingYears: string[] = [];
for (const item of mergedByDuplicateTable.values()) {
  try {
    allDocs.push(toDocument(item, retrievedFor(item)));
  } catch (e) {
    if (!(e instanceof MissingOccasionYearError)) throw e;
    missingYears.push(e.message);
  }
}
if (missingYears.length) {
  for (const m of missingYears) console.error(m);
  console.error(`${missingYears.length} series item(s) without an occasion year; aborting`);
  process.exit(1);
}

// One issuer, one series, one occasion year, one document (messages spec §3.2.6): a
// second record on the same triple is a harvest error -- a misread year, a duplicate
// listing -- not a collision to discriminate with a longer id. The validator's rule 8
// would catch the shared id too; failing here names the two titles instead.
const bySeriesOccasion = new Map<string, DocumentRecord[]>();
for (const doc of allDocs) {
  if (!doc.series) continue;
  const key = `${issuerLocalPart(doc.issuerId)}|${doc.series.id}|${doc.series.year}`;
  bySeriesOccasion.set(key, [...(bySeriesOccasion.get(key) ?? []), doc]);
}
let seriesCollisions = 0;
for (const [key, group] of bySeriesOccasion) {
  if (group.length < 2) continue;
  seriesCollisions++;
  console.error(
    `Series occasion ${key} is claimed by ${group.length} documents: `
    + group.map((d) => `'${d.title}' (${d.date}, ${d.source?.url})`).join('; '),
  );
}
if (seriesCollisions) {
  console.error(`${seriesCollisions} series occasion(s) claimed twice; aborting`);
  process.exit(1);
}

// Spec invariant 11 (collisions.ts): run once over the shelf records here and once more
// over the merged set after the Acta-born records are appended (below).
resolveIncipitCollisions(allDocs);

const groupByIssuer = (docs: DocumentRecord[]): Map<string, DocumentRecord[]> => {
  const out = new Map<string, DocumentRecord[]>();
  for (const doc of docs) {
    const key = issuerLocalPart(doc.issuerId);
    out.set(key, [...(out.get(key) ?? []), doc]);
  }
  return out;
};
let byIssuer = groupByIssuer(allDocs);

// See ordinals.ts for the ordinal-assignment rules (dense, 1-based; homily and discourse-address groups by Acta page, Acta-born first; every other genre by title).
for (const docs of byIssuer.values()) {
  assignProvisionalOrdinals(docs);
}

// A provisional id names a document the incipit rules could not name -- a curation
// queue, surfaced loudly rather than silently, one warning per record plus a per-issuer
// tally.
for (const [issuer, docs] of byIssuer) {
  for (const d of docs.filter((d) => d.idStatus === 'provisional')) {
    console.warn(
      `Provisional id (${d.genre === 'urbi-et-orbi'
        ? 'Urbi et Orbi dated neither 25 December nor Easter Sunday'
        : 'no incipit recoverable'}) ${d.issuerId} `
      + `${d.source?.shelf ?? 'flat'} ${d.date}: '${d.title}'`,
    );
  }
  const n = docs.filter((d) => d.idStatus === 'provisional').length;
  if (n > 0) console.warn(`  ${issuer}: ${n} of ${docs.length} provisional`);
}

// The AAS reference (acta reference spec §4.3; acta volumes spec §5): every entry of the
// index fixtures (tools/fixtures/acta/: the annual *Index generalis* PDFs of 2010-2014 and
// 2015-2024 and the chronological-index pages of the sample volumes 1909-1978 and of the
// volumes of 1932-1957, 1959-1977 and 1979-2002, listed in ACTA_SOURCES) in a harvested category is
// matched to a document by issuer, date and
// incipit, and the match writes `acta` on it. The join runs
// after every id is final, so the summary below names the ids the report will name. It
// never writes what it cannot evidence: an ambiguous entry, an entry the shelves lack, a
// document two entries claim -- each is counted here and listed in the join report
// (docs/superpowers/reports/), not resolved by loosening the matcher.
// The pins (#71) are read before the join, so a curated shared page or override that names
// a pinned id is met by the shelf record that will take it (MatchOptions.successor).
const pins = loadActaPins();
const pinIndex = indexPins(pins);
const acta = applyActa(allDocs, { successor: pinSuccessor(pinIndex) });
if (acta.missing.length) console.warn(`AAS index fixture missing for ${acta.missing.join(', ')}`);
for (const [year, parsed] of acta.parsed) {
  for (const heading of parsed.unseenHeadings) {
    console.warn(`AAS ${year}: unseen category heading '${heading}' -- add it to tools/src/acta/categories.ts`);
  }
  for (const heading of parsed.unmappedPopes) {
    console.warn(`AAS ${year}: unmapped pope heading '${heading}' -- add it to tools/src/acta/popes.ts`);
  }
}

// The subject of every curated override, by record, as the join resolved it: the row names
// this id, so the id must still be the record's when the harvest writes it
// (assertOverrideSubjectsKept, below).
const overrideSubjects = (() => {
  const byId = new Map(allDocs.map((d) => [d.id, d]));
  return acta.result.matches.filter((m) => m.by === 'curated').map((m) => ({ key: pinKey(m.entry), named: m.documentId, doc: byId.get(m.documentId)! }));
})();
// #71: where the join matched a shelf record to an entry whose reference carries a pinned
// Acta-born id, the record takes the pinned id (and incipit) and files the Acta shelf in
// `alsoShelvedAs`. See tools/src/acta/pins.ts.
const pinJoins = applyPins(acta.result.matches, allDocs, pinIndex);
console.log(`Pinned Acta ids carried to shelf records: ${pinJoins.length}`);
for (const j of pinJoins) {
  console.log(`  ${j.key} ${j.shelfId} -> ${j.pinnedId}${j.shelfIncipit !== undefined ? ` (shelf incipit '${j.shelfIncipit}')` : ''}`);
}
{
  const r = acta.result;
  const harvested = (e: { category: string }) => categoryForHeading(e.category)?.harvested !== 'no';
  const attempted = acta.entries.filter(harvested).length;
  console.log(
    `AAS ${[...acta.parsed.keys()].join(', ')}: ${acta.entries.length} index entries, ${attempted} in harvested `
    + `categories -> ${r.matches.length} matched, ${r.ambiguous.length} ambiguous, `
    + `${r.unmatched.length} unmatched, ${r.conflicts.length} document(s) claimed twice`,
  );
  for (const c of r.conflicts) {
    console.warn(
      `Acta entries ${c.entries.map((e) => citeRef(e)).join(' and ')} both match ${c.documentId}; `
      + 'neither is written',
    );
  }
  for (const e of r.unknownPope) console.warn(`${citeRef(e)}: no issuer for pope heading '${e.pope}'`);
  for (const sp of r.sharedPages) {
    console.warn(
      `${citeKey(sp.page)} is cited by ${sp.matches.map((m) => m.documentId).join(' and ')} and is not curated in ACTA_SHARED_PAGES; `
      + 'neither reference is written (one page opens one act, invariant 25)',
    );
  }
  for (const e of r.reprints) console.log(`${citeRef(e)} is the later printing of an act printed twice (ACTA_REPRINTS); not a claim`);
}

// #66's rulings on the matched shelf records (ASS-born documents spec §4.4): a record the
// join matched to an ASS entry whose evidence shows a brief (the ring in its dateline, a
// heading `… NOMINE … MISSAE`, the Secretariat of Briefs' subscription) becomes
// `apostolic-letter` + `in-forma-brevis`, by the curated rows of ASS_BRIEF_FORM -- never by
// the shelf mapping -- each of which must still match what the join matched. Listed here
// with the genre before; the data test holds the table and the rule in agreement.
{
  const changed = applyAssBriefForm(acta.result.matches, allDocs);
  console.log(`ASS brief form (#66): ${changed.length} matched record(s) made apostolic-letter + in-forma-brevis`);
  for (const c of changed) console.log(`  ${c.key} ${c.documentId}: ${c.was} -> apostolic-letter + in-forma-brevis (${c.fired})`);
}

// AAS-only documents (AAS-only documents spec §2-§6): the entries the join left
// unmatched in a category the registry creates from the *Acta* become documents of their
// own, unless the duplicate guard or a rule holds them. The created records join the
// pope's file; the collision and ordinal passes then run again over the merged set, and
// any shelf id that changes as a result is a finding, printed here and listed in the
// join report -- expected none.
// The held *Itinera* lines vatican.va's homilies shelf corroborates (homilies cross-match spec §5.3):
// the shelf items joined to the shelf and created records and to the held lines, each placed as a
// homily is (on clones), and the lines the join finds releasable created by a second run as homilies,
// every other guard of the creator running again (tools/src/crossmatch/release.ts).
const gazetteer = loadGazetteer();
const homilyShelves = loadHomilyShelves();
const release = releaseCorroborated(acta.result, allDocs, createFromActa(acta.result, allDocs, undefined, undefined, pinIndex),
  acta.entries, gazetteer, pinIndex, homilyShelves);
const creation = release.creation;
{
  const byReason = new Map<string, number>();
  for (const h of creation.held) byReason.set(h.reason, (byReason.get(h.reason) ?? 0) + 1);
  console.log(
    `Acta-born documents: ${creation.created.length} created (${creation.created.filter((c) => c.entry.series === 'ASS').length} from the ASS), ${creation.held.length} held (`
    + [...byReason].sort().map(([r, n]) => `${r} ${n}`).join(', ') + `), ${creation.flagged.length} flagged`,
  );
  for (const c of creation.created.filter((c) => c.record.idStatus === 'provisional')) {
    console.warn(`Provisional id (no incipit in the Acta index) ${c.record.issuerId} ${c.record.source?.shelf} ${c.record.date}: '${c.record.title}'`);
  }
}
const shelfIdsBefore = new Map(allDocs.map((d) => [d, d.id]));
allDocs.push(...creation.created.map((c) => c.record));
const idsBeforeCollisions = new Map(allDocs.map((d) => [d, d.id]));
resolveIncipitCollisions(allDocs);
byIssuer = groupByIssuer(allDocs);
for (const docs of byIssuer.values()) assignProvisionalOrdinals(docs);
for (const [doc, before] of shelfIdsBefore) {
  if (doc.id !== before) console.warn(`Shelf id re-minted beside an AAS-only record: ${before} -> ${doc.id}`);
}
// Printed after the collision and ordinal passes, so each id is the record's final one.
console.log(`Released by vatican.va: ${release.released.length}`);
for (const r of release.released) console.log(`  ${r.key} ${r.created.record.id} ${r.url}`);
assertPinnedIdsKept(idsBeforeCollisions, new Set(pins.filter((p) => p.idStatus === 'minted').map((p) => p.id)));
assertIdsUnique(allDocs);
assertOverrideSubjectsKept(overrideSubjects, pinJoins);
// A pinned entry the widened or the in-run guard (#72) would have held is created, its id
// being permanent, and named here for the owner's ruling: loud, never silent. Printed after
// the collision and ordinal passes, so the id is the record's final one.
// A candidate's id was captured before the collision pass: printed as the id its record
// carries now (a created candidate's year form may have been re-minted to the full date).
{
  // Keyed by the id, the date and the title: two year-form candidates differ by date, two
  // provisional ones of one date by title.
  // An Acta-born candidate's own reference is part of the key (candidateKey), so a held twin of a
  // kept record's id, date and title is not printed as that record.
  const finalIds = new Map<string, string[]>();
  for (const [doc, before] of idsBeforeCollisions) {
    const k = candidateKey({ ...doc, id: before });
    finalIds.set(k, [...(finalIds.get(k) ?? []), doc.id]);
  }
  const finalId = (c: ActaCandidate) => (finalIds.get(candidateKey(c)) ?? [c.id]).join(' or ');
  // One by one, the flags to review first (a pinned record against a shelf record or a held new
  // entry); the audit of pinned records against one another as one count, for the report to list.
  const audit = creation.flagged.filter((f) => !isReviewFirstFlag(f));
  for (const f of creation.flagged.filter(isReviewFirstFlag)) {
    console.warn(`Flagged pinned record ${citeRef(f.entry)} ${f.record.id}: ${f.reason}, beside ${f.candidates.map(finalId).join(', ')}`);
  }
  if (audit.length) {
    console.warn(`Flags on pinned records against other pinned records only: ${audit.length} on ${new Set(audit.map((f) => f.record)).size} records (listed in docs/superpowers/reports/2026-12-24-aas-ungated.md §4.2)`);
  }
}
{
  const check = checkPins(allDocs, pins);
  for (const p of check.unclaimed) {
    console.warn(`Pinned id ${p.id} (${p.acta.series} ${p.acta.volume}${p.acta.part ? '-' + p.acta.part : ''} p. ${p.acta.page}) has no record on its reference: add a curated ACTA_MATCH_OVERRIDES row or get an owner ruling on the pin`);
  }
  for (const p of check.goneProvisional) {
    console.warn(`Provisional pin ${p.id} (${pinKey(p.acta)}): its reference has left the data altogether`);
  }
  for (const c of check.changedProvisional) {
    console.warn(`Provisional pin ${c.pin.id} (${pinKey(c.pin.acta)}) now reads ${c.nowIds.join(', ')}`);
  }
}

// The place of each homily and address (places and journeys spec §5.2, §7a; places phase 1 plan,
// Task 3): read from the index line of the entries the record cites and resolved through
// data/gazetteer.json, offline. Written after every id is final, and purely additive: `place` is
// the only field it sets. What it withholds -- a form unresolved or shared by two places, a line
// naming two places, a record whose two entries disagree -- is counted here and listed in the
// places report (docs/superpowers/reports/2026-12-26-places.md §8).
// The addresses and homilies given with the Angelus or the Regina Caeli (WITH_ANGELUS, owner 2026-12-27): the
// `with-angelus` characteristic, after every id is final, so no creation guard or join reads it.
console.log(`With the Angelus: ${applyWithAngelus(allDocs).length} addresses and homilies marked (WITH_ANGELUS)`);

{
  const p = applyPlaces(allDocs, acta.entries, gazetteer);
  console.log(
    `Places: ${p.placed} homilies and addresses placed (${p.carried} carried, ${p.near} near); withheld: `
    + `${p.unresolved.length} unresolved, ${p.ambiguous.length} ambiguous, ${p.twoPlaces.length} two places, ${p.conflicting.length} conflicting, ${p.sharedPage.length} on a shared page`,
  );

  // The homilies cross-match (spec 2026-12-27-homilies-cross-match-design.md §5.5, §5.6): the shelf items joined to the
  // final records, every id and place now final, and each join written: `homilies` in alsoShelvedAs, the shelf's page
  // where the join is not by the record's own, and a place from the shelf title where the record has none and the
  // reader withheld none (tools/src/crossmatch/apply.ts). The cross-match report lists every outcome.
  // Each released record joins the item that released it (joinHomilies' `released`), whatever else stands on its day.
  const join = joinHomilies(homilyShelves, allDocs, placedHolds(creation.held, acta.entries, gazetteer), gazetteer, HOMILY_SHELF_JOINS, releasedByItem(release.released));
  assertReleasesJoined(release.released, join.joins);
  const applied = applyHomilyJoins(join, HOMILIES_RETRIEVED, p);
  const by = (k: string) => join.joins.filter((j) => j.by === k).length;
  console.log(
    `Homilies cross-match: ${join.joins.length} joins (${by('url')} by url, ${by('single')} single, ${by('place')} by place, ${by('curated')} curated), `
    + `${applied.written} records written, ${applied.placesAdded} places added from vatican.va, ${join.placeDisagreements.length} Acta places the shelf title disagrees with (kept)`,
  );
  // A line the join would still release is one the release pass did not create: a finding for review, never silent.
  for (const x of join.releasable) console.warn(`Homilies cross-match: a held line still releasable at ${citeRef(x.hold.entry)} (${x.item.url})`);
}

// Regenerate from scratch so a stale file from a removed reassignment cannot linger
// and be read as live data by the validator or renderer.
if (existsSync('data/documents')) rmSync('data/documents', { recursive: true });
mkdirSync('data/documents', { recursive: true });
for (const [key, docs] of byIssuer) {
  // Codepoint order, not locale collation -- see ordinals.ts for why: this sort determines
  // the byte order of a checked-in data/documents/*.json file, so it must be identical on
  // every machine and CI runner regardless of ICU data or LANG. `date` (ISO) and `id` are
  // both plain ASCII, so `<`/`>` is a correct, locale-independent stand-in.
  docs.sort((a, b) => (a.date === b.date
    ? (a.id < b.id ? -1 : a.id > b.id ? 1 : 0)
    : (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)));
  writeFileSync(`data/documents/${key}.json`, JSON.stringify(docs, null, 2) + '\n');
  console.log(`${key}: ${docs.length}`);
}
