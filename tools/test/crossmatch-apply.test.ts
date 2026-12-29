import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { applyHomilyJoins, withoutHomilyJoin, type Withheld } from '../src/crossmatch/apply.js';
import { joinHomilies } from '../src/crossmatch/join.js';
import { HOMILIES_RETRIEVED, type ShelfHomily } from '../src/crossmatch/shelf.js';
import { reapplyPlaces } from '../src/places/apply.js';
import { loadActaIndexes } from '../src/acta/join.js';
import { loadGazetteer, type GazetteerEntry } from '../src/places/gazetteer.js';
import { checkDocuments } from '../src/validate/invariants.js';
import type { DocumentPlace, DocumentRecord } from '../src/types.js';

const JP2 = 'rp:ioannes-paulus-ii';
const BASE = 'https://www.vatican.va/content/john-paul-ii';

const g = new Map<string, GazetteerEntry>([
  ['krakow', { wikidata: 'Q31487', label: 'Kraków', country: 'PL', forms: ['Cracoviae'], shelfNames: ['Cracovia'], status: 'reviewed' }],
  ['warsaw', { wikidata: 'Q270', label: 'Warsaw', country: 'PL', forms: ['Varsaviae'], shelfNames: ['Varsavia'], status: 'reviewed' }],
]);

let n = 0;
const item = (date: string, title: string, over: Partial<ShelfHomily> = {}): ShelfHomily => {
  n += 1;
  return {
    pageSlug: 'john-paul-ii', issuerId: JP2, year: date.slice(0, 4), title, heading: `${Number(date.slice(8))} giugno ${date.slice(0, 4)}, ${title}`,
    date, headingDate: date, slugDate: date,
    url: `${BASE}/it/homilies/${date.slice(0, 4)}/documents/hf_jp-ii_hom_${date.replace(/-/g, '')}_item-${n}.html`,
    languages: ['IT', 'PL'], ...over,
  };
};
const rec = (over: Partial<DocumentRecord> & { id: string; date: string }): DocumentRecord => ({
  title: over.id, idStatus: 'minted', genre: 'homily', issuerId: JP2, issuerType: 'pope',
  source: { url: null, shelf: `aas/${over.date.slice(0, 4)}`, retrieved: '2026-12-20' }, ...over,
});
const aas = (id: string, printed = id): DocumentPlace => ({ id, printed, source: 'aas-index' });
const none: Withheld = { unresolved: [], ambiguous: [], twoPlaces: [], conflicting: [], sharedPage: [] };

/** The paths at which two values differ, `a.b.c`; a key absent on one side differs. */
function diffPaths(a: unknown, b: unknown, at = ''): string[] {
  if (JSON.stringify(a) === JSON.stringify(b)) return [];
  if (a === null || b === null || typeof a !== 'object' || typeof b !== 'object' || Array.isArray(a) || Array.isArray(b)) return [at];
  const keys = [...new Set([...Object.keys(a), ...Object.keys(b)])].sort();
  return keys.flatMap((k) => diffPaths((a as Record<string, unknown>)[k], (b as Record<string, unknown>)[k], at ? `${at}.${k}` : k));
}

const SHELF_FIELDS = ['source.shelfUrl', 'source.shelfLanguages', 'source.shelfTitle', 'source.shelfRetrieved'];

