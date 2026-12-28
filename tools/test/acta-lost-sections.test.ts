// The sections the AAS index parser lost (docs/superpowers/specs/2026-12-28-acta-index-lost-sections-design.md):
// the synod's parts, read under the volume's pope (the owner's ruling 1 of 2026-12-28); the 1928 heading
// `ACTA BENEDICTI XV. P. M.`; and the synod issuer (the owner's ruling of 2026-12-28 on synod issuers).
import { describe, it, expect } from 'vitest';
import { readFileSync, readdirSync } from 'node:fs';
import { parseActaIndex, PART_HEADING_RE, SYNOD_HEADING_RE } from '../src/acta/index.js';
import { categoryForHeading, normaliseHeading } from '../src/acta/categories.js';
import { CREATED_CATEGORIES, dossierRow } from '../src/acta/create.js';
import { ACTA_SOURCES, loadActaIndexes } from '../src/acta/join.js';
import { SYNOD, SYNOD_POPE_AUTHOR, synodActRow, synodClass } from '../src/acta/address.js';
import { ACTA_HOLDS, ACTA_SYNOD_ACTS, curationKey } from '../src/acta/curation.js';
import { checkDocuments, checkSynods } from '../src/validate/invariants.js';
import { synodIdsOf } from '../src/mappings/pontiffs.js';
import { renderIssuerMd, synodLine, type SynodRow } from '../src/render/issuerMd.js';
import type { ActaEntry } from '../src/acta/index.js';
import type { DocumentRecord } from '../src/types.js';

const index = (body: string, head = '(An. 1980 et Vol. LXXII)') => `ACTA  APOSTOLICAE  SEDIS
INDEX GENERALIS ACTORUM
${head}
I – ACTA SUMMI PONTIFICIS
Consistoria: 839.
\fII
INDEX DOCUMENTORUM
CHRONOLOGICO ORDINE DIGESTUS
I – ACTA IOANNIS PAULI PP. II
${body}`;

