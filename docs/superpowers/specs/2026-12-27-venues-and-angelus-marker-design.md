# Venues and the Angelus marker: design

Date: 2026-12-27. Branch `feat/venues-and-angelus-marker`, stacked on `feat/angelus-genre` (PR #86) at 34fa333.

## 1. Requests and approval

- The venue phrases. The owner asked: "'in Platea Maiore Bononiae' translates to 'nella piazza Maggiore di Bologna' in
  Italian, and 'in Bologna's main square' in English; how do we teach the reader to understand such places?"
- The Angelus marker. The owner asked: "anything that ends with the prayer of the angelus, even if classified as an
  address, should also carry an 'Angelus' marker: can we do that?"
- Both proposals of the round-3 investigation (PR #86) were approved the same day. The coordinator relayed it as "The owner
  approved both round-3 proposals".

No id changes. The pins (`tools/fixtures/acta/acta-born-ids.json`) are unchanged.

## 2. The venue rule

**Before.** The reader (`tools/src/places/read.ts`) reads a place only in set forms:

- a locative opening the line, or a locative before the act's verb;
- *in urbe X* and its kin, and *Statio X*;
- *In* with a noun of geography;
- *apud X*, and *(apud Venue, City)*;
- an airport's *urbis X*, *dicato X*, a closing *(X)*, and a city adjective on a building;
- the Roman sites.

A building phrase is only ever the `venue`. So a city that closes a building phrase (*in Platea Maiore Bononiae*) was
read nowhere.

**The rule.** `readVenueCity` (read.ts) reads `in <building noun> (up to four words) <City>`:

- The building nouns are platea, foro, stadio, templo, aede/aedibus, basilica, ecclesia, cathedrali, sanctuario,
  aëroportu, campo, area, hortis, palatio, aula, monasterio and a few more, in either case.
- `<City>` is one capitalised word in *-ae*, *-i* or *-is* that closes the clause.
- The building phrase is the `venue`, with its *in* in lower case.
- Saints' and persons' genitives are skipped (*Mariae*, *Petri*, …), as is a word after *S.*, *Sancti*, *Palatii*,
  *Praesidis* and the like.

Two safeguards apply, both in `resolveVenue` (gazetteer.ts), which `applyPlaces` calls:

1. **Fallback only.** The rule runs for a line the reader reads no place for (and no curated override places). Run beside
   the reader, it would have turned 10 correct readings into two places, each through a spurious genitive. Examples:
   Pisae → *Universitatis*, Genavae → *Instituti*, *Aedibus Vaticanis* → *Vaticanis*.
2. **Gazetteer gate.** A candidate is placed only where `data/gazetteer.json` already resolves its form. The rule
   therefore adds no form to the gazetteer and sends nothing to Wikidata. A non-place genitive (*Praesidis*) is never
   placed.

**Measurement.** Over 6682 address and homily index entries, with the corpus effect checked after regeneration:

- **11 newly placed, 0 changed, 0 ambiguous.**
- Of the readings the reader already made, 10 agree with what the rule would read, so there is no collision. *In
  aëroportu urbis Puebla* keeps its reading.
- 56 candidate occurrences, of 42 distinct forms the gazetteer does not know, are refused. The places report §7.2a lists the forms. About 9 are real cities
  the gazetteer lacks: *Modiciae* (Monza), *Daccae* (Dhaka), *Coloniae*, *Tusculi* (Frascati), *Temuci*, *Nagasakii*, ….
  A curated `PLACE_ROWS` form would let the gated rule read them.

The 11 records:

| Record | AAS | Place | Venue |
|---|---|---|---|
| `mag:paulus-vi/discourse-address-1969-06-10-3` | 61 (1969) 503 | geneva | in Aedibus Consilii Oecumenici Ecclesiarum |
| `mag:franciscus-i/angelus-2017-10-01` | 109 (2017) 1102 | bologna | in Platea Maiore |
| `mag:franciscus-i/discourse-address-2018-01-19-4` | 110 (2018) 311 | lima | in Palatio Gubernationis |
| `mag:franciscus-i/discourse-address-2018-01-21` | 110 (2018) 338 | lima | in Palatio Archiepiscopali |
| `mag:franciscus-i/discourse-address-2019-05-07-3` | 111 (2019) 954 | skopje | in Templo cathedrali |
| `mag:franciscus-i/discourse-address-2019-09-05-1` | 111 (2019) 1416 | maputo | in Palatio Praesidiali |
| `mag:franciscus-i/homily-2019-09-07-1` | 111 (2019) 1587 | antananarivo | in Monasterio Carmelitanarum Discalceatarum |
| `mag:franciscus-i/homily-2019-11-21` | 111 (2019) 1942 | bangkok | in Nationali Campo institutionis athleticae v.d Supachalasai |
| `mag:franciscus-i/discourse-address-2019-11-25-2` | 111 (2019) 1985 | tokyo | in cathedrali Templo Sanctae Mariae Immaculatae |
| `mag:franciscus-i/discourse-address-2020-10-20` | 112 (2020) 1093 | rome | in foro Capitolino |
| `mag:franciscus-i/homily-2022-11-20` | 114 (2022) 1484 | asti | in cathedrali templo |

## 3. The `with-angelus` characteristic

**Why a characteristic.**

- `characteristics` already records a form or a mode of an act with no authority claim (`motu-proprio`,
  `in-forma-brevis`).
- A genre row allows it, and invariant 22 enforces that. So `with-angelus` is allowed on `discourse-address` and
  `homily` only (`data/genres.json`).
- `keywords` are subject tags with no genre gate, which does not fit. `actKind` and `medium` are exclusive fields.

The marker covers the *Angelus Domini* and the *Regina Caeli*. It is distinct from the genre `angelus`, which is for an
act that *is* the Marian prayer (spec 2026-12-27-angelus-genre-design).

**Source.** `WITH_ANGELUS` (`tools/src/acta/curation.ts`) has one row per act:

- keyed by the record's AAS reference;
- with the record's id;
- with the store's text that shows the prayer, quoted with its file, page and line.

`applyWithAngelus` (`tools/src/acta/with-angelus.ts`) applies it in the harvest after every id is final, so no creation
guard or join reads it. A row whose record is gone, cites another page, or is not an address or a homily is a hard error.

**The scan.**

- Every AAS PDF in the store was extracted with pdftotext: the 92 volumes of 1909–2002 and the monthly fascicles of
  2003–2026. Every AAS year is in the store.
- It found 959 phrase occurrences, each read by hand. The signals were: *Angelus Domini*; a prayer verb before
  *l'Angelus*; *Regina Caeli*, with prison contexts set aside; *[Angelus*; *Salutatio Angelica*.
- The bare word *Angelus* is mostly noise:
  - cardinals' Latin names (*Angelus card. Sodano*);
  - footnote citations (*Angelus, 21 ottobre 2001*);
  - saints' biographies;
  - Scripture (*Angelus Domini locutus est*);
  - indulgence conditions.

**Marked: 19 records** (12 addresses, 7 homilies). By pope: Francis 13, John Paul II 4, Benedict XVI 1, John XXIII 1.

- John XXIII:
  - 1962-12-07, to the Council Fathers.
- John Paul II:
  - Seoul, 1989-10-08, homily;
  - Velehrad, 1990-04-22;
  - Genoa, 1990-10-14;
  - Social Communications, 2001-03-16.
- Benedict XVI:
  - Sydney, 2008-07-20, homily.
- Francis:
  - Bethlehem, 2014-05-25, homily;
  - the Pontifical Mission Societies, 2015-06-05 and 2016-06-04;
  - the papal representatives, 2016-09-17;
  - the Apostolic Penitentiary course, 2017-03-17;
  - the UISG, 2019-05-10;
  - the European vocations congress, 2019-06-06;
  - Mytilene, 2021-12-05;
  - Floriana, 2022-04-03, homily;
  - the seminarians in Rome, 2022-10-26;
  - Budapest, 2023-04-30, homily;
  - Port Moresby, 2024-09-08, homily;
  - Brussels, 2024-09-29, homily.

The round-3 count of 21 included three John Paul II texts whose record was not yet tied, and four acts tied to the wrong
neighbour. In those four, the phrase closes an act on the page where the next act opens, so the next act's record had
been taken. The lookups for this change re-read each act's own heading. They give:

- **Tied, and marked:** AAS 82 (1990) 162 belongs to the Seoul Mass of 8 October 1989 (`homily-1989-10-08`, from
  p. 157): *Post Missam Summus Pontifex, dicta precatione « Angelus Domini », haec verba addidit*.
- **Corrected to their own records:**
  - Genoa (AAS 83 (1991) 476, not 478);
  - Velehrad (82 (1990) 1390, not 1396);
  - the Social Communications plenary (93 (2001) 448, not 450);
  - the Pontifical Mission Societies 2016 (108 (2016) 724, not 726);
  - the Penitentiary course (109 (2017) 359, not 363).
- **Not tied, and left out:**
  - AAS 71 (1979) 823, the Angelus at Częstochowa (*Hora autem 12, preces « Angelus Domini » antequam recitavit*). No
    record of the 1979 Polish journey cites AAS 71 pp. 790–830.
  - AAS 72 (1980) 518, *Ad Ganeanos episcopos Cumasiae habita* (9 May 1980), closing *Regina Caeli laetare, alleluia!*.
    The index lists it (aas-72-1980.txt l. 656), but no record carries it.

  Each becomes markable once its record exists.

**Doubtful, left out:**

- AAS 73 (1981) 667, `homily-1981-10-04`: *un inno di giubilo alla Madre di Dio: « Regina coeli, laetare, alleluia! »*.
  The homily quotes the antiphon as a hymn; it is not prayed.
- AAS 91 (1999) 977, `discourse-address-1999-05-20`: *«Regina caeli, laetare». Insieme a Te, Madre del Risorto…*. The
  antiphon is addressed within the text, and no prayer of it is shown.

**How reliable "closes with" is.**

- Francis's addresses end with the invitation: 0–15 words before the act's end.
- At a Mass, the prayer and the words said with it follow the homily, so the phrase sits 100–550 words before the next
  act.
- The automatic act-end detection is unreliable on the OCR volumes, so the rows were read by hand, not by a distance
  rule.

**Out of scope.**

- The 28 address and homily records with no AAS reference (27 addresses and 1 homily, vatican.va only). Their text is not
  in the store, so marking them needs each vatican.va page read.
- The 43 addresses citing the ASS. Their volumes print *Angelus Domini* or *Regina c(ae|oe)li* 33 times in 9 volumes, not
  examined; given the period, probably indulgence and liturgical decrees.
- The 2025 Ajaccio *Salutatio angelica* (AAS 117 (2025) 55). It has no record, because the 2025 index is not in the
  fixtures. It would be a future `angelus`, not a marker.

**Rendering.** No characteristic was rendered before. The marker shows in two places:

- in the genre cell of the issuer, keyword and place views: `discourse-address (with the Angelus)`;
- in the place citation: *Address with the Angelus at Genoa, 14 October 1990*.
