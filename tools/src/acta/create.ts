/**
 * AAS-only documents (AAS-only documents spec, phase 2a of #25): the acts the *Acta
 * Apostolicae Sedis* chronological index names in a category the registry harvests, and
 * which the vatican.va shelves lack, become documents of their own -- id minted from the
 * *Acta* incipit by the shelf's rule, title the index's own entry, `source.shelf`
 * `aas/{year}`, `acta` set -- and everything the rules cannot evidence is **held** with a
 * reason and the candidate ids, for the report.
 *
 * An entry becomes a document when all of §2 holds:
 *  1. its category is one the registry creates from the *Acta* (CREATED_CATEGORIES: the
 *     category maps to one genre class);
 *  2. the pope is one the registry harvests (pontiffs.ts) and the date falls in his
 *     pontificate -- the shelf is accessory and gates nothing (#72): the taxonomy gives
 *     the class, and the duplicate guard below answers whether the act is registered;
 *  3. the join found no match and the entry is not ambiguous, nor one of two claiming a
 *     document;
 *  4. the duplicate guard (§3) finds nothing;
 *  5. the date resolves (after the curated corrections the matcher applies).
 *
 * The duplicate guard is deliberately wider than the matcher: a false negative of the join
 * must not become a second record of an act the shelf already holds, and the shelf is
 * known to disagree with the *Acta* about class -- vatican.va files canonisation decretals
 * on apost_letters as *Lettera Decretale* and three motu proprio on apost_letters alone
 * (discussion #30) -- so *possible identity* looks at every incipit-less record of the
 * pope on the date, whatever its genre, and *same incipit elsewhere* at every record of
 * the genre or of the year. Measured on 2026-09-12 (PR body): the wider reading holds
 * the decretals vatican.va filed as apostolic letters, which a same-class guard would
 * have created twice. A hold is cheap to release by hand; a duplicate is not.
 */
import { slugify } from '../slug.js';
import { mintId, mintProvisionalId, parseId } from '../ids.js';
import { POPES } from '../mappings/pontiffs.js';
import { categoryForHeading, type ActaCategory, type GenreClass } from './categories.js';
import {
  ACTA_ADDRESS_INCIPITS, ACTA_CREATE_AS, ACTA_CURATED_ENTRIES, ACTA_DISTINCT, ACTA_HOLDS, ACTA_INDEX_CORRECTIONS, ACTA_REPRINTS, ACTA_SHARED_PAGES, ASS_DISTINCT, ASS_INCIPIT_HOLDS, ASS_TITLES,
  curationKey, overrideKey, type ActaDistinctRow, type AddressIncipitRow, type AssDistinctRow, type AssTitleRow, type SynodActRow,
  ACTA_DOSSIER_ACTS, ACTA_COMMON_DECLARATIONS, type DossierRow, commonDeclarationRow, type CommonDeclarationRow,
} from './curation.js';
import { assIncipit, openingLanguage } from './ass-incipit.js';
import { briefEvidence } from './ass-rulings.js';
import { collisionKey } from '../harvest/collisions.js';
import type { AssEntry } from './ass.js';
import { ACTA_FIXTURES_RETRIEVED, citeKey, citeRef, sourceOfEntry } from './join.js';
import {
  POPE_ISSUERS, incipitAgrees, incipitSlug, isMonthOnly, shiftDate, titleHasToponym, type ActaCandidate, type ActaMatchResult,
} from './match.js';
import { ACTA_POPES } from './popes.js';
import { pagelessKey } from './recover.js';
import type { ActaEntry } from './index.js';
import type { DocumentRecord } from '../types.js';
import { indexPins, loadActaPins, pinKey, type ActaPin } from './pins.js';
import { ADDRESS_CATEGORIES, addressIncipit, addressRuled, createAsRow, ITINERA, ITINERA_UNREAD, itineraClass, SYNOD, synodActRow, synodClass } from './address.js';

import { ACTA_SHELF_PREFIX, ASS_SHELF_PREFIX, actaShelf, assShelf, isAasShelf, isAssShelf, isActaShelf } from './shelves.js';
export { ACTA_SHELF_PREFIX, ASS_SHELF_PREFIX, actaShelf, assShelf, isAasShelf, isAssShelf, isActaShelf } from './shelves.js';

/** Where the three categories the shelf gate held (#72) are measured: every count is the report's, none is typed here. */
const UNGATED_REPORT = 'docs/superpowers/reports/2026-12-24-aas-ungated.md';
/** Where the homilies, sermons and allocutions are measured (homilies and addresses spec §5.3): every count is the report's. */
const ADDRESSES_REPORT = 'docs/superpowers/reports/2026-12-26-acta-addresses.md';
/** The Brevia row's measurement (ASS-born documents, Task 9, 2026-12-23, over the 41 ASS volumes). */
const BRIEFS_NOTE = '127 ASS entries 1865-1908: 13 matched to a shelf record, 94 created, 20 held by the guards; no AAS index prints the heading';

/**
 * The categories created from the *Acta*, each with the vatican.va shelf(s) that harvest
 * its class -- informational only, since no shelf gates creation (#72) -- and the
 * measurement behind the decision. A
 * harvested category absent from this table is held as `not-created-category`, with the
 * reason in NOT_CREATED.
 */
export const CREATED_CATEGORIES: Readonly<Record<string, { shelves: readonly string[]; note: string }>> = {
  'Litterae Encyclicae': { shelves: ['encyclicals'], note: 'every entry 2015-2024 matched; nothing to create' },
  'Adhortationes Apostolicae': { shelves: ['apost_exhortations'], note: 'every entry 2015-2024 matched; nothing to create' },
  'Constitutiones Apostolicae': {
    shelves: ['apost_constitutions', 'apost-constitutions'],
    note: '117 entries 2015-2024 against 49 on the Francis apost_constitutions shelf (phase-1 report §1)',
  },
  'Litterae Apostolicae Motu proprio datae': {
    shelves: ['motu_proprio'],
    note: '58 entries 2015-2024; the four unmatched are the discussion #30 acts and one index misprint',
  },
  'Litterae Apostolicae': {
    shelves: ['apost_letters'],
    note: '206 entries 2015-2024 against 59 plain letters on the Francis apost_letters shelf (phase-1 report §1)',
  },
  // The bull class (papal-bull without apostolic-constitution): categories.ts marks these
  // three `partly`, because the Francis bulls shelf carries only the two bulls of
  // indiction. Decided with a count (spec §2.1): 63 *Litterae Decretales* and 4 *sub
  // plumbo* letters 2015-2024, 0 *Bullae*; every one of the 67 is unmatched, and the
  // registry's papal-bull row is the class of act ("a bull of canonization bears
  // neither" characteristic, README Table 1). vatican.va files nine of the decretals on
  // apost_letters as *Lettera Decretale* -- the guard holds those as possible identities,
  // since the shelf records print no incipit -- and the rest nowhere; the bulls shelf is
  // harvested for Francis, so the class is created.
  'Litterae Decretales': {
    shelves: ['bulls'],
    note: '63 entries 2015-2024, none on the bulls shelf; the papal-bull row is the class (README Table 1)',
  },
  'Litterae Apostolicae sub plumbo datae': {
    shelves: ['bulls'],
    note: '6 entries 2015-2024: the two bulls of indiction matched; the four cardinalatial titles of 28 Nov 2020 are on no shelf',
  },
  'Bullae': { shelves: ['bulls'], note: 'anticipated by the phase-1 spec; printed in no index 2015-2024' },
  // Ordinary correspondence (*Epistulae* / *Epistolae*): the letters shelf is harvested
  // for Pius X, Pius XI, Pius XII and John Paul I only, but no shelf gates creation (#72),
  // so every pope's letters are created and the guard decides.
  // Measured on the 2b-i sample (acta volumes spec §5): 1917 (Benedict XV), 1931
  // (Pius XI), 1958 (Pius XII), 1978 (Paul VI, John Paul II and John Paul I);
  // the volumes of 1932-1957 (phase 2b-ii-a) create 437 letters of Pius XI and Pius XII,
  // whose letters shelves carry 32 and 95 records.
  'Epistulae': {
    shelves: ['letters'],
    note: 'the letters shelf is harvested for Pius X, Pius XI, Pius XII and John Paul I (pontiffs.ts); no shelf gates creation (#72), so the letters of every other pope are created too',
  },
  // The three categories the shelf gate held (#72): created for every pope, the duplicate
  // guard deciding, by the owner's ruling on the measurement (2026-12-26). The counts are
  // the ungated report's (§1, "The three categories the gate held"), generated from the data.
  'Epistulae Apostolicae': {
    shelves: ['letters', 'apost_letters'],
    note: `created without a shelf gate (#72, owner 2026-12-26): vatican.va files the class on the letters or the apost_letters shelf, and the guard decides; measured in ${UNGATED_REPORT}`,
  },
  'Litterae pastorales': {
    shelves: ['letters'],
    note: `created without a shelf gate (#72, owner 2026-12-26): the 2010 pastoral letter to the Catholics of Ireland stands on Benedict XVI's year-partitioned letters shelf, not harvested; measured in ${UNGATED_REPORT}`,
  },
  // The owner's ruling of 2026-12-28 (a genre `note`): the one NOTA heading, AAS 116 (2024) 1683.
  'Nota': { shelves: [], note: "the Pope's note on another document, one entry (AAS 116 (2024) 1683, XVII – NOTA); the owner's ruling of 2026-12-28 creating the genre `note`" },
  // The owner's ruling of 2026-12-28 (a genre `common-declaration`): the joint declarations' headings, created by their
  // ACTA_COMMON_DECLARATIONS rows only, since a row names the co-signatories (invariant 28); a line with none is held.
  'Declarationes communes': { shelves: [], note: "the joint declarations the Pope signs with the head of another Church or another body (DECLARATIO COMMUNIS, DECLARATIONES COMMUNES, DECLARATIONES CONIUNCTAE), created by their ACTA_COMMON_DECLARATIONS rows; vatican.va files them among the speeches; the owner's ruling of 2026-12-28 creating the genre `common-declaration`" },
  'Nuntii televisifici': {
    shelves: ['pont-messages'],
    note: `created without a shelf gate (#72, owner 2026-12-26): the video messages stand on the year-partitioned pont-messages shelf, not harvested (#4); measured in ${UNGATED_REPORT}`,
  },
  // The briefs of the ASS (ASS-born documents spec §6.1): printed by the ASS only, whose
  // entries pass no shelf gate (§6.1.1), and no AAS index prints the heading. Measured on 2026-12-23 (BRIEFS_NOTE).
  'Brevia': {
    shelves: ['briefs'],
    note: BRIEFS_NOTE,
  },
  // The homilies, sermons and allocutions (homilies and addresses spec §5.1, owner 2026-12-26):
  // created for every pope and both series, provisional unless ACTA_ADDRESS_INCIPITS names an
  // incipit (addressIncipit), the guards deciding. The join never matches them by class
  // (categories.ts `createOnly`); the shelves are informational only.
  'Homiliae': {
    shelves: ['homilies'],
    note: `created from the Acta, provisional by default (owner 2026-12-26, ruling 1): the homilies shelf is not harvested, and the join matches only by curated row; measured in ${ADDRESSES_REPORT}`,
  },
  'Sermones': {
    shelves: ['speeches'],
    note: `created from the Acta, provisional by default (owner 2026-12-26, ruling 1): the speeches shelf is not harvested beyond Leo XIII, and the join matches only by curated row; measured in ${ADDRESSES_REPORT}`,
  },
  'Allocutiones': {
    shelves: ['speeches'],
    note: `created from the Acta, provisional by default (owner 2026-12-26, ruling 1): the speeches shelf is not harvested beyond Leo XIII, and the join matches only by curated row; measured in ${ADDRESSES_REPORT}`,
  },
  // The two sibling headings the owner ruled in (spec §5.7, ruling D): created as the address
  // categories are. *Itinera Apostolica* follows, by the owner's ruling 4 of 2026-12-26 (below).
  'Concilium Vaticanum II (ritus)': {
    shelves: ['speeches'],
    note: `the addresses of the Council's opening and closing rites, created as discourse-address (owner 2026-12-26, ruling D), provisional by default; measured in ${ADDRESSES_REPORT}`,
  },
  'Sollemnes canonizationes': {
    shelves: ['homilies'],
    note: `the canonisation homilies, created as homily at the page the index cites (owner 2026-12-26, ruling D), provisional by default; measured in ${ADDRESSES_REPORT}`,
  },
  // The journeys (the Acta's deferred addresses spec, ruling 4): one heading for two classes, each
  // line's class read from its words (address.ts, itineraClass); a line that names no act, or both
  // kinds, and a line the address categories list at its date and page, are held.
  'Itinera Apostolica': {
    shelves: ['homilies', 'speeches'],
    note: `the homilies and addresses of the journeys, created where the line names the act (owner 2026-12-26, ruling 4 of the deferred addresses), provisional by default; measured in ${ADDRESSES_REPORT}`,
  },
  // The synod's sections (the owner's ruling 1 of 2026-12-28): the Pope's acts at the synod, read as
  // the journeys are where the line names him as the act's author (address.ts, synodClass); the
  // synod's own acts are created under the synod from ACTA_SYNOD_ACTS (toSynodDocument), held `synod-issued` where no row names them.
  'Synodus Episcoporum': {
    shelves: ['homilies', 'speeches'],
    note: `the Pope's homilies and addresses at the synod, created where the line names him and the act (owner 2026-12-28, ruling 1), provisional by default, as the journeys are (measured in ${ADDRESSES_REPORT}); the synod's own acts created under the synod by ACTA_SYNOD_ACTS (owner 2026-12-28, the synod issuer)`,
  },
};

// The address rule's categories and incipit (ADDRESS_CATEGORIES, addressRuled, addressIncipit)
// live in address.ts, which pins.ts reads too; re-exported here.
export { ADDRESS_CATEGORIES, addressIncipit } from './address.js';

