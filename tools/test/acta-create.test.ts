import { describe, it, expect } from 'vitest';
import { readdirSync, readFileSync } from 'node:fs';
import {
  createFromActa, actaTitle, printedToponym, titleContainsIncipit, toActaDocument, isActaShelf, isAssShelf, assShelf,
  assIncipitSuspect, pontificalYear, pontificalYearRange, quotedDateline, CREATED_CATEGORIES, NOT_CREATED, LEGACY_GATE_NOTE,
  candidateKey, heldCandidate, ADDRESS_CATEGORIES, ADDRESSES_OFF_NOTE, addressIncipit, headClosingParentheses, fusedEntry,
} from '../src/acta/create.js';
import { matchActa, incipitSlug, POPE_ISSUERS, correctedEntry } from '../src/acta/match.js';
import { categoryForHeading, ACTA_CATEGORIES } from '../src/acta/categories.js';
import { createAsRow, itineraClass } from '../src/acta/address.js';
import { ACTA_CREATE_AS, ACTA_CURATED_ENTRIES, ACTA_INDEX_CORRECTIONS, ACTA_MATCH_OVERRIDES, ACTA_REPRINTS, ASS_BRIEF_FORM, ASS_DISTINCT, ASS_INCIPITS, ASS_INCIPIT_HOLDS, ASS_READINGS, ASS_TITLES, overrideKey } from '../src/acta/curation.js';
import { assIncipit } from '../src/acta/ass-incipit.js';
import { briefEvidence } from '../src/acta/ass-rulings.js';
import { ACTA_SOURCES, loadActaIndexes } from '../src/acta/join.js';
import { resolveIncipitCollisions } from '../src/harvest/collisions.js';
import { assignProvisionalOrdinals } from '../src/harvest/ordinals.js';
import { assertPinnedIdsKept, indexPins, isActaBornIn, loadActaPins, pinKey, type ActaPin } from '../src/acta/pins.js';
import { mintId } from '../src/ids.js';
import { slugify } from '../src/slug.js';
import type { AssEntry } from '../src/acta/ass.js';
import type { AssTitleRow } from '../src/acta/curation.js';
import type { ActaEntry } from '../src/acta/index.js';
import type { DocumentRecord } from '../src/types.js';

const entry = (over: Partial<ActaEntry>): ActaEntry => ({
  series: 'AAS', volume: 115, year: 2023, page: 1, pope: 'Franciscus',
  category: 'LITTERAE APOSTOLICAE', date: '2023-02-20',
  incipit: 'Ius nativum', quoted: false, toponym: null, description: 'De patrimonio Sedis Apostolicae',
  raw: '20 Feb. 2023 Ius nativum. De patrimonio Sedis Apostolicae   .  .  .  .  .  .  263', ...over,
});
const doc = (over: Partial<DocumentRecord> & { id: string }): DocumentRecord => ({
  title: over.id, idStatus: 'minted', genre: 'apostolic-letter', issuerId: 'rp:franciscus-i',
  issuerType: 'pope', date: '2023-02-20', ...over,
});
/** Match then create, as the orchestrator does. */
const run = (entries: ActaEntry[], docs: DocumentRecord[], pins?: Map<string, ActaPin[]>) =>
  createFromActa(matchActa(entries, docs), docs, '2026-09-12', ASS_DISTINCT, pins);

describe('createFromActa: what is created (spec §2, §4)', () => {
  it('creates a record for an unmatched entry of a created category, minted from the incipit', () => {
    const r = run([entry({ page: 263 })], []);
    expect(r.held).toEqual([]);
    expect(r.created).toHaveLength(1);
    expect(r.created[0]!.record).toEqual({
      id: 'mag:franciscus-i/ius-nativum-2023',
      title: 'Ius nativum. De patrimonio Sedis Apostolicae',
      idStatus: 'minted',
      genre: 'apostolic-letter',
      issuerId: 'rp:franciscus-i',
      issuerType: 'pope',
      date: '2023-02-20',
      source: { url: null, shelf: 'aas/2023', retrieved: '2026-09-12' },
      incipit: 'Ius nativum',
      sourceGenreLabel: 'Litterae Apostolicae',
      acta: { series: 'AAS', volume: 115, year: 2023, page: 263 },
    });
  });

  it('gives a motu proprio its characteristic, and no incipitLang whether the incipit is bare or in guillemets', () => {
    const r = run([entry({
      category: 'LITTERAE APOSTOLICAE MOTU PROPRIO DATAE', incipit: 'Chi è fedele', quoted: true,
      description: 'De personis iuridicis instrumentalibus Curiae Romanae', date: '2022-12-05',
    })], []);
    const d = r.created[0]!.record;
    expect(d.id).toBe('mag:franciscus-i/chi-e-fedele-2022');
    expect(d.characteristics).toEqual(['motu-proprio']);
    expect(d.incipitLang).toBeUndefined();
    expect(run([entry({})], []).created[0]!.record.incipitLang).toBeUndefined();
    expect(d.title).toBe('« Chi è fedele ». De personis iuridicis instrumentalibus Curiae Romanae');
    expect(d.source!.shelf).toBe('aas/2023');
    expect(d.date).toBe('2022-12-05');
  });

  it('takes the provisional form for a constitution the index names by toponym only, the toponym in the title', () => {
    const r = run([entry({
      category: 'CONSTITUTIONES APOSTOLICAE', incipit: null, toponym: 'VuCArien.',
      description: 'In Nigeria, dismembrato territorio dioecesis Ialingoënsis, dioecesis Vucariensis conditur',
      raw: '14 Dec. 2022 VuCArien.: In Nigeria, dismembrato territorio dioecesis Ialingoënsis,\ndioecesis Vucariensis conditur   .  .  .  265',
      date: '2022-12-14', page: 265,
    })], []);
    const d = r.created[0]!.record;
    expect(d.id).toBe('mag:franciscus-i/papal-bull-2022-12-14');
    expect(d.idStatus).toBe('provisional');
    expect(d.genre).toBe('papal-bull');
    expect(d.characteristics).toEqual(['apostolic-constitution']);
    expect(d.incipit).toBeUndefined();
    expect(d.title).toBe('Vucarien.: In Nigeria, dismembrato territorio dioecesis Ialingoënsis, dioecesis Vucariensis conditur');
    expect(d.keywords).toBeUndefined();
    expect(d.actKind).toBeUndefined();
  });

  it('creates a canonisation decretal as a papal-bull without characteristics (the §2.1 decision)', () => {
    const r = run([entry({ category: 'LITTERAE DECRETALES', incipit: 'Et praedicabitur', quoted: true, description: 'Quibus Laurae Sanctorum honores decernuntur', date: '2013-05-12' })], []);
    const d = r.created[0]!.record;
    expect(d.genre).toBe('papal-bull');
    expect(d.characteristics).toBeUndefined();
    expect(d.sourceGenreLabel).toBe('Litterae Decretales');
  });

  it('creates for Benedict XVI, whose apost_letters shelf is harvested, under his own issuer', () => {
    const r = run([entry({ pope: 'Benedictus XVI', incipit: 'Testes christianae', quoted: true, date: '2010-06-06', year: 2020, volume: 112, page: 673 })], []);
    expect(r.created[0]!.record.id).toBe('mag:benedictus-xvi/testes-christianae-2010');
    expect(r.created[0]!.record.source!.shelf).toBe('aas/2020');
  });

  it('creates two pinned acts of one year with one incipit as two records (the orchestrator extends both to the full date)', () => {
    // Two new ones are held by the in-run guard (#72); pinned, both are kept and flagged.
    const acts = [
      entry({ incipit: 'Venite benedicti', date: '2013-04-07', page: 1246 }),
      entry({ incipit: 'Venite, benedicti', date: '2013-11-10', page: 747 }),
    ];
    const pins = indexPins(acts.map((e) => ({
      id: mintId('rp:franciscus-i', e.incipit!, e.date, { fullDate: true }), idStatus: 'minted' as const, incipit: e.incipit!,
      acta: { series: 'AAS' as const, volume: e.volume, year: e.year, page: e.page },
    })));
    const r = run(acts, [], pins);
    expect(r.created.map((c) => c.record.id)).toEqual(['mag:franciscus-i/venite-benedicti-2013', 'mag:franciscus-i/venite-benedicti-2013']);
    expect(r.held).toEqual([]);
    expect(r.flagged.map((f) => f.reason)).toEqual(['same-incipit-elsewhere', 'same-incipit-elsewhere']);
  });

  it('notes, without holding, an incipit-less shelf record of the genre a day off', () => {
    const r = run([entry({ incipit: 'Et dabo vobis', date: '2015-05-16' })],
      [doc({ id: 'mag:franciscus-i/apostolic-letter-2015-05-17', idStatus: 'provisional', date: '2015-05-17' })], new Map());
    expect(r.created).toHaveLength(1);
    expect(r.created[0]!.notes).toEqual(['a provisional shelf record of the genre stands a day off: mag:franciscus-i/apostolic-letter-2015-05-17 (2015-05-17)']);
  });
});

