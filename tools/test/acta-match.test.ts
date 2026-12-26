import { describe, it, expect } from 'vitest';
import { matchActa, correctedEntries, citedAt, incipitAgrees, incipitSlug, shiftDate, toponymStems, titleHasToponym, titleHasToponymInner, titleIsToponym } from '../src/acta/match.js';
import type { ActaEntry } from '../src/acta/index.js';
import type { DocumentRecord } from '../src/types.js';
import { ACTA_CATEGORIES, categoryForHeading, PRINTED_HEADING_LINES } from '../src/acta/categories.js';
import { ACTA_SOURCES, loadActaIndexes } from '../src/acta/join.js';
import { parseActaIndex } from '../src/acta/index.js';
import { readFileSync } from 'node:fs';

const entry = (over: Partial<ActaEntry>): ActaEntry => ({
  series: 'AAS', volume: 115, year: 2023, page: 1, pope: 'Franciscus',
  category: 'LITTERAE APOSTOLICAE MOTU PROPRIO DATAE', date: '2023-02-20',
  incipit: null, quoted: false, toponym: null, description: '', raw: '', ...over,
});
const doc = (over: Partial<DocumentRecord> & { id: string }): DocumentRecord => ({
  title: over.id, idStatus: 'minted', genre: 'apostolic-letter', issuerId: 'rp:franciscus-i',
  issuerType: 'pope', date: '2023-02-20', characteristics: ['motu-proprio'], ...over,
});

