import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { applyWithAngelus, withoutPostCreationEnrichment } from '../src/acta/with-angelus.js';
import { WITH_ANGELUS, type WithAngelusRow } from '../src/acta/curation.js';
import type { DocumentRecord } from '../src/types.js';

const doc = (over: Partial<DocumentRecord> = {}): DocumentRecord => ({
  id: 'mag:franciscus-i/discourse-address-2016-09-17', title: 'Ad Legatos', idStatus: 'provisional', genre: 'discourse-address',
  issuerId: 'rp:franciscus-i', issuerType: 'pope', date: '2016-09-17',
  acta: { series: 'AAS', volume: 108, year: 2016, page: 1105 }, source: { url: null, shelf: 'aas/2016', retrieved: '2026-09-12' },
  ...over,
});
const row: WithAngelusRow = { documentId: 'mag:franciscus-i/discourse-address-2016-09-17', evidence: 'x' };

describe('applyWithAngelus', () => {
  it('adds with-angelus to the record the row names, at its AAS reference, before sourceGenreLabel', () => {
    const d = doc({ sourceGenreLabel: 'aas' } as Partial<DocumentRecord>);
    expect(applyWithAngelus([d], { 'AAS:108:1105': row })).toEqual(['mag:franciscus-i/discourse-address-2016-09-17']);
    expect(d.characteristics).toEqual(['with-angelus']);
    expect(Object.keys(d).indexOf('characteristics')).toBeLessThan(Object.keys(d).indexOf('sourceGenreLabel'));
  });

  it('throws on a stale row: no such record, another reference, or a genre that may not bear it', () => {
    expect(() => applyWithAngelus([], { 'AAS:108:1105': row })).toThrow(/no record/);
    expect(() => applyWithAngelus([doc()], { 'AAS:108:1106': row })).toThrow(/cites AAS:108:1105/);
    expect(() => applyWithAngelus([doc({ genre: 'angelus' })], { 'AAS:108:1105': row })).toThrow(/genre angelus/);
  });
});

describe('withoutPostCreationEnrichment', () => {
  it('gives back the record as the creator made it: the marker off, and the field with it where none is left', () => {
    const created = doc();
    const harvested = doc();
    applyWithAngelus([harvested], { 'AAS:108:1105': row });
    expect(withoutPostCreationEnrichment(harvested)).toEqual(created);
    expect(harvested.characteristics).toEqual(['with-angelus']);   // the record itself is not touched
  });

  it('keeps the other characteristics, and returns a record without the marker unchanged', () => {
    const d = doc({ characteristics: ['other', 'with-angelus'] });
    expect(withoutPostCreationEnrichment(d).characteristics).toEqual(['other']);
    const plain = doc();
    expect(withoutPostCreationEnrichment(plain)).toBe(plain);
  });
});

describe('the harvested with-angelus marker', () => {
  const docs = readdirSync('data/documents').filter((f) => f.endsWith('.json'))
    .flatMap((f) => JSON.parse(readFileSync(`data/documents/${f}`, 'utf8')) as DocumentRecord[]);
  const marked = docs.filter((d) => d.characteristics?.includes('with-angelus'));

  it('stands on exactly the records WITH_ANGELUS names, each an address or a homily', () => {
    expect(marked.map((d) => d.id).sort()).toEqual(Object.values(WITH_ANGELUS).map((r) => r.documentId).sort());
    expect(marked).toHaveLength(19);
    for (const d of marked) expect(['discourse-address', 'homily'], d.id).toContain(d.genre);
  });

  it('quotes in every row the store text that shows the prayer, with its page', () => {
    for (const [key, r] of Object.entries(WITH_ANGELUS)) {
      expect(r.evidence, key).toMatch(/Angelus|Regina Caeli/);
      expect(r.evidence, key).toMatch(/\bp\. \d+/);
    }
  });
});
