/**
 * The AAS volumes reports (acta volumes spec §6, §9), one per era: for each source of
 * the era -- the chronological-index pages of a whole-volume OCR PDF, or an annual index
 * PDF -- the parse rate, the entries, the headings and popes that could not be mapped,
 * what matched, what was created and what was held and why, the entries dated more than
 * a year before the volume, and the documents of the volume's popes with no reference;
 * and across the era the category and pope mappings decided, the toponym-plus-incipit
 * constitutions read, the documents before and after, and the shelf ids re-minted
 * (expected none). The tables are computed; the prose of each era's *reading* is the
 * author's, written against the numbers (ERAS below).
 *
 * Eras: `sample` (phase 2b-i: AAS 1, 9-I, 23, 50, 70 and the 2012 index), `1932-1957`
 * (phase 2b-ii-a: AAS 24-49, Pius XI and Pius XII), `1959-1977` (phase 2b-ii-b: AAS
 * 51-69, John XXIII and Paul VI) and `1979-2014` (phase 2b-ii-c: AAS 71-94 with the index
 * PDFs of 2010, 2011, 2013 and 2014 -- John Paul II, Benedict XVI and Francis's first year),
 * `1926-1930` (phase 2b-iii-a: AAS 18-22, Pius XI) and `1909-1925` (phase 2b-iii-b: AAS 1-17,
 * Pius X, Benedict XV and Pius XI's first three years, with the pages the volume bodies gave
 * back -- spec §10; §1b of its report measures the recovery), and `2003-2009` (phase 2b': the seven
 * annual index PDFs of 2003-2009, John Paul II and Benedict XVI -- spec §11).
 *
 * A sibling of tools/acta-report.ts rather than a dimension of it: that report's prose
 * is the reading of the Francis decade. Like it, this one is NEVER run by the harvest;
 * it reads data/documents/ as the harvest wrote it, re-runs the join and the creator
 * over the shelf records alone and over every source (as the harvest does), and checks
 * that what the creator would create is what the data carries.
 *
 * Usage: npx tsx tools/acta-volumes-report.ts sample > docs/superpowers/reports/2026-09-13-acta-volumes-sample.md
 *        npx tsx tools/acta-volumes-report.ts 1932-1957 > docs/superpowers/reports/2026-09-13-acta-volumes-1932-1957.md
 *        npx tsx tools/acta-volumes-report.ts 1959-1977 > docs/superpowers/reports/2026-09-13-acta-volumes-1959-1977.md
 *        npx tsx tools/acta-volumes-report.ts 1979-2014 > docs/superpowers/reports/2026-09-13-acta-volumes-1979-2014.md
 *        npx tsx tools/acta-volumes-report.ts 1926-1930 > docs/superpowers/reports/2026-09-18-acta-volumes-1926-1930.md
 *        npx tsx tools/acta-volumes-report.ts 1909-1925 > docs/superpowers/reports/2026-09-21-acta-volumes-1909-1925.md
 *        npx tsx tools/acta-volumes-report.ts 2003-2009 > docs/superpowers/reports/2026-09-21-acta-volumes-2003-2009.md
 */
import { releaseCorroborated } from './src/crossmatch/release.js';
import { loadHomilyShelves } from './src/crossmatch/shelf.js';
import { loadGazetteer } from './src/places/gazetteer.js';
import { existsSync, readFileSync, readdirSync } from 'node:fs';
import { ACTA_SOURCES, actaSource, applyCuratedReferences, citeKey, citeRef, loadActaIndexes, sourceKeyOf, type ActaSource } from './src/acta/join.js';
import { matchActa, correctedEntries, POPE_ISSUERS, isMonthOnly, isUnprintedYear, type ActaCandidate, type ActaMatch, type ActaUnmatched } from './src/acta/match.js';
import { indexPins, loadActaPins, pinSuccessor } from './src/acta/pins.js';
import {
  CORROBORATED_NOTE, ADDRESS_CATEGORIES, addressIncipit, candidateKey, createFromActa, heldCandidate, HELD_NOT_MINTED_MARK, isAasShelf, isActaShelf, isAssShelf, CREATED_CATEGORIES, NOT_CREATED, type ActaHoldRow, type HoldReason,
} from './src/acta/create.js';
import { ACTA_CATEGORIES, categoryForHeading, type ActaCategory } from './src/acta/categories.js';
import { ACTA_POPES } from './src/acta/popes.js';
import { ACTA_CREATE_AS, ACTA_CURATED_REFERENCES, ACTA_DOSSIER_ACTS, ACTA_INDEX_CORRECTIONS, ACTA_REPRINTS, ACTA_SHARED_PAGES, curationKey } from './src/acta/curation.js';
import { pagelessKey, sidecarPath, type PagesSidecar } from './src/acta/recover.js';
import { withoutPostCreationEnrichment } from './src/acta/with-angelus.js';
import { withoutHomilyJoin } from './src/crossmatch/apply.js';
import { itineraClass } from './src/acta/address.js';
import { parseRate, harvestedParseRate, normalisePopeHeading, NESTED_TOC_HEADINGS, type ActaEntry, type ActaParseResult } from './src/acta/index.js';
import { POPES } from './src/mappings/pontiffs.js';
import { assignProvisionalOrdinals, bareProvisionalId } from './src/harvest/ordinals.js';
import { slugify } from './src/slug.js';
import type { DocumentRecord } from './src/types.js';

/** `n` and the noun in the number it takes: `1 created entry`, `2 created entries`. */
const nOf = (n: number, one: string, many: string): string => `${n} ${n === 1 ? one : many}`;
/**
 * An entry the homilies and addresses spec creates (the owner's rulings of 2026-12-26): one of the five address
 * categories (create.ts ADDRESS_CATEGORIES), or a *Hortationes* entry an ACTA_CREATE_AS row names. The era readings
 * were written before that spec and enumerate the other categories; what they say of these entries is generated.
 */
const isAddressEntry = (e: ActaEntry): boolean => ADDRESS_CATEGORIES.has(catId(e)) || (e.series !== 'ASS' && ACTA_CREATE_AS[curationKey(e)] !== undefined);
/** A created record of the address rule: a synod's own act, created under the synod from a synod heading of ADDRESS_CATEGORIES, is no address (PR #88's review). */
const isAddressCreated = (c: { entry: ActaEntry; record: { issuerType: string; genre: string | null } }): boolean =>
  isAddressEntry(c.entry) && c.record.issuerType !== 'synod' && c.record.genre !== 'common-declaration';
/** JSON with every object's keys sorted, at every depth: a key whitelist (JSON.stringify's array replacer) would drop nested fields such as coSignatories' (PR #90's review). */
const sortedJson = (v: unknown): string => JSON.stringify(v, (_k, x: unknown) => (x !== null && typeof x === 'object' && !Array.isArray(x)
  ? Object.fromEntries(Object.entries(x as Record<string, unknown>).sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0))) : x));
/** A common declaration, created from its ACTA_COMMON_DECLARATIONS row under any heading (the journeys' too), counted apart from the addresses (PR #90's review). */
const isDeclarationCreated = (c: { record: { genre: string | null } }): boolean => c.record.genre === 'common-declaration';
/** `, and 7 common declarations` (each from its curated row, provisional): '' where the era has none. */
const declarationsPhrase = (n: number, lead = ', '): string => n === 0 ? '' : `${lead}${nOf(n, 'common declaration', 'common declarations')} (each created from its \`ACTA_COMMON_DECLARATIONS\` row)`;
interface CreatedAddress { entry: ActaEntry; provisional: boolean; title: string }
/** `9 acts of the homily and address categories (*Allocutiones* 7, *Sermones* 2)`: the created address entries by category -- acts, not only homilies and addresses, since those categories carry other genres too (the synod dossier's letter and bull; PR #89's review). */
const addressText = (xs: readonly CreatedAddress[]): string => {
  const by = new Map<string, number>();
  for (const x of xs) by.set(catId(x.entry), (by.get(catId(x.entry)) ?? 0) + 1);
  return `${nOf(xs.length, 'act', 'acts')} of the homily and address categories (${[...by].sort(([a], [b]) => (a < b ? -1 : a > b ? 1 : 0)).map(([k, n]) => `*${k}* ${n}`).join(', ')})`;
};
/** The sentence closing an era's finding on its creations, for the address entries; '' where the era has none. */
const addressesSentence = (xs: readonly CreatedAddress[]): string => {
  if (xs.length === 0) return '';
  // A dossier's act is minted from the incipit its ACTA_DOSSIER_ACTS row reads (create.ts toDossierDocument; PR #89's review).
  const dossierIncipits = [...new Set(xs.map((x) => curationKey(x.entry)))]
    .flatMap((k) => ACTA_DOSSIER_ACTS[k]?.acts.flatMap((a) => (a.incipit !== undefined ? [`*${a.incipit}*`] : [])) ?? []);
  const dossier = dossierIncipits.length ? `, or, for an act of a dossier, \`ACTA_DOSSIER_ACTS\` reads one (${dossierIncipits.join(', ')})` : '';
  return ` Since the homilies and addresses spec (the owner's rulings of 2026-12-26) the creator also makes the era's ${addressText(xs)}, ${xs.filter((x) => x.provisional).length} of them provisional: an act takes the provisional id unless \`ACTA_ADDRESS_INCIPITS\` names its incipit (the owner's ruling 1)${dossier}.`;
};

// The ASS have their own report (tools/ass-volumes-report.ts); this one reads the AAS.
const AAS_SOURCES: readonly ActaSource[] = ACTA_SOURCES.filter((s) => s.kind !== 'ass');
/** A document's reference as the reports cite it: `AAS 75-I (1983) 877`, `ASS 33 (1900) 273`. */

const allDocs = readdirSync('data/documents').filter((f) => f.endsWith('.json'))
  .flatMap((f) => JSON.parse(readFileSync(`data/documents/${f}`, 'utf8')) as DocumentRecord[])
  .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
const docs = allDocs.filter((d) => !isActaShelf(d.source?.shelf));
const bornInDataAll = allDocs.filter((d) => isAasShelf(d.source?.shelf));

interface Era {
  /** The report's title and the sentence after "Generated by …". */
  title: string;
  intro: string[];
  /** Which sources the era covers. */
  covers: (s: ActaSource) => boolean;
  /** The reading under §1, §2, §4 and §13, given the parsed sources, the sidecars (spec §10.3.4) and the computed tables. */
  reading1: (r: Map<string, ActaParseResult>, sidecars: Map<string, PagesSidecar>) => string[];
  /**
   * `references` (controller ruling 19): the documents carrying a reference into the era's volumes -- the index
   * matches (`matched`) and the curated references (`curated`, ACTA_CURATED_REFERENCES rows citing an era volume).
   */
  reading2: (ctx: { matched: number; byHow: string; curated: number; references: number; created: number; byIssuer: string; byGenre: Map<string, number>; held: number; heldBy: Map<string, number>; guard: number; otherRules: number; otherRulesText: string; toponymIncipit: number; pageShared: number; provisional: number; epistulae: number; withoutEntry: number;
    /** §11: the documents of the formal genres among those without an entry, and their readings by kind. */
    formalWithoutEntry: number; formalReadings: Map<NoEntryKind, number>;
    /** The created entries (§8) whose page a curated reading supplied (`page read: ACTA_PAGE_READINGS`), in creation order. */
    createdPageRead: ActaEntry[];
    /** The created entries of the homilies and addresses spec (isAddressCreated: a synod's own act aside), in creation order. */
    createdAddresses: CreatedAddress[];
    /** The provisional records created under a synod (issuerType `synod`, ACTA_SYNOD_ACTS): neither a see nor an address. */
    synodProvisional: number;
    /** The era's common declarations with a provisional id (isDeclarationCreated). */
    declarationProvisional: number;
    /** Created in the era of the category (its ACTA_CATEGORIES id), of one issuer if given. */
    createdIn: (category: string, issuerId?: string) => number;
    /** Held in the era of the category, for one reason and of one issuer if given. */
    heldIn: (category: string, reason?: HoldReason, issuerId?: string) => number;
    /** The era's `not-created-category` holds by category, as `72 *Nuntii*`; 'none' where there are none. */
    notCreatedText: string;
    /** Created from one source (its key, `1967`, `9-I`), of the categories named if given. */
    createdFrom: (sourceKey: string, categories?: readonly string[]) => number;
    /** Created, and matched, of one issuer. */
    createdOf: (issuerId: string) => number;
    matchedOf: (issuerId: string) => number;
    /** The held entries of one reason, in reference order. */
    heldEntries: (reason: HoldReason) => ActaEntry[] }) => string[];
  mappingsProse: string[];
  radioProse: (ctx: { radio: number; matched: string[]; first: string }) => string[];
  partsSkippedNote: string;
  /** The date the report was generated, for the line after the title (the earlier eras' reports were all generated on 2026-09-13). */
  generatedOn?: string;
}
const ERAS: Record<string, Era> = {
  sample: {
    title: '# The AAS volumes sample, 1909–2012: the phase-2b-i report',
    intro: [
      'the report of phase 2b-i of [#25](https://github.com/CatholicOS/cmddr/issues/25) as the',
      '[acta volumes spec](../specs/2026-09-13-acta-volumes-design.md) §6 defines it. Six sources were chosen for their variance',
      '(spec §5): the chronological-index pages of AAS 1 (1909), 9-I (1917), 23 (1931), 50 (1958) and 70 (1978), extracted from',
      'the whole-volume OCR PDFs by `tools/fetch-acta.sh` in pypdf\'s layout mode, and the 2012 *Index generalis* PDF, extracted',
      'whole as in phase 1 (`tools/fixtures/acta/README.md` records page ranges, modes and retrieval). Each is parsed',
    ],
    covers: (s) => [1909, 1917, 1931, 1958, 1978, 2012].includes(s.year),
    reading1: (parsedAll) => {
      const sample = ['1909', '1917-I', '1931', '1958', '1978', '2012'].filter((k) => !parsedAll.has(k));
      if (sample.length > 0) return [`*(The reading is not rendered: the sample fixture${sample.length > 1 ? 's' : ''} ${sample.join(', ')} ${sample.length > 1 ? 'are' : 'is'} missing from tools/fixtures/acta/.)*`];
      const r1909 = parsedAll.get('1909')!, r1917 = parsedAll.get('1917-I')!, r1931 = parsedAll.get('1931')!;
      const r1958 = parsedAll.get('1958')!, r1978 = parsedAll.get('1978')!, r2012 = parsedAll.get('2012')!;
      return [
        `1. **The OCR of 1909 and 1917 lost the page column, and the PDFs carry no image to check it against.** The vatican.va`,
        `   \`-ocr.pdf\` volumes are typeset from the OCR text (Times fonts, no image object on any page checked), so their`,
        `   rendering reproduces the text layer's losses: on most index pages of AAS 1 and AAS 9-I the page column is absent`,
        `   (p. 839 of vol. 1 renders two page numbers at its foot and none above them). The parser opened ${r1909.stats.dateLines} entries in 1909`,
        `   and ${r1917.stats.dateLines} in 1917-I and could close ${r1909.stats.entries} and ${r1917.stats.entries} with a page: the rates of ${pct(parseRate(r1909.stats))} and ${pct(parseRate(r1917.stats))} measure the`,
        `   fixtures the files can yield, and the ${r1909.stats.withoutPage + r1917.stats.withoutPage} entries opened without a page are listed in §3 as defects, each`,
        `   with its date and text. Nothing is cited without a page: an \`acta\` reference needs one. The page numbers of these`,
        `   acts are in the volumes' *Index generalis rerum* (AAS 1 p. 833: *Litterae Apostolicae, 197, 229, 245 …*), listed per`,
        `   category in page order without dates -- a join by position that this phase does not attempt. The same OCR reads`,
        `   \`1910\` for 1916 on nine letters of Benedict XV in 1917-I, which the creator holds as dated before his election (§9).`,
        `2. **1909 prints no bare incipits and nests a table of contents.** The first volume's index names an act by its description`,
        `   (*Dioecesis Rockfordiensis in Statibus foederatis Americae septentrionalis conditur*), and prints an incipit only in`,
        `   guillemets after a genre word (*Constitutio « Sapienti Consilio »*, *Litt. encycl. « Communium rerum »*), so the fixture is`,
        `   parsed with \`bareIncipits: false\` and a description is never read as an incipit; the table of contents of *Sapienti*`,
        `   *Consilio* (the offices of the Curia, the *Lex propria* and the *Ordo servandus*, ${r1909.stats.subItems} lines) is consumed as sub-items of`,
        `   one entry. Two of those sub-items are acts of their own -- the *Lex propria S. R. Rotae et Signaturae Apostolicae* (29 June`,
        `   1908, AAS 1 p. 20) and the *Ordo servandus in SS. Congregationibus* (29 September 1908, p. 36) -- which the index lists`,
        `   only as chapters of the constitution; they are a finding, not entries.`,
        `3. **The columnar layout dates some acts to the month.** From 1909 to 1931 the index prints ANNO, MENSE and DIE in three`,
        `   columns and leaves a column blank for a ditto; a printed month with a blank day (*1917 Iul. Universalis Ecclesiae*`,
        `   *procuratio*, AAS 9-I p. 595, blank in the rendering too) is an act the index dates to the month only. ${r1909.stats.monthOnly + r1917.stats.monthOnly + r1931.stats.monthOnly + r1958.stats.monthOnly + r1978.stats.monthOnly} such`,
        `   entries in the sample (§1) are kept with a month-precision date, matched by incipit within the month where the shelf`,
        `   supplies the day (§5, *incipit-month*; in a harvested category -- a create-only one is joined by a curated row alone),`,
        `   and never created (§7, *unresolvable date*). An OCR-misread day (*» Mai. 80*,`,
        `   1978) reads the same way and is reported (§3).`,
        `4. **pypdf's default mode breaks the columns; its layout mode keeps them, and interleaves one page.** In the default mode the`,
        `   text layer of the OCR'd volumes emits each date column as a run of its own -- every month of the page, then every day,`,
        `   then the entries -- and no entry can be dated; the layout mode keeps each date on the line of its entry, at the cost of`,
        `   positional padding the parser ignores. On AAS 23 p. 531, where the OCR's line boxes overlap (the spec's "run-together"`,
        `   page), the layout mode interleaves two entries' words on one line and lands page numbers on the wrong entries, so`,
        `   \`fetch-acta.sh\` falls back to the default mode for that page (README) and the parser splits the run-together line at`,
        `   each page number a date follows: 1931 parses at ${pct(parseRate(r1931.stats))}, and Pius XI's four encyclicals of 1931 cite their pages.`,
        `5. **1958 and 1978 are clean and print toponym and incipit both.** ${pct(parseRate(r1958.stats))} and ${pct(parseRate(r1978.stats))} overall, ${pct(harvestedParseRate(r1958.stats))} and`,
        `   ${pct(harvestedParseRate(r1978.stats))} over the harvested categories: what 1958 loses below 95 % are the numbered items of its two consistories`,
        `   (*I. Consistorium secretum 393*, *II. Optio Ecclesiarum 393* …) and the *Possessio Romanae Cathedralis* line of John XXIII's`,
        `   part, which end in page numbers and are not acts. The constitutions read *SANTAREMENSIS (Obidensis). Cum sit. -* (1958) and`,
        `   *BOACENSIS. - Cum tempora.* (1978), so a document created from them mints from the incipit (§8). The 2012 index parses as`,
        `   2015–2016 do (${pct(parseRate(r2012.stats))} overall, ${pct(harvestedParseRate(r2012.stats))} over the harvested categories; the lines below the rate are the`,
        `   journeys section's undated *Die N.* lines, as in phase 1).`,
        `6. **AAS 9 part II carries no chronological index.** The second part of 1917 is the *Codex Iuris Canonici* itself, with the`,
        `   constitution *Providentissima Mater Ecclesia* (27 May 1917, p. 5) before it and the Code's own index after; no fixture`,
        `   exists for it, and \`acta.part\` is \`"I"\` on every 1917 reference the index gives. The one act is on the bulls shelf`,
        `   (\`mag:benedictus-xv/providentissima-mater-1917\`) and carries a curated reference (\`ACTA_CURATED_REFERENCES\`, phase`,
        `   2b-iii-b): AAS 9-II (1917) 5, read in the PDF on 2026-09-21 (\`Providentissima Mater Ecclesia, ita a Conditore Christo`,
        `   constituta\`, dated at p. 8 \`die festo Pentecostes anno millesimo nongentesimo decimo septimo\`), written after the join`,
        `   and never over a match; it is not an index match, so §11 no longer lists the act and §12 does not.`,
      ];
    },
    reading2: (c) => [
      `1. **${c.matched} references written, every one from a quoted index line (§12):** ${c.byHow}. The`,
      `   *incipit-month* matches are the month-only entries of §1.3; the *toponym* and *incipit* ones include the claims the`,
      `   evidence rule resolved (\`match.ts\`): where several constitutions of one day are entered against one shelf record of the`,
      `   day (10 November 1977: *Avkaënsis*, *Mohaleshoekensis*, *Ambikapurensis* against the shelf's *Avkaensis*), the entry the`,
      `   record names keeps the match and the others are released to the creator instead of all three being withheld.`,
      `2. **${c.created} documents created** (§8) -- ${c.byIssuer} -- and ${c.held} entries held (§9), ${c.guard} of them by the`,
      `   duplicate guard and ${c.otherRulesText}. ${c.toponymIncipit} constitutions print toponym and incipit both (§1.5), so almost no provisional id is minted from the`,
      `   volumes${c.createdAddresses.some((x) => x.provisional) ? ' but for the addresses below' : ''}; the *Epistulae* are created for every pope, the letters shelf gating nothing since #72 (${c.createdIn('Epistulae')} created,`,
      `   ${c.heldIn('Epistulae')} held by the guard and the rules, §9).${addressesSentence(c.createdAddresses)}`,
      `3. **A volume can reprint an act another volume already published, and a page can open two acts.** The 2020 index lists`,
      `   Benedict XVI's *Ibi vacabimus* (3 July 2011) at AAS 112 (2020) 479, and the 2012 index the same letter at AAS 104 (2012)`,
      `   482: two references to one act. On this PR's first run neither was created -- the id-collision rule held both -- and`,
      `   which is the citation of record was left to phase 2b-ii-c, which decided it (\`ACTA_REPRINTS\`, curation.ts: the first`,
      `   printing, unless the volume marks the later as a correction; the 2020 fascicle re-prints the letter without a note), so`,
      `   the 2012 entry is created and the 2020 one is a reprint (§5). And AAS 70 (1978) p. 150 opens two short apostolic letters (*Sacra illa*, 9 January; *Quoniam beatissima*,`,
      `   11 January -- the volume's p. 150 prints both under one running header), which invariant 25's premise did not foresee: the`,
      `   page is curated in \`ACTA_SHARED_PAGES\` (\`curation.ts\`) with the page quoted, and the invariant exempts exactly those two.`,
      `   A page number the OCR misread with a leading zero (*030* for 930, AAS 50 p. 1035) is reported rather than cited.`,
      `4. **Documents of the sample's popes dated in the volume years without a reference** (§11): mostly the shelves' own December`,
      `   acts (the next volume's), the acts the cropped pages of 1909 and 1917 cannot cite, and the classes the index files under`,
      `   a category the registry does not attempt.`,
    ],
    mappingsProse: [
      'Decisions the spec left open, taken here with the evidence beside each row of `categories.ts`: *Epistula encyclica* (1958,',
      '*Ad Apostolorum Principis*) maps to the encyclicals row, since vatican.va\'s encyclicals shelf carries the act; the two-line',
      '*Adhortatio ad populorum belligerantium moderatores* (1917, *Dès le début*) to the exhortations row, since the',
      'apost_exhortations shelf carries it, unlike 2019\'s bare *Adhortatio*; *Motu proprio* alone (1909–1958) to the motu proprio',
      'row; *Apostolicae sub plumbo litterae* (1917) to the *sub plumbo* row; *Epistolae* to *Epistulae*, whose harvestedness becomes',
      '`partly` (the letters shelf is harvested for five popes), so the matcher attempts every *Epistula* and the creator creates',
      'for every pope, no shelf gating creation (#72); *Nuntii scripto dati* (1958, 1978) to *Nuntii*, since Paul VI\'s are the',
      'harvested annual series; *Nuntii radiophonici* / *Nuncium radiophonicum* / *Nuntii radiotelevisifici* to a new row mapping to',
      '`message` and `urbi-et-orbi` as `partly` -- the Christmas and Easter *Urbi et Orbi* among them are on the harvested urbi',
      'shelves and match (§12) -- created from never, and counted for #27 (`medium`) rather than applied; *Sermo*/*Sermones* to a',
      'new row of the speeches class, not harvested (created since the homilies and addresses spec, §4); *Nuntii gratulatorii* and *Nuntii telegraphici* to rows of their own, not',
      'harvested; *Acta Sacri Consistorii* and *Sacra Consistoria* to *Consistoria* (the parser no longer takes the former for a',
      'part heading); *Chirographe* (OCR) to *Chirographa*; *Homilia*, *Conventio*, *Nuntius televisificus*, the plural',
      '*Adhortationes apostolicae postsynodales* and the 2012 *Litterae Apostolicae «Motu proprio» datae* to their rows. (Since',
      'phase 2b-ii-a the bare *Adhortatio* row maps to the exhortation class as `partly` -- AAS 46 (1954) prints *I rapidi progressi*',
      'under it -- so the 2019 joint appeal on Jerusalem is held by the creator as a category not created from the *Acta* rather',
      'than counted as non-harvested.)',
    ],
    radioProse: (c) => [
      `The sample prints ${c.radio} radio (and radio-television) messages under *Nuntii radiophonici* and its variants, from *Qui arcano Dei*`,
      `(12 February 1931, the first) on; ${c.matched.length} matched harvested *Urbi et Orbi* records (${c.matched.map((m) => `\`${m}\``).join(', ')}). That is the`,
      'count #27 asks for (`medium: radio`), recorded here and applied nowhere: no AAS-born record carries `medium`.',
    ],
    partsSkippedNote: 'dicasteries, tribunals, the death of Pius XII and the conclave of 1958, *Diarium*',
  },
  '1932-1957': {
    title: '# The AAS volumes of 1932–1957 (AAS 24–49): the phase-2b-ii-a report',
    intro: [
      'the report of phase 2b-ii-a of [#25](https://github.com/CatholicOS/cmddr/issues/25) as the',
      '[acta volumes spec](../specs/2026-09-13-acta-volumes-design.md) §6 and §9 define it: the twenty-six whole-volume OCR PDFs',
      'of 1932–1957 -- Pius XI to his death (10 February 1939) and Pius XII from his election (2 March 1939; AAS 31 carries both),',
      'the clean era the addendum orders first -- their chronological-index pages extracted by `tools/fetch-acta.sh` in pypdf\'s',
      'layout mode (`tools/fixtures/acta/README.md` records page ranges, modes and retrieval). Each is parsed',
    ],
    covers: (s) => s.year >= 1932 && s.year <= 1957,
    reading1: (parsedAll) => {
      const r = (k: string) => parsedAll.get(k)!;
      const under = [...parsedAll].filter(([k, x]) => ERAS['1932-1957']!.covers(actaSource(k)!) && (harvestedParseRate(x.stats) ?? 1) < 0.95).map(([k]) => k);
      const translations = [...parsedAll].filter(([k]) => ERAS['1932-1957']!.covers(actaSource(k)!)).reduce((n, [, x]) => n + x.stats.translations, 0);
      const monthOnly = [...parsedAll].filter(([k]) => ERAS['1932-1957']!.covers(actaSource(k)!)).reduce((n, [, x]) => n + x.stats.monthOnly, 0);
      const noted = [...parsedAll].filter(([k]) => ERAS['1932-1957']!.covers(actaSource(k)!)).flatMap(([, x]) => x.entries.filter((e) => e.dateNote && !e.date.startsWith('????'))).length;
      const unprinted = [...parsedAll].filter(([k]) => ERAS['1932-1957']!.covers(actaSource(k)!)).flatMap(([, x]) => x.entries.filter((e) => e.date.startsWith('????'))).length;
      const supplied = Object.entries(ACTA_INDEX_CORRECTIONS).filter(([key, row]) => row.printed.startsWith('????') && Number(key.split(':')[0]) >= 1932 && Number(key.split(':')[0]) <= 1957).length;
      return [
        `1. **The page column survives; what the OCR loses is a token here and there.** Unlike AAS 1 and 9-I (sample report §1),`,
        `   every volume of 1932–1957 renders its page column, and ${[...parsedAll].filter(([k]) => ERAS['1932-1957']!.covers(actaSource(k)!)).length - under.length} of the 26 clear the spec's 95 % floor over the harvested`,
        `   categories (§4). The ${under.length} below it -- ${under.map((k) => `${k} (${pct(harvestedParseRate(r(k).stats))})`).join(', ')} -- lose their entries to`,
        `   the OCR of the text layer, not to a shape the parser lacks, and each is named in the fixture test with its cause: a`,
        `   page number misdrawn (\`43G\`, \`III\`, \`1S8\`, \`5 M\`, \`2.18\`, \`i.62\`, \`31S\`, \`46T\`, \`c\`), a page line dropped`,
        `   altogether (*Auspicia quaedam*, AAS 40), a line of dittos with no text, a year read \`3918\` (AAS 41) or \`1961\` (AAS 45,`,
        `   two years before the volume) that breaks the ditto chain of every letter after it until a year is printed, a month read`,
        `   \`Die.\` (AAS 42), and the lists a volume sets under one act with a page for each item (the Academy's members under the`,
        `   motu proprio *In multis solaciis*, AAS 28 (1936) 447–452; the ceremony of the Assumption under *Munificentissimus Deus*,`,
        `   AAS 42 (1950) 778–779; two radio messages of 1939 with neither a date column nor a dating formula). Each such line is`,
        `   listed under *Parser defects* below with the fixture's text, so a later pass can read the volume page for it.`,
        `2. **The OCR misdraws the date tokens far more often than 1931 or 1958 did, and every misreading the parser admits is`,
        `   measured.** The ditto mark comes as \`»>\`, \`>>\`, \`))\`, \`.)\`, \`y>\`, \`«\` or a lone letter (\`» h 3\`, \`» D »\`, \`» s »\`);`,
        `   punctuation sticks to a token (\`.16\`, \`20\\\`, \`.Martii\`, \`Nov,.\`, \`1950 Ian. • 14\`); a token is doubled (\`» Apr. Apr. 1\`); a month`,
        `   is spelt \`Man\`, \`Mah\` (*Maii*: the constitution the first opens, AAS 25 (1933) 25, is dated *die secunda mensis Maii* at`,
        `   p. 28), \`Marth\`, \`Innii\`, \`Apri\`, \`Ott\`, \`Noy\`, \`NOT\`, \`ÏTov\`, \`Doc\`, each admitted only where a day follows; a year`,
        `   \`i944\`, \`i 945\`, \`19.49\`. \`index.ts\` names the volume each was measured on. A month it does not list is an unreadable`,
        `   date, reported, and the entries that inherit it by ditto are unreadable too until a month is printed -- never inherited`,
        `   from the entry before, which is what an unlisted word would silently have done. A year the index does not print -- a`,
        `   \`»\` in the year column with nothing above it (AAS 42 (1950) 911, the volume's first entries, *Munificentissimus Deus*`,
        `   and *Humani generis*), a token the OCR has broken (\`19 IS\`, \`19Ö4\`, \`1ÍS50\`, \`3918\`) or misread beyond repair`,
        `   (\`1961\` in a 1953 volume) -- dates the entry \`????-MM-DD\`, and the dittos after it inherit the blank until a year is`,
        `   printed (${unprinted} entries, §3): the volume year would be a guess (the seventeen letters after AAS 43's \`1ÍS50 Ian. 29\`,`,
        `   which the earlier parser dated 1949 by the entry above, are acts of 1950), so nothing is matched or minted from such an`,
        `   entry unless a curated row supplies the year from the act's own dating formula (\`ACTA_INDEX_CORRECTIONS\`: ${supplied}`,
        `   rows, each read in the volume PDF and agreeing with the index's month and day -- the head of AAS 42, *Ad Sinarum gentem*`,
        `   at the head of AAS 47, the constitutions and letters of 1948 under AAS 41's broken lines, the letters of 1951-1952 under`,
        `   AAS 45's). A year no volume can print but one digit from a year of the volume's span (\`1047\`, \`1048\`, \`3950\`, \`3939\`,`,
        `   \`1963\`, \`1964\`) is read as that year and *noted* on the entry and its dittos (${noted} entries, §3): the matcher may find`,
        `   the shelf record on the noted date, and the creator holds the entry as unresolvable rather than mint from a reading,`,
        `   unless a curated row confirms it against the act (*Singulari animi*, AAS 32 (1940) 42). A year the volume *could* print is`,
        `   never repaired, because the OCR's digits do not keep to one: AAS 41 (1949) prints \`1919\` for 1949 (*Conflictatio*`,
        `   *bonorum*), so each is corrected by a curated row quoting the act (three for AAS 41, one each for *Summi Pontificatus*`,
        `   (\`1930\`, AAS 31), *Ad catholici sacerdotii* (\`Doc. 26\` for 20 December, AAS 28) and *Vigilanti cura* (\`1930 Iunii`,
        `   2$>\`, AAS 28)), and the rest are held as dated before the pontificate (§9). A page check on one noted chain (AAS 45`,
        `   (1953): *Daniae (Hafniae)*, \`1963\` for 1953) found the index's page \`587\` to be the OCR's too -- the act opens at`,
        `   p. 537 -- which is why nothing is minted from a noted entry: the line that lost a digit in one column has lost it in`,
        `   another. *Auspicia quaedam* (AAS 40 (1948), 1 May 1948) stays uncited for another reason: the text layer drops the page line of`,
        `   its entry (\`1048 Maii 1 Auspicia quaedam. …\` runs into the next date), so no entry exists for a row to correct.`,
        `3. **The layout mode drifts a date onto the line before its entry, and sets blank-dated entries at a hanging indent.**`,
        `   Where the OCR's line boxes overlap, the layout mode prints an entry's date beside the last line of the entry before`,
        `   (AAS 27 (1935) 509: \`» Apr. 4 rum stationalium evehuntur . 363\` / \`Paterna caritas. - Sancta Teresia …\`); the parser`,
        `   gives such a date to the blank-dated entry that follows. And from 1939 the text of a dated entry can sit right after`,
        `   its date while a blank-dated entry keeps the page's hanging indent, one to eight columns short of the continuation`,
        `   lines (AAS 33 (1941) 533, *Tui in S. C. de Propaganda Fide*), so a line at that indent shaped as an entry opens`,
        `   (*Incipit. - Description*, *Toponym (vernacular). - …*) is one; on a page whose dated entries open that way, a`,
        `   capitalised continuation line at the entry column (\`Sanctorum honores decernuntur 161\`, AAS 47) is not.`,
        `4. **The columnar layout still dates some acts to the month, and the volumes list an act's translations under it.**`,
        `   ${monthOnly} entries print a month and no day (§1), kept with a month-precision date, matched by incipit within the month`,
        `   (in a harvested category; a create-only one by a curated row alone) and never created (§9). Pius XII's radio messages and encyclicals are followed by their versions, each with a page`,
        `   (\`Eius versiones a Statione radiophonica Civitatis Vaticanae editae: lingua gallica … 205\`, AAS 33; \`E textu latino`,
        `   versio anglica 645\`, AAS 31): ${translations} such lines are consumed as sub-items of the act and left out of the`,
        `   parse rate's denominator, since they are the act again. Four encyclicals of Pius XI are indexed twice for the same`,
        `   reason -- the Latin text and, at its own page, the Spanish or Italian one (*Dilectissima Nobis* at AAS 25 (1933) 261`,
        `   and 275, *Mit brennender Sorge* at AAS 29 (1937) 145 and 168, *Divini Redemptoris* at 65 and 107, *Firmissimam*`,
        `   *constantiam* at 189 and 200) -- and the vernacular entries are held by curated rows quoting the pages (\`ACTA_HOLDS\`,`,
        `   §9), the Latin page being the citation (two by curated overrides, since the OCR misspells the Latin incipit).`,
        `5. **The index locator needed two more spellings.** The OCR reads the index heading's initial as \`Í\` (AAS 25, 1933; AAS`,
        `   32 (1940), whose *ÍNDICES NOMINUM* the locator missed, so that the first extraction ran 27 pages into the index of`,
        `   names) and once sets a full stop after it (AAS 46 (1954), \`INDEX. DOCUMENTORUM\`); the default extraction mode of`,
        `   AAS 25 drops the heading of the index's first page altogether, so \`fetch-acta.sh\` searches the layout mode when the`,
        `   default finds nothing. Every volume of the era has a chronological index.`,
        `6. **Every pope heading maps, in four OCR spellings.** \`I. - ACTA PII PP. XI\` and \`I - ACTA PII PP. XII\` are printed`,
        `   as \`L - ACTA PII PP. XI\` (1935, 1937), \`1 - ACTA PII PP. XII\` (1940), \`I - ACTA Pii PP. XII\` (1941) and \`I - ACTA`,
        `   PII PP. Xll\` (1949); the parser normalises the case and the numeral and records every heading as printed (§4). AAS`,
        `   31 (1939) carries \`I - ACTA PII PP. XI\` and \`IV - ACTA PII PP. XII\` with *Acta in morte Pii PP. XI* and *Acta`,
        `   Conclavis* between them, skipped as in 1958.`,
      ];
    },
    reading2: (c) => [
      `1. **${c.matched} references written, every one from a quoted index line (§12):** ${c.byHow}. The shelves of Pius XI`,
      `   and Pius XII are thin -- 18 and 227 of their shelf records are dated in the era, against the ${c.matched + c.created + c.held} entries the twenty-six`,
      `   volumes print in harvested categories${c.createdAddresses.length ? ' and the address categories' : ''} -- so most of what the index names is unmatched, and the *unique* rule carries the join; the *toponym* and`,
      `   *incipit* matches include the claims the evidence rule resolved (\`match.ts\`), two the curated overrides settle (the`,
      `   Latin texts of *Dilectissima Nobis* and *Firmissimam constantiam*, §4), and the acts whose year the index does not print`,
      `   and a curated row supplies -- among them the registry's dogmatic-definition bull *Munificentissimus Deus* and *Humani generis*`,
      `   at the head of AAS 42, and *Ad Sinarum gentem* at the head of AAS 47 (§1.2).`,
      `2. **${c.created} documents created** (§8) -- ${c.byIssuer} -- and ${c.held} entries held (§9), ${c.guard} of them by the`,
      `   duplicate guard and ${c.otherRulesText}. ${c.toponymIncipit} constitutions print toponym and incipit both; the constitutions of`,
      `   1932–1945 print the see, with its vernacular in parentheses, and no incipit (*De Sienhsien (De Kinghsien). - Vicariatus*`,
      `   *Apostolicus …*), and the letters of the 1930s for a minor basilica are entered under the diocese (*Passaviensis dioecesis. -*),`,
      `   which the parser reads as toponyms, so they mint provisionally with the see in the title (§8). The *Epistulae* are`,
      `   created for both popes, as for every pope: their letters shelves are harvested, but no shelf gates creation (#72). An incipit the OCR has damaged -- a mark or digit no`,
      `   incipit carries, a full stop inside it, a lower-case initial (*ut Pater*, which drops the sample's 1978 count by one) --`,
      `   is held rather than minted into an id the page does not print (§9, *OCR-damaged*).${addressesSentence(c.createdAddresses)}`,
      `3. **The volumes print two short letters on one page as a matter of course, and the OCR misdraws a page number onto`,
      `   another act's.** Four pages of the era open two acts each -- AAS 24 (1932) 39, AAS 26 (1934) 19, AAS 28 (1936) 102, AAS 45`,
      `   (1953) 91 -- each read in the volume and curated in \`ACTA_SHARED_PAGES\` with the page quoted, so invariant 25 admits`,
      `   exactly those pairs. ${c.pageShared} other entries cite a page another entry or a matched document cites, where the volume`,
      `   prints one act (AAS 42 (1950) 37 and 42 for 373, 375, 421 and 423; AAS 43 (1951) 660 for 666; AAS 46 (1954) 753 for 756;`,
      `   AAS 49 (1957) 825 for 823) or lists one act twice (AAS 45 (1953) 782, *Simulacrum*): the creator holds them by a new`,
      `   rule, *page-shared* (\`create.ts\`), for a curated page correction this phase does not attempt.`,
      `4. **Documents of the era's popes dated in the volume years without a reference** (§11): the shelves' own December acts`,
      `   (the next volume's), the acts whose index line the OCR damaged (§3), the constitutions of one day the join could not`,
      `   tell apart (§5), and the classes the index files under a category the registry does not attempt.`,
    ],
    mappingsProse: [
      'Decisions taken here with the evidence beside each row of `categories.ts` (the sample\'s decisions stand): *Epistulae*',
      '*encyclicae* (1937, 1948, 1950: *Mit brennender Sorge*, *In multiplicibus curis*, *Anni sacri* …) and the singular *Epistula*',
      '*encyclica* (1933–1954) map to the encyclicals row, every act among them being on its pope\'s encyclicals shelf; *Bulla*',
      '*dogmatica* (1950, *Munificentissimus Deus*) to the constitutions row, since vatican.va\'s apost_constitutions shelf carries',
      'it; the OCR spellings *Litteeae* / *Littebae Apostolicae*, *Littebae* / *Litterae Decketales*, *Motti proprio*, *Bpisttjlae*,',
      '*Epistulas*, *Aliocutiones*, *Sacka Consistoria*, *Iustructio pastoralis* and the singulars *Chirographus*, *Sacrum*',
      '*Consistorium*, *Nuntius scripto datus*, *Nuntius telegraphicus*, *Sollemnis conventio* to their rows; *Adhortatio*',
      '*radiophonica* (1952, to the faithful of Rome) to *Nuntii radiophonici*, counted for #27. Two headings cover two classes',
      'of act at once and become `partly` rows the creator never creates from: the bare *Adhortatio*, which is the 2019 joint',
      'appeal on Jerusalem in one index and Pius XII\'s exhortation *I rapidi progressi* (1 January 1954, on the apost_exhortations',
      'shelf) in another, and *Hortatio* / *Hortatio pastoralis* / *Hortationes* / *Iustructio pastoralis*, Pius XII\'s Lenten',
      'addresses to the parish priests of Rome and his appeal of 31 August 1939 to the governments (*Le Souverain Pontife*)',
      'beside one apostolic exhortation (*In auspicando super*, 28 June 1948, on the shelf): the matcher writes the reference the',
      'shelf evidences and the creator holds the rest (`NOT_CREATED`), but for the four Lenten addresses an `ACTA_CREATE_AS` row',
      'creates as `discourse-address` (the homilies and addresses spec, 2026-12-26). New rows: *Sollemnes canonizationes* (the',
      'canonisation ceremonies of 1938–1954, a proclamation and a homily per entry, each with a page), which had no registry class',
      'until the homilies and addresses spec (ruling D) mapped it to `homily`, created at the homily\'s page; and, with no registry',
      'class, *Orationes* (the prayers of 1942–1953). No heading is left `unknown`.',
    ],
    radioProse: (c) => [
      `The era prints ${c.radio} radio messages under *Nuntii radiophonici* and its variants -- Pius XII's from the first of his pontificate`,
      `(${c.first}) through the Christmas messages of the war years, with their versions listed beneath -- and Pius XI's of 1934 and 1938;`,
      `${c.matched.length} matched harvested *Urbi et Orbi* records (${c.matched.length ? c.matched.map((m) => `\`${m}\``).join(', ') : 'none: the Pius XII urbi shelf carries the Easter messages of 1952–1958, which the index files under *Nuntii radiophonici* only from 1958'}). That is the`,
      'count #27 asks for (`medium: radio`), recorded here and applied nowhere: no AAS-born record carries `medium`.',
    ],
    partsSkippedNote: 'dicasteries, tribunals, offices, the death of Pius XI and the conclave of 1939',
  },
};
/**
 * What the creator makes of the era's *Itinera Apostolica* entries, counted for the narratives (PR #83, third review):
 * records the class rule reads from the line's own words, records a curated ACTA_CREATE_AS row gives a class (the
 * rite-only homilies: AAS 63 (1971) 81, 73 (1981) 340), and holds by reason (`fused-entry` the combined entries,
 * AAS 63 (1971) 12). Reads the module's `creation` when called, after the run.
 */
function journeyOutcomes(): string {
  const isJourney = (e: ActaEntry) => categoryForHeading(e.category)?.id === 'Itinera Apostolica';
  // A declaration under the journeys' heading is created from its own row, counted apart (PR #90's review).
  const declarations = creation.created.filter((c) => isJourney(c.entry) && isDeclarationCreated(c));
  const created = creation.created.filter((c) => isJourney(c.entry) && !isDeclarationCreated(c));
  const curatedRows = created.filter((c) => ACTA_CREATE_AS[curationKey(c.entry)] !== undefined);
  // The examples are homilies only: since PR #86 an angelus row also gives a journey entry its class.
  const curatedHomilies = curatedRows.filter((c) => ACTA_CREATE_AS[curationKey(c.entry)]?.genre === 'homily');
  const held = creation.held.filter((h) => isJourney(h.entry));
  const byReason = new Map<string, number>();
  for (const h of held) byReason.set(h.reason, (byReason.get(h.reason) ?? 0) + 1);
  const cite1 = (e: ActaEntry) => `AAS ${e.volume} (${e.year}) ${e.page}`;
  const fused = held.filter((h) => h.reason === 'fused-entry');
  // A line the journey's ALLOCUTIONES sub-heading names, its own words naming no act (address.ts itineraClass; PR #89's review).
  // A line the release creates as a homily, vatican.va's homilies shelf corroborating it (tools/src/crossmatch/release.ts): counted apart.
  const released = created.filter((c) => c.notes.some((n) => n.startsWith(CORROBORATED_NOTE)));
  const bySubHeading = created.filter((c) => ACTA_CREATE_AS[curationKey(c.entry)] === undefined && !released.includes(c)
    && !('genre' in itineraClass({ ...c.entry, category: 'ITINERA APOSTOLICA', subHeading: undefined })));
  return `the creator makes ${created.length - curatedRows.length - bySubHeading.length - released.length} records where the line names its act`
    + (bySubHeading.length ? `, ${bySubHeading.length} where the journey's sub-heading names the address the line's words do not (the owner's ruling 2 of 2026-12-28; as ${cite1(bySubHeading[0]!.entry)})` : '')
    + (released.length ? `, ${released.length} released as homilies, vatican.va's homilies shelf corroborating the line (as ${cite1(released[0]!.entry)})` : '')
    + (curatedRows.length ? ` and ${curatedRows.length} where a curated \`ACTA_CREATE_AS\` row gives the class the line's words do not, as for the homilies whose line names only the rite (${curatedHomilies.slice(0, 2).map((c) => cite1(c.entry)).join(', ')}${curatedHomilies.length > 2 ? ', among others' : ''})` : '')
    + `, and holds ${held.length} (${[...byReason].sort((a, b) => b[1] - a[1]).map(([r, n]) => `${n} \`${r}\``).join(', ')}${fused.length ? `; the \`fused-entry\` holds are lines that combine two entries, as ${cite1(fused[0]!.entry)}` : ''})`
    + (declarations.length ? `; ${nOf(declarations.length, 'common declaration is', 'common declarations are')} created from ${declarations.length === 1 ? 'its' : 'their'} \`ACTA_COMMON_DECLARATIONS\` row${declarations.length === 1 ? '' : 's'} (${declarations.map((c) => cite1(c.entry)).join(', ')})` : '')
    + ' (§8, §9)';
}
/** The ACTA_SHARED_PAGES keys of the AAS volumes of the years lo-hi (the volume's year is its number + 1908, its part dropped). */
const sharedPagesOfYears = (lo: number, hi: number): string[] => Object.keys(ACTA_SHARED_PAGES).filter((k) => k.startsWith('AAS:'))
  .filter((k) => { const y = Number(k.split(':')[1]!.replace(/-I+$/, '')) + 1908; return y >= lo && y <= hi; });
