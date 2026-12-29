import { describe, it, expect } from 'vitest';
import { acceptedPlaceIds, checkDocuments, checkAssessments, checkGenres, expectedOrdinal, type AssessmentLike, type GenreLike } from '../src/validate/invariants.js';
import { COHERENT, COMBINATIONS } from './assessment-combinations.js';
import type { DocumentRecord } from '../src/types.js';

const GENRES: GenreLike[] = [
  { id: 'encyclical', issuerTypes: ['pope'] },
  { id: 'constitution', issuerTypes: ['ecumenical-council'] },
  { id: 'papal-bull', issuerTypes: ['pope'], allowedCharacteristics: ['apostolic-constitution', 'dogmatic-definition'] },
  { id: 'apostolic-letter', issuerTypes: ['pope'], allowedCharacteristics: ['motu-proprio'] },
];

const good: DocumentRecord = {
  id: 'mag:leo-xiii/rerum-novarum-1891', title: 'Rerum Novarum', incipit: 'Rerum Novarum',
  idStatus: 'minted', genre: 'encyclical', issuerId: 'rp:leo-xiii', issuerType: 'pope',
  date: '1891-05-15',
};
const rules = (docs: DocumentRecord[]) => checkDocuments(docs, GENRES).map((v) => v.rule);

describe('checkDocuments', () => {
  it('passes a well-formed record', () => {
    expect(checkDocuments([good], GENRES)).toEqual([]);
  });

  it('8: flags a malformed or duplicated id', () => {
    expect(rules([{ ...good, id: 'md:leo-xiii/rerum-novarum-1891' }])).toContain(8);
    expect(rules([good, { ...good, date: '1891-05-16' }])).toContain(8);
  });

  it('9: flags a namespace that disagrees with issuerId', () => {
    expect(rules([{ ...good, issuerId: 'rp:pius-ix' }])).toContain(9);
  });

  it('10: flags a year that disagrees with the date', () => {
    expect(rules([{ ...good, date: '1892-05-15' }])).toContain(10);
  });

  it('11: flags an unresolved same-issuer/incipit/year collision', () => {
    const a = { ...good, id: 'mag:pius-ix/ubi-primum-1849', incipit: 'Ubi primum',
      title: 'Ubi primum', issuerId: 'rp:pius-ix', date: '1849-02-02' };
    const b = { ...a, date: '1849-06-17' };
    expect(rules([a, b])).toContain(11);

    const a2 = { ...a, id: 'mag:pius-ix/ubi-primum-1849-02-02' };
    const b2 = { ...b, id: 'mag:pius-ix/ubi-primum-1849-06-17' };
    expect(rules([a2, b2])).not.toContain(11);
  });

  it('12: flags an id slug that does not round-trip from the incipit', () => {
    expect(rules([{ ...good, id: 'mag:leo-xiii/adiutricem-1891' }])).toContain(12);
  });

  it('13: flags an issuer absent from the vendored registries', () => {
    expect(rules([{ ...good, id: 'mag:nemo-i/rerum-novarum-1891', issuerId: 'rp:nemo-i' }]))
      .toContain(13);
    expect(rules([{ ...good, promulgatedBy: 'rp:nemo-i' }])).toContain(13);
  });

  it('15: flags an unknown genre, and a null genre with no source label', () => {
    expect(rules([{ ...good, genre: 'sonnet' }])).toContain(15);
    expect(rules([{ ...good, genre: null }])).toContain(15);
    expect(rules([{ ...good, genre: null, sourceGenreLabel: 'Protesta' }])).not.toContain(15);
  });

  it('accepts a well-formed provisional record', () => {
    expect(checkDocuments([{
      ...good, id: 'mag:franciscus-i/angelus-2015-03-22', idStatus: 'provisional',
      issuerId: 'rp:franciscus-i', date: '2015-03-22',
      genre: null, sourceGenreLabel: 'Angelus',
    }], GENRES)).toEqual([]);
  });

  it('13: an unresolvable issuer does not suppress rules 10, 12 and 15', () => {
    const result = rules([{
      ...good, issuerId: 'leo-xiii', date: '1892-05-15', genre: 'sonnet',
    }]);
    expect(result).toContain(13);
    expect(result).toContain(10);
    expect(result).toContain(15);
  });

  it('accepts a conciliar record namespaced under its council', () => {
    expect(checkDocuments([{
      id: 'mag:vatican-i/pastor-aeternus-1870', title: 'Pastor Aeternus',
      incipit: 'Pastor Aeternus', idStatus: 'minted', genre: 'constitution',
      issuerId: 'oec:vatican-i', issuerType: 'ecumenical-council',
      promulgatedBy: 'rp:pius-ix', date: '1870-07-18',
    }], GENRES)).toEqual([]);
  });

  it('16: flags an oec: issuerId whose issuerType is not ecumenical-council', () => {
    expect(rules([{ ...good, issuerId: 'oec:vatican-i', id: 'mag:vatican-i/rerum-novarum-1891' }]))
      .toContain(16);
  });

  it('16: flags an ecumenical-council issuerType whose issuerId is not oec:', () => {
    expect(rules([{ ...good, issuerType: 'ecumenical-council' }])).toContain(16);
  });

  it('17: passes when issuerType is one of the genre\'s issuerTypes', () => {
    expect(rules([good])).not.toContain(17);
  });

  it('17: flags an issuerType not among the genre\'s issuerTypes', () => {
    expect(rules([{ ...good, issuerType: 'bishop' }])).toContain(17);
  });
});

