import { slugify } from '../slug.js';
import { MINTED_ID_RE, PROVISIONAL_ID_RE, parseId, issuerLocalPart } from '../ids.js';
import { KNOWN_PONTIFF_IDS, KNOWN_COUNCIL_IDS, KNOWN_SYNOD_IDS } from '../mappings/index.js';
import { ACTA_SHARED_PAGES } from '../acta/curation.js';
import { PLACE_GENRES, TEXT_PLACE_GENRES, VATICAN_PLACE_GENRES, type DocumentRecord } from '../types.js';

export interface Violation { rule: number; id: string; message: string }

/** The genre invariant 28 couples to `coSignatories`. */
export const COMMON_DECLARATION = 'common-declaration';

/**
 * The genre rows this module needs from `data/genres.json`: id plus its allowed issuerTypes,
 * allowed characteristics and the broader genre it is a kind of, if any.
 */
/**
 * The characteristics rule 22 holds to their genres' rows even on a record whose genre is null: the record must
 * bear one of the genres whose `allowedCharacteristics` list the characteristic. The others (`motu-proprio`,
 * `in-forma-brevis`, `apostolic-constitution`, `dogmatic-definition`) are not read on a null genre.
 */
export const GENRE_BOUND_CHARACTERISTICS: readonly string[] = ['with-angelus'];

export interface GenreLike { id: string; issuerTypes?: string[]; allowedCharacteristics?: string[]; broader?: string }

/**
 * Invariant 27: a genre's `broader` names another genre of `data/genres.json`, the chain of
 * broader genres never returns to where it began, and every issuer type the narrower genre
 * allows the broader allows too -- a kind of prayer an issuer may give is a prayer that issuer
 * may give. `broader` is taxonomy only: no document invariant reads it, and it carries no
 * register, ceiling or scope down to the narrower genre, whose own row states them.
 */
export function checkGenres(genres: readonly GenreLike[]): Violation[] {
  const byId = new Map(genres.map((g) => [g.id, g]));
  const out: Violation[] = [];
  for (const g of genres) {
    if (g.broader === undefined) continue;
    const broader = byId.get(g.broader);
    if (broader === undefined) {
      out.push({ rule: 27, id: g.id, message: `broader '${g.broader}' is not a genre of data/genres.json` });
      continue;
    }
    const path = [g.id];
    for (let at: GenreLike | undefined = broader; at !== undefined; at = at.broader === undefined ? undefined : byId.get(at.broader)) {
      path.push(at.id);
      if (at.id === g.id) {
        out.push({ rule: 27, id: g.id, message: `broader genres form a cycle: ${path.join(' → ')}` });
        break;
      }
      if (path.indexOf(at.id) < path.length - 1) break;   // a cycle not through g, reported at its own members
    }
    for (const t of g.issuerTypes ?? []) {
      if (!(broader.issuerTypes ?? []).includes(t)) {
        out.push({ rule: 27, id: g.id, message: `issuerType '${t}' not among ${broader.id}'s issuerTypes (${(broader.issuerTypes ?? []).join(', ')})` });
      }
    }
  }
  return out;
}

/** The synod rows this module needs from `data/synods.json`. */
export interface SynodLike { id: string; convokedBy: string }

/**
 * Invariant 13 on data/synods.json (the owner's ruling of 2026-12-28): a synod's `convokedBy`
 * resolves against the vendored CRPDR list, as a document's `promulgatedBy` does, and no two rows
 * share an id. The schema checks the rest of the row's form.
 */
export function checkSynods(synods: readonly SynodLike[]): Violation[] {
  const out: Violation[] = [];
  const seen = new Set<string>();
  for (const r of synods) {
    // A row without a string id is the schema's to report (run.ts), not a reason to stop here (PR #88's review).
    if (typeof r !== 'object' || r === null || typeof (r as { id?: unknown }).id !== 'string') continue;
    if (seen.has(r.id)) out.push({ rule: 13, id: r.id, message: 'synod id is not unique in data/synods.json' });
    seen.add(r.id);
    if (!KNOWN_PONTIFF_IDS.has(r.convokedBy)) out.push({ rule: 13, id: r.id, message: `convokedBy not in CRPDR: ${r.convokedBy}` });
  }
  return out;
}

