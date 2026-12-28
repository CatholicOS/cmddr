/**
 * The AAS join as the harvest applies it (acta reference spec §4.3; acta volumes spec
 * §3, §5): parse every checked-in index fixture, match their entries to the built
 * documents, and write `acta` on every matched document. The fixtures are a checked-in
 * input like every other, so `npm run harvest` stays byte-deterministic.
 */
import { readFileSync, existsSync } from 'node:fs';
import { parseActaIndex, type ActaEntry, type ActaParseResult } from './index.js';
import { matchActa, type ActaMatchResult, type MatchOptions } from './match.js';
import { ACTA_CURATED_ENTRIES, ACTA_CURATED_REFERENCES, ACTA_HOLDS, ACTA_INDEX_SPLITS, ACTA_PAGE_CORRECTIONS, ACTA_PAGE_READINGS, ASS_READINGS, curationKey, overrideKey, type ActaHold, type AssReading, type CuratedEntry, type CuratedReference } from './curation.js';
import { applyIndexSplits, applyPageCorrections, applyPageRows, sidecarPath, type PagesSidecar } from './recover.js';
import { categoryForHeading } from './categories.js';
import { subscriptionOfEvidence, type AssEntry, type AssScan } from './ass.js';
import type { DocumentRecord } from '../types.js';

/**
 * One index source: an annual *Index generalis* PDF (`kind: 'index'`, extracted whole)
 * or the chronological-index pages of a whole-volume OCR PDF (`kind: 'volume'`,
 * extracted in pypdf's layout mode; tools/fetch-acta.sh). `url` is the PDF a document
 * created from the source cites as `source.url`: the whole-volume PDF for 1909-2002, and
 * null for the fascicle era, where the monthly fascicle holding a page is not derivable
 * from the index (AAS-only documents spec §4). `retrieved` is the fixture's fetch date
 * (tools/fixtures/acta/README.md), stamped as `source.retrieved` on those documents;
 * update both together when a fixture is refreshed (the RETRIEVED override the pope
 * fixtures honour applies here too).
 */
export interface ActaSource {
  /** The key the reports and tests use: the volume year, with the part for a double volume (`1917-I`); for the ASS, `ass-{volume}` (ASS 2 and 3 are both 1867). */
  key: string;
  year: number;
  /** The last year of a two-year ASS volume (ASS 33: 1901); absent otherwise. `acta.year` stays the first (ass volumes spec, decision 3). */
  yearTo?: number;
  volume: number;
  part?: 'I' | 'II';
  /** An annual index PDF, the index pages of an AAS volume, or an ASS volume's synthesised entries (ass.ts). */
  kind: 'index' | 'volume' | 'ass';
  /** The fixture: the extracted index text, or for an `ass` source the entries JSON the scanner writes. */
  file: string;
  /** For an `ass` source, the summa fixture beside the entries. */
  summaFile?: string;
  url: string | null;
  retrieved: string;
  /** The parser options the fixture needs (index.ts): the columnar layout, and whether bare incipits are printed. Unused by an `ass` source. */
  parse: { columnar: boolean; bareIncipits: boolean; fullLine?: 40 | 55 };
}

const VOLUME_URL = (vol: number, year: number, part?: 'I' | 'II') =>
  `https://www.vatican.va/archive/aas/documents/AAS-${String(vol).padStart(2, '0')}-${part ? `${part}-` : ''}${year}-ocr.pdf`;
const volume = (year: number, retrieved: string, extra: Partial<ActaSource> = {}): ActaSource => {
  const vol = year - 1908;
  const part = extra.part;
  return {
    key: part ? `${year}-${part}` : `${year}`, year, volume: vol, ...(part ? { part } : {}), kind: 'volume',
    file: `tools/fixtures/acta/aas-${String(vol).padStart(2, '0')}-${year}${part ? `-${part}` : ''}.txt`,
    url: VOLUME_URL(vol, year, part), retrieved,
    parse: { columnar: true, bareIncipits: true },
    ...extra,
  };
};
const index = (year: number, retrieved: string, extra: Partial<ActaSource['parse']> = {}): ActaSource => ({
  key: `${year}`, year, volume: year - 1908, kind: 'index',
  file: `tools/fixtures/acta/aas-indice-${year}.txt`, url: null, retrieved,
  parse: { columnar: false, bareIncipits: true, ...extra },
});
const ASS_URL = (file: string) => `https://www.vatican.va/archive/ass/documents/${file}`;
/** An ASS volume (ass volumes spec §2): `file` is the PDF's name as the ASS index page links it. */
const ass = (volume: number, year: number, file: string, retrieved: string, yearTo?: number): ActaSource => ({
  key: `ass-${volume}`, year, ...(yearTo !== undefined ? { yearTo } : {}), volume, kind: 'ass',
  file: `tools/fixtures/acta/ass-${String(volume).padStart(2, '0')}-${year}.entries.json`,
  summaFile: `tools/fixtures/acta/ass-${String(volume).padStart(2, '0')}-${year}.summa.txt`,
  url: ASS_URL(file), retrieved,
  parse: { columnar: false, bareIncipits: false },
});

