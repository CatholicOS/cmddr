import { describe, it, expect } from 'vitest';
import { renderIssuerMd } from '../src/render/issuerMd.js';
import { renderGenreMd } from '../src/render/genreMd.js';
import { renderIndexMd } from '../src/render/indexMd.js';
import { renderKeywordMd } from '../src/render/keywordMd.js';
import { renderCountryMd, renderPlaceMd, groupByCountry, groupByPlace, countriesOf } from '../src/render/placeMd.js';
import { genreCell, placeCitation } from '../src/render/table.js';
import { COUNTRY_NAMES } from '../src/render/countries.js';
import { Gazetteer, loadGazetteer, type GazetteerEntry } from '../src/places/gazetteer.js';
import type { DocumentRecord } from '../src/types.js';

const docs: DocumentRecord[] = [
  { id: 'mag:leo-xiii/rerum-novarum-1891', title: 'Rerum Novarum', incipit: 'Rerum Novarum',
    idStatus: 'minted', genre: 'encyclical', issuerId: 'rp:leo-xiii', issuerType: 'pope',
    date: '1891-05-15' },
  { id: 'mag:leo-xiii/immortale-dei-1885', title: 'Immortale Dei', incipit: 'Immortale Dei',
    idStatus: 'minted', genre: 'encyclical', issuerId: 'rp:leo-xiii', issuerType: 'pope',
    date: '1885-11-01' },
];

const conciliar: DocumentRecord = {
  id: 'mag:vatican-i/pastor-aeternus-1870', title: 'Pastor Aeternus', incipit: 'Pastor Aeternus',
  idStatus: 'minted', genre: 'constitution', issuerId: 'oec:vatican-i',
  issuerType: 'ecumenical-council', promulgatedBy: 'rp:pius-ix', date: '1870-07-18',
};

const provisional: DocumentRecord = {
  id: 'mag:pius-xii/apostolic-letter-1958-08-11', title: 'Lettera Apostolica che proclama…',
  // incipit is optional on DocumentRecord and is omitted entirely for a provisional
  // record -- this is the shape the harvest actually emits (see toDocument.ts).
  idStatus: 'provisional', genre: 'apostolic-letter', issuerId: 'rp:pius-xii',
  issuerType: 'pope', date: '1958-08-11',
};

describe('renderIssuerMd', () => {
  const md = renderIssuerMd('leo-xiii', docs);

  it('omits the issuer column, which is constant in this view', () => {
    expect(md).toContain('| ID | Title | Incipit | Genre | Date | Promulgated by | Acta |');
    expect(md).not.toContain('| Issuer |');
  });

  it('emits one row per document, sorted chronologically', () => {
    expect(md.split('\n').filter((l) => l.startsWith('| `mag:'))).toHaveLength(2);
    expect(md.indexOf('immortale-dei')).toBeLessThan(md.indexOf('rerum-novarum'));
  });

  it('names the issuer and marks the file as generated', () => {
    expect(md).toContain('rp:leo-xiii');
    expect(md).toMatch(/generated/i);
  });

  it('shows the promulgator for a conciliar document', () => {
    expect(renderIssuerMd('vatican-i', [conciliar])).toContain('`rp:pius-ix`');
  });

  it('prints the AAS reference as the conventional short citation, and nothing without one', () => {
    const cited: DocumentRecord = {
      ...docs[0]!, id: 'mag:franciscus-i/laudate-deum-2023', title: 'Laudate Deum', incipit: 'Laudate Deum',
      genre: 'apostolic-exhortation', issuerId: 'rp:franciscus-i', date: '2023-10-04',
      acta: { series: 'AAS', volume: 115, year: 2023, page: 1041 },
    };
    const out = renderIssuerMd('francis-i', [cited]);
    expect(out).toContain('| 2023-10-04 |  | AAS 115 (2023) 1041 |');
    expect(renderGenreMd('apostolic-exhortation', [cited])).toContain('| AAS 115 (2023) 1041 |');
    expect(md.split('\n').filter((l) => l.startsWith('| `mag:')).every((l) => l.endsWith('|  |'))).toBe(true);
  });
});