describe('matchActa', () => {
  it('matches the only candidate of the class on the date, whatever the incipits say', () => {
    const r = matchActa(
      [entry({ incipit: 'Ius nativum', page: 263 })],
      [doc({ id: 'mag:franciscus-i/il-diritto-nativo-2023', incipit: 'Il Diritto Nativo' })],
    );
    expect(r.matches).toEqual([expect.objectContaining({ documentId: 'mag:franciscus-i/il-diritto-nativo-2023', by: 'unique' })]);
    expect(r.matches[0]!.entry.raw).toBeDefined();
    expect(r.unmatched).toEqual([]);
  });

  it('requires the class: same genre without the characteristic is a class mismatch, reported with the candidate', () => {
    const r = matchActa(
      [entry({ incipit: 'Fondo Pensioni' })],
      [doc({ id: 'mag:franciscus-i/apostolic-letter-2023-02-20', idStatus: 'provisional', characteristics: [] })],
    );
    expect(r.matches).toEqual([]);
    expect(r.unmatched).toHaveLength(1);
    expect(r.unmatched[0]!.sameDate.map((c) => c.id)).toEqual(['mag:franciscus-i/apostolic-letter-2023-02-20']);
  });

  it('tells several candidates apart by the incipit slug', () => {
    const docs = [
      doc({ id: 'mag:franciscus-i/mitis-iudex-dominus-iesus-2015', incipit: 'Mitis Iudex Dominus Iesus', date: '2015-08-15' }),
      doc({ id: 'mag:franciscus-i/mitis-et-misericors-iesus-2015', incipit: 'Mitis et misericors Iesus', date: '2015-08-15' }),
    ];
    const r = matchActa([
      entry({ incipit: 'Mitis et misericors Iesus', date: '2015-08-15', page: 946 }),
      entry({ incipit: 'Mitis Iudex Dominus Iesus', date: '2015-08-15', page: 958 }),
    ], docs);
    expect(r.matches.map((m) => [m.entry.page, m.documentId, m.by])).toEqual([
      [946, 'mag:franciscus-i/mitis-et-misericors-iesus-2015', 'incipit'],
      [958, 'mag:franciscus-i/mitis-iudex-dominus-iesus-2015', 'incipit'],
    ]);
  });

  it('tells several constitutions apart by the toponym against the title', () => {
    const docs = [
      doc({ id: 'mag:franciscus-i/cum-mirabilia-2022', genre: 'papal-bull', characteristics: ['apostolic-constitution'],
        date: '2022-12-14', title: 'Il Santo Padre ha eretto la Diocesi di Vucariensis (Nigeria)' }),
      doc({ id: 'mag:franciscus-i/alia-2022', genre: 'papal-bull', characteristics: ['apostolic-constitution'],
        date: '2022-12-14', title: 'Il Santo Padre ha eretto la Diocesi di Katsina (Nigeria)' }),
    ];
    const r = matchActa([entry({ category: 'CONSTITUTIONES APOSTOLICAE', toponym: 'VuCArien.', date: '2022-12-14' })], docs);
    expect(r.matches.map((m) => [m.documentId, m.by])).toEqual([['mag:franciscus-i/cum-mirabilia-2022', 'toponym']]);
  });

  it('reports what neither the incipit nor the toponym can separate as ambiguous, with every candidate', () => {
    const docs = [
      doc({ id: 'mag:franciscus-i/apostolic-letter-2013-10-13-1', idStatus: 'provisional', characteristics: [], date: '2013-10-13' }),
      doc({ id: 'mag:franciscus-i/apostolic-letter-2013-10-13-2', idStatus: 'provisional', characteristics: [], date: '2013-10-13' }),
    ];
    const r = matchActa([entry({ category: 'LITTERAE APOSTOLICAE', incipit: 'Spiritus Domini', date: '2013-10-13' })], docs);
    expect(r.matches).toEqual([]);
    expect(r.ambiguous).toHaveLength(1);
    expect(r.ambiguous[0]!.candidates.map((c) => c.id)).toEqual(docs.map((d) => d.id));
  });

  it('reports a candidate a day off as a near-miss and never matches it', () => {
    const r = matchActa(
      [entry({ incipit: 'Ius nativum', date: '2023-02-20' })],
      [doc({ id: 'mag:franciscus-i/ius-nativum-2023', incipit: 'Ius nativum', date: '2023-02-21' })],
    );
    expect(r.matches).toEqual([]);
    expect(r.unmatched[0]!.sameDate).toEqual([]);
    expect(r.unmatched[0]!.nearMisses.map((c) => [c.id, c.date])).toEqual([['mag:franciscus-i/ius-nativum-2023', '2023-02-21']]);
  });

  it('does not attempt a category the registry does not harvest, nor an unknown pope, and joins a create-only category by no class rule', () => {
    const r = matchActa([
      entry({ category: 'HOMILIAE', date: '2023-01-01' }),
      entry({ category: 'CONSISTORIA', date: '2023-01-01' }),
      entry({ pope: 'Leo XIV', date: '2025-05-09' }),
    ], [doc({ id: 'mag:franciscus-i/x-2023', genre: 'homily', characteristics: [], date: '2023-01-01' })]);
    expect(r.matches).toEqual([]);
    expect(r.skipped).toHaveLength(1);
    // *Homiliae* is create-only (categories.ts): unmatched beside the homily of the date, never joined to it.
    expect(r.unmatched.map((u) => [u.entry.category, u.sameDate.map((c) => c.id)])).toEqual([['HOMILIAE', ['mag:franciscus-i/x-2023']]]);
    expect(r.unknownPope.map((e) => e.pope)).toEqual(['Leo XIV']);
  });

  it('matches an Urbi et Orbi filed under Nuntii, the one category with two registry classes', () => {
    const r = matchActa(
      [entry({ category: 'NUNTII', date: '2022-12-25', description: 'Nuntius et Benedictio « Urbi et Orbi » in sollemnitate Nativitatis Domini' })],
      [doc({ id: 'mag:franciscus-i/urbi-et-orbi-christmas-2022', genre: 'urbi-et-orbi', characteristics: [], date: '2022-12-25' })],
    );
    expect(r.matches.map((m) => m.documentId)).toEqual(['mag:franciscus-i/urbi-et-orbi-christmas-2022']);
  });

  it('matches only the issuer the pope heading names', () => {
    const r = matchActa(
      [entry({ pope: 'Benedictus XVI', category: 'LITTERAE APOSTOLICAE', date: '2010-05-30' })],
      [doc({ id: 'mag:franciscus-i/x-2010', characteristics: [], date: '2010-05-30' })],
    );
    expect(r.matches).toEqual([]);
    expect(r.unmatched).toHaveLength(1);
  });

  it('keeps neither claim when two entries match one document', () => {
    const r = matchActa([
      entry({ category: 'NUNTII', date: '2016-01-24', page: 157 }),
      entry({ category: 'NUNTII', date: '2016-01-24', page: 165 }),
    ], [doc({ id: 'mag:franciscus-i/world-communications-day-2016', genre: 'message', characteristics: [], date: '2016-01-24' })]);
    expect(r.matches).toEqual([]);
    expect(r.conflicts).toEqual([{
      documentId: 'mag:franciscus-i/world-communications-day-2016',
      entries: [expect.objectContaining({ page: 157 }), expect.objectContaining({ page: 165 })],
    }]);
  });

  it('resolves several claims on one document by the one entry the document names (acta volumes spec), releasing the others', () => {
    // AAS 70 (1978): three constitutions of 10 November 1977 against the shelf's one.
    const constitution = (over: Partial<ActaEntry>) => entry({
      pope: 'Paulus VI', category: 'CONSTITUTIONES APOSTOLICAE', date: '1977-11-10', year: 1978, volume: 70, ...over,
    });
    const shelf = doc({
      id: 'mag:paulus-vi/avkaensis-1977', issuerId: 'rp:paulus-vi', genre: 'papal-bull', characteristics: ['apostolic-constitution'],
      date: '1977-11-10', title: 'Avkaensis', incipit: 'Avkaensis',
    });
    const r = matchActa([
      constitution({ page: 81, toponym: 'MOHALESHOEKENSIS', incipit: 'Ut fert creditum' }),
      constitution({ page: 8, toponym: 'AVKAËNSIS', incipit: 'Verba Christi' }),
      constitution({ page: 82, toponym: 'AMBIKAPURENSIS', incipit: 'Votis concedere' }),
    ], [shelf]);
    expect(r.matches.map((m) => [m.entry.page, m.documentId, m.by])).toEqual([[8, 'mag:paulus-vi/avkaensis-1977', 'toponym']]);
    expect(r.conflicts).toEqual([]);
    expect(r.unmatched.map((u) => [u.entry.page, u.sameDate.map((c) => c.id)])).toEqual([
      [81, ['mag:paulus-vi/avkaensis-1977']], [82, ['mag:paulus-vi/avkaensis-1977']],
    ]);
    // The incipit slug is evidence too; two evidenced claims, or none, keep neither.
    const letter = doc({ id: 'mag:paulus-vi/plus-nongentos-1978', issuerId: 'rp:paulus-vi', characteristics: [], date: '1978-03-11', incipit: 'Plus nongentos' });
    const l = matchActa([
      entry({ pope: 'Paulus VI', category: 'LITTERAE APOSTOLICAE', date: '1978-03-11', page: 284, incipit: 'Plus nongentos' }),
      entry({ pope: 'Paulus VI', category: 'LITTERAE APOSTOLICAE', date: '1978-03-11', page: 321, incipit: 'Valentinae archidioecesis' }),
    ], [letter]);
    expect(l.matches.map((m) => [m.entry.page, m.by])).toEqual([[284, 'incipit']]);
    const none = matchActa([
      entry({ pope: 'Paulus VI', category: 'LITTERAE APOSTOLICAE', date: '1978-03-11', page: 284, incipit: 'Alia' }),
      entry({ pope: 'Paulus VI', category: 'LITTERAE APOSTOLICAE', date: '1978-03-11', page: 321, incipit: 'Altera' }),
    ], [letter]);
    expect(none.matches).toEqual([]);
    expect(none.conflicts).toHaveLength(1);
  });

  it('matches a month-only entry by incipit within the month, and nothing else (acta volumes spec §4)', () => {
    const shelf = [
      doc({ id: 'mag:benedictus-xv/alloquentes-proxime-1917', issuerId: 'rp:benedictus-xv', date: '1917-03-25', incipit: 'Alloquentes proxime' }),
      doc({ id: 'mag:benedictus-xv/nobilissimam-sacrarum-1917', issuerId: 'rp:benedictus-xv', date: '1917-04-08', incipit: 'Nobilissimam sacrarum' }),
      doc({ id: 'mag:benedictus-xv/alia-1917', issuerId: 'rp:benedictus-xv', date: '1917-04-20', incipit: 'Alia' }),
    ];
    const mp = (over: Partial<ActaEntry>) => entry({ pope: 'Benedictus XV', year: 1917, volume: 9, part: 'I', ...over });
    const r = matchActa([
      mp({ date: '1917-03', incipit: 'Alloquentes proxime', page: 167 }),
      // The index's incipit is the full one, the shelf's is truncated: no match.
      mp({ date: '1917-04', incipit: 'Nobilissimam sacrarum aedium', page: 209 }),
      // A month-only entry without an incipit has nothing to match by.
      mp({ date: '1917-04', incipit: null, description: 'De clericorum Collegio', page: 210 }),
      // Two documents of the class with the incipit in the month: ambiguous.
      mp({ date: '1917-04', incipit: 'Alia', page: 211 }),
    ], [...shelf, doc({ id: 'mag:benedictus-xv/alia-1917-04-30', issuerId: 'rp:benedictus-xv', date: '1917-04-30', incipit: 'Alia' })]);
    expect(r.matches.map((m) => [m.entry.page, m.documentId, m.by])).toEqual([[167, 'mag:benedictus-xv/alloquentes-proxime-1917', 'incipit-month']]);
    expect(r.unmatched.map((u) => [u.entry.page, u.sameDate.length, u.nearMisses.length])).toEqual([[209, 3, 0], [210, 3, 0]]);
    expect(r.ambiguous.map((a) => a.entry.page)).toEqual([211]);
  });

  it('maps every pope of the popes table, so a volume\'s genitive heading reaches the shelf', () => {
    const r = matchActa(
      [entry({ pope: 'Pius XI', category: 'LITTERAE ENCYCLICAE', date: '1931-05-15', incipit: 'Quadragesimo anno', year: 1931, volume: 23, page: 177 })],
      [doc({ id: 'mag:pius-xi/quadragesimo-anno-1931', issuerId: 'rp:pius-xi', genre: 'encyclical', characteristics: [], date: '1931-05-15', incipit: 'Quadragesimo anno' })],
    );
    expect(r.matches.map((m) => m.documentId)).toEqual(['mag:pius-xi/quadragesimo-anno-1931']);
    expect(matchActa([entry({ pope: 'LEONIS XIII', category: 'LITTERAE ENCYCLICAE', date: '1891-05-15' })], []).unknownPope).toHaveLength(1);
  });
});

