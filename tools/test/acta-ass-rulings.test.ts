import { readdirSync, readFileSync } from 'node:fs';
import { describe, expect, it } from 'vitest';
import { applyAssBriefForm, asFiled, briefEvidence, firedLine, type BriefFormRow } from '../src/acta/ass-rulings.js';
import { ACTA_SOURCES, applyAssReadings, loadActaIndexes } from '../src/acta/join.js';
import { matchActa, type ActaMatch } from '../src/acta/match.js';
import { indexPins, loadActaPins, pinSuccessor } from '../src/acta/pins.js';
import { isActaShelf } from '../src/acta/create.js';
import { ASS_BRIEF_FORM, ASS_BRIEF_FORM_HELD, ASS_READINGS, overrideKey } from '../src/acta/curation.js';
import type { AssEntry, AssScan } from '../src/acta/ass.js';
import type { DocumentRecord } from '../src/types.js';

const ass8 = (): AssEntry[] => {
  const scan = JSON.parse(readFileSync('tools/fixtures/acta/ass-08-1874.entries.json', 'utf8')) as AssScan;
  return applyAssReadings(scan, 8, 1874);
};
const at = (entries: AssEntry[], page: number): AssEntry => entries.find((e) => e.page === page)!;

/** An entry with only the evidence lines briefEvidence reads. */
const entry = (ev: { heading?: string; dateline?: string | null; subscription?: string | null }): AssEntry => ({
  series: 'ASS', volume: 1, page: 1, anchor: 'dateline',
  evidence: { heading: ev.heading ?? 'LITTERAE', salutation: null, opening: '', dateline: ev.dateline ?? null, header: '', subscription: ev.subscription ?? null },
}) as unknown as AssEntry;

describe('briefEvidence: #66\'s two rulings read from the scan (ASS-born documents spec §4.4)', () => {
  it('reads the ring of ASS 8 (1874) 623, the occasion of ruling 2, through its curated reading', () => {
    const e = at(ass8(), 623);
    expect(e.evidence.subscription).toBe('F. CARD. ASQUINIUS.');
    expect(briefEvidence(e)).toBe('ring');
  });
  it('reads ruling 1 at ASS 8 (1874) 622: the letter sent nomine Pii Papae IX, subscribed a Brev. ad Pr.', () => {
    const e = at(ass8(), 622);
    expect(e.evidence.subscription).toBe('FRANCISCUS MERCURIALI SS. D. N. a Brev. ad Pr.');
    expect(['nomine', 'office']).toContain(briefEvidence(e));
    // Not the ring: the Mella brief's dateline that the row's prose quotes is another act's.
    expect(briefEvidence(e)).not.toBe('ring');
  });
  it('gives null for a cardinal\'s name alone, with no ring', () => {
    expect(briefEvidence(entry({ dateline: 'Datum Romae apud S. Petrum die 8 Septembris 1907, Pontificatus Nostri anno quinto.', subscription: 'R. Card. MERRY DEL VAL' }))).toBeNull();
  });
  it('reads the ring in both spellings the volumes print, anulo and annulo', () => {
    expect(briefEvidence(entry({ dateline: 'Datum Romae apud Sanctum Petrum, sub anulo Piscatoris, die 20 octobris anno 1900' }))).toBe('ring');
    expect(briefEvidence(entry({ dateline: 'Datum Romae apud S. Petrum sub Annulo Piscatoris die 19 Aprilis Anno 1889' }))).toBe('ring');
    expect(briefEvidence(entry({ dateline: 'Datum Romae apud S. Petrum die xv Maii An. MDCCCXCI, Pontificatus Nostri Decimoquarto.' }))).toBeNull();
  });
  it('reads the Secretariat of Briefs\' office phrase, word-bounded', () => {
    expect(briefEvidence(entry({ subscription: 'FRANCISCUS MERCURIALI SS. D. N. a Brev. ad Pr.' }))).toBe('office');
    expect(briefEvidence(entry({ subscription: 'Cardinali Macchi, a Brevibus Apostolicis Litteris Secretario' }))).toBe('office');
    expect(briefEvidence(entry({ subscription: 'N. a Secretis Brevium' }))).toBe('office');
  });
  it('does not read "in forma Brevis" (ASS 22:458) or "a Secretis" alone (the Secretary of State, ASS 41:37, 41:301)', () => {
    expect(briefEvidence(entry({ subscription: 'LITTERAE in forma Brevis' }))).toBeNull();
    expect(briefEvidence(entry({ subscription: 'quae Litterae Apostolicae in forma Brevis expediri' }))).toBeNull();
    expect(briefEvidence(entry({ subscription: 'R. Card. MERRY DEL VAL, a Secretis Status' }))).toBeNull();
    expect(briefEvidence(entry({ subscription: 'a Secretis' }))).toBeNull();
  });
  it('reads ruling 1\'s heading', () => {
    expect(briefEvidence(entry({ heading: 'LITTERAE NOMINE PII PAPAE IX MISSAE AD DIRECTORES EPHE- / MERIDIS' }))).toBe('nomine');
    expect(briefEvidence(entry({ heading: 'LITTERAE in nomine Domini' }))).toBeNull();
  });
});