describe('createFromActa: what is held (spec §2, §3, §5)', () => {
  const reasons = (r: ReturnType<typeof run>) => r.held.map((h) => [h.reason, h.candidates.map((c) => c.id)]);

  it('does not create a matched entry', () => {
    const r = run([entry({})], [doc({ id: 'mag:franciscus-i/ius-nativum-2023', incipit: 'Ius nativum' })]);
    expect(r.created).toEqual([]);
    expect(r.held).toEqual([]);
  });

  it('holds a harvested category the registry does not create from the Acta, with the curated reason', () => {
    // *Epistulae Apostolicae* is created now (#72): only the occasional *Nuntii* is held. The entry
    // is the act's own (AAS 107 (2015) 344), whose id the harvest of #72 pinned there.
    const e = run([entry({ category: 'EPISTULAE APOSTOLICAE', incipit: 'While we walk', description: 'Ad Episcopos Nigeriae', date: '2015-03-02', volume: 107, year: 2015, page: 344 })], []);
    expect(e.held).toEqual([]);
    expect(e.created.map((c) => c.record.id)).toEqual(['mag:franciscus-i/while-we-walk-2015']);
    const n = run([entry({ category: 'NUNTII', incipit: null, description: 'Pro LVI Die Mundiali Pacis' })], []);
    expect(reasons(n)).toEqual([['not-created-category', []]]);
    expect(n.held[0]!.note).toBe(NOT_CREATED['Nuntii']);
  });

  it('restores the pre-#72 shelf gate under legacyGate, for the ungated report only', () => {
    const legacy = (entries: ActaEntry[]) => {
      const m = matchActa(entries, []);
      return createFromActa(m, [], '2026-09-12', ASS_DISTINCT, new Map(), { legacyGate: true });
    };
    const decretal = entry({ pope: 'Benedictus XVI', category: 'LITTERAE DECRETALES', incipit: 'Ego autem', date: '2010-05-30' });
    const g = legacy([decretal]);
    expect(g.created).toEqual([]);
    expect(reasons(g)).toEqual([['not-created-category', []]]);
    expect(g.held[0]!.note).toBe(`${LEGACY_GATE_NOTE}: the bulls shelf is not harvested for rp:benedictus-xvi`);
    // The gate's holds are marked on the row, for the report to tell them from the guards' (ruling 6d).
    expect(g.held.map((h) => h.legacyGate)).toEqual([true]);
    // The three categories #72 began creating were not created at all, for any pope.
    const ep = legacy([entry({ category: 'EPISTULAE APOSTOLICAE', incipit: 'While we walk', description: 'Ad Episcopos Nigeriae', date: '2015-03-02' })]);
    expect(ep.created).toEqual([]);
    expect(ep.held[0]!.note).toBe(`${LEGACY_GATE_NOTE}: Epistulae Apostolicae was not created from the Acta`);
    expect(ep.held.map((h) => h.legacyGate)).toEqual([true]);
    // A guard's hold in the same run carries no mark.
    const n = legacy([entry({ category: 'NUNTII', incipit: null, description: 'Pro LVI Die Mundiali Pacis' })]);
    expect(n.held.map((h) => [h.reason, h.legacyGate])).toEqual([['not-created-category', undefined]]);
    // A category whose shelf the pope's file carries passes the gate as before.
    expect(legacy([entry({ page: 263 })]).created.map((c) => c.record.id)).toEqual(['mag:franciscus-i/ius-nativum-2023']);
  });

  it('creates a decretal of Benedict XVI, whose bulls shelf is not harvested: no shelf gate (#72)', () => {
    const r = run([entry({ pope: 'Benedictus XVI', category: 'LITTERAE DECRETALES', incipit: 'Ego autem', date: '2010-05-30' })], [], new Map());
    expect(r.held).toEqual([]);
    expect(r.created.map((c) => c.record.id)).toEqual(['mag:benedictus-xvi/ego-autem-2010']);
    const u = run([entry({ pope: 'Leo XIV', date: '2025-05-09' })], []);
    expect(reasons(u)).toEqual([['pope-not-harvested', []]]);
  });

  it('creates a Litterae pastorales and a Nuntius televisificus entry as letter and message', () => {
    const r = run([
      entry({ pope: 'Benedictus XVI', category: 'LITTERAE PASTORALES', incipit: null, description: 'Ad Catholicos Hiberniae', date: '2010-03-19', year: 2010, volume: 102, page: 209 }),
      entry({ pope: 'Benedictus XVI', category: 'NUNTII TELEVISIFICI', incipit: null, description: 'Ad participes conventus', date: '2010-05-01', year: 2010, volume: 102, page: 300 }),
    ], []);
    expect(r.held).toEqual([]);
    expect(r.created.map((c) => c.record.genre)).toEqual(['letter', 'message']);
  });

  it('holds an entry dated before the pope\'s election: an earlier pontificate\'s act in brackets with no pope named', () => {
    const r = run([entry({ incipit: 'Admodum fideli', quoted: true, date: '2010-09-19', year: 2018, volume: 110, page: 1386 })], []);
    expect(reasons(r)).toEqual([['date-before-pontificate', []]]);
  });

  it('holds an ambiguous entry and both entries claiming one document, with the candidates', () => {
    const tarragona = [
      doc({ id: 'mag:franciscus-i/apostolic-letter-2013-10-13-1', idStatus: 'provisional', date: '2013-10-13' }),
      doc({ id: 'mag:franciscus-i/apostolic-letter-2013-10-13-2', idStatus: 'provisional', date: '2013-10-13' }),
    ];
    const a = run([entry({ incipit: 'Spiritus Domini', quoted: true, date: '2013-10-13' })], tarragona);
    expect(a.created).toEqual([]);
    expect(reasons(a)).toEqual([['ambiguous', tarragona.map((d) => d.id)]]);

    const c = run([
      entry({ category: 'LITTERAE APOSTOLICAE MOTU PROPRIO DATAE', incipit: 'Sedula Mater', date: '2016-08-15', page: 963 }),
      entry({ category: 'LITTERAE APOSTOLICAE MOTU PROPRIO DATAE', incipit: 'Humanam progressionem', date: '2016-08-15', page: 968 }),
    ], [doc({ id: 'mag:franciscus-i/apostolic-letter-2016-08-15', idStatus: 'provisional', date: '2016-08-15', characteristics: ['motu-proprio'] })]);
    expect(c.created).toEqual([]);
    expect(reasons(c)).toEqual([
      ['claimed-twice', ['mag:franciscus-i/apostolic-letter-2016-08-15']],
      ['claimed-twice', ['mag:franciscus-i/apostolic-letter-2016-08-15']],
    ]);
  });

  it('holds a class mismatch: a same-date record whose title carries the incipit (the discussion #30 shape)', () => {
    const shelf = doc({
      id: 'mag:franciscus-i/apostolic-letter-2015-05-28', idStatus: 'provisional', date: '2015-05-28',
      title: 'Lettera Apostolica in forma di “Motu Proprio” sulla Revisione dello Statuto del Fondo Pensioni Vaticano',
    });
    const r = run([entry({ category: 'LITTERAE APOSTOLICAE MOTU PROPRIO DATAE', incipit: 'Fondo Pensioni', quoted: true, date: '2015-05-28' })], [shelf]);
    expect(r.created).toEqual([]);
    expect(reasons(r)).toEqual([['class-mismatch', ['mag:franciscus-i/apostolic-letter-2015-05-28']]]);
  });

  it('holds a class mismatch by incipit slug, and by toponym in the title', () => {
    const bySlug = run([entry({ category: 'LITTERAE DECRETALES', incipit: 'Nihil per contentionem', date: '2015-05-17' })],
      [doc({ id: 'mag:franciscus-i/nihil-per-contentionem-2015', incipit: 'Nihil per contentionem', date: '2015-05-17' })]);
    expect(reasons(bySlug)).toEqual([['class-mismatch', ['mag:franciscus-i/nihil-per-contentionem-2015']]]);
    const byToponym = run([entry({ category: 'CONSTITUTIONES APOSTOLICAE', incipit: null, toponym: 'VuCArien.', description: 'dioecesis Vucariensis conditur', date: '2022-12-14' })],
      [doc({ id: 'mag:franciscus-i/x-2022', incipit: 'X', date: '2022-12-14', title: 'Lettera Apostolica: eretta la Diocesi di Vucariensis' })]);
    expect(reasons(byToponym)).toEqual([['class-mismatch', ['mag:franciscus-i/x-2022']]]);
  });

  it('holds a possible identity: a same-date record with no incipit, whatever its genre', () => {
    // vatican.va files a canonisation decretal on apost_letters as a Lettera Decretale
    // with no incipit; the Acta file it as Litterae Decretales with one.
    const r = run([entry({ category: 'LITTERAE DECRETALES', incipit: 'Nihil per contentionem', quoted: true, date: '2015-05-17' })],
      [doc({ id: 'mag:franciscus-i/apostolic-letter-2015-05-17', idStatus: 'provisional', date: '2015-05-17', title: 'Lettera Decretale con la quale …' })]);
    expect(r.created).toEqual([]);
    expect(reasons(r)).toEqual([['possible-identity', ['mag:franciscus-i/apostolic-letter-2015-05-17']]]);
    // A series message on the date, keyed by occasion and carrying no incipit, holds too.
    const s = run([entry({ incipit: 'Condividendo con l’amato fratello', quoted: true, date: '2015-08-06' })],
      [doc({ id: 'mag:franciscus-i/world-day-of-prayer-for-the-care-of-creation-2015', genre: 'message', date: '2015-08-06', series: { id: 'world-day-of-prayer-for-the-care-of-creation', year: 2015 } })]);
    expect(reasons(s)).toEqual([['possible-identity', ['mag:franciscus-i/world-day-of-prayer-for-the-care-of-creation-2015']]]);
  });

  it('holds a near-miss: a record of the genre a day off with the same incipit', () => {
    const r = run([entry({ incipit: 'Calicem quidem', date: '2022-01-22' })],
      [doc({ id: 'mag:franciscus-i/calicem-quidem-2022', incipit: 'Calicem quidem', date: '2022-01-21' })]);
    expect(r.created).toEqual([]);
    expect(reasons(r)).toEqual([['near-miss', ['mag:franciscus-i/calicem-quidem-2022']]]);
  });

  it('holds the same incipit elsewhere in the pontificate: same genre on any date, or any genre in the year', () => {
    const genre = run([entry({ category: 'CONSTITUTIONES APOSTOLICAE', incipit: 'Quo firmiores', date: '2017-05-04' })],
      [doc({ id: 'mag:franciscus-i/quo-firmiores-2013', incipit: 'Quo firmiores', genre: 'papal-bull', characteristics: ['apostolic-constitution'], date: '2013-05-01' })], new Map());
    expect(reasons(genre)).toEqual([['same-incipit-elsewhere', ['mag:franciscus-i/quo-firmiores-2013']]]);
    // Another genre, another date, same year: the collision rule would re-mint the shelf id.
    const year = run([entry({ category: 'LITTERAE DECRETALES', incipit: 'Venite benedicti', date: '2022-05-15' })],
      [doc({ id: 'mag:franciscus-i/venite-benedicti-2022', incipit: 'Venite benedicti', date: '2022-11-06' })], new Map());
    expect(reasons(year)).toEqual([['same-incipit-elsewhere', ['mag:franciscus-i/venite-benedicti-2022']]]);
    // Another genre, another year: held too since the shelf gate went (#72), by the widened check.
    const other = run([entry({ category: 'LITTERAE DECRETALES', incipit: 'Venite benedicti', date: '2022-05-15' })],
      [doc({ id: 'mag:franciscus-i/venite-benedicti-2013', incipit: 'Venite benedicti', date: '2013-11-10' })], new Map());
    expect(other.created).toEqual([]);
    expect(reasons(other)).toEqual([['same-incipit-elsewhere', ['mag:franciscus-i/venite-benedicti-2013']]]);
    expect(other.held[0]!.note).toContain('another genre and another year');
  });

  describe('the widened AAS guard (#72): every record of the pope, pinned entries flagged', () => {
    const quasPrimas = doc({
      id: 'mag:pius-xi/quas-primas-1925', incipit: 'Quas primas', genre: 'encyclical', issuerId: 'rp:pius-xi', date: '1925-12-11',
      source: { url: 'https://x/y', shelf: 'encyclicals', retrieved: '2026-01-01' },
    });
    const letter = entry({
      pope: 'Pius XI', series: 'AAS', volume: 22, year: 1930, page: 9001, category: 'EPISTULAE', date: '1930-03-02',
      incipit: 'Quas primas', description: 'Ad Episcopos', raw: '2 Martii 1930 Quas primas. Ad Episcopos .... 9001',
    });
    const pinOn = (e: ActaEntry, id: string, idStatus: ActaPin['idStatus'] = 'minted'): Map<string, ActaPin[]> => indexPins([{
      id, idStatus, ...(e.incipit !== null && idStatus === 'minted' ? { incipit: e.incipit } : {}),
      acta: { series: 'AAS', volume: e.volume, year: e.year, ...(e.part ? { part: e.part } : {}), page: e.page },
    }]);
    const create = (entries: ActaEntry[], docs: DocumentRecord[], pins: Map<string, ActaPin[]>) =>
      createFromActa(matchActa(entries, docs), docs, '2026-09-12', ASS_DISTINCT, pins);

    it('holds a new AAS entry whose incipit a record of another genre and year carries (widened same-incipit)', () => {
      const r = create([letter], [quasPrimas], new Map());
      expect(r.created).toEqual([]);
      expect(reasons(r)).toEqual([['same-incipit-elsewhere', ['mag:pius-xi/quas-primas-1925']]]);
      expect(r.flagged).toEqual([]);
    });

    it('creates and flags a pinned AAS entry that only the widened check fires on', () => {
      const r = create([letter], [quasPrimas], pinOn(letter, 'mag:pius-xi/quas-primas-1930'));
      expect(r.held).toEqual([]);
      expect(r.created.map((c) => c.record.id)).toEqual(['mag:pius-xi/quas-primas-1930']);
      expect(r.flagged.map((f) => [f.record.id, f.reason, f.candidates.map((c) => c.id)]))
        .toEqual([['mag:pius-xi/quas-primas-1930', 'same-incipit-elsewhere', ['mag:pius-xi/quas-primas-1925']]]);
      expect(r.flagged[0]!.entry).toBe(letter);
      // Against a shelf record: not an audit of the pinned records alone (§4.1 of the ungated report).
      expect(r.flagged[0]!.pinnedOnly).toBe(false);
      // A pin of another act on the reference is not this entry's: held, as a new entry is.
      const other = create([letter], [quasPrimas], pinOn(letter, 'mag:pius-xi/aliud-1930'));
      expect(reasons(other)).toEqual([['same-incipit-elsewhere', ['mag:pius-xi/quas-primas-1925']]]);
      expect(other.flagged).toEqual([]);
    });

    it('still holds a pinned entry that an existing check fires on', () => {
      const sameDay = { ...quasPrimas, id: 'mag:pius-xi/quas-primas-1930', date: letter.date };
      const r = create([letter], [sameDay], pinOn(letter, 'mag:pius-xi/quas-primas-1930'));
      expect(r.created).toEqual([]);
      expect(r.flagged).toEqual([]);
      expect(reasons(r)).toEqual([['class-mismatch', ['mag:pius-xi/quas-primas-1930']]]);
    });

    it('holds a Nuntius televisificus beside a same-date World Day message with series', () => {
      const tv = entry({
        pope: 'Benedictus XVI', category: 'NUNTII TELEVISIFICI', incipit: null, description: 'Ad participes conventus',
        date: '2010-05-01', year: 2010, volume: 102, page: 9002,
      });
      const worldDay = doc({
        id: 'mag:benedictus-xvi/world-day-of-prayer-for-vocations-2010', genre: 'message', issuerId: 'rp:benedictus-xvi', date: '2010-05-01',
        series: { id: 'world-day-of-prayer-for-vocations', year: 2010 },
      });
      // The join sends the entry to the message, the one record of the class on the date: never created.
      expect(matchActa([tv], [worldDay]).matches.map((m) => m.documentId)).toEqual([worldDay.id]);
      // Released to the creator (a claim the join drops), the guard holds it, pinned or not.
      for (const pins of [new Map<string, ActaPin[]>(), pinOn(tv, 'mag:benedictus-xvi/message-2010-05-01', 'provisional')]) {
        const released = { ...matchActa([], []), unmatched: [{ entry: tv, sameDate: [], nearMisses: [] }] };
        const r = createFromActa(released, [worldDay], '2026-09-12', ASS_DISTINCT, pins);
        expect(r.created).toEqual([]);
        expect(r.flagged).toEqual([]);
        expect(reasons(r)).toEqual([['possible-identity', ['mag:benedictus-xvi/world-day-of-prayer-for-vocations-2010']]]);
      }
    });
  });

  describe('the in-run guard (#72): created candidates against one another and the pins', () => {
    const first = entry({
      pope: 'Pius XI', series: 'AAS', volume: 22, year: 1930, page: 101, category: 'EPISTULAE', date: '1930-03-02',
      incipit: 'Cum proxime', description: 'Ad Episcopos', raw: '2 Martii 1930 Cum proxime. Ad Episcopos .... 101',
    });
    const second = { ...first, volume: 23, year: 1931, page: 202, date: '1931-05-10', raw: '10 Maii 1931 Cum proxime. Ad Episcopos .... 202' };
    const pinned = (e: ActaEntry, id: string): Map<string, ActaPin[]> =>
      indexPins([{ id, idStatus: 'minted', incipit: e.incipit!, acta: { series: 'AAS', volume: e.volume, year: e.year, page: e.page } }]);

    it('holds both of two new AAS entries of one pope with one incipit in different volumes', () => {
      const r = run([first, second], [], new Map());
      expect(r.created).toEqual([]);
      expect(r.flagged).toEqual([]);
      expect(reasons(r)).toEqual([
        ['same-incipit-elsewhere', ['mag:pius-xi/cum-proxime-1931']],
        ['same-incipit-elsewhere', ['mag:pius-xi/cum-proxime-1930']],
      ]);
      expect(r.held[0]!.note).toContain('AAS 23 (1931) 202');
      expect(r.held[1]!.note).toContain('AAS 22 (1930) 101');
    });

    it('holds the new entry and flags the pinned one when they share an incipit', () => {
      const r = run([first, second], [], pinned(first, 'mag:pius-xi/cum-proxime-1930'));
      expect(r.created.map((c) => c.record.id)).toEqual(['mag:pius-xi/cum-proxime-1930']);
      expect(reasons(r)).toEqual([['same-incipit-elsewhere', ['mag:pius-xi/cum-proxime-1930']]]);
      expect(r.held[0]!.entry).toBe(second);
      expect(r.held[0]!.note).toContain('AAS 22 (1930) 101');
      expect(r.flagged.map((f) => [f.record.id, f.reason, f.candidates.map((c) => c.id)]))
        .toEqual([['mag:pius-xi/cum-proxime-1930', 'same-incipit-elsewhere', ['mag:pius-xi/cum-proxime-1931']]]);
      expect(r.flagged[0]!.note).toContain('AAS 23 (1931) 202');
      // Against a held new entry of the run: §4.1.
      expect(r.flagged[0]!.pinnedOnly).toBe(false);
      // Two pinned acts of one incipit are both kept, each flagged: a pin is never held.
      const both = indexPins([...pinned(first, 'mag:pius-xi/cum-proxime-1930').values(), ...pinned(second, 'mag:pius-xi/cum-proxime-1931').values()].flat());
      const kept = run([first, second], [], both);
      expect(kept.held).toEqual([]);
      expect(kept.created.map((c) => c.record.id)).toEqual(['mag:pius-xi/cum-proxime-1930', 'mag:pius-xi/cum-proxime-1931']);
      expect(kept.flagged.map((f) => [f.record.id, f.reason])).toEqual([
        ['mag:pius-xi/cum-proxime-1930', 'same-incipit-elsewhere'], ['mag:pius-xi/cum-proxime-1931', 'same-incipit-elsewhere'],
      ]);
      // Each against the other pinned record only: an audit of the Acta-born records (§4.2).
      expect(kept.flagged.map((f) => f.pinnedOnly)).toEqual([true, true]);
      // A third, new entry of the incipit joins the candidates: the flags are no longer pinned-only.
      const third = { ...first, volume: 24, year: 1932, page: 404, date: '1932-01-06', raw: '6 Ian. 1932 Cum proxime. Ad Episcopos .... 404' };
      const mixed = run([first, second, third], [], both);
      expect(mixed.held.map((h) => h.entry)).toEqual([third]);
      expect(mixed.flagged.map((f) => [f.record.id, f.pinnedOnly])).toEqual([
        ['mag:pius-xi/cum-proxime-1930', false], ['mag:pius-xi/cum-proxime-1931', false],
      ]);
    });

    it('holds a new entry whose slug and year a pinned id carries, rather than re-minting the pin', () => {
      const sameYear = { ...second, volume: 22, year: 1930, page: 303, date: '1930-11-10' };
      const pins = pinned(first, 'mag:pius-xi/cum-proxime-1930');
      const r = run([first, sameYear], [], pins);
      expect(r.created.map((c) => c.record.id)).toEqual(['mag:pius-xi/cum-proxime-1930']);
      expect(r.created[0]!.entry).toBe(first);
      expect(r.held.map((h) => [h.entry, h.reason])).toEqual([[sameYear, 'id-collision']]);
      expect(r.held[0]!.note).toContain('AAS 22 (1930) 101');
      // The pin protects its id with its record absent from the run (held, or joined to a shelf record).
      const alone = run([sameYear], [], pins);
      expect(alone.created).toEqual([]);
      expect(alone.held.map((h) => h.reason)).toEqual(['id-collision']);
      expect(alone.held[0]!.note).toContain('would put the pinned id through the collision pass');
      // A full-date pin is left alone by the collision pass: the hold stands, as an identity question.
      const fullDate = run([sameYear], [], pinned(first, 'mag:pius-xi/cum-proxime-1930-03-02'));
      expect(fullDate.held.map((h) => h.reason)).toEqual(['id-collision']);
      expect(fullDate.held[0]!.note).toContain('the pinned act mag:pius-xi/cum-proxime-1930-03-02 (pinned on AAS 22 (1930) 101) shares the incipit *Cum proxime* and the year 1930; a human decides whether the entry is the same act');
      expect(fullDate.held[0]!.note).not.toContain('collision pass');
    });

    it('gives the retained record its full-date pin when the guard holds its only same-year peer (PR #79)', () => {
      // The pin was minted to the full date beside a peer of the year; the peer is now held,
      // so no surviving record leads the collision pass to restore the full date.
      const sameYear = { ...second, volume: 22, year: 1930, page: 303, date: '1930-11-10' };
      const pinnedId = 'mag:pius-xi/cum-proxime-1930-03-02';
      const pins = pinned(first, pinnedId);
      const r = run([first, sameYear], [], pins);
      expect(r.created.map((c) => [c.entry, c.record.id])).toEqual([[first, pinnedId]]);
      expect(r.held.map((h) => [h.entry, h.reason])).toEqual([[sameYear, 'id-collision']]);
      // As the orchestrator runs it: the collision pass leaves the lone full-date id alone, and the pin guard passes.
      const records = r.created.map((c) => c.record);
      const before = new Map(records.map((d) => [d, d.id]));
      resolveIncipitCollisions(records);
      expect(records.map((d) => d.id)).toEqual([pinnedId]);
      expect(() => assertPinnedIdsKept(before, new Set([pinnedId]))).not.toThrow();
      // Beside a same-year peer the run keeps (both pinned), the year form stands for the collision pass to extend.
      const both = indexPins([...pins.values(), ...pinned(sameYear, 'mag:pius-xi/cum-proxime-1930-11-10').values()].flat());
      const kept = run([first, sameYear], [], both);
      expect(kept.created.map((c) => c.record.id)).toEqual(['mag:pius-xi/cum-proxime-1930', 'mag:pius-xi/cum-proxime-1930']);
    });

    it('names the restored full-date id in the holds and flags that cite the retained record (PR #79)', () => {
      const fullFirst = 'mag:pius-xi/cum-proxime-1930-03-02';
      const fullSecond = 'mag:pius-xi/cum-proxime-1931-05-10';
      // (1) A new entry of another year held against the pinned record: its candidate is the record's restored id.
      const one = run([first, second], [], pinned(first, fullFirst));
      expect(one.created.map((c) => c.record.id)).toEqual([fullFirst]);
      expect(one.held.map((h) => [h.entry, h.candidates.map((c) => c.id)])).toEqual([[second, [fullFirst]]]);
      const written = new Set(one.created.map((c) => candidateKey(c.record)));
      expect(heldCandidate(one.held[0]!.candidates[0]!, written)).toBe(false);
      // (2) Two pinned records of other years, each restored: each flag's candidate is the other's restored id.
      const both = indexPins([...pinned(first, fullFirst).values(), ...pinned(second, fullSecond).values()].flat());
      const two = run([first, second], [], both);
      expect(two.created.map((c) => c.record.id)).toEqual([fullFirst, fullSecond]);
      expect(two.flagged.map((f) => [f.record.id, f.candidates.map((c) => c.id)])).toEqual([[fullFirst, [fullSecond]], [fullSecond, [fullFirst]]]);
      // (3) Two entries of one date with one incipit: the held one's note names the kept record by its restored id.
      const twin = { ...first, page: 120, raw: '2 Martii 1930 Cum proxime. Ad Episcopos .... 120' };
      const three = run([first, twin], [], pinned(first, fullFirst));
      expect(three.created.map((c) => c.record.id)).toEqual([fullFirst]);
      expect(three.held.map((h) => h.entry)).toEqual([twin]);
      expect(three.held[0]!.note).toContain(`the pinned record ${fullFirst} is kept`);
      expect(three.held[0]!.note).not.toMatch(/cum-proxime-1930(?![-\w])/);
      // The flag's candidate is the held twin, not the kept record: it keeps its own year-form id and stays held.
      const w3 = new Set(three.created.map((c) => candidateKey(c.record)));
      expect(three.flagged.map((f) => [f.record.id, f.candidates.map((c) => c.id)])).toEqual([[fullFirst, ['mag:pius-xi/cum-proxime-1930']]]);
      expect(heldCandidate(three.flagged[0]!.candidates[0]!, w3)).toBe(true);
    });

    it('keys a held year-form twin apart from the kept record of its id, date and title by its Acta reference (PR #79, CodeRabbit round 4)', () => {
      const yearId = 'mag:pius-xi/cum-proxime-1930';
      // Two entries of one date and incipit on two pages; the pinned one keeps the year-form id, the other is held.
      const twin = { ...first, page: 120, raw: '2 Martii 1930 Cum proxime. Ad Episcopos .... 120' };
      const r = run([first, twin], [], pinned(first, yearId));
      expect(r.created.map((c) => c.record.id)).toEqual([yearId]);
      expect(r.held.map((h) => h.entry)).toEqual([twin]);
      const kept = r.created[0]!.record;
      const flagged = r.flagged.find((f) => f.record === kept)!;
      const heldTwin = flagged.candidates.find((c) => c.id === yearId)!;
      // One id, date and title: without the reference the held twin would read as the kept record.
      expect([heldTwin.id, heldTwin.date, heldTwin.title]).toEqual([kept.id, kept.date, kept.title]);
      expect(heldTwin.actaRef).toBe('AAS:22:120');
      expect(candidateKey(heldTwin)).not.toBe(candidateKey(kept));
      const written = new Set(r.created.map((c) => candidateKey(c.record)));
      expect(heldCandidate(heldTwin, written)).toBe(true);
    });

    it('leaves a pin of another reference by its own id when the kept record of its key is restored (PR #79)', () => {
      const fullFirst = 'mag:pius-xi/cum-proxime-1930-03-02';
      const yearPin = 'mag:pius-xi/cum-proxime-1930';
      // A year-form pin on a reference absent from the run, and the kept record's own full-date pin, share a key.
      const pins = indexPins([...pinned(first, fullFirst).values(), ...pinned({ ...first, page: 999 }, yearPin).values()].flat());
      const later = { ...first, page: 300, date: '1930-06-01', raw: '1 Iunii 1930 Cum proxime. Ad Episcopos .... 300' };
      const r = run([first, later], [], pins);
      expect(r.created.map((c) => c.record.id)).toEqual([fullFirst]);
      const h = r.held.find((x) => x.entry === later)!;
      expect(h.note).toContain(`${yearPin} (pinned on AAS 22 (1930) 999)`);
      expect(h.note).not.toContain(`${fullFirst} (pinned on AAS 22 (1930) 999)`);
    });

    it('holds an incipit-less new entry beside a created act of the date on another reference', () => {
      const bare = { ...first, page: 404, incipit: null, raw: '2 Martii 1930 Ad Episcopos .... 404' };
      const r = run([first, bare], [], new Map());
      expect(r.created).toEqual([]);
      expect(r.held.map((h) => [h.entry, h.reason])).toEqual([[first, 'possible-identity'], [bare, 'possible-identity']]);
      expect(r.held[1]!.note).toContain('AAS 22 (1930) 101');
    });

    it('creates a pinned incipit-less act and holds a new entry of the date on another reference (in-run possible-identity)', () => {
      const bare = { ...first, page: 404, incipit: null, raw: '2 Martii 1930 Ad Episcopos .... 404' };
      const pins = indexPins([{ id: 'mag:pius-xi/letter-1930-03-02', idStatus: 'provisional', acta: { series: 'AAS', volume: 22, year: 1930, page: 404 } }]);
      const r = run([first, bare], [], pins);
      expect(r.created.map((c) => c.entry)).toEqual([bare]);
      expect(r.held.map((h) => [h.entry, h.reason])).toEqual([[first, 'possible-identity']]);
      expect(r.flagged.map((f) => [f.entry, f.reason, f.candidates.map((c) => c.id), f.pinnedOnly]))
        .toEqual([[bare, 'possible-identity', ['mag:pius-xi/cum-proxime-1930'], false]]);
      expect(r.flagged[0]!.note).toContain('AAS 22 (1930) 101');
    });

    it('merges the run\'s candidates into the flag the widened guard raised on a pinned record', () => {
      const shelf = doc({
        id: 'mag:pius-xi/cum-proxime-1925', incipit: 'Cum proxime', genre: 'encyclical', issuerId: 'rp:pius-xi', date: '1925-12-11',
        source: { url: 'https://x/y', shelf: 'encyclicals', retrieved: '2026-01-01' },
      });
      // Both pinned: a new one would be held by the widened guard and never reach the in-run guard.
      const both = indexPins([...pinned(first, 'mag:pius-xi/cum-proxime-1930').values(), ...pinned(second, 'mag:pius-xi/cum-proxime-1931').values()].flat());
      const r = run([first, second], [shelf], both);
      expect(r.held).toEqual([]);
      expect(r.created.map((c) => c.record.id)).toEqual(['mag:pius-xi/cum-proxime-1930', 'mag:pius-xi/cum-proxime-1931']);
      // One flag per record and reason: the shelf record and the other pinned record, the two notes joined;
      // a shelf candidate keeps the flag out of the pinned-only audit.
      expect(r.flagged.map((f) => [f.record.id, f.reason, f.candidates.map((c) => c.id), f.pinnedOnly])).toEqual([
        ['mag:pius-xi/cum-proxime-1930', 'same-incipit-elsewhere', ['mag:pius-xi/cum-proxime-1925', 'mag:pius-xi/cum-proxime-1931'], false],
        ['mag:pius-xi/cum-proxime-1931', 'same-incipit-elsewhere', ['mag:pius-xi/cum-proxime-1925', 'mag:pius-xi/cum-proxime-1930'], false],
      ]);
      expect(r.flagged[0]!.note).toContain('1925-12-11');
      expect(r.flagged[0]!.note).toContain('; another entry of the run carries the same incipit (AAS 23 (1931) 202');
    });

    // Spec §4.3: a record that already exists is not re-held. The older post-passes (page-shared,
    // the ASS/AAS slug-and-year pass, the same-date same-incipit pass) hold the new members of a
    // group with one pinned member and flag the pinned one.
    it('keeps and flags a pinned record whose page a new entry cites (page-shared), holding the new one', () => {
      const onPage = { ...first, incipit: 'Alia res', date: '1930-03-05', raw: '5 Martii 1930 Alia res. Ad Episcopos .... 101' };
      const r = run([first, onPage], [], pinned(first, 'mag:pius-xi/cum-proxime-1930'));
      expect(r.created.map((c) => c.record.id)).toEqual(['mag:pius-xi/cum-proxime-1930']);
      expect(r.held.map((h) => [h.entry, h.reason])).toEqual([[onPage, 'page-shared']]);
      expect(r.held[0]!.note).toContain('the pinned record mag:pius-xi/cum-proxime-1930 is kept');
      expect(r.flagged.map((f) => [f.record.id, f.reason, f.candidates.map((c) => c.id), f.pinnedOnly]))
        .toEqual([['mag:pius-xi/cum-proxime-1930', 'possible-identity', ['mag:pius-xi/alia-res-1930'], false]]);
      expect(r.flagged[0]!.note).toContain('AAS:22:101');
      // Two pinned records on one page keep today's behaviour: both held, loudly.
      const both = indexPins([...pinned(first, 'mag:pius-xi/cum-proxime-1930').values(), ...pinned(onPage, 'mag:pius-xi/alia-res-1930').values()].flat());
      const loud = run([first, onPage], [], both);
      expect(loud.created).toEqual([]);
      expect(loud.held.map((h) => h.reason)).toEqual(['page-shared', 'page-shared']);
    });

    it('keeps and flags a pinned record beside a new entry of its date and incipit (id-collision), holding the new one', () => {
      const twice = { ...first, page: 202, raw: '2 Martii 1930 Cum proxime. Ad Episcopos .... 202' };
      const r = run([first, twice], [], pinned(first, 'mag:pius-xi/cum-proxime-1930'));
      expect(r.created.map((c) => c.entry)).toEqual([first]);
      expect(r.held.map((h) => [h.entry, h.reason])).toEqual([[twice, 'id-collision']]);
      expect(r.held[0]!.note).toContain('the pinned record mag:pius-xi/cum-proxime-1930 is kept');
      expect(r.flagged.map((f) => [f.record.id, f.reason, f.pinnedOnly])).toEqual([['mag:pius-xi/cum-proxime-1930', 'possible-identity', false]]);
      expect(r.flagged[0]!.note).toContain('AAS 22 (1930) 202');
      // Two pinned keep today's behaviour.
      const both = indexPins([{ id: 'mag:pius-xi/cum-proxime-1930', idStatus: 'minted', incipit: 'Cum proxime', acta: { series: 'AAS', volume: 22, year: 1930, page: 101 } },
        { id: 'mag:pius-xi/cum-proxime-1930', idStatus: 'minted', incipit: 'Cum proxime', acta: { series: 'AAS', volume: 22, year: 1930, page: 202 } }]);
      expect(run([first, twice], [], both).held.map((h) => h.reason)).toEqual(['id-collision', 'id-collision']);
    });

    // PR #79 (CodeRabbit): a pinned record absent from the run is compared by incipit across years,
    // as a present one is (spec §4.3), not by its slug and year alone.
    it('holds a new entry whose incipit a pinned record absent from the run carries in another year', () => {
      const r = run([second], [], pinned(first, 'mag:pius-xi/cum-proxime-1930'));
      expect(r.created).toEqual([]);
      expect(r.held.map((h) => [h.entry, h.reason])).toEqual([[second, 'same-incipit-elsewhere']]);
      expect(r.held[0]!.note).toContain('mag:pius-xi/cum-proxime-1930 (pinned on AAS 22 (1930) 101)');
      // A distinct-acts row (ACTA_DISTINCT) naming the pin's reference lets it through.
      const distinct = { 'AAS:22:101': { distinctFrom: ['AAS:23:202'], evidence: 'test' } };
      const through = createFromActa(matchActa([second], []), [], '2026-09-12', ASS_DISTINCT, pinned(first, 'mag:pius-xi/cum-proxime-1930'), { actaDistinct: distinct });
      expect(through.created.map((c) => c.record.id)).toEqual(['mag:pius-xi/cum-proxime-1931']);
    });

    it('creates two entries of one incipit an ACTA_DISTINCT row rules distinct acts, and holds them without it', () => {
      const distinct = { 'AAS:22:101': { distinctFrom: ['AAS:23:202'], evidence: 'test' } };
      const r = createFromActa(matchActa([first, second], []), [], '2026-09-12', ASS_DISTINCT, new Map(), { actaDistinct: distinct });
      expect(r.held).toEqual([]);
      expect(r.created.map((c) => c.record.id)).toEqual(['mag:pius-xi/cum-proxime-1930', 'mag:pius-xi/cum-proxime-1931']);
      // Without the row both are held, as above; a row naming another reference releases neither.
      const other = createFromActa(matchActa([first, second], []), [], '2026-09-12', ASS_DISTINCT, new Map(), { actaDistinct: { 'AAS:22:101': { distinctFrom: ['AAS:23:203'], evidence: 'test' } } });
      expect(other.created).toEqual([]);
      expect(other.held.map((h) => h.reason)).toEqual(['same-incipit-elsewhere', 'same-incipit-elsewhere']);
    });

    // PR #79 (CodeRabbit, architecture): a provisional pin protects its reference's ordinal, not
    // whatever act the reference now carries; its genre and date must be the record's.
    it('counts a provisional pin as the record\'s only where its genre and date, ordinal stripped, are the record\'s', () => {
      const substitute = { ...first, page: 404, date: '1930-05-01', incipit: null, description: 'Ad Episcopum Alium', raw: '1 Maii 1930 Ad Episcopum Alium .... 404' };
      const other = { ...first, page: 500, date: '1930-05-01', incipit: 'Aliud opus', description: 'Ad Quendam', raw: '1 Maii 1930 Aliud opus. Ad Quendam .... 500' };
      const provisional = (id: string) => indexPins([{ id, idStatus: 'provisional', acta: { series: 'AAS', volume: 22, year: 1930, page: 404 } }]);
      // The pin names another date: not the record's pin, and the two new entries are held alike.
      const stale = run([substitute, other], [], provisional('mag:pius-xi/letter-1930-03-02'));
      expect(stale.created).toEqual([]);
      expect(stale.held.map((h) => [h.entry.page, h.reason])).toEqual([[404, 'possible-identity'], [500, 'possible-identity']]);
      // Another genre: the same.
      expect(run([substitute, other], [], provisional('mag:pius-xi/apostolic-letter-1930-05-01')).created).toEqual([]);
      // The record's genre and date, with an ordinal: pinned, kept and flagged, the other held.
      const kept = run([substitute, other], [], provisional('mag:pius-xi/letter-1930-05-01-2'));
      expect(kept.created.map((c) => c.entry)).toEqual([substitute]);
      expect(kept.held.map((h) => [h.entry, h.reason])).toEqual([[other, 'possible-identity']]);
    });
  });

  it('counts a brief as another genre for the guards, as it was before in-forma-brevis replaced the brief genre', () => {
    // Romanorum Pontificum (Benedict XV): the 1916 brief of the briefs shelf is not of the genre
    // of the 1914 apostolic letter the AAS index prints under the same common incipit. Since the
    // shelf gate went (#72) the widened check reads every genre, so it holds the letter all the
    // same; the note says which reach fired.
    const brief = doc({ id: 'mag:benedictus-xv/romanorum-pontificum-1916', incipit: 'Romanorum Pontificum', characteristics: ['in-forma-brevis'], date: '1916-02-25', issuerId: 'rp:benedictus-xv' });
    const r = run([entry({ series: 'AAS', volume: 7, year: 1915, pope: 'Benedictus XV', incipit: 'Romanorum Pontificum', date: '1914-12-31' })], [brief], new Map());
    expect(r.created).toEqual([]);
    expect(reasons(r)).toEqual([['same-incipit-elsewhere', ['mag:benedictus-xv/romanorum-pontificum-1916']]]);
    expect(r.held[0]!.note).toContain('another genre and another year');
    // Without the characteristic it is a record of the genre, and the old check holds.
    const letter = run([entry({ series: 'AAS', volume: 7, year: 1915, pope: 'Benedictus XV', incipit: 'Romanorum Pontificum', date: '1914-12-31' })],
      [{ ...brief, characteristics: undefined }], new Map());
    expect(reasons(letter)).toEqual([['same-incipit-elsewhere', ['mag:benedictus-xv/romanorum-pontificum-1916']]]);
    expect(letter.held[0]!.note).toContain('a record of the genre, or of the year');
  });

  it('holds both of two entries of one date with one incipit: the id scheme cannot tell them apart', () => {
    const r = run([
      entry({ category: 'LITTERAE DECRETALES', incipit: 'Vos autem', quoted: true, date: '2019-10-13', page: 1671 }),
      entry({ category: 'LITTERAE DECRETALES', incipit: 'Vos autem', quoted: true, date: '2019-10-13', page: 1674 }),
    ], []);
    expect(r.created).toEqual([]);
    expect(r.held.map((h) => h.reason)).toEqual(['id-collision', 'id-collision']);
    expect(r.held[0]!.note).toContain('AAS 115 (2023) 1671, 115 (2023) 1674');
  });

  it('creates an entry of an unprinted year\'s chain that a chain row confirmed (dateConfirmedBy), and holds it otherwise', () => {
    // match.ts correctedEntries sets `dateConfirmedBy` where a row marked `chain` gave the chain its year,
    // whether or not the row sits at the entry the chain's `dateNoteRef` names (the deferred addresses, ruling 3).
    const noted = entry({ page: 263, dateNote: 'the year column prints a ditto with nothing above it, or a token the OCR has broken: the year is not printed', dateNoteRef: '2023:9999' });
    expect(reasons(run([noted], []))).toEqual([['unresolvable-date', []]]);
    const r = run([{ ...noted, dateConfirmedBy: '2023:9998' }], []);
    expect(r.held).toEqual([]);
    expect(r.created).toHaveLength(1);
  });

  it('holds an entry whose printed date is not a calendar date', () => {
    const r = run([entry({ date: '2023-02-30' })], []);
    expect(reasons(r)).toEqual([['unresolvable-date', []]]);
  });

  it('does not report a non-harvested category as a hold: it is not attempted', () => {
    const r = run([entry({ category: 'CONSISTORIA', incipit: null, description: 'Consistorium secretum' })], []);
    expect(r.created).toEqual([]);
    expect(r.held).toEqual([]);
  });

  it('matches, and so does not create, an entry the curated index corrections re-date', () => {
    const key = '2016:602';
    const row = ACTA_INDEX_CORRECTIONS[key]!;
    const e = entry({ category: 'LITTERAE APOSTOLICAE MOTU PROPRIO DATAE', incipit: 'De Concordia inter Codices', quoted: true,
      date: row.printed, year: 2016, volume: 108, page: 602 });
    const shelf = doc({ id: 'mag:franciscus-i/de-concordia-inter-codices-2016', incipit: 'De Concordia inter Codices', date: row.date, characteristics: ['motu-proprio'] });
    const m = matchActa([e], [shelf]);
    expect(m.matches.map((x) => [x.documentId, x.entry.date])).toEqual([['mag:franciscus-i/de-concordia-inter-codices-2016', '2016-05-31']]);
    expect(m.matches[0]!.entry.raw).toBe(e.raw);
    const r = createFromActa(m, [shelf], '2026-09-12');
    expect(r.created).toEqual([]);
    expect(r.held).toEqual([]);
    // A row applies only to the printed date it records: another date on the same page is left alone.
    const m2 = matchActa([{ ...e, date: '2016-04-30' }], [shelf]);
    expect(m2.matches).toEqual([]);
  });
});