describe('matchActa on the volumes of 1979-2002 (phase 2b-ii-c)', () => {
  it('compares an incipit with the shelf\'s trailing parenthesis dropped (incipitSlug), on both sides', () => {
    expect(incipitSlug('Tanta est (Episcopus Ipialensis)')).toBe('tanta-est');
    expect(incipitSlug('Constat Christifideles («Nossa Senhora da Luz»)')).toBe('constat-christifideles');
    expect(incipitSlug('Caritas Christi (Ludovico a Casaurea)')).toBe('caritas-christi');
    expect(incipitSlug('Qui a pueris')).toBe('qui-a-pueris');
    const docs = [
      doc({ id: 'mag:ioannes-paulus-ii/tanta-est-episcopus-ipialensis-1981', issuerId: 'rp:ioannes-paulus-ii', incipit: 'Tanta est (Episcopus Ipialensis)', title: 'Tanta est (Episcopus Ipialensis)', date: '1981-02-18', characteristics: [] }),
      doc({ id: 'mag:ioannes-paulus-ii/quod-ait-1981', issuerId: 'rp:ioannes-paulus-ii', incipit: 'Quod ait', title: 'Quod ait', date: '1981-02-18', characteristics: [] }),
    ];
    const r = matchActa([entry({ pope: 'Ioannes Paulus II', category: 'LITTERAE APOSTOLICAE', incipit: 'Tanta est', date: '1981-02-18', year: 1981, volume: 73, page: 4 })], docs);
    expect(r.matches.map((m) => [m.documentId, m.by])).toEqual([['mag:ioannes-paulus-ii/tanta-est-episcopus-ipialensis-1981', 'incipit']]);
  });

  it('re-points a two-page entry to the page a corrigendum keyed by its first page cites, instead of holding it (citedAt)', () => {
    // The 2014 index cites one act at `138, 261`; a corrigendum keyed AAS:106:138 whose
    // citation of record is AAS:106:261 means the act is cited at 261, and nothing is a reprint.
    const two = entry({ pope: 'Benedictus XVI', category: 'LITTERAE APOSTOLICAE', incipit: 'Deus caritas', date: '2011-10-08', year: 2014, volume: 106, page: 138, alsoPages: [261] });
    const row = { kind: 'corrigendum' as const, citationOf: 'AAS:106:261', indexLines: ['a', 'b'] as const, evidence: 'test' };
    const cited = citedAt(two, { 'AAS:106:138': row });
    expect(cited.reprint).toBe(false);
    expect(cited.entry.page).toBe(261);
    expect(cited.entry.alsoPages).toBeUndefined();
    // A row keyed by the entry's page whose citation is another entry's page: a reprint, as before.
    expect(citedAt(two, { 'AAS:106:138': { ...row, citationOf: 'AAS:104:482' } })).toEqual({ entry: two, reprint: true });
    // No row: untouched.
    expect(citedAt(two, {})).toEqual({ entry: two, reprint: false });
  });

  it('lists the later printing of an act printed twice as a reprint, never a claim', () => {
    const docs = [doc({ id: 'mag:benedictus-xvi/ibi-vacabimus-2011', issuerId: 'rp:benedictus-xvi', incipit: 'Ibi vacabimus', date: '2011-07-03', characteristics: [] })];
    const r = matchActa([
      entry({ pope: 'Benedictus XVI', category: 'LITTERAE APOSTOLICAE', incipit: 'Ibi vacabimus', date: '2011-07-03', year: 2012, volume: 104, page: 482 }),
      entry({ pope: 'Benedictus XVI', category: 'LITTERAE APOSTOLICAE', incipit: 'Ibi vacabimus', date: '2011-07-03', year: 2020, volume: 112, page: 479 }),
    ], docs);
    expect(r.matches.map((m) => [m.entry.year, m.documentId])).toEqual([[2012, 'mag:benedictus-xvi/ibi-vacabimus-2011']]);
    expect(r.reprints.map((e) => e.year)).toEqual([2020]);
    expect(r.conflicts).toEqual([]);
  });

  it('withholds both references of a page two matched documents cite unless ACTA_SHARED_PAGES lists the pair', () => {
    const docs = [
      doc({ id: 'mag:ioannes-paulus-ii/pro-nostro-1979', issuerId: 'rp:ioannes-paulus-ii', incipit: 'Pro Nostro', date: '1979-05-02', characteristics: [] }),
      doc({ id: 'mag:ioannes-paulus-ii/qui-a-pueris-1979', issuerId: 'rp:ioannes-paulus-ii', incipit: 'Qui a pueris', date: '1979-05-05', characteristics: [] }),
      doc({ id: 'mag:ioannes-paulus-ii/portus-blairensis-1984', issuerId: 'rp:ioannes-paulus-ii', title: 'Portus Blairensis', date: '1984-06-22', genre: 'papal-bull', characteristics: ['apostolic-constitution'] }),
      doc({ id: 'mag:ioannes-paulus-ii/cabindana-1984', issuerId: 'rp:ioannes-paulus-ii', title: 'Cabindana', date: '1984-07-02', genre: 'papal-bull', characteristics: ['apostolic-constitution'] }),
    ];
    const jp2 = (over: Partial<ActaEntry>) => entry({ pope: 'Ioannes Paulus II', category: 'LITTERAE APOSTOLICAE', ...over });
    const r = matchActa([
      // AAS 71 (1979) 920: curated, both cited.
      jp2({ incipit: 'Pro Nostro', date: '1979-05-02', year: 1979, volume: 71, page: 920 }),
      jp2({ incipit: 'Qui a pueris', date: '1979-05-05', year: 1979, volume: 71, page: 920 }),
      // AAS 76 (1984) 946: not curated (Cabinda opens at 947), neither cited.
      jp2({ category: 'CONSTITUTIONES APOSTOLICAE', incipit: 'EX quo', toponym: 'PORTUS BLAIRENSIS', date: '1984-06-22', year: 1984, volume: 76, page: 946 }),
      jp2({ category: 'CONSTITUTIONES APOSTOLICAE', incipit: 'Catholicae prosperitas', toponym: 'CABINDANA', date: '1984-07-02', year: 1984, volume: 76, page: 946 }),
    ], docs);
    expect(r.matches.map((m) => m.documentId).sort()).toEqual(['mag:ioannes-paulus-ii/pro-nostro-1979', 'mag:ioannes-paulus-ii/qui-a-pueris-1979']);
    expect(r.sharedPages.map((sp) => [sp.page, sp.matches.map((m) => m.documentId)])).toEqual([['AAS:76:946', ['mag:ioannes-paulus-ii/portus-blairensis-1984', 'mag:ioannes-paulus-ii/cabindana-1984']]]);
  });

  it('a curated shared page listing the pinned ids is met by shelf records that will take those pins (#71), and withheld without the pins', () => {
    // AAS 65 (1973) 237 lists the two Acta-born ids; here vatican.va has shelved both acts under ids of its own.
    const p6 = (over: Partial<DocumentRecord> & { id: string }) => doc({ issuerId: 'rp:paulus-vi', characteristics: [], ...over });
    const docs = [
      p6({ id: 'mag:paulus-vi/quam-ardens-studium-1973', incipit: 'Quam ardens studium', date: '1973-03-10' }),
      p6({ id: 'mag:paulus-vi/quoniam-universae-ecclesiae-1973', incipit: 'Quoniam universae Ecclesiae', date: '1973-03-12' }),
    ];
    const pv = (incipit: string, date: string) => entry({ pope: 'Paulus VI', category: 'LITTERAE APOSTOLICAE', incipit, date, year: 1973, volume: 65, page: 237 });
    const entries = [pv('Quam ardens', '1973-03-10'), pv('Quoniam universae', '1973-03-12')];
    const successor = (e: ActaEntry) => (e.incipit === 'Quam ardens' ? 'mag:paulus-vi/quam-ardens-1973' : 'mag:paulus-vi/quoniam-universae-1973');
    const r = matchActa(entries, docs, { successor });
    expect(r.matches.map((m) => m.documentId).sort()).toEqual(docs.map((d) => d.id).sort());
    expect(r.sharedPages).toEqual([]);
    const none = matchActa(entries, docs);
    expect(none.matches).toEqual([]);
    expect(none.sharedPages.map((sp) => sp.page)).toEqual(['AAS:65:237']);
  });
});

