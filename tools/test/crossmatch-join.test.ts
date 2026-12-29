import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import {
  joinHomilies, shelfKey, releasableLine, shelfTitlePlaces, isHomilyTitle, joinDate, type PlacedHold,
} from '../src/crossmatch/join.js';
import { HOMILY_SHELF_JOINS, type ShelfJoinRow } from '../src/crossmatch/curation.js';
import { loadHomilyShelves, type ShelfHomily } from '../src/crossmatch/shelf.js';
import { loadGazetteer, type GazetteerEntry } from '../src/places/gazetteer.js';
import { itineraClass } from '../src/acta/address.js';
import type { ActaEntry } from '../src/acta/index.js';
import type { DocumentRecord, DocumentPlace } from '../src/types.js';

const JP2 = 'rp:ioannes-paulus-ii';
const BASE = 'https://www.vatican.va/content/john-paul-ii';

const place = (id: string, printed = id): DocumentPlace => ({ id, printed, source: 'aas-index' });

const g = new Map<string, GazetteerEntry>([
  ['krakow', { wikidata: 'Q31487', label: 'Kraków', country: 'PL', forms: ['Cracoviae'], shelfNames: ['Cracovia', 'Kraków'], status: 'reviewed' }],
  ['warsaw', { wikidata: 'Q270', label: 'Warsaw', country: 'PL', forms: ['Varsaviae'], shelfNames: ['Varsavia', 'Warsaw'], status: 'reviewed' }],
  ['davao', { wikidata: 'Q1004', label: 'Davao City', country: 'PH', forms: ['Davaoënsi'], shelfNames: ['Davao'], status: 'auto' }],
  ['vatican-city', { wikidata: 'Q237', label: 'Vatican City', country: 'VA', forms: ['Civitate Vaticana'], shelfNames: ['Città del Vaticano'], status: 'reviewed' }],
  ['valencia', { wikidata: 'Q8818', label: 'Valencia', country: 'ES', forms: ['Valentiae'], shelfNames: ['Valencia'], status: 'reviewed' }],
  ['madrid', { wikidata: 'Q2807', label: 'Madrid', country: 'ES', forms: ['Matriti'], shelfNames: ['Madrid'], status: 'reviewed' }],
  ['czestochowa', { wikidata: 'Q132', label: 'Częstochowa', country: 'PL', forms: [], shelfNames: ['Czestochowa', 'Częstochowa'], status: 'reviewed' }],
  ['lodz', { wikidata: 'Q580', label: 'Łódź', country: 'PL', forms: [], shelfNames: ['Łódź'], status: 'reviewed' }],
  ['st-peters-basilica', { wikidata: 'Q12512', label: "St. Peter's Basilica", country: 'VA', within: 'vatican-city', forms: ['Basilica Vaticana'], shelfNames: ['Basilica Vaticana', 'Basilica di San Pietro'], status: 'reviewed' }],
]);

let n = 0;
const item = (over: Partial<ShelfHomily> & { date: string }): ShelfHomily => {
  n += 1;
  const slug = over.date.replace(/-/g, '');
  return {
    pageSlug: 'john-paul-ii', issuerId: JP2, year: over.date.slice(0, 4), title: 'Santa Messa', heading: over.title ?? 'Santa Messa',
    headingDate: over.date, slugDate: over.date,
    url: `${BASE}/it/homilies/${over.date.slice(0, 4)}/documents/hf_jp-ii_hom_${slug}_item-${n}.html`,
    languages: ['IT'], ...over,
  };
};
const rec = (over: Partial<DocumentRecord> & { id: string; date: string }): DocumentRecord => ({
  title: over.id, idStatus: 'minted', genre: 'homily', issuerId: JP2, issuerType: 'pope',
  source: { url: null, shelf: `aas/${over.date.slice(0, 4)}`, retrieved: '2026-12-20' }, ...over,
});
const entry = (over: Partial<ActaEntry>): ActaEntry => ({
  series: 'AAS', volume: 73, year: 1981, page: 100, pope: 'Ioannes Paulus II',
  category: 'ITINERA APOSTOLICA', date: '1981-02-17',
  incipit: null, quoted: false, toponym: null, description: 'Beatificationis ritu',
  raw: '17 Feb. Beatificationis ritu . . . 100', ...over,
});
const hold = (over: Partial<ActaEntry>, p?: DocumentPlace): PlacedHold => ({
  entry: entry(over), reason: 'itinera-rule', candidates: [], note: 'rite-only', ...(p ? { place: p } : {}),
});

