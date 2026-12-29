import { describe, expect, it } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import { createFromActa, isActaShelf, CORROBORATED_NOTE } from '../src/acta/create.js';
import { matchActa } from '../src/acta/match.js';
import { applyActa } from '../src/acta/join.js';
import { ACTA_CURATED_ENTRIES, ACTA_SHARED_PAGES, ASS_DISTINCT, curationKey } from '../src/acta/curation.js';
import { applyPins, indexPins, loadActaPins, pinFor, pinKey, pinSuccessor, type ActaPin } from '../src/acta/pins.js';
import { assertReleasesJoined, releaseCorroborated, type Release } from '../src/crossmatch/release.js';
import { RELEASE_NAMES_THE_MASS } from '../src/crossmatch/curation.js';
import { shelfKey, type HomilyJoin } from '../src/crossmatch/join.js';
import { itineraClass } from '../src/acta/address.js';
import type { ShelfHomily } from '../src/crossmatch/shelf.js';
import { loadHomilyShelves } from '../src/crossmatch/shelf.js';
import { loadGazetteer } from '../src/places/gazetteer.js';
import { mintId } from '../src/ids.js';
import type { ActaEntry } from '../src/acta/index.js';
import type { DocumentRecord } from '../src/types.js';

const journey = (description: string, over: Partial<ActaEntry> = {}): ActaEntry => ({
  series: 'AAS', volume: 74, year: 1982, page: 611, pope: 'Ioannes Paulus II', category: 'ITINERA APOSTOLICA',
  date: '1982-02-15', incipit: null, quoted: false, toponym: null, description, raw: `» » 15 ${description} 611`, ...over,
});
const create = (entries: ActaEntry[], docs: DocumentRecord[] = [], corroborated?: Map<string, { url: string; title: string; entry: ActaEntry }>, pins = new Map<string, ActaPin[]>()) =>
  createFromActa(matchActa(entries, docs), docs, '2026-09-12', ASS_DISTINCT, pins, corroborated ? { corroborated } : {});
const shelf = (key: string, entry: ActaEntry) => new Map([[key, { url: URL, title: 'Santa Messa', entry }]]);
const URL = 'https://www.vatican.va/content/john-paul-ii/it/homilies/1982/documents/hf_jp-ii_hom_19820215_lugduni.html';

