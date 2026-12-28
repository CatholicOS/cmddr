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

  it('releases exactly the held lines the owner has seen (R1: AAS 59 (1967) 593, AAS 63 (1971) 78): a new one surfaces in review', () => {
    expect(m.result.releasable.map((x) => curationKey(x.hold.entry)).sort()).toEqual(['1967:593', '1971:78']);
  });
});
