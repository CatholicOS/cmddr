import { readFileSync, writeFileSync, readdirSync, mkdirSync, rmSync, existsSync } from 'node:fs';
import { renderIssuerMd, type SynodRow } from './issuerMd.js';
import { renderGenreMd, narrowerGenres, type GenreRow } from './genreMd.js';
import { renderKeywordMd } from './keywordMd.js';
import { renderIndexMd, genreFile } from './indexMd.js';
import { renderCountryMd, renderPlaceMd, groupByCountry, groupByPlace } from './placeMd.js';
import { loadGazetteer } from '../places/gazetteer.js';
import { issuerLocalPart } from '../ids.js';
import type { DocumentRecord } from '../types.js';

const g = loadGazetteer();
// The genre rows, for the views' broader and narrower genres (`broader`, invariant 27).
const genres = JSON.parse(readFileSync('data/genres.json', 'utf8')) as GenreRow[];
// The synods (data/synods.json), whose rows head their issuer views.
const synods = JSON.parse(readFileSync('data/synods.json', 'utf8')) as SynodRow[];
const docs: DocumentRecord[] = readdirSync('data/documents')
  .filter((f) => f.endsWith('.json'))
  .flatMap((f) => JSON.parse(readFileSync(`data/documents/${f}`, 'utf8')) as DocumentRecord[]);

// Every view is rendered before the old ones are removed: an issuer id this renderer cannot read
// (issuerLocalPart throws) or any other failure stops it with the committed views intact, not
// half-deleted (PR #88's review).
const byIssuer = new Map<string, DocumentRecord[]>();
const byGenre = new Map<string | null, DocumentRecord[]>();
const byKeyword = new Map<string, DocumentRecord[]>();
for (const d of docs) {
  const i = issuerLocalPart(d.issuerId);
  byIssuer.set(i, [...(byIssuer.get(i) ?? []), d]);
  byGenre.set(d.genre, [...(byGenre.get(d.genre) ?? []), d]);
  for (const k of d.keywords ?? []) byKeyword.set(k, [...(byKeyword.get(k) ?? []), d]);
}
// A broader genre with documents only in its narrower genres still gets its view, which lists them.
for (const r of genres) {
  if (!byGenre.has(r.id) && narrowerGenres(r.id, genres).some((n) => byGenre.has(n))) byGenre.set(r.id, []);
}
const byCountry = groupByCountry(docs, g);
const byPlace = groupByPlace(docs, g);
const files: [string, string][] = [
  ...[...byIssuer].map(([issuer, ds]): [string, string] => [`registry/documents/by-issuer/${issuer}.md`, renderIssuerMd(issuer, ds, g, synods)]),
  ...[...byGenre].map(([genre, ds]): [string, string] => [`registry/documents/by-genre/${genreFile(genre)}.md`, renderGenreMd(genre, ds, g, genres, docs)]),
  ...[...byKeyword].map(([keyword, ds]): [string, string] => [`registry/documents/by-keyword/${keyword}.md`, renderKeywordMd(keyword, ds)]),
  ...[...byCountry].map(([cc, ds]): [string, string] => [`registry/places/by-country/${cc}.md`, renderCountryMd(cc, ds, g)]),
  ...[...byPlace].map(([id, ds]): [string, string] => [`registry/places/by-place/${id}.md`, renderPlaceMd(id, ds, g)]),
  ['registry/documents.md', renderIndexMd(docs, g, genres)],
];

// Regenerate the tree from scratch so a view for a removed issuer, genre or keyword cannot linger.
if (existsSync('registry/documents')) rmSync('registry/documents', { recursive: true });
mkdirSync('registry/documents/by-issuer', { recursive: true });
mkdirSync('registry/documents/by-genre', { recursive: true });
mkdirSync('registry/documents/by-keyword', { recursive: true });
if (existsSync('registry/places')) rmSync('registry/places', { recursive: true });
mkdirSync('registry/places/by-country', { recursive: true });
mkdirSync('registry/places/by-place', { recursive: true });
for (const [path, content] of files) writeFileSync(path, content);

console.log(
  `registry/documents.md + ${byIssuer.size} issuer, ${byGenre.size} genre and ${byKeyword.size} `
  + `keyword views: ${docs.length} documents; registry/places: ${byCountry.size} country and ${byPlace.size} place views`,
);
