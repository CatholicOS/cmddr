# The lost sections of the AAS index, and the synod as issuer — design

Date: 2026-12-28. Branch `fix/acta-index-lost-sections`.

## 1. Rulings (owner, 2026-12-28, verbatim)

1. "go ahead with the "ACTA SYNODALIA" change and its tests; whether acts are attributed to a Pope or to a synod, we should
   still harvest them, I believe we worked that out in the CMDDR taxonomy"
2. "let the sub-heading count as the address word for the lines beneath it"
3. "create acts from the subject index, with the metadata about the Apostolic journey / itinerary (place where the act was
   delivered)". These are the two journeys of 1979, Poland and Mexico. They are left to a later change (§9).
4. "Yes file it as a homily by a curated row, considering it is an ordination Mass" (AAS 72 (1980) 873, Rio de Janeiro).

The coordinator relayed two more rulings:

- The 1928 heading `I. - ACTA BENEDICTI XV. P. M.` is to be read as Benedict XV's part.
- On the synod's own acts: "Yes add a synod issuer type and create those four acts under it" (AAS 72 (1980) 674, 93 (2001)
  804, 97 (2005) 988 and 998), and "Include any other synod-issued act your inventory of the synod sections finds".

Ruling 2 came with a stop condition: if the rule reached beyond the journeys sections, or changed any existing record or
id, it was to be reported and not applied. It tripped that condition (§7), so it is **not applied**.

## 2. The defect

`index.ts` read every synod heading as a **part** and skipped it, like the dicasteries' parts. This did no harm where the
synod's section stood last in the pope's part. It did harm in two volumes:

- **AAS 72 (1980).** The volume numbers `XIII - DOCUMENTA SYNODI EPISCOPORUM` and `XIV - ACTA SYNODALIA` in turn, before
  `XV - ITINERA APOSTOLICA`. The parser opened a part at XIII and never closed it, so the 56 lines of the journeys to
  Africa, France and Brazil were lost.
- **AAS 69 (1977).** `II - SYNODUS EPISCOPORUM` follows Paul VI's twelve categories. The parser skipped his homily and two
  allocutions at the synod (625, 629, 631).

The synods' own acts of 1971, 2005 and 2014–2024 were skipped the same way.

There is a second defect in AAS 20 (1928). The volume prints Benedict XV's constitution *Suprema, quam gerimus* of 1921
(p. 297) under `I. - ACTA BENEDICTI XV. P. M.`, and the trailing `P. M.` kept the heading from mapping to a pope.

## 3. The parser

- `SYNOD_HEADING_RE` names the four headings the volumes print: `SYNODUS EPISCOPORUM`, `ACTA SYNODI EPISCOPORUM`,
  `DOCUMENTA SYNODI EPISCOPORUM` and `ACTA SYNODALIA`. They are the headings of one category, `Synodus Episcoporum`
  (`categories.ts`).
- **Numbered next.** A synod heading numbered as the next category of the pope's part stays a category (1980, 2001, 2005,
  2008, 2023).
- **Numbered out of turn.** A synod heading numbered out of turn opens a part. That part is read under the volume's first
  pope, not skipped (1971, 1977, 2014–2024), and is listed in `result.synodParts`.
- **Tripwire test.** No heading of a created category may stand inside a skipped part in any fixture
  (`acta-lost-sections.test.ts`).
- **1928.** `normalisePopeHeading` strips a trailing `P. M.`, so 1928 reads two pope parts: Pius XI's and Benedict XV's.

## 4. Reading a synod line (`address.ts`, `synodClass`)

A synod line that names the Pope as the act's author (*Summi Pontificis*, *S. P.*, *Beatissimi Patris*) is his homily or
address. Its class is read from its own words, exactly as a journeys line is (`itineraClass`). A line the rule cannot
read is held `synod-rule`. Any other line is the synod's: it is created from an `ACTA_SYNOD_ACTS` row, held by an
`ACTA_HOLDS` row, or else held `synod-issued`. After this change no line is held `synod-rule` or `synod-issued`.

## 5. The synod as issuer

**Issuer type.** The new `issuerType` is `synod`. Its document is issued in the synod's own name, and the synod is the
issuer even where the Pope approved the text and ordered it published. In that case he is recorded in `promulgatedBy`, as
for a conciliar document (1971, 1980, 2024). His own homilies and addresses at a synod stay his, under `rp:`.

**Namespace and ids.** A synod's id is `syn:synodus-{who}-{year}`. The ids are listed in the registry's own
`data/synods.json` (schema `schema/synod.schema.json`), because no sister repository lists synods yet.

- `syn:synodus-episcoporum-{year}` is an assembly of the Synod of Bishops. The year is the year it opened, so the 2023–2024
  assembly in two sessions is one issuer, `syn:synodus-episcoporum-2023`.
- `syn:synodus-{church in the Latin genitive}-{year}` is a particular synod: `syn:synodus-nederlandiae-1980`.

Why this form:

