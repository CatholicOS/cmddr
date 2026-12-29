import { describe, expect, it } from 'vitest';
import { measure, render, CATEGORIES } from '../homilies-cross-match-report.js';
import { HOMILY_SHELVES, loadHomilyShelves } from '../src/crossmatch/shelf.js';
import { curationKey } from '../src/acta/curation.js';

describe('the homilies cross-match report', () => {
  const m = measure();

  it('accounts for every shelf item once', () => {
    const items = loadHomilyShelves();
    let total = 0;
    for (const { issuerId } of HOMILY_SHELVES) {
      const row = m.perPope.get(issuerId)!;
      const sum = CATEGORIES.reduce((n, c) => n + row[c], 0);
      expect(sum, issuerId).toBe(items.filter((i) => i.issuerId === issuerId).length);
      expect(row.read, issuerId).toBe(sum);
      total += sum;
    }
    expect(total).toBe(items.length);
  }, 120_000);

  it('finds no line left to release once the harvest has released AAS 59 (1967) 593 and AAS 63 (1971) 78 (R1; crossmatch-release.test.ts): a new one surfaces in review', () => {
    expect(m.result.releasable.map((x) => curationKey(x.hold.entry)).sort()).toEqual([]);
    // The two shelf items that corroborated them now join the records the release created.
    const joined = (url: string) => m.result.joins.find((j) => j.item.url === url)?.record.id;
    expect(joined('https://www.vatican.va/content/paul-vi/it/homilies/1967/documents/hf_p-vi_hom_19670513.html')).toBe('mag:paulus-vi/homily-1967-05-13');
    expect(joined('https://www.vatican.va/content/paul-vi/it/homilies/1970/documents/hf_p-vi_hom_19701204_hong-kong.html')).toBe('mag:paulus-vi/homily-1970-12-04-1');
  });

  it('lists in §3 each release the harvest made, with its Acta line, shelf title and page (spec §5.3; the review of PR #91)', () => {
    expect(m.released.map((x) => [curationKey(x.entry), x.recordId])).toEqual([
      ['1967:593', 'mag:paulus-vi/homily-1967-05-13'], ['1971:78', 'mag:paulus-vi/homily-1970-12-04-1'],
    ]);
    const out = render(m);
    const s3 = out.slice(out.indexOf('## 3.'), out.indexOf('## 4.'));
    expect(s3).toContain('### Released by the harvest');
    for (const [ref, line, url] of <[string, string, string][]>[
      ['AAS 59 (1967) 593', 'cum Sacrum Beatissimus Pater perageret', 'hf_p-vi_hom_19670513.html'],
      ['AAS 63 (1971) 78', 'qui Sacro a Summo Pontifice peracto intererant', 'hf_p-vi_hom_19701204_hong-kong.html'],
    ]) expect(s3).toMatch(new RegExp(`\\| ${ref.replace(/[()]/g, '\\$&')} \\|[^\\n]*${line}[^\\n]*${url}`));
  });

  it('joins with the harvest\'s release mapping, so each released item joins its record as the harvest joins it (single)', () => {
    for (const x of m.released) {
      const j = m.result.joins.find((y) => y.item === x.item);
      expect([j?.record.id, j?.by], x.recordId).toEqual([x.recordId, 'single']);
    }
  });

  it("lists the curated joins a day off in §6 as date disagreements settled for the Acta (spec §8.1)", () => {
    const out = render(m);
    const day = out.slice(out.indexOf('## 6. A day off'), out.indexOf('## 7.'));
    expect(day).toContain('### Joined a day off by a curated row');
    const settled = day.slice(day.indexOf('### Joined a day off by a curated row'));
    for (const [shelfDate, id, actaDate] of [
      ['1980-07-09', 'mag:ioannes-paulus-ii/homily-1980-07-08-2', '1980-07-08'],
      ['1983-03-06', 'mag:ioannes-paulus-ii/homily-1983-03-05', '1983-03-05'],
      ['1985-08-08', 'mag:ioannes-paulus-ii/homily-1985-08-09', '1985-08-09'],
    ]) expect(settled, id).toMatch(new RegExp(`\\| ${shelfDate} \\|[^\\n]*\\| \`${id}\` \\(${actaDate}\\)`));
  });

  it('joins by URL exactly the ten Consecrated Life homilies the homilies shelf files under the same file name (Review Focus 3)', () => {
    const byUrl = m.result.joins.filter((j) => j.by === 'url').map((j) => j.record.id).sort();
    expect(byUrl).toEqual([2014, 2015, 2016, 2017, 2018, 2020, 2021, 2022, 2024, 2025].map((y) => `mag:franciscus-i/world-day-for-consecrated-life-${y}`));
    // 2019: the homilies shelf's file is another name; the day's one homily joins it.
    expect(m.result.joins.find((j) => j.record.id === 'mag:franciscus-i/world-day-for-consecrated-life-2019')?.by).toBe('single');
    expect(m.applied).toEqual({ written: m.result.joins.length, placesAdded: 127 });
  });
});
