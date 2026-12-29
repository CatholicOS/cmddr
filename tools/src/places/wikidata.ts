/**
 * The gazetteer builder's Wikidata client and evidence bar (places phase 1 plan, Task 2; spec §8: "the
 * Wikidata resolution tool: an evidence bar (label, country, type city or town), run offline into
 * committed files, as crmedr's build_gazetteer.py does"). NEVER imported by the harvest: tools/gazetteer.ts
 * runs it, and tools/test/gazetteer.test.ts tests its pure helpers (nominatives, decide), which touch no network.
 *
 * It asks the Wikidata Query Service only (SPARQL, POSTed), in a few large requests rather than one per
 * name (the search API rate-limits an anonymous client within minutes): which items bear each name as a
 * label or alias in a language (an exact match: `rdfs:label|skos:altLabel "Varsovia"@la`); those items'
 * labels, types and countries (`wdt:`, the best-ranked statements); and which of the types are a human
 * settlement or a country (`wdt:P279*`). Names, items and types are put in buckets by a hash of each, so
 * that a form added later changes one bucket's request, not every request.
 *
 * Every response is cached under tools/fixtures/gazetteer/wikidata/, one file per request (the SHA-1 of its
 * URL and body), so that a second run finds every answer there and touches no network: the output is then
 * byte-identical. A request the cache lacks is sent under the generic User-Agent `cmddr-gazetteer/1.0`,
 * nothing else identifying, and cached; an error answer is retried, never cached. With `offline` set, a
 * missing response is an error.
 */
import { createHash } from 'node:crypto';
import { existsSync, mkdirSync, readdirSync, readFileSync, unlinkSync, writeFileSync } from 'node:fs';
import { join } from 'node:path';

export const CACHE_DIR = 'tools/fixtures/gazetteer/wikidata';
const SPARQL = 'https://query.wikidata.org/sparql';
const USER_AGENT = 'cmddr-gazetteer/1.0';
/**
 * The classes a place must be an instance of (or of a subclass of): human settlement, country, sovereign state;
 * and municipality (Q15284), since Wikidata gives an Italian comune (Q747074) or a French commune (Q484170), the
 * item most cities of Italy and France are, as an administrative unit and not as a settlement (the builder's call,
 * measured: without it Bologna, Brescia, Trento, Pavia, Perugia, Assisi and Lourdes have no settlement candidate).
 */
export const PLACE_ROOTS = ['Q486972', 'Q6256', 'Q3624078', 'Q15284'] as const;
/** The classes of a place that is no longer one (ancient city, former administrative territorial entity, archaeological site): a Roman *Pisae* or *Beneventum* item, typed only so, is not where a Pope spoke. */
export const FORMER_ROOTS = ['Q15661340', 'Q19953632', 'Q839954'] as const;
/** Countries that items' P17 names but that carry no P297 themselves (crmedr's EXTRA_COUNTRY_ISO): the Netherlands' constituent country. */
const EXTRA_ISO: Record<string, string> = { Q55: 'NL' };
/** The languages the evidence bar reads (Latin; English and `mul`), and those only offered to a reviewer. */
export const BAR_LANGS = ['la', 'en', 'mul'] as const;
export const SUGGESTION_LANGS = ['it', 'es', 'fr', 'de', 'pl', 'pt'] as const;
const BUCKETS = 64;

const PREFIXES = 'PREFIX wd: <http://www.wikidata.org/entity/>\nPREFIX wdt: <http://www.wikidata.org/prop/direct/>\n'
  + 'PREFIX rdfs: <http://www.w3.org/2000/01/rdf-schema#>\nPREFIX skos: <http://www.w3.org/2004/02/skos/core#>\nPREFIX schema: <http://schema.org/>\n';

/** One candidate item, with the evidence the bar reads. */
export interface Candidate {
  wikidata: string;
  /** English label, else `mul`, else Latin, else the QID. */
  label: string;
  description: string;
  /** The Latin labels and aliases a lookup found it by. */
  la: string[];
  /** The English and `mul` labels and aliases a lookup found it by. */
  en: string[];
  /** The names in other languages a lookup found it by (offered to a reviewer, never read by the bar). */
  other: string[];
  /** Whether an instance (P31) of a human settlement, a country, a sovereign state or a municipality (or of a subclass of one) that is not also a former place's class. */
  settlement: boolean;
  /** The ISO 3166-1 alpha-2 codes of its countries (P17; the item's own P297 for a country). */
  countries: string[];
  /** The English names of those countries, by code (for a disambiguating id). */
  countryNames: Record<string, string>;
  /** Whether the item carries its own ISO 3166-1 code (P297): a country, or a territory with its own code. */
  ownCode: boolean;
  /** Whether the place is no longer one: dissolved (P576), or typed only as an ancient city, a former administrative entity or an archaeological site (Cologne is also a Roman city, and a big city: not former). */
  former: boolean;
}