describe('applyHomilyJoins (spec §5.5)', () => {
  it('writes only the shelf fields', () => {
    const single = item('1979-06-06', 'Santa Messa a Cracovia');
    const byUrl = item('1979-06-07', 'Santa Messa');
    const docs = [
      rec({ id: 'single', date: '1979-06-06' }),
      rec({ id: 'shelf', date: '1979-06-07', genre: 'homily', source: { url: byUrl.url, shelf: 'messages/x', retrieved: '2026-09-12', languages: ['IT'], alsoShelvedAs: ['speeches'] } }),
      rec({ id: 'untouched', date: '1979-06-08' }),
    ];
    const before = structuredClone(docs);
    const r = joinHomilies([single, byUrl], docs, [], g, {});
    expect(r.joins.map((j) => [j.record.id, j.by])).toEqual([['single', 'single'], ['shelf', 'url']]);
    expect(applyHomilyJoins(r, HOMILIES_RETRIEVED, none)).toEqual({ written: 2, placesAdded: 1 });

    expect(diffPaths(before[0], docs[0])).toEqual(['place', 'source.alsoShelvedAs', ...SHELF_FIELDS].sort());
    expect(docs[0]!.source).toMatchObject({
      url: null, shelf: 'aas/1979', retrieved: '2026-12-20', alsoShelvedAs: ['homilies'],
      shelfUrl: single.url, shelfLanguages: ['IT', 'PL'], shelfTitle: single.heading, shelfRetrieved: HOMILIES_RETRIEVED,
    });
    expect(docs[0]!.place).toEqual({ id: 'krakow', printed: 'Cracovia', source: 'vatican.va' });
    // A url join keeps its url and gains no shelfUrl: only `homilies`, sorted into its alsoShelvedAs.
    expect(diffPaths(before[1], docs[1])).toEqual(['source.alsoShelvedAs']);
    expect(docs[1]!.source!.alsoShelvedAs).toEqual(['homilies', 'speeches']);
    expect(docs[2]).toEqual(before[2]);

    // Applied again, nothing changes: `homilies` is added once.
    const once = structuredClone(docs);
    applyHomilyJoins(r, HOMILIES_RETRIEVED, none);
    expect(docs).toEqual(once);
  });

  it('never replaces or overrides a withheld Acta place (Review Focus 5)', () => {
    const krakow = item('1979-06-06', 'Santa Messa a Cracovia');
    const two = item('1979-06-09', 'Santa Messa a Varsavia');
    const conflicting = item('1979-06-10', 'Santa Messa a Varsavia');
    const docs = [
      rec({ id: 'placed', date: '1979-06-06', place: aas('warsaw', 'Varsaviae') }),
      rec({ id: 'two', date: '1979-06-09' }),
      rec({ id: 'conflicting', date: '1979-06-10' }),
    ];
    const r = joinHomilies([krakow, two, conflicting], docs, [], g, {});
    expect(r.joins).toHaveLength(3);
    // The disagreement is reported by the join, and the Acta's place stays.
    expect(r.placeDisagreements.map((d) => [d.record.id, d.shelfPlace])).toEqual([['placed', 'krakow']]);
    const withheld: Withheld = { ...none, twoPlaces: [{ id: 'two', printed: ['Varsaviae', 'Cracoviae'] }], conflicting: ['conflicting'] };
    expect(applyHomilyJoins(r, HOMILIES_RETRIEVED, withheld)).toEqual({ written: 3, placesAdded: 0 });
    expect(docs[0]!.place).toEqual(aas('warsaw', 'Varsaviae'));
    expect(docs[1]!.place).toBeUndefined();
    expect(docs[2]!.place).toBeUndefined();
  });

  it('is undone by withoutHomilyJoin, for the reports that compare the creator with the data', () => {
    const it1 = item('1979-06-06', 'Santa Messa a Cracovia');
    const created = rec({ id: 'born', date: '1979-06-06' });
    const docs = [structuredClone(created)];
    applyHomilyJoins(joinHomilies([it1], docs, [], g, {}), HOMILIES_RETRIEVED, none);
    // The place is the places' to set aside (the reports already do); the shelf fields and `homilies` go.
    const { place: _p, ...unplaced } = docs[0]!;
    expect(withoutHomilyJoin(unplaced as DocumentRecord)).toEqual(created);
    expect(withoutHomilyJoin(created)).toBe(created);
    // A `homilies` the join did not write with a page (a ruling's, a url join's) stays.
    const ruled = rec({ id: 'r', date: '1968-06-30', source: { url: null, shelf: 'aas/1968', retrieved: 'x', alsoShelvedAs: ['homilies'] } });
    expect(withoutHomilyJoin(ruled)).toBe(ruled);
  });

  it('is refused by invariant 26 on another genre', () => {
    const genres = JSON.parse(readFileSync('data/genres.json', 'utf8'));
    const vv = (genre: string): DocumentRecord => rec({ id: `mag:ioannes-paulus-ii/${genre}-1979-06-06`, date: '1979-06-06', genre, place: { id: 'krakow', printed: 'Cracovia', source: 'vatican.va' } });
    const rule26 = (d: DocumentRecord) => checkDocuments([d], genres, [], [], new Set(['krakow'])).filter((v) => v.rule === 26);
    expect(rule26(vv('discourse-address')).map((v) => v.message)).toEqual([expect.stringMatching(/vatican\.va/)]);
    expect(rule26(vv('angelus'))).toHaveLength(1);
    expect(rule26(vv('homily'))).toEqual([]);
    expect(rule26({ ...vv('common-declaration'), coSignatories: [{ name: 'X', label: 'X', office: 'X', body: 'X' }] } as DocumentRecord)).toEqual([]);
  });

  it('is refused by invariant 29 where the shelf fields do not stand together, or stand without homilies', () => {
    const genres = JSON.parse(readFileSync('data/genres.json', 'utf8'));
    const src = (extra: Record<string, unknown>) => rec({ id: 'mag:ioannes-paulus-ii/homily-1979-06-06', date: '1979-06-06', source: { url: null, shelf: 'aas/1979', retrieved: '2026-12-20', ...extra } as DocumentRecord['source'] });
    const rule29 = (d: DocumentRecord) => checkDocuments([d], genres).filter((v) => v.rule === 29);
    const all = { shelfUrl: `${BASE}/it/x.html`, shelfLanguages: ['IT'], shelfTitle: 'Santa Messa', shelfRetrieved: HOMILIES_RETRIEVED };
    expect(rule29(src({ ...all, alsoShelvedAs: ['homilies'] }))).toEqual([]);
    expect(rule29(src({ alsoShelvedAs: ['homilies'] }))).toEqual([]);
    expect(rule29(src({ ...all }))).toHaveLength(1);
    const { shelfTitle: _t, ...three } = all;
    expect(rule29(src({ ...three, alsoShelvedAs: ['homilies'] }))).toHaveLength(1);
  });
});