describe('the curated match override', () => {
  const key = 'AAS:116:189';
  const row = ACTA_MATCH_OVERRIDES[key]!;
  const finis = entry({ category: 'LITTERAE APOSTOLICAE MOTU PROPRIO DATAE', incipit: 'Finis et modus', quoted: true,
    description: 'De limitibus et de rationibus administrationis ordinariae', date: '2024-01-16', year: 2024, volume: 116, page: 189 });
  const decree = doc({ id: 'mag:franciscus-i/apostolic-letter-2024-01-16-1', idStatus: 'provisional', date: '2024-01-16',
    characteristics: ['motu-proprio'], title: 'Decreto del Sommo Pontefice Francesco relativo alla pubblicazione di provvedimenti normativi' });
  const letter = doc({ id: 'mag:franciscus-i/apostolic-letter-2024-01-16-2', idStatus: 'provisional', date: '2024-01-16',
    title: "Lettera Apostolica in forma di Motu Proprio circa i limiti e le modalità dell'ordinaria amministrazione" });

  it('sends the entry to the document the row names, before and without the class rule', () => {
    expect(row.documentId).toBe(letter.id);
    const m = matchActa([finis], [decree, letter]);
    expect(m.matches.map((x) => [x.documentId, x.by])).toEqual([[letter.id, 'curated']]);
    expect(m.unmatched).toEqual([]);
    // Without the row the class rule picks the decree, the only candidate of the class.
    const plain = matchActa([{ ...finis, page: 190 }], [decree, letter]);
    expect(plain.matches.map((x) => [x.documentId, x.by])).toEqual([[decree.id, 'unique']]);
    // And the creator has nothing to make of an overridden entry.
    expect(createFromActa(m, [decree, letter], '2026-09-12').created).toEqual([]);
  });

  it('on a re-run over saved records, the row is met by the shelf record that took the entry\'s pin (#71), and only by such a record', () => {
    const pinnedId = 'mag:franciscus-i/finis-et-modus-2024';
    const successor = () => pinnedId;
    const joined = { ...letter, id: pinnedId, idStatus: 'minted' as const, incipit: 'Finis et modus',
      source: { url: 'https://x/y', shelf: 'motu_proprio', alsoShelvedAs: ['aas/2024'], retrieved: '2026-01-01' } };
    const m = matchActa([finis], [decree, joined], { successor });
    expect(m.matches.map((x) => [x.documentId, x.by])).toEqual([[pinnedId, 'curated']]);
    // Another record renumbered onto the id the row names does not displace the record that took the pin.
    const renumbered = { ...decree, id: letter.id };
    expect(matchActa([finis], [renumbered, joined], { successor }).matches.map((x) => [x.documentId, x.by])).toEqual([[pinnedId, 'curated']]);
    // Without the pins the row names no record and the class rule decides, as before the join.
    expect(matchActa([finis], [decree, joined]).matches.map((x) => [x.documentId, x.by])).toEqual([[decree.id, 'unique']]);
    // An Acta-born record under the pinned id is not the shelf record the row names.
    const born = { ...joined, source: { url: null, shelf: 'aas/2024', retrieved: '2026-01-01' } };
    expect(matchActa([finis], [decree, born], { successor }).matches.map((x) => x.by)).not.toContain('curated');
  });

  it('is ignored when the named document is not among the shelf records', () => {
    const m = matchActa([finis], [decree]);
    expect(m.matches.map((x) => [x.documentId, x.by])).toEqual([[decree.id, 'unique']]);
  });
});

describe('createFromActa on the volumes (acta volumes spec §5)', () => {
  const pius = (over: Partial<ActaEntry>) => entry({
    pope: 'Pius XI', year: 1931, volume: 23, category: 'CONSTITUTIONES APOSTOLICAE', date: '1931-03-27',
    incipit: 'Pastoris aeterni', description: 'Lacus Salsi et Sacramentensis: dismembrationis et erectionis novae dioecesis Renensis',
    raw: '1931 Martii        27   Pastoris aeterni. - Lacus Salsi et Sacramentensis: dismem­ / brationis et erectionis novae dioecesis Renensis .... 366',
    page: 366, ...over,
  });

  it('cites the whole-volume PDF as source.url for a volume source, with the fixture\'s retrieval date', () => {
    const r = run([pius({})], []);
    expect(r.created).toHaveLength(1);
    expect(r.created[0]!.record).toMatchObject({
      id: 'mag:pius-xi/pastoris-aeterni-1931', issuerId: 'rp:pius-xi', genre: 'papal-bull', characteristics: ['apostolic-constitution'],
      source: { url: 'https://www.vatican.va/archive/aas/documents/AAS-23-1931-ocr.pdf', shelf: 'aas/1931', retrieved: '2026-09-12' },
      acta: { series: 'AAS', volume: 23, year: 1931, page: 366 },
    });
    // The retrieval date defaults to the source's when none is given.
    const d = createFromActa(matchActa([pius({})], []), []);
    expect(d.created[0]!.record.source!.retrieved).toBe('2026-09-13');
    // A part carries into acta.part and into the URL.
    const part = createFromActa(matchActa([entry({
      pope: 'Benedictus XV', year: 1917, volume: 9, part: 'I', page: 53, date: '1915-08-11', incipit: 'Benigne annuentes',
      description: 'Plenaria indulgentia conceditur pro festo Bb. Agathangeli et Cassiani',
    })], []), []);
    expect(part.created[0]!.record.acta).toEqual({ series: 'AAS', volume: 9, year: 1917, part: 'I', page: 53 });
    expect(part.created[0]!.record.source!.url).toBe('https://www.vatican.va/archive/aas/documents/AAS-09-I-1917-ocr.pdf');
    // An index PDF (2012) has no volume URL.
    const idx = run([entry({ pope: 'Benedictus XVI', year: 2012, volume: 104, page: 404, date: '2012-01-10', incipit: 'Quo aptius' })], []);
    expect(idx.created[0]!.record.source).toEqual({ url: null, shelf: 'aas/2012', retrieved: '2026-09-12' });
  });

  it('creates an Epistula for any pope (#72)', () => {
    const letter = (pope: string, date: string, page = 49) => entry({
      pope, category: 'EPISTOLAE', date, year: 1931, volume: 23, incipit: 'Quoniam annus', description: 'Ad R. P. D. Iulium Zichy', page,
    });
    const created = run([letter('Pius XI', '1930-12-13')], []);
    expect(created.created.map((c) => [c.record.id, c.record.genre, c.record.sourceGenreLabel])).toEqual([['mag:pius-xi/quoniam-annus-1930', 'letter', 'Epistulae']]);
    const other = run([letter('Benedictus XV', '1917-12-13'), letter('Franciscus', '2023-12-13', 50)], []);
    expect(other.held).toEqual([]);
    expect(other.created.map((c) => c.record.id.split('/')[1])).toEqual(['quoniam-annus-1917', 'quoniam-annus-2023']);
  });

  it('holds an entry whose page a matched document or another entry already cites, the note agreeing in number', () => {
    const notes = (r: ReturnType<typeof run>) => r.held.map((h) => [h.reason, h.note.replace(/ the same page .*$/, '')]);
    // A matched shelf document alone on the page: singular.
    const shelf = doc({ id: 'mag:franciscus-i/ius-nativum-2023', incipit: 'Ius nativum', date: '2023-02-20' });
    const one = run([entry({ page: 263 }), entry({ incipit: 'Alterum opus', date: '2023-02-21', page: 263 })], [shelf]);
    expect(notes(one)).toEqual([['page-shared', 'a matched shelf document cites']]);
    // Two other entries of the index and no match: plural.
    const three = run([
      entry({ incipit: 'Primum opus', date: '2023-02-21', page: 264 }),
      entry({ incipit: 'Alterum opus', date: '2023-02-22', page: 264 }),
      entry({ incipit: 'Tertium opus', date: '2023-02-23', page: 264 }),
    ], []);
    expect(notes(three)).toEqual(Array(3).fill(['page-shared', '2 other entries of the index cite']));
    // A match and one other entry: plural.
    const mixed = run([entry({ page: 263 }), entry({ incipit: 'Alterum opus', date: '2023-02-21', page: 263 }), entry({ incipit: 'Tertium opus', date: '2023-02-22', page: 263 })], [shelf]);
    expect(notes(mixed)).toEqual(Array(2).fill(['page-shared', 'a matched shelf document and 1 other entry of the index cite']));
  });

  // PR #79 (CodeRabbit): a pinned entry on a page a matched shelf document cites is no flag but an
  // identity question; writing both would fail invariant 25 after the harvest, so it fails before.
  it('throws, naming the page, the shelf record and the pin, when a pinned entry shares its page with a matched shelf document', () => {
    const shelf = doc({ id: 'mag:franciscus-i/ius-nativum-2023', incipit: 'Ius nativum', date: '2023-02-20' });
    const alt = entry({ incipit: 'Alterum opus', date: '2023-02-21', page: 263 });
    const pins = indexPins([{ id: 'mag:franciscus-i/alterum-opus-2023', idStatus: 'minted', incipit: 'Alterum opus', acta: { series: 'AAS', volume: 115, year: 2023, page: 263 } }]);
    expect(() => run([entry({ page: 263 }), alt], [shelf], pins))
      .toThrow(/AAS:115:263.*mag:franciscus-i\/ius-nativum-2023.*mag:franciscus-i\/alterum-opus-2023.*ACTA_SHARED_PAGES/);
  });

  it('never creates a month-only entry, and holds an OCR-damaged incipit or toponym', () => {
    const month = run([pius({ date: '1929-03', incipit: 'Pro munere', page: 317 })], []);
    expect(month.created).toEqual([]);
    expect(month.held.map((h) => [h.reason, h.note.slice(0, 30)])).toEqual([['unresolvable-date', 'the index dates the entry to 1']]);
    const damaged = run([
      pius({ toponym: 'B (IARENSIS', incipit: null, description: 'Peramplum Berberatensis. In Africae Mediae natione dioecesis Buarensis constituitur', page: 280, date: '1978-02-27', pope: 'Paulus VI', year: 1978, volume: 70 }),
      pius({ incipit: 'Tui in S. C. de Propaganda Fide', page: 281 }),
      pius({ incipit: 'Cum sit', page: 282 }),
      // The OCR of a volume (phase 2b-ii-a): a mark, a digit, a full stop, a lower-case initial no incipit carries.
      pius({ incipit: 'Providet!tissimum Deum', page: 283 }),
      pius({ incipit: 'Quae. feliciter', page: 284 }),
      pius({ incipit: 'ut tibi iisque', page: 285 }),
      pius({ incipit: 'Honesta"quaelibet', page: 286 }),
      // A lone capital hyphenated to the see (`G-UYANAE`, AAS 51 (1959) 21; `G-AUHATINAE`, AAS 62 (1970) 29; phase 2b-ii-b).
      pius({ toponym: 'G-UYANAE HOLLANDICAE (Paramariboënsis)', incipit: 'Cum apostolicus', description: 'Apostolicus Vicariatus', page: 287, category: 'CONSTITUTIONES APOSTOLICAE' }),
    ], []);
    expect(damaged.held.map((h) => [h.entry.page, h.reason])).toEqual([[280, 'ocr-damaged'], [283, 'ocr-damaged'], [284, 'ocr-damaged'], [285, 'ocr-damaged'], [286, 'ocr-damaged'], [287, 'ocr-damaged']]);
    expect(damaged.created.map((c) => c.entry.page)).toEqual([281, 282]);
    // The index PDFs are typeset: a digit or a full stop in an incipit is the print (`Lex N. DCXXVI`, 2019).
    const typeset = run([
      entry({ pope: 'Franciscus', year: 2019, volume: 111, category: 'LITTERAE APOSTOLICAE MOTU PROPRIO DATAE', date: '2019-06-01', page: 1, incipit: 'Lex N. DCXXVI', description: 'De re', raw: 'x' }),
      entry({ pope: 'Franciscus', year: 2019, volume: 111, category: 'LITTERAE APOSTOLICAE', date: '2019-11-30', page: 2, incipit: 'Il 30 novembre 2019', quoted: true, description: 'De re', raw: 'x' }),
      // No pins: the committed pin of *Il 30 novembre 2019* stands on its own reference, and would hold this one (PR #79).
    ], [], new Map());
    expect(typeset.created.map((c) => c.entry.page)).toEqual([1, 2]);
    // A toponym-and-incipit constitution of 1958 mints from the incipit, the toponym in the title.
    const both = run([entry({
      pope: 'Pius XII', year: 1958, volume: 50, category: 'CONSTITUTIONES APOSTOLICAE', date: '1957-04-10', page: 24,
      toponym: 'SANTAREMENSIS (Obidensis)', incipit: 'Cum sit', description: 'Distractis quibusdam municipiis',
      raw: '1957 Apr. 10 SANTAREMENSIS (Obidensis). Cum sit. - Distractis quibusdam municipiis 24',
    })], []);
    expect(both.created[0]!.record).toMatchObject({ id: 'mag:pius-xii/cum-sit-1957', title: 'Santaremensis (Obidensis). Cum sit. Distractis quibusdam municipiis' });
  });

  it('creates the second entry of a curated split, whose incipit the row reads from the act, though a volume\'s digit would hold it', () => {
    // ACTA_INDEX_SPLITS (PR #79): *Il 27 aprile*, AAS 9-I (1917) 265, the date its incipit opens with being the letter's text.
    const letter = pius({ pope: 'Benedictus XV', year: 1917, volume: 9, part: 'I', category: 'EPISTOLAE', date: '1917-05-05', page: 265,
      incipit: 'Il 27 aprile', description: 'Ad Petrum S. R. E. card. Gasparri', raw: 'aprile. - Ad Petrum S. R. E. card. Gasparri' });
    expect(run([letter], [], new Map()).held.map((h) => h.reason)).toEqual(['ocr-damaged']);
    expect(run([{ ...letter, incipitCurated: true }], [], new Map()).created.map((c) => c.record.id)).toEqual(['mag:benedictus-xv/il-27-aprile-1917']);
  });
});

