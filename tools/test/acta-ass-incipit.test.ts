import { describe, expect, it } from 'vitest';
import { assIncipit, openingLanguage } from '../src/acta/ass-incipit.js';
import { ASS_INCIPITS } from '../src/acta/curation.js';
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
  describe('the noun rule (owner ruling 2026-12-23, "Continue until we have a noun")', () => {
    const cut = (opening: string) => assIncipit(entry(opening), {})?.incipit;
    it('leaves two words when the second is not a function word: a noun, a verb, an adjective', () => {
      expect(cut('Neminem fugit rei privatae')).toBe('Neminem fugit');
      expect(cut('Ad cultum erga Immaculatam')).toBe('Ad cultum');
      expect(cut('In suprema rei christianae procuratione')).toBe('In suprema');
      expect(cut('In mezzo alle ragioni di letizia')).toBe('In mezzo');
      expect(cut('Non paghi di tributare per Noi')).toBe('Non paghi');
    });
    it('Latin: runs past a preposition, a conjunction, a pronoun or a particle to the next word', () => {
      expect(cut('Opus a Praeservatione Fidei, optimo')).toBe('Opus a Praeservatione');
      expect(cut('Quod e re catholica maxime')).toBe('Quod e re');
      expect(cut('Gratulationes et officia Cleri tui')).toBe('Gratulationes et officia');
      expect(cut('Solatio Nobis et oblectationi fuerunt')).toBe('Solatio Nobis et oblectationi');
      expect(cut('Salutare illud praeceptum, quod')).toBe('Salutare illud praeceptum');
      expect(cut('Synodus ipsa, e qua litteras')).toBe('Synodus ipsa e qua litteras');
      expect(cut('Opera non minus cultu')).toBe('Opera non minus');
    });
    it('Latin: tells Dei from the Italian dei (the language is read from the opening)', () => {
      expect(openingLanguage(['Postquam', 'Dei', 'munere'])).toBe('la');
      expect(cut('Postquam Dei munere oecumenici')).toBe('Postquam Dei');
    });
    it('Italian: runs past an article, an elided article and a pronoun', () => {
      expect(openingLanguage(['Fra', 'le', 'tante'])).toBe('it');
      expect(cut('Fra le tante dimostrazioni di affetto')).toBe('Fra le tante');
      expect(cut("Fra l' altre cure della Nostra")).toBe('Fra l altre');
      expect(cut('Mentre Ci accingiamo a restaurare')).toBe('Mentre Ci accingiamo');
    });
    it('French: runs past an article and a pronoun', () => {
      expect(openingLanguage(['Nous', 'avons', 'appris'])).toBe('fr');
      expect(cut('Le moment est venu')).toBe('Le moment');
      expect(cut('Parmi les sollicitudes de la charge')).toBe('Parmi les sollicitudes');
      expect(cut('Ce que vous Nous dites')).toBe('Ce que vous Nous dites');
    });
    it('stops at the last word of an opening that has no other', () => {
      expect(cut('Quod in')).toBe('Quod in');
    });
    it('carries the cut on to the noun by a curated row where the next word is not one (the four examples of the ruling)', () => {
      expect(assIncipit(entry('Fra le tante dimostrazioni di affetto alla Nostra', 36, 578))).toEqual({ incipit: 'Fra le tante dimostrazioni', curated: true });
      expect(assIncipit(entry('Opus a Praeservatione Fidei, optimo et', 38, 259))).toEqual({ incipit: 'Opus a Praeservatione', curated: false });
      expect(assIncipit(entry('Quod e re catholica maxime fore videbatur, Bengalae', 9, 449))).toEqual({ incipit: 'Quod e re', curated: false });
      expect(assIncipit(entry('In mezzo alle ragioni di letizia e di conforto che', 11, 99))).toEqual({ incipit: 'In mezzo', curated: false });
    });
    it('every curated row of the rule quotes the ruling and an opening its incipit begins', () => {
      const words = (s: string) => s.split(/\s+/).map((w) => w.replace(/^[^\p{L}\p{N}]+|[^\p{L}\p{N}]+$/gu, '')).filter((w) => w !== '');
      for (const [key, row] of Object.entries(ASS_INCIPITS)) {
        expect(row.citation.startsWith('Owner ruling 2026-12-23: continue until we have a noun. Opening: "'), key).toBe(true);
        const quoted = [...row.citation.matchAll(/"([^"]+)"/g)].map((m) => m[1]!);
        const inc = row.incipit.split(' ');
        expect(quoted.some((q) => words(q).slice(0, inc.length).join(' ') === row.incipit), key).toBe(true);
      }
    });
  });
  it('lets a curated row win', () => {
    const table = { 'ASS:9:99': { incipit: 'Ubi primum', citation: '"Litt. Apost. Ubi primum"' } };
    expect(assIncipit(entry('Quod aliud tempus', 9, 99), table)).toEqual({ incipit: 'Ubi primum', curated: true });
    expect(assIncipit(entry('Quod aliud tempus', 9, 98), table)?.curated).toBe(false);
  });
});