/** An item's facts, as the query service gives them. */
export interface Facts {
  wikidata: string;
  label: string;
  description: string;
  types: string[];
  countries: string[];
  countryNames: Record<string, string>;
  ownCode: boolean;
  dissolved: boolean;
}

type Json = Record<string, unknown>;
type Binding = Record<string, { value: string; 'xml:lang'?: string } | undefined>;

const bucketOf = (key: string): number => parseInt(createHash('sha1').update(key).digest('hex').slice(0, 8), 16) % BUCKETS;
const buckets = <T>(xs: readonly T[], key: (x: T) => string): T[][] => {
  const out: T[][] = Array.from({ length: BUCKETS }, () => []);
  for (const x of [...xs].sort((a, b) => (key(a) < key(b) ? -1 : key(a) > key(b) ? 1 : 0))) out[bucketOf(key(x))]!.push(x);
  return out.filter((b) => b.length > 0);
};
const literal = (s: string) => `"${s.replace(/\\/gu, '\\\\').replace(/"/gu, '\\"')}"`;
const tail = (v: string | undefined) => v?.replace(/^.*\//u, '');

export class Wikidata {
  /** Requests sent to the network this run, and answered from the cache. */
  fetched = 0;
  cached = 0;
  /** The cache files this run read or wrote: any other is stale (`prune`). */
  readonly used = new Set<string>();
  constructor(private readonly dir = CACHE_DIR, private readonly offline = false) {
    mkdirSync(dir, { recursive: true });
  }

  private async sparql(query: string): Promise<Binding[]> {
    const body = new URLSearchParams({ query: PREFIXES + query, format: 'json' }).toString();
    const p = join(this.dir, `${createHash('sha1').update(`${SPARQL}\n${body}`).digest('hex')}.json`);
    this.used.add(p);
    if (existsSync(p)) { this.cached++; return ((JSON.parse(readFileSync(p, 'utf8')) as Json).results as { bindings: Binding[] }).bindings; }
    if (this.offline) throw new Error(`offline, and no cached response for: ${query.slice(0, 200)}`);
    for (let attempt = 0; ; attempt++) {
      let data: Json | null = null;
      let status = 0;
      try {
        const res = await fetch(SPARQL, {
          method: 'POST', body,
          headers: { 'User-Agent': USER_AGENT, Accept: 'application/sparql-results+json', 'Content-Type': 'application/x-www-form-urlencoded' },
        });
        status = res.status;
        if (res.ok) data = (await res.json()) as Json;
      } catch { /* retried */ }
      if (data !== null && typeof data.results === 'object') {
        this.fetched++;
        // The bindings sorted, so that a second fetch of the same answer writes the same bytes.
        const bindings = ((data.results as { bindings: Binding[] }).bindings).map((b) => JSON.stringify(b)).sort().map((b) => JSON.parse(b) as Binding);
        writeFileSync(p, `${JSON.stringify({ head: data.head, results: { bindings } })}\n`);
        await new Promise((r) => setTimeout(r, 500));
        return bindings;
      }
      if (attempt >= 6) throw new Error(`the query service failed (${status}): ${query.slice(0, 200)}`);
      await new Promise((r) => setTimeout(r, 2000 * 2 ** Math.min(attempt, 5)));
    }
  }

  /** Delete the cache files this run did not use (a response to a request no longer made); return how many. */
  prune(): number {
    let n = 0;
    for (const f of readdirSync(this.dir)) {
      const p = join(this.dir, f);
      if (f.endsWith('.json') && !this.used.has(p)) { unlinkSync(p); n++; }
    }
    return n;
  }

  /** The items bearing each name as a label or an alias in its language: `lang:text` → QIDs. */
  async lookup(names: ReadonlyArray<{ text: string; lang: string }>): Promise<Map<string, Set<string>>> {
    const out = new Map<string, Set<string>>();
    const uniq = [...new Map(names.map((n) => [`${n.lang}:${n.text}`, n])).values()];
    for (const b of buckets(uniq, (n) => `${n.lang}:${n.text}`)) {
      const rows = await this.sparql(`SELECT ?item ?name WHERE { VALUES ?name { ${b.map((n) => `${literal(n.text)}@${n.lang}`).join(' ')} } ?item rdfs:label|skos:altLabel ?name . }`);
      for (const r of rows) {
        const k = `${r.name!['xml:lang']}:${r.name!.value}`;
        out.set(k, (out.get(k) ?? new Set()).add(tail(r.item!.value)!));
      }
    }
    return out;
  }

  /** The facts of these items: labels, types, countries. */
  async facts(qids: readonly string[]): Promise<Map<string, Facts>> {
    const out = new Map<string, Facts>();
    for (const b of buckets([...new Set(qids)], (q) => q)) {
      const rows = await this.sparql(
        `SELECT ?item ?label ?lang ?desc ?type ?country ?iso ?countryLabel ?selfIso ?dissolved WHERE { VALUES ?item { ${b.map((q) => `wd:${q}`).join(' ')} } `
        + '{ ?item rdfs:label ?label . BIND(LANG(?label) AS ?lang) FILTER(?lang IN ("en", "mul", "la")) } '
        + 'UNION { ?item schema:description ?desc . FILTER(LANG(?desc) = "en") } UNION { ?item wdt:P31 ?type } UNION { ?item wdt:P297 ?selfIso } UNION { ?item wdt:P576 ?dissolved } '
        + 'UNION { ?item wdt:P17 ?country . OPTIONAL { ?country wdt:P297 ?iso } OPTIONAL { ?country rdfs:label ?countryLabel . FILTER(LANG(?countryLabel) = "en") } } }',
      );
      const labels = new Map<string, Record<string, string>>();
      const f = (q: string): Facts => {
        if (!out.has(q)) out.set(q, { wikidata: q, label: q, description: '', types: [], countries: [], countryNames: {}, ownCode: false, dissolved: false });
        return out.get(q)!;
      };
      for (const r of rows) {
        const q = tail(r.item!.value)!;
        const x = f(q);
        if (r.label) labels.set(q, { ...(labels.get(q) ?? {}), [r.lang!.value]: r.label.value });
        if (r.desc) x.description = r.desc.value;
        if (r.dissolved) x.dissolved = true;
        if (r.type) x.types = [...new Set([...x.types, tail(r.type.value)!])].sort();
        if (r.selfIso) { x.ownCode = true; x.countries = [r.selfIso.value]; }
        const iso = r.iso?.value ?? (r.country ? EXTRA_ISO[tail(r.country.value)!] : undefined);
        if (iso && !x.ownCode && !x.countries.includes(iso)) x.countries = [...x.countries, iso].sort();
        if (iso && r.countryLabel) x.countryNames[iso] = r.countryLabel.value;
      }
      for (const [q, l] of labels) { const x = f(q); x.label = l.en ?? l.mul ?? l.la ?? q; }
      for (const x of out.values()) if (x.ownCode) x.countryNames[x.countries[0]!] ??= x.label;
    }
    return out;
  }

  /** Each item's labels in these languages, deduplicated and sorted; an item with none is absent. */
  async labelsOf(qids: readonly string[], langs: readonly string[]): Promise<Map<string, string[]>> {
    const out = new Map<string, Set<string>>();
    for (const b of buckets([...new Set(qids)], (q) => q)) {
      const rows = await this.sparql(
        `SELECT ?item ?label WHERE { VALUES ?item { ${b.map((q) => `wd:${q}`).join(' ')} } ?item rdfs:label ?label . FILTER(LANG(?label) IN (${langs.map(literal).join(', ')})) }`,
      );
      for (const r of rows) {
        const q = tail(r.item!.value)!;
        out.set(q, (out.get(q) ?? new Set()).add(r.label!.value));
      }
    }
    return new Map([...out].map(([q, names]) => [q, [...names].sort()]));
  }

  /** Which of these classes are a subclass (or the class) of one of `roots`: by default a human settlement, a country or a sovereign state. */
  async placeTypes(classes: readonly string[], roots: readonly string[] = PLACE_ROOTS): Promise<Set<string>> {
    const out = new Set<string>();
    for (const b of buckets([...new Set(classes)], (c) => c)) {
      const rows = await this.sparql(
        `SELECT DISTINCT ?c WHERE { VALUES ?c { ${b.map((c) => `wd:${c}`).join(' ')} } VALUES ?r { ${roots.map((r) => `wd:${r}`).join(' ')} } ?c wdt:P279* ?r }`,
      );
      for (const r of rows) out.add(tail(r.c!.value)!);
    }
    return out;
  }
}

/** A name folded for comparison: no diacritics, no case, `æ` as `ae`, `v` as `u`, `j` as `i` (as a Latin name prints them), whitespace run together. */
export const fold = (s: string): string => s.normalize('NFD').replace(/[\u0300-\u036f]/gu, '').toLowerCase()
  .replace(/æ/gu, 'ae').replace(/œ/gu, 'oe').replace(/v/gu, 'u').replace(/j/gu, 'i').replace(/[’']/gu, "'").replace(/\s+/gu, ' ').trim();

/**
 * The endings of a Latin place name in the locative, ablative or accusative, and the nominatives each can
 * stand for (after crmedr's LATIN_ENDINGS), longest first: *Varsaviae* Varsavia, *Monachii* Monachium,
 * *Mexicopoli* Mexicopolis, *Bruxellis* Bruxellae, *Olisipone* Olisipo, *Vera Cruce* Vera Crux, *Coventriam* Coventria.
 */
const ENDINGS: ReadonlyArray<readonly [string, readonly string[]]> = [
  ['poli', ['polis']], ['ibus', ['es', 'a']], ['iis', ['ia', 'iae', 'ium']], ['ii', ['ium', 'ius', 'ia']], ['ae', ['a', 'ae']],
  ['is', ['ae', 'a', 'i', 'is', 'um']], ['ce', ['x']], ['one', ['o']], ['ine', ['o']], ['am', ['a']], ['um', ['um']], ['em', ['es', 'is']],
  ['i', ['um', 'us', 'ium', 'is', 'i']], ['o', ['um', 'us', 'o', 'os']], ['e', ['e', 'is', 'es']],
];

/** The nominatives a word can stand for, the word itself first. */
export function wordNominatives(w: string): string[] {
  const out = [w];
  for (const [ending, noms] of ENDINGS) {
    if (w.length > ending.length + 1 && w.endsWith(ending)) {
      for (const n of noms) out.push(w.slice(0, -ending.length) + n);
      break;
    }
  }
  return [...new Set(out)];
}

/** The nominatives a name can stand for: one word's, or, for two or three, every word declined by its first rule together (*Coloniae Agrippinae* Colonia Agrippina). */
export function nominatives(name: string): string[] {
  const words = name.split(/\s+/u);
  if (words.length === 1) return wordNominatives(words[0]!);
  const first = words.map((w) => wordNominatives(w));
  const all = [name, words.map((_, i) => first[i]![1] ?? first[i]![0]).join(' ')];
  return [...new Set(all)];
}

/** The outcome of the evidence bar for one printed form. */
export type Decision =
  | { kind: 'auto'; candidate: Candidate; by: string }
  | { kind: 'ambiguous'; passing: Candidate[]; by: string }
  | { kind: 'none' };

/**
 * The evidence bar (the brief, Step 3): a form passes as `auto` only when exactly one candidate is an
 * instance of a human settlement or a country (or a subclass), has exactly one country (in the qualifier's
 * country, where the line prints one), and bears a Latin label or alias equal to a nominative of the form;
 * failing any Latin match, an English (or `mul`) label or alias equal to the form as printed. A place that is
 * no longer one (Candidate.former: the Roman *Pisae*, the ancient *Beneventum*) is never a candidate, nor is one
 * with two or more countries (or none): those are dropped before the tiers, so they neither pass nor make a form
 * ambiguous. Two or more remaining candidates in one tier are `ambiguous` and never resolved (Review Focus 3).
 */
export function decide(head: string, candidates: readonly Candidate[], country?: string): Decision {
  const noms = new Set(nominatives(head).map(fold));
  // A candidate with two or more countries (or none) is dropped here, before the Latin and English tiers:
  // it never passes, and never makes a form ambiguous (Jerusalem, IL/PS, is decided only by a curated row).
  const eligible = candidates.filter((c) => c.settlement && !c.former && c.countries.length === 1 && (country === undefined || c.countries[0] === country));
  const la = eligible.filter((c) => c.la.some((n) => noms.has(fold(n))));
  const en = eligible.filter((c) => c.en.some((n) => fold(n) === fold(head)));
  for (const [by, passing] of [['la', la], ['en', en]] as const) {
    if (passing.length === 1) return { kind: 'auto', candidate: passing[0]!, by };
    if (passing.length > 1) return { kind: 'ambiguous', passing, by };
  }
  return { kind: 'none' };
}
