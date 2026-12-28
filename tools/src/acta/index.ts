/**
 * Parser for the *Index documentorum chronologico ordine digestus* of the *Acta Apostolicae
 * Sedis* (acta reference spec §2.2, §4.2; acta volumes spec §4), read from a pypdf text
 * fixture in tools/fixtures/acta/: an annual *Index generalis* PDF (2010-2024, extracted
 * whole) or the index pages of a whole-volume OCR PDF (1909-2002, extracted in pypdf's
 * layout mode). Only the *Acta Summi Pontificis* parts are parsed -- one per pope heading
 * (*I – Acta Francisci Pp.*; *I - Acta Pii Pp. XII* and *IV - Acta Ioannis Pp. XXIII* in
 * 1958; three in 1978); the dicasterial, synodal, conclave and *Diarium* parts are skipped
 * and their headings recorded.
 *
 * Shapes honoured (each has a unit test on an excerpt):
 * - an entry spans lines until the line that ends in dot leaders (or two spaces) and a
 *   page number; a running header, always the first line of a page after the form feed,
 *   can interrupt it, and the layout mode of the volumes can glue a header to a line's end;
 * - the date is printed day-first from 2017 (`5 Dec. 2022`), year-first in 2010-2016
 *   (`2014 Dec. 20`) and in every volume (`1931 Maii 15`); `»` is a ditto mark inheriting
 *   the previous entry's value; in the volumes' three-column layout (ANNO MENSE DIE) a
 *   blank year or month inherits too, while a printed month with a blank day is an entry
 *   the index dates to the month only (`1917 Iul. Universalis Ecclesiae procuratio`;
 *   measured against the page images of 1909 and 1917), which is kept with a
 *   month-precision date and matched by incipit within the month (match.ts) but never
 *   created; a blank day under a blank month is the previous entry's day; the 2018
 *   index's `  Sept. » Chengden.:` (a month and no day, outside the columnar layout) is
 *   the same month-only shape;
 * - month spellings across the century (`Ian.`, `Febr.`, `Mart.`/`Martii`, `Apr.`/`April.`,
 *   `Maii`/`Mai.`, `Iun.`/`Iunii`, `Iul.`/`Iulii`, `Aug.`, `Sept.`, `Oct.`, `Nov.`, `Dec.`
 *   and the full forms), with or without the full stop; stray OCR punctuation between
 *   date tokens (`1978 Ian. - 3`, `» . » 8`, `», » »`) is dropped, an OCR word there
 *   (`» Iunii Jl 29`) is not repaired -- the line reads as month-only and is reported;
 * - the incipit is printed in guillemets (`« Chi è fedele ».`) or bare (`Ius nativum.`),
 *   ended by a full stop or a colon, in the volumes followed by ` - ` and the description
 *   (`Humani generis redemptionem. - Ad Patriarchas …`); the 1909 index prints an incipit
 *   only in guillemets after a genre word (`Constitutio « Promulgandi », de …`) and its
 *   other entries are descriptions, so a fixture can say `bareIncipits: false`;
 * - a constitution erecting a see prints a small-caps toponym (`VuCArien.:`, rendered in
 *   mixed case by the text layer) or, in the volumes, the toponym in capitals followed by
 *   the incipit: `SANTAREMENSIS (Obidensis). Cum sit. - Distractis …` (1958),
 *   `BOACENSIS. - Cum tempora. Detracta …` (1978), so both are read;
 * - the 1909 index opens with the column header (`ANNO MENSE DIE`, `PAG.`) and prints the
 *   table of contents of *Sapienti Consilio* inside its entry (`1.° Congregatio Sancti
 *   Officii`, `» » » CAP. IV. - De horis …`, `II. - TRIBUNALIA.`): those lines are
 *   sub-items, consumed and counted, never entries or category headings;
 * - a line-end hyphen breaks a word (`Sanc-` / `torum`), which pypdf renders with a space
 *   before the hyphen (`cele -`) or as a soft hyphen (U+00AD, the volumes);
 * - the volume is read from the title page (`Vol. CXV`, or 2015's OCR `vol. CvII`) when it
 *   prints one, and is otherwise given by the caller (the volume fixtures carry no title
 *   page); `part` (`I`/`II`) is the caller's, for the double volumes.
 *
 * The volumes of 1932-1957 (AAS 24-49, phase 2b-ii-a; acta volumes spec §9) added, each
 * measured on a named volume and unit-tested on its excerpt:
 * - the pope heading in the OCR's spellings (`1 - ACTA PII PP. XII`, `ACTA Pii PP. XII`,
 *   `PP. Xll`), normalised before the popes-table lookup and recorded as printed
 *   (`popeHeadings`); a category numeral read `IY.`, `XJV`, `i.`, `1`, `I r-`, `XI •-`; a
 *   known heading in mixed case (`XIV - Sacra Consistoria`); the column header as `PAO.`,
 *   `PAS.`, `PAß.`, `PA6.`, `PAe`, `FAS`, `PV(J.`; an act printed before the first category
 *   heading (1933's bull of indiction), reported, its date feeding the ditto chain;
 * - the ditto as `»>`, `>>`, `))`, `.)`, `y>`, `«` (only where a date token follows) or a lone
 *   letter (`» h 3`, `» D »`); junk stuck to a token (`.16`, `20\`, `.Martii`, `Nov,.`,
 *   `1947 Oct. ; 20`); a doubled token (`» Apr. Apr. 1`); the OCR months of OCR_MONTHS,
 *   admitted only where a day follows, and any other word there an unreadable month that
 *   the dittos after it inherit as unreadable until one is printed; a year no volume can
 *   print (`1047`, `3950`, `1963`), read as the one year of the volume's span a digit off
 *   and noted on the entry and its dittos (`dateNote`, `dateNoteRef`), a year the volume
 *   could print (`1919` for 1948 and 1949 alike) never repaired; a year the index does not
 *   print -- a ditto in the year column with nothing above it, a broken token (`19 IS`,
 *   `19Ö4`, `1ÍS50`), an impossible year no repair fits (`3918`) -- dates the entry
 *   `????-MM-DD`, inherited by the dittos after it, for a curated correction to supply;
 * - a date the layout mode set beside the last line of the entry before, given to the
 *   blank-dated entry after it; a blank-dated entry at the page's hanging indent, shaped
 *   as an entry opens, and a continuation line at the entry column that is not, on a page
 *   whose entries open `Incipit. - …`; a blank-dated entry dated by its own description
 *   (`… datus, die 16 mensis Aprilis, anno 1939`);
 * - a page glued to a leader dot (`.154`) or followed by junk (`47'`, `226 ,`), an entry of
 *   up to twenty lines, the translations listed under an act consumed as sub-items outside
 *   the parse rate (TRANSLATION_RE), a header's page number fused to a word cut off;
 * - the incipit's dash without its spaces (`Quae rei sacrae.-Fines`), a comma for the full
 *   stop, a bullet before the dash (`•-`), a stray mark before the incipit (`.Mirabilis`); a
 *   mixed-case see with its vernacular in parentheses (`De Sienhsien (De Kinghsien). -`),
 *   a see and an incipit both ended by a full stop (`Riopretensis. Decessor Noster. -`),
 *   a see-shaped head under the constitutions (`Kaying. -`, `Urbis. -`) and, under the
 *   letters, a diocese the index enters an act under (`Passaviensis dioecesis. -`); the
 *   addressee of a letter entered without an incipit (`Ad Emum P. D. …`) never an incipit.
 *
 * The volumes of 1959-1977 (AAS 51-69, phase 2b-ii-b) added, each measured on a named volume
 * and unit-tested on its excerpt:
 * - a page in pypdf's default mode (fetch-acta.sh falls back to it where the layout mode
 *   fuses lines, most pages of AAS 52, 54-58, 60 and 68): every line at the margin, so the
 *   page is *flat* -- no blank-dated entry is looked for on it -- and the index's title,
 *   which that mode renders after the first page's entries, is skipped wherever it stands;
 *   a volume fixture is read from its first line, since it is the index's pages;
 * - the pope heading with a full stop after the word (`I - ACTA. PAULI PP. VI`, AAS 67) or
 *   with digits in the name (`II - ACTA I0A1OTS PP. XXIII`, AAS 51: an OCR genitive listed
 *   in popes.ts); the synod's part numbered without the word (`II - SYNODUS EPISCOPORUM`, AAS 69);
 * - headings unnumbered and in mixed case (`Litterae Encyclicae`, `Litterae Apostolicae`,
 *   AAS 59, 1967), read as headings only where the words are a known category; the column
 *   header glued to a heading (`XIV - NUNTII SCRIPTO DATI PAG.`, AAS 51, 66); an OCR `^`
 *   after a heading's second line (AAS 52); the numeral as `XI- -` (AAS 66);
 * - the ditto as `%` (AAS 52), `->` (AAS 53), `Ä` (AAS 58); the months `Maü`, `Dee`, `Mail`,
 *   `Eebr`, `lui` (OCR_MONTHS); a year with its last digit broken (`196S`, AAS 55), `????`;
 * - the page number alone on its line where the default mode lost the entry's other lines
 *   (AAS 58), read as the page unless the line before already ends in one (AAS 48); a page
 *   with a quote before it (`'563`, AAS 58).
 *
 * The volumes of 1979-2002 and the index PDFs of 2010-2014 (AAS 71-94, 102, 103, 105, 106;
 * phase 2b-ii-c) added, each measured on a named source and unit-tested on its excerpt:
 * - the pope's part numbered with a full stop and no dash (`I. ACTA IOANNIS PAULI PP. II`,
 *   AAS 86), a heading the same way (`I. LITTERAE ENCYCLICAE`, AAS 91), the OCR's `PP. Il`
 *   (AAS 80); `EX ACTIBUS PAULI PP. VI` at the end of the pope's part (AAS 71), read as a
 *   pope heading; the 2013 index's `SEDIS VACANTIS ACTA` and `CONCLAVE` as parts, skipped;
 * - the journeys headed one by one (`EX HABITIS DUM SUMMUS PONTIFEX … PERAGRAT DELECTAE
 *   ALLOCUTIONES`, with the OCR's `Ex`, `ex`, `PEBAGBAT DETECTAE`), mapped by shape in
 *   categories.ts; the acts under one heading numbered `I.`, `II.` in the entry text (AAS 76);
 * - page numbers above 1,500 (the ceiling is now MAX_PAGE, 1,900: AAS 80 has 1,868 pages);
 *   the months `Iuli`, `Oec`, `Mal` (AAS 80), the dittos `yf`, `jff` (AAS 80) and `y?` (AAS
 *   71); the OCR's doubled year at the head of a line (AAS 78), never a page; a `9` in the
 *   year column before two dittos (AAS 48), the ditto; a stray mark inside the guillemets
 *   (`«.Deus tantum »`, AAS 81); the scan margin's marks on one page of AAS 89, dropped where
 *   a page has eight or more lines ending so; the annexes and undated statutes listed under
 *   an act (`Adnexum: …`, `Statuto …`, `Decretum bullae adnexum: …`), consumed as sub-items;
 *   an act cited at two pages (`138, 261`, the 2014 index), the rest kept as `alsoPages`;
 * - the 2010 and 2011 index PDFs' typography: spaced digits of a page and a day (`.... 6 8 1`,
 *   `»» 3 0`), the doubled ditto (`»»`), a header or a heading glued to the text, a full stop
 *   after the day, and a narrower column whose full line runs to forty characters (`fullLine`).
 *
 * The parse rate (spec §4) is measured per fixture: entries parsed against the lines of
 * the pope parts that end in a page number, with the lines consumed without an entry
 * counted; `parseRate` computes it from the `stats` the result carries.
 */
import { categoryForHeading, normaliseHeading, PRINTED_HEADING_LINES } from './categories.js';
import { labelForBracket, popeForGenitive } from './popes.js';

export interface ActaEntry {
  /** The gazette: the AAS (every parsed index) or the ASS (the entries the scanner synthesises from a volume body, ass.ts). */
  series: 'AAS' | 'ASS';
  volume: number;
  year: number;
  /** The part of a double volume (`I`/`II`, 1917 and 1983); absent otherwise. */
  part?: 'I' | 'II';
  page: number;
  /**
   * The further pages the index cites the act at, where it prints more than one (`« Deus
   * caritas ». – Venerabili Servae Dei Mariae Janer Anglarill Beatorum honores decernuntur
   * 138, 261`, the 2014 index: the letter printed twice in AAS 106). `page` is the first;
   * the creator cites one page only where a curated row (ACTA_REPRINTS) says which.
   */
  alsoPages?: number[];
  /** The pope as the part heading names him, in the nominative: 'Franciscus', 'Pius XII'. */
  pope: string;
  /** The category heading, in normalised upper case ('LITTERAE APOSTOLICAE MOTU PROPRIO DATAE'). */
  category: string;
  /**
   * ISO date after ditto resolution -- `YYYY-MM-DD`, or `YYYY-MM` for an entry the index
   * dates to the month only (a printed month and a blank day, in the volumes' columnar
   * layout). A month-only entry is matched by incipit within the month and never created.
   */
  date: string;
  /**
   * A reading the parser took of the date beyond what the line prints -- an OCR digit
   * of the year repaired (`1047` for 1947), a ditto year with nothing before it read as
   * the volume year -- reported beside the entry; the creator never mints from it.
   */
  dateNote?: string;
  /** For a note inherited by ditto: the curation key (`year:page`) of the entry whose line carried the misread token, so one curated confirmation of that entry confirms the chain. */
  dateNoteRef?: string;
  /**
   * Set by the join, never by the parser (match.ts correctedEntries): the key of the ACTA_INDEX_CORRECTIONS
   * row, marked `chain`, whose year confirmed this entry's unprinted year through its ditto chain.
   */
  dateConfirmedBy?: string;
  /**
   * The journey's dated line with no words (see the parser's `wordless`) whose year and month
   * this entry inherits by ditto, whitespace run together: the entry's date is read through a
   * line that opens no entry of its own, and the reports list it (the deferred addresses, Task 4b).
   */
  dateFromWordless?: string;
  /** The incipit, guillemets and trailing punctuation stripped; null when the entry prints none. */
  incipit: string | null;
  /**
   * Whether the incipit is printed in guillemets (`« Chi è fedele »`), the index's mark for
   * a vernacular incipit -- although the 2019 canonisation decretals wrap Latin ones too,
   * so the mark evidences the printing, not the language. False for a bare incipit and
   * for an entry without one.
   */
  quoted: boolean;
  /** The toponym of a constitution, as extracted ('VuCArien.', 'SANTAREMENSIS (Obidensis)'); null otherwise. */
  toponym: string | null;
  /** The rest of the entry text, leaders and page removed. */
  description: string;
  /** The entry's lines exactly as extracted, joined by newlines, for the report. */
  raw: string;
  /**
   * A journey's sub-heading the parser consumed under the journeys' heading, its category kept
   * (`EX HABITIS DUM SUMMUS PONTIFEX IN AFRICAM PERAGRAT DELECTAE ALLOCUTIONES` under `ITINERA
   * APOSTOLICA`, AAS 72 (1980) 595-600): read by the journeys' class rule (address.ts,
   * itineraClass; the owner's ruling 2 of 2026-12-28). Absent elsewhere.
   */
  subHeading?: string;
  /**
   * Where the page came from when the index did not print it (phase 2b-iii-b, spec §10.3):
   * `recovered` from the volume body by the sidecar, `reading` from a curated row
   * (ACTA_PAGE_READINGS), `split` from a curated split's store reading (ACTA_INDEX_SPLITS),
   * `curated` for an entry the parser reads none of, added whole from a curated row
   * (ACTA_CURATED_ENTRIES). Absent for a page read from the index line.
   */
  pageSource?: 'recovered' | 'reading' | 'corrected' | 'split' | 'curated';
  /**
   * The page the index line prints where a curated correction (ACTA_PAGE_CORRECTIONS)
   * replaced it with the page the volume opens the act at -- the OCR's `530` for *Casti
   * connubii* at 539, the index's `946` for a constitution that opens at 947. Kept for
   * the report; `page` is the act's.
   */
  printedPage?: number;
  /**
   * Set on the second entry of a curated split (ACTA_INDEX_SPLITS), whose incipit the row reads
   * from the act itself: no OCR reading the creator's damage guard is for (`Il 27 aprile`, the
   * date its incipit opens with being the text's).
   */
  incipitCurated?: true;
  /**
   * An ASS entry's first eight words after the salutation line (ass volumes spec §3): the
   * scanner cannot know how many words the shelf's incipit has, so `incipit` is null and
   * the matcher reads a candidate's incipit slug as a word-boundary prefix of this (match.ts).
   */
  opening?: string;
  /** How an ASS entry was found: from the act's dateline, from an allocution's heading, or from a curated reading (ASS_READINGS). */
  anchor?: 'dateline' | 'heading' | 'reading';
  /** The lines an ASS entry's fields were read from, as extracted (ass.ts, AssEvidence). */
  evidence?: { heading: string; salutation: string | null; opening: string; dateline: string | null; header: string; subscription: string | null };
}

/** An entry the index opened whose page the OCR lost: everything the line prints but the page (spec §10.3). */
export type PagelessEntry = Omit<ActaEntry, 'page' | 'alsoPages' | 'pageSource'>;

