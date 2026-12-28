# The common declarations: a genre, a co-signatory field, and the joint declarations the Acta print

Date: 2026-12-28. Status: implemented on `feat/common-declarations`, stacked on `feat/journeys-subheadings` (PR #89).

## 1. The ruling

The journeys' sub-heading spec (`2026-12-28-journeys-subheadings-design.md` §11.4) researched the joint declarations and left
the genre to the owner. The owner's ruling of 2026-12-28:

> Yes add a common-declaration genre, filed under the Pope with a co-signatory field, and create all 29 under it

## 2. The genre `common-declaration`

A row of `data/genres.json` and of README Table 1, after `note` and before the synod's rows:

| Field | Value | Why |
|---|---|---|
| `label` | Common Declaration | vatican.va's own title for most of them ("Common Declaration", "Joint Declaration"); the AAS's *Declaratio communis* / *coniuncta*. |
| `issuerTypes` | `["pope"]` | "Filed under the Pope". The schema has one issuer per record; the Pope is the Catholic signatory and his `rp:` id the `issuerId`. A second issuer type for the other party would break invariant 16 (namespace iff type) and would make the record the other Church's act. |
| `defaultScope` | `universal` | The Pope signs as Bishop of Rome and Pastor of the universal Church; the declaration speaks for the Catholic Church, not for a local Church. It binds no one juridically, which is the same position as the other pastoral vehicles' universal scope. |
| `defaultRegister` / `ceiling` | `authentic-ordinary` / `authentic-ordinary` | The lowest rung of SCHEMA's ordering (`authentic-ordinary < ordinary-universal < extraordinary`), as for `note`, `message` and `discourse-address`. A joint declaration states a shared understanding or a resolve; it defines nothing and is never the vehicle of a definitive act. Its doctrinal content -- the Christological declarations with the Assyrian Church of the East (1994) and Karekin I (1996) -- is the Pope's authentic ordinary teaching, assessed per statement, and the ceiling stops an assessment from reading more into the vehicle. |

The description states the point the brief asked for: **the Catholic side's authority is the Pope's alone**, exercised as in
his other pastoral vehicles; **a co-signatory's signature adds no magisterial weight** and binds no one.

The heading category `Declarationes communes` (`DECLARATIONES COMMUNES`, `DECLARATIO COMMUNIS`, `DECLARATIONES CONIUNCTAE`)
maps to the class and is create-only (`categories.ts`), with a `CREATED_CATEGORIES` row (`create.ts`).

## 3. The co-signatory field

`coSignatories` (optional), on `DocumentRecord` (`tools/src/types.ts`, `CoSignatory`) and in `schema/document.schema.json`
(an array, `minItems: 1`, each item `additionalProperties: false`). The bundle schema only `$ref`s the document schema, so it
needs no change. Each entry:

| Key | Required | Content |
|---|---|---|
| `name` | yes | The name as the *Acta* print it: the signature where the volume prints one (`MICHAEL, CANTUARENSIS`, `BARTHOLOMAIOS I`), else the text's own naming (`Athénagoras Ier`, `Cantuariensis Archiepiscopi`). |
| `label` | yes | The English name (`Michael Ramsey`). |
| `office` | yes | The office held when signing (`Archbishop of Canterbury`). |
| `body` | yes | The Church, communion or body (`Anglican Communion`, `Lutheran World Federation`, `Istiqlal Mosque, Jakarta`). |
| `wikidata` | no | The person's Wikidata item (`^Q[1-9][0-9]*$`), resolved through the Wikidata API with the generic User-Agent `cmddr-gazetteer/1.0`. Every one of the 31 records carries one. |

A co-signatory is never an issuer: no namespace, no data repository to resolve against. **Invariant 28**
(`tools/src/validate/invariants.ts`, SCHEMA.md): a `common-declaration` carries at least one co-signatory, and no other genre
carries the field. The render prints the labels after the title in every table (`titleCell`, `tools/src/render/table.ts`):
*Declaratio communis … (with Bartholomew I and Ieronymos II)*.

## 4. Creation

Each declaration is created by a curated row, `ACTA_COMMON_DECLARATIONS` (`tools/src/acta/curation.ts`), keyed by
`curationKey`, quoting the index line, the heading the volume prints (the record's title), the co-signatories, the
vatican.va page (evidence only: `source.url` stays the Acta PDF, or null in the fascicle era, as `toActaDocument` sets it)
and the page's heading, opening, dating line and signatures. The index names the co-signatories in Latin cases or not at all
(`De modo unionis Verbi incarnati`), so the rows name them by hand.

- **Matcher** (`match.ts`): an entry whose line a row quotes goes to the creator unmatched, whatever its heading -- the
  declarations' headings, `DECLARATIO` (1988, 1990, 1995; not harvested), `NOTIFICATIO CONIUNCTA` (2001) or a journey's
  line (1979, 1982). No shelf record of the genre exists to join.
- **Creator** (`create.ts`, ahead of the synod and journeys branches): the date, reprint and pope checks, then
  `toCommonDeclarationDocument` -- `toActaDocument` under the Pope, the row's page where it gives one, the row's title, the
  co-signatories, a provisional id. Another line at a row's page naming a declaration is held `listed-twice` (the journeys'
  twin of AAS 109 (2017) 508). A line of the declarations' headings with no row is held `not-created-category`, so no
  declaration is created without its co-signatories; today there is none.
- **Ids are provisional.** The chronological index cites none of them by an incipit: its lines name the parties
  (`Pauli Papae VI et Athenagorae…`) or the subject, and the 2024 guillemets (`« Concordiam religiosam pro bono humani generis
  promovere »`) quote the title, not the text's opening. Several texts open with a quotation (`« Benedetto sia Iddio … »`,
  `« Vigilate, state saldi nella fede … »`, `"Abide in me …"`) or a Latin phrase (`Hac in Urbe Roma`, 1966), but the
  registry's practice for the address categories is that an opening the index does not cite is no incipit (`addressIncipit`).
  The id is `mag:{pope}/common-declaration-{date}`, pinned in `tools/fixtures/acta/acta-born-ids.json`.

