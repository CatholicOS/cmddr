// The journeys' sub-heading read as the address word (the owner's ruling 2 of 2026-12-28), the Ukrainian
// synod's dossier of papal acts, and the genre `note` (docs/superpowers/specs/2026-12-28-journeys-subheadings-design.md).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { ALLOCUTIONES_SUB_HEADING, itineraClass } from '../src/acta/address.js';
import { ACTA_SOURCES, loadActaIndexes } from '../src/acta/join.js';
import { ACTA_CREATE_AS, ACTA_DOSSIER_ACTS, ACTA_HOLDS, ACTA_INDEX_CORRECTIONS, ACTA_PAGE_CORRECTIONS } from '../src/acta/curation.js';
import { dossierRow } from '../src/acta/create.js';
import { categoryForHeading } from '../src/acta/categories.js';
import type { DocumentRecord } from '../src/types.js';

const docs = readdirSync('data/documents').filter((f) => f.endsWith('.json'))
  .flatMap((f) => JSON.parse(readFileSync(`data/documents/${f}`, 'utf8')) as DocumentRecord[]);
const byId = new Map(docs.map((d) => [d.id, d]));
const at = (volume: number, page: number) => docs.filter((d) => d.acta?.series === 'AAS' && d.acta.volume === volume && d.acta.page === page);

describe('the journeys\' sub-heading as the address word (the owner\'s ruling 2 of 2026-12-28)', () => {
  const line = (description: string, extra: { category?: string; subHeading?: string } = {}) =>
    ({ category: extra.category ?? 'ITINERA APOSTOLICA', incipit: null, description, ...(extra.subHeading ? { subHeading: extra.subHeading } : {}) });
  const SUB = 'EX HABITIS DUM SUMMUS PONTIFEX IN AFRICAM PERAGRAT DELECTAE ALLOCUTIONES';

  it('names the sub-heading in its printed forms, the OCR\'s DETECTAE among them', () => {
    expect(ALLOCUTIONES_SUB_HEADING.test(SUB)).toBe(true);
    expect(ALLOCUTIONES_SUB_HEADING.test('EX HABITIS DUM SUMMUS PONTIFEX UBUQUABIAM, CHILIAM ET ABGENTINAM PEBAGBAT DETECTAE ALLOCUTIONES')).toBe(true);
    expect(ALLOCUTIONES_SUB_HEADING.test('ITINERA APOSTOLICA')).toBe(false);
  });

  it('reads a line under it that names no act as an address, as a category or a consumed sub-heading', () => {
    expect(itineraClass(line('Cumasiae ad sacrorum alumnos habita'))).toEqual({ unread: 'no-act' });
    expect(itineraClass(line('Cumasiae ad sacrorum alumnos habita', { subHeading: SUB }))).toEqual({ genre: 'discourse-address' });
    expect(itineraClass(line('Vindobonae, ad aegrotos in domo a Misericordia degentes habita', { category: 'EX HABITIS DUM SUMMUS PONTIFEX AUSTRIAM PERAGRAT DELECTAE ALLOCUTIONES' })))
      .toEqual({ genre: 'discourse-address' });
  });

  it('keeps a homily a homily, and holds a summary or a prayer, the sub-heading notwithstanding', () => {
    expect(itineraClass(line('Missa in urbe celebrata', { subHeading: SUB }))).toEqual({ genre: 'homily' });
    expect(itineraClass(line('Delectae allocutiones', { subHeading: SUB }))).toEqual({ unread: 'summary' });
    // The other-kind guard reads *precatio* in lower case too (AAS 72 (1980) 506).
    expect(itineraClass(line('Accrae in Gana, habita precatio ad Beatam Virginem Mariam', { subHeading: SUB }))).toEqual({ unread: 'other-kind' });
  });

  it('carries the sub-heading consumed under the journeys\' heading to the first journey\'s lines (AAS 72 (1980), Africa)', () => {
    const r = loadActaIndexes(ACTA_SOURCES.filter((s) => s.key === '1980')).parsed.get('1980')!;
    const africa = r.entries.filter((e) => e.subHeading !== undefined);
    expect(africa.length).toBe(26);
    expect(new Set(africa.map((e) => e.subHeading))).toEqual(new Set([SUB]));
    expect(new Set(africa.map((e) => e.category))).toEqual(new Set(['ITINERA APOSTOLICA']));
  });

  it('creates the Kumasi seminarians\' address the sub-heading alone names (AAS 72 (1980) 518)', () => {
    expect(at(72, 518).map((d) => [d.id, d.genre, d.place?.id])).toEqual([['mag:ioannes-paulus-ii/discourse-address-1980-05-09-2', 'discourse-address', 'kumasi']]);
  });

  it('keeps the Hofburg address at 163 and creates the address to the sick at 160, the index\'s page corrected (AAS 76 (1984))', () => {
    const row = Object.entries(ACTA_PAGE_CORRECTIONS).find(([k]) => k.startsWith('1984|1983-09-11|'))!;
    expect([row[1].printed, row[1].page]).toEqual([163, 160]);
    expect(at(76, 163).map((d) => [d.id, d.title])).toEqual([['mag:ioannes-paulus-ii/discourse-address-1983-09-11-2', 'Vindobonae, in Palatio « Hofburg » ad civiles Auctoritates habita']]);
    expect(at(76, 160).map((d) => [d.id, d.title])).toEqual([['mag:ioannes-paulus-ii/discourse-address-1983-09-11-1', 'Vindobonae, ad aegrotos in domo a Misericordia degentes habita']]);
  });
});

