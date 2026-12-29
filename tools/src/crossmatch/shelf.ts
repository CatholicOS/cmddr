/**
 * The vatican.va *homilies* shelves, read for the cross-match with the Acta-born homily
 * records (spec 2026-12-27-homilies-cross-match-design.md). Join-only: these shelves are
 * deliberately absent from POPES[].shelves, which feeds the harvest that mints records, and
 * no item read here ever becomes a record of its own.
 *
 * Their items are not the formal shelves' shape, so parseShelfIndex does not read them. A
 * heading may open with the date ('1° luglio 1980, Santa Messa…', more often with a colon),
 * close with it ('… (13 aprile 2017)', '…, 2 ottobre 1994'), carry it after the name of a
 * journey ('Viaggio Apostolico in Irlanda: 29 settembre 1979, …'), or print none.
 */
import { readFileSync } from 'node:fs';
import * as cheerio from 'cheerio';
import { daysInMonth } from '../dates.js';
import { resolveItemUrl, extractLanguages } from '../harvest/dom.js';
import { fixtureName } from '../harvest/fixtures.js';
import { resolveShelfPages } from '../harvest/shelfPages.js';
import { POPES } from '../mappings/index.js';

export interface ShelfHomily {
  pageSlug: string;
  issuerId: string;
  /** The year page the item is listed on; '' for a shelf read from its aggregate landing page. */
  year: string;
  /** The heading without its leading date; a date printed elsewhere stays in it. */
  title: string;
  /** The heading as the shelf prints it, its leading date included (whitespace collapsed): a joined record's `source.shelfTitle`. */
  heading: string;
  /** `headingDate ?? slugDate`. */
  date: string | null;
  headingDate: string | null;
  slugDate: string | null;
  url: string;
  languages: string[];
}

/** The date the homilies fixtures were fetched (`tools/fetch-fixtures.sh homilies`). */
export const HOMILIES_RETRIEVED = '2026-12-28';

/**
 * Every pope in POPES whose vatican.va page links /it/homilies.index.html, checked on the
 * live pages on HOMILIES_RETRIEVED: Benedict XV, Pius XI and Pius XII to Leo XIV. The pages
 * of Benedict XIV, Pius IX, Leo XIII and Pius X link none. Keep in step with HOMILY_POPES in
 * tools/fetch-fixtures.sh.
 */
const HOMILY_PAGES = [
  'benedict-xv', 'pius-xi', 'pius-xii', 'john-xxiii', 'paul-vi', 'john-paul-i',
  'john-paul-ii', 'benedict-xvi', 'francesco', 'leo-xiv',
];

export const HOMILY_SHELVES: readonly { pageSlug: string; issuerId: string }[] =
  HOMILY_PAGES.map((pageSlug) => {
    const pope = POPES.find((p) => p.pageSlug === pageSlug);
    if (!pope) throw new Error(`no POPES row for homilies shelf '${pageSlug}'`);
    return { pageSlug, issuerId: pope.issuerId };
  });

const MONTHS = [
  'gennaio', 'febbraio', 'marzo', 'aprile', 'maggio', 'giugno',
  'luglio', 'agosto', 'settembre', 'ottobre', 'novembre', 'dicembre',
];
/** `13 aprile 2017`, `1° luglio 1980`, and the slips `8 maggio1984`, `31 dicembre de 1981`. */
const DATE = `(\\d{1,2})\\s*[°º]?\\s+(${MONTHS.join('|')})\\s*(?:de\\s+)?(\\d{4})`;
const LEADING = new RegExp(`^${DATE}\\s*[,:;]?\\s*`, 'i');
/** The other places a heading prints its date, tried in this order when it opens with none. */
const ELSEWHERE = [
  // Closing the heading, in parentheses or not, possibly signed with the pope's name.
  new RegExp(`${DATE}\\s*\\)?\\s*(?:[,–-]\\s*(?:Papa\\s+)?(?:Benedetto XVI|Giovanni Paolo II)\\s*)?\\.?$`, 'i'),
  // After the name of a journey or visit.
  new RegExp(`:\\s*${DATE}\\s*,`, 'i'),
];

