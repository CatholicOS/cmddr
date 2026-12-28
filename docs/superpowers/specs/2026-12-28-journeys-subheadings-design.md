# The journeys' sub-heading as the address word, the Ukrainian synod's dossier, and the genre `note` — design

Date: 2026-12-28. Branch `feat/journeys-subheadings`, stacked on `fix/acta-index-lost-sections` (PR #88).

## 1. Rulings (owner, 2026-12-28, verbatim)

- Ruling 2 of the lost-sections change: "let the sub-heading count as the address word for the lines beneath it".
- On its reach, every journeys section of 1980–1994: "more is better. We are attempting to harvest the entirety of ASS and
  AAS according to the CMDDR taxonomy; evidence we find from these passes that might not fit the taxonomy will help refine
  the taxonomy."
- On the 36 ordinals it shifted: "that is acceptable, they are still drafts."
- On the one record it lost (AAS 76 (1984) 163): "we don't want that to happen, we want to account for every Magisterial
  act from the sources."
- On a genre for Francis's *Nota* (AAS 116 (2024) 1683), relayed by the coordinator: "Yes".

The lost-sections spec (§7) measured ruling 2 and did not apply it, because it changed ids and lost a record. This change
applies it, under a new stop condition: **no record lost and no act created twice**. Reach is not a stop.

## 2. The rule

The volumes of 1980–1994 head each journey's lines in the index with a sub-heading,
*Ex habitis dum Summus Pontifex … peragrat delectae allocutiones* (the OCR also reads *DETECTAE*). The index parser
(`tools/src/acta/index.ts`) now keeps it:

- If the sub-heading follows a heading it does not join (`EX HABITIS …` under `ITINERA APOSTOLICA`), the parser consumes it
  as the entry's `subHeading`.
- If it stands as a category of its own, it is the entry's `category`.

`itineraClass` (`tools/src/acta/address.ts`) reads `ALLOCUTIONES_SUB_HEADING`
(`/\bDE[LT]ECTA[ES] ALLOCUTIONES\b/`) on either field as the address word. The order of the checks is unchanged:

1. a summary line is held;
2. a line naming another kind is held;
3. a homily word makes a homily;
4. an address word, an addressee or the sub-heading makes an address;
5. a rite-only line and a crowd line are held.

So a homily under the sub-heading stays a homily, and a prayer, message or declaration under it stays held for a curated row.

The other-kind guard now reads *precatio* in lower case too (`precati(?:o|one|onem)`). Measured over the whole corpus, it
reaches 4 lines, all under the sub-heading (AAS 72 (1980) 480 and 506, 75 (1983) 948, 76 (1984) 988), and no existing record.

## 3. The Vienna record, and how it was kept

The index prints `163` on two lines of 11 September 1983 (AAS 76 (1984)):

- the address to the sick at the house of the Brothers of Mercy;
- the Hofburg address to the civil authorities.

Before the rule, only the Hofburg line was created. Under the sub-heading both are addresses. Two acts on one page tripped
the page-shared guard, which held both, so the Hofburg record was lost.

The volume settles it. On p. 160, after the close of the homily before it, it prints *Vindobonae, ad aegrotos in domo a
Misericordia degentes habita.* / *Liebe Kranke!*; the Hofburg address opens at p. 163. A row in `ACTA_PAGE_CORRECTIONS`
(printed 163, page 160, quoting p. 160) moves the first line to its page. Both are created:

- `mag:ioannes-paulus-ii/discourse-address-1983-09-11-1` (p. 160);
- `mag:ioannes-paulus-ii/discourse-address-1983-09-11-2` (p. 163, the Hofburg; the bare id it had before, now numbered).

## 4. Measured result

Act by act against 10b02e4, keyed by the *Acta* reference (series, volume, part, page):

- **Lost: 0.** Every record of 10b02e4 is in the new data.
- **New: 223**, each on a page no other record cites. 217 are journeys' acts of 1980–1994, the Vienna address to the sick
  among them; 5 are the Ukrainian dossier (§6); 1 is the Nota (§7).
- **Renamed: 53.** Each is the same act at the same page, with the same date, genre and title; only its ordinal changed,
  because a new act of the same day joined its genre's sequence. They are all John Paul II's (§5).
- **Created twice: none.** The listed-twice guard holds the same 37 lines of the journeys as before, and no new record shares
  a page with an existing one.
- **The journeys' `itinera-rule` holds** fall from 270 to 53. The journeys' lines created rise from 252 to 469 (the
  addresses report §8).

New records by genre:

| Genre | discourse-address | prayer | homily | message | letter | papal-bull | note |
|---|---:|---:|---:|---:|---:|---:|---:|
| Records | 210 | 5 | 4 | 1 | 1 | 1 | 1 |

New records by volume. John Paul II has 222 and Francis 1.

| Volume | 1980 | 1981 | 1982 | 1983-I | 1984 | 1985 | 1986 | 1987 | 1988 | 1989 | 1990 | 1991 | 1992 | 1993 | 1994 | 2024 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Records | 39 | 18 | 4 | 25 | 9 | 20 | 21 | 12 | 31 | 11 | 9 | 2 | 7 | 13 | 1 | 1 |

The Kumasi seminarians' address, AAS 72 (1980) 518, which only the sub-heading names as an address, is now
`mag:ioannes-paulus-ii/discourse-address-1980-05-09-3`.

174 of the 223 carry a `place`, read from their index lines with the forms the gazetteer already resolves. No new form
needed Wikidata. Place stays additional intelligence; it is never a gate.

## 5. The renames

The pins (`tools/fixtures/acta/acta-born-ids.json`) are regenerated, and each rename below is deliberate. The issuer is
`mag:ioannes-paulus-ii/` throughout.

| Old id | New id | Acta |
|---|---|---|
| `discourse-address-1980-03-27` | `discourse-address-1980-03-27-1` | AAS 72 301 |
| `discourse-address-1980-05-03-1` | `discourse-address-1980-05-03-2` | AAS 72 430 |
| `discourse-address-1980-05-03-2` | `discourse-address-1980-05-03-3` | AAS 72 440 |
| `discourse-address-1980-05-03-3` | `discourse-address-1980-05-03-4` | AAS 72 445 |
| `discourse-address-1980-05-04-1` | `discourse-address-1980-05-04-2` | AAS 72 454 |
| `discourse-address-1980-05-04-2` | `discourse-address-1980-05-04-3` | AAS 72 460 |
| `discourse-address-1980-05-06` | `discourse-address-1980-05-06-2` | AAS 72 481 |
| `discourse-address-1980-05-07-1` | `discourse-address-1980-05-07-2` | AAS 72 493 |
| `discourse-address-1980-05-07-2` | `discourse-address-1980-05-07-3` | AAS 72 500 |
| `discourse-address-1980-05-09-1` | `discourse-address-1980-05-09-2` | AAS 72 513 |
| `discourse-address-1980-05-09-2` | `discourse-address-1980-05-09-4` | AAS 72 520 |
| `discourse-address-1980-05-10` | `discourse-address-1980-05-10-2` | AAS 72 530 |
| `discourse-address-1980-05-30-2` | `discourse-address-1980-05-30-3` | AAS 72 695 |
| `discourse-address-1980-05-31` | `discourse-address-1980-05-31-1` | AAS 72 702 |
| `discourse-address-1980-06-01` | `discourse-address-1980-06-01-2` | AAS 72 723 |
| `discourse-address-1980-06-30` | `discourse-address-1980-06-30-2` | AAS 72 829 |
| `discourse-address-1980-07-10` | `discourse-address-1980-07-10-1` | AAS 72 944 |
| `discourse-address-1980-11-15-1` | `discourse-address-1980-11-15-2` | AAS 73 49 |
| `discourse-address-1980-11-15-2` | `discourse-address-1980-11-15-3` | AAS 73 58 |
| `discourse-address-1980-11-17-1` | `discourse-address-1980-11-17-2` | AAS 73 75 |
| `discourse-address-1980-11-17-2` | `discourse-address-1980-11-17-3` | AAS 73 78 |
| `discourse-address-1980-11-19` | `discourse-address-1980-11-19-3` | AAS 73 122 |
| `discourse-address-1981-02-18` | `discourse-address-1981-02-18-5` | AAS 73 350 |
| `discourse-address-1981-02-19` | `discourse-address-1981-02-19-1` | AAS 73 356 |
| `discourse-address-1982-05-28` | `discourse-address-1982-05-28-2` | AAS 74 915 |
| `discourse-address-1982-06-02` | `discourse-address-1982-06-02-1` | AAS 74 943 |
| `discourse-address-1982-10-31` | `discourse-address-1982-10-31-2` | AAS 75-I 241 |
| `discourse-address-1983-03-08` | `discourse-address-1983-03-08-2` | AAS 75-I 744 |
| `discourse-address-1983-03-09` | `discourse-address-1983-03-09-2` | AAS 75-I 771 |
| `discourse-address-1983-06-16` | `discourse-address-1983-06-16-1` | AAS 75-I 889 |
| `discourse-address-1983-06-18` | `discourse-address-1983-06-18-6` | AAS 75-I 940 |
| `discourse-address-1983-09-11` | `discourse-address-1983-09-11-2` | AAS 76 163 |
| `discourse-address-1984-05-10` | `discourse-address-1984-05-10-1` | AAS 76 1021 |
| `discourse-address-1984-06-12` | `discourse-address-1984-06-12-2` | AAS 77 23 |
| `discourse-address-1984-06-14` | `discourse-address-1984-06-14-2` | AAS 77 41 |
| `discourse-address-1985-05-20` | `discourse-address-1985-05-20-2` | AAS 78 571 |
| `discourse-address-1986-02-01` | `discourse-address-1986-02-01-2` | AAS 78 745 |
| `discourse-address-1986-07-05` | `discourse-address-1986-07-05-2` | AAS 79 95 |
| `discourse-address-1986-10-05` | `discourse-address-1986-10-05-2` | AAS 79 317 |
| `discourse-address-1986-11-26-1` | `discourse-address-1986-11-26-2` | AAS 79 954 |
| `discourse-address-1986-11-26-2` | `discourse-address-1986-11-26-3` | AAS 79 962 |
| `discourse-address-1987-04-02` | `discourse-address-1987-04-02-2` | AAS 80 147 |
| `discourse-address-1987-04-30` | `discourse-address-1987-04-30-2` | AAS 80 289 |
| `discourse-address-1987-06-08` | `discourse-address-1987-06-08-2` | AAS 80 386 |
| `discourse-address-1987-06-09` | `discourse-address-1987-06-09-1` | AAS 80 390 |
| `discourse-address-1987-06-11` | `discourse-address-1987-06-11-2` | AAS 80 433 |
| `discourse-address-1987-06-14` | `discourse-address-1987-06-14-1` | AAS 80 488 |
| `discourse-address-1988-06-23-1` | `discourse-address-1988-06-23-2` | AAS 81 218 |
| `discourse-address-1988-06-23-2` | `discourse-address-1988-06-23-4` | AAS 81 231 |
| `discourse-address-1988-09-18` | `discourse-address-1988-09-18-2` | AAS 81 359 |
| `discourse-address-1991-08-20` | `discourse-address-1991-08-20-2` | AAS 84 903 |
| `discourse-address-1992-06-07` | `discourse-address-1992-06-07-1` | AAS 85 504 |
| `discourse-address-1993-02-10` | `discourse-address-1993-02-10-1` | AAS 85 956 |

## 6. The Ukrainian synod's dossier (AAS 72 (1980) 674–686)

The index enters one line under the synod section, *Acta Synodi extraordinariae hierarchiae ecclesiae catholicae
Ucrainorum ad indicandos candidatos …* (p. 674). Until now, `ACTA_HOLDS` held it. The volume prints, under that heading,
five numbered pieces, each the Pope's.

A curated row, `ACTA_DOSSIER_ACTS['1980:674']`, creates the five, each at its own page and date and quoting it:

| Page | Date | Genre | Id | Heading |
|---|---|---|---|---|
| 674 | 1980-03-01 | letter | `probe-nostis-1980` (minted) | *Epistula qua Synodus Extraordinaria convocatur* |
| 675 | 1980-03-24 | homily | `homily-1980-03-24` | *Homilia … in Xystino sacello habita* |
| 680 | 1980-03-24 | discourse-address | `discourse-address-1980-03-24` | *Allocutio … ineunte synodali sessione* |
| 684 | 1980-03-27 | discourse-address | `discourse-address-1980-03-27-2` | *Allocutio … exeunte Synodo Extraordinaria* |
| 685 | 1980-03-27 | papal-bull | `cum-synodus-1980` (minted) | *Litterae Apostolicae sub plumbo datae quibus Exc.mus Coadiutor nominatur* |

Two acts take a minted id:

- The letter opens *Probe nostis*, after its salutation.
- The bull's body opens *Cum Synodus Extraordinaria*, after the salutation to Lubachivsky.

The homily and the two addresses open with a vocative, so their ids are provisional.

The synod's own act is the list of three candidates its bishops voted. It is not printed, so no record and no `syn:` issuer
are created for it. The dossier's heading is a container, not a document.

## 7. The genre `note` and Francis's Nota (AAS 116 (2024) 1683)

The 2024 index enters, under its own heading `XVII – NOTA`, the Pope's *Nota comitatus Documenti finalis XVI Coetus
Generalis Ordinarii Synodi Episcoporum* of 24 November 2024. It is the only `NOTA` heading in any index the harvest reads.
The genre `note` is added to `data/genres.json`, before `synodal-document`:

- label "Note" (Latin *Nota*);
- `issuerTypes` `[pope]`;
- scope universal;
- register **authentic-ordinary**, ceiling **authentic-ordinary**.

**Why that register and ceiling.** A note accompanies or qualifies another document and says how the Pope receives it and
what weight it carries. Francis's note says the final document participates in his ordinary magisterium. That sentence is
the note's teaching act, and it is the ordinary authentic kind. The note is not an instrument that can host a definition,
nor one whose form invokes the ordinary and universal magisterium (as an encyclical or an apostolic letter can). So its
ceiling is that of the other pastoral vehicles (Discourse, Homily, Message), not that of the formal letters. A passage of the
note is assessed per statement, like any other.

The record is `mag:franciscus-i/note-2024-11-24`, with `sourceGenreLabel` "Nota", created from the XVII line. The index
prints no incipit, and the note opens *Nei diversi momenti del cammino del Sinodo …* in Italian, so the id is left
provisional. The synod section's line for the same page stays held (`ACTA_HOLDS['2024:1683']`), so the act is created once.

## 8. Curated rows (`ACTA_CREATE_AS`)

These are journeys' lines the sub-heading reads as addresses, or the other-kind guard holds, whose own volume heading
names another class. Each row quotes the page.

- **prayer:**
  - 1980:480, the prayer at the missionaries' tomb, Kisangani;
  - 1980:506, the prayer to Our Lady, Accra;
  - 1983:948, the Jasna Góra Appeal;
  - 1984:988, the prayer to the Immaculate, Seoul;
  - 1982:910, the entrustment of the world to Mary, Fatima.
- **homily:**
  - 1986:740 (Delhi) and 1986:771 (Bombay), each headed *a Summo Pontifice sacris litante habita*;
  - 1980:533 (Yamoussoukro), *Chers jeunes prêtres, qui concélébrez avec moi ce soir*, a Mass the Pope concelebrated. This
    call is for the owner to confirm.
- **discourse-address:**
  - 1980:735 (UNESCO; the guard's `litteris` names the organisation's initials, not a letter);
  - (1980:834, the diplomats at the nunciature, needs no row: PR #88's review reads *Apostolici Nuntii* as the place, and
    the line is created as an address.)
- **message:** 1993:832, the *Nuntius* to the native peoples of America.

## 9. Taxonomy findings

These are evidence for refining the taxonomy, reported and not decided here.

1. **AAS 74 (1982) 924, the Common Declaration** of John Paul II and the Archbishop of Canterbury, stays held
   (`itinera-rule`, other-kind). No genre fits a joint declaration with another Church's head.
2. **The Jasna Góra Appeal** (AAS 75 (1983) 948) is a prayer said with an address to the congregation, and is filed as a
   prayer.
3. **The act of entrustment at Fatima** (AAS 74 (1982) 910) is filed as a prayer. An act of consecration or entrustment may
   merit its own name.
4. **Addresses headed only *habita* whose text reads like a Mass homily** are left as addresses, because neither the heading
   nor the index line names a homily:
   - 1980:937 (Fortaleza, the Eucharistic Congress);
   - 1985:411 (Toronto);
   - 1985:846 (Quito);
   - 1988:193 (Salta), 1988:200 (Paraná), 1988:221 (Rosario);
   - 1989:350 (Maputo, *Ad christifideles*);
   - 1989:689 (Nancy);
   - 1989:1231 (Antananarivo, the beatification of Victoria Rasoamanarivo);
   - 1990:811 (Bamako);
   - 1993:510 (Luanda);
   - 1994:270 (Huelva).
5. **An address that closes with the Angelus**: AAS 77 (1985) 882, Ayacucho, p. 888, *Vamos a orar ahora con Ella
   recitando el ángelus*. This is the candidate for PR #87's `WITH_ANGELUS`.
6. **A dossier heading** (the Ukrainian synod's *Acta*) collects several papal acts of different genres under one index
   line. The index has no way to enter them one by one.

## 10. Tests

- `tools/test/journeys-subheadings.test.ts` covers:
  - the rule, in its printed forms;
  - the Kumasi and Vienna records;
  - the dossier's five acts and the released hold;
  - the `note` genre and the Nota.
- `harvest-data`, `acta-create`, `genres-data`, `acta-join` and `acta-lost-sections` carry the new counts.