/**
 * Every source with a fixture, in volume order. The six sources of phase 2b-i (the
 * sample of the acta volumes spec §5), the twenty-six volumes of phase 2b-ii-a (AAS
 * 24-49, 1932-1957), the nineteen of phase 2b-ii-b (AAS 51-69, 1959-1977; spec §9) and
 * the twenty-four of phase 2b-ii-c (AAS 71-94, 1979-2002, with the index PDFs of 2010,
 * 2011, 2013 and 2014), and the seven index PDFs of 2003-2009 (phase 2b', spec §11)
 * precede the ten annual index PDFs of phase 1.
 * AAS 9 (1917) part II is the *Codex Iuris Canonici* itself and carries no chronological
 * index (its one papal act, *Providentissima Mater Ecclesia*, is on the bulls shelf as
 * `mag:benedictus-xv/providentissima-mater-1917`), so only part I has a fixture.
 * The five ASS volumes of phase 2c-i (ass volumes spec §2) come first, keyed by volume.
 */
export const ACTA_SOURCES: readonly ActaSource[] = [
  // Phase 2c-i (ass volumes spec §2): the five sample volumes of the Acta Sanctae Sedis --
  // one a decade, every pope of the series -- read from the entries the scanner writes
  // (ass.ts, tools/scan-ass.ts), not from an index the volumes never print.
  ass(1, 1865, 'ASS-01-1865-66-ocr.pdf', '2026-09-21', 1866),
  ass(12, 1879, 'ASS-12-1879-ocr.pdf', '2026-09-21'),
  ass(23, 1890, 'ASS-23-1890-91-ocr.pdf', '2026-09-21', 1891),
  ass(33, 1900, 'ASS-33-1900-1-ocr.pdf', '2026-09-21', 1901),
  ass(41, 1908, 'ASS-41-1908-ocr.pdf', '2026-09-21'),
  // Phase 2c-ii-b (spec §10 decision 3): the rest of Pius X's pontificate, the era the
  // survey put first -- 139 of 197 summa rows claimed across these five, 70.6 %, the best
  // rate in the series. ASS 41 stands above, joined by 2c-i, so these five complete it.
  // ASS 36 prints two popes: Leo XIII to his death on 20 July 1903 and Pius X from his
  // election on 4 August, so its Leo XIII acts belong to 2c-ii-c's count, not this era's.
  // ASS 38 carries a bound-in `Supplementum ad " Acta S. Sedis „` at pp. 433-702, with a
  // separately paginated French supplement inside it, and its own summa at pp. 417-423.
  // Retrieved 2026-09-22, when the whole series was fetched for the survey.
  ass(36, 1903, 'ASS-36-1903-4-ocr.pdf', '2026-09-22', 1904),
  ass(37, 1904, 'ASS-37-1904-5-ocr.pdf', '2026-09-22', 1905),
  ass(38, 1905, 'ASS-38-1905-6-ocr.pdf', '2026-09-22', 1906),
  ass(39, 1906, 'ASS-39-1906-ocr.pdf', '2026-09-22'),
  ass(40, 1907, 'ASS-40-1907-ocr.pdf', '2026-09-22'),
  // Phase 2c-ii-c (spec §10 decision 3): Leo XIII's twenty-one unjoined volumes. ASS 12, 23
  // and 33 are the sample's and ASS 36 carries his last months, so these complete the
  // pontificate. The era the survey says will not behave like Pius X's: 162 acts over
  // 15,259 pages and 114 of 246 summa rows claimed (46.3 %), ASS 15 yielding one act in
  // 623 pages. ASS 20 and ASS 26 find no papal part in their summa -- 20's opens on its
  // rows with no class heading, 26's on a dicastery -- and ASS 27's runs on past its end
  // into the dicasteries, so their completeness check is blind or inflated while their
  // acts scan and join as any other volume's. ASS 16 carries a bound-in supplement, as
  // its PDF's name records. Retrieved 2026-09-22 with the whole series, for the survey.
  ass(13, 1880, 'ASS-13-1880-ocr.pdf', '2026-09-22'),
  ass(14, 1881, 'ASS-14-1881-ocr.pdf', '2026-09-22'),
  ass(15, 1882, 'ASS-15-1882-ocr.pdf', '2026-09-22'),
  ass(16, 1883, 'ASS-16-1883-84-1-576+supplemento-17-96-ocr.pdf', '2026-09-22', 1884),
  ass(17, 1884, 'ASS-17-1884-ocr.pdf', '2026-09-22'),
  ass(18, 1885, 'ASS-18-1885-ocr.pdf', '2026-09-22'),
  ass(19, 1886, 'ASS-19-1886-87-ocr.pdf', '2026-09-22', 1887),
  ass(20, 1887, 'ASS-20-1887-ocr.pdf', '2026-09-22'),
  ass(21, 1888, 'ASS-21-1888-ocr.pdf', '2026-09-22'),
  ass(22, 1889, 'ASS-22-1889-90-ocr.pdf', '2026-09-22', 1890),
  ass(24, 1891, 'ASS-24-1891-92-ocr.pdf', '2026-09-22', 1892),
  ass(25, 1892, 'ASS-25-1892-93-ocr.pdf', '2026-09-22', 1893),
  ass(26, 1893, 'ASS-26-1893-94-ocr.pdf', '2026-09-22', 1894),
  ass(27, 1894, 'ASS-27-1894-95-ocr.pdf', '2026-09-22', 1895),
  ass(28, 1895, 'ASS-28-1895-96-ocr.pdf', '2026-09-22', 1896),
  ass(29, 1896, 'ASS-29-1896-97-ocr.pdf', '2026-09-22', 1897),
  ass(30, 1897, 'ASS-30-1897-98-ocr.pdf', '2026-09-22', 1898),
  ass(31, 1898, 'ASS-31-1898-99-ocr.pdf', '2026-09-22', 1899),
  ass(32, 1899, 'ASS-32-1899-900-ocr.pdf', '2026-09-22', 1900),
  ass(34, 1901, 'ASS-34-1901-2-ocr.pdf', '2026-09-22', 1902),
  ass(35, 1902, 'ASS-35-1902-3-ocr.pdf', '2026-09-22', 1903),
  // Phase 2c-ii-d (spec §10 decision 3): Pius IX's ten unjoined volumes, ASS 2-11. ASS 1
  // is the sample's, so these complete the pontificate. The era the survey said would be the
  // series' thinnest: it predicted 39 of 128 summa rows claimed, 30.5 %, and the era measured
  // 43 of 141, 30.5 % (era report §1). ASS 7's summa was read as finding no papal part at all
  // until commit `0f6ad15` taught `PAPAL_HEAD_FORMS` the one-volume form its papal part opens
  // on, `EX ACTIS AD INSTAR CONSISTORIALIUM.`, which `DICASTERY_RE` also matches; its check is
  // not vacuous but reads 13 rows, 4 claimed and 9 unclaimed. It also carries
  // the series' one genuine page offset (PDF pp. 496-547, +2 delta; `ASS_PAGE_OFFSETS`,
  // `tools/src/acta/curation.ts`). ASS 10 carries a bound-in `supplemento` paginated
  // 321-448, as its PDF's name records. ASS 11 prints two popes, Pius IX to his death on
  // 7 February 1878 and Leo XIII from his election on 20 February -- though the scanner reads
  // only Leo XIII there, both of the volume's acts of Pius IX (the brief *Quod iure
  // haereditario* of 17 August 1877 at p. 50 and the letter to Archbishop Darboy of
  // 26 October 1865 at p. 210) being `no-date` defects. ASS 2 and ASS 3 are
  // both 1867. Retrieved 2026-09-22 with the whole series, for the survey.
  ass(2, 1867, 'ASS-02-1867-ocr.pdf', '2026-09-22'),
  ass(3, 1867, 'ASS-03-1867-ocr.pdf', '2026-09-22'),
  ass(4, 1868, 'ASS-04-1868-ocr.pdf', '2026-09-22'),
  ass(5, 1869, 'ASS-05-1869-70-ocr.pdf', '2026-09-22', 1870),
  ass(6, 1870, 'ASS-06-1870-71-ocr.pdf', '2026-09-22', 1871),
  ass(7, 1872, 'ASS-07-1872-73-ocr.pdf', '2026-09-22', 1873),
  ass(8, 1874, 'ASS-08-1874-75-ocr.pdf', '2026-09-22', 1875),
  ass(9, 1876, 'ASS-09-1876-ocr.pdf', '2026-09-22'),
  ass(10, 1877, 'ASS-10-1877-1-639+supplemento-321-448-ocr.pdf', '2026-09-22'),
  ass(11, 1878, 'ASS-11-1878-ocr.pdf', '2026-09-22'),
  // Phase 2b-iii-b (spec §10): AAS 1-17, the volumes of 1909-1925, whose OCR lost the page
  // column on most index pages -- the pages come back from the volume body through the
  // sidecars (recover.ts). 1909 and 1917-I, the sample's, re-extracted on 2026-09-20 with
  // the interleaving fallback of 2b-ii-b. AAS 1 prints incipits only in guillemets after
  // a genre word (sample report §2), hence `bareIncipits: false`.
  volume(1909, '2026-09-20', { parse: { columnar: true, bareIncipits: false } }),
  ...Array.from({ length: 1916 - 1910 + 1 }, (_, i) => volume(1910 + i, '2026-09-20')),
  volume(1917, '2026-09-20', { part: 'I' }),
  ...Array.from({ length: 1925 - 1918 + 1 }, (_, i) => volume(1918 + i, '2026-09-20')),
  // Phase 2b-iii-a (spec §10): the early volumes whose OCR kept the page column -- AAS
  // 18-22 (1926-1930, Pius XI). The volumes of 1910-1925 lost it on most index pages and
  // wait for the page recovery of 2b-iii-b.
  ...Array.from({ length: 1930 - 1926 + 1 }, (_, i) => volume(1926 + i, '2026-09-18')),
  volume(1931, '2026-09-13'),
  // Phase 2b-ii-a (acta volumes spec §9): AAS 24-49, the volumes of 1932-1957 -- Pius XI to
  // his death in February 1939, Pius XII from his election (AAS 31, 1939, carries both).
  ...Array.from({ length: 1957 - 1932 + 1 }, (_, i) => volume(1932 + i, '2026-09-13')),
  volume(1958, '2026-09-13'),
  // Phase 2b-ii-b (spec §9): AAS 51-69, the volumes of 1959-1977 -- John XXIII (AAS 51
  // opens with Pius XII's last acts) to Paul VI (AAS 55, 1963, carries both).
  ...Array.from({ length: 1977 - 1959 + 1 }, (_, i) => volume(1959 + i, '2026-09-13')),
  volume(1978, '2026-09-13'),
  // Phase 2b-ii-c (spec §9): AAS 71-94, the volumes of 1979-2002 -- John Paul II from his
  // first full year -- and the index PDFs of 2010, 2011, 2013 and 2014 (Benedict XVI; the
  // 2013 index carries Francis's first year too). AAS 75 (1983) is a double volume whose
  // part II is the *Codex Iuris Canonici* of 1983 (355 pages: *Sacrae disciplinae leges* of
  // 25 January 1983 at pp. VII-XIV, the Code, its index, and an appendix of corrigenda of
  // 22 September 1983) with no chronological index, as AAS 9-II is the Code of 1917; only
  // part I has a fixture, and every 1983 reference carries `part: "I"`. The index page
  // names the 1983 parts after the year (`AAS-75-1983-I-ocr.pdf`), where 1917's come
  // before it (`AAS-09-I-1917-ocr.pdf`): the URL is the page's, not a pattern's.
  ...Array.from({ length: 1982 - 1979 + 1 }, (_, i) => volume(1979 + i, '2026-09-13')),
  volume(1983, '2026-09-13', { part: 'I', url: 'https://www.vatican.va/archive/aas/documents/AAS-75-1983-I-ocr.pdf' }),
  ...Array.from({ length: 2002 - 1984 + 1 }, (_, i) => volume(1984 + i, '2026-09-13')),
  // Phase 2b' (spec §11): the annual index PDFs of 2003-2009, served at
  // `documents/AAS-Index-2002-2009/AAS-Index-{year}.pdf` where the index page links them
  // wrongly, extracted in the layout mode with the spaces collapsed (the fixtures README).
  // John Paul II to 2005, Benedict XVI from 2005. Both popes' acts are indexed in 2005 and
  // in 2006, but only 2005 gives each a numbered part of its own (`I - ACTA IOANNIS PAULI
  // PP. II`, `II - ACTA BENEDICTI PP. XVI`); 2006 prints the two headings bare, under the
  // one part `I - ACTA SUMMI PONTIFICIS` (`ACTA BENEDICTI XVI`, `ACTA IOANNIS PAULI II`,
  // aas-indice-2006.txt ll. 128 and 476), and the parser reads both as pope headings.
  // `url` is null as for every index PDF: the fascicle holding a page is not
  // derivable from the index.
  // These seven are set in the narrow column of 2010-2011, not the wide one of 2012-2024,
  // so they take the same `fullLine: 40`. Without it an entry whose page follows one space
  // at the end of a *short* continuation line is never closed: the parser reports it as an
  // entry without a page and drops it, and the line counts in neither term of the parse
  // rate, so the loss is silent (`» Dec. 2 « Humiliter in Christo ». - Venerabili Dei Servae
  // Lindalvae / Justo de Oliveira caelitum Beatorum tribuitur dignitas 619`, 2008). Measured
  // over the seven fixtures, entry by entry (task 5 report §2 and its fix report): with the
  // option, 20 of the 21 pageless entries come back -- 13 of them in categories the registry
  // harvests -- and not one entry of any year changes or is lost (the entry sets are strict
  // supersets). Being read is not the same as reaching a record: of those 13, five match a
  // shelf document (among them the constitution *In Kyrgyzstania*, AAS 98 (2006) 308) and
  // three are created, while one is held on an unharvested shelf and four reach no record at
  // all -- the constitution *Maturescens Catholica* (AAS 95 (2003) 381) and the letters *Qui
  // autem pespexerit* (96 (2004) 524) and *Da, mihi, Iesu* (97 (2005) 23) are held
  // `ambiguous` against several shelf records of their class and date, and *Iesus "cum
  // dilexisset"* (98 (2006) 660) `ocr-damaged`. What the option buys them is that they are
  // now read and held with a reason instead of vanishing; releasing them is curation. No other
  // fixture can move: `fullLine` is a per-source option, carried by 2010, 2011 and these
  // seven alone. The one entry still not closed is 2006's journey line, where the layout
  // mode fused a page to the next journey's opener (ITINERA APOSTOLICA, not harvested).
  ...[2003, 2004, 2005, 2006, 2007, 2008, 2009].map((y) => index(y, '2026-09-21', { fullLine: 40 })),
  // The 2010 and 2011 index PDFs are set in a narrower column than 2012-2024 (their full
  // lines run to 40-60 characters), so a page after one space closes a line of 40 (index.ts).
  index(2010, '2026-09-13', { fullLine: 40 }),
  index(2011, '2026-09-13', { fullLine: 40 }),
  index(2012, '2026-09-13'),
  index(2013, '2026-09-13'),
  index(2014, '2026-09-13'),
  ...[2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2023, 2024].map((y) => index(y, '2026-09-12')),
];

