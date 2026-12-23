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
import { RING_RE, isCaps } from './src/acta/ass-headings.js';
import { DATUM_RE, PONTIFICATUS_RE, type AssScan } from './src/acta/ass.js';
import { ROW_END_RE, normalisePage, parseSummaPapalPart, splitColumns } from './src/acta/summa.js';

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
const BRIEF_RE = /^(?:Brev(?:e|ia)\b|Litterae\s+in\s+forma\s+[Bb]revis|Litterae\s+decretales)/i;
/** A dicastery or papal section heading of the summa: the caps lines that open `EX …`, `S. C. …`, `ACTA …`, `LITTERAE …`. */
const SECTION_HEAD_RE = /^\s*(?:EX\s|ACTA\s|S{1,2}\.\s?C|LITTERAE\b|SECRETARIA\b)/;
const rowKey = (description: string, page: number) => `${page}|${description}`;

/**
 * The rows of a summa under any section heading, as the papal-part parser reads them
 * (a row accumulates lines until one ends in a page token) but never stopping at a
 * dicastery heading: each row is kept with the caps heading last seen above it.
 */
function summaRowsUnderHeadings(summa: string): { heading: string; description: string; page: number }[] {
  const lines = summa.split('\f').flatMap(splitColumns);
  const out: { heading: string; description: string; page: number }[] = [];
  let heading = '(before any heading)';
  let acc: string[] = [];
  for (const raw of lines) {
    // A page token the OCR leaves a stray dash on (`ag- 133-`, ASS 38 (1905) 133).
    const line = raw.replace(/(\d)-\s*$/, '$1');
    if (line.trim() === '' || /^\s*ACTA\s+S\.\s*SEDIS,\s*VOL\./.test(line) || /^\s*(?:\d[\dOoiIl]{0,3}\s+)?(?:Index analyticus|SUMMA\.?\s+A[CGO]TO[RKT]?[UTJ]*M\.?)\s*(?:\d[\dOoiIl]{0,3})?\s*-?\s*$|^\s*\d[\dOoiIl]{0,3}\s*$/.test(line)) continue;
    const m = line.match(ROW_END_RE);
    if (!m && SECTION_HEAD_RE.test(line) && isCaps(line)) { heading = line.replace(/\s+/g, ' ').trim(); acc = []; continue; }
    acc.push(line.trim());
    if (!m) continue;
    const page = normalisePage(m[2]!);
    const description = acc.slice(0, -1).concat(m[1]!.trim()).join(' ').replace(/­\s*/g, '').replace(/\s*[.»>*·]+\s*$/, '').replace(/\s+/g, ' ').trim();
    acc = [];
    if (page !== null) out.push({ heading, description, page });
  }
  return out;
}

const papalKeys = new Map(loaded.map((v) => [v.s.key, new Set(parseSummaPapalPart(v.summa).rows.map((r) => rowKey(r.description, r.page)))]));
const briefRows: BriefRow[] = loaded.flatMap((v) =>
  summaRowsUnderHeadings(v.summa)
    .filter((r) => BRIEF_RE.test(r.description) && !papalKeys.get(v.s.key)!.has(rowKey(r.description, r.page)))
    .map((r) => ({ v, ...r })));
const claims = (v: Loaded, page: number | null) => page !== null && v.scan.entries.some((e) => e.page === page);

// ---- 3. Saints' acts -------------------------------------------------------------------

interface Saint { v: Loaded; where: string; text: string; page: number | null }
const SAINT_RE = /beatific|canoniz|decretal/i;
const saints: Saint[] = [];
const indexHeads = new Map<number, number>();
for (const r of briefRows) if (SAINT_RE.test(r.description)) saints.push({ v: r.v, where: `summa, ${r.heading}`, text: r.description, page: r.page });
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
const claimed3 = saints.filter((r) => claims(r.v, r.page)).length;
const beatBrief = briefRows.filter((r) => /beatific/i.test(r.description));
const firstBeat = Math.min(...beatBrief.map((r) => r.v.s.volume), 99);