const expansionBase = {
  title: 'Rerum Novarum', incipit: 'Rerum Novarum', idStatus: 'minted' as const,
  genre: 'encyclical', issuerId: 'rp:leo-xiii', issuerType: 'pope' as const,
  date: '1891-05-15',
};

describe('invariant 18: every document has a title', () => {
  it('rejects an empty title', () => {
    const v = checkDocuments(
      [{ ...expansionBase, id: 'mag:leo-xiii/rerum-novarum-1891', title: '' }],
      GENRES,
    );
    expect(v.map((x) => x.rule)).toContain(18);
  });

  it('reports a rule-18 violation, rather than throwing, for a record with neither ' +
    'incipit nor a string title (review finding, 2026-09-08)', () => {
    // Rule 12 used to run before rule 18 and fall back to slugify(d.title) when d.incipit
    // was absent; slugify() throws on a non-string argument, so a malformed record with a
    // missing/non-string title crashed the validator instead of being reported.
    const malformed = {
      ...expansionBase, id: 'mag:leo-xiii/rerum-novarum-1891', incipit: undefined,
      title: undefined,
    } as unknown as DocumentRecord;
    expect(() => checkDocuments([malformed], GENRES)).not.toThrow();
    const v = checkDocuments([malformed], GENRES);
    expect(v.map((x) => x.rule)).toContain(18);
  });
});

describe('invariant 19: a provisional id is derivable from its record', () => {
  const prov = {
    ...expansionBase, incipit: undefined, idStatus: 'provisional' as const,
    genre: 'apostolic-letter', issuerId: 'rp:pius-xii', date: '1958-02-14',
    title: 'Lettera Apostolica che proclama…',
  };

  it('accepts an id whose genre segment is the genre id', () => {
    const v = checkDocuments([{ ...prov, id: 'mag:pius-xii/apostolic-letter-1958-02-14' }], GENRES);
    expect(v.map((x) => x.rule)).not.toContain(19);
  });

  it('rejects an id whose genre segment is something else', () => {
    const v = checkDocuments([{ ...prov, id: 'mag:pius-xii/letter-1958-02-14' }], GENRES);
    expect(v.map((x) => x.rule)).toContain(19);
  });

  it('uses the source label when the genre is null', () => {
    const v = checkDocuments([{
      ...prov, genre: null, sourceGenreLabel: 'Proclama',
      id: 'mag:pius-xii/proclama-1958-02-14',
    }], GENRES);
    expect(v.map((x) => x.rule)).not.toContain(19);
  });
});

describe('invariant 20: provisional ordinals are dense and 1-based', () => {
  const mk = (id: string, title: string) => ({
    ...expansionBase, id, title, incipit: undefined, idStatus: 'provisional' as const,
    genre: 'apostolic-letter', issuerId: 'rp:pius-xii', date: '1958-02-14',
  });

  it('accepts a lone record with no ordinal', () => {
    const v = checkDocuments([mk('mag:pius-xii/apostolic-letter-1958-02-14', 'A')], GENRES);
    expect(v.map((x) => x.rule)).not.toContain(20);
  });

  it('accepts a pair numbered 1 and 2', () => {
    const v = checkDocuments([
      mk('mag:pius-xii/apostolic-letter-1958-02-14-1', 'A'),
      mk('mag:pius-xii/apostolic-letter-1958-02-14-2', 'B'),
    ], GENRES);
    expect(v.map((x) => x.rule)).not.toContain(20);
  });

  it('rejects a gap in the numbering', () => {
    const v = checkDocuments([
      mk('mag:pius-xii/apostolic-letter-1958-02-14-1', 'A'),
      mk('mag:pius-xii/apostolic-letter-1958-02-14-3', 'B'),
    ], GENRES);
    expect(v.map((x) => x.rule)).toContain(20);
  });

  it('rejects an unordinalled record sharing a group with an ordinalled one', () => {
    const v = checkDocuments([
      mk('mag:pius-xii/apostolic-letter-1958-02-14', 'A'),
      mk('mag:pius-xii/apostolic-letter-1958-02-14-2', 'B'),
    ], GENRES);
    expect(v.map((x) => x.rule)).toContain(20);
  });
});

