import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Gazetteer, loadGazetteer, resolveForm, resolveReading, liesWithin, REVIEW_PATH, type GazetteerEntry, type ReviewItem } from '../src/places/gazetteer.js';
import { PLACE_OVERRIDES, PLACE_QUALIFIERS, PLACE_ROWS, overrideKeyOf } from '../src/places/curation.js';
import { decide, nominatives, type Candidate } from '../src/places/wikidata.js';
import { entryText, placeKey, placesForEntries, readPlaceForms, type PlaceReading } from '../src/places/read.js';
import { citeRef, loadActaIndexes } from '../src/acta/join.js';
import type { ActaEntry } from '../src/acta/index.js';

const g = loadGazetteer();
const review = (JSON.parse(readFileSync(REVIEW_PATH, 'utf8')) as { forms: ReviewItem[] }).forms;

const { parsed } = loadActaIndexes();
const all = [...parsed.values()].flatMap((p) => p.entries);
const readings = placesForEntries(all);
/** Every form each entry reads: its reading's, or a two-places line's forms. */
const formsOf = (e: ActaEntry): string[] => {
  const r = readings.get(placeKey(e));
  return r === undefined ? [] : r === 'two-places' ? readPlaceForms(entryText(e)).forms.map((f) => f.printed) : [r.printed];
};
const readForms = new Set(all.flatMap(formsOf));
const byRef = new Map<string, ActaEntry[]>();
for (const e of all) byRef.set(citeRef(e), [...(byRef.get(citeRef(e)) ?? []), e]);
const entryAt = (ref: string): ActaEntry => {
  const es = (byRef.get(ref) ?? []).filter((e) => readings.has(placeKey(e)));
  expect(es, ref).toHaveLength(1);
  return es[0]!;
};

describe('data/gazetteer.json', () => {
  it('lists every form in exactly one entry', () => {
    const seen = new Map<string, string>();
    for (const [id, e] of g) for (const f of e.forms) {
      expect(seen.get(f), `${f} in ${id} and ${seen.get(f)}`).toBeUndefined();
      seen.set(f, id);
    }
  });

  it('resolves every within to an entry, with no cycle', () => {
    for (const [id, e] of g) if (e.within !== undefined) {
      expect(g.has(e.within), `${id} within ${e.within}`).toBe(true);
      expect(liesWithin(g, e.within, id), `${id} and ${e.within} lie within each other`).toBe(false);
    }
  });

  it('gives an ISO country, or null with countries; a Wikidata item; a status', () => {
    for (const [id, e] of g) {
      if (e.country === null) expect(e.countries?.every((c) => /^[A-Z]{2}$/.test(c)) && e.countries.length > 1, id).toBe(true);
      else expect(e.country, id).toMatch(/^[A-Z]{2}$/);
      expect(e.wikidata, id).toMatch(/^Q\d+$/);
      expect(['auto', 'reviewed', 'unresolved'], id).toContain(e.status);
      expect(id, id).toMatch(/^[a-z0-9]+(?:-[a-z0-9]+)*$/);
    }
  });

  it('gives no two entries one item', () => {
    const qids = [...g.values()].map((e) => e.wikidata);
    expect(new Set(qids).size).toBe(qids.length);
  });

  it('follows ruling 2: the Vatican sites within Vatican City (VA), the Roman basilicas within Rome (IT), Castel Gandolfo its own (IT)', () => {
    expect(g.get('vatican-city')!.country).toBe('VA');
    expect(g.get('st-peters-basilica')!.within).toBe('vatican-city');
    expect(g.get('apostolic-palace')!.within).toBe('vatican-city');
    expect(g.get('rome')!.country).toBe('IT');
    for (const id of ['lateran-basilica', 'st-mary-major', 'st-pauls-outside-the-walls']) {
      expect(g.get(id)!.within, id).toBe('rome');
      expect(g.get(id)!.country, id).toBe('IT');
    }
    expect(g.get('castel-gandolfo')!.country).toBe('IT');
    expect(g.get('castel-gandolfo')!.within).toBeUndefined();
    // The Sistine Chapel within the Apostolic Palace, and so within Vatican City.
    expect(g.get('sistine-chapel')!.within).toBe('apostolic-palace');
    expect(liesWithin(g, 'sistine-chapel', 'vatican-city')).toBe(true);
    expect(resolveForm(g, 'Basilica Vaticana')).toBe('st-peters-basilica');
    expect(resolveForm(g, 'Patriarchali Archibasilica Lateranensi')).toBe('lateran-basilica');
    expect(resolveForm(g, 'Arce Gandulfi')).toBe('castel-gandolfo');
  });

  it('gives Jerusalem no single country (spec §7a)', () => {
    expect(g.get('jerusalem')!.country).toBeNull();
    expect(g.get('jerusalem')!.countries).toEqual(['IL', 'PS']);
  });
});

