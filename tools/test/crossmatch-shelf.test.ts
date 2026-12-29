import { describe, it, expect, vi } from 'vitest';
import { readFileSync } from 'node:fs';
import { HOMILY_SHELVES, loadHomilyShelves, parseHomilyShelf, type SkippedShelfItem } from '../src/crossmatch/shelf.js';
import { POPES } from '../src/mappings/index.js';

const jp1980 = () => parseHomilyShelf(
  readFileSync('tools/fixtures/john-paul-ii-homilies-1980.html', 'utf8'),
  'john-paul-ii', 'rp:ioannes-paulus-ii', '1980');

/** One synthetic shelf item; `href` is relative to a homilies documents folder. */
const one = (heading: string, href = 'hf_x.html') => parseHomilyShelf(
  `<div class="item"><h2><a href="/content/x/it/homilies/documents/${href}">${heading}</a></h2></div>`,
  'x', 'x', '1980')[0]!;

describe('parseHomilyShelf', () => {
  it('records an unlinked heading and an h2-less item in the skipped sink, silently', () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const skipped: SkippedShelfItem[] = [];
    const items = parseHomilyShelf(
      '<div class="item"><h2>Preghiera per i defunti (2 novembre 1987)</h2></div>'
      + '<div class="item"><p>Senza titolo</p></div>'
      + '<div class="item"><h2><a href="/content/x/it/homilies/documents/hf_x.html">Santa Messa</a></h2></div>',
      'x', 'x', '1987', skipped);
    expect(items.map((i) => i.title)).toEqual(['Santa Messa']);
    expect(skipped).toEqual([
      { pageSlug: 'x', year: '1987', reason: 'unlinked', text: 'Preghiera per i defunti (2 novembre 1987)' },
      { pageSlug: 'x', year: '1987', reason: 'no-heading', text: 'Senza titolo' },
    ]);
    expect(warn).not.toHaveBeenCalled();
    warn.mockRestore();
  });

  it('reads the leading date of a heading', () => {
    const item = jp1980().find((i) => i.title.startsWith('Santa Messa per i giovani a Belo Horizonte'))!;
    expect(item.headingDate).toBe('1980-07-01');
    expect(item.date).toBe('1980-07-01');
  });

  it('dates a heading that prints none by its URL', () => {
    const item = jp1980().find((i) => i.title === "Omelia nella Santa Messa all'arrivo a Brasilia")!;
    expect(item.headingDate).toBeNull();
    const [, y, m, d] = item.url.match(/_(\d{4})(\d{2})(\d{2})[_.]/)!;
    expect(item.slugDate).toBe(`${y}-${m}-${d}`);
    expect(item.date).toBe(item.slugDate);
  });

  it('reports an undated item, never drops it', () => {
    const item = one('Santa Messa nella Basilica Vaticana', 'messa.html');
    expect(item.date).toBeNull();
    expect(item.title).toBe('Santa Messa nella Basilica Vaticana');
  });

  // Every shape below is printed on the fetched shelves.
  it.each([
    ['26 gennaio 1964:Santa Messa', '1964-01-26', 'Santa Messa'],
    ['30 novembre 2008: Santa Messa', '2008-11-30', 'Santa Messa'],
    ['1° agosto 1969: Ordinazione', '1969-08-01', 'Ordinazione'],
    ['13 maggio 2012; Concelebrazione', '2012-05-13', 'Concelebrazione'],
    ['6 dicembre 1998 , Visita', '1998-12-06', 'Visita'],
    ['6 maggio 1983 Santa Messa', '1983-05-06', 'Santa Messa'],
    ['8 maggio1984, Messa', '1984-05-08', 'Messa'],
    ['31 dicembre de 1981, Te Deum', '1981-12-31', 'Te Deum'],
  ])('strips the leading date of %j', (heading, date, title) => {
    expect(one(heading)).toMatchObject({ headingDate: date, title });
  });

  it.each([
    ['Santa Messa nella Cena del Signore (13 aprile 2017)', '2017-04-13'],
    ['Santa Messa (Santa Cruz de la Sierra, 9 luglio 2015)', '2015-07-09'],
    ['Santa Messa nel "Landhauspark" (St. Pölten) (20 giugno 1998', '1998-06-20'],
    ['Messa Crismale, 16 aprile 1987', '1987-04-16'],
    ['Visita al Seminario Francese, 11 gennaio 1981, Papa Giovanni Paolo II', '1981-01-11'],
    ["Atto di venerazione, 8 dicembre 2012, Benedetto XVI", '2012-12-08'],
    ['Viaggio Apostolico in Irlanda: 29 settembre 1979, Santa Messa a Drogheda', '1979-09-29'],
  ])('reads the date of %j and keeps the heading whole', (heading, date) => {
    expect(one(heading)).toMatchObject({ headingDate: date, title: heading });
  });

  it('reads no date from one that only names another occasion', () => {
    const heading = "Anniversario dell'annuncio del 25 gennaio 1959 nella Basilica";
    expect(one(heading).headingDate).toBeNull();
  });

  it('reads a URL date that ends the file name, and none that is not YYYYMMDD', () => {
    expect(one('Messa', 'hf_p-vi_hom_19630815.html').slugDate).toBe('1963-08-15');
    expect(one('Messa', '19751109-omelia.html').slugDate).toBe('1975-11-09');
    expect(one('Messa', 'hf_jp-ii_hom_07121997.html').slugDate).toBeNull();
  });
});

describe('loadHomilyShelves', () => {
  const all = loadHomilyShelves();

  it('reads every homilies shelf', () => {
    for (const { pageSlug } of HOMILY_SHELVES) {
      expect(all.filter((i) => i.pageSlug === pageSlug).length, pageSlug).toBeGreaterThan(0);
    }
    for (const item of all) expect(item.url).toMatch(/^https:\/\/www\.vatican\.va\/content\//);
    const keys = all.map((i) => `${i.pageSlug}|${i.year}|${i.url}`);
    expect(new Set(keys).size).toBe(keys.length);
  });

  it('names each shelf by the issuer the registry gives that page', () => {
    for (const { pageSlug, issuerId } of HOMILY_SHELVES) {
      expect(POPES.find((p) => p.pageSlug === pageSlug)?.issuerId).toBe(issuerId);
    }
  });

  it('keeps the homilies out of the minting harvest', () => {
    for (const pope of POPES) {
      if (pope.era === 'shelf') expect(pope.shelves).not.toContain('homilies');
    }
  });
});