describe('checkAssessments', () => {
  const DOCS = new Set(['mag:ioannes-paulus-ii/evangelium-vitae-1995']);
  const ok = {
    id: 'mag:ioannes-paulus-ii/evangelium-vitae-1995#62',
    document: 'mag:ioannes-paulus-ii/evangelium-vitae-1995',
    section: '62',
    register: 'ordinary-universal', intent: 'definitive', object: 'revealed', assent: 'fides-divina-et-catholica',
  };
  const nonDefinitive = { register: 'authentic-ordinary', intent: 'non-definitive', assent: 'religiosum-obsequium' };

  it('passes a well-formed locus', () => {
    expect(checkAssessments([ok], DOCS)).toEqual([]);
  });

  it('passes a document-wide locus', () => {
    expect(checkAssessments([{
      id: 'mag:ioannes-paulus-ii/evangelium-vitae-1995#*',
      document: 'mag:ioannes-paulus-ii/evangelium-vitae-1995', section: '*', ...nonDefinitive,
    }], DOCS)).toEqual([]);
  });

  it('14: flags a locus whose prefix is not its parent document', () => {
    expect(checkAssessments([{ ...ok, id: 'mag:leo-xiii/rerum-novarum-1891#62' }], DOCS)
      .map((v) => v.rule)).toContain(14);
  });

  it('14: flags a locus whose section disagrees with the id', () => {
    expect(checkAssessments([{ ...ok, section: '57' }], DOCS).map((v) => v.rule)).toContain(14);
  });

  it('14: flags the old hyphen locus', () => {
    expect(checkAssessments([{ ...ok, id: 'EV-62' }], DOCS).map((v) => v.rule)).toContain(14);
  });

  it('14: flags a reference to a document that does not exist', () => {
    expect(checkAssessments([{
      id: 'mag:pius-ix/nemo-1849#1', document: 'mag:pius-ix/nemo-1849', section: '1', ...nonDefinitive,
    }], DOCS).map((v) => v.rule)).toContain(14);
  });

  const locus = { id: ok.id, document: ok.document, section: ok.section };
  /** The rules broken by the fields given; the fields come as JSON would bring them, of any type or missing. */
  const rules = (fields: object) => checkAssessments([{ ...locus, ...fields } as AssessmentLike], DOCS).map((v) => v.rule);
  const definitive = { register: 'ordinary-universal', intent: 'definitive', object: 'revealed', assent: 'fides-divina-et-catholica' };
  const solemn = { ...definitive, register: 'extraordinary', provenance: { status: 'settled', note: 'n' } };

  it('4: flags the assent that belongs to the other object', () => {
    expect(rules({ ...definitive, assent: 'fides-ecclesiastica' })).toEqual([4]);
    expect(rules({ ...definitive, object: 'secondary' })).toEqual([4]);
  });

  it('6: flags an intent the register does not fix', () => {
    expect(rules({ ...definitive, register: 'authentic-ordinary' })).toEqual([6]);
    expect(rules({ ...nonDefinitive, register: 'ordinary-universal' })).toEqual([6]);
  });

  it('6: flags an extraordinary assessment that is a draft, or has no note', () => {
    expect(rules(solemn)).toEqual([]);
    expect(rules({ ...solemn, provenance: { status: 'contested', note: 'n' } })).toEqual([]);
    expect(rules({ ...solemn, provenance: { status: 'draft', note: 'n' } })).toEqual([6]);
    expect(rules({ ...solemn, provenance: { status: 'settled' } })).toEqual([6]);
    expect(rules({ ...solemn, provenance: { status: 'settled', note: '' } })).toEqual([6]);
    expect(rules({ ...solemn, provenance: undefined })).toEqual([6, 6]);
  });

  it('3, 4, 6: flags a field that is missing, unknown or of another type', () => {
    expect(rules({ assent: 'prudential' })).toEqual([6]);
    expect(rules({ register: 'authentic-ordinary', assent: 'prudential' })).toEqual([6]);
    expect(rules({ ...definitive, object: 'typo', assent: "(unknown object 'typo')" })).toEqual([4, 4]);
    expect(rules({ ...definitive, object: ['revealed'] })).toEqual([4]);
    expect(rules({ ...solemn, register: ['extraordinary'] })).toEqual([6]);
    expect(rules({ ...definitive, register: { toString: null } })).toEqual([6]);
    expect(rules({ ...definitive, register: 'toString' })).toEqual([6]);
    const deep: unknown = JSON.parse('{"a":'.repeat(100_000) + '1' + '}'.repeat(100_000));
    expect(rules({ ...definitive, register: deep })).toEqual([6]);
  });

  it('3, 4, 6: of the 72 combinations only the 6 of the definitions pass', () => {
    const passing = COMBINATIONS.filter((c) => rules({ provenance: solemn.provenance, ...c }).length === 0);
    expect(COMBINATIONS).toHaveLength(72);
    expect(passing).toEqual(COHERENT);
  });
});