describe('the synod parts, read under the pope (the owner\'s ruling 1 of 2026-12-28)', () => {
  it('reads ACTA SYNODALIA numbered next as a category of the pope part, and the pope\'s categories after it (AAS 72 (1980): XIV - ACTA SYNODALIA before XV - ITINERA APOSTOLICA)', () => {
    const r = parseActaIndex(index(`XII – EPISTULAE
1980 Ian. 6 Ad Episcopos Ecclesiae Catholicae . . 113
XIII – DOCUMENTA SYNODI EPISCOPORUM
1980 Ian. 31 Synodi particularis Episcoporum Nederlandiae enuntiata ultima . . 215
XIV – ACTA SYNODALIA
1980 Mart. 24 Acta Synodi extraordinariae hierarchiae ecclesiae catholicae Ucrainorum . . 674
XV – ITINERA APOSTOLICA
1980 Maii 2 Ad Exc.mum Virum Mobutu Sese Seko, Rei publicae Zairensis Praesidem, habita . . 421`), { year: 1980 });
    expect(r.skippedParts).toEqual([]);
    expect(r.synodParts).toEqual([]);
    expect(r.entries.map((e) => [e.category, e.page, e.pope])).toEqual([
      ['EPISTULAE', 113, 'Ioannes Paulus II'],
      ['DOCUMENTA SYNODI EPISCOPORUM', 215, 'Ioannes Paulus II'],
      ['ACTA SYNODALIA', 674, 'Ioannes Paulus II'],
      ['ITINERA APOSTOLICA', 421, 'Ioannes Paulus II'],
    ]);
  });

  it('still skips a part that is no synod\'s, numbered next or not, and the lines under it', () => {
    const r = parseActaIndex(index(`I – LITTERAE ENCYCLICAE
1980 Nov. 30 Dives in misericordia . . 1177
II – ACTA CONCLAVIS
III – HOMILIAE
1980 Dec. 8 In basilica Vaticana habita . . 1200`), { year: 1980 });
    expect(r.skippedParts).toEqual(['II – ACTA CONCLAVIS']);
    expect(r.synodParts).toEqual([]);
    expect(r.entries.map((e) => e.category)).toEqual(['LITTERAE ENCYCLICAE']);
  });

  it('names only synod headings: not the dicasteries\', the council\'s or the conclave\'s', () => {
    for (const h of ['SYNODUS EPISCOPORUM', 'ACTA SYNODI EPISCOPORUM', 'DOCUMENTA SYNODI EPISCOPORUM', 'ACTA SYNODALIA']) expect(SYNOD_HEADING_RE.test(h), h).toBe(true);
    for (const h of ['ACTA CONCLAVIS', 'ACTA SS. OECUMENICI CONCILII', 'ACTA CONGREGATIONUM', 'SECRETARIA GENERALIS SYNODI EPISCOPORUM', 'ADHORTATIO APOSTOLICA POSTSYNODALIS']) expect(SYNOD_HEADING_RE.test(h), h).toBe(false);
  });

  it('reads the journeys of AAS 72 (1980) after its ACTA SYNODALIA heading: 56 lines under the journeys\' headings, one under the synod\'s', () => {
    const r = loadActaIndexes(ACTA_SOURCES.filter((s) => s.key === '1980')).parsed.get('1980')!;
    expect(r.skippedParts).toEqual(['II - ACTA SS. CONGREGATIONUM', 'III - ACTA TRIBUNALIUM', 'IV - ACTA COMMISSIONUM']);
    const journeys = r.entries.filter((e) => categoryForHeading(e.category)?.id === 'Itinera Apostolica' && e.page >= 421 && e.page <= 960);
    expect(journeys).toHaveLength(56);
    expect(r.entries.filter((e) => e.category === 'ACTA SYNODALIA').map((e) => e.page)).toEqual([674]);
  });

  // The tripwire: a part the parser skips is read by no rule, so a heading of a created category printed
  // inside it would be an act lost silently -- the defect of AAS 72 (1980), whose journeys stood after a
  // skipped synod part.
  it('leaves no heading of a created category inside a skipped part, in any fixture of the AAS', () => {
    const { parsed } = loadActaIndexes(ACTA_SOURCES.filter((s) => s.kind !== 'ass'));
    const lost: string[] = [];
    for (const s of ACTA_SOURCES.filter((x) => x.kind !== 'ass')) {
      const r = parsed.get(s.key);
      if (r === undefined || r.skippedParts.length === 0) continue;
      const lines = readFileSync(s.file, 'utf8').split('\n');
      let inSkipped = false;
      for (const raw of lines) {
        const line = raw.replace(/\s+/g, ' ').trim();
        const part = PART_HEADING_RE.exec(raw);
        if (part) { inSkipped = r.skippedParts.includes(line); continue; }
        if (!inSkipped) continue;
        const m = /^(?:[IVXL]{1,5}\.?\s*[–—-]\s*)(.+)$/u.exec(line);
        if (m === null) continue;
        const cat = categoryForHeading(normaliseHeading(m[1]!));
        if (cat !== null && CREATED_CATEGORIES[cat.id] !== undefined) lost.push(`${s.key}: ${line}`);
      }
    }
    expect(lost).toEqual([]);
  });
});

describe('the 1928 pope heading (AAS 20 (1928) 297)', () => {
  it('maps `I. - ACTA BENEDICTI XV. P. M.` to Benedict XV, whose constitution *Suprema, quam gerimus* the volume prints', () => {
    const r = loadActaIndexes(ACTA_SOURCES.filter((s) => s.key === '1928')).parsed.get('1928')!;
    expect(r.unmappedPopes).toEqual([]);
    expect(r.popeHeadings).toContain('I. - ACTA BENEDICTI XV. P. M.');
    const e = r.entries.find((x) => x.page === 297 && x.date === '1921-07-21');
    expect(e?.pope).toBe('Benedictus XV');
    expect(e?.incipit).toBe('Suprema, quam gerimus');
  });
});

const entry = (category: string, text: string): Pick<ActaEntry, 'category' | 'incipit' | 'description'> => ({ category, incipit: null, description: text });