/**
 * The ACTA_SHARED_PAGES rows the deferred addresses spec added (its ruling 2, read in the store on 2026-12-26), which the
 * narratives of 1959-1977 and 1979-2014 list after the pages their own phases read and name.
 */
const DEFERRED_SHARED_PAGES: ReadonlySet<string> = new Set([
  'AAS:51:190', 'AAS:58:512', 'AAS:58:902', 'AAS:59:151', 'AAS:60:344', 'AAS:61:309', 'AAS:61:568', 'AAS:62:293', 'AAS:68:661',
  'AAS:74:266', 'AAS:80:603',
]);
const byKeyOrder = (a: string, b: string): number => {
  const [, va, pa] = a.split(':'); const [, vb, pb] = b.split(':'); return Number(va!.replace(/-I+$/, '')) - Number(vb!.replace(/-I+$/, '')) || Number(pa) - Number(pb);
};
const sharedOfEra = sharedPagesOfYears(1959, 1977);
const shared7914 = sharedPagesOfYears(1979, 2014);
const shared7914Later = shared7914.filter((k) => DEFERRED_SHARED_PAGES.has(k)).sort(byKeyOrder);
const sharedLater = sharedOfEra.filter((k) => DEFERRED_SHARED_PAGES.has(k)).sort(byKeyOrder);
ERAS['1959-1977'] = {
  title: '# The AAS volumes of 1959–1977 (AAS 51–69): the phase-2b-ii-b report',
  intro: [
    'the report of phase 2b-ii-b of [#25](https://github.com/CatholicOS/cmddr/issues/25) as the',
    '[acta volumes spec](../specs/2026-09-13-acta-volumes-design.md) §6 and §9 define it: the nineteen whole-volume OCR PDFs',
    'of 1959–1977 -- John XXIII from his first full year (AAS 51 and 52 open with Pius XII\'s last acts) to his death (3 June',
    '1963) and Paul VI from his election (21 June 1963; AAS 55 carries both) to 1977, the Second Vatican Council between them --',
    'their chronological-index pages extracted by `tools/fetch-acta.sh` in pypdf\'s layout mode, or in its default mode where the',
    'layout mode fuses lines (`tools/fixtures/acta/README.md` records page ranges, modes and retrieval). Each is parsed',
  ],
  covers: (s) => s.year >= 1959 && s.year <= 1977,
  reading1: (parsedAll) => {
    const era = [...parsedAll].filter(([k]) => ERAS['1959-1977']!.covers(actaSource(k)!));
    const r = (k: string) => parsedAll.get(k)!;
    const under = era.filter(([, x]) => (harvestedParseRate(x.stats) ?? 1) < 0.95).map(([k]) => k);
    const underAll = era.filter(([, x]) => (parseRate(x.stats) ?? 1) < 0.95).map(([k]) => k);
    const monthOnly = era.reduce((n, [, x]) => n + x.stats.monthOnly, 0);
    const unprinted = era.flatMap(([, x]) => x.entries.filter((e) => e.date.startsWith('????')));
    const unprintedHarvested = unprinted.filter((e) => (categoryForHeading(e.category)?.harvested ?? 'no') !== 'no').length;
    const noted = era.flatMap(([, x]) => x.entries.filter((e) => e.dateNote && !e.date.startsWith('????'))).length;
    const journeys = era.reduce((n, [, x]) => n + x.entries.filter((e) => categoryForHeading(e.category)?.id === 'Itinera Apostolica').length, 0);
    const lowest = era.map(([k, x]) => [k, harvestedParseRate(x.stats) ?? 1] as const).sort((a, b) => a[1] - b[1])[0]!;
    return [
      `1. **Every volume clears the floor over the harvested categories; the default mode carries eight of them.** ${era.length - under.length} of the`,
      `   ${era.length} volumes parse at 95 % or better over the harvested categories (§4)${under.length ? `; the ${under.length} below it -- ${under.map((k) => `${k} (${pct(harvestedParseRate(r(k).stats))})`).join(', ')} -- are explained below` : `, the lowest ${lowest[0]} at ${pct(lowest[1])}`}.`,
      `   The overall rate falls under 95 % in ${underAll.length} (${underAll.join(', ')}) for the parts outside the harvested categories the floor is measured over: Paul VI's journeys, which`,
      `   the volumes head one by one (*Peregrinatio Summi Pontificis in Palaestinam*, 1964; India, 1965; Fatima and Turkey, 1967;`,
      `   Bogotá, 1968; Asia and Oceania, 1971, and the *Dies N.* lines under them that the 2015–2024 journeys section`,
      `   prints too), the consistories' numbered items, and the head of his allocutions in AAS 55 and 56, which prints a ditto for the`,
      `   year with nothing above it (reported, not harvested). The ${journeys} journey entries the parser reads are not outside the join: *Itinera Apostolica* is create-only since the deferred addresses spec (ruling 4), so ${journeyOutcomes()}. What made the era readable at all is a change of extraction mode:`,
      `   in AAS 52, 54–58, 60 and 68 pypdf's layout mode fuses two physical lines into one with no gap between them -- the seam a`,
      `   word the OCR broke at the line end, its soft hyphen followed at once by the next line's text (\`Basilicae Mino­ris evehitur`,
      `   ecclesia cathedralis\`, AAS 52 (1960) 1035) -- so that continuations and page numbers landed on the wrong entries and the`,
      `   first extraction read 1960 at 85 %, 1962 at 81 %, 1965 at 86 % over the harvested categories. Measured over every fixture,`,
      `   such seams number 25–70 per volume in those eight and 0–4 in every volume before 1959; and in this era the default mode keeps`,
      `   each date on the line of its entry (the same count of date-headed lines as the layout mode, page by page) where in`,
      `   1909–1957 it emitted the date columns as runs of their own. \`fetch-acta.sh\` therefore falls back to the default mode for a`,
      `   page with a seam when that mode keeps at least as many date-headed lines as the layout mode did (README): 95 pages of the`,
      `   eight volumes. AAS 54 (1962) 894 and 901, where the default mode breaks the columns (0 and 8 date lines against 18 and 19),`,
      `   stay in the layout mode, and their fused constitutions of May–June 1961 and radio messages are the losses §3 lists (the`,
      `   volume reads at ${pct(harvestedParseRate(r('1962').stats))} over the harvested categories). A default-mode page has no indentation`,
      `   (every line at the margin) and renders the index's title *after* the first page's entries: the parser reads such a *flat*`,
      `   page without looking for blank-dated entries at an entry column, and skips the title wherever it stands.`,
      `2. **What the OCR loses in this era is a token, a page number or a whole line -- and two pope headings.** AAS 67 (1975) prints`,
      `   \`I - ACTA. PAULI PP. VI\` and AAS 51 (1959) \`II - ACTA I0A1OTS PP. XXIII\`, digits inside the name: the first extraction read`,
      `   nothing of 1975 and nothing of John XXIII's first year, and both are read now (\`popes.ts\` lists the OCR genitive beside`,
      `   the row; the parser drops the full stop). The ditto comes as \`%\` (AAS 52), \`->\` (AAS 53), \`Ä\` (AAS 58) beside the`,
      `   earlier era's forms; the months as \`Maü\` (AAS 54), \`Dee.\` and \`Mail\` (AAS 66), \`Eebr.\` (AAS 55), \`lui.\` (AAS 61), each`,
      `   admitted only where a day follows. A year with its last digit broken (\`196S\`, AAS 55 (1963) 1081) joins the middle-digit`,
      `   forms (\`19Ö8\`, at the head of Pius XII's part in AAS 51) in dating the entry \`????\`: ${unprinted.length} entries, ${unprintedHarvested} of them in harvested`,
      `   categories, every one of those supplied by a curated row quoting the act's own dating formula (\`ACTA_INDEX_CORRECTIONS\`:`,
      `   the nine constitutions of April–June 1958 that AAS 51 prints under \`19Ö8 Apr. 19\` -- Aparecida, Hyderabad in Pakistan,`,
      `   Paramaribo, the Ukrainian exarchate in Australia, Huacho, Zamboanga, Maturín, Miami, Maracay -- and Paul VI's *Summi Dei*`,
      `   *Verbum* and *Cum proximus* of 1963); the rest are allocutions. \`1071\` for 1971 (AAS 64 (1972) 14, *Qui secreto*, and the`,
      `   ten letters after it) is read as 1971 and noted (${noted} entries): every one matched its shelf record, so nothing was minted`,
      `   from the reading. Two index misprints are corrected by rows quoting the acts: *Populorum progressio* (\`1967 Maii 26\` for`,
      `   26 March, AAS 59 (1967) 299) and *Sacrae laudis* (\`Ian. 5\` for the Epiphany, AAS 54 (1962) 75); one is the shelf's, not the`,
      `   index's -- *Ingravescentem aetatem* is dated \`die xxi mensis Novembris\` at AAS 62 (1970) 813 as the index says, and`,
      `   vatican.va's record 20 November -- so the guard's near-miss hold stands until the shelf record is corrected. The page`,
      `   number alone on its line where the default mode lost an entry's other lines (\`Illustri laude … ecclesia\` / \`569\`, AAS 58)`,
      `   is read as the page, unless the line before already ends in one; a page with a quote before it (\`'563\`) is read; OCR`,
      `   page digits (\`46S\`, \`2C4\`, \`14S\`, \`¿72\`, \`Illi\`) are losses, listed. ${monthOnly} entries are dated to the month (§1), held.`,
      `3. **From 1967 the index prints its headings unnumbered, several in mixed case.** AAS 59 (1967) heads *Litterae Encyclicae*,`,
      `   *Epistula Apostolica*, *Adhortationes Apostolicae*, *Litterae Apostolicae* and *Nuntii Telegraphici* so, between entries,`,
      `   with no numeral: the first extraction lost *Populorum progressio* and *Sacerdotalis caelibatus* before the first heading`,
      `   it recognised and filed fifty-five apostolic letters as constitutions. A mixed-case line is now a heading only where its`,
      `   words are a known category. The column header glued to a heading (\`XIV - NUNTII SCRIPTO DATI PAG.\`), an OCR \`^\` after`,
      `   one, the guillemets set apart (\`« MOTU PROPRIO» DATAE\`) and the numeral as \`XI- -\` are read too (§4).`,
      `4. **The Second Vatican Council is in the volumes, in a part of its own, and the pipeline does not touch it.** The index files`,
      `   the sixteen conciliar documents under \`ACTA SS. OECUMENICI CONCILII VATICANI II\` -- a part beside the pope's, skipped as`,
      `   the dicasteries' are -- by title, not incipit: AAS 56 (1964) 97 *Constitutio de Sacra Liturgia* and 145 *Decretum de*`,
      `   *instrumentis communicationis socialis* (4 December 1963); AAS 57 (1965) 5 *Constitutio Dogmatica de Ecclesia*, 76 *Decretum*`,
      `   *de Ecclesiis Orientalibus Catholicis*, 90 *Decretum de Oecumenismo* (21 November 1964); AAS 58 (1966) 673 *Decretum de*`,
      `   *pastorali Episcoporum munere*, 702 *de accommodata renovatione vitae religiosae*, 713 *de institutione sacerdotali*, 728`,
      `   *Declaratio de educatione christiana*, 740 *de Ecclesiae habitudine ad religiones non-christianas* (28 October 1965); 817`,
      `   *Constitutio dogmatica de divina Revelatione*, 837 *Decretum de apostolatu laicorum* (18 November 1965); 929 *Declaratio de*`,
      `   *libertate religiosa*, 948 *Decretum de activitate missionali Ecclesiae* (the index's page; the decree opens at 947, phase`,
      `   2d), 991 *de presbyterorum ministerio et vita*, 1025`,
      `   *Constitutio pastoralis de Ecclesia in mundo huius temporis* (7 December 1965) -- and, in AAS 54 (1962) 822, the Fathers'`,
      `   message to the world under \`ACTA PATRUM S. CONCILII OECUMENICI VATICANI II\`. None is listed under John XXIII or Paul VI, so`,
      `   the matcher, which works within a pope's part and issuer, cannot reach them, and nothing is created: the registry carries`,
      `   all sixteen under \`oec:vatican-ii\` (${docs.filter((d) => d.issuerId === 'oec:vatican-ii').length} records, \`promulgatedBy\` the pope). The pages above were this phase's`,
      `   evidence for the hand-curated references **phase 2d has since written** (acta volumes spec §12, its own report), as`,
      `   \`AAS 9-II (1917) 5\` is for the Code: ${docs.filter((d) => d.issuerId === 'oec:vatican-ii' && d.acta !== undefined).length} of the sixteen carry one today, each read in the volume, which is`,
      `   where the index's page for *de activitate missionali Ecclesiae* was found to be its own slip. What the pope's`,
      `   part does carry of the council is his own: the opening and closing rites (\`IN SOLLEMNI RITU INEUNDI …\`, John XXIII's *Gaudet*`,
      `   *Mater Ecclesia*, AAS 54 (1962) 786; \`… CONCLUDENDI …\`, AAS 58 (1966) 5 and 8), mapped to a row of the speeches class and`,
      `   counted, and the exhortations, letters and motu proprio *about* the council (*Sacrae laudis*, *Cum proximus*, *Quarta Sessio*,`,
      `   *Postrema Sessio*, *Apostolica sollicitudo*), matched or created as any other act.`,
      `5. **Every pope heading maps.** \`I - ACTA PII PP. XII\` then \`II - ACTA IOANNIS PP. XXIII\` (1959, the OCR's \`I0A1OTS\`; 1960),`,
      `   \`I - ACTA IOANNIS PP. XXIII\` (1961–1964), \`IV - ACTA PAULI PP. VI\` after *Acta in morte Ioannis PP. XXIII* and *Acta*`,
      `   *Conclavis* (1963), \`II - ACTA PAULI PP. VI\` (1964), \`I - ACTA PAULI PP. VI\` (1965–1977, with AAS 67's full stop). The`,
      `   synod's part of 1977 is numbered without the word (\`II - SYNODUS EPISCOPORUM\`, the pope's three allocutions at the fifth`,
      `   synod) and, like \`IV - DOCUMENTA SYNODI EPISCOPORUM\` (1971) and \`ACTA SYNODI EPISCOPORUM\` (2014–2024), is no longer skipped: since`,
      `   the lost-sections fix (PR #88) a synod part is read under the volume's pope, its lines reaching the synod's class rule: a line`,
      `   naming the Pope as the act's author is read as a journeys line is, created under him where its words or a curated row give`,
      `   the class and held otherwise; the synod's own act is created under its \`syn:\` id only by an ACTA_SYNOD_ACTS row; every other`,
      `   line is held with a reason.`,
    ];
  },
  reading2: (c) => {
    // The classes Paul VI's apost_constitutions and apost_letters shelves carry, per index year.
    const shelved = (y: number) => c.createdFrom(String(y), ['Constitutiones Apostolicae', 'Litterae Apostolicae']);
    const quiet = [1967, 1968, 1969, 1970, 1972].reduce((n, y) => n + shelved(y), 0);
    const late = [1973, 1974, 1975, 1976, 1977].map(shelved);
    // The pages of the letters the page rule holds, which the shelf gate held before #72 (unread).
    const letterPages = [...new Set(c.heldEntries('page-shared').filter((e) => catId(e) === 'Epistulae').map((e) => citeRef(e)))];
    return [
    `1. **${c.matched} references written, every one from a quoted index line (§12):** ${c.byHow}. The John XXIII and`,
    `   Paul VI shelves are full where the earlier popes' were thin -- vatican.va's apost_constitutions and apost_letters shelves`,
    `   carry their erections and letters up to 1972 -- so the join's *toponym* rule carried the era: the index prints a`,
    `   constitution's toponym as the mother see, a double see and the new see in parentheses (\`DURANGENSIS-SINALOENSIS`,
    `   (Mazatlanensis)\`, \`CORDUBENSIS (Crucis Axeatae)\`), and the shelves title the same act by the mother see alone (Paul VI`,
    `   to 1964: *Cordubensis*), by both (John XXIII: *Durangensis (Chihuahuensis)*) or by the new see alone (Paul VI from 1965:`,
    `   *Voniuensis*), and a day carries two erections from one mother see (Durango, 22 November 1958). The sample's rule --`,
    `   any one stem of the toponym anywhere in the title -- left 164 entries ambiguous between the erections of one day; the`,
    `   rule now (\`match.ts\`) needs every word of the head or every word of the parenthesis in the title, separates two titles`,
    `   that carry the head by the new see, and takes the exact toponym where two still stand (*Liberopolitanae* against`,
    `   *Liberopolitanae (Muilaënsis)*). It also cited two constitutions of 1958 the sample had left (§12 of the sample report) and`,
    `   changed no other era's match. What stays ambiguous (§5) is the OCR's (\`EHODESIAE\`, \`PITTSBURGENSE (rassaicensis\`,`,
    `   \`Weetebtjlaënsis\`), the shelf's own spelling (\`RESISTENTIAE\` for *Resistenciae*), and the cardinalatial titles of 5`,
    `   February 1965 and 7 June 1967 -- twenty-nine constitutions headed *Urbis* with an incipit each, against shelf records`,
    `   the index's incipit cannot reach because vatican.va titles them by their church (*Urbis (Templum S. Eugenii Papae)*).`,
    `   Three curated rows cite what the rules could not: the Credo of the People of God (AAS 60 (1968) 433, under its own`,
    `   heading *Sollemnis professio fidei*, against the other motu proprio of the day), *Populorum progressio* and *Sacrae laudis*`,
    `   (§1.2).`,
    `2. **${c.created} documents created** (§8) -- ${c.byIssuer} -- and ${c.held} entries held (§9), ${c.guard} of them by the`,
    `   duplicate guard and ${c.otherRulesText}. ${c.createdAddresses.length ? 'The entries of the address categories aside (below), the' : 'The'} creations fall where the shelves stop: of the constitutions and apostolic`,
    `   letters, ${quiet === 0 ? 'none' : quiet} from 1967–1970 and 1972, where Paul VI's shelves hold what the index prints, and`,
    `   ${Math.min(...late)}–${Math.max(...late)} a year from 1973, where vatican.va's apost_constitutions`,
    `   shelf carries no act of 1973, 1974 or 1976 and two of 1975 against the 40, 15, 2, 18 and 34 the index prints, and its`,
    `   apost_letters shelf one or two a year against 22–30; John XXIII's from 1959–1963, where his year-partitioned shelves`,
    `   carry roughly half of what the index prints. ${c.toponymIncipit} entries print toponym and incipit both, so the provisional ids of the`,
    `   era are ${c.provisional} (${c.createdAddresses.some((x) => x.provisional) ? `${c.provisional - c.createdAddresses.filter((x) => x.provisional).length - c.synodProvisional - c.declarationProvisional} ` : ''}the sees the index names without an incipit${c.synodProvisional ? `, ${c.synodProvisional} synod documents the index names by their title` : ''}${declarationsPhrase(c.declarationProvisional)}${c.createdAddresses.some((x) => x.provisional) ? `, and ${c.createdAddresses.filter((x) => x.provisional).length} homilies and allocutions, below` : ''}). The *Epistulae* (${c.epistulae} entries) and *Litterae*`,
    `   *Decretales* of both popes, whose letters and bulls shelves are not harvested, are created all the same, no shelf gating`,
    `   creation since #72: ${c.createdIn('Epistulae', 'rp:ioannes-xxiii') + c.createdIn('Epistulae', 'rp:paulus-vi')} letters and ${c.createdIn('Litterae Decretales', 'rp:ioannes-xxiii') + c.createdIn('Litterae Decretales', 'rp:paulus-vi')} decretals of theirs, the rest held by the guard and the`,
    `   rules (§9). Pius XII's last ${c.createdOf('rp:pius-xii')} acts (AAS 51 and 52) are created for him. ${c.heldBy.get('curated') === 1 ? 'One curated hold' : `${c.heldBy.get('curated') ?? 0} curated holds`} (§9), among them the`,
    `   index's *Begnum Dei* for the Maturín constitution, which the act opens *Regnum Dei* (AAS 51 (1959) 101) -- an OCR`,
    `   misspelling that makes a well-formed word the damage rule cannot see, held rather than minted under it.${addressesSentence(c.createdAddresses)}`,
    `3. **Two acts to a page, and one page misdrawn.** ${sharedOfEra.length} pages of the era open two acts each, every one read in the volume`,
    `   and curated in \`ACTA_SHARED_PAGES\`: AAS 60 (1968) 10 and AAS 64 (1972) 471, whose pairs are both on the apost_letters shelf`,
    `   (the first case of two *matched* records on one page, which invariant 25 admits only through the table), and AAS 65 (1973)`,
    `   237, AAS 68 (1976) 256 and 400, AAS 69 (1977) 198 and 252, whose pairs are created${sharedLater.length ? `; and the ${sharedLater.length} the deferred addresses spec read in the store (its ruling 2), ${sharedLater.map(citeKey).join(', ')}` : ''}. ${c.pageShared} entries cite a page another`,
    `   entry or a matched document cites and are held (*page-shared*), for a curated page correction this phase does not attempt:`,
    `   AAS 69 (1977) 245, read in the volume, is Jagdalpur's page given to Sagar's constitution of the same day${letterPages.length ? ';' : '.'}`,
    ...(letterPages.length ? [`   ${letterPages.join(', ')}, unread, are pages of *Epistulae*, a category created since #72 (no shelf gating creation); the entries are held.`] : []),
    `4. **One id of another era is re-minted.** Three constitutions *Qui divino* of 1977 (Ujjain, 26 February; Chiquinquirá,`,
    `   26 April; Trnava, 30 December, the last in AAS 70 (1978) 275 and created by the sample) collide on (issuer, incipit, year),`,
    `   so the collision pass (invariant 11) gives all three the full-date form and the sample's \`mag:paulus-vi/qui-divino-1977\``,
    `   becomes \`mag:paulus-vi/qui-divino-1977-12-30\`. No shelf id is re-minted (§8). And three records of 1932–1957 move with`,
    `   the era's rules: the \`%\`, \`->\` and \`Ù\` dittos and the bare-number rule read four entries the earlier parser had fused`,
    `   to their neighbours (*Maius sane* and, corrected from 12 to 21 December 1950 by the day it now inherits, *Quo in Africa*,`,
    `   AAS 43; *Gemina* split from *Sacris Aedibus*, AAS 44; Magellanensis, AAS 39; *Apostolica Sedes*, AAS 48, at its page 647`,
    `   rather than lost), and the hyphen rule holds one (*Qui Christo*, \`G-Aruensis\`, AAS 49); the 1932–1957 report is regenerated.`,
    `5. **Documents of the era's popes dated in the volume years without a reference** (§11): the shelves' own December acts`,
    `   (the next volume's), the *Urbis* constitutions the join could not tell apart (§5), the acts whose index line the OCR`,
    `   damaged (§3), and the classes the index files under a category the registry does not attempt.`,
    ];
  },
  mappingsProse: [
    'Decisions taken here with the evidence beside each row of `categories.ts` (the earlier decisions stand): the opening and',
    'closing rites of the council (*In sollemni ritu ineundi Concilii Oecumenici Vaticani Secundi*, 1962, whose OCR breaks',
    '*oecumenici* as `OECU MENICI`; *… concludendi …*, 1966) to a new row of the speeches class, not harvested (created since the homilies and addresses spec, §4), since what the',
    'pope\'s part carries of the council is his addresses; *Sollemnis professio fidei* (1968, the Credo of the People of God) to',
    'a row of its own mapping to the motu-proprio class as `partly`, since vatican.va\'s motu_proprio shelf carries the act -- the',
    'matcher cites it (by a curated override, against the other motu proprio of the day) and the creator never mints from the',
    'heading (`NOT_CREATED`); Paul VI\'s journeys, headed one by one (*Peregrinatio Summi Pontificis in Palaestinam*, *Summi*',
    '*Pontificis peregrinantis iter in Indiam*, *… peregrinante iter in Lusitaniam*, *… iter in Turcarum Rempublicam*, *… in*',
    '*Columbiam*, *… peregrinantes iter in Asiam et Oceaniam*) to *Itinera Apostolica*, as the 2015–2024 journeys section; the',
    'radio-television messages (*Nuntius radiotelevisificas*, the OCR\'s *-us*; *Nuntii radiotelevisifict*; *Nuntii radiophonici*',
    '*et televisifici*) and the singular *Nuntius radiophonicus* to *Nuntii radiophonici*, counted for #27; *Nuntii scripti dati*',
    '(OCR) to *Nuntii*; *Nuntii gratulatomi* and *Nuntii gratulatori i* (OCR) to *Nuntii gratulatorii*; *Sollemnia canonizationis*',
    'and *Sollemnis canonizatio* to *Sollemnes canonizationes*; *Rescriptum ex audientia* (1974, the instruction on the',
    'pontifical secret) to *Rescriptum*; *Declaratio* (1965, on n. 23 of *Pastorale munus*) to a row of its own, no class. The',
    'synod\'s parts of 1971 (`IV - DOCUMENTA SYNODI EPISCOPORUM`) and 1977 (`II - SYNODUS EPISCOPORUM`) are parts, not categories, read',
    'under the pope since PR #88 as *Synodus Episcoporum*, not skipped. No heading is left `unknown`.',
  ],
  radioProse: (c) => [
    `The era prints ${c.radio} radio and radio-television messages under *Nuntii radiophonici* and its variants -- John XXIII's from`,
    `the first of the volumes (${c.first}) on, Paul VI's Christmas and Easter messages and the rest -- and ${c.matched.length} of them matched`,
    `harvested records: the *Urbi et Orbi* shelves, John XXIII's seven radio messages the *Messaggi* harvest kept apart from`,
    `their series, and the annual series a radio message opened (Vocations 1964, Missions 1965–1966, Lent 1974)`,
    `(${c.matched.length ? c.matched.map((m) => `\`${m}\``).join(', ') : 'none'}). That is the`,
    'count #27 asks for (`medium: radio`), recorded here and applied nowhere: no AAS-born record carries `medium`.',
  ],
  partsSkippedNote: 'dicasteries, tribunals, offices, secretariats, commissions, the council, the death of John XXIII and the conclave of 1963',
};
ERAS['1979-2014'] = {
  title: '# The AAS volumes of 1979–2002 and the index PDFs of 2010–2014 (AAS 71–94, 102, 103, 105, 106): the phase-2b-ii-c report',
  intro: [
    'the report of phase 2b-ii-c of [#25](https://github.com/CatholicOS/cmddr/issues/25) as the',
    '[acta volumes spec](../specs/2026-09-13-acta-volumes-design.md) §6 and §9 define it: the twenty-four whole-volume OCR PDFs',
    'of 1979–2002 -- John Paul II from his first full year to the last volume vatican.va publishes whole (AAS 75, 1983, in two',
    'parts, the second being the Code) -- and the four annual index PDFs of 2010, 2011, 2013 and 2014 -- Benedict XVI, and',
    'Francis\'s first year in the 2013 index, which carries both (2012 is the sample\'s; 2003–2009 have no index online and are out of',
    'scope, spec §1) -- their chronological-index pages extracted by `tools/fetch-acta.sh` in pypdf\'s layout mode, or in its default',
    'mode where the layout mode fuses lines, and the index PDFs whole (`tools/fixtures/acta/README.md` records page ranges, modes and',
    'retrieval). Each is parsed',
  ],
  covers: (s) => (s.year >= 1979 && s.year <= 2002) || [2010, 2011, 2013, 2014].includes(s.year),
  reading1: (parsedAll) => {
    const era = [...parsedAll].filter(([k]) => ERAS['1979-2014']!.covers(actaSource(k)!));
    const r = (k: string) => parsedAll.get(k)!;
    const under = era.filter(([, x]) => (harvestedParseRate(x.stats) ?? 1) < 0.95).map(([k]) => k);
    const underAll = era.filter(([, x]) => (parseRate(x.stats) ?? 1) < 0.95).map(([k]) => k);
    const monthOnly = era.reduce((n, [, x]) => n + x.stats.monthOnly, 0);
    const unprinted = era.flatMap(([, x]) => x.entries.filter((e) => e.date.startsWith('????')));
    const journeys = era.reduce((n, [, x]) => n + x.entries.filter((e) => categoryForHeading(e.category)?.id === 'Itinera Apostolica').length, 0);
    const lowest = era.map(([k, x]) => [k, harvestedParseRate(x.stats) ?? 1] as const).sort((a, b) => a[1] - b[1]);
    const r1988 = r('1988'), r2010 = r('2010'), r2011 = r('2011');
    if (r1988 === undefined || r2010 === undefined || r2011 === undefined) {
      const gone = ['1988', '2010', '2011'].filter((k) => parsedAll.get(k) === undefined);
      return [`*(The reading is not rendered: the fixture${gone.length > 1 ? 's' : ''} ${gone.join(', ')} ${gone.length > 1 ? 'are' : 'is'} missing from tools/fixtures/acta/.)*`];
    }
    const noText = r1988.stats.harvestedPageLines - r1988.stats.harvestedEntries;
    return [
      `1. **Every source but one clears the floor over the harvested categories; the one below it lost its lines to the text layer, not`,
      `   to a shape.** ${era.length - under.length} of the ${era.length} sources parse at 95 % or better over the harvested categories (§4)${under.length ? `; the ${under.length} below -- ${under.map((k) => `${k} (${pct(harvestedParseRate(r(k).stats))})`).join(', ')} --` : ''}`,
      `   ${under.length ? `is AAS 80 (1988), whose text layer drops the *text* of ${noText} messages under *Nuntii scripto dati* and *Nuntii televisifici* and prints their date and page alone` : ''}`,
      `   (\`»  Dec.  8  …  278\`, \`»  Febr.  2  …  1362\`, pp. 1834–1835): a line with no words is not an entry, and nothing in the file can supply them.`,
      `   The overall rate falls under 95 % in ${underAll.length} (${underAll.join(', ')}) for the parts outside the harvested categories the floor is measured over:`,
      `   John Paul II's journeys, which the volumes head one by one under *Itinera apostolica* (\`EX HABITIS DUM SUMMUS PONTIFEX AFRICAM PERAGRAT DELECTAE ALLOCUTIONES\`,`,
      `   a heading per journey from 1980 to 1996, read by shape since every journey prints its own; \`SUMMUS PONTIFEX HAS NATIONES INVISIT\``,
      `   over a list of the year's journeys from 1997), the *Dies N.* lines of the 2013–2014 journeys section, the`,
      `   consistories' numbered items and the 2013 index's inaugural ceremonies (*Pontificatus exordia*, *Sollemne initium ministerii*).`,
      `   Outside the denominator is not outside the join: *Itinera Apostolica* is a create-only category since the deferred addresses spec`,
      `   (ruling 4), so each of the ${journeys} journey entries the parser reads goes to the creator: ${journeyOutcomes()};`,
      `   the lines it cannot read (the *Dies N.* lines among them) are the ones the overall rate counts against.`,
      `   The lowest three over the harvested categories after 1988: ${lowest.slice(1, 4).map(([k, v]) => `${k} (${pct(v)})`).join(', ')}.`,
      `2. **The 2010 and 2011 index PDFs are set in another hand than 2012–2024, and their text layer spaces the digits.** Their pages`,
      `   print the page number as spaced digits (\`.... 6 8 1\`, \`. . . 5 2 4\`; 132 and 159 lines of the two fixtures, none in any other`,
      `   index), a day the same way (\`»» 3 0 Missionalem Ecclesiae\`), the year's and the month's dittos as one token (\`»» »\`), a running`,
      `   header glued to the page's first line (\`Index documentorum chronologico ordine digestus 9612010 Maii 1 Divini Salvatoris\`) and a`,
      `   heading glued to the page number before it (\`.... 7 9 3IV – LITTERAE APOSTOLICAE « MOTU PROPRIO » DATAE\`), in a column narrow`,
      `   enough that a full line runs to forty characters where 2012–2024 run to fifty-five: each is undone on the line before it is read`,
      `   (\`index.ts\`, in the index PDFs only), and a source says which column it is set in (\`fullLine\`, join.ts). The first extraction read`,
      `   2010 at 77 % and 2011 at 90 % over the harvested categories; both read at ${pct(harvestedParseRate(r('2010').stats))} and ${pct(harvestedParseRate(r('2011').stats))} now.`,
      `3. **What the OCR of the volumes loses is a heading's dash, a numeral, a token, a page's margin.** AAS 86 (1994) numbers the pope's`,
      `   part with a full stop and no dash (\`I. ACTA IOANNIS PAULI PP. II\`) and AAS 90–91 (1998–1999) a heading the same way (\`I. LITTERAE`,
      `   ENCYCLICAE\`): the first extraction read nothing of 1994. Four volumes of the era exceed the 1,500 pages every earlier one stayed`,
      `   under (AAS 80 (1988) has 1,868), so a page number below 1,900 is read where 1,500 was the ceiling, and AAS 80's constitutions at`,
      `   1501–1737 are cited. The months come as \`Iuli.\`, \`Oec.\` and \`Mal.\` (AAS 80, each verified against the act's dating formula in`,
      `   the volume), the year's ditto as \`yf\` and \`jff\` at the head of a line (AAS 80) and \`y?\` inside one (AAS 71); the OCR reads`,
      `   \`1988\` for 1983 in a 1984 volume (one digit from 1983 and 1984 alike, so the year is left unprinted and a curated row supplies`,
      `   it from the decretal's formula: Leopold Mandić, 16 October 1983). The scan margin of AAS 89 (1997) 890 leaves a mark at the end`,
      `   of thirty-three lines of one page (\`… 604 c\`, \`… 523 \\\`, \`Danieli Comboni I\`): a page with eight or more such lines is read`,
      `   without them, and no other page of any volume has more than three. The annexes a volume lists under a motu proprio with the`,
      `   act's ditto date (\`» » » Adnexum: Pontificiae Academiae Scientiarum Socialium ordinatio 213\`, AAS 86) and the undated statutes`,
      `   under an act (\`Statuto dell'Autorità di Informazione Finanziaria (AIF) ....... 9\`, 2011) are consumed as sub-items, as the`,
      `   translations of 1939–1957 are; *In multis solaciis* (AAS 28 (1936) 421), whose statutes the sample-era parser had fused into its`,
      `   entry, is now cited at its own page rather than the statute's (437). ${monthOnly} entries are dated to the month, ${unprinted.length} carry no`,
      `   printed year (§3), both held.`,
      `4. **AAS 75 part II is the Code of 1983 and carries no chronological index.** The second part of 1983 (355 pages) is the *Codex Iuris*`,
      `   *Canonici* promulgated by *Sacrae disciplinae leges* (25 January 1983, at pp. VII–XIV before the Code, Roman-numbered), with the`,
      `   Code's own index and an appendix of corrigenda of 22 September 1983 after it, exactly as AAS 9-II is the Code of 1917: no fixture`,
      `   exists for it, and \`acta.part\` is \`"I"\` on every 1983 reference. The index page names the 1983 parts *after* the year`,
      `   (\`AAS-75-1983-I-ocr.pdf\`) where 1917's stand before it (\`AAS-09-I-1917-ocr.pdf\`); \`fetch-acta.sh\` reads both shapes off the`,
      `   page and \`ACTA_SOURCES\` carries the URL as printed. The constitution is on the shelf (\`mag:ioannes-paulus-ii/sacrae-disciplinae-leges-1983\`)`,
      `   and stays without a reference: *Providentissima Mater Ecclesia* takes a curated one (\`ACTA_CURATED_REFERENCES\`, AAS 9-II (1917)`,
      `   5, phase 2b-iii-b), but pp. VII–XIV are Roman-numbered and \`acta.page\` is an integer -- recorded in that row's evidence.`,
      `5. **Every pope heading maps, and two indexes carry two popes.** \`I - ACTA IOANNIS PAULI PP. II\` heads every volume of 1979–2002`,
      `   (with the em dash from 1995, the OCR's \`PP. Il\` in 1988 and the full stop of 1994); AAS 71 (1979) prints one act of Paul VI at`,
      `   the end of his successor's part under \`EX ACTIBUS PAULI PP. VI\` (*Quae per caritatem*, 7 May 1978, p. 1617), read as a pope`,
      `   heading in the genitive so the letter is Paul VI's and matches his shelf. The 2013 index runs \`I – ACTA BENEDICTI XVI\`, then`,
      `   \`II – SEDIS VACANTIS ACTA\` and \`III – CONCLAVE\` (skipped as *Acta in morte* and *Acta Conclavis* are in 1939, 1958 and 1963),`,
      `   then \`IV – ACTA FRANCISCI PP.\`; the 2014 index adds \`II – ACTA BENEDICTI XVI\` after Francis's part, as 2020 does. No heading`,
      `   is left unknown (§4).`,
    ];
  },
  reading2: (c) => [
    `1. **${c.matched} references written, every one from a quoted index line (§12):** ${c.byHow}. John Paul II's shelves are the`,
    `   registry's largest (2,105 records: 613 constitutions, 1,126 apostolic letters), so the era is a join, not a harvest, and what`,
    `   carried it was the incipit: vatican.va's headings append the addressee or subject in parentheses to tell two acts of one`,
    `   incipit apart (*Tanta est (Episcopus Ipialensis)*, *Constat Christifideles (Sanctus Franciscus Assisiensis)*: 251 shelf incipits,`,
    `   170 of them his), and the shelf harvest kept the whole heading as the incipit, so the matcher and the guard now compare an`,
    `   incipit with its trailing parenthesis dropped (\`incipitSlug\`, match.ts): 47 more references than the join wrote with the`,
    `   parenthesis kept, and the guard's *same incipit elsewhere* hold on the acts that share one (*Constat Christifideles* of 11`,
    `   August 1982 beside the shelf's of 2 August). What stays ambiguous (§5) is the era's own shape: **from AAS 81 (1989) the index prints a constitution`,
    `   as incipit and description with no toponym head** (\`Quo facilius. - Distracto territorio a dioecesi Viedmensi nova conditur`,
    `   dioecesis …\`), while vatican.va titles the same act by the see alone and its incipit is that title (*Rivi Nigri Vallensis*`,
    `   *Superioris*): on a day with two or more erections neither the incipit rule nor the toponym rule has anything to compare, and`,
    `   167 constitutions of 1989–2002 are held so, beside 51 letters of the same shape. Measured and not applied: a rule reading the`,
    `   shelf's toponym title against the entry's *description* would resolve 159 of the 173 toponym-less ambiguous constitutions`,
    `   uniquely and none doubly -- the description-to-title rule phase 2b-ii-b declined for the *Urbis* titles, left here to the owner`,
    `   with the count.`,
    `2. **${c.created} documents created** (§8) -- ${c.byIssuer} -- and ${c.held} entries held (§9), ${c.guard} of them by the`,
    `   duplicate guard and ${c.otherRulesText}. ${c.createdAddresses.length ? 'The entries of the address categories aside (below), the' : 'The'} creations fall where the shelves stop or`,
    `   never reached: John Paul II's constitutions of 1982–1983 and 1989 (AAS 75 and 81, eighteen and nine, where his`,
    `   apost_constitutions shelf is thin), ${c.createdIn('Litterae Decretales', 'rp:ioannes-paulus-ii')} of his canonisation decretals (*Litterae Decretales* are created for every pope, no shelf`,
    `   gating creation since #72 -- but the guard holds ${c.heldIn('Litterae Decretales', 'class-mismatch', 'rp:ioannes-paulus-ii')} of his as class mismatches, since vatican.va files the decretals on`,
    `   apost_letters as *Lettera Decretale*, the discussion #30 shape), Benedict XVI's beatification letters of 2007–2012 that the 2010–2014`,
    `   indexes print and his apost_letters shelf lacks, and, from the 2013 index, Francis's *Lumen fidei* (matched by a curated row`,
    `   correcting the index's \`Iun. 28\`). ${c.toponymIncipit} constitutions print toponym and incipit both; the provisional ids of the era are`,
    `   ${c.provisional}${c.createdAddresses.some((x) => x.provisional) ? ` (${c.createdAddresses.filter((x) => x.provisional).length} of them homilies and allocutions, below${declarationsPhrase(c.declarationProvisional)})` : ''}. The *Epistulae* (${c.epistulae} entries) are created for every pope of the era although no letters shelf of theirs`,
    `   is harvested, no shelf gating creation since #72: ${c.createdIn('Epistulae')} created, ${c.heldIn('Epistulae')} held by the guard and the rules (§9); and Benedict`,
    `   XVI's decretals with them, his bulls shelf not harvested (${c.createdIn('Litterae Decretales', 'rp:benedictus-xvi')} created, ${c.heldIn('Litterae Decretales', undefined, 'rp:benedictus-xvi')} held). The *Nuntii televisifici*, a category`,
    `   created from the *Acta* since #72, give ${c.createdIn('Nuntii televisifici')} messages (${c.heldIn('Nuntii televisifici')} held by the guard and the rules, §9).${addressesSentence(c.createdAddresses)}`,
    `3. **The volumes set two apostolic letters to a page as a matter of course, and the index gives two matched acts one page`,
    `   twenty times.** ${shared7914.length - shared7914Later.length} of those pages were read in the volumes and print two acts each (a nunciature erected and a basilica`,
    `   raised, a patroness confirmed and a beatification): curated in \`ACTA_SHARED_PAGES\` with both headings and incipits quoted,`,
    `   so invariant 25 admits the pairs${shared7914Later.length ? `, as it does the ${shared7914Later.length} pages the deferred addresses spec read in the store (its ruling 2: ${shared7914Later.map(citeKey).join(', ')})` : ''}. Two print one -- AAS 76 (1984) 946, Portus Blairensis's page given by the OCR to Cabinda's`,
    `   constitution, which opens at 947; AAS 82 (1990) 43, *Inter sacras*'s page given by the index to *Fidelem populum*, which opens`,
    `   at 42 -- and the join withholds both references of an uncurated shared page (\`sharedPages\`, match.ts; §5), as the`,
    `   creator holds a created record on one${c.pageShared ? ` (${nOf(c.pageShared, 'created entry', 'created entries')} so held)` : ''}. Both pages are corrected now: \`ACTA_PAGE_CORRECTIONS\``,
    `   (2026-09-21) gives Cabinda's constitution 947 and *Fidelem populum* 42, each read in the volume with its dating formula, and`,
    `   the four documents cite their pages (§5, *Pages the index prints wrongly, corrected*).`,
    `4. **An act the Acta print twice has one citation of record: the first printing, unless the volume marks the later as a`,
    `   correction.** Benedict XVI's *Ibi vacabimus* (3 July 2011) is printed at AAS 104 (2012) 482 and again at AAS 112 (2020) 479 --`,
    `   the May 2020 fascicle re-prints two beatification letters of 2010–2011 under a part of their own, the same text, the same`,
    `   dating formula and protocol number, no note -- and *Deus caritas* (8 October 2011) at AAS 106 (2014) 138 (February) and again`,
    `   at 261 (March), re-set with two emended readings and no note, the 2014 index citing both pages on one line (\`138, 261\`). Both`,
    `   are re-issues by the rule \`ACTA_REPRINTS\` (curation.ts) states, with the fascicles quoted: the 2020 entry is a reprint, not a`,
    `   claim, and *Ibi vacabimus* is created from the 2012 index (the sample's count rises by one, the 2015–2024 report's 2020 hold`,
    `   becomes a *reprint*); *Deus caritas* is created at 138, its second page recorded in the row. A row keyed \`corrigendum\` would`,
    `   make the later printing the citation; the owner may re-key the 2014 row so, the emendations being quoted for that decision.`,
    `5. **Four records of the earlier eras move with the era's rules, and sixteen leave.** The rule that holds an incipit the OCR`,
    `   has split or set in capitals (\`M ementote sermonis\`, \`QUO maius\`, \`Jn vita eorum\` -- the first and last decretals the shelf holds`,
    `   as *Mementote sermonis* and *In vita eorum*, which the guard could not see through the damage) holds sixteen records the`,
    `   earlier eras had minted under such incipits (Pius XI's \`Y ir entern Sanctorum\`, \`N osti profecto\`, \`H orti conclusi\`, \`P er celebre`,
    `   in tota\`; Pius XII's \`II y aura donc un siècle\`, \`V um iam lustri\`, \`EX antiqua\`, \`P er gratae Nobis\`, \`DE AYSÉN. In amplitudinem\`,`,
    `   \`EX vetusto\`; Paul VI's \`URBIS Augescentibus in dies\`, \`QUO gravius\`, \`QUO gravius et propius\`, \`PEREIRENSIS DE EÇA. Quoniam`,
    `   apprime\`, \`EX quo Dei\`, \`BISSAGENSIS - Rerum catholicarum\` -- the 1932–1957 and 1959–1977 reports are regenerated and`,
    `   list each under *OCR-damaged*); a stray mark the OCR set inside the guillemets`,
    `   (\`«.Deus tantum »\`) is dropped as it is before a bare incipit, which creates Pius XII's *Altissimus creavit* (AAS 48 (1956)`,
    `   205); AAS 48's Navrongo constitution, whose year column the OCR reads \`9\` for \`»\`, is dated 23 April 1956 as the act is and`,
    `   held for its toponym (\`S - KETAËNSIS\`, the OCR's fragment of *Tamalensis*); *In multis solaciis* is cited at 421; and Paul VI's`,
    `   *Quae per caritatem* (AAS 71 (1979) 1617) gains its reference. No shelf id is re-minted (§8).`,
    `6. **Documents of the era's popes dated in the volume years without a reference** (§11): the shelves' own December acts (the`,
    `   next volume's), the toponym-less constitutions the join could not tell apart (§5), the acts whose index line the OCR damaged`,
    `   (§3), and the classes the index files under a category the registry does not attempt.`,
  ],
  mappingsProse: [
    'Decisions taken here with the evidence beside each row of `categories.ts` (the earlier decisions stand): John Paul II\'s journeys,',
    'headed one by one with the countries visited (`EX HABITIS DUM SUMMUS PONTIFEX AFRICAM PERAGRAT DELECTAE ALLOCUTIONES`, 1980–1996,',
    'and the OCR\'s `PEBAGBAT DETECTAE`, `Ex` and `ex`) and, from 1997, `ITINERA APOSTOLICA` / `SUMMUS PONTIFEX HAS NATIONES INVISIT`, to',
    '*Itinera Apostolica* -- by a pattern (`patterns`, the first in the table), since every journey prints its own heading; *Precatio',
    'sollemnis* (1982, the Holy Thursday prayer to priests) to *Orationes*; *Pactio* (2000, 2001: the agreements with the PLO and the OAU)',
    'to *Conventiones*; *Declarationes coniunctae* to *Declarationes communes*; *Nuntii telegrafici*, *Nutu gratulatorii*, *Nuntius',
    'televisifica* (spellings and OCR) to their rows; *Epistulae Apostolicae « Motu proprio » datae* (2010, *Ubicumque et semper*, which',
    'vatican.va files on motu_proprio) to the motu proprio row. New rows with no registry class: *Litterae mutuo datae* (1985, the letters',
    'exchanged with Hassan II on the Church in Morocco), *Notificatio coniuncta* (2001, with Karekin II), *Consilium pro Publicis',
    'Ecclesiae Negotiis* (1983, a letter of Cardinal Casaroli filed in the pope\'s part), *Pontificatus exordia* and *Sollemne initium',
    'ministerii* (the 2013 index\'s inaugural ceremonies); and *Litterae pastorales* (2010, the pastoral letter to the Catholics of Ireland)',
    'as a `partly` row of the letters class, created from the *Acta* since #72 (no shelf gates creation), its shelf being the year-partitioned letters',
    'shelf, not harvested for Benedict XVI. The 2013 index\'s `SEDIS VACANTIS ACTA` and `CONCLAVE` are parts, not categories, and are',
    'skipped. No heading is left `unknown`.',
  ],
  radioProse: (c) => [
    `The era prints ${c.radio} radio and television messages under *Nuntii radiophonici* and its variants (the Christmas and Easter`,
    `messages of John Paul II\'s first years; from the mid-1980s the index files the *Urbi et Orbi* under *Nuntii* and the television`,
    `messages under *Nuntii televisifici*) and ${c.matched.length} of them matched harvested records`,
    `(${c.matched.length ? c.matched.map((m) => `\`${m}\``).join(', ') : 'none'}). That is the`,
    'count #27 asks for (`medium: radio`), recorded here and applied nowhere: no AAS-born record carries `medium`.',
  ],
  partsSkippedNote: 'dicasteries, tribunals, commissions, councils, the *sede vacante* and conclave of 2013, *Diarium*',
};
ERAS['1926-1930'] = {
  title: '# The AAS volumes of 1926–1930 (AAS 18–22): the phase-2b-iii-a report',
  intro: [
    'the report of phase 2b-iii-a of [#25](https://github.com/CatholicOS/cmddr/issues/25) as the',
    '[acta volumes spec](../specs/2026-09-13-acta-volumes-design.md) §6 and §10 define it: the five whole-volume OCR PDFs of',
    '1926–1930 -- Pius XI, the early volumes whose OCR kept the page column, where the seventeen of 1909–1925 lost it on most index',
    'pages and wait for the page recovery of 2b-iii-b (spec §10) -- their chronological-index pages extracted by `tools/fetch-acta.sh`',
    'in pypdf\'s layout mode from the PDFs kept in the local store (`tools/fixtures/acta/README.md` records page ranges, modes and',
    'retrieval). Each is parsed',
  ],
  covers: (s) => s.year >= 1926 && s.year <= 1930,
  reading1: (parsedAll) => {
    const era = [...parsedAll].filter(([k]) => ERAS['1926-1930']!.covers(actaSource(k)!));
    const r = (k: string) => parsedAll.get(k)!;
    if (era.length < 5) return [`*(The reading is not rendered: ${5 - era.length} fixture(s) of 1926–1930 are missing from tools/fixtures/acta/.)*`];
    const underAll = era.filter(([, x]) => (parseRate(x.stats) ?? 1) < 0.95).map(([k]) => `${k} (${pct(parseRate(r(k).stats))})`);
    const lost = era.reduce((n, [, x]) => n + x.stats.withoutPage, 0);
    const opened = era.reduce((n, [, x]) => n + x.stats.dateLines, 0);
    const monthOnly = era.reduce((n, [, x]) => n + x.stats.monthOnly, 0);
    const unprinted = era.flatMap(([, x]) => x.entries.filter((e) => e.date.startsWith('????')));
    return [
      `1. **The page column survived in these five, and every source clears the floor over the harvested categories.** The OCR of`,
      `   1909–1925 lost the page column on most index pages (spec §10.1: 56–99 % of the entries opened there close without a page); here`,
      `   ${lost} of the ${opened} entries opened do (${(100 * lost / opened).toFixed(1)} %), the run of the later volumes, and the five sources parse at`,
      `   ${era.map(([k, x]) => `${pct(harvestedParseRate(x.stats))} (${k})`).join(', ')} over the harvested categories (§4).`,
      `   The overall rate falls under 95 % in ${underAll.length} -- ${underAll.join(', ')} -- for the parts the join does not act on: the`,
      `   consistories' items with their OCR month (\`Decembr.\`, 1927), and the 1929 volume's *Conventiones*, which list the Lateran Pacts of`,
      `   11 February 1929 clause by clause under one heading (thirty-seven lines outside any entry, §3), beside the letters whose`,
      `   addressee runs to six lines. Nothing of the era is held for a lost page.`,
      `2. **What the OCR loses is the year at the head of a section.** AAS 22 (1930) reads its printed \`1930\` as \`1J30\` (the encyclicals),`,
      `   \`1030\` (the motu proprio) and \`1@30\` (the constitutions), so the first entry of each section and every ditto below it carried no`,
      `   year: the parser repairs \`1030\` and notes it (spec §9's rule), and leaves \`1J30\` and \`1@30\` unprinted. Seven rows of`,
      `   \`ACTA_INDEX_CORRECTIONS\` supply the year from each act's own dating formula, read in the volume with the page it opens on:`,
      `   *Ad salutem* (20 April 1930, p. 201, the encyclical for Augustine's fifteenth centenary, matched to its shelf record), *Già da*`,
      `   *qualche tempo* (6 February 1930, p. 87, whose confirmation the ditto *Inde ab inito* inherits) and the five constitutions of`,
      `   31 January to 5 June 1930 (Gravelbourg, Townsville, the Ethiopian College, the Nepomucenum, the Romanian hierarchy), all`,
      `   created. ${monthOnly} entries are dated to the month, held; of the ${unprinted.length} that print no year, the rows supply six and *Casti connubii* is`,
      `   finding 3. The months come in lower case from 1926 (\`febr.\`, \`iunii\`, \`maii\`), read as the capitals are.`,
      `3. **Two acts the index cites at a page they do not open on are cited at the page the volume opens them at.** *Casti connubii*`,
      `   (31 December 1930) is cited at \`530\` and opens at 539 (AAS 22 p. 539: \`LITTERAE ENCYCLICAE … DE MATRIMONIO CHRISTIANO …`,
      `   Casti connubii quanta sit dignitas\`; p. 530 is the Christmas address to the cardinals); the motu proprio *In allocutione*`,
      `   (5 August 1930) is cited at \`307\`, the page that opens the public consistory of 3 July, and opens at 337. When this phase`,
      `   landed (PR #40) the encyclical was left unmatched and the motu proprio held, for want of a page correction; \`ACTA_PAGE_CORRECTIONS\``,
      `   (2026-09-21) now replaces both pages, each read in the volume with its dating formula, so the encyclical matches its shelf`,
      `   record at 539 (its year row keyed on that page) and the motu proprio is created at 337 (§5, *Pages the index prints wrongly, corrected*).`,
      `4. **Of four pages the index gives two acts each, one prints two.** AAS 19 (1927) 130 opens both *Cum ex Apostolico munere*`,
      `   (14 December 1926) and *Non sine* (3 February 1927), numbered III and IV under one heading: curated in \`ACTA_SHARED_PAGES\``,
      `   with both headings quoted, and both created. The other three print one act's opening and the other's *end*: AAS 19 p. 205`,
      `   opens *Quoniam annus* while *Pro Apostolico* (cited \`205\`) opens at 265; p. 268 opens *In omnes catholici* while *Quae ad rei*`,
      `   (cited \`268\`) opens at 267 and ends there; AAS 22 (1930) 323 opens *Nono exeunte saeculo* while *Ordinis Capuccinarum* (cited`,
      `   \`323\`) opens at 319 and ends there. The three wrong pages are corrected (\`ACTA_PAGE_CORRECTIONS\`, 2026-09-21), and all six`,
      `   acts are created at their pages.`,
      `5. **An act printed in two volumes has one citation.** *Quo maiori rerum* (30 March 1930, the prefecture of Umtata) is printed`,
      `   at AAS 22 (1930) 483 and again at the head of AAS 23 (1931) 41, whose index enters it a second time under its 1930 date; the`,
      `   sample era had created it from 1931, and this era's join held both entries as an id collision until \`ACTA_REPRINTS\` names`,
      `   the 1931 printing a re-issue (the same letter, dating formula and signature, no note): the record is created from AAS 22`,
      `   under the same id, and the 1931 count falls by one (§8). Three other records of the sample era change id, not existence:`,
      `   *Decessores Nostros*, *Litteris nostris* and *Pastoralis officii* of 1930, created from AAS 23, now share their incipit and year`,
      `   with acts AAS 22 prints, and the collision pass gives each pair the full-date form (\`mag:pius-xi/decessores-nostros-1930-05-31\`).`,
      `6. **Every pope heading maps, and three headings are new.** \`I. - ACTA PII PP. XI\` heads every volume (the OCR's \`L\` and \`IL\``,
      `   for the numeral in 1926 and 1928). AAS 18 (1926) prints \`EPISTOLAE APOSTOLICAE\` with the O of the era and an unnumbered`,
      `   \`NOTIFICATIO\` on the competence of the Congregation for Extraordinary Ecclesiastical Affairs (5 July 1925, p. 89; no class of the`,
      `   registry's); AAS 19 (1927) and 22 (1930) read the chirographs' heading as \`CHTRO GRAPHIS\` and \`CHIEOGRAPHI\`. No heading is left`,
      `   unknown (§4). The 1929 volume also prints the Italian original of *Divini illius Magistri* (31 December 1929) at p. 723 under`,
      `   its own heading, which the index enters as an encyclical of its own beside the Latin at AAS 22 (1930) 49 that the shelf record`,
      `   cites: held by a curated row (\`ACTA_HOLDS\`), as the four vernaculars of 1933 and 1937 are.`,
    ];
  },
  reading2: (c) => [
    `1. **${c.matched} references written, every one from a quoted index line (§12):** ${c.byHow}. Pius XI's shelves are thin for the`,
    `   era -- vatican.va holds 15 records dated 1926, 1927 and 1930 against 64 of 1928–1929, mostly apostolic letters -- so 53 of the`,
    `   references are AAS 21's (1929), and the era is a harvest more than a join: the ten encyclicals the shelf holds (*Rerum Ecclesiae*,`,
    `   *Rite expiatis* and *Iniquis afflictisque* of 1926, *Mortalium animos*, *Miserentissimus Redemptor* and *Rerum orientalium* of 1928,`,
    `   *Mens Nostra*, *Quinquagesimo ante* and *Divini illius Magistri* of 1929, *Ad salutem* of 1930 by its curated year), the motu`,
    `   proprio and the constitutions all cite their pages. What stays ambiguous (§5) is 1929's shape alone:`,
    `   five days of two or three apostolic letters where the shelf's incipits are the letters' addressees (*Dilectusfilius*, *Decessor Noster*)`,
    `   and neither the incipit nor a toponym separates them.`,
    `2. **${c.created} documents created** (§8) -- ${c.byIssuer} -- and ${c.held} entries held (§9), ${c.guard} of them by the`,
    `   duplicate guard and ${c.otherRulesText}. The creations are the era: ${c.createdIn('Litterae Apostolicae')} apostolic letters (basilicas, patronages, the`,
    `   circumscriptions of the missions), ${c.createdIn('Epistulae')} letters (created for every pope, no shelf gating creation since #72), ${c.createdIn('Constitutiones Apostolicae')} constitutions,`,
    `   ${c.createdIn('Litterae Decretales')} canonisation decretals${c.createdAddresses.length ? ',' : ' and'} ${c.createdIn('Litterae Apostolicae Motu proprio datae')} motu proprio${c.createdAddresses.length ? ` and, since the homilies and addresses spec (the owner's rulings of 2026-12-26), ${addressText(c.createdAddresses)}` : ''}. ${c.toponymIncipit} constitutions`,
    `   print toponym and incipit both; the provisional ids of the era are ${c.provisional}${c.createdAddresses.some((x) => x.provisional) ? ` (${c.createdAddresses.filter((x) => x.provisional).length} of them addresses, which take the provisional id unless \`ACTA_ADDRESS_INCIPITS\` names an incipit)` : ''}. The guard's *same incipit elsewhere* holds`,
    `   21 -- *Venerabilis frater* and *Quae catholico* five times each, formulae the letters of the 1920s open with as often as the`,
    `   1930s do, beside a shelf record of 1923 -- for the release mechanism of [#39](https://github.com/CatholicOS/cmddr/issues/39).`,
    `   The two *Tanquam sublimi* of 10 March 1926 (AAS 18 pp. 372 and 374) are two acts with one incipit and one date, held as the two`,
    `   *Vos autem* of 2019 are.`,
    `3. **Seven incipits the OCR damaged are held, not guessed** (§9): \`ACTA, vol\` (a running header where the incipit should be),`,
    `   \`/Sacra aedes\` and \`/Supremi apostolatus\` (a stroke before the word), \`JE a quae ad Christi\`, \`II Santo Padre\` (the Italian *Il*),`,
    `   \`lanuensi in civitate\` (the OCR's *l* for *I*) and *Flagrantissimo illo\\**; each waits for a curated reading.`,
    `4. **Dated years before the volume** (§7): ${c.epistulae ? '' : ''}five acts of 1921–1926 printed in the volumes of 1927–1928 -- Benedict XV's constitution`,
    `   *Suprema, quam gerimus* (21 July 1921, AAS 20 p. 297, under the \`ACTA BENEDICTI XV. P. M.\` heading read since PR #88), *Cum religio*`,
    `   (12 June 1923, AAS 19 p. 397), *Ad sacram Petri Sedem* and *De more Romanorum Pontificum* (1925), *Decimo sexto reparatae* (1926) --`,
    `   all created under their own dates, the volume year being the citation's.`,
    `5. **Documents of the era's pope dated in the volume years without a reference** (§11): twelve, of which four are of the formal`,
    `   genres -- two on the ambiguous days of 1929 (§5), *Nobis ex alto* (25 May 1929) against an entry of the date under another incipit,`,
    `   and the motu proprio of 7 June 1929 on the Lateran ratification, which the index files under *Conventiones* and *Chirographa*`,
    `   (*Casti connubii* cites its page since the correction of finding 3) -- and the rest the letters shelf's Italian letters the index`,
    `   files under *Chirographa* (§13).`,
  ],
  mappingsProse: [
    'Decisions taken here with the evidence beside each row of `categories.ts` (the earlier decisions stand): `EPISTOLAE APOSTOLICAE`',
    '(AAS 18, 1926) to *Epistulae Apostolicae*, the O spelling of the era; `CHTRO GRAPHIS` (AAS 19, 1927) and `CHIEOGRAPHI` (AAS 22, 1930) to',
    '*Chirographa*, the OCR of the plural (Pius XI\'s French and Italian letters to cardinals); and a new row with no registry class,',
    '*Notificatio* (AAS 18, 1926: the unnumbered notification of 5 July 1925 on the competence and constitution of the Congregation for',
    'Extraordinary Ecclesiastical Affairs, a notice of the Curia\'s organisation). No heading is left `unknown`.',
  ],
  radioProse: (c) => [
    `The era prints ${c.radio} radio message${c.radio === 1 ? '' : 's'}: Vatican Radio was inaugurated on 12 February 1931 (*Qui arcano Dei*, AAS 23 (1931) 65, the`,
    `sample's), and the volumes of 1926–1930 precede it. The count #27 asks for (\`medium: radio\`) is zero here, and`,
    '[#38](https://github.com/CatholicOS/cmddr/issues/38) carries the later eras\' count.',
  ],
  partsSkippedNote: 'dicasteries, tribunals, offices, *Diarium*',
  generatedOn: '2026-09-18',
};
ERAS['1909-1925'] = {
  title: '# The AAS volumes of 1909–1925 (AAS 1–17): the phase-2b-iii-b report',
  intro: [
    'the report of phase 2b-iii-b of [#25](https://github.com/CatholicOS/cmddr/issues/25) as the',
    '[acta volumes spec](../specs/2026-09-13-acta-volumes-design.md) §6 and §10 define it: the seventeen whole-volume OCR PDFs',
    'of 1909–1925 -- Pius X to his death (20 August 1914), Benedict XV (AAS 6 carries both) to his death (22 January 1922), and',
    'Pius XI\'s first three years (AAS 14 carries both) -- whose text layer lost the page column on most index pages (spec §10.1),',
    'their chronological-index pages extracted by `tools/fetch-acta.sh` in pypdf\'s layout mode from the PDFs kept in the local',
    'store (`tools/fixtures/acta/README.md` records page ranges, modes and retrieval), and the pages the OCR lost read back from',
    'the volume bodies into the sidecars beside the fixtures (`tools/recover-acta-pages.ts`, spec §10.3; §1b). Each is parsed',
  ],
  covers: (s) => s.year >= 1909 && s.year <= 1925,
  reading1: (parsedAll, sidecars) => {
    const era = [...parsedAll].filter(([k]) => ERAS['1909-1925']!.covers(actaSource(k)!));
    if (era.length < 17) return [`*(The reading is not rendered: ${17 - era.length} fixture(s) of 1909–1925 are missing from tools/fixtures/acta/.)*`];
    const sum = (f: (r: ActaParseResult) => number) => era.reduce((n, [, x]) => n + f(x), 0);
    const opened = sum((x) => x.stats.withoutPage);
    // The recovery's own counts, from the sidecars (§1b): `stats.recovered` also counts the curated readings.
    const scs = era.map(([k]) => sidecars.get(k)).filter((x): x is PagesSidecar => x !== undefined);
    const byRule = (rule: string) => scs.reduce((n, sc) => n + sc.rows.filter((r) => r.rule === rule).length, 0);
    const datedFuzzy = scs.reduce((n, sc) => n + sc.rows.filter((r) => r.rule === 'dated' && r.fuzzy).length, 0);
    const why = (reason: string, key = '') => scs.filter((sc) => key === '' || sc.source === key).reduce((n, sc) => n + sc.unrecovered.filter((u) => u.reason === reason).length, 0);
    const recovered = scs.reduce((n, sc) => n + sc.rows.length, 0);
    const readings = sum((x) => x.entries.filter((e) => e.pageSource === 'reading').length);
    const left = sum((x) => x.pageless.length);
    const lines = sum((x) => x.stats.pageLines + x.stats.withoutPage);
    const entries = sum((x) => x.stats.entries + x.stats.recovered);
    const nonEntry = sum((x) => x.stats.pageLines - x.stats.entries);
    const after = (k: string) => { const st = parsedAll.get(k)!.stats; return (st.entries + st.recovered) / (st.pageLines + st.withoutPage); };
    const r1909 = parsedAll.get('1909')!;
    const no1909 = era.filter(([k]) => k !== '1909');
    const after16 = no1909.reduce((n, [, x]) => n + x.stats.entries + x.stats.recovered, 0) / no1909.reduce((n, [, x]) => n + x.stats.pageLines + x.stats.withoutPage, 0);
    const best = era.map(([k]) => [k, after(k)] as const).sort((a, b) => b[1] - a[1]).slice(0, 3);
    return [
      `1. **The volume bodies give back ${recovered} of the ${opened} pages the index OCR lost (${(100 * recovered / opened).toFixed(1)} %), and no volume clears the floor.** Of the`,
      `   ${sum((x) => x.stats.dateLines)} entries the seventeen indexes open, ${opened} close without a page (spec §10.1); the recovery (§1b) reads ${recovered} back from`,
      `   the body, by the only hit inside the category's runs of the *Index generalis*`,
      `   (${byRule('unique')}), by the only hit within one OCR character (${byRule('fuzzy')}) or by the dating formula that settles a tie (${byRule('dated')}${datedFuzzy ? `, ${datedFuzzy} of them among hits within one OCR character` : ''}), and`,
      `   ${readings} more are read by hand (\`ACTA_PAGE_READINGS\`, §2.1). ${left} stay without one, and`,
      `   the rate after recovery -- entries with a page over every line that ended in a page or opened without one, ${entries} / ${lines} = ${pct(entries / lines)} over`,
      `   the era, ${pct(after16)} without AAS 1 -- is under 95 % in every source; the highest are ${best.map(([k, v]) => `${k} (${pct(v)})`).join(', ')}. Three`,
      `   things keep it there, each measured. (a) An index that describes an act without its incipit gives the recovery nothing to`,
      `   search for: ${why('no-incipit')} of the ${left} (§1b, *no incipit*) -- ${why('no-incipit', '1909')} in AAS 1 (1909), whose index prints incipits only in guillemets after a`,
      `   genre word (the sample report §1.2; ${r1909.stats.withoutPage} of its ${r1909.stats.dateLines} entries open without a page and ${r1909.stats.recovered} come back, *Promulgandi* at p. 5 and`,
      `   *Communium rerum* at p. 333), and the rest the consistories' items (*Sacri Pallii expostulatio*, *Tituli assignati*), the`,
      `   canonisation lists of 1925 and the letters whose index line the OCR broke before the incipit. (b) An incipit that opens no`,
      `   paragraph of the body, or opens several with no formula to tell them apart: ${why('none')} *none* and ${why('several')} *several*, ${why('none') + why('several')} letters and`,
      `   apostolic letters whose body the OCR damaged at the opening (*Sapienti Consilio* at AAS 1 p. 7 prints a drop capital the`,
      `   text layer reads \`S\` / \`apienti\`) or whose incipit -- *Quae catholico nomini*, *Ex hac*, *Dilectus filius* -- opens two or`,
      `   three acts of the volume; ${why('outside-runs')} open a page outside the category's runs, ${why('header-mismatch')} a page whose running header contradicts its`,
      `   number, and ${why('claimants')} (*claimants*) a page another entry of the same category and incipit was given -- the two letters *Communis vestra*`,
      `   the 1915 index dates 10 November, whose one formula of that date is p. 569's (the Ligurian bishops'; the Brazilian`,
      `   bishops' opens at p. 591, dated \`die ix decembris MCMXV\`, the index's \`Dec.\` and \`10\` set by the layout mode on lines below its`,
      `   incipit), so neither is given the page. (c) Lines that end in a page and are not acts: ${nonEntry} across the era, the consistory items of`,
      `   AAS 10 (1918, 21 of them), AAS 14 (1922, 13) and AAS 1 (1909, 25), which the parse rate has always counted (spec §4) and the`,
      `   rate after recovery inherits. The *Harvested, after* column, which leaves the consistories out, puts 1918 at 87.7 % where`,
      `   the overall rate is 69.2 %. The floor is not lowered: every source is listed with its reasons, and the entries left without`,
      `   a page are under §9, *Page not recovered*, with the sidecar's reason for each.`,
      `2. **What the recovery had to learn about these volumes.** AAS 1-12 (1909-1920) title the table of runs *Index generalis*`,
      `   *rerum*, not *actorum* (AAS 1 p. 833), and print, per category, one page per fascicle -- the page the section opens on, not`,
      `   the page of each act (AAS 4 (1912) 745: \`EPISTOLAE, 23, 51, 98, 138 …\`, where *Est sane* opens at 140) -- so a singleton run`,
      `   is read as the section up to the next section start of any category. AAS 2-7 (1910-1915) end the pope's part at`,
      `   \`SACRAE CONGREGATIONES.\` (AAS 2 (1910) 979) with no \`ACTA\` token; AAS 16 (1924) 507 opens \`I. - ACTA £'11 PP. XI\` and`,
      `   AAS 17 (1925) 671 splits the part end \`IL - ACTA\` / \`SACRARUM CONGREGATIONUM\` over two lines. Of 98 pages first refused for`,
      `   a running header that did not print the page number, 74 print no number at all (\`Acta Pii PP. X.\`) and 7 the number`,
      `   with one character wrong (\`34i\` for 344): both are accepted now, and the ${why('header-mismatch')} still refused (§1b, *header*) are fascicle`,
      `   covers with a damaged \`Num.\` (\`Num: 16\`, \`Nun. 13\`, \`Num. U\`) and numbers two edits off. The last section start of a category`,
      `   runs to the pope part's end (the page before the *Index generalis*; AAS 7 (1915): \`EPISTOLAE … 589\` to 596, where three`,
      `   December letters open at pp. 591-593), a heading whose page list the OCR spoils (AAS 16 (1924) 507: \`LITTERAE ENCYCLICAE, 5`,
      `   (12)\`) constrains nothing instead of excluding every page, and a roman year set right after the month with no \`anno\``,
      `   (\`die x novembris MCMXV\`, AAS 7 (1915) 569 -- the form Benedict XV's letters print) is read by the dating formula: the`,
      `   final review's regeneration moved 13 rows, three to *unique*, eight to *dated* and the two *Communis vestra* to *claimants*`,
      `   (the sidecars, 2026-09-21). Mapping the bare \`ALLOCUTIO\` the`,
      `   *Index generalis rerum* of AAS 6 and 8 prints made a bare \`Allocutio\` line inside AAS 12 (1920) 585-593's *Sacrum*`,
      `   *Consistorium* a heading of its own: eight consistory items are labelled *Allocutiones* there (five of them entries, §13,`,
      `   three without a page, §9), neither category harvested, no document moved -- an editorial point for the owner.`,
      `3. **The first sidecars accepted five pages that are not the acts', and the rule was tightened before the join ran.** A hit`,
      `   counted wherever the incipit's words opened a line or followed a full stop, which running text does too: *Parisiis*`,
      `   (27 September 1919) was given AAS 11 p. 109, where the word opens a wrapped line of *Dilectus filius* (the act opens at`,
      `   p. 457); *Promulgandi* (29 September 1908) AAS 1 p. 71, the *Ordo servandus* citing \`Constit. Promulgandi\` (the constitution`,
      `   opens at p. 5); *Solertiae* (12 September 1910) AAS 2 p. 562, a Secretariat of State letter that reads \`constanter.`,
      `   Sollertiae vestrae\`; the June 1921 *Consistorium publicum* the March consistory's page; and *Ex hac* (16 April 1924) AAS 16`,
      `   p. 270 by the dated rule, the formula it read on p. 269 being the previous act's, printed above the opening. Two of the five`,
      `   had been written into the data by the first run (*Promulgandi*, *Solertiae*). A paragraph head is now the salutation's dash`,
      `   or a line start under a heading, a numeral, a salutation or the memorial formula -- not under running text -- and the`,
      `   formula that settles a tie is read from the hit's own line on (\`recover.ts\`, with the pages quoted): the sidecars`,
      `   regenerated then (740 rows to 759, before the final review's 13 moves above) lost six -- three of the five (*Promulgandi* and`,
      `   *Ex hac* move to their true pages instead) and three consistories that open mid-sentence (*Consistorium secretum, cuius acta*)`,
      `   -- and gained 25 openings the false hits had made *several*. Every page accepted then was`,
      `   read against its context: 646 follow the salutation's dash, 113 open a line under a heading, a numeral or a salutation.`,
      `4. **What the OCR loses beyond the page: a year at the head of a run, which the dittos inherit.** AAS 9-I (1917) reads the`,
      `   \`1916\` over nine apostolic letters at pp. 57-69 as \`1910\` (the sample report §1), so the creator held all nine as dated before`,
      `   Benedict XV's election; AAS 3 (1911) reads the \`1911\` over the July letters as \`191Í\` (PDF p. 682), so ten letters of Pius X`,
      `   from July to November print no year at all. Nineteen rows of \`ACTA_INDEX_CORRECTIONS\` supply the year from each act's own`,
      `   dating formula, read in the store text at the page the recovery gave it: eight of the nine and nine of the ten are created`,
      `   (§8; *Romanorum Pontificum* of 25 February 1916 is held by the class guard beside \`mag:benedictus-xv/romanorum-pontificum-1916\`,`,
      `   which the shelf files as a brief), and four`,
      `   dittos took a day the index does not print or prints wrongly -- *Laetamur utrumque* (12 July under a ditto of 10),`,
      `   *Societatem Goerresianam* (22 July), *Vobis plane* (\`30\` under July; the act is dated \`xxx Sextilis\`, 30 August), *Basilica*`,
      `   *B. M. V.* (20 May 1916 under a ditto of 13). Two acts the tables cannot reach because their key is the page and the page`,
      `   is another act's: *Communes litterae* (AAS 2 (1910) 905, dated \`xxvi Octobris\` at p. 906 where the index dittoes 13 October`,
      `   under *Binas nuper*, which opens the same page) and *Ubi accepimus* (AAS 3 (1911) 565, September with no day, the page`,
      `   *Societatem Goerresianam* opens). Both are left as the index prints them -- the first pair held (\`page-shared\`), the second`,
      `   held for its year -- and are the era's evidence that a curation key below the page is the mechanism the tables lack.`,
      `5. **Twelve pages print two acts; one prints one act and the index's page for the other is the OCR's.** Seven pages two`,
      `   created letters cite, both through the recovery (AAS 4 (1912) 269, AAS 5 (1913) 424, AAS 9-I (1917) 53 and 424, AAS 14`,
      `   (1922) 499, AAS 15 (1923) 510) or one through the index, and six pages two *matched* shelf letters cite (AAS 2 (1910) 51, 53,`,
      `   191, 446, 509; AAS 15 (1923) 353), were each read in the store text and print two short letters under one running header:`,
      `   curated in \`ACTA_SHARED_PAGES\` with both headings and both index lines quoted, twenty-four acts created or cited at their`,
      `   page. AAS 5 (1913) 361 opens *Eximiae caritatis* alone; the French letter to Wilhelm II (*L'échéance jubilaire*, 5 June 1913)`,
      `   the index cites at \`361\` opens at 362 (§9, *page-shared*, the true page recorded here for Task 9's readings).`,
      `6. **Every pope heading maps, and nine headings are new to the table.** \`I. — ACTA PII PP. X.\` heads 1909-1914 (the OCR's`,
      `   \`IL\` and \`L\` for the numeral in 1914-1925), Benedict XV's part opens in AAS 6 (1914) beside Pius X's and Pius XI's in AAS 14`,
      `   (1922) beside Benedict XV's. The singular \`CONSTITUTIO APOSTOLICA\` (AAS 5 (1913) *In praecipuis*, AAS 16 (1924) *Dominici*`,
      `   *gregis cura*; AAS 14 (1922) with the numeral read \`T.\`), the O spellings \`EPISTOLAE ENCYCLICAE\` (AAS 11 (1919) *In hac tanta*)`,
      `   and \`EPISTOLA ENCYCLICA\` (AAS 16 (1924) *Maximam gravissimamque*), the two-line \`ADHORTATIO AD POPULORUM BELLIGERANTIUM`,
      `   MODERATORES\` (AAS 9-I (1917) *Dès le début*, on the exhortations shelf), \`LITTERAE AUTOGRAPHAE\` (AAS 14 (1922) 703, two Italian`,
      `   letters, the chirographs' row), \`PRECATIONUM FORMULAE\` (AAS 13 (1921) 571, two prayers, *Orationes*) and, from the *Index*`,
      `   *generalis rerum* alone, \`CONSTITUTIONES\`, \`ALLOCUTIO\`, \`MOTU PROPRJO\`, \`ACTA SACRORUM CONSISTORIORUM\` and \`MONITUM\` (§4). No`,
      `   heading is left unknown; the OCR's \`ANNO MUNSE DIE\` (AAS 14 (1922) 709) is the column header, read as such.`,
    ];
  },
  reading2: (c) => {
    // The page rule's holds of Benedict XV's letters, which the shelf gate held before #72.
    const bxvShared = c.heldEntries('page-shared').filter((e) => catId(e) === 'Epistulae' && POPE_ISSUERS[e.pope] === 'rp:benedictus-xv');
    // The fascicle signature an index page prints at its foot (`Acta, vol. X, n. 12. - 5-12-918.`), held by its own
    // curated row (PR #79, the owner's ruling of 2026-12-26), not among the misspelt incipits.
    const signatures = c.heldEntries('curated').filter((e) => /^Acta, vol/.test(e.incipit ?? ''));
    // The entries of the address categories the owner ruled no address (ruling C of the homilies and addresses spec, §5.7:
    // the three acts of the consistory of 16 December 1920), held by curated rows, not among the misspelt incipits either.
    const noAddress = c.heldEntries('curated').filter(isAddressEntry);
    const misspelt = (c.heldBy.get('curated') ?? 0) - signatures.length - noAddress.length;
    // The provisional ids the sentence below names by hand are the seven of the categories created before the homilies
    // and addresses spec; the addresses' are generated, and a change to the seven stops the report.
    const addressProvisional = c.createdAddresses.filter((x) => x.provisional);
    if (c.provisional - addressProvisional.length !== 7) {
      throw new Error(`1909-1925 reading: ${c.provisional - addressProvisional.length} provisional ids outside the address categories, where the sentence names seven`);
    }
    // The created entries at a page read by hand, which the sentence below names one by one: its
    // count is §8's \`page read\` rows, and a row the sentence does not name (or names in vain) stops the report.
    const pageRead = c.createdPageRead.map((e) => citeRef(e));
    const pageReadNamed = ['AAS 10 (1918) 305', 'AAS 7 (1915) 197', 'AAS 13 (1921) 463', 'AAS 13 (1921) 252', 'AAS 13 (1921) 290',
      'AAS 15 (1923) 141', 'AAS 15 (1923) 258', 'AAS 16 (1924) 424', 'AAS 17 (1925) 289', 'AAS 17 (1925) 569'];
    if (pageRead.length !== pageReadNamed.length || pageReadNamed.some((r) => !pageRead.includes(r))) {
      throw new Error(`1909-1925 reading: §8's page-read rows (${pageRead.join(', ')}) are not the ones the sentence names`);
    }
    return [
    `1. **${c.references} documents carry a reference into the seventeen volumes: ${c.matched} matched, every one from a quoted index line (§12) --`,
    `   ${c.byHow} -- and ${c.curated} curated (\`ACTA_CURATED_REFERENCES\`, below).** The shelves of Pius X and`,
    `   Benedict XV are thin -- vatican.va holds 306 records of Pius X and 63 of Benedict XV (§10) -- and`,
    `   Benedict XV's letters shelf is not harvested, which gates nothing since #72 (${c.createdIn('Epistulae', 'rp:benedictus-xv')} of his *Epistulae* created, §8, and ${c.heldIn('Epistulae', undefined, 'rp:benedictus-xv')} held, §9), so the era is a harvest more than`,
    `   a join. What matches cites its page: Pius X's *Communium rerum* (AAS 1 (1909) 333, recovered), *Iamdudum* (AAS 3 (1911) 217),`,
    `   *Lacrimabili statu* (AAS 4 (1912) 521, recovered) and *Singulari quadam* (AAS 4 (1912) 8); Benedict XV's *Humani generis*`,
    `   *redemptionem* (AAS 9-I (1917) 305), *Paterno iam diu* (AAS 11 (1919) 437, by incipit within the month), *Pacem, Dei munus*`,
    `   *pulcherrimum* (AAS 12 (1920) 209), *Spiritus Paraclitus* (AAS 12 (1920) 385), *Sacra propediem* (AAS 13 (1921) 33), *In*`,
    `   *praeclara summorum* (AAS 13 (1921) 209) and *Fausto appetente die* (AAS 13 (1921) 329), all recovered; Pius XI's *Rerum*`,
    `   *omnium perturbationem* (AAS 15 (1923) 49) and *Ecclesiam Dei* (AAS 15 (1923) 573), recovered, *Maximam gravissimamque* (AAS 16`,
    `   (1924) 5) and *Quas primas* (AAS 17 (1925) 593). Seven more are read by hand (\`ACTA_PAGE_READINGS\`, Task 9, every row`,
    `   quoting the page the act opens on and its dating formula, with an \`ACTA_INDEX_CORRECTIONS\` row keyed by that page where the`,
    `   index misdates the act or prints the month alone): Pius X's *Sapienti Consilio* (AAS 1 (1909) 7, dated 29 June 1908 where the`,
    `   index prints \`Ian. 29\`), Benedict XV's *Ad beatissimi Apostolorum Principis* (AAS 6 (1914) 565), *Quod iam diu* (AAS 10 (1918)`,
    `   473, the entry the index describes without an incipit), *Principi Apostolorum Petro* (AAS 12 (1920) 457) and *Annus iam*`,
    `   *plenus* (AAS 12 (1920) 553), Pius XI's *Post datam* (AAS 15 (1923) 193, the OCR's \`i apr.\` read as its incipit and August as`,
    `   its month) and *Latinarum litterarum* (AAS 16 (1924) 417). One reference no index entry can give is curated`,
    `   (\`ACTA_CURATED_REFERENCES\`): *Providentissima Mater Ecclesia* (27 May 1917) opens AAS 9 (1917) part II at p. 5, the volume of the`,
    `   Code, which has no chronological index; *Sacrae disciplinae leges* (AAS 75 (1983) part II, pp. VII-XIV, Roman-numbered)`,
    `   stays without one, \`acta.page\` being an integer. The second curated reference displaces a match (controller ruling 15,`,
    `   \`supersedes\`; §5): *Ubi arcano Dei consilio* (23 December 1922) had matched the 1923 index's *Fin dal primo momento* at AAS 15`,
    `   (1923) 5, the Italian printing of the January fascicle, because the 1922 index's line for the Latin (AAS 14 (1922) 673, \`Ubi`,
    `   arcano Dei consilio. - Ad venerabiles fratres\`) prints no date and opens no entry (§3) -- a reading is keyed to an entry the`,
    `   parser opens without a page, so none could name it, and a hold stops a creation, not a match. The row cites the Latin, which`,
    `   opens AAS 14 (1922) 673 under \`LITTERAE ENCYCLICAE … DE PACE CHRISTI IN REGNO CHRISTI QUAERENDA\`, dated at p. 700 \`die xxiii`,
    `   Decembris MDCCCCXXII\` (the store text, read 2026-09-21), and quotes the Italian page it displaces (\`LETTERA-ENCICLICA … Fin dal`,
    `   primo momento\`); the 1923 entry is neither a claim nor a record, as the vernaculars of 1929, 1933 and 1937 are held.`,
    `2. **${c.created} documents created** (§8) -- ${c.byIssuer} -- and ${c.held} entries held (§9), ${c.guard} of them by the`,
    `   duplicate guard and ${c.otherRulesText}. The creations are the era: ${c.byGenre.get('Epistulae') ?? 0} letters (${c.createdIn('Epistulae', 'rp:pius-x')} of Pius X, ${c.createdIn('Epistulae', 'rp:benedictus-xv')} of Benedict XV,`,
    `   ${c.createdIn('Epistulae', 'rp:pius-xi')} of Pius XI: no shelf gates them), ${c.byGenre.get('Litterae Apostolicae') ?? 0} apostolic letters, ${c.byGenre.get('Constitutiones Apostolicae') ?? 0} constitutions, ${c.byGenre.get('Litterae Apostolicae Motu proprio datae') ?? 0} motu proprio, ${c.byGenre.get('Epistulae Apostolicae') ? `${nOf(c.byGenre.get('Epistulae Apostolicae')!, '*Epistula Apostolica*', '*Epistulae Apostolicae*')}, ` : ''}${c.byGenre.get('Litterae Apostolicae sub plumbo datae') ?? 0} *sub plumbo* letters and`,
    `   ${c.byGenre.get('Litterae Decretales') ?? 0} decretal letters${c.createdAddresses.length ? ` and, since the homilies and addresses spec (the owner's rulings of 2026-12-26), ${addressText(c.createdAddresses)}` : ''} -- ${pageRead.length} of them at a page read by hand (Task 9, §8 \`page read\`): *Tribus abhinc annis* (AAS 10 (1918)`,
    `   305, 1 July 1918 by its formula), the constitutions *Coenobium Sublacense* (AAS 7 (1915) 197) and *Archidioecesis*`,
    `   *Olindensis-Recifensis* (AAS 13 (1921) 463, 2 August 1918), *Praedecessorum nostrorum* (AAS 13 (1921) 252), *Eximia Benedictini*`,
    `   *Ordinis* (AAS 13 (1921) 290), the two *Apostolica Sedes* (AAS 15 (1923) 141 and 258; the first dated 16 July 1922 by its`,
    `   formula under the index's ditto of 1923, with *Romani Pontifices* for the same town at p. 137, 15 July 1922, which the`,
    `   correction frees from the same-incipit guard), *Ad munus pastorale* (AAS 16 (1924) 424), *Inter praecipuas* (AAS 17 (1925) 289) and *Vertit in animarum* (AAS 17`,
    `   (1925) 569); *Poiché ogni ragione* and *Bibliorum scientiam* (AAS 16 (1924) 177 and 180) come back by the recovery's own`,
    `   rule once the parser reads the 1924 index's \`IV.?- MOTU PROPRIO\` heading (the OCR's \`?\`, the one such heading of the`,
    `   fixtures). ${c.toponymIncipit === 1 ? 'One entry prints' : `${c.toponymIncipit} entries print`} toponym and incipit both; the provisional ids are ${c.provisional}: two of 1909, where the`,
    `   index describes the act and prints no incipit in guillemets, one of 1920 whose toponym the OCR broke (\`J Guineae Gallicae\`),`,
    `   two of 1916 whose opening words the parser does not read as an incipit for the abbreviation in them (*Rector Ecclesiae*`,
    `   *B. M. V.*, *Basilica B. M. V.*), and the two constitutions read by hand whose opening words the parser reads as a toponym`,
    `   (*Coenobium Sublacense*, *Archidioecesis Olindensis-Recifensis*)${addressProvisional.length ? `, and ${nOf(addressProvisional.length, 'address', 'addresses')} the index enters by ${addressProvisional.length === 1 ? 'its' : 'their'} occasion (${addressProvisional.map((x) => `*${x.title}*, ${citeRef(x.entry)}`).join('; ')}), an address taking the provisional id unless \`ACTA_ADDRESS_INCIPITS\` names an incipit` : ''}. ${c.held - c.guard - c.otherRules} are held by the rules that precede the guard:`,
    `   ${c.heldBy.get('unresolvable-date') ?? 0} dated to the month, ${c.heldBy.get('ambiguous') ?? 0} ambiguous and ${c.heldBy.get('claimed-twice') ?? 0} claimed twice (§5: *Delectarunt* and *Studium quo tenemur* of 3 May 1910`,
    `   against two shelf letters of the day under other incipits; three letters of 14 May 1923 against \`perlibenti-sane-1923\`,`,
    `   whose incipit the index prints as *Perlibenti* alone)${(c.heldBy.get('not-created-category') ?? 0) > 0 ? ` and ${c.heldBy.get('not-created-category')} in categories not created from the *Acta* (${c.notCreatedText})` : ''}; the OCR rule`,
    `   holds ${c.heldBy.get('ocr-damaged') ?? 0} whose incipit it damaged (${c.heldEntries('ocr-damaged').map((e) => `\`${e.incipit ?? e.description.split('. - ')[0]}\``).join(', ')}), each for a curated reading,`,
    `   and ${misspelt} curated rows (\`ACTA_HOLDS\`) hold the entries whose incipit the OCR misspells into a well-formed word the body`,
    `   contradicts -- the fuzzy rule found their pages, and the body line the sidecar quotes is the evidence: *Una cum ofíiciosis*`,
    `   (AAS 5 (1913) 30: *officiosis*), *Incumbentes Nobis* (AAS 13 (1921) 186: *Incumbentis*), *Placet oculog* (AAS 13 (1921) 194:`,
    `   *oculos*), *Eapallensi in civitate* (AAS 17 (1925) 301: *Rapallensi*), *Pretioso purpúrala* (AAS 17 (1925) 302: *purpurata*) --`,
    `   as *Begnum Dei* (1959) is held${signatures.length ? `; ${signatures.length === 1 ? 'one more holds' : `${signatures.length} more hold`} the fascicle signature at the foot of an index page, read as an Epistula (${signatures.map((e) => `${citeRef(e)}, \`${e.raw.trim().replace(/\s{2,}.*$/, '')}\``).join('; ')}: the owner's ruling of 2026-12-26)` : ''}${noAddress.length ? `; ${noAddress.length === 1 ? 'one more holds an entry' : `${noAddress.length} more hold entries`} of the address categories that ${noAddress.length === 1 ? 'is' : 'are'} no address (${noAddress.map((e) => `${citeRef(e)}, *${e.incipit ?? e.toponym ?? e.description}*`).join('; ')}: the owner's ruling C of the homilies and addresses spec)` : ''}. The page rule holds ${c.pageShared} (§9, *page-shared*), ${bxvShared.length} of them Benedict XV's *Epistulae*,`,
    `   created since #72, on ${new Set(bxvShared.map((e) => citeRef(e))).size} pages another entry also cites, none read yet. Two AAS-only ids move: \`mag:pius-xi/supremi-apostolatus-1925\` (AAS 18 (1926)`,
    `   86, 14 July 1925) becomes \`supremi-apostolatus-1925-07-14\` beside AAS 17 (1925)'s *Supremi apostolatus* of 12 May 1925, and`,
    `   \`mag:benedictus-xv/constat-apprime-1921\` (AAS 13 (1921) 298, 16 April 1921) becomes \`constat-apprime-1921-04-16\` beside the two`,
    `   *Constat apprime* of 25 January and 20 October 1921 (pp. 191 and 493) the final review's formula reading settles, the`,
    `   collision pass giving each the full-date form; no shelf id is re-minted (§8).`,
    `3. **Dated years before the volume** (§7): ${c.epistulae ? '' : ''}the nineteen are AAS 9-I's -- the letters of 1915 the 1917`,
    `   volume prints late, and the nine of 1916 the OCR dated 1910 (§1.4) -- with *Sollicitis Nobis* (December 1910 in AAS 4) and`,
    `   the two constitutions of 1917 and 1918 (*Quod catholicae religionis*, *A multis*) AAS 13 (1921) prints at pp. 457 and 461, both`,
    `   created under their own dates.`,
    `4. **The acts of weight the recovery left without a page, and what Task 9's readings did with them** (§9, *Page not*`,
    `   *recovered*): every encyclical and constitution the block listed was read in the store text at a definite page and has a row`,
    `   -- Benedict XV's *Ad beatissimi Apostolorum Principis* (the recovery's *several*: p. 585 heads the encyclical's *versiones*`,
    `   *authenticae*), *Principi Apostolorum Petro* (*none*: the index's \`Apostolomtm\`), *Annus iam plenus* and the December 1918`,
    `   letter (*Quod iam diu*), the constitutions of 1915, 1918 and 1921-1925 and *Sapienti Consilio* (the drop capital) -- and the`,
    `   shelf records they cite are no longer in §11. Of the motu proprio, *Tribus abhinc annis* (1918) and the two shelf records`,
    `   awaiting a reference (*Post datam*, *Latinarum litterarum*) were read; the 1909 motu proprio the index describes without an`,
    `   incipit, *Vix dum* (1914) and *Quandoquidem* (1915) were not, none being a shelf record awaiting its reference, and the seven`,
    `   *sub plumbo* letters stay as the recovery left them. One reading opens a page the index also gives another act: *Inter*`,
    `   *praecipuas* (6 January 1925) opens AAS 17 (1925) 289, and the 1925 index's OCR sets that \`289\` on the line of *Ex Apostolico*`,
    `   *officio* (27 March 1925), which opens at p. 516 (\`VALENTINA IN BRASILIA / ERECTIONIS DIOECESIS\`, dated at p. 518). When`,
    `   this phase landed (PR #41) invariant 25 held both; \`ACTA_PAGE_CORRECTIONS\` (2026-09-21) gives the second its page, and both`,
    `   are created (§5, *Pages the index prints wrongly, corrected*). The two holds the page-keyed tables`,
    `   cannot reach (§1.4) were read again and stay: *Communes litterae* is dated \`die xxvi Octobris MDMX\` at AAS 2 (1910) 906 and`,
    `   *Ubi accepimus* \`die xxvi mensis Septembris MCMXI\` at AAS 3 (1911) 566, but a correction is keyed by the page and gated by the`,
    `   printed date, and each page's key is another act's (\`1910:905\` would re-date *Binas nuper* too; \`1911:565\` is *Societatem*`,
    `   *Goerresianam*'s row).`,
    `5. **Documents of the era's popes dated in the volume years without a reference** (§11): ${c.withoutEntry}, of which the`,
    `   formal genres are mostly the acts the index dates to the month (matched only by incipit, which the shelf's headings do not`,
    `   always print), the December acts (the next volume's), and Pius X's motu proprio of 1910 -- *Sacrorum antistitum*, *Cum*`,
    `   *per apostolicas*, *Illibatae custodiendae* -- whose months the 1910 index enters only month-only entries under; *Editae*`,
    `   *saepe* (26 May 1910) is in the 1910 index with no date on its line (\`Editae saepe. - Litt. Encycl, expleto anno`,
    `   tercentesimo\`, a line outside any entry, §3), as *Ubi arcano Dei consilio* is in 1922's.`,
    ];
  },
  mappingsProse: [
    'Decisions taken here with the evidence beside each row of `categories.ts` (the earlier decisions stand): the singular',
    '`CONSTITUTIO APOSTOLICA` (AAS 5, 1913; AAS 14, 1922, its numeral read `T.`; AAS 16, 1924) to the constitutions row, as the',
    'volumes head a year with one; `EPISTOLAE ENCYCLICAE` (AAS 11, 1919) and `EPISTOLA ENCYCLICA` (AAS 16, 1924) to the encyclicals',
    'row, the O spelling of the U forms 1933-1954 print; the two-line `ADHORTATIO AD POPULORUM BELLIGERANTIUM MODERATORES` (AAS 9-I,',
    '1917, the OCR\'s `BELLIOERANTIUM`) to the exhortations row, since vatican.va files *Dès le début* on the apost_exhortations shelf;',
    '`LITTERAE AUTOGRAPHAE` (AAS 14, 1922, p. 703: two Italian letters) to *Chirographa*; `PRECATIONUM FORMULAE` (AAS 13, 1921, p. 571:',
    'two prayers) to *Orationes*, not harvested; and, from the *Index generalis rerum* of 1909-1920, which the recovery reads for the',
    'page runs, `CONSTITUTIONES` (AAS 1-3), `ALLOCUTIO` (AAS 6, 8), `MOTU PROPRJO` (AAS 8, the OCR\'s `J`), `ACTA SACRORUM',
    'CONSISTORIORUM` (AAS 11) and `MONITUM` (AAS 4, p. 695: the *Avvertenza* on the Italian newspapers not conforming to the letter',
    'of 1 July 1911 to the Lombard bishops, no class of the registry\'s) to their rows. No heading is left `unknown`; `ANNO MUNSE DIE` (AAS 14, 1922, p. 709) is the column header, read',
    'as `index.ts` reads `DXE` and `D1E`.',
  ],
  radioProse: (c) => [
    `The era prints ${c.radio} radio message${c.radio === 1 ? '' : 's'}: Vatican Radio was inaugurated on 12 February 1931 (*Qui arcano Dei*, AAS 23 (1931) 65, the`,
    `sample's), and the volumes of 1909–1925 precede it by six years and more. The count #27 asks for (\`medium: radio\`) is zero`,
    'here, and [#38](https://github.com/CatholicOS/cmddr/issues/38) carries the later eras\' count.',
  ],
  partsSkippedNote: 'dicasteries, tribunals, offices, the consistories of 1917, *Diarium*',
  generatedOn: '2026-09-21',
};
/**
 * What the join and the creator make of an AAS entry, by volume and page: for the readings that
 * name acts, so a sentence that says how an act fared is generated, not typed (read at call time,
 * after the join and the creator below have run).
 */