const keywords = [{ id: 'circumscription-erection' }];

describe('invariant 21: keywords resolve against the vocabulary', () => {
  const d = { ...expansionBase, id: 'mag:leo-xiii/rerum-novarum-1891' };

  it('accepts a known keyword', () => {
    const v = checkDocuments([{ ...d, keywords: ['circumscription-erection'] }], GENRES, keywords);
    expect(v.map((x) => x.rule)).not.toContain(21);
  });

  it('rejects an unknown keyword', () => {
    const v = checkDocuments([{ ...d, keywords: ['diocese-erection'] }], GENRES, keywords);
    expect(v.map((x) => x.rule)).toContain(21);
  });

  it('accepts a document with no keywords at all', () => {
    expect(checkDocuments([d], GENRES, keywords).map((x) => x.rule)).not.toContain(21);
  });
});

describe('invariant 22: characteristics are allowed by the genre', () => {
  const d = { ...expansionBase, id: 'mag:leo-xiii/rerum-novarum-1891' };
  const r = (doc: DocumentRecord) => checkDocuments([doc], GENRES).map((x) => x.rule);

  it('accepts a characteristic the genre row allows', () => {
    expect(r({ ...d, genre: 'papal-bull', characteristics: ['apostolic-constitution'] }))
      .not.toContain(22);
    expect(r({ ...d, genre: 'apostolic-letter', characteristics: ['motu-proprio'] }))
      .not.toContain(22);
  });

  it('accepts every allowed characteristic at once', () => {
    expect(r({
      ...d, genre: 'papal-bull', characteristics: ['apostolic-constitution', 'dogmatic-definition'],
    })).not.toContain(22);
  });

  it('rejects a characteristic another genre allows', () => {
    // A bull is not issued motu proprio and an apostolic letter is not an apostolic constitution.
    expect(r({ ...d, genre: 'papal-bull', characteristics: ['motu-proprio'] })).toContain(22);
    expect(r({ ...d, genre: 'apostolic-letter', characteristics: ['apostolic-constitution'] }))
      .toContain(22);
  });

  it('rejects any characteristic on a genre whose row lists none', () => {
    // A genre row without allowedCharacteristics allows none, as a document with no
    // characteristics field bears none.
    expect(r({ ...d, characteristics: ['motu-proprio'] })).toContain(22);
  });

  it('names the offending characteristic and the genre\'s allow-list in the message', () => {
    const v = checkDocuments([{ ...d, characteristics: ['motu-proprio'] }], GENRES)
      .filter((x) => x.rule === 22);
    expect(v).toHaveLength(1);
    expect(v[0]!.message).toContain("'motu-proprio'");
    expect(v[0]!.message).toContain('none');
  });

  it('accepts a document with no characteristics at all', () => {
    expect(r(d)).not.toContain(22);
    expect(r({ ...d, genre: 'papal-bull' })).not.toContain(22);
  });

  it('does not fire for an unknown genre, which rule 15 already reports', () => {
    const rules = r({ ...d, genre: 'no-such-genre', characteristics: ['motu-proprio'] });
    expect(rules).toContain(15);
    expect(rules).not.toContain(22);
  });

  it('does not fire for a null genre, which has no row to consult', () => {
    const rules = r({
      ...d, id: 'mag:leo-xiii/rerum-novarum-1891', genre: null, sourceGenreLabel: 'Protesta',
      characteristics: ['motu-proprio'],
    });
    expect(rules).not.toContain(22);
  });

  describe('with-angelus, bound to the genres that allow it', () => {
    const withAngelusGenres: GenreLike[] = [
      ...GENRES,
      { id: 'discourse-address', issuerTypes: ['pope'], allowedCharacteristics: ['with-angelus'] },
      { id: 'homily', issuerTypes: ['pope'], allowedCharacteristics: ['with-angelus'] },
    ];
    const rw = (doc: DocumentRecord) => checkDocuments([doc], withAngelusGenres).filter((x) => x.rule === 22);

    it('accepts it on an address and on a homily', () => {
      expect(rw({ ...d, genre: 'discourse-address', characteristics: ['with-angelus'] })).toEqual([]);
      expect(rw({ ...d, genre: 'homily', characteristics: ['with-angelus'] })).toEqual([]);
    });

    it('rejects it on another genre', () => {
      expect(rw({ ...d, genre: 'encyclical', characteristics: ['with-angelus'] })).toHaveLength(1);
    });

    it('rejects it on a null genre, naming the genres read from the rows', () => {
      const v = rw({ ...d, genre: null, sourceGenreLabel: 'Allocutio', characteristics: ['with-angelus'] });
      expect(v).toHaveLength(1);
      expect(v[0]!.message).toContain("'with-angelus'");
      expect(v[0]!.message).toContain('discourse-address, homily');
      expect(v[0]!.message).toContain('the genre is null');
    });

    it('reads the allowing genres from the rows, not a fixed list', () => {
      const only: GenreLike[] = [...GENRES, { id: 'homily', issuerTypes: ['pope'], allowedCharacteristics: ['with-angelus'] }];
      const v = checkDocuments([{ ...d, genre: null, sourceGenreLabel: 'Allocutio', characteristics: ['with-angelus'] }], only)
        .filter((x) => x.rule === 22);
      expect(v.map((x) => x.message)).toEqual(["characteristic 'with-angelus' requires one of the genres that allow it (homily); the genre is null"]);
    });

    it('still leaves the other characteristics unread on a null genre', () => {
      expect(rw({ ...d, genre: null, sourceGenreLabel: 'Protesta', characteristics: ['motu-proprio', 'in-forma-brevis'] })).toEqual([]);
    });

    it('leaves a characteristics field that is not an array to the schema validator, on a null genre or any other (review, PR #87 round 3)', () => {
      const malformed = (genre: string | null) =>
        ({ ...d, genre, sourceGenreLabel: 'Allocutio', characteristics: {} as unknown as string[] }) as DocumentRecord;
      for (const genre of [null, 'homily', 'papal-bull']) {
        expect(() => checkDocuments([malformed(genre)], withAngelusGenres), String(genre)).not.toThrow();
        expect(rw(malformed(genre)), String(genre)).toEqual([]);
      }
    });
  });
});