/** The years whose annual *Index generalis* vatican.va publishes as a separate PDF and phase 1 joined. */
export const ACTA_YEARS: readonly number[] = ACTA_SOURCES.filter((s) => s.kind === 'index' && s.year >= 2015).map((s) => s.year);

export const actaSource = (key: string): ActaSource | undefined => ACTA_SOURCES.find((s) => s.key === key);
export const sourceKeyOf = (e: { series?: string; volume?: number; year: number; part?: 'I' | 'II' }): string =>
  e.series === 'ASS' ? `ass-${e.volume}` : e.part ? `${e.year}-${e.part}` : `${e.year}`;
/** The source an entry was parsed from (or, for the ASS, scanned into). */
export const sourceOfEntry = (e: { series?: string; volume?: number; year: number; part?: 'I' | 'II' }): ActaSource | undefined => actaSource(sourceKeyOf(e));

/**
 * A reference as every report and the harvest log print it: `AAS 98 (2006) 308`, `AAS 9-I
 * (1917) 5`, `ASS 41 (1908) 425`. The series is named because the registry now cites two of
 * them, and the year because neither series' volume number carries it.
 */
export const citeRef = (a: { series?: string; volume?: number; part?: 'I' | 'II'; year: number; page: number | string }): string =>
  `${a.series ?? 'AAS'} ${a.volume}${a.part ? `-${a.part}` : ''} (${a.year}) ${a.page}`;

