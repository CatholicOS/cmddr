import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { applyPlaces, decide } from '../src/places/apply.js';
import { Gazetteer, loadGazetteer, resolveVenues, venueCandidates, type GazetteerEntry } from '../src/places/gazetteer.js';
import { ACTA_REPRINTS, ACTA_SHARED_PAGES } from '../src/acta/curation.js';
import { actaTitle } from '../src/acta/create.js';
import type { ActaEntry } from '../src/acta/index.js';
import type { DocumentRecord } from '../src/types.js';

const place = (wikidata: string, label: string, country: string, forms: string[], extra: Partial<GazetteerEntry> = {}): GazetteerEntry =>
  ({ wikidata, label, country, forms, status: 'reviewed', ...extra });
const g = new Gazetteer([
  ['puebla', place('Q125293', 'Puebla', 'MX', ['Puebla'])],
  ['monterrey', place('Q81033', 'Monterrey', 'MX', ['Monterrey'])],
  ['bern', place('Q70', 'Bern', 'CH', ['Bernam'])],
  ['ourem', place('Q917400', 'Ourém', 'PT', ['Ourém'])],
  ['fatima', place('Q273446', 'Fátima', 'PT', ['Fatima'], { within: 'ourem' })],
], new Set(['Santiago']));

/** An index entry of AAS 71 (1979), as the parser gives one. */
const entry = (page: number, description: string, over: Partial<ActaEntry> = {}): ActaEntry => ({
  series: 'AAS', volume: 71, year: 1979, page, pope: 'Ioannes Paulus PP. II', category: 'HOMILIAE',
  date: '1979-01-28', incipit: null, quoted: false, toponym: null, description, raw: `» » ${description} ${page}`, ...over,
});
/** A record citing AAS `volume` (`year`) `page`. */
const doc = (page: number, genre = 'homily', over: Partial<DocumentRecord> = {}): DocumentRecord => ({
  id: `mag:ioannes-paulus-ii/${genre}-1979-01-28-${page}`, title: 'Homilia', idStatus: 'provisional', genre,
  issuerId: 'rp:ioannes-paulus-ii', issuerType: 'pope', date: '1979-01-28',
  acta: { series: 'AAS', volume: 71, year: 1979, page }, source: { url: null, shelf: 'aas/1979', retrieved: '2026-09-12' },
  ...over,
});

describe('applyPlaces', () => {
  it('gives a homily the place its index line prints', () => {
    const d = doc(100);
    const r = applyPlaces([d], [entry(100, 'In urbe Puebla habita homilia')], g);
    expect(d.place).toEqual({ id: 'puebla', printed: 'Puebla', source: 'aas-index' });
    expect(r.placed).toBe(1);
  });

  it('gives a record of any other genre no place', () => {
    const d = doc(100, 'apostolic-letter');
    const r = applyPlaces([d], [entry(100, 'In urbe Puebla habita homilia', { category: 'LITTERAE APOSTOLICAE' })], g);
    expect(d.place).toBeUndefined();
    expect(r.placed).toBe(0);
  });

  it('changes no other field of the record', () => {
    const d = doc(100);
    const before = structuredClone(d);
    applyPlaces([d], [entry(100, 'In urbe Puebla habita homilia')], g);
    const { place: _p, ...after } = d;
    expect(after).toEqual(before);
  });

  it('marks a place read after apud near, and counts it', () => {
    const d = doc(100, 'discourse-address');
    const r = applyPlaces([d], [entry(100, 'Ad iuvenes, apud Bernam', { category: 'ALLOCUTIONES' })], g);
    expect(d.place).toEqual({ id: 'bern', printed: 'Bernam', source: 'aas-index', near: true });
    expect(r.near).toBe(1);
  });

  it('lists an unresolved form and gives no place', () => {
    const d = doc(100);
    const r = applyPlaces([d], [entry(100, 'In urbe Atlantide habita homilia')], g);
    expect(d.place).toBeUndefined();
    expect(r.unresolved).toEqual([{ id: d.id, printed: 'Atlantide' }]);
  });

  describe('Review Focus 4: a record with two index entries', () => {
    it('gives no place where the entry and its further page (alsoPages) read different places, and lists it', () => {
      const d = doc(100);
      const r = applyPlaces([d], [
        entry(100, 'In urbe Puebla habita homilia'),
        entry(300, 'In urbe Monterrey habita homilia', { alsoPages: [100] }),
      ], g);
      expect(d.place).toBeUndefined();
      expect(r.conflicting).toEqual([d.id]);
    });

    it('gives no place where a reprint ACTA_REPRINTS ties to the record reads another place, and lists it', () => {
      // AAS 108 (2016) 25 reprints AAS 107 (2015) 1325 (ACTA_REPRINTS).
      expect(ACTA_REPRINTS['AAS:108:25']?.citationOf).toBe('AAS:107:1325');
      const d = doc(1325, 'discourse-address', { acta: { series: 'AAS', volume: 107, year: 2015, page: 1325 } });
      const r = applyPlaces([d], [
        entry(1325, 'In urbe Puebla habita allocutio', { volume: 107, year: 2015, category: 'ALLOCUTIONES' }),
        entry(25, 'In urbe Monterrey habita allocutio', { volume: 108, year: 2016, category: 'ALLOCUTIONES' }),
      ], g);
      expect(d.place).toBeUndefined();
      expect(r.conflicting).toEqual([d.id]);
    });

    it('gives the place where both entries read the same place', () => {
      const d = doc(100);
      const r = applyPlaces([d], [
        entry(100, 'In urbe Puebla habita homilia'),
        entry(300, 'In urbe Puebla habita homilia', { alsoPages: [100] }),
      ], g);
      expect(d.place).toEqual({ id: 'puebla', printed: 'Puebla', source: 'aas-index' });
      expect(r.conflicting).toEqual([]);
    });

    it('takes, of two uncarried entries agreeing on the place, the earlier in index order, whichever cites the page itself', () => {
      const d = doc(100);
      applyPlaces([d], [
        entry(300, 'In aëroportu urbis Puebla habita homilia', { alsoPages: [100] }),
        entry(100, 'In urbe Puebla habita homilia'),
      ], g);
      expect(d.place).toEqual({ id: 'puebla', printed: 'Puebla', venue: 'in aëroportu', source: 'aas-index' });
    });
  });
});

