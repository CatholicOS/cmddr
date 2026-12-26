import { describe, it, expect } from 'vitest';
import { applyPins, pinFor, indexPins, loadActaPins, pinKey, assertPinnedIdsKept, assertOverrideSubjectsKept, checkPins, type ActaPin } from '../src/acta/pins.js';
import { assertIdsUnique, resolveIncipitCollisions } from '../src/harvest/collisions.js';
import type { ActaEntry } from '../src/acta/index.js';
import type { AssEntry } from '../src/acta/ass.js';
import type { ActaMatch, ActaMatchResult } from '../src/acta/match.js';
import type { DocumentRecord } from '../src/types.js';
import { mintId, parseId } from '../src/ids.js';
import { createFromActa } from '../src/acta/create.js';
import { slugify } from '../src/slug.js';

const entry = (over: Partial<ActaEntry>): ActaEntry => ({
  series: 'AAS', volume: 42, year: 1950, page: 512, pope: 'Pius XII',
  category: 'LITTERAE APOSTOLICAE', date: '1950-03-04',
  incipit: 'Inter cetera', quoted: false, toponym: null, description: '', raw: '', ...over,
});
const assEntry = (over: Partial<AssEntry> = {}): AssEntry => ({
  series: 'ASS', volume: 20, year: 1887, page: 209, pope: 'Leo XIII', category: 'BREVE', date: '1887-05-12',
  incipit: null, quoted: false, toponym: null, description: '', raw: '',
  opening: 'Cum sicut accepimus in ecclesia', anchor: 'dateline',
  evidence: { heading: 'BREVE', salutation: 'LEO PP. XIII', opening: '', dateline: null, header: '', subscription: null },
  ...over,
});
const doc = (over: Partial<DocumentRecord> & { id: string }): DocumentRecord => ({
  title: 'Lettera a un vescovo', idStatus: 'minted', genre: 'apostolic-letter', issuerId: 'rp:pius-xii',
  issuerType: 'pope', date: '1950-03-04', characteristics: [], ...over,
});
const match = (e: ActaEntry, d: DocumentRecord): ActaMatch => ({ entry: e, documentId: d.id, by: 'unique' });
const aasPin = (id: string, incipit: string, over: Partial<ActaPin> = {}): ActaPin => ({
  id, idStatus: 'minted', incipit, acta: { series: 'AAS', volume: 42, year: 1950, page: 512 }, ...over,
});

