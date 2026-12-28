import pontiffs from '../../../vendor/crpdr-pontiffs.json' with { type: 'json' };
import councils from '../../../vendor/coecdr-councils.json' with { type: 'json' };
import synods from '../../../data/synods.json' with { type: 'json' };
import { COUNCILS } from './councils.js';

export const KNOWN_PONTIFF_IDS = new Set<string>(pontiffs as string[]);
export const KNOWN_COUNCIL_IDS = new Set<string>(councils as string[]);
/** The synods of data/synods.json (`syn:`), the registry's own vocabulary: no vendored list carries them (the owner's ruling of 2026-12-28). */
export const KNOWN_SYNOD_IDS = synodIdsOf(synods);
/**
 * The ids of the structurally valid rows of data/synods.json: a malformed row (`null`, a row
 * without a string id) is left to the validator's schema check, which reports it, rather than
 * failing every module that imports this one at load (PR #88's review).
 */
export function synodIdsOf(rows: unknown): Set<string> {
  return new Set((Array.isArray(rows) ? rows : [])
    .filter((r): r is { id: string } => typeof r === 'object' && r !== null && typeof (r as { id?: unknown }).id === 'string')
    .map((r) => r.id));
}

export interface PopeSource {
  /** The vatican.va URL slug, e.g. 'benedictus-xiv'. Not the CRPDR id. */
  pageSlug: string;
  /** The CRPDR id, e.g. 'rp:benedictus-xiv'. */
  issuerId: string;
  /** 'flat' pages carry one reverse-chronological list; 'shelf' pages carry per-genre indexes. */
  era: 'flat' | 'shelf';
  /**
   * The shelves harvested for this pope. Curated per pope, never inferred from the page's
   * links: shelf membership varies (no `bulls` for Pius X), spelling varies (Benedict XV
   * hyphenates `apost-constitutions`), and several linked indexes -- `biography`,
   * `biografia`, `books`, `jubilee`, `elezione` -- are not document shelves at all.
   * Empty for the flat era, which has no shelves.
   *
   * The *Messaggi* shelves are listed as `messages/{sub-shelf}` (messages spec §5.1): the
   * landing page `messages.index.html` carries no items of its own, only links to
   * sub-shelves, and each series or Urbi et Orbi sub-shelf is an aggregate page. The
   * sub-shelf slug is what data/series.json's `shelves` lists resolve to a series. The
   * year-partitioned `pont-messages` / `pont_messages` shelf -- occasional messages with
   * no occasion -- is out of scope (spec §7) and never listed here.
   */
  shelves: readonly string[];
}