describe('applyPlaces: the withheld paths', () => {
  it('lists an ambiguous form (two places share it) and gives no place', () => {
    const d = doc(100);
    const r = applyPlaces([d], [entry(100, 'In urbe Santiago habita homilia')], g);
    expect(d.place).toBeUndefined();
    expect(r.ambiguous).toEqual([{ id: d.id, printed: 'Santiago' }]);
  });

  it('lists a line naming two places and gives no place', () => {
    const d = doc(100);
    const r = applyPlaces([d], [entry(100, 'In urbe Puebla habita homilia, deinde in urbe Monterrey')], g);
    expect(d.place).toBeUndefined();
    expect(r.twoPlaces).toEqual([{ id: d.id, printed: ['Puebla', 'Monterrey'] }]);
  });

  it('holds a place beside a reading that does not resolve as conflicting', () => {
    const d = doc(100);
    const r = applyPlaces([d], [
      entry(100, 'In urbe Puebla habita homilia'),
      entry(300, 'In urbe Atlantide habita homilia', { alsoPages: [100] }),
    ], g);
    expect(d.place).toBeUndefined();
    expect(r.conflicting).toEqual([d.id]);
    expect(r.unresolved).toEqual([]);
  });

  it('gives the more specific of two places one within the other (Fatima within Ourém, spec §7a)', () => {
    const d = doc(100);
    const r = applyPlaces([d], [
      entry(300, 'In urbe Ourém habita homilia', { alsoPages: [100] }),
      entry(100, 'In urbe Fatima habita homilia'),
    ], g);
    expect(d.place).toEqual({ id: 'fatima', printed: 'Fatima', source: 'aas-index' });
    expect(r.conflicting).toEqual([]);
  });

  it('prefers, of two entries agreeing on the place, the uncarried reading, then index order (decide)', () => {
    const carried = { kind: 'place', id: 'puebla', printed: 'Puebla', carried: true } as const;
    const own = { kind: 'place', id: 'puebla', printed: 'Pueblae', venue: 'in seminario' } as const;
    const also = { kind: 'place', id: 'puebla', printed: 'Puebla urbe' } as const;
    expect(decide(g, [carried, own])).toEqual({ kind: 'place', place: own });
    expect(decide(g, [carried, own, also])).toEqual({ kind: 'place', place: own });
    expect(decide(g, [also, own])).toEqual({ kind: 'place', place: also });
    // Every reading carried: the first in index order.
    const carried2 = { ...carried, printed: 'Pueblae' };
    expect(decide(g, [carried, carried2])).toEqual({ kind: 'place', place: carried });
  });

  it('takes, of two entries on the record\'s page, the one of its date', () => {
    const d = doc(100);
    applyPlaces([d], [
      entry(100, 'In urbe Monterrey habita homilia', { date: '1979-01-27' }),
      entry(100, 'In urbe Puebla habita homilia'),
    ], g);
    expect(d.place).toEqual({ id: 'puebla', printed: 'Puebla', source: 'aas-index' });
  });

  it('reads both entries of one page and day where the page is not curated as shared: one act the index lists twice', () => {
    const d = doc(100);
    applyPlaces([d], [
      entry(100, 'In visitatione pastorali. In Missa'),
      entry(100, 'In urbe Puebla habita homilia', { category: 'ITINERA APOSTOLICA, VISITATIONES PASTORALES, VISITATIONES, ITINERA' }),
    ], g);
    expect(d.place?.id).toBe('puebla');
  });

  describe('two acts of one day on one page (ACTA_SHARED_PAGES)', () => {
    // AAS 71 (1979) 920 is a curated shared page.
    expect(ACTA_SHARED_PAGES['AAS:71:920']).toBeDefined();
    const a = entry(920, 'In urbe Puebla habita homilia');
    const b = entry(920, 'Ad sacerdotes');
    it('gives the record its own entry\'s place, told by its title, and never the other act\'s', () => {
      const da = doc(920, 'homily', { title: actaTitle(a) });
      const db = doc(920, 'homily', { id: 'mag:ioannes-paulus-ii/homily-1979-01-28-2', title: actaTitle(b) });
      const r = applyPlaces([da, db], [a, b], g);
      expect(da.place?.id).toBe('puebla');
      expect(db.place).toBeUndefined();
      expect(r.sharedPage).toEqual([]);
    });
    it('withholds the place where no title tells the entries apart, and lists the record', () => {
      const d = doc(920, 'homily', { title: 'Omelia' });
      const r = applyPlaces([d], [a, b], g);
      expect(d.place).toBeUndefined();
      expect(r.sharedPage).toEqual([d.id]);
    });
  });
});