/**
 * The same for a *keyed* reference -- `AAS:104:482`, `AAS:9-I:5`, `ASS:41:425`: the shape
 * `overrideKey` and the shared-page table use, series first (the AAS's other, bare key is
 * `year:page`, which carries its own year and is not read here). The year the series
 * decides: an AAS volume's is its number plus 1908, an ASS volume's is its source row's,
 * since the ASS numbers run from 1865 over 22 two-year volumes and no arithmetic gives it.
 * A key of a volume no source names is returned as it stands -- nothing is guessed -- so a
 * 2c-ii key printed before its source row exists reads as the key.
 */
export const citeKey = (key: string): string => {
  const m = key.match(/^(AAS|ASS):(\d+)(?:-(I|II))?:(\d+)$/);
  if (m === null) return key;
  const [, series, volume, part, page] = m;
  const year = series === 'ASS' ? actaSource(`ass-${Number(volume)}`)?.year : Number(volume) + 1908;
  return year === undefined ? key : citeRef({ series: series!, volume: Number(volume), ...(part ? { part: part as 'I' | 'II' } : {}), year, page: page! });
};

/**
 * The date the ten phase-1 index fixtures were fetched (tools/fixtures/acta/README.md).
 * Kept for the tests that pin it; every source carries its own `retrieved` above.
 */