export const POPES: readonly PopeSource[] = [
  { pageSlug: 'benedictus-xiv', issuerId: 'rp:benedictus-xiv', era: 'flat', shelves: [] },
  { pageSlug: 'pius-ix', issuerId: 'rp:pius-ix', era: 'flat', shelves: [] },
  {
    pageSlug: 'leo-xiii', issuerId: 'rp:leo-xiii', era: 'shelf',
    shelves: [
      'apost_constitutions', 'apost_letters', 'briefs', 'bulls',
      'encyclicals', 'letters', 'motu_proprio', 'speeches',
    ],
  },
  {
    pageSlug: 'pius-x', issuerId: 'rp:pius-x', era: 'shelf',
    // No bulls or briefs shelf exists for Pius X. `speeches` is excluded here and for
    // every later pope (spec §2.7): from Pius XI on it holds occasional acts with
    // descriptive titles rather than incipits. Leo XIII keeps its speeches, which are
    // genuine Latin allocutions.
    shelves: [
      'apost_constitutions', 'apost_exhortations', 'apost_letters',
      'encyclicals', 'letters', 'motu_proprio',
    ],
  },
  {
    pageSlug: 'pius-xi', issuerId: 'rp:pius-xi', era: 'shelf',
    shelves: [
      'apost_constitutions', 'apost_letters', 'briefs', 'bulls',
      'encyclicals', 'letters', 'motu_proprio',
    ],
  },
  {
    pageSlug: 'pius-xii', issuerId: 'rp:pius-xii', era: 'shelf',
    // `speeches` is year-partitioned here and is out of scope in any case (spec §2.7).
    // `letters` is kept despite a 98.9% (94/95) provisional rate -- adjudicated (Task 8,
    // coordinator review) as a genre fact about this shelf (overwhelmingly personal
    // correspondence addressed to named individuals, with no printed incipit ever), not a
    // parser or rule-table gap: `extractIncipit` itself measures clean (nine real bugs
    // fixed, zero regression on the 581-heading Leo XIII/Pius X baseline). Every
    // incipit-less item still lands as a genuine `idStatus: provisional` record -- exactly
    // the mechanism spec §4.2 designed for documents with no conventional name. See
    // task-8-report.md and the per-shelf diagnostic test in harvest-data.test.ts.
    // The only *Messaggi* sub-shelf on this page is Urbi et Orbi (eight Easter messages,
    // 1952-1958; no Christmas ones are indexed).
    shelves: [
      'apost_constitutions', 'apost_exhortations', 'apost_letters', 'briefs', 'bulls',
      'encyclicals', 'letters', 'motu_proprio', 'messages/urbi',
    ],
  },
  {
    pageSlug: 'benedict-xv', issuerId: 'rp:benedictus-xv', era: 'shelf',
    // Note the hyphen: Benedict XV is the only pope who spells this shelf
    // 'apost-constitutions' rather than 'apost_constitutions' (spec §2.5).
    // `letters` is year-partitioned here and so is out of scope (spec §2.7).
    shelves: [
      'apost-constitutions', 'apost_exhortations', 'apost_letters', 'briefs',
      'bulls', 'encyclicals', 'motu_proprio',
    ],
  },
  {
    pageSlug: 'john-xxiii', issuerId: 'rp:ioannes-xxiii', era: 'shelf',
    // apost_constitutions and apost_letters are year-partitioned (1958-1963) and are
    // read through resolveShelfPages; the shelf list does not distinguish them. The
    // *Messaggi* page links `urbi_et_orbi` (spelled so here and for Paul VI; `urbi` from
    // John Paul II on) and the year-partitioned, out-of-scope `pont_messages`.
    shelves: [
      'apost_constitutions', 'apost_exhortations', 'apost_letters',
      'encyclicals', 'motu_proprio', 'messages/urbi_et_orbi',
    ],
  },
  {
    pageSlug: 'paul-vi', issuerId: 'rp:paulus-vi', era: 'shelf',
    // `letters` and `speeches` are year-partitioned and out of scope (spec §2.7). The
    // remaining five aggregate pages carry every item directly, unlike John XXIII's
    // year-partitioned apost_constitutions/apost_letters. apost_constitutions (354) is
    // dominated by circumscription erections filed under a bare Latin toponym -- see the
    // erection-candidate test in harvest-data.test.ts; confirming them into
    // CIRCUMSCRIPTION_ERECTIONS is Task 20's work, not this one's. The *Messaggi* page
    // opens the Peace (1968), Communications (1967) and Vocations (1964) series; its
    // `pont-messages` link leads to a page with no year links and is out of scope.
    shelves: [
      'apost_constitutions', 'apost_exhortations', 'apost_letters',
      'encyclicals', 'motu_proprio',
      'messages/peace', 'messages/communications', 'messages/lent', 'messages/migration',
      'messages/missions', 'messages/sick', 'messages/vocations', 'messages/urbi_et_orbi',
    ],
  },
  {
    pageSlug: 'john-paul-i', issuerId: 'rp:ioannes-paulus-i', era: 'shelf',
    // The shortest pontificate (26 August - 28 September 1978, 33 days). Unlike Benedict
    // XV and Paul VI, this pope's `letters` shelf is an aggregate page carrying its own
    // four items directly (not year-partitioned), so it is in scope here (spec §2.7).
    // `speeches` is out of scope for every pope from Pius XI on (see the Pius X entry above).
    // The *Messaggi* landing page has no sub-shelves: its three items sit directly on it
    // (two occasional messages -- to the faithful of Ecuador, to Cardinal Oddi -- and the
    // 'Radiomessaggio Urbi et Orbi (27 agosto 1978)' of the day after the election). None
    // belongs to a series, and the landing page is the shape `pont-messages` takes
    // elsewhere, so the page is left to the pont-messages PR (messages spec §5.1, §7)
    // rather than given a one-pope special case here.
    shelves: ['apost_letters', 'letters'],
  },
  {
    pageSlug: 'john-paul-ii', issuerId: 'rp:ioannes-paulus-ii', era: 'shelf',
    // The largest pontificate in scope (elected 16 October 1978). apost_letters is
    // year-partitioned across 1978-2005 and is read through resolveShelfPages; the shelf
    // list does not distinguish it from the five aggregate shelves. `books` and `jubilee`
    // are linked from the landing page but are not document shelves (spec §2.5). `letters`
    // and `speeches` are out of scope (spec §2.7). apost_constitutions (613) is dominated
    // by circumscription erections filed under a bare Latin toponym -- see the
    // erection-candidate test in harvest-data.test.ts; confirming them into
    // CIRCUMSCRIPTION_ERECTIONS is Task 20's work, not this one's. Twelve *Messaggi*
    // sub-shelves: the seven Paul VI opened plus youth, food, consecrated_life, tourism
    // and literacy; `pont_messages` (spelled with an underscore here) is out of scope.
    shelves: [
      'apost_constitutions', 'apost_exhortations', 'apost_letters',
      'bulls', 'encyclicals', 'motu_proprio',
      'messages/peace', 'messages/communications', 'messages/lent', 'messages/migration',
      'messages/missions', 'messages/sick', 'messages/vocations', 'messages/youth',
      'messages/food', 'messages/consecrated_life', 'messages/tourism', 'messages/literacy',
      'messages/urbi',
    ],
  },
  {
    pageSlug: 'benedict-xvi', issuerId: 'rp:benedictus-xvi', era: 'shelf',
    // Elected 19 April 2005. `elezione` is linked from the landing page but is not a
    // document shelf (spec §2.5). `letters` and `speeches` are year-partitioned and out of
    // scope (spec §2.7). apost_constitutions (126) is dominated by circumscription
    // erections filed under a bare Latin toponym -- see the erection-candidate test in
    // harvest-data.test.ts; confirming them into CIRCUMSCRIPTION_ERECTIONS is Task 20's
    // work, not this one's. Nine *Messaggi* series sub-shelves plus `urbi`; no
    // consecrated_life, tourism or literacy shelf exists for this pope.
    shelves: [
      'apost_constitutions', 'apost_exhortations', 'apost_letters',
      'encyclicals', 'motu_proprio',
      'messages/peace', 'messages/communications', 'messages/lent', 'messages/migration',
      'messages/missions', 'messages/sick', 'messages/vocations', 'messages/youth',
      'messages/food', 'messages/urbi',
    ],
  },
  {
    // The vatican.va slug is Italian ('francesco'); the CRPDR id is 'rp:franciscus-i'. Elected
    // 13 March 2013. The first pontificate whose circumscription erections are tagged
    // textually rather than flagged for curation -- the heading itself states the act
    // ('Il Santo Padre ha eretto...', 'Il Santo Padre ha istituito...'), so `francesco` sits
    // in keywords.ts's TEXTUALLY_TAGGED set rather than being scanned for toponym shape.
    // `letters` and `speeches` are year-partitioned and out of scope (spec §2.7).
    // apost_letters and motu_proprio overlap heavily: many acts are a "Lettera Apostolica
    // in forma di «Motu Proprio»" and are filed on both shelves, so pass 1's same-incipit/
    // same-date merge does real work here. Fourteen *Messaggi* series sub-shelves plus
    // `urbi`; four of them (poveri, nonni, bambini, cura-creato) are this pontificate's own.
    pageSlug: 'francesco', issuerId: 'rp:franciscus-i', era: 'shelf',
    shelves: [
      'apost_constitutions', 'apost_exhortations', 'apost_letters',
      'bulls', 'encyclicals', 'motu_proprio',
      'messages/peace', 'messages/communications', 'messages/lent', 'messages/migration',
      'messages/missions', 'messages/sick', 'messages/vocations', 'messages/youth',
      'messages/food', 'messages/consecrated_life', 'messages/poveri', 'messages/nonni',
      'messages/bambini', 'messages/cura-creato', 'messages/urbi',
    ],
  },
  {
    // Elected 8 May 2025; the reigning pontiff, and the last pontificate in this
    // expansion. Like Francis, Leo XIV's apost_constitutions headings may state a
    // circumscription erection outright ('ha eretto...' / 'ha istituito...'), so
    // 'leo-xiv' also sits in keywords.ts's TEXTUALLY_TAGGED set rather than being
    // scanned for toponym shape. `letters` and `speeches` are year-partitioned and out
    // of scope (spec §2.7). The *Messaggi* page renames four sub-shelves against every
    // predecessor's spelling -- `mission` (not `missions`), `poor` (`poveri`),
    // `grandparents` (`nonni`), `creation` (`cura-creato`) -- one more instance of the
    // chancery shelves not being a stable taxonomy; data/series.json's `shelves` lists
    // both spellings so each resolves to the same series as Francis's.
    pageSlug: 'leo-xiv', issuerId: 'rp:leo-xiv', era: 'shelf',
    shelves: [
      'apost_constitutions', 'apost_exhortations', 'apost_letters',
      'encyclicals', 'motu_proprio',
      'messages/peace', 'messages/communications', 'messages/lent', 'messages/migration',
      'messages/mission', 'messages/sick', 'messages/vocations', 'messages/youth',
      'messages/poor', 'messages/grandparents', 'messages/creation', 'messages/urbi',
    ],
  },
] as const;

/** The shelves harvested for a pope page; empty for an unknown slug or a flat-era page. */
export function shelvesFor(pageSlug: string): readonly string[] {
  return POPES.find((p) => p.pageSlug === pageSlug)?.shelves ?? [];
}

/**
 * vatican.va URL slugs do not match CRPDR/COECDR ids; this is the bridge. Derived from
 * POPES and COUNCILS rather than maintained beside them, so the three can never
 * disagree. A council's slug is its archive path segment ('ii_vatican_council'), not a
 * `/content/` slug.
 */
export const VATICAN_SLUG_TO_ISSUER: Record<string, string> = Object.fromEntries([
  ...POPES.map((p) => [p.pageSlug, p.issuerId]),
  ...COUNCILS.map((c) => [c.pageSlug, c.issuerId]),
]);