describe('createFromActa on the volumes of 1979-2002 and the index PDFs of 2010-2014 (acta volumes spec §9, phase 2b-ii-c)', () => {
  const jp2 = (over: Partial<ActaEntry>) => entry({
    pope: 'Ioannes Paulus II', year: 1983, volume: 75, part: 'I', category: 'CONSTITUTIONES APOSTOLICAE', date: '1982-09-10',
    toponym: 'SAMOA-PAGOPAGENSIS', incipit: 'Studiose quidem', description: 'Regio civili ratione «Samoa Americana» appellata a dioecesi Samoa-Apiana et Tokelauana distrahitur',
    raw: '1982 Sept. 10 SAMOA-PAGOPAGENSIS. Studiose quidem. - Regio civili ratione / «Samoa Americana» appellata … 5', page: 5, ...over,
  });
  const jdoc = (over: Partial<DocumentRecord> & { id: string }) => doc({ issuerId: 'rp:ioannes-paulus-ii', ...over });

  it('cites the 1983 part-I PDF by the name the index page gives it, with part I on the reference', () => {
    const r = run([jp2({})], []);
    expect(r.created[0]!.record).toMatchObject({
      id: 'mag:ioannes-paulus-ii/studiose-quidem-1982', title: 'Samoa-Pagopagensis. Studiose quidem. Regio civili ratione «Samoa Americana» appellata a dioecesi Samoa-Apiana et Tokelauana distrahitur',
      source: { url: 'https://www.vatican.va/archive/aas/documents/AAS-75-1983-I-ocr.pdf', shelf: 'aas/1983', retrieved: '2026-09-12' },
      acta: { series: 'AAS', volume: 75, year: 1983, part: 'I', page: 5 },
    });
    // An index PDF of 2010-2014 cites null, as 2015-2024 do.
    const b = run([entry({ pope: 'Benedictus XVI', year: 2010, volume: 102, date: '2008-10-19', page: 205, incipit: 'Coniuges christiani', quoted: true, description: 'Venerabilibus Dei Servis Ludovico Martin et Zélie Mariae Guérin Beatorum honores decernuntur' })], []);
    expect(b.created[0]!.record.source).toEqual({ url: null, shelf: 'aas/2010', retrieved: '2026-09-12' });
  });

  it('holds an incipit the OCR split, set in capitals or opened with a J before a consonant, and lets the words A, E, O, I, È stand', () => {
    const r = run([
      jp2({ incipit: 'M ementote sermonis', page: 905, year: 1996, volume: 88, part: undefined, category: 'LITTERAE DECRETALES', date: '1995-05-21', toponym: null }),
      jp2({ incipit: 'QUO maius', page: 597, date: '1983-02-10', toponym: 'ACAPUICANA' }),
      jp2({ incipit: 'Jn vita eorum', page: 221, year: 1993, volume: 85, part: undefined, category: 'LITTERAE DECRETALES', date: '1991-11-17', toponym: null }),
      jp2({ incipit: 'A Domino est', page: 750, year: 2013, volume: 105, part: undefined, category: 'LITTERAE APOSTOLICAE', date: '2011-05-15', toponym: null, pope: 'Benedictus XVI' }),
      jp2({ incipit: 'E supremi', page: 6, date: '1982-09-11', toponym: null, category: 'LITTERAE APOSTOLICAE' }),
      jp2({ incipit: 'È certo ben noto', page: 7, date: '1982-09-12', toponym: null, category: 'LITTERAE APOSTOLICAE' }),
      jp2({ incipit: 'I rapidi progressi', page: 8, date: '1982-09-13', toponym: null, category: 'LITTERAE APOSTOLICAE' }),
      // A lone capital before the dash of a double see: the OCR's fragment of *Tamalensis* (AAS 48 (1956) 862).
      jp2({ toponym: 'S - KETAËNSIS (Navrongensis)', incipit: 'Semper fuit', page: 649, date: '1956-04-23', pope: 'Pius XII', year: 1956, volume: 48, part: undefined }),
    ], []);
    expect(r.held.map((h) => [h.entry.page, h.reason])).toEqual([[905, 'ocr-damaged'], [597, 'ocr-damaged'], [221, 'ocr-damaged'], [649, 'ocr-damaged']]);
    expect(r.created.map((c) => c.record.id)).toEqual([
      'mag:benedictus-xvi/a-domino-est-2011', 'mag:ioannes-paulus-ii/e-supremi-1982', 'mag:ioannes-paulus-ii/e-certo-ben-noto-1982', 'mag:ioannes-paulus-ii/i-rapidi-progressi-1982',
    ]);
  });

  it('holds the later printing of an act the Acta print twice (ACTA_REPRINTS), and an entry cited at two pages no row settles', () => {
    // *Ibi vacabimus*: AAS 104 (2012) 482 the record, AAS 112 (2020) 479 a reprint; the same entry twice would otherwise collide.
    const twice = [
      entry({ pope: 'Benedictus XVI', year: 2012, volume: 104, page: 482, date: '2011-07-03', incipit: 'Ibi vacabimus', quoted: true, description: 'Venerabili Dei Servo Ioanni Scheffler, Beatorum honores decernuntur' }),
      entry({ pope: 'Benedictus XVI', year: 2020, volume: 112, page: 479, date: '2011-07-03', incipit: 'Ibi vacabimus', quoted: true, description: 'Venerabili Servo Dei Ioanni Scheffler Beatorum honores decernuntur' }),
    ];
    const r = run(twice, []);
    expect(r.created.map((c) => [c.record.id, c.record.acta!.year, c.record.acta!.page])).toEqual([['mag:benedictus-xvi/ibi-vacabimus-2011', 2012, 482]]);
    expect(r.held.map((h) => [h.entry.page, h.reason, h.note.slice(0, 70)])).toEqual([[479, 'reprint', 'the later printing of an act the Acta print twice; the citation of rec']]);
    // *Deus caritas* at `138, 261` (the 2014 index): created at 138 because the row keys 261 to 138; the same
    // entry with a page no row settles is held.
    const dc = (page: number, alsoPages: number[]) => entry({ pope: 'Benedictus XVI', year: 2014, volume: 106, page, alsoPages, date: '2011-10-08', incipit: 'Deus caritas', quoted: true, description: 'Venerabili Servae Dei Mariae Janer Anglarill Beatorum honores decernuntur' });
    expect(run([dc(138, [261])], []).created.map((c) => c.record.acta!.page)).toEqual([138]);
    const unsettled = run([dc(138, [300])], []);
    expect(unsettled.created).toEqual([]);
    expect(unsettled.held.map((h) => [h.reason, h.note.slice(0, 50)])).toEqual([['reprint', 'the index cites the act at pages 138, 300; the cit']]);
  });

  it('holds a possible identity for an entry printing neither incipit nor toponym beside a same-date record of the genre', () => {
    // AAS 91 (1999) 849, `Nova statuta Academiarum theologicarum approbantur`, beside the shelf's *Inter munera academiarum*.
    const r = run([jp2({ year: 1999, volume: 91, part: undefined, page: 849, category: 'LITTERAE APOSTOLICAE MOTU PROPRIO DATAE', date: '1999-01-28', incipit: null, toponym: null, description: 'Nova statuta Academiarum theologicarum approbantur' })],
      [jdoc({ id: 'mag:ioannes-paulus-ii/inter-munera-academiarum-1999', date: '1999-01-28', incipit: 'Inter Munera Academiarum', title: 'Inter Munera Academiarum' })]);
    expect(r.created).toEqual([]);
    expect(r.held.map((h) => [h.reason, h.candidates.map((c) => c.id)])).toEqual([['possible-identity', ['mag:ioannes-paulus-ii/inter-munera-academiarum-1999']]]);
    // With an incipit, the same shelf record is an ordinary class mismatch or nothing.
    const withIncipit = run([jp2({ year: 1999, volume: 91, part: undefined, page: 849, category: 'LITTERAE APOSTOLICAE MOTU PROPRIO DATAE', date: '1999-01-28', incipit: 'Inter munera', toponym: null, description: 'Nova statuta' })],
      [jdoc({ id: 'mag:ioannes-paulus-ii/alia-1999', date: '1999-01-28', incipit: 'Alia res', title: 'Alia res' })]);
    expect(withIncipit.created).toHaveLength(1);
  });

  it('sees through the shelf\'s parenthesised incipit in the guard: the same incipit elsewhere in the year holds', () => {
    // The shelf's `Constat Christifideles (Sanctus Franciscus Assisiensis)` of 2 August 1982 against the index's
    // *Constat Christifideles* of 11 August 1982 (AAS 74 (1982) 1105).
    const r = run([jp2({ year: 1982, volume: 74, part: undefined, page: 1105, category: 'LITTERAE APOSTOLICAE', date: '1982-08-11', incipit: 'Constat Christifideles', toponym: null, description: 'Beata Maria Virgo Regina' })],
      [jdoc({ id: 'mag:ioannes-paulus-ii/constat-christifideles-sanctus-franciscus-assisiensis-1982', date: '1982-08-02', incipit: 'Constat Christifideles (Sanctus Franciscus Assisiensis)', title: 'Constat Christifideles (Sanctus Franciscus Assisiensis)' })]);
    expect(r.created).toEqual([]);
    expect(r.held.map((h) => h.reason)).toEqual(['same-incipit-elsewhere']);
  });

  it('creates an Epistula and a decretal of Benedict XVI and a decretal of John Paul II, whatever the shelves (#72)', () => {
    const r = run([
      jp2({ year: 2011, volume: 103, part: undefined, page: 168, category: 'LITTERAE DECRETALES', date: '2009-04-26', incipit: 'Accipite armaturam', quoted: true, toponym: null, description: 'Quibus beato Nonio Sanctorum honores decernuntur', pope: 'Benedictus XVI' }),
      jp2({ year: 1994, volume: 86, part: undefined, page: 305, category: 'LITTERAE DECRETALES', date: '1992-05-31', incipit: 'Notum feci vobis', quoted: true, toponym: null, description: 'Beatus Claudius La Colombière Sanctus renuntiatur' }),
      jp2({ year: 1980, volume: 72, part: undefined, page: 5, category: 'EPISTULAE', date: '1980-01-02', incipit: null, toponym: null, description: 'Ad Patriarchas' }),
    ], []);
    expect(r.held).toEqual([]);
    expect(r.created.map((c) => c.record.id)).toEqual(['mag:benedictus-xvi/accipite-armaturam-2009', 'mag:ioannes-paulus-ii/notum-feci-vobis-1992', expect.stringMatching(/^mag:ioannes-paulus-ii\/letter-1980/)]);
  });
});