function aasOutcome(volume: number, page: number): string {
  const at = (e: ActaEntry) => e.series === 'AAS' && e.volume === volume && e.page === page;
  if (resultAll.matches.some((m) => at(m.entry))) return 'matched';
  if (creationAll.created.some((c) => at(c.entry))) return 'created';
  const h = creationAll.held.find((x) => at(x.entry));
  return h === undefined ? 'none' : `held ${h.reason}`;
}
ERAS['2003-2009'] = {
  title: '# The AAS index PDFs of 2003–2009 (AAS 95–101): the phase-2b′ report',
  intro: [
    'the report of phase 2b′ of [#25](https://github.com/CatholicOS/cmddr/issues/25) as the',
    '[acta volumes spec](../specs/2026-09-13-acta-volumes-design.md) §6 and §11 define it: the seven annual *Index generalis*',
    'PDFs of 2003–2009, which §1 had recorded as none online -- the index page links them under paths the server does not',
    'resolve, and the hyphenated form serves all seven (spec §11.1) -- extracted by `tools/fetch-acta.sh` in pypdf\'s layout mode',
    'with the spaces collapsed, since the default mode drops the spaces between words in 2003–2006 (`tools/fixtures/acta/README.md`',
    'records modes and retrieval). Each is parsed',
  ],
  covers: (s) => s.kind === 'index' && s.year >= 2003 && s.year <= 2009,
  reading1: (parsedAll) => {
    const era = [...parsedAll].filter(([k]) => ERAS['2003-2009']!.covers(actaSource(k)!));
    if (era.length < 7) return [`*(The reading is not rendered: ${7 - era.length} fixture(s) of 2003–2009 are missing from tools/fixtures/acta/.)*`];
    // The thirteen acts `fullLine: 40` brought back (finding 4), as the prose names them; the
    // generator throws if one of the twelve the prose places by name has moved, and places the
    // Coimbra letter (AAS 97 (2005) 313), which the shelf gate held until #72, by its outcome.
    const named: [number, number, string][] = [
      [97, 137, 'matched'], [97, 286, 'matched'], [97, 387, 'matched'], [98, 308, 'matched'], [100, 808, 'matched'],
      [98, 786, 'created'], [99, 321, 'created'], [100, 619, 'created'],
      [95, 381, 'held ambiguous'], [96, 524, 'held ambiguous'], [97, 23, 'held ambiguous'], [98, 660, 'held ocr-damaged'],
    ];
    for (const [v, pg, expected] of named) {
      if (aasOutcome(v, pg) !== expected) throw new Error(`finding 4 names AAS ${v} ${pg} as ${expected}, and the join and the creator now make it ${aasOutcome(v, pg)}: rewrite the finding`);
    }
    const coimbra = aasOutcome(97, 313);
    const outcomes = [...named.map(([, , o]) => o), coimbra];
    const fullLine = {
      matched: outcomes.filter((o) => o === 'matched').length, created: outcomes.filter((o) => o === 'created').length,
      held: outcomes.filter((o) => o.startsWith('held') || o === 'none').length,
    };
    const underAll = era.filter(([, x]) => (parseRate(x.stats) ?? 1) < 0.95).map(([k, x]) => `${k} (${pct(parseRate(x.stats))})`);
    const underHarvested = era.filter(([, x]) => (harvestedParseRate(x.stats) ?? 1) < 0.95).map(([k, x]) => `${k} (${pct(harvestedParseRate(x.stats))})`);
    const rates = era.map(([, x]) => parseRate(x.stats) ?? 1);
    const defects = era.flatMap(([, x]) => x.defects);
    const inHarvested = defects.filter((d) => (categoryForHeading(d.category)?.harvested ?? 'no') !== 'no');
    const byCat = new Map<string, number>();
    for (const d of defects) { const id = categoryForHeading(d.category)?.id ?? d.category; byCat.set(id, (byCat.get(id) ?? 0) + 1); }
    const journeys = byCat.get('Itinera Apostolica') ?? 0;
    const harvestedLines = era.reduce((n, [, x]) => n + x.stats.harvestedPageLines, 0);
    const openedWithoutPage = era.reduce((n, [, x]) => n + x.stats.withoutPage, 0);
    const twoPopes = era.filter(([, x]) => x.popeHeadings.length === 2).map(([k]) => k);
    const pdfPages = era.map(([k]) => Number((README_PAGES[k] ?? '').match(/(\d+)\s*\(whole\)/)?.[1] ?? NaN)).filter((n) => !Number.isNaN(n));
    return [
      `1. **The seven index PDFs exist, and the parser reads them as it reads 2010–2014.** The spec's §1 had recorded 2003–2009 as`,
      `   *none online* and phase 2b′ as a heading parser over the monthly fascicles. The premise was wrong, and the era's first finding`,
      `   is that nothing had to be built: vatican.va's AAS page links an *Index generalis* for each of the seven years, and only the`,
      `   links are broken -- a space-encoded path for 2004–2007, a folder name folded into the file name for 2003, all answered 404 --`,
      `   while the hyphenated form the 2008 and 2009 links already use serves all seven (spec §11.1). Each carries the *Index*`,
      `   *documentorum chronologico ordine digestus* in the shape of 2010–2014, in ${Math.min(...pdfPages)} to ${Math.max(...pdfPages)} PDF pages (§1). The seven parse at`,
      `   ${era.map(([k, x]) => `${pct(harvestedParseRate(x.stats))} (${k})`).join(', ')} over the harvested categories (§4)${underHarvested.length ? `, under the 95 % floor in ${underHarvested.join(', ')}` : ', every one above the 95 % floor'},`,
      `   and at ${pct(Math.min(...rates))}–${pct(Math.max(...rates))} over all pope-part page lines${underAll.length ? `, under the floor in ${underAll.join(', ')}` : ', above it everywhere'}. The ${defects.length} lines the parser does not read`,
      `   into an entry (§3) fall, every one of them, in a category the registry does not harvest. ${journeys} are the *Itinera apostolica*,`,
      `   which the seven print in three shapes, read in the fixtures. 2003–2005 give a journey one dated line ending in a page`,
      `   (\`2003 Iun. 5-9 in Croatiam .................. 492\`), so those lines stand in the rate's denominator, whether the parser opens an`,
      `   entry on them (§13 counts one in 2003) or reports them (§3). 2007 and 2008 give it an undated opener and a cross-reference,`,
      `   neither carrying a page (\`die 17 Iunii Assisium in Italia.\` over \`V.Assisium.\` in 2007;`,
      `   \`V. Vasintonia; Neoeboracum.\` in 2008). 2006 and 2009 give it a sub-list under a pageless opener, and the sub-lists differ:`,
      `   2006's items end in a page as an entry does (\`2006 a die 25 ad diem 28mensis Maii per Poloniam\`, then`,
      `   \`» » 26 Ad Santuarium loci Jasna Go´ ra in Cze˛stochowa .... 469\` and the sixteen others §13 counts), while 2009's carry their`,
      `   pages inline, comma-separated and closed by a stop (\`A die 17 ad diem 22 mensis Martii per Camaruniam et Angoliam:\`, then`,
      `   \`Die 21 Alloc. ad iuvenes Angolienses in Stadio v. « Dos Coqueiros », 321.\`), so that one line of that section's 57 non-blank`,
      `   lines ends in a bare digit. That is why 2009 shows ${era.find(([k]) => k === '2009')![1].defects.length} defects at ${pct(parseRate(era.find(([k]) => k === '2009')![1].stats))}: its journey lines are read and`,
      `   reported, and they are rightly outside the rate's denominator, not lost from it. The rest of the ${defects.length} are`,
      `   ${[...byCat].filter(([id]) => id !== 'Itinera Apostolica').map(([id, n]) => `${n} ${id}`).join(', ')}. ${inHarvested.length === 0 ? 'Not one defect of the era falls in a harvested category' : `${inHarvested.length} of them fall in a harvested category`}.`,
      `2. **What the layout mode glues is read at the date position, and 2006 needed a title line it does not print.** The fixtures are`,
      `   the layout mode's text because the default mode drops the spaces between words in 2003–2006 (\`honoresdecernuntur\`,`,
      `   \`I—ACTAIOANNISPAULIPP.II\`); what the layout mode gives back in spaces it takes in glue -- the third ditto set against the`,
      `   opening guillemet (\`» » »« Cum vis ut ». – Beato Humili …\`), the year's and month's dittos against the day`,
      `   (\`»»14 De universo dominico\`), the day against the text (\`» » 12Ad Congressum\`, \`2005 Dec. 25Deus Caritas est\`) -- and the date-line reading`,
      `   admits each of these in the index PDFs alone (spec §11.2). Measured on the collapsed fixtures before that reading, over all`,
      `   lines: 90.5 % (2003), 84.8 % (2004), 86.8 % (2005), 91.3 % (2007), 90.4 % (2008 and 2009), and 2006 did not parse at all, its`,
      `   text layer printing \`INDEX DOCUMENTORUM / CHRONOLOGICO ORDINE DIGESTUS\` nowhere -- the parser now starts that year at the page`,
      `   before its first running header. The seven are the rates of §1 above; no source outside them moved, the reading being the index`,
      `   PDFs' alone and every pinned count of 2010–2024 unchanged.`,
      `3. **Two indexes carry two popes, and four headings were decided here.** ${twoPopes.join(' and ')} print the acts of John Paul II and`,
      `   Benedict XVI, and they print them differently (§4): 2005 gives each pope a numbered part of its own (\`I — ACTA IOANNIS PAULI`,
      `   PP. II\`, \`II — ACTA BENEDICTI PP. XVI\`), 2006 prints the two headings bare under the single part \`I — ACTA SUMMI PONTIFICIS\`,`,
      `   the late pope's acts after the reigning pope's, and the parser reads both bare headings as pope headings. No pope heading and no`,
      `   category heading is left unmapped in any of the seven (§1, §4). The four decisions are the hyphenated`,
      `   \`ADHORTATIO APOSTOLICA POST-SYNODALIS\` of 2003, the singular \`EPISTULA APOSTOLICA MOTU PROPRIO DATA\` of 2009, 2007's own`,
      `   misprint \`COSTITUTIONES APOSTOLICAE\` -- each mapped with the heading quoted -- and \`SYNODUS EPISCOPORUM\`, which these indexes`,
      `   number as a category of the pope's part (2005, 2008) where AAS 69 (1977) heads a part of that name with it: the numeral tells`,
      `   them apart (§4's row, \`index.ts\`), and the category is not harvested (§13).`,
      `4. **\`fullLine: 40\` is the era's second finding: without it thirteen acts of harvested categories were dropped in silence.** These`,
      `   seven are set in the narrow column of 2010–2011, not the wide one of 2012–2024, and a page that follows a single space at the`,
      `   end of a *short* continuation line was never read: the entry was reported without a page and dropped, and its line counted in`,
      `   neither term of the parse rate, so the rate could not see the loss (\`» Dec. 2 « Humiliter in Christo ». – Venerabili Dei Servae`,
      `   Lindalvae / Justo de Oliveira caelitum Beatorum tribuitur dignitas 619\`, 2008). With the option, measured entry by entry over`,
      `   the seven fixtures (\`join.ts\`, the phase-2b′ block), 20 of the 21 pageless entries come back, 13 of them in categories the`,
      `   registry harvests, and not one entry of any year changes or is lost; the harvested denominator of §1 rose from 484 lines to`,
      `   ${harvestedLines}, which is the honest reading of the 100 % -- the floor did not rise, its denominator did. §1 now opens ${openedWithoutPage} entry without a`,
      `   page over the whole era (2006's fused journey line) and §3 no longer carries the shape at all. **Being read is not being`,
      `   recorded**, and the thirteen divide ${fullLine.matched} / ${fullLine.created} / ${fullLine.held}. Five match a shelf record (§12): *Quocumque in opere* (AAS 97 (2005) 137),`,
      `   *Sicut Pastor bonus* (286) and *Testimonium vita propria* (387), the constitution *In Kyrgyzstania* (AAS 98 (2006) 308, whose`,
      `   shelf record had no reference at all before this phase), and the 2008 food-day message (AAS 100 (2008) 808). ${fullLine.created === 4 ? 'Four' : 'Three'} are created`,
      `   (§8): *Deus laudandus* (AAS 98 (2006) 786), *Pascite, qui est in vobis* (99 (2007) 321)${coimbra === 'created' ? ', *Humiliter in Christo*' : ' and *Humiliter in Christo*'}`,
      ...(coimbra === 'created' ? [
        `   (100 (2008) 619) and the letter to the bishop of Coimbra of 14 February 2005 on Sister Lúcia's funeral (97 (2005) 313), which`,
        `   the shelf gate held until #72, neither pope's letters shelf being harvested. **Four reach no record at all**, and they are the`,
      ] : [
        `   (100 (2008) 619). One is ${coimbra === 'none' ? 'reached by no rule' : `\`${coimbra.replace(/^held /, '')}\` (§9)`}: the letter to the bishop of Coimbra of 14 February 2005 on Sister`,
        `   Lúcia's funeral (97 (2005) 313), neither pope's letters shelf being harvested. **Four reach no record at all**, and they are the`,
      ]),
      `   reading for the owner. What the sources show: *Maturescens Catholica* (95 (2003) 381), *Qui autem pespexerit* (96 (2004) 524)`,
      `   and *Da, mihi, Iesu* (97 (2005) 23) are each held \`ambiguous\` (§5) against two, five and four shelf records of their class and`,
      `   date, and *Iesus “cum dilexisset”* (98 (2006) 660) \`ocr-damaged\` (§9), its extracted incipit carrying the curly quotes the`,
      `   layout mode makes of the index's inner quotation. No record in \`data/documents/\` carries any of those four pages or any of`,
      `   those four incipits -- checked both ways. What I judge, separately: each of the four looks releasable by a curated row and by`,
      `   nothing else -- the *Maturescens Catholica* entry's own description names the see (\`nominata « Idukkensis »\`) that its two`,
      `   candidates are filed under, the 2004 text layer drops the \`r\` of the shelf's *Qui autem perspexerit*, the index's`,
      `   *Da, mihi, Iesu* is the shelf's *Da mihi Iesus* with two commas and another last word, and the fourth needs a reading of its`,
      `   incipit. Those are four editorial calls; none was made here, and no curated row was written. What the option bought them is`,
      `   that they are now read, counted and held with a named reason instead of vanishing unlogged.`,
    ];
  },
  reading2: (c) => {
    const rk = (k: NoEntryKind): number => c.formalReadings.get(k) ?? 0;
    const [b16, jp2] = ['rp:benedictus-xvi', 'rp:ioannes-paulus-ii'];
    const years = (ys: number[]) => ys.map((y) => c.createdFrom(String(y)));
    const [early, later] = [years([2003, 2004, 2005]), years([2006, 2007, 2008, 2009])];
    const list = (ns: number[]) => `${ns.slice(0, -1).join(', ')} and ${ns[ns.length - 1]}`;
    const beatification = c.byGenre.get('Litterae Apostolicae') ?? 0;
    // The guard's same-incipit holds in the categories the shelf gate held for these popes until #72.
    const shelved = ['Litterae Apostolicae', 'Constitutiones Apostolicae', 'Litterae Apostolicae Motu proprio datae', 'Litterae Encyclicae', 'Adhortationes Apostolicae'];
    const ungated = c.heldEntries('same-incipit-elsewhere').filter((e) => !shelved.includes(catId(e)));
    return [
    `1. **${c.references} references written, every one from a quoted index line (§12):** ${c.byHow}; no curated reference, no page correction and no`,
    `   shared page was needed in the era (§5), and \`ACTA_REPRINTS\` fired for none of the seven, as spec §11.3 expected. With the`,
    `   ${c.created} created records they give **${c.references + c.created} documents citing AAS 95–101**, where the registry had none: the volumes of 2003–2009`,
    `   were the one gap left in the AAS join. Per pope the count is ${c.matchedOf(b16) + c.createdOf(b16)} Benedict XVI and ${c.matchedOf(jp2) + c.createdOf(jp2)} John Paul II (${c.matchedOf(b16)} and ${c.matchedOf(jp2)} matched, ${c.createdOf(b16)} and`,
    `   ${c.createdOf(jp2)} created), and per class the matches are 74 constitutions, 61 apostolic letters, 31 messages, 9 *urbi et orbi* messages,`,
    `   5 motu proprio, 4 encyclicals and 3 exhortations. **Every encyclical of the era cites its page** -- *Ecclesia de Eucharistia*`,
    `   (AAS 95 (2003) 433), *Deus caritas est* (98 (2006) 217), *Spe salvi* (99 (2007) 985), *Caritas in veritate* (101 (2009) 641) --`,
    `   as do the three exhortations (*Ecclesia in Europa*, 95 (2003) 649; *Pastores gregis*, 96 (2004) 825, by the one curated row`,
    `   of finding 6; *Sacramentum caritatis*, 99 (2007) 105).`,
    `2. **The era turns from a join into a harvest at the change of pontificate.** John Paul II's shelf is the registry's densest`,
    `   (2 105 records, §10) and Benedict XVI's is thin (301), and the join's shape follows: 2003, 2004 and 2005 match 36, 33 and 34`,
    `   entries and create ${list(early)}, while 2006 to 2009 match 18, 23, 23 and 20 and create ${list(later)} (§2).`,
    later[1]! < later[0]!
      ? `   The rise is not monotonic -- 2007 falls back to ${later[1]}, its index the era's shortest at 63 harvested page lines -- but the direction is the one phase`
      : `   The direction is the one phase`,
    `   2b-ii-c found on the far side of the same pontificate. ${c.createdAddresses.length ? 'The entries of the address categories aside (finding 3), what' : 'What'} is created is ${2 * beatification > c.created - c.createdAddresses.length ? 'mostly' : 'in its largest part'} one genre: ${beatification} apostolic letters of the`,
    `   \`Litterae Apostolicae\` beatification series, against ${c.byGenre.get('Constitutiones Apostolicae') ?? 0} constitutions, ${c.byGenre.get('Litterae Decretales') ?? 0} decretal letters, ${c.byGenre.get('Litterae Apostolicae Motu proprio datae') ?? 0} motu proprio`,
    `   and, since #72, ${c.byGenre.get('Epistulae') ?? 0} letters, ${c.byGenre.get('Epistulae Apostolicae') ? `${nOf(c.byGenre.get('Epistulae Apostolicae')!, '*Epistula Apostolica*', '*Epistulae Apostolicae*')}, ` : ''}${c.byGenre.get('Nuntii televisifici') ?? 0} messages and ${c.byGenre.get('Litterae Apostolicae sub plumbo datae') ?? 0} *sub plumbo* letter${c.byGenre.get('Litterae Apostolicae sub plumbo datae') === 1 ? '' : 's'} (§8).`,
    `3. **${c.created} documents created** (§8) -- ${c.byIssuer} -- and ${c.held} entries held (§9), ${c.guard} of them by the`,
    `   duplicate guard and ${c.otherRulesText}; the other ${c.held - c.guard - c.otherRules} fall to the rules that precede the guard: ${c.heldBy.get('not-created-category') ?? 0} in categories`,
    `   not created from the *Acta* (${c.notCreatedText}), a class the registry does not attempt rather than a failure of the index,`,
    `   ${c.heldBy.get('ambiguous') ?? 0} ambiguous and ${c.heldBy.get('claimed-twice') ?? 0} claimed twice. No shelf gates creation (#72): the *Epistulae*, *Litterae Decretales* and *sub plumbo*`,
    `   letters of the two popes, whose letters and bulls shelves are not harvested, are created (${c.createdIn('Epistulae')}, ${c.createdIn('Litterae Decretales')} and ${c.createdIn('Litterae Apostolicae sub plumbo datae')}) or held by`,
    `   the guard. ${c.provisional} created records carry a`,
    `   provisional id, for want of an incipit the parser reads (§8): among them the`,
    `   two *Opera del Pane dei Poveri* motu proprio of 1 November 2008, entered in Italian (AAS 101 (2009) 7 and 9), the letter to`,
    `   the priests of the Church of 16 June 2009, entered by its addressee (569), and the letters and messages the index enters by`,
    `   their addressee or occasion${c.createdAddresses.some((x) => x.provisional) ? `, ${c.createdAddresses.filter((x) => x.provisional).length} homilies and allocutions` : ''}${declarationsPhrase(c.declarationProvisional, c.createdAddresses.some((x) => x.provisional) ? ' and ' : ', and ')}. No shelf id was re-minted (§8).${addressesSentence(c.createdAddresses)}`,
    `4. **The era's ambiguity is one shape, and it is the index and the shelf naming the same act differently.** ${c.heldBy.get('ambiguous') ?? 0} entries are held`,
    `   \`ambiguous\` (§5) and 45 of them are circumscription constitutions of a single day: the index prints the act's Latin incipit`,
    `   (*Ad aptius*, *Dilecta in Indiae*) and vatican.va files the record under the see (\`gandhinagarensis-2002\`,`,
    `   \`rodriguensis-2002\`), so a day on which two or more sees are erected cannot be separated by incipit, by class or by date. The`,
    `   other 13 are beatification letters of one day whose shelf incipit is not the index's, and 2 are messages. What would settle`,
    `   the 45 is the see, which several of the entries' own descriptions print (\`nominata « Idukkensis »\`) and none of them prints as a`,
    `   toponym: ${c.toponymIncipit === 0 ? 'no entry of the seven indexes prints toponym and incipit both' : `${c.toponymIncipit} entries print toponym and incipit both`} (§1's finding 4 reads the same shape from the other side).`,
    `5. **The canonisation decretals are a filing difference, not a gap.** The seven indexes print 42 entries under`,
    `   \`LITTERAE DECRETALES\` and **not one matches** (§3): ${c.heldIn('Litterae Decretales', 'class-mismatch')} are held \`class-mismatch\` because vatican.va files the same act on the`,
    `   apostolic-letters shelf as an \`apostolic-letter\` where the index's category maps to \`papal-bull\` (§9), ${c.heldIn('Litterae Decretales') - c.heldIn('Litterae Decretales', 'class-mismatch')} ${c.heldIn('Litterae Decretales') - c.heldIn('Litterae Decretales', 'class-mismatch') === 1 ? 'is' : 'are'} held by the`,
    `   other rules, and ${c.createdIn('Litterae Decretales')} are created, the bulls shelf, not harvested for either pope, gating nothing since #72. The same difference is the largest single cause in §11: of the ${c.withoutEntry} shelf`,
    `   documents of the two popes dated in the volume years that carry no reference, ${c.formalWithoutEntry} are of the formal genres, and many of them`,
    `   are dated to a canonisation or beatification day, the index's entries of that date being the rite's homily or address, another act; the acts`,
    `   themselves are the decretals, which the index files under \`LITTERAE DECRETALES\` and often in the following volume`,
    `   (\`mag:ioannes-paulus-ii/dominus-adiutor-meus-2003\`, 4 May 2003, whose decretal the 2004 index prints at AAS 96 (2004) 81). §11 reads the ${c.formalWithoutEntry}: ${rk('ambiguous')} the ambiguous days of`,
    `   finding 4, ${rk('december')} December acts belonging to the next volume, ${rk('other-act')} a class mismatch or another act of the date (the canonisation days among them), ${rk('claimed-twice')} claimed twice,`,
    `   ${rk('create-only')} filed under a create-only category with the document's incipit, ${rk('no-entry')} with no entry of their date at all and ${rk('no-page')} possibly among the entries without a page${rk('not-harvested') + rk('month-only') ? `, and ${rk('not-harvested') + rk('month-only')} under a category not harvested or dated to the month` : ''}.`,
    `6. **One act of weight was held for a date, and a curated row settles it** (§6, §12; #44). John Paul II's post-synodal`,
    `   exhortation *Pastores gregis* was the era's single unreferenced act of the formal genres with an entry of its own. The 2004`,
    `   index enters it under \`I – ADHORTATIO APOSTOLICA POSTSYNODALIS\` at AAS 96 (2004) 825, dated **5 October 2003**, a`,
    `   canonisation day whose two decretals the volume's own index enters on the same page; vatican.va's exhortations shelf dates`,
    `   \`mag:ioannes-paulus-ii/pastores-gregis-2003\` **16 October 2003**, the day of the signing. The matcher, keyed on the date, found`,
    `   nothing, and the creation guard, reading the same incipit on the shelf eleven days later, held the entry`,
    `   \`same-incipit-elsewhere\` rather than mint a second *Pastores gregis* -- the guard working, not failing. The act's own dating`,
    `   formula settles it: *Datum Romae, apud S. Petrum, die xvi mensis Octobris, anno MMIII, vicesimo quinto anniversario die`,
    `   electionis Nostri ad Pontificatum* (AAS 96 (2004) 924), so the index misprints the day, and the \`ACTA_INDEX_CORRECTIONS\``,
    `   row \`2004:825\` (curation.ts) matches the entry to the shelf record; it is the era's one curated row. Of the era's ${c.heldBy.get('same-incipit-elsewhere') ?? 0}`,
    `   \`same-incipit-elsewhere\` holds, two are the same disagreement over a date (*Homo caritatis est*, the index's 29 October 2003`,
    `   against the shelf's 19 October; *Maiorem hac*, 24 May 2008 against 26 April 2009); a third is its opposite -- *Caritas Christi*`,
    `   (AAS 98 (2006) 291, 17 October 2001) against two letters of 1990 and 1993 that open with the same formula, where the guard is right to refuse and`,
    `   the entry is a third act${ungated.length ? `; and ${ungated.map((e) => `*${e.incipit}* (${citeRef(e)})`).join(', ')}, of ${ungated.length === 1 ? 'a category' : 'categories'} the shelf gate held until #72, meet a shelf record of the incipit` : ''}. Of lesser weight, \`mag:ioannes-paulus-ii/apostolic-letter-2004-11-26\`, the motu proprio vatican.va shelves`,
    `   with an Italian title and no incipit (hence its provisional id), is in §11 with a *Nuntii* entry as the only one of its date.`,
    ];
  },
  mappingsProse: [
    'Decisions taken here with the evidence beside each row of `categories.ts` (the earlier decisions stand): the hyphenated',
    '`ADHORTATIO APOSTOLICA POST-SYNODALIS` (2003, *Ecclesia in Europa*) to the exhortations row, as the unhyphenated form of 2004 and',
    '2007 maps; the singular `EPISTULA APOSTOLICA MOTU PROPRIO DATA` (2009) to the motu proprio row, as the plural maps;',
    '`COSTITUTIONES APOSTOLICAE` (2007) to the constitutions row, the index\'s own misprint, mapped with the heading quoted; and a new',
    'row for `SYNODUS EPISCOPORUM` with no registry class, the papal acts at the synod, not harvested -- a category of the pope\'s part',
    'where its numeral continues the part\'s (`VIII – SYNODUS EPISCOPORUM` after Benedict XVI\'s `VII – ITINERA APOSTOLICA` in 2005,',
    '`XIV` in 2008, as AAS 93 (2001) prints `XV` after `XIV`) and a part of its own where it does not (AAS 69 (1977), `II` after the',
    'pope\'s twelve categories), which `index.ts` tells apart by the numeral. No heading is left `unknown`.',
  ],
  radioProse: (c) => [
    `The era prints ${c.radio} entr${c.radio === 1 ? 'y' : 'ies'} under a *Nuntii radiophonici* heading: from 2003 the indexes file every message of the`,
    'pope, the *Urbi et Orbi* of Christmas and Easter included, under the one `NUNTII` heading (§3), and the 9 records of class `urbi-et-orbi`',
    'the era matches (§12) come from there. The count #27 asks for (`medium: radio`) is therefore zero here, and',
    '[#38](https://github.com/CatholicOS/cmddr/issues/38) carries the later eras\' count.',
  ],
  partsSkippedNote: 'dicasteries, tribunals, offices, *Diarium*',
  generatedOn: '2026-09-21',
};
const eraKey = process.argv[2] ?? 'sample';
const ERA = ERAS[eraKey];
if (!ERA) throw new Error(`Unknown era '${eraKey}': ${Object.keys(ERAS).join(', ')}`);

/** The era's sources, in volume order. */
const SAMPLE: readonly ActaSource[] = AAS_SOURCES.filter(ERA.covers);
const sampleKeys = SAMPLE.map((s) => s.key);
const { parsed: parsedAll, missing } = loadActaIndexes(ACTA_SOURCES);
const allEntries = [...parsedAll.values()].flatMap((p) => p.entries);
const resultAll = matchActa(allEntries, docs, { successor: pinSuccessor(indexPins(loadActaPins())) });
// The curated references, as the harvest applies them (join.ts): a match a row supersedes leaves `matches` before the creator runs.
applyCuratedReferences(resultAll, docs);
// The held lines vatican.va's homilies shelf corroborates are released, as the harvest releases them (tools/src/crossmatch/release.ts).
const creationAll = releaseCorroborated(resultAll, docs, createFromActa(resultAll, docs), allEntries, loadGazetteer(), indexPins(loadActaPins()), loadHomilyShelves()).creation;
/** The records the run writes, by candidateKey: a hold's candidate outside them is another entry of the run, held (PR #79). */
const written = new Set([...docs, ...creationAll.created.map((c) => c.record)].map(candidateKey));
const inSample = (e: { series?: string; volume?: number; year: number; part?: 'I' | 'II' }): boolean => sampleKeys.includes(sourceKeyOf(e));
const entries = allEntries.filter(inSample);
const result = {
  matches: resultAll.matches.filter((m) => inSample(m.entry)),
  ambiguous: resultAll.ambiguous.filter((a) => inSample(a.entry)),
  unmatched: resultAll.unmatched.filter((u) => inSample(u.entry)),
  skipped: resultAll.skipped.filter(inSample),
  unknownPope: resultAll.unknownPope.filter(inSample),
  conflicts: resultAll.conflicts.filter((c) => c.entries.some(inSample)),
  sharedPages: resultAll.sharedPages.filter((sp) => sp.matches.some((m) => inSample(m.entry))),
  reprints: resultAll.reprints.filter(inSample),
  superseded: resultAll.superseded.filter((m) => inSample(m.entry)),
};
const creation = {
  created: creationAll.created.filter((c) => inSample(c.entry)),
  held: creationAll.held.filter((h) => inSample(h.entry)),
};
const bornInData = bornInDataAll.filter((d) => inSample(d.acta!));

const cat = (e: Pick<ActaEntry, 'category'>): ActaCategory | null => categoryForHeading(e.category);
const catId = (e: Pick<ActaEntry, 'category'>) => cat(e)?.id ?? e.category;
const harvestedness = (e: ActaEntry): 'yes' | 'partly' | 'no' | 'unknown' => cat(e)?.harvested ?? 'unknown';
/**
 * A create-only category (categories.ts `createOnly`: the address categories of the homilies and addresses
 * spec): no shelf harvested (`harvested: 'no'`), yet the join attempts its entries -- by a curated
 * ACTA_MATCH_OVERRIDES row alone, no class rule -- and passes the rest to the creator as unmatched.
 */
const isCreateOnly = (e: ActaEntry): boolean => cat(e)?.createOnly === true;
/** The entries the join attempts: a harvested or partly harvested category, or a create-only one. */
const isAttempted = (e: ActaEntry): boolean => harvestedness(e) === 'yes' || harvestedness(e) === 'partly' || isCreateOnly(e);
const cite = (e: ActaEntry) => citeRef(e);
const md = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' / ').replace(/\s+/g, ' ');
const cls = (c: { genre: string | null; characteristics: string[] }) => `${c.genre}${c.characteristics.length ? '+' + c.characteristics.join('+') : ''}`;
const label = (e: Pick<ActaEntry, 'incipit' | 'toponym' | 'description'>) => e.incipit !== null ? `*${md(e.incipit)}*` : e.toponym !== null ? `${md(e.toponym)}` : md(e.description.slice(0, 70));
const pct = (n: number | null) => n === null ? '—' : `${(n * 100).toFixed(1)} %`;
/**
 * The sidecar of a source (spec §10.3.4), read once: the rule each recovered page rests on and
 * the reason each unrecovered entry was left, both by the pageless key.
 */