describe('applyPlaces: the venue rule beside the conflict check (review, PR #87 round 3)', () => {
  const vg = new Gazetteer([
    ['bologna', place('Q1891', 'Bologna', 'IT', ['Bononiae'])],
    ['lima', place('Q2868', 'Lima', 'PE', ['Limae'])],
  ], new Set(['Laci']));
  const address = (description: string): ActaEntry => entry(100, description, { category: 'ALLOCUTIONES' });

  it('gives every candidate of a line to resolveVenues, not the first', () => {
    const e = address('Ad Auctoritates in Palatio Gubernationis Limae et in Platea Maiore Bononiae');
    expect(resolveVenues(vg, e).map((r) => r.id)).toEqual(['lima', 'bologna']);
    expect(venueCandidates(vg, address('Ad Auctoritates in Palatio Gubernationis Laci et in Platea Maiore Bononiae')).map((c) => [c.printed, c.resolves]))
      .toEqual([['Laci', 'ambiguous'], ['Bononiae', 'bologna']]);
  });

  it('leaves unplaced, as conflicting, a line whose venue candidates resolve to two different places', () => {
    const d = doc(100, 'discourse-address');
    const r = applyPlaces([d], [address('Ad Auctoritates in Palatio Gubernationis Limae et in Platea Maiore Bononiae')], vg);
    expect(d.place).toBeUndefined();
    expect(r.conflicting).toEqual([d.id]);
    expect(r.placed).toBe(0);
  });

  it('places a line by a later candidate where the earlier is a form the gazetteer does not resolve', () => {
    const d = doc(100, 'discourse-address');
    applyPlaces([d], [address('Ad Auctoritates in Palatio Gubernationis Laci et in Platea Maiore Bononiae')], vg);
    expect(d.place).toEqual({ id: 'bologna', printed: 'Bononiae', source: 'aas-index', venue: 'in Platea Maiore' });
  });
});

