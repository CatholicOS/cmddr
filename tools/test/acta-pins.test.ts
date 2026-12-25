import { describe, it, expect } from 'vitest';
import { indexPins, loadActaPins, pinKey, type ActaPin } from '../src/acta/pins.js';

describe('Acta pins', () => {
  it('pinKey names series, volume, part and page', () => {
    expect(pinKey({ series: 'AAS', volume: 9, part: 'I', page: 417 })).toBe('AAS:9-I:417');
    expect(pinKey({ series: 'ASS', volume: 20, page: 215 })).toBe('ASS:20:215');
  });

  it('indexPins groups two pins that share a reference under one key', () => {
    const acta = { series: 'AAS', volume: 65, year: 1973, page: 237 } as const;
    const pins: ActaPin[] = [
      { id: 'mag:a/x-1973', idStatus: 'minted', acta },
      { id: 'mag:a/y-1973', idStatus: 'minted', acta },
    ];
    expect(indexPins(pins).get('AAS:65:237')).toHaveLength(2);
  });

  it('the committed pin list is sorted by id, has no duplicate, and names only AAS or ASS', () => {
    const pins = loadActaPins();
    const ids = pins.map((p) => p.id);
    expect(ids).toEqual([...new Set(ids)].sort());
    for (const p of pins) expect(['AAS', 'ASS'], p.id).toContain(p.acta.series);
  });
});