- **Latin.** The ids follow CRPDR's Latin pontiff ids (`rp:ioannes-paulus-ii`) and the Latin headings the AAS print.
- **Short.** The year alone tells the assemblies apart; no year holds two, so no ordinal is needed. Ordinals such as "XVI
  Coetus Generalis Ordinarius" run separately per kind of assembly, so they would not be unique on their own.
- **Same form for every synod.** A particular synod takes the same form, so the namespace carries one pattern.

A further synod in an existing year would take a qualifier before the year. The schema's pattern allows it.

**The `data/synods.json` row.** Each row has:

- `id`;
- `label`, the Latin name as the AAS print it;
- `kind`: `synod-of-bishops` or `particular-synod`;
- `assembly`, required for a synod of bishops: `ordinary`, `extraordinary` or `special`;
- `year`;
- `from` and `to` where the AAS or vatican.va's synod shelf evidence them, and `sessions` for 2023;
- `convokedBy`, an `rp:` id;
- `note`, which quotes the evidence.

The 1971 and Dutch rows carry no dates: none is evidenced.

**Genres.**

- **`synodal-document`**, new. It covers what a synod votes and issues in its own name: a final document or report
  (*Documentum finale*, *Relatio Synodi*, *Relatio finalis*, *Breviarium*), the documents of 1971, and a particular synod's
  conclusions. None of the existing genres fits:
  - *declaration* and *decree* are conciliar, and carry the council's extraordinary ceiling;
  - *apostolic exhortation* is the Pope's own act after a synod;
  - *letter* and *message* name a different form.
- **`letter`** and **`message`** gain the issuer type `synod`, for the synod's letter to the People of God (2023:1254), its
  letter to the Chinese bishops (2005:998), and its *Nuntius* (2005:988).

**Register and ceiling.** For `synodal-document`, the default register and the ceiling are both Authentic Ordinary, and the
default scope is universal. The Dutch synod's document records scope `local`.

- **Why the lowest level.** The synod is consultative and exercises no magisterium of its own. "Below papal acts" is
  therefore expressed by the lowest level of both scales.
- **Why it cannot be infallible.** Invariant 5 now names the synod beside the bishop, and computed infallibility requires
  the issuer type `ecumenical-council` or `pope`.
- **Limitation.** The vocabulary has no rank finer than register and ceiling, so a synod's document sits on the same level
  as a papal homily. This is recorded as a limitation, not hidden.

**Validator.**

- Invariant 13 resolves a `syn:` issuer against `data/synods.json`. `checkSynods` requires unique ids, and a `convokedBy` that
  resolves against CRPDR.
- Invariant 16 requires that `syn:` holds **iff** `issuerType = synod`.
- Invariant 17 reads the genres' issuer types as before.
- `npm run validate` checks `data/synods.json` against its schema.

**Render.** Each synod gets an issuer page, `registry/documents/by-issuer/synodus-*.md`. Under the heading is a line with
the synod's Latin name, kind, dates and convoking pope.

## 6. The synod sections: inventory and outcome

| Ref | Line | Outcome |
| --- | --- | --- |
| 63 (1971) 897 | rescript of the Secretariat of State publishing the two documents | held (`ACTA_HOLDS`): not the synod's act |
| 63 (1971) 898 | *De Sacerdotio ministeriali* | `mag:synodus-episcoporum-1971/synodal-document-1971-11-30-1`, promulgated by Paul VI |
| 63 (1971) 923 | *De Iustitia in mundo* | `…/synodal-document-1971-11-30-2`, promulgated by Paul VI |
| 69 (1977) 625 | *Ineunte V Synodo … Summi Pontificis allocutio, in sacra aede Xystina Missam celebrans* | `mag:paulus-vi/homily-1977-09-30` (`ACTA_CREATE_AS`: the volume says *homiliam*) |
| 69 (1977) 629 | *Summi Pontificis allocutio, in Synodi aula* | `mag:paulus-vi/discourse-address-1977-09-30` |
| 69 (1977) 631 | *Exeunte Episcoporum Synodo, Summi Pontificis allocutio* | `mag:paulus-vi/discourse-address-1977-10-29` |
| 72 (1980) 215 | the Dutch particular synod's *enuntiata ultima* | `mag:synodus-nederlandiae-1980/synodal-document-1980-01-31`, approved by John Paul II, scope local (`ACTA_CURATED_ENTRIES`: the OCR set the line where the parser reads no entry) |
| 72 (1980) 674 | ACTA SYNODALIA: the Ukrainian synod of March 1980 | held: the pages carry five papal acts (the letter *Probe nostis* of 1 March 1980, a homily at 675, allocutions at 680 and 684, a bull at 685), not a synod's act; awaiting a ruling |
| 93 (2001) 804 | a notice of the synod's sessions | held: a Diarium notice, not an act |
| 97 (2005) 988 | *Nuntius* of the XI Ordinary General Assembly | `mag:synodus-episcoporum-2005/message-2005-10-22` |
| 97 (2005) 998 | letter to the Chinese bishops absent from the hall | `mag:synodus-episcoporum-2005/letter-2005-10-22` |
| 106 (2014) 887 | *Relatio Synodi* | `mag:synodus-episcoporum-2014/synodal-document-2014-10-18` |
| 107 (2015) 1161 | *Relatio finalis* | `mag:synodus-episcoporum-2015/synodal-document-2015-10-24` (`ACTA_CURATED_ENTRIES`; date from vatican.va) |
| 110 (2018) 1583 | *Documentum finale* | `mag:synodus-episcoporum-2018/synodal-document-2018-10-27`: the index prints 7 October, which vatican.va corrects to 27 October (`ACTA_INDEX_CORRECTIONS`) |
| 111 (2019) 1740 | *Documentum finale* of the Amazonian assembly | `mag:synodus-episcoporum-2019/synodal-document-2019-10-26` |
| 115 (2023) 1254 | letter to the People of God | `mag:synodus-episcoporum-2023/letter-2023-10-25` |
| 115 (2023) 1258 | *Breviarium* of the first session | `mag:synodus-episcoporum-2023/synodal-document-2023-10-28` |
| 116 (2024) 1487 | *Documentum finale* of the second session | `mag:synodus-episcoporum-2023/synodal-document-2024-10-26`, promulgated by Francis |
| 110 (2018) 1659, 111 (2019) 1786, 115 (2023) 1315, 116 (2024) 1553 | the vote tallies | held: not acts |
| 116 (2024) 1683 | the Pope's own *Nota* on the final document | held: his act, indexed under its own heading (XVII – NOTA) |