describe('shelfTitlePlaces', () => {
  it('reads a place in the title, folding case and accents, whole words only', () => {
    expect(shelfTitlePlaces('Santa Messa a Cracovia', g)).toEqual(['krakow']);
    expect(shelfTitlePlaces('SANTA MESSA A CRACOVIA', g)).toEqual(['krakow']);
    expect(shelfTitlePlaces('Visita alla Citta del Vaticano', g)).toEqual(['vatican-city']);
    expect(shelfTitlePlaces('Santa Messa a Cracoviana', g)).toEqual([]);
  });
  it('takes the longest name first and drops a name inside it', () => {
    const g2 = new Map(g);
    g2.set('pietro', { wikidata: 'Q0', label: 'Pietro', country: 'IT', forms: [], shelfNames: ['San Pietro'], status: 'auto' });
    expect(shelfTitlePlaces('Santa Messa nella Basilica di San Pietro', g2)).toEqual(['st-peters-basilica']);
  });
  it("never reads Pavia's Basilica di San Pietro in Ciel d'Oro as St Peter's", () => {
    const real = loadGazetteer();
    for (const t of [
      "Celebrazione dei Vespri nella Basilica di San Pietro in Ciel d'Oro",
      'Visita Pastorale a Pavia: Celebrazione della Parola (Basilica di San Pietro in Ciel d’Oro, 20 giugno 2026)',
    ]) expect(shelfTitlePlaces(t, real), t).not.toContain('st-peters-basilica');
    expect(shelfTitlePlaces('Santa Messa nella Basilica di San Pietro', real)).toEqual(['st-peters-basilica']);
  });
});

describe("shelfTitlePlaces: the owner's rulings of 2026-12-29 on three misreadings (R5)", () => {
  const real = loadGazetteer();
  it("never reads a saint's epithet as the place", () => {
    expect(shelfTitlePlaces("Proclamazione di Santa Teresa d'Avila Dottore della Chiesa", real)).not.toContain('avila');
    expect(shelfTitlePlaces("Santa Messa di Canonizzazione del Beato Giovanni d'Avila", real)).not.toContain('avila');
    expect(shelfTitlePlaces('Canonizzazione del Beato Crispino da Viterbo', real)).not.toContain('viterbo');
    expect(shelfTitlePlaces('Santa Messa a Viterbo', real)).toEqual(['viterbo']);
    expect(shelfTitlePlaces('Santa Messa ad Avila', real)).toEqual(['avila']);
    // After *di* only the curated epithets: the act's own place still reads.
    expect(shelfTitlePlaces('Festa della Beata Vergine di Lourdes', real)).not.toContain('lourdes');
    expect(shelfTitlePlaces('Celebrazione delle Lodi nella Chiesa della Missione di San Fernando di Los Angeles', real)).toContain('los-angeles');
  });
  it('never reads the prayer of the Rosary as Rosario, Argentina', () => {
    expect(shelfTitlePlaces('Rosario per la pace (6 ottobre 2024)', real)).not.toContain('rosario');
    expect(shelfTitlePlaces('Santa Messa a Rosario', real)).toEqual(['rosario']);
  });
  it('never reads the Mexican colonia «Patria Nueva» as Cologne', () => {
    expect(shelfTitlePlaces('Liturgia della Parola nella Colonia «Patria Nueva» a Tuxtla Gutiérrez (Messico)', real)).toEqual(['tuxtla-gutierrez']);
    expect(shelfTitlePlaces('Viaggio Apostolico a Colonia in occasione della XX Giornata Mondiale della Gioventù', real)).toEqual(['cologne']);
  });
  it('folds the letters NFD leaves alone: Lodz is Łódź', () => {
    expect(shelfTitlePlaces('Viaggio Apostolico in Polonia: Messa a Lodz con la prima comunione di molti bambini', real)).toContain('lodz');
  });
  it('never reads the Basilica di San Paolo as São Paulo', () => {
    for (const t of [
      "Conclusione dell'ottavario di Preghiera per l'Unità dei Cristiani nella Basilica di San Paolo",
      "Santa Messa nella Basilica di San Paolo a conclusione dell'Ottavario per l'Unità dei Cristiani",
    ]) expect(shelfTitlePlaces(t, real), t).not.toContain('sao-paulo');
    expect(shelfTitlePlaces('Santa Messa a San Paolo', real)).toEqual(['sao-paulo']);
  });
});

describe('isHomilyTitle', () => {
  it('marks the Mass and the homily, not the greeting', () => {
    for (const t of ['Omelia del Santo Padre', 'Santa Messa per i giovani', 'Celebrazione eucaristica', 'Concelebrazione Eucaristica', 'Divina Liturgia', 'Celebrazione dei Vespri'])
      expect(isHomilyTitle(t), t).toBe(true);
    expect(isHomilyTitle('Saluto ai fedeli in piazza')).toBe(false);
  });
});

describe('shelfKey and the join date', () => {
  it('drops the pope and language so every language link shares a key', () => {
    const a = `${BASE}/it/homilies/1980/documents/hf_jp-ii_hom_19800701_giovani.html`;
    const b = `${BASE}/pt/homilies/1980/documents/hf_jp-ii_hom_19800701_giovani.html`;
    expect(shelfKey(a)).toBe('homilies/1980/documents/hf_jp-ii_hom_19800701_giovani.html');
    expect(shelfKey(b)).toBe(shelfKey(a));
  });
  it('takes the URL date where the heading prints an impossible (future) one', () => {
    expect(joinDate(item({ date: '2109-06-16', headingDate: '2109-06-16', slugDate: '2019-06-16' }))).toBe('2019-06-16');
    expect(joinDate(item({ date: '2019-06-15', headingDate: '2019-06-15', slugDate: '2019-06-16' }))).toBe('2019-06-15');
  });
});