describe('ASS-born documents (2c-iii spec §6)', () => {
  const evidence = (over: Partial<AssEntry['evidence']> = {}): AssEntry['evidence'] => ({
    heading: 'BREVE', salutation: 'PIUS PP. IX', opening: '', dateline: null, header: '', subscription: null, ...over,
  });
  const ass = (over: Partial<Omit<AssEntry, 'evidence'>> & { evidence?: Partial<AssEntry['evidence']> }): AssEntry => {
    const { evidence: ev, ...rest } = over;
    return {
      series: 'ASS', volume: 8, year: 1874, page: 100, pope: 'Pius IX', category: 'BREVE', date: '1874-05-12',
      incipit: null, quoted: false, toponym: null, description: 'Breve quo indulgentiae conceduntur', raw: '',
      opening: 'Cum sicut accepimus in ecclesia', anchor: 'dateline', ...rest, evidence: evidence(ev),
    };
  };

  it('creates a Pius IX brief with no shelf behind it: no shelf gate, though his page is flat (shelves: [])', () => {
    const r = run([ass({})], []);
    expect(r.held).toEqual([]);
    expect(r.created.map((c) => c.record)).toEqual([{
      id: 'mag:pius-ix/cum-sicut-1874',
      title: 'Breve quo indulgentiae conceduntur',
      idStatus: 'minted',
      genre: 'apostolic-letter',
      issuerId: 'rp:pius-ix',
      issuerType: 'pope',
      date: '1874-05-12',
      source: { url: 'https://www.vatican.va/archive/ass/documents/ASS-08-1874-75-ocr.pdf', shelf: 'ass/1874', retrieved: '2026-09-12' },
      incipit: 'Cum sicut',
      characteristics: ['in-forma-brevis'],
      sourceGenreLabel: 'Brevia',
      acta: { series: 'ASS', volume: 8, year: 1874, page: 100 },
    }]);
  });

  it('joins the words a line break split in an ASS title: a soft hyphen, or a hyphen between two lower-case letters (#75)', () => {
    const title = (description: string) => run([ass({ description })], []).created[0]!.record.title;
    // ASS 17 (1885) 417: a soft hyphen (U+00AD) and the space the line break left.
    expect(title('ne catholicos Missionarios aliqua consequatur per\u00ad nicies ex bellicis')).toBe('ne catholicos Missionarios aliqua consequatur pernicies ex bellicis');
    expect(title('QUINQUAGESIMO SUI PRESBY\u00ad TERATUS ANNO')).toBe('QUINQUAGESIMO SUI PRESBYTERATUS ANNO');
    // ASS 15 (1882) 97: a plain hyphen at the line's end.
    expect(title('incitatos Hi- bernorum animos')).toBe('incitatos Hibernorum animos');
    // Not a line break: an OCR full stop read as a hyphen before a capital (ASS 14 (1882) 481), left for a curated row.
    expect(title('De Ordine s- Basilii M.')).toBe('De Ordine s- Basilii M.');
  });

  it('reads an ASS title from its ASS_TITLES row, and throws on a row whose printed title the harvest no longer computes (#75)', () => {
    const create = (e: AssEntry, assTitles: Readonly<Record<string, AssTitleRow>>) =>
      createFromActa(matchActa([e], []), [], '2026-09-12', ASS_DISTINCT, new Map(), { assTitles });
    const e = ass({ description: 'De Ordine s- Basilii M.' });
    const rows = { 'ASS:8:100': { printed: 'De Ordine s- Basilii M.', title: 'De Ordine s. Basilii M.', evidence: 'test' } };
    expect(create(e, rows).created[0]!.record.title).toBe('De Ordine s. Basilii M.');
    // No row: the title as assTitle computes it.
    expect(create(e, {}).created[0]!.record.title).toBe('De Ordine s- Basilii M.');
    // The harvest now computes another title: the row is stale.
    expect(() => create({ ...e, description: 'De Ordine s. Basilii M.' }, rows)).toThrow(/stale ASS_TITLES row ASS:8:100/);
  });

  it('mints Pius X\'s brief *Christiani nominis* of 22 January 1908 from the first two words of its opening', () => {
    const r = run([ass({
      volume: 41, year: 1908, page: 5, pope: 'Pius X', date: '1908-01-22',
      opening: 'Christiani nominis dum nullo quidem tempore acerrimi desunt', evidence: { salutation: 'PIUS PP. X' },
    })], [], new Map());
    expect(r.created.map((c) => c.record.id)).toEqual(['mag:pius-x/christiani-nominis-1908']);
    expect(r.created[0]!.record.source!.shelf).toBe('ass/1908');
  });

  it('holds an entry whose opening starts with the incipit of a record of another genre, on another date of the pontificate', () => {
    const shelf = doc({ id: 'mag:leo-xiii/quod-iam-diu-1899', issuerId: 'rp:leo-xiii', genre: 'encyclical', date: '1899-05-01', incipit: 'Quod iam diu' });
    const e = ass({ volume: 33, year: 1900, page: 286, pope: 'Leo XIII', category: 'LITTERAE APOSTOLICAE', date: '1900-10-20', opening: 'Quod iam diu optabamus, ut Collegium Lusitanum' });
    const r = run([e], [shelf]);
    expect(r.created).toEqual([]);
    expect(r.held).toMatchObject([{ reason: 'same-incipit-elsewhere', candidates: [{ id: 'mag:leo-xiii/quod-iam-diu-1899' }] }]);
    // A word-boundary prefix only: `quod-iam-d` is no incipit of `quod-iam-diu-…`.
    // No pins: a committed pin of the incipit on another reference would hold the entry (PR #79).
    expect(run([e], [{ ...shelf, incipit: 'Quod iam d' }], new Map()).created).toHaveLength(1);
  });

  it('holds an entry beside a same-date record of any genre that prints no incipit (possible identity across genres)', () => {
    const shelf = doc({ id: 'mag:leo-xiii/letter-1900-10-20', idStatus: 'provisional', issuerId: 'rp:leo-xiii', genre: 'letter', date: '1900-10-20' });
    const r = run([ass({ volume: 33, year: 1900, page: 286, pope: 'Leo XIII', date: '1900-10-20', opening: 'Quod iam diu optabamus' })], [shelf]);
    expect(r.held.map((h) => h.reason)).toEqual(['possible-identity']);
  });

  it('holds an entry beside a same-date registered record of the pope whatever its incipit or genre (fix round 1: one act printed in two languages)', () => {
    // ASS 23 (1890) 193 prints *Dall'alto dell'Apostolico Seggio* and 206 its Latin text, *Ab Apostolici Solii*, both of 15 October 1890.
    // Since Task 9b an ACTA_REPRINTS row keys the real p. 206 (a reprint, below), so the rule is shown at a page no table names.
    const shelf = doc({ id: 'mag:leo-xiii/dall-alto-dell-apostolico-seggio-1890', issuerId: 'rp:leo-xiii', genre: 'encyclical', date: '1890-10-15', incipit: "Dall'alto dell'Apostolico Seggio" });
    const italian = ass({ volume: 23, year: 1890, page: 193, pope: 'Leo XIII', category: 'LITTERAE ENCYCLICAE', date: '1890-10-15', opening: "Dall'alto dell'Apostolico Seggio, ove la Provvidenza" });
    const latin = ass({ volume: 23, year: 1890, page: 207, pope: 'Leo XIII', category: 'LITTERAE ENCYCLICAE', date: '1890-10-15', opening: 'Ab apostolici Solii celsitudine, ubi Nos ad prospiciendum' });
    const r = run([italian, latin], [shelf]);
    expect(r.created).toEqual([]);
    expect(r.held).toMatchObject([{ reason: 'possible-identity', entry: { page: 207 }, candidates: [{ id: 'mag:leo-xiii/dall-alto-dell-apostolico-seggio-1890' }] }]);
    // The real p. 206 is the later printing of the act (ACTA_REPRINTS 'ASS:23:206', citation of record ASS:23:193).
    expect(run([italian, { ...latin, page: 206 }], [shelf]).held.map((h) => h.reason)).toEqual(['reprint']);
    // A same-date record of another genre with another incipit holds it just the same.
    expect(run([latin], [{ ...shelf, genre: 'letter', incipit: 'Quod auctoritate' }]).held.map((h) => h.reason)).toEqual(['possible-identity']);
  });

  it('lets an ASS_DISTINCT row, quoting two acts, create an entry beside a same-date record', () => {
    // A record of another class, so the join does not match the entry to it.
    const shelf = doc({ id: 'mag:leo-xiii/quod-auctoritate-1890', issuerId: 'rp:leo-xiii', genre: 'letter', date: '1890-10-15', incipit: 'Quod auctoritate' });
    const latin = ass({ volume: 23, year: 1890, page: 207, pope: 'Leo XIII', category: 'LITTERAE ENCYCLICAE', date: '1890-10-15', opening: 'Ab apostolici Solii celsitudine' });
    expect(run([latin], [shelf]).held.map((h) => h.reason)).toEqual(['possible-identity']);
    const table = { 'ASS:23:207': { distinctFrom: ['mag:leo-xiii/quod-auctoritate-1890'], evidence: 'synthetic' } };
    expect(createFromActa(matchActa([latin], [shelf]), [shelf], '2026-09-12', table).created.map((c) => c.record.id)).toEqual(['mag:leo-xiii/ab-apostolici-1890']);
  });

  it('holds an entry whose date falls outside the pontifical year its own dateline names (date-suspect; ASS 4 (1868) 675)', () => {
    const e = ass({
      volume: 4, year: 1868, page: 675, date: '1859-06-11', opening: 'Iam alias ab hac Sancta Sede indulgentias plenarias',
      evidence: { dateline: 'um. Datum Romae apud S. Petrum sub annulo Piscatoris die xi. Iunii MDCCCLIX. Pontificatus Nostri anno vicesimo tertio. »' },
    });
    const r = run([e], []);
    expect(r.created).toEqual([]);
    expect(r.held.map((h) => h.reason)).toEqual(['date-suspect']);
    // The same dateline dated within the 23rd year (16 June 1868 to 21 June 1869) is created.
    expect(run([{ ...e, date: '1869-06-11' }], []).created.map((c) => c.record.id)).toEqual(['mag:pius-ix/iam-alias-1869']);
  });

  it('reads the pontifical year as the datelines spell it, and admits either the election or the coronation as its start', () => {
    expect(pontificalYear('Pontificatus Nostri anno vicesimo tertio. »')).toBe(23);
    expect(pontificalYear('Pontificatus Nostri anno decimo» septimo.')).toBe(17);
    expect(pontificalYear('Pontificatus Nostri Anno Decimoctavo.')).toBe(18);
    expect(pontificalYear('Pontificatus Nostri vicesimoctavo.')).toBe(28);
    expect(pontificalYear('pontificatus Nostri sextodecimo.')).toBe(16);
    expect(pontificalYear('Pontificatus Nostri xvi.')).toBe(16);
    expect(pontificalYear('Pontificatus Nostri An. XXIII. »')).toBe(23);
    expect(pontificalYear('Pontificatus nostri anno decimoséptimo.')).toBe(17);
    expect(pontificalYear('Pontificatus Nostri anni vicesimoquinto.')).toBe(25);
    expect(pontificalYear('Dato a Roma presso S. Pietro, il 28 Luglio 1906, anno terzo del Nostro Pontificato.')).toBeNull();
    // Leo XIII: 24 February 1880 is *anno tertio* (from the election), 1 March 1898 *anno vigesimo* (from the coronation).
    const third = pontificalYearRange('rp:leo-xiii', 3)!;
    expect('1880-02-24' >= third.from && '1880-02-24' < third.before).toBe(true);
    const twentieth = pontificalYearRange('rp:leo-xiii', 20)!;
    expect('1898-03-01' >= twentieth.from && '1898-03-01' < twentieth.before).toBe(true);
  });

  it('holds an ASS entry whose slug and year an AAS-born record of the same run takes, so the collision pass re-mints neither', () => {
    const aas = entry({ pope: 'Pius X', category: 'LITTERAE APOSTOLICAE', incipit: 'Christiani nominis', date: '1908-11-30', year: 1909, volume: 1, page: 9 });
    const e = ass({ volume: 41, year: 1908, page: 5, pope: 'Pius X', date: '1908-01-22', opening: 'Christiani nominis dum nullo quidem tempore' });
    const r = run([aas, e], [], new Map());
    expect(r.created.map((c) => c.record.id)).toEqual(['mag:pius-x/christiani-nominis-1908']);
    expect(r.created[0]!.entry.series).toBe('AAS');
    expect(r.held).toMatchObject([{ reason: 'id-collision', entry: { series: 'ASS', page: 5 } }]);
  });

  it('keeps and flags a pinned ASS-born record beside a new AAS-born one of its slug and year, holding the AAS one (spec §4.3)', () => {
    const aas = entry({ pope: 'Pius X', category: 'LITTERAE APOSTOLICAE', incipit: 'Christiani nominis', date: '1908-11-30', year: 1909, volume: 1, page: 9 });
    const e = ass({ volume: 41, year: 1908, page: 5, pope: 'Pius X', date: '1908-01-22', opening: 'Christiani nominis dum nullo quidem tempore' });
    const pins = indexPins([{ id: 'mag:pius-x/christiani-nominis-1908', idStatus: 'minted', incipit: 'Christiani nominis', acta: { series: 'ASS', volume: 41, year: 1908, page: 5 } }]);
    const r = run([aas, e], [], pins);
    expect(r.created.map((c) => c.entry)).toEqual([e]);
    expect(r.held).toMatchObject([{ reason: 'id-collision', entry: { series: 'AAS', page: 9 } }]);
    expect(r.held[0]!.note).toContain('the pinned record mag:pius-x/christiani-nominis-1908 is kept');
    expect(r.flagged.map((f) => [f.record.id, f.reason, f.candidates.map((c) => c.id), f.pinnedOnly]))
      .toEqual([['mag:pius-x/christiani-nominis-1908', 'same-incipit-elsewhere', ['mag:pius-x/christiani-nominis-1908'], false]]);
    expect(r.flagged[0]!.note).toContain('AAS 1 (1909) 9');
  });

  it('keeps the AAS-born record when the rejected ASS candidate shares its exact date', () => {
    const aas = entry({ pope: 'Pius X', category: 'LITTERAE APOSTOLICAE', incipit: 'Christiani nominis', date: '1908-11-30', year: 1909, volume: 1, page: 9 });
    const e = ass({ volume: 41, year: 1908, page: 5, pope: 'Pius X', date: '1908-11-30', opening: 'Christiani nominis dum nullo quidem tempore' });
    const r = run([aas, e], [], new Map());
    expect(r.created.map((c) => c.record.id)).toEqual(['mag:pius-x/christiani-nominis-1908']);
    expect(r.created[0]!.entry.series).toBe('AAS');
    expect(r.held).toMatchObject([{ reason: 'id-collision', entry: { series: 'ASS', page: 5 } }]);
    expect(r.held).toHaveLength(1);
  });

  it('creates two pinned entries of one year with one slug, and the collision pass gives both the full-date form', () => {
    // Two new ones are held by the in-run guard (#72); pinned, both are kept and flagged.
    const acts = [
      ass({ volume: 35, year: 1902, page: 39, pope: 'Leo XIII', date: '1902-06-10', opening: 'Oblatis Nobis precibus annuentes a dilecto filio Petro' }),
      ass({ volume: 35, year: 1902, page: 40, pope: 'Leo XIII', date: '1902-06-17', opening: 'Oblatis Nobis precibus annuentes a dilecto filio Paulo' }),
    ];
    const pins = indexPins(acts.map((e) => ({
      id: mintId('rp:leo-xiii', 'Oblatis Nobis', e.date, { fullDate: true }), idStatus: 'minted' as const, incipit: 'Oblatis Nobis',
      acta: { series: 'ASS' as const, volume: e.volume, year: e.year, page: e.page },
    })));
    const r = run(acts, [], pins);
    expect(r.held).toEqual([]);
    expect(r.flagged.map((f) => f.reason)).toEqual(['same-incipit-elsewhere', 'same-incipit-elsewhere']);
    const records = r.created.map((c) => c.record);
    resolveIncipitCollisions(records);
    expect(records.map((d) => d.id)).toEqual(['mag:leo-xiii/oblatis-nobis-1902-06-10', 'mag:leo-xiii/oblatis-nobis-1902-06-17']);
  });

  it('holds, rather than re-mints a shelf id, an entry whose slug and year an existing record of the issuer carries', () => {
    // A shelf record with no incipit whose minted id comes from its title (the collision pass keys on `incipit ?? title`).
    const shelf = doc({ id: 'mag:leo-xiii/oblatis-nobis-1902', title: 'Oblatis Nobis', issuerId: 'rp:leo-xiii', genre: 'letter', date: '1902-01-15' });
    const r = run([ass({ volume: 35, year: 1902, page: 39, pope: 'Leo XIII', date: '1902-06-10', opening: 'Oblatis Nobis precibus' })], [shelf]);
    expect(r.created).toEqual([]);
    expect(r.held).toMatchObject([{ reason: 'id-collision', candidates: [{ id: 'mag:leo-xiii/oblatis-nobis-1902' }] }]);
  });

  it('makes a LITTERAE entry with brief evidence (#66 ruling 1, nomine) an apostolic letter in forma brevis', () => {
    const e = ass({ category: 'LITTERAE', description: 'Litterae nomine Pii Papae IX missae', evidence: { heading: 'LITTERAE NOMINE PII PAPAE IX MISSAE' } });
    expect(briefEvidence(e)).toBe('nomine');
    const d = run([e], []).created[0]!.record;
    expect(d.genre).toBe('apostolic-letter');
    expect(d.characteristics).toEqual(['in-forma-brevis']);
    expect(d.sourceGenreLabel).toBe('Epistulae');
    // Without the evidence the heading's class stands.
    expect(run([ass({ category: 'LITTERAE' })], []).created[0]!.record.genre).toBe('letter');
  });

  it('still holds a conciliar constitution as series-not-created', () => {
    const r = run([
      ass({ category: 'CONSTITUTIO DOGMATICA', date: '1870-04-24', volume: 5, year: 1869, opening: 'Dei Filius et generis humani' }),
    ], []);
    expect(r.created).toEqual([]);
    expect(r.held.map((h) => h.reason)).toEqual(['series-not-created']);
  });

  it('mints an ASS ALLOCUTIO entry from its opening (assIncipit), untouched by the address rule', () => {
    // ASS 1 (1865) 193: Pius IX's consistorial allocution *Multiplices inter* of 25 September 1865.
    const allocution = ass({
      category: 'ALLOCUTIO', volume: 1, year: 1865, page: 193, date: '1865-09-25', description: 'Allocutio habita in Consistorio secreto',
      opening: 'Multiplices inter machinationes artesque, quibus Christiani nominis hostes', evidence: { heading: 'ALLOCUTIO' },
    });
    const r = run([allocution], [], new Map());
    expect(r.held).toEqual([]);
    expect(r.created.map((c) => [c.record.id, c.record.idStatus, c.record.genre, c.record.incipit])).toEqual([
      ['mag:pius-ix/multiplices-inter-1865', 'minted', 'discourse-address', 'Multiplices inter'],
    ]);
    expect(addressIncipit(allocution)).toBe(allocution.incipit);
  });

  it('holds an entry whose incipit fails the sanity guard as incipit-suspect, and creates nothing from it', () => {
    const r = run([ass({ opening: 'Die 12 Maii 1867' }), ass({ page: 101, opening: 'te num quae' })], []);
    expect(r.created).toEqual([]);
    expect(r.held.map((h) => h.reason)).toEqual(['incipit-suspect', 'incipit-suspect']);
  });

  describe('the incipit sanity guard (Task 7 ruling), on every flagged entry of the Task 7 measurement but the allocutions', () => {
    // [key, opening as the fixture reads it, held?]
    const flagged: [string, string, boolean][] = [
      ['ASS:3:322', 'Die 12 Iulii', true],
      ['ASS:11:274', '27 augusti 1878', true],
      ['ASS:11:420', '1 num quae', true],
      ['ASS:26:449', 'Die 29 Iunii', true],
      ['ASS:34:321', 'Die 20 Maii', true],
      ['ASS:21:65', 'RJRA.3Vr EE', true],
      ['ASS:26:129', 'Constanti H ungarorum', true],
      ['ASS:24:641', 'FLORIAN CARD. LANGÉNIEUX', true],
      ['ASS:3:380', 'u Apostolici muneris', true],
      ['ASS:5:121', 'te num tibi', true],
      ['ASS:13:337', 'commissum quo fungimur', true],
      ['ASS:13:529', 'dictionem Gratulamur tibi', true],
      ['ASS:39:3', 'PIUS PP. X', true],
      // The guard reads the shape, not the Latin: the address line passes it, and a curated hold
      // (ASS_INCIPIT_HOLDS) stops it. The other three are matched to their shelf records
      // (mag:leo-xiii/libet-quidem-1897, mag:pius-x/aere-nefariumque-1905, mag:pius-x/hagnae-virginis-1908)
      // and never reach the creator.
      ['ASS:11:99', 'Ad Emum Card. MONACO LA VALLETTA', false],
      ['ASS:30:10', 'Libet qaidem affari te his litteris', false],
      ['ASS:41:66', 'Hagnae virginis Aedem', false],
      ['ASS:40:662', 'Aere nefariumque bellum', false],
      // Correct incipits the measurement flagged: a date phrase in words, a word set in capitals, the vocatives.
      ['ASS:29:636', 'Die trigesimo proximi mensis Maii', false],
      ['ASS:20:593', 'LIBERTAS praestantissimum naturae donum', false],
      ['ASS:3:197', 'Levate Venerabiles Fratres', false],
      ['ASS:6:337', 'Saepe Venerabiles Fratres', false],
      ['ASS:33:198', 'Venerabilis Frater', false],
      ['ASS:38:140', 'Dilectus filius Bonaventura Marrani', false],
    ];
    for (const [key, opening, suspect] of flagged) {
      it(`${key} «${opening}» is ${suspect ? 'held' : 'passed'}`, () => {
        const inc = assIncipit({ series: 'ASS', volume: 1, page: 1, opening }, {});
        expect(inc === null ? null : assIncipitSuspect(inc.incipit, opening) !== null).toBe(suspect);
      });
    }
    it('allows the one-letter prepositions a and e (mag:pius-x/quas-e-1903, mag:pius-x/opus-a-catechismis-1903), and no other lone letter', () => {
      expect(assIncipitSuspect('Quas e', 'Quas e Mexicana')).toBeNull();
      expect(assIncipitSuspect('Opus a', 'Opus a catechismis')).toBeNull();
      expect(assIncipitSuspect('S Alphonsus', 'S. Alphonsus Maria')).not.toBeNull();
      expect(assIncipitSuspect('Constanti H', 'Constanti H unga')).not.toBeNull();
      expect(assIncipitSuspect('A Noi', 'A Noi')).not.toBeNull();
    });
    it('allows the Italian article I opening an Italian opening (ASS 39 (1906) 28, I sentimenti) and the verb è (ASS 37 (1904) 359), and no lone I elsewhere', () => {
      expect(assIncipitSuspect('I sentimenti', 'I sentimenti, che Voi, Venerabile Fratello, mi avete')).toBeNull();
      expect(assIncipitSuspect('I luttuosi', 'I luttuosi avvenimenti, che si succedono in Gina,')).toBeNull();
      expect(assIncipitSuspect('Mi è', 'Mi è ben grata la vostra presenza, o')).toBeNull();
      // a Latin opening, a split capital, a footnote mark
      expect(assIncipitSuspect('I nter', 'I nter multiplices curas')).not.toBeNull();
      expect(assIncipitSuspect('I Nostri', 'I Nostri della diocesi')).not.toBeNull();
      expect(assIncipitSuspect('i Per relatam', '(i) Per relatam allocutionem Beatitudo Sua respondere dignata')).not.toBeNull();
      expect(assIncipitSuspect('Fra I', 'Fra I molti e gravi uffici, ai quali')).not.toBeNull();
    });
    it('passes a vernacular opening as a Latin one (mag:leo-xiii/il-divisamento-1893, mag:pius-x/le-moment-1908)', () => {
      expect(assIncipitSuspect('Il divisamento', 'Il divisamento di celebrare')).toBeNull();
      expect(assIncipitSuspect("Le moment", 'Le moment est venu')).toBeNull();
      expect(assIncipitSuspect("Nous n'avons", "Nous n'avons pas")).toBeNull();
    });
    it('ASS_INCIPIT_HOLDS is empty: Task 9b replaced its two rows (ASS:2:181, ASS:11:99) by readings of the store', () => {
      expect(ASS_INCIPIT_HOLDS).toEqual({});
      for (const key of ['ASS:2:181', 'ASS:11:99']) expect(key in ASS_READINGS, key).toBe(true);
    });
  });
});