export const ACTA_FIXTURES_RETRIEVED = '2026-09-12';

/** An empty scan -- no entry, no defect, no summa row: the shape applyAssReadings reads, for the tests. */
export const emptyScan = (): Omit<AssScan, 'source' | 'generated' | 'text' | 'volume' | 'year' | 'pages'> => ({ entries: [], defects: [], summa: { pages: null, rows: [], claimed: [], unclaimed: [], omitted: [], briefs: { claimed: [], unclaimed: [] } } });

/**
 * Whether a page falls inside a `no-heading` span: the scanner keys such a defect to the
 * dateline's page while the act's heading stands somewhere between the previous anchor and
 * it, so every page from the previous anchor's page through the defect's page is inside the
 * span. Exported because the era report groups the summa's unclaimed rows by the same rule
 * (tools/ass-era-report.ts §2.2) and a second copy of it would drift from this one.
 */
export function withinNoHeadingSpan(scan: Pick<AssScan, 'entries' | 'defects'>, page: number): boolean {
  // The anchors in page order: every scanned entry's page and every defect's page.
  const anchorPages = [...new Set([...scan.entries.map((e) => e.page), ...scan.defects.map((d) => d.page)])].sort((a, b) => a - b);
  const previousAnchor = (p: number): number => anchorPages.filter((x) => x < p).at(-1) ?? 1;
  return scan.defects.some((d) => d.reason === 'no-heading' && page >= previousAnchor(d.page) && page <= d.page);
}

/**
 * The curated readings of a volume (ASS_READINGS, ass volumes spec §6) applied to its scan:
 * a row at a page the scan has no entry for is added; a row at a scanned entry's page
 * replaces it. A row is stale (a hard error) unless it answers a finding of the scan
 * (the controller's ruling of the Task 4 fix round): its page is a scanned entry's page,
 * an unclaimed summa row's page (a brief row of `summa.briefs` included, phase 2c-iii), a defect's page, or -- for a `no-heading` defect, which
 * the scanner keys to the dateline's page while the act's heading stands somewhere between
 * the previous anchor and it -- any page from the previous anchor's page through the
 * defect's page, the previous anchor being the scanned entry or defect that precedes the
 * defect in page order (or page 1 for the first); or, for a row that names it in `withinEntry`,
 * a page inside a scanned entry the scan merged it into (withinEntryOf: curated, never inferred);
 * or the volume's scan and summa are both
 * empty (ASS 1 (1865-66): no class heading of the list, no papal part in the summa), where
 * every act is a reading. Returns the entries sorted by page.
 */