## 5. The records

31 records: the 30 rows of the §11.4 inventory less the Secretariat of State's text of 2019, plus the joint notification of
2000 found by this pass. None had a record before (each was held `itinera-rule` or skipped by its category); none is a
duplicate. Dates are the act's own: every page agrees with the index save one (§6).

| # | Id | Date | AAS | Heading (index category) | Co-signatories (Wikidata) | vatican.va |
|---|---|---|---|---|---|---|
| 1 | `mag:paulus-vi/common-declaration-1965-12-07` | 1965-12-07 | 58 (1966) 20 | Declarationes communes | Athenagoras I, Ecumenical Patriarch of Constantinople (Q68359) | [hf_p-vi_spe_19651207_common-declaration](https://www.vatican.va/content/paul-vi/en/speeches/1965/documents/hf_p-vi_spe_19651207_common-declaration.html) |
| 2 | `mag:paulus-vi/common-declaration-1966-03-24` | 1966-03-24 | 58 (1966) 286 | Declarationes communes | Michael Ramsey, Archbishop of Canterbury (Q336569) | [hf_p-vi_spe_19660324_anglicani-cattolici](https://www.vatican.va/content/paul-vi/en/speeches/1966/documents/hf_p-vi_spe_19660324_anglicani-cattolici.html) |
| 3 | `mag:paulus-vi/common-declaration-1967-10-28` | 1967-10-28 | 59 (1967) 1054 | Declarationes communes | Athenagoras I, Ecumenical Patriarch of Constantinople (Q68359) | none |
| 4 | `mag:paulus-vi/common-declaration-1970-05-12` | 1970-05-12 | 62 (1970) 416 | Declarationes communes | Vazgen I, Supreme Patriarch and Catholicos of All Armenians (Q739349) | [hf_p-vi_spe_19700512_vasken-i-dichiarazione](https://www.vatican.va/content/paul-vi/fr/speeches/1970/documents/hf_p-vi_spe_19700512_vasken-i-dichiarazione.html) |
| 5 | `mag:paulus-vi/common-declaration-1971-10-27` | 1971-10-27 | 63 (1971) 814 | Declarationes communes | Ignatius Jacob III, Syriac Orthodox Patriarch of Antioch (Q3141753) | [hf_p-vi_spe_19711027_dichiarazione-comune](https://www.vatican.va/content/paul-vi/en/speeches/1971/october/documents/hf_p-vi_spe_19711027_dichiarazione-comune.html) |
| 6 | `mag:paulus-vi/common-declaration-1973-05-10` | 1973-05-10 | 65 (1973) 299 | Declarationes communes | Shenouda III, Pope of Alexandria and Patriarch of the See of Saint Mark (Q87455) | [hf_p-vi_spe_19730510_dichiarazione-comune](https://www.vatican.va/content/paul-vi/en/speeches/1973/may/documents/hf_p-vi_spe_19730510_dichiarazione-comune.html) |
| 7 | `mag:paulus-vi/common-declaration-1977-04-29` | 1977-04-29 | 69 (1977) 286 | Declarationes communes | Donald Coggan, Archbishop of Canterbury (Q336389) | [hf_p-vi_spe_19770429_dichiarazione-comune](https://www.vatican.va/content/paul-vi/en/speeches/1977/april/documents/hf_p-vi_spe_19770429_dichiarazione-comune.html) |
| 8 | `mag:ioannes-paulus-ii/common-declaration-1979-11-30` | 1979-11-30 | 71 (1979) 1603 | Itinera Apostolica | Demetrios I, Ecumenical Patriarch of Constantinople (Q342360) | [hf_jp-ii_spe_19791130_dichiarazione-jpii-dimitrios](https://www.vatican.va/content/john-paul-ii/es/speeches/1979/november/documents/hf_jp-ii_spe_19791130_dichiarazione-jpii-dimitrios.html) |
| 9 | `mag:ioannes-paulus-ii/common-declaration-1982-05-29` | 1982-05-29 | 74 (1982) 924 | Itinera Apostolica | Robert Runcie, Archbishop of Canterbury (Q335465) | [hf_jp-ii_spe_19820529_dichiarazione-comune](https://www.vatican.va/content/john-paul-ii/en/speeches/1982/may/documents/hf_jp-ii_spe_19820529_dichiarazione-comune.html) |
| 10 | `mag:ioannes-paulus-ii/common-declaration-1987-12-07` | 1987-12-07 | 80 (1988) 252 | Declaratio | Demetrios I, Ecumenical Patriarch of Constantinople (Q342360) | [hf_jp-ii_spe_19871207_dichiarazione-comune](https://www.vatican.va/content/john-paul-ii/en/speeches/1987/december/documents/hf_jp-ii_spe_19871207_dichiarazione-comune.html) |
| 11 | `mag:ioannes-paulus-ii/common-declaration-1989-10-02` | 1989-10-02 | 82 (1990) 323 | Declaratio | Robert Runcie, Archbishop of Canterbury (Q335465) | [hf_jp-ii_spe_19891002_dichiaraz-comune](https://www.vatican.va/content/john-paul-ii/en/speeches/1989/october/documents/hf_jp-ii_spe_19891002_dichiaraz-comune.html) |
| 12 | `mag:ioannes-paulus-ii/common-declaration-1994-11-11` | 1994-11-11 | 87 (1995) 685 | Declaratio | Dinkha IV, Catholicos-Patriarch of the Assyrian Church of the East (Q559914) | [hf_jp-ii_spe_19941111_dichiarazione-cristologica](https://www.vatican.va/content/john-paul-ii/en/speeches/1994/november/documents/hf_jp-ii_spe_19941111_dichiarazione-cristologica.html) |
| 13 | `mag:ioannes-paulus-ii/common-declaration-1995-06-29` | 1995-06-29 | 88 (1996) 240 | Declarationes communes | Bartholomew I, Ecumenical Patriarch of Constantinople (Q44501) | [hf_jp-ii_spe_19950629_dichiaraz-comune](https://www.vatican.va/content/john-paul-ii/it/speeches/1995/june/documents/hf_jp-ii_spe_19950629_dichiaraz-comune.html) |
| 14 | `mag:ioannes-paulus-ii/common-declaration-1996-12-13` | 1996-12-13 | 89 (1997) 90 | Declarationes communes | Karekin I, Supreme Patriarch and Catholicos of All Armenians (Q573494) | [hf_jp-ii_spe_19961213_dichiarazione-comune](https://www.vatican.va/content/john-paul-ii/en/speeches/1996/december/documents/hf_jp-ii_spe_19961213_dichiarazione-comune.html) |
| 15 | `mag:ioannes-paulus-ii/common-declaration-2000-11-09` | 2000-11-09 | 93 (2001) 85 | Notificatio coniuncta | Karekin II, Supreme Patriarch and Catholicos of All Armenians (Q270978) | [hf_jp-ii_spe_20001109_john-paul-ii-karekin-ii](https://www.vatican.va/content/john-paul-ii/en/speeches/2000/oct-dec/documents/hf_jp-ii_spe_20001109_john-paul-ii-karekin-ii.html) |
| 16 | `mag:ioannes-paulus-ii/common-declaration-2001-05-04` | 2001-05-04 | 93 (2001) 511 | Declarationes communes | Christodoulos, Archbishop of Athens and All Greece (Q703525) | [hf_jp-ii_spe_20010504_joint-declaration](https://www.vatican.va/content/john-paul-ii/en/speeches/2001/may/documents/hf_jp-ii_spe_20010504_joint-declaration.html) |
| 17 | `mag:ioannes-paulus-ii/common-declaration-2001-09-27` | 2001-09-27 | 93 (2001) 837 | Declarationes communes | Karekin II, Supreme Patriarch and Catholicos of All Armenians (Q270978) | [hf_jp-ii_spe_20010927_decl-jp-ii-karekin-ii](https://www.vatican.va/content/john-paul-ii/en/speeches/2001/september/documents/hf_jp-ii_spe_20010927_decl-jp-ii-karekin-ii.html) |
| 18 | `mag:ioannes-paulus-ii/common-declaration-2002-06-10` | 2002-06-10 | 94 (2002) 656 | Declarationes communes | Bartholomew I, Ecumenical Patriarch of Constantinople (Q44501) | [hf_jp-ii_spe_20020610_venice-declaration](https://www.vatican.va/content/john-paul-ii/en/speeches/2002/june/documents/hf_jp-ii_spe_20020610_venice-declaration.html) |
| 19 | `mag:ioannes-paulus-ii/common-declaration-2002-10-12` | 2002-10-12 | 94 (2002) 716 | Declarationes communes | Teoctist, Patriarch of the Romanian Orthodox Church (Q472516) | [hf_jp-ii_spe_20021012_john-paul-ii-teoctist](https://www.vatican.va/content/john-paul-ii/en/speeches/2002/october/documents/hf_jp-ii_spe_20021012_john-paul-ii-teoctist.html) |
| 20 | `mag:ioannes-paulus-ii/common-declaration-2004-06-29` | 2004-06-29 | 96 (2004) 737 | Declarationes communes | Bartholomew I, Ecumenical Patriarch of Constantinople (Q44501) | [hf_jp-ii_spe_20040701_jp-ii-bartholomew-i](https://www.vatican.va/content/john-paul-ii/en/speeches/2004/july/documents/hf_jp-ii_spe_20040701_jp-ii-bartholomew-i.html) |
| 21 | `mag:benedictus-xvi/common-declaration-2006-11-23` | 2006-11-23 | 98 (2006) 919 | Declarationes communes | Rowan Williams, Archbishop of Canterbury (Q49615) | [hf_ben-xvi_spe_20061123_common-decl](https://www.vatican.va/content/benedict-xvi/en/speeches/2006/november/documents/hf_ben-xvi_spe_20061123_common-decl.html) |
| 22 | `mag:benedictus-xvi/common-declaration-2006-11-30` | 2006-11-30 | 98 (2006) 921 | Declarationes communes | Bartholomew I, Ecumenical Patriarch of Constantinople (Q44501) | [hf_ben-xvi_spe_20061130_dichiarazione-comune](https://www.vatican.va/content/benedict-xvi/en/speeches/2006/november/documents/hf_ben-xvi_spe_20061130_dichiarazione-comune.html) |
| 23 | `mag:benedictus-xvi/common-declaration-2006-12-14` | 2006-12-14 | 99 (2007) 48 | Declarationes communes | Christodoulos, Archbishop of Athens and All Greece (Q703525) | [hf_ben_xvi_spe_20061214_common-declaration](https://www.vatican.va/content/benedict-xvi/en/speeches/2006/december/documents/hf_ben_xvi_spe_20061214_common-declaration.html) |
| 24 | `mag:benedictus-xvi/common-declaration-2007-06-16` | 2007-06-16 | 99 (2007) 591 | Declarationes communes | Chrysostomos II, Archbishop of Nova Justiniana and All Cyprus (Q2617902) | [hf_ben-xvi_spe_20070616_chrysostomos-ii](https://www.vatican.va/content/benedict-xvi/en/speeches/2007/june/documents/hf_ben-xvi_spe_20070616_chrysostomos-ii.html) |
| 25 | `mag:franciscus-i/common-declaration-2014-11-30` | 2014-11-30 | 106 (2014) 967 | Declarationes communes | Bartholomew I, Ecumenical Patriarch of Constantinople (Q44501) | [papa-francesco_20141130_turchia-firma-dichiarazione](https://www.vatican.va/content/francesco/en/speeches/2014/november/documents/papa-francesco_20141130_turchia-firma-dichiarazione.html) |
| 26 | `mag:franciscus-i/common-declaration-2016-02-12` | 2016-02-12 | 108 (2016) 209 | Declarationes communes | Kirill, Patriarch of Moscow and All Russia (Q44187) | [papa-francesco_20160212_dichiarazione-comune-kirill](https://www.vatican.va/content/francesco/en/speeches/2016/february/documents/papa-francesco_20160212_dichiarazione-comune-kirill.html) |
| 27 | `mag:franciscus-i/common-declaration-2016-04-16` | 2016-04-16 | 108 (2016) 531 | Declarationes communes | Bartholomew I, Ecumenical Patriarch of Constantinople (Q44501); Ieronymos II, Archbishop of Athens and All Greece (Q442703) | [papa-francesco_20160416_lesvos-dichiarazione-congiunta](https://www.vatican.va/content/francesco/en/speeches/2016/april/documents/papa-francesco_20160416_lesvos-dichiarazione-congiunta.html) |
| 28 | `mag:franciscus-i/common-declaration-2016-06-26` | 2016-06-26 | 108 (2016) 789 | Declarationes communes | Karekin II, Supreme Patriarch and Catholicos of All Armenians (Q270978) | [papa-francesco_20160626_armenia-dichiarazione-congiunta](https://www.vatican.va/content/francesco/en/speeches/2016/june/documents/papa-francesco_20160626_armenia-dichiarazione-congiunta.html) |
| 29 | `mag:franciscus-i/common-declaration-2016-10-31` | 2016-10-31 | 108 (2016) 1260 | Declarationes communes | Munib Younan, President of the Lutheran World Federation (Q968737) | none |
| 30 | `mag:franciscus-i/common-declaration-2017-04-28` | 2017-04-28 | 109 (2017) 508 | Declarationes communes | Tawadros II, Pope of Alexandria and Patriarch of the See of Saint Mark (Q11823) | [papa-francesco_20170428_egitto-tawadros-ii](https://www.vatican.va/content/francesco/en/speeches/2017/april/documents/papa-francesco_20170428_egitto-tawadros-ii.html) |
| 31 | `mag:franciscus-i/common-declaration-2024-09-05` | 2024-09-05 | 116 (2024) 1139 | Declarationes communes | Nasaruddin Umar, Grand Imam of the Istiqlal Mosque (Q6966619) | [20240905-indonesia-incontro-interreligioso](https://www.vatican.va/content/francesco/en/speeches/2024/september/documents/20240905-indonesia-incontro-interreligioso.html) |

## 6. Points settled from the pages

- **The count.** The ruling says 29. The inventory table of §11.4 has 30 rows once the 2019 text is set aside; its prose
  count of "29 entries, all now held" missed the Phanar declaration of 2014, which the parser never read (below) and so
  was not among the held entries. All 30 are created, and the joint notification of 2000 (below) makes 31.
- **AAS 106 (2014) 967.** The 2014 index's `VI – DECLARATIO COMMUNIS` prints its one line without a date, and its page `967`
  runs into the next page's running head (`9671084 Acta Apostolicæ Sedis`), so the parser read no entry. An
  `ACTA_CURATED_ENTRIES` row (`2014:967`) supplies it, dated by the act's dating line, *From the Phanar, 30 November 2014*.
- **AAS 108 (2016) 531.** The index cites the Lesbos declaration at two pages, `textus anglicus 531` and `textus graecus
  534`; the parser keeps 534. The act opens at 531 (`DECLARATIO COMMUNIS … JOINT DECLARATION`), the Greek text following at
  534 (`ΚΟΙΝΗ ΔΗΛΩΣΗ`): the row gives `page: 531`.
- **AAS 109 (2017) 508.** The index under `DECLARATIO COMMUNIS` and the editor's note (`* Die 29 Aprilis 2017.`) give 29 April;
  the act's own dating line, above the signatures, reads *Cairo, 28th April 2017* (p. 511), the journeys' line dates it 28
  April, and vatican.va prints it within the speech page of 28 April. An `ACTA_INDEX_CORRECTIONS` row dates it 28 April. The
  journeys' twin at the same page is held `listed-twice`.
- **AAS 96 (2004) 737.** vatican.va dates its page 1 July 2004 (`hf_jp-ii_spe_20040701_jp-ii-bartholomew-i`); the act is dated
  *Dal Vaticano, 29 Giugno 2004* (p. 740), as the index prints. The Acta's date stands; no row.
- **AAS 74 (1982) 924** (Canterbury) is released from the journeys' hold; **Lund** (AAS 108 (2016) 1260, the Lutheran World
  Federation) and **Istiqlal** (AAS 116 (2024) 1139, the Grand Imam) are created under the genre, as the ruling's "all"
  includes them.
- **vatican.va shelving.** Every one vatican.va carries is on the speeches shelf. Three have no page of their own: the 1967
  declaration (only the farewell greeting of the same day, `hf_p-vi_spe_19671028_saluto-athenagoras`), Lund (the journey's
  page links the Press Office's text), and Cairo and Istiqlal, which vatican.va prints inside a speech page (recorded).

## 7. Further joint texts in the indices

Swept for this pass: every heading of the 1909-2024 fixtures with *coniunct-*, *communis*, *communes* or *communicat-*, every
`DECLARATIO` heading from 1960, and every *declaratio* in a journeys or subject line.

**Created (beyond the 29):** AAS 93 (2001) 85, `VIII - NOTIFICATIO CONIUNCTA`, `2000 Nov. 9 Ioannis Pauli II et Karekin II`:
the text states "they wish to state together the following" and is signed `IOANNES PAULUS PP. II / KAREKIN II` (p. 87);
vatican.va files it among the speeches as *Joint communiqué of Pope John Paul II and Catholicos Karekin II (November 9,
2000)*. Its heading is a notification, but the text is a joint declaration of the Pope and the Catholicos, signed by both.
It is created as one; the owner may rule otherwise.

**Listed, not created:**

| AAS | Text | Why not |
|---|---|---|
| 114 (2022) 733 | The joint Easter message for South Sudan, with Justin Welby and Jim Wallace (`NUNTII`) | A message, already filed as such by its heading. |
| 113 (2021) 1114 | The COP26 joint declaration of the British and Italian embassies with the Holy See | Subject index only; not an act of the Pope. |
| 111 (2019) 2003 | *Declaratio communis de universali valetudine* | The Secretariat of State's, not the Pope's. |
| 90 (1998) | *De diaconatu permanenti. Declaratio coniuncta* | The two Congregations', not the Pope's. |

vatican.va's Accra 1980 (Runcie), Zakka I 1984 and Carey 1996 declarations are not entered in the AAS index; AAS 76 (1984) 848
is the address to Zakka I, not the declaration.

## 8. Place

`place` stays on homilies, addresses and the Angelus (invariant 26): no declaration carries one. Where a declaration was
signed (the Phanar, Etchmiadzin, Lesbos, Havana, Cairo, Jakarta) is evident from its dating line and could be added as
additional intelligence if the owner extends `PLACE_GENRES`.

## 9. Verification

- `npm run harvest`, `render`, `reports -- --skip-store`, `gazetteer -- --offline`; the 31 ids pinned.
- `tools/test/common-declarations.test.ts`: the genre row, the category, invariant 28 both ways, the schema, the render, the 31
  records against their rows, Canterbury, Lund, Istiqlal, Lesbos at 531 and Cairo's date. The harvest-data counts move by
  the 31 (per source, per class, per issuer, per era); `genres-data` expects twenty rows.
- `VITEST_MIN_THREADS=1 VITEST_MIN_FORKS=1 npm run check`: 45 test files, 1523 tests passed; the validator reports 16071
  documents and 4 assessments checked, 0 failure(s).
- Against `5edcf61`: 16040 records → 16071, no `(series, volume, part, page)` key loses a record, no id gone; every
  existing record byte-identical (`data/` gains only insertions).

## The owner's second rulings (2026-12-28)

Asked whether the joint communiqué of 2000 stays a common declaration, whether the Abu Dhabi Document and the Rabat
Appeal join the genre, and whether common declarations carry a place, the owner answered: "1. Yes … 2. Yes … 3. Yes".

**The joint communiqué** (AAS 93 (2001) 85, *Notificatio coniuncta*) stays a common declaration.

**Two more records**, both under Francis, provisional, created by their `ACTA_COMMON_DECLARATIONS` rows under the
headings the index prints over them (the creator reads a row's line under any heading):

| id | AAS | Heading | Co-signatory | vatican.va |
|---|---|---|---|---|
| `mag:franciscus-i/common-declaration-2019-02-04` | 111 (2019) 349 | `X – DOCUMENTUM` | Ahmad al-Tayyeb, Grand Imam of Al-Azhar (Q338708) | the journey's shelf: [papa-francesco_20190204_documento-fratellanza-umana](https://www.vatican.va/content/francesco/en/travels/2019/outside/documents/papa-francesco_20190204_documento-fratellanza-umana.html) |
| `mag:franciscus-i/common-declaration-2019-03-30` | 111 (2019) 587 | `XI – ADHORTATIO` | Mohammed VI, King of Morocco (Q57553) | the speeches: [papa-francesco_20190330_appello-marocco](https://www.vatican.va/content/francesco/en/speeches/2019/march/documents/papa-francesco_20190330_appello-marocco.html) |

Both texts state what both signatories hold (*abbiamo condiviso*; *condividono il seguente appello*) and are signed
by both (AAS 111 (2019) 356, 587). The Rabat Appeal's co-signatory is a head of state, not the head of a Church or a
religious body; it is signed as *Amir al Mouminine*, Commander of the Faithful, as well as King, and the genre's
description already admits "the representative of another body or religion".

**The place.** A common declaration's place is read from its own text, never from the index: the index line names
the signatories, not where they signed (the 1966 declaration with Michael Ramsey, signed at St Paul's Outside the
Walls, is entered under *Cantuariensis*). The row's `place` names the gazetteer place, the form the text prints, and
a venue below it; the record carries `place.source: "acta-text"` (schema; `TEXT_PLACE_GENRES`, `tools/src/types.ts`),
and invariant 26 takes an `acta-text` place on `common-declaration` only and an `aas-index` place on the index's
genres only. The index's reader and its additivity check (`reapplyPlaces`) leave the text's places alone. 28 of the
33 are placed: Vatican City 12 (*From the Vatican*, *Au Vatican*, *Dal Vaticano*, *in Vaticanis aedibus*, *Given at
Saint Peter's*), Istanbul 3 (*Phanar*), Vagharshapat 2 (*Holy Etchmiadzin*), and Rome, St Paul's Outside the Walls,
Canterbury, Athens, Havana, Lesbos, Lund, Cairo, Abu Dhabi, Rabat and Jakarta one each. Four places are new to the
gazetteer, curated rows of `tools/src/places/curation.ts` quoting the dating line: Athens (Q1524), Cairo (Q85),
Abu Dhabi (Q1519), Lund (Q2167). None of the index's readings moves.

Unplaced, the text naming no place or two: the declaration of 7 December 1965 (read at once in Rome and at the
Phanar), that of 28 October 1967 and of 29 June 1995 (no place printed), the communiqué of 9 November 2000, and the
Venice declaration of 10 June 2002 (*Rome - Venice*). vatican.va may place some of them; that waits for the
cross-match, which adds where the Acta are silent.

