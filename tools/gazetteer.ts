/**
 * The gazetteer builder (places and journeys spec §5.1, §8; places phase 1 plan, Task 2). NEVER run by the
 * harvest: it alone writes data/gazetteer.json and data/gazetteer-review.json, and it alone may call the
 * network, through the cached client of tools/src/places/wikidata.ts.
 *
 * It reads every printed form the place reader gives (placesForEntries over the index fixtures, in index
 * order; and the forms of the lines naming two places, readPlaceForms, which resolveReading may collapse).
 * For each form:
 *
 * 1. a curated row (PLACE_ROWS) that names it gives a `reviewed` entry; the row's item is checked against
 *    Wikidata (its country, where Wikidata gives one, must be the row's);
 * 2. otherwise the evidence bar (decide): a name search for each nominative the form can stand for, in
 *    Latin, and for the form as printed; the form is `auto` only when exactly one candidate is a human
 *    settlement or a country, with one country (the qualifier's, where the line prints one), and bears a
 *    Latin label or alias equal to a nominative of the form, or failing that an English one equal to the form;
 * 3. anything else goes to the review queue, with its candidates: `ambiguous` (two or more pass) or
 *    `no-candidate`. A form there resolves to no place until a curated row names one.
 *
 * Output is sorted and deterministic. A second run finds every response in the cache and writes the same
 * bytes; `--offline` makes a missing response an error instead of a request.
 *
 * `--prune` deletes the cached responses no request of this run read (after a curated row or the bar changes).
 *
 * Usage: npm run gazetteer [-- --offline] [-- --prune]
 */
import { writeFileSync } from 'node:fs';
import { citeRef, loadActaIndexes } from './src/acta/join.js';
import { placeKey, placesForEntries, placeText, readPlaceForms } from './src/places/read.js';
import { PLACE_OVERRIDES, PLACE_QUALIFIERS, PLACE_ROWS, SHELF_NAME_ROWS } from './src/places/curation.js';
import { GAZETTEER_PATH, REVIEW_PATH, type GazetteerEntry, type ReviewItem } from './src/places/gazetteer.js';
import { decide, fold, FORMER_ROOTS, nominatives, SUGGESTION_LANGS, Wikidata, type Candidate } from './src/places/wikidata.js';
import { slugify } from './src/slug.js';
import type { ActaEntry } from './src/acta/index.js';

const offline = process.argv.includes('--offline');
const wd = new Wikidata(undefined, offline);

// Every printed form, with the number of readings and the first line that reads it.
const { parsed } = loadActaIndexes();
const all = [...parsed.values()].flatMap((p) => p.entries);
const readings = placesForEntries(all);
const forms = new Map<string, { readings: number; sample: string }>();
const sampleOf = (e: ActaEntry) => `${citeRef(e)}: ${placeText(e)}`;
for (const e of all) {
  const r = readings.get(placeKey(e));
  if (r === undefined) continue;
  const fs = r === 'two-places' ? readPlaceForms(placeText(e)).forms.map((f) => f.printed) : [r.printed];
  for (const f of fs) {
    const x = forms.get(f) ?? { readings: 0, sample: sampleOf(e) };
    x.readings++;
    forms.set(f, x);
  }
}

/** A form's head and the country its qualifier names: `Senae in Italia` → Senae, IT; `Iacobopoli Chiliae` → Iacobopoli, CL. */
function headOf(form: string): { head: string; country?: string } {
  const m = /^(.+?),?\s+in\s+(.+)$/u.exec(form);
  if (m && PLACE_QUALIFIERS[m[2]!]) return { head: m[1]!, country: PLACE_QUALIFIERS[m[2]!]!.country };
  const words = form.split(/\s+/u);
  const last = words[words.length - 1]!;
  if (words.length > 1 && PLACE_QUALIFIERS[last]) return { head: words.slice(0, -1).join(' '), country: PLACE_QUALIFIERS[last]!.country };
  return { head: form };
}