/**
 * Harvested categories deliberately *not* created from the *Acta*, with the reason: each
 * waits for the shelf that carries the class, which is fuller than the *Acta* and brings
 * a URL and a vernacular title (spec §1, the owner's ordering decision).
 */
export const NOT_CREATED: Readonly<Record<string, string>> = {
  // The category maps to two classes (message, urbi-et-orbi) that only the description
  // tells apart, and the occasional messages are on the year-partitioned pont-messages
  // shelf, not harvested (#4).
  'Nuntii': 'occasional messages are on the pont-messages shelf, not harvested (#4); the category maps to two classes',
  // The radio messages of 1931-1978 (categories.ts): the Christmas and Easter Urbi et Orbi
  // among them match the harvested urbi shelves; the rest are occasional messages on no
  // harvested shelf, and the category maps to two classes. The count is #27's evidence.
  'Nuntii radiophonici': 'occasional radio messages are on no harvested shelf; the category maps to two classes; counted for #27 (medium), not applied',
  // One heading, two classes of act (categories.ts): the 2019 joint appeal on Jerusalem
  // is no exhortation, and the 1954 *I rapidi progressi* matched its shelf record.
  'Adhortatio': 'the bare heading covers the 2019 joint appeal on Jerusalem, which is no apostolic exhortation; the 1954 exhortation under it matched the shelf',
  // Pius XII's Lenten addresses to the Roman clergy under a heading that once also
  // covers an apostolic exhortation (*In auspicando super*, matched): the addresses are
  // the speeches class, not harvested, and nothing is minted from the heading.
  // The addresses ACTA_CREATE_AS names are created as discourse-address (owner 2026-12-26); the rest stays held.
  'Hortationes': 'the heading covers the Lenten addresses to the parish priests of Rome (created as discourse-address by ACTA_CREATE_AS rows) beside one apostolic exhortation, which matched the shelf, and a diplomatic message (#4)',
  // One heading for one act (AAS 60 (1968) 836): the Credo of the People of God, which
  // vatican.va files on the motu_proprio shelf and the matcher cites there.
  'Sollemnis professio fidei': 'one heading for one act, the Credo of the People of God (30 June 1968), which the motu_proprio shelf carries and the matcher cites; nothing is minted from the heading',
  // The two dogmatic constitutions of Vatican I (categories.ts, Task 3b): both are ASS
  // entries, held before this table is read (`series-not-created`), and no AAS index prints
  // the heading. A conciliar act is never minted from a gazette in any case -- it is the
  // council's record, which the registry already holds, and the *Acta* reference is joined
  // to it and never creates it (the owner's ruling of 2026-09-26; spec §5).
  'Constitutiones dogmaticae': 'the two conciliar constitutions the ASS prints under Pius IX, joined to the records Vatican I already has and never created: an ASS entry of the heading is held `series-not-created` before this table is read, and no AAS index prints the heading',
};

/**
 * The first day of each pontificate the index names (popes.ts), for the entry the index
 * prints under one pope's part with an earlier act's date in brackets and no pope named
 * (`11 Maii 2018 [2010 Sept. 19] « Admodum fideli »`: Newman's beatification letter,
 * Benedict XVI's), and for the acts of a predecessor a volume reprints.
 */
export const PONTIFICATE_BEGAN: Readonly<Record<string, string>> =
  Object.fromEntries(ACTA_POPES.map((p) => [p.issuerId, p.began]));

export type HoldReason =
  /** §2.1: a harvested category the registry does not create from the *Acta* (NOT_CREATED). */
  | 'not-created-category'
  /** §2.2: the pope heading maps to no harvested issuer. */
  | 'pope-not-harvested'
  /** §2.2: the entry's date precedes the pope's election -- an earlier pontificate's act. */
  | 'date-before-pontificate'
  /** §2.3: several shelf candidates of the class on the date; none evidenced. */
  | 'ambiguous'
  /** §2.3: the entry and another both match one shelf document. */
  | 'claimed-twice'
  /** §2.5: the printed date is not a calendar date -- or the index prints the month only (acta volumes spec §4). */
  | 'unresolvable-date'
  /** §5: an ACTA_HOLDS row. */
  | 'curated'
  /** §3: a same-date record carries the entry's incipit or toponym under another class. */
  | 'class-mismatch'
  /** §3: a same-date record prints no incipit, so cannot be told apart from the entry. */
  | 'possible-identity'
  /** §3: a record of the genre a day off carries the same incipit. */
  | 'near-miss'
  /** §3: a record of the genre, or of the year, carries the same incipit on another date. */
  | 'same-incipit-elsewhere'
  /** Two entries of one date share an incipit; the id scheme has no discriminator beyond the full date. */
  | 'id-collision'
  /** The entry's page is cited by another entry or a matched document: one page opens one act (invariant 25) unless the page is curated as shared. */
  | 'page-shared'
  /** The later printing of an act the *Acta* print twice (ACTA_REPRINTS), or an entry the index cites at two pages that no row settles: the citation of record is one reference. */
  | 'reprint'
  /** The OCR has damaged the incipit or toponym (a stray character, a digit, an unbalanced bracket): the line is not the line as printed. */
  | 'ocr-damaged'
  /** An address the parser read across two index entries (fusedEntry): a second date or a page inside the text. */
  | 'fused-entry'
  /** A conciliar constitution of the ASS (`Constitutiones dogmaticae`): joined to the council's record, never created from a gazette. */
  | 'series-not-created'
  /** An ASS entry whose two-word incipit fails the sanity guard (assIncipitSuspect), or an ASS_INCIPIT_HOLDS row: a reading must settle the text first. */
  | 'incipit-suspect'
  /** An ASS entry whose date falls outside the pontifical year its own dateline names (pontificalYear). */
  | 'date-suspect'
  /** An *Itinera Apostolica* line whose own words name no act of one class (address.ts, itineraClass; ruling 4 of the deferred addresses). */
  | 'itinera-rule'
  /** An *Itinera Apostolica* or synod line that an entry of the address categories lists at its date and page: one act indexed twice, its entry there kept. */
  | 'listed-twice'
  /** A synod line naming the Pope as the act's author whose words name no act of one class (address.ts, synodClass; the owner's ruling 1 of 2026-12-28). */
  | 'synod-rule'
  /** An act the synod issued, not the Pope (address.ts, synodClass), that no ACTA_SYNOD_ACTS row creates under its synod (the owner's ruling of 2026-12-28 on synod issuers). */
  | 'synod-issued';

export interface ActaHoldRow {
  entry: ActaEntry;
  reason: HoldReason;
  /** The shelf records (or, for an id collision, the other entries' references) the hold rests on. */
  candidates: ActaCandidate[];
  note: string;
  /** Set on the holds of the restored shelf gate alone (`legacyGate`), for the ungated report to tell them from the guards'. */
  legacyGate?: true;
}
export interface ActaCreated {
  entry: ActaEntry;
  record: DocumentRecord;
  /** Findings that did not hold the entry but that a reader should see beside it. */
  notes: string[];
}
/**
 * A pinned entry the widened guard (#72) would have held: created all the same, because an
 * existing id is permanent, and listed for the owner. A flagged act that proves to be a
 * duplicate is resolved by a curated ruling, never by the guard on its own.
 */
export interface ActaFlag {
  entry: ActaEntry;
  record: DocumentRecord;
  reason: 'same-incipit-elsewhere' | 'possible-identity';
  note: string;
  candidates: ActaCandidate[];
  /**
   * Every candidate is another pinned record of the run: an audit of the existing *Acta*-born
   * records (two acts may share a stock incipit), not a flag the ungating raised. False where
   * any candidate is a shelf record or a held new entry of the run (the owner's ruling of
   * 2026-12-26: those are reviewed first).
   */
  pinnedOnly: boolean;
}
export interface ActaCreation { created: ActaCreated[]; held: ActaHoldRow[]; flagged: ActaFlag[] }
/**
 * The ungated report's §4.1 (the owner's ruling of 2026-12-26): a flag with any candidate that
 * is a shelf record or a held new entry of the run, reviewed first; the rest, against other
 * pinned records only, are §4.2's audit. Shared by the report and the harvest's warnings.
 */
export const isReviewFirstFlag = (f: ActaFlag): boolean => !f.pinnedOnly;

/**
 * For comparison only (`legacyGate`, the ungated report its only caller): the note that opens
 * every hold the pre-#72 shelf gate makes (each also marked `legacyGate` on the row, which is
 * what the report reads). The gate held an AAS entry whose category's shelves (CREATED_CATEGORIES) none of
 * the pope's harvested shelves carries, and the three categories #72 began creating were
 * NOT_CREATED rows; both are restored, as `not-created-category` holds under this note.
 */
export const LEGACY_GATE_NOTE = 'the shelf gate before #72';
const LEGACY_NOT_CREATED: ReadonlySet<string> = new Set(['Epistulae Apostolicae', 'Litterae pastorales', 'Nuntii televisifici']);
/**
 * For comparison only (`withoutAddresses`, the addresses report its only caller): the note of
 * every hold that run makes of the address categories and the ACTA_CREATE_AS entries.
 */
export const ADDRESSES_OFF_NOTE = 'before the homilies and addresses spec';
/**
 * The opening of the note a released line's record carries (ActaCreated.notes; spec §5.3, plan Task 5):
 * an *Itinera* line the journeys' class rule held, created as a homily because vatican.va's homilies
 * shelf lists the homily of the day (joinHomilies' `releasable`). The note names the shelf page.
 */
export const CORROBORATED_NOTE = "released as a homily: vatican.va's homilies shelf corroborates the line";
/**
 * The opening of the note the in-run guard's possible-identity rule writes (another entry of the
 * run on the date, one of the two printing no incipit): the addresses report tells its holds by it.
 */
export const IN_RUN_DATE_NOTE = 'another entry of the run bears the date on another reference, and one of the two prints no incipit';
/**
 * Whether two entries are one line of the index: the same object, or the same reference, date, heading and
 * raw line (a corroborated row's entry against the run's, the release's two runs reading one match result).
 */
const sameEntry = (a: ActaEntry, b: ActaEntry): boolean => a === b
  || (a.series === b.series && a.volume === b.volume && a.part === b.part && a.page === b.page && a.date === b.date && a.category === b.category && a.raw === b.raw);
/** The internal options of createFromActa: never passed by the harvest. */
export interface ActaCreateOptions {
  /** Restore the shelf gate #72 removed, for tools/aas-ungated-report.ts's comparison. */
  legacyGate?: boolean;
  /** The distinct-acts rows the in-run guard reads (ACTA_DISTINCT by default; a test passes its own). */
  actaDistinct?: Readonly<Record<string, ActaDistinctRow>>;
  /** Hold the address categories and the ACTA_CREATE_AS entries as before, for tools/acta-addresses-report.ts's comparison. */
  withoutAddresses?: boolean;
  /** The curated address incipits addressIncipit reads (ACTA_ADDRESS_INCIPITS by default; a test passes its own). */
  addressIncipits?: Readonly<Record<string, AddressIncipitRow>>;
  /** The curated ASS titles toActaDocument reads (ASS_TITLES by default; a test passes its own). */
  assTitles?: Readonly<Record<string, AssTitleRow>>;
  /** Read the possible-identity rules as before the owner's rule A (spec §5.7), for tools/acta-addresses-report.ts's measure of what the rule releases. */
  withoutRuleA?: boolean;
  /** Read the joint declarations as before the common declarations spec (no ACTA_COMMON_DECLARATIONS route), for the reports that measure an earlier change alone (PR #90's review). */
  withoutDeclarations?: boolean;
  /**
   * The held *Itinera* lines vatican.va's homilies shelf corroborates (joinHomilies' `releasable`, spec
   * §5.3), by curationKey, with the shelf item's page and title: each is created as a `homily` where the
   * journeys' class rule would hold it (`itinera-rule`), every other guard still running. Only the row's
   * own `entry` is released (sameEntry), never another line of the page. A key that ACTA_CURATED_ENTRIES
   * or ACTA_SHARED_PAGES names is never released (Review Focus 4; pinFor).
   */
  corroborated?: ReadonlyMap<string, { url: string; title: string; entry: ActaEntry }>;
}

/** The Acta reference of an Acta-born record (`AAS:56:903`), carried by its candidates; none for a shelf record. */
export const actaRefOf = (d: Pick<DocumentRecord, 'acta' | 'source'>): string | undefined =>
  d.acta !== undefined && isActaShelf(d.source?.shelf) ? `${d.acta.series}:${d.acta.volume}${d.acta.part ? `-${d.acta.part}` : ''}:${d.acta.page}` : undefined;

/**
 * The key a candidate is known by among the records a run writes: its id, date and title (two
 * candidates of one year-form id differ by date, two provisional ones of one date by title), and
 * for an Acta-born one its Acta reference -- so a held year-form twin sharing id, date and title
 * with a kept record (two pages of one day) is not taken for that record (PR #79, CodeRabbit round
 * 4). Takes a candidate (its `actaRef`) or a record (its `acta`, read by actaRefOf).
 */
export const candidateKey = (c: { id: string; date: string; title: string; actaRef?: string } & Partial<Pick<DocumentRecord, 'acta' | 'source'>>): string => {
  const ref = c.actaRef ?? actaRefOf(c);
  return `${c.id}|${c.date}|${c.title}${ref !== undefined ? `|${ref}` : ''}`;
};
/**
 * A hold's candidate that is neither a shelf record nor a created one, given the keys
 * (candidateKey) of the records the run writes: another entry of the run, held, whose id is
 * never minted. The reports mark it HELD_NOT_MINTED_MARK (PR #79): one definition for all of them.
 */
export const heldCandidate = (c: ActaCandidate, written: { has(key: string): boolean }): boolean => !written.has(candidateKey(c));
export const HELD_NOT_MINTED_MARK = '(held, not minted)';

