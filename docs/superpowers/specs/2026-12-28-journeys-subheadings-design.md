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
- On the PR's open points (relayed by the coordinator, 2026-12-28):
  1. "Yes Yamoussoukro is a homily, as is evident from the vatican.va shelving:
     https://www.vatican.va/content/john-paul-ii/fr/homilies/1980/documents/hf_jp-ii_hom_19800511_students-africa.html.
     We are supposed to be cross referencing with the vatican.va shelving: rather than ask me, that would have given you the
     answer."
  2. On the addresses that may be homilies: "check each text, and cross reference with the vatican.va shelving for
     evidence".
  3. "The bull's incipit: cross check with the vatican.va record, and with any indices".
  4. On the Common Declaration: "A `common-declaration` genre seems to fit, how does vatican.va shelve it?" (research
     only; no genre is added here).
  5. "Fatima entrustment and Jasna Góra Appeal fit as prayers".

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

After the vatican.va cross-check (§11), 96 of the 210 addresses are homilies:

| Genre | discourse-address | prayer | homily | message | letter | papal-bull | note |
|---|---:|---:|---:|---:|---:|---:|---:|
| Records | 114 | 5 | 100 | 1 | 1 | 1 | 1 |

New records by volume. John Paul II has 222 and Francis 1.

| Volume | 1980 | 1981 | 1982 | 1983-I | 1984 | 1985 | 1986 | 1987 | 1988 | 1989 | 1990 | 1991 | 1992 | 1993 | 1994 | 2024 |
|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|---|
| Records | 39 | 18 | 4 | 25 | 9 | 20 | 21 | 12 | 31 | 11 | 9 | 2 | 7 | 13 | 1 | 1 |

The Kumasi seminarians' address, AAS 72 (1980) 518, which only the sub-heading names as an address, is now
`mag:ioannes-paulus-ii/discourse-address-1980-05-09-2`. It was `-3` until the Kumasi Mass at p. 508 became a homily
(§11).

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
  - 1980:533 (Yamoussoukro), *Chers jeunes prêtres, qui concélébrez avec moi ce soir*, a Mass the Pope concelebrated.
    The owner confirmed it (ruling 1, §1), citing the vatican.va homily
    https://www.vatican.va/content/john-paul-ii/fr/homilies/1980/documents/hf_jp-ii_hom_19800511_students-africa.html,
    which the row now quotes;
  - 96 more lines, from the vatican.va cross-check (§11).