describe('joinHomilies', () => {
  it('joins the one homily of the day', () => {
    const r = joinHomilies([item({ date: '1981-02-17' })], [rec({ id: 'a', date: '1981-02-17' })], [], g, {});
    expect(r.joins.map((j) => [j.record.id, j.by])).toEqual([['a', 'single']]);
  });

  it('decides two homilies of one day by place, never swaps them', () => {
    const docs = [
      rec({ id: 'mass-krakow', date: '1979-06-10', place: place('krakow', 'Cracoviae') }),
      rec({ id: 'mass-warsaw', date: '1979-06-10', place: place('warsaw', 'Varsaviae') }),
    ];
    const w = item({ date: '1979-06-10', title: 'Santa Messa a Varsavia' });
    const k = item({ date: '1979-06-10', title: 'Santa Messa a Cracovia' });
    const r = joinHomilies([w, k], docs, [], g, {});
    expect(r.joins.map((j) => [j.item.title, j.record.id, j.by])).toEqual([
      ['Santa Messa a Varsavia', 'mass-warsaw', 'place'],
      ['Santa Messa a Cracovia', 'mass-krakow', 'place'],
    ]);
    expect(r.joins[0]!.place).toEqual({ id: 'warsaw', printed: 'Varsavia' });
    expect(r.ambiguous).toEqual([]);

    const none = joinHomilies([item({ date: '1979-06-10', title: 'Santa Messa' }), item({ date: '1979-06-10', title: 'Omelia' })], docs, [], g, {});
    expect(none.joins).toEqual([]);
    expect(none.ambiguous).toHaveLength(2);
    expect(none.ambiguous[0]!.candidates.map((d) => d.id)).toEqual(['mass-krakow', 'mass-warsaw']);

    // A journey title naming the country as well: the city decides, the country matches no one candidate.
    const gp = new Map(g);
    gp.set('poland', { wikidata: 'Q36', label: 'Poland', country: 'PL', forms: [], shelfNames: ['Polonia'], status: 'reviewed', level: 'country' });
    const j = joinHomilies([item({ date: '1979-06-10', title: 'Viaggio Apostolico in Polonia: Santa Messa a Cracovia' })], docs, [], gp, {});
    expect(j.joins.map((x) => [x.record.id, x.place?.id])).toEqual([['mass-krakow', 'krakow']]);
    const only = joinHomilies([item({ date: '1979-06-10', title: 'Viaggio Apostolico in Polonia: Santa Messa' })], docs, [], gp, {});
    expect(only.joins).toEqual([]);
    expect(only.ambiguous).toHaveLength(1);
  });

  it('never joins a day off by itself', () => {
    const docs = [rec({ id: 'davao', date: '1981-02-19' })];
    const it20 = item({ date: '1981-02-20', title: 'Santa Messa a Davao' });
    const r = joinHomilies([it20], docs, [], g, {});
    expect(r.joins).toEqual([]);
    expect(r.dayOff.map((d) => [d.item.url, d.records.map((x) => x.id)])).toEqual([[it20.url, ['davao']]]);

    const rows: Record<string, ShelfJoinRow> = { [shelfKey(it20.url)]: { action: 'join', recordId: 'davao', evidence: 'both sides quoted' } };
    const c = joinHomilies([it20], docs, [], g, rows);
    expect(c.joins.map((j) => [j.record.id, j.by])).toEqual([['davao', 'curated']]);
    expect(c.joins[0]!.record.date).toBe('1981-02-19');
    expect(c.dayOff).toEqual([]);
  });

  it('removes a forbidden record from the candidates, and marks a not-homily item', () => {
    const docs = [rec({ id: 'a', date: '1981-02-17' })];
    const i1 = item({ date: '1981-02-17' });
    const forbid = joinHomilies([i1], docs, [], g, { [shelfKey(i1.url)]: { action: 'forbid', recordId: 'a', evidence: 'x' } });
    expect(forbid.joins).toEqual([]);
    expect(forbid.unmatched).toEqual([i1]);
    const nh = joinHomilies([i1], docs, [], g, { [shelfKey(i1.url)]: { action: 'not-homily', evidence: 'x' } });
    expect(nh.joins).toEqual([]);
    expect(nh.notHomily).toEqual([i1]);
  });

  it("files another genre's same-day record as filed otherwise", () => {
    const docs = [rec({ id: 'addr', date: '1981-02-17', genre: 'discourse-address' })];
    const r = joinHomilies([item({ date: '1981-02-17' })], docs, [], g, {});
    expect(r.joins).toEqual([]);
    expect(r.filedOtherwise.map((f) => f.records.map((d) => d.id))).toEqual([['addr']]);
  });

  it('files otherwise only for an address or a listed-twice line, never another genre (§5.3a)', () => {
    const i1 = item({ date: '1981-02-17' });
    const letter = joinHomilies([i1], [rec({ id: 'letter', date: '1981-02-17', genre: 'apostolic-letter' })], [], g, {});
    expect(letter.filedOtherwise).toEqual([]);
    expect(letter.unmatched).toEqual([i1]);
    const bullOff = joinHomilies([i1], [rec({ id: 'bull', date: '1981-02-17', genre: 'papal-bull' }), rec({ id: 'h', date: '1981-02-16' })], [], g, {});
    expect(bullOff.dayOff.map((d) => d.records.map((x) => x.id))).toEqual([['h']]);

    const twice: PlacedHold = { entry: entry({ description: 'Allocutio ad episcopos' }), reason: 'listed-twice', candidates: [], note: '' };
    const lt = joinHomilies([i1], [], [twice], g, {});
    expect(lt.filedOtherwise).toEqual([{ item: i1, records: [], holds: [twice] }]);
  });

  it('offers the held line before filing otherwise: a rite-only line and an address on one day still release', () => {
    const i1 = item({ date: '1981-02-17', title: 'Santa Messa a Cracovia' });
    const h = hold({});
    const r = joinHomilies([i1], [rec({ id: 'addr', date: '1981-02-17', genre: 'discourse-address' })], [h], g, {});
    expect(r.releasable).toEqual([{ item: i1, hold: h }]);
    expect(r.filedOtherwise).toEqual([]);
    // A contradicting place: not released, and then filed otherwise by the address.
    const c = joinHomilies([i1], [rec({ id: 'addr', date: '1981-02-17', genre: 'discourse-address' })], [hold({}, place('warsaw'))], g, {});
    expect(c.releasable).toEqual([]);
    expect(c.filedOtherwise.map((f) => f.records.map((d) => d.id))).toEqual([['addr']]);
  });

  it('joins one document listed twice once (Review Focus 2)', () => {
    const it1 = item({ date: '1981-02-17' });
    const pt = { ...it1, url: it1.url.replace('/it/', '/pt/'), languages: ['PT'] };
    const r = joinHomilies([it1, pt], [rec({ id: 'a', date: '1981-02-17' })], [], g, {});
    expect(r.joins).toHaveLength(1);
    expect(r.ambiguous).toEqual([]);
    expect(r.notHomily).toEqual([]);
    expect(r.sameDocument).toEqual([{ item: pt, as: it1 }]);
  });

  it('joins a shelf record by its URL and keeps its url (Review Focus 3)', () => {
    const i1 = item({ date: '1981-02-17' });
    const shelfRec = rec({ id: 'shelf', date: '1981-02-18', source: { url: i1.url, shelf: 'homilies', retrieved: '2026-01-01', languages: ['IT'] } });
    const r = joinHomilies([i1], [shelfRec, rec({ id: 'other', date: '1981-02-17' })], [], g, {});
    expect(r.joins.map((j) => [j.record.id, j.by])).toEqual([['shelf', 'url']]);
    expect(r.joins[0]!.record.source!.url).toBe(i1.url);
  });

  it("joins a shelf record filed on another of the pope's shelves by its page's file name (Review Focus 3: the Consecrated Life homilies)", () => {
    // vatican.va files Francis's Consecrated Life homilies twice: messages/consecrated_life/documents/{file} (the
    // record's url) and homilies/{year}/documents/{file} (the homilies shelf), the same file name in both.
    const FR = 'https://www.vatican.va/content/francesco';
    const file = 'papa-francesco_20140202_omelia-vita-consacrata.html';
    const i1 = item({ date: '2014-02-02', pageSlug: 'francesco', url: `${FR}/it/homilies/2014/documents/${file}` });
    const cl = rec({ id: 'cl', date: '2014-02-02', source: { url: `${FR}/it/messages/consecrated_life/documents/${file}`, shelf: 'messages/consecrated_life', retrieved: '2026-09-12', languages: ['IT'] } });
    const r = joinHomilies([i1], [cl, rec({ id: 'other', date: '2014-02-03' })], [], g, {});
    expect(r.joins.map((j) => [j.record.id, j.by])).toEqual([['cl', 'url']]);
    // Another pope's page of the same file name is not the item's.
    const elsewhere = rec({ id: 'cl', date: '2014-02-02', source: { url: `https://www.vatican.va/content/benedict-xvi/it/messages/consecrated_life/documents/${file}`, shelf: 'messages/consecrated_life', retrieved: '2026-09-12' } });
    expect(joinHomilies([i1], [elsewhere], [], g, {}).joins.map((j) => j.by)).toEqual(['single']);
    // The item's own page decides first: a record carrying it is the one joined, not the file name's.
    const own = rec({ id: 'own', date: '2014-02-05', source: { url: i1.url, shelf: 'homilies', retrieved: '2026-09-12' } });
    expect(joinHomilies([i1], [cl, own], [], g, {}).joins.map((j) => [j.record.id, j.by])).toEqual([['own', 'url']]);
  });

  it('releases a held line only on one-to-one corroboration', () => {
    const h = hold({});
    expect(itineraClass(h.entry)).toEqual({ unread: 'rite-only' });
    const i1 = item({ date: '1981-02-17', title: 'Santa Messa a Cracovia' });
    const one = joinHomilies([i1], [], [h], g, {});
    expect(one.releasable).toEqual([{ item: i1, hold: h }]);
    expect(one.unmatched).toEqual([]);

    const two = joinHomilies([item({ date: '1981-02-17' })], [], [hold({ page: 100 }), hold({ page: 101 })], g, {});
    expect(two.releasable).toEqual([]);
    expect(two.ambiguous).toHaveLength(1);
    expect(two.ambiguous[0]!.holds).toHaveLength(2);

    const contra = joinHomilies([i1], [], [hold({}, place('warsaw', 'Varsaviae'))], g, {});
    expect(contra.releasable).toEqual([]);
    expect(contra.joins).toEqual([]);

    const agree = joinHomilies([i1], [], [hold({}, place('krakow', 'Cracoviae'))], g, {});
    expect(agree.releasable).toHaveLength(1);

    // Several on the day: the place decides each pair it can.
    const k = item({ date: '1981-02-17', title: 'Santa Messa a Cracovia' });
    const w = item({ date: '1981-02-17', title: 'Santa Messa a Varsavia' });
    const hk = hold({ page: 100 }, place('krakow'));
    const hw = hold({ page: 101 }, place('warsaw'));
    const pair = joinHomilies([k, w], [], [hw, hk], g, {});
    expect(pair.releasable).toEqual([{ item: k, hold: hk }, { item: w, hold: hw }]);

    // An item left over once every line is paired falls through, never ambiguous with nothing to choose.
    const extra = item({ date: '1981-02-17', title: 'Santa Messa' });
    const left = joinHomilies([k, w, extra], [rec({ id: 'addr', date: '1981-02-17', genre: 'discourse-address' })], [hw, hk], g, {});
    expect(left.releasable).toHaveLength(2);
    expect(left.ambiguous).toEqual([]);
    expect(left.filedOtherwise.map((f) => f.item)).toEqual([extra]);
    const leftU = joinHomilies([k, w, extra], [], [hw, hk], g, {});
    expect(leftU.unmatched).toEqual([extra]);

    // A held line of another reason, or a line naming an address, is not homily-shaped.
    const addr = joinHomilies([i1], [], [hold({ description: 'Allocutio ad episcopos' })], g, {});
    expect(addr.releasable).toEqual([]);
    expect(addr.unmatched).toEqual([i1]);
  });

  it('joins a record once through the curated rows and the URL', () => {
    const a = item({ date: '1981-02-17' });
    const b = item({ date: '1981-02-17' });
    const docs = [rec({ id: 'r', date: '1981-02-17' })];
    const row = (recordId: string): ShelfJoinRow => ({ action: 'join', recordId, evidence: 'x' });
    // Two curated rows on one record: a curation error.
    expect(() => joinHomilies([a, b], docs, [], g, { [shelfKey(a.url)]: row('r'), [shelfKey(b.url)]: row('r') })).toThrow(/already joins/);
    // A curated row on a record whose shelfUrl is another item's page: that item is ambiguous, whatever the order.
    const withShelfUrl = [rec({ id: 'r', date: '1981-02-17', source: { url: null, shelf: 'aas/1981', retrieved: '2026-12-20', shelfUrl: a.url } as DocumentRecord['source'] })];
    for (const order of [[a, b], [b, a]]) {
      const res = joinHomilies(order, withShelfUrl, [], g, { [shelfKey(b.url)]: row('r') });
      expect(res.joins.map((j) => [j.item.url, j.by])).toEqual([[b.url, 'curated']]);
      expect(res.ambiguous.map((x) => [x.item.url, x.candidates.map((d) => d.id)])).toEqual([[a.url, ['r']]]);
    }
    // Two items whose pages one record carries (url and shelfUrl): the first joins, the second is ambiguous.
    const both = [rec({ id: 'r', date: '1981-02-17', source: { url: a.url, shelf: 'homilies', retrieved: '2026-12-20', shelfUrl: b.url } as DocumentRecord['source'] })];
    const two = joinHomilies([a, b], both, [], g, {});
    expect(two.joins.map((j) => [j.item.url, j.by])).toEqual([[a.url, 'url']]);
    expect(two.ambiguous.map((x) => x.item.url)).toEqual([b.url]);
  });

  it('joins a curated row only to a record of the item\'s pope within one day of its date', () => {
    const a = item({ date: '1981-02-17' });
    const row = { [shelfKey(a.url)]: { action: 'join' as const, recordId: 'r', evidence: 'x' } };
    expect(joinHomilies([a], [rec({ id: 'r', date: '1981-02-18' })], [], g, row).joins.map((j) => j.by)).toEqual(['curated']);
    expect(() => joinHomilies([a], [rec({ id: 'r', date: '1981-02-19' })], [], g, row)).toThrow(/within one day/);
    expect(() => joinHomilies([a], [rec({ id: 'r', date: '1981-02-17', issuerId: 'rp:paulus-vi' })], [], g, row)).toThrow(/another pope/);
  });

  it('joins a curated row to a homily record only', () => {
    const a = item({ date: '1981-02-17' });
    expect(() => joinHomilies([a], [rec({ id: 'addr', date: '1981-02-17', genre: 'discourse-address' })], [], g,
      { [shelfKey(a.url)]: { action: 'join', recordId: 'addr', evidence: 'x' } })).toThrow(/homily records only/);
  });

  it('chooses the homily among a homily and its greeting', () => {
    const greet = item({ date: '1981-02-17', title: 'Saluto ai fedeli in piazza' });
    const mass = item({ date: '1981-02-17', title: 'Santa Messa nella cattedrale' });
    const r = joinHomilies([greet, mass], [rec({ id: 'a', date: '1981-02-17' })], [], g, {});
    expect(r.joins.map((j) => [j.item.title, j.record.id])).toEqual([['Santa Messa nella cattedrale', 'a']]);
    expect(r.notHomily).toEqual([greet]);

    const both = joinHomilies([item({ date: '1981-02-17', title: 'Santa Messa I' }), item({ date: '1981-02-17', title: 'Santa Messa II' })],
      [rec({ id: 'a', date: '1981-02-17' })], [], g, {});
    expect(both.joins).toEqual([]);
    expect(both.ambiguous).toHaveLength(2);
  });

  it('reports an undated item, and reports a place disagreement on a join', () => {
    const u = item({ date: '1981-02-17' });
    const undated = { ...u, date: null, headingDate: null, slugDate: null };
    const r = joinHomilies([undated], [], [], g, {});
    expect(r.undated).toEqual([undated]);

    const d = joinHomilies([item({ date: '1981-02-17', title: 'Santa Messa a Varsavia' })],
      [rec({ id: 'a', date: '1981-02-17', place: place('krakow') })], [], g, {});
    expect(d.joins).toHaveLength(1);
    expect(d.placeDisagreements.map((p) => [p.record.id, p.shelfPlace])).toEqual([['a', 'warsaw']]);

    const within = joinHomilies([item({ date: '1981-02-17', title: 'Santa Messa nella Basilica Vaticana' })],
      [rec({ id: 'a', date: '1981-02-17', place: place('vatican-city') })], [], g, {});
    expect(within.placeDisagreements).toEqual([]);
  });
});