describe('toponymStems', () => {
  it('expands an abbreviated Latin adjective and splits a double toponym', () => {
    expect(toponymStems('VuCArien.')).toEqual(['vucarien', 'vucariensis', 'vucariensi']);
    expect(toponymStems('Cuneen. – fossAnen.')).toEqual(['cuneen', 'cuneensis', 'cuneensi', 'fossanen', 'fossanensis', 'fossanensi']);
    expect(toponymStems('isiolAnus')).toEqual(['isiolanus']);
  });
});

describe('titleHasToponym (the volumes of 1959-1977)', () => {
  it('needs every word of the head, or every word of the parenthesis, in the title', () => {
    // Paul VI's shelf titles an erection by the mother see to 1964 and by the new see from 1965; John XXIII's by both.
    expect(titleHasToponym('Cordubensis', 'CORDUBENSIS (Crucis Axeatae)')).toBe(true);
    expect(titleHasToponym('Voniuensis', 'CHUNCHEONENSIS (Voniuensis)')).toBe(true);
    expect(titleHasToponym('Durangensis - Sinaloensis (Mazatlanensis), con la quale …', 'DURANGENSIS-SINALOENSIS (Mazatlanensis)')).toBe(true);
    // Not a stem anywhere: Durango's other erection of the day, Chihuahua, does not carry Sinaloa.
    expect(titleHasToponym('Durangensis (Chihuahuensis), con la quale …', 'DURANGENSIS-SINALOENSIS (Mazatlanensis)')).toBe(false);
    expect(titleHasToponym('Resistenciae', 'CORDUBENSIS (Crucis Axeatae)')).toBe(false);
    // The 2017-2024 index's abbreviated adjective still meets its full form; a double see needs both.
    expect(titleHasToponym('Vucariensis', 'VuCArien.')).toBe(true);
    expect(titleHasToponym('Cuneensis - Fossanensis', 'Cuneen. – fossAnen.')).toBe(true);
    expect(titleHasToponym('Cuneensis', 'Cuneen. – fossAnen.')).toBe(false);
  });

  it('separates two titles carrying the head by the new see, and by the exact toponym', () => {
    expect(titleHasToponymInner('Durangensis (Chihuahuensis)', 'DURANGENSIS (Chihuahuensis)')).toBe(true);
    expect(titleHasToponymInner('Durangensis - Sinaloensis (Mazatlanensis)', 'DURANGENSIS (Chihuahuensis)')).toBe(false);
    expect(titleHasToponymInner('Cordubensis', 'CORDUBENSIS (Crucis Axeatae)')).toBe(false);
    expect(titleIsToponym('Liberopolitanae', 'LIBEROPOLITANAE')).toBe(true);
    expect(titleIsToponym('Liberopolitanae (Muilaënsis)', 'LIBEROPOLITANAE')).toBe(false);
    // Durango, 22 November 1958: two erections from one mother see, told apart in the matcher.
    const docs = [
      doc({ id: 'mag:ioannes-xxiii/durangensis-chihuahuensis-1958', title: 'Durangensis (Chihuahuensis), con la quale …', issuerId: 'rp:ioannes-xxiii', genre: 'papal-bull', characteristics: ['apostolic-constitution'], date: '1958-11-22', incipit: 'Durangensis (Chihuahuensis)' }),
      doc({ id: 'mag:ioannes-xxiii/papal-bull-1958-11-22', title: 'Durangensis - Sinaloensis (Mazatlanensis), con la quale …', idStatus: 'provisional', issuerId: 'rp:ioannes-xxiii', genre: 'papal-bull', characteristics: ['apostolic-constitution'], date: '1958-11-22' }),
    ];
    const r = matchActa([
      entry({ pope: 'Ioannes XXIII', year: 1959, volume: 51, page: 406, category: 'CONSTITUTIONES APOSTOLICAE', date: '1958-11-22', toponym: 'DURANGENSIS-SINALOENSIS (Mazatlanensis)', incipit: 'Qui hominum' }),
      entry({ pope: 'Ioannes XXIII', year: 1959, volume: 51, page: 400, category: 'CONSTITUTIONES APOSTOLICAE', date: '1958-11-22', toponym: 'DURANGENSIS (Chihuahuensis)', incipit: 'Ex quo' }),
    ], docs);
    expect(r.matches.map((m) => [m.entry.page, m.documentId, m.by])).toEqual([
      [406, 'mag:ioannes-xxiii/papal-bull-1958-11-22', 'toponym'], [400, 'mag:ioannes-xxiii/durangensis-chihuahuensis-1958', 'toponym'],
    ]);
  });
});