describe('applyAssBriefForm and asFiled', () => {
  const doc = (genre: string, characteristics?: string[]): DocumentRecord =>
    ({ id: 'mag:leo-xiii/x-1900', genre, ...(characteristics ? { characteristics } : {}) }) as unknown as DocumentRecord;
  const e = { ...entry({ dateline: 'Datum Romae sub annulo Piscatoris' }), volume: 33, page: 286 } as AssEntry;
  const m = (d: DocumentRecord): ActaMatch => ({ entry: e, documentId: d.id, by: 'unique' });
  const row: BriefFormRow = { documentId: 'mag:leo-xiii/x-1900', was: 'letter', evidence: "'Datum Romae sub annulo Piscatoris'" };

  it('sets apostolic-letter and adds in-forma-brevis, and reports the genre before', () => {
    const d = doc('letter');
    expect(applyAssBriefForm([m(d)], [d], { 'ASS:33:286': row })).toEqual([{ key: 'ASS:33:286', documentId: d.id, was: 'letter', fired: 'ring' }]);
    expect(d.genre).toBe('apostolic-letter');
    expect(d.characteristics).toEqual(['in-forma-brevis']);
  });
  it('refuses a row the join did not match, a row naming another document, and a stale `was`', () => {
    const d = doc('letter');
    expect(() => applyAssBriefForm([], [d], { 'ASS:33:286': row })).toThrow(/stale/);
    expect(() => applyAssBriefForm([m(d)], [d], { 'ASS:33:286': { ...row, documentId: 'mag:leo-xiii/y-1900' } })).toThrow(/names/);
    expect(() => applyAssBriefForm([m(doc('encyclical'))], [doc('encyclical')], { 'ASS:33:286': row })).toThrow(/was/);
  });
  it('asFiled reads a changed record as its shelf filed it, and leaves the rest alone', () => {
    const d = doc('apostolic-letter', ['in-forma-brevis']);
    expect(asFiled(d, { 'ASS:33:286': row })).toMatchObject({ genre: 'letter' });
    expect(asFiled(d, { 'ASS:33:286': row }).characteristics ?? []).toEqual([]);
    expect(asFiled(doc('letter'), { 'ASS:33:286': row })).toMatchObject({ genre: 'letter' });
    expect(asFiled(d, {})).toBe(d);
  });
});

describe('ASS_BRIEF_FORM agrees with briefEvidence over the matched shelf records, both ways', () => {
  const everything = readdirSync('data/documents').filter((f) => f.endsWith('.json'))
    .flatMap((f) => JSON.parse(readFileSync(`data/documents/${f}`, 'utf8')) as DocumentRecord[]);
  const shelf = everything.filter((d) => !isActaShelf(d.source?.shelf));
  const byId = new Map(shelf.map((d) => [d.id, d]));
  const { parsed } = loadActaIndexes(ACTA_SOURCES.filter((s) => s.kind === 'ass'));
  const result = matchActa([...parsed.values()].flatMap((p) => p.entries), shelf, { successor: pinSuccessor(indexPins(loadActaPins())) });
  const matched = result.matches.filter((x) => x.entry.series === 'ASS');
  const isBrief = (d: Pick<DocumentRecord, 'genre' | 'characteristics'>) => d.genre === 'apostolic-letter' && (d.characteristics ?? []).includes('in-forma-brevis');

  it('holds a row for every matched entry with brief evidence whose record its shelf did not file as a brief, and no other', () => {
    const owed = matched
      .filter((x) => briefEvidence(x.entry as AssEntry) !== null && !isBrief(asFiled(byId.get(x.documentId)!)))
      .map((x) => overrideKey(x.entry)).sort();
    const missing = owed.filter((k) => !(k in ASS_BRIEF_FORM));
    const extra = Object.keys(ASS_BRIEF_FORM).filter((k) => !owed.includes(k));
    expect({ missing, extra }).toEqual({ missing: [], extra: [] });
  });
  it('each row names the matched record, the genre its shelf filed, and quotes the line that fired', () => {
    for (const [key, row] of Object.entries(ASS_BRIEF_FORM)) {
      const x = matched.find((y) => overrideKey(y.entry) === key)!;
      expect(x.documentId, key).toBe(row.documentId);
      expect(asFiled(byId.get(row.documentId)!).genre, key).toBe(row.was);
      expect(row.evidence, key).toContain(firedLine(x.entry as AssEntry)!);
      expect(isBrief(byId.get(row.documentId)!), `${key} is written as a brief`).toBe(true);
    }
  });
  it('every matched reading whose evidence quotes a ring dateline carries it, unless the owner holds it', () => {
    const ring = /nn?ulo\s+[Pp]iscatoris/;
    const owed = matched.filter((x) => (x.entry as AssEntry).anchor === 'reading')
      .map((x) => overrideKey(x.entry))
      .filter((k) => ring.test(ASS_READINGS[k]!.evidence.replace(/[-\u00AD]\s*\/\s*/g, '')) && ASS_READINGS[k]!.dateline === undefined);
    expect(owed.sort()).toEqual(Object.keys(ASS_BRIEF_FORM_HELD).sort());
  });
});