export function applyAssReadings(scan: Pick<AssScan, 'entries' | 'defects' | 'summa'>, volume: number, year: number, table: Readonly<Record<string, AssReading>> = ASS_READINGS): AssEntry[] {
  const entries = [...scan.entries];
  const nothingScanned = scan.entries.length === 0 && scan.summa.rows.length === 0;
  const withinNoHeading = (page: number): boolean => withinNoHeadingSpan(scan, page);
  const anchors = [...new Set([...scan.entries.map((e) => e.page), ...scan.defects.map((d) => d.page)])].sort((a, b) => a - b);
  /**
   * A row's `withinEntry` checked strictly (a hard error otherwise): the named key is a reading
   * of the table in the same volume, at a page the scan has an entry for (so that reading
   * replaces it); the scanned entry carries THIS row's dateline, so the scan anchored on this
   * act and walked back past its heading to the other's; and this row's page lies after the
   * entry's and before the next anchor (entry or defect). ASS 20 (1887) 215 alone, the one
   * case in the 41 volumes.
   */
  const withinEntryOf = (key: string, row: AssReading, page: number): boolean => {
    const named = row.withinEntry!;
    const fail = (why: string): never => { throw new Error(`reading ${key}: withinEntry ${named} ${why}`); };
    if (!named.startsWith(`ASS:${volume}:`) || !(named in table)) fail('names no reading of this volume');
    const at = Number(named.split(':')[2]);
    const merged = scan.entries.find((e) => e.page === at) ?? fail('replaces no scanned entry');
    const flat = (t: string | null | undefined) => (t ?? '').replace(/\s+/g, ' ').trim();
    if (row.dateline === undefined || flat(merged.evidence.dateline) !== flat(row.dateline)) fail(`is not the entry that carries this row's dateline`);
    if (page <= at || anchors.some((a) => a > at && a <= page)) fail(`does not span p. ${page}`);
    return true;
  };
  for (const [key, row] of Object.entries(table)) {
    if (!key.startsWith(`ASS:${volume}:`)) continue;
    const page = Number(key.split(':')[2]);
    // 2c-ii: the key `ASS:{volume}:{page}` cannot name *which* entry it replaces when the
    // page opens two, and `findIndex` therefore takes the first in page order. The sample
    // has one live instance -- ASS 33 p. 3, where the Italian letter *I luttuosi
    // avvenimenti* (16 July 1900) and the brief *Quas Tu* (8 June 1900) both open -- and no
    // reading is keyed there today, so nothing is wrong yet. A second key part (the
    // category, or the entry's ordinal on the page) is owed before a reading is written for
    // a shared page; the same page is the one finding 9 of the sample report would make
    // doubly matched if the owner rules the brevia into the letters.
    const at = entries.findIndex((e) => e.page === page);
    // A reading that names a `withinEntry` is validated whenever it does, before any other
    // admission path can succeed: an unclaimed summa row or a defect at the page must not
    // mask a missing target or a mismatched dateline.
    const within = row.withinEntry !== undefined && withinEntryOf(key, row, page);
    const answers = nothingScanned || at >= 0 || scan.defects.some((d) => d.page === page)
      || scan.summa.unclaimed.some((r) => r.page === page) || scan.summa.briefs.unclaimed.some((r) => r.page === page) || withinNoHeading(page)
      || within;
    if (!answers) throw new Error(`stale reading ${key}: no scanned entry, defect, unclaimed summa row (papal or brief) or no-heading span at that page, and no withinEntry`);
    const entry: AssEntry = {
      series: 'ASS', volume, year, page, pope: row.pope, category: row.category, date: row.date,
      incipit: null, quoted: false, toponym: null, description: row.description, raw: row.evidence,
      opening: row.opening, anchor: 'reading',
      evidence: { heading: row.evidence, salutation: null, opening: row.opening, dateline: row.dateline ?? null, header: '', subscription: subscriptionOfEvidence(row.evidence) },
    };
    if (at >= 0) entries[at] = entry; else entries.push(entry);
  }
  return entries.sort((a, b) => a.page - b.page);
}

/** An ASS source's fixture as a parse result (index.ts): the entries with the readings applied, no pageless entry, the scan's defects, and stats that count the summa's rows as the lines. */
function loadAssSource(s: ActaSource): ActaParseResult {
  const scan = JSON.parse(readFileSync(s.file, 'utf8')) as AssScan;
  const entries = applyAssReadings(scan, s.volume, s.year);
  const harvested = (e: ActaEntry) => (categoryForHeading(e.category)?.harvested ?? 'no') !== 'no';
  const rows = scan.summa.rows.length;
  return {
    volume: s.volume, year: s.year, entries, pageless: [],
    unseenHeadings: [...new Set(entries.filter((e) => categoryForHeading(e.category) === null).map((e) => e.category))],
    unmappedPopes: [], popeHeadings: [...new Set(entries.map((e) => e.pope))], skippedParts: [], synodParts: [],
    defects: scan.defects.map((d) => ({ category: '', message: `p. ${d.page} ${d.reason}: ${d.lines.join(' / ')}` })),
    stats: {
      lines: rows, pageLines: rows, harvestedPageLines: scan.summa.claimed.length, harvestedEntries: entries.filter(harvested).length,
      dateLines: entries.filter((e) => !e.date.startsWith('????')).length, entries: entries.length, monthOnly: 0,
      withoutPage: 0, subItems: 0, translations: 0, consumed: scan.defects.length, recovered: entries.filter((e) => e.anchor === 'reading').length,
    },
  };
}