export interface ActaParseStats {
  /** Lines of the pope parts (blank lines and headers excluded). */
  lines: number;
  /** Lines of the pope parts that end in a page number -- the denominator of the parse rate. */
  pageLines: number;
  /** The same, under a category heading the registry harvests (`yes` or `partly`), and the entries parsed there. */
  harvestedPageLines: number;
  harvestedEntries: number;
  /** Lines that opened an entry (a date was read). */
  dateLines: number;
  /** Entries parsed, with a page. */
  entries: number;
  /** Entries whose date is month-only (a printed month, no day). */
  monthOnly: number;
  /** Entries opened by a date line that never reached a page number (flushed as defects). */
  withoutPage: number;
  /** Sub-item lines consumed (the 1909 table of contents of *Sapienti Consilio*; the translations the volumes of 1939-1957 list under an act). */
  subItems: number;
  /** Of the sub-items, the translation lines (`E textu latino versio anglica 645`): the act again in another language, outside the parse rate's denominator. */
  translations: number;
  /** Lines of the pope parts consumed without producing an entry: sub-items, defects, subtitles. */
  consumed: number;
  /** Pageless entries given a page by a sidecar or a curated reading (recover.ts). */
  recovered: number;
}

export interface ActaParseResult {
  volume: number;
  year: number;
  part?: 'I' | 'II';
  entries: ActaEntry[];
  /** The entries opened without a page (`stats.withoutPage` counts them), for the page recovery; each is also a defect. */
  pageless: PagelessEntry[];
  /** Category headings (normalised) that categories.ts does not list, with the pope part. */
  unseenHeadings: string[];
  /** Pope part headings the popes table does not list (`ACTA LEONIS PP. XIII`), as printed. */
  unmappedPopes: string[];
  /** Every pope part heading as printed, in order (`1 - ACTA PII PP. XII`, `I - ACTA Pii PP. XII`): the report lists the OCR variants. */
  popeHeadings: string[];
  /** Headings of the parts skipped (dicasteries, synod, conclave, Diarium), in order. */
  skippedParts: string[];
  /** Headings of the synod's own parts, read under the volume's first pope (SYNOD_HEADING_RE), in order. */
  synodParts: string[];
  /** Lines and entries the parser could not read, each with the category it was under. */
  defects: { category: string; message: string }[];
  stats: ActaParseStats;
}

export interface ActaParseOptions {
  year?: number;
  /** The volume, for a fixture without a title page (the volume fixtures). Checked against the printed one when both exist. */
  volume?: number;
  part?: 'I' | 'II';
  /**
   * The volumes' three-column layout (ANNO MENSE DIE), where a blank year or month is a
   * ditto and a printed month with a blank day is a month-only date. Off for the index
   * PDFs, where every ditto is a printed `»` and a bare `12 …` line is a continuation.
   */
  columnar?: boolean;
  /**
   * Whether a bare head before the first full stop can be an incipit (`Ius nativum. De
   * …`). False for the 1909 index, which prints incipits only in guillemets after a genre
   * word and describes every other act without one (measured on the fixture: no entry of
   * AAS 1 prints a bare incipit), so that a short description is never read as one.
   */
  bareIncipits?: boolean;
  /** The least length of a full line whose page follows one space, for an index PDF: 55 (the default), or 40 for the narrow column of 2010-2011. */
  fullLine?: 40 | 55;
  /**
   * The heading lines read as printed (categories.ts PRINTED_HEADING_LINES by default). For
   * comparison only: tools/acta-addresses-report.ts passes an empty set to measure the entries
   * the printed lines move (`XÍII - ALLOCUTIONES`, AAS 63 (1971)). Never passed by the harvest.
   */
  printedHeadingLines?: ReadonlySet<string>;
}

const MONTHS: Record<string, number> = {
  ian: 1, ianuarii: 1, feb: 2, febr: 2, februarii: 2, mar: 3, mart: 3, martii: 3,
  apr: 4, april: 4, aprilis: 4, mai: 5, maii: 5, iun: 6, iunii: 6, iul: 7, iulii: 7,
  aug: 8, augusti: 8, sep: 9, sept: 9, septembris: 9, oct: 10, octobris: 10,
  nov: 11, novembris: 11, dec: 12, decembris: 12,
};
/**
 * The month a token names. The index PDFs print the abbreviations only (`Ian.` … `Dec.`,
 * `Maii`), and a full form there (`25 Novembris 2018`) is prose inside an entry; the
 * volumes print both (`Iunii`, `Martii`, `April.`).
 */
const ABBREVIATED_MONTH_RE = /^(Ian|Febr?|Mart?|Apr|Maii|Iun|Iul|Aug|Sept?|Oct|Nov|Dec)\.?$/;
/**
 * The OCR's misreadings of a month in the volumes' month column, each measured on the
 * volumes of 1932-1957 and unambiguous: no other Latin month shares the letters. `Man` /
 * `Mah` for *Maii* (AAS 25 (1933) 516 `1932 Man 2 Apostolica Sedes`, whose constitution
 * is dated *die secunda mensis Maii* at AAS 25 p. 28; AAS 25 p. 520 `» Mah 1 Singulari
 * quodam`; AAS 27 (1935) `1934 Man .1 Clarissima Agrigentina civitas`), `Marth` for
 * *Martii* (AAS 25), `Innii` for *Iunii* (AAS 34, 1942), `Apri` / `Âpr` for *Apr.* (AAS
 * 42, 1950), `Ott` for *Oct.* (AAS 45, 1953), `Noy` / `NOY` / `NOV` / `NOT` / `ÏTov` for
 * *Nov.* (AAS 24, 26, 33, 35, 41), `Oet` for *Oct.* (AAS 47 (1955) 867, `19Ö4 Oet. 7 Ad
 * Sinarum gentem`, the encyclical of 7 October 1954), `Doc` / `Deo` for *Dec.* (AAS 28 (1936) `1935 Doc. 26
 * Ad catholici sacerdotii`, the encyclical of 20 December 1935 -- the day too is the OCR's;
 * AAS 46 (1954) `1953 Deo. 14 Decretum`). A misreading not listed here is an unreadable
 * month, reported, never inherited from the entry before (readDateLine).
 */
const OCR_MONTHS: Record<string, number> = {
  Man: 5, Mah: 5, Marth: 3, Innii: 6, Apri: 4, Âpr: 4, Ott: 10, Oet: 10, Noy: 11, NOY: 11, NOV: 11, NOT: 11, ÏTov: 11, Doc: 12,
  // The volumes of 1959-1977 (AAS 51-69, phase 2b-ii-b): `Maü` for *Maii* (AAS 54 (1962)
  // 894, `1961 Maü 5 URBIS. Inter frequentissima`), `Mail` for *Maii* (AAS 66 (1974) 762,
  // `» Mail 11 Mira eademque`), `Dee` for *Dec.* (AAS 66 (1974) 762, `1973 Dee. 13 Quod
  // pastorale`, the letter of 13 December 1973 erecting the delegation in Chad), `Eebr`
  // for *Febr.* (AAS 55 (1963) 1077, `Eebr. 9 Ad praelatos … Tribunalis Sacrae Romanae
  // Rotae`), `lui` for *Iul.* (AAS 61 (1969) 840, `» lui. 26 Fidelium Hispanorum`).
  Maü: 5, Mail: 5, Dee: 12, Eebr: 2, lui: 7,
  // The volumes of 1979-2002 (AAS 71-94, phase 2b-ii-c): `Iuli` for *Iul.* (AAS 80 (1988)
  // 1827, `» Iuli. 2 Ecclesia Dei`, the motu proprio dated *die altero mensis Iulii, anno
  // MCMLXXXVIII* at p. 1498), `Oec` for *Dec.* (AAS 80 p. 1830, `» Oec. 11 Qui loco Petri`,
  // the letter dated *die xi mensis Decembris, anno MDCCCCLXXXVII* at p. 367) and `Mal`
  // for *Maii* (AAS 80 p. 1832, `» Mal. 22 « Il tempo è compiuto »`, the letter dated
  // *Dal Vaticano, 22 Maggio 1988* at p. 1295), each read in the volume PDF on 2026-09-13.
  Iuli: 7, Oec: 12, Mal: 5,
};
/**
 * The month a token names: a Latin month in any of the century's spellings, case-folded
 * (`ian.`, AAS 40), or -- only where `dayFollows`, so that a word opening a continuation
 * line (`Deo dicatum 14`, `Man …`) is never a month -- one of the OCR misreadings above.
 */
const monthOf = (token: string, columnar: boolean, dayFollows = false): number | undefined => {
  if (!columnar) return ABBREVIATED_MONTH_RE.test(token) ? MONTHS[token.replace(/\.$/, '').toLowerCase()] : undefined;
  if (!/^[A-Za-zÂÏ][a-zü]{1,9}\.?$/i.test(token)) return undefined;
  const bare = token.replace(/\.$/, '');
  return MONTHS[bare.toLowerCase()] ?? (dayFollows ? OCR_MONTHS[bare] : undefined);
};
const DITTO_RE = /^»[,.]?$/;
/**
 * The volumes' OCR renders a `»` as `»>`, `>>`, `))`, `.)`, `j>`, `f>`, `•»`, `«`, or as a
 * lone letter (`h`, `s`, `i`, `D`) where the ditto stands (AAS 24-49, measured in
 * readDateLine's comment): after the junk characters are stripped from a token, one of
 * these in a date column is a ditto. A lone letter is one only where a date token has
 * already been read on the line and a day or a capitalised word follows.
 */