describe('renderGenreMd', () => {
  const md = renderGenreMd('encyclical', docs);

  it('omits the genre column, which is constant in this view', () => {
    expect(md).toContain('| ID | Title | Incipit | Issuer | Date | Promulgated by | Acta |');
    expect(md).not.toContain('| Genre |');
  });

  it('shows the issuer, which varies in this view', () => {
    expect(md).toContain('`rp:leo-xiii`');
  });

  it('titles the unmapped page for a null genre', () => {
    const un = renderGenreMd(null, [{ ...docs[0]!, genre: null, sourceGenreLabel: 'Editto' }]);
    expect(un).toMatch(/unmapped/i);
    expect(un).toContain('Editto');
  });
});

describe('genre views through broader (the Angelus genre, 2026-12-27)', () => {
  const prayer: DocumentRecord = {
    id: 'mag:ioannes-xxiii/prayer-1961-09-29', title: 'Piccolo saggio', idStatus: 'provisional', genre: 'prayer',
    issuerId: 'rp:ioannes-xxiii', issuerType: 'pope', date: '1961-09-29',
  };
  const angelus = (date: string): DocumentRecord => ({
    id: `mag:ioannes-xxiii/angelus-${date}`, title: 'Post recitatas preces', idStatus: 'provisional', genre: 'angelus',
    issuerId: 'rp:ioannes-xxiii', issuerType: 'pope', date,
  });
  const all = [prayer, angelus('1962-10-28'), angelus('1962-12-25')];
  const genres = [{ id: 'prayer' }, { id: 'angelus', broader: 'prayer' }, { id: 'encyclical' }];

  it('lists the narrower genres on the broader genre\'s page, with their counts and the total, its own table unchanged', () => {
    const md = renderGenreMd('prayer', [prayer], undefined, genres, all);
    expect(md).toContain('1 documents.');
    expect(md).toContain('Narrower genres: [`angelus`](angelus.md) (2 documents). With them, 3 documents are of genre `prayer`.');
    expect(md).not.toContain('angelus-1962-10-28');
  });

  it('names the broader genre on the narrower genre\'s page', () => {
    const md = renderGenreMd('angelus', all.slice(1), undefined, genres, all);
    expect(md).toContain('A kind of [`prayer`](prayer.md) (its `broader` genre).');
    expect(md).not.toContain('Narrower genres');
  });

  it('says nothing of broader or narrower genres for a genre with neither, or without the genre rows', () => {
    expect(renderGenreMd('encyclical', docs, undefined, genres, [...all, ...docs])).not.toMatch(/Narrower|A kind of/);
    expect(renderGenreMd('prayer', [prayer])).not.toMatch(/Narrower|A kind of/);
  });

  it('counts the narrower genres in the broader genre\'s row of the index, and marks the narrower row', () => {
    const md = renderIndexMd([...all, ...docs], undefined, genres);
    expect(md).toContain('| [`prayer`](documents/by-genre/prayer.md) | 1 (3 with narrower genres) | 1961-09-29 – 1961-09-29 |');
    expect(md).toContain('| [`angelus`](documents/by-genre/angelus.md) (kind of `prayer`) | 2 | 1962-10-28 – 1962-12-25 |');
    expect(md).toContain('| [`encyclical`](documents/by-genre/encyclical.md) | 2 |');
  });

  it('gives a broader genre with no documents of its own a row, counting its narrower genres', () => {
    const md = renderIndexMd([...all.slice(1), ...docs], undefined, [...genres, { id: 'letter' }]);
    expect(md).toContain('| [`prayer`](documents/by-genre/prayer.md) | 0 (2 with narrower genres) |  |'); // the date range, as in every row, is of its own documents
    expect(md).not.toContain('documents/by-genre/letter.md'); // no documents, no narrower genre: no row
  });
});