out.push('# The ASS briefs the scan misses', '');
out.push('A measurement of what the *Acta Sanctae Sedis* scanner (`tools/src/acta/ass.ts`) does not yet find among the pope\'s briefs and saints\' acts, taken against the local volume store ' + span(loaded) + ' and the committed entries and summa fixtures. It changes no scanner behaviour; each later rule of phase 2c-iii quotes the count it drives down.', '');
out.push('*Claimed* in sections 2 and 3 means only that a scanned entry stands on the row\'s page of its volume; a page that carries several acts may be over-claimed.', '');
out.push('| Section | Total | Held / claimed | Missed |', '|---|---:|---:|---:|');
out.push(`| 1. Ring datelines in the store | ${total1} | ${held1} | ${total1 - held1} |`);
out.push(`| 2. Brief rows of the summa outside the papal part | ${briefRows.length} | ${claimed2} | ${briefRows.length - claimed2} |`);
out.push(`| 3. Saints' acts (summa rows and Index alphabeticus) | ${saints.length} | ${claimed3} | ${saints.length - claimed3} |`, '');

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
out.push(`${briefRows.length} rows of the summae, outside the papal part \`parseSummaPapalPart\` reads, begin \`Breve\`, \`Litterae in forma brevis\` or \`Litterae decretales\`; ${claimed2} stand on a page a scanned entry claims and ${briefRows.length - claimed2} do not. ${beatBrief.length} of them name a beatification.`, '');
out.push('A row is read as the papal-part parser reads one, but a row\'s heading is the last section heading before it in column-read order (`splitColumns` reads the left column, then the right), so a right-column row that continues from the previous page can carry the heading of the left column\'s last section.', '');
const byHeading = new Map<string, BriefRow[]>();
for (const r of briefRows) byHeading.set(r.heading, [...(byHeading.get(r.heading) ?? []), r]);
out.push('| Heading | Rows | Claimed |', '|---|---:|---:|');
for (const [h, rs] of [...byHeading].sort((a, b) => a[0].localeCompare(b[0]))) out.push(`| ${cell(h)} | ${rs.length} | ${rs.filter((r) => claims(r.v, r.page)).length} |`);
out.push('', '| Volume | Page | Heading | Row | Claimed |', '|---|---:|---|---|---|');
for (const r of briefRows) out.push(`| ${label(r.v.s)} | ${r.page} | ${cell(r.heading)} | ${cell(clip(r.description))} | ${claims(r.v, r.page) ? 'yes' : 'no'} |`);
out.push('');
const beatVols = loaded.filter((v) => beatBrief.some((r) => r.v === v));
out.push(`Beatification briefs among them, by volume: ${beatVols.length === 0 ? 'none' : beatVols.map((v) => `ASS ${v.s.volume} (${v.s.year}) ${beatBrief.filter((r) => r.v === v).length}`).join(', ')}. The earliest is ASS ${firstBeat}; ${volList(loaded.filter((v) => v.s.volume < firstBeat))} ${loaded.filter((v) => v.s.volume < firstBeat).length === 0 ? '' : 'list none'}. Volumes after it with none: ${volList(loaded.filter((v) => v.s.volume > firstBeat && !beatVols.includes(v)))}.`, '');

out.push("## 3. Saints' acts", '');
out.push(`${saints.length} entries name a beatification, a canonisation or decretal letters: the rows of section 2 and of the papal part that read \`beatific\`, \`canoniz\` or \`decretal\`, and the entries under BEATIFICATIONES and CANONIZATIONES in the *Index alphabeticus* of ${volList(loaded.filter((v) => (indexHeads.get(v.s.volume) ?? 0) > 0))}. ${claimed3} stand on a page a scanned entry claims and ${saints.length - claimed3} do not. The Index alphabeticus also lists decrees of the Congregation of Rites, which are not papal acts: they are counted here so that the scanner's own pages can be told from them. The BEATIFICATIONES and CANONIZATIONES heads found: ${loaded.filter((v) => (indexHeads.get(v.s.volume) ?? 0) > 0).map((v) => `ASS ${v.s.volume} ${indexHeads.get(v.s.volume)}`).join(', ')}.`, '');
out.push('| Volume | Page | Where | Text | Claimed |', '|---|---:|---|---|---|');
for (const r of saints) out.push(`| ${label(r.v.s)} | ${r.page ?? '?'} | ${cell(r.where)} | ${cell(clip(r.text))} | ${claims(r.v, r.page) ? 'yes' : 'no'} |`);
out.push('');
process.stdout.write(out.join('\n'));
