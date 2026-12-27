# The Angelus genre — design

Date: 2026-12-27. Branch `feat/angelus-genre`.

## 1. Rulings (owner, 2026-12-27, verbatim)

- "Yes let's create an Angelus genre"
- "Angelus can be a subtype of prayer"
- "Yes, own genre with `broader: "prayer"`"
- On Paul VI's *Credo of the People of God* (`mag:paulus-vi/credo-del-popolo-di-dio-1968`): "if vatican.va shelves it with
  the apostolic letters, leave it there". The Credo is not touched.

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
covers the address given with the *Angelus Domini*, or with the *Regina Caeli* in Eastertide, and notes vatican.va's
angelus shelf.

These acts were addresses before the genre existed, and the index gives them places. So `angelus` joins `PLACE_GENRES`
(invariant 26), and its place citation reads *Angelus at …*. Ordinal ordering (`PAGE_ORDERED_GENRES`) is not extended:
the rule for genres other than homily and address is still pending, and no `angelus` group has two members.

## 4. Re-filing

The re-filing goes through `ACTA_CREATE_AS` (`tools/src/acta/curation.ts`), the creator's existing way to give an entry a
class other than its heading's. There are eight rows. Each one quotes its index line and the vatican.va angelus-shelf page
that files the act. `CreateAsRow.genre` now also allows `angelus`.

A row now applies only to the entry whose line carries its quote (`createAsRow`, `address.ts`). At AAS 109 (2017) 1082
the index lists the Cartagena Angelus twice: once under *Allocutiones* and once under the journeys. The row quotes the
first. The journeys twin stays held as `listed-twice`. All the earlier rows quote their own entries, so none of them
changes.

Candidates that were not re-filed, because vatican.va keeps them off its angelus shelf or they are not Angelus acts:

- Manama 2022-11-06 (`discourse-address-2022-11-06`): vatican.va files the *Prayer Meeting and Angelus* on its speeches
  shelf.
- Loreto 2019-03-25 (`discourse-address-2019-03-25`): filed on the speeches shelf. The text closes by inviting the
  Angelus.
- Marseille 2023-09-22 (`homily-2023-09-22`): a *Prex Mariana*, not the Angelus.
- 2020-03-25: the Our Father at noon, not the Angelus.
- Three acts at the *Regina Coeli* prison or its house: 2000-07-09, 2018-03-29-2 and 2019-02-07.
- *Angelus Domini* 1964, an apostolic letter.
- Two indulgence briefs.
- Bologna 2017-10-01 (AAS 109 (2017) 1102): the journeys line *… et recitat orationem « Angelus » in Platea Maiore
  Bononiae* has no record. The journeys' class rule holds it as `itinera-rule` (other-kind). vatican.va shelves it as
  *Angelus, 1 October 2017, Bologna*. A row would create a new record rather than re-file one, so it is left for a
  ruling.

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
