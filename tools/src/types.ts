/** `synod`: an assembly of the Synod of Bishops or a particular synod, its id `syn:` (data/synods.json); the owner's ruling of 2026-12-28. */
export type IssuerType = 'ecumenical-council' | 'pope' | 'bishop' | 'synod';
export type IdStatus = 'minted' | 'provisional';

/** One entry as scraped from an index page, before mapping. */
export interface HarvestItem {
  /** The full printed heading, minus its trailing (date). Always present. */
  title: string;
  /** The document's opening words, when the heading contains them (see extractIncipit). */
  incipit: string | null;
  date: string;                 // ISO YYYY-MM-DD
  sourceGenreLabel: string;
  url: string | null;
  languages: string[];
  shelf: string | null;
  alsoShelvedAs?: string[];     // other shelves the same document is filed under
  aliases?: string[];           // incipits of merged-away duplicate records
  pageSlug: string;             // the vatican.va pope slug the page belonged to
}

/**
 * A party who signs a `common-declaration` beside the Pope (the owner's ruling of 2026-12-28): never an
 * issuer, so no namespace or registry id; a Wikidata QID where one resolves.
 */
export interface CoSignatory {
  /** The name as the source prints it: the signature under the text where the volume prints one, else the name its heading or text gives. */
  name: string;
  /** The English label. */
  label: string;
  /** The office the co-signatory signs in, in English. */
  office: string;
  /** The Church, ecclesial communion or body the co-signatory signs for. */
  body: string;
  /** The Wikidata item of the person, where it resolves. */
  wikidata?: string;
}

export interface DocumentRecord {
  id: string;
  title: string;
  incipit?: string;
  incipitLang?: string;
  idStatus: IdStatus;
  genre: string | null;
  sourceGenreLabel?: string;
  issuerId: string;
  issuerType: IssuerType;
  promulgatedBy?: string;
  /**
   * The other signatories of a `common-declaration` (invariant 28): the Pope is the issuer, as the
   * Catholic signatory; each co-signatory is named here, and adds no magisterial weight.
   */
  coSignatories?: CoSignatory[];
  date: string;
  scope?: 'universal' | 'local';
  characteristics?: string[];
  keywords?: string[];
  /** Absent means teaching. Never authority-bearing; see document.schema.json. */
  actKind?: 'teaching' | 'governance' | 'liturgical';
  /**
   * The medium the act was delivered by, where the heading names one (a Radiomessaggio, a
   * Videomessaggio). Absent means the ordinary text. Never authority-bearing; see
   * document.schema.json.
   */
  medium?: 'radio' | 'video';
  /**
   * Membership in an annual series; `id` resolves against data/series.json (invariant 23).
   * `year` is the occasion year the title prints, not the year of `date`; together with
   * `id` it is the document's id (`mag:{issuer}/{id}-{year}`, invariants 10 and 12).
   * `ordinal` is recorded only where the source prints one (invariant 24).
   */
  series?: { id: string; year: number; ordinal?: number };
  /**
   * Where the act stands in the *Acta Apostolicae Sedis* (or, before 1909, the *Acta
   * Sanctae Sedis*): the conventional short citation `AAS 115 (2023) 1041` is
   * `{ series: 'AAS', volume: 115, year: 2023, page: 1041 }`, `page` the first page as
   * the index cites it. Purely bibliographic, never authority-bearing; invariant 25 keeps
   * `(series, volume, part, page)` unique. Written by the harvest from the AAS index fixtures
   * (tools/src/acta/). `part` is the part of a double volume (1917, 1983), whose
   * pagination restarts per part: `AAS 9-I (1917) 417`.
   */
  acta?: { series: 'AAS' | 'ASS'; volume: number; year: number; page: number; part?: 'I' | 'II' };
  /**
   * Where the act was given (places and journeys spec §5.2): a gazetteer place (`id` resolves in
   * data/gazetteer.json, invariant 26), on homilies and addresses only. Purely additive and never
   * authority-bearing, like `acta`.
   */
  place?: DocumentPlace;
  descriptiveTitle?: 'dogmatic' | 'pastoral';
  sigla?: string;
  aliases?: string[];
  /**
   * Where the record was read from: a vatican.va shelf (`shelf`, `url`, the page's
   * `languages`), or -- for a document created from the *Acta Apostolicae Sedis* index
   * because the shelves lack the act (AAS-only documents spec §4) -- `shelf: "aas/{year}"`
   * with `url: null` in the fascicle era and no `languages`, the `acta` reference then
   * being the source as well as the citation.
   */
  source?: {
    url: string | null; shelf: string | null; alsoShelvedAs?: string[];
    /** The shelf's own incipit, where the record took a pinned *Acta*-born id and incipit of another slug (pins.ts `applyPins`). */
    shelfIncipit?: string;
    languages?: string[]; retrieved: string;
    /**
     * A joined record's page on vatican.va's homilies shelf (homilies cross-match spec §5.5): the page, its languages,
     * its heading as the shelf prints it (its leading date included) and the shelf fixtures' date. Written by
     * applyHomilyJoins (tools/src/crossmatch/apply.ts) on a join not made by the record's own url; the four stand
     * together, and only with `homilies` in `alsoShelvedAs` (invariant 29).
     */
    shelfUrl?: string;
    shelfLanguages?: string[];
    shelfTitle?: string;
    shelfRetrieved?: string;
  };
}