describe('on the registry', () => {
  const everything = readdirSync('data/documents').filter((f) => f.endsWith('.json'))
    .flatMap((f) => JSON.parse(readFileSync(`data/documents/${f}`, 'utf8')) as DocumentRecord[]);
  const byId = new Map(everything.map((d) => [d.id, d]));

  it("adds homilies to the Consecrated Life records' alsoShelvedAs, keeping their url", () => {
    // The eleven Francis files on messages/consecrated_life that the homilies shelf also lists (homilies/{year}/documents/).
    // John Paul II's nine are messages, not on his homilies shelf; Francis's 2023 is a message.
    const years = [2014, 2015, 2016, 2017, 2018, 2019, 2020, 2021, 2022, 2024, 2025];
    const ids = years.map((y) => `mag:franciscus-i/world-day-for-consecrated-life-${y}`);
    const shelved = everything.filter((d) => d.id.includes('/world-day-for-consecrated-life-') && d.source?.alsoShelvedAs?.includes('homilies')).map((d) => d.id).sort();
    expect(shelved).toEqual(ids);
    for (const id of ids) {
      const s = byId.get(id)!.source!;
      expect(s.shelf, id).toBe('messages/consecrated_life');
      expect(s.url, id).toMatch(/^https:\/\/www\.vatican\.va\/content\/francesco\/it\/messages\/consecrated_life\/documents\//);
      expect(s.retrieved, id).toBe('2026-09-12');
      expect(byId.get(id)!.place, id).toBeUndefined();
    }
    // Ten join by their page's file name (url) and gain no shelfUrl. 2019's homilies page is another file
    // (`omelia-vitaconsacrata`, the messages shelf's `omelia-vita-consacrata`): it joins as the day's one homily, and carries the page.
    expect(ids.filter((id) => byId.get(id)!.source!.shelfUrl !== undefined)).toEqual(['mag:franciscus-i/world-day-for-consecrated-life-2019']);
    expect(byId.get('mag:franciscus-i/world-day-for-consecrated-life-2019')!.source!.shelfUrl)
      .toBe('https://www.vatican.va/content/francesco/it/homilies/2019/documents/papa-francesco_20190202_omelia-vitaconsacrata.html');
  });

  it('keeps the additivity check: a vatican.va place survives reapplyPlaces, and the drift is empty', () => {
    const entries = [...loadActaIndexes().parsed.values()].flatMap((p) => p.entries);
    const gz = loadGazetteer();
    const vv = everything.filter((d) => d.place?.source === 'vatican.va');
    expect(vv.length).toBeGreaterThan(0);
    const { bare, drift } = reapplyPlaces(everything, entries, gz);
    expect(drift).toEqual([]);
    for (const d of vv) expect(bare.find((b) => b.id === d.id)!.place).toEqual(d.place);
  }, 120_000);
});