describe('a form two places share (Review Focus 3)', () => {
  const settlement = (wikidata: string, country: string, la: string[], en: string[]): Candidate =>
    ({ wikidata, label: en[0]!, description: '', la, en, other: [], settlement: true, former: false, countries: [country], countryNames: {}, ownCode: false });
  const chile = settlement('Q2887', 'CL', ['Sanctiacobum'], ['Santiago', 'Santiago de Chile']);
  const compostela = settlement('Q14314', 'ES', ['Compostella'], ['Santiago de Compostela', 'Santiago']);

  it('is never auto: two settlements bearing the name are ambiguous', () => {
    expect(decide('Santiago', [chile, compostela]).kind).toBe('ambiguous');
    expect(decide('Santiago', [chile]).kind).toBe('auto');
    // A qualifier naming a country takes only that country's candidate (*Iacobopoli Chiliae*).
    expect(decide('Santiago', [chile, compostela], 'CL')).toMatchObject({ kind: 'auto', candidate: { wikidata: 'Q2887' } });
  });

  it('resolves to ambiguous in the gazetteer, unless a curated row names one place', () => {
    const t = new Gazetteer([], new Set(['Santiago']));
    expect(resolveForm(t, 'Santiago')).toBe('ambiguous');
    const curated = PLACE_ROWS.some((r) => 'Santiago' in r.forms);
    if (!curated) expect([null, 'ambiguous']).toContain(resolveForm(g, 'Santiago'));
    // *Iacobopoli* names Santiago de Chile only by its curated row, which quotes the line (AAS 80 (1988) 147).
    expect(PLACE_ROWS.find((r) => 'Iacobopoli' in r.forms)?.id).toBe('santiago-chile');
    // Every form the queue holds as ambiguous resolves to ambiguous; every other form it holds, to none.
    for (const r of review) expect(resolveForm(g, r.form), r.form).toBe(r.reason === 'ambiguous' ? 'ambiguous' : null);
  });

  it('declines a Latin name to its nominatives', () => {
    expect(nominatives('Varsaviae')).toContain('Varsavia');
    expect(nominatives('Monachii')).toContain('Monachium');
    expect(nominatives('Mexicopoli')).toContain('Mexicopolis');
    expect(nominatives('Bruxellis')).toContain('Bruxellae');
    expect(nominatives('Olisipone')).toContain('Olisipo');
    expect(nominatives('Coloniae Agrippinae')).toContain('Colonia Agrippina');
  });
});

describe('the review queue', () => {
  it('holds no form the gazetteer resolves, and only forms the reader reads', () => {
    for (const r of review) {
      expect(g.byForm.has(r.form), r.form).toBe(false);
      expect(readForms.has(r.form), r.form).toBe(true);
    }
  });

  it('with the gazetteer, accounts for every form the reader reads', () => {
    for (const f of readForms) expect(g.byForm.has(f) || review.some((r) => r.form === f), f).toBe(true);
  });
});

