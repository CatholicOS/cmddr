/**
 * The briefs-gap report (phase 2c-iii, PR 1): what the ASS scanner does not yet find among
 * the pope's briefs and saints' acts, measured against the local volume store, so that each
 * later rule of the phase quotes the count it drives down. A measurement and nothing else:
 * it changes no scanner behaviour and writes no fixture.
 *
 * Three sections:
 *   1. Ring datelines -- every line of the store text that reads `sub Annulo Piscatoris`
 *      (the seal of a brief), whether a scanned entry's dateline holds it, and if not why.
 *   2. Brief rows of the summa outside the papal part -- `Breve`, `Litterae in forma brevis`,
 *      `Litterae decretales`, under any heading, claimed by a scanned entry or not.
 *   3. Saints' acts -- the rows of section 2 and of the papal part naming beatification,
 *      canonisation or decretal letters, and the Index alphabeticus of every volume that has them.
 *
 * Deterministic: it reads the store, the entries fixtures and the summa fixtures, and prints
 * no date. Usage: npx tsx tools/ass-briefs-report.ts > docs/superpowers/reports/2026-12-23-ass-briefs.md
 */
import { existsSync, readFileSync } from 'node:fs';
import { homedir } from 'node:os';
import { ACTA_SOURCES, type ActaSource } from './src/acta/join.js';
import { RING_RE } from './src/acta/ass-headings.js';
import { ASS_READINGS } from './src/acta/curation.js';
import { DATUM_RE, PONTIFICATUS_RE, type AssScan } from './src/acta/ass.js';
import { normalisePage, parseSummaBriefRows, parseSummaUnreadBriefRows, parseSummaPapalPart } from './src/acta/summa.js';

const STORE = `${process.env['ACTA_SOURCES'] ?? `${homedir()}/development/sources/ASS`}/txt`;
const sources = ACTA_SOURCES.filter((s): s is ActaSource => s.kind === 'ass').sort((a, b) => a.volume - b.volume);
const textPath = (s: ActaSource) => `${STORE}/ass-${String(s.volume).padStart(2, '0')}-${s.year}.txt`;
const label = (s: ActaSource) => `ASS ${s.volume}`;
const flat = (t: string) => t.replace(/­\s*/g, '').replace(/\s+/g, ' ').trim();
const cell = (t: string) => t.replace(/\|/g, '\\|');
const clip = (t: string, n = 110) => (t.length > n ? `${t.slice(0, n - 1)}…` : t);

interface Loaded { s: ActaSource; pages: string[]; scan: AssScan; summa: string }
const loaded: Loaded[] = sources.map((s) => {
  if (!existsSync(textPath(s))) throw new Error(`no volume text at ${textPath(s)} (run tools/fetch-acta.sh ass ${s.volume})`);
  return {
    s,
    pages: readFileSync(textPath(s), 'utf8').split('\f'),
    scan: JSON.parse(readFileSync(s.file, 'utf8')) as AssScan,
    summa: readFileSync(s.summaFile!, 'utf8'),
  };
});

// ---- 1. Ring datelines ----------------------------------------------------------------

interface Ring { v: Loaded; page: number; line: string; held: boolean; reason: string }
const rings: Ring[] = [];
for (const v of loaded) {
  const datelines = v.scan.entries.map((e) => ({ page: e.page, text: flat(e.evidence.dateline ?? '') }));
  v.pages.forEach((pageText, pi) => {
    const lines = pageText.split('\n');
    lines.forEach((line, i) => {
      const m = line.match(RING_RE);
      if (!m) return;
      const key = flat(line.slice(m.index!, m.index! + 40));
      const page = pi + 1;
      const held = datelines.some((d) => page - d.page >= 0 && page - d.page <= 60 && d.text.includes(key));
      let reason = 'held';
      if (!held) {
        const ctx = flat(lines.slice(Math.max(0, i - 3), i + 3).join(' '));
        const datum = ctx.match(/\bDat(?:um|a|\.)\s+(?:ex\s+aedibus\s+)?\S+/);
        const defects = v.scan.defects.filter((d) => d.page === page).map((d) => d.reason);
        if (datum && !DATUM_RE.test(ctx)) reason = 'not-at-rome';
        else if (!PONTIFICATUS_RE.test(ctx)) reason = 'no-pontificatus';
        else if (defects.length > 0) reason = `defect:${defects.join('+')}`;
        else reason = 'unexplained';
      }
      rings.push({ v, page, line: line.trim(), held, reason });
    });
  });
}