/**
 * Parse every fixture present; a missing one is skipped and named, not fatal. Pageless
 * entries then get their pages from the curated readings first, then the sidecar (spec
 * §10.3.3, §10.3.5): a page read by hand outranks one recovered by rule, and a key both
 * name is applied once, from the reading. An `ass` source's fixture is the entries JSON
 * the scanner writes, read with its curated readings (loadAssSource) and never fed to the
 * index parser.
 */
/** `withoutCuratedEntries`: leave out the curated entries (ACTA_CURATED_ENTRIES), for a measurement that stands as it was taken before them (tools/aas-ungated-report.ts, #72). */
export interface LoadOptions { withoutCuratedEntries?: boolean }

export function loadActaIndexes(sources: readonly ActaSource[] = ACTA_SOURCES, load: LoadOptions = {}): { parsed: Map<string, ActaParseResult>; missing: string[] } {
  const parsed = new Map<string, ActaParseResult>();
  const missing: string[] = [];
  for (const s of sources) {
    if (!existsSync(s.file)) { missing.push(s.key); continue; }
    if (s.kind === 'ass') { parsed.set(s.key, loadAssSource(s)); continue; }
    const r = parseActaIndex(readFileSync(s.file, 'utf8'), {
      year: s.year, volume: s.volume, ...(s.part ? { part: s.part } : {}), ...s.parse,
    });
    // The curated readings first, then the sidecar (spec §10.3.3, §10.3.5): a page read by
    // hand outranks one recovered by rule, and a key both name is applied once.
    // A page the index prints wrongly for an entry it dates and names (the OCR's `530` for
    // *Casti connubii* at 539, the index's own `946` for a constitution that opens at 947) is
    // replaced from the curated table first, so the matcher, the creator and the shared-page
    // check see the act's page.
    applyPageCorrections(r, Object.entries(ACTA_PAGE_CORRECTIONS).filter(([k]) => k.startsWith(`${s.key}|`))
      .map(([k, v]) => ({ key: k.slice(s.key.length + 1), printed: v.printed, page: v.page })), 'ACTA_PAGE_CORRECTIONS');
    const readings = Object.entries(ACTA_PAGE_READINGS).filter(([k]) => k.startsWith(`${s.key}|`))
      .map(([k, v]) => ({ key: k.slice(s.key.length + 1), page: v.page, source: 'reading' as const }));
    applyPageRows(r, readings, 'ACTA_PAGE_READINGS');
    const sidecar = sidecarPath(s);
    if (existsSync(sidecar)) {
      const sc = JSON.parse(readFileSync(sidecar, 'utf8')) as PagesSidecar;
      const read = new Set(readings.map((x) => x.key));
      applyPageRows(r, sc.rows.filter((row) => !read.has(row.key)).map((row) => ({ key: row.key, page: row.page, source: 'recovered' as const })), sidecar);
    }
    // Two entries the OCR ran together (the second's date column lost), divided by a curated row
    // once the pages stand, so the merged entry's key is the one its sidecar row names.
    applyIndexSplits(r, Object.entries(ACTA_INDEX_SPLITS).filter(([k]) => k.startsWith(`${s.key}|`))
      .map(([k, v]) => ({ key: k.slice(s.key.length + 1), at: v.at, ...(v.firstPage !== undefined ? { firstPage: v.firstPage } : {}), entry: v.entry })), 'ACTA_INDEX_SPLITS');
    // Index lines the parser reads no entry from, added whole from a curated row (ACTA_CURATED_ENTRIES).
    if (!load.withoutCuratedEntries) applyCuratedEntries(r, s, Object.entries(ACTA_CURATED_ENTRIES).filter(([, v]) => v.file === s.file));
    parsed.set(s.key, r);
  }
  return { parsed, missing };
}

/**
 * The curated entries of one source (ACTA_CURATED_ENTRIES): each becomes an entry of the parsed index,
 * marked `pageSource: 'curated'`, whose `raw` is the quoted fixture lines. A row whose key the parser
 * itself now reads an entry at (one that no ACTA_HOLDS row holds, or one read from the row's own lines),
 * or whose lines the fixture no longer carries, is a hard error. So is a
 * parsed entry read from the same lines that no ACTA_HOLDS row holds (`holds`; a test passes its own):
 * one line would otherwise become two records (the 1964 canonisation: the decree at 901 is held, the
 * homily curated at 903). So is an ACTA_HOLDS row at the curated key with no parsed entry there to
 * hold: the creator never applies a hold to a curated entry, so the row would be silently ignored.
 */
