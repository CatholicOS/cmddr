import { describe, expect, it } from 'vitest';
import { measure, CATEGORIES } from '../homilies-cross-match-report.js';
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
});