// ---- 2. Brief rows of the summa outside the papal part ---------------------------------

interface BriefRow { v: Loaded; heading: string; description: string; page: number }
const briefRows: BriefRow[] = loaded.flatMap((v) => parseSummaBriefRows(v.summa).map((r) => ({ v, heading: r.heading, description: r.description, page: r.page })));
/**
 * The brief rows no scanned entry stands on, and what became of each (phase 2c-iii Task 5): a curated
 * reading (`ASS_READINGS`) at the row's page or, where the summa's page is a page off, at the page the act
 * opens on (`SUMMA_PAGE_OFF`); or the reason it is no papal act of the registry's.
 */
const SUMMA_PAGE_OFF: Readonly<Record<string, string>> = { 'ASS 9:514': 'ASS:9:515' };
const NOT_CURATED: Readonly<Record<string, string>> = {
  'ASS 9:169': "a brief of Pius VI (26 April 1796) printed as the text of an indulgence decree of 1875-76; Pius VI is not in the pope table (`ACTA_POPES` begins with Pius IX), so no entry can carry it",
  'ASS 9:509': "a second brief of Pius VI, *Vehementer Nos* (26 May 1796), printed beside the first, *Salvator Noster* (26 April 1796, ASS 9:169); also outside the pope table",
  'ASS 12:331': "the *Decretum Urbis et Orbis* of the Congregation of Rites that orders the brief, not the brief: it is not a papal act",
};
const claims = (v: Loaded, page: number | null) => page !== null && v.scan.entries.some((e) => e.page === page);

// ---- 3. Saints' acts -------------------------------------------------------------------

interface Saint { v: Loaded; where: string; text: string; page: number | null }
const SAINT_RE = /beatific|canoniz|decretal/i;
const saints: Saint[] = [];
const indexHeads = new Map<number, number>();
for (const r of briefRows) if (SAINT_RE.test(r.description)) saints.push({ v: r.v, where: `summa, ${r.heading}`, text: r.description, page: r.page });
// A brief row whose page token the OCR leaves unreadable (`parseSummaUnreadBriefRows`) still enters, with no
// page: it is counted as page-unresolved, not as missed.
for (const v of loaded) {
  for (const r of parseSummaUnreadBriefRows(v.summa)) if (SAINT_RE.test(r.description)) saints.push({ v, where: `summa, ${r.heading} (page unreadable)`, text: r.description, page: null });
}
for (const v of loaded) {
  for (const r of parseSummaPapalPart(v.summa).rows) if (SAINT_RE.test(r.description)) saints.push({ v, where: 'summa, papal part', text: r.description, page: r.page });
}
// The Index alphabeticus lists the saints' acts under their own heads in the volumes that print one.
for (const v of loaded) {
  const lines = v.pages.join('\n').split('\n');
  const start = lines.findIndex((l) => /INDEX\s+ALPHABETIC/.test(l));
  if (start < 0) continue;
  for (let i = Math.max(0, start); i < lines.length; i++) {
    const head = lines[i]!.match(/^\s{0,2}(BEATIFICATION\w*|CANONIZ\S{2,12})\b/);
    if (!head) continue;
    indexHeads.set(v.s.volume, (indexHeads.get(v.s.volume) ?? 0) + 1);
    let j = i + 1;
    while (j < lines.length && /^\s{4,}\S/.test(lines[j]!) && !/Index\s+alphabet/i.test(lines[j]!.slice(0, 80))) j++;
    const body = flat(lines.slice(i, j).join(' ').replace(/Index\s+alphabeti\S+\s*\S*/gi, ''));
    for (const item of body.slice(head[0].length).split(/\s*[.;]\s*[-—–]\s*|\s*;\s+/)) {
      const pg = item.match(/(\d[\dOoÓ]{0,2}(?:\s\d{1,2})?)\s*[.;]?\s*$/);
      // A page the OCR left with a letter in it (`14Ó`, ASS 39 (1906) 633) is listed, with no page, and claims nothing.
      const page = pg && !/Ó/.test(pg[1]!) ? normalisePage(pg[1]!) : null;
      if (pg) saints.push({ v, where: `Index alphabeticus ${head[1]!.slice(0, 4) === 'BEAT' ? 'BEATIFICATIONES' : 'CANONIZATIONES'}`, text: flat(item.replace(/^[\s.\-—–]+/, '')), page });
    }
    i = j - 1;
  }
}

