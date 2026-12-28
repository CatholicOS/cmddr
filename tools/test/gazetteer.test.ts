import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import { Gazetteer, formStatus, loadGazetteer, resolveForm, resolveReading, liesWithin, REVIEW_PATH, type GazetteerEntry, type ReviewItem } from '../src/places/gazetteer.js';
import { PLACE_OVERRIDES, PLACE_QUALIFIERS, PLACE_ROWS, SHELF_NAME_ROWS, overrideKeyOf } from '../src/places/curation.js';
import { decide, nominatives, type Candidate } from '../src/places/wikidata.js';
import { entryText, placeKey, placesForEntries, placeText, readPlaceForms, type PlaceReading } from '../src/places/read.js';
import { citeRef, loadActaIndexes } from '../src/acta/join.js';
import { ACTA_COMMON_DECLARATIONS } from '../src/acta/curation.js';
import type { ActaEntry } from '../src/acta/index.js';

const g = loadGazetteer();
const review = (JSON.parse(readFileSync(REVIEW_PATH, 'utf8')) as { forms: ReviewItem[] }).forms;

const { parsed } = loadActaIndexes();
const all = [...parsed.values()].flatMap((p) => p.entries);
const readings = placesForEntries(all);
/** Every form each entry reads: its reading's, or a two-places line's forms. */
const formsOf = (e: ActaEntry): string[] => {
  const r = readings.get(placeKey(e));
  return r === undefined ? [] : r === 'two-places' ? readPlaceForms(placeText(e)).forms.map((f) => f.printed) : [r.printed];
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

describe('the shelf names (homilies cross-match)', () => {
  it('gives each place its Italian and English names for the shelf titles', () => {
    expect(g.get('warsaw')!.shelfNames).toEqual(expect.arrayContaining(['Varsavia', 'Warsaw']));
    expect(g.get('st-peters-square')!.shelfNames).toContain('Piazza San Pietro');
    expect(g.get('st-peters-basilica')!.shelfNames).toEqual(expect.arrayContaining(['Basilica Vaticana', 'Basilica di San Pietro']));
    for (const [id, e] of g) if (e.shelfNames !== undefined) expect(e.shelfNames, id).toEqual([...new Set(e.shelfNames)].sort());
  });

  it('names a place whose Wikidata name is language-neutral (mul), leaving none without a name', () => {
    expect(g.get('baguio')!.shelfNames).toContain('Baguio');
    for (const [id, e] of g) expect(e.shelfNames, id).toBeDefined();
  });

  it('never reads a shelf name in the Acta', () => {
    expect(resolveForm(g, 'Varsavia')).toBeNull();
  });

  it('adds curated names only to entries the gazetteer has, each quoting its evidence', () => {
    for (const [id, row] of Object.entries(SHELF_NAME_ROWS)) {
      expect(g.get(id)?.shelfNames, id).toEqual(expect.arrayContaining(row.names));
      for (const n of row.names) expect(row.evidence, `${id}: ${n}`).toContain(n);
    }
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
    // A real shared printed form: *Laci* (AAS 78 (1986) 553) bears the Latin name of Lago, Latsch and Laeken, and no
    // curated row names one, so it resolves to no place.
    const laci = review.find((r) => r.form === 'Laci')!;
    expect(laci.reason).toBe('ambiguous');
    expect(laci.candidates.filter((c) => c.settlement && c.matched === 'la').length).toBeGreaterThan(1);
    expect(PLACE_ROWS.some((r) => 'Laci' in r.forms)).toBe(false);
    expect(resolveForm(g, 'Laci')).toBe('ambiguous');
    // *Sumaré* names several Brazilian places and stays ambiguous as a form; only its one line's override gives it a place.
    expect(resolveForm(g, 'Sumaré')).toBe('ambiguous');
    expect(PLACE_OVERRIDES.find((o) => o.printed === 'Sumaré')?.key).toBe('2013:697');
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

describe('the Task 2 review rulings', () => {
  it('gives *Riesii, in Italia* (AAS 78 (1986) 247, 15 June 1985) Riese Pio X, not the Sicilian Riesi', () => {
    expect(resolveForm(g, 'Riesii, in Italia')).toBe('riese-pio-x');
    expect(g.get('riese-pio-x')!.wikidata).toBe('Q46787');
    expect([...g.values()].some((e) => e.wikidata === 'Q477653')).toBe(false);
  });

  it('gives a line naming a city (*in urbe Panama*) the city, the bare *Panamae* the country', () => {
    expect(resolveForm(g, 'Panama')).toBe('panama-city');
    expect(resolveForm(g, 'Panamae')).toBe('panama');
    expect(g.get('panama')!.level).toBe('country');
  });

  it('gives no country-level entry a form some line prints after *in urbe* (but Hong Kong, a city that is its own territory, left for the owner)', () => {
    const cityStates = new Set(['hong-kong']);
    for (const [id, e] of g) {
      if (e.level !== 'country' || cityStates.has(id)) continue;
      for (const f of e.forms) for (const x of all) {
        if (formsOf(x).includes(f)) expect(placeText(x), `${id}: ${f}`).not.toMatch(new RegExp(`\\b[Uu]rbe\\s+(?:«\\s*)?${f.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')}\\b`, 'u'));
      }
    }
  });

  it('gives *Luceriam Alfaternam* Pagani and *Faleriis in Italia* Civita Castellana', () => {
    expect(resolveForm(g, 'Luceriam Alfaternam')).toBe('pagani');
    expect(resolveForm(g, 'Faleriis in Italia')).toBe('civita-castellana');
  });

  it('records a form the evidence bar resolved inside a reviewed entry as auto', () => {
    expect(g.get('london')!.status).toBe('reviewed');
    expect(formStatus(g, 'Londinii')).toBe('auto');
    expect(formStatus(g, 'Vestmonasteriensi')).toBe('reviewed');
    for (const e of g.values()) for (const f of e.autoForms ?? []) {
      expect(e.forms, f).toContain(f);
      expect(PLACE_ROWS.some((r) => f in r.forms), f).toBe(false);
    }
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
  it('quote, for every form, a line the reader reads that form from, or the dating line of a common declaration that prints it', () => {
    // A common declaration's place is read from its own text (TEXT_PLACE_GENRES): its row names the place and quotes the form.
    const declared = Object.values(ACTA_COMMON_DECLARATIONS).filter((r) => r.place !== undefined);
    for (const row of PLACE_ROWS) for (const [form, quote] of Object.entries(row.forms)) {
      const fromText = declared.filter((r) => r.place!.id === row.id && r.place!.printed === form);
      if (fromText.length > 0 && !readForms.has(form)) {
        for (const r of fromText) expect(r.evidence, `${row.id}: ${form}`).toContain(form);
        continue;
      }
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
      const ref = /^(\S+ [\dI-]+ \(\d{4}\) \d+):/u.exec(o.quote)![1]!;
      const e = o.printed !== null ? entryAt(ref) : (() => {
        const es = (byRef.get(ref) ?? []).filter((x) => entryText(x) === o.quote.slice(ref.length + 2));
        expect(es, ref).toHaveLength(1);
        return es[0]!;
      })();
      expect(overrideKeyOf(e), o.key).toBe(o.key);
      expect(formsOf(e), o.key).toEqual(o.printed === null ? [] : [o.printed]);
      // A line reading no place: the row says what it gives, from the line before, which still prints that
      // form, and which the note quotes as it stands in the index (AAS v (year) page: 'line'). The line before
      // may be reached over lines of the same day that read no place either (AAS 63 (1971) 52, over 51).
      if (o.printed === null) {
        expect(o.from, o.key).toBeDefined();
        let i = all.indexOf(e) - 1;
        while (i > 0 && formsOf(all[i]!).length === 0 && all[i]!.date === e.date && all[i]!.volume === e.volume) i -= 1;
        const before = all[i]!;
        expect(before.date, `${o.key}: the line before is of the same day`).toBe(e.date);
        // The line before in the same volume's index, never the last line of the volume before.
        expect([before.series, before.volume, before.part, before.year], `${o.key}: the line before is in its volume`)
          .toEqual([e.series, e.volume, e.part, e.year]);
        expect(formsOf(before), `${o.key}: the line before`).toEqual([o.from]);
        // The quote closes at an apostrophe before punctuation or the end, so one inside it (*de' Liguori*) does not end it.
        const q = /(\S+ [\dI-]+ \(\d{4}\) \d+): '(.+?)'(?=[.,;:)]|$)/u.exec(o.note);
        expect(q, `${o.key}: the note quotes the line before`).not.toBeNull();
        expect(q![1], o.key).toBe(citeRef(before));
        expect(entryText(before), o.key).toBe(q![2]);
      }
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
    const glasgow = all.find((e) => (readings.get(placeKey(e)) as PlaceReading | undefined)?.printed === 'Glasguam');
    expect(glasgow).toBeDefined();
    expect(resolveReading(g, readings.get(placeKey(glasgow!))!, glasgow!)).toMatchObject({ kind: 'place', id: 'glasgow', near: true });
  });
  it('lets an override give the site itself after *apud*, without near (AAS 79 (1987) 317, Ars)', () => {
    const ars = all.find((e) => (readings.get(placeKey(e)) as PlaceReading | undefined)?.printed === 'Ars');
    expect(ars).toBeDefined();
    const r = resolveReading(g, readings.get(placeKey(ars!))!, ars!);
    expect(r).toMatchObject({ kind: 'place', id: 'ars-sur-formans', override: '1987:317' });
    expect(r).not.toHaveProperty('near');
  });
});
