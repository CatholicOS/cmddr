import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { applyPlaces } from '../src/places/apply.js';
import { Gazetteer, loadGazetteer, type GazetteerEntry } from '../src/places/gazetteer.js';
import { ACTA_REPRINTS } from '../src/acta/curation.js';
import type { ActaEntry } from '../src/acta/index.js';
import type { DocumentRecord } from '../src/types.js';

const place = (wikidata: string, label: string, country: string, forms: string[], extra: Partial<GazetteerEntry> = {}): GazetteerEntry =>
  ({ wikidata, label, country, forms, status: 'reviewed', ...extra });
const g = new Gazetteer([
  ['puebla', place('Q125293', 'Puebla', 'MX', ['Puebla'])],
  ['monterrey', place('Q81033', 'Monterrey', 'MX', ['Monterrey'])],
  ['bern', place('Q70', 'Bern', 'CH', ['Bernam'])],
]);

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
  });
});

describe('the harvested place field', () => {
  const real = loadGazetteer();
  const docs = readdirSync('data/documents').filter((f) => f.endsWith('.json'))
    .flatMap((f) => JSON.parse(readFileSync(`data/documents/${f}`, 'utf8')) as DocumentRecord[]);
  const placed = docs.filter((d) => d.place !== undefined);

  it('stands only on homilies and addresses, each naming a gazetteer place', () => {
    expect(placed.length).toBeGreaterThan(0);
    for (const d of placed) {
      expect(['homily', 'discourse-address'], d.id).toContain(d.genre);
      expect(real.has(d.place!.id), d.id).toBe(true);
      expect(d.place!.source).toBe('aas-index');
    }
  });
});
