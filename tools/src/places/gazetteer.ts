/**
 * The gazetteer (places and journeys spec §5.1, §7.2, §7a; places phase 1 plan, Task 2): every place an
 * AAS index line prints for a homily or an address, keyed by a cmddr place id, with its Wikidata item,
 * label, country and every printed form that names it. `data/gazetteer.json` is written by
 * tools/gazetteer.ts alone, offline from cached Wikidata responses and the curated rows of curation.ts;
 * the harvest reads it here and never calls the network.
 *
 * A form awaiting review (`data/gazetteer-review.json`) resolves to no place; a form the evidence bar
 * found two or more places for resolves to `'ambiguous'` until a curated row names one (Review Focus 3).
 */
import { existsSync, readFileSync } from 'node:fs';
import { readPlaceForms, readVenueCity, placeText, type PlaceReading } from './read.js';
import { PLACE_OVERRIDES, overrideKeyOf } from './curation.js';
import type { ActaEntry } from '../acta/index.js';

export const GAZETTEER_PATH = 'data/gazetteer.json';
export const REVIEW_PATH = 'data/gazetteer-review.json';

export interface GazetteerEntry {
  wikidata: string;
  /** The English label: the citation renders it (spec §5.4). */
  label: string;
  /** ISO 3166-1 alpha-2; `null` for a place in no single country, with `countries` (Jerusalem: IL, PS). */
  country: string | null;
  countries?: string[];
  /** The place id of the municipality (or site) a site lies in (spec §7a): St Peter's Basilica in Vatican City. */
  within?: string;
  /** Every printed form that names this place. */
  forms: string[];
  /**
   * The place's Italian and English names (its Wikidata labels in `it`, `en` and `mul`, and SHELF_NAME_ROWS), for reading vatican.va's
   * shelf titles. Never read in the *Acta*: resolveForm reads `forms` only.
   */
  shelfNames?: string[];
  /** `auto`: passed the evidence bar; `reviewed`: decided by a curated row; `unresolved`: a person found no place. */
  status: 'auto' | 'reviewed' | 'unresolved';
  /** The forms of a `reviewed` entry that the evidence bar resolved, not a curated row: each its own status `auto` (formStatus). */
  autoForms?: string[];
  /** A place above a settlement (spec §7a: "a reading that names only a region or country gives a place at that level"): a country, or a region. */
  level?: 'country' | 'region';
  note?: string;
}

/** One form of the review queue: why it is not resolved, and what Wikidata offered. */
export interface ReviewItem {
  form: string;
  reason: 'ambiguous' | 'no-candidate';
  readings: number;
  sample: string;
  candidates: Array<{ wikidata: string; label: string; description: string; countries: string[]; settlement: boolean; former?: true; matched?: 'la' | 'en' | 'other' }>;
}

/** The gazetteer as loaded: its entries by place id, and the forms the evidence bar found ambiguous. */
export class Gazetteer extends Map<string, GazetteerEntry> {
  /** Every printed form, to the id of the one entry that lists it. */
  readonly byForm = new Map<string, string>();
  constructor(entries: Iterable<[string, GazetteerEntry]>, readonly ambiguous: ReadonlySet<string> = new Set()) {
    super(entries);
    for (const [id, e] of this) for (const f of e.forms) this.byForm.set(f, id);
  }
}

/** Load data/gazetteer.json (or `path`), and the ambiguous forms of the review queue beside it (`-review.json`). */
export function loadGazetteer(path: string = GAZETTEER_PATH): Gazetteer {
  const entries = JSON.parse(readFileSync(path, 'utf8')) as Record<string, GazetteerEntry>;
  const reviewPath = path.replace(/\.json$/u, '-review.json');
  const review = existsSync(reviewPath) ? (JSON.parse(readFileSync(reviewPath, 'utf8')) as { forms: ReviewItem[] }).forms : [];
  return new Gazetteer(Object.entries(entries), new Set(review.filter((r) => r.reason === 'ambiguous').map((r) => r.form)));
}