/** The keyword rows this module needs from `data/keywords.json`. */
export interface KeywordLike { id: string }

/**
 * The series rows this module needs from `data/series.json`: id, plus `firstYear` where
 * the vocabulary has verified one and any `renumberings` (resets of the printed numbering
 * by the Holy See, each shifting every ordinal from `fromYear` on by `offset`), for
 * invariant 24.
 */
export interface SeriesLike {
  id: string;
  firstYear?: number;
  renumberings?: { fromYear: number; offset: number }[];
}

/**
 * The ordinal invariant 24 expects for `year` in a series with a verified `firstYear`:
 * year - firstYear + 1, plus the offset of every renumbering whose fromYear <= year. The
 * vocabulary records a reset; the registry never re-computes numbers from it.
 */
export function expectedOrdinal(row: SeriesLike, year: number): number {
  return year - row.firstYear! + 1
    + (row.renumberings ?? []).filter((r) => r.fromYear <= year).reduce((sum, r) => sum + r.offset, 0);
}

/**
 * The place ids invariant 26 accepts: the entries of data/gazetteer.json whose status is not
 * `unresolved`. An unresolved entry is a form a person found no place for, and resolveForm gives
 * it none (places/gazetteer.ts), so no record may name it.
 */
export function acceptedPlaceIds(gazetteer: Readonly<Record<string, { status: string }>>): Set<string> {
  return new Set(Object.entries(gazetteer).filter(([, e]) => e.status !== 'unresolved').map(([id]) => id));
}

/** The homilies-shelf page of a joined record (rule 29): all four or none. */
const SHELF_PAGE_FIELDS = ['shelfUrl', 'shelfLanguages', 'shelfTitle', 'shelfRetrieved'] as const;

/**
 * Invariants 8-13, 15-26, 28 and 29 of the design specs. (14 lives in the assessment checker.) `places`,
 * the accepted ids of data/gazetteer.json (acceptedPlaceIds), is what invariant 26 resolves
 * `place.id` against; without it only the genre half of 26 is checked.
 */