/** Volumes as runs of consecutive numbers, each with its years: `ASS 1-26 (1865-1893), ASS 28 (1895)`. */
const volList = (vs: Loaded[]) => {
  if (vs.length === 0) return 'none';
  const runs: Loaded[][] = [];
  for (const v of vs) {
    const last = runs[runs.length - 1];
    if (last && last[last.length - 1]!.s.volume === v.s.volume - 1) last.push(v); else runs.push([v]);
  }
  return runs.map((r) => (r.length === 1 ? `ASS ${r[0]!.s.volume} (${r[0]!.s.year})` : span(r))).join(', ');
};
const span = (vs: Loaded[]) => `ASS ${Math.min(...vs.map((v) => v.s.volume))}-${Math.max(...vs.map((v) => v.s.volume))} (${Math.min(...vs.map((v) => v.s.year))}-${Math.max(...vs.map((v) => v.s.yearTo ?? v.s.year))})`;

// ---- Output ----------------------------------------------------------------------------

const out: string[] = [];
const total1 = rings.length;
const held1 = rings.filter((r) => r.held).length;
const reasons = new Map<string, number>();
for (const r of rings.filter((x) => !x.held)) reasons.set(r.reason.replace(/^defect:.*/, 'defect'), (reasons.get(r.reason.replace(/^defect:.*/, 'defect')) ?? 0) + 1);
const claimed2 = briefRows.filter((r) => claims(r.v, r.page)).length;
/** Section 2's rows whose page token the OCR leaves unreadable: counted in its total, as page-unresolved (neither claimed nor missed). */
const unread2 = loaded.flatMap((v) => parseSummaUnreadBriefRows(v.summa).map((r) => ({ v, ...r })));
const total2 = briefRows.length + unread2.length;
const claimed3 = saints.filter((r) => claims(r.v, r.page)).length;
const unresolved3 = saints.filter((r) => r.page === null).length;
const missed3 = saints.length - claimed3 - unresolved3;
const saintMark = (r: Saint) => (r.page === null ? 'page unresolved' : claims(r.v, r.page) ? 'yes' : 'no');
const beatBrief: { v: Loaded; description: string }[] = [...briefRows, ...unread2].filter((r) => /beatific/i.test(r.description));
const firstBeat = Math.min(...beatBrief.map((r) => r.v.s.volume), 99);

out.push('# The ASS briefs the scan misses', '');
out.push('A measurement of what the *Acta Sanctae Sedis* scanner (`tools/src/acta/ass.ts`) does not yet find among the pope\'s briefs and saints\' acts, taken against the local volume store ' + span(loaded) + ' and the committed entries and summa fixtures. It changes no scanner behaviour; each later rule of phase 2c-iii quotes the count it drives down.', '');
out.push('*Claimed* in sections 2 and 3 means only that a scanned entry stands on the row\'s page of its volume; a page that carries several acts may be over-claimed.', '');
out.push('| Section | Total | Held / claimed | Missed | Page unresolved |', '|---|---:|---:|---:|---:|');
out.push(`| 1. Ring datelines in the store | ${total1} | ${held1} | ${total1 - held1} | - |`);
out.push(`| 2. Brief rows of the summa outside the papal part | ${total2} | ${claimed2} | ${briefRows.length - claimed2} | ${unread2.length} |`);
out.push(`| 3. Saints' acts (summa rows and Index alphabeticus) | ${saints.length} | ${claimed3} | ${missed3} | ${unresolved3} |`, '');