describe('the synod\'s class rule (address.ts, synodClass)', () => {
  it('reads a line naming the Pope as the act\'s author as a journeys line is read', () => {
    expect(synodClass(entry('SYNODUS EPISCOPORUM', 'Summi Pontificis allocutio, in Synodi aula'))).toEqual({ genre: 'discourse-address' });
    expect(synodClass({ category: 'ACTA SYNODI EPISCOPORUM', incipit: 'Hom', description: 'S.P. in Sancta Missa in conclusione XVI Coetus Generalis Ordinarii Synodi Episcoporum' })).toEqual({ genre: 'homily' });
    // An allocution at a Mass names both kinds: held, and the volume's own word decides by a curated row (1977:625).
    expect(synodClass(entry('SYNODUS EPISCOPORUM', 'Ineunte V Synodo Episcoporum, Summi Pontificis allocutio, in sacra aede Xystina Missam celebrantis'))).toEqual({ unread: 'both-kinds' });
  });

  it('reads every other line as the synod\'s, the Pope named in the nominative or not at all', () => {
    expect(synodClass(entry('DOCUMENTA SYNODI EPISCOPORUM', 'Synodi particularis Episcoporum Nederlandiae enuntiata ultima, quae Summus Pontifex rata habuit'))).toEqual({ synodIssued: true });
    expect(synodClass(entry('SYNODUS EPISCOPORUM', 'Nuntius datus ab XI Coetu Generali Ordinario Synodi Episcoporum'))).toEqual({ synodIssued: true });
    expect(SYNOD_POPE_AUTHOR.test('Documentum finale II Sessionis')).toBe(false);
  });

  it('keeps every ACTA_SYNOD_ACTS row live, and holds every synod line no row creates', () => {
    const { parsed } = loadActaIndexes(ACTA_SOURCES.filter((s) => s.kind !== 'ass'));
    const synodEntries = [...parsed.values()].flatMap((p) => p.entries).filter((e) => categoryForHeading(e.category)?.id === SYNOD);
    const byKey = new Map(synodEntries.map((e) => [curationKey(e), e]));
    for (const [key, row] of Object.entries(ACTA_SYNOD_ACTS)) {
      const e = byKey.get(key);
      expect(e, key).toBeDefined();
      expect(synodActRow(e!), key).toBe(row);
      expect(synodClass(e!), key).toEqual({ synodIssued: true });
    }
    // A dossier of the Pope's acts on a synod's pages is created act by act (ACTA_DOSSIER_ACTS: AAS 72 (1980) 674).
    const unread = synodEntries.filter((e) => 'synodIssued' in synodClass(e) && synodActRow(e) === undefined && ACTA_HOLDS[curationKey(e)] === undefined && dossierRow(e) === undefined);
    expect(unread.map(curationKey)).toEqual([]);
  });
});

const synods = JSON.parse(readFileSync('data/synods.json', 'utf8')) as SynodRow[];
const genres = JSON.parse(readFileSync('data/genres.json', 'utf8')) as { id: string; issuerTypes: string[] }[];