describe('applyPins', () => {
  it('a shelf act newly matched to a pinned AAS reference takes the pinned id, keeps its own title, url and genre, and files aas/{year} in alsoShelvedAs', () => {
    const d = doc({ id: 'mag:pius-xii/inter-cetera-nobis-1950', incipit: 'Inter cetera Nobis', source: { url: 'https://x/y', shelf: 'letters', retrieved: '2026-01-01' } });
    const m = match(entry({}), d);
    const pins = indexPins([aasPin('mag:pius-xii/inter-cetera-1950', 'Inter cetera')]);
    const joins = applyPins([m], [d], pins);
    expect(d.id).toBe('mag:pius-xii/inter-cetera-1950');
    expect(d.incipit).toBe('Inter cetera');
    expect(d.idStatus).toBe('minted');
    expect(d.source?.shelf).toBe('letters');
    expect(d.source?.url).toBe('https://x/y');
    expect(d.source?.alsoShelvedAs).toEqual(['aas/1950']);
    expect(d.title).toBe('Lettera a un vescovo');
    expect(d.genre).toBe('apostolic-letter');
    expect(m.documentId).toBe('mag:pius-xii/inter-cetera-1950');
    expect(joins).toEqual([{ key: 'AAS:42:512', shelfId: 'mag:pius-xii/inter-cetera-nobis-1950', pinnedId: 'mag:pius-xii/inter-cetera-1950', shelfIncipit: 'Inter cetera Nobis' }]);
  });

  it("writes the shelf's own incipit on the record as source.shelfIncipit where its slug differs from the pin's, and not where they agree (ruling 6, owner 2026-12-26)", () => {
    const d = doc({ id: 'mag:pius-xii/inter-cetera-nobis-1950', incipit: 'Inter cetera Nobis', source: { url: 'https://x/y', shelf: 'letters', retrieved: '2026-01-01' } });
    applyPins([match(entry({}), d)], [d], indexPins([aasPin('mag:pius-xii/inter-cetera-1950', 'Inter cetera')]));
    expect(d.source).toEqual({ url: 'https://x/y', shelf: 'letters', alsoShelvedAs: ['aas/1950'], shelfIncipit: 'Inter cetera Nobis', retrieved: '2026-01-01' });
    // The slugs agree (the shelf's capitalisation is not the pin's): nothing to keep.
    const same = doc({ id: 'mag:pius-xii/inter-cetera-1950', incipit: 'Inter Cetera', source: { url: 'https://x/y', shelf: 'letters', retrieved: '2026-01-01' } });
    applyPins([match(entry({}), same)], [same], indexPins([aasPin('mag:pius-xii/inter-cetera-1950', 'Inter cetera')]));
    expect(same.source).not.toHaveProperty('shelfIncipit');
    // A provisional shelf record has no incipit of its own: nothing to keep either.
    const bare = doc({ id: 'mag:pius-xii/litterae-apostolicae-1950-03-04', idStatus: 'provisional', source: { url: null, shelf: 'letters', retrieved: '2026-01-01' } });
    applyPins([match(entry({}), bare)], [bare], indexPins([aasPin('mag:pius-xii/inter-cetera-1950', 'Inter cetera')]));
    expect(bare.source).not.toHaveProperty('shelfIncipit');
  });

  it('the same for an ASS reference, filing ass/{year}', () => {
    const d = doc({ id: 'mag:leo-xiii/cum-sicut-accepimus-1887', issuerId: 'rp:leo-xiii', date: '1887-05-12', incipit: 'Cum sicut accepimus', source: { url: null, shelf: 'briefs', alsoShelvedAs: ['ass/1887'], retrieved: '2026-01-01' } });
    const m = match(assEntry(), d);
    const pin: ActaPin = { id: 'mag:leo-xiii/cum-sicut-1887', idStatus: 'minted', incipit: 'Cum sicut', acta: { series: 'ASS', volume: 20, year: 1887, page: 209 } };
    applyPins([m], [d], indexPins([pin]));
    expect(d.id).toBe('mag:leo-xiii/cum-sicut-1887');
    expect(d.incipit).toBe('Cum sicut');
    expect(d.source?.alsoShelvedAs).toEqual(['ass/1887']);
    const d2 = doc({ id: 'mag:leo-xiii/zzz-1887', issuerId: 'rp:leo-xiii', date: '1887-05-12', incipit: 'Zzz', source: { url: null, shelf: 'briefs', retrieved: '2026-01-01' } });
    applyPins([match(assEntry(), d2)], [d2], indexPins([pin]));
    expect(d2.source?.alsoShelvedAs).toEqual(['ass/1887']);
  });

  it("a provisional shelf record with no incipit becomes minted with the pin's incipit", () => {
    const d = doc({ id: 'mag:pius-xii/litterae-apostolicae-1950-03-04', idStatus: 'provisional', source: { url: null, shelf: 'letters', retrieved: '2026-01-01' } });
    applyPins([match(entry({}), d)], [d], indexPins([aasPin('mag:pius-xii/inter-cetera-1950', 'Inter cetera')]));
    expect(d.idStatus).toBe('minted');
    expect(d.incipit).toBe('Inter cetera');
    expect(slugify(d.incipit!)).toBe(parseId(d.id)!.slug);
  });

  it('a provisional pin is never imposed: the shelf record keeps its own id', () => {
    // A source, so applyPins reaches pinFor; and a minted pin beside it the entry does not fit:
    // were the provisional pin counted, two pins would fit none and pinFor would throw.
    const d = doc({ id: 'mag:pius-xii/inter-cetera-nobis-1950', incipit: 'Inter cetera Nobis', source: { url: null, shelf: 'letters', retrieved: '2026-01-01' } });
    const before = structuredClone(d);
    const m = match(entry({}), d);
    const joins = applyPins([m], [d], indexPins([
      aasPin('mag:pius-xii/litterae-1950-03-04', '', { idStatus: 'provisional' }),
      aasPin('mag:pius-xii/alia-res-1950', 'Alia res'),
    ]));
    expect(joins).toEqual([]);
    expect(d).toEqual(before);
    expect(m.documentId).toBe(before.id);
  });

  it("a pin the record's own date would not mint (a forced match across a year) throws for a ruling", () => {
    const d = doc({ id: 'mag:pius-xii/inter-cetera-1949', date: '1949-12-30', incipit: 'Inter cetera', source: { url: null, shelf: 'letters', retrieved: '2026-01-01' } });
    const m = match(entry({}), d);
    expect(() => applyPins([m], [d], indexPins([aasPin('mag:pius-xii/inter-cetera-1950', 'Inter cetera')]))).toThrow(/AAS:42:512.*dated 1949-12-30.*DATE_CORRECTIONS/);
    expect(d.id).toBe('mag:pius-xii/inter-cetera-1949');
  });

  it('a full-date pin and a record of the same year but another day throws too', () => {
    const d = doc({ id: 'mag:pius-xii/inter-cetera-1950', date: '1950-03-05', incipit: 'Inter cetera', source: { url: null, shelf: 'letters', retrieved: '2026-01-01' } });
    const m = match(entry({}), d);
    expect(() => applyPins([m], [d], indexPins([aasPin('mag:pius-xii/inter-cetera-1950-03-04', 'Inter cetera')]))).toThrow(/dated 1950-03-05.*DATE_CORRECTIONS/);
    expect(d.id).toBe('mag:pius-xii/inter-cetera-1950');
  });

  it('a series record matched to a pinned reference throws for a ruling on its identity', () => {
    const d = doc({ id: 'mag:pius-xii/quadragesima-1950', incipit: 'Inter cetera', series: { id: 'lent', year: 1950 }, source: { url: null, shelf: 'messages', retrieved: '2026-01-01' } });
    const m = match(entry({}), d);
    expect(() => applyPins([m], [d], indexPins([aasPin('mag:pius-xii/inter-cetera-1950', 'Inter cetera')]))).toThrow(/series record mag:pius-xii\/quadragesima-1950/);
    expect(d.id).toBe('mag:pius-xii/quadragesima-1950');
  });

  it("two pins on one reference: the entry's slug chooses, and neither fitting throws", () => {
    const acta = { series: 'AAS', volume: 65, year: 1973, page: 237 } as const;
    const pins = indexPins([
      { id: 'mag:paulus-vi/a-b-1973', idStatus: 'minted', incipit: 'A b', acta },
      { id: 'mag:paulus-vi/c-d-1973', idStatus: 'minted', incipit: 'C d', acta },
    ]);
    const e = (incipit: string) => entry({ volume: 65, year: 1973, page: 237, date: '1973-06-01', incipit });
    const d = doc({ id: 'mag:paulus-vi/x-1973', issuerId: 'rp:paulus-vi', date: '1973-06-01', source: { url: null, shelf: 'letters', retrieved: '2026-01-01' } });
    applyPins([match(e('C d'), d)], [d], pins);
    expect(d.id).toBe('mag:paulus-vi/c-d-1973');
    const d2 = doc({ id: 'mag:paulus-vi/y-1973', issuerId: 'rp:paulus-vi', date: '1973-06-01', source: { url: null, shelf: 'letters', retrieved: '2026-01-01' } });
    expect(() => applyPins([match(e('E f'), d2)], [d2], pins)).toThrow(/AAS:65:237/);
  });
});