const sidecars = new Map<string, PagesSidecar>();
for (const s of AAS_SOURCES) {
  const path = sidecarPath(s);
  if (existsSync(path)) sidecars.set(s.key, JSON.parse(readFileSync(path, 'utf8')) as PagesSidecar);
}
/**
 * `(page recovered: unique)` after the reference of an entry whose page the recovery, a curated reading,
 * split or correction supplied, and `(entry curated: ACTA_CURATED_ENTRIES)` after one the parser reads
 * none of, added whole from a curated row with its page.
 */
const pageSuffix = (e: ActaEntry): string => {
  if (e.pageSource === undefined) return '';
  if (e.pageSource === 'curated') return ' (entry curated: ACTA_CURATED_ENTRIES)';
  if (e.pageSource === 'reading') return ' (page read: ACTA_PAGE_READINGS)';
  if (e.pageSource === 'split') return ' (page read: ACTA_INDEX_SPLITS)';
  if (e.pageSource === 'corrected') return ` (page corrected: the index prints ${e.printedPage})`;
  // By the key, else -- for an entry whose description a later curated step reshaped -- by date, category, incipit and page.
  const rows = sidecars.get(sourceKeyOf(e))?.rows ?? [];
  const rule = (rows.find((row) => row.key === pagelessKey(e))
    ?? rows.find((row) => row.date === e.date && row.category === e.category && row.incipit === (e.incipit ?? '') && row.page === e.page))?.rule ?? 'sidecar';
  return ` (page recovered: ${rule})`;
};
const entriesOf = (k: string) => entries.filter((e) => sourceKeyOf(e) === k);
const popesOf = (k: string) => [...new Set(entriesOf(k).map((e) => e.pope))];