const series = [
  { id: 'world-day-of-peace', firstYear: 1968 }, { id: 'lent' }, { id: 'world-youth-day' },
  { id: 'urbi-et-orbi-easter' },
  { id: 'world-day-of-prayer-for-the-care-of-creation', firstYear: 2015,
    renumberings: [{ fromYear: 2025, offset: -1 }] },
];
const MESSAGE_GENRES: GenreLike[] = [
  ...GENRES, { id: 'message', issuerTypes: ['pope'] }, { id: 'urbi-et-orbi', issuerTypes: ['pope'] },
];

/** A well-formed series-form record: the 2025 Peace message, signed 8 December 2024. */
const peace: DocumentRecord = {
  id: 'mag:franciscus-i/world-day-of-peace-2025',
  title: 'LVIII Giornata Mondiale della Pace 2025 - “Rimetti a noi i nostri debiti, concedici la tua pace”',
  idStatus: 'minted', genre: 'message', issuerId: 'rp:franciscus-i', issuerType: 'pope',
  date: '2024-12-08', series: { id: 'world-day-of-peace', year: 2025, ordinal: 58 },
};
const seriesRules = (docs: DocumentRecord[]) =>
  checkDocuments(docs, MESSAGE_GENRES, keywords, series).map((v) => v.rule);

describe('invariant 23: series.id resolves against the vocabulary', () => {
  it('accepts a known series, numbered or dated', () => {
    const v = checkDocuments([
      peace,
      { ...peace, id: 'mag:franciscus-i/lent-2015', series: { id: 'lent', year: 2015 } },
    ], MESSAGE_GENRES, keywords, series);
    expect(v).toEqual([]);
  });

  it('rejects an unknown series', () => {
    const v = checkDocuments([
      { ...peace, id: 'mag:franciscus-i/peace-2025', series: { id: 'peace', year: 2025 } },
    ], MESSAGE_GENRES, keywords, series);
    expect(v.map((x) => x.rule)).toContain(23);
    expect(v.find((x) => x.rule === 23)!.message).toMatch(/peace/);
  });

  it('accepts a document with no series at all', () => {
    const d = { ...expansionBase, id: 'mag:leo-xiii/rerum-novarum-1891' };
    expect(checkDocuments([d], GENRES, keywords, series).map((x) => x.rule)).not.toContain(23);
  });

  it('reads nothing off actKind: the schema enum is its only check', () => {
    // No invariant couples actKind to a genre or a ceiling (#15): a governance act on an
    // encyclical, however odd, is not a rule violation.
    const d = { ...expansionBase, id: 'mag:leo-xiii/rerum-novarum-1891' };
    expect(checkDocuments([{ ...d, actKind: 'governance' }], GENRES, keywords, series)).toEqual([]);
  });
});

