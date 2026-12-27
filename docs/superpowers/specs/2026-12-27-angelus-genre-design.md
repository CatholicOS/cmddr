# The Angelus genre — design

Date: 2026-12-27. Branch `feat/angelus-genre`.

## 1. Rulings (owner, 2026-12-27, verbatim)

- "Yes let's create an Angelus genre"
- "Angelus can be a subtype of prayer"
- "Yes, own genre with `broader: "prayer"`"
- On Paul VI's *Credo of the People of God* (then `mag:paulus-vi/credo-del-popolo-di-dio-1968`): "if vatican.va shelves it with
  the apostolic letters, leave it there". Its genre stays as it was. Its incipit, title and shelves change by the second
  rulings (§7).

Second rulings (owner, PR #86, 2026-12-27), as the coordinator relayed them:

- Manama, 6 November 2022: "even if the vatican website only shelves it under speeches, it should be also recorded as
  Angelus". The AAS heading is *Occursus Precis et Salutatio Angelica*, a prayer meeting with the Angelus.
- Bologna, 1 October 2017: "is both a meeting and an Angelus, according to the entry in AAS 109 (2017) 1102".
- Loreto, 25 March 2019: "the source makes it evident that the speech was given for the recitation of the Angelus".
- The Credo: "Paul VI's "Credo del popolo di Dio" indeed identifies itself in the sources as an Apostolic Letter in the
  form of motu proprio; it carries the title "Solemni Hac Liturgia"; the Vatican website also shelves it under
  "homilies"… Do we have all of this recorded in the item: title, genre, form, dual shelving?"

## 2. `broader`

An optional field on a genre row (`schema/genre.schema.json`, `data/genres.json`) naming the genre it is a kind of.
Invariant 27 (`checkGenres`, `tools/src/validate/invariants.ts`; SCHEMA.md) requires three things. The named genre must
exist. Following `broader` must never come back to the starting genre. Every issuer type of the genre must also be one of
the broader genre's. `broader` is taxonomy only. No document invariant reads it, and it passes no register, ceiling or
scope down to the narrower row.

## 3. `angelus`

`{ "id": "angelus", "label": "Angelus / Regina Caeli", "broader": "prayer", "issuerTypes": ["pope"], "defaultScope":
"universal", "defaultRegister": "authentic-ordinary", "ceiling": "authentic-ordinary" }`. These values are the same as
`prayer`'s, and the same as those of the other papal address genres (`discourse-address`, `homily`,
`audience-catechesis`, `message`, `urbi-et-orbi`). None of these genres can host a definition, and an Angelus address is
no more formal than any of them. The genre is placed after `prayer` in the rows and in README Table 1. Its description
covers the address given with the *Angelus Domini*, or with the *Regina Caeli* in Eastertide. It notes that the act's own
text decides, whatever the vatican.va shelf.

These acts were addresses before the genre existed, and the index gives them places. So `angelus` joins `PLACE_GENRES`
(invariant 26), and its place citation reads *Angelus at …*. Ordinal ordering (`PAGE_ORDERED_GENRES`) is not extended:
the rule for genres other than homily and address is still pending, and no `angelus` group has two members. Bologna's
Angelus takes no place, because the reader does not read *in Platea Maiore Bononiae* (§7).

## 4. Re-filing

The re-filing goes through `ACTA_CREATE_AS` (`tools/src/acta/curation.ts`), the creator's existing way to give an entry a
class other than its heading's. There are eleven rows: eight from the first rulings and three from the second. Each one
quotes its index line. The second rulings' rows also quote the store's text of the act, and every row quotes the
vatican.va page. `CreateAsRow.genre` now also allows `angelus`.

**The rule** (the second rulings): when the act's own text shows an Angelus or a Regina Caeli, the act is `angelus`,
whatever the vatican.va shelf. The text can show it in the AAS heading or index line (*Salutatio Angelica*, *recitat
orationem « Angelus »*), or in the act's closing words (*ora ci uniamo insieme nella preghiera dell'Angelus*). Where the
shelf agrees, it corroborates the text. It does not decide.