describe('Acta pins', () => {
  it('pinKey names series, volume, part and page', () => {
    expect(pinKey({ series: 'AAS', volume: 9, part: 'I', page: 417 })).toBe('AAS:9-I:417');
    expect(pinKey({ series: 'ASS', volume: 20, page: 215 })).toBe('ASS:20:215');
  });

  it('indexPins groups two pins that share a reference under one key', () => {
    const acta = { series: 'AAS', volume: 65, year: 1973, page: 237 } as const;
    const pins: ActaPin[] = [
      { id: 'mag:a/x-1973', idStatus: 'minted', acta },
      { id: 'mag:a/y-1973', idStatus: 'minted', acta },
    ];
    expect(indexPins(pins).get('AAS:65:237')).toHaveLength(2);
  });

  it('the committed pin list is sorted by id, has no duplicate, and names only AAS or ASS', () => {
    const pins = loadActaPins();
    const ids = pins.map((p) => p.id);
    expect(ids).toEqual([...new Set(ids)].sort());
    for (const p of pins) expect(['AAS', 'ASS'], p.id).toContain(p.acta.series);
  });

  it('a lone pin is returned when the entry would mint it, and undefined when the entry is another act on the page or has no incipit', () => {
    const pins = indexPins([aasPin('mag:pius-xii/inter-cetera-1950', 'Inter cetera')]);
    expect(pinFor(entry({}), 'rp:pius-xii', pins)?.id).toBe('mag:pius-xii/inter-cetera-1950');
    expect(pinFor(entry({ incipit: 'Alia res' }), 'rp:pius-xii', pins)).toBeUndefined();
    // no incipit to test: no pin is handed out, lone or not
    expect(pinFor(entry({ incipit: null }), 'rp:pius-xii', pins)).toBeUndefined();
    const acta = { series: 'AAS', volume: 42, year: 1950, page: 512 } as const;
    const two = indexPins([aasPin('mag:pius-xii/a-b-1950', 'A b'), aasPin('mag:pius-xii/c-d-1950', 'C d', { acta })]);
    expect(pinFor(entry({ incipit: null }), 'rp:pius-xii', two)).toBeUndefined();
  });

  it('an address reads its curated incipit (addressIncipit), the OCR corrected, not the parser\'s head', () => {
    // AAS 24 (1932) 65: the index prints `F piaciuto`; ACTA_ADDRESS_INCIPITS reads *È piaciuto*.
    const acta = { series: 'AAS', volume: 24, year: 1932, page: 65 } as const;
    const pins = indexPins([aasPin('mag:pius-xi/e-piaciuto-1932', 'È piaciuto', { acta })]);
    const address = entry({ volume: 24, year: 1932, page: 65, pope: 'Pius XI', category: 'ALLOCUTIONES', date: '1932-02-12', incipit: 'F piaciuto' });
    expect(pinFor(address, 'rp:pius-xi', pins)?.id).toBe('mag:pius-xi/e-piaciuto-1932');
    // An address with no curated row has no incipit to test, whatever head the parser reads.
    expect(pinFor({ ...address, page: 66 }, 'rp:pius-xi', indexPins([aasPin('mag:pius-xi/f-piaciuto-1932', 'F piaciuto', { acta: { ...acta, page: 66 } })]))).toBeUndefined();
  });

  it('a reference shared by a held parsed line and a curated entry gives its pin to the curated entry only (AAS 12 (1920) 585)', () => {
    const acta = { series: 'AAS', volume: 12, year: 1920, page: 585 } as const;
    const id = 'mag:benedictus-xv/cum-multa-hoc-tempore-1920';
    const pins = indexPins([aasPin(id, 'Cum multa hoc tempore', { acta })]);
    const line = entry({ volume: 12, year: 1920, page: 585, pope: 'Benedictus XV', category: 'ALLOCUTIO', date: '1920-12-16', incipit: null });
    expect(pinFor({ ...line, pageSource: 'curated' }, 'rp:benedictus-xv', pins)?.id).toBe(id);
    expect(pinFor(line, 'rp:benedictus-xv', pins)).toBeUndefined();
  });

  it('reads the address incipit table it is given, as createFromActa\'s addressIncipits option does', () => {
    const acta = { series: 'AAS', volume: 108, year: 2016, page: 7 } as const;
    const homily = entry({ volume: 108, year: 2016, page: 7, pope: 'Franciscus', category: 'HOMILIAE', date: '2015-12-08', incipit: 'Dum Summus Pontifex' });
    const table = { '2016:7': { indexLine: homily.raw, incipit: 'Fra poco avrò la gioia', evidence: 'test' } };
    const id = mintId('rp:franciscus-i', 'Fra poco avrò la gioia', '2015-12-08');
    const pins = indexPins([aasPin(id, 'Fra poco avrò la gioia', { acta })]);
    const created = createFromActa(
      { matches: [], ambiguous: [], conflicts: [], unknownPope: [], reprints: [], unmatched: [{ entry: homily, candidates: [] }] } as unknown as ActaMatchResult,
      [], undefined, {}, pins, { addressIncipits: table },
    ).created[0]!.record;
    expect(created.id).toBe(id);
    expect(pinFor(homily, 'rp:franciscus-i', pins, table)?.id).toBe(created.id);
    expect(pinFor(homily, 'rp:franciscus-i', pins)).toBeUndefined();
  });

  it('two ASS pins on one reference: the opening-derived incipit chooses', () => {
    const acta = { series: 'ASS', volume: 20, year: 1887, page: 209 } as const;
    const pins = indexPins([
      { id: 'mag:leo-xiii/cum-sicut-1887', idStatus: 'minted', incipit: 'Cum sicut', acta },
      { id: 'mag:leo-xiii/alia-res-1887', idStatus: 'minted', incipit: 'Alia res', acta },
    ]);
    expect(pinFor(assEntry(), 'rp:leo-xiii', pins)?.id).toBe('mag:leo-xiii/cum-sicut-1887');
    expect(() => pinFor(assEntry({ opening: 'Nulla vox ad nos' }), 'rp:leo-xiii', pins)).toThrow(/ASS:20:209/);
  });

  it('applyPins throws on a match whose document is missing, and skips an Acta-born record before consulting the pins', () => {
    const e = entry({});
    expect(() => applyPins([{ entry: e, documentId: 'mag:x/none-1950', by: 'unique' }], [], new Map())).toThrow(/mag:x\/none-1950/);
    const born = doc({ id: 'mag:pius-xii/other-1950', source: { url: null, shelf: 'aas/1950', retrieved: '2026-01-01' } });
    const pins = indexPins([aasPin('mag:pius-xii/inter-cetera-1950', 'Inter cetera')]);
    expect(applyPins([match(entry({ incipit: 'Alia res' }), born)], [born], pins)).toEqual([]);
  });
});