export function checkDocuments(
  docs: DocumentRecord[], genres: GenreLike[], keywords: KeywordLike[] = [],
  series: SeriesLike[] = [], places?: ReadonlySet<string>,
): Violation[] {
  const genreIds = new Set(genres.map((g) => g.id));
  const keywordIds = new Set(keywords.map((k) => k.id));
  const seriesIds = new Set(series.map((s) => s.id));
  const rowsWithFirstYear = new Map(series.filter((s) => s.firstYear !== undefined)
    .map((s) => [s.id, s]));
  const issuerTypesByGenre = new Map(genres.map((g) => [g.id, g.issuerTypes]));
  const characteristicsByGenre = new Map(genres.map((g) => [g.id, g.allowedCharacteristics]));
  // The characteristics bound to their genres even where the genre is null (rule 22): the genres that may
  // bear each are read from the rows, not written here.
  const genresAllowing = new Map(GENRE_BOUND_CHARACTERISTICS.map((c) =>
    [c, genres.filter((g) => g.allowedCharacteristics?.includes(c)).map((g) => g.id)]));
  const out: Violation[] = [];
  const seen = new Map<string, number>();
  const byCollision = new Map<string, DocumentRecord[]>();
  const byProvisionalGroup = new Map<string, DocumentRecord[]>();
  const bySeriesOccasion = new Map<string, DocumentRecord[]>();
  const byActaPage = new Map<string, DocumentRecord[]>();

  for (const d of docs) {
    const re = d.idStatus === 'provisional' ? PROVISIONAL_ID_RE : MINTED_ID_RE;
    if (!re.test(d.id)) {
      out.push({ rule: 8, id: d.id, message: `id does not match the ${d.idStatus} form` });
      continue;
    }
    seen.set(d.id, (seen.get(d.id) ?? 0) + 1);

    const parts = parseId(d.id);
    if (!parts) { out.push({ rule: 8, id: d.id, message: 'id is unparseable' }); continue; }

    // A failed issuerLocalPart is reported as rule 13, but must not suppress the
    // independent checks (10, 12, 15) below — only rule 9 and the collision
    // grouping actually depend on `local`.
    let local: string | null = null;
    try { local = issuerLocalPart(d.issuerId); }
    catch (e) { out.push({ rule: 13, id: d.id, message: String(e) }); }

    if (local !== null && parts.issuer !== local) {
      out.push({ rule: 9, id: d.id, message: `namespace '${parts.issuer}' != issuerId '${d.issuerId}'` });
    }
    // Rule 10's series branch (messages spec §3.3): a series-form id carries the occasion
    // year the title prints, which routinely differs from the year of `date` (the 2025
    // Peace message is signed 8 December 2024). Otherwise the year of `date`, as before.
    if (d.series) {
      if (parts.year !== String(d.series.year)) {
        out.push({
          rule: 10, id: d.id,
          message: `id year ${parts.year} != series.year ${d.series.year}`,
        });
      }
    } else if (parts.year !== d.date.slice(0, 4)) {
      out.push({ rule: 10, id: d.id, message: `id year ${parts.year} != date ${d.date}` });
    }
    // Rule 18 runs before rule 12 (review finding, 2026-09-08): rule 12 falls back to
    // d.title when d.incipit is absent, and slugify() throws on a non-string argument
    // rather than returning a mismatch. A record with neither a usable incipit nor a
    // string title must be reported by rule 18 and skip rule 12's slug check, rather than
    // crashing the validator on malformed input.
    const hasTitle = typeof d.title === 'string' && d.title.trim() !== '';
    if (!hasTitle) {
      out.push({ rule: 18, id: d.id, message: 'title is missing or empty' });
    }

    // Rule 12's series branch: the slug segment of a series-form id is the series id
    // itself, whatever incipit the source may print (messages spec §3.2.3). Otherwise
    // slugify(incipit), as before.
    if (d.series) {
      if (parts.slug !== d.series.id) {
        out.push({ rule: 12, id: d.id, message: `slug '${parts.slug}' != series.id '${d.series.id}'` });
      }
    } else if (
      d.idStatus === 'minted'
      && (typeof d.incipit === 'string' || hasTitle)
      && parts.slug !== slugify(d.incipit ?? d.title)
    ) {
      out.push({ rule: 12, id: d.id, message: `slug '${parts.slug}' != slugify('${d.incipit}')` });
    }

    if (d.idStatus === 'provisional') {
      // The parallel of rule 12 for a provisional id: its genre segment must be derivable
      // from the record, so the id can be recomputed rather than trusted.
      const expected = slugify(d.genre ?? d.sourceGenreLabel ?? '');
      if (expected === '' || parts.slug !== expected) {
        out.push({
          rule: 19, id: d.id,
          message: `provisional genre segment '${parts.slug}' != '${expected}'`,
        });
      }
    }

    for (const k of d.keywords ?? []) {
      if (!keywordIds.has(k)) {
        out.push({ rule: 21, id: d.id, message: `unknown keyword: ${k}` });
      }
    }

    // Rule 23 mirrors rule 21: vocabulary membership. `series` has no bearing on register,
    // ceiling or assent; what the other rules read off it (10, 12, 24 and the uniqueness
    // fold below) concerns only the id and the ordinal.
    if (d.series && !seriesIds.has(d.series.id)) {
      out.push({ rule: 23, id: d.id, message: `unknown series: ${d.series.id}` });
    }

    // Rule 24: where the vocabulary row has a verified first year and the title printed an
    // ordinal, the two must agree -- ordinal = year - firstYear + 1, plus the offset of every
    // renumbering the row records from a year <= this one (expectedOrdinal). This catches a
    // misread numeral or a miscounted day before it enters a permanent id's neighbourhood.
    // It never fires when any of the three is absent: an ordinal is never computed from
    // firstYear.
    if (d.series && d.series.ordinal !== undefined) {
      const row = rowsWithFirstYear.get(d.series.id);
      if (row !== undefined) {
        const expected = expectedOrdinal(row, d.series.year);
        if (d.series.ordinal !== expected) {
          const resets = (row.renumberings ?? []).filter((r) => r.fromYear <= d.series!.year);
          out.push({
            rule: 24, id: d.id,
            message: `series.ordinal ${d.series.ordinal} != ${d.series.year} - ${row.firstYear} + 1`
              + resets.map((r) => ` ${r.offset < 0 ? '-' : '+'} ${Math.abs(r.offset)} (reset from ${r.fromYear})`).join('')
              + ` = ${expected} for ${d.series.id}`,
          });
        }
      }
    }

    if (local !== null) {
      // `local` is non-null here, so d.issuerId is already known to carry a registered
      // prefix (oec:, syn: or rp:) - this checks it resolves to a *known* issuer of that kind,
      // not merely that it is prefixed (an unprefixed issuerId was already reported above).
      // A synod resolves against the registry's own vocabulary, data/synods.json (no vendored list carries one).
      const known = d.issuerId.startsWith('oec:') ? KNOWN_COUNCIL_IDS : d.issuerId.startsWith('syn:') ? KNOWN_SYNOD_IDS : KNOWN_PONTIFF_IDS;
      if (!known.has(d.issuerId)) {
        out.push({ rule: 13, id: d.id, message: d.issuerId.startsWith('syn:') ? `issuerId not in data/synods.json: ${d.issuerId}` : `issuerId not in the vendored registry: ${d.issuerId}` });
      }
    }
    if (d.promulgatedBy && !KNOWN_PONTIFF_IDS.has(d.promulgatedBy)) {
      out.push({ rule: 13, id: d.id, message: `promulgatedBy not in CRPDR: ${d.promulgatedBy}` });
    }

    if (d.genre === null) {
      if (!d.sourceGenreLabel) {
        out.push({ rule: 15, id: d.id, message: 'null genre requires sourceGenreLabel' });
      }
    } else if (!genreIds.has(d.genre)) {
      out.push({ rule: 15, id: d.id, message: `unknown genre: ${d.genre}` });
    }

    const isCouncilIssuer = d.issuerId.startsWith('oec:');
    if (isCouncilIssuer !== (d.issuerType === 'ecumenical-council')) {
      out.push({
        rule: 16, id: d.id,
        message: `issuerId '${d.issuerId}' and issuerType '${d.issuerType}' disagree on ecumenical-council`,
      });
    }
    // The synod's half of rule 16 (the owner's ruling of 2026-12-28): `syn:` iff issuerType synod.
    const isSynodIssuer = d.issuerId.startsWith('syn:');
    if (isSynodIssuer !== (d.issuerType === 'synod')) {
      out.push({
        rule: 16, id: d.id,
        message: `issuerId '${d.issuerId}' and issuerType '${d.issuerType}' disagree on synod`,
      });
    }

    if (d.genre !== null) {
      const allowed = issuerTypesByGenre.get(d.genre);
      if (allowed && !allowed.includes(d.issuerType)) {
        out.push({
          rule: 17, id: d.id,
          message: `issuerType '${d.issuerType}' not among ${d.genre}'s issuerTypes (${allowed.join(', ')})`,
        });
      }
    }

    // The characteristic parallel of rule 17: a genre row lists what its documents may bear,
    // and a row with no allowedCharacteristics at all allows none. Only checked when the
    // genre resolves -- an unknown genre is already reported by rule 15, and a null genre
    // has no row to consult.
    // A `characteristics` that is not an array is malformed: the schema validator reports it, and rule 22 reads
    // none rather than throw on it (review, PR #87 round 3).
    const characteristics: unknown[] = Array.isArray(d.characteristics) ? d.characteristics : [];
    if (d.genre !== null && genreIds.has(d.genre)) {
      const allowedCharacteristics = characteristicsByGenre.get(d.genre) ?? [];
      for (const c of characteristics) {
        if (typeof c !== 'string' || !allowedCharacteristics.includes(c)) {
          out.push({
            rule: 22, id: d.id,
            message: `characteristic '${c}' not among ${d.genre}'s allowedCharacteristics `
              + `(${allowedCharacteristics.length ? allowedCharacteristics.join(', ') : 'none'})`,
          });
        }
      }
    }
    // A null genre has no row to consult, so rule 22 reads none -- except for a characteristic bound to its
    // genres (GENRE_BOUND_CHARACTERISTICS): `with-angelus` marks an address or a homily, and a record whose
    // genre is null is neither.
    if (d.genre === null) {
      for (const c of characteristics) {
        const allowing = typeof c === 'string' ? genresAllowing.get(c) : undefined;
        if (allowing !== undefined) {
          out.push({
            rule: 22, id: d.id,
            message: `characteristic '${c}' requires one of the genres that allow it `
              + `(${allowing.length ? allowing.join(', ') : 'none'}); the genre is null`,
          });
        }
      }
    }

    // Guarded the same way as rule 12 above (review finding, 2026-09-08): slugify()
    // throws on a non-string argument, so this collision key must not be built from a
    // record with neither a usable incipit nor a string title -- such a record is
    // already reported via rule 18 above and simply takes no part in collision grouping.
    // A series-form id is keyed by occasion, not incipit, so it takes no part in rule 11's
    // incipit-collision grouping; its own uniqueness rule is the fold into rule 8 below.
    if (d.series) {
      if (local !== null) {
        const k = `${local}|${d.series.id}|${d.series.year}`;
        bySeriesOccasion.set(k, [...(bySeriesOccasion.get(k) ?? []), d]);
      }
    } else if (d.idStatus === 'minted' && local !== null && (typeof d.incipit === 'string' || hasTitle)) {
      const k = `${local}|${slugify(d.incipit ?? d.title)}|${d.date.slice(0, 4)}`;
      byCollision.set(k, [...(byCollision.get(k) ?? []), d]);
    }

    if (d.idStatus === 'provisional' && local !== null) {
      const k = `${local}|${slugify(d.genre ?? d.sourceGenreLabel ?? '')}|${d.date}`;
      byProvisionalGroup.set(k, [...(byProvisionalGroup.get(k) ?? []), d]);
    }

    // Rule 26 (places and journeys spec §2, §5.2): a place stands on a homily, an address or an
    // Angelus address (PLACE_GENRES), or, read from its text, a common declaration (TEXT_PLACE_GENRES), and names a gazetteer place. Like rule 25's for `acta`, this is the only invariant
    // that reads `place`, which bears on nothing but where the act was given. A `place` of
    // null is malformed: the schema reports it, and the record's other checks go on.
    if (d.place !== undefined && d.place !== null) {
      // A common declaration's place is read from its own text (TEXT_PLACE_GENRES, source `acta-text`), the
      // others' from the index (`aas-index`); a place from a vatican.va page's title (`vatican.va`, homilies
      // cross-match spec §5.5, §8.2) stands on a homily or a common declaration (VATICAN_PLACE_GENRES): each
      // source on its own genres only.
      const src = d.place.source;
      const allowed = src === 'acta-text' ? TEXT_PLACE_GENRES : src === 'vatican.va' ? VATICAN_PLACE_GENRES : PLACE_GENRES;
      if (d.genre === null || !allowed.has(d.genre)) {
        out.push({ rule: 26, id: d.id, message: src === 'acta-text'
          ? `place read from the act's text on genre ${d.genre ?? 'null'}: only common-declaration takes one`
          : src === 'vatican.va'
            ? `place from vatican.va on genre ${d.genre ?? 'null'}: only homily and common-declaration take one`
            : `place on genre ${d.genre ?? 'null'}: only homily, discourse-address and angelus take one from the index` });
      }
      if (places !== undefined && !places.has(d.place.id)) {
        out.push({ rule: 26, id: d.id, message: `place.id '${d.place.id}' is not a resolved place of data/gazetteer.json` });
      }
    }

    // Rule 29 (homilies cross-match spec §5.5): a joined record's homilies-shelf page. `shelfUrl`, `shelfLanguages`,
    // `shelfTitle` and `shelfRetrieved` are written together by applyHomilyJoins, and only with `homilies` in
    // `alsoShelvedAs`; `homilies` there needs none of them (a join by the record's own page writes none). The only
    // invariant that reads the four, which bear on nothing but where vatican.va also files the act.
    {
      const s = d.source as Record<string, unknown> | undefined;
      const present = SHELF_PAGE_FIELDS.filter((f) => s?.[f] !== undefined);
      if (present.length > 0 && present.length < SHELF_PAGE_FIELDS.length) {
        out.push({ rule: 29, id: d.id, message: `source carries ${present.join(', ')} without ${SHELF_PAGE_FIELDS.filter((f) => !present.includes(f)).join(', ')}: the four stand together` });
      }
      if (present.length > 0 && !(Array.isArray(s?.alsoShelvedAs) && (s!.alsoShelvedAs as unknown[]).includes('homilies'))) {
        out.push({ rule: 29, id: d.id, message: `source carries ${present.join(', ')} without 'homilies' in alsoShelvedAs` });
      }
    }

    // Rule 28 (the owner's ruling of 2026-12-28: "Yes add a common-declaration genre, filed under the Pope with a
    // co-signatory field"): a common declaration names at least one co-signatory, and only a common declaration
    // names one. The Pope is the issuer; the co-signatories are the other parties, never issuers. The only
    // invariant that reads `coSignatories`, which bears on no register, ceiling or scope.
    const coSigned = Array.isArray(d.coSignatories) && d.coSignatories.length > 0;
    if (d.genre === COMMON_DECLARATION && !coSigned) {
      out.push({ rule: 28, id: d.id, message: 'a common-declaration names no co-signatory' });
    }
    if (d.coSignatories !== undefined && d.genre !== COMMON_DECLARATION) {
      out.push({ rule: 28, id: d.id, message: `coSignatories on genre ${d.genre ?? 'null'}: only a common-declaration takes them` });
    }

    // Rule 25 (acta reference spec §3): one page of the Acta opens one act, so no two
    // documents share (series, volume, part, page) -- the two-part volumes of 1917 and
    // 1983 restart their pagination per part, so `part` is in the key even though phase 1
    // never sets it. Well-formedness is the schema's; this is the only invariant that
    // reads `acta`, which bears on nothing but the citation.
    if (d.acta) {
      const k = `${d.acta.series}|${d.acta.volume}${d.acta.part ? `-${d.acta.part}` : ''}|${d.acta.page}`;
      byActaPage.set(k, [...(byActaPage.get(k) ?? []), d]);
    }
  }

  for (const [id, n] of seen) {
    if (n > 1) out.push({ rule: 8, id, message: `id is not unique (${n} occurrences)` });
  }

  // Folded into rule 8 (messages spec §3.3): one issuer, one series, one occasion year, one
  // document. The id is derived from exactly this triple, so two such records would share
  // an id as well; naming the triple says why, which a bare duplicate-id report does not.
  for (const [k, group] of bySeriesOccasion) {
    if (group.length < 2) continue;
    for (const d of group) {
      out.push({
        rule: 8, id: d.id,
        message: `series-form id is not unique: ${group.length} documents share (issuer, series, year) ${k}`,
      });
    }
  }

  for (const [k, group] of byCollision) {
    if (group.length < 2) continue;
    for (const d of group) {
      if (!/-\d{4}-\d{2}-\d{2}$/.test(d.id)) {
        out.push({ rule: 11, id: d.id, message: `collision on ${k}: both ids must use the full date` });
      }
    }
  }

  for (const [k, group] of byProvisionalGroup) {
    // Only a suffix trailing the full `-YYYY-MM-DD` date is an ordinal; a naive
    // `/-(\d+)$/` would misread the date's own day-of-month segment as one.
    const ordinals = group.map((d) => {
      const m = d.id.match(/-\d{4}-\d{2}-\d{2}(?:-(\d+))?$/);
      return m?.[1] ? Number(m[1]) : null;
    });
    if (group.length === 1) {
      if (ordinals[0] !== null) {
        out.push({
          rule: 20, id: group[0]!.id,
          message: `sole provisional document of ${k} must carry no ordinal`,
        });
      }
      continue;
    }
    const expected = group.map((_, i) => i + 1);
    const found = [...ordinals].sort((a, b) => (a ?? 0) - (b ?? 0));
    if (ordinals.includes(null) || found.join(',') !== expected.join(',')) {
      for (const d of group) {
        out.push({
          rule: 20, id: d.id,
          message: `provisional ordinals for ${k} must be exactly 1..${group.length}`,
        });
      }
    }
  }

  for (const [k, group] of byActaPage) {
    if (group.length < 2) continue;
    // A page the volume itself prints two short acts on (ACTA_SHARED_PAGES, with the page
    // quoted): the listed documents may share it; any other document citing it still fails.
    const shared = ACTA_SHARED_PAGES[k.replace(/\|/g, ':')];
    if (shared !== undefined && group.every((d) => shared.documentIds.includes(d.id))) continue;
    for (const d of group) {
      out.push({
        rule: 25, id: d.id,
        message: `acta reference ${k.replace(/\|/g, ' ')} is shared by ${group.length} documents`,
        // (k reads 'AAS 115 1041', or 'AAS 9-I 41' for a two-part volume)
      });
    }
  }

  return out;
}