A row now applies only to the entry whose line carries its quote (`createAsRow`, `address.ts`). At AAS 109 (2017) 1082
the index lists the Cartagena Angelus twice: once under *Allocutiones* and once under the journeys. The row quotes the
first. The journeys twin stays held as `listed-twice`. All the earlier rows quote their own entries, so none of them
changes.

Candidates that were not re-filed, because their text shows no Angelus or they are not Angelus acts:

- Marseille 2023-09-22 (`homily-2023-09-22`): a *Prex Mariana*, not the Angelus.
- 2020-03-25: the Our Father at noon, not the Angelus.
- Three acts at the *Regina Coeli* prison or its house: 2000-07-09, 2018-03-29-2 and 2019-02-07.
- *Angelus Domini* 1964, an apostolic letter.
- Two indulgence briefs.

The first pass also excluded Manama 2022-11-06 and Loreto 2019-03-25 because of their shelf, and left Bologna
2017-10-01 for a ruling. Under the rule above all three are `angelus` (§7). Only Manama and Loreto had been excluded for
their shelf alone. Each of the other exclusions rests on the act's own words.

Outside this list, the store prints *[Angelus domini …]* at the close of the meeting with seminarians and priests who
study in Rome (AAS 114 (2022) 1296, `discourse-address-2022-10-26`). That act is a question-and-answer meeting that ends
with the prayer, and it is not re-filed. It is left for a ruling.

## 5. Views

`registry/documents/by-genre` lists the documents of exactly one genre, so the smaller change keeps that. A broader
genre's page adds a line naming its narrower genres, with counts and the total. A narrower genre's page names its broader
genre. The index's *By genre* table shows `prayer` as `1 (9 with narrower genres)` and marks `angelus` as a kind of
`prayer`.

## 6. Id changes

The ids are draft. The pins (`tools/fixtures/acta/acta-born-ids.json`) are edited in the same commit.

| Old | New |
|---|---|
| `mag:ioannes-xxiii/discourse-address-1962-10-28` | `mag:ioannes-xxiii/angelus-1962-10-28` |
| `mag:ioannes-xxiii/discourse-address-1962-12-25` | `mag:ioannes-xxiii/angelus-1962-12-25` |
| `mag:ioannes-paulus-ii/discourse-address-1979-08-26-2` | `mag:ioannes-paulus-ii/angelus-1979-08-26` |
| `mag:ioannes-paulus-ii/discourse-address-1979-08-26-3` | `mag:ioannes-paulus-ii/discourse-address-1979-08-26-2` |
| `mag:benedictus-xvi/discourse-address-2009-05-12-3` | `mag:benedictus-xvi/angelus-2009-05-12` |
| `mag:benedictus-xvi/discourse-address-2012-01-06` | `mag:benedictus-xvi/angelus-2012-01-06` |
| `mag:franciscus-i/homily-2016-02-14-1` | `mag:franciscus-i/homily-2016-02-14` |
| `mag:franciscus-i/homily-2016-02-14-2` | `mag:franciscus-i/angelus-2016-02-14` |
| `mag:franciscus-i/discourse-address-2017-09-10` | `mag:franciscus-i/angelus-2017-09-10` |
| `mag:franciscus-i/discourse-address-2023-08-06-1` | `mag:franciscus-i/angelus-2023-08-06` |
| `mag:franciscus-i/discourse-address-2023-08-06-2` | `mag:franciscus-i/discourse-address-2023-08-06` |

Eight records are re-filed. Three neighbours are renumbered because their ordinal group shrank. Apart from these ids and
the eight genres, `data/documents` is unchanged against `main`.

## 7. Second rulings (PR #86)

**Manama, Loreto, Bologna.** These are three `ACTA_CREATE_AS` rows: `2022:1423`, `2019:558` and `2017:1102`. Their
evidence comes from the store's fascicles:

- Manama. Heading p. 1423: *Occursus Precis et Salutatio Angelica cum Episcopis … (in ecclesia Sacratissimi Cordis,
  Manamae)*. Closing p. 1428, which the owner points to: *Ed ora invochiamo l'intercessione materna della Vergine Maria,
  che sono felice di venerare come Nostra Signora d'Arabia. Ella ci aiuti a lasciarci sempre guidare dallo Spirito Santo
  e ci mantenga gioiosi, uniti nell'affetto e nella preghiera. Ci conto: non dimenticatevi di pregare per me.* The
  Angelus's own words are not printed.
- Loreto. Closing p. 561: *Con queste intenzioni, ora ci uniamo insieme nella preghiera dell'Angelus*.
- Bologna. Heading p. 1102: *… et recitat orationem « Angelus » in Platea Maiore Bononiae*. Closing p. 1103: *ci
  rivolgiamo ora con la preghiera dell'Angelus. Angelus domini...*.

Manama and Loreto are re-filed. Each was alone in its ordinal group, so no neighbour is renumbered. Bologna's line is a
journeys line that the class rule holds as other-kind, so its row creates a new record,
`mag:franciscus-i/angelus-2017-10-01`, which is pinned. No record of that day stands on that page. The day's five other
records (pp. 1094, 1099, 1105, 1114 and 1118) keep their ids.

The reader gives Bologna no place: it does not read *in Platea Maiore Bononiae*. The `printed: null` override in
`PLACE_OVERRIDES` carries a place from the line before, and the line before here reads none either, so the record has
no place.

**The Credo** (AAS 60 (1968) 433). The record stays `apostolic-letter` with `motu-proprio`. A new curated table changes
the rest: `SHELF_INCIPIT_RULINGS` (`tools/src/mappings/recovered-incipits.ts`), which `toDocument` applies. A row there
replaces a shelf heading's printed italic with the act's opening words as the AAS prints them, so it is written only on
an owner ruling. `RECOVERED_INCIPITS` cannot do this by design, because it never shadows a printed incipit. The pins
cannot do it either, because the AAS index prints no incipit for the *Sollemnis professio fidei*.

- The incipit is *Sollemni hac Liturgia*, as printed at AAS 60 (1968) 433 (*1. Sollemni hac Liturgia concludimus…*).
  The id is `mag:paulus-vi/sollemni-hac-liturgia-1968`. The owner wrote *Solemni*, the classical spelling. The AAS and
  vatican.va's Latin page both print *Sollemni*.
- `source.shelfIncipit` keeps *Credo del Popolo di Dio*, the shelf's italic.
- The title is *Sollemni hac Liturgia - Credo del Popolo di Dio - Solenne Professione di fede*. It follows the
  `{incipit} - {description}` headings of Paul VI's motu_proprio shelf (*Pontificalia Insignia - Lettera Apostolica in
  forma di Motu Proprio sull'uso delle Insegne Pontificali*). The description is the shelf's own.
- `source.alsoShelvedAs` is `homilies`. That shelf files the act at
  https://www.vatican.va/content/paul-vi/it/homilies/1968/documents/hf_p-vi_hom_19680630.html (listed on
  …/homilies/1968.index.html).

The harvest missed the homilies copy because Paul VI's homilies shelf is not harvested at all (`pontiffs.ts`: the
year-partitioned shelves are out of scope). Merging did not drop it. Harvesting that shelf is a scope change, not a small
fix, so the ruling records the filing. `ACTA_MATCH_OVERRIDES['AAS:60:433']` names the new id.

Id changes of the second rulings:

| Old | New |
|---|---|
| `mag:franciscus-i/discourse-address-2019-03-25` | `mag:franciscus-i/angelus-2019-03-25` |
| `mag:franciscus-i/discourse-address-2022-11-06` | `mag:franciscus-i/angelus-2022-11-06` |
| (none) | `mag:franciscus-i/angelus-2017-10-01` (new, pinned) |
| `mag:paulus-vi/credo-del-popolo-di-dio-1968` | `mag:paulus-vi/sollemni-hac-liturgia-1968` |