describe('the release of a corroborated held line (spec §5.3)', () => {
  it('creates a corroborated line as a homily, through the guards', () => {
    const line = journey('Lugduni, ob decretos Antonio Chevrier Beatorum honores');
    expect(create([line]).held.map((h) => h.reason)).toEqual(['itinera-rule']);
    const r = create([line], [], shelf('1982:611', line));
    expect(r.held).toEqual([]);
    expect(r.created).toHaveLength(1);
    expect(r.created[0]!.record.genre).toBe('homily');
    expect(r.created[0]!.notes.some((n) => n.startsWith(CORROBORATED_NOTE) && n.includes(URL))).toBe(true);
    // The duplicate guard still runs: a same-date homily record printing no incipit holds it.
    const standing: DocumentRecord = { id: 'mag:ioannes-paulus-ii/homily-1982-02-15', title: 'Omelia', idStatus: 'provisional', genre: 'homily',
      issuerId: 'rp:ioannes-paulus-ii', issuerType: 'pope', date: '1982-02-15' };
    const g = create([line], [standing], shelf('1982:611', line));
    expect(g.created).toEqual([]);
    expect(g.held.map((h) => h.reason)).toEqual(['possible-identity']);
    // … and the date: a month-only line is never created.
    const monthOnly = journey('Lugduni, ob decretos Antonio Chevrier Beatorum honores', { date: '1982-02' });
    const m = create([monthOnly], [], shelf('1982:611', monthOnly));
    expect(m.created).toEqual([]);
  });

  it('releases only the hold\'s own line, never a sibling journeys line of the page', () => {
    const line = journey('Lugduni, ob decretos Antonio Chevrier Beatorum honores');
    const sibling = journey('Bruxellis, ad artium cultores', { raw: '» » 15 Bruxellis, ad artium cultores 611' });
    expect(create([line, sibling]).held.map((h) => h.reason)).toEqual(['itinera-rule', 'itinera-rule']);
    const r = create([line, sibling], [], shelf('1982:611', line));
    expect(r.created.map((c) => c.entry)).toEqual([line]);
    expect(r.held.map((h) => [h.entry, h.reason])).toEqual([[sibling, 'itinera-rule']]);
    // The row's entry alone: corroborating the sibling's key with the other line releases neither.
    const other = create([sibling], [], shelf('1982:611', line));
    expect(other.created).toEqual([]);
  });

  it('never releases a curated or shared page (Review Focus 4)', () => {
    // A parsed line at a curated entry's key: the release never reaches it, and pinFor gives it no pin.
    const [ck] = Object.keys(ACTA_CURATED_ENTRIES).filter((k) => /^\d+:\d+$/.test(k));
    const [cy, cp] = ck!.split(':').map(Number) as [number, number];
    const atCurated = journey('Lugduni, ob decretos Antonio Chevrier Beatorum honores', { year: cy, page: cp, volume: cy - 1908, date: `${cy}-02-15` });
    const r = create([atCurated], [], shelf(ck!, atCurated));
    expect(r.created).toEqual([]);
    expect(r.held.map((h) => h.reason)).toEqual(['itinera-rule']);
    const withIncipit = { ...atCurated, incipit: 'Gaudete in Domino' };
    const pinned = indexPins([{ id: mintId('rp:ioannes-paulus-ii', 'Gaudete in Domino', withIncipit.date), idStatus: 'minted', incipit: 'Gaudete in Domino',
      acta: { series: 'AAS', volume: atCurated.volume, year: cy, page: cp } }]);
    expect(pinFor(withIncipit, 'rp:ioannes-paulus-ii', pinned)).toBeUndefined();
    // A line on a page ACTA_SHARED_PAGES quotes: held as before.
    const [sk] = Object.keys(ACTA_SHARED_PAGES).filter((k) => k.startsWith('AAS:'));
    const [, sv, sp] = sk!.split(':').map(Number) as [number, number, number];
    const sy = sv + 1908;
    const atShared = journey('Lugduni, ob decretos Antonio Chevrier Beatorum honores', { volume: sv, year: sy, page: sp, date: `${sy}-02-15` });
    const s = create([atShared], [], shelf(`${sy}:${sp}`, atShared));
    expect(s.created).toEqual([]);
    expect(s.held.map((h) => h.reason)).toEqual(['itinera-rule']);
  });

  it('stops on two releasable lines at one page: the creator takes one line a page', () => {
    // Two days, one page: each day's one item and one rite-only line pair, and both lines share the curationKey 1982:611.
    const a = journey('Beatificationis ritu', { date: '1982-02-15', raw: '» » 15 Beatificationis ritu 611' });
    const b = journey('Beatificationis ritu', { date: '1982-02-16', raw: '» » 16 Beatificationis ritu 611' });
    const result = matchActa([a, b], []);
    const first = createFromActa(result, [], '2026-09-12', ASS_DISTINCT, new Map());
    expect(first.held.map((h) => h.reason)).toEqual(['itinera-rule', 'itinera-rule']);
    const shelfItem = (date: string): ShelfHomily => ({
      pageSlug: 'john-paul-ii', issuerId: 'rp:ioannes-paulus-ii', year: '1982', title: 'Santa Messa', heading: 'Santa Messa',
      date, headingDate: date, slugDate: date, languages: ['IT'],
      url: `https://www.vatican.va/content/john-paul-ii/it/homilies/1982/documents/hf_jp-ii_hom_${date.replace(/-/g, '')}_x.html`,
    });
    expect(() => releaseCorroborated(result, [], first, [a, b], loadGazetteer(), new Map(), [shelfItem('1982-02-15'), shelfItem('1982-02-16')], '2026-09-12'))
      .toThrow(/two releasable lines at 1982:611/);
  });

  it('stops where a released record is left without its shelf join', () => {
    const shelfItem = { url: 'https://www.vatican.va/content/john-paul-ii/it/homilies/1982/documents/hf_jp-ii_hom_19820215_x.html' } as ShelfHomily;
    const record = { id: 'mag:ioannes-paulus-ii/homily-1982-02-15' } as DocumentRecord;
    const released: Release[] = [{ key: '1982:611', url: shelfItem.url, title: 'Santa Messa', created: { entry: journey('x'), record, notes: [] } }];
    expect(() => assertReleasesJoined(released, [])).toThrow(/no shelf join: mag:ioannes-paulus-ii\/homily-1982-02-15 /);
    const other = { id: 'mag:ioannes-paulus-ii/homily-1982-02-15-2' } as DocumentRecord;
    expect(() => assertReleasesJoined(released, [{ item: shelfItem, record: other, by: 'single' }] as HomilyJoin[])).toThrow(/no shelf join/);
    expect(() => assertReleasesJoined(released, [{ item: shelfItem, record, by: 'single' }] as HomilyJoin[])).not.toThrow();
    expect(shelfKey(shelfItem.url)).toBe('homilies/1982/documents/hf_jp-ii_hom_19820215_x.html');
  });

  describe('on the registry, the harvest\'s way', () => {
    const committed = readdirSync('data/documents').filter((f) => f.endsWith('.json'))
      .flatMap((f) => JSON.parse(readFileSync(`data/documents/${f}`, 'utf8')) as DocumentRecord[]);
    const shelfDocs = committed.filter((d) => !isActaShelf(d.source?.shelf));
    const pins = loadActaPins();
    const pinIndex = indexPins(pins);
    const acta = applyActa(shelfDocs, { successor: pinSuccessor(pinIndex) });
    applyPins(acta.result.matches, shelfDocs, pinIndex);
    const first = createFromActa(acta.result, shelfDocs, undefined, undefined, pinIndex);
    const release = releaseCorroborated(acta.result, shelfDocs, first, acta.entries, loadGazetteer(), pinIndex, loadHomilyShelves());

    it('releases exactly the held lines the owner has seen (R1: AAS 59 (1967) 593, AAS 63 (1971) 78), and nothing else changes', () => {
      expect(release.released.map((x) => x.key).sort()).toEqual(['1967:593', '1971:78']);
      const ref = (c: { entry: ActaEntry; record: DocumentRecord }) => `${pinKey(c.entry)}|${c.record.id}`;
      const before = new Set(first.created.map(ref));
      const after = release.creation.created.map(ref);
      expect(after.filter((x) => !before.has(x)).length).toBe(2);
      expect([...before].every((x) => after.includes(x))).toBe(true);
    });

    it("never releases by an item a curated join row decides, even where the run lacks the row's record (a report's counterfactual run)", () => {
      // tools/acta-addresses-report.ts's run without rule A holds Fortaleza (AAS 72 (1980) 937, possible-identity), which
      // HOMILY_SHELF_JOINS joins to the vatican.va item of 9 July (spec §8.1): the item is left out, and nothing else changes.
      const fortaleza = (c: { entry: ActaEntry }) => c.entry.volume === 72 && c.entry.page === 937;
      expect(first.created.filter(fortaleza)).toHaveLength(1);
      const without = { ...first, created: first.created.filter((c) => !fortaleza(c)) };
      const r = releaseCorroborated(acta.result, shelfDocs, without, acta.entries, loadGazetteer(), pinIndex, loadHomilyShelves());
      expect(r.released.map((x) => x.key).sort()).toEqual(['1967:593', '1971:78']);
    });

    it('keeps RELEASE_NAMES_THE_MASS live: each key is a line this run holds and then creates, printing the row\'s words', () => {
      for (const [key, { words }] of Object.entries(RELEASE_NAMES_THE_MASS)) {
        const held = first.held.filter((h) => h.reason === 'itinera-rule' && curationKey(h.entry) === key);
        expect(held, key).toHaveLength(1);
        expect(itineraClass(held[0]!.entry), key).toEqual({ unread: 'no-act' });
        expect(held[0]!.entry.description!.replace(/\s+/g, ' '), key).toContain(words);
        expect(release.creation.created.map((c) => c.entry), key).toContain(held[0]!.entry);
      }
    });

    it('pins every released record', () => {
      const released = release.creation.created.filter((c) => c.record.genre === 'homily' && c.notes.some((n) => n.startsWith(CORROBORATED_NOTE)));
      expect(released).toHaveLength(2);
      for (const c of released) {
        const pin = (pinIndex.get(pinKey(c.entry)) ?? [])[0];
        expect(pin, curationKey(c.entry)).toBeDefined();
        const rec = committed.find((d) => d.id === pin!.id);
        expect(rec?.genre, pin!.id).toBe('homily');
        expect(rec?.acta && pinKey(rec.acta), pin!.id).toBe(pinKey(c.entry));
      }
    });
  });
});