/** The place id a printed form names; `'ambiguous'` for a form two places share and no curated row settles; `null` otherwise (unresolved, or awaiting review). */
export function resolveForm(g: Map<string, GazetteerEntry>, printed: string): string | null | 'ambiguous' {
  const byForm = g instanceof Gazetteer ? g.byForm : new Map([...g].flatMap(([id, e]) => e.forms.map((f) => [f, id] as const)));
  const id = byForm.get(printed);
  if (id !== undefined) return g.get(id)!.status === 'unresolved' ? null : id;
  return g instanceof Gazetteer && g.ambiguous.has(printed) ? 'ambiguous' : null;
}

/** A form's own status: `auto` where the evidence bar resolved it (in an auto entry, or listed in a reviewed entry's `autoForms`), else its entry's; `null` for a form no entry lists. */
export function formStatus(g: Map<string, GazetteerEntry>, printed: string): GazetteerEntry['status'] | null {
  for (const e of g.values()) if (e.forms.includes(printed)) return e.autoForms?.includes(printed) ? 'auto' : e.status;
  return null;
}

/** Whether place `a` lies within place `b`: by `within`, followed up, or, `b` being a country's entry (`level: 'country'`), by `a`'s country. */
export function liesWithin(g: Map<string, GazetteerEntry>, a: string, b: string): boolean {
  const seen = new Set<string>();
  for (let x: string | undefined = g.get(a)?.within; x !== undefined && !seen.has(x); x = g.get(x)?.within) {
    if (x === b) return true;
    seen.add(x);
  }
  const ea = g.get(a);
  const eb = g.get(b);
  return a !== b && ea !== undefined && eb?.level === 'country' && eb.country !== null && ea.country === eb.country;
}

/** What an entry's reading resolves to. */
export type Resolved =
  | { kind: 'place'; id: string; printed: string; venue?: string; carried?: true; near?: true; override?: string; collapsed?: string[]; venueRule?: true }
  | { kind: 'unresolved'; printed: string }
  | { kind: 'ambiguous'; printed: string }
  | { kind: 'two-places'; printed: string[] };

/**
 * The place of one entry from its reading (placesForEntries), for Task 3:
 *
 * - a curated override for the entry (PLACE_OVERRIDES, keyed `year:page`) wins: the index prints *(Romae)*
 *   after acts outside Rome (AAS 111 (2019) 693, Velletri; 114 (2022) 563, Civitavecchia);
 * - a single reading resolves through resolveForm; a form after *apud* is marked `near` (the owner's ruling);
 * - a `'two-places'` reading is read again (readPlaceForms) and collapses to one place where it names exactly
 *   two and one lies within the other (*In Insulis Philippinis, in Manilensi aëronavium portu*: Manila), or
 *   one is a city after *apud* beside the site the line names (*In pago « Kehrsatz », apud Bernam*: Kehrsatz;
 *   *Concesii, apud Brixiam*: Concesio). *Eadem in urbe* beside another place never collapses.
 */
