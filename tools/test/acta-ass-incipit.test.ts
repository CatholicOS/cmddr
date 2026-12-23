import { describe, expect, it } from 'vitest';
import { assIncipit } from '../src/acta/ass-incipit.js';
import type { AssEntry } from '../src/acta/ass.js';

const entry = (opening: string, volume = 1, page = 1): AssEntry => ({ series: 'ASS', volume, page, opening }) as unknown as AssEntry;

describe('assIncipit (ASS-born documents spec §4.1)', () => {
  it('takes the first two words of the opening', () => {
    expect(assIncipit(entry('Christiani nominis dum nullo quidem tempore acerrimi desunt'))).toEqual({ incipit: 'Christiani nominis', curated: false });
  });
  it('drops guillemets', () => {
    expect(assIncipit(entry('«Dei Filius et generis'))?.incipit).toBe('Dei Filius');
  });
  it('keeps an address as the text', () => {
    expect(assIncipit(entry('Dilectus filius Bonaventura Marrani'))?.incipit).toBe('Dilectus filius');
  });
  it('is null with fewer than two words', () => {
    expect(assIncipit(entry('Nunquam'))).toBeNull();
    expect(assIncipit(entry('  «» '))).toBeNull();
  });
  it('lets a curated row win', () => {
    const table = { 'ASS:9:99': { incipit: 'Ubi primum', citation: '"Litt. Apost. Ubi primum"' } };
    expect(assIncipit(entry('Quod aliud tempus', 9, 99), table)).toEqual({ incipit: 'Ubi primum', curated: true });
    expect(assIncipit(entry('Quod aliud tempus', 9, 98), table)?.curated).toBe(false);
  });
});
