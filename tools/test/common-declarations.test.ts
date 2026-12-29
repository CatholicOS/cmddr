// The joint declarations (the owner's ruling of 2026-12-28: "Yes add a common-declaration genre, filed under the Pope
// with a co-signatory field, and create all 29 under it"; docs/superpowers/specs/2026-12-28-common-declarations-design.md).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { loadActaIndexes } from '../src/acta/join.js';
import { ACTA_COMMON_DECLARATIONS, ACTA_INDEX_CORRECTIONS, ACTA_MATCH_OVERRIDES, commonDeclarationRow, curationKey } from '../src/acta/curation.js';
import { CREATED_CATEGORIES } from '../src/acta/create.js';
import { categoryForHeading } from '../src/acta/categories.js';
import { checkDocuments } from '../src/validate/invariants.js';
import { titleCell } from '../src/render/table.js';
import type { DocumentRecord } from '../src/types.js';

const docs = readdirSync('data/documents').filter((f) => f.endsWith('.json'))
  .flatMap((f) => JSON.parse(readFileSync(`data/documents/${f}`, 'utf8')) as DocumentRecord[]);
const genres = JSON.parse(readFileSync('data/genres.json', 'utf8')) as {
  id: string; issuerTypes: string[]; defaultScope: string; defaultRegister: string; ceiling: string; description: string;
}[];
const declarations = docs.filter((d) => d.genre === 'common-declaration');
const at = (volume: number, page: number) => docs.filter((d) => d.acta?.series === 'AAS' && d.acta.volume === volume && d.acta.page === page);
const entries = [...loadActaIndexes().parsed.values()].flatMap((p) => p.entries);

