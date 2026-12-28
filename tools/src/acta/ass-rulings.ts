/**
 * #66's two rulings, read from the scan (ASS-born documents spec §4.4):
 *
 * 1. "An act sent *nomine* the Pope is the Pope's act, and belongs among his
 *    `in-forma-brevis` letters" -- the heading `… NOMINE … PAPAE … MISSAE`, or the
 *    subscription of the Secretariat of Briefs (`a Brev.`, `a Brevibus`, `a Secretis Brevium`).
 * 2. "Evidence that an act's form is a brief carries the `in-forma-brevis` characteristic,
 *    whatever class heading the volume prints over it" -- the ring of the Fisherman in the
 *    act's own dateline.
 *
 * Either makes the act `apostolic-letter` + `in-forma-brevis`, the only genre invariant 22
 * lets carry the characteristic. A cardinal's name alone is neither: it is recorded in
 * `evidence.subscription` and nothing reads it (Rampolla, Merry del Val as Secretary of State).
 *
 * For a record a shelf already holds, the change is not a rule but a curated row
 * (ASS_BRIEF_FORM, curation.ts), which the harvest applies after the join and which the data
 * test holds in agreement with `briefEvidence` both ways. The join itself reads every record
 * as its shelf filed it (`asFiled`): the class gate is the shelf's, and a reclassification
 * the join's own evidence made is not read back into the gate that made the match, or a
 * re-run of the join over data/ (the reports, the data tests) would lose the match it rests on.
 */
import { RING_RE } from './ass-headings.js';
import { ASS_BRIEF_FORM, overrideKey, type AssBriefFormRow } from './curation.js';
import type { AssEntry } from './ass.js';
import type { ActaMatch } from './match.js';
import type { DocumentRecord } from '../types.js';

export type BriefFormRow = AssBriefFormRow;
export type BriefEvidence = 'ring' | 'nomine' | 'office';

/**
 * The ring in either spelling the volumes print. RING_RE reads `annulo` (191 lines of the
 * store); the volumes also print the classical `anulo` (18 lines, 2026-12-23: `sub anulo
 * Piscatoris`, ASS 33 (1900) 289, ASS 39 (1906) 80), which ruling 2 names beside it (spec
 * §4.4). The spelling is normalised before RING_RE is asked, so the scanner's anchor rule is
 * untouched: widening RING_RE itself was measured and changes the scan (7 entries added and 6
 * defects removed in ASS 15, 33, 36, 37, 39 and 40), which is the scanner's question, not this one.
 */
const hasRing = (dateline: string): boolean => RING_RE.test(dateline.replace(/\b([Aa])nulo\b/g, '$1nnulo'));
/** Ruling 1's heading: `LITTERAE NOMINE PII PAPAE IX MISSAE` (ASS 8 (1874) 622). */
const NOMINE_RE = /NOMINE\b.*\bMISS/;
/**
 * The Secretariat of Briefs' office phrase, word-bounded: `a Brev.` (`SS. D. N. a Brev. ad Pr.`,
 * ASS 8 (1874) 623 [PDF 625]), `a Brevibus`, `a Secretis Brevium`. Neither `in forma Brevis`
 * (ASS 22 (1889) 458) nor `a Secretis` alone (the Secretary of State, ASS 41 (1908) 37, 301) is it.
 */
const OFFICE_RE = /\ba\s+Brev(?:\.|ibus\b)|\ba\s+Secretis\s+Brevium\b/;

/** The evidence that an entry is a brief by #66's rulings, or null: the ring first, then the heading, then the office. */
export function briefEvidence(entry: AssEntry): BriefEvidence | null {
  const ev = entry.evidence;
  if (ev.dateline !== null && hasRing(ev.dateline)) return 'ring';
  if (NOMINE_RE.test(ev.heading)) return 'nomine';
  if (ev.subscription !== null && OFFICE_RE.test(ev.subscription)) return 'office';
  return null;
}

/** The evidence line `briefEvidence` read (the dateline, heading or subscription), which a row of ASS_BRIEF_FORM quotes; null when nothing fired. */
export function firedLine(entry: AssEntry): string | null {
  switch (briefEvidence(entry)) {
    case 'ring': return entry.evidence.dateline;
    case 'nomine': return entry.evidence.heading;
    case 'office': return entry.evidence.subscription;
    default: return null;
  }
}