const out: string[] = [];
const p = (s = '') => out.push(s);

const candidateList = (cs: ActaCandidate[]): string => cs.map((c) => `\`${c.id}\`${c.incipit ? ` (*${md(c.incipit)}*)` : ''}${heldCandidate(c, written) ? ` ${HELD_NOT_MINTED_MARK}` : ''}`).join(', ');

/** The heuristic belief for an unmatched entry, in the vocabulary of the phase-1 report. */
function belief(u: ActaUnmatched): string {
  const e = u.entry;
  const c = cat(e)!;
  const issuer = POPE_ISSUERS[e.pope];
  const began = ACTA_POPES.find((x) => x.issuerId === issuer)?.began;
  // No readable year: match.ts searches nothing (isUnprintedYear), so an empty candidate list says nothing of the shelf.
  if (isUnprintedYear(e)) return `**unresolved date**: the index prints no readable year (${e.date}), so the join searches no date; a curated correction quoting the act can supply it`;
  if (began !== undefined && e.date < began) return 'act of a previous pontificate printed in this volume; no document of this pope can match';
  // A create-only category (match.ts) is joined by a curated row alone: no incipit match within the month, no class rule on the date.
  const createOnly = c.createOnly === true;
  if (isMonthOnly(e)) {
    const how = createOnly ? 'a create-only category, joined by a curated row alone (no incipit match within the month)' : null;
    return u.sameDate.length
      ? `**month-only date**: the pope has ${u.sameDate.length} document(s) of the class in ${e.date} (${candidateList(u.sameDate)})${how ? `; ${how}` : ', none with this incipit'}`
      : `**month-only date**: nothing of the class in ${e.date} is harvested${how ? `; ${how}` : ''}`;
  }
  // The incipit the creator reads (addressIncipit): an address category's uncurated head is none, so a
  // same-genre record of the date stays a candidate, as the creator's possible-identity guard holds it.
  const incipit = addressIncipit(e);
  const sameGenre = u.sameDate.filter((d) => c.classes.some((k) => k.genre === d.genre)
    && !(incipit !== null && d.incipit !== undefined && slugify(d.incipit) !== slugify(incipit)));
  if (sameGenre.length && createOnly) {
    return `**create-only, not joined by class**: the shelf has \`${sameGenre.map((d) => d.id).join('`, `')}\` (${sameGenre.map(cls).join(', ')}) on ${e.date}; a curated ACTA_MATCH_OVERRIDES row alone joins it, and the creator's guard decides (§8, §9)`;
  }
  if (sameGenre.length) {
    return `**class mismatch**: the shelf files \`${sameGenre.map((d) => d.id).join('`, `')}\` as ${sameGenre.map(cls).join(', ')}; not matched by rule, a filing difference to adjudicate`;
  }
  if (u.sameDate.length) {
    return `**another act of the date**: the shelf has ${candidateList(u.sameDate)} on ${e.date}, under another incipit or class`;
  }
  if (u.nearMisses.length) {
    return `**date discrepancy (±1 day)**: \`${u.nearMisses.map((d) => `${d.id}\` (${d.date})`).join(', `')}; reported, never matched`;
  }
  return createOnly
    ? '**no record of the date**: the pope\'s harvested records hold nothing of this date (the class\'s shelf is not harvested; the creator reads the entry, §8, §9)'
    : '**shelf gap**: nothing of this date is harvested';
}

// ---------------------------------------------------------------------------------------
p(ERA.title);
p();
p(`Generated by \`npx tsx tools/acta-volumes-report.ts ${eraKey}\` from \`data/documents/*.json\` and \`tools/fixtures/acta/\` on ${ERA.generatedOn ?? '2026-09-13'} —`);
for (const line of ERA.intro) p(line);
p('(`tools/src/acta/index.ts`, generalised across the century\'s typography and OCR), classified (`categories.ts`), its pope');
p('headings mapped (`popes.ts`), and matched to the shelf records of Pius X → Benedict XVI by issuer, date and incipit');
p('(`match.ts`); what did not match, in a category the registry creates from the *Acta* for that pope, became a document');
p('(`create.ts`, the phase-2a rule and guard unchanged), and everything else is listed here with its reason. The join and the');
p('creator run over every source at once, as the harvest does; the ten index PDFs of 2015–2024 keep their own report');
p('(`2026-09-12-acta-join-2015-2024.md`, regenerated). The *belief* beside an unmatched entry is the script\'s heuristic; the');
p('reading in the prose is the author\'s.');
if (missing.length) p(`\n**Missing fixtures:** ${missing.join(', ')}.`);
p();