describe("joinHomilies: the owner's rulings of 2026-12-29", () => {
  it('releases only a held line that names the Mass', () => {
    const day = '1970-11-28';
    const lone = () => item({ date: day, title: 'Santa Messa' });
    const crowd = hold({ date: day, description: 'In aede Studiorum Universitatis, ad iuvenes Athenea frequentantes' });
    const noAct = hold({ date: day, description: 'In Manilensi aëronavium portu' });
    const rite = hold({ date: day, description: 'Ordinationis presbyteralis ritu' });
    const sacrum = hold({ date: day, year: 1967, page: 593, description: 'In Convalle Iriensi habita, cum Sacrum Beatissimus Pater perageret' });
    const toTheSick = hold({ date: day, description: 'Infirmis habita in paroeciali ecclesia, Beatissimo Patre Sacrum ibidem peragente' });
    expect(itineraClass(crowd.entry)).toEqual({ unread: 'crowd' });
    expect(itineraClass(noAct.entry)).toEqual({ unread: 'no-act' });
    expect(itineraClass(rite.entry)).toEqual({ unread: 'rite-only' });
    // A capitalised adjective is no Mass: the Sacred Heart, the Sacred College, a military order.
    const cor = hold({ date: day, description: 'In templo Sacro Cordi Iesu dicato' });
    const collegium = hold({ date: day, description: 'In aula, Sacro Collegio adstante' });
    const militar = hold({ date: day, description: 'In aedibus, Sacro Militari Ordini Hierosolymitano' });
    const corN = hold({ date: day, description: 'Ante Sacrum Cor Iesu' });
    for (const h of [cor, collegium, militar, corN]) expect(itineraClass(h.entry), h.entry.description!).toEqual({ unread: 'no-act' });
    for (const h of [crowd, noAct, toTheSick, cor, collegium, militar, corN]) {
      const i = lone();
      const r = joinHomilies([i], [], [h], g, {});
      expect(r.releasable, h.entry.description!).toEqual([]);
      expect(r.unmatched).toEqual([i]);
    }
    // A venue named Sacro or Sacrum names no Mass: Subiaco's Sacro Speco (the review of PR #91).
    const specus = hold({ date: day, description: 'In Sacro Specu Sublacensi' });
    expect(itineraClass(specus.entry)).toEqual({ unread: 'no-act' });
    for (const h of [specus, cor]) {
      const i = lone();
      expect(joinHomilies([i], [], [h], g, {}).releasable, h.entry.description!).toEqual([]);
    }
    // Sacrum or Sacro by a celebrating verb is not enough: the anniversary is what is celebrated, Sacro names the
    // venue (the review of PR #91). Only a curated row's own words release such a line (RELEASE_NAMES_THE_MASS).
    for (const description of ['In Sacro Specu Sublacensi anniversarium celebrantibus', 'Celebrantibus anniversarium in Sacro Specu Sublacensi', 'In cathedrali templo, Sacrum faciens']) {
      const i = lone();
      expect(joinHomilies([i], [], [hold({ date: day, description })], g, {}).releasable, description).toEqual([]);
    }
    // The curated lines: AAS 59 (1967) 593, Fátima, and AAS 63 (1971) 78, Hong Kong.
    const hongKong = hold({ date: day, year: 1971, page: 78, description: 'In urbe Hong Kong, in continenti asiatico, ad omnes qui Sacro a Summo Pontifice peracto intererant' });
    for (const h of [rite, sacrum, hongKong]) {
      const i = lone();
      expect(joinHomilies([i], [], [h], g, {}).releasable, h.entry.description!).toEqual([{ item: i, hold: h }]);
    }
  });

  it('lets a curated row release only a line whose words name no act (no-act), never another unread class', () => {
    // A crowd line at a curated page, printing the row's words, stays held: the row speaks for a no-act line only.
    const crowd = hold({ year: 1967, page: 593, description: 'Ad christifideles, cum Sacrum Beatissimus Pater perageret' });
    const c = itineraClass(crowd.entry);
    expect('unread' in c && c.unread).not.toBe('no-act');
    expect(releasableLine(crowd)).toBe(false);
  });

  it('stops where a curated row of the release quotes words its line does not print', () => {
    const moved = hold({ year: 1967, page: 593, description: 'In Convalle Iriensi habita' });
    expect(() => releasableLine(moved)).toThrow(/RELEASE_NAMES_THE_MASS '1967:593'/);
  });

  it('releases no line where another item of the day is left unjoined as ambiguous (§5.3: exactly one unjoined item; the review of PR #91)', () => {
    const day = '1981-02-17';
    // A is ambiguous between two records carrying its page; B has none: two unjoined items of the day, one line.
    const byPage = (i: ShelfHomily) => [1, 2].map((k) => rec({ id: `u${k}-${i.url}`, date: '1981-03-01', source: { url: i.url, shelf: 'aas/1981', retrieved: '2026-12-20' } }));
    const a = item({ date: day, title: 'Santa Messa' });
    const b = item({ date: day, title: 'Santa Messa' });
    const h = hold({});
    const r = joinHomilies([a, b], byPage(a), [h], g, {});
    expect(r.releasable).toEqual([]);
    expect(r.ambiguous.map((x) => x.item)).toEqual([a, b]);
    // The place pairs the line with B alone (A's title names another place): released.
    const aw = item({ date: day, title: 'Santa Messa a Varsavia' });
    const bk = item({ date: day, title: 'Santa Messa a Cracovia' });
    const hk = hold({}, place('krakow', 'Cracoviae'));
    const p = joinHomilies([aw, bk], byPage(aw), [hk], g, {});
    expect(p.releasable).toEqual([{ item: bk, hold: hk }]);
    expect(p.ambiguous.map((x) => x.item)).toEqual([aw]);
    // The line's place agreeing with the ambiguous item too: not unique, nothing released.
    const ak = item({ date: day, title: 'Santa Messa a Cracovia' });
    const q = joinHomilies([ak, bk], byPage(ak), [hk], g, {});
    expect(q.releasable).toEqual([]);
  });

  it('never joins an item whose heading and URL dates disagree', () => {
    const ash = item({ date: '2019-03-26', headingDate: '2019-03-26', slugDate: '2019-03-06', title: 'Santa Messa, benedizione e imposizione delle Ceneri' });
    const docs = [rec({ id: 'h26', date: '2019-03-26' }), rec({ id: 'h06', date: '2019-03-06' }), rec({ id: 'addr', date: '2019-03-06', genre: 'discourse-address' })];
    const held = [hold({ date: '2019-03-06' }), hold({ date: '2019-03-26' })];
    const r = joinHomilies([ash], docs, held, g, {});
    expect(r.joins).toEqual([]);
    expect(r.releasable).toEqual([]);
    expect(r.filedOtherwise).toEqual([]);
    expect(r.dateConflict.map((c) => [c.item, c.headingRecords.map((d) => d.id), c.slugRecords.map((d) => d.id)])).toEqual([[ash, ['h26'], ['h06']]]);
    const c = joinHomilies([ash], docs, held, g, { [shelfKey(ash.url)]: { action: 'join', recordId: 'h06', evidence: 'x' } });
    expect(c.joins.map((j) => [j.record.id, j.by])).toEqual([['h06', 'curated']]);
    expect(c.dateConflict).toEqual([]);
    // An impossible heading date still gives way to the URL's: no conflict.
    const future = item({ date: '2109-06-16', headingDate: '2109-06-16', slugDate: '2019-06-16' });
    const f = joinHomilies([future], [rec({ id: 'h', date: '2019-06-16' })], [], g, {});
    expect(f.joins.map((j) => j.record.id)).toEqual(['h']);
    expect(f.dateConflict).toEqual([]);
  });

  it('never lets the place turn an undecided title group into a join', () => {
    const czest = item({ date: '1987-06-13', title: 'Messa nella Cappella della Madonna, Czestochowa' });
    const lodzA = item({ date: '1987-06-13', title: 'Messa a Lodz con la prima comunione' });
    const culture = item({ date: '1987-06-13', title: 'Celebrazione della Parola con il mondo della cultura' });
    const docs = [rec({ id: 'warsaw-culture', date: '1987-06-13', place: place('warsaw', 'Varsaviae') })];
    const r = joinHomilies([czest, lodzA, culture], docs, [], g, {});
    expect(r.joins).toEqual([]);
    expect(r.notHomily).toEqual([]);
    // Łódź is read from the ASCII "Lodz" (fold maps ł to l), so it contradicts Warsaw too and falls through.
    expect(shelfTitlePlaces('Messa a Lodz', g)).toEqual(['lodz']);
    expect(r.unmatched).toEqual([czest, lodzA]);
    expect(r.ambiguous.map((a) => a.item)).toEqual([culture]);
    // Unread places: the title rule over the whole group marks two, and nothing joins.
    const g2 = new Map(g); g2.delete('lodz');
    const u = joinHomilies([czest, lodzA, culture], docs, [], g2, {});
    expect(u.joins).toEqual([]);
    expect(u.ambiguous.map((a) => a.item)).toEqual([lodzA, culture]);
    expect(u.unmatched).toEqual([czest]);
  });

  it('joins a released record to the item that released it, past the record its place contradicts (the final review)', () => {
    // The release pass: R is placed at Warsaw; Cracovia contradicts it, falls through, and releases the placeless line.
    const varsavia = item({ date: '1981-02-17', title: 'Santa Messa a Varsavia' });
    const cracovia = item({ date: '1981-02-17', title: 'Santa Messa a Cracovia' });
    const r = rec({ id: 'r', date: '1981-02-17', place: place('warsaw', 'Varsaviae') });
    const h = hold({});
    const first = joinHomilies([varsavia, cracovia], [r], [h], g, {});
    expect(first.joins.map((j) => [j.item, j.record.id])).toEqual([[varsavia, 'r']]);
    expect(first.releasable).toEqual([{ item: cracovia, hold: h }]);
    // The final pass: the released record q, placeless, stands beside R; the release names its item.
    const q = rec({ id: 'q', date: '1981-02-17' });
    const final = joinHomilies([varsavia, cracovia], [r, q], [], g, {}, new Map([[shelfKey(cracovia.url), 'q']]));
    expect(final.joins.map((j) => [j.item, j.record.id])).toEqual([[varsavia, 'r'], [cracovia, 'q']]);
    expect(final.ambiguous).toEqual([]);
    // A release naming no record of the run is an error, never a silent miss.
    expect(() => joinHomilies([cracovia], [r], [], g, {}, new Map([[shelfKey(cracovia.url), 'q']]))).toThrow(/names no record/);
  });

  it("lets the record's place choose among a day's items before the title rule", () => {
    const madrid = item({ date: '1982-11-08', title: 'Santa Messa con le Religiose, Madrid' });
    const valencia = item({ date: '1982-11-08', title: 'Ordinazioni Sacerdotali, Valencia' });
    const docs = [rec({ id: 'ord', date: '1982-11-08', place: place('valencia', 'Valentiae') })];
    const r = joinHomilies([madrid, valencia], docs, [], g, {});
    expect(r.joins.map((j) => [j.item, j.record.id])).toEqual([[valencia, 'ord']]);
    // The item whose place contradicts the record's falls through, as an item with no candidate does.
    expect(r.notHomily).toEqual([]);
    expect(r.unmatched).toEqual([madrid]);
    expect(r.titleGroups.map((t) => [t.chosen, t.by])).toEqual([[valencia, 'place']]);
    // A placeless record: the title rule decides, as before.
    const noPlace = joinHomilies([madrid, valencia], [rec({ id: 'ord', date: '1982-11-08' })], [], g, {});
    expect(noPlace.joins.map((j) => j.item)).toEqual([madrid]);
    expect(noPlace.notHomily).toEqual([valencia]);
  });
});