describe('createFromActa: homilies, sermons and allocutions (homilies and addresses spec §5.1)', () => {
  const pius = (over: Partial<ActaEntry>) => entry({
    pope: 'Pius XII', volume: 40, year: 1948, category: 'ALLOCUTIONES', date: '1948-01-08', page: 73,
    incipit: 'Ad novum Legatum Reipublicae Dominicanae', description: '',
    raw: '1948 Ian. 8 Ad novum Legatum Reipublicae Dominicanae 73', ...over,
  });
  const create = (entries: ActaEntry[], docs: DocumentRecord[] = [], options = {}) =>
    createFromActa(matchActa(entries, docs), docs, '2026-09-12', ASS_DISTINCT, new Map(), options);

  it('creates the three categories, the two sibling headings (owner 2026-12-26, ruling D) and the journeys (ruling 4 of the deferred addresses), and no other new one', () => {
    // The synod's sections join them (the owner's ruling 1 of 2026-12-28): the Pope's acts there, read as the journeys are.
    expect([...ADDRESS_CATEGORIES].sort()).toEqual(['Allocutiones', 'Concilium Vaticanum II (ritus)', 'Homiliae', 'Itinera Apostolica', 'Sermones', 'Sollemnes canonizationes', 'Synodus Episcoporum']);
    expect(CREATED_CATEGORIES['Homiliae']!.shelves).toEqual(['homilies']);
    expect(CREATED_CATEGORIES['Sermones']!.shelves).toEqual(['speeches']);
    expect(CREATED_CATEGORIES['Allocutiones']!.shelves).toEqual(['speeches']);
    for (const c of ADDRESS_CATEGORIES) expect(CREATED_CATEGORIES[c]!.note).toContain('docs/superpowers/reports/2026-12-26-acta-addresses.md');
  });

  it('creates an Allocutiones entry with no curated incipit under a provisional id, its head kept in the title', () => {
    const r = create([pius({})]);
    expect(r.held).toEqual([]);
    const rec = r.created[0]!.record;
    expect(rec.id).toBe('mag:pius-xii/discourse-address-1948-01-08');
    expect(rec.idStatus).toBe('provisional');
    expect(rec.genre).toBe('discourse-address');
    expect(rec.incipit).toBeUndefined();
    expect(rec.title).toContain('Ad novum Legatum');
    expect(rec.sourceGenreLabel).toBe('Allocutiones');
    expect(addressIncipit(pius({}))).toBeNull();
  });

  it('mints a Homiliae entry from its curated incipit only', () => {
    const homily = entry({
      pope: 'Franciscus', volume: 108, year: 2016, page: 7, category: 'HOMILIAE', date: '2015-12-08',
      incipit: 'Dum Summus Pontifex Eucharistiam celebrat', description: 'in sollemnitate Inmaculatae Conceptionis',
      raw: '8 Dec. 2015 Dum Summus Pontifex Eucharistiam celebrat in sollemnitate Inmaculatae Conceptionis 7',
    });
    const bare = create([homily]).created[0]!.record;
    expect([bare.id, bare.idStatus, bare.genre, bare.incipit]).toEqual(['mag:franciscus-i/homily-2015-12-08', 'provisional', 'homily', undefined]);
    const addressIncipits = { '2016:7': { indexLine: homily.raw, incipit: 'Fra poco avrò la gioia', evidence: 'test' } };
    expect(addressIncipit(homily, addressIncipits)).toBe('Fra poco avrò la gioia');
    const curated = create([homily], [], { addressIncipits }).created[0]!.record;
    expect([curated.id, curated.idStatus, curated.incipit]).toEqual([mintId('rp:franciscus-i', 'Fra poco avrò la gioia', '2015-12-08'), 'minted', 'Fra poco avrò la gioia']);
    expect(curated.title).toContain('Dum Summus Pontifex');
  });

  it('titles an entry whose head the curated incipit corrects with the corrected words (ruling B of the final review)', () => {
    const lent = pius({ pope: 'Pius XI', volume: 24, year: 1932, page: 65, date: '1932-02-12', incipit: 'F piaciuto', description: 'Ad Christi fideles universos' });
    const row = { indexLine: 'F piaciuto', incipit: 'È piaciuto', evidence: 'test' };
    const rec = create([lent], [], { addressIncipits: { '1932:65': { ...row, printed: 'F piaciuto' } } }).created[0]!.record;
    expect([rec.incipit, rec.title]).toEqual(['È piaciuto', 'È piaciuto. Ad Christi fideles universos']);
    // Without `printed`, the title keeps the index's head, as a homily's occasion is kept.
    expect(create([lent], [], { addressIncipits: { '1932:65': row } }).created[0]!.record.title).toBe('F piaciuto. Ad Christi fideles universos');
    expect(() => create([{ ...lent, incipit: 'E piaciuto' }], [], { addressIncipits: { '1932:65': { ...row, printed: 'F piaciuto' } } })).toThrow(/stale ACTA_ADDRESS_INCIPITS row 1932:65/);
  });

  it('holds an address the parser read across two index entries as fused-entry (CodeRabbit, PR #80), and not a canonisation line\'s pages', () => {
    const at = (description: string, page = 1296) => pius({ volume: 80, year: 1988, page, pope: 'Ioannes Paulus II', date: '1988-02-29', incipit: null, description, raw: `» » 29 ${description} ${page}` });
    // A second date column, a page with more text after it, a day number opening a second head.
    expect(fusedEntry(at('Ad quosdam Angliae episcopos 1226 4 Mart. 3 Ad eos qui plenario coetui interfuerunt'))).toMatch(/second date column, '4 Mart\.'/);
    expect(fusedEntry(at('Ad quosdam Italiae episcopos 1042 » 2 19 Camerini, ad academicas auctoritates'))).toMatch(/page number, '1042'/);
    expect(fusedEntry(at('In Patriarchali Archibasilica Lateranensi, feria V in Cena 7 In Basilica Vaticana'))).toMatch(/day number opening a second head, '7 In'/);
    // No second entry: the rite's pages, a year, a month spelled out.
    expect(fusedEntry(at('Beati Nicolai de Flüe, Confessoris, in Basilica Vaticana peracta. Proclamatio 209 Homilia'))).toBeNull();
    expect(fusedEntry(at('Beati Martini de Porres, Confessoris 305 Canonizationis formula 306 Homilia'))).toBeNull();
    expect(fusedEntry(at('ad eos qui interfuerunt Beatificationi Liborii Wagner, in odium fidei anno 1631 interempti'))).toBeNull();
    expect(fusedEntry(at('in Basilica Vaticana die 25 mensis Ianuarii, 1 Aprilis peracta'))).toBeNull();
    const r = create([at('Ad quosdam Angliae episcopos 1226 4 Mart. 3 Ad eos qui plenario coetui interfuerunt')]);
    expect(r.created).toEqual([]);
    expect(r.held.map((h) => h.reason)).toEqual(['fused-entry']);
    expect(r.held[0]!.note).toContain('the raw line: \'» » 29 Ad quosdam Angliae episcopos 1226');
  });

  it('holds an Allocutiones entry with a month-only date as unresolvable-date', () => {
    const r = create([pius({ date: '1948-01' })]);
    expect(r.created).toEqual([]);
    expect(r.held.map((h) => h.reason)).toEqual(['unresolvable-date']);
  });

  it('reads a head-only entry\'s head as a head in the OCR guard and the possible-identity rule', () => {
    // A head the stricter incipit rule would hold (a capital run, `S.R.E`) passes as the head it is.
    expect(create([pius({ incipit: 'Ad S.R.E Cardinales', page: 74 })]).created.map((c) => c.entry.page)).toEqual([74]);
    // A head the OCR has damaged is still held.
    expect(create([pius({ incipit: 'Ad novum Legatum $ Reipublicae', page: 75 })]).held.map((h) => [h.reason, h.note.slice(0, 31)]))
      .toEqual([['ocr-damaged', 'the extracted head of the entry']]);
    // Beside a same-date shelf record of the genre with an incipit, the head-only entry is a possible identity.
    const shelf = doc({ id: 'mag:pius-xii/vi-ringrazio-1948', genre: 'discourse-address', issuerId: 'rp:pius-xii', date: '1948-01-08', incipit: 'Vi ringrazio' });
    const r = create([pius({})], [shelf]);
    expect(r.created).toEqual([]);
    expect(r.held.map((h) => [h.reason, h.candidates.map((c) => c.id)])).toEqual([['possible-identity', ['mag:pius-xii/vi-ringrazio-1948']]]);
  });

  it('reads an address head whose parenthesis the 60-character cut opens on to its close, and holds one the index leaves open', () => {
    expect(headClosingParentheses('Sodalibus Societatum Christianarum Operariorum Italicorum (A.C.L.I.) ex Urbe'))
      .toBe('Sodalibus Societatum Christianarum Operariorum Italicorum (A.C.L.I.)');
    expect(headClosingParentheses('Religiosis sodalibus e familia Cisterciensium Reformatorum (v. « Trappisti »), qui Romae'))
      .toBe('Religiosis sodalibus e familia Cisterciensium Reformatorum (v. « Trappisti »)');
    expect(headClosingParentheses('Ad Sodales coram admissos. Alia')).toBe('Ad Sodales coram admissos');
    const head = (description: string, page: number) => pius({ incipit: null, description, page, raw: `1956 Mai. 1 ${description} ${page}` });
    const r = create([head('Sodalibus Societatum Christianarum Operariorum Italicorum (A.C.L.I.)', 287),
      head('Occursus cum communitate Hebraica (apud forum Rybné námestie, Bratislaviae', 288)]);
    expect(r.created.map((c) => c.entry.page)).toEqual([287]);
    expect(r.held.map((h) => [h.entry.page, h.reason])).toEqual([[288, 'ocr-damaged']]);
    // The note quotes the cut head, as before.
    expect(r.held[0]!.note).toContain("'Occursus cum communitate Hebraica (apud forum Rybné námestie'");
  });

  it('creates the 1948 Lenten address as discourse-address and leaves Ad clerum indigenam matched', () => {
    const lent = pius({
      category: 'HORTATIONES', page: 315, date: '1948-03-10', incipit: null,
      description: 'Ad parochos Urbis et concionatores sacri temporis quadragesimalis',
      raw: '1948 Martii 10 Ad parochos Urbis et concionatores sacri temporis quadragesimalis 315',
    });
    const clerum = pius({ category: 'HORTATIONES', page: 374, date: '1948-06-28', incipit: null, description: 'Ad clerum indigenam', raw: '  » Iunii 28 Ad clerum indigenam . 374' });
    const appeal = pius({ category: 'HORTATIO', volume: 31, year: 1939, page: 335, date: '1939-08-31', incipit: 'Le Souverain Pontife', description: 'ad gubernia missa', raw: 'x 335' });
    const exhortation = doc({ id: 'mag:pius-xii/in-auspicando-super-1948', genre: 'apostolic-exhortation', issuerId: 'rp:pius-xii', date: '1948-06-28', incipit: 'In auspicando super' });
    const m = matchActa([lent, clerum, appeal], [exhortation]);
    expect(m.matches.map((x) => [x.entry.page, x.documentId])).toEqual([[374, 'mag:pius-xii/in-auspicando-super-1948']]);
    const r = createFromActa(m, [exhortation], '2026-09-12', ASS_DISTINCT, new Map());
    expect(r.created.map((c) => [c.record.id, c.record.genre, c.record.idStatus, c.record.sourceGenreLabel])).toEqual([
      ['mag:pius-xii/discourse-address-1948-03-10', 'discourse-address', 'provisional', 'Hortationes'],
    ]);
    // The heading's other entries stay held, its mapping unchanged.
    expect(r.held.map((h) => [h.entry.page, h.reason])).toEqual([[335, 'not-created-category']]);
    expect(categoryForHeading('HORTATIONES')!.classes).toEqual([{ genre: 'apostolic-exhortation' }]);
  });

  it('holds the address categories as not-created-category with withoutAddresses', () => {
    const entries = [
      pius({}),
      pius({ category: 'HOMILIA', page: 80, date: '1948-02-01' }),
      pius({ category: 'SERMO', page: 81, date: '1948-02-02' }),
      // The row's own line (createAsRow reads the quote, not the key alone).
      pius({ category: 'HORTATIONES', page: 315, date: '1948-03-10', incipit: null, description: 'Ad parochos Urbis et concionatores sacri temporis quadragesimalis', raw: ACTA_CREATE_AS['1948:315']!.indexLine }),
      pius({ category: 'EPISTULAE', page: 82, date: '1948-02-03', incipit: 'Cum proxime', description: 'Ad Episcopum' }),
      pius({ category: 'SOLLEMNES CANONIZATIONES', page: 212, date: '1949-05-15', volume: 41, year: 1949, incipit: null, description: 'B. Ioannae de Lestonnac', raw: 'x 212' }),
    ];
    const r = create(entries, [], { withoutAddresses: true });
    expect(r.created.map((c) => c.entry.page)).toEqual([82]);
    expect(r.held.map((h) => [h.reason, h.note])).toEqual([
      ['not-created-category', `${ADDRESSES_OFF_NOTE}: Allocutiones was not created from the Acta`],
      ['not-created-category', `${ADDRESSES_OFF_NOTE}: Homiliae was not created from the Acta`],
      ['not-created-category', `${ADDRESSES_OFF_NOTE}: Sermones was not created from the Acta`],
      ['not-created-category', `${ADDRESSES_OFF_NOTE}: Hortationes was not created from the Acta`],
      ['not-created-category', `${ADDRESSES_OFF_NOTE}: Sollemnes canonizationes was not created from the Acta`],
    ]);
  });

  it('holds a synod act its ACTA_SYNOD_ACTS row would create, with withoutAddresses (PR #88, second review)', () => {
    const synodAct = entry({
      volume: 97, year: 2005, page: 988, pope: 'Benedictus XVI', category: 'SYNODUS EPISCOPORUM', date: '2005-10-22',
      incipit: null, description: 'Nuntius datus ab XI Coetu Generali Ordinario Synodi Episcoporum',
      raw: '2005 Oct. 22 Nuntius datus ab XI Coetu Generali Ordinario Synodi Episcoporum............... 988',
    });
    expect(create([synodAct]).created.map((c) => c.record.issuerId)).toEqual(['syn:synodus-episcoporum-2005']);
    const r = create([synodAct], [], { withoutAddresses: true });
    expect(r.created).toEqual([]);
    expect(r.held.map((h) => [h.reason, h.note])).toEqual([['not-created-category', `${ADDRESSES_OFF_NOTE}: Synodus Episcoporum was not created from the Acta`]]);
  });
});

describe('createFromActa: the owner\'s rulings A and D on the address measurement (homilies and addresses spec §5.7)', () => {
  const pius = (over: Partial<ActaEntry>) => entry({
    pope: 'Pius XII', volume: 40, year: 1948, category: 'ALLOCUTIONES', date: '1948-01-08', page: 25,
    incipit: null, description: 'Ad sodales Consociationis', raw: '1948 Ian. 8 Ad sodales Consociationis 25', ...over,
  });
  const piusDoc = (over: Partial<DocumentRecord> & { id: string }) => doc({ issuerId: 'rp:pius-xii', date: '1948-01-08', characteristics: undefined, ...over });
  const create = (entries: ActaEntry[], docs: DocumentRecord[] = [], pins: Map<string, ActaPin[]> = new Map()) =>
    createFromActa(matchActa(entries, docs), docs, '2026-09-12', ASS_DISTINCT, pins);

  // Rule A: two entries of the address categories that begin on different pages are distinct acts.
  it('creates two Allocutiones entries of one pope and one date on two pages, ordinals by page', () => {
    const r = create([pius({ page: 28, description: 'Ad Legatum', raw: '1948 Ian. 8 Ad Legatum 28' }), pius({})]);
    expect(r.held).toEqual([]);
    const records = r.created.map((c) => c.record);
    assignProvisionalOrdinals(records);
    expect(records.map((d) => [d.acta!.page, d.id]).sort()).toEqual([
      [25, 'mag:pius-xii/discourse-address-1948-01-08-1'],
      [28, 'mag:pius-xii/discourse-address-1948-01-08-2'],
    ]);
  });

  it('creates an Allocutiones entry beside a pinned Acta-born letter of the date, and flags neither', () => {
    const letter = pius({ category: 'EPISTULAE', page: 300, incipit: 'Cum proxime', description: 'Ad Episcopum', raw: '1948 Ian. 8 Cum proxime. Ad Episcopum 300' });
    const pins = indexPins([{ id: 'mag:pius-xii/cum-proxime-1948', idStatus: 'minted', incipit: 'Cum proxime', acta: { series: 'AAS', volume: 40, year: 1948, page: 300 } }]);
    const r = create([pius({}), letter], [], pins);
    expect(r.held).toEqual([]);
    expect(r.created.map((c) => c.record.id).sort()).toEqual(['mag:pius-xii/cum-proxime-1948', 'mag:pius-xii/discourse-address-1948-01-08']);
    expect(r.flagged).toEqual([]);
  });

  it('holds a Homiliae entry beside a same-date shelf homily with no incipit as possible-identity', () => {
    const homily = piusDoc({ id: 'mag:pius-xii/homily-1948-01-08', idStatus: 'provisional', genre: 'homily' });
    const r = create([pius({ category: 'HOMILIAE' })], [homily]);
    expect(r.created).toEqual([]);
    expect(r.held.map((h) => [h.reason, h.candidates.map((c) => c.id)])).toEqual([['possible-identity', ['mag:pius-xii/homily-1948-01-08']]]);
  });

  it('creates an Allocutiones entry beside a same-date shelf message, or a homily, with no incipit', () => {
    const message = piusDoc({ id: 'mag:pius-xii/message-1948-01-08', idStatus: 'provisional', genre: 'message' });
    const homily = piusDoc({ id: 'mag:pius-xii/homily-1948-01-08', idStatus: 'provisional', genre: 'homily' });
    const r = create([pius({})], [message, homily]);
    expect(r.held).toEqual([]);
    expect(r.created.map((c) => c.record.id)).toEqual(['mag:pius-xii/discourse-address-1948-01-08']);
  });

  it('leaves every other entry under today\'s guards: a letter beside a same-date shelf message with no incipit is held', () => {
    const message = piusDoc({ id: 'mag:pius-xii/message-1948-01-08', idStatus: 'provisional', genre: 'message' });
    const letter = pius({ category: 'EPISTULAE', page: 300, incipit: 'Cum proxime', description: 'Ad Episcopum', raw: 'x 300' });
    expect(create([letter], [message]).held.map((h) => h.reason)).toEqual(['possible-identity']);
    // Rule A reads the pair, either way round: a new incipit-less letter of the date is not held against an address entry,
    // which held nothing before the spec, as the address is not held against it.
    const bare = pius({ category: 'EPISTULAE', page: 301, incipit: null, description: 'Ad Episcopum', raw: 'x 301' });
    const r = create([pius({}), bare]);
    expect(r.held).toEqual([]);
    expect(r.created.map((c) => c.record.genre).sort()).toEqual(['discourse-address', 'letter']);
  });

  it('still holds two address entries on one page, with no ACTA_SHARED_PAGES row, as page-shared (ruling F)', () => {
    const r = create([pius({}), pius({ category: 'HOMILIAE', date: '1948-01-09', description: 'In festo', raw: '1948 Ian. 9 In festo 25' })]);
    expect(r.created).toEqual([]);
    expect(r.held.map((h) => [h.entry.page, h.reason])).toEqual([[25, 'page-shared'], [25, 'page-shared']]);
  });

  // Rule D: the sibling headings come in as create-only categories.
  it('creates a Concilium Vaticanum II (ritus) entry as discourse-address', () => {
    const rite = entry({
      pope: 'Paulus VI', volume: 58, year: 1966, page: 5, category: 'IN SOLLEMNI RITU CONCLUDENDI CONCILII OECUMENICI VATICANI II', date: '1965-12-08',
      incipit: null, description: 'Summi Pontificis Allocutio post lectum Evangelium in Missa', raw: '1965 Dec. 8 Summi Pontificis Allocutio post lectum Evangelium in Missa . 5',
    });
    const r = create([rite]);
    expect(r.held).toEqual([]);
    expect(r.created.map((c) => [c.record.id, c.record.genre, c.record.idStatus, c.record.sourceGenreLabel, c.record.acta?.page])).toEqual([
      ['mag:paulus-vi/discourse-address-1965-12-08', 'discourse-address', 'provisional', 'Concilium Vaticanum II (ritus)', 5],
    ]);
  });

  it('creates a Sollemnes canonizationes entry as a homily at the homily\'s page, the page the parser reads', () => {
    const { parsed } = loadActaIndexes(ACTA_SOURCES.filter((s) => s.kind !== 'ass' && s.volume === 41));
    const e = [...parsed.values()].flatMap((p) => p.entries).find((x) => x.date === '1949-05-15' && categoryForHeading(x.category)?.id === 'Sollemnes canonizationes')!;
    // `Maii 15 B. Ioannae de Lestonnac, Viduae, Proclamatio 211 Homilia 212`: the parser reads the last page, the homily's.
    expect(e.raw.replace(/\s+/g, ' ')).toContain('Proclamatio 211 Homilia 212');
    expect([e.page, e.alsoPages]).toEqual([212, undefined]);
    const r = create([e]);
    expect(r.held).toEqual([]);
    expect(r.created.map((c) => [c.record.id, c.record.genre, c.record.sourceGenreLabel, c.record.acta?.page])).toEqual([
      ['mag:pius-xii/homily-1949-05-15', 'homily', 'Sollemnes canonizationes', 212],
    ]);
  });
});

