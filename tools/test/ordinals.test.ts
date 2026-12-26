import { describe, it, expect } from 'vitest';
import { assignProvisionalOrdinals } from '../src/harvest/ordinals.js';
import type { DocumentRecord } from '../src/types.js';

/** A minimal synthetic provisional record, all sharing the same base (pre-ordinal) id
 *  unless overridden -- i.e. the same issuer/genre-slug/date collision group. */
const provisional = (over: Partial<DocumentRecord> = {}): DocumentRecord => ({
  id: 'mag:pius-x/letter-1905-06-14',
  title: 'Untitled',
  idStatus: 'provisional',
  genre: 'letter',
  issuerId: 'rp:pius-x',
  issuerType: 'pope',
  date: '1905-06-14',
  ...over,
});

describe('assignProvisionalOrdinals', () => {
  it('gives a group of two a dense, 1-based ordinal in title order', () => {
    const beta = provisional({ title: 'Beta document' });
    const alpha = provisional({ title: 'Alpha document' });
    assignProvisionalOrdinals([beta, alpha]);
    expect(alpha.id).toBe('mag:pius-x/letter-1905-06-14-1');
    expect(beta.id).toBe('mag:pius-x/letter-1905-06-14-2');
  });

  it('leaves a group of one with no ordinal at all', () => {
    const lone = provisional({ title: 'Only document' });
    assignProvisionalOrdinals([lone]);
    expect(lone.id).toBe('mag:pius-x/letter-1905-06-14');
  });

  it('is stable: the same records in a different initial array order get the same ids', () => {
    // Same collision group as the first test, constructed fresh so mutation from one
    // ordering cannot leak into the other, but fed in the opposite array order.
    const alpha1 = provisional({ title: 'Alpha document' });
    const beta1 = provisional({ title: 'Beta document' });
    assignProvisionalOrdinals([beta1, alpha1]);

    const alpha2 = provisional({ title: 'Alpha document' });
    const beta2 = provisional({ title: 'Beta document' });
    assignProvisionalOrdinals([alpha2, beta2]);

    expect(alpha1.id).toBe(alpha2.id);
    expect(beta1.id).toBe(beta2.id);
    expect(alpha1.id).toBe('mag:pius-x/letter-1905-06-14-1');
    expect(beta1.id).toBe('mag:pius-x/letter-1905-06-14-2');
  });

  it('does not touch a minted record sharing no id with any provisional group', () => {
    const minted = provisional({
      id: 'mag:pius-x/quanta-cura-1905', idStatus: 'minted', incipit: 'Quanta Cura',
    });
    assignProvisionalOrdinals([minted]);
    expect(minted.id).toBe('mag:pius-x/quanta-cura-1905');
  });

  it('groups only within the same base id, leaving an unrelated provisional group of one alone', () => {
    const a = provisional({ title: 'Beta document' });
    const b = provisional({ title: 'Alpha document' });
    const other = provisional({ id: 'mag:pius-x/brief-1911-06-28', date: '1911-06-28', title: 'Solo document' });
    assignProvisionalOrdinals([a, b, other]);
    expect(a.id).toBe('mag:pius-x/letter-1905-06-14-2');
    expect(b.id).toBe('mag:pius-x/letter-1905-06-14-1');
    expect(other.id).toBe('mag:pius-x/brief-1911-06-28');
  });

  it('is idempotent, and renumbers a group that has grown or shrunk since the last pass', () => {
    // The orchestrator runs the pass over the shelf records, then again after the
    // AAS-only records are appended: a record that already carries an ordinal is grouped
    // by its bare id, so the merged group is numbered densely and a record left alone
    // loses the ordinal it no longer needs.
    const beta = provisional({ title: 'Beta document' });
    const alpha = provisional({ title: 'Alpha document' });
    assignProvisionalOrdinals([beta, alpha]);
    assignProvisionalOrdinals([beta, alpha]);
    expect([alpha.id, beta.id]).toEqual(['mag:pius-x/letter-1905-06-14-1', 'mag:pius-x/letter-1905-06-14-2']);
    const aleph = provisional({ title: 'Aleph document' });
    assignProvisionalOrdinals([beta, alpha, aleph]);
    expect([aleph.id, alpha.id, beta.id]).toEqual([
      'mag:pius-x/letter-1905-06-14-1', 'mag:pius-x/letter-1905-06-14-2', 'mag:pius-x/letter-1905-06-14-3',
    ]);
    assignProvisionalOrdinals([beta]);
    expect(beta.id).toBe('mag:pius-x/letter-1905-06-14');
  });

  const prov = (id: string, title: string, o: { shelf: string; page?: number }): DocumentRecord => ({
    ...provisional({ id, title, date: id.slice(-10) }),
    source: { shelf: o.shelf },
    ...(o.page === undefined ? {} : { acta: { series: 'AAS' as const, volume: 40, year: 1948, page: o.page } }),
  } as DocumentRecord);
  const stem = 'mag:pius-xii/discourse-address-1948-01-08';

  it('numbers the Acta-born records of one stem by page, before shelf records', () => {
    const docs = [
      prov(stem, 'Zeta', { shelf: 'aas/1948', page: 80 }),
      prov(stem, 'Alpha', { shelf: 'aas/1948', page: 73 }),
      prov(stem, 'Beta', { shelf: 'speeches' }),
    ];
    assignProvisionalOrdinals(docs);
    expect(docs.map((d) => [d.title, d.id.split('-').pop()])).toEqual([['Zeta', '2'], ['Alpha', '1'], ['Beta', '3']]);
  });

  it('breaks a page tie by title, in codepoint order', () => {
    const docs = [
      prov(stem, '\u00c1d', { shelf: 'aas/1948', page: 5 }),
      prov(stem, 'Ad', { shelf: 'aas/1948', page: 5 }),
    ];
    assignProvisionalOrdinals(docs);
    expect(docs.map((d) => [d.title, d.id.split('-').pop()])).toEqual([['\u00c1d', '2'], ['Ad', '1']]);
  });

  it('leaves a group with no Acta-born record in title order, as before', () => {
    const docs = ['C', 'A', 'B'].map((t) => prov(stem, t, { shelf: 'speeches' }));
    assignProvisionalOrdinals(docs);
    expect(docs.map((d) => [d.title, d.id.split('-').pop()])).toEqual([['C', '3'], ['A', '1'], ['B', '2']]);
  });

  it('keeps a papal-bull group of Acta-born records in title order, whatever the pages', () => {
    const bull = 'mag:pius-xi/papal-bull-1934-02-26';
    const docs = [
      prov(bull, 'Zeta', { shelf: 'aas/1948', page: 10 }),
      prov(bull, 'Alpha', { shelf: 'aas/1948', page: 90 }),
    ];
    assignProvisionalOrdinals(docs);
    expect(docs.map((d) => [d.title, d.id.split('-').pop()])).toEqual([['Zeta', '2'], ['Alpha', '1']]);
  });
});