export interface AssessmentLike {
  id: string; document: string; section: string;
  register: string; intent: string; object?: string; assent: string;
  provenance?: { status?: string; note?: string };
}

/** Invariant 6: the intent each register fixes. */
const INTENT_OF_REGISTER = new Map([
  ['extraordinary', 'definitive'],
  ['ordinary-universal', 'definitive'],
  ['authentic-ordinary', 'non-definitive'],
]);

/** Invariant 4: the assent owed to a definitive teaching, by its object, and to a non-definitive one. */
const ASSENT_OF_OBJECT = new Map([
  ['revealed', 'fides-divina-et-catholica'],
  ['secondary', 'fides-ecclesiastica'],
]);
const NON_DEFINITIVE_ASSENTS = ['religiosum-obsequium', 'prudential'];

/** A value for a message: a string in quotes, anything else by its type alone. */
const shown = (v: unknown): string => (typeof v === 'string' ? `'${v}'` : `(${v === null ? 'null' : typeof v})`);

/**
 * Invariants 3, 4, 6 and 14 of the assessments. 14: a locus is `{document}#{section}` and names an
 * existing document. 3, 4 and 6 are also in schema/assessment.schema.json, but `npm run check` reads the
 * assessments without that schema: a value here may be missing or of any type, and is then a violation.
 */