// 1. Parse rate
p('## 1. Parse rate per source');
p();
p('Entries parsed over the lines of the pope parts that end in a page number (spec §4), with the lines consumed without an');
p('entry; the same over the harvested categories alone (the shelf-harvested ones, the create-only address categories outside it); *opened without a page* counts the entries a');
p('date line opened that never reached a page number, *month-only* the entries the index dates to the month (a printed');
p('month, a blank day: kept, matched by incipit within the month in a harvested category -- a create-only one by a curated row');
p('alone -- and never created). A source under 95 % is explained below,');
p('not used silently.');
p();
p('| Source | PDF pages | Lines | Page lines | Entries | **Parse rate** | Harvested categories | Opened without a page | Month-only | Sub-items | Consumed | Unseen headings | Unmapped popes |');
p('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
// The PDF page range and the volume's page count, from the fixtures README's rows
// (`| AAS 24 (1932) | \`aas-24-1932.txt\` | … | 419–430 (12) | 462 |`; the index PDFs: `whole: 64`).
const README_PAGES: Record<string, string> = {};
for (const row of readFileSync('tools/fixtures/acta/README.md', 'utf8').split('\n')) {
  const cells = row.split('|').map((c) => c.trim());
  if (cells.length < 7) continue;
  const m = cells[2]!.match(/^`aas-(\d{2})-(\d{4})(?:-(I|II))?\.txt`$/);
  if (m) { README_PAGES[`${m[2]}${m[3] ? `-${m[3]}` : ''}`] = `${cells[5]!.replace(/\s*\(\d+\)$/, '')} of ${cells[6]}`; continue; }
  const i = cells[2]!.match(/^`aas-indice-(\d{4})\.txt`$/);
  if (i) README_PAGES[i[1]!] = `1–${cells[5]!.replace(/^whole:\s*/, '')} (whole)`;
}
for (const s of SAMPLE) {
  const r = parsedAll.get(s.key);
  if (!r) { p(`| ${s.key} | — | missing |`); continue; }
  const st = r.stats;
  const rate = parseRate(st);
  const hr = harvestedParseRate(st);
  p(`| ${s.key} | ${README_PAGES[s.key] ?? ''} | ${st.lines} | ${st.pageLines} | ${st.entries} | **${pct(rate)}**${rate !== null && rate < 0.95 ? ' ⚠' : ''} | ${st.harvestedEntries} / ${st.harvestedPageLines} = ${pct(hr)} | ${st.withoutPage} | ${st.monthOnly} | ${st.subItems} | ${st.consumed} | ${r.unseenHeadings.length ? r.unseenHeadings.map(md).join('; ') : 'none'} | ${r.unmappedPopes.length ? r.unmappedPopes.map(md).join('; ') : 'none'} |`);
}
p();
p('### The reading');
p();
for (const line of ERA.reading1(parsedAll, sidecars)) p(line);
p();

// §1b: the page recovery (spec §10.3.4), from the sidecars of the era's sources. The
// parser's counts are the counts before recovery (`stats.entries` closes with a page,
// `stats.withoutPage` opens without one; applyPageRows adds only to `stats.recovered`), so
// the rate after recovery is (entries + recovered) / (pageLines + withoutPage): every line
// that ended in a page plus every entry opened without one, against the entries that now
// carry a page. The same over the harvested categories, the pageless and recovered entries
// of those categories counted among the lines.
const recovered = [...parsedAll].filter(([k]) => ERA.covers(actaSource(k)!) && sidecars.has(k));
if (recovered.length > 0) {
  p('### 1b. Pages recovered from the volume body (spec §10.3)');
  p('');
  p('| Source | Opened without a page | Recovered | unique | dated | fuzzy | Not recovered | none | several | outside runs | header | claimants | no incipit | **Rate after recovery** | Harvested, after |');
  p('|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|');
  const sum = { opened: 0, rows: 0, unique: 0, dated: 0, datedFuzzy: 0, fuzzy: 0, un: 0, none: 0, several: 0, outside: 0, header: 0, claimants: 0, noIncipit: 0, entries: 0, lines: 0 };
  // `5 (1 fuzzy)`: a tie among fuzzy hits the formula settled is `dated` with `fuzzy: true` on the row.
  const datedCell = (n: number, f: number) => `${n}${f ? ` (${f} fuzzy)` : ''}`;
  for (const [k, r] of recovered) {
    const sc = sidecars.get(k)!;
    const by = (rule: string) => sc.rows.filter((x) => x.rule === rule).length;
    const datedFuzzy = sc.rows.filter((x) => x.rule === 'dated' && x.fuzzy).length;
    const why = (reason: string) => sc.unrecovered.filter((x) => x.reason === reason).length;
    const harvestedOf = (e: Pick<ActaEntry, 'category'>) => (categoryForHeading(e.category)?.harvested ?? 'no') !== 'no';
    const after = (r.stats.entries + r.stats.recovered) / (r.stats.pageLines + r.stats.withoutPage);
    const recoveredHarvested = r.entries.filter((e) => (e.pageSource === 'recovered' || e.pageSource === 'reading') && harvestedOf(e)).length;
    const pagelessHarvested = r.pageless.filter(harvestedOf).length;
    const harvestedAfter = r.stats.harvestedPageLines + pagelessHarvested + recoveredHarvested === 0 ? null
      : (r.stats.harvestedEntries + recoveredHarvested) / (r.stats.harvestedPageLines + pagelessHarvested + recoveredHarvested);
    p(`| ${k} | ${r.stats.withoutPage} | ${sc.rows.length} | ${by('unique')} | ${datedCell(by('dated'), datedFuzzy)} | ${by('fuzzy')} | ${sc.unrecovered.length} | ${why('none')} | ${why('several')} | ${why('outside-runs')} | ${why('header-mismatch')} | ${why('claimants')} | ${why('no-incipit')} | **${pct(after)}**${after < 0.95 ? ' ⚠' : ''} | ${pct(harvestedAfter)} |`);
    sum.opened += r.stats.withoutPage; sum.rows += sc.rows.length; sum.unique += by('unique'); sum.dated += by('dated'); sum.datedFuzzy += datedFuzzy; sum.fuzzy += by('fuzzy');
    sum.un += sc.unrecovered.length; sum.none += why('none'); sum.several += why('several'); sum.outside += why('outside-runs'); sum.header += why('header-mismatch'); sum.claimants += why('claimants'); sum.noIncipit += why('no-incipit');
    sum.entries += r.stats.entries + r.stats.recovered; sum.lines += r.stats.pageLines + r.stats.withoutPage;
  }
  p(`| **Total** | **${sum.opened}** | **${sum.rows}** | **${sum.unique}** | **${datedCell(sum.dated, sum.datedFuzzy)}** | **${sum.fuzzy}** | **${sum.un}** | **${sum.none}** | **${sum.several}** | **${sum.outside}** | **${sum.header}** | **${sum.claimants}** | **${sum.noIncipit}** | **${pct(sum.entries / sum.lines)}** | |`);
  p('');
  p('*Opened without a page* is the parser\'s count before recovery (§1); *Recovered* the sidecar\'s rows, by the rule that accepted');
  p('each page (the only hit in the category\'s runs; the hit whose dating formula gives the entry\'s date, `(n fuzzy)` of them among hits');
  p('within one OCR character; the only hit within one OCR character); *Not recovered* by its reason (no hit; several hits and no formula');
  p('to settle them; hits outside the category\'s runs; a running header that contradicts the page; a page another entry of the same');
  p('category and incipit was given or already holds; an entry the index describes without an incipit). The rate after recovery counts the');
  p('recovered entries among the entries and every entry opened without a page among the lines -- (entries + recovered) / (page lines +');
  p('opened without a page) -- and the 95 % floor applies to it; a source under it is explained in the reading. Every unrecovered entry');
  p('is listed under §9, *Page not recovered*.');
  p('');
}

// 2. Per source headline
p('## 2. Headline per source');
p();
p('| Source | Popes | Entries | In harvested or create-only categories | Matched | Ambiguous | Claimed twice | Unmatched | Created | Held | Non-harvested (counted) | Dated > 1 year before the volume | Documents of the popes without an entry |');
p('|---|---|---|---|---|---|---|---|---|---|---|---|---|');
const docsWithoutEntry = (k: string): DocumentRecord[] => {
  const s = SAMPLE.find((x) => x.key === k)!;
  const issuers = popesOf(k).map((pp) => POPE_ISSUERS[pp]).filter((x): x is string => x !== undefined);
  return docs.filter((d) => issuers.includes(d.issuerId) && d.date.startsWith(String(s.year)) && !d.acta);
};
const FORMAL = new Set(['encyclical', 'apostolic-exhortation', 'papal-bull', 'apostolic-letter']);
const entriesByDate = new Map<string, ActaEntry[]>();
for (const e of entries) entriesByDate.set(e.date, [...(entriesByDate.get(e.date) ?? []), e]);
const sameActCreateOnly = (e: ActaEntry, d: { incipit?: string }): boolean => {
  if (!isCreateOnly(e)) return false;
  const incipit = addressIncipit(e);
  return incipit !== null && d.incipit !== undefined && slugify(d.incipit) === slugify(incipit);
};
/** The kinds of §11's reading, which the narrative counts (formalReadings). */
type NoEntryKind = 'december' | 'ambiguous' | 'claimed-twice' | 'not-harvested' | 'create-only' | 'other-act' | 'month-only' | 'no-page' | 'no-entry';
/** §11's reading of a shelf document of the era's popes without an entry: its kind and the text the table prints. */
function noEntryReading(d: DocumentRecord, sourceKey: string): { kind: NoEntryKind; text: string } {
  const same = entriesByDate.get(d.date) ?? [];
  const monthOnly = entries.filter((e) => isMonthOnly(e) && d.date.startsWith(e.date) && e.pope !== undefined && POPE_ISSUERS[e.pope] === d.issuerId);
  if (d.date.slice(5, 7) === '12') return { kind: 'december', text: 'December: the next volume' };
  else if (same.some((e) => result.ambiguous.some((a) => a.entry === e && a.candidates.some((c) => c.id === d.id)))) return { kind: 'ambiguous', text: 'ambiguous (§5)' };
  else if (same.some((e) => result.conflicts.some((c) => c.documentId === d.id))) return { kind: 'claimed-twice', text: 'claimed twice (§5)' };
  else if (same.some((e) => !isAttempted(e))) return { kind: 'not-harvested', text: `the index files the act of this date under ${same.filter((e) => !isAttempted(e)).map(catId).join(', ')}, not harvested` };
  // A create-only entry of the date is the act only where it carries the document's incipit (the incipit the creator
  // reads, addressIncipit, as the unmatched reading above compares it): a journey line of the day names another act
  // (PR #83's second review: the 1984 Korean journey beside *Universae Ecclesiae*, AAS 80 (1988) 1375).
  else if (same.some((e) => sameActCreateOnly(e, d))) return { kind: 'create-only', text: `the index files the act of this date under ${[...new Set(same.filter((e) => sameActCreateOnly(e, d)).map(catId))].join(', ')}, a create-only category the class rule never joins (§8, §9)` };
  else if (same.length) return { kind: 'other-act', text: 'class mismatch or another act of the date (§6)' };
  else if (monthOnly.length) return { kind: 'month-only', text: `a month-only entry of ${monthOnly[0]!.date} may be it (${monthOnly.map((e) => `${cite(e)}: ${label(e)}`).join('; ')})` };
  else if ((parsedAll.get(sourceKey)?.defects ?? []).some((x) => x.message.includes('without a page number'))) return { kind: 'no-page', text: 'no dated entry: possibly among the entries without a page (§3), or not in this volume' };
  else return { kind: 'no-entry', text: 'no index entry on this date' };
}
const totals = { entries: 0, attempted: 0, matched: 0, ambiguous: 0, conflicts: 0, unmatched: 0, created: 0, held: 0, non: 0, early: 0, without: 0 };
for (const s of SAMPLE) {
  const es = entriesOf(s.key);
  const attempted = es.filter(isAttempted);
  const matched = result.matches.filter((m) => sourceKeyOf(m.entry) === s.key).length;
  const ambiguous = result.ambiguous.filter((a) => sourceKeyOf(a.entry) === s.key).length;
  const conflicts = result.conflicts.filter((c) => c.entries.some((e) => sourceKeyOf(e) === s.key)).length;
  const unmatched = result.unmatched.filter((u) => sourceKeyOf(u.entry) === s.key).length;
  const created = creation.created.filter((c) => sourceKeyOf(c.entry) === s.key).length;
  const held = creation.held.filter((h) => sourceKeyOf(h.entry) === s.key).length;
  const non = es.length - attempted.length;
  const early = es.filter((e) => Number(e.date.slice(0, 4)) < s.year - 1).length;
  const without = docsWithoutEntry(s.key).length;
  p(`| ${s.key} | ${popesOf(s.key).join(', ')} | ${es.length} | ${attempted.length} | ${matched} | ${ambiguous} | ${conflicts} | ${unmatched} | ${created} | ${held} | ${non} | ${early} | ${without} |`);
  totals.entries += es.length; totals.attempted += attempted.length; totals.matched += matched; totals.ambiguous += ambiguous;
  totals.conflicts += conflicts; totals.unmatched += unmatched; totals.created += created; totals.held += held; totals.non += non;
  totals.early += early; totals.without += without;
}
p(`| **Total** | | **${totals.entries}** | **${totals.attempted}** | **${totals.matched}** | **${totals.ambiguous}** | **${totals.conflicts}** | **${totals.unmatched}** | **${totals.created}** | **${totals.held}** | **${totals.non}** | **${totals.early}** | **${totals.without}** |`);
p();
p('*Claimed twice* counts the documents two entries both match (§5), as the 2015–2024 report does; a document claimed from');
p('two sources counts in each. *In harvested or create-only categories* counts the entries the join attempts: those of a harvested or');
p('partly harvested category, and those of a create-only one -- the address categories of the homilies and addresses spec (§4,');
p('*Harvested* `no (create-only)`), whose shelves are not harvested and which no class rule joins: a curated `ACTA_MATCH_OVERRIDES` row');
p('alone matches one, and the rest pass to the creator as unmatched. *Non-harvested (counted)* is every other entry (§13, whose');
p('table also lists the create-only categories, marked). *Unmatched*');
p('counts the attempted entries the join left without a document (each is');
p('listed in §6 with a belief); *Created* and *Held* partition them, with the ambiguous and doubly-claimed entries, by the');
p('creator\'s rules (§8, §9). *Dated > 1 year before the volume* counts the acts a volume publishes late (spec §2: an entry can be');
p('dated years earlier; 1917 prints letters of 1910 and 1915). *Documents of the popes without an entry* counts the harvested');
p('shelf documents of the source\'s popes dated in the volume year that carry no `acta` (§11).');
{
  // *Popes* names the index's pope parts; *Created* counts every record of the source, a synod's own acts too (PR #88's second review).
  const synodCreated = SAMPLE.map((s) => [s.key, creation.created.filter((c) => sourceKeyOf(c.entry) === s.key && c.record.issuerType === 'synod').length] as const).filter(([, n]) => n > 0);
  if (synodCreated.length > 0) {
    p(`*Popes* names the pope parts the index prints; *Created* also counts the acts created under a synod (\`syn:\`, ACTA_SYNOD_ACTS), not`);
    p(`a pope's: ${synodCreated.map(([k, n]) => `${k} ${n}`).join(', ')}.`);
  }
}
p();
{
  const byHow = new Map<string, number>();
  for (const m of result.matches) byHow.set(m.by, (byHow.get(m.by) ?? 0) + 1);
  const created = creation.created;
  const byIssuer = new Map<string, number>();
  for (const c of created) byIssuer.set(c.record.issuerId, (byIssuer.get(c.record.issuerId) ?? 0) + 1);
  const toponymIncipit = entries.filter((e) => e.toponym !== null && e.incipit !== null).length;
  const guard = creation.held.filter((h) => ['class-mismatch', 'possible-identity', 'near-miss', 'same-incipit-elsewhere'].includes(h.reason)).length;
  const otherRuleNames: Record<string, string> = { 'id-collision': 'the id-collision rule', 'ocr-damaged': 'the OCR rule', 'fused-entry': 'the fused-entry rule', 'page-shared': 'the page rule', 'reprint': 'the reprint rule' };
  const otherRuleCounts = Object.entries(otherRuleNames).map(([k, name]) => [name, creation.held.filter((h) => h.reason === k).length] as const).filter(([, n]) => n > 0);
  const otherRules = otherRuleCounts.reduce((n, [, c]) => n + c, 0);
  // Named per rule so the sentence agrees with the §9 table row by row (CodeRabbit, PR #37).
  const otherRulesText = otherRuleCounts.length === 0 ? 'none by the id-collision, OCR, page or reprint rules'
    : otherRuleCounts.map(([name, n]) => `${n} by ${name}`).join(', ');
  const pageShared = creation.held.filter((h) => h.reason === 'page-shared').length;
  // The curated references into the era's volumes (controller ruling 19: with the matches, the era's "references") --
  // by volume, since a part with no chronological index (AAS 9-II, the Code) is no source of its own.
  const curated = Object.values(ACTA_CURATED_REFERENCES).filter((r) => r.acta.series === 'AAS' && SAMPLE.some((s) => s.volume === r.acta.volume && s.year === r.acta.year)).length;
  const byGenre = new Map<string, number>();
  for (const c of created) byGenre.set(cat(c.entry)?.id ?? c.entry.category, (byGenre.get(cat(c.entry)?.id ?? c.entry.category) ?? 0) + 1);
  const heldBy = new Map<string, number>();
  for (const h of creation.held) heldBy.set(h.reason, (heldBy.get(h.reason) ?? 0) + 1);
  p('### The reading');
  p();
  for (const line of ERA.reading2({
    matched: result.matches.length, byHow: [...byHow].sort().map(([k, n]) => `${n} ${k}`).join(', '), curated, references: result.matches.length + curated, created: created.length,
    byIssuer: [...byIssuer].sort().map(([k, n]) => `\`${k}\` ${n}`).join(', '), byGenre, held: creation.held.length, heldBy, guard, otherRules, otherRulesText, toponymIncipit, pageShared,
    provisional: created.filter((c) => c.record.idStatus === 'provisional').length,
    epistulae: entries.filter((e) => cat(e)?.id === 'Epistulae').length,
    withoutEntry: totals.without,
    ...(() => {
      const formal = SAMPLE.flatMap((s) => docsWithoutEntry(s.key).filter((d) => FORMAL.has(d.genre ?? '')).map((d) => noEntryReading(d, s.key).kind));
      const byKind = new Map<NoEntryKind, number>();
      for (const k of formal) byKind.set(k, (byKind.get(k) ?? 0) + 1);
      return { formalWithoutEntry: formal.length, formalReadings: byKind };
    })(),
    createdPageRead: created.filter((c) => c.entry.pageSource === 'reading').map((c) => c.entry),
    createdAddresses: created.filter(isAddressCreated).map((c) => ({ entry: c.entry, provisional: c.record.idStatus === 'provisional', title: c.record.title })),
    synodProvisional: created.filter((c) => c.record.issuerType === 'synod' && c.record.idStatus === 'provisional').length,
    declarationProvisional: created.filter((c) => isDeclarationCreated(c) && c.record.idStatus === 'provisional').length,
    createdIn: (category, issuerId) => created.filter((c) => catId(c.entry) === category && (issuerId === undefined || c.record.issuerId === issuerId)).length,
    heldIn: (category, reason, issuerId) => creation.held.filter((h) => catId(h.entry) === category && (reason === undefined || h.reason === reason)
      && (issuerId === undefined || POPE_ISSUERS[h.entry.pope] === issuerId)).length,
    notCreatedText: (() => {
      const byCat = new Map<string, number>();
      for (const h of creation.held.filter((x) => x.reason === 'not-created-category')) byCat.set(catId(h.entry), (byCat.get(catId(h.entry)) ?? 0) + 1);
      return byCat.size === 0 ? 'none' : [...byCat].sort().map(([k, n]) => `${n} *${k}*`).join(', ');
    })(),
    createdFrom: (sourceKey, categories) => created.filter((c) => sourceKeyOf(c.entry) === sourceKey && (categories === undefined || categories.includes(catId(c.entry)))).length,
    createdOf: (issuerId) => created.filter((c) => c.record.issuerId === issuerId).length,
    matchedOf: (issuerId) => result.matches.filter((m) => POPE_ISSUERS[m.entry.pope] === issuerId).length,
    heldEntries: (reason) => creation.held.filter((h) => h.reason === reason).map((h) => h.entry)
      .sort((a, b) => a.volume - b.volume || (a.part ?? '').localeCompare(b.part ?? '') || a.page - b.page || (a.date < b.date ? -1 : a.date > b.date ? 1 : 0)),
  })) p(line);
  if (false) {
  }
}
p();

// 3. Per category
p('## 3. Per source and per category, and the parser defects');
p();
p('Parsed / matched / ambiguous / unmatched for every category the era prints, with the mapping decided for each heading');
p('(§4); a category of the *no* row is counted only, unless it is `no (create-only)`: an address category of the homilies and');
p('addresses spec, whose shelf is not harvested but whose entries the join attempts, by a curated row alone (§2).');
p();
p(`| Category | Harvested | ${sampleKeys.join(' | ')} |`);
p(`|---|---|${sampleKeys.map(() => '---').join('|')}|`);
for (const c of ACTA_CATEGORIES) {
  const cells = sampleKeys.map((k) => {
    const es = entriesOf(k).filter((e) => cat(e)?.id === c.id);
    if (es.length === 0) return '';
    if (c.harvested === 'no' && c.createOnly !== true) return `${es.length}`;
    const m = result.matches.filter((x) => sourceKeyOf(x.entry) === k && cat(x.entry)?.id === c.id).length;
    const a = result.ambiguous.filter((x) => sourceKeyOf(x.entry) === k && cat(x.entry)?.id === c.id).length;
    const u = result.unmatched.filter((x) => sourceKeyOf(x.entry) === k && cat(x.entry)?.id === c.id).length;
    return `${es.length} / ${m} / ${a} / ${u}`;
  });
  if (cells.every((x) => x === '')) continue;
  p(`| ${c.id} | ${c.harvested}${c.createOnly === true ? ' (create-only)' : ''} | ${cells.join(' | ')} |`);
}
p();
p(`Parts skipped per source (${ERA.partsSkippedNote}): `
  + sampleKeys.map((k) => `${k}: ${parsedAll.get(k)?.skippedParts.map(md).join(', ') || '—'}`).join('; ') + '.');
{
  // The synod's own parts are read, not skipped (PR #88): listed apart, so the line above cannot be read as holding them.
  const synodParts = sampleKeys.filter((k) => (parsedAll.get(k)?.synodParts.length ?? 0) > 0);
  if (synodParts.length > 0) {
    p();
    p('Synod parts read under the volume\'s pope, not skipped (their lines reach the synod\'s class rule, *Synodus Episcoporum*): '
      + synodParts.map((k) => `${k}: ${parsedAll.get(k)!.synodParts.map(md).join(', ')}`).join('; ') + '.');
  }
}
p();
p('### Parser defects');
p();
p('Lines the parser could not read into an entry, per source, and the readings it noted (an OCR year repaired, a ditto');
p('year read as the volume year). The entries opened without a page number are listed in full: each names the act the');
p('volume prints and the page the text layer lacks.');
p();
for (const k of sampleKeys) {
  const r = parsedAll.get(k);
  if (!r) continue;
  const rows = r.defects.filter((d) => {
    const c = categoryForHeading(d.category);
    return !(c !== null && ['Itinera Apostolica', 'Secretaria Status', 'Vicariatus'].includes(c.id));
  });
  const counted = r.defects.length - rows.length;
  p(`<details><summary><b>${k}</b> — ${r.defects.length} defects${counted ? ` (${counted} in the journeys and Secretariat sections counted only)` : ''}</summary>`);
  p();
  p('| Category | Defect |');
  p('|---|---|');
  for (const d of rows) p(`| ${categoryForHeading(d.category)?.id ?? md(d.category)} | ${md(d.message.slice(0, 300))} |`);
  p();
  p('</details>');
  p();
}

// 4. Mappings
p('## 4. The mappings decided');
p();
p('### Category headings');
p();
p('Every heading the era\'s sources print, as `normaliseHeading` renders it, with the row of `categories.ts` it maps to, the');
p('registry class, the harvestedness and whether the creator creates from it. A heading printed in an OCR spelling is listed as');
p('the fixture prints it. No heading was left `unknown` (§1).');
p();
p('| Heading (as printed) | Sources | Category row | Registry class | Harvested | Created from the Acta |');
p('|---|---|---|---|---|---|');
{
  const seen = new Map<string, Set<string>>();
  for (const e of entries) seen.set(e.category, (seen.get(e.category) ?? new Set()).add(sourceKeyOf(e)));
  for (const [h, ks] of [...seen].sort()) {
    const c = categoryForHeading(h);
    const createdFrom = c === null ? '—' : c.createOnly === true && c.classes.some((k) => k.genre === 'common-declaration')
      ? 'yes (create-only: the common declarations spec; an `ACTA_COMMON_DECLARATIONS` row supplies the co-signatories, and an entry without one is held)'
      : c.createOnly === true && c.id in CREATED_CATEGORIES ? 'yes (every pope, create-only: the homilies and addresses spec; a curated row alone matches one)'
      : c.id in CREATED_CATEGORIES ? `yes (every pope: the ${CREATED_CATEGORIES[c.id]!.shelves.join('/')} shelf gates nothing, #72)` : c.id in NOT_CREATED ? `no: ${md(NOT_CREATED[c.id]!)}` : 'no (not harvested)';
    p(`| ${md(h)} | ${[...ks].join(', ')} | ${c?.id ?? '**unknown**'} | ${c === null || c.classes.length === 0 ? '—' : c.classes.map((k) => `\`${k.genre}\`${k.requires ? `+${k.requires}` : ''}${k.excludes ? ` (not ${k.excludes})` : ''}`).join(', ')} | ${c === null ? 'unknown' : c.createOnly === true ? `${c.harvested} (create-only)` : c.harvested} | ${createdFrom} |`);
  }
}
p();
for (const line of ERA.mappingsProse) p(line);
p();
p('### Pope headings');
p();
p('| Heading (as printed) | Sources | Label | Issuer | Pontificate began |');
p('|---|---|---|---|---|');
{
  // Every pope heading as the fixtures print it (the parser records them, OCR spellings included).
  const seenPopes = new Map<string, Set<string>>();
  for (const e of entries) seenPopes.set(e.pope, (seenPopes.get(e.pope) ?? new Set()).add(sourceKeyOf(e)));
  const headingsOf = (label: string): Map<string, string[]> => {
    const out = new Map<string, string[]>();
    for (const k of sampleKeys) {
      for (const h of parsedAll.get(k)?.popeHeadings ?? []) {
        // The heading as the parser normalises it (`ACTA. PAULI`, `EX ACTIBUS PAULI`, `PP. Il`, `PP. Xll`), then the genitive.
        const m = normalisePopeHeading(h.replace(/^\s*(?:[A-Za-z0-9]{1,4}\.?\s*r?[–—-]\s*|[IVX]{1,4}\.\s+)?/, '')).match(/ACTA\s+(.*)$/);
        const genitive = (m?.[1] ?? '').replace(/\bPP\.?\s*/, '').replace(/\.$/, '').trim();
        const pope = ACTA_POPES.find((x) => x.genitive === genitive)?.pope;
        if (pope === label) out.set(h, [...(out.get(h) ?? []), k]);
      }
    }
    return out;
  };
  for (const pope of ACTA_POPES) {
    const ks = seenPopes.get(pope.pope);
    if (!ks) continue;
    const printed = headingsOf(pope.pope);
    const shown = printed.size ? [...printed].map(([h, kk]) => `\`${md(h)}\` (${kk.join(', ')})`).join('; ') : pope.genitive;
    p(`| ${shown} | ${[...ks].join(', ')} | ${pope.pope} | \`${pope.issuerId}\` | ${pope.began} |`);
  }
  const unmapped = sampleKeys.flatMap((k) => parsedAll.get(k)?.unmappedPopes ?? []);
  p();
  p(`Unmapped pope headings: ${unmapped.length ? unmapped.map(md).join('; ') : '**none**'}. A volume's *Acta in morte* and *Acta Conclavis* parts`);
  p('(1939, 1958) are not pope parts and are skipped with the dicasteries. The nested table of contents of 1909 consumed as');
  p(`sub-items is keyed on ${NESTED_TOC_HEADINGS.size} capitalised division titles listed in \`index.ts\`.`);
}
p();