describe('ASS-born documents in the data (2c-iii spec §6.4, Review Focus 3)', () => {
  const everything = readdirSync('data/documents').filter((f) => f.endsWith('.json'))
    .flatMap((f) => JSON.parse(readFileSync(`data/documents/${f}`, 'utf8')) as DocumentRecord[]);
  const born = everything.filter((d) => isAssShelf(d.source?.shelf));
  const shelf = everything.filter((d) => !isActaShelf(d.source?.shelf));
  const { parsed } = loadActaIndexes(ACTA_SOURCES.filter((s) => s.kind === 'ass'));
  const entries = new Map([...parsed.values()].flatMap((p) => p.entries).map((e) => [overrideKey(e), e as AssEntry]));
  const entryOf = (d: DocumentRecord) => entries.get(overrideKey(d.acta!))!;

  // The ids below are PERMANENT once published, and pinned while still in draft.
  // tools/fixtures/acta/acta-born-ids.json lists every Acta-born record of data/documents (AAS
  // and ASS) with its Acta reference. The harvest re-derives these records on every run, so a
  // later shelf, reading or curation change could silently drop one; this test is the
  // tripwire. While the ids are still in draft a deliberate change edits the fixture IN THE
  // SAME COMMIT as the change; once published, a pinned id that disappears (or moves) is a
  // permanent-id regression, never to be "fixed" by editing the fixture without the owner's ruling.
  it('every pinned Acta-born id is in data/ on its reference, and every Acta-born record is pinned', () => {
    const pinned = loadActaPins();
    const ids = pinned.map((p) => p.id);
    expect(ids, 'the fixture is sorted and has no duplicate').toEqual([...new Set(ids)].sort());
    const byId = new Map(everything.map((d) => [d.id, d]));
    const keys = new Set(everything.filter((d) => d.acta).map((d) => pinKey(d.acta!)));
    for (const p of pinned) {
      if (p.idStatus === 'minted') {
        const d = byId.get(p.id);
        expect(d, `${p.id} left data/ (a permanent-id regression)`).toBeDefined();
        expect(d!.acta, p.id).toMatchObject(p.acta);
        // toMatchObject lets the record carry a key the pin lacks (a `part`): the key must agree too.
        expect(pinKey(d!.acta!), `${p.id}: its reference changed`).toBe(pinKey(p.acta));
        expect(isActaBornIn(d!), `${p.id} is no longer Acta-born, nor shelved with the Acta`).toBe(true);
      } else {
        expect(keys.has(pinKey(p.acta)), `${p.id}: its reference ${pinKey(p.acta)} left data/`).toBe(true);
        // The pin protects the ordinal, not whatever act the reference carries (PR #79): a record of
        // the reference has the pin's genre and date, the ordinal set aside.
        const stem = (id: string) => id.replace(/(-\d{4}-\d{2}-\d{2})-\d+$/, '$1');
        expect(everything.filter((d) => d.acta && pinKey(d.acta) === pinKey(p.acta)).map((d) => stem(d.id)), `${p.id}: no record of its genre and date on ${pinKey(p.acta)}`)
          .toContain(stem(p.id));
      }
    }
    const pinnedIds = new Set(ids);
    const provisionalKeys = new Set(pinned.filter((p) => p.idStatus === 'provisional').map((p) => pinKey(p.acta)));
    const acta = everything.filter((d) => isActaShelf(d.source?.shelf));
    expect(acta.filter((d) => d.idStatus === 'minted' && !pinnedIds.has(d.id)).map((d) => d.id),
      'Acta-born records not yet pinned (add them with the change that minted them)').toEqual([]);
    expect(acta.filter((d) => d.idStatus === 'provisional' && !provisionalKeys.has(pinKey(d.acta!))).map((d) => d.id),
      'provisional Acta-born records whose reference is not pinned').toEqual([]);
  });

  // The guard reads an entry's incipit only as a PREFIX of a record's opening. The other
  // direction (the entry's two words as the start of a record's LONGER incipit, same issuer)
  // is not guarded, so these pairs are pinned with the verdict read in the store: all distinct
  // acts, of other dates. A new pair fails here until someone reads it and adds it. The
  // run-on rule (owner ruling 2026-12-23, AAS precedent) took four of the seven read pairs out:
  // *quae-in*, *opus-a* and *quae-de* now take their third word, which the longer incipits do not share.
  it('the ASS-born incipits that begin a longer incipit of the same issuer are the three read pairs, all distinct acts', () => {
    const slug = (id: string) => id.split('/')[1]!.replace(/-\d{4}(-\d\d-\d\d)?$/, '');
    const pairs: string[] = [];
    for (const d of born) {
      for (const r of everything) {
        if (r.id !== d.id && r.issuerId === d.issuerId && slug(r.id).startsWith(`${slug(d.id)}-`)) pairs.push(`${d.id} ~ ${r.id}`);
      }
    }
    expect(pairs.sort()).toEqual([
      'mag:leo-xiii/cum-multa-1885 ~ mag:leo-xiii/cum-multa-sint-1882',
      'mag:pius-x/in-hac-1907 ~ mag:pius-x/in-hac-beatissimi-petri-1910',
      'mag:pius-x/per-similes-1906 ~ mag:pius-x/per-similes-litteras-1913',
    ]);
    // The verdict, distinct: no pair shares a date.
    for (const p of pairs) {
      const [a, b] = p.split(' ~ ').map((id) => everything.find((d) => d.id === id)!);
      expect(a!.date, p).not.toBe(b!.date);
    }
  });

  it('keeps every ASS_TITLES row live: its key is an ASS-born record whose title is the row\'s (#75)', () => {
    expect(Object.keys(ASS_TITLES).length).toBeGreaterThan(0);
    for (const [key, row] of Object.entries(ASS_TITLES)) {
      const records = born.filter((d) => overrideKey(d.acta!) === key);
      expect(records, key).toHaveLength(1);
      expect(records[0]!.title, key).toBe(row.title);
    }
  });

  it('the registry carries ASS-born documents, each with its entry', () => {
    expect(born.length).toBeGreaterThan(0);
    for (const d of born) {
      expect(d.acta?.series, d.id).toBe('ASS');
      expect(entryOf(d), d.id).toBeDefined();
      expect(d.source!.shelf, d.id).toBe(`ass/${d.acta!.year}`);
    }
  });

  it('every minted slug is slugify of assIncipit(entry), curated only where ASS_INCIPITS names it', () => {
    for (const d of born) {
      const e = entryOf(d);
      const inc = assIncipit(e);
      if (d.idStatus === 'provisional') { expect(inc, d.id).toBeNull(); continue; }
      expect(inc, d.id).not.toBeNull();
      expect(inc!.curated, d.id).toBe(overrideKey(e) in ASS_INCIPITS);
      expect(d.incipit, d.id).toBe(inc!.incipit);
      expect([mintId(d.issuerId, inc!.incipit, d.date), mintId(d.issuerId, inc!.incipit, d.date, { fullDate: true })], d.id).toContain(d.id);
    }
  });

  // Once the shelf join (#71) is in, a shelf act the join matches stops being ASS-born, so this
  // test now detects only a MISSED join: a shelf record the ASS-born one duplicates, which is
  // exactly the duplicate it should catch.
  it('no shelf record of the same issuer and date carries an incipit that prefixes an ASS-born document\'s opening (a future shelf joins, never mints)', () => {
    for (const d of born) {
      const os = slugify(entryOf(d).opening);
      const twins = shelf.filter((s) => s.issuerId === d.issuerId && s.date === d.date && s.incipit !== undefined)
        .filter((s) => { const ss = incipitSlug(s.incipit!); return ss !== '' && (os === ss || os.startsWith(`${ss}-`)); });
      expect(twins.map((s) => s.id), d.id).toEqual([]);
      expect(shelf.some((s) => s.id === d.id), d.id).toBe(false);
    }
  });

  it('no ASS-born document derives from an entry the join matched (ASS 20 (1887) 419\'s curated reading among them)', () => {
    const cited = new Set(everything.filter((d) => !isAssShelf(d.source?.shelf) && d.acta?.series === 'ASS').map((d) => overrideKey(d.acta!)));
    for (const d of born) expect(cited.has(overrideKey(d.acta!)), d.id).toBe(false);
    expect(cited.has('ASS:20:419')).toBe(true);
  });

  it('creates no document for *Ab Apostolici Solii* (ASS 23 (1890) 206), the Latin text of mag:leo-xiii/dall-alto-dell-apostolico-seggio-1890', () => {
    expect(born.filter((d) => overrideKey(d.acta!) === 'ASS:23:206' || d.id === 'mag:leo-xiii/ab-apostolici-1890')).toEqual([]);
  });

  it('creates no ASS-born document on a date a registered record of the pope bears, unless ASS_DISTINCT quotes two acts', () => {
    for (const d of born) {
      const twins = shelf.filter((s) => s.issuerId === d.issuerId && s.date === d.date && !(ASS_DISTINCT[overrideKey(d.acta!)]?.distinctFrom ?? []).includes(s.id));
      expect(twins.map((s) => s.id), d.id).toEqual([]);
    }
  });

  it('creates no document for *Militans Iesu* (ASS 13 (1881) 385): it joins mag:leo-xiii/militans-iesu-1881 or is held', () => {
    expect(born.filter((d) => overrideKey(d.acta!) === 'ASS:13:385')).toEqual([]);
  });

  it('every ASS_INCIPIT_HOLDS row quotes the opening its entry carries, and its entry is neither ASS-born nor matched (a row the creator never reads is stale)', () => {
    const matched = new Set(everything.filter((d) => !isAssShelf(d.source?.shelf) && d.acta?.series === 'ASS').map((d) => overrideKey(d.acta!)));
    for (const [key, row] of Object.entries(ASS_INCIPIT_HOLDS)) {
      expect(matched.has(key), key).toBe(false);
      const e = entries.get(key);
      expect(e, key).toBeDefined();
      expect(e!.opening.startsWith(row.opening) || row.opening.startsWith(e!.opening), key).toBe(true);
      expect(born.some((d) => overrideKey(d.acta!) === key), key).toBe(false);
    }
  });

  it('creates no ASS-born document dated outside the pontifical year its dateline names; ASS 4 (1868) 675 is held', () => {
    for (const d of born) {
      const dl = entryOf(d).evidence.dateline;
      const y = dl === null ? null : pontificalYear(dl);
      const rg = y === null ? null : pontificalYearRange(d.issuerId, y);
      if (rg !== null) expect(d.date >= rg.from && d.date < rg.before, `${d.id} ${d.date} vs year ${y}`).toBe(true);
    }
    expect(born.filter((d) => overrideKey(d.acta!) === 'ASS:4:675')).toEqual([]);
  });

  it('pins the ASS-born documents whose dateline closes on a quotation mark: whole acts the early volumes print in guillemets, each under its own heading and salutation', () => {
    expect(born.filter((d) => quotedDateline(entryOf(d).evidence.dateline)).map((d) => overrideKey(d.acta!)).sort())
      .toEqual(['ASS:3:157', 'ASS:3:322', 'ASS:4:118', 'ASS:4:443', 'ASS:6:324', 'ASS:6:481', 'ASS:6:65']);
    // ASS:3:322 (Task 9b, *Universi Dominici gregis*, 12 June 1866): the same typography -- the volume
    // reprints the brief, every line in guillemets, under 'LITTERAE APOSTOLICAE.' and 'PIUS PP. IX.'.
  });

  it('pins the ASS-born documents that share an issuer and a date (each pair read as two acts, Task 9 review)', () => {
    const by = new Map<string, string[]>();
    for (const d of born) by.set(`${d.issuerId}|${d.date}`, [...(by.get(`${d.issuerId}|${d.date}`) ?? []), d.id]);
    expect([...by.values()].filter((g) => g.length > 1).map((g) => g.sort().join(' + ')).sort()).toEqual([
      'mag:leo-xiii/admotae-nobis-1903 + mag:leo-xiii/cum-sicut-1903-02-16',
      'mag:leo-xiii/oblatis-nobis-1902-03-13 + mag:leo-xiii/supplices-ad-nos-1902',
      'mag:pius-ix/ad-augendam-1866 + mag:pius-ix/quamvis-urbs-1866',
      'mag:pius-ix/inclytum-patriarcham-1871 + mag:pius-ix/qui-ecclesiae-1871',
      'mag:pius-x/de-fortissimis-1904 + mag:pius-x/euge-serve-1904',
      'mag:pius-x/piam-archisodalitatem-1903 + mag:pius-x/valde-gratum-1903',
    ]);
  });

  it('creates ASS 8 (1874) 622 and 623 as apostolic letters in forma brevis (#66)', () => {
    for (const key of ['ASS:8:622', 'ASS:8:623']) {
      const d = born.find((x) => overrideKey(x.acta!) === key);
      expect(d, key).toBeDefined();
      expect(d!.genre, key).toBe('apostolic-letter');
      expect(d!.characteristics, key).toEqual(['in-forma-brevis']);
    }
  });
});

describe('Task 9b: the curated rows that release the held ASS acts', () => {
  const everything = readdirSync('data/documents').filter((f) => f.endsWith('.json'))
    .flatMap((f) => JSON.parse(readFileSync(`data/documents/${f}`, 'utf8')) as DocumentRecord[]);
  const shelf = everything.filter((d) => !isActaShelf(d.source?.shelf));
  const byId = new Map(everything.map((d) => [d.id, d]));
  /** The readings Task 9b added, and the rows it gave a `dateline` (ring prose read in the store). */
  const ADDED = ['ASS:3:322', 'ASS:3:380', 'ASS:5:121', 'ASS:11:99', 'ASS:13:337', 'ASS:13:529', 'ASS:21:65', 'ASS:26:129', 'ASS:26:439', 'ASS:26:449'];
  const DATED = ['ASS:1:578', 'ASS:1:744', 'ASS:2:181', 'ASS:8:375', 'ASS:9:513', 'ASS:9:515', 'ASS:11:289', 'ASS:12:636', 'ASS:13:565',
    'ASS:15:49', 'ASS:15:54', 'ASS:15:449', 'ASS:25:8', 'ASS:27:58', 'ASS:27:75', 'ASS:29:753', 'ASS:30:282', 'ASS:35:659', 'ASS:35:661',
    'ASS:37:634', 'ASS:38:133', 'ASS:40:195', 'ASS:40:203', 'ASS:40:325'];

  it('pins the rows: 10 readings added, 24 datelines filled, 6 ASS_DISTINCT (8 with PR #83\'s open items), 4 overrides, 1 reprint, 1 brief form', () => {
    for (const k of [...ADDED, ...DATED]) expect(ASS_READINGS[k], k).toBeDefined();
    // 102 then; the deferred addresses (ruling 3) add 39 more.
    expect(Object.keys(ASS_READINGS)).toHaveLength(141);
    expect(Object.keys(ASS_DISTINCT).sort()).toEqual(['ASS:36:349', 'ASS:36:578', 'ASS:37:16', 'ASS:37:433', 'ASS:39:28', 'ASS:39:531', 'ASS:40:193', 'ASS:40:195']);
    for (const k of ['ASS:24:203', 'ASS:26:129', 'ASS:26:449', 'ASS:36:10']) expect(ACTA_MATCH_OVERRIDES[k], k).toBeDefined();
    expect(ACTA_REPRINTS['ASS:23:206']).toMatchObject({ kind: 'reissue', citationOf: 'ASS:23:193' });
    expect(ASS_BRIEF_FORM['ASS:26:449']).toMatchObject({ documentId: 'mag:leo-xiii/illud-est-1894', was: 'letter' });
  });

  it('the two acts PR #85 releases as distinct carry clean titles: no soft hyphen, no footnote marker', () => {
    for (const [k, id] of [['ASS:37:433', 'mag:pius-x/io-avrei-voluto-1904'], ['ASS:39:28', 'mag:pius-x/i-sentimenti-1906']] as const) {
      expect(ASS_READINGS[k]!.description, k).not.toMatch(/\u00ad|\(i\)/);
      expect(byId.get(id)?.title, id).not.toMatch(/\u00ad|\(i\)/);
    }
    expect(byId.get('mag:pius-x/i-sentimenti-1906')?.title).toContain('de unione Ecclesiae Orientalis');
  });

  it('every reading Task 9b added or dated states its PDF page and the act\'s own dateline, quoted in its evidence', () => {
    for (const k of [...ADDED, ...DATED]) {
      const r = ASS_READINGS[k]!;
      expect(Number.isInteger(r.pdfPage) && r.pdfPage > 0, k).toBe(true);
      expect(r.dateline, k).toBeDefined();
      expect(r.dateline!.length, k).toBeGreaterThan(10);
    }
  });

  it('every ASS_DISTINCT row names registered records of the entry\'s own issuer and date, and the entry is created or held, never joined, beside them', () => {
    const { parsed } = loadActaIndexes(ACTA_SOURCES.filter((s) => s.kind === 'ass'));
    const entries = new Map([...parsed.values()].flatMap((p) => p.entries).map((e) => [overrideKey(e), e]));
    for (const [key, row] of Object.entries(ASS_DISTINCT)) {
      const e = entries.get(key);
      expect(e, key).toBeDefined();
      expect(row.distinctFrom.length, key).toBeGreaterThan(0);
      // created (an ASS-born record cites it) or held (none does, e.g. ASS:39:531, same-incipit-elsewhere): never joined to a shelf record
      expect(shelf.some((x) => x.acta !== undefined && overrideKey(x.acta) === key), key).toBe(false);
      for (const id of row.distinctFrom) {
        const d = shelf.find((x) => x.id === id);
        expect(d, `${key} ${id}`).toBeDefined();
        expect(d!.issuerId, `${key} ${id}`).toBe(POPE_ISSUERS[e!.pope]);
        expect(d!.date, `${key} ${id}`).toBe(e!.date);
      }
    }
  });

  it('mints the fourteen acts the rows release, and joins the four the shelf holds', () => {
    for (const id of ['mag:pius-ix/existit-ut-1866', 'mag:pius-ix/universi-dominici-1866', 'mag:pius-ix/apostolici-nostri-1868', 'mag:pius-ix/per-ephemerides-1869',
      'mag:leo-xiii/in-mezzo-1878', 'mag:leo-xiii/apostolatus-officium-1880', 'mag:leo-xiii/gratulamur-vobis-1880', 'mag:leo-xiii/quod-singulari-1888',
      'mag:leo-xiii/communis-gratulationis-1894', 'mag:pius-x/pietate-nos-1903', 'mag:pius-x/fra-le-tante-1904', 'mag:pius-x/benigne-annuentes-1904',
      'mag:pius-x/quod-ioannes-1906', 'mag:pius-x/ut-te-1907']) {
      expect(isAssShelf(byId.get(id)?.source?.shelf), id).toBe(true);
    }
    for (const [id, key] of [['mag:leo-xiii/pastoralis-officii-1891', 'ASS:24:203'], ['mag:leo-xiii/constanti-hungarorum-1893', 'ASS:26:129'],
      ['mag:leo-xiii/illud-est-1894', 'ASS:26:449'], ['mag:leo-xiii/praestans-fidei-1903', 'ASS:36:10']] as const) {
      expect(overrideKey(byId.get(id)!.acta!), id).toBe(key);
    }
    expect(byId.get('mag:leo-xiii/illud-est-1894')).toMatchObject({ genre: 'apostolic-letter', characteristics: ['in-forma-brevis'] });
  });
});

describe('the created-category table', () => {
  it('names only categories of categories.ts with exactly one class, but the journeys, and every harvested category is created or explained', () => {
    for (const id of Object.keys(CREATED_CATEGORIES)) {
      const c = ACTA_CATEGORIES.find((x) => x.id === id);
      expect(c, id).toBeDefined();
      // The journeys and the synod's sections name two classes, each line's read from its own words (address.ts, itineraClass, synodClass).
      expect(c!.classes, id).toHaveLength(id === 'Itinera Apostolica' || id === 'Synodus Episcoporum' ? 2 : 1);
      // Harvested, or a create-only category (categories.ts: the homilies, sermons and allocutions).
      expect(c!.harvested !== 'no' || c!.createOnly === true, id).toBe(true);
    }
    for (const c of ACTA_CATEGORIES.filter((c) => c.harvested !== 'no')) {
      expect(c.id in CREATED_CATEGORIES || c.id in NOT_CREATED, c.id).toBe(true);
    }
    expect(categoryForHeading('LITTERAE DECRETALES')!.id in CREATED_CATEGORIES).toBe(true);
  });
});

describe('actaTitle and printedToponym', () => {
  it('repairs the small capitals of a toponym and nothing else', () => {
    expect(printedToponym('VuCArien.')).toBe('Vucarien.');
    expect(printedToponym('de sAnCto petro sulA')).toBe('De Sancto Petro Sula');
    expect(printedToponym('Cuneen. – fossAnen.')).toBe('Cuneen. – Fossanen.');
    expect(printedToponym('Prisrensis-Priscensis')).toBe('Prisrensis-Priscensis');
    expect(printedToponym('phIlArChIIs A rAbICIs unItIs')).toBe('Philarchiis A Rabicis Unitis');
    expect(printedToponym('siunAën.')).toBe('Siunaën.');
  });

  it('keeps the colon or full stop the index prints after the toponym, and the incipit where one follows', () => {
    expect(actaTitle(entry({ incipit: null, toponym: 'ChiAngrAien.', description: 'In Thailandia nova conditur dioecesis Chiangraiensis', raw: '25 Apr. 2018 ChiAngrAien. In Thailandia nova conditur dioecesis Chian -\ngraiensis.  .  .  928' })))
      .toBe('Chiangraien. In Thailandia nova conditur dioecesis Chiangraiensis');
    expect(actaTitle(entry({ incipit: null, toponym: 'isiolAnus', description: 'In Kenia Vicariatus', raw: ' 1 Ian. 2023 isiolAnus: In Kenia Vicariatus  .  . 12' })))
      .toBe('Isiolanus: In Kenia Vicariatus');
    expect(actaTitle(entry({ incipit: 'Insita humanae naturae', quoted: true, toponym: 'DAnlIensIs.', description: 'In Honduria dioecesis Danliensis conditur', raw: '2017 Ian. 2 DAnlIensIs. « Insita humanae naturae ». In Honduria dioecesis Danliensis conditur  . 207' })))
      .toBe('Danliensis. « Insita humanae naturae ». In Honduria dioecesis Danliensis conditur');
  });

  it('prints a bare incipit with its full stop, a guillemet one in guillemets, and a description alone', () => {
    expect(actaTitle(entry({}))).toBe('Ius nativum. De patrimonio Sedis Apostolicae');
    expect(actaTitle(entry({ incipit: 'Vos estis lux mundi', quoted: true, description: '' }))).toBe('« Vos estis lux mundi »');
    expect(actaTitle(entry({ incipit: null, description: 'Statutum Dicasterii pro Laicis, Familia et Vita' }))).toBe('Statutum Dicasterii pro Laicis, Familia et Vita');
  });
});