describe('the genre common-declaration', () => {
  const row = genres.find((g) => g.id === 'common-declaration')!;

  it('is filed under the Pope, at the pastoral vehicles\' register and ceiling', () => {
    expect(row).toBeDefined();
    expect(row.issuerTypes).toEqual(['pope']);
    expect(row.defaultScope).toBe('universal');
    expect(row.defaultRegister).toBe('authentic-ordinary');
    expect(row.ceiling).toBe('authentic-ordinary');
  });

  it('says the Catholic side\'s authority is the Pope\'s, a co-signatory adding no weight', () => {
    expect(row.description).toMatch(/authority is the Pope's alone/);
    expect(row.description).toMatch(/adds no magisterial weight/);
    expect(row.description).toMatch(/coSignatories \(invariant 28\)/);
  });

  it('is created by its rows from the declarations\' headings, which are create-only', () => {
    const cat = categoryForHeading('DECLARATIO COMMUNIS')!;
    expect(cat.id).toBe('Declarationes communes');
    expect(categoryForHeading('DECLARATIONES CONIUNCTAE')!.id).toBe('Declarationes communes');
    expect(cat.classes).toEqual([{ genre: 'common-declaration' }]);
    expect(cat.createOnly).toBe(true);
    expect(CREATED_CATEGORIES['Declarationes communes']).toBeDefined();
  });
});

describe('the co-signatories (invariant 28)', () => {
  const good: DocumentRecord = {
    id: 'mag:paulus-vi/common-declaration-1966-03-24', title: 'Declaratio communis', idStatus: 'provisional', genre: 'common-declaration',
    issuerId: 'rp:paulus-vi', issuerType: 'pope', date: '1966-03-24',
    coSignatories: [{ name: 'MICHAEL, CANTUARENSIS', label: 'Michael Ramsey', office: 'Archbishop of Canterbury', body: 'Anglican Communion', wikidata: 'Q336569' }],
  };
  const rules = (d: DocumentRecord[]) => checkDocuments(d, genres).map((v) => v.rule);

  it('accepts a common declaration that names a co-signatory', () => {
    expect(rules([good])).toEqual([]);
  });

  it('reports a common declaration that names none, absent or empty', () => {
    const { coSignatories: _, ...bare } = good;
    expect(rules([bare])).toEqual([28]);
    expect(rules([{ ...good, coSignatories: [] }])).toEqual([28]);
  });

  it('reports co-signatories on any other genre', () => {
    expect(rules([{ ...good, id: 'mag:paulus-vi/discourse-address-1966-03-24', genre: 'discourse-address' }])).toEqual([28]);
  });

  it('is a well-formed field of the document schema, and only that', () => {
    const ajv = new Ajv2020({ strict: false });
    addFormats(ajv);
    const validate = ajv.compile(JSON.parse(readFileSync('schema/document.schema.json', 'utf8')));
    expect(validate(good)).toBe(true);
    const c = good.coSignatories![0]!;
    expect(validate({ ...good, coSignatories: [] })).toBe(false);
    expect(validate({ ...good, coSignatories: [{ ...c, wikidata: 'Q0' }] })).toBe(false);
    expect(validate({ ...good, coSignatories: [{ ...c, role: 'Primate' }] })).toBe(false);
    const { office: _, ...noOffice } = c;
    expect(validate({ ...good, coSignatories: [noOffice] })).toBe(false);
  });

  it('renders after the title, `(with …)`', () => {
    expect(titleCell(good)).toBe('Declaratio communis (with Michael Ramsey)');
    const lesbos = declarations.find((d) => d.acta?.volume === 108 && d.acta.page === 531)!;
    expect(titleCell(lesbos)).toMatch(/\(with Bartholomew I and Ieronymos II\)$/);
    expect(titleCell({ ...good, genre: 'homily', coSignatories: undefined })).toBe('Declaratio communis');
  });
});

describe('the joint declarations the Acta print', () => {
  const rows = Object.entries(ACTA_COMMON_DECLARATIONS);

  it('creates all 29 of the inventory, and the joint notification of 2000, the Abu Dhabi Document and the Rabat Appeal beside them', () => {
    expect(rows).toHaveLength(33);
    expect(declarations).toHaveLength(33);
    expect(declarations.every((d) => d.idStatus === 'provisional' && d.incipit === undefined && d.issuerType === 'pope')).toBe(true);
    expect(declarations.filter((d) => d.acta?.volume === 93 && d.acta.page === 85)[0]!.sourceGenreLabel).toBe('Notificatio coniuncta');
  });

  it('quotes in each row the one line it creates from, and creates one record at the row\'s page', () => {
    for (const [key, row] of rows) {
      const hits = entries.filter((e) => curationKey(e) === key && commonDeclarationRow(e) !== undefined);
      expect(hits, key).toHaveLength(1);
      const volume = hits[0]!.volume;
      const there = at(volume, row.page ?? hits[0]!.page);
      expect(there.map((d) => d.genre), key).toEqual(['common-declaration']);
      expect(there[0]!.coSignatories, key).toEqual(row.coSignatories);
      expect(there[0]!.title, key).toBe(row.title);
      expect(row.evidence, key).toMatch(/read 2026-12-28/);
      if (row.vatican !== undefined) expect(row.evidence, key).toContain(row.vatican);
    }
  });

  it('names every co-signatory by the four fields, the Wikidata item resolved for each', () => {
    for (const d of declarations) {
      for (const c of d.coSignatories!) {
        expect([c.name, c.label, c.office, c.body].every((s) => s.trim() !== ''), d.id).toBe(true);
        expect(c.wikidata, d.id).toMatch(/^Q[1-9][0-9]*$/);
      }
    }
  });

  it('releases the Canterbury declaration of 1982 from the journeys\' hold', () => {
    const [d] = at(74, 924);
    expect([d!.id, d!.date, d!.coSignatories!.map((c) => c.label)])
      .toEqual(['mag:ioannes-paulus-ii/common-declaration-1982-05-29', '1982-05-29', ['Robert Runcie']]);
  });

  it('includes the Lund statement and the Istiqlal declaration', () => {
    const [lund] = at(108, 1260);
    expect([lund!.genre, lund!.date, lund!.coSignatories![0]!.body]).toEqual(['common-declaration', '2016-10-31', 'Lutheran World Federation']);
    const [istiqlal] = at(116, 1139);
    expect([istiqlal!.genre, istiqlal!.date, istiqlal!.coSignatories![0]!.label]).toEqual(['common-declaration', '2024-09-05', 'Nasaruddin Umar']);
  });

  it('opens the Lesbos declaration at its English text, p. 531, not at the Greek', () => {
    expect(at(108, 534)).toEqual([]);
    expect(at(108, 531).map((d) => d.id)).toEqual(['mag:franciscus-i/common-declaration-2016-04-16']);
  });

  it('dates the Cairo declaration by its own dating line, and creates it once', () => {
    expect(ACTA_INDEX_CORRECTIONS['2017:508']!.date).toBe('2017-04-28');
    const twins = entries.filter((e) => curationKey(e) === '2017:508');
    expect(twins).toHaveLength(2);
    expect(twins.filter((e) => commonDeclarationRow(e) !== undefined).map((e) => e.category)).toEqual(['DECLARATIO COMMUNIS']);
    expect(at(109, 508).map((d) => [d.id, d.date])).toEqual([['mag:franciscus-i/common-declaration-2017-04-28', '2017-04-28']]);
  });

  it('leaves no line of the declarations\' headings without a row', () => {
    const rowless = entries.filter((e) => categoryForHeading(e.category)?.id === 'Declarationes communes' && commonDeclarationRow(e) === undefined);
    expect(rowless.map((e) => curationKey(e))).toEqual([]);
  });
});

describe('the joint texts the index heads otherwise (the owner\'s ruling of 2026-12-28)', () => {
  it('creates the Abu Dhabi Document and the Rabat Appeal as common declarations, with their co-signatories', () => {
    const abuDhabi = at(111, 349);
    expect(abuDhabi.map((d) => [d.id, d.genre, d.date])).toEqual([['mag:franciscus-i/common-declaration-2019-02-04', 'common-declaration', '2019-02-04']]);
    expect(abuDhabi[0]!.coSignatories!.map((c) => [c.label, c.wikidata])).toEqual([['Ahmad al-Tayyeb', 'Q338708']]);
    const rabat = at(111, 587);
    expect(rabat.map((d) => [d.id, d.genre, d.date])).toEqual([['mag:franciscus-i/common-declaration-2019-03-30', 'common-declaration', '2019-03-30']]);
    expect(rabat[0]!.coSignatories!.map((c) => [c.label, c.office, c.wikidata])).toEqual([['Mohammed VI', 'King of Morocco', 'Q57553']]);
  });
});

describe('the declarations and the match overrides (PR #90\'s review)', () => {
  it('gives no declaration\'s line a match override: the matcher sends a declaration to the creator before it reads one', () => {
    // A declaration's key is the index year and page (curationKey); an override's the series, volume and page (overrideKey).
    const asOverrideKey = (key: string) => { const [year, page] = key.split(':'); return `AAS:${Number(year) - 1908}:${page}`; };
    const keys = Object.keys(ACTA_COMMON_DECLARATIONS).map(asOverrideKey);
    expect(keys).toHaveLength(33);
    expect(keys.filter((k) => ACTA_MATCH_OVERRIDES[k] !== undefined)).toEqual([]);
  });
});

describe('the place of a common declaration (the owner\'s ruling of 2026-12-28: "Yes")', () => {
  const placed = declarations.filter((d) => d.place !== undefined);

  it('is read from the act\'s own dating line, never from the index, on 28 of the 33', () => {
    expect(placed).toHaveLength(29);
    const fromText = placed.filter((d) => d.place!.source === 'acta-text');
    expect(fromText).toHaveLength(28);
    for (const d of placed.filter((x) => !fromText.includes(x))) expect(d.place!.source, d.id).toBe('vatican.va');
    expect(at(109, 508)[0]!.place).toEqual({ id: 'cairo', printed: 'Cairo', source: 'acta-text' });
    expect(at(93, 511)[0]!.place).toEqual({ id: 'athens', printed: 'Athens', source: 'acta-text', venue: 'at the Areopagus' });
  });

  it('quotes in each row\'s evidence the place it prints', () => {
    for (const [key, row] of Object.entries(ACTA_COMMON_DECLARATIONS)) if (row.place !== undefined) expect(row.evidence, key).toContain(row.place.printed);
  });

  it('places none where the text names no place, or two (Rome - Venice, 2002; the 1965 declaration read in Rome and at the Phanar)', () => {
    expect(declarations.filter((d) => d.place === undefined).map((d) => d.date).sort()).toEqual(['1965-12-07', '1967-10-28', '1995-06-29', '2002-06-10']);
  });

  // Homilies cross-match spec §8.2: the Acta print no place, or two; vatican.va's page is read, and its one place of
  // signing is added (the owner's ruling: place is additional intelligence, never guessed).
  it('places from vatican.va the declarations whose page names one place', () => {
    const fromShelf = declarations.filter((d) => d.place?.source === 'vatican.va');
    expect(fromShelf.map((d) => [d.date, d.place])).toEqual([['2000-11-09', { id: 'rome', printed: 'Rome', source: 'vatican.va' }]]);
    const rows = Object.entries(ACTA_COMMON_DECLARATIONS).filter(([, row]) => row.shelfPlace !== undefined);
    expect(rows.map(([key]) => key)).toEqual(['2001:85']);
    for (const [key, row] of rows) {
      expect(row.place, key).toBeUndefined();
      expect(row.vatican, key).toBeDefined();
      expect(row.shelfPlace!.evidence, key).toContain(row.shelfPlace!.printed);
      expect(row.shelfPlace!.evidence, key).toContain(row.vatican!);
    }
    expect(ACTA_COMMON_DECLARATIONS['2001:85']!.shelfPlace!.evidence).toContain("'Rome 9 November 2000'");
  });

  it('leaves unplaced a declaration whose page names none or two, its row saying why', () => {
    const unplaced = Object.entries(ACTA_COMMON_DECLARATIONS).filter(([, row]) => row.place === undefined && row.shelfPlace === undefined);
    expect(unplaced.map(([key]) => key)).toEqual(['1966:20', '1967:1054', '1996:240', '2002:656']);
    for (const [key, row] of unplaced) expect(row.placeNone, key).toBeDefined();
    for (const [key, row] of Object.entries(ACTA_COMMON_DECLARATIONS)) if (row.place !== undefined || row.shelfPlace !== undefined) expect(row.placeNone, key).toBeUndefined();
    const why = (key: string) => ACTA_COMMON_DECLARATIONS[key]!.placeNone!;
    expect(why('1966:20')).toContain('read simultaneously (Dec. 7) at a public meeting of the ecumenical council in Rome and at a special ceremony in Istanbul');
    expect(why('1967:1054')).toContain('Salut au Patriarche œcuménique Athénagoras I en visite à Rome (28 octobre 1967)');
    expect(why('1996:240')).toContain('Solennità dei Santi Apostoli Pietro e Paolo - Giovedì, 29 giugno 1995');
    expect(why('2002:656')).toContain('Rome - Venice, 10 June 2002');
  });

  it('places the 1966 declaration at St Paul\'s Outside the Walls, where it was signed, though its index line names Canterbury\'s Archbishop', () => {
    expect(at(58, 286)[0]!.place).toEqual({ id: 'st-pauls-outside-the-walls', printed: 'Rome, from Saint Paul Without the Walls', source: 'acta-text' });
  });

  it('is refused by invariant 26 on another genre, and an index place on a common declaration', () => {
    const decl = at(109, 508)[0]!;
    const homily = docs.find((d) => d.genre === 'homily' && d.place !== undefined)!;
    const rule26 = (d: DocumentRecord) => checkDocuments([d], genres as never).filter((f) => f.rule === 26).map((f) => f.message);
    expect(rule26({ ...homily, place: { ...homily.place!, source: 'acta-text' } })[0]).toMatch(/only common-declaration takes one/);
    expect(rule26({ ...decl, place: { ...decl.place!, source: 'aas-index' } })[0]).toMatch(/from the index/);
  });
});