export function applyCuratedEntries(r: ActaParseResult, s: ActaSource, rows: readonly [string, CuratedEntry][],
  holds: Readonly<Record<string, ActaHold>> = ACTA_HOLDS): void {
  if (rows.length === 0) return;
  const lines = readFileSync(s.file, 'utf8').split('\n');
  for (const [key, row] of rows) {
    const quoted = lines.slice(row.lines[0] - 1, row.lines[1]).map((l) => l.replace(/\s+/g, ' ').trim()).filter((l) => l !== '');
    if (quoted.join(' / ') !== row.indexLine) throw new Error(`stale curated entry ${key}: ${s.file} ll. ${row.lines[0]}-${row.lines[1]} no longer read '${row.indexLine}'`);
    const entry: ActaEntry = {
      series: 'AAS', volume: s.volume, year: s.year, ...(s.part ? { part: s.part } : {}), page: row.page, pope: row.pope, category: row.category,
      date: row.date, incipit: null, quoted: false, toponym: null, description: row.description, raw: quoted.join('\n'), pageSource: 'curated',
    };
    if (curationKey(entry) !== key) throw new Error(`curated entry ${key}: the row names ${curationKey(entry)}`);
    const flat = (t: string) => t.replace(/\s+/g, ' ').trim();
    // A parsed entry at the key is the parser reading the act itself -- unless an ACTA_HOLDS row
    // holds it and it is read from other lines: the line of the 1920 consistory, whose acts open at
    // the page the allocution does (ACTA_HOLDS '1920:585'). A held key never holds the curated entry.
    if (r.entries.some((e) => curationKey(e) === key && (holds[key] === undefined || flat(e.raw) === flat(entry.raw)))) {
      throw new Error(`stale curated entry ${key}: the parser now reads an entry there`);
    }
    if (holds[key] !== undefined && !r.entries.some((e) => curationKey(e) === key)) {
      throw new Error(`curated entry ${key}: an ACTA_HOLDS row at the key holds no parsed entry, and a hold never applies to a curated one`);
    }
    for (const e of r.entries.filter((x) => x.pageSource !== 'curated' && flat(x.raw) === flat(entry.raw))) {
      if (holds[curationKey(e)] === undefined) {
        throw new Error(`curated entry ${key}: the parsed entry ${curationKey(e)} is read from the same lines and no ACTA_HOLDS row holds it`);
      }
    }
    r.entries.push(entry);
  }
}

export interface ActaJoin {
  parsed: Map<string, ActaParseResult>;
  missing: string[];
  entries: ActaEntry[];
  result: ActaMatchResult;
}

/**
 * Match every parsed entry against `docs` and write `acta` on the matched documents,
 * then the curated references (ACTA_CURATED_REFERENCES) on theirs. Matching runs over all
 * sources at once so a document claimed by two sources' entries is a conflict (match.ts)
 * rather than a silent overwrite.
 */
export function applyActa(docs: DocumentRecord[], opts: MatchOptions = {}, load: LoadOptions = {}): ActaJoin {
  const { parsed, missing } = loadActaIndexes(ACTA_SOURCES, load);
  const entries = [...parsed.values()].flatMap((p) => p.entries);
  const result = matchActa(entries, docs, opts);
  const byId = new Map(docs.map((d) => [d.id, d]));
  for (const m of result.matches) {
    const { series, volume, year, part, page } = m.entry;
    byId.get(m.documentId)!.acta = { series, volume, year, ...(part ? { part } : {}), page };
  }
  applyCuratedReferences(result, docs);
  return { parsed, missing, entries, result };
}

/**
 * The references no entry can give (ACTA_CURATED_REFERENCES): written after the matches,
 * and never over one -- unless the row names the match it displaces (`supersedes`,
 * controller ruling 15), which then moves from `matches` to `superseded`: not a claim, not
 * a record, listed by the reports beside the reprints. A row naming a document the join
 * matched without naming the match, a `supersedes` key that names no match of the
 * document, a `supersedes` on a row that cites a part or names a two-part volume (the key
 * carries no part), and an id no document carries are each an error. The report tools call this
 * after matchActa, as applyActa does, so their §5 and the data agree.
 */
export function applyCuratedReferences(result: ActaMatchResult, docs: DocumentRecord[], table: Readonly<Record<string, CuratedReference>> = ACTA_CURATED_REFERENCES): void {
  const byId = new Map(docs.map((d) => [d.id, d]));
  for (const [id, row] of Object.entries(table)) {
    const d = byId.get(id);
    if (d === undefined) throw new Error(`ACTA_CURATED_REFERENCES names ${id}, which no document carries`);
    if (row.supersedes !== undefined) {
      // `overrideKey` is series, volume and page -- no part -- so a key of a two-part
      // volume (AAS 9 (1917), AAS 75 (1983)) names one page of each part, and a row that
      // cites a part cannot say which match it displaces: refused until the key carries one.
      const volume = Number(row.supersedes.split(':')[1]);
      if (row.acta.part !== undefined || volume === 9 || volume === 75) {
        throw new Error(`ACTA_CURATED_REFERENCES ${id} supersedes ${row.supersedes} in a two-part volume, but overrideKey carries no part: the match it displaces cannot be named`);
      }
      const i = result.matches.findIndex((m) => m.documentId === id && overrideKey(m.entry) === row.supersedes);
      if (i < 0) throw new Error(`ACTA_CURATED_REFERENCES ${id} supersedes ${row.supersedes}, which the join did not match to it (stale row)`);
      const [m] = result.matches.splice(i, 1);
      result.superseded.push(m!);
    }
    if (result.matches.some((m) => m.documentId === id)) throw new Error(`ACTA_CURATED_REFERENCES names ${id}, which the join also matched`);
    d.acta = { ...row.acta };
  }
}