describe('the curated rows (liveness)', () => {
  it('quote, for every form, a line the reader reads that form from', () => {
    for (const row of PLACE_ROWS) for (const [form, quote] of Object.entries(row.forms)) {
      expect(readForms.has(form), `${row.id}: ${form} is read nowhere`).toBe(true);
      const ref = /^(\S+ [\dI-]+ \(\d{4}\) \d+):/u.exec(quote)?.[1];
      expect(ref, `${row.id}: ${form}: ${quote}`).toBeDefined();
      expect((byRef.get(ref!) ?? []).some((e) => formsOf(e).includes(form)), `${row.id}: ${quote}`).toBe(true);
    }
  });

  it('give every form they name to their own entry', () => {
    for (const row of PLACE_ROWS) {
      const e = g.get(row.id) as GazetteerEntry;
      expect(e.wikidata, row.id).toBe(row.wikidata);
      expect(e.status, row.id).toBe('reviewed');
      for (const form of Object.keys(row.forms)) expect(resolveForm(g, form), form).toBe(row.id);
    }
  });

  it('override only lines that still read the form they set aside, to a place the gazetteer has', () => {
    for (const o of PLACE_OVERRIDES) {
      const e = entryAt(/^(\S+ [\dI-]+ \(\d{4}\) \d+):/u.exec(o.quote)![1]!);
      expect(overrideKeyOf(e), o.key).toBe(o.key);
      expect(formsOf(e), o.key).toEqual([o.printed]);
      expect(g.has(o.place), o.place).toBe(true);
    }
  });

  it('name each qualifier by a form that prints it', () => {
    for (const [q, { quote }] of Object.entries(PLACE_QUALIFIERS)) {
      expect(readForms.has(quote), quote).toBe(true);
      expect(quote.endsWith(q), quote).toBe(true);
    }
  });
});

describe('resolveReading', () => {
  const at = (ref: string) => entryAt(ref);
  const resolved = (ref: string) => { const e = at(ref); return resolveReading(g, readings.get(placeKey(e))!, e); };

  it('gives the override\'s place to a line printing *(Romae)* after a prison outside Rome', () => {
    expect(resolved('AAS 111 (2019) 693')).toMatchObject({ kind: 'place', id: 'velletri', printed: 'Romae', override: '2019:693' });
    expect(resolved('AAS 114 (2022) 563')).toMatchObject({ kind: 'place', id: 'civitavecchia', printed: 'Romae', override: '2022:563' });
  });

  it('collapses a country and a city within it to the city (AAS 63 (1971) 14)', () => {
    expect(resolved('AAS 63 (1971) 14')).toMatchObject({ kind: 'place', id: 'manila', printed: 'Manilensi', collapsed: ['Insulis Philippinis', 'Manilensi'] });
  });

  it('gives the site a line names beside the city it was near (*apud*)', () => {
    expect(resolved('AAS 77 (1985) 37')).toMatchObject({ kind: 'place', id: 'kehrsatz', printed: 'Kehrsatz' });
    expect(resolved('AAS 74 (1982) 1241')).toMatchObject({ kind: 'place', id: 'concesio', printed: 'Concesii' });
  });

  it('keeps two places that are two', () => {
    expect(resolved('AAS 71 (1979) 206')).toMatchObject({ kind: 'two-places', printed: ['Mexicopoli', 'Oaxacae'] });
    expect(resolved('AAS 71 (1979) 1175').kind).toBe('two-places');
  });

  it('resolves a single reading through the gazetteer, marking a city after *apud* near', () => {
    expect(resolved('AAS 12 (1920) 223')).toMatchObject({ kind: 'place', id: 'st-peters-basilica' });
    const ars = all.find((e) => (readings.get(placeKey(e)) as PlaceReading | undefined)?.printed === 'Ars')!;
    const r = resolveReading(g, readings.get(placeKey(ars))!, ars);
    if (r.kind === 'place') expect(r.near).toBe(true);
  });
});