describe('renderKeywordMd', () => {
  const tagged: DocumentRecord = {
    id: 'mag:ioannes-paulus-ii/usbekistaniae-2005', title: 'Usbekistaniae', incipit: 'Usbekistaniae',
    idStatus: 'minted', genre: 'papal-bull', issuerId: 'rp:ioannes-paulus-ii', issuerType: 'pope',
    date: '2005-04-01', keywords: ['circumscription-erection'],
  };
  const md = renderKeywordMd('circumscription-erection', [tagged]);

  it('shows issuer and genre, both of which vary in this view', () => {
    expect(md).toContain('| ID | Title | Incipit | Genre | Issuer | Date |');
  });

  it('names the keyword and marks the file as generated', () => {
    expect(md).toContain('circumscription-erection');
    expect(md).toMatch(/generated/i);
  });

  it('carries the same authority disclaimer the schema gives the keyword field', () => {
    expect(md).toMatch(/makes no claim about.*authority/i);
  });

  it('emits one row per document, sorted chronologically', () => {
    const other: DocumentRecord = {
      ...tagged, id: 'mag:ioannes-paulus-ii/gambomensis-2000', incipit: 'Gambomensis',
      date: '2000-01-01',
    };
    const two = renderKeywordMd('circumscription-erection', [tagged, other]);
    expect(two.indexOf('gambomensis')).toBeLessThan(two.indexOf('usbekistaniae'));
  });
});

describe('both views', () => {
  it('marks a provisional id with a dagger and footnotes it', () => {
    for (const md of [renderIssuerMd('pius-xii', [provisional]), renderGenreMd('apostolic-letter', [provisional])]) {
      expect(md).toContain('`mag:pius-xii/apostolic-letter-1958-08-11` †');
      expect(md).toMatch(/† .*provisional/i);
    }
  });

  it('leaves the incipit cell empty for a provisional record', () => {
    const row = renderIssuerMd('pius-xii', [provisional])
      .split('\n').find((l) => l.startsWith('| `mag:'))!;
    expect(row.split('|')[3]!.trim()).toBe('');
  });

  it('escapes a pipe in scraped text so it cannot break the table', () => {
    const piped = { ...docs[0]!, title: 'A | B', incipit: 'A | B' };
    expect(renderIssuerMd('leo-xiii', [piped])).toContain('A \\| B');
  });
});