// 5. Ambiguous and conflicts
p('## 5. Ambiguous entries and documents claimed twice');
p();
p('| Reference | Date | Category | Entry | Candidates |');
p('|---|---|---|---|---|');
for (const a of result.ambiguous) p(`| ${cite(a.entry)} | ${a.entry.date} | ${catId(a.entry)} | ${label(a.entry)} | ${candidateList(a.candidates)} |`);
p();
if (result.conflicts.length) {
  p('| Document | Entries |');
  p('|---|---|');
  for (const c of result.conflicts) p(`| \`${c.documentId}\` | ${c.entries.map((e) => `${cite(e)}: ${label(e)}`).join('; ')} |`);
} else {
  p('No document of the era is claimed twice after the evidence rule (§2.1).');
}
p();
// Pages two matched documents cite that ACTA_SHARED_PAGES does not list: both references withheld (invariant 25).
{
  /** A keyed reference printed as a citation, in either series (citeKey, join.ts): the `Citation of record` column carries ASS keys too, and must not print one raw beside a formatted AAS one. */
  const refOf = citeKey;
  p('### Pages two matched acts cite, withheld');
  p();
  if (result.sharedPages.length === 0) {
    p('None: every page two matched documents of the era cite is curated in `ACTA_SHARED_PAGES` with the volume page quoted, and');
    // The key's volume may carry a part (`AAS:75-I:877`): the year is the volume's, part dropped.
    // An `ASS:` key names an ASS volume, whose number is no AAS year: those rows are the ASS
    // report's (tools/ass-volumes-report.ts), and counting them here would put ASS 33 in 1941.
    const n = Object.keys(ACTA_SHARED_PAGES).filter((k) => k.startsWith('AAS:')).filter((k) => { const y = Number(k.split(':')[1]!.replace(/-I+$/, '')) + 1908; return sampleKeys.some((sk) => Number(sk.slice(0, 4)) === y); }).length;
    p(`invariant 25 admits exactly those pairs (${n} page${n === 1 ? '' : 's'} of the era).`);
  } else {
    p('One page opens one act (invariant 25): where two matched documents would cite a page `ACTA_SHARED_PAGES` does not list, the');
    p('join writes neither reference (match.ts, `sharedPages`), as the creator holds a created record on such a page. Each page below was');
    p('read in the volume and prints one act; the other act\'s true page is named for a row of `ACTA_PAGE_CORRECTIONS`.');
    p();
    p('| Page | Documents withheld | Entries | Read in the volume |');
    p('|---|---|---|---|');
    const READ: Record<string, string> = {
      'AAS:76:946': 'p. 946 opens *Ex quo Christus* (Portus Blairensis, 22 June 1984); Cabinda\'s *Catholicae prosperitas* (2 July 1984) opens at p. 947 -- the index\'s `946` for it is the OCR\'s',
      'AAS:82:43': 'p. 43 opens *Inter sacras aedes* (Ouidah, 9 November 1989); *Fidelem populum* (Bata, 10 October 1989) opens at p. 42 -- the index\'s `43` for it is the OCR\'s or the index\'s',
    };
    for (const sp of result.sharedPages) p(`| ${refOf(sp.page)} | ${sp.matches.map((m) => `\`${m.documentId}\``).join(', ')} | ${sp.matches.map((m) => `${cite(m.entry)}: ${label(m.entry)}`).join('; ')} | ${md(READ[sp.page] ?? '—')} |`);
  }
  p();
  p('### Acts the Acta print twice');
  p();
  // The table is phase 2b-ii-c's (spec §9): its report lists every row; the others list the rows that touch their sources.
  // A row is the era's when either printing falls in one of its years. Only an `AAS:` reference
  // carries a year in its volume number: an `ASS:` citation of record (ASS 41 (1908), phase 2c-i)
  // would otherwise be read as AAS 41 (1949) and put the row in the wrong era's table.
  const rows = Object.entries(ACTA_REPRINTS).filter(([k, row]) => eraKey === '1979-2014' || [k, row.citationOf].filter((ref) => ref.startsWith('AAS:')).some((ref) => { const y = Number(ref.split(':')[1]) + 1908; return sampleKeys.some((sk) => Number(sk.slice(0, 4)) === y); }));
  if (rows.length === 0) p('None among the era\'s sources.');
  else {
    p('The citation of record is the first printing unless the volume marks the later as a correction (`ACTA_REPRINTS`, curation.ts, where');
    p('each row quotes what the fascicles print); the later printing\'s entry is a *reprint*, neither a claim nor a record.');
    p();
    p('| Later printing | Citation of record | Kind | Index lines |');
    p('|---|---|---|---|');
    for (const [k, row] of rows) p(`| ${refOf(k)} | ${refOf(row.citationOf)} | ${row.kind} | ${row.indexLines.map((l) => `\`${md(l).replace(/\`/g, "'")}\``).join(' — ')} |`);
    if (result.reprints.length) p(`\nEntries of the era so held: ${result.reprints.map((e) => `${cite(e)} (${label(e)})`).join('; ')}.`);
  }
  p();
  p('### Matches a curated reference displaces');
  p();
  p('A row of `ACTA_CURATED_REFERENCES` (curation.ts) that names the match it supersedes, with the evidence that the matched entry is');
  p('not the act\'s citation of record (controller ruling 15): the match is neither a claim nor a record, and the document cites the row\'s page.');
  if (result.superseded.length === 0) p('None among the era\'s sources.');
  else {
    const rowOf = (m: ActaMatch) => ACTA_CURATED_REFERENCES[m.documentId]!;
    p(`Entries of the era so superseded: ${result.superseded.map((m) => `${cite(m.entry)} (${label(m.entry)}, \`${m.documentId}\`; the citation of record is ${citeRef(rowOf(m).acta)} by ACTA_CURATED_REFERENCES)`).join('; ')}.`);
  }
  p();
  p('### Pages the index prints wrongly, corrected');
  p();
  p('A row of `ACTA_PAGE_CORRECTIONS` (curation.ts) replaces the page an index line prints -- the OCR\'s digit, or the index\'s own slip --');
  p('with the page the volume opens the act at, both read; the entry is matched, created and checked for a shared page at the act\'s page.');
  p('The date is the one the entry is matched and created at, an `ACTA_INDEX_CORRECTIONS` row\'s where one re-dates the line.');
  // The date the entry is matched and created at: an ACTA_INDEX_CORRECTIONS row's, where one re-dates it (PR #83's review:
  // AAS 80 (1988) 1346, printed 25 February, the act's 25 March), as the allocution tables give it.
  const corrected = correctedEntries(entries).filter((e) => e.pageSource === 'corrected');
  if (corrected.length === 0) p('None among the era\'s sources.');
  else {
    p();
    p('| Reference | Printed | Pope | Date | Category | Entry |');
    p('|---|---|---|---|---|---|');
    for (const e of corrected) p(`| ${cite(e)} | ${e.printedPage} | ${e.pope} | ${e.date} | ${categoryForHeading(e.category)?.id ?? e.category} | ${label(e)} |`);
  }
}
p();

// 6. Unmatched
p('## 6. Unmatched entries in harvested, partly harvested and create-only categories');
p();
const groups = new Map<string, ActaUnmatched[]>();
for (const u of result.unmatched) {
  const k = `${sourceKeyOf(u.entry)} · ${catId(u.entry)}`;
  groups.set(k, [...(groups.get(k) ?? []), u]);
}
for (const [k, us] of groups) {
  p(`<details><summary><b>${k}</b> — ${us.length} unmatched</summary>`);
  p();
  p('| Reference | Pope | Date | Entry | Belief |');
  p('|---|---|---|---|---|');
  for (const u of us) {
    p(`| ${cite(u.entry)} | ${u.entry.pope} | ${u.entry.date} | ${label(u.entry)}${u.entry.description && u.entry.incipit !== null ? ` — ${md(u.entry.description.slice(0, 90))}` : ''} | ${md(belief(u))} |`);
  }
  p();
  p('</details>');
  p();
}

// 7. Entries dated more than a year before the volume
p('## 7. Entries dated more than a year before the volume');
p();
p('| Reference | Pope | Date | Category | Entry | Outcome |');
p('|---|---|---|---|---|---|');
// The matcher and the creator carry the entry as the curated corrections re-date it
// (match.ts, `correctedEntries`), a copy of the parser's: the outcome is looked up by what
// identifies the entry across the copy -- source, page and the index line.
const sameEntry = (a: ActaEntry, b: ActaEntry): boolean => a.year === b.year && a.part === b.part && a.page === b.page && a.raw === b.raw;
const outcome = (e: ActaEntry): string => {
  const m = result.matches.find((x) => sameEntry(x.entry, e));
  if (m) return `matched \`${m.documentId}\` (${m.by})`;
  const c = creation.created.find((x) => sameEntry(x.entry, e));
  if (c) return `created \`${dataIdOf(c.record)}\``;
  const h = creation.held.find((x) => sameEntry(x.entry, e));
  if (h) return `held (${h.reason})`;
  return result.unmatched.some((u) => sameEntry(u.entry, e)) ? 'unmatched' : 'not attempted';
};
// The title is part of the key: two letters of one day can share a page (AAS 68 (1976) 256, ACTA_SHARED_PAGES).
const bornKey = (d: DocumentRecord) => `${d.issuerId}|${d.date}|${d.acta!.series}:${d.acta!.volume}${d.acta!.part ?? ''}:${d.acta!.page}|${d.title}`;
const bornByKey = new Map(bornInData.map((d) => [bornKey(d), d]));
function dataIdOf(d: DocumentRecord): string { return bornByKey.get(bornKey(d))?.id ?? d.id; }
// The date is the entry's as the join reads it: a curated correction's where one applies
// (the nine letters of AAS 9-I (1917) 57-69 the OCR dates 1910 are 1916's, and stay listed
// here as acts printed a year late), the index's otherwise.
for (const s of SAMPLE) {
  for (const e of correctedEntries(entriesOf(s.key)).filter((e) => Number(e.date.slice(0, 4)) < s.year - 1)) {
    p(`| ${cite(e)} | ${e.pope} | ${e.date} | ${catId(e)} | ${label(e)} | ${outcome(e)} |`);
  }
}
p();