describe('HOMILY_SHELF_JOINS', () => {
  it('keeps HOMILY_SHELF_JOINS live', () => {
    const rows = Object.entries(HOMILY_SHELF_JOINS);
    if (rows.length === 0) return;
    const keys = new Set(loadHomilyShelves().map((i) => shelfKey(i.url)));
    const genreOf = new Map(readdirSync('data/documents').filter((f) => f.endsWith('.json'))
      .flatMap((f) => JSON.parse(readFileSync(`data/documents/${f}`, 'utf8')) as DocumentRecord[]).map((d) => [d.id, d.genre]));
    for (const [key, row] of rows) {
      expect(keys.has(key), key).toBe(true);
      expect(row.evidence.length, key).toBeGreaterThan(0);
      if (row.action !== 'not-homily') expect(genreOf.has(row.recordId), `${key} -> ${row.recordId}`).toBe(true);
      if (row.action === 'join') expect(genreOf.get(row.recordId), `${key} -> ${row.recordId} must be a homily`).toBe('homily');
    }
    const joined = rows.flatMap(([, row]) => (row.action === 'join' ? [row.recordId] : []));
    expect(joined.filter((id, i) => joined.indexOf(id) !== i), 'join rows naming one record twice').toEqual([]);
  });
});

describe('HOMILY_SHELF_JOINS: the date conflicts only vatican.va raises (spec §8.1)', () => {
  it("joins Fortaleza, San Salvador and Lomé a day off and keeps the Acta's dates", () => {
    const byId = new Map(readdirSync('data/documents').filter((f) => f.endsWith('.json'))
      .flatMap((f) => JSON.parse(readFileSync(`data/documents/${f}`, 'utf8')) as DocumentRecord[]).map((d) => [d.id, d]));
    const expected: [string, string, string][] = [
      ['mag:ioannes-paulus-ii/homily-1980-07-08-2', '1980-07-08', 'homilies/1980/documents/hf_jp-ii_hom_19800709_fortaleza-brazil.html'],
      ['mag:ioannes-paulus-ii/homily-1983-03-05', '1983-03-05', 'homilies/1983/documents/hf_jp-ii_hom_19830306_san-salvador.html'],
      ['mag:ioannes-paulus-ii/homily-1985-08-09', '1985-08-09', 'homilies/1985/documents/hf_jp-ii_hom_19850808_lome-togo.html'],
    ];
    for (const [id, date, key] of expected) {
      expect(HOMILY_SHELF_JOINS[key], key).toMatchObject({ action: 'join', recordId: id });
      const r = byId.get(id);
      expect(r?.date, id).toBe(date);
      const url = r?.source?.shelfUrl;
      expect(url && shelfKey(url), id).toBe(key);
    }
  });
});