describe('invariant 25: one page of the Acta opens one act', () => {
  const cited = (id: string, page: number, date = '2023-10-04'): DocumentRecord => ({
    ...good, id, title: id, incipit: id.split('/')[1]!.replace(/-\d{4}$/, '').replace(/-/g, ' '),
    issuerId: 'rp:franciscus-i', date, acta: { series: 'AAS', volume: 115, year: 2023, page },
  });

  it('accepts distinct pages, and the same page in another volume or series', () => {
    expect(rules([cited('mag:franciscus-i/laudate-deum-2023', 1041), cited('mag:franciscus-i/c-est-la-confiance-2023', 1191)])).toEqual([]);
    const other: DocumentRecord = { ...cited('mag:franciscus-i/ius-nativum-2023', 1041), acta: { series: 'AAS', volume: 114, year: 2022, page: 1041 } };
    expect(rules([cited('mag:franciscus-i/laudate-deum-2023', 1041), other])).toEqual([]);
  });

  it('rejects two documents sharing (series, volume, page), naming both', () => {
    const out = checkDocuments([
      cited('mag:franciscus-i/laudate-deum-2023', 1041), cited('mag:franciscus-i/c-est-la-confiance-2023', 1041),
    ], GENRES);
    expect(out.map((v) => v.rule)).toEqual([25, 25]);
    expect(out[0]!.message).toContain('AAS 115 1041');
  });

  it('keeps the two parts of a double volume apart: Part I and Part II each restart at page 1', () => {
    const inPart = (id: string, part: 'I' | 'II'): DocumentRecord => ({
      ...cited(id, 41, '1917-05-27'), issuerId: 'rp:benedictus-xv', acta: { series: 'AAS', volume: 9, year: 1917, page: 41, part },
    });
    expect(rules([inPart('mag:benedictus-xv/providentissima-mater-1917', 'I'), inPart('mag:benedictus-xv/dei-providentis-1917', 'II')])).toEqual([]);
    const out = checkDocuments([inPart('mag:benedictus-xv/providentissima-mater-1917', 'I'), inPart('mag:benedictus-xv/dei-providentis-1917', 'I')], GENRES);
    expect(out.map((v) => v.rule)).toEqual([25, 25]);
    expect(out[0]!.message).toContain('AAS 9-I 41');
  });

  it('reads nothing else off acta: a reference on a document of any genre or issuer passes', () => {
    expect(rules([{ ...good, acta: { series: 'ASS', volume: 23, year: 1890, page: 705 } }])).toEqual([]);
  });

  it('lets exactly the documents a curated shared page names share it (ACTA_SHARED_PAGES), and no other', () => {
    // AAS 70 (1978) p. 150 prints two short apostolic letters; the row quotes the page.
    const on150 = (id: string): DocumentRecord => ({
      ...cited(id, 150, '1978-01-09'), issuerId: 'rp:paulus-vi', acta: { series: 'AAS', volume: 70, year: 1978, page: 150 },
    });
    expect(rules([on150('mag:paulus-vi/sacra-illa-1978'), on150('mag:paulus-vi/quoniam-beatissima-1978')])).toEqual([]);
    expect(rules([on150('mag:paulus-vi/sacra-illa-1978'), on150('mag:paulus-vi/quoniam-beatissima-1978'), on150('mag:paulus-vi/alia-1978')])).toEqual([25, 25, 25]);
    expect(rules([on150('mag:paulus-vi/sacra-illa-1978'), on150('mag:paulus-vi/alia-1978')])).toEqual([25, 25]);
  });
});