// 8. Created
p('## 8. Created from the Acta');
p();
{
  // The id, the place and, on the records whose reference WITH_ANGELUS names, the `with-angelus` characteristic are set
  // aside: the passes after creation write them. A marker on any other record stays a field difference.
  const normalised = (d: DocumentRecord, enriched = false): string => { const { id: _id, place: _place, ...rest } = withoutHomilyJoin(enriched ? d : withoutPostCreationEnrichment(d)); return sortedJson(rest); };
  const fromCreator = new Map(creation.created.map((c) => [bornKey(c.record), c.record]));
  const onlyData = bornInData.filter((d) => !fromCreator.has(bornKey(d))).map((d) => d.id);
  const onlyCreator = creation.created.filter((c) => !bornByKey.has(bornKey(c.record))).map((c) => c.record.id);
  const differing = bornInData.filter((d) => { const c = fromCreator.get(bornKey(d)); return c !== undefined && normalised(c) !== normalised(d); }).map((d) => d.id);
  // Expected enrichment: a record that differs from the creator's only by the `with-angelus` the harvest adds after creation.
  const enriched = bornInData.filter((d) => { const c = fromCreator.get(bornKey(d)); return c !== undefined && normalised(c) === normalised(d) && normalised(c, true) !== normalised(d, true); }).map((d) => d.id);
  p(`The data carries **${bornInData.length}** AAS-only records from the era and the creator, re-run here over the shelf records, produces **${creation.created.length}**`
    + (onlyData.length === 0 && onlyCreator.length === 0 && differing.length === 0
      ? ' — the same set, entry for entry, and the same records field for field (ids aside, which the collision and ordinal passes assign, places, which the places pass writes after them, the shelf page the homilies cross-match writes (`source.shelfUrl`, `shelfLanguages`, `shelfTitle`, `shelfRetrieved` and `homilies` in `alsoShelvedAs`) after them, and the `with-angelus` characteristic, which the harvest adds after creation).'
      : ` — **not the same**: only in the data ${onlyData.map((id) => `\`${id}\``).join(', ') || '—'}; only from the creator ${onlyCreator.map((id) => `\`${id}\``).join(', ') || '—'}; differing ${differing.map((id) => `\`${id}\``).join(', ') || '—'}.`)
    + (enriched.length === 0 ? '' : ` Expected enrichment, not a mismatch: ${enriched.length === 1 ? 'one record carries' : `${enriched.length} records carry`} the \`with-angelus\` characteristic the harvest adds after creation (WITH_ANGELUS): ${enriched.map((id) => `\`${id}\``).join(', ')}.`));
  p();
  p('Each record carries `source.url` = the whole-volume PDF for a volume source and `null` for an index PDF (spec 2a §4), the');
  p('fixture\'s `retrieved` date, `source.shelf` `aas/{year}`, and `acta.part` for a double volume (`"I"` for 1917).');
  p();
  p(`| Category | ${sampleKeys.join(' | ')} | Total |`);
  p(`|---|${sampleKeys.map(() => '---').join('|')}|---|`);
  const cats = [...new Set(creation.created.map((c) => catId(c.entry)))];
  for (const c of ACTA_CATEGORIES.filter((c) => cats.includes(c.id))) {
    const ns = sampleKeys.map((k) => creation.created.filter((x) => sourceKeyOf(x.entry) === k && catId(x.entry) === c.id).length);
    p(`| ${c.id} | ${ns.join(' | ')} | ${ns.reduce((a, b) => a + b, 0)} |`);
  }
  const ns = sampleKeys.map((k) => creation.created.filter((x) => sourceKeyOf(x.entry) === k).length);
  p(`| **Total** | ${ns.map((n) => `**${n}**`).join(' | ')} | **${ns.reduce((a, b) => a + b, 0)}** |`);
  p();
  const byClass = new Map<string, number>();
  for (const c of creation.created) byClass.set(cls({ genre: c.record.genre, characteristics: c.record.characteristics ?? [] }), (byClass.get(cls({ genre: c.record.genre, characteristics: c.record.characteristics ?? [] })) ?? 0) + 1);
  p('By class: ' + [...byClass].sort().map(([k, n]) => `${k} ${n}`).join('; ') + '. Provisional (no incipit read): '
    + creation.created.filter((c) => c.record.idStatus === 'provisional').length + '.');
  p();
  const constitutions = creation.created.filter((c) => c.record.characteristics?.includes('apostolic-constitution'));
  const spec = constitutions.filter((c) => /conditur|erigitur|dismembrat|extollitur|constituitur|evehitur|attollitur/.test(c.record.title));
  p(`**Circumscription material.** Of the ${constitutions.length} AAS-born constitutions of the era, the index describes ${spec.length} with an erection or elevation`);
  p('verb (*conditur*, *erigitur*, *constituitur*, *dismembrato*, *evehitur*, *attollitur*, *extollitur*); none carries `keywords` or `actKind` (spec 2a §4).');
  p();
  p('### Shelf ids re-minted by densification');
  p();
  const copies = docs.map((d) => ({ ...d }));
  assignProvisionalOrdinals(copies);
  const changed = copies.map((c, i) => [docs[i]!.id, c.id] as const).filter(([a, b]) => a !== b);
  const shared = bornInDataAll.filter((b) => b.idStatus === 'provisional'
    && docs.some((d) => d.idStatus === 'provisional' && bareProvisionalId(d.id) === bareProvisionalId(b.id)));
  if (changed.length === 0 && shared.length === 0) {
    p('**None.** No AAS-only provisional record shares an ordinal group (issuer, genre, date) with a shelf provisional record, and');
    p('the shelf\'s ordinals are what a pass over the shelf records alone assigns; no minted shelf id gained a full-date suffix.');
  } else {
    p('| Shelf id in the data | Without the AAS-only records |');
    p('|---|---|');
    for (const [a, b] of changed) p(`| \`${a}\` | \`${b}\` |`);
    if (shared.length) p('\nAAS-only records sharing an ordinal group with a shelf record: ' + shared.map((d) => `\`${d.id}\``).join(', ') + '.');
  }
  p();
  p('### Every created record, with the index line it rests on');
  p();
  for (const k of sampleKeys) {
    const cs = creation.created.filter((c) => sourceKeyOf(c.entry) === k);
    if (cs.length === 0) continue;
    p(`<details><summary><b>${k}</b> — ${cs.length} created</summary>`);
    p();
    p('| Reference | Category | Id | Title | Index line | Note |');
    p('|---|---|---|---|---|---|');
    for (const c of cs) {
      p(`| ${cite(c.entry)}${pageSuffix(c.entry)} | ${catId(c.entry)} | \`${dataIdOf(c.record)}\`${c.record.idStatus === 'provisional' ? ' †' : ''} | ${md(c.record.title)} | \`${md(c.entry.raw).replace(/`/g, '\'')}\` | ${md(c.notes.join('; '))} |`);
    }
    p();
    p('</details>');
    p();
  }
  p('† A provisional id (no incipit read from the index); the id is as the data carries it, after the collision and ordinal passes.');
  p();
}

// 9. Held
p('## 9. Held');
p();
const HOLD_LABELS: Record<HoldReason, string> = {
  'not-created-category': 'Category not created from the Acta',
  'pope-not-harvested': 'Pope not harvested',
  'date-before-pontificate': 'Date before the pontificate',
  'ambiguous': 'Ambiguous (§5)',
  'claimed-twice': 'Claimed twice (§5)',
  'unresolvable-date': 'Unresolvable date (month-only)',
  'curated': 'Curated hold (ACTA_HOLDS)',
  'class-mismatch': 'Guard: class mismatch',
  'possible-identity': 'Guard: possible identity',
  'near-miss': 'Guard: near-miss',
  'same-incipit-elsewhere': 'Guard: same incipit elsewhere',
  'id-collision': 'Id collision',
  'ocr-damaged': 'OCR-damaged incipit or toponym',
  'fused-entry': 'An address read across two index entries (a second date or a page inside its text): awaits a curated split',
  'page-shared': 'Page cited by another act (invariant 25)',
  'reprint': 'Printed more than once, or cited at more than one page: the citation of record is the other printing or awaits an ACTA_REPRINTS row',
  'series-not-created': 'A conciliar constitution the Acta Sanctae Sedis print: joined to the council\'s record, never created from the gazette',
  'incipit-suspect': 'An Acta Sanctae Sedis entry whose two-word incipit fails the sanity guard, or is held by name (ASS_INCIPIT_HOLDS): a reading of the store must settle the text',
  'date-suspect': 'An Acta Sanctae Sedis entry whose date falls outside the pontifical year its own dateline names: a reading of the store must settle it',
  'itinera-rule': 'An *Itinera Apostolica* line whose own words name no act of one class (itineraClass): awaits a curated row',
  'listed-twice': 'An *Itinera Apostolica* or synod line an address category lists at its date and page: the act indexed twice, its entry there kept',
  'synod-rule': "A synod line naming the Pope as the act's author whose words name no act of one class (synodClass; the owner's ruling 1 of 2026-12-28)",
  'synod-issued': 'An act the synod issued, not the Pope (synodClass), that no ACTA_SYNOD_ACTS row creates under its synod (the owner\'s ruling of 2026-12-28 on synod issuers)',
};
{
  const byReason = new Map<HoldReason, ActaHoldRow[]>();
  for (const h of creation.held) byReason.set(h.reason, [...(byReason.get(h.reason) ?? []), h]);
  p('| Reason | Held | Of which per source |');
  p('|---|---|---|');
  for (const reason of Object.keys(HOLD_LABELS) as HoldReason[]) {
    const hs = byReason.get(reason) ?? [];
    if (hs.length === 0) continue;
    const per = new Map<string, number>();
    for (const h of hs) per.set(sourceKeyOf(h.entry), (per.get(sourceKeyOf(h.entry)) ?? 0) + 1);
    p(`| ${HOLD_LABELS[reason]} | ${hs.length} | ${[...per].map(([k, n]) => `${k} ${n}`).join('; ')} |`);
  }
  p(`| **Total** | **${creation.held.length}** | |`);
  // The entries the recovery left without a page (spec §10.3.4) never reach the join or the
  // creator, so they are outside the creator's total: listed here with the sidecar's reason,
  // for the sources that have a sidecar (the others' pageless entries are §3's defects alone).
  const pageless = sampleKeys.filter((k) => sidecars.has(k)).flatMap((k) => (parsedAll.get(k)?.pageless ?? []).map((e) => [k, e] as const));
  if (pageless.length > 0) {
    const per = new Map<string, number>();
    for (const [k] of pageless) per.set(k, (per.get(k) ?? 0) + 1);
    p(`| Page not recovered (§1b; outside the total: never reached the join) | ${pageless.length} | ${[...per].map(([k, n]) => `${k} ${n}`).join('; ')} |`);
  }
  p();
  for (const reason of Object.keys(HOLD_LABELS) as HoldReason[]) {
    const hs = byReason.get(reason) ?? [];
    if (hs.length === 0) continue;
    p(`<details><summary><b>${HOLD_LABELS[reason]}</b> — ${hs.length}</summary>`);
    p();
    p('| Reference | Pope | Date | Category | Entry | Candidates | Note |');
    p('|---|---|---|---|---|---|---|');
    for (const h of hs) {
      p(`| ${cite(h.entry)} | ${h.entry.pope} | ${h.entry.date} | ${catId(h.entry)} | ${label(h.entry)} | ${h.candidates.length ? candidateList(h.candidates) : '—'} | ${md(h.note)} |`);
    }
    p();
    p('</details>');
    p();
  }
  if (pageless.length > 0) {
    const REASONS: Record<string, string> = {
      'no-incipit': 'no incipit: the index describes the act without one',
      none: 'no hit: the incipit was not found in the volume body',
      several: 'several hits, no dating formula to settle them',
      'outside-runs': "hits outside the category's runs of the Index generalis",
      'header-mismatch': 'the running header of the page found contradicts its number',
      claimants: 'the page was given to, or is held by, another entry of the same category and incipit',
    };
    p(`<details><summary><b>Page not recovered</b> — ${pageless.length}</summary>`);
    p();
    p('| Reference | Pope | Date | Category | Entry | Reason (sidecar) | Candidates |');
    p('|---|---|---|---|---|---|---|');
    for (const [k, e] of pageless) {
      const row = sidecars.get(k)?.unrecovered.find((u) => u.key === pagelessKey(e));
      const s = actaSource(k)!;
      p(`| AAS ${s.volume}${s.part ? `-${s.part}` : ''} (${s.year}) — | ${e.pope} | ${e.date} | ${catId(e)} | ${label(e)}${e.description && e.incipit !== null ? ` — ${md(e.description.slice(0, 90))}` : ''} | ${row ? REASONS[row.reason] ?? row.reason : 'not in the sidecar'} | ${row?.candidates?.length ? row.candidates.join(', ') : '—'} |`);
    }
    p();
    p('</details>');
    p();
  }
}

// 10. Before and after
p('## 10. Documents before and after');
p();
p('The shelf records (before) and the shelf records with every AAS-only document the data carries (after), per pope of the');
p('era and in total; the AAS-only records of every other era are in the *after* column too, so the totals are the registry\'s.');
p();
p('| Issuer | Shelf records | AAS-only records | Of which from this era | After |');
p('|---|---|---|---|---|');
{
  // The popes of the AAS: those an AAS source prints a part heading for. ACTA_POPES also
  // names the ASS's Pius IX and Leo XIII (phase 2c-i), who have no AAS-only record.
  // The creator runs over every source, the ASS's too (as the harvest does): the AAS entries name these popes.
  const aasIssuers = new Set(allEntries.filter((e) => e.series !== 'ASS').map((e) => POPE_ISSUERS[e.pope]));
  const issuers = [...new Set([...ACTA_POPES.map((x) => x.issuerId)])].filter((id) => aasIssuers.has(id));
  let tb = 0, ta = 0, ts = 0;
  for (const issuer of issuers) {
    const before = docs.filter((d) => d.issuerId === issuer).length;
    const born = bornInDataAll.filter((d) => d.issuerId === issuer).length;
    const fromSample = bornInData.filter((d) => d.issuerId === issuer).length;
    if (before + born === 0) continue;
    tb += before; ta += born; ts += fromSample;
    p(`| \`${issuer}\` | ${before} | ${born} | ${fromSample} | ${before + born} |`);
  }
  p(`| **Popes of the AAS** | **${tb}** | **${ta}** | **${ts}** | **${tb + ta}** |`);
  // The shelf records of every issuer the registry has, so the registry total is the file's.
  p(`| **Registry** | **${docs.length}** | **${bornInDataAll.length}** | **${bornInData.length}** | **${allDocs.length}** |`);
  // A synod's own acts (issuerType `synod`) are AAS-only records of no pope: in the registry row, not the popes' (PR #88's second review).
  const synodBorn = bornInDataAll.filter((d) => d.issuerType === 'synod');
  if (synodBorn.length > 0) {
    p();
    p(`The registry row also counts the ${synodBorn.length} AAS-only records of the synods (\`syn:\`, ${new Set(synodBorn.map((d) => d.issuerId)).size} synods), issued by no pope${bornInData.some((d) => d.issuerType === 'synod') ? `, ${bornInData.filter((d) => d.issuerType === 'synod').length} of them from this era` : ''}.`);
  }
  // The ASS-born documents (ASS-born documents spec §6) are in the file's total, and in no
  // column: no AAS source prints them.
  const assBorn = allDocs.filter((d) => isAssShelf(d.source?.shelf)).length;
  if (assBorn > 0) {
    p();
    p(`The registry total also counts the ${assBorn} documents created from the *Acta Sanctae Sedis* (\`ass/{year}\`), which no AAS source prints.`);
  }
}
p();

// 11. Docs without entries
p('## 11. Documents of the era\'s popes with no AAS entry');
p();
p('Harvested shelf documents of each source\'s popes dated in the volume year that carry no `acta`, per genre class; the');
p('formal genres are listed. A December act belongs to the next volume; an act whose index line the OCR damaged is in §3;');
p('a class the index files under a category the join does not attempt is counted in §3 and §13; one the index files under a');
p('create-only category (homilies, sermons, allocutions) the join matches by a curated row alone, and the creator\'s guards decide (§8, §9).');
p();
for (const s of SAMPLE) {
  const ds = docsWithoutEntry(s.key);
  const byGenre = new Map<string, number>();
  for (const d of ds) byGenre.set(cls({ genre: d.genre, characteristics: d.characteristics ?? [] }), (byGenre.get(cls({ genre: d.genre, characteristics: d.characteristics ?? [] })) ?? 0) + 1);
  const listed = ds.filter((d) => FORMAL.has(d.genre ?? '')).length;
  p(`<details><summary><b>${s.key}</b> — ${ds.length} without an entry (${[...byGenre].sort((a, b) => b[1] - a[1]).map(([k, n]) => `${k} ${n}`).join('; ') || '—'}); ${listed} of the formal genres listed</summary>`);
  p();
  p('| Document | Date | Class | Index entries on this date | Reading |');
  p('|---|---|---|---|---|');
  for (const d of ds.filter((d) => FORMAL.has(d.genre ?? '')).sort((a, b) => a.date < b.date ? -1 : a.date > b.date ? 1 : a.id < b.id ? -1 : 1)) {
    const same = entriesByDate.get(d.date) ?? [];
    const sameTxt = same.length ? same.map((e) => `${catId(e)} (${cite(e)}: ${label(e)})`).join('; ') : '—';
    const reading = noEntryReading(d, s.key).text;
    p(`| \`${d.id}\` | ${d.date} | ${cls({ genre: d.genre, characteristics: d.characteristics ?? [] })} | ${md(sameTxt)} | ${md(reading)} |`);
  }
  p();
  p('</details>');
  p();
}

// 12. Every match
p('## 12. Every match, with the index line it rests on');
p();
for (const k of sampleKeys) {
  const ms = result.matches.filter((m) => sourceKeyOf(m.entry) === k);
  p(`<details><summary><b>${k}</b> — ${ms.length} matched</summary>`);
  p();
  p('| Reference | Category | Document | By | Index line |');
  p('|---|---|---|---|---|');
  for (const m of ms) p(`| ${cite(m.entry)}${pageSuffix(m.entry)} | ${catId(m.entry)} | \`${m.documentId}\` | ${m.by} | \`${md(m.entry.raw).replace(/`/g, '\'')}\` |`);
  p();
  p('</details>');
  p();
}

// 13. Non-harvested counts and the #27 evidence
p('## 13. Non-harvested categories, and the evidence for #27');
p();
p(`| Category | Registry | ${sampleKeys.join(' | ')} | Total |`);
p(`|---|---|${sampleKeys.map(() => '---').join('|')}|---|`);
for (const c of ACTA_CATEGORIES.filter((c) => c.harvested === 'no' || c.id === 'Nuntii radiophonici')) {
  const ns = sampleKeys.map((k) => entriesOf(k).filter((e) => cat(e)?.id === c.id).length);
  if (ns.every((n) => n === 0)) continue;
  p(`| ${c.id}${c.createOnly === true ? ' (create-only: attempted, §2; created, §8)' : ''} | ${c.classes.length ? c.classes.map((k) => `\`${k.genre}\``).join(', ') : '—'} | ${ns.join(' | ')} | ${ns.reduce((a, b) => a + b, 0)} |`);
}
p();
{
  const radio = entries.filter((e) => cat(e)?.id === 'Nuntii radiophonici');
  const matchedRadio = result.matches.filter((m) => cat(m.entry)?.id === 'Nuntii radiophonici');
  const firstPope = eraKey === '1959-1977' ? 'Ioannes XXIII' : eraKey === '1979-2014' ? 'Ioannes Paulus II' : 'Pius XII';
  const first = radio.filter((e) => e.pope === firstPope).sort((a, b) => a.date < b.date ? -1 : 1)[0];
  for (const line of ERA.radioProse({ radio: radio.length, matched: matchedRadio.map((m) => m.documentId), first: first ? `${label(first)}, ${first.date}, ${cite(first)}` : '—' })) p(line);
}
p();
process.stdout.write(out.join('\n') + '\n');
void POPES;
