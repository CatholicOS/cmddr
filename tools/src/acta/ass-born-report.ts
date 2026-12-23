/**
 * The report sections the ASS-born documents add (ASS-born documents spec §6.2, §6.3), shared
 * by tools/ass-era-report.ts and tools/ass-volumes-report.ts so that the two print one shape:
 *
 *  - *Created*: the documents the ASS minted, read from data/documents (never re-derived),
 *    each with the entry that opens it.
 *  - *Held*: what did not mint, by reason, with the keys.
 *  - *Reclassified*: one row per matched record the ASS curation reclassifies (ASS_BRIEF_FORM or
 *    an ASS GENRE_OVERRIDES row), with the table, the genre before and after and the evidence.
 *
 * The reports' joins keep excluding every Acta-born record (isActaShelf); these sections read
 * the ASS-born records separately and so do not disturb the join's figures.
 */
import { isAssShelf } from './create.js';
import type { ActaHoldRow } from './create.js';
import { assIncipit } from './ass-incipit.js';
import { briefEvidence, firedLine } from './ass-rulings.js';
import { ASS_BRIEF_FORM, overrideKey } from './curation.js';
import { GENRE_OVERRIDES } from '../mappings/genre-overrides.js';
import type { AssEntry } from './ass.js';
import type { DocumentRecord } from '../types.js';

const md = (s: string) => s.replace(/\|/g, '\\|').replace(/\n/g, ' / ').replace(/\s+/g, ' ');
const key = (e: { series: string; volume: number; page: number }) => overrideKey(e);

/** The ASS-born documents of the given volumes, in id order. */
export function assBorn(allDocs: readonly DocumentRecord[], inRange: (volume: number) => boolean): DocumentRecord[] {
  return allDocs
    .filter((d) => isAssShelf(d.source?.shelf) && d.acta?.series === 'ASS' && inRange(d.acta.volume))
    .sort((a, b) => (a.id < b.id ? -1 : a.id > b.id ? 1 : 0));
}

/** The *Created* section (a level-3 heading `heading`). */
export function createdSection(heading: string, born: readonly DocumentRecord[], entries: readonly AssEntry[]): string[] {
  const out: string[] = [heading, ''];
  const byKey = new Map(entries.map((e) => [key(e), e]));
  const curatedN = born.filter((d) => {
    const e = byKey.get(key(d.acta!));
    return e !== undefined && assIncipit(e)?.curated === true;
  }).length;
  out.push(`${born.length} documents carry an ASS shelf (\`source.shelf\` \`ass/{year}\`) in these volumes, ${curatedN} of them with an incipit an \`ASS_INCIPITS\` row quotes (marked †; the rest are the first two words of the opening, run on past a word that cannot end a phrase, spec §4.1). Read from \`data/documents/\`.`, '');
  if (born.length === 0) { out.push('None.', ''); return out; }
  out.push('| Document | Incipit | Reference | Genre | Characteristics | Opening |', '|---|---|---|---|---|---|');
  for (const d of born) {
    const a = d.acta!;
    const e = byKey.get(key(a));
    const curated = e !== undefined && assIncipit(e)?.curated === true;
    out.push(`| \`${d.id}\` | ${md(d.incipit ?? '—')}${curated ? ' †' : ''} | ASS ${a.volume} (${a.year}) ${a.page} | ${d.genre ?? '—'} | ${(d.characteristics ?? []).join(', ') || '—'} | ${e === undefined ? '—' : `*${md(e.opening)}*`} |`);
  }
  out.push('');
  const byGenre = new Map<string, number>();
  for (const d of born) byGenre.set(d.genre ?? 'none', (byGenre.get(d.genre ?? 'none') ?? 0) + 1);
  out.push(`By genre: ${[...byGenre].sort().map(([g, n]) => `${g} ${n}`).join(', ')}.`, '');
  return out;
}

