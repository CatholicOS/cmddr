# Places and Apostolic journeys — design

Status: approved by the owner, 2026-12-26.

## 1. Intent

The registry is structured data with intelligence about the whole Magisterium. A homily or an address is given somewhere, and on a journey it is one stop of an itinerary. The owner wants the place to do three things (ruling of 2026-12-26):

1. **be searchable**: every homily given in Poland, every address in Mexico City, every act of the 1979 journey;
2. **appear in the citation**: *Homily at Puebla, 28 January 1979, AAS 71 (1979) 182*;
3. **tell apart two acts of one day in different cities**: two addresses of 2 June 1979, one in Warsaw and one in Gniezno.

Each journey is also recorded in its own right: its destinations, its dates and its itinerary.

## 2. Goals, non-goals, anti-goals

**Goals**

- A `place` on every homily and discourse-address whose place a source states. It quotes the place as the source prints it, and it resolves to a gazetteer entry.
- A gazetteer, `data/gazetteer.json`. Each entry gives a Wikidata item, an English label, the modern country (ISO 3166-1 alpha-2) and a review status. It is the same shape the Martyrology repository (crmedr) uses, so that a later shared gazetteer can merge the two by Wikidata item.
- A journeys vocabulary, `data/journeys.json`, in the manner of `data/series.json`. Each journey records its pope, its dates, its stops (gazetteer places, in order, with dates) and its vatican.va page. Each act given on a journey carries the journey's id.
- The registry renders the place in the citation, and offers search by country, by place and by journey.

**Non-goals (this round)**

- The place of signing (*Datum Romae apud S. Petrum*) of letters and constitutions. It is another role, with another source, and a later round.
- Venues below the city (a cathedral, an airport, a shrine). They are kept as printed text only (§5.2), with no gazetteer entry.
- A map interface.
- The shared CatholicOS gazetteer (option C). This round builds the entries C would hold.

**Anti-goals**

- A place guessed from a journey's itinerary when no source names it for that act. A wrong place is worse than none.
- A harvest that calls Wikidata. The harvest must stay deterministic and offline. Resolution is a separate, reviewed step that writes committed files.
- A journey ordinal computed by the registry. Neither the John Paul II pages nor Francis's on vatican.va number the journeys. An ordinal is recorded only where a source prints one.

## 3. Constraints