const COLUMNAR_DITTO_RE = /^[a-z]?[»>)]{1,2}$/;
/** `«` for `»` (AAS 43 (1951) `» « 11 Africa Meridionalis`), `%` for `»` (AAS 52 (1960) 1033, `% » » PORTUS MORESBY`): a ditto only where a date token follows (readDateLine). */
const COLUMNAR_DITTO_INNER_RE = /^[«%]$/;
/** A lone letter where a ditto stands (`» h 3`, `» D »`; `Ä » 20`, AAS 58 (1966) 1207). */
const COLUMNAR_DITTO_LETTER_RE = /^[a-zA-ZÀ-ÿ]$/;
/** Stray OCR punctuation between date tokens (`1978 Ian. - 3`, `» . » 8`, `1950 Ian. • 14`, `1947 Oct. ; 20`). */
const DATE_JUNK_RE = /^[-–—.,'^•;:*"]$/;
/** The junk the OCR sticks to a date token: `.16`, `20\\`, `.Martii`, `Nov,.`, `Aug-`, `2$>`, `->` for `»` (AAS 53 (1961) 843), `y?` for `»` (AAS 71 (1979) 1634). */
const TOKEN_JUNK_RE = /^[-.,'"•^*:;\\/(]+|[.,'"•^*:;\\/?-]+$/g;
const YEAR_TOKEN_RE = /^\d{4}\.?$/;
/**
 * The largest page number a line can end in and be read as a page: below every year the
 * index prints (1908 and later), above every volume's page count -- AAS 80 (1988), the
 * thickest, has 1868 pages (tools/fixtures/acta/README.md), and four volumes of 1979-1990
 * exceed the 1500 the eras before them stayed under (AAS 71 (1979) 1718, 79 (1987) 1647,
 * 82 (1990) 1703), which is what raised the ceiling from 1500.
 */
const MAX_PAGE = 1900;
const DAY_TOKEN_RE = /^\d{1,2}$/;
/** A month-shaped word that is not a month: an OCR misreading the table above does not list. */
const WORD_TOKEN_RE = /^[A-Za-zÀ-ÿ]{3,10}\.?$/;

/**
 * A running header: the first non-blank line of a page (`1468 Acta Apostolicæ Sedis –
 * Commentarium Officiale`, `Index documentorum chronologico ordine digestus 1469`, the
 * volumes' `836 Index documentorum` / `chronologico ordine digestus. 837`, or the bare
 * page number left when the OCR lost the words), and the phase-1 forms wherever they stand.
 */
// The volumes of 1995-2002 set the header's dash as an em dash (`902   Acta Apostolicae
// Sedis — Commentarium Officiale`, AAS 92 (2000) 902), and the OCR of AAS 93 (2001) 894
// reads `Ada Apostolicae Sedis`.
const RUNNING_HEADER_RE =
  /^\s*(\d+\s+A[cd]ta Apostolic(?:ae|æ) Sedis\s*[–—-]\s*Commentarium Officiale|Index documentorum chronologico ordine digestus\s+\d+)\s*$/;
const PAGE_TOP_HEADER_RE = /Index documentor|chronologico ordi\w*ne digest|^\s*[^\s\d]{0,2}\d{1,4}\s*$/;
/**
 * The index's running header standing alone on a page's first line, with its page number
 * (`Index documentorum chronologico ordine digestus 965`) -- narrower than
 * `PAGE_TOP_HEADER_RE`, which also admits a bare page number and a header with text after
 * it. Used to find the first page of the 2006 index, whose text layer prints no title line.
 */
const RUNNING_HEADER_ONLY_RE = /^\s*Index documentorum chronologico ordine digestus\s+\d{1,4}\s*$/;
/** A page's first line that is not blank, its trailing whitespace cut; the empty string where the page has none. */
const firstNonBlankLine = (page: string): string => (page.split('\n').find((l) => l.trim() !== '') ?? '').replace(/\s+$/, '');
/**
 * A running header the text layer of the 2010 and 2011 index PDFs glues to the first
 * line of the page's text with no break at all: `Index documentorum chronologico ordine
 * digestus 9612010 Maii 1 Divini Salvatoris` (the header's page 961, then the entry;
 * AAS 102 (2010) 961), `962 Acta Apostolicae Sedis – Commentarium OfficialeVIII –
 * LITTERAE PASTORALES` (then a heading). The header is cut off and the rest read, where
 * what follows the header's page number is a year of the index's era, a ditto, a
 * numbered heading or a capitalised word; the page number is read lazily so that
 * `9612010` splits as 961 + 2010.
 */
const HEADER_PREFIX_RE = /^\s*(?:\d{1,4}\s+Acta Apostolic(?:ae|æ) Sedis\s*[–-]\s*Commentarium Officiale|Index documentorum chronologico ordine digestus\s*\d{1,4}?)(?=(?:19|20)\d\d\s|»|[IVX]{1,5}\s*[–-]\s*[A-Z]|[A-Z][a-z])/;
/**
 * The same text layer glues a heading to the page number of the entry before it
 * (`Ad Sacrorum Alumnos Sacerdotali exeunte Anno .... 7 9 3IV – LITTERAE APOSTOLICAE
 * « MOTU PROPRIO » DATAE`, AAS 102 (2010) 960; `.... 7 2 3III – CONSTITUTIONES
 * APOSTOLICAE`, AAS 103 (2011)): the line is split before the numeral.
 */
const GLUED_HEADING_RE = /(\d)(?=[IVX]{1,5}\s*[–-]\s*[A-Z]{3})/;
/** A heading after stray quotes the OCR set at the head of its line: `' ' VIII - ALLOCUTIONES` (AAS 33 (1941)). */
const QUOTED_HEADING_RE = /^\s*(?:['’‘"`]+\s*)+([IVX]{1,5}\s*[–—-]\s*[A-Z][A-Z .]{2,})$/;
/** A heading glued into the last word of a line: `Ad quosdaXI - ALLOCUTIONES` (AAS 85 (1993)). */
const INLINE_HEADING_RE = /(?<=\p{Ll})([IVX]{1,5}\s*[–—-]\s*[A-Z][A-Z .]{2,})\s*$/u;
/** Whether a numbered heading names a category the table knows: only a known heading is recovered so. */
const knownHeading = (h: string): boolean => categoryForHeading(normaliseHeading(h.replace(/^[IVX]{1,5}\s*[–—-]\s*/, ''))) !== null;
/**
 * The 2010 and 2011 index PDFs space the digits of a page number (`.... 6 8 1`, `. . . 5
 * 2 4`, `.... 1 3 7`; 132 and 159 lines of the two fixtures, none in any other index)
 * and of a day (`»» 3 0 Missionalem Ecclesiae`, `»» 1 1 Cum Servus Dei`), print the
 * year's and the month's dittos as one token (`»» »`, `»» 3 0`) and once set a full stop
 * after the day (`2010 Nov. 20. S. Maria Odigitria`). Each is undone on the line before
 * it is read, in the index PDFs only (the volumes' layout mode spaces nothing so).
 */
const SPACED_PAGE_END_RE = /(?:(?:\s*\.){2,}|\s*…|\s{2,})\s*(\d(?: \d){1,3})\s*$/;
const DOUBLED_DITTO_RE = /^(\s*)»»(?=\s)/;
const SPACED_DAY_RE = /^(\s*(?:\d{4}|»)\s+(?:[A-Z][a-z]{2,4}\.?|»)\s+)(\d) (\d)(?=\s)/;
const DOTTED_DAY_RE = /^(\s*(?:\d{4}|»)\s+[A-Z][a-z]{2,4}\.?\s+\d{1,2})\.(?=\s)/;
/**
 * The layout mode of the 2003-2009 index PDFs (spec §11.2; fixtures extracted with the
 * spaces collapsed) glues the third ditto to the opening guillemet (`» » »« Cum vis ut ».`),
 * the year's and month's dittos to the day (`»»14 De universo dominico`; `»»3 0 Sapientia`,
 * which the spaced-day rule then reads) and the day to the text (`» » 12Ad Congressum`;
 * `2005 Dec. 25Deus Caritas est`). Each is undone at the date position only. Counted on
 * 2026-09-21 over the seven fixtures as the lines each rule rewrites, each rule in its place
 * in `untangleIndexLine` below, for 2003, 2004, 2005, 2006, 2007, 2008 and 2009 in turn:
 * the guillemet rule 11, 16, 15, 18, 4, 8, 11 lines (83); the ditto-day rule 0, 6, 5, 6, 6,
 * 9, 6 (38); the day-text rule 0, 0, 0, 2, 8, 0, 1 (11). Every year prints at least one
 * shape. (Counted instead as the entries the parse loses with one rule disabled, the
 * guillemet row is the same, ditto-day is 0, 6, 5, 6, 5, 8, 5 and day-text 0, 0, 0, 2, 7,
 * 0, 1: a glued line can still open an entry, wrongly dated.) Measured over the 2010-2024
 * fixtures on 2026-09-21: 0 lines match (none).
 */
const GLUED_DITTO_GUILLEMET_RE = /^(\s*(?:\d{4}|»)\s+(?:[A-Z][a-z]{2,4}\.?|»)\s+)»«(?=\s*[A-Z])/;
const GLUED_DITTO_DAY_RE = /^(\s*)»»(?=\d)/;
const GLUED_DAY_TEXT_RE = /^(\s*(?:\d{4}|»)\s+(?:[A-Z][a-z]{2,4}\.?|»)\s+\d{1,2})(?=[A-Z«])/;
const untangleIndexLine = (line: string): string => {
  let l = line.replace(SPACED_PAGE_END_RE, (m, digits: string) => m.replace(digits, digits.replace(/ /g, '')));
  l = l.replace(GLUED_DITTO_DAY_RE, '$1» » ');
  l = l.replace(DOUBLED_DITTO_RE, '$1» »');
  l = l.replace(DOUBLED_DITTO_RE, '$1» »');
  l = l.replace(GLUED_DITTO_GUILLEMET_RE, '$1» «');
  l = l.replace(SPACED_DAY_RE, '$1$2$3').replace(DOTTED_DAY_RE, '$1');
  l = l.replace(GLUED_DAY_TEXT_RE, '$1 ');
  return l;
};
/** A header the layout mode glued to the end of a line: `… Coloniensem,536   Index documentorum`. */
const GLUED_HEADER_RE = /(?<=\S)\s{3,}(?:\d{1,4}\s+)?(?:Index documentor.*|chronologico ordi\w*ne digest.*)$/;
/** The chronological index's title lines (`INDEX DOCUMENTORUM` / `CHRONOLOGICO ORDINE DIGESTUS`), which a volume fixture opens with. */
const TITLE_LINE_RE = /^\s*(?:INDEX DOCUMENTORUM|CHRONOLOGICO ORDINE DIGESTUS)\s*$/;
/** A line of OCR noise: one or two characters that are neither capitals, digits nor ditto marks (`i`, `^`, `•`), or the scan margin's `i i` and `S'` (AAS 89 (1997) 890). */
const NOISE_LINE_RE = /^\s*(?:[^\sA-Z0-9«»]{1,2}|[a-z] [a-z]|[A-Z]['’])\s*$/;
/**
 * The default extraction mode runs several entries onto one physical line where the
 * OCR's line boxes overlap (AAS 23 p. 531; fetch-acta.sh falls back to that mode for
 * such a page): the page number is the only reliable terminator, and a line is split
 * after a page number that a date's tokens follow (`… « Kerum novarum ». . 177 » Iunii
 * Jl 29 Non abbiamo bisogno …`).
 */
const RUN_TOGETHER_RE = /((?:\s\.|\s•)*\s\d{1,4})\s+(?=(?:»[,.]?|\d{4})\s+(?:»[,.]?|[A-Z][a-z]{2,9}\.?)\s)/g;
/**
 * A line the layout mode interleaved from two entries: prose, a wide gap, prose (the
 * safety net behind fetch-acta.sh's fallback; the line and its entry are reported, and
 * no page is read from it).
 */
const INTERLEAVED_RE = /[A-Za-z]{2,},? [A-Za-z]{2,}[,.]? {12,}[A-Za-z]/;
/**
 * The column header of the volumes: `ANNO MENSE DIE`, `MENSE I DIE`, `PAG.`, in any OCR
 * spelling -- the 1932-1957 volumes print `PAG.` 133 times and `PAO.`, `PAS.`, `PAß.`,
 * `PA6.`, `PAe`, `FAS`, `PV(J.`, `PAG..`, `PAG»`, `, PAG.` beside it (measured over the 26
 * fixtures); AAS 14 (1922) 709: `ANNO MUNSE DIE`.
 */
const COLUMN_HEADER_RE = /^[\s.,'"•»-]*(?:(?:ANNO|MENSE|MUNSE|DIE|DXE|D1E|PA[GSOEeß6]|FAS|PV\(J|I|i|')[\s.,'"•»-]*)+$/;
// The parts are numbered `II – `, `IV. – `, `I. — ` or (2018's Diarium) not at all.
// The OCR reads the numeral as `1` (AAS 32, 1940: `1 - ACTA PII PP. XII`), `IL` (`IL - ACTA
// SS. CONGREGATIONUM`, AAS 25) or `U` (`U - ACTA SS. CONGREGATIONUM`, AAS 32): any short
// token before the dash is the numeral, since the words after it are what is read. AAS 67
// (1975) sets a full stop after the word (`I - ACTA. PAULI PP. VI`), and AAS 51 (1959)
// reads John XXIII's name as `I0A1OTS` (`II - ACTA I0A1OTS PP. XXIII`), digits inside the
// word: both are read, the second through the popes table's OCR spellings (popes.ts).
// AAS 69 (1977) numbers the synod's part without the word (`II - SYNODUS EPISCOPORUM`, p.
// 764, the pope's three allocutions at the fifth synod), between the pope's part and the
// dicasteries': a part, skipped as `ACTA SYNODI EPISCOPORUM` is.
// AAS 86 (1994) 1028 numbers the pope's part with a full stop and no dash (`I. ACTA
// IOANNIS PAULI PP. II`): the first extraction read nothing of 1994. The 2013 index
// numbers the interregnum as parts of its own between the two popes' (`II – SEDIS
// VACANTIS ACTA`, `III – CONCLAVE`, before `IV – ACTA FRANCISCI PP.`), as 1958 and 1963
// number *Acta in morte* and *Acta Conclavis*: skipped with them.
// AAS 71 (1979) 1641 prints one act of Paul VI at the end of John Paul II's part under
// `EX ACTIBUS PAULI PP. VI` and a `LITTERAE APOSTOLICAE` heading of its own (*Quae per
// caritatem*, 7 May 1978, p. 1617): a pope heading in the genitive as `ACTA PAULI PP. VI`
// is, read as one (normalisePopeHeading), so the entry is Paul VI's.
/**
 * Exported for the conciliar reader (src/acta/conciliar.ts), which needs the same answer to
 * "does this line open a part?" when it decides where the council's part ends. A list of its own
 * there drifted from this one (review of PR #61): it knew `ACTA` and `SACRA` and not `EX ACTIBUS`,
 * `SYNODUS EPISCOPORUM`, `CONCLAVE` or `SEDIS VACANTIS ACTA`.
 */
export const PART_HEADING_RE = /^\s*(?:[A-Za-z0-9]{1,4}\.?\s*r?[–—-]\s*|[IVX]{1,4}\.\s+)?((?:ACTA\.?|EX ACTIBUS)\s+[A-Za-z].*|DIARIUM\s+[A-Z].*|CARDINALIUM COMMISSIO.*|SYNODUS EPISCOPORUM\s*|DOCUMENTA SYNODI EPISCOPORUM\s*|SEDIS VACANTIS ACTA\s*|CONCLAVE\s*)$/;
/**
 * The synod's headings (categories.ts, the *Synodus Episcoporum* row): `SYNODUS EPISCOPORUM`,
 * `ACTA SYNODI EPISCOPORUM` (2014-2024), `DOCUMENTA SYNODI EPISCOPORUM` (AAS 63 (1971), 72 (1980))
 * and `ACTA SYNODALIA` (AAS 72 (1980) 584). Numbered as the open pope part's next category, the
 * heading is a category of that part; otherwise it is a part of its own, read under the
 * volume's first pope (the acts it prints are the pope's or the synod's: the owner's ruling 1
 * of 2026-12-28, "whether acts are attributed to a Pope or to a synod, we should still harvest
 * them"). Either way its lines reach the creator, which tells the two apart (create.ts, synodClass).
 */
export const SYNOD_HEADING_RE = /^(?:SYNODUS EPISCOPORUM|ACTA SYNODI EPISCOPORUM|DOCUMENTA SYNODI EPISCOPORUM|ACTA SYNODALIA)\s*$/;
/** `ACTA PII PP. X.`, `ACTA IOANNIS PAULI PP. II`, `ACTA BENEDICTI XVI`, `ACTA FRANCISCI PP.`: name words, optional `PP.`, optional numeral. */
const POPE_PART_RE = /^ACTA\s+([A-Z][A-Z0-9]*(?:\s+[A-Z][A-Z0-9]*)*?)(?:\s+PP\.?)?(?:\s+([IVXL]+))?\.?\s*$/;
/** The heading repeated after itself, with or without a part numeral between: `X. I. — ACTA PII PP. X.` */
const DOUBLED_HEADING_RE = /^(.+?)\s+(?:[IVX]{1,4}\.?\s*[–—-]\s*)?\1$/;
/**
 * A pope heading as the OCR prints it, normalised for the popes table: the name words
 * upper-cased (`ACTA Pii PP. XII`, AAS 33, 1941), an `l` in the numeral read as `I`
 * (`ACTA PII PP. Xll`, AAS 41, 1949), the full stop after `ACTA` dropped (`ACTA. PAULI
 * PP. VI`, AAS 67, 1975). The heading as printed is kept on the result (`popeHeadings`)
 * so the report can list every variant.
 */
export const normalisePopeHeading = (heading: string): string => {
  // AAS 3 (1911) 675: the layout mode sets the heading twice on one line, the second with
  // its numeral (`ACTA PII PP. X. I. — ACTA PII PP. X.`) -- the text layer holds it twice
  // and only that page of the fixtures does. Read once, as the printed heading is.
  // AAS 20 (1928) 1 heads Benedict XV's part `I. - ACTA BENEDICTI XV. P. M.` (*Pontificis
  // Maximi*, printed after his death): the title is not part of the genitive.
  const once = heading.replace(/\s+/g, ' ').trim().replace(DOUBLED_HEADING_RE, '$1').replace(/\.?\s+P\.\s?M\.$/, '');
  const words = once.toUpperCase().replace(/^ACTA\.\s/, 'ACTA ').replace(/^EX ACTIBUS\s/, 'ACTA ').split(' ');
  // No pope of the AAS bears a numeral with an L (the highest is XXIII): an L in the
  // last word is the OCR's lower-case l for I.
  const last = words[words.length - 1]!;
  if (/^[IVXL]+\.?$/.test(last) && words.length > 1) words[words.length - 1] = last.replace(/L/g, 'I');
  return words.join(' ');
};
/** The 1917 index numbers *Acta Sacri Consistorii* among the pope's categories; it is not a part. */
const CONSISTORY_CATEGORY_RE = /^ACTA\s+(?:SACRI\s+)?CONSISTORII/;
// The numeral in any OCR reading (`IY.`, `XJV`, `i.`, `I r-`; AAS 25, 26, 42; `IV.?-`, AAS 16
// (1924) 510, the one heading of the fixtures with a `?` after the numeral): the heading's
// words decide the category, and normaliseHeading drops the numeral the same way.
// AAS 90 (1998) 1052 and 91 (1999) 1204 number a heading with a full stop and no dash
// (`I. LITTERAE APOSTOLICAE MOTU PROPRIO DATAE`, `I. LITTERAE ENCYCLICAE`).
// AAS 11 (1919): the OCR leaves a short tail of noise after the heading's closing full stop
// (`VI. - ALLOCUTIONES. i'`), which kept the heading from being read and filed its two
// allocutions under the Epistulae above them (PR #79, CodeRabbit). One or two characters
// whose first is not a capital are dropped (HEADING_OCR_TAIL_RE; capitals there were read as
// the heading's own words before, and still are); measured over every fixture, the 1919
// heading is the only one it reads, and its two allocutions the only entries it moves.
const HEADING_OCR_TAIL_RE = /\.\s+[^\sA-Z]\S?\s*$/;
const HEADING_RE = /^\s*[IVXLJYivxl1]+(?:[.-]?\s*[r•?]?\s*[–—-]\s*|\.\s+)[A-Z][A-ZÀ-Ý .,'’():«»-]*(?: [\[|\\]|(?<=\.)\s+[^\sA-Z]\S?\s*)?$/;
/** A heading line without the OCR's tail after its full stop (HEADING_OCR_TAIL_RE). */
const headingText = (l: string): string => (HEADING_RE.test(l) ? l.replace(HEADING_OCR_TAIL_RE, '.') : l);
/**
 * The OCR of AAS 46 (1954) 801 sets one heading in mixed case (`XIV - Sacra Consistoria`),
 * and AAS 59 (1967) prints its headings unnumbered, several in mixed case (`Litterae
 * Encyclicae`, `Epistula Apostolica`, `Adhortationes Apostolicae`, `Litterae Apostolicae`,
 * `Nuntii Telegraphici`, pp. 1140-1152): a heading only when the words are a known category.
 */
const MIXED_CASE_HEADING_RE = /^\s*(?:[IVXL]+\.?\s*[–—-]\s*)?[A-Z][a-z]+(?: [A-Za-z]+){0,4}\.?$/;
/**
 * The second line of a heading, or an unnumbered one; AAS 52 (1960) 1033 ends one in an OCR
 * `^` (`MOTU PROPRIO DATAE^`), AAS 68 (1976) 756 sets the guillemets apart (`« MOTU PROPRIO»
 * DATAE`). The journeys' sub-headings of 1980-1996 (`EX HABITIS DUM SUMMUS PONTIFEX AFRICAM
 * PERAGRAT` / `DELECTAE ALLOCUTIONES`) open with the OCR's `Ex` in AAS 80 (1988) 1836,
 * AAS 83 (1991) 1106 and AAS 84 (1992) 1221, and once `ex` (AAS 84 p. 1220): read as the
 * capitals they are.
 */
const HEADING_CONTINUATION_RE = /^(?:[Ee]x |[A-Z])[A-Z .,'’():«»-]*\^?$/;
/** The first line of a journey's sub-heading (`EX HABITIS DUM SUMMUS PONTIFEX …`, `Ex HABITIS SANCTI DOMINICI …`, AAS 72-88). */
const JOURNEY_SUB_HEADING_RE = /^[Ee][Xx] HABITIS\b/;
/** The column header glued to a heading's line (`XIV - NUNTII SCRIPTO DATI PAG.`, AAS 51 (1959) 946; AAS 66 (1974) 762, 764). */
const HEADING_GLUED_PAG_RE = /^(\s*(?:[IVXL]+\s*[–—-]\s*)?[A-Z][A-Z «»]+?)\s+PA[GS]\.?\s*$/;
/**
 * Dot leaders (once an ellipsis), or at least two spaces, then the page number ending the
 * entry; in the volumes a single leader dot can be glued to the page (`Orientali .154`,
 * AAS 30, 1938) and OCR junk can follow it (`47'`, `226 ,`, `549-`; AAS 24, 32).
 */
const PAGE_END_RE = /(?:(?:\s*\.){2,}|\s*…|\s{2,}|\s\.)\s*['’]?(\d{1,4})[.,'’-]?(?:\s*,)?\s*$/;
/**
 * The scan margin of AAS 89 (1997) 890 leaves a mark at the end of thirty-three lines of
 * one index page -- after a page number (`… appellanda 604 c`, `… decernuntur .... 157 j`,
 * `… 523 \\`, `… 526 |`, `… 8 f`, `… 10 I`, `… 748 :`) and after a word of a continuation
 * line (`Danieli Comboni I`, `Angelae a San- §`, `Petro Ruiz de |`, `Ianuario Mariae ;`):
 * one space and one or two of these characters. A page is read as *margin-noisy* when at
 * least eight of its lines end so (measured over every fixture: that page has 33, no other
 * page more than 3), and on such a page the mark is dropped from every line; elsewhere a
 * mark after a page (`5 M`, `27 &`, AAS 42, 45) stays reported as the OCR's page.
 */
const MARGIN_JUNK_RE = /(\S) [\\|:^§(cfjtIir;]{1,2}$/;
const MARGIN_NOISY_PAGE = 8;
/**
 * A full line leaves room for neither leaders nor a second space: `… Erbil (Iraquia) 82`,
 * and the volumes' layout mode prints the page after one space as often as not
 * (`riae Virginis Caelo receptae 449`). Accepted only on a line of at least 55 characters
 * whose next line begins something else (a date, a heading, the end), so a year closing
 * a continuation line is never read as a page; and never after another number, so an
 * OCR-split page (`76 4`) is reported rather than misread.
 */
const TIGHT_PAGE_END_RE = /^.{55,}[^\s\d] (\d{1,4})$/;
/**
 * The same for the narrower column of the 2010 and 2011 index PDFs (`fullLine: 40`,
 * join.ts), whose full lines run to 40-60 characters (`a Iesu Infante, Beatorum honores
 * decernuntur 444`; `Internationali adveniente Die Alimoniae dicato, anno 2010 846`, where
 * the page follows a year): measured on every other index PDF, the shorter threshold
 * would count a continuation line ending in a day (`(Pontificia Universitas Lateranensis,
 * 15`, 2020) as a page line, so it applies only where the source says so.
 */
const NARROW_TIGHT_PAGE_END_RE = /^.{40,}(?:[^\s\d]|\b20\d\d) (\d{1,4})$/;
/**
 * An act the index cites at two pages (`… Beatorum honores decernuntur 138, 261`, the 2014
 * index, AAS 106 (2014) 1083: Benedict XVI's *Deus caritas* printed in the February and
 * again in the March fascicle): the first is the entry's page, the rest are `alsoPages`.
 */
const PAGE_LIST_END_RE = /\s(\d{1,4})((?:, \d{1,4})+)\s*$/;
/**
 * The same in the volumes' layout mode, where a line's length says nothing (the text
 * column is indented) and the page follows one space as often as leaders: any line
 * ending in a word and a number below MAX_PAGE (no AAS volume reaches it; a year does),
 * still only when the next line opens something else.
 */
const COLUMNAR_PAGE_END_RE = /^.*(?:[^\s\d]|\b1[89]\d\d) ['’]?(\d{1,4})[.,'’-]?(?:\s*,)?$/;
const VOLUME_RE = /\(An\.\s*(\d{4})?\s*et\s*[Vv]ol\.\s*([CDILMVXcdilmvx]+)\)/;
/**
 * The table of contents of *Sapienti Consilio* the 1909 index prints inside the
 * constitution's entry: numbered offices (`1.° Congregatio Sancti Officii`), chapters and
 * articles of the *Lex propria* and the *Ordo servandus* (`CAP. IV. - De horis …`, `Art.
 * I. - Sacra Poenitentiaria`, `Sect. I. - Pro privatis`, `TIT. I. - SACRA ROMANA ROTA.`,
 * `PARS ALTERA. - Normae Peculiares.`, `APPENDIX`) -- sub-items of one act, not acts.
 */
const SUB_ITEM_RE = /^\s*(?:\d{1,2}\.\s*[°o]\s|\d{1,2}\.\s*-\s|CAP\.\s|Art\.\s|Sect\.\s|TIT\.\s|PARS\s|APPENDIX\b)/;
/**
 * The translations the volumes of 1939-1957 list under an act, each with its own page
 * (`E textu latino versio anglica 645`, AAS 31 (1939); `Eius versiones a Statione
 * radiophonica Civitatis Vaticanae editae :` / `lingua gallica … 205`, AAS 33 (1941);
 * `e lingua lusitana versio italica 270`, AAS 34): the same act again, consumed as
 * sub-items of the entry before, never entries.
 */
const TRANSLATION_RE = /^\s*(?:[Ee] textu \w+ versio\b|[Ee] lingua \w+ versio\b|lingua [a-zñ]+\b|Eius versio(?:nes)?\b|Versio(?:nes)? [a-z]+\b)/;
/**
 * The annexes the volumes of 1992-1994 list under an act, each with its own page and the
 * act's ditto date (`» » » Adnexum: Pontificiae Academiae Scientiarum Socialium ordinatio
 * 213`, `» » » Adnexum I: Albo degli Avvocati …`, AAS 86 (1994) 1029; `Adnexum 1034`, AAS 84
 * (1992) 1213; `Adnexum 330`, AAS 85 (1993); `» » » Decretum bullae adnexum: Praescripta de
 * Iubilari Indulgentia acquirenda 144`, AAS 91 (1999), the Penitentiary's decree annexed to
 * *Incarnationis mysterium*): the page prints `ADNEXUM` over the statute the motu proprio
 * establishes (AAS 86 p. 213, 388, 851) or `DECRETUM BULLAE ADNEXUM` (AAS 91 p. 144), not an
 * act of its own. Consumed as sub-items of the entry before, as the translations are.
 */
const ANNEX_RE = /^\s*(?:Adnex(?:um|a)\b|[A-Z][a-z]+ (?:[a-z]+ )?adnex(?:um|a)\b)/;
/**
 * The statutes a volume or index lists under the act that gives them, undated
 * (`Statuta Pontificiae Academiae Scientiarum 427` / `Statuto delia Pont. Accademia delle
 * Scienze 437` under *In multis solaciis*, AAS 28 (1936) 447; `Statuto dell'Autorità di
 * Informazione Finanziaria (AIF) ....... 9` under *La Sede Apostolica*, the 2011 index;
 * `Statutum Comitatus de nummaria securitate 813`, the 2013 index): sub-items of the act,
 * as the annexes are. A dated *Statuto* line is an entry as before (AAS 45 (1953) 570).
 */
const UNDATED_STATUTE_RE = /^\s*Statut(?:a|o|i|um)\b/;
/**
 * The capitalised lines of that table of contents which the heading rule would otherwise
 * read as category headings, as the 1909 fixture prints them (normalised): the divisions
 * of the Curia and the titles of the *Lex propria* and the *Ordo servandus* (two of which
 * are acts of their own -- 29 June and 29 September 1908 -- listed in the index only as
 * sub-items of *Sapienti Consilio*, a finding of the sample report).
 */
export const NESTED_TOC_HEADINGS: ReadonlySet<string> = new Set([
  'TRIBUNALIA', 'OFFICIA', 'LEX PROPRIA', 'SACRAE ROMANAE ROTAE ET SIGNATURAE APOSTOLICAE',
  'SACRA ROMANA ROTA', 'SIGNATURA APOSTOLICA', 'DE ADVOCATIS PENES SACRAM ROTAM', 'ET APOSTOLICAM SIGNATURAM',
  'APPENDIX', 'DE TAXATIONE EXPENSARUM IUDICIALIUM', 'ORDO SERVANDUS',
  'IN SACRIS CONGREGATIONIS TRIBUNALIS OFFICIIS', 'ROMANAE CURIAE',
]);

const ROMAN: Record<string, number> = { I: 1, V: 5, X: 10, L: 50, C: 100, D: 500, M: 1000 };
export function romanToInt(s: string): number {
  const u = s.toUpperCase();
  let total = 0;
  for (let i = 0; i < u.length; i++) {
    const v = ROMAN[u[i]!];
    const next = ROMAN[u[i + 1] ?? ''] ?? 0;
    if (v === undefined) throw new Error(`Not a roman numeral: ${s}`);
    total += v < next ? -v : v;
  }
  return total;
}

const pad = (n: number) => String(n).padStart(2, '0');

/**
 * Join an entry's lines into one text: a line-end hyphen (pypdf prints `cele -` or
 * `Sanc-`; the volumes a soft hyphen, U+00AD) joins to a lower-case continuation without
 * the hyphen, and to an upper-case one with it (`Syro-` / `Malankarensium`); every other
 * break is a space. A soft hyphen inside a line is dropped.
 */
export function joinLines(lines: string[]): string {
  let out = '';
  for (const line of lines) {
    const t = line.trim().replace(/­$/, '-').replace(/­/g, '');
    if (out === '') { out = t; continue; }
    const m = out.match(/\s*-$/);
    if (m) {
      const stem = out.slice(0, out.length - m[0].length);
      out = /^[a-z]/.test(t) ? stem + t : `${stem}-${t}`;
    } else {
      out = `${out} ${t}`;
    }
  }
  // Runs of three or more spaces become two: a double space is a separator the index
  // uses in place of a full stop (splitEntryText), a single one is a word break.
  return out.replace(/\s{3,}/g, '  ').trim();
}

const ABBREVIATIONS = new Set(['card', 'rev', 'litt', 'cong', 'pont', 'sect', 'mons', 'prof', 'encycl', 'ven', 'em', 'emi', 'emum', 'emus', 'rmi', 'rmo', 'tit', 'presb', 'praef', 'apost', 'archiep', 'ep']);

/**
 * Whether a word ending in a full stop is an abbreviation rather than the last word of an
 * incipit: a single letter (`S.`, `v.d.`), a capitalised pair (`Ss.`, `Em.mum`, `D.ni`) or
 * a listed one (`Card.`, `Rev.di`). `si'` (Laudato si') is not.
 */
const isAbbreviation = (word: string): boolean => {
  const letters = word.replace(/[^A-Za-zÀ-ÿ]/g, '');
  return letters.length <= 1 || (letters.length === 2 && /^[A-Z]/.test(letters))
    || ABBREVIATIONS.has(letters.toLowerCase());
};

/** A short opening phrase printed as an incipit, or null when the head is prose or ends in an abbreviation. */
function asIncipit(head: string): string | null {
  const h = head.replace(/\s+/g, ' ').trim();
  if (h === '' || /[\d()«»]/.test(h) || !/^[A-Za-zÀ-ÿ]/.test(h) || /[a-z][A-Z]/.test(h)) return null;
  // The addressee of a letter the index enters without an incipit (`Ad Emum P. D.
  // Alexandrum tit. Sanctae Mariae in Cosmedin …`, AAS 47 (1955) 211) is description.
  if (/^Ad (?:Emum|Emos|Emum|Excmum|Excmos|Revmum|Revmos|Revmam|Em\.|Exc\.|R\. P\.|P\. D\.|Venerabil|Dilect|Patres|Episcop|Archiepiscop|Sacerdot|Clerum|Moderator|Praesid|Legat|Delegat|Sodales|Christifidel)/.test(h)) return null;
  const words = h.split(' ');
  if (words.length > 8 || isAbbreviation(words[words.length - 1]!)) return null;
  return h;
}

/**
 * A head shaped as a see, the volumes' way of naming a constitution without an incipit
 * or before one: `Urbis` / `Vrbis` (Rome), `De Kaying`, `S. Didaci`, `Viterbien. et Sancti
 * Martini ad Montem Ciminum`, `Satmarien. et Magnovaradinen. Latinorum et Aliarum`,
 * `Portuensis et S. Rufinae`, `B. M. V. de Monteserrato Fluminis Ianuarii` (an abbey):
 * every word capitalised or a connector, and a Latin see-adjective, an abbreviated one
 * (`-en.`), a `De`, an `S.` or an *Aliarum* among them. A single capitalised word is one
 * only when it ends as a see-adjective does (`Riopretensis`), so a one-word incipit
 * (`Quoniam`, `Expedit`) stays an incipit.
 */
const SEE_WORD_RE = /(ensis|ensi|ense|en\.|anae|anum|itana|itanae|orum)$/;
function isSeeHead(head: string, constitution = false): boolean {
  if (/^(?:Urbis|Vrbis)$/.test(head)) return true;
  if (/[a-z][A-Z]/.test(head) || /\d/.test(head)) return false;
  const words = head.split(/\s+/);
  if (!words.every((w) => /^(?:[A-ZÀ-Ý][\wÀ-ÿ'’-]*\.?|et|de|in|seu|ad|atque|ac|aliarum|Aliarum|aliorum|Aliorum|S\.|Ss\.|SS\.|B\.|M\.|V\.|[-–]),?$/.test(w))) return false;
  // Under *Constitutiones Apostolicae* a lone capitalised word before the dash is the see
  // (`Kaying. - Praefectura Apostolica de Kaying …`, AAS 28 (1936) 99); elsewhere only a
  // see-adjective is (`Riopretensis`), and `Quoniam` stays an incipit.
  if (words.length === 1) return constitution || /^[A-ZÀ-Ý][a-zà-ÿ]{3,}(?:ensis|ensi|itana)$/.test(head);
  return /^(?:De|DE|S\.|Ss\.|B\.)(?:\s|$)/.test(head) || /\b[Aa]liarum$/.test(head) || words.some((w) => /^[A-ZÀ-Ý]/.test(w) && SEE_WORD_RE.test(w));
}

/**
 * A toponym is OCR small caps (`VuCArien`, `de sAnCto petro sulA`), or begins in lower case
 * where an incipit is always capitalised (`tigren`, `isiolAnus`), or is a single Latin
 * adjective, abbreviated (`Voten.`) or in full (`Prisrensis-Priscensis`).
 */
const isToponym = (head: string): boolean =>
  /[a-z][A-Z]/.test(head) || /^[a-z]/.test(head)
  || (/^[A-Za-zÀ-ÿ]+\.?(\s*[–-]\s*[A-Za-zÀ-ÿ]+\.?)*$/.test(head)
    && /(en\.|ensis|ana|anus|anum|ae|inus|itana)$/.test(head.split(/\s*[–-]\s*/).pop()!)
    && !/^[A-Z][a-z]+$/.test(head));

/**
 * The volumes' toponym in capitals at the head of a constitution's entry, with an optional
 * vernacular in parentheses, ended by a full stop (1958: `SANTAREMENSIS (Obidensis).`,
 * `CORUMBENSIS - REGISTRENSIS (Campi Grandis - Auratopolitanae).`, `S. PAULI DE
 * MINNESOTA (Novae Ulmae).`, `DE BRITANNIA.`) or by a full stop and a dash (1978:
 * `BOACENSIS. -`, `OLOMUCENSIS et Aliarum. -`, `S. MARIAE A PATROCINIO. -`). The head must
 * carry a run of at least four capitals, so an abbreviation (`S. `) or a caps sub-heading
 * of the 2015-2024 indexes never qualifies; the OCR's stray characters inside a word
 * (`B (IARENSIS`, `B.ABAULENSIS`) are kept as printed.
 */
const CAPS_TOPONYM_RE =
  /^((?:[A-ZÀ-ÝË][A-ZÀ-ÝË'’-]*|[-–]|\([^)]*\)|«[^»]*»|(?:et|de|in|Aliarum|aliarum)\b)(?:[ ,.]+(?:[A-ZÀ-ÝË][A-ZÀ-ÝË'’-]*|[-–]|\([^)]*\)|«[^»]*»|(?:et|de|in|Aliarum|aliarum)\b))*)(?<!\b[A-Z])\.,?\s*(?:[-–—]\s+)?(?=[A-Za-zÀ-ÿ«])/;

/**
 * A mixed-case toponym with its vernacular in parentheses before the dash (the volumes
 * of 1932-1957): capitalised Latin words (`S.`, `de`, `et`, `seu`, `in`, `atque`, `ac`,
 * `aliarum` between them, a hyphen or comma joining two), a parenthesis, a full stop
 * and/or a dash, then text. The parenthesis is what tells it from an incipit.
 */
const MIXED_TOPONYM_RE =
  /^((?!Ad\b)(?:[A-ZÀ-Ý][\wÀ-ÿ'’]*\.?|S\.|Ss\.|B\.)(?:(?:[ ,]+|-)(?:[A-ZÀ-Ý][\wÀ-ÿ'’]*\.?|et|de|in|seu|atque|ac|aliarum|Aliarum|aliorum|S\.|Ss\.|B\.))*\s*\([^)]{2,60}\))\s*(?:\.?\s*[-–—]+\s*|\.\s+)(?=[A-Za-zÀ-ÿ«])/;

/**
 * Split an entry's text into incipit / toponym / description. The incipit is the text in
 * guillemets, or the bare text before the first full stop, colon or double space (`While
 * we walk  Ad Episcopos Nigeriae`) that ends a word rather than an abbreviation; a head
 * ended by a colon or full stop that `isToponym` is a toponym instead, as is the volumes'
 * caps toponym before an incipit. A ` - ` between incipit and description (the volumes'
 * convention, `Ius nativum. - De …`) is stripped with the full stop. Runs of spaces in
 * `text` are significant: `joinLines` keeps a double space as one.
 */
export function splitEntryText(text: string, opts: { bareIncipits?: boolean; constitution?: boolean } = {}): Pick<ActaEntry, 'incipit' | 'quoted' | 'toponym' | 'description'> {
  const bare = opts.bareIncipits ?? true;
  const tidy = (s: string) => s.replace(/\s+/g, ' ').trim();
  const strip = (s: string) => tidy(s.replace(/^[\s.:,;–—-]+/, ''));
  // A genre word before the guillemets (1909: `Constitutio « Sapienti Consilio »`, `Litt.
  // encycl. « Communium rerum », de …`) is not part of the incipit; it stays in `raw`.
  // Only where the fixture prints no bare incipits: elsewhere a quoted phrase after prose
  // is a name inside a description (`Ad Praesidem « Mundialis Oeconomici Fori »`).
  const g = text.match(bare
    ? /^«\s*(.+?)\s*»(.*)$/s
    : /^(?:(?:Constitutio|Litt\.|Litterae|encycl\.|Epistola|Bulla|Decretum|Motu proprio)\s+){0,2}«\s*(.+?)\s*»(.*)$/s);
  // A stray mark the OCR set inside the guillemets before the incipit (`«.Deus tantum »`,
  // AAS 81 (1989) 1397) is dropped as it is before a bare one (`.Mirabilis Deus`, AAS 25).
  if (g) return { incipit: tidy(g[1]!.replace(/^[.•*'"]+(?=[A-Z])/, '')), quoted: true, toponym: null, description: strip(g[2]!) };

  // A toponym can be followed by the constitution's incipit in guillemets (the 2017
  // index: `DAnlIensIs. « Insita humanae naturae ». In Honduria …`, four entries) or bare
  // (the volumes: `SANTAREMENSIS (Obidensis). Cum sit. - Distractis …`); the incipit is then
  // read too, so the document mints from it rather than provisionally.
  const withToponym = (toponym: string, rest: string) => {
    const q = strip(rest).match(/^«\s*(.+?)\s*»(.*)$/s);
    if (q) return { incipit: tidy(q[1]!), quoted: true, toponym, description: strip(q[2]!) };
    // A bare incipit after the toponym is short (`Cum sit`, `Tutius ut consuleretur`);
    // a longer head is the description, which a full stop inside it must not split.
    const b = bare ? strip(rest).match(/^([^.:«»]{1,60}?)\.(\s.*|)$/s) : null;
    const incipit = b && b[1]!.trim().split(/\s+/).length <= 4 ? asIncipit(b[1]!) : null;
    return incipit !== null
      ? { incipit, quoted: false, toponym, description: strip(b![2]!) }
      : { incipit: null, quoted: false, toponym, description: strip(rest) };
  };
  const caps = text.match(CAPS_TOPONYM_RE);
  if (caps && /[A-ZÀ-ÝË]{4}/.test(caps[1]!) && !/^[A-Z]+$/.test(tidy(text))) {
    return withToponym(tidy(caps[1]!), text.slice(caps[0].length));
  }
  // The volumes of 1932-1957 set a constitution's toponym in mixed case with the
  // vernacular in parentheses, then the dash: `De Sienhsien (De Kinghsien). - Vicariatus
  // Apostolicus …`, `Sancti Caroli Ancudiae (Portus Montt). - A Dioecesi …`,
  // `Mysuriensis-Coimbatorensis (Bangalorensis). - …`, `S. Ludovici de Maragnano, S.
  // Ioseph de Grajahu (Pinerensis). -` (AAS 31-34); from 1946 an incipit can follow the
  // parenthesis as in 1958 (`Aleppensis (Berytensis). Solent caeli. - Ex territorio`).
  const mixed = bare ? text.match(MIXED_TOPONYM_RE) : null;
  if (mixed) return withToponym(tidy(mixed[1]!), text.slice(mixed[0].length));
  // The volumes' `Incipit. - Description` (1917-1978), where the description may itself
  // open with a toponym and a colon (1931: `Sollicitudo. - Goyasen.: de dioecesis …`).
  // The OCR of the volumes sets the dash without its spaces (`Quae rei sacrae.-Fines`,
  // AAS 24, 1932) or doubles the full stop (`Ad pastorale ministerium..-De`).
  const dash = bare ? text.match(/^([^«»:]{1,60}?)(?:\.{1,2}|,)\s*•?\s*[-–—]\s*(?=[A-Z«(])(.*)$/s) : null;
  if (dash) {
    // A toponym before the incipit, both ended by a full stop (`Portuensis et S. Rufinae.
    // Qui cognoverit. - In cathedrali templo …`, AAS 45 (1953) 326; `Riopretensis. Decessor
    // Noster. -`, `De Ambanja. Ad potioris dignitatis. -`, AAS 43 (1951)): the head splits at
    // its first full stop where what precedes it is shaped as a see -- a Latin adjective
    // (`-ensis`, `-en.`), `De …`, `S. …`, `… et Aliarum` -- and what follows is a short
    // capitalised incipit.
    // Under *Constitutiones Apostolicae* two full-stop-ended heads before the dash are the
    // see and the incipit whatever the see's shape (`Africa Meridionalis. Suprema Nobis. -`,
    // AAS 43 (1951)); elsewhere the first must be shaped as a see.
    const two = dash[1]!.match(/^(.{2,60}?(?<!\b[A-Z]|\bSs|\bSS|\bBB))\.\s+([A-Z][^.]{1,50})$/s);
    if (isSeeHead(tidy(dash[1]!), opts.constitution) && /\b[Aa]liarum$/.test(tidy(dash[1]!))) return withToponym(tidy(dash[1]!), dash[2]!);
    if (two && (opts.constitution ? /^[A-ZÀ-Ý]/.test(two[1]!) && !/[a-z][A-Z]/.test(two[1]!) : isSeeHead(tidy(two[1]!)))
      && asIncipit(two[2]!) !== null && two[2]!.trim().split(/\s+/).length <= 5) {
      return { incipit: asIncipit(two[2]!)!, quoted: false, toponym: tidy(two[1]!), description: strip(dash[2]!) };
    }
    // A whole head that is a see: under the constitutions any see-shaped head; elsewhere
    // (a letter can begin *Cum in Republica Estoniensi* or *De Romanorum Pontificum*) only
    // `Urbis` or `… et Aliarum`.
    // (the apostolic letters of the 1930s for a minor basilica are entered under the
    // diocese: `Passaviensis dioecesis. - Abbatiale templum …`, `Ventimiliensium Episcopus. -`).
    if (isSeeHead(tidy(dash[1]!), opts.constitution)
      && (opts.constitution || /^(?:Urbis|Vrbis)$|\b[Aa]liarum$|(?:[Aa]rchi)?[Dd]ioecesis$|Episcopus$/.test(tidy(dash[1]!)))) return withToponym(tidy(dash[1]!), dash[2]!);
  }
  const dashIncipit = dash && !isToponym(`${tidy(dash[1]!)}.`) ? asIncipit(dash[1]!) : null;
  if (dashIncipit !== null) return { incipit: dashIncipit, quoted: false, toponym: null, description: strip(dash![2]!) };
  const colon = text.match(/^([^:]{1,80}?)\s*:(\s.*|)$/s);
  if (colon && isToponym(tidy(colon[1]!))) return withToponym(tidy(colon[1]!), colon[2]!);
  const dot = text.match(/^(\S{1,40}?)\.(\s.*|\s*[-–—]+\s.*|)$/s);
  if (dot && isToponym(dot[1]!)) return withToponym(`${dot[1]}.`, dot[2]!);
  if (!bare) return { incipit: null, quoted: false, toponym: null, description: tidy(text) };
  // The first full stop or colon that ends a word (so `S.`, `Card.` and `Em.mum` are
  // passed over), followed by white space or the end; or a double space.
  const re = /\s?[.:](?=\s|$)|\s{2,}/g;
  let m: RegExpExecArray | null;
  while ((m = re.exec(text)) !== null) {
    const head = text.slice(0, m.index);
    const incipit = asIncipit(head);
    if (incipit !== null) {
      return { incipit, quoted: false, toponym: null, description: strip(text.slice(m.index + m[0].length)) };
    }
    // A prose head will not become an incipit by extending it; one ending in an
    // abbreviation might.
    const words = tidy(head).split(' ');
    if (words.length > 8 || /\d/.test(head) || !isAbbreviation(words[words.length - 1]!)) break;
  }
  return { incipit: null, quoted: false, toponym: null, description: tidy(text) };
}

/**
 * The date state the ditto marks inherit. `month` is null after an entry whose month the
 * OCR misread beyond the table (`» Ott. 3` is listed; an unlisted word is not): the
 * entries after it that inherit the month are unreadable too, until a printed month.
 */
export interface DateState {
  day: number | null;
  month: number | null;
  /**
   * Null where the index prints no readable year: a `»` in the year column with nothing
   * above it to inherit (AAS 42 (1950) 911, the volume's first entries), a year token the
   * OCR has broken (`19 IS`, `19Ö4`, `3918`) that no one-digit repair fits. The entry is
   * dated `????-MM-DD` and the dittos after it inherit the null until a year is printed;
   * a curated correction (curation.ts) supplies the year from the act itself.
   */
  year: number | null;
  /** The year is the parser's reading (an OCR digit repaired): inherited by the dittos after it, with the note. */
  note?: string;
  /** The curation key (`year:page`) of the entry whose line carried the misread token, set when that entry closes; the dittos inherit it. */
  noteRef?: string;
  /** A journey's dated line with no words that set this state: inherited by the dittos after it while the year or month is inherited. */
  wordless?: string;
}

/** A date line read: the resolved date (day null for a month-only entry), and the text after the date tokens. */
export interface DateLine {
  date: DateState | null;
  /** Why the date did not resolve: a ditto with nothing to inherit, a day out of range. */
  unreadable?: string;
  /** A reading the parser took that the report should show beside the entry (an OCR year repaired). */
  note?: string;
  /** For an unreadable month: what the entries after it inherit (the year; the month stays unreadable until one is printed). */
  state?: DateState;
  /** How many date tokens were read (a lone month before lower-case text is a continuation line, not a date). */
  tokens: number;
  text: string;
}

type DateToken = { kind: 'ditto' } | { kind: 'year'; n: number | null } | { kind: 'month'; n: number | null } | { kind: 'day'; n: number | null };

/** A dated line of nothing but its date tokens and a page (see the main loop's `wordless`). */
const WORDLESS_DATED_RE = /^\s*(?:\d{4}|»)\s+(?:[A-Z][a-z]{2,5}\.?|»)\s+(?:\d{1,2}|»)\s+\d{1,4}\s*$/;

/**
 * Read the date tokens at the head of a line, tolerant of the layout mode's spacing and
 * of stray punctuation between them; null when the line opens no entry. `volumeYear`
 * bounds the OCR-year repair below. Exported for the tests of its paths (the wordless mark).
 */
export function readDateLine(line: string, prev: DateState | null, columnar: boolean, volumeYear?: number): DateLine | null {
  const tokens = line.trim().split(/\s+/);
  // OCR punctuation stuck to the first token (`.1978 Sept. 3`); an `i` or `l` for the
  // year's first digit (`i944 Maii 11`, `i 945 Apr. 15`, AAS 37, 1945), split or not.
  let joined = 0;   // tokens of the line merged into one (the split year), so the text starts one token later
  if (columnar && tokens[0] !== undefined) {
    // The default extraction mode glues the column header to the first entry of a page
    // (`PAG. 19Ö4 Oet. 7 Ad Sinarum gentem`, AAS 47 (1955) 867): dropped where date tokens follow.
    if (/^PA[GSOEeß6]\.?$/.test(tokens[0]) && tokens.length > 2 && (YEAR_TOKEN_RE.test(tokens[1]!) || /^\d{2}[^\d\s]{1,2}\d$/.test(tokens[1]!) || DITTO_RE.test(tokens[1]!))) { tokens.shift(); joined = 1; }
    tokens[0] = tokens[0]!.replace(/^[.,'^"]+(?=\d)/, '').replace(/^(\d{2})\.(\d{2})$/, '$1$2');
    if (/^[il]$/.test(tokens[0]) && /^\d{3}$/.test(tokens[1] ?? '')) { tokens.splice(0, 2, `1${tokens[1]}`); joined = 1; }
    else if (/^[il]\d{3}$/.test(tokens[0])) tokens[0] = `1${tokens[0].slice(1)}`;
    // A year split into two damaged halves before a month (`19 IS Ian. 10 ICENSIS`, AAS 41
    // (1949) 662, for 1948), or a four-character token with a digit broken (`19Ö4 Oet. 7`,
    // AAS 47): the year is unprinted, not the day 19.
    else if (/^\d{2}$/.test(tokens[0]) && /^[A-Za-z0-9]{2}$/.test(tokens[1] ?? '') && monthOf(tokens[2] ?? '', true, true) !== undefined) { tokens.splice(0, 2, '????'); joined = 1; }
    // … or the last digit broken (`196S Nov. 4 Summi Dei`, `196S Sept. 14 Cum proximus`, AAS
    // 55 (1963) 1081): the year is unprinted here too.
    else if (/^\d{2}[^\d\s]{1,2}\d$|^\d[^\d\s]{1,2}\d{2}$|^\d{3}[^\d\s]$/.test(tokens[0]) && monthOf(tokens[1] ?? '', true, true) !== undefined) tokens[0] = '????';
  }
  const seq: DateToken[] = [];
  let i = 0;
  const seen = new Set<string>();
  let note: string | undefined;
  // The index PDFs print exactly three tokens; the columnar volumes any subset.
  const limit = columnar ? Infinity : 3;
  for (; i < tokens.length && seq.length < limit; i++) {
    const raw = tokens[i]!;
    // The volumes' OCR sticks punctuation to a date token (`.16`, `20\`, `.Martii`,
    // `Nov,.`, `Aug-`) and misdraws the ditto (`»>`, `))`, `.)`, `«`): read through it.
    const t = columnar && raw !== '????' ? raw.replace(TOKEN_JUNK_RE, '') : raw;
    if (DITTO_RE.test(raw) || (columnar && COLUMNAR_DITTO_RE.test(t))) { seq.push({ kind: 'ditto' }); continue; }
    // `«` for `»` (`» « 11 Africa Meridionalis`, AAS 43; `« Apr. 20 Romanorum Pontificum`,
    // AAS 24): a ditto only where a date token follows, since a guillemet also opens the
    // entry's own incipit (`» » » « Quasi semine ». - …`) or a quoted name on a
    // continuation line (`« de Indore » erigitur 59`).
    if (columnar && COLUMNAR_DITTO_INNER_RE.test(t) && i + 1 < tokens.length && !seen.has('day')) {
      const after = tokens[i + 1]!.replace(TOKEN_JUNK_RE, '');
      if (DAY_TOKEN_RE.test(after) || DITTO_RE.test(tokens[i + 1]!) || COLUMNAR_DITTO_RE.test(after) || monthOf(after, true, true) !== undefined) {
        seq.push({ kind: 'ditto' });
        continue;
      }
    }
    if ((DATE_JUNK_RE.test(raw) || (columnar && t === '')) && (seq.length > 0 || (columnar && i === 0))) continue;
    // A lone letter where a ditto stands (`» h 3 Quae rei sacrae`, `» D » De Leopoldville`,
    // `» s » Montana`, 1932-1957): a ditto, when a date token precedes it and a day, a
    // ditto or a capitalised word follows. At the head of the line, two or three lower-case
    // letters before a printed month and a day are the OCR's for the year's ditto too (`yf
    // Mai. 22 Litterae Encyclicae`, `jff Aug. 15 Mulieris dignitatem`, AAS 80 (1988) 1826:
    // measured over every fixture, no other line opens so).
    if (columnar && i === 0 && seq.length === 0 && /^[a-z]{2,3}$/.test(t) && i + 2 < tokens.length
      && monthOf(tokens[i + 1]!.replace(TOKEN_JUNK_RE, ''), true, true) !== undefined && DAY_TOKEN_RE.test(tokens[i + 2]!.replace(TOKEN_JUNK_RE, ''))) {
      seq.push({ kind: 'ditto' });
      continue;
    }
    if (columnar && !seen.has('day') && COLUMNAR_DITTO_LETTER_RE.test(t) && i + 1 < tokens.length) {
      const after = tokens[i + 1]!.replace(TOKEN_JUNK_RE, '');
      if ((seq.length > 0 && (DAY_TOKEN_RE.test(after) || DITTO_RE.test(tokens[i + 1]!) || COLUMNAR_DITTO_RE.test(after)))
        || (seq.length === 0 && i === 0 && (monthOf(after, true) !== undefined || DITTO_RE.test(tokens[i + 1]!) || COLUMNAR_DITTO_RE.test(after)))) {
        seq.push({ kind: 'ditto' });
        continue;
      }
    }
    // An OCR-misread day in the columnar layout (`» Maii la Deus scientiarum`, `Aug. ii
    // Indulgentiae`, `» Iunii Jl 29 Non abbiamo`): a token of one or two letters after a
    // month where a day stands, followed by a day or by capitalised text, is noise -- the
    // day is unreadable (month-only) unless a day token follows it.
    if (columnar && seq.length > 0 && seq[seq.length - 1]!.kind !== 'day' && !seen.has('day')
      && /^(?:[a-z]{1,2}|[A-Z][a-z])$/.test(t) && i + 1 < tokens.length
      && (DAY_TOKEN_RE.test(tokens[i + 1]!) || (/^[a-z]{1,2}$/.test(t) && /^[A-Z«]/.test(tokens[i + 1]!)))) {
      continue;
    }
    let tok: DateToken | null = null;
    if (t === '????') tok = { kind: 'year', n: null };
    else if (YEAR_TOKEN_RE.test(t)) {
      let n = Number(t.replace(/\.$/, ''));
      // The OCR reads a `9` as `0`, a `1` as `3`, a `5` as `6` in the year column (`1047
      // Maii 15`, AAS 39 (1947) 654, the canonisation of Nicholas of Flüe; `1048 Maii 1`,
      // AAS 40 (1948), *Auspicia quaedam*; `3950 Dec. 10`, AAS 42 (1950); `1963 Apr. 29
      // Daniae (Hafniae)`, AAS 45 (1953), the erection of Copenhagen; `1964 Maii 30 Cum
      // Christus Iesus`, AAS 47 (1955), the canonisation of Pius X): a four-digit token
      // that no volume can print -- outside the century, or after the volume's own year
      // -- reads as the year of the volume's span it differs from by exactly one digit,
      // when there is one such year, and the reading is noted on the entry and on the
      // dittos that inherit it: the matcher may find the shelf record on the noted date,
      // the creator mints nothing from it unless a curated row confirms the reading
      // against the act (curation.ts). A year the volume *could* print is never
      // repaired, however implausible, because the OCR's digits do not keep to one: AAS
      // 41 (1949) prints `1919` for 1949 (*Conflictatio bonorum*, 11 February 1949) and
      // for 1948 (*Guayaquilensis*, 15 July 1948) alike, and `1910` in AAS 9 (1917)
      // could be 1916 or 1917; such an entry is held by the creator as dated before the
      // pontificate, and corrected only by a curated row quoting the act.
      if (columnar && volumeYear !== undefined && (n < 1900 || n > volumeYear + 1)) {
        const candidates = [volumeYear, volumeYear - 1].filter((y) => {
          const a = String(y), b = String(n);
          return a.length === b.length && [...a].filter((c, k) => c !== b[k]).length === 1;
        });
        if (candidates.length === 1) { note = `year ${n} read as ${candidates[0]} (an OCR digit)`; n = candidates[0]!; }
        // No such year (`3918`, AAS 41; `1961`, AAS 45): the year is unprinted.
        else { tok = { kind: 'year', n: null }; }
      }
      if (tok === null) tok = { kind: 'year', n };
    } else if (DAY_TOKEN_RE.test(t)) tok = { kind: 'day', n: Number(t) };
    else {
      const after = i + 1 < tokens.length ? tokens[i + 1]!.replace(TOKEN_JUNK_RE, '') : '';
      const m = monthOf(t, columnar, DAY_TOKEN_RE.test(after) || DITTO_RE.test(after) || COLUMNAR_DITTO_RE.test(after));
      if (m !== undefined) tok = { kind: 'month', n: m };
      // A month-shaped word the tables do not list, where a month stands (after the year
      // or a ditto, before a day): an OCR misreading -- the month is unreadable, and so are
      // the entries that inherit it. A digit-bearing token that is not a day, in the day's
      // place after a month (`2$>` for 29), is an unreadable day.
      else if (columnar && (seq.length > 0 || i === 0) && !seen.has('month') && !seen.has('day') && WORD_TOKEN_RE.test(t)
        && i + 1 < tokens.length && DAY_TOKEN_RE.test(tokens[i + 1]!.replace(TOKEN_JUNK_RE, ''))
        && (seq.length > 0 || (/^[A-ZÀ-Ý]/.test(t) && i + 2 < tokens.length && /^[A-Z«]/.test(tokens[i + 2]!)))) tok = { kind: 'month', n: null };
      else if (columnar && seen.has('month') && !seen.has('day') && /\d/.test(t) && /^[\dA-Za-z$§!?>)\\]{1,4}$/.test(t)) tok = { kind: 'day', n: null };
    }
    // A repeated token (`» Apr. Apr. 1`, AAS 26 (1934)) is the OCR's doubling: skipped.
    if (tok !== null && seen.has(tok.kind)) {
      const prevTok = seq.find((x) => x.kind === tok!.kind);
      if (prevTok && 'n' in prevTok && 'n' in tok && prevTok.n === tok.n) continue;
      break;
    }
    if (tok === null) break;
    seen.add(tok.kind);
    seq.push(tok);
  }
  if (seq.length === 0) return null;
  // A single digit in the year column before two dittos (` 9 » » TAMALENSIS - KETAËNSIS
  // (Navrongensis). Semper fuit.`, AAS 48 (1956) 862, whose constitution is dated *die
  // tertia et vicesima mensis Aprilis* at p. 651, the day of the entry above it) is the
  // OCR's `9` for the ditto `»`, as the bare `9` on a line of its own at p. 861 is: no
  // day stands before a month's ditto in the ANNO MENSE DIE order. Read as the ditto.
  if (columnar && seq.length >= 2 && seq[0]!.kind === 'day' && /^\d$/.test(tokens[0]!) && seq[1]!.kind === 'ditto') seq[0] = { kind: 'ditto' };
  // A lone number and a dash open a heading whose numeral the OCR read as a digit (`1 -
  // LITTERAE DECRETALES`, AAS 33, 1941), not a day.
  if (columnar && seq.length === 1 && seq[0]!.kind === 'day' && /^[-–—]$/.test(tokens[1] ?? '')) return null;
  // The text is what follows the consumed tokens, spacing kept (a double space matters).
  let rest = line.replace(/^\s+/, '');
  for (let k = 0; k < i + joined; k++) rest = rest.replace(/^\S+\s*/, '');
  const text = rest;
  // The provenance mark of a journey's wordless line (`wordless`): every date or state this function returns that keeps a
  // field (year, month or day) inherited from `prev` carries `prev`'s mark, on every path, columnar or not, so that the
  // entries the line dates, and the lines that inherit from them in turn, are never read as dated by their own tokens
  // (CodeRabbit, PR #83, second to fourth reviews). A line that types every field it keeps inherits nothing.
  const markIf = (inherits: boolean): Pick<DateState, 'wordless'> => (inherits && prev?.wordless ? { wordless: prev.wordless } : {});

  if (!columnar) {
    // The index PDFs: three positional tokens, day-first (`5 Dec. 2022`, `30 Sep. »`,
    // `» » »`) or year-first (`2014 Dec. 20`, `» » 22`), the layout read off each line
    // from where the four-digit and the one-or-two-digit number stand; or a month with a
    // year or a ditto and no day (`Sept. » Chengden.:`), which is month-only.
    const at = (k: number) => seq[k];
    if (seq.length === 2 && at(0)!.kind === 'month' && (at(1)!.kind === 'year' || at(1)!.kind === 'ditto')) {
      const year = at(1)!.kind === 'year' ? (at(1) as { n: number | null }).n : prev?.year;
      if (year === undefined || year === null) return { date: null, unreadable: 'a ditto with nothing to inherit', text, tokens: seq.length };
      return { date: { day: null, month: (at(0) as { n: number }).n, year, ...markIf(at(1)!.kind === 'ditto') }, text, tokens: seq.length };
    }
    if (seq.length !== 3) return null;
    const yearFirst = at(0)!.kind === 'year' || at(2)!.kind === 'day';
    const [yTok, mTok, dTok] = yearFirst ? [at(0)!, at(1)!, at(2)!] : [at(2)!, at(1)!, at(0)!];
    if ((yTok.kind !== 'year' && yTok.kind !== 'ditto') || (mTok.kind !== 'month' && mTok.kind !== 'ditto')
      || (dTok.kind !== 'day' && dTok.kind !== 'ditto')) return null;
    const year = yTok.kind === 'year' ? yTok.n : prev?.year;
    const month = mTok.kind === 'month' ? mTok.n : prev?.month;
    const day = dTok.kind === 'day' ? dTok.n : prev?.day;
    if (year === undefined || year === null || month === undefined || month === null || day === undefined) {
      return { date: null, unreadable: 'a ditto with nothing to inherit', text, tokens: seq.length };
    }
    if (day === null) return { date: null, unreadable: 'a ditto day after a month-only entry', text, tokens: seq.length };
    if (day < 1 || day > 31 || year < 1900) return { date: null, unreadable: 'out of range', text, tokens: seq.length };
    return { date: { day, month, year, ...markIf(yTok.kind === 'ditto' || mTok.kind === 'ditto' || dTok.kind === 'ditto') }, text, tokens: seq.length };
  }

  // The columnar layout: typed tokens stand for themselves; a `»` stands for the next
  // missing column in ANNO MENSE DIE order; a blank year or month inherits; a blank day
  // inherits only under a blank month, and is otherwise the month-only shape.
  const typed = { year: seq.find((t) => t.kind === 'year'), month: seq.find((t) => t.kind === 'month'), day: seq.find((t) => t.kind === 'day') };
  // `8. Fidei in Argentina` (AAS 40 (1948) 572) opens with the OCR's `8` for `S.`.
  const opensText = /^(?:[A-Za-zÀ-ÿ«"'(\[$]|8\.\s*[A-Z])/.test(text.trim().replace(/^[/•*.-]+\s*/, ''));
  // A bare number and text is an entry (`11 Regia primitiva …`); a bare number alone (a
  // page number the layout set on a line of its own), or a date followed by nothing
  // that reads as text, is not a date line.
  if (!opensText) return null;
  let dittos = seq.filter((t) => t.kind === 'ditto').length;
  const take = (have: DateToken | undefined): 'typed' | 'ditto' | 'blank' => {
    if (have) return 'typed';
    if (dittos > 0) { dittos--; return 'ditto'; }
    return 'blank';
  };
  const yHow = take(typed.year);
  const mHow = take(typed.month);
  const dHow = take(typed.day);
  let year: number | null | undefined = yHow === 'typed' ? (typed.year as { n: number | null }).n : prev?.year;
  let noteRef: string | undefined;
  if (yHow !== 'typed' && prev?.note !== undefined) { note = prev.note; noteRef = prev.noteRef; }
  const month = mHow === 'typed' ? (typed.month as { n: number | null }).n : prev?.month;
  // A ditto in the year column with nothing before it -- at the head of a part (AAS 42
  // (1950) 911: `» Nov,. 1 Munificentissimus Deus`, the volume's first entry, whose
  // printed year the OCR lost) -- or a year token the OCR has broken beyond repair: the
  // year is not printed, and the volume year would be a guess (a part's first entries
  // can be the December before). The entry is kept with a `????` year, which a curated
  // correction supplies from the act itself, and every ditto after it inherits the blank
  // until a year is printed; the creator never mints an entry so dated.
  if (year === undefined && yHow === 'ditto' && month !== undefined) year = null;
  if (year === null && !note) note = 'the year column prints a ditto with nothing above it, or a token the OCR has broken: the year is not printed';
  if (year === undefined || month === undefined) return { date: null, unreadable: 'nothing to inherit', text, tokens: seq.length };
  if (month === null) {
    // The month is the OCR's, here or on the entry this one inherits from: the year is
    // kept for the entries after, the entry itself is unreadable.
    return {
      date: null, state: { year, month: null, day: null, ...markIf(yHow !== 'typed') }, text, tokens: seq.length, ...(note ? { note } : {}),
      unreadable: mHow === 'typed' ? `unreadable month '${tokens[seq.findIndex((t) => t.kind === 'month')]}'` : 'inherits an unreadable month',
    };
  }
  let day: number | null;
  if (dHow === 'typed') day = (typed.day as { n: number | null }).n;
  else if (dHow === 'ditto') {
    if (prev === null) return { date: null, unreadable: 'a ditto with nothing to inherit', text, tokens: seq.length, ...(note ? { note } : {}) };
    day = prev.day;
  } else day = mHow === 'blank' ? (prev?.day ?? null) : null;
  if (year !== null && (year < 1900 || (volumeYear !== undefined && year > volumeYear + 1))) return { date: null, unreadable: `year ${year} out of range`, text, tokens: seq.length };
  // The fields inherited from `prev`: a year or month not typed (a blank day inherits only under a blank month), or a
  // day a ditto stands for under a typed month. The month-only shapes below keep the inherited year and month, and carry the mark too.
  const { wordless } = markIf(yHow !== 'typed' || mHow !== 'typed' || dHow === 'ditto');
  // An OCR-misread day (`» Mai. 80`, `» Nov. 38`; `2$>`): the month is read, the day is
  // not -- the entry is month-only and reported, and the ditto chain after it keeps the month.
  if (dHow === 'typed' && (typed.day as { n: number | null }).n === null) {
    return { date: { day: null, month, year, ...(note ? { note } : {}), ...(wordless ? { wordless } : {}) }, unreadable: `day '${tokens[seq.findIndex((t) => t.kind === 'day')]}' unreadable, read as month-only`, text, tokens: seq.length, ...(note ? { note } : {}) };
  }
  if (day !== null && (day < 1 || day > 31)) return { date: { day: null, month, year, ...(note ? { note } : {}), ...(wordless ? { wordless } : {}) }, unreadable: `day ${day} out of range, read as month-only`, text, tokens: seq.length, ...(note ? { note } : {}) };
  return { date: { day, month, year, ...(note ? { note } : {}), ...(noteRef ? { noteRef } : {}), ...(wordless ? { wordless } : {}) }, text, tokens: seq.length, ...(note ? { note } : {}) };
}

/** The bracketed date (and pope) of an earlier act before its incipit, in the index PDFs. */
const BRACKET_RE =
  /^\[(?:([A-Za-z]+(?: PP\.)?(?: [IVXL]+)?):\s*)?(?:(\d{4})\s+([A-Z][a-z]{2,3})\.?\s+(\d{1,2})|(\d{1,2})\s+([A-Z][a-z]{2,3})\.?\s+(\d{4}))\]\s*/;

const isoOf = (d: DateState): string => `${d.year ?? '????'}-${pad(d.month!)}${d.day === null ? '' : `-${pad(d.day)}`}`;

export function parseActaIndex(text: string, opts: ActaParseOptions = {}): ActaParseResult {
  const vol = text.match(VOLUME_RE);
  if (!vol && opts.volume === undefined) throw new Error('No "(An. YYYY et Vol. ...)" heading found in the index text and no volume given');
  const printedVolume = vol ? romanToInt(vol[2]!) : undefined;
  if (printedVolume !== undefined && opts.volume !== undefined && printedVolume !== opts.volume) {
    throw new Error(`The index prints Vol. ${printedVolume} but the fixture is for volume ${opts.volume}`);
  }
  const volume = opts.volume ?? printedVolume!;
  const printedYear = vol?.[1] ? Number(vol[1]) : undefined;
  const year = opts.year ?? printedYear ?? volume + 1908;
  if (printedYear !== undefined && printedYear !== year) {
    throw new Error(`The index prints An. ${printedYear} but the fixture is for ${year}`);
  }
  const columnar = opts.columnar ?? false;
  const bareIncipits = opts.bareIncipits ?? true;
  const tightRe = columnar ? COLUMNAR_PAGE_END_RE : opts.fullLine === 40 ? NARROW_TIGHT_PAGE_END_RE : TIGHT_PAGE_END_RE;

  // Lines of the whole text, with every running header dropped: a header is always the
  // first line of a page (after the form feed), and pypdf may glue the previous page's
  // last line to it, so the split is on the form feed first. The layout mode can also
  // glue a header to the end of a line, which is cut off.
  const lines: string[] = [];
  const pageOf: number[] = [];
  text.split('\f').forEach((page, p) => {
    let first = true;
    const noisyMargin = columnar && page.split('\n').filter((l) => MARGIN_JUNK_RE.test(l.replace(/\s+$/, ''))).length >= MARGIN_NOISY_PAGE;
    for (const raw of page.split('\n')) {
      let line = raw.replace(/\s+$/, '');
      // (never from a part heading, whose numeral can end in the letters the set holds: `PP. II`)
      if (noisyMargin && !PART_HEADING_RE.test(line)) line = line.replace(MARGIN_JUNK_RE, '$1');
      if (line.trim() !== '' && first) {
        first = false;
        // A header the extraction glued to the page's first line of text (2010, 2011):
        // the header is cut off and the rest of the line read.
        const glued = line.match(HEADER_PREFIX_RE);
        if (glued && glued[0].length < line.length) line = line.slice(glued[0].length);
        else if (PAGE_TOP_HEADER_RE.test(line)) continue;
      }
      if (RUNNING_HEADER_RE.test(line) || COLUMN_HEADER_RE.test(line) || NOISE_LINE_RE.test(line)) continue;
      // A header glued to a line is cut off, with its page number where that is fused to
      // the line's last word (`Mardensi Armenorum790   Index documentorum`, AAS 46 (1954)
      // 790); where the OCR has fused it with the entry's own page (`appellandae. 33788
      // Index documentorum`, 337 and 788 sharing a digit) the entry keeps the fused number
      // and is reported without a page.
      if (GLUED_HEADER_RE.test(line)) line = line.replace(/(?<=[a-zà-ÿ])\d{3,4}(?=\s{3,})/, '').replace(GLUED_HEADER_RE, '');
      // The index's own title, wherever the extraction sets it (the default mode renders
      // it after the first page's entries, AAS 52 (1960) 1032): never a category heading.
      if (columnar && TITLE_LINE_RE.test(line)) continue;
      if (columnar) line = line.replace(HEADING_GLUED_PAG_RE, '$1');
      // A known heading the OCR set inside a line (CodeRabbit, PR #80): after stray quotes at its
      // head (`' ' VIII - ALLOCUTIONES`, AAS 33 (1941)), read as the heading; or glued into a word
      // at its end (`Ad quosdaXI - ALLOCUTIONES`, AAS 85 (1993)), where it opens the section
      // before the line, whose entries are the section's first.
      line = line.replace(QUOTED_HEADING_RE, (m, heading: string) => (knownHeading(heading) ? heading : m));
      const inline = line.match(INLINE_HEADING_RE);
      if (inline && knownHeading(inline[1]!)) {
        lines.push(inline[1]!);
        pageOf.push(p);
        line = line.slice(0, inline.index!);
      }
      // The run-together split never fires at the head of a line: there a four-digit
      // number before a date is the OCR's doubled year (` 1986 1986   Mart. 10 IAMMUENSIS`,
      // AAS 78 (1986) 1333), not the page of an entry before it.
      const split = columnar
        ? line.replace(RUN_TOGETHER_RE, (m, page: string, offset: number) => (/\S/.test(line.slice(0, offset)) ? `${page}\n` : m))
        : line.replace(GLUED_HEADING_RE, '$1\n');
      for (const piece of columnar ? split.split('\n') : split.split('\n').map(untangleIndexLine)) {
        lines.push(piece);
        pageOf.push(p);
      }
    }
  });
  // The columnar layout can leave all three date columns blank -- the entry inherits
  // the whole date -- and such an entry's first line differs from a continuation line
  // only by its column: the text of an entry starts where the text of the page's dated
  // entries starts, a continuation is indented further. The entry column is measured
  // per page (the layout mode's scale differs from page to page) as the median of the
  // dated entries' text columns, so a line the OCR set apart (1909's `1908 Ian. 29
  // Constitutio « Sapienti Consilio »`, at a column of its own) does not skew it.
  const entryColOf = new Map<number, number>();
  // The continuation column of a page: the modal indentation of its undated lines. In
  // the layout mode of 1939-1957 a dated entry's text can sit right after its date
  // (`1941 Febr. 24 It is with heartfelt affection`, column 14) while a blank-dated
  // entry keeps the page's hanging indent (`Tui in S. C. de Propaganda Fide`, column
  // 33, against continuations at 35; AAS 33 (1941) 533), so a capitalised line indented
  // one to eight columns less than the continuations, shaped as an entry opens
  // (`Incipit. - …`, `Toponym (vernacular). - …`), is an entry too.
  const contColOf = new Map<number, number>();
  // Whether a page's dated entries open as `Incipit. - Description` / `Toponym
  // (vernacular). - …` (the volumes from 1917 on; 1909 prints descriptions): where at
  // least three in five do, a blank-dated line must too, so that a continuation line
  // the OCR set at the entry column and opened with a capital (`Sanctorum honores
  // decernuntur 161`, AAS 47 (1955) 869; `Index clericorum conclavistarum 142`, AAS 31
  // (1939) 739) is not read as an entry of its own.
  const ENTRY_OPENING_RE = /^[A-Z«$][^\n]{1,80}?(?:[.)]\s*•?\s*[-–—]\s|\)\.\s[A-Z])/;
  const shapedPages = new Set<number>();
  // A page extracted in pypdf's default mode (fetch-acta.sh falls back to it where the
  // layout mode fused lines: most pages of AAS 52, 54-58, 60 and 68, 1960-1968 and 1976)
  // has no column geometry at all -- every line starts at the margin, the date on the
  // entry's line and the continuations unindented -- so a capitalised continuation
  // (`Patronam et S. Ioannes Maria Vianney`, AAS 52 (1960) 1035) is not at any entry
  // column and must never be read as a blank-dated entry. Such a *flat* page is told by
  // its indentation: no line of it is indented four columns or more.
  const flatPages = new Set<number>();
  if (columnar) {
    const cols = new Map<number, number[]>();
    const conts = new Map<number, Map<number, number>>();
    const shapes = new Map<number, [number, number]>();
    const indented = new Set<number>();
    lines.forEach((line, i) => { if (line.trim() !== '' && line.length - line.trimStart().length >= 4) indented.add(pageOf[i]!); });
    for (let p = 0; p < text.split('\f').length; p++) if (!indented.has(p)) flatPages.add(p);
    lines.forEach((line, i) => {
      if (line.trim() === '') return;
      const p = pageOf[i]!;
      const d = readDateLine(line, { day: 1, month: 1, year: 1900 }, true, year);
      if (d && d.text.trim() !== '') {
        cols.set(p, [...(cols.get(p) ?? []), line.length - d.text.trimStart().length]);
        const sh = shapes.get(p) ?? [0, 0];
        shapes.set(p, [sh[0] + (ENTRY_OPENING_RE.test(d.text.trim()) ? 1 : 0), sh[1] + 1]);
        return;
      }
      const indent = line.length - line.trimStart().length;
      if (indent < 8 || HEADING_RE.test(line) || HEADING_CONTINUATION_RE.test(line.trim())) return;
      const m = conts.get(p) ?? new Map<number, number>();
      m.set(indent, (m.get(indent) ?? 0) + 1);
      conts.set(p, m);
    });
    for (const [p, cs] of cols) {
      const sorted = [...cs].sort((a, b) => a - b);
      entryColOf.set(p, sorted[Math.floor(sorted.length / 2)]!);
    }
    for (const [p, m] of conts) {
      const [indent] = [...m].sort((a, b) => b[1] - a[1] || a[0] - b[0])[0]!;
      if (m.get(indent)! >= 3) contColOf.set(p, indent);
    }
    for (const [p, [shaped, all]] of shapes) if (all >= 3 && shaped / all >= 0.6) shapedPages.add(p);
  }
  const atEntryColumn = (i: number): boolean => {
    if (flatPages.has(pageOf[i]!)) return false;
    const col = entryColOf.get(pageOf[i]!);
    const line = lines[i]!;
    const indent = line.length - line.trimStart().length;
    if (col !== undefined && indent <= col + 2) return !shapedPages.has(pageOf[i]!) || ENTRY_OPENING_RE.test(line.trim());
    const cont = contColOf.get(pageOf[i]!);
    return cont !== undefined && indent >= cont - 8 && indent <= cont - 1 && ENTRY_OPENING_RE.test(line.trim());
  };
  // The index PDFs are extracted whole, so the chronological index is found by its
  // title; a volume fixture *is* the index's pages (fetch-acta.sh located them by that
  // title), and where its first page is in pypdf's default mode the title is rendered
  // after the page's entries (AAS 52 (1960) 1032: `I - ACTA PII PP. XII` … then `INDEX
  // DOCUMENTORUM` / `CHRONOLOGICO ORDINE DIGESTUS` as the page's last lines), so a
  // volume is read from its first line -- everything before the first pope part is
  // skipped in any case.
  let titleAt = lines.findIndex((l) => /^\s*CHRONOLOGICO ORDINE DIGESTUS\s*$/.test(l));
  if (titleAt < 0 && !columnar) {
    // The 2006 index PDF prints `INDEX DOCUMENTORUM / CHRONOLOGICO ORDINE DIGESTUS` nowhere
    // in its text layer (spec §11.2): its p. 4 opens `I — ACTA SUMMI PONTIFICIS` / `ACTA
    // BENEDICTI XVI` and the running header `Index documentorum chronologico ordine digestus
    // 965` opens p. 5. The index's first page is then the page before the first page so
    // headed; the general index on the pages before it (whose `I – ACTA SUMMI PONTIFICIS`
    // heads page lists, not entries) stays before the start.
    // That header, alone on its page's first line, is itself dropped by the lines loop
    // above (the `PAGE_TOP_HEADER_RE` branch under `first`) before it ever reaches `lines`,
    // so its page is found by re-splitting the raw text on the form feed the lines loop
    // already splits on, the same way, rather than by searching `lines` for a line that
    // is never there.
    const headerPage = text.split('\f').findIndex((page) => RUNNING_HEADER_ONLY_RE.test(firstNonBlankLine(page)));
    if (headerPage >= 0) {
      const firstOfPage = lines.findIndex((_, i) => pageOf[i] === headerPage - 1);
      // If the header is on page 0 there is no page before it: `firstOfPage` stays -1 and
      // `titleAt` is left at -1, so the final check below still throws.
      if (firstOfPage >= 0) titleAt = firstOfPage - 1;
    }
  }
  if (titleAt < 0 && !columnar) throw new Error('No "CHRONOLOGICO ORDINE DIGESTUS" heading found');
  const start = columnar ? -1 : titleAt;
  const end = lines.findIndex((l, i) => i > start && /^\s*(INDICES NOMINUM|I – INDEX NOMINUM|INDEX NOMINUM PERSONARUM|INDEX ANALYTICUS|INDEX RERUM|INDEX ALPHABETICUS)/.test(l));

  const stats: ActaParseStats = { lines: 0, pageLines: 0, harvestedPageLines: 0, harvestedEntries: 0, dateLines: 0, entries: 0, monthOnly: 0, withoutPage: 0, subItems: 0, translations: 0, consumed: 0, recovered: 0 };
  const result: ActaParseResult = {
    volume, year, ...(opts.part ? { part: opts.part } : {}),
    entries: [], pageless: [], unseenHeadings: [], unmappedPopes: [], popeHeadings: [], skippedParts: [], synodParts: [], defects: [], stats,
  };
  let pope: string | null = null;
  // The pope of the volume's first pope part, under whom a synod part is read (SYNOD_HEADING_RE).
  let firstPope: string | null = null;
  let category: string | null = null;
  // The roman numeral of the last category heading of the open pope part (0 at a part
  // heading): a `SYNODUS EPISCOPORUM` heading numbered as the next category is one.
  // Mirrors HEADING_RE's two numeral shapes: the dashed one (`XV - `, `VIII – `) and the
  // dot-only one (`I. LITTERAE ENCYCLICAE`, AAS 91 (1999) 5; `I. LITTERAE APOSTOLICAE MOTU
  // PROPRIO DATAE`, AAS 90 (1998) 457).
  let lastCategoryNumeral = 0;
  // The heading lines read as printed (categories.ts `printedHeadingLines`).
  const printedHeadings = opts.printedHeadingLines ?? PRINTED_HEADING_LINES;
  const numeralOf = (l: string): number | null => {
    // A printed heading line's numeral is read without the OCR's accent (`XÍII`, categories.ts `printedHeadingLines`).
    const m = (printedHeadings.has(l.trim()) ? l.normalize('NFD').replace(/\p{M}/gu, '') : l).match(/^\s*([IVXL]{1,5})\s*(?:[.-]?\s*[r•?]?\s*[–—-]|\.\s)/);
    return m ? romanToInt(m[1]!) : null;
  };
  let headingLines: string[] = [];     // the raw lines of the current category heading
  let headingOpen = false;             // the previous line was a category heading (continuations attach)
  let subHeadingLines: string[] = [];  // a journey's sub-heading consumed under an open heading (JOURNEY_SUB_HEADING_RE)
  let prev: DateState | null = null;
  // `date` carries a month-only value for an entry whose day is not printed.
  let open: { lines: string[]; text: string; date: string; category: string; subHeading?: string; pope: string; note?: string; state?: DateState; blankDated?: boolean; wordless?: string } | null = null;
  const unseen = new Set<string>();
  const unmapped = new Set<string>();

  const defect = (cat: string | null, message: string) =>
    result.defects.push({ category: cat ?? '(none)', message });
  /**
   * The entry an open line group makes: its date (the bracket of an earlier pontificate's
   * act, the dating formula a description prints), its pope, its incipit/toponym/description
   * (splitEntryText). With a page it is an entry; without one (the OCR lost the column) it
   * is a pageless entry, the same fact for the recovery (spec §10.3).
   */
  const build = (o: NonNullable<typeof open>, page: number | null, alsoPages?: number[]): ActaEntry | PagelessEntry => {
    const bodyLines = o.lines.map((l, k) => (k === 0 ? o.text : l));
    if (page !== null) bodyLines[bodyLines.length - 1] = bodyLines[bodyLines.length - 1]!.slice(0, -pageTail);
    // A lone leader dot left before a double-space page (`sui iuris   .  484`) is not text.
    // The double space is a separator only in the index PDFs' typography; the layout
    // mode's runs of spaces are positional and mean nothing.
    let entryText = joinLines(bodyLines).replace(/(\s\.)+$/, '');
    // The layout mode's runs of spaces are positional and mean nothing; a stray mark the
    // OCR set before the incipit (`.Mirabilis Deus. -`, AAS 25 (1933) 518) is not text.
    if (columnar) entryText = entryText.replace(/\s{2,}/g, ' ').replace(/^[.•*'"]+(?=[A-Z«])/, '');
    // AAS 76 (1984) numbers the acts under one heading (`I. « Salvifici Doloris »`, `II.
    // « Redemptionis Anno »` under *Epistulae Apostolicae*; `I. Beato Maximiliano Mariae
    // Kolbe`, `II. Beato Leopoldo Mandić` under *Litterae Decretales*, pp. 1108-1109), as
    // the consistories' items are numbered everywhere: the numeral is not the act's text.
    if (columnar) entryText = entryText.replace(/^[IVX]{1,4}\.\s+(?=[A-Z«])/, '');
    let entryDate = o.date;
    let entryPope = o.pope;
    // An entry with no date column that dates itself in its description -- Pius XII's
    // radio messages of 1939 (`Con inmenso gozo. - A Ssmo D. N. Pio … ad universos
    // Hispaniae christifideles datus, die 16 mensis Aprilis, anno 1939`, AAS 31 (1939)
    // 740) -- takes that printed date rather than the entry's before it.
    const formula = o.blankDated ? entryText.match(/\bdie (\d{1,2}|[ivxl]{1,6}) (?:mensis )?([A-Z][a-z]{2,10}),? (?:mensis,? )?anno (\d{4})\b/) : null;
    if (formula) {
      const d = /^\d/.test(formula[1]!) ? Number(formula[1]) : romanToInt(formula[1]!);
      const m = monthOf(formula[2]!, true);
      if (m !== undefined && d >= 1 && d <= 31) entryDate = `${formula[3]}-${pad(m)}-${pad(d)}`;
    }
    // An act of an earlier pontificate printed in this volume carries its own date, and
    // sometimes its pope, in brackets before the incipit: `11 Maii 2018 [2010 Sept. 19]
    // « Admodum fideli »`, `[Benedictus XVI: 2010 Apr. 25]` (2018), `[Benedictus PP. XVI:
    // 6 Iun. 2010]` (2020, 2021 -- day-first, and with the `PP.`). The bracketed date is
    // the act's date; the printed one stays in `raw`. A bracket that names no pope leaves
    // the entry under the part's pope, and the creator holds it by its date (create.ts).
    const bracket = entryText.match(BRACKET_RE);
    if (bracket) {
      const [yTok, mTok, dTok] = bracket[2] !== undefined
        ? [bracket[2], bracket[3]!, bracket[4]!] : [bracket[7]!, bracket[6]!, bracket[5]!];
      const month = monthOf(mTok, false);
      if (month !== undefined) {
        entryDate = `${yTok}-${pad(month)}-${pad(Number(dTok))}`;
        if (bracket[1]) entryPope = labelForBracket(bracket[1]);
        entryText = entryText.slice(bracket[0].length);
      }
    }
    // `page`/`alsoPages` are spliced in here, not appended after `raw`, so a real entry's
    // key order -- and so its JSON serialisation -- is exactly what it was before the
    // extraction (determinism check, task 2 brief step 5).
    const built: ActaEntry | PagelessEntry = {
      series: 'AAS', volume, year, ...(opts.part ? { part: opts.part } : {}), ...(page !== null ? { page, ...(alsoPages ? { alsoPages } : {}) } : {}),
      pope: entryPope, category: o.category, date: entryDate, ...(o.note ? { dateNote: o.note } : {}), ...(o.state?.noteRef ? { dateNoteRef: o.state.noteRef } : {}), ...(o.wordless ? { dateFromWordless: o.wordless } : {}),
      ...splitEntryText(entryText, { bareIncipits, constitution: categoryForHeading(o.category)?.classes.some((c) => c.requires === 'apostolic-constitution') ?? false }),
      raw: o.lines.map((l) => l.replace(/\s+$/, '')).join('\n'),
      ...(o.subHeading ? { subHeading: o.subHeading } : {}),
    } as ActaEntry | PagelessEntry;
    return built;
  };
  const flushDefect = () => {
    if (!open) return;
    stats.withoutPage++;
    stats.consumed += open.lines.length;
    defect(open.category, `entry without a page number: ${open.lines.map((l) => l.trim()).join(' / ')}`);
    result.pageless.push(build(open, null) as PagelessEntry);
    open = null;
  };
  // A heading line a row lists as printed (categories.ts `printedHeadingLines`: `XÍII - ALLOCUTIONES`, AAS 63 (1971)) is one too.
  const isHeading = (l: string) => (HEADING_RE.test(l) || printedHeadings.has(l.trim()) || (columnar && MIXED_CASE_HEADING_RE.test(l) && categoryForHeading(normaliseHeading(l)) !== null))
    && readDateLine(l, null, columnar, year) === null;
  const isDateLine = (l: string) => readDateLine(l, prev ?? { day: 1, month: 1, year: 1900 }, columnar, year) !== null;
  // A blank-dated entry of the columnar layout (see `atEntryColumn`): capitalised, at the
  // entry column, not a heading. Used where the line is read and where the line before it
  // asks whether the next line opens something (a page after one space closes an entry
  // only then).
  const isBlankDatedEntry = (i: number): boolean => columnar && atEntryColumn(i) && /^[A-Z«]/.test(lines[i]!.trim())
    && !HEADING_CONTINUATION_RE.test(lines[i]!.trim()) && !HEADING_RE.test(lines[i]!) && !PART_HEADING_RE.test(lines[i]!);
  // The date the layout mode set beside the last line of the entry before (`» Apr. 4
  // rum stationalium evehuntur . 363` / `Paterna caritas. - Sancta Teresia …`, AAS 27
  // (1935) 509): a date line whose text opens in lower case continues the open entry, and
  // its date, when it is not the open entry's own, is the next blank-dated entry's.
  let pending: DateState | null = null;
  let blankDated = false;   // the line being read has no date column at all
  let translationOpen = false;   // the line before was a translation sub-item (its continuation is one too)
  // The length of the trailing page match on an entry's last line (`build` strips it when
  // building a real entry's text); set within the iteration that finds the page, read by
  // `build` in that same iteration, unused for a pageless entry (there is nothing to strip).
  let pageTail = 0;

  for (let i = start + 1; i < (end < 0 ? lines.length : end); i++) {
    let line = lines[i]!;
    if (line.trim() === '') continue;

    const part = line.match(PART_HEADING_RE);
    // `XV - SYNODUS EPISCOPORUM` after `XIV - ITINERA APOSTOLICA` (AAS 93, 2001), `VIII –
    // SYNODUS EPISCOPORUM` after `VII – ITINERA APOSTOLICA` (the 2005 index PDF): a category
    // of the pope's part, its acts the pope's. `II - SYNODUS EPISCOPORUM` after the pope's
    // twelve categories (AAS 69, 1977) is the part it has always been. Spec §11.2; measured
    // over every fixture: only 2001, 2005 and 2008 print the heading as a category -- and AAS
    // 72 (1980), whose `XIII - DOCUMENTA SYNODI EPISCOPORUM` and `XIV - ACTA SYNODALIA` follow `XII -
    // NUNTII TELEGRAPHICI`: read as a part, `ACTA SYNODALIA` swallowed the next category, `XV - ITINERA
    // APOSTOLICA`, and its 56 lines, silently (no defect, outside every count).
    const synodHeading = part !== null && SYNOD_HEADING_RE.test(part[1]!.replace(/\s+/g, ' ').trim());
    const synodCategory = synodHeading && pope !== null && numeralOf(line) === lastCategoryNumeral + 1;
    if (part && !synodCategory && !CONSISTORY_CATEGORY_RE.test(part[1]!.replace(/\s+/g, ' ').trim())) {
      flushDefect();
      // The synod as a part of its own (`II - SYNODUS EPISCOPORUM`, AAS 69 (1977); `II – ACTA SYNODI
      // EPISCOPORUM`, 2014-2024; `IV - DOCUMENTA SYNODI EPISCOPORUM`, AAS 63 (1971)): read under the
      // volume's first pope, the heading its category (SYNOD_HEADING_RE).
      if (synodHeading && firstPope !== null) {
        pope = firstPope;
        result.synodParts.push(line.replace(/\s+/g, ' ').trim());
        // The heading without its part numeral, in any of the dashes PART_HEADING_RE accepts
        // (`II — SYNODUS EPISCOPORUM`; PR #88's review).
        headingLines = [part[1]!];
        category = normaliseHeading(part[1]!);
        lastCategoryNumeral = 0;
        headingOpen = true;
        subHeadingLines = [];
        prev = null;
        // A date deferred from the part before dates nothing in this one (PR #88's review).
        pending = null;
        continue;
      }
      const heading = normalisePopeHeading(part[1]!);
      // The 2006 index PDF (spec §11.2) heads the whole papal part `I — ACTA SUMMI
      // PONTIFICIS` and names the popes by unnumbered sub-headings under it (`ACTA
      // BENEDICTI XVI`, then `ACTA IOANNIS PAULI II` for the late pope's acts printed that
      // year), each read as a pope part is: the container itself names no pope and is not
      // a part skipped -- nothing under it is lost.
      if (heading === 'ACTA SUMMI PONTIFICIS') {
        pope = null;
        category = null;
        headingOpen = false;
        prev = null;
        continue;
      }
      const m = heading.match(POPE_PART_RE);
      const known = m ? popeForGenitive(`${m[1]} ${m[2] ?? ''}`) : null;
      if (known) {
        pope = known.pope;
        firstPope ??= known.pope;
        result.popeHeadings.push(line.replace(/\s+/g, ' ').trim());
      } else if (m && /^[A-Z]+$/.test(m[1]!) && m[2] !== undefined) {
        // A pope's part the table does not list (`ACTA LEONIS PP. XIII`): parsed under
        // the genitive as printed, so the report can count what it carries.
        pope = `${m[1]} ${m[2]}`;
        unmapped.add(heading);
      } else {
        pope = null;
        result.skippedParts.push(line.replace(/\s+/g, ' ').trim());
      }
      category = null;
      lastCategoryNumeral = 0;
      headingOpen = false;
      subHeadingLines = [];
      prev = null;
      pending = null;
      continue;
    }

    if (pope === null) continue;   // inside a skipped part
    stats.lines++;
    const tightEnd = line.match(tightRe);
    const harvestedHere = category !== null && (categoryForHeading(category)?.harvested ?? 'no') !== 'no';
    // A translation listed under an act (`lingua gallica … 205`) is the act again, not
    // an entry the rate could count: outside the denominator (stats.translations counts it).
    const undatedStatute = UNDATED_STATUTE_RE.test(line) && readDateLine(line, prev, columnar, year) === null;
    // A translation, annex or undated statute listed under an act, or a continuation line of
    // one: outside the parse rate's denominator (the sub-item's own line is what stats.translations counts).
    const subItemLine = (columnar && (TRANSLATION_RE.test(line) || ANNEX_RE.test(readDateLine(line, prev, columnar, year)?.text ?? line))) || undatedStatute;
    const translation = subItemLine
      || (columnar && translationOpen && /^\s+[a-z(]/.test(line) && readDateLine(line, prev, columnar, year) === null && !isBlankDatedEntry(i));
    if (subItemLine) stats.translations++;
    // A page number alone on its line (the layout mode a line below its entry, the default
    // mode where the OCR lost the entry's other lines) is a page line of the denominator too.
    const bareNumberLine = columnar && /^\s*\d{1,4}\s*$/.test(line) && Number(line) < MAX_PAGE;
    if ((PAGE_END_RE.test(line) || (tightEnd && Number(tightEnd[1]) < MAX_PAGE) || bareNumberLine || (!columnar && PAGE_LIST_END_RE.test(line))) && !translation) {
      stats.pageLines++;
      if (harvestedHere) stats.harvestedPageLines++;
    }

    // The 1909 table of contents inside *Sapienti Consilio*: a capitalised division title
    // listed above, or a numbered office, chapter or article, with or without ditto marks
    // before it. Consumed and counted; the ditto state still advances on a dated one.
    blankDated = false;
    let dated = readDateLine(line, prev, columnar, year);
    // A continuation line that opens with a month's name or a lone mark (`Aprilis a. 1934
    // 11`, AAS 25 (1933) 517) is text, not a date: one token and lower-case text after it.
    if (dated !== null && columnar && open !== null && dated.tokens === 1 && /^[a-z]/.test(dated.text.trim())) dated = null;
    // A blank-dated entry of the columnar layout (see `atEntryColumn`): capitalised, at
    // the entry column, and only where a date has been read before on this part.
    // (`prev` is read through a local: the control-flow analysis narrows it to null
    // otherwise, since the closures above assign it.)
    const inherited = (): DateState | null => prev;
    const inheritedDate = inherited();
    if (dated === null && columnar && (inheritedDate !== null || pending !== null) && isBlankDatedEntry(i)) {
      const from: DateState = pending ?? inheritedDate!;
      // Inside the ditto chain of a year the index does not print (`year` null), the entry
      // inherits the chain's note and reference as a ditto does, so that the chain runs on
      // through it (AAS 55 (1963) 648, 746) and one curated row can confirm it whole
      // (match.ts correctedEntries). A repaired year's chain is left as it was.
      // A date the journey's wordless line set keeps its mark (`wordless`), as a ditto's does: the mark is the date's provenance.
      const chain: Pick<DateState, 'note' | 'noteRef'> = from.year === null && from.note !== undefined ? { note: from.note, ...(from.noteRef ? { noteRef: from.noteRef } : {}) } : {};
      dated = from.month === null
        ? { date: null, state: from, unreadable: 'inherits an unreadable month', text: line.trimStart(), tokens: 0 }
        : { date: { day: from.day, month: from.month, year: from.year, ...chain, ...(from.wordless ? { wordless: from.wordless } : {}) }, text: line.trimStart(), tokens: 0, ...(chain.note ? { note: chain.note } : {}) };
      blankDated = true;
    }
    pending = null;
    const body = dated ? dated.text : line;
    // The nested table of contents of Sapienti Consilio is a shape of AAS 1 alone; elsewhere
    // a heading such as APPENDIX or SACRA ROMANA ROTA inside the pope's part is a heading and
    // must reach isHeading (CodeRabbit, PR #33).
    // A translation line's own continuation (`Eius versiones a Statione radiophonica Civitatis Vati-` /
    // `canae editae :`) is consumed with it.
    const translationLine: boolean = (columnar && dated === null && (TRANSLATION_RE.test(line) || (translationOpen && /^\s+[a-z(]/.test(line) && !isBlankDatedEntry(i)))) || undatedStatute;
    const annexLine = columnar && ANNEX_RE.test(body);
    translationOpen = translationLine || annexLine;
    if ((volume === 1 && NESTED_TOC_HEADINGS.has(normaliseHeading(line))) || SUB_ITEM_RE.test(body) || SUB_ITEM_RE.test(line) || translationLine || annexLine) {
      flushDefect();
      stats.subItems++;
      stats.consumed++;
      if (dated?.date) prev = dated.date;
      continue;
    }

    if (isHeading(line)) {
      flushDefect();
      headingLines = [headingText(line)];
      category = normaliseHeading(headingText(line));
      lastCategoryNumeral = numeralOf(line) ?? lastCategoryNumeral;
      headingOpen = true;
      // A journey's sub-heading belongs to its journeys' lines, not to the next category's (PR #89's review).
      subHeadingLines = [];
      continue;
    }
    // An all-capitals line between entries is a heading too: the second line of a
    // two-line heading when one has just opened (`VISITATIONES, PEREGRINATIONES, ITINERA`;
    // 1917's `ADHORTATIO` / `AD POPULORUM BELLIGERANTIUM MODERATORES`), otherwise a heading
    // printed without a roman numeral (the 2020 *Litterae Apostolicae* of Benedict XVI's
    // part). Inside an entry such a line is a continuation (`CRU)`). A second line that
    // makes a known heading unknown is a subtitle (1917's `LITTERAE ENCYCLICAE` / `DE
    // PRAEDICATIONE DIVINI VERBI.`), consumed.
    if (open === null && HEADING_CONTINUATION_RE.test(line.trim()) && /[A-Z]{3}/.test(line)) {
      if (headingOpen) {
        const joined = normaliseHeading([...headingLines, line].join(' '));
        if (categoryForHeading(joined) !== null || categoryForHeading(category!) === null) {
          headingLines = [...headingLines, line];
          category = joined;
        } else {
          stats.consumed++;
          // A journey's sub-heading set under the journeys' heading (`XV - ITINERA APOSTOLICA` / `Ex
          // HABITIS DUM SUMMUS PONTIFEX` / `IN AFRICAM PERAGRAT DELECTAE ALLOCUTIONES`, AAS 72 (1980)
          // 595-600) is consumed, the heading kept (the curated rows key the entries by it); its
          // words are kept for the first journey's lines (`subHeading`), as the sub-headings after a
          // journey's entries are kept as the category -- the owner's ruling 2 of 2026-12-28 reads
          // them (address.ts, itineraClass).
          if (subHeadingLines.length > 0 || JOURNEY_SUB_HEADING_RE.test(line.trim())) subHeadingLines = [...subHeadingLines, line];
        }
      } else {
        headingLines = [line];
        category = normaliseHeading(line);
        subHeadingLines = [];
      }
      headingOpen = true;
      continue;
    }
    headingOpen = false;
    if (category === null) {
      // An act the index prints before its first category heading (AAS 25 (1933) 515: the
      // bull of indiction of the Holy Year, `1933 Ian. 6 INDICTIO Anni Sancti … 5`) is
      // reported, and its date still governs the ditto marks of the entries after it.
      stats.consumed++;
      defect(null, `${pope}: line before any category heading: ${line.trim()}`);
      if (dated?.date) prev = dated.date;
      continue;
    }

    // The layout mode repeats the date at the top of a page where an entry runs on from
    // the previous one (`» Dec. 16 URAWAËNSIS. Qui superna Dei. - … Urawaën-` / `1957
    // Dec. 16 sis, in Iaponia …`): a date line that opens in lower case with the open
    // entry's own date is its continuation.
    const continues = dated !== null && open !== null && columnar && /^[a-z]/.test(dated.text.trim());
    if (continues && dated!.date !== null && isoOf(dated!.date) !== open!.date) pending = dated!.date;
    if (columnar && INTERLEAVED_RE.test(line)) {
      // The layout mode interleaved two entries here: nothing on the line is trusted.
      flushDefect();
      stats.consumed++;
      defect(category, `interleaved line (two entries' words on one line): ${line.trim()}`);
      if (dated?.date) prev = dated.date;
      continue;
    }
    let bareNumber = false;
    let junkNumberSkipped = false;
    const lastTight = open !== null ? open.lines[open.lines.length - 1]!.match(COLUMNAR_PAGE_END_RE) : null;
    if (columnar && open !== null && /^\s*\d{1,4}\s*$/.test(line) && Number(line) < MAX_PAGE && !(lastTight && Number(lastTight[1]) < MAX_PAGE)) {
      // The page number alone on a line (the layout mode set it a line below its entry; the
      // default mode of AAS 58 (1966) 1207 sets it so where the OCR lost the entry's other
      // lines: `1965 Dec. 11 Illustri laude. - Titulo ac privilegiis Basilicae Minoris ecclesia` / `569`).
      // Not where the entry's last line already ends in a page (`… nuncupandus 647` / `9`,
      // AAS 48 (1956) 861, the `9` being the OCR's for the next entry's ditto): that page
      // is the entry's, and the bare number is read as the junk it is.
      open.lines.push(line);
      bareNumber = true;
    } else if (columnar && open !== null && /^\s*\d{1,4}\s*$/.test(line) && Number(line) < MAX_PAGE && lastTight && Number(lastTight[1]) < MAX_PAGE) {
      junkNumberSkipped = true;
      stats.consumed++;
      defect(category, `a bare number after a page-ended line, not read as a page: ${line.trim()}`);
      // The open entry closes on its own page below.
    } else if (dated && !continues) {
      flushDefect();
      if (dated.date === null) {
        stats.consumed++;
        defect(category, `unreadable date (${dated.unreadable}): ${line.trim()}`);
        prev = dated.state ?? null;
        continue;
      }
      if (dated.unreadable) defect(category, `${dated.unreadable}: ${line.trim()}`);
      // A blank-dated entry prints no token of its own: the chain's note is the ditto's, not a defect of its line.
      if (dated.note && !blankDated) defect(category, `${dated.note}: ${line.trim()}`);
      stats.dateLines++;
      prev = dated.date;
      open = { lines: [line], text: dated.text, category, pope, ...(subHeadingLines.length > 0 ? { subHeading: normaliseHeading(subHeadingLines.join(' ')) } : {}), date: isoOf(dated.date), ...(dated.note ? { note: dated.note, state: dated.date } : {}), ...(blankDated ? { blankDated } : {}), ...(dated.date.wordless ? { wordless: dated.date.wordless } : {}) };
    } else if (open === null) {
      stats.consumed++;
      defect(category, `line outside any entry: ${line.trim()}`);
      // A dated line with no words but its page (the layout mode set the act's words
      // elsewhere: `1984 Mai. 3 … 963`, the first line of John Paul II's Korean journey,
      // AAS 76 (1984)) opens no entry, but its date still governs the dittos after it:
      // unread, the chain's `» » 4` would inherit the September 1983 of the entries before
      // the journey's heading (the deferred addresses, Task 4b). Read under the journeys
      // alone: elsewhere such a line moves the dates of acts created before the homilies and
      // addresses spec (the measurement of Task 4b's fix round), which a curated row settles.
      const wordless: DateLine | null = categoryForHeading(category)?.id === 'Itinera Apostolica' && WORDLESS_DATED_RE.test(line) ? readDateLine(line.replace(/\d{1,4}\s*$/, 'X'), prev, columnar, year) : null;
      // A line that only repeats the date in force (AAS 76 (1984) `» » » 971`, all dittos, after the
      // entry of 4 May at 967) changes nothing, and marks no ditto after it: the dittos keep the mark
      // of the line that set the date.
      const repeats = wordless?.date != null && prev !== null && prev.year === wordless.date.year
        && prev.month === wordless.date.month && prev.day === wordless.date.day;
      if (wordless?.date && !repeats) prev = { ...wordless.date, wordless: line.replace(/\s+/g, ' ').trim() };
      continue;
    } else {
      // A continuation; a repeated date at a page top is dropped from the text.
      open.lines.push(continues ? ' '.repeat(30) + dated!.text : line);
    }

    // Does the entry end on this line?
    const last = open.lines[open.lines.length - 1]!;
    let pageMatch = bareNumber ? last.match(/^\s*(\d{1,4})\s*$/) : last.match(PAGE_END_RE);
    pageTail = pageMatch?.[0].length ?? 0;
    let alsoPages: number[] | undefined;
    if (!pageMatch && !columnar) {
      const list = last.match(PAGE_LIST_END_RE);
      if (list) { pageMatch = list; pageTail = list[0].length; alsoPages = list[2]!.split(', ').filter(Boolean).map(Number); }
    }
    if (!pageMatch) {
      const tight = last.match(tightRe);
      const nextAt = lines.findIndex((l, k) => k > i && l.trim() !== '');
      const next = nextAt < 0 ? '' : lines[nextAt]!;
      const nextOpens = next === '' || junkNumberSkipped || isDateLine(next) || HEADING_RE.test(next) || isHeading(next)
        || PART_HEADING_RE.test(next) || HEADING_CONTINUATION_RE.test(next.trim())
        || SUB_ITEM_RE.test(next) || (volume === 1 && NESTED_TOC_HEADINGS.has(normaliseHeading(next)))
        || (nextAt >= 0 && isBlankDatedEntry(nextAt)) || (columnar && TRANSLATION_RE.test(next)) || UNDATED_STATUTE_RE.test(next)
        || (columnar && ANNEX_RE.test(readDateLine(next, prev, columnar, year)?.text ?? next));
      if (tight && nextOpens && Number(tight[1]) < MAX_PAGE) { pageMatch = tight; pageTail = tight[0].length - tight[0].search(/ \d{1,4}[.,]?$/); }
    }
    if (!pageMatch) {
      // The volumes' letters to several addressees run to sixteen lines (AAS 46 (1954)
      // 787, *Quamquam*, eight abbots general).
      if (open.lines.length > (columnar ? 20 : 8)) flushDefect();
      continue;
    }
    // A page number with a leading zero is an OCR misreading (`030` for 930, AAS 50 p.
    // 1035): the entry is reported without a page rather than cited at a wrong one.
    if (/^0/.test(pageMatch[1]!)) { flushDefect(); continue; }
    const page = Number(pageMatch[1]);
    // The entry whose own line carried a repaired year: the dittos after it inherit its
    // reference, so that one curated confirmation of this entry confirms the chain.
    if (open.state !== undefined && open.state.note !== undefined && open.state.noteRef === undefined) open.state.noteRef = `${year}:${page}`;
    if (categoryForHeading(open.category) === null) unseen.add(`${open.pope}: ${open.category}`);
    const entry = build(open, page, alsoPages) as ActaEntry;
    if (entry.date.length === 7) stats.monthOnly++;
    stats.entries++;
    if ((categoryForHeading(open.category)?.harvested ?? 'no') !== 'no') stats.harvestedEntries++;
    result.entries.push(entry);
    open = null;
  }
  flushDefect();
  result.unseenHeadings = [...unseen];
  result.unmappedPopes = [...unmapped];
  return result;
}

/**
 * The parse rate of a fixture (acta volumes spec §4): entries parsed over the lines of
 * the pope parts that end in a page number. Where a scan crops the page column (AAS 1,
 * 1909), the denominator is small and the rate says little; the report prints the
 * entries opened without a page beside it.
 */
export function parseRate(stats: ActaParseStats): number | null {
  return stats.pageLines === 0 ? null : stats.entries / stats.pageLines;
}

/** The parse rate over the harvested categories alone: what the join can act on. */
export function harvestedParseRate(stats: ActaParseStats): number | null {
  return stats.harvestedPageLines === 0 ? null : stats.harvestedEntries / stats.harvestedPageLines;
}