out.push('## 1. Ring datelines', '');
out.push(`${total1} lines of the store text read \`sub Annulo Piscatoris\` (all four capitalisations, \`RING_RE\`); ${held1} sit in the dateline of a scanned entry and ${total1 - held1} do not. A line is *held* when a scanned entry's \`evidence.dateline\`, on its page or up to sixty pages before it, contains the ring and the words after it. For the rest the reason is, in this order, \`not-at-rome\` (a \`Datum\` in the five lines around it that is not \`Datum Romae\`), \`no-pontificatus\` (no *Pontificatus Nostri* in them), \`defect:<reason>\` (the scan wrote a defect row for that page) or \`unexplained\`.`, '');
out.push('| Reason | Lines |', '|---|---:|');
out.push(`| held by an entry | ${held1} |`);
for (const k of ['not-at-rome', 'no-pontificatus', 'defect', 'unexplained']) out.push(`| ${k} | ${reasons.get(k) ?? 0} |`);
out.push('', '| Volume | Ring lines | Held | Missed |', '|---|---:|---:|---:|');
for (const v of loaded) {
  const rs = rings.filter((r) => r.v === v);
  if (rs.length === 0) continue;
  out.push(`| ${label(v.s)} (${v.s.year}) | ${rs.length} | ${rs.filter((r) => r.held).length} | ${rs.filter((r) => !r.held).length} |`);
}
out.push('', '### Ring lines no entry holds', '', '| Volume | Page | Reason | Line |', '|---|---:|---|---|');
for (const r of rings.filter((x) => !x.held)) out.push(`| ${label(r.v.s)} | ${r.page} | \`${cell(r.reason)}\` | ${cell(clip(r.line))} |`);
out.push('');