- **Ids.** Ids are drafts. Adding `place` and `journey` changes no id (the owner's ruling, §7.3).
- **Precedence.** The AAS is the authority, and vatican.va corroborates. Where the two name different places for one act, the act is held for review, in the manner of #81.
- **Evidence.** Every value quotes its source: the index line, the store page with line numbers, or the vatican.va link text.
- **Determinism.** The same inputs give the same `data/`. A liveness test guards every curated row.
- **Records from before PR #80.** They gain `place` and `journey` only from the vatican.va journey pages (§4.2), an addition, never a change of an existing field.

## 4. Sources

### 4.1 The AAS index, *Itinera Apostolica*

The index's journey lines name the place in Latin, in a few set forms:

- *In urbe Puebla habita homilia*;
- *Mexicopoli habitae allocutiones* (locative);
- *Statio Dominicopoli, in Reipublicae Dominicanae urbe principe*;
- *Ad … in …*.

A small reader extracts the place phrase from the line's own words, the way `itineraClass` reads the act's kind. The heading of the journey (*Ex habitis dum Summus Pontifex Asiam et Oceaniam peragrat…*) names the journey. The homilies and allocutions under *Homiliae* and *Allocutiones* name a place less often. Where they do, the same reader applies.

### 4.2 vatican.va's journey pages

- **John Paul II.** A year page lists the journeys at `/content/john-paul-ii/en/travels/{year}/travels.index.html`. Each journey page (`…/travels/{year}/travels/documents/trav_{slug}-{year}.html`) is a list of links to the very `hf_jp-ii_hom_…` and `hf_jp-ii_spe_…` texts the homily and speech shelves hold. Each link's text gives place and date: *Homily in Warsaw (June 2, 1979)*.
- **Francis.** The year pages split `inside.index.html` (Italy) from `outside.index.html` (abroad). A journey page carries a title with the destination and dates, and a timetable that links to event pages. Whether those event pages link the `hf_` texts is to be measured in the first task.
- **Other popes.** Benedict XVI and Paul VI are to be measured in the same task.

These pages give the journey itself (title, dates, destinations), its membership (which shelf texts belong to it) and the place of each linked text. They need a new fetcher and fixture, `tools/fixtures/travels/`, as the shelves have.

### 4.3 vatican.va text titles

Many shelf titles carry the place (*Santa Messa nella Cattedrale di Sydney*). They are a fallback where the journey page gives no place.

## 5. The data

### 5.1 `data/gazetteer.json`

Keyed by a cmddr place id: a slug of the English label, with a disambiguating suffix where two places share a label (`santiago-chile`).

```json
"puebla": {
  "wikidata": "Q125293",
  "label": "Puebla",
  "country": "MX",
  "forms": ["Puebla", "in urbe Puebla", "Puebla de los Angeles"],
  "status": "reviewed"
}
```

- `status` is `auto` (passed the evidence bar), `reviewed` (decided by a person) or `unresolved`. These are the Martyrology's values.
- `forms` lists every printed form the sources give, so that a form resolves to one place.
- Forms awaiting review sit in `data/gazetteer-review.json` and resolve to no place until reviewed.
- A form that names two places stays unresolved and its acts are held, never guessed.

### 5.2 The `place` field of a document

```json
"place": {
  "id": "puebla",
  "printed": "In urbe Puebla",
  "source": "aas-index",
  "venue": "in aëroportu"
}
```

- `source` is one of `aas-index`, `aas-store`, `vatican-va-journey`, `vatican-va-title` or `curated`.
- `venue` is optional printed text.
- One place per act. An act whose sources name two places, such as a message read in one city and broadcast to another, takes the place where it was given. If that is unclear, it is held.
- Like `acta` and `series`, `place` is never authority-bearing.

### 5.3 `data/journeys.json` and the `journey` field

```json
"ioannes-paulus-ii/journey-1979-poland": {
  "pope": "ioannes-paulus-ii",
  "title": "Poland 1979",
  "start": "1979-06-02",
  "end": "1979-06-10",
  "scope": "abroad",
  "stops": [{ "place": "warsaw", "from": "1979-06-02", "to": "1979-06-03" }],
  "url": "https://www.vatican.va/content/john-paul-ii/en/travels/1979/travels/documents/trav_poland-1979.html",
  "aas": { "volume": 71, "year": 1979, "heading": "…" }
}
```

- The id has the form `{pope}/journey-{start-year}-{slug of the main destination}`.
- `scope` is `abroad` or `italy`. Journeys within Italy are included, since vatican.va lists them.
- A document carries `journey: "<id>"` when the journey page links it, or when its AAS entry stands under that journey's index lines.
- A schema invariant: an act's date lies between its journey's `start` and `end`, and its place is one of the journey's stops.

### 5.4 The registry

- The citation renders the gazetteer label: *Homily at Puebla, 28 January 1979*.
- Index pages are added by country, by place and by journey.
- The printed form appears on the document page.

## 6. Approaches

| | Approach | Trade-off |
|---|---|---|
| **A** | cmddr's own gazetteer and journeys vocabulary, in the Martyrology's shape (**chosen by the owner**) | Keeps the printed forms and the review status in the repository, with search by country offline. It builds the entries a shared gazetteer would hold, so merging them later is a merge, not a rewrite. |
| B | A Wikidata item on each record, and nothing more | The least work, but it loses the printed form and the review status, and country search would depend on calls to Wikidata. |
| C | A gazetteer shared with crmedr | The right end state, but it needs a new repository and a migration first. |

## 7. The owner's rulings (2026-12-26, "Let's go with your pick")

1. **Order.** First the places from the AAS index. Then the vatican.va cross-match the owner planned, which gives each record its url. Then the journeys from vatican.va's journey pages, which reach records through those urls. This spec covers the first and third steps; the cross-match has its own spec.
2. **Every homily and address gets a place where a source states one, Rome and the Vatican included.** The place follows where the site lies: St Peter's Basilica and the Apostolic Palace are in Vatican City (`VA`); the Lateran, St Mary Major and St Paul's Outside the Walls are in Rome (`IT`), their extraterritorial status notwithstanding; Castel Gandolfo is its own place (`IT`). The vatican.va title (§4.3) is a source for these acts, not only a fallback within journeys.
3. **The place does not enter the id.** Same-day acts keep their ordinals (`-1`, `-2`), and the `place` field tells them apart. `place` is purely additive and blocks nothing downstream.

## 7a. Calls made in drafting (the owner may overrule)

- **Annotate, not create.** This round adds `place` and `journey` to records the registry already has. It does not harvest vatican.va texts the registry lacks. Today almost every homily and address is AAS-born and carries no vatican.va url, so a journey page's links can only reach records through the vatican.va cross-match the owner already planned ("then we'll cross match with vatican.va so we have a url too"). The AAS gives places to the journey acts in the first task; journey membership from vatican.va waits for the cross-match (§7.1).
- **A place printed for a group carries to the lines under it.** The AAS often names the place once, on a lead line ("Mexicopoli habitae allocutiones…"), and lists the acts below it with ditto marks. The place carries down until a line names another place or the journey's next dated stop, exactly as a dated line dates its dittos. A carried place is marked `carried: true` so it can be audited. This is the source stating the place, not a guess from the itinerary.
- **What a place is.**
  - A gazetteer entry is the most specific place the source names that has a Wikidata item: a settlement (Puebla, Częstochowa) or a named site (Jasna Góra, Fatima, Knock). A site carries `within`, its municipality.
  - A reading that names only a region or country ("in Nigeria") gives a place at that level, which is less specific but still searchable by country.
  - Below that, a cathedral or an airport, the text stays as `venue`.
  - "Two different places" (§3) means two entries neither of which lies `within` the other. Fatima against Ourém is not a conflict.
- **Jerusalem and places in no single country** follow crmedr: `country: null` and `countries: ["IL", "PS"]`.
- **Stops.** A journey's stops are the places of its acts, in date order, marked derived, plus any printed itinerary (Francis's timetables, the AAS heading). The invariant checks only that an act's date lies within the journey. A journey may exist with only an AAS heading and no url. Where the AAS heading groups the trips differently from vatican.va, the AAS governs the grouping, and the difference is reported.
- **The registry.** This round adds a place column and generated `by-country`, `by-place` and `by-journey` pages to the Markdown registry. A JSON export for a frontend comes later.

## 8. Left to the builder

- The extraction rule for Latin place phrases, measured against every journey line, with its blast radius reported.
- The Wikidata resolution tool: an evidence bar (label, country, type city or town), run offline into committed files, as crmedr's `build_gazetteer.py` does.
- The order of the tasks. A sensible order: measure the sources; then the gazetteer and the place field from the AAS index; then the journeys from vatican.va; then the registry rendering.
- Every curated row quotes its source and has a liveness test, as elsewhere.