describe('the synod issuer (the owner\'s ruling of 2026-12-28 on synod issuers)', () => {
  const good: DocumentRecord = {
    id: 'mag:synodus-episcoporum-2005/message-2005-10-22', title: 'Nuntius', idStatus: 'provisional', genre: 'message',
    issuerId: 'syn:synodus-episcoporum-2005', issuerType: 'synod', date: '2005-10-22',
  };
  const rules = (docs: DocumentRecord[]) => checkDocuments(docs, genres).map((v) => v.rule);

  it('accepts a synod act whose issuer resolves in data/synods.json', () => {
    expect(rules([good])).toEqual([]);
  });

  it('reports a `syn:` issuer not in data/synods.json (invariant 13)', () => {
    const v = checkDocuments([{ ...good, id: 'mag:synodus-episcoporum-1999/message-2005-10-22', issuerId: 'syn:synodus-episcoporum-1999' }], genres);
    expect(v.map((x) => x.rule)).toContain(13);
    expect(v.find((x) => x.rule === 13)!.message).toMatch(/not in data\/synods\.json/);
  });

  it('reports a `syn:` issuer and an issuerType that disagree, both ways (invariant 16)', () => {
    expect(rules([{ ...good, issuerType: 'pope' }])).toContain(16);
    expect(rules([{ ...good, id: 'mag:paulus-vi/message-2005-10-22', issuerId: 'rp:paulus-vi', issuerType: 'synod' }])).toContain(16);
  });

  it('reports a synod act of a genre no synod issues (invariant 17)', () => {
    expect(rules([{ ...good, id: 'mag:synodus-episcoporum-2005/homily-2005-10-22', genre: 'homily' }])).toContain(17);
  });

  it('resolves every synod\'s convokedBy against CRPDR, and no two synods share an id (invariant 13)', () => {
    expect(checkSynods(synods)).toEqual([]);
    const v = checkSynods([...synods, { id: synods[0]!.id, convokedBy: 'rp:nemo' }]);
    expect(v.map((x) => x.message)).toEqual(['synod id is not unique in data/synods.json', 'convokedBy not in CRPDR: rp:nemo']);
  });

  it('leaves a malformed synod row to the schema check, instead of failing at load (PR #88 review)', () => {
    expect(() => checkSynods([null as unknown as SynodRow, { convokedBy: 'rp:paulus-vi' } as unknown as SynodRow])).not.toThrow();
    expect(checkSynods([null as unknown as SynodRow, ...synods])).toEqual([]);
    expect([...synodIdsOf([null, 7, { id: 3 }, { id: 'syn:synodus-episcoporum-2005' }])]).toEqual(['syn:synodus-episcoporum-2005']);
    expect([...synodIdsOf({ id: 'syn:x' })]).toEqual([]);
  });

  it('files every synod act under a synod of data/synods.json, below the papal acts', () => {
    const files = readdirSync('data/documents').filter((f) => f.startsWith('synodus-'));
    const docs = files.flatMap((f) => JSON.parse(readFileSync(`data/documents/${f}`, 'utf8')) as DocumentRecord[]);
    expect(docs.map((d) => d.id).sort()).toEqual([
      'mag:synodus-episcoporum-1971/synodal-document-1971-11-30-1',
      'mag:synodus-episcoporum-1971/synodal-document-1971-11-30-2',
      'mag:synodus-episcoporum-2005/letter-2005-10-22',
      'mag:synodus-episcoporum-2005/message-2005-10-22',
      'mag:synodus-episcoporum-2014/synodal-document-2014-10-18',
      'mag:synodus-episcoporum-2015/synodal-document-2015-10-24',
      'mag:synodus-episcoporum-2018/synodal-document-2018-10-27',
      'mag:synodus-episcoporum-2019/synodal-document-2019-10-26',
      'mag:synodus-episcoporum-2023/letter-2023-10-25',
      'mag:synodus-episcoporum-2023/synodal-document-2023-10-28',
      'mag:synodus-episcoporum-2023/synodal-document-2024-10-26',
      'mag:synodus-nederlandiae-1980/synodal-document-1980-01-31',
    ]);
    const ids = new Set(synods.map((s) => s.id));
    for (const d of docs) {
      expect(d.issuerType, d.id).toBe('synod');
      expect(ids.has(d.issuerId), d.id).toBe(true);
    }
    expect(Object.fromEntries(docs.filter((d) => d.promulgatedBy).map((d) => [d.id, d.promulgatedBy]))).toEqual({
      'mag:synodus-episcoporum-1971/synodal-document-1971-11-30-1': 'rp:paulus-vi',
      'mag:synodus-episcoporum-1971/synodal-document-1971-11-30-2': 'rp:paulus-vi',
      'mag:synodus-episcoporum-2023/synodal-document-2024-10-26': 'rp:franciscus-i',
      'mag:synodus-nederlandiae-1980/synodal-document-1980-01-31': 'rp:ioannes-paulus-ii',
    });
    // The synod's genre sits at the lowest register and ceiling.
    const row = JSON.parse(readFileSync('data/genres.json', 'utf8')).find((g: { id: string }) => g.id === 'synodal-document');
    expect(row).toMatchObject({ issuerTypes: ['synod'], defaultRegister: 'authentic-ordinary', ceiling: 'authentic-ordinary' });
  });

  it('heads a synod\'s issuer view with its row', () => {
    const r = synods.find((s) => s.id === 'syn:synodus-episcoporum-2023')!;
    expect(synodLine(r)).toBe('*XVI Coetus Generalis Ordinarius Synodi Episcoporum*: ordinary assembly of the Synod of Bishops, 2023-10-04 – 2023-10-29; 2024-10-02 – 2024-10-27; convoked by `rp:franciscus-i`.');
    const md = renderIssuerMd('synodus-episcoporum-2023', [{ ...good, id: 'mag:synodus-episcoporum-2023/letter-2023-10-25', issuerId: 'syn:synodus-episcoporum-2023', genre: 'letter', date: '2023-10-25' }], undefined, synods);
    expect(md).toMatch(/^# Documents of `syn:synodus-episcoporum-2023`/);
    expect(md).toContain(synodLine(r));
  });
});