describe('renderIndexMd', () => {
  const md = renderIndexMd([...docs, conciliar, provisional]);

  it('counts documents per issuer and links the view', () => {
    expect(md).toContain('[`rp:leo-xiii`](documents/by-issuer/leo-xiii.md)');
    expect(md).toContain('[`oec:vatican-i`](documents/by-issuer/vatican-i.md)');
    expect(md).toMatch(/rp:leo-xiii.*\| 2 \|/);
  });

  it('gives each issuer its date range', () => {
    expect(md).toContain('1885-11-01 – 1891-05-15');
  });

  it('labels a synod as a synod, a council as conciliar (PR #88 review)', () => {
    const synodal: DocumentRecord = {
      id: 'mag:synodus-episcopi-test-1971/de-sacerdotio-ministeriali-1971', title: 'De sacerdotio ministeriali',
      incipit: 'De sacerdotio ministeriali', idStatus: 'minted', genre: 'synodal-document',
      issuerId: 'syn:synodus-episcopi-test-1971', issuerType: 'synod', date: '1971-11-30',
    };
    const withSynod = renderIndexMd([...docs, conciliar, synodal]);
    expect(withSynod).toMatch(/`syn:synodus-episcopi-test-1971`.*\| — \(synod\) \|/);
    expect(withSynod).not.toMatch(/`syn:synodus-episcopi-test-1971`.*conciliar/);
    expect(withSynod).toMatch(/`oec:vatican-i`.*\| — \(conciliar\) \|/);
  });

  it('counts documents per genre and links the view', () => {
    expect(md).toContain('[`encyclical`](documents/by-genre/encyclical.md)');
    expect(md).toContain('[`constitution`](documents/by-genre/constitution.md)');
    expect(md).toMatch(/encyclical.*\| 2 \|/);
  });

  it('reports the total and the provisional share', () => {
    expect(md).toContain('4 documents');
    expect(md).toMatch(/1 .*provisional/i);
  });

  it('states the provisional count plainly when there are none, instead of explaining a mechanism for zero', () => {
    const none = renderIndexMd(docs);
    expect(none).toContain('2 documents');
    expect(none).toMatch(/none of which carry a provisional identifier/i);
    expect(none).not.toMatch(/genre-and-date based/);
  });

  it('states coverage, naming what is deliberately absent', () => {
    expect(md).toMatch(/## Coverage/);
    expect(md).toMatch(/speeches|occasional/i);
  });

  it('names the councils vatican.va does not publish', () => {
    expect(md).toMatch(/nineteen/);
    expect(md).toMatch(/Councils before 1870/);
  });

  it('counts John XXIII among the year-partitioned letters shelves', () => {
    // His letters shelf is year-partitioned (1958-1963) and unharvested, like Benedict
    // XV's and Paul VI's onward; the note used to begin at Benedict XV.
    expect(md).toMatch(/John XXIII, Benedict XV, and Paul VI onward/);
  });

  it('omits the By keyword section entirely when no document carries a keyword', () => {
    expect(md).not.toMatch(/## By keyword/);
  });

  it('adds a By keyword section, linking the view, only when a document carries one', () => {
    const keyworded: DocumentRecord = {
      ...docs[0]!, id: 'mag:ioannes-paulus-ii/usbekistaniae-2005', issuerId: 'rp:ioannes-paulus-ii',
      date: '2005-04-01', keywords: ['circumscription-erection'],
    };
    const withKw = renderIndexMd([...docs, keyworded]);
    expect(withKw).toMatch(/## By keyword/);
    expect(withKw).toContain('[`circumscription-erection`](documents/by-keyword/circumscription-erection.md)');
    expect(withKw).toMatch(/circumscription-erection.*\| 1 \|/);
  });

  it('marks an issuer with AAS-only documents in the shelves column and counts them in Coverage, from the data', () => {
    const born: DocumentRecord = {
      ...docs[0]!, id: 'mag:franciscus-i/ius-nativum-2023', title: 'Ius nativum. De patrimonio Sedis Apostolicae',
      incipit: 'Ius nativum', issuerId: 'rp:franciscus-i', date: '2023-02-20', genre: 'apostolic-letter',
      source: { url: null, shelf: 'aas/2023', retrieved: '2026-09-12' },
      acta: { series: 'AAS', volume: 115, year: 2023, page: 263 },
    };
    const withBorn = renderIndexMd([...docs, born]);
    expect(withBorn).toMatch(/rp:franciscus-i.*; AAS index 2023–2023 \(1 AAS-only\) \|/);
    expect(withBorn).toMatch(/1 documents are created from the annual \*Acta Apostolicae Sedis\* index/);
    const none = renderIndexMd(docs);
    expect(none).not.toMatch(/AAS-only\)/);
    expect(none).toMatch(/No document is yet created from the \*Acta Apostolicae Sedis\* index/);
  });

  it('counts the homilies and addresses created from the Acta in Coverage, with their span and their places, from the data', () => {
    const homily: DocumentRecord = {
      ...docs[0]!, id: 'mag:ioannes-paulus-ii/homily-1979-01-28', title: 'Homilia', incipit: undefined, idStatus: 'provisional',
      genre: 'homily', issuerId: 'rp:ioannes-paulus-ii', date: '1979-01-28',
      source: { url: null, shelf: 'aas/1979', retrieved: '2026-09-12' },
      acta: { series: 'AAS', volume: 71, year: 1979, page: 200 },
      place: { id: 'puebla', printed: 'Pueblae', source: 'aas-index' },
    };
    const md = renderIndexMd([...docs, homily]);
    expect(md).toMatch(/1 is created from the AAS index, 1979-01-28 – 1979-01-28/);
    expect(md).toMatch(/1 homily or address carries the `place` its/);
    expect(md).toMatch(/index \(1979–1979\)/);
    expect(md).toContain('1 `homily`');
    expect(md).not.toMatch(/2015–2024|waits for that harvest/);
    expect(md).toMatch(/the \*Acta\* print\s+are in the registry nonetheless, wherever the creator can evidence them: 1 is created/);
    expect(md).toMatch(/an entry the creator holds is listed in the join reports\. The acts/);
    expect(md).toMatch(/the acts the \*Acta\* print wherever the creator\s+can evidence them\. Deliberately absent/);
    expect(renderIndexMd(docs)).not.toMatch(/the \*Acta\* print\s+are in the registry/);
  });

  it('reports the remaining candidate count in Coverage, generated from the data', () => {
    // A toponym-shaped apostolic constitution of a pope whose headings are not textually
    // tagged, and which carries no keyword yet, is exactly what the harvest itself flags
    // as an unconfirmed candidate (keywords.ts, isErectionCandidate) -- the same shape here.
    const candidate: DocumentRecord = {
      ...docs[0]!, id: 'mag:ioannes-paulus-ii/gambomensis-2000', title: 'Gambomensis',
      incipit: 'Gambomensis', issuerId: 'rp:ioannes-paulus-ii', date: '2000-01-01',
      characteristics: ['apostolic-constitution'],
      source: { url: null, shelf: 'apost_constitutions', languages: [], retrieved: '2026-09-07' },
    };
    const withCandidate = renderIndexMd([...docs, candidate]);
    expect(withCandidate).toMatch(/1 apostolic constitution.*still await adjudication/is);
    // The bold lead is generated with the count, so the bullet cannot contradict itself.
    expect(withCandidate).toContain('**Circumscription curation is incomplete.**');
    expect(withCandidate).not.toContain('curation is complete');
    const none = renderIndexMd(docs);
    expect(none).toMatch(/every candidate has been adjudicated/i);
    expect(none).toContain('**Circumscription curation is complete.**');
    expect(none).not.toContain('incomplete');
  });

  it('reports the circumscription queue as finished rather than naming a number', () => {
    expect(md).toMatch(/every candidate has been adjudicated/i);
    expect(md).not.toMatch(/have not yet been confirmed/);
  });

  it('groups by the issuer local part shared with the file tree, not the full issuerId, ' +
    'so two issuers filing under the same local part collapse into one row for one file', () => {
    const sharedLocalA: DocumentRecord = {
      ...docs[0]!, id: 'mag:shared-local/doc-a-1900', issuerId: 'rp:shared-local',
      issuerType: 'pope', date: '1900-01-01',
    };
    const sharedLocalB: DocumentRecord = {
      ...docs[0]!, id: 'mag:shared-local/doc-b-1901', issuerId: 'oec:shared-local',
      issuerType: 'ecumenical-council', date: '1901-01-01',
    };
    const merged = renderIndexMd([sharedLocalA, sharedLocalB]);
    const rows = merged.split('\n')
      .filter((l) => l.includes('documents/by-issuer/shared-local.md'));
    expect(rows).toHaveLength(1);
    expect(rows[0]).toMatch(/\| 2 \|/);
  });
});

describe('the place views (places and journeys spec §5.4)', () => {
  const entry = (wikidata: string, label: string, country: string | null, extra: Partial<GazetteerEntry> = {}): GazetteerEntry =>
    ({ wikidata, label, country, forms: [], status: 'reviewed', ...extra });
  const g = new Gazetteer([
    ['puebla', entry('Q125293', 'Puebla', 'MX')],
    ['mexico-city', entry('Q1489', 'Mexico City', 'MX')],
    // A site whose country is given only by the place it lies within: the country page reaches it through `within`.
    ['basilica-of-guadalupe', entry('Q1069012', 'Basilica of Our Lady of Guadalupe', null, { within: 'mexico-city' })],
    ['czestochowa', entry('Q102317', 'Częstochowa', 'PL')],
    ['jerusalem', entry('Q1218', 'Jerusalem', null, { countries: ['IL', 'PS'] })],
  ]);
  const homily = (id: string, date: string, place: DocumentRecord['place']): DocumentRecord => ({
    id: `mag:ioannes-paulus-ii/${id}`, title: 'Homilia', idStatus: 'provisional', genre: 'homily',
    issuerId: 'rp:ioannes-paulus-ii', issuerType: 'pope', date, place,
  });
  const puebla = homily('homily-1979-01-28', '1979-01-28', { id: 'puebla', printed: 'Pueblae', source: 'aas-index', venue: 'in seminario Palafoxiano' });
  const guadalupe = homily('homily-1979-01-27', '1979-01-27', { id: 'basilica-of-guadalupe', printed: 'in Basilica Guadalupensi', source: 'aas-index' });
  const near = { ...homily('discourse-address-1979-01-29', '1979-01-29', { id: 'mexico-city', printed: 'Mexicopolim', source: 'aas-index', near: true }), genre: 'discourse-address' };
  const carried = homily('discourse-address-1979-06-04', '1979-06-04', { id: 'czestochowa', printed: 'Clari Montis', source: 'aas-index', carried: true });
  const jerusalem = homily('homily-2000-03-26', '2000-03-26', { id: 'jerusalem', printed: 'Hierosolymis', source: 'aas-index' });
  const unplaced = homily('homily-1979-10-01', '1979-10-01', undefined);
  const all = [puebla, guadalupe, near, carried, jerusalem, unplaced];

  it('cites a placed act with the gazetteer label, at it or near it (spec §5.4: *Homily at Puebla, 28 January 1979*)', () => {
    expect(placeCitation(puebla, g)).toBe('Homily at Puebla, 28 January 1979');
    expect(placeCitation(near, g)).toBe('Address near Mexico City, 29 January 1979');
    expect(placeCitation(unplaced, g)).toBeNull();
    // The Angelus genre (2026-12-27): *Angelus at Puebla*.
    expect(placeCitation({ ...puebla, genre: 'angelus' }, g)).toBe('Angelus at Puebla, 28 January 1979');
  });

  it('names the Angelus an address or a homily was given with (with-angelus, owner 2026-12-27)', () => {
    const marked = { ...puebla, characteristics: ['with-angelus'] };
    expect(placeCitation(marked, g)).toBe('Homily with the Angelus at Puebla, 28 January 1979');
    expect(genreCell(marked)).toBe('homily (with the Angelus)');
    expect(genreCell(puebla)).toBe('homily');
  });

  it('cites an act at a country or a region with *in*, not *at* (*Address in Malta*)', () => {
    const levels = new Map<string, GazetteerEntry>([
      ['malta', entry('Q233', 'Malta', 'MT', { level: 'country' })],
      ['aosta-valley', entry('Q1222', 'Aosta Valley', 'IT', { level: 'region' })],
    ]);
    const malta = { ...homily('discourse-address-1990-05-25', '1990-05-25', { id: 'malta', printed: 'in Melitensi insula', source: 'aas-index' }), genre: 'discourse-address' };
    const aosta = homily('homily-1986-09-07', '1986-09-07', { id: 'aosta-valley', printed: 'In Valle Augustana', source: 'aas-index' });
    expect(placeCitation(malta, levels)).toBe('Address in Malta, 25 May 1990');
    expect(placeCitation(aosta, levels)).toBe('Homily in Aosta Valley, 7 September 1986');
    // *near* still wins: the line read the place after *apud*.
    expect(placeCitation({ ...malta, place: { ...malta.place!, near: true } }, levels)).toBe('Address near Malta, 25 May 1990');
  });

  it('puts the citation, with the gazetteer label, in the Place column of a placed record, with its venue after it', () => {
    const md = renderIssuerMd('ioannes-paulus-ii', all, g);
    expect(md).toContain('| ID | Title | Incipit | Genre | Date | Promulgated by | Acta | Place |');
    const row = md.split('\n').find((l) => l.includes('homily-1979-01-28'))!;
    expect(row.endsWith('| *Homily at [Puebla](../../places/by-place/puebla.md), 28 January 1979*, in seminario Palafoxiano |')).toBe(true);
    expect(renderGenreMd('homily', all, g)).toContain('[Puebla](../../places/by-place/puebla.md)');
    // A record without a place leaves the cell empty.
    expect(md.split('\n').find((l) => l.includes('homily-1979-10-01'))!.endsWith('|  |')).toBe(true);
  });

  it('shows no Place column where no record of the view carries a place, or without the gazetteer', () => {
    expect(renderIssuerMd('leo-xiii', docs, g)).not.toContain('Place |');
    expect(renderIssuerMd('ioannes-paulus-ii', all)).not.toContain('Place |');
  });

  it('shows a place read after apud as near it, and marks a carried place unobtrusively, with its footnote', () => {
    const md = renderIssuerMd('ioannes-paulus-ii', all, g);
    expect(md).toContain('| *Address near [Mexico City](../../places/by-place/mexico-city.md), 29 January 1979* |');
    expect(md).toContain('| *Homily at [Częstochowa](../../places/by-place/czestochowa.md), 4 June 1979* ‡ |');
    expect(md).toMatch(/‡ A carried place/);
    expect(renderIssuerMd('ioannes-paulus-ii', [puebla], g)).not.toContain('‡');
  });

  it('lists a record on its country\'s page, and the acts at a site within a place there (through `within`)', () => {
    const byCountry = groupByCountry(all, g);
    expect([...byCountry.keys()].sort()).toEqual(['IL', 'MX', 'PL', 'PS']);
    const mx = renderCountryMd('MX', byCountry.get('MX')!, g);
    expect(mx).toContain('# Homilies and addresses given in Mexico (`MX`)');
    expect(mx).toContain('homily-1979-01-28');
    expect(mx).toContain('homily-1979-01-27');
    expect(mx).toContain('discourse-address-1979-01-29');
    expect(mx).not.toContain('czestochowa');
    expect(mx).toContain('| [Basilica of Our Lady of Guadalupe](../by-place/basilica-of-guadalupe.md) | [Mexico City](../by-place/mexico-city.md) | 1 |');
    // A place counts the acts at its sites too: Mexico City holds the basilica's act and its own.
    expect(mx).toContain('| [Mexico City](../by-place/mexico-city.md) |  | 2 |');
    expect(mx).toContain('3 documents at 3 places.');
    expect(renderCountryMd('PL', groupByCountry(all, g).get('PL')!, g)).toContain('1 document at 1 place.');
    expect(renderPlaceMd('puebla', [puebla], g)).toContain('\n1 document.\n');
    expect(mx.indexOf('homily-1979-01-27')).toBeLessThan(mx.indexOf('homily-1979-01-28'));
  });

  it('lists a place in no single country (Jerusalem) on the page of each, and says so', () => {
    expect(countriesOf(g, 'jerusalem')).toEqual(['IL', 'PS']);
    const byCountry = groupByCountry(all, g);
    for (const cc of ['IL', 'PS']) {
      const md = renderCountryMd(cc, byCountry.get(cc)!, g);
      expect(md).toContain('homily-2000-03-26');
      expect(md).toContain('Jerusalem lies in no single country: its acts are listed on the page of each of [Israel](IL.md) and [Palestine](PS.md)');
    }
  });

  it('gives a site its own page, and lists its acts on the page of the place it lies within', () => {
    const byPlace = groupByPlace(all, g);
    const site = renderPlaceMd('basilica-of-guadalupe', byPlace.get('basilica-of-guadalupe')!, g);
    expect(site).toContain('# Homilies and addresses given at Basilica of Our Lady of Guadalupe');
    expect(site).toContain('homily-1979-01-27');
    expect(site).toContain('- Within: [Mexico City](mexico-city.md)');
    expect(site).toContain('- Country: [Mexico](../by-country/MX.md) (`MX`)');
    expect(site).toContain('*in Basilica Guadalupensi*');
    const city = renderPlaceMd('mexico-city', byPlace.get('mexico-city')!, g);
    expect(city).toContain('homily-1979-01-27');
    expect(city).toContain('discourse-address-1979-01-29');
    expect(city).toContain('- Sites within it: [Basilica of Our Lady of Guadalupe](basilica-of-guadalupe.md)');
    expect(city).toContain('- Wikidata: [Q1489](https://www.wikidata.org/wiki/Q1489)');
    expect(byPlace.has('puebla')).toBe(true);
    expect([...byPlace.values()].flat()).not.toContain(unplaced);
  });

  it('links each country from the index, counting its documents, only where a document carries a place', () => {
    const md = renderIndexMd(all, g);
    expect(md).toMatch(/## By country/);
    expect(md).toContain('| [Mexico](places/by-country/MX.md) (`MX`) | 3 | 3 |');
    expect(md).toContain('| [Poland](places/by-country/PL.md) (`PL`) | 1 | 1 |');
    expect(md).toMatch(/Jerusalem lies in no single country and is counted under each of `IL` and `PS`/);
    expect(md.indexOf('(`IL`)')).toBeLessThan(md.indexOf('(`MX`)'));
    expect(renderIndexMd(docs, g)).not.toMatch(/## By country/);
    expect(renderIndexMd(all)).not.toMatch(/## By country/);
  });

  it('names every country the gazetteer gives', () => {
    for (const [id, e] of loadGazetteer()) {
      for (const c of e.country !== null ? [e.country] : e.countries ?? []) expect(COUNTRY_NAMES[c], `${id}: ${c}`).toBeDefined();
    }
  });

  it('gives every site of the gazetteer its within\'s country (St Peter\'s in VA, the Lateran in IT: ruling 2)', () => {
    const real = loadGazetteer();
    expect(countriesOf(real, 'st-peters-basilica')).toEqual(['VA']);
    expect(countriesOf(real, 'lateran-basilica')).toEqual(['IT']);
    for (const [id, e] of real) if (e.within !== undefined && e.country !== null) expect(countriesOf(real, id), id).toEqual([e.country]);
  });
});