describe('the series form of a minted id (messages spec §3)', () => {
  it('passes a minted series-form record with no incipit', () => {
    expect(checkDocuments([peace], MESSAGE_GENRES, keywords, series)).toEqual([]);
  });

  it('10: takes the year from series.year, not from date, when series is set', () => {
    // The occasion year (2025) differs from the signing year (2024) and is the one the id
    // must carry; an id built from the date year is the very error the series form exists to avoid.
    expect(seriesRules([peace])).not.toContain(10);
    expect(seriesRules([{ ...peace, id: 'mag:franciscus-i/world-day-of-peace-2024' }])).toContain(10);
    expect(seriesRules([{ ...peace, series: { ...peace.series!, year: 2024 } }])).toContain(10);
  });

  it('10: still takes the year from date when no series is set', () => {
    expect(rules([{ ...good, date: '1892-05-15' }])).toContain(10);
  });

  it('12: takes the slug from series.id when series is set, whatever the incipit', () => {
    expect(seriesRules([{ ...peace, id: 'mag:franciscus-i/lviii-giornata-mondiale-della-pace-2025' }]))
      .toContain(12);
    // A printed incipit is recorded as a fact and does not drive the id (§3.2.3).
    expect(seriesRules([{ ...peace, incipit: "All'inizio del nuovo anno" }])).not.toContain(12);
  });

  it('24: checks a printed ordinal against the vocabulary row\'s verified first year', () => {
    // 2025 - 1968 + 1 = 58.
    expect(seriesRules([peace])).not.toContain(24);
    const v = checkDocuments([{ ...peace, series: { ...peace.series!, ordinal: 57 } }],
      MESSAGE_GENRES, keywords, series);
    expect(v.map((x) => x.rule)).toContain(24);
    expect(v.find((x) => x.rule === 24)!.message).toMatch(/57 != 2025 - 1968 \+ 1 = 58/);
  });

  it('24: never fires when the ordinal, the year or the first year is absent', () => {
    // No ordinal printed (the consecrated-life 2023 case, or a dated-only series).
    expect(seriesRules([{ ...peace, series: { id: 'world-day-of-peace', year: 2025 } }]))
      .not.toContain(24);
    // No verified first year on the row: youth's shelf opens at II, so nothing to check against.
    expect(seriesRules([{
      ...peace, id: 'mag:franciscus-i/world-youth-day-2024',
      series: { id: 'world-youth-day', year: 2024, ordinal: 39 },
    }])).not.toContain(24);
    expect(seriesRules([{
      ...peace, id: 'mag:franciscus-i/world-youth-day-2024',
      series: { id: 'world-youth-day', year: 2024, ordinal: 3 },
    }])).not.toContain(24);
  });

  it('24: applies every renumbering the row records from its fromYear on', () => {
    // The Holy See reset the Care of Creation numbering in 2025: 2024 = X, 2025 = X again,
    // 2026 = XI. Before the reset year the plain count holds; from it on, the offset applies.
    const creation = (year: number, ordinal: number): DocumentRecord => ({
      ...peace, id: `mag:leo-xiv/world-day-of-prayer-for-the-care-of-creation-${year}`,
      issuerId: 'rp:leo-xiv', date: `${year}-06-30`,
      series: { id: 'world-day-of-prayer-for-the-care-of-creation', year, ordinal },
    });
    expect(seriesRules([creation(2024, 10)])).not.toContain(24);   // before the reset
    expect(seriesRules([creation(2024, 9)])).toContain(24);
    expect(seriesRules([creation(2025, 10)])).not.toContain(24);   // the reset year
    expect(seriesRules([creation(2025, 11)])).toContain(24);
    expect(seriesRules([creation(2026, 11)])).not.toContain(24);   // after it
    expect(seriesRules([creation(2026, 12)])).toContain(24);
    const v = checkDocuments([creation(2026, 12)], MESSAGE_GENRES, keywords, series);
    expect(v.find((x) => x.rule === 24)!.message).toMatch(/2026 - 2015 \+ 1 - 1 \(reset from 2025\) = 11/);
  });

  it('expectedOrdinal: plain count without renumberings, shifted from the reset year with them', () => {
    expect(expectedOrdinal({ id: 'x', firstYear: 1968 }, 2025)).toBe(58);
    const reset = { id: 'x', firstYear: 2015, renumberings: [{ fromYear: 2025, offset: -1 }] };
    expect(expectedOrdinal(reset, 2024)).toBe(10);
    expect(expectedOrdinal(reset, 2025)).toBe(10);
    expect(expectedOrdinal(reset, 2026)).toBe(11);
    // Two resets accumulate; a positive offset shifts the other way.
    const twice = { id: 'x', firstYear: 2000, renumberings: [{ fromYear: 2005, offset: -1 }, { fromYear: 2010, offset: 2 }] };
    expect(expectedOrdinal(twice, 2004)).toBe(5);
    expect(expectedOrdinal(twice, 2005)).toBe(5);
    expect(expectedOrdinal(twice, 2010)).toBe(12);
  });

  it('8: rejects two documents of one issuer sharing a series and an occasion year', () => {
    const twin = { ...peace, date: '2024-12-09', title: 'A second 2025 Peace message' };
    const v = checkDocuments([peace, twin], MESSAGE_GENRES, keywords, series)
      .filter((x) => x.rule === 8);
    expect(v.length).toBeGreaterThanOrEqual(2);
    expect(v.some((x) => /series-form id is not unique/.test(x.message))).toBe(true);
  });

  it('8: accepts the same series and year under two issuers', () => {
    const leo = {
      ...peace, id: 'mag:leo-xiv/world-day-of-peace-2025', issuerId: 'rp:leo-xiv',
    };
    expect(seriesRules([peace, leo])).not.toContain(8);
  });

  it('11: exempts series-form ids from the incipit-collision rule', () => {
    // Two Urbi et Orbi with an identical title in one year (Christmas and Easter) are not an
    // incipit collision: their ids are keyed by series, not by title.
    const easter = {
      ...peace, id: 'mag:franciscus-i/urbi-et-orbi-easter-2024', genre: 'urbi-et-orbi',
      title: '"Urbi et Orbi"', date: '2024-03-31', actKind: 'liturgical' as const,
      series: { id: 'urbi-et-orbi-easter', year: 2024 },
    };
    const lent = { ...easter, id: 'mag:franciscus-i/lent-2024', genre: 'message', actKind: undefined,
      series: { id: 'lent', year: 2024 } };
    expect(seriesRules([easter, lent])).not.toContain(11);
  });
});