/**
 * The genres a `place` may stand on (places and journeys spec §2; invariant 26). The Angelus
 * (2026-12-27) is an address given where the Pope prays it, and its acts were addresses until the
 * genre was made: they keep the places the index gives them.
 */
export const PLACE_GENRES: ReadonlySet<string> = new Set(['homily', 'discourse-address', 'angelus']);

/**
 * The genres whose place is read from the act's own text in the Acta, not from the index (invariant 26): a
 * common declaration's dating line (*Cairo, 28th April 2017*), curated on its ACTA_COMMON_DECLARATIONS row --
 * the owner's ruling of 2026-12-28 ("place on common declarations: Yes"). The index's reader never places them:
 * their lines name the signatories (*Cantuariensis* for a declaration signed in Rome), not where they signed.
 */
export const TEXT_PLACE_GENRES: ReadonlySet<string> = new Set(['common-declaration']);

/**
 * The genres a place from vatican.va may stand on (invariant 26; homilies cross-match spec §5.5, §8.2): a homily the
 * homilies shelf's title places, and a common declaration whose page names its one place of signing. Only where the
 * record has no place: an *Acta* place is never replaced.
 */
export const VATICAN_PLACE_GENRES: ReadonlySet<string> = new Set(['homily', 'common-declaration']);

/** The place of an act (places and journeys spec §5.2, §7a). */
export interface DocumentPlace {
  /** A data/gazetteer.json place id. */
  id: string;
  /** The place as the source prints it (`Puebla`, `Mexicopoli`). */
  printed: string;
  /**
   * `aas-index`, the index line (PLACE_GENRES); `acta-text`, the act's own text in the Acta, its dating line (TEXT_PLACE_GENRES);
   * `vatican.va`, a vatican.va page's title, added where the record has none (VATICAN_PLACE_GENRES; homilies cross-match spec §5.5).
   * On a common declaration, `vatican.va` is the one place of signing its vatican.va page names, curated on its
   * ACTA_COMMON_DECLARATIONS row (`shelfPlace`) where the Acta print none (spec §8.2).
   */
  source: 'aas-index' | 'acta-text' | 'vatican.va';
  /** The building or site below the place the line names, as printed (`in aëroportu`). */
  venue?: string;
  /** The line reads the place after *apud*: the act was given near it (the owner's ruling). */
  near?: true;
  /** The place is carried from a group's lead line (spec §7a). */
  carried?: true;
}