function isoDate(year: number, month: number, day: number): string | null {
  if (month < 1 || month > 12 || day < 1 || day > daysInMonth(month, year)) return null;
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${year}-${pad(month)}-${pad(day)}`;
}

function matchedDate(m: RegExpMatchArray | null): string | null {
  return m ? isoDate(Number(m[3]), MONTHS.indexOf(m[2]!.toLowerCase()) + 1, Number(m[1])) : null;
}

/**
 * The URL's date, `YYYYMMDD`: an `_{8 digits}` group (closing the file name on many of these
 * shelves: `hf_p-vi_hom_19630815.html`), or a bare date opening it. Some 1997-98 file names
 * are `DDMMYYYY`; read this way they name no real year, and give null.
 */
function urlDate(url: string): string | null {
  const m = url.match(/_(\d{8})(?=_|\.html$)/) ?? url.match(/\/(\d{8})[-_][^/]*\.html$/);
  if (!m) return null;
  const g = m[1]!;
  const year = Number(g.slice(0, 4));
  if (year < 1900) return null;
  return isoDate(year, Number(g.slice(4, 6)), Number(g.slice(6, 8)));
}

/**
 * A shelf item read as no ShelfHomily: a heading that links nowhere (`unlinked`), which has no page
 * to add to a record, or an item with no `h2` (`no-heading`; `text` is then the item's own text).
 * Never dropped silently: the cross-match report lists them.
 */
export interface SkippedShelfItem {
  pageSlug: string;
  year: string;
  reason: 'unlinked' | 'no-heading';
  text: string;
}

/** The items of one shelf page; an item it cannot read goes to `skipped`, when given, else is warned of. */
export function parseHomilyShelf(
  html: string, pageSlug: string, issuerId: string, year: string, skipped?: SkippedShelfItem[],
): ShelfHomily[] {
  const $ = cheerio.load(html);
  const items: ShelfHomily[] = [];
  const skip = (reason: SkippedShelfItem['reason'], text: string) => {
    if (skipped) skipped.push({ pageSlug, year, reason, text });
    else console.warn(`Skipping ${reason === 'unlinked' ? 'unlinked' : 'heading-less'} homily '${text}' (${pageSlug}/homilies)`);
  };

  $('div.item').each((_, el) => {
    const $item = $(el);
    const $h2 = $item.find('h2').first();
    if ($h2.length === 0) { skip('no-heading', $item.text().replace(/\s+/g, ' ').trim()); return; }
    const heading = $h2.text().replace(/\s+/g, ' ').trim();

    const url = resolveItemUrl($item, $h2);
    if (url === null) {
      // A heading that links nowhere has no page to add to a record.
      skip('unlinked', heading);
      return;
    }

    const leading = heading.match(LEADING);
    const headingDate = leading
      ? matchedDate(leading)
      : ELSEWHERE.map((re) => matchedDate(heading.match(re))).find((d) => d !== null) ?? null;
    const slugDate = urlDate(url);

    items.push({
      pageSlug,
      issuerId,
      year,
      title: leading ? heading.slice(leading[0].length) : heading,
      heading,
      date: headingDate ?? slugDate,
      headingDate,
      slugDate,
      url,
      languages: extractLanguages($, $item),
    });
  });

  return items;
}

const fixture = (name: string) => readFileSync(`tools/fixtures/${name}.html`, 'utf8');

/** Every homilies shelf as the fixtures list it: the items read, and the items skipped (SkippedShelfItem). */
export function loadHomilyShelfListing(): { items: ShelfHomily[]; skipped: SkippedShelfItem[] } {
  const skipped: SkippedShelfItem[] = [];
  const items = HOMILY_SHELVES.flatMap(({ pageSlug, issuerId }) => {
    const landing = fixture(fixtureName(pageSlug, 'homilies'));
    const pages = resolveShelfPages(landing, 'homilies');
    if (pages.kind === 'aggregate') return parseHomilyShelf(landing, pageSlug, issuerId, '', skipped);
    return pages.years.flatMap((year) => parseHomilyShelf(
      fixture(fixtureName(pageSlug, 'homilies', year)), pageSlug, issuerId, year, skipped));
  });
  return { items, skipped };
}

/** The items read; the skipped ones are the cross-match report's to list (loadHomilyShelfListing), so none is warned of here. */
export function loadHomilyShelves(): ShelfHomily[] {
  return loadHomilyShelfListing().items;
}