/** The *Held* table: count by reason, with the keys of the entries held. */
export function heldSection(heading: string, held: readonly ActaHoldRow[]): string[] {
  const by = new Map<string, string[]>();
  for (const h of held) by.set(h.reason, [...(by.get(h.reason) ?? []), key(h.entry as AssEntry)]);
  const out: string[] = [heading, '', '| Reason | Entries | Keys |', '|---|---|---|'];
  for (const [r, ks] of [...by].sort()) out.push(`| ${r} | ${ks.length} | ${ks.sort().map((k) => `\`${k}\``).join(', ')} |`);
  out.push(`| **total** | **${held.length}** | |`, '');
  return out;
}

/**
 * The *Reclassified* section: every matched shelf record this repository's ASS curation gives
 * a genre or characteristics the shelf did not, read against the data, each row naming the
 * table that did it: the rows of `ASS_BRIEF_FORM` (#66's rulings, applied after the join) and
 * the rows of `GENRE_OVERRIDES` whose record carries an ASS reference inside the volumes.
 * A record in both tables is listed once, under both.
 */
export function reclassifiedSection(heading: string, allDocs: readonly DocumentRecord[], entries: readonly AssEntry[], inRange: (volume: number) => boolean): string[] {
  type Row = { k: string; id: string; before: string; tables: string[]; override?: (typeof GENRE_OVERRIDES)[string] };
  const byId = new Map<string, Row>();
  const add = (k: string, id: string, before: string, table: string, override?: Row['override']) => {
    const r = byId.get(id);
    if (r === undefined) byId.set(id, { k, id, before, tables: [table], override });
    else {
      if (!r.tables.includes(table)) r.tables.push(table);
      if (override !== undefined) r.override = override;
    }
  };
  for (const [k, row] of Object.entries(ASS_BRIEF_FORM)) {
    if (inRange(Number(k.split(':')[1]))) add(k, row.documentId, row.was, '`ASS_BRIEF_FORM`');
  }
  for (const gk of Object.keys(GENRE_OVERRIDES)) {
    const [page, slug, date] = gk.split('|');
    const d = allDocs.find((x) => x.date === date && x.id.startsWith(`mag:${page}/${slug}-`) && !isAssShelf(x.source?.shelf));
    if (d?.acta?.series !== 'ASS' || !inRange(d.acta.volume)) continue;
    add(key(d.acta), d.id, d.sourceGenreLabel ?? '—', '`GENRE_OVERRIDES`', GENRE_OVERRIDES[gk]);
  }
  const rows = [...byId.values()].sort((a, b) => (a.k < b.k ? -1 : a.k > b.k ? 1 : 0));
  const out: string[] = [heading, ''];
  if (rows.length === 0) { out.push('None.', ''); return out; }
  out.push(`${rows.length} matched shelf record${rows.length === 1 ? '' : 's'} have a genre or characteristics the curation set against the shelf's: #66's rulings make a brief (\`ASS_BRIEF_FORM\`, applied after the join, whatever the volume's class heading), and \`GENRE_OVERRIDES\` rows correct what the shelf misfiled on the ASS's own evidence. The Table column names which did it; the genre after is read from \`data/documents/\`. Before is the genre the shelf filed (\`ASS_BRIEF_FORM\` rows) or its \`sourceGenreLabel\` (\`GENRE_OVERRIDES\` rows).`, '');
  out.push('| Key | Document | Table | Genre before → after | Evidence | Line |', '|---|---|---|---|---|---|');
  for (const r of rows) {
    const d = allDocs.find((x) => x.id === r.id);
    // A page can open two acts (ASS 33 p. 3: *Quas Tu* and *I luttuosi avvenimenti*): the record's own date tells them apart.
    const sameKey = entries.filter((x) => key(x) === r.k);
    const e = sameKey.find((x) => x.date === d?.date) ?? sameKey[0];
    const after = d === undefined ? '?' : `${d.genre}${(d.characteristics ?? []).includes('in-forma-brevis') ? ' + in-forma-brevis' : ''}`;
    // Evidence is what the row's own table states. ASS_BRIEF_FORM and a brief-form GENRE_OVERRIDES
    // row read a ring, nomine or office line (the fired line), else the printed heading. A
    // GENRE_OVERRIDES row that is not a brief (an encyclical filed as a letter) is carried by the
    // language/shelf split its note states -- a bare LITTERAE heading only corroborates it -- so its
    // own note is quoted, never the heading as if it were the basis.
    const brief = e === undefined ? null : briefEvidence(e);
    const isBriefRow = r.tables.includes('`ASS_BRIEF_FORM`') || (r.override?.characteristics ?? []).includes('in-forma-brevis');
    let evidence: string;
    let line: string;
    if (r.override !== undefined && !isBriefRow) {
      evidence = 'language/shelf split (the heading only corroborates)';
      line = `*${md(r.override.note.replace(/^What the source shows:\s*/, ''))}*`;
    } else if (e === undefined) {
      evidence = '—'; line = '—';
    } else if (brief !== null) {
      evidence = brief; line = `*${md(firedLine(e) ?? '')}*`;
    } else {
      evidence = 'printed heading'; line = `*${md(e.evidence.heading)}*`;
    }
    out.push(`| ${r.k} | \`${r.id}\` | ${r.tables.join(' + ')} | ${r.before} → ${after} | ${evidence} | ${line} |`);
  }
  out.push('');
  return out;
}
