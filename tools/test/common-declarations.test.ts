// The joint declarations (the owner's ruling of 2026-12-28: "Yes add a common-declaration genre, filed under the Pope
// with a co-signatory field, and create all 29 under it"; docs/superpowers/specs/2026-12-28-common-declarations-design.md).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import addFormats from 'ajv-formats';
import { loadActaIndexes } from '../src/acta/join.js';
import { ACTA_COMMON_DECLARATIONS, ACTA_INDEX_CORRECTIONS, commonDeclarationRow, curationKey } from '../src/acta/curation.js';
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

  it('creates all 29 of the inventory, and the joint notification of 2000 beside them', () => {
    expect(rows).toHaveLength(31);
    expect(declarations).toHaveLength(31);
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