describe('shiftDate', () => {
  it('moves across month and year boundaries', () => {
    expect(shiftDate('2023-01-01', -1)).toBe('2022-12-31');
    expect(shiftDate('2024-02-28', 1)).toBe('2024-02-29');
  });
});

describe('the opening-prefix rule for ASS entries (ass volumes spec §5)', () => {
  const assEntry = (opening: string, page = 273): ActaEntry => ({
    series: 'ASS', volume: 33, year: 1900, page, pope: 'Leo XIII', category: 'EPISTOLA ENCYCLICA', date: '1900-11-01',
    incipit: null, quoted: false, toponym: null, description: 'De Iesu Christo Redemptore', raw: '', opening, anchor: 'dateline',
    evidence: { heading: '', salutation: null, opening, dateline: null, header: '', subscription: null },
  });
  const tametsi = doc({ id: 'mag:leo-xiii/tametsi-futura-1900', issuerId: 'rp:leo-xiii', date: '1900-11-01', genre: 'encyclical', characteristics: [], incipit: 'Tametsi futura', title: 'Tametsi futura' });
  const other = doc({ id: 'mag:leo-xiii/other-1900', issuerId: 'rp:leo-xiii', date: '1900-11-01', genre: 'encyclical', characteristics: [], incipit: 'Tametsi', title: 'Tametsi' });
  const third = doc({ id: 'mag:leo-xiii/tametsi-fut-1900', issuerId: 'rp:leo-xiii', date: '1900-11-01', genre: 'encyclical', characteristics: [], incipit: 'Tametsi fut', title: 'x' });
  const opening = 'Tametsi futura prospicientibus, vacuo a sollicitudine animo esse';
  it('matches the one candidate of the class on the date without reading the opening (`unique`)', () => {
    const r = matchActa([assEntry(opening)], [tametsi]);
    expect(r.matches).toMatchObject([{ documentId: 'mag:leo-xiii/tametsi-futura-1900', by: 'unique' }]);
  });
  it('tells two candidates apart by the incipit slug as a word-boundary prefix of the opening slug (`opening`), and both candidates are prefixes → ambiguous', () => {
    const r = matchActa([assEntry(opening)], [tametsi, other]);
    // `tametsi` and `tametsi-futura` are both word-boundary prefixes: nothing separates them.
    expect(r.matches).toEqual([]);
    expect(r.ambiguous).toHaveLength(1);
    const r2 = matchActa([assEntry(opening)], [tametsi, third]);
    expect(r2.matches).toMatchObject([{ documentId: 'mag:leo-xiii/tametsi-futura-1900', by: 'opening' }]);
  });
  it('does not read `tametsi-fut` as a prefix of `tametsi-futura` (word boundary)', () => {
    const fourth = doc({ id: 'mag:leo-xiii/alia-1900', issuerId: 'rp:leo-xiii', date: '1900-11-01', genre: 'encyclical', characteristics: [], incipit: 'Alia verba', title: 'y' });
    const r = matchActa([assEntry(opening)], [third, fourth]);
    expect(r.matches).toEqual([]);
    expect(r.ambiguous).toHaveLength(1);
  });
  it('agrees when the opening is the incipit exactly, and never when the document prints no incipit', () => {
    expect(incipitAgrees({ incipit: null, opening: 'Tametsi futura' }, { incipit: 'Tametsi futura' })).toBe(true);
    expect(incipitAgrees({ incipit: null, opening: 'Tametsi futura' }, {})).toBe(false);
    expect(incipitAgrees({ incipit: null }, { incipit: 'Tametsi futura' })).toBe(false);
    // An AAS entry keeps the equality rule: the printed incipit, never a prefix.
    expect(incipitAgrees({ incipit: 'Tametsi futura', opening: 'Tametsi futura prospicientibus' }, { incipit: 'Tametsi futura' })).toBe(true);
    expect(incipitAgrees({ incipit: 'Tametsi futura prospicientibus' }, { incipit: 'Tametsi futura' })).toBe(false);
  });
  it('keeps the claim with the opening evidence when two ASS entries claim one document', () => {
    const r = matchActa([assEntry(opening, 273), assEntry('Alia verba prorsus diversa hic leguntur nunc', 300)], [tametsi]);
    expect(r.matches).toMatchObject([{ entry: { page: 273 }, by: 'opening' }]);
    expect(r.unmatched).toMatchObject([{ entry: { page: 300 } }]);
    expect(r.conflicts).toEqual([]);
  });
  it('leaves an ASS entry with the unreadable date marker unmatched and without near-misses', () => {
    const r = matchActa([{ ...assEntry('Ingenti sane laetitia suavique animi iucunditate hodie perfundimur'), date: '????-??-??', category: 'EPISTOLA' }], [tametsi]);
    expect(r.unmatched).toMatchObject([{ sameDate: [], nearMisses: [] }]);
  });
});