- **discourse-address:** none. 1980:735 (UNESCO, where `compendiariis litteris` names the organisation's initials) and
  1980:834 (the diplomats at the nunciature, *in aedibus Apostolici Nuntii*) need no row: since PR #88's review the
  guard reads neither as an act of another kind, and both lines are created as addresses.
- **message:** 1993:832, the *Nuntius* to the native peoples of America.

## 9. Taxonomy findings and the owner's rulings on them

These are evidence for refining the taxonomy. The rulings of §1 settle items 2–4; item 1 stays open.

1. **AAS 74 (1982) 924, the Common Declaration** of John Paul II and the Archbishop of Canterbury, stays held
   (`itinera-rule`, other-kind). The owner asked how vatican.va shelves it (ruling 4). It files it among the speeches:
   'Joint declaration of the Holy Father John Paul II and the Archbishop of Canterbury (May 29, 1982)',
   https://www.vatican.va/content/john-paul-ii/en/speeches/1982/may/documents/hf_jp-ii_spe_19820529_dichiarazione-comune.html.
   §11.4 inventories the other joint declarations. No genre is added here.
2. **The Jasna Góra Appeal** (AAS 75 (1983) 948) is filed as a prayer. The owner's ruling 5: "Fatima entrustment and Jasna
   Góra Appeal fit as prayers". vatican.va files it among the speeches, 'Appeal to Our Lady of Jasna Gora (June 19, 1983)'
   (hf_jp-ii_spe_19830619_appello-jasna-gora); the text, addressed to Mary, decides.
3. **The act of entrustment at Fatima** (AAS 74 (1982) 910) is filed as a prayer, by the same ruling. The vatican.va
   speeches and homilies shelves of May 1982 do not carry it: the Mass homily of that morning,
   hf_jp-ii_hom_19820513_fatima, does not include the act.
4. **The addresses whose text reads like a Mass homily**, listed here before as left addresses, are settled by ruling 2.
   Each text was read in the store and matched to vatican.va (§11.1). Eleven of the twelve are homilies; Nancy is an
   address.
5. **An address that closes with the Angelus**: AAS 77 (1985) 882, Ayacucho, p. 888, *Vamos a orar ahora con Ella
   recitando el ángelus*. This is the candidate for PR #87's `WITH_ANGELUS`.
6. **A dossier heading** (the Ukrainian synod's *Acta*) collects several papal acts of different genres under one index
   line. The index has no way to enter them one by one.
7. **The journeys' address word over-reaches.** The sub-heading reads *delectae allocutiones* over every line, but vatican.va
   files 96 of the 210 lines it made addresses among the homilies (§11.2), most of them Masses or Liturgies of the Word
   whose heading names only the place and the hearers. The sub-heading names the section, not each act's kind.
8. **A Marian address at the Appeal hour**: AAS 75 (1983) 923, *Cestochoviae, ad iuventam habita*, opens *W godzinie Apelu
   Jasnogórskiego staję, o Matko, przed Twoim umiłowanym wizerunkiem, ażeby Cię powitać*, addressed to Mary like the
   Appeal of p. 948. vatican.va files it among the speeches ('To youth gathered for the appeal in Jasna Gora (June 18,
   1983)'). It stays an address; it is reported, not decided.

## 10. Tests

- `tools/test/journeys-subheadings.test.ts` covers:
  - the rule, in its printed forms;
  - the Kumasi and Vienna records;
  - the dossier's five acts and the released hold;
  - the `note` genre and the Nota;
  - the vatican.va cross-check: Yamoussoukro's row cites the owner's URL, every row the cross-check added quotes the page
    and a vatican.va homilies URL, and Nancy, which vatican.va files among the speeches, stays an address.
- `harvest-data`, `acta-create`, `genres-data`, `acta-join` and `acta-lost-sections` carry the new counts; `acta-create` pins
  each of the 96 new rows' genre.

## 11. The vatican.va cross-check (the owner's rulings 1–4 of 2026-12-28)

vatican.va's John Paul II shelves were read for 1980–1994 on 2026-12-28 (generic client): the homilies' year indexes and the speeches' month indexes, 7367 items. Each of the 222 new records was matched to the item whose text opens as the AAS text does, on the same date or within four days, in the AAS text's language where vatican.va has it. The decision rule is ruling 2's: a homily where the text says so, or where the text is silent and vatican.va files it among the homilies; otherwise an address.

### 11.1 The thirteen

| Act | AAS | Text | vatican.va | Decision | Id |
|---|---|---|---|---|---|
| Yamoussoukro | 72 (1980) 533 | *Chers jeunes prêtres, qui concélébrez avec moi ce soir* (a concelebrated Mass) | homilies, FR: [hf_jp-ii_hom_19800511_students-africa](https://www.vatican.va/content/john-paul-ii/fr/homilies/1980/documents/hf_jp-ii_hom_19800511_students-africa.html) | homily (ruling 1) | `homily-1980-05-11` (unchanged) |
| Fortaleza | 72 (1980) 937 | silent (names no kind of act) | homilies, PT: [hf_jp-ii_hom_19800709_fortaleza-brazil](https://www.vatican.va/content/john-paul-ii/pt/homilies/1980/documents/hf_jp-ii_hom_19800709_fortaleza-brazil.html) | homily | `homily-1980-07-08-2` |
| Toronto | 77 (1985) 411 | speaks to the readings: *liturgical readings of the Mass* | homilies, EN: [hf_jp-ii_hom_19840915_messa-toronto](https://www.vatican.va/content/john-paul-ii/en/homilies/1984/documents/hf_jp-ii_hom_19840915_messa-toronto.html) | homily | `homily-1984-09-15` |
| Quito | 77 (1985) 846 | speaks to the readings: *primera lectura de la liturgia de hoy* | homilies, ES: [hf_jp-ii_hom_19850130_evangelizzazione](https://www.vatican.va/content/john-paul-ii/es/homilies/1985/documents/hf_jp-ii_hom_19850130_evangelizzazione.html) | homily | `homily-1985-01-30` |
| Salta | 80 (1988) 193 | silent (names no kind of act) | homilies, ES: [hf_jp-ii_hom_19870408_celebraz-salta](https://www.vatican.va/content/john-paul-ii/es/homilies/1987/documents/hf_jp-ii_hom_19870408_celebraz-salta.html) | homily | `homily-1987-04-05` |
| Paraná | 80 (1988) 200 | silent (names no kind of act) | homilies, ES: [hf_jp-ii_hom_19870409_celebraz-parana](https://www.vatican.va/content/john-paul-ii/es/homilies/1987/documents/hf_jp-ii_hom_19870409_celebraz-parana.html) | homily | `homily-1987-04-09` |
| Rosario | 80 (1988) 221 | speaks to the readings: *lectura del Evangelio* | homilies, ES: [hf_jp-ii_hom_19870411_messa-rosario](https://www.vatican.va/content/john-paul-ii/es/homilies/1987/documents/hf_jp-ii_hom_19870411_messa-rosario.html) | homily | `homily-1987-04-11` |
| Maputo | 81 (1989) 350 | speaks to the readings: *segunda Leitura* | homilies, PT: [hf_jp-ii_hom_19880918_mozambico-maputo](https://www.vatican.va/content/john-paul-ii/pt/homilies/1988/documents/hf_jp-ii_hom_19880918_mozambico-maputo.html) | homily | `homily-1988-09-18` |
| Antananarivo | 81 (1989) 1231 | silent (names no kind of act) | homilies, FR: [hf_jp-ii_hom_19890430_antananarivo](https://www.vatican.va/content/john-paul-ii/fr/homilies/1989/documents/hf_jp-ii_hom_19890430_antananarivo.html) | homily | `homily-1989-04-30` |
| Bamako | 82 (1990) 811 | silent (names no kind of act) | homilies, FR: [hf_jp-ii_hom_19900128_bamako](https://www.vatican.va/content/john-paul-ii/fr/homilies/1990/documents/hf_jp-ii_hom_19900128_bamako.html) | homily | `homily-1990-01-28` |
| Luanda | 85 (1993) 510 | silent (names no kind of act) | homilies, PT: [hf_jp-ii_hom_19920607_luanda-angola](https://www.vatican.va/content/john-paul-ii/pt/homilies/1992/documents/hf_jp-ii_hom_19920607_luanda-angola.html) | homily | `homily-1992-06-07` |
| Huelva | 86 (1994) 270 | speaks to the readings: *primera lectura del profeta Isaías* | homilies, ES: [hf_jp-ii_hom_19930614_cinta-huelva](https://www.vatican.va/content/john-paul-ii/es/homilies/1993/documents/hf_jp-ii_hom_19930614_cinta-huelva.html) | homily | `homily-1993-06-14` |
| Nancy | 81 (1989) 689 | to the diocesan synod's members in the cathedral; names no Mass | speeches, FR: [hf_jp-ii_spe_19881010_sinodo-diocesano](https://www.vatican.va/content/john-paul-ii/fr/speeches/1988/october/documents/hf_jp-ii_spe_19881010_sinodo-diocesano.html) | address | `discourse-address-1988-10-10` (unchanged) |

vatican.va names several of these a *Celebración de la Palabra* (Salta, Paraná), not a Mass; it still files them among the homilies, and the texts are silent, so they are homilies by the rule.

### 11.2 The sweep of the other new records

Of the 210 new addresses, vatican.va files 96 among the homilies, the eleven of §11.1 among them. None of the 96 texts names another kind of act. Two name themselves a homily (Belo Horizonte, *comece esta homilia*; Częstochowa 1991, *rozpoczynam tę homilię*), 39 speak to the day's readings, 8 speak within the Mass, and 47 are silent. Each is now a homily by an `ACTA_CREATE_AS` row that quotes the page and the vatican.va homily. The other 114 addresses match vatican.va speeches, or no vatican.va item, and stay addresses. The 4 homilies match vatican.va homilies.

The records whose genre and shelf still differ, kept by the text or a ruling:

- the prayers at Kisangani (72:480), Accra (72:506) and Seoul (76:988), and the Jasna Góra Appeal (75:948): vatican.va files them among the speeches; the texts are prayers addressed to God or Mary (ruling 5 for the Appeal);
- Fatima (74:910): on neither shelf (ruling 5);
- the *Nuntius* to the native peoples (85:832): on neither shelf; the heading names a message.

The 96, by AAS page (`mag:ioannes-paulus-ii/` ids):

| Key | New id | Text | vatican.va |
|---|---|---|---|
| 1980:424 | `homily-1980-05-03` | silent | [19800503_families-africa](https://www.vatican.va/content/john-paul-ii/fr/homilies/1980/documents/hf_jp-ii_hom_19800503_families-africa.html) |
| 1980:448 | `homily-1980-05-04` | silent | [19800504_ordinazioni-zaire](https://www.vatican.va/content/john-paul-ii/fr/homilies/1980/documents/hf_jp-ii_hom_19800504_ordinazioni-zaire.html) |
| 1980:475 | `homily-1980-05-06` | rite | [19800506_kisangani-africa](https://www.vatican.va/content/john-paul-ii/fr/homilies/1980/documents/hf_jp-ii_hom_19800506_kisangani-africa.html) |
| 1980:488 | `homily-1980-05-07` | silent | [19800507_nairobi-africa](https://www.vatican.va/content/john-paul-ii/en/homilies/1980/documents/hf_jp-ii_hom_19800507_nairobi-africa.html) |
| 1980:508 | `homily-1980-05-09` | silent | [19800509_kumasi-africa](https://www.vatican.va/content/john-paul-ii/en/homilies/1980/documents/hf_jp-ii_hom_19800509_kumasi-africa.html) |
| 1980:524 | `homily-1980-05-10` | silent | [19800510_ouagadougou-africa](https://www.vatican.va/content/john-paul-ii/fr/homilies/1980/documents/hf_jp-ii_hom_19800510_ouagadougou-africa.html) |
| 1980:690 | `homily-1980-05-30` | silent | [19800530_parigi-francia](https://www.vatican.va/content/john-paul-ii/fr/homilies/1980/documents/hf_jp-ii_hom_19800530_parigi-francia.html) |
| 1980:706 | `homily-1980-05-31` | silent | [19800531_lavoratori-francia](https://www.vatican.va/content/john-paul-ii/fr/homilies/1980/documents/hf_jp-ii_hom_19800531_lavoratori-francia.html) |
| 1980:716 | `homily-1980-06-01` | silent | [19800601_parigi-francia](https://www.vatican.va/content/john-paul-ii/fr/homilies/1980/documents/hf_jp-ii_hom_19800601_parigi-francia.html) |
| 1980:825 | `homily-1980-06-30` | rite | [19800630_brasilia](https://www.vatican.va/content/john-paul-ii/pt/homilies/1980/documents/hf_jp-ii_hom_19800630_brasilia.html) |
| 1980:836 | `homily-1980-07-01-1` | self | [19800701_youth-brazil](https://www.vatican.va/content/john-paul-ii/pt/homilies/1980/documents/hf_jp-ii_hom_19800701_youth-brazil.html) |
| 1980:841 | `homily-1980-07-01-2` | silent | [19800701_families-brazil](https://www.vatican.va/content/john-paul-ii/pt/homilies/1980/documents/hf_jp-ii_hom_19800701_families-brazil.html) |
| 1980:909 | `homily-1980-07-06` | reading | [19800706_curitiba-brazil](https://www.vatican.va/content/john-paul-ii/pt/homilies/1980/documents/hf_jp-ii_hom_19800706_curitiba-brazil.html) |
| 1980:924 | `homily-1980-07-07` | silent | [19800707_recife-brazil](https://www.vatican.va/content/john-paul-ii/pt/homilies/1980/documents/hf_jp-ii_hom_19800707_recife-brazil.html) |
| 1980:932 | `homily-1980-07-08-1` | rite | [19800708_belem-brazil](https://www.vatican.va/content/john-paul-ii/pt/homilies/1980/documents/hf_jp-ii_hom_19800708_belem-brazil.html) |
| 1980:937 | `homily-1980-07-08-2` | silent | [19800709_fortaleza-brazil](https://www.vatican.va/content/john-paul-ii/pt/homilies/1980/documents/hf_jp-ii_hom_19800709_fortaleza-brazil.html) |
| 1981:42 | `homily-1980-11-15` | reading | [19801115_colonia-germany](https://www.vatican.va/content/john-paul-ii/de/homilies/1980/documents/hf_jp-ii_hom_19801115_colonia-germany.html) |
| 1981:105 | `homily-1980-11-19` | reading | [19801119_monaco-germany](https://www.vatican.va/content/john-paul-ii/de/homilies/1980/documents/hf_jp-ii_hom_19801119_monaco-germany.html) |
| 1981:362 | `homily-1981-02-19-1` | silent | [19810219_famiglie](https://www.vatican.va/content/john-paul-ii/en/homilies/1981/documents/hf_jp-ii_hom_19810219_famiglie.html) |
| 1981:384 | `homily-1981-02-21` | reading | [19810221_agricoltori](https://www.vatican.va/content/john-paul-ii/en/homilies/1981/documents/hf_jp-ii_hom_19810221_agricoltori.html) |
| 1981:398 | `homily-1981-02-22` | rite | [19810222_indigeni](https://www.vatican.va/content/john-paul-ii/en/homilies/1981/documents/hf_jp-ii_hom_19810222_indigeni.html) |
| 1982:919 | `homily-1982-05-29` | silent | [19820529_canterbury](https://www.vatican.va/content/john-paul-ii/en/homilies/1982/documents/hf_jp-ii_hom_19820529_canterbury.html) |
| 1983:287 | `homily-1982-11-03` | silent | [19821103_giovani-madrid](https://www.vatican.va/content/john-paul-ii/es/homilies/1982/documents/hf_jp-ii_hom_19821103_giovani-madrid.html) |
| 1983:293 | `homily-1982-11-04` | reading | [19821104_segovia](https://www.vatican.va/content/john-paul-ii/es/homilies/1982/documents/hf_jp-ii_hom_19821104_segovia.html) |
| 1983:703 | `homily-1983-03-03` | silent | [19830303_san-jose-sabana](https://www.vatican.va/content/john-paul-ii/es/homilies/1983/documents/hf_jp-ii_hom_19830303_san-jose-sabana.html) |
| 1983:718 | `homily-1983-03-04` | rite | [19830304_managua](https://www.vatican.va/content/john-paul-ii/es/homilies/1983/documents/hf_jp-ii_hom_19830304_managua.html) |
| 1983:729 | `homily-1983-03-05` | rite | [19830306_san-salvador](https://www.vatican.va/content/john-paul-ii/es/homilies/1983/documents/hf_jp-ii_hom_19830306_san-salvador.html) |
| 1983:734 | `homily-1983-03-07` | silent | [19830307_campo-di-marte](https://www.vatican.va/content/john-paul-ii/es/homilies/1983/documents/hf_jp-ii_hom_19830307_campo-di-marte.html) |
| 1983:750 | `homily-1983-03-08-1` | silent | [19830308_tegucigalpa](https://www.vatican.va/content/john-paul-ii/es/homilies/1983/documents/hf_jp-ii_hom_19830308_tegucigalpa.html) |
| 1983:756 | `homily-1983-03-08-2` | reading | [19830308_san-pedro-sula](https://www.vatican.va/content/john-paul-ii/es/homilies/1983/documents/hf_jp-ii_hom_19830308_san-pedro-sula.html) |
| 1983:760 | `homily-1983-03-09-1` | reading | [19830309_belize](https://www.vatican.va/content/john-paul-ii/en/homilies/1983/documents/hf_jp-ii_hom_19830309_belize.html) |
| 1983:891 | `homily-1983-06-16` | reading | [19830616_cattedrale-varsavia](https://www.vatican.va/content/john-paul-ii/pl/homilies/1983/documents/hf_jp-ii_hom_19830616_cattedrale-varsavia.html) |
| 1983:906 | `homily-1983-06-17` | reading | [19830617_stadio-x-anno](https://www.vatican.va/content/john-paul-ii/pl/homilies/1983/documents/hf_jp-ii_hom_19830617_stadio-x-anno.html) |
| 1983:913 | `homily-1983-06-18-1` | silent | [19830618_niepokalanow](https://www.vatican.va/content/john-paul-ii/it/homilies/1983/documents/hf_jp-ii_hom_19830618_niepokalanow.html) |
| 1983:928 | `homily-1983-06-18-2` | reading | [19830619_jasna-gora](https://www.vatican.va/content/john-paul-ii/it/homilies/1983/documents/hf_jp-ii_hom_19830619_jasna-gora.html) |
| 1983:974 | `homily-1983-06-21-2` | silent | [19830621_santa-anna](https://www.vatican.va/content/john-paul-ii/it/homilies/1983/documents/hf_jp-ii_hom_19830621_santa-anna.html) |
| 1984:139 | `homily-1983-09-10` | silent | [19830910_celebrazione-vespri](https://www.vatican.va/content/john-paul-ii/de/homilies/1983/documents/hf_jp-ii_hom_19830910_celebrazione-vespri.html) |
| 1984:167 | `homily-1983-09-12` | reading | [19830912_duomo-s-stefano](https://www.vatican.va/content/john-paul-ii/de/homilies/1983/documents/hf_jp-ii_hom_19830912_duomo-s-stefano.html) |
| 1984:967 | `homily-1984-05-04` | reading | [19840504_messa-kwangju](https://www.vatican.va/content/john-paul-ii/en/homilies/1984/documents/hf_jp-ii_hom_19840504_messa-kwangju.html) |
| 1984:994 | `homily-1984-05-06-2` | silent | [19840506_conferenza-pastorale-coreana](https://www.vatican.va/content/john-paul-ii/en/homilies/1984/documents/hf_jp-ii_hom_19840506_conferenza-pastorale-coreana.html) |
| 1984:1015 | `homily-1984-05-09` | reading | [19840509_nome-maria](https://www.vatican.va/content/john-paul-ii/en/homilies/1984/documents/hf_jp-ii_hom_19840509_nome-maria.html) |
| 1984:1022 | `homily-1984-05-10` | reading | [19840510_messa-pace](https://www.vatican.va/content/john-paul-ii/it/homilies/1984/documents/hf_jp-ii_hom_19840510_messa-pace.html) |
| 1985:16 | `homily-1984-06-12` | silent | [19840612_messa-lugano](https://www.vatican.va/content/john-paul-ii/it/homilies/1984/documents/hf_jp-ii_hom_19840612_messa-lugano.html) |
| 1985:45 | `homily-1984-06-14` | reading | [19840614_concelebrazione-flueli](https://www.vatican.va/content/john-paul-ii/de/homilies/1984/documents/hf_jp-ii_hom_19840614_concelebrazione-flueli.html) |
| 1985:383 | `homily-1984-09-09` | silent | [19840909_universita-quebec](https://www.vatican.va/content/john-paul-ii/fr/homilies/1984/documents/hf_jp-ii_hom_19840909_universita-quebec.html) |
| 1985:411 | `homily-1984-09-15` | reading | [19840915_messa-toronto](https://www.vatican.va/content/john-paul-ii/en/homilies/1984/documents/hf_jp-ii_hom_19840915_messa-toronto.html) |
| 1985:828 | `homily-1985-01-27` | reading | [19850127_celebrazione-caracas](https://www.vatican.va/content/john-paul-ii/es/homilies/1985/documents/hf_jp-ii_hom_19850127_celebrazione-caracas.html) |
| 1985:846 | `homily-1985-01-30` | reading | [19850130_evangelizzazione](https://www.vatican.va/content/john-paul-ii/es/homilies/1985/documents/hf_jp-ii_hom_19850130_evangelizzazione.html) |
| 1985:874 | `homily-1985-02-03` | silent | [19850203_cuzco](https://www.vatican.va/content/john-paul-ii/es/homilies/1985/documents/hf_jp-ii_hom_19850203_cuzco.html) |
| 1986:536 | `homily-1985-05-16` | rite | [19850516_ascensione](https://www.vatican.va/content/john-paul-ii/de/homilies/1985/documents/hf_jp-ii_hom_19850516_ascensione.html) |
| 1986:545 | `homily-1985-05-17` | silent | [19850517_ieper](https://www.vatican.va/content/john-paul-ii/nl/homilies/1985/documents/hf_jp-ii_hom_19850517_ieper.html) |
| 1986:562 | `homily-1985-05-20` | silent | [19850520_artisti](https://www.vatican.va/content/john-paul-ii/fr/homilies/1985/documents/hf_jp-ii_hom_19850520_artisti.html) |
| 1986:28 | `homily-1985-08-09` | silent | [19850808_lome-togo](https://www.vatican.va/content/john-paul-ii/fr/homilies/1985/documents/hf_jp-ii_hom_19850808_lome-togo.html) |
| 1986:62 | `homily-1985-08-14` | silent | [19850814_bangui](https://www.vatican.va/content/john-paul-ii/fr/homilies/1985/documents/hf_jp-ii_hom_19850814_bangui.html) |
| 1986:77 | `homily-1985-08-17` | reading | [19850817_giovani-nairobi](https://www.vatican.va/content/john-paul-ii/en/homilies/1985/documents/hf_jp-ii_hom_19850817_giovani-nairobi.html) |
| 1987:73 | `homily-1986-07-03` | reading | [19860703_chiquinquira](https://www.vatican.va/content/john-paul-ii/es/homilies/1986/documents/hf_jp-ii_hom_19860703_chiquinquira.html) |
| 1987:101 | `homily-1986-07-06` | silent | [19860706_cartagena](https://www.vatican.va/content/john-paul-ii/es/homilies/1986/documents/hf_jp-ii_hom_19860706_cartagena.html) |
| 1987:310 | `homily-1986-10-05` | silent | [19861005_paray-le-monial-francia](https://www.vatican.va/content/john-paul-ii/fr/homilies/1986/documents/hf_jp-ii_hom_19861005_paray-le-monial-francia.html) |
| 1987:922 | `homily-1986-11-20` | reading | [19861120_stadio-singapore](https://www.vatican.va/content/john-paul-ii/en/homilies/1986/documents/hf_jp-ii_hom_19861120_stadio-singapore.html) |
| 1987:983 | `homily-1986-12-01` | silent | [19861201_seychelles](https://www.vatican.va/content/john-paul-ii/it/homilies/1986/documents/hf_jp-ii_hom_19861201_seychelles.html) |
| 1988:134 | `homily-1987-04-01` | reading | [19870401_messa-montevideo](https://www.vatican.va/content/john-paul-ii/es/homilies/1987/documents/hf_jp-ii_hom_19870401_messa-montevideo.html) |
| 1988:140 | `homily-1987-04-02` | silent | [19870402_incontro-emarginati](https://www.vatican.va/content/john-paul-ii/es/homilies/1987/documents/hf_jp-ii_hom_19870402_incontro-emarginati.html) |
| 1988:193 | `homily-1987-04-05` | silent | [19870408_celebraz-salta](https://www.vatican.va/content/john-paul-ii/es/homilies/1987/documents/hf_jp-ii_hom_19870408_celebraz-salta.html) |
| 1988:178 | `homily-1987-04-07` | reading | [19870405_campesinos-indigeni](https://www.vatican.va/content/john-paul-ii/es/homilies/1987/documents/hf_jp-ii_hom_19870405_campesinos-indigeni.html) |
| 1988:200 | `homily-1987-04-09` | silent | [19870409_celebraz-parana](https://www.vatican.va/content/john-paul-ii/es/homilies/1987/documents/hf_jp-ii_hom_19870409_celebraz-parana.html) |
| 1988:221 | `homily-1987-04-11` | reading | [19870411_messa-rosario](https://www.vatican.va/content/john-paul-ii/es/homilies/1987/documents/hf_jp-ii_hom_19870411_messa-rosario.html) |
| 1988:305 | `homily-1987-05-01-2` | silent | [19870501_fedeli-munster](https://www.vatican.va/content/john-paul-ii/de/homilies/1987/documents/hf_jp-ii_hom_19870501_fedeli-munster.html) |
| 1988:327 | `homily-1987-05-04` | reading | [19870504_conceleb-spira](https://www.vatican.va/content/john-paul-ii/de/homilies/1987/documents/hf_jp-ii_hom_19870504_conceleb-spira.html) |
| 1988:398 | `homily-1987-06-09-1` | silent | [19870609_celebraz-parola-lublino](https://www.vatican.va/content/john-paul-ii/pl/homilies/1987/documents/hf_jp-ii_hom_19870609_celebraz-parola-lublino.html) |
| 1988:424 | `homily-1987-06-11-1` | reading | [19870611_messa-stettino](https://www.vatican.va/content/john-paul-ii/pl/homilies/1987/documents/hf_jp-ii_hom_19870611_messa-stettino.html) |
| 1988:441 | `homily-1987-06-11-2` | silent | [19870611_gente-mare](https://www.vatican.va/content/john-paul-ii/pl/homilies/1987/documents/hf_jp-ii_hom_19870611_gente-mare.html) |
| 1988:448 | `homily-1987-06-12-1` | silent | [19870612_giovani-danzica](https://www.vatican.va/content/john-paul-ii/pl/homilies/1987/documents/hf_jp-ii_hom_19870612_giovani-danzica.html) |
| 1988:456 | `homily-1987-06-12-2` | reading | [19870612_mondo-lavoro-danzica](https://www.vatican.va/content/john-paul-ii/pl/homilies/1987/documents/hf_jp-ii_hom_19870612_mondo-lavoro-danzica.html) |
| 1988:476 | `homily-1987-06-13` | silent | [19870613_mondo-cultura-varsavia](https://www.vatican.va/content/john-paul-ii/pl/homilies/1987/documents/hf_jp-ii_hom_19870613_mondo-cultura-varsavia.html) |
| 1989:211 | `homily-1988-06-23-1` | reading | [19880623_duomo-vienna](https://www.vatican.va/content/john-paul-ii/de/homilies/1988/documents/hf_jp-ii_hom_19880623_duomo-vienna.html) |
| 1989:222 | `homily-1988-06-23-2` | silent | [19880624_eisenstadt-trausdorf](https://www.vatican.va/content/john-paul-ii/de/homilies/1988/documents/hf_jp-ii_hom_19880624_eisenstadt-trausdorf.html) |
| 1989:350 | `homily-1988-09-18` | reading | [19880918_mozambico-maputo](https://www.vatican.va/content/john-paul-ii/pt/homilies/1988/documents/hf_jp-ii_hom_19880918_mozambico-maputo.html) |
| 1989:1231 | `homily-1989-04-30` | silent | [19890430_antananarivo](https://www.vatican.va/content/john-paul-ii/fr/homilies/1989/documents/hf_jp-ii_hom_19890430_antananarivo.html) |
| 1990:164 | `homily-1989-10-10` | reading | [19891010_yogyakarta](https://www.vatican.va/content/john-paul-ii/en/homilies/1989/documents/hf_jp-ii_hom_19891010_yogyakarta.html) |
| 1990:181 | `homily-1989-10-14` | silent | [19891014_port-louis](https://www.vatican.va/content/john-paul-ii/fr/homilies/1989/documents/hf_jp-ii_hom_19891014_port-louis.html) |
| 1990:804 | `homily-1990-01-26` | reading | [19900126_capo-verde-praia](https://www.vatican.va/content/john-paul-ii/pt/homilies/1990/documents/hf_jp-ii_hom_19900126_capo-verde-praia.html) |
| 1990:811 | `homily-1990-01-28` | silent | [19900128_bamako](https://www.vatican.va/content/john-paul-ii/fr/homilies/1990/documents/hf_jp-ii_hom_19900128_bamako.html) |
| 1990:1408 | `homily-1990-05-07` | reading | [19900507_veracruz](https://www.vatican.va/content/john-paul-ii/es/homilies/1990/documents/hf_jp-ii_hom_19900507_veracruz.html) |
| 1990:1415 | `homily-1990-05-08` | reading | [19900508_san-juan-de-los-lagos](https://www.vatican.va/content/john-paul-ii/es/homilies/1990/documents/hf_jp-ii_hom_19900508_san-juan-de-los-lagos.html) |
| 1990:1428 | `homily-1990-05-10` | reading | [19900510_chihuahua](https://www.vatican.va/content/john-paul-ii/es/homilies/1990/documents/hf_jp-ii_hom_19900510_chihuahua.html) |
| 1990:1434 | `homily-1990-05-11` | reading | [19900511_tuxtla-gutierrez](https://www.vatican.va/content/john-paul-ii/es/homilies/1990/documents/hf_jp-ii_hom_19900511_tuxtla-gutierrez.html) |
| 1991:230 | `homily-1990-09-10` | silent | [19900910_yamoussoukro](https://www.vatican.va/content/john-paul-ii/fr/homilies/1990/documents/hf_jp-ii_hom_19900910_yamoussoukro.html) |
| 1992:878 | `homily-1991-08-15` | self | [19910815_jasna-gora-gmg](https://www.vatican.va/content/john-paul-ii/pl/homilies/1991/documents/hf_jp-ii_hom_19910815_jasna-gora-gmg.html) |
| 1992:892 | `homily-1991-08-16` | silent | [19910816_messa-esztergom](https://www.vatican.va/content/john-paul-ii/it/homilies/1991/documents/hf_jp-ii_hom_19910816_messa-esztergom.html) |
| 1992:897 | `homily-1991-08-20` | silent | [19910820_messa-budapest](https://www.vatican.va/content/john-paul-ii/it/homilies/1991/documents/hf_jp-ii_hom_19910820_messa-budapest.html) |
| 1992:620 | `homily-1991-10-14` | reading | [19911014_sao-luis](https://www.vatican.va/content/john-paul-ii/pt/homilies/1991/documents/hf_jp-ii_hom_19911014_sao-luis.html) |
| 1993:500 | `homily-1992-06-06` | rite | [19920606_sao-tome](https://www.vatican.va/content/john-paul-ii/pt/homilies/1992/documents/hf_jp-ii_hom_19920606_sao-tome.html) |
| 1993:510 | `homily-1992-06-07` | silent | [19920607_luanda-angola](https://www.vatican.va/content/john-paul-ii/pt/homilies/1992/documents/hf_jp-ii_hom_19920607_luanda-angola.html) |
| 1993:802 | `homily-1992-10-12` | reading | [19921012_altagracia](https://www.vatican.va/content/john-paul-ii/es/homilies/1992/documents/hf_jp-ii_hom_19921012_altagracia.html) |
| 1993:959 | `homily-1993-02-10` | reading | [19930210_khartoum](https://www.vatican.va/content/john-paul-ii/en/homilies/1993/documents/hf_jp-ii_hom_19930210_khartoum.html) |
| 1994:270 | `homily-1993-06-14` | reading | [19930614_cinta-huelva](https://www.vatican.va/content/john-paul-ii/es/homilies/1993/documents/hf_jp-ii_hom_19930614_cinta-huelva.html) |
### 11.3 The bull's incipit, *Cum Synodus* (AAS 72 (1980) 685)

Confirmed. The sources:

- **The volume**, p. 685: after the heading *V / Litterae Apostolicae sub plumbo datae quibus Exc.mus Coadiutor nominatur. /
  LEOPOLITANA UCRAINORUM / IOANNES PAULUS EPISCOPUS SERVUS SERVORUM DEI* and the salutation *Venerabili Fratri Miroslao
  Ivano Lubachivsky, … salutem et Apostolicam Benedictionem.*, the body opens *Cum Synodus Extraordinaria Episcoporum ritus
  byzantini Ucrainorum, per Apostolicas Nostras Litteras «Probe nostis» die i mensis Martii huius anni indicta, ad finem
  feliciter pervenerit*. It closes, p. 686, *Datum Romae, apud S. Petrum, die vicesimo septimo mensis Martii, anno Domini
  millesimo nongentesimo octogesimo*.
- **The chronological index** (aas-72-1980.txt ll. 584–592, `XIV - ACTA SYNODALIA`) enters only the dossier, *Acta Synodi
  extraordinariae hierarchiae ecclesiae catholicae Ucrainorum … 674*, with no incipit for any of its pieces.
- **The Index rerum analyticus** (PDF pp. 1311 ff.) enters *Synodi acta extraordinariae hierarchiae ecclesiae catholicae
  ritus byzantini Ucrainorum ad indicandos candidatos relate ad nominationem coadiutoris cum iure successionis Card. Slipyi
  a S. P. convocatae, 674*, and *Ucraini. V. Synodi acta.*, again with no incipit.
- **The Index nominum personarum** cites *Lubachivsky M. I., 372* (the chronicle's note of the nomination, p. 372) and
  *Slipyj Card. J., 372, 675, 684*. Neither cites p. 685.
- **vatican.va** does not carry the bull. It is not among John Paul II's apostolic constitutions (the shelf's listing
  has no item of 27 March 1980) nor his apostolic letters or letters of 1980. It carries the convocation letter on the
  letters shelf, in Latin, which corroborates the bull's citation of it: 'Letter of notification to attend the
  Extraordinary Synod of the Ukrainian Bishops (March 1, 1980)',
  https://www.vatican.va/content/john-paul-ii/la/letters/1980/documents/hf_jp-ii_let_19800301_sin-vesc-ucraini.html,
  opening *Venerabiles Fratres, salutem, et Apostolicam Benedictionem, Probe nostis, Venerabiles Fratres*. It also carries
  the closing allocution of p. 684 among the speeches (hf_jp-ii_spe_19800327_concl-sinodo-ucraina) and the homily of
  p. 675 among the homilies (hf_jp-ii_hom_19800324_sinodo-vescovi-ucraini).

So `mag:ioannes-paulus-ii/cum-synodus-1980` stands, the incipit read after the salutation as for every bull.

### 11.4 The joint declarations (research only; no genre added)

vatican.va files every joint declaration it carries on the **speeches** shelf, under the Pope who signed it, titled
"Common Declaration" or "Joint Declaration". None has a shelf of its own. The AAS indexes them under their own headings
(`DECLARATIO COMMUNIS`, `DECLARATIONES COMMUNES`, `DECLARATIONES CONIUNCTAE`, once `DECLARATIO`), or within a journey's
lines. The category `Declarationes communes` (and `Declaratio`) is `harvested: 'no'`, so **every one is held: no record
exists for any of them**.

| AAS | Date | Co-signatory | AAS heading | vatican.va (speeches) |
|---|---|---|---|---|
| 58 (1966) 20 | 1965-12-07 | Athenagoras I (Ecumenical Patriarch) | DECLARATIONES COMMUNES | [hf_p-vi_spe_19651207_common-declaration](https://www.vatican.va/content/paul-vi/en/speeches/1965/documents/hf_p-vi_spe_19651207_common-declaration.html) |
| 58 (1966) 286 | 1966-03-24 | Michael Ramsey (Canterbury) | DECLARATIONES COMMUNES | [hf_p-vi_spe_19660324_anglicani-cattolici](https://www.vatican.va/content/paul-vi/en/speeches/1966/documents/hf_p-vi_spe_19660324_anglicani-cattolici.html) |
| 59 (1967) 1054 | 1967-10-28 | Athenagoras I | DECLARATIO COMMUNIS | not found (October 1967 has only the greeting, hf_p-vi_spe_19671028_saluto-athenagoras) |
| 62 (1970) 416 | 1970-05-12 | Vasken I (Armenian Catholicos) | DECLARATIO COMMUNIS | [hf_p-vi_spe_19700512_vasken-i-dichiarazione](https://www.vatican.va/content/paul-vi/fr/speeches/1970/documents/hf_p-vi_spe_19700512_vasken-i-dichiarazione.html) |
| 63 (1971) 814 | 1971-10-27 | Ignatius Jacob III (Syrian Orthodox) | DECLARATIO COMMUNIS | [hf_p-vi_spe_19711027_dichiarazione-comune](https://www.vatican.va/content/paul-vi/en/speeches/1971/october/documents/hf_p-vi_spe_19711027_dichiarazione-comune.html) |
| 65 (1973) 299 | 1973-05-10 | Shenouda III (Coptic Orthodox) | DECLARATIO COMMUNIS | [hf_p-vi_spe_19730510_dichiarazione-comune](https://www.vatican.va/content/paul-vi/en/speeches/1973/may/documents/hf_p-vi_spe_19730510_dichiarazione-comune.html) |
| 69 (1977) 286 | 1977-04-29 | Donald Coggan (Canterbury) | DECLARATIO COMMUNIS | [hf_p-vi_spe_19770429_dichiarazione-comune](https://www.vatican.va/content/paul-vi/en/speeches/1977/april/documents/hf_p-vi_spe_19770429_dichiarazione-comune.html) |
| 71 (1979) 1603 | 1979-11-30 | Dimitrios I | journey line (*Declaratio communis publici iuris facta*) | [hf_jp-ii_spe_19791130_dichiarazione-jpii-dimitrios](https://www.vatican.va/content/john-paul-ii/es/speeches/1979/november/documents/hf_jp-ii_spe_19791130_dichiarazione-jpii-dimitrios.html) |
| 74 (1982) 924 | 1982-05-29 | Robert Runcie (Canterbury) | journey line (*Communis « Declaratio »*) | [hf_jp-ii_spe_19820529_dichiarazione-comune](https://www.vatican.va/content/john-paul-ii/en/speeches/1982/may/documents/hf_jp-ii_spe_19820529_dichiarazione-comune.html) |
| 80 (1988) 252 | 1987-12-07 | Dimitrios I | DECLARATIO | [hf_jp-ii_spe_19871207_dichiarazione-comune](https://www.vatican.va/content/john-paul-ii/en/speeches/1987/december/documents/hf_jp-ii_spe_19871207_dichiarazione-comune.html) |
| 82 (1990) 323 | 1989-10-02 | Robert Runcie | DECLARATIO | [hf_jp-ii_spe_19891002_dichiaraz-comune](https://www.vatican.va/content/john-paul-ii/en/speeches/1989/october/documents/hf_jp-ii_spe_19891002_dichiaraz-comune.html) |
| 87 (1995) 685 | 1994-11-11 | Mar Dinkha IV (Assyrian Church of the East), Christological | DECLARATIO | [hf_jp-ii_spe_19941111_dichiarazione-cristologica](https://www.vatican.va/content/john-paul-ii/en/speeches/1994/november/documents/hf_jp-ii_spe_19941111_dichiarazione-cristologica.html) |
| 88 (1996) 240 | 1995-06-29 | Bartholomew I | DECLARATIO COMMUNIS | [hf_jp-ii_spe_19950629_dichiaraz-comune](https://www.vatican.va/content/john-paul-ii/it/speeches/1995/june/documents/hf_jp-ii_spe_19950629_dichiaraz-comune.html) |
| 89 (1997) 90 | 1996-12-13 | Karekin I (Armenian Catholicos), Christological | DECLARATIO COMMUNIS | [hf_jp-ii_spe_19961213_dichiarazione-comune](https://www.vatican.va/content/john-paul-ii/en/speeches/1996/december/documents/hf_jp-ii_spe_19961213_dichiarazione-comune.html) |
| 93 (2001) 511 | 2001-05-04 | Christodoulos (Athens) | DECLARATIONES CONIUNCTAE | [hf_jp-ii_spe_20010504_joint-declaration](https://www.vatican.va/content/john-paul-ii/en/speeches/2001/may/documents/hf_jp-ii_spe_20010504_joint-declaration.html) |
| 93 (2001) 837 | 2001-09-27 | Karekin II | DECLARATIONES CONIUNCTAE | [hf_jp-ii_spe_20010927_decl-jp-ii-karekin-ii](https://www.vatican.va/content/john-paul-ii/en/speeches/2001/september/documents/hf_jp-ii_spe_20010927_decl-jp-ii-karekin-ii.html) |
| 94 (2002) 656 | 2002-06-10 | Bartholomew I (environmental ethics) | DECLARATIONES CONIUNCTAE | [hf_jp-ii_spe_20020610_venice-declaration](https://www.vatican.va/content/john-paul-ii/en/speeches/2002/june/documents/hf_jp-ii_spe_20020610_venice-declaration.html) |
| 94 (2002) 716 | 2002-10-12 | Teoctist (Romania) | DECLARATIONES CONIUNCTAE | [hf_jp-ii_spe_20021012_john-paul-ii-teoctist](https://www.vatican.va/content/john-paul-ii/en/speeches/2002/october/documents/hf_jp-ii_spe_20021012_john-paul-ii-teoctist.html) |
| 96 (2004) 737 | 2004-06-29 | Bartholomew I | DECLARATIO COMMUNIS | [hf_jp-ii_spe_20040701_jp-ii-bartholomew-i](https://www.vatican.va/content/john-paul-ii/en/speeches/2004/july/documents/hf_jp-ii_spe_20040701_jp-ii-bartholomew-i.html), dated 1 July 2004 |
| 98 (2006) 919 | 2006-11-23 | Rowan Williams (Canterbury) | DECLARATIONES COMMUNES | [hf_ben-xvi_spe_20061123_common-decl](https://www.vatican.va/content/benedict-xvi/en/speeches/2006/november/documents/hf_ben-xvi_spe_20061123_common-decl.html) |
| 98 (2006) 921 | 2006-11-30 | Bartholomew I | DECLARATIONES COMMUNES | [hf_ben-xvi_spe_20061130_dichiarazione-comune](https://www.vatican.va/content/benedict-xvi/en/speeches/2006/november/documents/hf_ben-xvi_spe_20061130_dichiarazione-comune.html) |
| 99 (2007) 48 | 2006-12-14 | Christodoulos | DECLARATIONES COMMUNES | [hf_ben_xvi_spe_20061214_common-declaration](https://www.vatican.va/content/benedict-xvi/en/speeches/2006/december/documents/hf_ben_xvi_spe_20061214_common-declaration.html) |
| 99 (2007) 591 | 2007-06-16 | Chrysostomos II (Cyprus) | DECLARATIONES COMMUNES | [hf_ben-xvi_spe_20070616_chrysostomos-ii](https://www.vatican.va/content/benedict-xvi/en/speeches/2007/june/documents/hf_ben-xvi_spe_20070616_chrysostomos-ii.html) ('Visit … - Common Declaration') |
| 106 (2014) 967 | 2014-11-30 | Bartholomew I | DECLARATIO COMMUNIS | [papa-francesco_20141130_turchia-firma-dichiarazione](https://www.vatican.va/content/francesco/en/speeches/2014/november/documents/papa-francesco_20141130_turchia-firma-dichiarazione.html) |
| 108 (2016) 209 | 2016-02-12 | Kirill (Moscow) | DECLARATIONES COMMUNES | [papa-francesco_20160212_dichiarazione-comune-kirill](https://www.vatican.va/content/francesco/en/speeches/2016/february/documents/papa-francesco_20160212_dichiarazione-comune-kirill.html) |
| 108 (2016) 534 | 2016-04-16 | Bartholomew I and Ieronymos II (Lesbos, three signatories) | DECLARATIONES COMMUNES | [papa-francesco_20160416_lesvos-dichiarazione-congiunta](https://www.vatican.va/content/francesco/en/speeches/2016/april/documents/papa-francesco_20160416_lesvos-dichiarazione-congiunta.html) |
| 108 (2016) 789 | 2016-06-26 | Karekin II | DECLARATIONES COMMUNES | [papa-francesco_20160626_armenia-dichiarazione-congiunta](https://www.vatican.va/content/francesco/en/speeches/2016/june/documents/papa-francesco_20160626_armenia-dichiarazione-congiunta.html) |
| 108 (2016) 1260 | 2016-10-31 | the Lutheran World Federation (Lund) | DECLARATIONES COMMUNES | not on a papal shelf: the journey page links the Press Office's 'Joint Statement' |
| 109 (2017) 508 | 2017-04-28/29 | Tawadros II (Coptic Orthodox) | DECLARATIO COMMUNIS, and a journey line | inside the speech page [papa-francesco_20170428_egitto-tawadros-ii](https://www.vatican.va/content/francesco/en/speeches/2017/april/documents/papa-francesco_20170428_egitto-tawadros-ii.html), as its second part |
| 111 (2019) 2003 | 2019-11-18 | (Secretariat of State, *de universali valetudine*) | under SECRETARIA STATUS | not a papal act; not checked |
| 116 (2024) 1139 | 2024-09-05 | Nasaruddin Umar, Grand Imam of the Istiqlal Mosque | DECLARATIO COMMUNIS | inside the speech page [20240905-indonesia-incontro-interreligioso](https://www.vatican.va/content/francesco/en/speeches/2024/september/documents/20240905-indonesia-incontro-interreligioso.html), 'Joint Declaration of Istiqlal 2024' |

vatican.va also files among the speeches joint declarations the AAS index does not enter as such: Runcie at Accra
(1980-05-09, hf_jp-ii_spe_19800509_runcie-accra), Zakka I Iwas (1984-06-23, hf_jp-ii_spe_19840623_jp-ii-zakka-i) and
Carey (1996-12-05, hf_jp-ii_spe_19961205_dichiarazione-comune).

**Would a `common-declaration` genre gather them?** Yes, consistently for the AAS's own headings: 29 entries, all now
held, each a text signed by the Pope and another party, under one of four heading forms. Its points to decide:

- **Issuer.** The schema has one issuer per record (`issuerId`, `issuerType`), and no co-issuer. The co-signatories are
  not in CRPDR or COECDR, and most are heads of other Churches; the Lund and Istiqlal texts are signed by a federation and
  by an imam. The narrowest fit is `issuerTypes: ['pope']`, the Pope as the Catholic signatory, `issuerId` his
  `rp:` id. The co-signatory would need a new optional field (say `coSignatories`, free text or an id in a new
  namespace), as `promulgatedBy` was added for the synods. A new issuer type for the other party would break invariant 16
  (namespace iff type) and would make the record the other Church's act.
- **Scope and weight.** A joint declaration binds no one; it states a shared understanding. The register and ceiling of
  the other pastoral vehicles (authentic-ordinary, as for `note`) would fit; the Christological declarations (1994, 1996)
  carry doctrinal content, still at that register.
- **Reach.** The Lund and Istiqlal texts, and the 2019 Secretariat of State text, are joint with non-Church or
  non-Christian parties. One genre can hold them, or the genre can be limited to ecumenical declarations and those be
  held. This is for the owner.

### 11.5 The renames

159 ids change, all John Paul II's: 96 by the genre change, and 63 by the ordinal, a homily or address of the same day
leaving or joining the sequence. Each is the same act at the same page; the pins are updated. The table:


| Old id | New id | Acta | Change |
|---|---|---|---|
| `discourse-address-1980-05-03-1` | `homily-1980-05-03` | AAS 72 424 | genre |
| `discourse-address-1980-05-03-2` | `discourse-address-1980-05-03-1` | AAS 72 430 | ordinal |
| `discourse-address-1980-05-03-3` | `discourse-address-1980-05-03-2` | AAS 72 440 | ordinal |
| `discourse-address-1980-05-03-4` | `discourse-address-1980-05-03-3` | AAS 72 445 | ordinal |
| `discourse-address-1980-05-04-1` | `homily-1980-05-04` | AAS 72 448 | genre |
| `discourse-address-1980-05-04-2` | `discourse-address-1980-05-04-1` | AAS 72 454 | ordinal |
| `discourse-address-1980-05-04-3` | `discourse-address-1980-05-04-2` | AAS 72 460 | ordinal |
| `discourse-address-1980-05-06-1` | `homily-1980-05-06` | AAS 72 475 | genre |
| `discourse-address-1980-05-06-2` | `discourse-address-1980-05-06` | AAS 72 481 | ordinal |
| `discourse-address-1980-05-07-1` | `homily-1980-05-07` | AAS 72 488 | genre |
| `discourse-address-1980-05-07-2` | `discourse-address-1980-05-07-1` | AAS 72 493 | ordinal |
| `discourse-address-1980-05-07-3` | `discourse-address-1980-05-07-2` | AAS 72 500 | ordinal |
| `discourse-address-1980-05-09-1` | `homily-1980-05-09` | AAS 72 508 | genre |
| `discourse-address-1980-05-09-2` | `discourse-address-1980-05-09-1` | AAS 72 513 | ordinal |
| `discourse-address-1980-05-09-3` | `discourse-address-1980-05-09-2` | AAS 72 518 | ordinal |
| `discourse-address-1980-05-09-4` | `discourse-address-1980-05-09-3` | AAS 72 520 | ordinal |
| `discourse-address-1980-05-10-1` | `homily-1980-05-10` | AAS 72 524 | genre |
| `discourse-address-1980-05-10-2` | `discourse-address-1980-05-10` | AAS 72 530 | ordinal |
| `discourse-address-1980-05-30-2` | `homily-1980-05-30` | AAS 72 690 | genre |
| `discourse-address-1980-05-30-3` | `discourse-address-1980-05-30-2` | AAS 72 695 | ordinal |
| `discourse-address-1980-05-31-1` | `discourse-address-1980-05-31` | AAS 72 702 | ordinal |
| `discourse-address-1980-05-31-2` | `homily-1980-05-31` | AAS 72 706 | genre |
| `discourse-address-1980-06-01-1` | `homily-1980-06-01` | AAS 72 716 | genre |
| `discourse-address-1980-06-01-2` | `discourse-address-1980-06-01-1` | AAS 72 723 | ordinal |
| `discourse-address-1980-06-01-3` | `discourse-address-1980-06-01-2` | AAS 72 731 | ordinal |
| `discourse-address-1980-06-30-1` | `homily-1980-06-30` | AAS 72 825 | genre |
| `discourse-address-1980-06-30-2` | `discourse-address-1980-06-30-1` | AAS 72 829 | ordinal |
| `discourse-address-1980-06-30-3` | `discourse-address-1980-06-30-2` | AAS 72 834 | ordinal |
| `discourse-address-1980-07-01-1` | `homily-1980-07-01-1` | AAS 72 836 | genre |
| `discourse-address-1980-07-01-2` | `homily-1980-07-01-2` | AAS 72 841 | genre |
| `discourse-address-1980-07-01-3` | `discourse-address-1980-07-01` | AAS 72 847 | ordinal |
| `discourse-address-1980-07-06-1` | `homily-1980-07-06` | AAS 72 909 | genre |
| `discourse-address-1980-07-06-2` | `discourse-address-1980-07-06` | AAS 72 916 | ordinal |
| `discourse-address-1980-07-07` | `homily-1980-07-07` | AAS 72 924 | genre |
| `discourse-address-1980-07-08-1` | `homily-1980-07-08-1` | AAS 72 932 | genre |
| `discourse-address-1980-07-08-2` | `homily-1980-07-08-2` | AAS 72 937 | genre |
| `discourse-address-1980-11-15-1` | `homily-1980-11-15` | AAS 73 42 | genre |
| `discourse-address-1980-11-15-2` | `discourse-address-1980-11-15-1` | AAS 73 49 | ordinal |
| `discourse-address-1980-11-15-3` | `discourse-address-1980-11-15-2` | AAS 73 58 | ordinal |
| `discourse-address-1980-11-19-1` | `homily-1980-11-19` | AAS 73 105 | genre |
| `discourse-address-1980-11-19-2` | `discourse-address-1980-11-19-1` | AAS 73 112 | ordinal |
| `discourse-address-1980-11-19-3` | `discourse-address-1980-11-19-2` | AAS 73 122 | ordinal |
| `discourse-address-1981-02-19-1` | `discourse-address-1981-02-19` | AAS 73 356 | ordinal |
| `discourse-address-1981-02-19-2` | `homily-1981-02-19-1` | AAS 73 362 | genre |
| `homily-1981-02-19` | `homily-1981-02-19-2` | AAS 73 368 | ordinal |
| `discourse-address-1981-02-21-1` | `homily-1981-02-21` | AAS 73 384 | genre |
| `discourse-address-1981-02-21-2` | `discourse-address-1981-02-21-1` | AAS 73 388 | ordinal |
| `discourse-address-1981-02-21-3` | `discourse-address-1981-02-21-2` | AAS 73 391 | ordinal |
| `discourse-address-1981-02-22` | `homily-1981-02-22` | AAS 73 398 | genre |
| `discourse-address-1982-05-29` | `homily-1982-05-29` | AAS 74 919 | genre |
| `discourse-address-1982-11-03` | `homily-1982-11-03` | AAS 75 287 | genre |
| `discourse-address-1982-11-04` | `homily-1982-11-04` | AAS 75 293 | genre |
| `discourse-address-1983-03-03-1` | `homily-1983-03-03` | AAS 75 703 | genre |
| `discourse-address-1983-03-03-2` | `discourse-address-1983-03-03` | AAS 75 707 | ordinal |
| `discourse-address-1983-03-04-1` | `discourse-address-1983-03-04` | AAS 75 713 | ordinal |
| `discourse-address-1983-03-04-2` | `homily-1983-03-04` | AAS 75 718 | genre |
| `discourse-address-1983-03-05-1` | `discourse-address-1983-03-05` | AAS 75 724 | ordinal |
| `discourse-address-1983-03-05-2` | `homily-1983-03-05` | AAS 75 729 | genre |
| `discourse-address-1983-03-07` | `homily-1983-03-07` | AAS 75 734 | genre |
| `discourse-address-1983-03-08-3` | `homily-1983-03-08-1` | AAS 75 750 | genre |
| `discourse-address-1983-03-08-4` | `homily-1983-03-08-2` | AAS 75 756 | genre |
| `discourse-address-1983-03-09-1` | `homily-1983-03-09-1` | AAS 75 760 | genre |
| `homily-1983-03-09` | `homily-1983-03-09-2` | AAS 75 765 | ordinal |
| `discourse-address-1983-03-09-2` | `discourse-address-1983-03-09` | AAS 75 771 | ordinal |
| `discourse-address-1983-06-16-1` | `discourse-address-1983-06-16` | AAS 75 889 | ordinal |
| `discourse-address-1983-06-16-2` | `homily-1983-06-16` | AAS 75 891 | genre |
| `discourse-address-1983-06-17-4` | `homily-1983-06-17` | AAS 75 906 | genre |
| `discourse-address-1983-06-18-1` | `homily-1983-06-18-1` | AAS 75 913 | genre |
| `discourse-address-1983-06-18-2` | `discourse-address-1983-06-18-1` | AAS 75 920 | ordinal |
| `discourse-address-1983-06-18-3` | `discourse-address-1983-06-18-2` | AAS 75 923 | ordinal |
| `discourse-address-1983-06-18-4` | `homily-1983-06-18-2` | AAS 75 928 | genre |
| `discourse-address-1983-06-18-5` | `discourse-address-1983-06-18-3` | AAS 75 935 | ordinal |
| `discourse-address-1983-06-18-6` | `discourse-address-1983-06-18-4` | AAS 75 940 | ordinal |
| `homily-1983-06-21` | `homily-1983-06-21-1` | AAS 75 967 | ordinal |
| `discourse-address-1983-06-21` | `homily-1983-06-21-2` | AAS 75 974 | genre |
| `discourse-address-1983-09-10` | `homily-1983-09-10` | AAS 76 139 | genre |
| `discourse-address-1983-09-12` | `homily-1983-09-12` | AAS 76 167 | genre |
| `discourse-address-1984-05-04` | `homily-1984-05-04` | AAS 76 967 | genre |
| `homily-1984-05-06` | `homily-1984-05-06-1` | AAS 76 990 | ordinal |
| `discourse-address-1984-05-06-1` | `homily-1984-05-06-2` | AAS 76 994 | genre |
| `discourse-address-1984-05-06-2` | `discourse-address-1984-05-06` | AAS 76 998 | ordinal |
| `discourse-address-1984-05-09` | `homily-1984-05-09` | AAS 76 1015 | genre |
| `discourse-address-1984-05-10-1` | `discourse-address-1984-05-10` | AAS 76 1021 | ordinal |
| `discourse-address-1984-05-10-2` | `homily-1984-05-10` | AAS 76 1022 | genre |
| `discourse-address-1984-06-12-1` | `homily-1984-06-12` | AAS 77 16 | genre |
| `discourse-address-1984-06-12-2` | `discourse-address-1984-06-12` | AAS 77 23 | ordinal |
| `discourse-address-1984-06-14-3` | `homily-1984-06-14` | AAS 77 45 | genre |
| `discourse-address-1984-09-09` | `homily-1984-09-09` | AAS 77 383 | genre |
| `discourse-address-1984-09-15` | `homily-1984-09-15` | AAS 77 411 | genre |
| `discourse-address-1985-01-27` | `homily-1985-01-27` | AAS 77 828 | genre |
| `discourse-address-1985-01-30-1` | `homily-1985-01-30` | AAS 77 846 | genre |
| `discourse-address-1985-01-30-2` | `discourse-address-1985-01-30` | AAS 77 851 | ordinal |
| `discourse-address-1985-02-03-1` | `homily-1985-02-03` | AAS 77 874 | genre |
| `discourse-address-1985-02-03-2` | `discourse-address-1985-02-03` | AAS 77 882 | ordinal |
| `discourse-address-1985-08-09` | `homily-1985-08-09` | AAS 78 28 | genre |
| `discourse-address-1985-08-14` | `homily-1985-08-14` | AAS 78 62 | genre |
| `discourse-address-1985-08-17` | `homily-1985-08-17` | AAS 78 77 | genre |
| `discourse-address-1985-05-16` | `homily-1985-05-16` | AAS 78 536 | genre |
| `discourse-address-1985-05-17` | `homily-1985-05-17` | AAS 78 545 | genre |
| `discourse-address-1985-05-20-1` | `homily-1985-05-20` | AAS 78 562 | genre |
| `discourse-address-1985-05-20-2` | `discourse-address-1985-05-20` | AAS 78 571 | ordinal |
| `discourse-address-1986-07-03` | `homily-1986-07-03` | AAS 79 73 | genre |
| `discourse-address-1986-07-06` | `homily-1986-07-06` | AAS 79 101 | genre |
| `discourse-address-1986-10-05-1` | `homily-1986-10-05` | AAS 79 310 | genre |
| `discourse-address-1986-10-05-2` | `discourse-address-1986-10-05` | AAS 79 317 | ordinal |
| `discourse-address-1986-11-20` | `homily-1986-11-20` | AAS 79 922 | genre |
| `discourse-address-1986-12-01` | `homily-1986-12-01` | AAS 79 983 | genre |
| `discourse-address-1987-04-01` | `homily-1987-04-01` | AAS 80 134 | genre |
| `discourse-address-1987-04-02-1` | `homily-1987-04-02` | AAS 80 140 | genre |
| `discourse-address-1987-04-02-2` | `discourse-address-1987-04-02` | AAS 80 147 | ordinal |
| `discourse-address-1987-04-07` | `homily-1987-04-07` | AAS 80 178 | genre |
| `discourse-address-1987-04-05` | `homily-1987-04-05` | AAS 80 193 | genre |
| `discourse-address-1987-04-09` | `homily-1987-04-09` | AAS 80 200 | genre |
| `discourse-address-1987-04-11` | `homily-1987-04-11` | AAS 80 221 | genre |
| `homily-1987-05-01` | `homily-1987-05-01-1` | AAS 80 297 | ordinal |
| `discourse-address-1987-05-01` | `homily-1987-05-01-2` | AAS 80 305 | genre |
| `discourse-address-1987-05-04` | `homily-1987-05-04` | AAS 80 327 | genre |
| `discourse-address-1987-06-09-1` | `discourse-address-1987-06-09` | AAS 80 390 | ordinal |
| `discourse-address-1987-06-09-2` | `homily-1987-06-09-1` | AAS 80 398 | genre |
| `homily-1987-06-09` | `homily-1987-06-09-2` | AAS 80 405 | ordinal |
| `discourse-address-1987-06-11-1` | `homily-1987-06-11-1` | AAS 80 424 | genre |
| `discourse-address-1987-06-11-2` | `discourse-address-1987-06-11` | AAS 80 433 | ordinal |
| `discourse-address-1987-06-11-3` | `homily-1987-06-11-2` | AAS 80 441 | genre |
| `discourse-address-1987-06-12-1` | `homily-1987-06-12-1` | AAS 80 448 | genre |
| `discourse-address-1987-06-12-2` | `homily-1987-06-12-2` | AAS 80 456 | genre |
| `discourse-address-1987-06-12-3` | `discourse-address-1987-06-12` | AAS 80 463 | ordinal |
| `discourse-address-1987-06-13-1` | `discourse-address-1987-06-13` | AAS 80 469 | ordinal |
| `discourse-address-1987-06-13-2` | `homily-1987-06-13` | AAS 80 476 | genre |
| `discourse-address-1988-06-23-1` | `homily-1988-06-23-1` | AAS 81 211 | genre |
| `discourse-address-1988-06-23-2` | `discourse-address-1988-06-23-1` | AAS 81 218 | ordinal |
| `discourse-address-1988-06-23-3` | `homily-1988-06-23-2` | AAS 81 222 | genre |
| `discourse-address-1988-06-23-4` | `discourse-address-1988-06-23-2` | AAS 81 231 | ordinal |
| `discourse-address-1988-09-18-1` | `homily-1988-09-18` | AAS 81 350 | genre |
| `discourse-address-1988-09-18-2` | `discourse-address-1988-09-18` | AAS 81 359 | ordinal |
| `discourse-address-1989-04-30` | `homily-1989-04-30` | AAS 81 1231 | genre |
| `discourse-address-1989-10-10` | `homily-1989-10-10` | AAS 82 164 | genre |
| `discourse-address-1989-10-14` | `homily-1989-10-14` | AAS 82 181 | genre |
| `discourse-address-1990-01-26` | `homily-1990-01-26` | AAS 82 804 | genre |
| `discourse-address-1990-01-28` | `homily-1990-01-28` | AAS 82 811 | genre |
| `discourse-address-1990-05-07` | `homily-1990-05-07` | AAS 82 1408 | genre |
| `discourse-address-1990-05-08` | `homily-1990-05-08` | AAS 82 1415 | genre |
| `discourse-address-1990-05-10` | `homily-1990-05-10` | AAS 82 1428 | genre |
| `discourse-address-1990-05-11` | `homily-1990-05-11` | AAS 82 1434 | genre |
| `discourse-address-1990-09-10-1` | `discourse-address-1990-09-10` | AAS 83 224 | ordinal |
| `discourse-address-1990-09-10-2` | `homily-1990-09-10` | AAS 83 230 | genre |
| `discourse-address-1991-10-14` | `homily-1991-10-14` | AAS 84 620 | genre |
| `discourse-address-1991-08-15-1` | `homily-1991-08-15` | AAS 84 878 | genre |
| `discourse-address-1991-08-15-2` | `discourse-address-1991-08-15` | AAS 84 885 | ordinal |
| `discourse-address-1991-08-16` | `homily-1991-08-16` | AAS 84 892 | genre |
| `discourse-address-1991-08-20-1` | `homily-1991-08-20` | AAS 84 897 | genre |
| `discourse-address-1991-08-20-2` | `discourse-address-1991-08-20` | AAS 84 903 | ordinal |
| `discourse-address-1992-06-06` | `homily-1992-06-06` | AAS 85 500 | genre |
| `discourse-address-1992-06-07-1` | `discourse-address-1992-06-07` | AAS 85 504 | ordinal |
| `discourse-address-1992-06-07-2` | `homily-1992-06-07` | AAS 85 510 | genre |
| `discourse-address-1992-10-12-1` | `homily-1992-10-12` | AAS 85 802 | genre |
| `discourse-address-1992-10-12-2` | `discourse-address-1992-10-12` | AAS 85 808 | ordinal |
| `discourse-address-1993-02-10-1` | `discourse-address-1993-02-10` | AAS 85 956 | ordinal |
| `discourse-address-1993-02-10-2` | `homily-1993-02-10` | AAS 85 959 | genre |
| `discourse-address-1993-06-14` | `homily-1993-06-14` | AAS 86 270 | genre |

### 11.6 The dates and the page the acts' own pages correct

The record's date is the index's unless the act's own page dates it otherwise. Where the page's date note contradicts
the index, an `ACTA_INDEX_CORRECTIONS` row quotes the page and dates the act by it, and vatican.va is cited as
corroboration (it agrees in all six). This is the precedent of the 2018 synod's final document and of the June 1983 chain
(`1983:953`). Read in the volume PDFs with pdftotext, 2026-12-28:

| AAS | Index date | The page's note | Corrected | Old id | New id | vatican.va |
|---|---|---|---|---|---|---|
| 80 (1988) 193, Salta | 1987-04-05 (`» » 5`) | *Die 8 m. Aprilis a. 1987* | 1987-04-08 | `homily-1987-04-05` | `homily-1987-04-08` | 8 April 1987 |
| 80 (1988) 178, Temuco | 1987-04-07 (`» » 7`) | *Die 5 m. Aprilis a. 1987* | 1987-04-05 | `homily-1987-04-07` | `homily-1987-04-05` | 5 April 1987 |
| 81 (1989) 222, Trausdorf | 1988-06-23 (ditto) | *Die 24 m. Iunii a. 1988* | 1988-06-24 | `homily-1988-06-23-2` | `homily-1988-06-24` | 24 June 1988 |
| 75-I (1983) 928, the Jasna Góra Mass | 1983-06-18 (ditto) | *Die 19 m. Iunii a. 1983* | 1983-06-19 | `homily-1983-06-18-2` | `homily-1983-06-19` | 19 June 1983 |
| 75-I (1983) 935, the coronation | 1983-06-18 (ditto) | *Die 19 m. Iunii a. 1983* | 1983-06-19 | `discourse-address-1983-06-18-3` | `discourse-address-1983-06-19` | 19 June 1983 |
| 75-I (1983) 948, the Appeal | 1983-06-18 (ditto) | *Die 19 m. Iunii a. 1983* | 1983-06-19 | `prayer-1983-06-18` | `prayer-1983-06-19` | 19 June 1983 |

The ordinals of the same days shift with them (drafts):

| Old id | New id | Acta |
|---|---|---|
| `homily-1983-06-18-1` | `homily-1983-06-18` | AAS 75-I 913, Niepokalanów |
| `discourse-address-1983-06-18-4` | `discourse-address-1983-06-18-3` | AAS 75-I 940, the Polish bishops |
| `homily-1988-06-23-1` | `homily-1988-06-23` | AAS 81 211, Vienna |

Not changed. vatican.va gives a different date from the record, but the page agrees with the record:

| AAS | Record | The page's note | vatican.va |
|---|---|---|---|
| 72 (1980) 937, Fortaleza | 1980-07-08 | *Die 8 m. Iulii a. 1980* | 9 July 1980 |
| 75-I (1983) 729, San Salvador | 1983-03-05 | *Die 5 m. Martii a. 1983* | 6 March 1983 |
| 78 (1986) 28, Lomé | 1985-08-09 | *Die 9 m. Augusti a. 1985* | 8 August 1985 |

The earlier draft of this table listed two readings that a second reading corrects:

- Rio, the men of culture (72 (1980) 847), was listed with *Die 2 m. Iulii*. The page prints *Die 1 m. Iulii a. 1980*,
  which agrees with the record and with vatican.va (`hf_jp-ii_spe_19800701_cultura-brasile`).
- Lomé was listed with no note read. The note, *Die 9 m. Augusti a. 1985*, is printed in the text column on p. 28.

Neither record changes.

Outside this PR's scope, and left as they are: two records this PR did not create carry the same chain's dates. Under
the phase-2 cross-match (`docs/superpowers/specs/2026-12-27-homilies-cross-match-design.md`) they should be looked at:

- AAS 75-I (1983) 940, the address to the Polish bishops at Jasna Góra. The page prints *Die 19 m. Iunii a. 1983*; the
  record is dated 1983-06-18 (`discourse-address-1983-06-18-3`).
- AAS 81 (1989) 218, the address to the Jews at Vienna. The page prints *Die 24 m. Iunii a. 1988*, and vatican.va agrees
  (`hf_jp-ii_spe_19880624_comunita-ebraica`); the record is dated 1988-06-23 (`discourse-address-1988-06-23-1`).

The page. Lyon, the Roman amphitheatre (AAS 79 (1987)) is moved from 294 to 295 by an `ACTA_PAGE_CORRECTIONS` row,
with both pages quoted:

- The index prints 294 (aas-79-1987.txt l. 480).
- P. 294 holds the body of an Italian address to bishops.
- P. 295 closes that address and then prints the journey's sub-heading, *Lugduni, in romano amphiteatro habita.**,
  *Chers Frères et Sœurs dans le Christ*, and *Die 4 m. Octobris a. 1986*.

The id `discourse-address-1986-10-04` is unchanged.

### 11.7 Rebased onto PR #88's review (eade774)

PR #88's review (aec067d) reads *Apostolici Nuntii* as the Nuncio's residence, not as a message. It therefore creates AAS 72
(1980) 834, the address to the diplomatic corps, as `discourse-address-1980-06-30-2`, and the Figueiredo address (829)
takes `-1`.

This branch's `ACTA_CREATE_AS` row `1980:834` did the same and is dropped as redundant. The sub-heading rule also reads the
line as an address, so the two agree, and there is exactly one record at 834.

The `otherKind` pattern keeps both changes:

- this branch's lower-case *precatio*;
- #88's `(?<!Apostolici )` look-behind.

The rename tables of §5 and §11.5 above are relative to 10b02e4. Against eade774, 829 and 834 do not change (`-1`, `-2`).