/**
 * Write `characteristics` where toDocument.ts writes it -- before `descriptiveTitle`,
 * `keywords`, `medium` and `sourceGenreLabel` -- so a record that gains its first one is
 * serialised in the key order of every other record (the harvest's output is checked in).
 */
export function setCharacteristics(d: DocumentRecord, characteristics: string[]): void {
  if (d.characteristics !== undefined) { d.characteristics = characteristics; return; }
  const entries = Object.entries(d);
  const at = entries.findIndex(([k]) => ['descriptiveTitle', 'keywords', 'medium', 'sourceGenreLabel'].includes(k));
  entries.splice(at < 0 ? entries.length : at, 0, ['characteristics', characteristics]);
  const record = d as unknown as Record<string, unknown>;
  for (const [k] of entries) delete record[k];
  for (const [k, v] of entries) record[k] = v;
}

const isBriefForm = (d:Pick<DocumentRecord, 'genre' | 'characteristics'>): boolean =>
  d.genre === 'apostolic-letter' && (d.characteristics ?? []).includes('in-forma-brevis');

/**
 * Apply ASS_BRIEF_FORM to the matched shelf records: each row's record becomes
 * `apostolic-letter` and gains `in-forma-brevis`. A row is stale (a hard error) unless the
 * join matched its key, to the document it names, whose genre is the row's `was` and which is
 * not a brief already, and unless the matched entry carries the evidence. Returns what changed,
 * with the genre before.
 */
export function applyAssBriefForm(
  matches: readonly ActaMatch[], docs: DocumentRecord[], table: Readonly<Record<string, AssBriefFormRow>> = ASS_BRIEF_FORM,
): { key: string; documentId: string; was: string; fired: BriefEvidence }[] {
  const byId = new Map(docs.map((d) => [d.id, d]));
  const out: { key: string; documentId: string; was: string; fired: BriefEvidence }[] = [];
  for (const [key, row] of Object.entries(table)) {
    const m = matches.find((x) => x.entry.series === 'ASS' && overrideKey(x.entry) === key);
    if (m === undefined) throw new Error(`stale ASS_BRIEF_FORM row ${key}: the join matched no shelf record there`);
    if (m.documentId !== row.documentId) throw new Error(`ASS_BRIEF_FORM ${key} names ${row.documentId}, but the join matched ${m.documentId}`);
    const d = byId.get(m.documentId)!;
    if (d.genre !== row.was || isBriefForm(d)) throw new Error(`ASS_BRIEF_FORM ${key}: ${d.id} is filed ${d.genre}${(d.characteristics ?? []).length ? ` (${d.characteristics!.join(', ')})` : ''}, not the row's was '${row.was}'`);
    const fired = briefEvidence(m.entry as AssEntry);
    if (fired === null) throw new Error(`ASS_BRIEF_FORM ${key}: the entry carries no brief evidence`);
    d.genre = 'apostolic-letter';
    setCharacteristics(d, [...new Set([...(d.characteristics ?? []), 'in-forma-brevis'])].sort());
    out.push({ key, documentId: d.id, was: row.was, fired });
  }
  return out;
}

/**
 * A record as its shelf filed it: a record ASS_BRIEF_FORM changed (it names the record, and
 * the record is now `apostolic-letter` + `in-forma-brevis`) is read back to the row's `was`,
 * without the characteristic. Any other record is returned as it is.
 */
export function asFiled(d: DocumentRecord, table: Readonly<Record<string, AssBriefFormRow>> = ASS_BRIEF_FORM): DocumentRecord {
  if (!isBriefForm(d)) return d;
  const row = Object.values(table).find((r) => r.documentId === d.id);
  if (row === undefined) return d;
  const characteristics = (d.characteristics ?? []).filter((c) => c !== 'in-forma-brevis');
  const { characteristics: _drop, ...rest } = d;
  return { ...rest, genre: row.was, ...(characteristics.length ? { characteristics } : {}) } as DocumentRecord;
}