There are further holds:

- **listed-twice.** The Pope's homilies and allocutions at the 2023–2024 synod are already entered under *Homiliae* and
  *Allocutiones*: 2023:1086, 1236 and 1245; 2024:1207, 1236, 1446, 1452 and 1462.
- **page-shared.** One line, 2024:1211.

The AAS 63 (1971) line merges three acts: the rescript (897), *De Sacerdotio ministeriali* (898) and *De Iustitia in mundo*
(923). Two chained `ACTA_INDEX_SPLITS` rows cut it apart.

## 7. Ruling 2, measured and not applied

As a rule, "a sub-heading counts as the address word for the lines beneath it" reached well past the 1980 journeys.

- **Reach.** Every journeys section of 1980–1994 prints such sub-headings. The rule would have created 211 records and
  released 212 `itinera-rule` holds. By volume:

  | Volume | 1980 | 1981 | 1982 | 1983-I | 1984 | 1985 | 1986 | 1987 | 1988 | 1989 | 1990 | 1991 | 1992 | 1993 | 1994 |
  |---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
  | Records | 31 | 18 | 3 | 25 | 8 | 20 | 21 | 12 | 31 | 11 | 9 | 2 | 7 | 12 | 1 |

- **Changed ids.** 36 existing provisional ids would have changed their ordinal, for example
  `mag:ioannes-paulus-ii/discourse-address-1980-11-15-1` → `-2`.
- **Lost record.** One existing record, AAS 76 (1984) 163, the Vienna Hofburg address of 11 September 1983, would have been
  lost to a page-shared hold.

That is the stop condition, so the rule is not applied. The Kumasi seminarians' address, AAS 72 (1980) 518, which only a
sub-heading names as an address, stays held.

## 8. Other curated rows

- `ACTA_CREATE_AS` 1980:873 files the Rio de Janeiro ordination as a homily (ruling 4). The text is headed *Ordenação
  Presbiteral*.
- `ACTA_CREATE_AS` 1977:625 files Paul VI's opening of the 1977 synod as a homily. The volume says "Summus Pontifex hanc
  habuit … homiliam".
- New gazetteer rows for the places the 1980 journeys name: Brazzaville (`CG`), Kisangani, Accra and Kumasi (`GH`), Porto
  Alegre, Belém (the automatic rule had taken a hamlet in Quebec), Fortaleza and Manaus. Salvador gains the form
  *Soteropoli*.
- The place reader skips synod lines. This removes the false place *Exeunte Episcoporum Synodo* (1977:631).

## 9. Not in this change

- **Ruling 3.** The 1979 Polish and Mexican journeys, which the chronological index enters only in its subject index, are
  left to a later change.
- **AAS 72 (1980) 674–685.** The Ukrainian synod's dossier holds five papal acts that are indexed nowhere else. They await
  a ruling.
- **Angelus candidates.** One new record closes with the Angelus: the address to the bishops of Ghana, AAS 72 (1980) 513,
  ends with "Regina Caeli laetare, alleluia !" (p. 518). It is listed for the owner and not re-filed. No other new record
  closes with the Angelus.
- **Incipits.** The 1971 documents are not minted by an incipit (*Ultimis temporibus*, *Convenientes ex universo*). Their
  index line names them by title, so they take the provisional form.

## 10. Counts

The change adds 38 records and changes or removes no existing id:

- **Synods: 12.** Their acts, listed in §6.
- **John Paul II: 22,** from AAS 72 (1980). This includes the Rio ordination homily of §8.
- **Paul VI: 3,** from AAS 69 (1977).
- **Benedict XV: 1,** *Suprema, quam gerimus*, minted from AAS 20 (1928).

All 38 ids are pinned in `tools/fixtures/acta/acta-born-ids.json`.