describe('checkDocuments: place (invariant 26)', () => {
  const PLACE_GENRES_ROWS: GenreLike[] = [...GENRES, { id: 'homily', issuerTypes: ['pope'] }, { id: 'angelus', issuerTypes: ['pope'] }];
  const homily: DocumentRecord = {
    id: 'mag:ioannes-paulus-ii/homily-1979-01-28', title: 'Homilia', idStatus: 'provisional', genre: 'homily',
    issuerId: 'rp:ioannes-paulus-ii', issuerType: 'pope', date: '1979-01-28',
    place: { id: 'puebla', printed: 'Puebla', source: 'aas-index' },
  };
  const places = new Set(['puebla']);
  const rules26 = (docs: DocumentRecord[], ids?: ReadonlySet<string>) =>
    checkDocuments(docs, PLACE_GENRES_ROWS, [], [], ids).filter((v) => v.rule === 26);

  it('passes a homily whose place.id is in the gazetteer', () => {
    expect(rules26([homily], places)).toEqual([]);
  });

  it('fails a place.id absent from the gazetteer', () => {
    const v = rules26([{ ...homily, place: { ...homily.place!, id: 'atlantis' } }], places);
    expect(v).toHaveLength(1);
    expect(v[0]!.message).toMatch(/atlantis/);
  });

  it('fails a place.id whose gazetteer entry is unresolved: only auto and reviewed entries are accepted', () => {
    const ids = acceptedPlaceIds({
      puebla: { status: 'auto' }, rome: { status: 'reviewed' }, laci: { status: 'unresolved' },
    });
    expect([...ids].sort()).toEqual(['puebla', 'rome']);
    // Each on its own record of a valid id: an id of no valid form fails rule 8 and is never read for rule 26.
    expect(rules26([homily], ids)).toEqual([]);
    expect(rules26([{ ...homily, place: { ...homily.place!, id: 'rome' } }], ids)).toEqual([]);
    const v = rules26([{ ...homily, place: { ...homily.place!, id: 'laci' } }], ids);
    expect(v).toHaveLength(1);
    expect(v[0]!.message).toMatch(/'laci' is not a resolved place/);
  });

  it('leaves a null place to the schema, reading the other records on', () => {
    const nulled = { ...homily, place: null } as unknown as DocumentRecord;
    const astray = { ...homily, id: 'mag:ioannes-paulus-ii/homily-1979-01-29', date: '1979-01-29', place: { ...homily.place!, id: 'atlantis' } };
    const v = rules26([nulled, astray], places);
    expect(v.map((x) => x.id)).toEqual([astray.id]);
  });

  it('passes a place on an Angelus address, given where the Pope prays it (the Angelus genre, 2026-12-27)', () => {
    const angelus = { ...homily, id: 'mag:ioannes-paulus-ii/angelus-1979-01-28', genre: 'angelus' };
    expect(rules26([angelus], places)).toEqual([]);
  });

  it('fails a place on a genre other than homily, discourse-address and angelus', () => {
    const letter = { ...good, place: homily.place };
    expect(rules26([letter], places)).toHaveLength(1);
  });
});

describe('checkGenres: broader (invariant 27)', () => {
  const prayer: GenreLike = { id: 'prayer', issuerTypes: ['pope'] };
  const angelus: GenreLike = { id: 'angelus', issuerTypes: ['pope'], broader: 'prayer' };
  const rules27 = (genres: GenreLike[]) => checkGenres(genres).filter((v) => v.rule === 27);

  it('passes a genre whose broader genre exists and shares its issuerTypes, and a genre with no broader', () => {
    expect(checkGenres([prayer, angelus])).toEqual([]);
    expect(checkGenres(GENRES)).toEqual([]);
  });

  it('fails a broader that names no genre', () => {
    const v = rules27([{ ...angelus, broader: 'devotion' }]);
    expect(v).toHaveLength(1);
    expect(v[0]!.id).toBe('angelus');
    expect(v[0]!.message).toMatch(/broader 'devotion' is not a genre/);
  });

  it('fails a genre broader than itself, and a cycle through two genres', () => {
    expect(rules27([{ ...prayer, broader: 'prayer' }]).map((v) => v.message)).toEqual([expect.stringMatching(/cycle: prayer → prayer/)]);
    const v = rules27([{ ...prayer, broader: 'angelus' }, angelus]);
    expect(v.map((x) => x.id).sort()).toEqual(['angelus', 'prayer']);
    expect(v[0]!.message).toMatch(/cycle/);
  });

  it('fails a narrower genre an issuer type may issue that its broader genre does not allow', () => {
    const v = rules27([{ id: 'episcopal-homily', issuerTypes: ['bishop'], broader: 'homily' }, { id: 'homily', issuerTypes: ['pope'] }]);
    expect(v).toHaveLength(1);
    expect(v[0]!.message).toMatch(/issuerType 'bishop' not among homily's issuerTypes/);
  });
});