/** A provisional id without its ordinal: genre slug and date (`mag:pius-xi/letter-1930-05-01-2` -> `mag:pius-xi/letter-1930-05-01`). */
const provisionalStem = (id: string): string => id.replace(/(-\d{4}-\d{2}-\d{2})-\d+$/, '$1');

/**
 * Whether the record the creator would make for the entry is the act its reference is
 * pinned as: a minted pin on the reference carries the record's id, or its full-date form;
 * or the record is provisional and the reference carries a provisional pin of the record's
 * genre and date, its ordinal (which the final passes assign) set aside -- a provisional pin
 * protects its reference's ordinal, not whatever act the reference comes to carry (PR #79). Never throws: a shared page with two minted pins the record
 * fits neither of is simply not pinned for it.
 */
export const isPinnedCandidate = (entry: ActaEntry, record: DocumentRecord, pins: Map<string, ActaPin[]>): boolean => {
  const onRef = pins.get(pinKey(entry)) ?? [];
  if (record.idStatus === 'provisional') {
    return onRef.some((p) => p.idStatus === 'provisional' && provisionalStem(p.id) === provisionalStem(record.id));
  }
  const own = new Set([record.id, ...(record.incipit !== undefined ? [mintId(record.issuerId, record.incipit, record.date, { fullDate: true })] : [])]);
  return onRef.some((p) => p.idStatus === 'minted' && own.has(p.id));
};

/**
 * A small-caps toponym as the index prints it: the text layer renders small capitals in
 * mixed case (`VuCArien.`, `de sAnCto petro sulA`, `phIlArChIIs A rAbICIs unItIs`), and
 * the printed form is an initial capital and lower case for each word. Nothing else is
 * repaired: an OCR-split word (`A rAbICIs`) stays split. The volumes print the toponym in
 * full capitals with the vernacular in parentheses (`SANTAREMENSIS (Obidensis)`,
 * `OLOMUCENSIS et Aliarum`, `CONFINIORIS CALIFORNIAE (Pacensis in California Inferiore)`):
 * each word of capitals takes the same initial-capital form and every other word stays
 * as printed.
 */
