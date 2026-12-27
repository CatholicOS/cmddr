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
  describe('a second word that cannot end a phrase (owner ruling 2026-12-23, AAS precedent)', () => {
    const cut = (opening: string) => assIncipit(entry(opening), {})?.incipit;
    it('ends at two words after any other second word: noun, verb, adjective, pronoun, possessive, particle, relative, demonstrative', () => {
      expect(cut('Neminem fugit rei privatae')).toBe('Neminem fugit');
      expect(cut('In suprema rei christianae procuratione')).toBe('In suprema');
      expect(cut('Cum Nobis nihil antiquius sit')).toBe('Cum Nobis');
      expect(cut('Ut te deligeremus, qui Nobis')).toBe('Ut te');
      expect(cut('Apostolici Nostri officii memores')).toBe('Apostolici Nostri');
      expect(cut('Omnium sane templorum')).toBe('Omnium sane');
      expect(cut('Ea, quae ad Nos retulisti')).toBe('Ea quae');
      expect(cut('Ex hac augusta Principis')).toBe('Ex hac');
      expect(cut('Cum, sicuti accepimus, pia')).toBe('Cum sicuti');
    });
    it('ends at two words after a preposition that follows its noun or stands as an adverb (inter, intra)', () => {
      expect(cut('Praeclara inter monumenta, quae')).toBe('Praeclara inter');
      expect(cut('Extat intra fines Parmensis')).toBe('Extat intra');
    });
    it('Latin: runs on past a preposition before its object, et / ac / atque, and non', () => {
      expect(cut('Quod e re catholica maxime')).toBe('Quod e re');
      expect(cut('Opus a Praeservatione Fidei, optimo')).toBe('Opus a Praeservatione');
      expect(cut('Quae in animis Christifidelium')).toBe('Quae in animis');
      expect(cut('Supplices ad Nos adhibuit preces')).toBe('Supplices ad Nos');
      expect(cut('Gratulationes et officia Cleri tui')).toBe('Gratulationes et officia');
      expect(cut('Praeclarum et sane grande opus')).toBe('Praeclarum et sane');
      expect(cut('Opera non minus cultu')).toBe('Opera non minus');
      // and on again while the next word is one too
      expect(cut('Non sine magna animi Nostri')).toBe('Non sine magna');
    });
    it('Latin: tells Dei from the Italian dei (the language is read from the opening)', () => {
      expect(openingLanguage(['Postquam', 'Dei', 'munere'])).toBe('la');
      expect(cut('Postquam Dei munere oecumenici')).toBe('Postquam Dei');
    });
    it('Italian: runs on past a preposition and an article, elided or not; stops after a noun or a pronoun', () => {
      expect(openingLanguage(['Fra', 'le', 'tante'])).toBe('it');
      expect(cut('Fra le tante dimostrazioni di affetto')).toBe('Fra le tante');
      expect(cut("Fra l' altre cure della Nostra")).toBe('Fra l altre');
      expect(cut('In mezzo alle ragioni di letizia')).toBe('In mezzo');
      expect(cut('Mentre Ci accingiamo a restaurare')).toBe('Mentre Ci');
    });
    it('French: runs on past a preposition and an article; stops after a pronoun', () => {
      expect(openingLanguage(['Nous', 'avons', 'appris'])).toBe('fr');
      expect(cut('Le moment est venu')).toBe('Le moment');
      expect(cut('Parmi les sollicitudes de la charge')).toBe('Parmi les sollicitudes');
      expect(cut('Avec une vive joie')).toBe('Avec une vive');
      expect(cut('Nous vous avons dit')).toBe('Nous vous');
    });
    it('stops at the last word of an opening that has no other', () => {
      expect(cut('Quod in')).toBe('Quod in');
    });
    it('takes the owner exception for ASS 36 (1903) 285 from its curated row', () => {
      expect(assIncipit(entry('Mentre Ci accingiamo a restaurare Turnan genere in', 36, 285))).toEqual({ incipit: 'Mentre Ci accingiamo', curated: true });
      expect(ASS_INCIPITS['ASS:36:285']!.citation).toMatch(/^Owner ruling 2026-12-23, following AAS vernacular precedent/);
      expect(Object.keys(ASS_INCIPITS)).toEqual(['ASS:36:285', 'ASS:37:359', 'ASS:37:433']);
    });
    it('runs an Italian copula on to its complement by the curated row for ASS 37 (1904) 359 (owner ruling 2026-12-27)', () => {
      expect(assIncipit(entry('Mi è ben grata la vostra presenza, o', 37, 358))).toEqual({ incipit: 'Mi è', curated: false });
      expect(assIncipit(entry('Mi è ben grata la vostra presenza, o', 37, 359))).toEqual({ incipit: 'Mi è ben grata', curated: true });
      expect(ASS_INCIPITS['ASS:37:359']!.citation).toMatch(/^Owner ruling 2026-12-27/);
    });
    it('runs an Italian auxiliary on to its participle by the curated row for ASS 37 (1904) 433, as the AAS index does', () => {
      expect(assIncipit(entry('Io avrei voluto ricevervi ad uno ad uno,', 37, 432))).toEqual({ incipit: 'Io avrei', curated: false });
      expect(assIncipit(entry('Io avrei voluto ricevervi ad uno ad uno,', 37, 433))).toEqual({ incipit: 'Io avrei voluto', curated: true });
    });
  });
  it('lets a curated row win', () => {
    const table = { 'ASS:9:99': { incipit: 'Ubi primum', citation: '"Litt. Apost. Ubi primum"' } };
    expect(assIncipit(entry('Quod aliud tempus', 9, 99), table)).toEqual({ incipit: 'Ubi primum', curated: true });
    expect(assIncipit(entry('Quod aliud tempus', 9, 98), table)?.curated).toBe(false);
  });
});