describe('matchActa: the create-only categories (homilies, sermons and allocutions spec §5.1)', () => {
  const allocution = entry({
    pope: 'Pius XII', series: 'AAS', volume: 40, year: 1948, page: 73, category: 'ALLOCUTIONES', date: '1948-01-08',
    incipit: 'Ad novum Legatum Reipublicae Dominicanae', description: '', raw: '1948 Ian. 8 Ad novum Legatum Reipublicae Dominicanae 73',
  });
  const shelf = doc({ id: 'mag:pius-xii/discourse-address-1948-01-08', idStatus: 'provisional', genre: 'discourse-address', characteristics: undefined, issuerId: 'rp:pius-xii', date: '1948-01-08' });

  it('leaves an Allocutiones entry unmatched beside a same-date discourse-address record: not joined by the class rule, not skipped', () => {
    const r = matchActa([allocution], [shelf]);
    expect(r.matches).toEqual([]);
    expect(r.skipped).toEqual([]);
    expect(r.unmatched.map((u) => [u.entry.page, u.sameDate.map((c) => c.id)])).toEqual([[73, ['mag:pius-xii/discourse-address-1948-01-08']]]);
  });

  it('joins it by a curated override row alone', () => {
    const overrides = { 'AAS:40:73': { documentId: shelf.id, indexLine: allocution.raw, evidence: 'test' } };
    const r = matchActa([allocution], [shelf], { overrides });
    expect(r.matches.map((m) => [m.documentId, m.by])).toEqual([[shelf.id, 'curated']]);
    expect(r.unmatched).toEqual([]);
  });

  it('skips it as before the spec under noCreateOnly, the reports\' comparison run, even where an override row names it', () => {
    const overrides = { 'AAS:40:73': { documentId: shelf.id, indexLine: allocution.raw, evidence: 'test' } };
    const r = matchActa([allocution], [shelf], { overrides, noCreateOnly: true });
    expect(r.skipped).toHaveLength(1);
    expect(r.matches).toEqual([]);
    expect(r.unmatched).toEqual([]);
  });

  it('attempts the two sibling headings as create-only (owner 2026-12-26, ruling D), and skips them under noCreateOnly', () => {
    const rite = entry({ pope: 'Paulus VI', volume: 58, year: 1966, page: 5, category: 'IN SOLLEMNI RITU CONCLUDENDI CONCILII OECUMENICI VATICANI II', date: '1965-12-08', incipit: null, description: 'Summi Pontificis Allocutio', raw: 'x 5' });
    const canonization = entry({ pope: 'Pius XII', volume: 41, year: 1949, page: 212, category: 'SOLLEMNES CANONIZATIONES', date: '1949-05-15', incipit: null, description: 'B. Ioannae de Lestonnac, Viduae, Proclamatio 211 Homilia', raw: 'x 212' });
    const shelfOf = (id: string, issuerId: string, genre: string, date: string) => doc({ id, idStatus: 'provisional', genre, characteristics: undefined, issuerId, date });
    const docs = [shelfOf('mag:paulus-vi/discourse-address-1965-12-08', 'rp:paulus-vi', 'discourse-address', '1965-12-08'), shelfOf('mag:pius-xii/homily-1949-05-15', 'rp:pius-xii', 'homily', '1949-05-15')];
    for (const h of ['Concilium Vaticanum II (ritus)', 'Sollemnes canonizationes']) expect(ACTA_CATEGORIES.find((c) => c.id === h)!.createOnly, h).toBe(true);
    expect(categoryForHeading('SOLLEMNES CANONIZATIONES')!.classes).toEqual([{ genre: 'homily' }]);
    const r = matchActa([rite, canonization], docs);
    expect(r.matches).toEqual([]);
    expect(r.skipped).toEqual([]);
    expect(r.unmatched.map((u) => [u.entry.page, u.sameDate.map((c) => c.id)])).toEqual([[5, [docs[0]!.id]], [212, [docs[1]!.id]]]);
    expect(matchActa([rite, canonization], docs, { noCreateOnly: true }).skipped).toHaveLength(2);
  });

  it('attempts the journeys as create-only (the deferred addresses, ruling 4), with both classes, and skips them under noCreateOnly', () => {
    const journey = entry({ pope: 'Ioannes Paulus II', volume: 74, year: 1982, page: 611, category: 'ITINERA APOSTOLICA', date: '1982-02-15', incipit: null, description: 'Lacupoli, ad Nigeriae episcopos habita', raw: 'x 611' });
    const itinera = ACTA_CATEGORIES.find((c) => c.id === 'Itinera Apostolica')!;
    expect([itinera.createOnly, itinera.harvested, itinera.classes]).toEqual([true, 'no', [{ genre: 'homily' }, { genre: 'discourse-address' }]]);
    const same = doc({ id: 'mag:ioannes-paulus-ii/discourse-address-1982-02-15', idStatus: 'provisional', genre: 'discourse-address', characteristics: undefined, issuerId: 'rp:ioannes-paulus-ii', date: '1982-02-15' });
    const r = matchActa([journey], [same]);
    expect([r.matches, r.skipped]).toEqual([[], []]);
    expect(r.unmatched.map((u) => [u.entry.page, u.sameDate.map((c) => c.id)])).toEqual([[611, [same.id]]]);
    expect(matchActa([journey], [same], { noCreateOnly: true }).skipped).toHaveLength(1);
  });

  it('still skips a category the registry neither harvests nor creates', () => {
    const r = matchActa([entry({ category: 'ORATIO', pope: 'Pius XII', date: '1948-01-08' })], [shelf]);
    expect(r.skipped).toHaveLength(1);
    expect(r.unmatched).toEqual([]);
  });
});