describe('assertPinnedIdsKept and checkPins', () => {
  const leo = (over: Partial<DocumentRecord> & { id: string }) => doc({ issuerId: 'rp:leo-xiii', date: '1890-03-04', incipit: 'X Y', ...over });

  it('assertPinnedIdsKept throws when the collision pass re-mints a pinned id', () => {
    const pinned = leo({ id: 'mag:leo-xiii/x-y-1890', source: { url: null, shelf: 'aas/1890', retrieved: '2026-01-01' } });
    const fresh = leo({ id: 'mag:leo-xiii/x-y-1890-b', date: '1890-06-01', source: { url: 'https://x/z', shelf: 'letters', retrieved: '2026-01-01' } });
    const docs = [pinned, fresh];
    const before = new Map(docs.map((d) => [d, d.id]));
    resolveIncipitCollisions(docs);
    expect(() => assertPinnedIdsKept(before, new Set(['mag:leo-xiii/x-y-1890']))).toThrow(/x-y-1890/);
  });

  it('a pinned full-date pair, starting from year-form docs, passes the real collision pass; losing one of the pair throws naming the full-date pin', () => {
    const mk = () => [leo({ id: 'mag:leo-xiii/x-y-1890' }), leo({ id: 'mag:leo-xiii/x-y-1890', date: '1890-06-01' })];
    const pins = new Set(['mag:leo-xiii/x-y-1890-03-04', 'mag:leo-xiii/x-y-1890-06-01']);
    const pair = mk();
    const snap = new Map(pair.map((d) => [d, d.id]));
    resolveIncipitCollisions(pair);
    expect(pair.map((d) => d.id)).toEqual([...pins]);
    expect(() => assertPinnedIdsKept(snap, pins)).not.toThrow();

    const lone = mk().slice(0, 1);
    const snap2 = new Map(lone.map((d) => [d, d.id]));
    resolveIncipitCollisions(lone);
    expect(lone[0]!.id).toBe('mag:leo-xiii/x-y-1890');
    expect(() => assertPinnedIdsKept(snap2, pins)).toThrow(/x-y-1890-03-04/);
  });

  it('a shelf record that took a full-date pin and its incipit, beside another act of the day and incipit: the pin survives, and assertIdsUnique stops the duplicate', () => {
    const joined = leo({ id: 'mag:leo-xiii/x-y-1890-03-04', source: { url: 'https://x/a', shelf: 'letters', alsoShelvedAs: ['aas/1890'], retrieved: '2026-01-01' } });
    const other = leo({ id: 'mag:leo-xiii/x-y-1890', source: { url: 'https://x/b', shelf: 'letters', retrieved: '2026-01-01' } });
    const docs = [joined, other];
    const snap = new Map(docs.map((d) => [d, d.id]));
    resolveIncipitCollisions(docs);
    expect(docs.map((d) => d.id)).toEqual(['mag:leo-xiii/x-y-1890-03-04', 'mag:leo-xiii/x-y-1890-03-04']);
    expect(() => assertPinnedIdsKept(snap, new Set([joined.id]))).not.toThrow();
    expect(() => assertIdsUnique(docs)).toThrow(/x-y-1890-03-04 \(2 records\)/);
    expect(() => assertIdsUnique([joined])).not.toThrow();
  });

  it('assertOverrideSubjectsKept: an override record renumbered after the join throws; one that took its own pin does not', () => {
    const renumbered = doc({ id: 'mag:pius-xii/1950-03-04-apostolic-letter-1', idStatus: 'provisional' });
    expect(() => assertOverrideSubjectsKept([{ key: 'AAS:42:600', named: 'mag:pius-xii/1950-03-04-apostolic-letter-2', doc: renumbered }], []))
      .toThrow(/AAS:42:600 names mag:pius-xii\/1950-03-04-apostolic-letter-2, now mag:pius-xii\/1950-03-04-apostolic-letter-1/);
    const pinned = doc({ id: 'mag:pius-xii/inter-cetera-1950' });
    const join = { key: 'AAS:42:512', shelfId: 'mag:pius-xii/1950-03-04-apostolic-letter-1', pinnedId: pinned.id };
    expect(() => assertOverrideSubjectsKept([{ key: 'AAS:42:512', named: join.shelfId, doc: pinned }], [join])).not.toThrow();
    expect(() => assertOverrideSubjectsKept([{ key: 'AAS:42:512', named: pinned.id, doc: pinned }], [])).not.toThrow();
  });

  it('checkPins lists an unclaimed minted pin and a provisional pin whose ordinal moved', () => {
    const A = aasPin('mag:pius-xii/inter-cetera-1950', 'Inter cetera');
    const B: ActaPin = { id: 'mag:pius-xii/1950-03-04-apostolic-letter-1', idStatus: 'provisional', acta: { series: 'AAS', volume: 42, year: 1950, page: 600 } };
    const moved = doc({ id: 'mag:pius-xii/1950-03-04-apostolic-letter-2', idStatus: 'provisional', acta: { series: 'AAS', volume: 42, year: 1950, page: 600 } });
    const r = checkPins([moved], [A, B]);
    expect(r.unclaimed).toEqual([A]);
    expect(r.changedProvisional).toEqual([{ pin: B, nowIds: ['mag:pius-xii/1950-03-04-apostolic-letter-2'] }]);
    expect(r.goneProvisional).toEqual([]);
    const gone = checkPins([doc({ id: A.id })], [A, B]);
    expect(gone.goneProvisional).toEqual([B]);
    // A record carrying the pinned id on another reference does not claim it.
    const elsewhere = checkPins([doc({ id: A.id, acta: { series: 'AAS', volume: 42, year: 1950, page: 700 } })], [A]);
    expect(elsewhere.unclaimed).toEqual([A]);
    const ok = checkPins([doc({ id: A.id, acta: A.acta }), { ...moved, id: B.id }], [A, B]);
    expect(ok).toEqual({ unclaimed: [], goneProvisional: [], changedProvisional: [] });
  });
});