describe('the Ukrainian synod\'s dossier of papal acts (AAS 72 (1980) 674-686)', () => {
  it('releases the hold and creates the five acts at their own pages, the letter and the bull minted', () => {
    expect(ACTA_HOLDS['1980:674']).toBeUndefined();
    const row = ACTA_DOSSIER_ACTS['1980:674']!;
    expect(row.acts.map((a) => [a.page, a.genre])).toEqual([[674, 'letter'], [675, 'homily'], [680, 'discourse-address'], [684, 'discourse-address'], [685, 'papal-bull']]);
    const r = loadActaIndexes(ACTA_SOURCES.filter((s) => s.key === '1980')).parsed.get('1980')!;
    const entry = r.entries.find((e) => e.page === 674 && categoryForHeading(e.category)?.id === 'Synodus Episcoporum')!;
    expect(dossierRow(entry)).toBe(row);
    const ids = row.acts.map((a) => at(72, a.page).map((d) => [d.id, d.genre, d.date, d.issuerId]));
    expect(ids).toEqual([
      [['mag:ioannes-paulus-ii/probe-nostis-1980', 'letter', '1980-03-01', 'rp:ioannes-paulus-ii']],
      [['mag:ioannes-paulus-ii/homily-1980-03-24', 'homily', '1980-03-24', 'rp:ioannes-paulus-ii']],
      [['mag:ioannes-paulus-ii/discourse-address-1980-03-24', 'discourse-address', '1980-03-24', 'rp:ioannes-paulus-ii']],
      [['mag:ioannes-paulus-ii/discourse-address-1980-03-27-2', 'discourse-address', '1980-03-27', 'rp:ioannes-paulus-ii']],
      [['mag:ioannes-paulus-ii/cum-synodus-1980', 'papal-bull', '1980-03-27', 'rp:ioannes-paulus-ii']],
    ]);
    // The synod's own act (the bishops' list of three candidates) is not printed: no synod issuer for it.
    expect(docs.filter((d) => d.issuerId.startsWith('syn:') && d.acta?.volume === 72 && d.acta.page >= 674 && d.acta.page <= 686)).toEqual([]);
  });
});

describe('the genre `note` (the owner\'s ruling of 2026-12-28)', () => {
  const genres = JSON.parse(readFileSync('data/genres.json', 'utf8')) as { id: string; label: string; issuerTypes: string[]; defaultRegister: string; ceiling: string; defaultScope: string }[];

  it('is a papal genre at the authentic ordinary register and ceiling', () => {
    const g = genres.find((x) => x.id === 'note')!;
    expect([g.label, g.issuerTypes, g.defaultScope, g.defaultRegister, g.ceiling]).toEqual(['Note', ['pope'], 'universal', 'authentic-ordinary', 'authentic-ordinary']);
  });

  it('files Francis\'s Nota on the synod\'s final document from the index\'s XVII – NOTA, its synod-section twin held', () => {
    const d = byId.get('mag:franciscus-i/note-2024-11-24')!;
    expect([d.genre, d.issuerId, d.date, d.acta?.page, d.sourceGenreLabel]).toEqual(['note', 'rp:franciscus-i', '2024-11-24', 1683, 'Nota']);
    expect(ACTA_HOLDS['2024:1683']!.reason).toContain('created as a note');
    expect(at(116, 1683)).toHaveLength(1);
  });
});