describe('the 1971 heading the OCR accents (the deferred addresses, ruling 1)', () => {
  const src = ACTA_SOURCES.find((x) => x.key === '1971')!;
  const parse = (lines?: ReadonlySet<string>) => parseActaIndex(readFileSync(src.file, 'utf8'), {
    year: src.year, volume: src.volume, ...src.parse, ...(lines ? { printedHeadingLines: lines } : {}),
  });
  const byCat = (es: ActaEntry[]) => {
    const m = new Map<string, number>();
    for (const e of es) m.set(categoryForHeading(e.category)!.id, (m.get(categoryForHeading(e.category)!.id) ?? 0) + 1);
    return m;
  };

  it('lists the one printed heading line, `XÍII - ALLOCUTIONES` of AAS 63 (1971), on the Allocutiones row', () => {
    expect([...PRINTED_HEADING_LINES]).toEqual(['XÍII - ALLOCUTIONES']);
    expect(ACTA_CATEGORIES.find((c) => c.id === 'Allocutiones')!.printedHeadingLines).toEqual(['XÍII - ALLOCUTIONES']);
    expect(readFileSync(src.file, 'utf8').split('\n')[455]!.trim()).toBe('XÍII - ALLOCUTIONES');
  });

  it('files the line after the heading under Allocutiones, and moves the 75 entries the journey to Asia ran on with', () => {
    const { parsed } = loadActaIndexes([src]);
    const es = parsed.get('1971')!.entries;
    const first = es.find((e) => e.date === '1970-12-14' && e.page === 115)!;
    expect(first.raw).toContain('Ad Excellentissimum Virum Venantium. Flores');
    expect(categoryForHeading(first.category)!.id).toBe('Allocutiones');
    const now = byCat(parse().entries), before = byCat(parse(new Set()).entries);
    expect(now.get('Allocutiones')! - (before.get('Allocutiones') ?? 0)).toBe(75);
    // Before, 83 journey entries (the 1970-12-04 line fused with the heading was pageless); now nine.
    expect([before.get('Itinera Apostolica'), now.get('Itinera Apostolica')]).toEqual([83, 9]);
  });

  it('reads no other line as a heading: the entries of every other category are unchanged', () => {
    const now = byCat(parse().entries), before = byCat(parse(new Set()).entries);
    for (const [k, n] of before) if (k !== 'Allocutiones' && k !== 'Itinera Apostolica') expect(now.get(k), k).toBe(n);
  });
});