describe('the harvested place field', () => {
  const real = loadGazetteer();
  const docs = readdirSync('data/documents').filter((f) => f.endsWith('.json'))
    .flatMap((f) => JSON.parse(readFileSync(`data/documents/${f}`, 'utf8')) as DocumentRecord[]);
  const placed = docs.filter((d) => d.place !== undefined);

  it('stands only on homilies, addresses and Angelus addresses from the index, on common declarations from their text or their vatican.va page, and on homilies from vatican.va, each naming a gazetteer place', () => {
    expect(placed.length).toBeGreaterThan(0);
    for (const d of placed) {
      // A common declaration's from its text, or from its vatican.va page where the Acta print none (homilies cross-match spec §8.2).
      if (d.genre === 'common-declaration') expect(['acta-text', 'vatican.va'], d.id).toContain(d.place!.source);
      // The homilies cross-match's place from the shelf title (spec §5.5), on a homily the index gave none.
      else if (d.place!.source === 'vatican.va') expect(d.genre, d.id).toBe('homily');
      else {
        expect(['homily', 'discourse-address', 'angelus'], d.id).toContain(d.genre);
        expect(d.place!.source, d.id).toBe('aas-index');
      }
      expect(real.has(d.place!.id), d.id).toBe(true);
    }
  });

  const at = (volume: number, page: number) => placed.filter((d) => d.acta?.series === 'AAS' && d.acta.volume === volume && d.acta.page === page);

  it('gives AAS 83 (1991) 652, at the tomb of St Alphonsus, Pagani itself, not near it (PLACE_OVERRIDES)', () => {
    expect(at(83, 652).map((d) => d.place)).toEqual([{ id: 'pagani', printed: 'Luceriam Alfaternam', source: 'aas-index' }]);
  });

  it('gives Palexpo its commune, Le Grand-Saconnex, not near Geneva (AAS 110 (2018) 1003; owner ruling 2026-12-27)', () => {
    expect(at(110, 1003).map((d) => d.place)).toEqual([{ id: 'le-grand-saconnex', printed: 'Palexpo Genevae', source: 'aas-index' }]);
  });

  it('gives the address to the workers of Malta Cottonera, where vatican.va places it (AAS 83 (1991) 59; owner ruling 2026-12-27)', () => {
    expect(at(83, 59).map((d) => d.place)).toEqual([{ id: 'cottonera', printed: 'Melitae', source: 'aas-index' }]);
  });

  it('places the city closing a building phrase where the line reads no other form and the city is a gazetteer form (resolveVenues)', () => {
    expect(at(109, 1102).map((d) => [d.id, d.place])).toEqual([[
      'mag:franciscus-i/angelus-2017-10-01', { id: 'bologna', printed: 'Bononiae', source: 'aas-index', venue: 'in Platea Maiore' },
    ]]);
    expect(at(110, 311).map((d) => d.place)).toEqual([{ id: 'lima', printed: 'Limae', source: 'aas-index', venue: 'in Palatio Gubernationis' }]);
  });

  it('leaves the lines the reader already reads as they were: the venue rule is a fallback only', () => {
    // The ten lines the rule, applied beside the reader, would have turned into two places (venues-and-angelus-marker spec §2).
    // 73:329 (Manilae, in aedibus publicae Universitatis) and 77:405 (Terrae Novae, in templo sanctuario S. Ioannis Baptistae)
    // have records only since the sub-heading rule: the reader's Manilae and Terrae Novae, as at Pisa.
    const keep: Array<[number, number, string | undefined]> = [
      [63, 12, undefined], [71, 250, 'apostolic-palace'], [73, 329, 'manila'], [74, 1006, 'geneva'], [77, 405, 'newfoundland'],
      [80, 390, 'lublin'], [82, 286, 'pisa'], [109, 1085, 'cartagena'], [109, 633, 'genoa'], [116, 724, 'vatican-gardens'],
    ];
    const all = docs.filter((d) => d.acta?.series === 'AAS');
    for (const [v, pg, id] of keep) {
      for (const d of all.filter((x) => x.acta!.volume === v && x.acta!.page === pg)) expect(d.place?.id, `${v}:${pg}`).toBe(id);
    }
  });

  it('gives a non-place genitive no place (AAS 61 (1969) 578, *… Reipublicae Praesidis habita*)', () => {
    expect(docs.filter((d) => d.acta?.series === 'AAS' && d.acta.volume === 61 && d.acta.page === 578).map((d) => d.place)).toEqual(
      docs.filter((d) => d.acta?.series === 'AAS' && d.acta.volume === 61 && d.acta.page === 578).map(() => undefined));
    expect(resolveVenues(real, { incipit: null, quoted: false, description: 'In Aedibus Excellentissimi Viri Ugandensis Reipublicae Praesidis habita', category: 'ALLOCUTIONES', raw: '' })).toEqual([]);
  });

  it('gives AAS 63 (1971) 81, the Mass at the airport, Colombo, from the line before (PLACE_OVERRIDES)', () => {
    expect(at(63, 81).map((d) => [d.id, d.place])).toEqual([[
      'mag:paulus-vi/homily-1970-12-04-2',
      { id: 'colombo', printed: 'Colombo', source: 'aas-index', venue: 'in aëroportu', carried: true },
    ]]);
  });
});
