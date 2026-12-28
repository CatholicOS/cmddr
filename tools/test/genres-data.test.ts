import { describe, it, expect } from 'vitest';
import { readFileSync } from 'node:fs';
import Ajv2020 from 'ajv/dist/2020.js';
import genreSchema from '../../schema/genre.schema.json' with { type: 'json' };
import { checkGenres, type GenreLike } from '../src/validate/invariants.js';

const genres = JSON.parse(readFileSync('data/genres.json', 'utf8')) as Array<Record<string, unknown>>;

describe('data/genres.json', () => {
  it('validates against genre.schema.json', () => {
    const ajv = new Ajv2020({ strict: false });
    const validate = ajv.compile(genreSchema);
    for (const g of genres) {
      const ok = validate(g);
      if (!ok) throw new Error(`${g.id}: ${JSON.stringify(validate.errors)}`);
      expect(ok).toBe(true);
    }
  });

  it('transcribes all twenty rows of README Table 1', () => {
    // #10: motu proprio is a characteristic of apostolic-letter, not a row; #15 adds
    // urbi-et-orbi; #4 adds message, placed after audience-catechesis and before urbi-et-orbi.
    // The brief, likewise, is a characteristic of apostolic-letter (in-forma-brevis), not a row.
    // The owner's ruling of 2026-12-27 adds angelus, a kind of prayer, after prayer.
    // The owner's ruling of 2026-12-28 on synod issuers adds synodal-document, before the bishop's rows; the
    // owner's ruling of the same day adds note (the Pope's *Nota* on another document), after urbi-et-orbi, and
    // another adds common-declaration (the joint declarations, filed under the Pope), after note.
    expect(genres).toHaveLength(20);
    expect(genres.map((g) => g.id)).toEqual([
      'constitution', 'decree', 'declaration', 'papal-bull', 'encyclical',
      'apostolic-exhortation', 'apostolic-letter', 'letter',
      'discourse-address', 'homily', 'prayer', 'angelus', 'audience-catechesis', 'message', 'urbi-et-orbi', 'note',
      'common-declaration', 'synodal-document', 'episcopal-pastoral-letter', 'episcopal-homily',
    ]);
  });

  it('caps the message at authentic-ordinary: one row for every occasion, not one per sub-shelf (#4)', () => {
    const row = genres.find((g) => g.id === 'message')!;
    expect(row).toBeDefined();
    // A synod's message to the People of God is a message too (the owner's ruling of 2026-12-28 on synod issuers).
    expect(row.issuerTypes).toEqual(['pope', 'synod']);
    expect(row.defaultScope).toBe('universal');
    expect(row.defaultRegister).toBe('authentic-ordinary');
    expect(row.ceiling).toBe('authentic-ordinary');
    expect(row.allowedCharacteristics).toBeUndefined();
    expect(row.description).toMatch(/World Day/);
  });

  it('allows characteristics only where README lists them', () => {
    const by = Object.fromEntries(genres.map((g) => [g.id as string, g]));
    expect(by['papal-bull']!.allowedCharacteristics)
      .toEqual(['apostolic-constitution', 'dogmatic-definition']);
    expect(by['apostolic-letter']!.allowedCharacteristics).toEqual(['in-forma-brevis', 'motu-proprio']);
    // The Angelus marker (owner, 2026-12-27): an address or a homily given with the Angelus or the Regina Caeli.
    expect(by['discourse-address']!.allowedCharacteristics).toEqual(['with-angelus']);
    expect(by['homily']!.allowedCharacteristics).toEqual(['with-angelus']);
    for (const g of genres) {
      if (['papal-bull', 'apostolic-letter', 'discourse-address', 'homily'].includes(g.id as string)) continue;
      expect(g.allowedCharacteristics, g.id as string).toBeUndefined();
    }
  });

  it('rejects an allowedCharacteristics entry outside the characteristics vocabulary', () => {
    const ajv = new Ajv2020({ strict: false });
    const validate = ajv.compile(genreSchema);
    const row = genres.find((g) => g.id === 'apostolic-letter')!;
    expect(validate({ ...row, allowedCharacteristics: ['motu-proprio', 'encyclical'] })).toBe(false);
    expect(validate({ ...row, allowedCharacteristics: ['motu-proprio', 'motu-proprio'] })).toBe(false);
  });

  it('files the Angelus / Regina Caeli as a kind of prayer, capped like prayer and the addresses (owner, 2026-12-27)', () => {
    const by = Object.fromEntries(genres.map((g) => [g.id as string, g]));
    const row = by['angelus']!;
    expect(row.label).toBe('Angelus / Regina Caeli');
    expect(row.broader).toBe('prayer');
    for (const k of ['issuerTypes', 'defaultScope', 'defaultRegister', 'ceiling'] as const) {
      expect(row[k], k).toEqual(by['prayer']![k]);
      expect(row[k], k).toEqual(by['discourse-address']![k]);
    }
    expect(row.allowedCharacteristics).toBeUndefined();
    expect(row.description).toMatch(/Regina Caeli/);
    expect(row.description).toMatch(/angelus shelf/);
    // No other row has a broader genre yet.
    expect(genres.filter((g) => g.broader !== undefined).map((g) => g.id)).toEqual(['angelus']);
  });

  it('caps Urbi et Orbi at authentic-ordinary: the blessing is the act, the address is assessed per statement (#15)', () => {
    const row = genres.find((g) => g.id === 'urbi-et-orbi')!;
    expect(row).toBeDefined();
    expect(row.issuerTypes).toEqual(['pope']);
    expect(row.defaultScope).toBe('universal');
    expect(row.defaultRegister).toBe('authentic-ordinary');
    expect(row.ceiling).toBe('authentic-ordinary');
    expect(row.description).toMatch(/blessing/i);
    expect(row.description).toMatch(/indulgence/i);
  });

  it('resolves every broader genre, with no cycle and no issuer type the broader genre lacks (invariant 27)', () => {
    expect(checkGenres(genres as unknown as GenreLike[])).toEqual([]);
  });

  it('takes broader as a genre id and nothing else', () => {
    const ajv = new Ajv2020({ strict: false });
    const validate = ajv.compile(genreSchema);
    const row = genres.find((g) => g.id === 'homily')!;
    expect(validate({ ...row, broader: 'prayer' })).toBe(true);
    expect(validate({ ...row, broader: 'Prayer' })).toBe(false);
    expect(validate({ ...row, broader: ['prayer'] })).toBe(false);
  });

  it('has unique ids', () => {
    expect(new Set(genres.map((g) => g.id)).size).toBe(genres.length);
  });

  it('keeps the conciliar ceiling at extraordinary and the encyclical ceiling below it', () => {
    const by = Object.fromEntries(genres.map((g) => [g.id as string, g]));
    expect(by['constitution']!.ceiling).toBe('extraordinary');
    expect(by['decree']!.ceiling).toBe('extraordinary');
    expect(by['declaration']!.ceiling).toBe('extraordinary');
    expect(by['encyclical']!.ceiling).toBe('ordinary-universal');
    expect(by['apostolic-letter']!.ceiling).toBe('ordinary-universal');
    expect(by['homily']!.ceiling).toBe('authentic-ordinary');
  });

  it('ranks the conciliar genres by presumptive weight', () => {
    const by = Object.fromEntries(genres.map((g) => [g.id as string, g]));
    expect(by['constitution']!.presumptiveWeight).toBeGreaterThan(
      by['decree']!.presumptiveWeight as number);
    expect(by['decree']!.presumptiveWeight).toBeGreaterThan(
      by['declaration']!.presumptiveWeight as number);
  });

  it('gives bishops local scope only', () => {
    for (const g of genres) {
      if ((g.issuerTypes as string[]).includes('bishop')) expect(g.defaultScope).toBe('local');
    }
  });

  it('presumes local scope for the papal letter and universal scope for every other papal genre', () => {
    // #11: on vatican.va's *Lettere* shelves the universally-addressed letter is the visible
    // minority, so `letter` alone among the papal genres leans local. `apostolic-letter` keeps
    // the universal presumption even though the genre spans local governance too.
    for (const g of genres) {
      if (!(g.issuerTypes as string[]).includes('pope')) continue;
      expect(g.defaultScope, g.id as string).toBe(g.id === 'letter' ? 'local' : 'universal');
    }
  });
});