describe('helpers', () => {
  it('titleContainsIncipit is case- and accent-insensitive and word-bounded', () => {
    expect(titleContainsIncipit('Revisione dello Statuto del Fondo Pensioni Vaticano', 'fondo pensioni')).toBe(true);
    expect(titleContainsIncipit('Lettera «Perché l’amore»', 'Perche l amore')).toBe(true);
    expect(titleContainsIncipit('Fondi pensionistici', 'Fondo Pensioni')).toBe(false);
  });

  it('ass/ shelves: isActaShelf covers both series, isAssShelf only ASS', () => {
    expect(assShelf(1900)).toBe('ass/1900');
    expect(isActaShelf('ass/1900')).toBe(true);
    expect(isAssShelf('ass/1900')).toBe(true);
    expect(isAssShelf('aas/1923')).toBe(false);
    expect(isAssShelf(null)).toBe(false);
  });

  it('no tool tests a literal aas/ or ass/ shelf prefix outside create.ts (a join must use isActaShelf)', () => {
    const files = [
      ...readdirSync('tools').filter((f) => f.endsWith('.ts')).map((f) => `tools/${f}`),
      ...readdirSync('tools/src', { recursive: true, encoding: 'utf8' }).filter((f) => f.endsWith('.ts')).map((f) => `tools/src/${f}`),
    ].filter((f) => f !== 'tools/src/acta/create.ts');
    const offenders = files.filter((f) => /startsWith\(\s*['"`]a[as]s\//.test(readFileSync(f, 'utf8')));
    expect(offenders).toEqual([]);
  });

  it('isActaShelf recognises the aas/{year} form and the ass/{year} form', () => {
    expect(isActaShelf('aas/2023')).toBe(true);
    expect(isActaShelf('apost_letters')).toBe(false);
    expect(isActaShelf(null)).toBe(false);
    expect(isActaShelf(undefined)).toBe(false);
  });

  it('toActaDocument stamps the retrieval date it is given', () => {
    const d = toActaDocument(entry({}), 'rp:franciscus-i', { genre: 'apostolic-letter' }, categoryForHeading('LITTERAE APOSTOLICAE')!, '2030-01-01');
    expect(d.source!.retrieved).toBe('2030-01-01');
  });
});

describe('createFromActa: the journeys, by the line\'s own words (the deferred addresses, ruling 4)', () => {
  const journey = (description: string, over: Partial<ActaEntry> = {}) => entry({
    pope: 'Ioannes Paulus II', volume: 74, year: 1982, category: 'ITINERA APOSTOLICA', date: '1982-02-15', page: 611,
    incipit: null, description, raw: `» » 15 ${description} 611`, ...over,
  });
  const create = (entries: ActaEntry[], docs: DocumentRecord[] = [], options = {}) =>
    createFromActa(matchActa(entries, docs), docs, '2026-09-12', ASS_DISTINCT, new Map(), options);
  const held = (r: ReturnType<typeof create>) => r.held.map((h) => [h.reason, h.note.match(/\(([a-z-]+)\)$/)?.[1] ?? null]);

  it('creates a line naming a homily or the Mass as homily, provisional, its words in the title', () => {
    for (const d of ['Homilia in Missa apud Air Defense Stadium Cairi', 'In templo cathedrali Cracoviensi, infra Missam', 'Homilia in celebratione eucharistica Monachii habita', 'In area Templi Sanctuarii Fatimensis a Summo Pontifice sacris litante habita']) {
      const r = create([journey(d)]);
      expect(r.held, d).toEqual([]);
      const rec = r.created[0]!.record;
      expect([rec.id, rec.genre, rec.idStatus, rec.sourceGenreLabel], d).toEqual(['mag:ioannes-paulus-ii/homily-1982-02-15', 'homily', 'provisional', 'Itinera Apostolica']);
      expect(rec.title, d).toContain(d.slice(0, 20));
    }
    expect(itineraClass(journey('Sancta Missa in Stadio « Renato Dall’Ara » dicato Bononiae'))).toEqual({ genre: 'homily' });
  });

  it('creates a line naming an address, an Occursus or an addressee of the evidence\'s list as discourse-address', () => {
    for (const d of ['Allocutio in Romano aëronavium portu, itinere confecto', 'Occursus cum iuvenibus Missionis dioecesanae', 'Lacupoli, ad Nigeriae episcopos habita',
      'Manilae, ad nationum Legatos habita', 'Apud Ars, ad clerum Gallicum', 'Vindobonae, Iudaeis', 'Varsaviae, ad Christianos fratres a Sede Apostolica seiunctos', 'Bogotae, ad civiles Auctoritates']) {
      const r = create([journey(d)]);
      expect(r.held, d).toEqual([]);
      expect([r.created[0]!.record.id, r.created[0]!.record.genre], d).toEqual(['mag:ioannes-paulus-ii/discourse-address-1982-02-15', 'discourse-address']);
    }
  });

  it('holds a line naming both kinds (review focus 2), as itinera-rule', () => {
    for (const d of ['In urbe Puebla habita homilia; ad Episcopos Americae Latinae, III generali caetui adsistentes, allocutio', 'Sancta Missa in area portus Carthaginis Columbiae et valedictio Columbiae']) {
      const r = create([journey(d)]);
      expect(r.created, d).toEqual([]);
      expect(held(r), d).toEqual([['itinera-rule', 'both-kinds']]);
      expect(r.held[0]!.note).toContain('names both a homily and an address');
    }
  });

  it('holds a crowd, a summary, a journey-list line, a rite without its act, another kind of act, and a line naming none', () => {
    const cases: [ActaEntry, string][] = [
      [journey('Caracis, ad Christifideles congregatos'), 'crowd'],
      [journey('Allocutiones et homiliae habitae; discessus e natione Dominicana'), 'summary'],
      [journey('Poloniam', { category: 'ITINERA APOSTOLICA SUMMUS PONTIFEX HAS NATIONES INVISIT' }), 'journey-list'],
      [journey('Lugduni, ob decretos Antonio Chevrier Beatorum honores'), 'rite-only'],
      [journey('Telegrammata ex aërio vehiculo data'), 'other-kind'],
      [journey('Bruxellis, ad artium cultores'), 'no-act'],
    ];
    for (const [e, why] of cases) {
      const r = create([e]);
      expect(r.created, why).toEqual([]);
      expect(held(r), why).toEqual([['itinera-rule', why]]);
    }
    // The lower-case *missa* is "sent", no Mass: a telegram line is held, not created as a homily.
    expect(itineraClass(journey('Romam versus discessus ac telegrammata e velivolo missa'))).toEqual({ unread: 'other-kind' });
  });

  it('reads an address whose prayer is only its setting (AAS 71 (1979) 1028), and holds a prayer named as the act or beside another act', () => {
    // PR #83's review: *ante recitatas preces « Angelus Domini »* is when the allocutio was given, not a second act.
    expect(itineraClass(journey('In summo monte v. « Marmolada » allocutio, ante recitatas preces « Angelus Domini »'))).toEqual({ genre: 'discourse-address' });
    for (const d of [
      'Preces in basilica Sancti Sepulcri et christifideles, Civitatum Rectores ac cives',
      'Oratio « Angelus » apud ecclesiam Sancti Petri Claver Carthagine Columbiae atque visitatio apud Domum Sanctuarium Sancti Petri Claver',
      'Summus Pontifex convenit operarios, opere carentes, Delgatos v. Unindustria, opificum Collegia, v. Confcooperative et Legacoop, et recitat orationem « Angelus » in Platea Maiore Bononiae',
      // The context is set aside only beside an address word: a line with no act noun keeps its prayer.
      'In summo monte, ante recitatas preces « Angelus Domini »',
    ]) expect(itineraClass(journey(d)), d).toEqual({ unread: 'other-kind' });
  });

  it('holds a synod act the index cites at two pages until ACTA_REPRINTS names the citation of record (PR #88 review)', () => {
    // 2005:988, an ACTA_SYNOD_ACTS row: the row names the issuer, never which printing is cited.
    const synodAct = entry({
      volume: 97, year: 2005, page: 988, pope: 'Benedictus XVI', category: 'SYNODUS EPISCOPORUM', date: '2005-10-22',
      incipit: null, description: 'Nuntius datus ab XI Coetu Generali Ordinario Synodi Episcoporum',
      raw: '2005 Oct. 22 Nuntius datus ab XI Coetu Generali Ordinario Synodi Episcoporum............... 988',
    });
    const once = run([synodAct], []);
    expect(once.created.map((c) => [c.record.issuerId, c.record.issuerType, c.record.acta?.page])).toEqual([['syn:synodus-episcoporum-2005', 'synod', 988]]);
    const twice = run([{ ...synodAct, alsoPages: [1010] }], []);
    expect(twice.created).toEqual([]);
    expect(twice.held.map((h) => [h.reason, h.note])).toEqual([['reprint', 'the index cites the act at pages 988, 1010; the citation of record needs an ACTA_REPRINTS row']]);
  });

  it('reads the Nuncio\'s residence as the place of an address, not as a message (AAS 72 (1980) 834; PR #88 review)', () => {
    expect(itineraClass(journey('Ad exterarum nationum Legatos in aedibus Apostolici Nuntii'))).toEqual({ genre: 'discourse-address' });
    // A message is still held: the nominative, the accusative, and the genitive without *Apostolici*.
    for (const d of ['Nuntius ad iuvenes', 'Per Apostolicum Nuntium universo Clero', 'Textus Nuntii ad christifideles']) {
      expect(itineraClass(journey(d)), d).toEqual({ unread: 'other-kind' });
    }
  });

  it('reads no letter in *litterarum studio* or *compendiariis litteris* (AAS 72 (1980) 533, 735; PR #88 review)', () => {
    // Both lines stay held, now for what they do name: a crowd, and no act.
    expect(itineraClass(journey('Ad iuventam litterarum studio deditam, in urbe v. d. Yamoussoukro congregatam, habita'))).toEqual({ unread: 'crowd' });
    expect(itineraClass(journey('Lutetiae Parisiorum ad eos qui conventui Consilii internationalis organismi compendiariis litteris UNESCO nuncupati affuere'))).toEqual({ unread: 'no-act' });
    // A letter is still held.
    for (const d of ['Litterae ad Episcopos', 'Epistula ad iuvenes', 'Per litteras salutat']) {
      expect(itineraClass(journey(d)), d).toEqual({ unread: 'other-kind' });
    }
  });

  it('holds AAS 73 (1981) 64 by its curated row, the summary after *habita* naming the addressee the class rule reads', () => {
    const osnabrueck = journey('Osnabrugae, in stadio « Illos-Höhe » ad Christifideles in diaspora Germaniae septemtrionalis et Scandiae commorantes habita ad firmam externamque catholicae Fidei professionem, ad benevolentiam in spe unitatis erga Christianos fratres a Sede Apostolica seiunctos omnes Summus Pontifex hortatur', { volume: 73, year: 1981, date: '1980-11-16', page: 64 });
    expect(itineraClass(osnabrueck)).toEqual({ genre: 'discourse-address' });
    const r = create([osnabrueck]);
    expect(r.created).toEqual([]);
    expect(r.held.map((h) => [h.reason, h.note.slice(0, 22)])).toEqual([['curated', 'AAS 73 (1981) 64, aas-']]);
  });

  it('holds only the entry a curated row names by its pageless key, where the index lists one act twice on a page (AAS 110 (2018) 315)', () => {
    const at315 = { pope: 'Franciscus', volume: 110, year: 2018, date: '2018-01-20', page: 315, incipit: null };
    const homily = entry({ ...at315, category: 'HOMILIAE', description: 'In Sancta Missa in planitie urbis Huanchacensis', raw: '20 » »  In Sancta Missa in planitie urbis Huanchacensis.  .  .  .  .  .  315' });
    const address = entry({ ...at315, category: 'ALLOCUTIONES', description: 'In Sancta Missa in planities urbis Huanchacensis', raw: '20 » » In Sancta Missa in planities urbis Huanchacensis   .  .  .  .  .  315' });
    const r = create([homily, address]);
    expect(r.created.map((c) => [c.record.id, c.record.genre])).toEqual([['mag:franciscus-i/homily-2018-01-20', 'homily']]);
    expect(r.held.map((h) => [h.entry.category, h.reason])).toEqual([['ALLOCUTIONES', 'curated']]);
  });

  it('does not hold an ACTA_CREATE_AS journeys line as listed-twice: the row, not the address category, decides it (create.ts)', () => {
    // AAS 98 (2006) 712, the Munich Vespers (ACTA_CREATE_AS '2006:712'), beside a synthetic *Homiliae* entry at its date and page.
    const vespers = journey('Vesperarum celebratione in cathedrali templo Monacensi', { volume: 98, year: 2006, date: '2006-09-10', page: 712, pope: 'Benedictus XVI', raw: ACTA_CREATE_AS['2006:712']!.indexLine });
    const twin = entry({ volume: 98, year: 2006, date: '2006-09-10', page: 712, pope: 'Benedictus XVI', category: 'HOMILIAE', incipit: null, description: 'In Vesperis Monachii', raw: '» » 10 In Vesperis Monachii 712' });
    const r = create([vespers, twin]);
    // The row's entry reaches the page check, which holds both as page-shared; it is never held listed-twice.
    expect(r.held.map((h) => [h.entry.category, h.reason])).toEqual([['ITINERA APOSTOLICA', 'page-shared'], ['HOMILIAE', 'page-shared']]);
    // The same pair on a page no row names: the journeys line is held listed-twice, as the rule holds it.
    const off = create([{ ...vespers, page: 713, raw: vespers.raw.replace('712', '713') }, { ...twin, page: 713, raw: twin.raw.replace('712', '713') }]);
    expect(off.held.map((h) => [h.entry.category, h.reason])).toEqual([['ITINERA APOSTOLICA', 'listed-twice']]);
  });

  it('reads no homily in *Sacrum … peragente*, which names the setting (owner, 2026-12-26: AAS 60 (1968) 636)', () => {
    expect(itineraClass(journey('Infirmis habita in paroeciali ecclesia S. Caeciliae, Beatissimo Patre Sacrum ibidem peragente'))).toEqual({ unread: 'no-act' });
  });

  it('holds a journeys line an address category lists at its date and page as listed-twice, and creates the other entry', () => {
    const twin = journey('Homilia in Missa apud Air Defense Stadium Cairi', { volume: 109, year: 2017, date: '2017-04-29', page: 512, pope: 'Franciscus' });
    const homily = entry({ volume: 109, year: 2017, date: '2017-04-29', page: 512, category: 'HOMILIAE', incipit: null, description: 'In Missa apud Air Defense Stadium Cairi', raw: '» » 29 In Missa apud Air Defense Stadium Cairi 512' });
    const r = create([twin, homily]);
    expect(r.created.map((c) => [c.record.sourceGenreLabel, c.record.id])).toEqual([['Homiliae', 'mag:franciscus-i/homily-2017-04-29']]);
    expect(r.held.map((h) => [h.reason, h.entry.category])).toEqual([['listed-twice', 'ITINERA APOSTOLICA']]);
    expect(r.held[0]!.note).toContain('*Homiliae* (AAS 109 (2017) 512, 2017-04-29)');
    // On another page the two are distinct acts (rule A): both created.
    expect(create([{ ...twin, page: 513 }, homily]).created).toHaveLength(2);
  });

  it('creates every ACTA_CREATE_AS entry with the row\'s genre, at its own reference, dated as corrected (the deferred addresses, Task 4b)', () => {
    // Each row's entry alone, over the real fixtures: what the row decides is the class, so the
    // created record's genre must be the row's -- a homily under *Itinera Apostolica* (the
    // rite-only journeys lines, owner 2026-12-26), a discourse-address under *Hortationes*.
    const entries = [...loadActaIndexes().parsed.values()].flatMap((p) => p.entries).filter((e) => e.series === 'AAS');
    const keyOf = (e: ActaEntry) => `${e.year}:${e.page}`;
    // Each row's genre, pinned as a literal (the Task 4b review): a row whose genre changes, or two
    // rows whose genres are swapped, fails here and not only in the created record.
    const PINNED: Readonly<Record<string, 'discourse-address' | 'homily' | 'angelus' | 'prayer' | 'message'>> = {
      '1920:223': 'homily', '1945:33': 'discourse-address', '1946:182': 'discourse-address', '1948:315': 'discourse-address',
      '1949:182': 'discourse-address', '1967:844': 'homily', '1971:32': 'homily', '1971:52': 'homily',
      '1971:63': 'homily', '1971:81': 'homily', '1981:340': 'homily', '1983:300': 'homily', '1983:320': 'homily',
      '1983:765': 'homily', '1983:953': 'homily', '1983:959': 'homily', '1983:984': 'homily', '1983:992': 'homily',
      '1984:976': 'homily', '1984:990': 'homily', '1985:397': 'homily', '1986:37': 'homily', '1986:71': 'homily',
      '1986:83': 'homily', '1987:80': 'homily', '1987:301': 'homily', '1988:163': 'homily', '1988:206': 'homily',
      '1988:297': 'homily', '1988:319': 'homily', '1988:405': 'homily', '1988:412': 'homily', '1988:482': 'homily',
      '1988:1603': 'homily', '1989:339': 'homily', '1989:1238': 'homily', '1990:157': 'homily',
      '1990:1401': 'homily', '1992:356': 'homily', '1992:360': 'homily', '1992:376': 'homily',
      '1992:609': 'homily', '1992:629': 'homily', '1992:873': 'homily', '1993:171': 'homily', '1993:795': 'homily',
      '1994:265': 'homily', '1994:281': 'homily', '2006:712': 'homily',
      // The Angelus genre (owner, 2026-12-27).
      '1962:859': 'angelus', '1963:48': 'angelus', '1979:1028': 'angelus', '2009:524': 'angelus', '2012:40': 'angelus',
      '2016:228': 'angelus', '2017:1082': 'angelus', '2023:904': 'angelus',
      // The owner's second rulings (PR #86): the act's own text shows the Angelus, whatever the shelf.
      '2017:1102': 'angelus', '2019:558': 'angelus', '2022:1423': 'angelus',
      // The lost sections (2026-12-28): Paul VI's homily opening the 1977 synod, and the Rio ordination of 1980 (ruling 4).
      '1977:625': 'homily', '1980:873': 'homily',
      // The journeys' sub-heading (owner's ruling 2, 2026-12-28): lines whose volume heading names another class than the address.
      '1980:480': 'prayer', '1980:506': 'prayer', '1983:948': 'prayer', '1984:988': 'prayer', '1982:910': 'prayer',
      '1986:740': 'homily', '1986:771': 'homily', '1980:533': 'homily',
      '1993:832': 'message',
      // The journeys' lines vatican.va files among the homilies, the text silent or speaking within the liturgy (owner's ruling 2 of 2026-12-28, the vatican.va cross-check).
      '1980:424': 'homily', '1980:448': 'homily', '1980:475': 'homily', '1980:488': 'homily', '1980:508': 'homily',
      '1980:524': 'homily', '1980:690': 'homily', '1980:706': 'homily', '1980:716': 'homily', '1980:825': 'homily',
      '1980:836': 'homily', '1980:841': 'homily', '1980:909': 'homily', '1980:924': 'homily', '1980:932': 'homily',
      '1980:937': 'homily', '1981:42': 'homily', '1981:105': 'homily', '1981:362': 'homily', '1981:384': 'homily',
      '1981:398': 'homily', '1982:919': 'homily', '1983:287': 'homily', '1983:293': 'homily', '1983:703': 'homily',
      '1983:718': 'homily', '1983:729': 'homily', '1983:734': 'homily', '1983:750': 'homily', '1983:756': 'homily',
      '1983:760': 'homily', '1983:891': 'homily', '1983:906': 'homily', '1983:913': 'homily', '1983:928': 'homily',
      '1983:974': 'homily', '1984:139': 'homily', '1984:167': 'homily', '1984:967': 'homily', '1984:994': 'homily',
      '1984:1015': 'homily', '1984:1022': 'homily', '1985:16': 'homily', '1985:45': 'homily', '1985:383': 'homily',
      '1985:411': 'homily', '1985:828': 'homily', '1985:846': 'homily', '1985:874': 'homily', '1986:536': 'homily',
      '1986:545': 'homily', '1986:562': 'homily', '1986:28': 'homily', '1986:62': 'homily', '1986:77': 'homily',
      '1987:73': 'homily', '1987:101': 'homily', '1987:310': 'homily', '1987:922': 'homily', '1987:983': 'homily',
      '1988:134': 'homily', '1988:140': 'homily', '1988:193': 'homily', '1988:178': 'homily', '1988:200': 'homily',
      '1988:221': 'homily', '1988:305': 'homily', '1988:327': 'homily', '1988:398': 'homily', '1988:424': 'homily',
      '1988:441': 'homily', '1988:448': 'homily', '1988:456': 'homily', '1988:476': 'homily', '1989:211': 'homily',
      '1989:222': 'homily', '1989:350': 'homily', '1989:1231': 'homily', '1990:164': 'homily', '1990:181': 'homily',
      '1990:804': 'homily', '1990:811': 'homily', '1990:1408': 'homily', '1990:1415': 'homily', '1990:1428': 'homily',
      '1990:1434': 'homily', '1991:230': 'homily', '1992:878': 'homily', '1992:892': 'homily', '1992:897': 'homily',
      '1992:620': 'homily', '1993:500': 'homily', '1993:510': 'homily', '1993:802': 'homily', '1993:959': 'homily',
      '1994:270': 'homily',
    };
    expect(Object.fromEntries(Object.entries(ACTA_CREATE_AS).map(([k, r]) => [k, r.genre]))).toEqual(PINNED);
    const created: (string | null)[] = [];
    for (const [key] of Object.entries(ACTA_CREATE_AS)) {
      // The entry the row quotes (createAsRow): at AAS 109 (2017) 1082 the journeys' twin of the line stands beside it.
      const at = entries.filter((e) => keyOf(e) === key && (!(key in ACTA_CURATED_ENTRIES) || e.pageSource === 'curated') && createAsRow(e) !== undefined);
      expect(at, key).toHaveLength(1);
      const r = create(at);
      expect(r.held.map((h) => h.reason), key).toEqual([]);
      expect(r.created.map((c) => [c.record.genre, c.record.acta?.page, c.record.date]), key)
        .toEqual([[PINNED[key], at[0]!.page, correctedEntry(at[0]!).date]]);
      created.push(...r.created.map((c) => c.record.genre));
    }
    // Counted from the created records, not the literal: 146 homilies (96 of them the journeys' lines vatican.va files among the homilies), 4 addresses (735 needs no row since PR #88's review), 11 Angelus addresses.
    expect(created.filter((g) => g === 'homily')).toHaveLength(146);
    expect(created.filter((g) => g === 'discourse-address')).toHaveLength(4);
    expect(created.filter((g) => g === 'angelus')).toHaveLength(11);
    expect(created.filter((g) => g === 'prayer')).toHaveLength(5);
    expect(created.filter((g) => g === 'message')).toHaveLength(1);
  });

  it('creates the line an ACTA_CREATE_AS row quotes, not its journeys twin at the same page (AAS 109 (2017) 1082, the Cartagena Angelus)', () => {
    const entries = [...loadActaIndexes().parsed.values()].flatMap((p) => p.entries).filter((e) => e.series === 'AAS' && `${e.year}:${e.page}` === '2017:1082');
    expect(entries.map((e) => e.category).sort()).toEqual(['ALLOCUTIONES', 'ITINERA APOSTOLICA, VISITATIONES PASTORALES, VISITATIONES, ITINERA']);
    expect(entries.map((e) => createAsRow(e) !== undefined)).toEqual(entries.map((e) => e.category === 'ALLOCUTIONES'));
    const r = create(entries);
    expect(r.created.map((c) => [c.record.genre, c.entry.category])).toEqual([['angelus', 'ALLOCUTIONES']]);
    expect(r.held.map((h) => h.reason)).toEqual(['listed-twice']);
  });

  it('holds the journeys as before the spec under withoutAddresses, the comparison run', () => {
    const r = create([journey('Lacupoli, ad Nigeriae episcopos habita')], [], { withoutAddresses: true });
    expect(r.created).toEqual([]);
    expect(r.held.map((h) => [h.reason, h.note])).toEqual([['not-created-category', `${ADDRESSES_OFF_NOTE}: Itinera Apostolica was not created from the Acta`]]);
  });
});

describe('the homilies cross-match: the date conflicts the page decides (spec 2026-12-27-homilies-cross-match-design.md §8.1)', () => {
  const everything = readdirSync('data/documents').filter((f) => f.endsWith('.json'))
    .flatMap((f) => JSON.parse(readFileSync(`data/documents/${f}`, 'utf8')) as DocumentRecord[]);
  const at = (volume: number, page: number, part?: string) => everything.filter((d) => d.acta?.series === 'AAS'
    && d.acta.volume === volume && d.acta.page === page && (part === undefined || d.acta.part === part));

  it('dates Jasna Góra and Vienna by their pages', () => {
    // AAS 75-I (1983) 940 '* Die 19 m. Iunii a. 1983.'; AAS 81 (1989) 218 '* Die 24 m. Iunii a. 1988.'
    expect(at(75, 940, 'I').map((d) => d.date)).toEqual(['1983-06-19']);
    expect(at(81, 218).map((d) => d.date)).toEqual(['1988-06-24']);
  });
});