describe('the journeys\' lines cross-checked with the vatican.va shelving (the owner\'s rulings 1 and 2 of 2026-12-28)', () => {
  const homilyRows = Object.entries(ACTA_CREATE_AS).filter(([, r]) => r.genre === 'homily' && r.evidence.includes('check each text, and cross reference with the vatican.va shelving'));

  it('files Yamoussoukro as a homily, citing the vatican.va homily the owner named', () => {
    expect(ACTA_CREATE_AS['1980:533']!.evidence).toContain('https://www.vatican.va/content/john-paul-ii/fr/homilies/1980/documents/hf_jp-ii_hom_19800511_students-africa.html');
    expect(at(72, 533).map((d) => [d.id, d.genre])).toEqual([['mag:ioannes-paulus-ii/homily-1980-05-11', 'homily']]);
  });

  it('quotes the page and a vatican.va homilies URL in every row the cross-check added', () => {
    expect(homilyRows).toHaveLength(96);
    for (const [key, r] of homilyRows) {
      expect(r.evidence, key).toMatch(/^AAS \d+ \(\d{4}\) p\. \d+ /);
      expect(r.evidence, key).toMatch(/https:\/\/www\.vatican\.va\/content\/john-paul-ii\/[a-z]{2}\/homilies\/\d{4}\/documents\/hf_jp-ii_hom_\d{8}_[^ ]+\.html/);
    }
  });

  it('makes Fortaleza and Belo Horizonte homilies, and keeps Nancy, which vatican.va files among the speeches, an address', () => {
    expect(at(72, 937).map((d) => d.genre)).toEqual(['homily']);
    expect(at(72, 836).map((d) => d.genre)).toEqual(['homily']);
    expect(at(81, 689).map((d) => [d.id, d.genre])).toEqual([['mag:ioannes-paulus-ii/discourse-address-1988-10-10', 'discourse-address']]);
  });
});

describe('the dates and the page the journeys\' own pages correct (spec §11.6)', () => {
  const CORRECTED: [string, number, number, string][] = [
    ['1988:193', 80, 193, 'mag:ioannes-paulus-ii/homily-1987-04-08'],
    ['1988:178', 80, 178, 'mag:ioannes-paulus-ii/homily-1987-04-05'],
    ['1989:222', 81, 222, 'mag:ioannes-paulus-ii/homily-1988-06-24'],
    ['1983:928', 75, 928, 'mag:ioannes-paulus-ii/homily-1983-06-19'],
    ['1983:935', 75, 935, 'mag:ioannes-paulus-ii/discourse-address-1983-06-19-1'],
    ['1983:948', 75, 948, 'mag:ioannes-paulus-ii/prayer-1983-06-19'],
  ];

  it('dates each act by its page\'s note, quoted, with vatican.va agreeing', () => {
    for (const [key, volume, page, id] of CORRECTED) {
      const row = ACTA_INDEX_CORRECTIONS[key]!;
      expect(row.evidence, key).toContain(`'* Die ${Number(row.date.slice(8))} m. `);
      expect(row.evidence, key).toMatch(/vatican\.va agrees with the page: .*https:\/\/www\.vatican\.va\//);
      expect(at(volume, page).map((d) => [d.id, d.date]), key).toEqual([[id, row.date]]);
    }
  });

  it('leaves the dates only vatican.va contradicts as the index prints them, the page agreeing', () => {
    expect(at(72, 937).map((d) => d.date)).toEqual(['1980-07-08']);
    expect(at(75, 729).map((d) => d.date)).toEqual(['1983-03-05']);
    expect(at(78, 28).map((d) => d.date)).toEqual(['1985-08-09']);
    for (const key of ['1980:937', '1983:729', '1986:28', '1980:847']) expect(ACTA_INDEX_CORRECTIONS[key], key).toBeUndefined();
  });

  it('opens the Lyon amphitheatre at 295, where the volume prints it, not at the index\'s 294', () => {
    const row = Object.entries(ACTA_PAGE_CORRECTIONS).find(([k]) => k.startsWith('1987|1986-10-04|') && k.endsWith('|Lugduni, in romano amphitheatro'))![1];
    expect([row.printed, row.page]).toEqual([294, 295]);
    expect(at(79, 294)).toHaveLength(0);
    expect(at(79, 295).map((d) => [d.id, d.date])).toEqual([['mag:ioannes-paulus-ii/discourse-address-1986-10-04', '1986-10-04']]);
  });
});