describe('the ditto-chain confirmation (the deferred addresses, ruling 3)', () => {
  // A chain of a year the index does not print (index.ts: `????`, `dateNoteRef` the entry whose line carried the token).
  const NOTE = 'the year column prints a ditto with nothing above it, or a token the OCR has broken: the year is not printed';
  const at = (page: number, date: string, ref: string | undefined, year = 1963) =>
    entry({ volume: year - 1908, year, page, date, dateNote: NOTE, ...(ref ? { dateNoteRef: ref } : {}), category: 'ALLOCUTIONES', raw: `${page}` });
  const row = (printed: string, date: string, chain?: true) => ({ printed, date, indexLine: '', evidence: '', ...(chain ? { chain } : {}) });
  const head = at(89, '????-01-04', '1963:89');
  const mid = at(92, '????-01-06', '1963:89');
  const tail = at(96, '????-01-25', '1963:89');
  const other = at(671, '????-06-24', '1963:671');

  it('confirms the year of every entry of the chain from one row that says so, and no entry of another chain', () => {
    const out = correctedEntries([head, mid, tail, other], { '1963:89': row('????-01-04', '1963-01-04', true) });
    expect(out.map((e) => [e.page, e.date, e.dateConfirmedBy])).toEqual([
      [89, '1963-01-04', undefined], [92, '1963-01-06', '1963:89'], [96, '1963-01-25', '1963:89'], [671, '????-06-24', undefined],
    ]);
  });

  it('confirms the whole chain from a row that sits mid-chain, the entries before it too (Review Focus 3)', () => {
    const out = correctedEntries([head, mid, tail, other], { '1963:92': row('????-01-06', '1963-01-06', true) });
    expect(out.map((e) => [e.page, e.date, e.dateConfirmedBy])).toEqual([
      [89, '1963-01-04', '1963:92'], [92, '1963-01-06', undefined], [96, '1963-01-25', '1963:92'], [671, '????-06-24', undefined],
    ]);
  });

  it('leaves the chain alone for a row that does not say so, and lets an entry\'s own row outrank the chain', () => {
    expect(correctedEntries([head, mid], { '1963:89': row('????-01-04', '1963-01-04') }).map((e) => e.date)).toEqual(['1963-01-04', '????-01-06']);
    const own = correctedEntries([head, mid, tail], { '1963:89': row('????-01-04', '1963-01-04', true), '1963:96': row('????-01-25', '1963-01-26') });
    expect(own.map((e) => [e.date, e.dateConfirmedBy])).toEqual([['1963-01-04', undefined], ['1963-01-06', '1963:89'], ['1963-01-26', undefined]]);
  });

  it('throws on a chain row whose entry is in no unprinted-year chain, and on two rows of one chain that disagree on the year', () => {
    expect(() => correctedEntries([entry({ year: 1963, volume: 55, page: 10, date: '1963-01-04' })], { '1963:10': row('1963-01-04', '1963-01-05', true) })).toThrow(/no ditto chain/);
    expect(() => correctedEntries([head, mid], { '1963:89': row('????-01-04', '1963-01-04', true), '1963:92': row('????-01-06', '1962-01-06', true) })).toThrow(/disagree/);
  });
});