export function resolveReading(
  g: Map<string, GazetteerEntry>,
  reading: PlaceReading | 'two-places',
  entry: Pick<ActaEntry, 'year' | 'page' | 'incipit' | 'quoted' | 'description' | 'category' | 'raw'>,
): Resolved {
  const text = placeText(entry);
  const { forms, sameCity } = readPlaceForms(text);
  const override = PLACE_OVERRIDES.find((o) => o.key === overrideKeyOf(entry));
  if (override !== undefined && override.printed !== null && reading !== 'two-places' && reading.printed === override.printed) {
    return { kind: 'place', id: override.place, printed: reading.printed, ...(reading.venue ? { venue: reading.venue } : {}), ...(reading.carried ? { carried: true } : {}), override: override.key };
  }
  if (reading !== 'two-places') {
    const id = resolveForm(g, reading.printed);
    if (id === null) return { kind: 'unresolved', printed: reading.printed };
    if (id === 'ambiguous') return { kind: 'ambiguous', printed: reading.printed };
    const apud = !reading.carried && forms.length === 1 && forms[0]!.printed === reading.printed && forms[0]!.apud === true;
    return { kind: 'place', id, printed: reading.printed, ...(reading.venue ? { venue: reading.venue } : {}), ...(reading.carried ? { carried: true } : {}), ...(apud ? { near: true } : {}) };
  }
  const printed = forms.map((f) => f.printed);
  if (forms.length !== 2 || sameCity) return { kind: 'two-places', printed };
  const ids = forms.map((f) => resolveForm(g, f.printed));
  if (ids.some((x) => x === null || x === 'ambiguous')) return { kind: 'two-places', printed };
  const [a, b] = ids as [string, string];
  const [fa, fb] = forms as [typeof forms[0], typeof forms[0]];
  const pick = (f: typeof fa, id: string): Resolved =>
    ({ kind: 'place', id, printed: f.printed, ...(f.venue ? { venue: f.venue } : {}), collapsed: printed });
  if (a === b) return pick(fa, a);
  // The more specific of a place and the place it lies in.
  if (liesWithin(g, b, a)) return pick(fb, b);
  if (liesWithin(g, a, b)) return pick(fa, a);
  // The site the line names, beside the city it was near (`apud Bernam`): the site is the place.
  if (fb.apud && !fa.apud) return pick(fa, a);
  if (fa.apud && !fb.apud) return pick(fb, b);
  return { kind: 'two-places', printed };
}

/**
 * The place of an entry the reader reads none for, where a curated override gives one (`printed: null`): the
 * place of the line before, as that line prints it (`from`), marked carried. `null` for any other entry.
 */
export function resolveUnread(
  g: Map<string, GazetteerEntry>,
  entry: Pick<ActaEntry, 'year' | 'page'>,
): Extract<Resolved, { kind: 'place' }> | null {
  const o = PLACE_OVERRIDES.find((x) => x.key === overrideKeyOf(entry) && x.printed === null);
  if (o === undefined || !g.has(o.place)) return null;
  return { kind: 'place', id: o.place, printed: o.from!, ...(o.venue ? { venue: o.venue } : {}), carried: true, override: o.key };
}

/** One candidate of the venue rule (readVenueCity) and what the gazetteer makes of its form. */
export type VenueCandidate = { printed: string; venue: string; resolves: string | null | 'ambiguous' };

/** Every candidate of the venue rule on an entry's line, in line order, each with what its form resolves to (resolveForm). */
export function venueCandidates(
  g: Map<string, GazetteerEntry>,
  entry: Pick<ActaEntry, 'incipit' | 'quoted' | 'description' | 'category' | 'raw'>,
): VenueCandidate[] {
  return readVenueCity(placeText(entry)).map((c) => ({ ...c, resolves: resolveForm(g, c.printed) }));
}

/**
 * The places of an entry the reader reads none for, by the venue rule (readVenueCity, read.ts): every city
 * closing a building phrase whose form the gazetteer already resolves to a place, the phrase its venue, in line
 * order. Empty where no candidate resolves: a form the gazetteer lacks (a non-place genitive, *Praesidis*) or
 * holds as ambiguous is never placed. All are returned, not the first, so that a line whose candidates name two
 * different places reaches applyPlaces' conflict check (decide) and is left unplaced.
 */
export function resolveVenues(
  g: Map<string, GazetteerEntry>,
  entry: Pick<ActaEntry, 'incipit' | 'quoted' | 'description' | 'category' | 'raw'>,
): Array<Extract<Resolved, { kind: 'place' }>> {
  return venueCandidates(g, entry).flatMap((c) => c.resolves === null || c.resolves === 'ambiguous'
    ? [] : [{ kind: 'place' as const, id: c.resolves, printed: c.printed, venue: c.venue, venueRule: true as const }]);
}
