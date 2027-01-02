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
    expect(() => applyWithAngelus([doc({ characteristics: {} as unknown as string[] })], { 'AAS:108:1105': row })).toThrow(/not an array/);
  });
});

describe('withoutPostCreationEnrichment', () => {
  it('gives back the record as the creator made it: the marker off, and the field with it where none is left', () => {
    const created = doc();
    const harvested = doc();
    applyWithAngelus([harvested], { 'AAS:108:1105': row });
    expect(withoutPostCreationEnrichment(harvested, { 'AAS:108:1105': row })).toEqual(created);
    expect(harvested.characteristics).toEqual(['with-angelus']);   // the record itself is not touched
  });

  it('keeps the other characteristics, and returns a record without the marker unchanged', () => {
    const d = doc({ characteristics: ['other', 'with-angelus'] });
    expect(withoutPostCreationEnrichment(d, { 'AAS:108:1105': row }).characteristics).toEqual(['other']);
    const plain = doc();
    expect(withoutPostCreationEnrichment(plain, { 'AAS:108:1105': row })).toBe(plain);
  });

  it('strips the marker only where the table names the record\'s reference: elsewhere it stays a field difference (review, PR #87 round 3)', () => {
    const stray = doc({ characteristics: ['with-angelus'] });
    expect(withoutPostCreationEnrichment(stray, { 'AAS:108:1106': row })).toBe(stray);
    expect(withoutPostCreationEnrichment(doc({ acta: undefined, characteristics: ['with-angelus'] }), { 'AAS:108:1105': row }).characteristics).toEqual(['with-angelus']);
    // The real table: a record at a reference WITH_ANGELUS does not name keeps its marker.
    const elsewhere = doc({ acta: { series: 'AAS', volume: 108, year: 2016, page: 9999 }, characteristics: ['with-angelus'] });
    expect(Object.hasOwn(WITH_ANGELUS, 'AAS:108:9999')).toBe(false);
    expect(withoutPostCreationEnrichment(elsewhere)).toBe(elsewhere);
    const [key, r] = Object.entries(WITH_ANGELUS)[0]!;
    const [, vol, pg] = key.split(':');
    const listed = doc({ id: r.documentId, acta: { series: 'AAS', volume: Number(vol), year: 1963, page: Number(pg) }, characteristics: ['with-angelus'] });
    expect(withoutPostCreationEnrichment(listed).characteristics).toBeUndefined();
  });

  it('leaves a characteristics field that is not an array as it is', () => {
    const bad = doc({ characteristics: {} as unknown as string[] });
    expect(withoutPostCreationEnrichment(bad, { 'AAS:108:1105': row })).toBe(bad);
  });
});

describe('the harvested with-angelus marker', () => {
  const docs = readdirSync('data/documents').filter((f) => f.endsWith('.json'))
    .flatMap((f) => JSON.parse(readFileSync(`data/documents/${f}`, 'utf8')) as DocumentRecord[]);
  const marked = docs.filter((d) => d.characteristics?.includes('with-angelus'));

  it('stands on exactly the records WITH_ANGELUS names, each an address or a homily', () => {
    expect(marked.map((d) => d.id).sort()).toEqual(Object.values(WITH_ANGELUS).map((r) => r.documentId).sort());
    expect(marked).toHaveLength(21);
    for (const d of marked) expect(['discourse-address', 'homily'], d.id).toContain(d.genre);
  });

  it('quotes in every row the store text that shows the prayer, with its page', () => {
    for (const [key, r] of Object.entries(WITH_ANGELUS)) {
      expect(r.evidence, key).toMatch(/Angelus|Regina Caeli/);
      expect(r.evidence, key).toMatch(/\bp\. \d+/);
    }
  });
});