export function printedToponym(toponym: string): string {
  // The volumes' mixed-case toponym (`De Nan-King seu Nanchinensis`, `Portalegrensis in
  // Brasilia`, `S. Ludovici de Maragnano`) is printed as it stands.
  if (!/[a-z][A-Z]/.test(toponym) && /^[A-ZÀ-Ý]/.test(toponym) && !/[A-Z]{2}/.test(toponym)) return toponym;
  if (/[a-z][A-Z]/.test(toponym) || !/[A-Z]{2}/.test(toponym)) {
    return toponym.toLowerCase().replace(/(^|[\s–-])(\p{L})/gu, (_, sep: string, c: string) => sep + c.toUpperCase());
  }
  return toponym.replace(/\p{Lu}[\p{Lu}.'’-]+/gu, (w) =>
    w.charAt(0) + w.slice(1).toLowerCase().replace(/([-–])(\p{L})/gu, (_, h: string, c: string) => h + c.toUpperCase()));
}

/**
 * The document's title: the index entry as printed after the date (spec §4) -- the
 * incipit, in its guillemets where the index prints them, a full stop, the description;
 * a toponym in the index's small capitals with the colon or full stop that follows it;
 * a bare description where the entry prints neither.
 */
export function actaTitle(entry: ActaEntry): string {
  const description = entry.description.trim();
  const incipit = entry.incipit === null ? null : entry.quoted ? `« ${entry.incipit} »` : entry.incipit;
  const tail = incipit === null ? description : description === '' ? incipit : `${incipit}. ${description}`;
  if (entry.toponym !== null) {
    const printed = printedToponym(entry.toponym);
    // What follows the toponym on the page: a colon (`Vucarien.:`), or nothing beyond the
    // abbreviation's own full stop (`Chiangraien. In Thailandia`).
    const raw = entry.raw.replace(/\s+/g, ' ');
    const at = raw.indexOf(entry.toponym);
    const colon = at >= 0 && /^\s*:/.test(raw.slice(at + entry.toponym.length));
    const sep = colon ? ':' : printed.endsWith('.') ? '' : '.';
    return tail === '' ? `${printed}${sep}` : `${printed}${sep} ${tail}`;
  }
  return tail;
}

const FUSED_MONTH = '(?:Ian|Febr|Mart|Apr|April|Mai|Maii|Iun|Iul|Aug|Sept|Oct|Nov|Dec)';
/** A month the index spells out inside a description (`die 25 mensis Ianuarii`, `1 Aprilis`), not a date column. */
const SPELLED_MONTH = /^(?:Ianuarii|Februarii|Martii|Aprilis|Maii|Iunii|Iulii|Augusti|Septembris|Octobris|Novembris|Decembris|mensis)/u;
/** The canonisation line's pages (`Proclamatio 209 Homilia 210`, `305 Canonizationis formula 306 Homilia 306`): one act, its parts. */
const RITE_PART = /^(?:[.\s]*(?:II\.\s*)?(?:Summi Pontificis\s+)?Homilia|[.\s]*Canonizationis formula)/u;

/**
 * Whether the parser read an address across two index entries (CodeRabbit, PR #80), and the evidence:
 * a second date column inside the text (`4 Mart. 3 Ad eos`, AAS 80 (1988) 1296), a day number opening a
 * second head (`feria V in Cena 7 In Basilica`, AAS 68 (1976) 216), or a page number with more text
 * after it (`Ad quosdam Italiae episcopos 1042 » 2 19 Camerini`, AAS 83 (1991) 1047). The parts of a
 * canonisation rite the line pages (`Proclamatio 209 Homilia 210`), a year (`anno 1631`) and a month
 * the text spells out (`die 25 mensis Ianuarii`) are no second entry. Null when none is found.
 */
export function fusedEntry(entry: ActaEntry): string | null {
  const t = [entry.incipit, entry.toponym, entry.description].filter((x): x is string => x !== null && x !== '').join(' ').replace(/\s+/g, ' ').trim();
  const month = t.match(new RegExp(`(?:^|[\\s»])${FUSED_MONTH}\\.\\s*\\d{1,2}\\b|\\b\\d{1,2}\\s+${FUSED_MONTH}\\.`, 'u'));
  if (month) return `a second date column, '${month[0].trim()}',`;
  for (const m of t.matchAll(/(?:^|\s)(\d{1,4})\s+(?=\S)/gu)) {
    const n = Number(m[1]);
    const at = m.index! + m[0].length;
    const before = t.slice(0, m.index!);
    if (RITE_PART.test(t.slice(at)) || /Proclamatio[.\s,]*$/u.test(before)) continue;
    if (/\banno$/u.test(before.trimEnd()) || (n >= 1800 && n <= 2030)) continue;
    if (m[1]!.length >= 3) return `a page number, '${m[1]}', followed by the text`;
    const word = t.slice(at).match(/^\p{Lu}\p{L}*/u)?.[0];
    if (word !== undefined && !SPELLED_MONTH.test(word)) return `a day number opening a second head, '${m[1]} ${word}',`;
  }
  return null;
}

/**
 * The head of an entry's description as `createFromActa` quotes it -- to the first full stop
 * or colon that no abbreviation explains, and at most `limit` characters -- except that a
 * parenthesis open at either cut runs on to its close: `Sodalibus ... Italicorum (A.C.L.I.)`,
 * `Reformatorum (v. « Trappisti »)`. Nothing after the close is read.
 */
export function headClosingParentheses(description: string, limit = 60): string {
  let depth = 0;
  for (let i = 0; i < description.length; i++) {
    const c = description[i]!;
    if (c === '(') depth++;
    else if (c === ')') { depth = Math.max(0, depth - 1); if (depth === 0 && i >= limit) return description.slice(0, i + 1); }
    else if (depth === 0 && i >= limit) return description.slice(0, i);
    else if (depth === 0 && (c === '.' || c === ':') && /\s/.test(description[i + 1] ?? '')
      && !/[A-Z]/.test(description[i - 1] ?? '')) return description.slice(0, i);
  }
  return description;
}

/**
 * An unbalanced bracket, a character outside letters, digits and the index's punctuation,
 * or a lone capital hyphenated to the word after it (`G-UYANAE`, AAS 51 (1959) 21;
 * `G-AUHATINAE`, AAS 62 (1970) 29: the OCR's mark inside a see's name).
 */
export const ocrDamaged = (text: string): boolean =>
  /[^\p{L}\p{N}\s.,;:'’"«»!?()–—-]/u.test(text)
  || /(?:^|\s)\p{Lu}-\p{Lu}/u.test(text)
  // A lone capital before the dash of a double see (`S - KETAËNSIS (Navrongensis)`, AAS 48
  // (1956) 862: the OCR's fragment of *Tamalensis*, the rest of the word lost on the line
  // before) is a see the page does not print so.
  || /^\p{Lu}\s+[–-]\s/u.test(text)
  || (text.match(/\(/g) ?? []).length !== (text.match(/\)/g) ?? []).length;
/**
 * An incipit the OCR of a volume has damaged, beyond `ocrDamaged`: a mark no incipit carries
 * (`Providet!tissimum Deum`, `Honesta"quaelibet`, `I'e?-agenti`, `a Albae iam»`), a digit, a
 * full stop inside it that no abbreviation explains (`Quae. feliciter`; `Tui in S. C. de
 * Propaganda Fide` is whole), a lower-case or non-letter initial (`ut tibi iisque`,
 * `loubilaenm Maximum`, `.Altissimus creavit`), a lone initial with a full stop (`A.
 * Minoriticae`) -- measured on the volumes of 1932-1957. A record minted from such a
 * reading would carry an id the page does not print. The index PDFs are typeset, not
 * recognised, and their incipits (`Lex N. DCXXVI`, `Il 30 novembre 2019`) are read as printed.
 */
export const incipitDamaged = (incipit: string): boolean =>
  /[!?"«»ß$§%&*=+\d]/.test(incipit) || /(?<![A-Z])\.(?!$)/.test(incipit) || !/^[\p{Lu}]/u.test(incipit) || /^\p{L}\.\s/u.test(incipit)
  // Phase 2b-ii-c, measured over every volume's incipits: the OCR splits the first letter
  // from its word (`M ementote sermonis`, AAS 88 (1996) 905, the act being *Mementote
  // sermonis*; `H orti conclusi`, AAS 25; `P er celebre in tota`, AAS 27) -- a lone
  // capital before a lower-case word, unless it is a word (*A*, *E*, *O*, the Italian
  // article *I* and *È*: `A Domino est`, `E supremi`, `I rapidi progressi`, `È certo ben
  // noto`) -- and sets a word in
  // capitals (`QUO maius`, AAS 75 (1983) 597; `EX antiqua`, AAS 44; `IS Stat sublimis`, AAS
  // 43) where the index prints mixed case; and no Latin word opens with a J before a
  // consonant (`Jn vita eorum`, AAS 85 (1993) 221: *In vita eorum*, on the shelf).
  || /^(?![AEIOÈÉÀÒÙ]\s)\p{Lu}\s\p{Ll}/u.test(incipit) || /\b\p{Lu}{2,}(?!\.)\b/u.test(incipit) || /\bJ[^aeiouAEIOU\s]/.test(incipit);

/** Header and signature words, which no incipit is (`PIUS PP. X`, `FLORIAN CARD. LANGÉNIEUX`). */
const HEADER_WORDS = new Set(['PP', 'PAPA', 'CARD', 'CARDINALIS']);
const isAllCaps = (w: string): boolean => w.length > 1 && w === w.toUpperCase() && w !== w.toLowerCase();
/**
 * The sanity guard on an ASS entry's computed incipit (ASS-born documents, the Task 7
 * ruling): the reason the two words cannot be minted as they stand, or null. Measured over
 * the 572 incipits of the corpus (task 7 report): a date in figures (`Die 12`, `27 augusti`),
 * a footnote mark or a lone letter split from its word (`i Per`, `Constanti H`, `u
 * Apostolici`), OCR garble (`RJRA.3Vr EE`), a signature or a header (`FLORIAN CARD`, `PIUS
 * PP`), and an opening caught mid-sentence (`te num`, `commissum quo`). A curated
 * ASS_INCIPITS row is not asked: it quotes a printed citation. The guard reads the shape only:
 * well-formed words the OCR misread are held by name (ASS_INCIPIT_HOLDS).
 */
export function assIncipitSuspect(incipit: string, opening: string): string | null {
  const words = incipit.split(' ');
  if (words.some((w) => /\p{N}/u.test(w))) return 'a digit in the incipit';
  // The Latin prepositions *a* and *e* are words of the registry's incipits (`mag:pius-x/quas-e-1903`,
  // `mag:pius-x/opus-a-catechismis-1903`); any other lone letter is a split word or a mark (`S`, `u`, `i`, `H`).
  // In an Italian opening two more one-letter words are words, as incipitDamaged admits them in the AAS: the article *I*
  // opening it before a lower-case word (`I sentimenti, che Voi, Venerabile Fratello, mi avete`, ASS 39 (1906) 28; PR #83's
  // review) and the verb *è* (`Mi è ben grata la vostra presenza`, ASS 37 (1904) 359). Measured over the 573 computed ASS
  // incipits: they admit those two entries, and `I luttuosi` (ASS 33 p. 3), which the join matches to its shelf record;
  // a footnote mark (`(i) Per relatam`) or a split capital in a Latin opening stays held.
  const italian = (): boolean => openingLanguage(opening.split(/\s+/).map((x) => x.replace(/^[^\p{L}]+|[^\p{L}]+$/gu, ''))) === 'it';
  const italianWord = (w: string, i: number): boolean =>
    ((i === 0 && w === 'I' && /^\p{Ll}{2,}$/u.test(words[1] ?? '')) || w === 'è' || w === 'È') && italian();
  if (words.some((w, i) => [...w].length < 2 && w !== 'a' && w !== 'e' && !italianWord(w, i))) return 'a one-letter word other than the prepositions a, e and, in an Italian opening, the article I and the verb è';
  if (!/^\p{L}/u.test(words[0]!)) return 'the first word does not begin with a letter';
  if (!words.every((w) => /^\p{L}+(?:['’-]\p{L}+)*$/u.test(w))) return 'a character other than a letter inside a word';
  if (words.some((w) => HEADER_WORDS.has(w.toUpperCase()))) return 'a header or signature word (PP, PAPA, CARD, CARDINALIS)';
  if (words.length > 1 && words.every(isAllCaps)) return 'two words in capitals: a header or a signature';
  const first = opening.match(/\p{L}/u)?.[0];
  if (first !== undefined && first === first.toLowerCase() && first !== first.toUpperCase()) return 'the opening begins in lower case: a fragment of a sentence';
  return null;
}

/**
 * A dateline closed by a quotation mark (`… Pontificatus Nostri anno vicesimo tertio. »`). Not
 * a hold (fix round 2, measured): the early volumes print a whole act in guillemets, line by
 * line, so the mark is the volume's typography of a document it reproduces; every such entry
 * the creator would mint is an act of its own (task 9 report). Exported for the data test.
 */
export const quotedDateline = (dateline: string | null): boolean =>
  dateline !== null && /[»”"]\s*(?:\(\d\)|\*)?\s*$/.test(dateline);

/** The Latin ordinals the datelines spell the pontifical year in (`vicesimo tertio`, `sextodecimo`, `duodevicesimo`). */
const ORDINALS: readonly [string, number][] = [
  ['duodetricesimo', 28], ['undetricesimo', 29], ['duodevicesimo', 18], ['duodevigesimo', 18], ['undevicesimo', 19], ['undevigesimo', 19],
  ['vicesimo', 20], ['vigesimo', 20], ['trigesimo', 30], ['tricesimo', 30], ['undecimo', 11], ['duodecimo', 12], ['decimo', 10],
  ['primo', 1], ['secundo', 2], ['tertio', 3], ['quarto', 4], ['quinto', 5], ['sexto', 6], ['septimo', 7], ['octavo', 8], ['nono', 9],
];
const ROMAN: Readonly<Record<string, number>> = { i: 1, v: 5, x: 10, l: 50 };
const romanValue = (r: string): number | null => {
  let total = 0;
  for (let i = 0; i < r.length; i++) {
    const v = ROMAN[r[i]!]; const next = ROMAN[r[i + 1] ?? ''] ?? 0;
    if (v === undefined) return null;
    total += v < next ? -v : v;
  }
  return total > 0 ? total : null;
};
/**
 * The pontifical year a dateline names (`… Pontificatus Nostri anno vicesimo tertio.`,
 * `Pontificatus Nostri xvi.`, `Pontificatus Nostri Anno 1.`), or null when it names none the
 * rule can read (an Italian dateline, a signed one, an OCR-broken word).
 */
export function pontificalYear(dateline: string): number | null {
  const flat = dateline.normalize('NFD').replace(/\p{M}/gu, '').replace(/[-\u00AD]\s+/g, '').replace(/\s+/g, ' ');
  const m = flat.match(/Pontificatus\s+[NnÑ]ostri\s*,?\s*(?:anno|anni|an\.|ann\.)?\s*[.»”"]?\s*((?:[A-Za-z]+[»”"]?\s*){1,3}|\d+)/i);
  if (!m) return null;
  // A guillemet inside the year (`decimo» septimo`, ASS 33 (1893) 213) is the print's, not a word's end.
  const words = m[1]!.replace(/[»”"]/g, '').trim().toLowerCase();
  if (/^\d+$/.test(words.split(' ')[0] ?? '')) return Number(words.split(' ')[0]);
  const first = words.split(' ')[0] ?? '';
  if (/^[ivxl]+$/.test(first)) return romanValue(first);
  let rest = words.replace(/[\s,]+/g, '');
  let total = 0;
  while (rest !== '') {
    const hit = ORDINALS.find(([w]) => rest.startsWith(w));
    if (hit === undefined) break;
    total += hit[1]; rest = rest.slice(hit[0].length);
    // `decimoctavo`, `vicesimoctavo`: the o of *octavo* elided after the o of the tens.
    rest = rest.replace(/^et/, '').replace(/^ctavo/, 'octavo');
  }
  return total > 0 ? total : null;
}
/**
 * The coronation of each pope of the ASS. The volumes' datelines count the pontifical year
 * from either day (measured, fix round 2: Leo XIII's 24 February 1880 is *anno tertio*, from
 * the election of 20 February, but his 1 March 1898 is *anno vigesimo*, from the coronation
 * of 3 March; Pius X's 5 August 1906 is *quarto*, from the election of 4 August), so a year
 * is admitted from the election's anniversary to the coronation's, and a dateline of the days
 * between is never held.
 */
const CROWNED: Readonly<Record<string, string>> = {
  'rp:pius-ix': '1846-06-21', 'rp:leo-xiii': '1878-03-03', 'rp:pius-x': '1903-08-09',
};
const plusYears = (iso: string, n: number): string => `${String(Number(iso.slice(0, 4)) + n).padStart(4, '0')}${iso.slice(4)}`;
/** The dates the pontifical year `n` of the pope can cover: [election + n-1 years, coronation + n years). */
export function pontificalYearRange(issuerId: string, n: number): { from: string; before: string } | null {
  const began = PONTIFICATE_BEGAN[issuerId]; const crowned = CROWNED[issuerId];
  if (began === undefined || crowned === undefined) return null;
  return { from: plusYears(began, n - 1), before: plusYears(crowned, n) };
}

const isCalendarDate = (iso: string): boolean => {
  const m = iso.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  if (!m) return false;
  const d = new Date(Date.UTC(Number(m[1]), Number(m[2]) - 1, Number(m[3])));
  return d.toISOString().slice(0, 10) === iso;
};

const candidateOf = (d: DocumentRecord): ActaCandidate => {
  const actaRef = actaRefOf(d);
  return {
    id: d.id, date: d.date, genre: d.genre, characteristics: d.characteristics ?? [], title: d.title,
    ...(d.incipit !== undefined ? { incipit: d.incipit } : {}), ...(actaRef !== undefined ? { actaRef } : {}),
  };
};

/** Case- and accent-insensitive: the title's words contain the incipit's words in order. */
export const titleContainsIncipit = (title: string, incipit: string): boolean => {
  const needle = slugify(incipit);
  return needle !== '' && `-${slugify(title)}-`.includes(`-${needle}-`);
};

/**
 * A record "of the genre" for the guards below. `in-forma-brevis` divides the apostolic-letter
 * genre here as `brief` did while it was a genre of its own: a brief of the briefs shelf
 * sharing a common incipit (*Romanorum Pontificum*, Benedict XV, 1916) holds no apostolic
 * letter of another year (1914, 1921), and a brief entry of the ASS none of the shelf's
 * letters. No other characteristic divides a genre for the guards.
 */
/** An entry's page as the invariant reads it (`AAS:63:115`). */
const pageKey = (e: ActaEntry) => `${e.series}:${e.volume}${e.part ? `-${e.part}` : ''}:${e.page}`;

const ofGenre = (d: DocumentRecord, cls: GenreClass): boolean =>
  d.genre === cls.genre
  && (d.characteristics ?? []).includes('in-forma-brevis') === (cls.requires === 'in-forma-brevis');

/** The one genre class a created category maps to (CREATED_CATEGORIES admits no other). */
const classOf = (category: ActaCategory): GenreClass | null =>
  category.classes.length === 1 ? category.classes[0]! : null;

/**
 * An entry whose head an ACTA_ADDRESS_INCIPITS row corrects (`printed`: the OCR's `F piaciuto`
 * for *È piaciuto*), with the row's incipit as its head, so the title reads the corrected words
 * before the index's description (the owner's ruling B of the final review, 2026-12-26). So too a
 * curated entry (ACTA_CURATED_ENTRIES), which has no head of its own, where a row names its
 * incipit (*Cum multa hoc tempore*, AAS 12 (1920) 585, ruling A). Any other entry as it is.
 */
function correctedHead(entry: ActaEntry, addressIncipits: Readonly<Record<string, AddressIncipitRow>>): ActaEntry {
  if (!addressRuled(entry)) return entry;
  const row = addressIncipits[curationKey(entry)];
  if (row !== undefined && entry.pageSource === 'curated' && entry.incipit === null) return { ...entry, incipit: row.incipit };
  if (row?.printed === undefined) return entry;
  if (entry.incipit !== row.printed) {
    throw new Error(`stale ACTA_ADDRESS_INCIPITS row ${curationKey(entry)}: it corrects the head '${row.printed}', and the parser reads '${entry.incipit}'`);
  }
  return { ...entry, incipit: row.incipit };
}

/**
 * An ASS title with the words a line break split joined again (#75): a soft hyphen (U+00AD) and the
 * space after it (`per\u00ad nicies`, 37 titles), and a hyphen between two lower-case letters
 * (`Hi- bernorum`, 13 titles), measured on every ASS-born title with no false join. A hyphen before a
 * capital is not joined: `s- Basilii` is the OCR's full stop, and the AAS titles, where a hyphen also
 * joins compounds (`Interamnensis- Narniensis`), are not touched.
 */
export const assTitle = (title: string): string =>
  title.replace(/\u00ad\s*/g, '').replace(/(?<=\p{Ll})-\s+(?=\p{Ll})/gu, '');

/**
 * An ASS entry's title: assTitle of its description (its opening where the scan read none), corrected
 * by its ASS_TITLES row where the OCR damaged it (#75). The creator throws if the row's `printed` is no
 * longer the title the harvest computes, so a row never corrects a title it was not written for.
 */
function assEntryTitle(entry: AssEntry, assTitles: Readonly<Record<string, AssTitleRow>>): string {
  const computed = assTitle(entry.description.trim() || entry.opening.trim());
  const row = assTitles[curationKey(entry)];
  if (row === undefined) return computed;
  if (computed !== row.printed) {
    throw new Error(`stale ASS_TITLES row ${curationKey(entry)}: it corrects the title '${row.printed}', and the harvest computes '${computed}'`);
  }
  return row.title;
}

/**
 * The record for an entry that passed every rule (spec §4). `source.url` is the
 * whole-volume PDF for a volume source (1909-2002) and null for an index PDF (the
 * fascicle era), `source.retrieved` the fixture's date, both from the sources table
 * (join.ts); `acta.part` is carried for a double volume.
 */
export function toActaDocument(
  entry: ActaEntry, issuerId: string, cls: GenreClass, category: ActaCategory, retrieved?: string,
  addressIncipits: Readonly<Record<string, AddressIncipitRow>> = ACTA_ADDRESS_INCIPITS,
  assTitles: Readonly<Record<string, AssTitleRow>> = ASS_TITLES,
): DocumentRecord {
  // An ASS entry prints no incipit (ASS-born documents spec §4.1-§4.3): the incipit is the
  // first two words of its opening, run on past a word that cannot end a phrase (assIncipit), the title its description, the shelf `ass/`.
  const ass = entry.series === 'ASS';
  // An AAS entry's incipit is addressIncipit's: a head of the address categories is no incipit.
  const incipit = ass ? assIncipit(entry as AssEntry)?.incipit ?? null : addressIncipit(entry, addressIncipits);
  const provisional = incipit === null;
  const source = sourceOfEntry(entry);
  const record: DocumentRecord = {
    id: provisional
      ? mintProvisionalId(issuerId, cls.genre, entry.date)
      : mintId(issuerId, incipit, entry.date),
    // An ASS entry with no description (ASS 8 (1874) 493: the scan read no display heading)
    // takes its opening as printed, as an AAS entry with none takes its incipit; an ASS_TITLES row corrects the OCR's damage (#75).
    title: ass ? assEntryTitle(entry as AssEntry, assTitles) : actaTitle(correctedHead(entry, addressIncipits)),
    idStatus: provisional ? 'provisional' : 'minted',
    genre: cls.genre,
    issuerId,
    issuerType: 'pope',
    date: entry.date,
    source: {
      url: source?.url ?? null, shelf: ass ? assShelf(entry.year) : actaShelf(entry.year),
      retrieved: retrieved ?? process.env.RETRIEVED ?? source?.retrieved ?? ACTA_FIXTURES_RETRIEVED,
    },
  };
  // No `incipitLang`, whether the incipit is bare or in guillemets. The spec's first
  // draft read a bare incipit as Latin and a guillemet one as vernacular; measured on
  // the fixtures (PR #32), the index's guillemets mark a quotation, not a language --
  // « Venite benedicti », « Nolite sperare », the beatification letters' Latin incipits,
  // are wrapped exactly as « Chi è fedele » is -- so the mark evidences nothing about the
  // language. And the shelf harvest sets `incipitLang` on 0 of its 4,663 minted records:
  // set here, the field would have the AAS-only records as its only source in the
  // registry, inconsistent with everything else. Spec §4 was corrected accordingly.
  if (incipit !== null) record.incipit = incipit;
  if (cls.requires !== undefined) record.characteristics = [cls.requires];
  record.sourceGenreLabel = category.id;
  record.acta = {
    series: entry.series, volume: entry.volume, year: entry.year,
    ...(entry.part ? { part: entry.part } : {}), page: entry.page,
  };
  return record;
}

/**
 * The record for an act a synod issued (ACTA_SYNOD_ACTS; the owner's ruling of 2026-12-28 on synod
 * issuers): toActaDocument's, under the synod (issuerType `synod`), its genre the row's, the pope who
 * approved it in `promulgatedBy`, and the title the row prints where the line's words carry a numeral.
 */
export function toSynodDocument(entry: ActaEntry, row: SynodActRow, category: ActaCategory, retrieved?: string): DocumentRecord {
  const record = toActaDocument(entry, row.issuerId, { genre: row.genre }, category, retrieved);
  record.issuerType = 'synod';
  if (row.title !== undefined) record.title = row.title;
  if (row.promulgatedBy !== undefined) record.promulgatedBy = row.promulgatedBy;
  if (row.scope !== undefined) record.scope = row.scope;
  return record;
}

/** The genre of the joint declarations (data/genres.json; invariant 28 couples it to `coSignatories`). */
const COMMON_DECLARATION = 'common-declaration';

/**
 * The record for a joint declaration (ACTA_COMMON_DECLARATIONS; the owner's ruling of 2026-12-28): toActaDocument's,
 * under the Pope who signed it, at the row's page where it gives one, titled by the heading the volume prints, the
 * other parties in `coSignatories`, and provisional, since the index cites none by an incipit.
 */
export function toCommonDeclarationDocument(entry: ActaEntry, issuerId: string, row: CommonDeclarationRow, category: ActaCategory, retrieved?: string): DocumentRecord {
  const at: ActaEntry = { ...entry, incipit: null, ...(row.page !== undefined ? { page: row.page } : {}) };
  const record = toActaDocument(at, issuerId, { genre: COMMON_DECLARATION }, category, retrieved, {});
  record.id = mintProvisionalId(issuerId, COMMON_DECLARATION, entry.date);
  record.idStatus = 'provisional';
  delete record.incipit;
  record.title = row.title;
  record.coSignatories = row.coSignatories.map((c) => ({ ...c }));
  if (row.place !== undefined) record.place = { id: row.place.id, printed: row.place.printed, source: 'acta-text', ...(row.place.venue !== undefined ? { venue: row.place.venue } : {}) };
  // Where the Acta print no place, the one vatican.va's page names (homilies cross-match spec §8.2): never beside an Acta place.
  else if (row.shelfPlace !== undefined) record.place = { id: row.shelfPlace.id, printed: row.shelfPlace.printed, source: 'vatican.va' };
  return record;
}

/** The dossier row an index line enters (ACTA_DOSSIER_ACTS), its quoted line standing in the entry's raw text. */
export function dossierRow(entry: ActaEntry): DossierRow | undefined {
  const row = ACTA_DOSSIER_ACTS[curationKey(entry)];
  const flat = (t: string): string => t.replace(/\s+/g, ' ').trim();
  return row !== undefined && flat(entry.raw).includes(flat(row.indexLine.replace(/ \/ /g, ' '))) ? row : undefined;
}

/**
 * The record for one act of a dossier (ACTA_DOSSIER_ACTS): at its own page and date, titled by the
 * heading the volume prints over it, minted where it opens with an incipit, provisional otherwise.
 */
export function toDossierDocument(entry: ActaEntry, row: DossierRow, act: DossierRow['acts'][number], category: ActaCategory, retrieved?: string): DocumentRecord {
  const at: ActaEntry = { ...entry, page: act.page, date: act.date, incipit: null, description: act.title };
  const record = toActaDocument(at, row.issuerId, { genre: act.genre }, category, retrieved);
  record.title = act.title;
  if (act.incipit !== undefined) {
    record.id = mintId(row.issuerId, act.incipit, act.date);
    record.idStatus = 'minted';
    record.incipit = act.incipit;
    record.title = `${act.incipit}. ${act.title}`;
  }
  return record;
}

/**
 * Entries -> candidate records, applying §2-§5 to the join's result (whose entries carry
 * the curated date corrections already). `docs` are the shelf documents the guard looks
 * at; the created records are not among them. Deterministic: the output follows the
 * entries' order, and every decision is a rule or a curated row.
 */
/**
 * An act the index cites at two pages (`138, 261`): one page is the citation, and only a curated
 * row (ACTA_REPRINTS) says which. Settled when every other page's row names this entry's page as
 * the citation of record; read by every creation path, whatever row names the act's issuer or class.
 */
export const reprintSettled = (entry: ActaEntry): boolean => entry.alsoPages === undefined
  || entry.alsoPages.every((pg) => ACTA_REPRINTS[`${entry.series}:${entry.volume}:${pg}`]?.citationOf === overrideKey(entry));
const reprintNote = (entry: ActaEntry): string =>
  `the index cites the act at pages ${[entry.page, ...(entry.alsoPages ?? [])].join(', ')}; the citation of record needs an ACTA_REPRINTS row`;

export function createFromActa(
  result: ActaMatchResult, docs: DocumentRecord[], retrieved?: string,
  assDistinct: Readonly<Record<string, AssDistinctRow>> = ASS_DISTINCT,
  pins: Map<string, ActaPin[]> = indexPins(loadActaPins()),
  options: ActaCreateOptions = {},
): ActaCreation {
  const byIssuerDate = new Map<string, DocumentRecord[]>();
  const byIssuerSlug = new Map<string, DocumentRecord[]>();
  for (const d of docs) {
    const k = `${d.issuerId}|${d.date}`;
    byIssuerDate.set(k, [...(byIssuerDate.get(k) ?? []), d]);
    if (d.incipit !== undefined) {
      const s = `${d.issuerId}|${incipitSlug(d.incipit)}`;
      byIssuerSlug.set(s, [...(byIssuerSlug.get(s) ?? []), d]);
    }
  }
  const on = (issuer: string, date: string) => byIssuerDate.get(`${issuer}|${date}`) ?? [];
  const byIssuer = new Map<string, DocumentRecord[]>();
  for (const d of docs) byIssuer.set(d.issuerId, [...(byIssuer.get(d.issuerId) ?? []), d]);
  const docById = new Map(docs.map((d) => [d.id, d]));
  const assMatchedOn = new Map<string, DocumentRecord[]>();
  for (const m of result.matches) {
    const d = docById.get(m.documentId);
    if (m.entry.series !== 'ASS' || d === undefined) continue;
    const k = `${d.issuerId}|${m.entry.date}`;
    assMatchedOn.set(k, [...(assMatchedOn.get(k) ?? []), d]);
  }
  const byCollisionKey = new Map<string, DocumentRecord[]>();
  for (const d of docs) {
    if (d.idStatus !== 'minted' || d.series) continue;
    byCollisionKey.set(collisionKey(d), [...(byCollisionKey.get(collisionKey(d)) ?? []), d]);
  }

  /**
   * The incipit guards and the widened duplicate guard of an ASS entry (ASS-born documents
   * spec §6.1.1), against every record of the pope, of any genre and on any shelf: identity
   * belongs to the act, not to its filing. Null when the entry is to be created.
   */
  const assHold = (entry: AssEntry, issuerId: string, cls: GenreClass): { reason: HoldReason; note: string; candidates: DocumentRecord[] } | null => {
    const key = overrideKey(entry);
    const inc = assIncipit(entry);
    // The date against the pontifical year its own dateline names (fix round 2): a year the
    // date falls outside is the OCR's or the print's, and the id would carry it.
    const year = entry.evidence.dateline === null ? null : pontificalYear(entry.evidence.dateline);
    const range = year === null ? null : pontificalYearRange(issuerId, year);
    if (range !== null && (entry.date < range.from || entry.date >= range.before)) {
      return { reason: 'date-suspect', note: `the dateline names the ${year}th year of the pontificate (${range.from} to ${range.before}), and ${entry.date} falls outside it: the date or the year is misread, and a curated reading of the store must settle it`, candidates: [] };
    }
    const named = ASS_INCIPIT_HOLDS[key];
    if (named !== undefined) return { reason: 'incipit-suspect', note: `ASS_INCIPIT_HOLDS: ${named.reason}`, candidates: [] };
    const suspect = inc === null || inc.curated ? null : assIncipitSuspect(inc.incipit, entry.opening);
    if (suspect !== null) {
      return { reason: 'incipit-suspect', note: `the incipit *${inc!.incipit}* cut from the opening '${entry.opening}' fails the sanity guard (${suspect}); a reading of the store must settle the text, never a guess`, candidates: [] };
    }
    const sameDate = on(issuerId, entry.date);
    // Possible identity (fix round 1): any registered record of the pope on the date, whatever
    // its incipit or genre -- the volumes print one act in two languages, and an opening that
    // differs from the shelf's incipit is no evidence of a second act -- unless ASS_DISTINCT
    // quotes the store showing two acts. A same-date record that carries the entry's incipit
    // is the class mismatch below, which says more.
    const distinct = new Set(assDistinct[key]?.distinctFrom ?? []);
    const others = sameDate.filter((d) => !distinct.has(d.id) && !incipitAgrees(entry, d)
      && !(inc !== null && titleContainsIncipit(d.title, inc.incipit)));
    if (others.length) {
      return { reason: 'possible-identity', note: `a registered record of the pope bears the date (${others.map((d) => `${d.id}, ${d.genre}`).join('; ')}); only the documents' own text can say whether it is this act, and an ASS_DISTINCT row quoting it lets the entry through`, candidates: others };
    }
    // … and another ASS entry of the date that the join matched to a registered record (the
    // bilingual double printing, whose other text the shelf files under another date).
    const printedTwice = (assMatchedOn.get(`${issuerId}|${entry.date}`) ?? []).filter((d) => !distinct.has(d.id) && !sameDate.includes(d));
    if (printedTwice.length) {
      return { reason: 'possible-identity', note: `another ASS entry of ${entry.date} is matched to ${printedTwice.map((d) => d.id).join(', ')}: the volume may print one act twice`, candidates: printedTwice };
    }
    // Same incipit: any record of the pontificate whose incipit slug is a word-boundary prefix
    // of the entry's opening slug -- the rule the ASS join uses, not the two-word cut, so a
    // three-word shelf incipit is found too. On the date it is a class the join did not pass.
    const agreeing = (byIssuer.get(issuerId) ?? []).filter((d) => incipitAgrees(entry, d));
    const classMismatch = [...new Set([...agreeing.filter((d) => d.date === entry.date),
      ...(inc === null ? [] : sameDate.filter((d) => titleContainsIncipit(d.title, inc.incipit)))])];
    if (classMismatch.length) {
      return { reason: 'class-mismatch', note: `a same-date record carries the entry's incipit as ${classMismatch.map((d) => `${d.genre}${d.characteristics?.length ? '+' + d.characteristics.join('+') : ''}`).join(', ')}; the join did not pass its class`, candidates: classMismatch };
    }
    if (agreeing.length) {
      return { reason: 'same-incipit-elsewhere', note: `a record of the pontificate carries the entry's incipit on ${agreeing.map((d) => d.date).join(', ')}; two acts can share an incipit, but a date the volume and the shelf disagree on is as likely, and a human decides`, candidates: agreeing };
    }
    // A minted record of the issuer and year with the slug the entry would take: the
    // collision pass would re-mint that record's id to the full date, and an existing id is
    // permanent.
    if (inc !== null) {
      const taken = byCollisionKey.get(collisionKey({ issuerId, incipit: inc.incipit, title: '', date: entry.date })) ?? [];
      if (taken.length) {
        return { reason: 'id-collision', note: `${taken.map((d) => d.id).join(', ')} already carries the slug of *${inc.incipit}* in ${entry.date.slice(0, 4)}; minting beside it would re-mint an existing id to the full date`, candidates: taken };
      }
    }
    return null;
  };

  const held: ActaHoldRow[] = [];
  const created: ActaCreated[] = [];
  const flagged: ActaFlag[] = [];
  // The record each candidate of the run's holds and flags was copied from: a restored id
  // (below) renames only the candidates of the restored record, not a twin that shares its key.
  const sourceOf = new Map<ActaCandidate, DocumentRecord>();
  const candidate = (d: DocumentRecord): ActaCandidate => {
    const c = candidateOf(d);
    sourceOf.set(c, d);
    return c;
  };
  const hold = (entry: ActaEntry, reason: HoldReason, note: string, candidates: DocumentRecord[] | ActaCandidate[] = []): ActaHoldRow => {
    const row: ActaHoldRow = { entry, reason, note, candidates: candidates.map((c) => ('issuerId' in c ? candidate(c) : c)) };
    held.push(row);
    return row;
  };

  // The entries of the address categories other than the journeys, by page and date (ruling 4): a
  // journeys line at one of them is the same act listed twice. Every entry the join passes on, of
  // whatever outcome.
  const listedUnder = new Map<string, { entry: ActaEntry; category: string }[]>();
  for (const e of [...result.matches.map((m) => m.entry), ...result.unmatched.map((u) => u.entry), ...result.ambiguous.map((a) => a.entry),
    ...result.conflicts.flatMap((c) => c.entries), ...result.reprints, ...result.unknownPope]) {
    const id = categoryForHeading(e.category)?.id;
    if (e.series === 'ASS' || id === undefined || id === ITINERA || id === SYNOD || !ADDRESS_CATEGORIES.has(id)) continue;
    const k = `${pageKey(e)}|${e.date}`;
    listedUnder.set(k, [...(listedUnder.get(k) ?? []), { entry: e, category: id }]);
  }

  // §2.3: what the join could not evidence stays with the join's report.
  for (const a of result.ambiguous) {
    hold(a.entry, 'ambiguous', `${a.candidates.length} shelf candidates of the class on the date; neither the incipit nor the toponym separates them`, a.candidates);
  }
  for (const c of result.conflicts) {
    for (const e of c.entries) {
      hold(e, 'claimed-twice', `this entry and ${c.entries.length - 1} other both match the shelf document; neither claim is kept`,
        docs.filter((d) => d.id === c.documentId));
    }
  }
  for (const e of result.unknownPope) hold(e, 'pope-not-harvested', `no issuer for the pope heading '${e.pope}'`);
  for (const e of result.reprints) {
    const row = ACTA_REPRINTS[overrideKey(e)]!;
    // The citation of record is printed as a citation and not as its key, in either series
    // (citeKey, join.ts): an ASS row -- `ASS:41:425` for *Sapienti consilio* -- reads `ASS 41
    // (1908) 425` in the hold note the era reports print beside their AAS column.
    hold(e, 'reprint', `the ${row.kind === 'reissue' ? 'later printing' : 'first printing, superseded by the corrigendum'} of an act the Acta print twice; the citation of record is ${citeKey(row.citationOf)} (ACTA_REPRINTS)`);
  }

  for (const u of result.unmatched) {
    const entry = u.entry;
    const category = categoryForHeading(entry.category);
    if (category === null) continue;   // unseen heading: matchActa never reaches here, reported by the parser
    const key = curationKey(entry);
    const ass = entry.series === 'ASS';
    // A conciliar act is never minted from a gazette (the owner's ruling of 2026-09-26): the
    // ASS prints Vatican I's two constitutions, which are joined to the council's records.
    if (ass && category.id === 'Constitutiones dogmaticae') {
      hold(entry, 'series-not-created', 'a conciliar constitution the Acta Sanctae Sedis print: joined to the council\'s record, never created from the gazette', u.sameDate);
      continue;
    }

    // §2.1 -- the category. #66's rulings (ASS-born documents spec §4.4): an ASS act whose
    // evidence shows a brief is an apostolic letter in forma brevis whatever its heading.
    const row = CREATED_CATEGORIES[category.id];
    // An entry created as another class than its heading's (ACTA_CREATE_AS: Pius XII's Lenten
    // addresses under *Hortationes*, owner 2026-12-26); the heading's other entries stay held.
    const createAs = createAsRow(entry);
    // A journeys line's class is its own words' (itineraClass), the heading naming two; a synod
    // line's too, where it names the Pope as the act's author (synodClass).
    // The comparison run before the homilies and addresses spec holds every entry of the address
    // categories, the synod's among them, before any branch creates one (PR #88's second review).
    if (options.withoutAddresses && (ADDRESS_CATEGORIES.has(category.id) || createAs !== undefined)) {
      hold(entry, 'not-created-category', `${ADDRESSES_OFF_NOTE}: ${category.id} was not created from the Acta`, u.sameDate);
      continue;
    }
    const synod = !ass && category.id === SYNOD ? synodClass(entry) : undefined;
    // A dossier of several acts the index enters as one line (ACTA_DOSSIER_ACTS: the Pope's five acts
    // on the Ukrainian synod's pages, AAS 72 (1980) 674-686): each act created at its own page.
    const dossier = dossierRow(entry);
    if (dossier !== undefined) {
      for (const act of dossier.acts) {
        created.push({ entry: { ...entry, page: act.page, date: act.date }, record: toDossierDocument(entry, dossier, act, category, retrieved), notes: [] });
      }
      continue;
    }
    // A joint declaration (ACTA_COMMON_DECLARATIONS, the owner's ruling of 2026-12-28): created by its row, under
    // whichever heading the index enters it, the row naming the co-signatories; the same act's other line at the
    // row's page (the journeys' twin of AAS 109 (2017) 508) is held, and a declarations' line with no row is held.
    const declared = options.withoutDeclarations ? undefined : commonDeclarationRow(entry);
    if (declared !== undefined) {
      if (!isCalendarDate(entry.date) || (entry.dateNote !== undefined && ACTA_INDEX_CORRECTIONS[key]?.date !== entry.date)) {
        hold(entry, 'unresolvable-date', `${entry.date}: a common declaration needs the day (${entry.dateNote ?? 'not a calendar date'})`, u.sameDate);
        continue;
      }
      if (!reprintSettled(entry)) {
        hold(entry, 'reprint', reprintNote(entry));
        continue;
      }
      const issuerId = POPE_ISSUERS[entry.pope];
      if (issuerId === undefined) {
        hold(entry, 'pope-not-harvested', `${entry.pope} is not a pope the registry harvests`, u.sameDate);
        continue;
      }
      created.push({ entry: declared.page !== undefined ? { ...entry, page: declared.page } : entry, record: toCommonDeclarationDocument(entry, issuerId, declared, category, retrieved), notes: [] });
      continue;
    }
    if (!options.withoutDeclarations && ACTA_COMMON_DECLARATIONS[key] !== undefined && /declarati/i.test(entry.raw)) {
      hold(entry, 'listed-twice', `the index lists the joint declaration at ${citeRef(entry)} under another heading too; its ACTA_COMMON_DECLARATIONS row's line is the act's`, u.sameDate);
      continue;
    }
    if (category.id === 'Declarationes communes') {
      hold(entry, 'not-created-category', 'a joint declaration with no ACTA_COMMON_DECLARATIONS row naming its co-signatories (invariant 28)', u.sameDate);
      continue;
    }
    if (synod !== undefined && 'synodIssued' in synod && createAs === undefined) {
      // An act of the synod's (the owner's ruling of 2026-12-28 on synod issuers): created under the
      // synod by its ACTA_SYNOD_ACTS row; a line that is no act is held by an ACTA_HOLDS row; a line with
      // neither is held, so that no synod section is created or dropped silently.
      const holdRow = entry.pageSource === 'curated' ? undefined : ACTA_HOLDS[key];
      if (holdRow !== undefined && (holdRow.entry === undefined || holdRow.entry === pagelessKey(entry))) {
        hold(entry, 'curated', holdRow.reason);
        continue;
      }
      const synRow = synodActRow(entry);
      if (synRow === undefined) {
        hold(entry, 'synod-issued', "a line of a synod section naming no act of the Pope's (synodClass), with no ACTA_SYNOD_ACTS row creating it under its synod nor an ACTA_HOLDS row holding it (the owner's ruling of 2026-12-28 on synod issuers)", u.sameDate);
        continue;
      }
      if (!isCalendarDate(entry.date) || (entry.dateNote !== undefined && ACTA_INDEX_CORRECTIONS[key]?.date !== entry.date)) {
        hold(entry, 'unresolvable-date', `${entry.date}: a synod act needs the day (${entry.dateNote ?? 'not a calendar date'})`, u.sameDate);
        continue;
      }
      // The row names the issuer, not the printing: an entry the index cites at two pages is held
      // until ACTA_REPRINTS names the citation of record, as on the Pope's path (PR #88's review).
      if (!reprintSettled(entry)) {
        hold(entry, 'reprint', reprintNote(entry));
        continue;
      }
      created.push({ entry, record: toSynodDocument(entry, synRow, category, retrieved), notes: [] });
      continue;
    }
    const journey = !ass && category.id === ITINERA ? itineraClass(entry) : synod !== undefined && !('synodIssued' in synod) ? synod : undefined;
    // A line the homilies shelf corroborates (options.corroborated): a journeys line the class rule
    // would hold, not a synod's, nor one an ACTA_CREATE_AS row decides, nor one on a page a curated row governs.
    const corroboratedBy = journey !== undefined && 'unread' in journey && synod === undefined && createAs === undefined
      && ACTA_CURATED_ENTRIES[key] === undefined && !(pageKey(entry) in ACTA_SHARED_PAGES)
      ? [options.corroborated?.get(key)].find((c) => c !== undefined && sameEntry(c.entry, entry)) : undefined;
    const headingClass = corroboratedBy !== undefined ? { genre: 'homily' as const }
      : journey !== undefined ? ('genre' in journey ? { genre: journey.genre } : null) : classOf(category);
    const cls: GenreClass | null = createAs !== undefined ? { genre: createAs.genre }
      : headingClass !== null && ass && briefEvidence(entry as AssEntry) !== null
        ? { genre: 'apostolic-letter', requires: 'in-forma-brevis' }
        : headingClass;
    // An ACTA_CREATE_AS journeys line skips the journeys' checks, listed-twice among them: its row
    // decides it (acta-create.test.ts, 'does not hold an ACTA_CREATE_AS journeys line as listed-twice').
    if (journey !== undefined && createAs === undefined) {
      // The same act listed under the journeys and under an address category, at one date and page
      // (ruling 4): the address category's entry is the act's, whatever becomes of it.
      const twice = listedUnder.get(`${pageKey(entry)}|${entry.date}`);
      if (twice !== undefined) {
        hold(entry, 'listed-twice', `the index lists the act under ${twice.map((t) => `*${t.category}* (${citeRef(t.entry)}, ${t.entry.date})`).join(' and ')} too, at the same date and page; that entry is the act's`);
        continue;
      }
      if ('unread' in journey && synod !== undefined) {
        hold(entry, 'synod-rule', `the synod's class rule creates only where the line names the Pope's act of one class (synodClass, as itineraClass reads a journeys line): ${ITINERA_UNREAD[journey.unread]} (${journey.unread})`, u.sameDate);
        continue;
      }
      if ('unread' in journey && corroboratedBy === undefined) {
        hold(entry, 'itinera-rule', `the journeys' class rule creates only where the line names the act (itineraClass, ruling 4 of the deferred addresses): ${ITINERA_UNREAD[journey.unread]} (${journey.unread})`, u.sameDate);
        continue;
      }
    }
    if (options.legacyGate && LEGACY_NOT_CREATED.has(category.id)) {
      hold(entry, 'not-created-category', `${LEGACY_GATE_NOTE}: ${category.id} was not created from the Acta`, u.sameDate).legacyGate = true;
      continue;
    }
    if ((row === undefined && createAs === undefined) || cls === null) {
      hold(entry, 'not-created-category', NOT_CREATED[category.id] ?? `${category.id} is not created from the Acta`, u.sameDate);
      continue;
    }
    // §2.2 -- the pope and his shelves.
    const issuerId = POPE_ISSUERS[entry.pope];
    const pope = issuerId === undefined ? undefined : POPES.find((p) => p.issuerId === issuerId);
    const began = issuerId === undefined ? undefined : PONTIFICATE_BEGAN[issuerId];
    if (issuerId === undefined || pope === undefined || began === undefined) {
      hold(entry, 'pope-not-harvested', `no harvested issuer for the pope heading '${entry.pope}'`);
      continue;
    }
    // No shelf gate (#72), for the AAS as for the ASS (ASS-born documents spec §6.1.1): the
    // class is the taxonomy's, the shelves are accessory, and the widened guard below
    // answers whether the act is already registered.
    if (options.legacyGate && !ass && row !== undefined && !row.shelves.some((s) => pope.shelves.includes(s))) {
      hold(entry, 'not-created-category', `${LEGACY_GATE_NOTE}: the ${row.shelves.join('/')} shelf is not harvested for ${issuerId}`).legacyGate = true;
      continue;
    }
    if (entry.date < began) {
      hold(entry, 'date-before-pontificate', `${entry.date} precedes the election of ${issuerId} (${began}): an earlier pontificate's act printed in this volume`);
      continue;
    }
    // A year the index does not print comes first: match.ts searches nothing for it, a month or not (`????-11`).
    if (entry.date.startsWith('????')) {
      hold(entry, 'unresolvable-date', `the index prints no readable year for the entry (${entry.date}: a ditto with nothing above it, or a token the OCR has broken); a curated correction quoting the act can supply it (curation.ts)`, u.sameDate);
      continue;
    }
    // §2.5 -- the date. A month-only entry (acta volumes spec §4) is matched by incipit
    // within the month -- in a harvested category; a create-only one (match.ts) by a curated
    // row alone -- and never created: a record needs the day.
    if (isMonthOnly(entry)) {
      const how = category.createOnly === true
        ? 'a create-only category, joined by a curated row alone (no incipit match within the month)'
        : 'matched by incipit within the month only';
      hold(entry, 'unresolvable-date', `the index dates the entry to ${entry.date} with no day printed; ${how}, never created`, u.sameDate);
      continue;
    }
    if (!isCalendarDate(entry.date)) {
      hold(entry, 'unresolvable-date', `${entry.date} is not a calendar date`);
      continue;
    }
    // A date the parser read beyond the print (an OCR digit of the year repaired; index.ts
    // `dateNote`): the matcher may find the shelf record on that date, but nothing is
    // minted from a reading -- unless a curated row confirms it against the act's own
    // dating formula (ACTA_INDEX_CORRECTIONS, whose `date` then equals the reading), on
    // this entry or on the entry whose line carried the token, which the dittos inherit --
    // or, for a year the index does not print, on any entry of its chain by a row marked
    // `chain` (match.ts correctedEntries, which records the row in `dateConfirmedBy`).
    const confirmed = ACTA_INDEX_CORRECTIONS[key]?.date === entry.date
      || (entry.dateNoteRef !== undefined && ACTA_INDEX_CORRECTIONS[entry.dateNoteRef]?.date.slice(0, 4) === entry.date.slice(0, 4))
      || entry.dateConfirmedBy !== undefined;
    if (entry.dateNote !== undefined && !confirmed) {
      hold(entry, 'unresolvable-date', `${entry.dateNote}; the date is the parser's reading, not the index's print`, u.sameDate);
      continue;
    }
    // An incipit or toponym the OCR has damaged (`B (IARENSIS`, 1978) would mint an id and
    // a title from a reading the page does not print; held for a curated correction.
    // For an entry printing neither, the head of the description, which the provisional
    // record's title would carry.
    // The head runs to the first full stop or colon that no abbreviation explains (`Planorum
    // S. Martini - Villavicentiensis (De Mitu). - A Vicariatu` is one head).
    // An entry of the address rule (addressIncipit) reads its parser's incipit as the head it is:
    // the title prints it, so the head's check applies, and the incipit's stricter one does not.
    // For an address, the check runs a parenthesis open at the cut on to its close
    // (`Italicorum (A.C.L.I.)`, `Reformatorum (v. « Trappisti »)`): the cut would leave a
    // bracket the index closes, and read it as the OCR's. The note still quotes the cut head;
    // the other entries keep the cut head (the comparison run reproduces the committed data).
    const ruled = !ass && addressRuled(entry);
    const described = entry.incipit === null && entry.toponym === null;
    const head = described ? entry.description.split(/(?<![A-Z])[.:]\s/)[0]!.slice(0, 60)
      : ruled ? entry.incipit : null;
    const wholeHead = described && ruled ? headClosingParentheses(entry.description) : head;
    const fromVolume = sourceOfEntry(entry)?.kind === 'volume';
    // In a volume, a head or toponym that opens with anything but a capital or a guillemet
    // (`-Hodiernos Namurcensis`, `8. Fidei in Argentina`, `privilegiis Basilicae Minoris` --
    // a continuation line read as an entry), or that mixes cases inside a word (`lAbenti`,
    // `BaMasensis`), is the OCR's too.
    const headDamaged = (t: string) => fromVolume && (!/^[\p{Lu}«]/u.test(t) || /\p{Ll}\p{Lu}/u.test(t));
    const checks: { text: string | null; tested: string | null; kind: 'incipit' | 'toponym' | 'head of the entry' }[] = [
      { text: ruled ? null : entry.incipit, tested: ruled ? null : entry.incipit, kind: 'incipit' },
      { text: entry.toponym, tested: entry.toponym, kind: 'toponym' }, { text: head, tested: wholeHead, kind: 'head of the entry' }];
    const damaged = ass ? undefined : checks.find(({ tested: t, kind }) => t !== null
      && !(kind === 'incipit' && entry.incipitCurated)   // a curated split's incipit is read from the act (ACTA_INDEX_SPLITS)
      && (ocrDamaged(t) || (fromVolume && kind === 'incipit' && incipitDamaged(t)) || (kind !== 'incipit' && headDamaged(t))));
    if (damaged !== undefined) {
      hold(entry, 'ocr-damaged', `the extracted ${damaged.kind} '${damaged.text}' carries a character the index does not print; needs a curated reading, never a guess`);
      continue;
    }
    // An address the parser read across two index entries (CodeRabbit, PR #80): the record would
    // carry the first entry's date and the second's page, one citation lost and two acts mixed.
    const fused = ruled && entry.pageSource !== 'curated' ? fusedEntry(entry) : null;
    if (fused !== null) {
      hold(entry, 'fused-entry', `the entry's text carries ${fused} of another entry (the raw line: '${entry.raw.replace(/\s+/g, ' ').trim()}'); needs a curated split, never a guess`);
      continue;
    }
    // An act the index cites at two pages (`138, 261`): one page is the citation, and only
    // a curated row (ACTA_REPRINTS) says which; without one, held.
    if (!reprintSettled(entry)) {
      hold(entry, 'reprint', reprintNote(entry));
      continue;
    }
    // §5 -- the owner's holds.
    // A curated entry is the ruling that adds it: a hold at its key holds the parsed line
    // beside it (ACTA_HOLDS '1920:585', the consistory; the allocution is curated there).
    // A row naming one entry (`entry`, the act listed twice on one page) holds that entry alone.
    const holdRow = entry.pageSource === 'curated' ? undefined : ACTA_HOLDS[key];
    const curated = holdRow !== undefined && (holdRow.entry === undefined || holdRow.entry === pagelessKey(entry)) ? holdRow : undefined;
    if (curated !== undefined) {
      hold(entry, 'curated', curated.reason);
      continue;
    }

    if (ass) {
      const reason = assHold(entry as AssEntry, issuerId, cls);
      if (reason !== null) { hold(entry, reason.reason, reason.note, reason.candidates); continue; }
      const record = toActaDocument(entry, issuerId, cls, category, retrieved, options.addressIncipits, options.assTitles);
      created.push({ entry, record, notes: [] });
      continue;
    }

    // §3 -- the duplicate guard, against every document of the pope.
    const sameDate = on(issuerId, entry.date);
    // The incipit the guards read: addressIncipit's (a head of the address categories is none).
    const incipit = addressIncipit(entry, options.addressIncipits);
    const slug = incipit === null ? null : incipitSlug(incipit);
    const classMismatch = sameDate.filter((d) =>
      (slug !== null && ((d.incipit !== undefined && incipitSlug(d.incipit) === slug) || titleContainsIncipit(d.title, incipit!)))
      || (entry.toponym !== null && titleHasToponym(d.title, entry.toponym)));
    if (classMismatch.length) {
      hold(entry, 'class-mismatch', `a same-date record carries the entry's ${entry.toponym !== null && slug === null ? 'toponym' : 'incipit'} as ${classMismatch.map((d) => `${d.genre}${d.characteristics?.length ? '+' + d.characteristics.join('+') : ''}`).join(', ')}; the shelf and the Acta disagree about the class (discussion #30)`, classMismatch);
      continue;
    }
    // … and the entry's side of the same shape (phase 2b-ii-c, measured over every era: one
    // case, AAS 91 (1999) 849, `Nova statuta Academiarum theologicarum approbantur` beside
    // the shelf's *Inter munera academiarum* of the day, which vatican.va files on
    // apost_letters without the motu-proprio characteristic): an entry that prints neither
    // incipit nor toponym, beside a same-date record of the genre, cannot be told from it.
    // An entry of the address rule only against a record of its own genre (the owner's rule A,
    // 2026-12-26, spec §5.7: "a homily against a homily, an address against an address. A letter,
    // bull or message of the same date no longer holds it").
    const possibleIdentity = sameDate.filter((d) => (d.incipit === undefined
      || (incipit === null && entry.toponym === null && ofGenre(d, cls))) && (!ruled || options.withoutRuleA === true || ofGenre(d, cls)));
    if (possibleIdentity.length) {
      hold(entry, 'possible-identity', incipit === null && entry.toponym === null && possibleIdentity.some((d) => d.incipit !== undefined)
        ? `the entry prints no incipit and a same-date record of the genre stands (${possibleIdentity.map((d) => d.id).join(', ')}); only the documents' own text can say whether it is this act (#31)`
        : `a same-date record prints no incipit (${possibleIdentity.map((d) => d.genre).join(', ')}); only the documents' own text can say whether it is this act (#31)`, possibleIdentity);
      continue;
    }
    if (slug !== null) {
      const nearMisses = [-1, 1].flatMap((delta) =>
        on(issuerId, shiftDate(entry.date, delta)).filter((d) => ofGenre(d, cls) && d.incipit !== undefined && incipitSlug(d.incipit) === slug));
      if (nearMisses.length) {
        hold(entry, 'near-miss', 'a record of the genre a day off carries the same incipit; needs the act\'s own dating formula and a DATE_CORRECTIONS row, never a guess', nearMisses);
        continue;
      }
      const elsewhere = (byIssuerSlug.get(`${issuerId}|${slug}`) ?? [])
        .filter((d) => ofGenre(d, cls) || d.date.slice(0, 4) === entry.date.slice(0, 4));
      if (elsewhere.length) {
        hold(entry, 'same-incipit-elsewhere', `a record of the genre, or of the year, carries the same incipit on ${elsewhere.map((d) => d.date).join(', ')}; two acts can share an incipit, but the index and the shelf are known to disagree on a date, and a human decides`, elsewhere);
        continue;
      }
    }

    const record = toActaDocument(entry, issuerId, cls, category, retrieved, options.addressIncipits, options.assTitles);
    // The widened guard (#72, to the ASS guard's reach): with no shelf gate, an act the shelf
    // files under another genre in another year must not become a second record (an act the
    // index prints twice, under two headings or in two volumes, is the in-run guard's, after
    // the loop). Same incipit: any record of the pope, of any genre and any year,
    // whose incipit slug equals the entry's (the index's own incipit: equality, not the ASS
    // prefix rule). Possible identity needs no widening: the check above already reads every
    // same-date record without an incipit, of any genre, series records among them. A new
    // entry the widened check fires on is held; a pinned one is created, its id being
    // permanent, and flagged for the owner.
    const anyGenre = slug === null ? [] : byIssuerSlug.get(`${issuerId}|${slug}`) ?? [];
    if (anyGenre.length) {
      const note = `a record of the pope in another genre and another year carries the same incipit (${anyGenre.map((d) => `${d.id}, ${d.genre}, ${d.date}`).join('; ')}); two acts can share an incipit, but the shelf and the Acta are known to disagree about the class, and a human decides`;
      if (!isPinnedCandidate(entry, record, pins)) {
        hold(entry, 'same-incipit-elsewhere', note, anyGenre);
        continue;
      }
      flagged.push({ entry, record, reason: 'same-incipit-elsewhere', note, candidates: anyGenre.map(candidate), pinnedOnly: false });
    }
    const notes: string[] = corroboratedBy === undefined ? [] : [`${CORROBORATED_NOTE}: '${corroboratedBy.title}' (${corroboratedBy.url})`];
    // Reported, never a hold: an incipit-less shelf record of the genre a day off is the
    // ordinary run of a beatification weekend as often as a date discrepancy.
    const provisionalNearby = [-1, 1].flatMap((delta) =>
      on(issuerId, shiftDate(entry.date, delta)).filter((d) => ofGenre(d, cls) && d.incipit === undefined));
    if (provisionalNearby.length) {
      notes.push(`a provisional shelf record of the genre stands a day off: ${provisionalNearby.map((d) => `${d.id} (${d.date})`).join(', ')}`);
    }
    created.push({ entry, record, notes });
  }

  // Two created records of one issuer, one date and one incipit (the two *Vos autem*
  // decretals of 13 October 2019) cannot both be minted: the identifiers spec's collision
  // rule stops at the full date. Both are held, neither is chosen. Two of one *year* are
  // not a collision -- the orchestrator's collision pass extends both to the full date (two
  // new ones are held all the same, by the in-run guard below; two pinned ones are kept).
  const byId = new Map<string, ActaCreated[]>();
  for (const c of created) {
    if (c.record.idStatus !== 'minted') continue;
    const k = `${c.record.issuerId}|${slugify(c.record.incipit!)}|${c.record.date}`;
    byId.set(k, [...(byId.get(k) ?? []), c]);
  }
  const collided = new Set<ActaCreated>();
  // Spec §4.3: a record that already exists is not re-held. Where a group of the three passes
  // below has exactly one pinned member, only its other (new) members are held, the note
  // naming the pinned record, and the pinned member is created and flagged (pinnedOnly false:
  // its candidates are a shelf record or held new entries, §4.1 of the ungated report). A group
  // of two or more pinned members is held whole, as before: loud, for a human to settle.
  const pinnedOf = (c: ActaCreated) => isPinnedCandidate(c.entry, c.record, pins);
  const soleP = (group: ActaCreated[]): ActaCreated | null => {
    const ps = group.filter(pinnedOf);
    return ps.length === 1 ? ps[0]! : null;
  };
  const keptNote = (p: ActaCreated) => `; the pinned record ${p.record.id} is kept (${citeRef(p.entry)}), an existing id being permanent, and flagged`;
  const flagPinned = (p: ActaCreated, reason: ActaFlag['reason'], note: string, against: DocumentRecord[]) => {
    flagged.push({ entry: p.entry, record: p.record, reason, note, candidates: against.map(candidate), pinnedOnly: false });
  };
  // One page opens one act (invariant 25): a created record citing a page another entry
  // cites -- a matched shelf record's, or another created record's -- would fail the
  // invariant, and the volumes of 1932-1957 print both shapes behind it: two short
  // letters on one page (AAS 24 (1932) 39, AAS 45 (1953) 91: curated in
  // ACTA_SHARED_PAGES with the page quoted, and let through) and a page number the OCR
  // misread onto another act's page (AAS 42 (1950) 37 for 373 and 375, AAS 43 (1951)
  // 660 for 666, AAS 45 (1953) 782 for one act indexed twice). Held, for the report,
  // until a curated row says which it is.
  const citedByMatch = new Set(result.matches.map((m) => pageKey(m.entry)));
  const citedByCreated = new Map<string, ActaCreated[]>();
  for (const c of created) citedByCreated.set(pageKey(c.entry), [...(citedByCreated.get(pageKey(c.entry)) ?? []), c]);
  for (const c of created) {
    const key = pageKey(c.entry);
    if (key in ACTA_SHARED_PAGES) continue;
    const others = (citedByCreated.get(key) ?? []).filter((o) => o !== c);
    const byMatch = citedByMatch.has(key);
    if (!byMatch && others.length === 0) continue;
    const who = [byMatch ? 'a matched shelf document' : '', others.length ? `${others.length} other entr${others.length === 1 ? 'y' : 'ies'} of the index` : ''].filter(Boolean).join(' and ');
    const note = `${who} cite${(byMatch ? 1 : 0) + others.length === 1 ? 's' : ''} the same page (${key}); one page opens one act (invariant 25) unless ACTA_SHARED_PAGES quotes the page`;
    const shelf = result.matches.filter((m) => pageKey(m.entry) === key).map((m) => docs.find((d) => d.id === m.documentId)).filter((d): d is DocumentRecord => d !== undefined);
    const p = soleP([c, ...others]);
    // A pinned record on a page a matched shelf document cites (PR #79): kept, both would be
    // written and fail invariant 25 after the harvest. One act or two is a ruling, asked for
    // here, before anything is written, as applyPins asks for its own.
    if (p === c && byMatch) {
      throw new Error(
        `${key}: the matched shelf document ${shelf.map((d) => d.id).join(', ')} and the pinned record ${c.record.id} (${citeRef(c.entry)}) cite the same page, which ACTA_SHARED_PAGES does not quote. `
        + 'Rule on the identity (an ACTA_MATCH_OVERRIDES row, or the pin) or on the page (an ACTA_SHARED_PAGES row quoting it) before the harvest writes both.',
      );
    }
    // The pinned record of the page: the page may print two acts, or the new entry be the pinned act's twin.
    if (p === c) {
      flagPinned(c, 'possible-identity', `${note}; kept, its id being permanent, and the new entries of the page held`, [...shelf, ...others.map((o) => o.record)]);
      continue;
    }
    collided.add(c);
    hold(c.entry, 'page-shared', p === null ? note : `${note}${keptNote(p)}`, shelf);
  }
  // An ASS-born and an AAS-born record of one issuer, slug and year created in one run would
  // both be re-minted to the full date by the collision pass: held, as an existing id is.
  const byKeyAcross = new Map<string, ActaCreated[]>();
  for (const c of created) {
    if (c.record.idStatus !== 'minted' || collided.has(c)) continue;
    byKeyAcross.set(collisionKey(c.record), [...(byKeyAcross.get(collisionKey(c.record)) ?? []), c]);
  }
  for (const group of byKeyAcross.values()) {
    if (!group.some((c) => c.entry.series === 'ASS') || !group.some((c) => c.entry.series !== 'ASS')) continue;
    const p = soleP(group);
    if (p !== null) {
      // The pinned member stands, of either series; every new member of the slug and year is held.
      const rest = group.filter((g) => g !== p);
      for (const c of rest) {
        collided.add(c);
        hold(c.entry, 'id-collision', `a pinned record of the run carries the slug of *${c.record.incipit}* in ${c.record.date.slice(0, 4)}; minting beside it would put the pinned id through the collision pass${keptNote(p)}`);
      }
      flagPinned(p, rest.every((c) => c.record.date === p.record.date) ? 'possible-identity' : 'same-incipit-elsewhere',
        `a new entry of the run carries the slug of *${p.record.incipit}* in ${p.record.date.slice(0, 4)} (${rest.map((c) => `${citeRef(c.entry)}, ${c.record.date}`).join('; ')}); held, as minting it would put the pinned id through the collision pass, and a human decides whether it is the same act`,
        rest.map((c) => c.record));
      continue;
    }
    for (const c of group.filter((g) => g.entry.series === 'ASS')) {
      collided.add(c);
      hold(c.entry, 'id-collision', `an AAS-born record of the run carries the slug of *${c.record.incipit}* in ${c.record.date.slice(0, 4)} (${group.filter((g) => g.entry.series !== 'ASS').map((g) => g.record.id).join(', ')}); minting both would re-mint each to the full date`);
    }
  }
  for (const all of byId.values()) {
    // A candidate already rejected above (page-shared, or an ASS one held against an AAS-born
    // record) is out of the same-date group, so the surviving record is not dragged down with it.
    const group = all.filter((c) => !collided.has(c));
    if (group.length < 2) continue;
    const note = `${group.length} entries of ${group[0]!.entry.date} print the incipit *${group[0]!.record.incipit}*; the identifier scheme cannot tell them apart beyond the full date (${group[0]!.entry.series} ${group.map((g) => `${g.entry.volume} (${g.entry.year}) ${g.entry.page}`).join(', ')})`;
    const p = soleP(group);
    for (const c of group) {
      if (c === p) continue;
      collided.add(c);
      hold(c.entry, 'id-collision', p === null ? note : `${note}${keptNote(p)}`);
    }
    if (p !== null) {
      const rest = group.filter((g) => g !== p);
      flagPinned(p, 'possible-identity', `${note}; the new entr${rest.length === 1 ? 'y' : 'ies'} (${rest.map((c) => citeRef(c.entry)).join('; ')}) held, the pinned record kept, and a human decides whether they are one act`, rest.map((c) => c.record));
    }
  }
  // The in-run guard (#72): the guards above read the shelf, not the run, so an act the index
  // prints twice -- in two volumes, or under two headings -- would become two records. Over
  // the surviving candidates of both series, the pins counting as candidates: an entry whose
  // id a pin of another reference carries (slug and year: the collision pass would re-mint
  // the pin to the full date) is held, whether or not the pin's record is of the run; and
  // two candidates of the pope on other references, with one incipit, or on one date where
  // one prints none, are a group whose pinned members are flagged and other members held.
  const survivors = created.filter((c) => !collided.has(c));
  const isPinned = new Set(survivors.filter((c) => isPinnedCandidate(c.entry, c.record, pins)));
  const pinsByKey = new Map<string, ActaPin[]>();
  for (const p of [...pins.values()].flat()) {
    const parsed = p.idStatus === 'minted' ? parseId(p.id) : null;
    if (parsed === null) continue;
    const k = `${parsed.issuer}|${parsed.slug}|${parsed.year}`;
    pinsByKey.set(k, [...(pinsByKey.get(k) ?? []), p]);
  }
  // Two references a curated row rules distinct acts (ACTA_DISTINCT), in either direction.
  const distinctPairs = new Set(Object.entries(options.actaDistinct ?? ACTA_DISTINCT)
    .flatMap(([k, row]) => row.distinctFrom.flatMap((o) => [`${k}|${o}`, `${o}|${k}`])));
  const distinct = (a: string, b: string) => distinctPairs.has(`${a}|${b}`);
  // The minted pins by issuer and incipit, any year (PR #79): a pinned record absent from the run
  // (its entry held, or gone) is compared by incipit as a present one is, not by slug and year alone.
  const pinsBySlug = new Map<string, ActaPin[]>();
  for (const p of [...pins.values()].flat()) {
    const parsed = p.idStatus === 'minted' && p.incipit !== undefined ? parseId(p.id) : null;
    if (parsed === null) continue;
    const k = `${parsed.issuer}|${incipitSlug(p.incipit!)}`;
    pinsBySlug.set(k, [...(pinsBySlug.get(k) ?? []), p]);
  }
  // A survivor answers to its pin in either form: the collision pass gives a year-form id its full date later.
  const present = new Set([...docs.map((d) => d.id), ...survivors.flatMap((c) => [c.record.id,
    ...(c.record.incipit !== undefined ? [mintId(c.record.issuerId, c.record.incipit, c.record.date, { fullDate: true })] : [])])]);
  const ref = (c: ActaCreated) => `${citeRef(c.entry)}, ${c.record.genre}, ${c.record.date}`;
  const named = (ps: ActaPin[]) => ps.map((p) => `${p.id} (pinned on ${citeRef(p.acta)})`).join(', ');
  const inRunHeld = new Set<ActaCreated>();
  for (const c of survivors) {
    if (isPinned.has(c) || c.record.idStatus !== 'minted') continue;
    const taken = (pinsByKey.get(collisionKey(c.record)) ?? []).filter((p) => pinKey(p.acta) !== pinKey(c.entry));
    if (!taken.length) {
      const own = parseId(c.record.id);
      const absent = own === null ? [] : (pinsBySlug.get(`${own.issuer}|${incipitSlug(c.record.incipit!)}`) ?? [])
        .filter((p) => pinKey(p.acta) !== pinKey(c.entry) && !present.has(p.id) && !distinct(pinKey(c.entry), pinKey(p.acta)));
      if (absent.length) {
        inRunHeld.add(c);
        hold(c.entry, 'same-incipit-elsewhere', `the pinned record ${named(absent)} carries the incipit *${c.record.incipit}* and is not of this run; two acts can share an incipit, but the index can print one act twice, and a human decides`);
      }
      continue;
    }
    inRunHeld.add(c);
    // A pin of the year form would be re-minted to the full date by the collision pass; a pin
    // already of the full-date form is left alone by that pass, so the concern is identity.
    const yearForm = taken.filter((p) => !/-\d{4}-\d{2}-\d{2}$/.test(p.id));
    const fullDate = taken.filter((p) => /-\d{4}-\d{2}-\d{2}$/.test(p.id));
    hold(c.entry, 'id-collision', [
      ...(yearForm.length ? [`${named(yearForm)} already carries the slug of *${c.record.incipit}* in ${c.record.date.slice(0, 4)}; minting beside it would put the pinned id through the collision pass, and a pinned id is permanent`] : []),
      ...(fullDate.length ? [`the pinned act ${named(fullDate)} shares the incipit *${c.record.incipit}* and the year ${c.record.date.slice(0, 4)}; a human decides whether the entry is the same act`] : []),
    ].join('; '));
  }
  const groupBy = (key: (c: ActaCreated) => string | null) => {
    const m = new Map<string, ActaCreated[]>();
    for (const c of survivors) {
      const k = key(c);
      if (k !== null) m.set(k, [...(m.get(k) ?? []), c]);
    }
    return m;
  };
  // The owner's rule A (2026-12-26, spec §5.7): "Two entries of the address categories that begin on
  // different pages are distinct acts. The in-run guard does not hold one against the other. An
  // address entry is held as possible identity only against a record of its own genre". Read either
  // way round, so a letter, bull or message of the date neither holds an address entry nor is flagged
  // or held against one. (A page both cite is the page-shared check's, above.)
  const addressPair = (c: ActaCreated, o: ActaCreated) => {
    if (options.withoutRuleA) return false;
    const a = addressRuled(c.entry), b = addressRuled(o.entry);
    return (a && b) || ((a || b) && c.record.genre !== o.record.genre);
  };
  const slugKey = (c: ActaCreated) => (c.record.idStatus === 'minted' && c.record.incipit !== undefined ? `${c.record.issuerId}|${incipitSlug(c.record.incipit)}` : null);
  const dateKey = (c: ActaCreated) => `${c.record.issuerId}|${c.record.date}`;
  const bySlug = groupBy(slugKey);
  const byDate = groupBy(dateKey);
  const rules: { reason: 'same-incipit-elsewhere' | 'possible-identity'; others: (c: ActaCreated) => ActaCreated[]; note: (others: ActaCreated[]) => string }[] = [
    {
      reason: 'same-incipit-elsewhere',
      others: (c) => (bySlug.get(slugKey(c) ?? '') ?? []).filter((o) => pinKey(o.entry) !== pinKey(c.entry) && !distinct(pinKey(c.entry), pinKey(o.entry))),
      note: (others) => `another entry of the run carries the same incipit (${others.map(ref).join('; ')}); two acts can share an incipit, but the index can print one act twice, in two volumes or under two headings, and a human decides`,
    },
    {
      reason: 'possible-identity',
      others: (c) => (byDate.get(dateKey(c)) ?? [])
        .filter((o) => pinKey(o.entry) !== pinKey(c.entry) && (c.record.incipit === undefined || o.record.incipit === undefined)
          && !addressPair(c, o)),
      note: (others) => `${IN_RUN_DATE_NOTE} (${others.map(ref).join('; ')}); only the documents' own text can say whether they are one act (#31)`,
    },
  ];
  for (const rule of rules) {
    for (const c of survivors) {
      const others = rule.others(c);
      if (!others.length) continue;
      const note = rule.note(others);
      const candidates = others.map((o) => candidate(o.record));
      if (!isPinned.has(c)) {
        if (!inRunHeld.has(c)) hold(c.entry, rule.reason, note, candidates);
        inRunHeld.add(c);
        continue;
      }
      // A pinned member is flagged once per reason: beside a flag the widened guard raised,
      // the run's candidates join it.
      // Pinned-only while every candidate, of the shelf or of the run, is a pinned record of the run.
      const pinnedOnly = others.every((o) => isPinned.has(o));
      const prior = flagged.find((f) => f.record === c.record && f.reason === rule.reason);
      if (prior === undefined) flagged.push({ entry: c.entry, record: c.record, reason: rule.reason, note, candidates, pinnedOnly });
      else { prior.note += `; ${note}`; prior.candidates.push(...candidates); prior.pinnedOnly &&= pinnedOnly; }
    }
  }
  for (const c of inRunHeld) collided.add(c);
  const kept = created.filter((c) => !collided.has(c));
  // A pin of the full-date form was minted beside a same-year peer (invariant 11). Where the
  // guards above held every such peer, nothing is left to lead the collision pass to restore
  // the full date: the retained record takes its pin's id here, the pin being permanent
  // (PR #79). Beside a surviving peer -- kept, or a document of the shelf -- the year form
  // stands, and the collision pass extends both, as before.
  const peerKeys = new Map<string, number>();
  for (const d of [...docs, ...kept.map((c) => c.record)]) {
    if (d.idStatus === 'minted' && !d.series) peerKeys.set(collisionKey(d), (peerKeys.get(collisionKey(d)) ?? 0) + 1);
  }
  // Old id to the restored one: a kept record's year-form key is its own (peerKeys), so each old id is one record's.
  const restored = new Map<string, string>();
  const restoredRecords = new Set<DocumentRecord>();
  for (const c of kept) {
    const r = c.record;
    if (r.idStatus !== 'minted' || r.series || r.incipit === undefined || peerKeys.get(collisionKey(r))! > 1) continue;
    const fullId = mintId(r.issuerId, r.incipit, r.date, { fullDate: true });
    if (r.id !== fullId && (pins.get(pinKey(c.entry)) ?? []).some((p) => p.idStatus === 'minted' && p.id === fullId)) {
      restored.set(r.id, fullId);
      restoredRecords.add(r);
      r.id = fullId;
    }
  }
  // The holds and flags above copied the record's id before its restoration (candidates, and
  // notes such as keptNote): they name it by its restored id. A candidate is renewed only if
  // it was copied from the restored record (sourceOf: a held twin of its id, date and title
  // keeps its own); a note's id as a whole token, so a year-form id is not rewritten inside a
  // full-date one, and not where it names a pin of another reference (` (pinned on `: named).
  if (restored.size) {
    const escape = (s: string) => s.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');
    const token = new RegExp(`(?<![\\w:/-])(${[...restored.keys()].map(escape).join('|')})(?![\\w-])(?! \\(pinned on )`, 'g');
    const renew = (c: ActaCandidate): ActaCandidate => {
      const src = sourceOf.get(c);
      return src !== undefined && restoredRecords.has(src) ? { ...c, id: src.id } : c;
    };
    for (const row of [...held, ...flagged]) {
      row.candidates = row.candidates.map(renew);
      row.note = row.note.replace(token, (m) => restored.get(m)!);
    }
  }
  const keptRecords = new Set(kept.map((c) => c.record));
  return { created: kept, held, flagged: flagged.filter((f) => keptRecords.has(f.record)) };
}