export function checkAssessments(
  assessments: AssessmentLike[],
  documentIds: Set<string>,
): Violation[] {
  const out: Violation[] = [];
  for (const a of assessments) {
    if (!documentIds.has(a.document)) {
      out.push({ rule: 14, id: a.id, message: `unknown document: ${a.document}` });
    }
    const expected = `${a.document}#${a.section}`;
    if (a.id !== expected) {
      out.push({ rule: 14, id: a.id, message: `locus should be '${expected}'` });
    }

    const definitive = a.intent === 'definitive';
    if (definitive !== (a.object !== undefined)) {
      out.push({ rule: 3, id: a.id, message: definitive ? 'a definitive teaching needs an object' : 'object is set on a teaching that is not definitive' });
    }

    let assents = NON_DEFINITIVE_ASSENTS;
    if (definitive) {
      const owed = a.object === undefined ? undefined : ASSENT_OF_OBJECT.get(a.object);
      assents = owed === undefined ? [...ASSENT_OF_OBJECT.values()] : [owed];
      if (a.object !== undefined && owed === undefined) {
        out.push({ rule: 4, id: a.id, message: `unknown object: ${shown(a.object)}` });
      }
    }
    if (!assents.includes(a.assent)) {
      out.push({ rule: 4, id: a.id, message: `assent ${shown(a.assent)} should be ${assents.join(' or ')}` });
    }

    const intent = INTENT_OF_REGISTER.get(a.register);
    if (intent === undefined) {
      out.push({ rule: 6, id: a.id, message: `unknown register: ${shown(a.register)}` });
    } else if (a.intent !== intent) {
      out.push({ rule: 6, id: a.id, message: `register '${a.register}' fixes intent '${intent}', not ${shown(a.intent)}` });
    }
    if (a.register === 'extraordinary') {
      const { status, note } = a.provenance ?? {};
      if (typeof note !== 'string' || note === '') {
        out.push({ rule: 6, id: a.id, message: 'an extraordinary assessment needs a provenance note' });
      }
      if (status !== 'settled' && status !== 'contested') {
        out.push({ rule: 6, id: a.id, message: `an extraordinary assessment is settled or contested, not ${shown(status)}` });
      }
    }
  }
  return out;
}