out.push('## 2. Brief rows of the summa outside the papal part', '');
out.push(`${total2} rows of the summae, outside the papal part \`parseSummaPapalPart\` reads, begin \`Breve\`, \`Litterae in forma brevis\` or \`Litterae decretales\`; ${claimed2} stand on a page a scanned entry claims, ${briefRows.length - claimed2} do not, and ${unread2.length} end in a page token the OCR leaves unreadable (page unresolved, listed below). ${beatBrief.length} of them name a beatification.`, '');
out.push('Read by `parseSummaBriefRows` (`tools/src/acta/summa.ts`). A row\'s heading is the last section heading before it in column-read order (`splitColumns` reads the left column, then the right), so a right-column row can carry the heading of the left column\'s last section: ASS 38 (1905) 417 files its two `EX SECRETARIA BREVIUM` beatification briefs (133, 197) under `EX SACRO CONSISTORIO`.', '');
const byHeading = new Map<string, { v: Loaded; heading: string; page: number | null }[]>();
for (const r of [...briefRows, ...unread2.map((u) => ({ ...u, page: null }))]) byHeading.set(r.heading, [...(byHeading.get(r.heading) ?? []), r]);
out.push('| Heading | Rows | Claimed | Page unresolved |', '|---|---:|---:|---:|');
for (const [h, rs] of [...byHeading].sort((a, b) => a[0].localeCompare(b[0]))) out.push(`| ${cell(h)} | ${rs.length} | ${rs.filter((r) => claims(r.v, r.page)).length} | ${rs.filter((r) => r.page === null).length} |`);
out.push('', '| Volume | Page | Heading | Row | Claimed |', '|---|---:|---|---|---|');
for (const r of briefRows) out.push(`| ${label(r.v.s)} | ${r.page} | ${cell(r.heading)} | ${cell(clip(r.description))} | ${claims(r.v, r.page) ? 'yes' : 'no'} |`);
out.push('');
const unclaimed2 = briefRows.filter((r) => !claims(r.v, r.page));
const resolved = (r: BriefRow): string => {
  const k = `ASS ${r.v.s.volume}:${r.page}`;
  const reading = SUMMA_PAGE_OFF[k] ?? `ASS:${r.v.s.volume}:${r.page}`;
  if (reading in ASS_READINGS) return `curated reading \`${reading}\`${SUMMA_PAGE_OFF[k] ? ' (the summa\'s page is a page off: the act opens on the next)' : ''}`;
  return NOT_CURATED[k] ?? '**unresolved**';
};
out.push('### Unclaimed brief rows and what became of each', '', `${unclaimed2.length} rows: ${unclaimed2.filter((r) => resolved(r).startsWith('curated')).length} are answered by a curated reading in \`ASS_READINGS\` (the page quoted, the act created later) and ${unclaimed2.filter((r) => !resolved(r).startsWith('curated')).length} are no papal act of the registry's, for the reason given.`, '');
out.push('| Volume | Page | Row | Resolution |', '|---|---:|---|---|');
for (const r of unclaimed2) out.push(`| ${label(r.v.s)} | ${r.page} | ${cell(clip(r.description, 70))} | ${cell(resolved(r))} |`);
out.push('');
out.push(`### Brief rows whose page the OCR leaves unreadable`, '', `${unread2.length} brief rows end in a page token \`normalisePage\` rejects (\`parseSummaUnreadBriefRows\`); they are closed there, not run into the next row, and listed here. ASS 40's Bonaventura a Barcinone (\`3st5\`, the act opens at p. 325) is curated as \`ASS:40:325\`; ASS 41's Barat (\`7$7\`, p. 757) is a scanned entry's page already.`, '');
out.push('| Volume | Heading | Row |', '|---|---|---|');
for (const r of unread2) out.push(`| ${label(r.v.s)} | ${cell(r.heading)} | ${cell(clip(r.description, 90))} |`);
out.push('');
const beatVols = loaded.filter((v) => beatBrief.some((r) => r.v === v));
out.push(`Beatification briefs among them, by volume: ${beatVols.length === 0 ? 'none' : beatVols.map((v) => `ASS ${v.s.volume} (${v.s.year}) ${beatBrief.filter((r) => r.v === v).length}`).join(', ')}. The earliest is ASS ${firstBeat}; ${volList(loaded.filter((v) => v.s.volume < firstBeat))} ${loaded.filter((v) => v.s.volume < firstBeat).length === 0 ? '' : 'list none'}. Volumes after it with none: ${volList(loaded.filter((v) => v.s.volume > firstBeat && !beatVols.includes(v)))}.`, '');

out.push("## 3. Saints' acts", '');
out.push(`${saints.length} entries name a beatification, a canonisation or decretal letters: the rows of section 2 and of the papal part that read \`beatific\`, \`canoniz\` or \`decretal\`, and the entries under BEATIFICATIONES and CANONIZATIONES in the *Index alphabeticus* of ${volList(loaded.filter((v) => (indexHeads.get(v.s.volume) ?? 0) > 0))}. The section 2 rows include those whose page the OCR leaves unreadable. ${claimed3} stand on a page a scanned entry claims and ${missed3} do not; ${unresolved3} have no readable page (the summa's or the index's page token is unreadable), so they are marked *page unresolved*, neither claimed nor missed. The Index alphabeticus also lists decrees of the Congregation of Rites, which are not papal acts: they are counted here so that the scanner's own pages can be told from them. The BEATIFICATIONES and CANONIZATIONES heads found: ${loaded.filter((v) => (indexHeads.get(v.s.volume) ?? 0) > 0).map((v) => `ASS ${v.s.volume} ${indexHeads.get(v.s.volume)}`).join(', ')}.`, '');
out.push('| Volume | Page | Where | Text | Claimed |', '|---|---:|---|---|---|');
for (const r of saints) out.push(`| ${label(r.v.s)} | ${r.page ?? '?'} | ${cell(r.where)} | ${cell(clip(r.text))} | ${saintMark(r)} |`);
out.push('');
process.stdout.write(out.join('\n'));