const placeSlug = (s: string) => slugify(s.replace(/['’]/gu, ''));

async function main(): Promise<void> {
  // Every name to look up: the nominatives of each uncurated form's head in Latin (and, for a reviewer, in
  // the suggestion languages), and the head as printed in English and `mul`.
  const curatedForms = new Set<string>();
  for (const row of PLACE_ROWS) for (const f of Object.keys(row.forms)) {
    if (curatedForms.has(f)) throw new Error(`${f}: named by two rows`);
    curatedForms.add(f);
  }
  const open = [...forms.keys()].filter((f) => !curatedForms.has(f)).sort();
  const namesOf = (form: string): Array<{ text: string; lang: string }> => {
    const { head } = headOf(form);
    const noms = nominatives(head);
    return [
      ...noms.map((text) => ({ text, lang: 'la' })),
      ...['en', 'mul'].map((lang) => ({ text: head, lang })),
      ...SUGGESTION_LANGS.flatMap((lang) => [...new Set([head, ...noms])].map((text) => ({ text, lang }))),
    ];
  };
  const found = await wd.lookup(open.flatMap(namesOf));
  const qidsOf = (form: string) => [...new Set(namesOf(form).flatMap((n) => [...(found.get(`${n.lang}:${n.text}`) ?? [])]))];
  const facts = await wd.facts([...new Set([...PLACE_ROWS.map((r) => r.wikidata), ...open.flatMap(qidsOf)])]);
  const allTypes = [...new Set([...facts.values()].flatMap((f) => f.types))];
  const placeTypes = await wd.placeTypes(allTypes);
  const formerTypes = await wd.placeTypes(allTypes, FORMER_ROOTS);
  const candidatesOf = (form: string): Candidate[] => {
    const names = namesOf(form);
    return qidsOf(form).sort().map((q) => {
      const f = facts.get(q) ?? { wikidata: q, label: q, description: '', types: [], countries: [], countryNames: {}, ownCode: false, dissolved: false };
      const by = (langs: readonly string[]) => [...new Set(names.filter((n) => langs.includes(n.lang) && found.get(`${n.lang}:${n.text}`)?.has(q)).map((n) => n.text))];
      return { ...f, la: by(['la']), en: by(['en', 'mul']), other: by(SUGGESTION_LANGS), settlement: f.types.some((t) => placeTypes.has(t) && !formerTypes.has(t)), former: f.dissolved || (f.types.some((t) => formerTypes.has(t)) && !f.types.some((t) => placeTypes.has(t) && !formerTypes.has(t))) };
    });
  };

  // 1. The curated rows, each item checked against Wikidata.
  const entries = new Map<string, GazetteerEntry>();
  const byQid = new Map<string, string>();
  for (const row of PLACE_ROWS) {
    const c = facts.get(row.wikidata);
    if (c === undefined || c.label === row.wikidata) throw new Error(`${row.id}: ${row.wikidata} is not a Wikidata item with a label`);
    if (row.country !== null && c.countries.length === 1 && c.countries[0] !== (row.wikidataCountry ?? row.country)) {
      throw new Error(`${row.id}: the row says ${row.country}, Wikidata says ${c.countries[0]} (${row.wikidata})`);
    }
    if (entries.has(row.id) || byQid.has(row.wikidata)) throw new Error(`${row.id}: a second row for ${entries.has(row.id) ? row.id : row.wikidata}`);
    entries.set(row.id, {
      wikidata: row.wikidata,
      label: row.label ?? c.label,
      country: row.country,
      ...(row.countries ? { countries: row.countries } : {}),
      ...(row.within ? { within: row.within } : {}),
      forms: Object.keys(row.forms).sort(),
      status: 'reviewed',
      ...(row.level ? { level: row.level } : {}),
      ...(row.note ? { note: row.note } : {}),
    });
    byQid.set(row.wikidata, row.id);
  }
  for (const row of PLACE_ROWS) if (row.within && !entries.has(row.within)) throw new Error(`${row.id}: within ${row.within}, no such entry`);

  // 2. The evidence bar, for every other form.
  const review: ReviewItem[] = [];
  const autos: Array<{ form: string; c: Candidate; by: string }> = [];
  for (const form of open) {
    const { head, country } = headOf(form);
    const candidates = candidatesOf(form);
    const d = decide(head, candidates, country);
    if (d.kind === 'auto') { autos.push({ form, c: d.candidate, by: d.by }); continue; }
    const noms = new Set(nominatives(head).map(fold));
    const matched = (c: Candidate): 'la' | 'en' | 'other' | undefined =>
      c.la.some((n) => noms.has(fold(n))) ? 'la' : c.en.some((n) => fold(n) === fold(head)) ? 'en' : c.other.length > 0 ? 'other' : undefined;
    // The candidates worth a reviewer's look: a settlement or country, or a name that matches.
    const shown = candidates.filter((c) => (c.settlement && !c.former) || matched(c) === 'la' || matched(c) === 'en')
      .sort((a, b) => Number(b.settlement && !b.former) - Number(a.settlement && !a.former) || Number(matched(b) !== undefined) - Number(matched(a) !== undefined) || a.wikidata.localeCompare(b.wikidata, 'en', { numeric: true }))
      .slice(0, 12);
    review.push({
      form,
      reason: d.kind === 'ambiguous' ? 'ambiguous' : 'no-candidate',
      readings: forms.get(form)!.readings,
      sample: forms.get(form)!.sample,
      candidates: shown.map((c) => ({
        wikidata: c.wikidata, label: c.label, description: c.description, countries: c.countries, settlement: c.settlement,
        ...(c.former ? { former: true as const } : {}),
        ...(matched(c) ? { matched: matched(c)! } : {}),
      })),
    });
  }

  // The auto entries: one per item; an item a curated row already holds takes the form into that entry.
  const slugCount = new Map<string, Set<string>>();
  for (const { c } of autos) slugCount.set(placeSlug(c.label), (slugCount.get(placeSlug(c.label)) ?? new Set()).add(c.wikidata));
  for (const [id, e] of entries) slugCount.set(id, (slugCount.get(id) ?? new Set()).add(e.wikidata));
  for (const { form, c, by } of autos) {
    const held = byQid.get(c.wikidata);
    if (held !== undefined) {
      const e = entries.get(held)!;
      e.forms = [...e.forms, form].sort();
      // The form the bar resolved, recorded on the entry it joined (a curated entry stays `reviewed`).
      e.note = `${e.note ?? ''}${e.note ? '; ' : ''}*${form}* by the evidence bar (${by === 'la' ? 'Latin' : 'English'} name)`;
      if (e.status !== 'auto') e.autoForms = [...(e.autoForms ?? []), form].sort();
      continue;
    }
    const base = placeSlug(c.label);
    const id = slugCount.get(base)!.size > 1 ? `${base}-${placeSlug(c.countryNames[c.countries[0]!] ?? c.countries[0]!)}` : base;
    if (entries.has(id)) throw new Error(`${id}: two items give this id (${entries.get(id)!.wikidata}, ${c.wikidata})`);
    entries.set(id, {
      wikidata: c.wikidata,
      label: c.label,
      country: c.countries[0]!,
      forms: [form],
      status: 'auto',
      ...(c.ownCode ? { level: 'country' as const } : {}),
      note: `the evidence bar: the one settlement or country whose ${by === 'la' ? 'Latin' : 'English'} name is that of *${form}*${c.description ? ` (Wikidata: ${c.description})` : ''}`,
    });
    byQid.set(c.wikidata, id);
  }
  // An override naming no entry is reported, and fails the gazetteer's test.
  for (const o of PLACE_OVERRIDES) if (!entries.has(o.place)) process.stderr.write(`gazetteer: override ${o.key} names ${o.place}, which no entry has\n`);

  // The names vatican.va's shelf titles may print: each item's Italian, English and language-neutral (`mul`) labels, and the curated rows.
  for (const id of Object.keys(SHELF_NAME_ROWS)) if (!entries.has(id)) throw new Error(`${id}: a shelf-name row, no such entry`);
  const labels = await wd.labelsOf([...entries.values()].map((e) => e.wikidata), ['it', 'en', 'mul']);
  for (const [id, e] of entries) {
    const names = [...new Set([...(labels.get(e.wikidata) ?? []), ...(SHELF_NAME_ROWS[id]?.names ?? [])])].sort();
    if (names.length > 0) e.shelfNames = names;
  }

  const sorted = Object.fromEntries([...entries].sort((a, b) => (a[0] < b[0] ? -1 : a[0] > b[0] ? 1 : 0)));
  writeFileSync(GAZETTEER_PATH, `${JSON.stringify(sorted, null, 2)}\n`);
  review.sort((a, b) => b.readings - a.readings || (a.form < b.form ? -1 : 1));
  writeFileSync(REVIEW_PATH, `${JSON.stringify({
    note: 'Generated by tools/gazetteer.ts: the printed forms the evidence bar did not resolve. A form here resolves to no place until a row of tools/src/places/curation.ts names one.',
    forms: review,
  }, null, 2)}\n`);
  const pruned = process.argv.includes('--prune') ? wd.prune() : 0;
  const auto = [...entries.values()].reduce((n, e) => n + (e.status === 'auto' ? e.forms.length : 0), 0);
  process.stderr.write(`gazetteer: ${entries.size} entries; ${forms.size} forms: ${curatedForms.size} curated, ${autos.length} auto (${auto} in auto entries), `
    + `${review.filter((r) => r.reason === 'ambiguous').length} ambiguous, ${review.filter((r) => r.reason === 'no-candidate').length} no candidate; `
    + `${wd.fetched} fetched, ${wd.cached} from the cache${pruned ? `, ${pruned} stale pruned` : ''}\n`);
}

await main();
