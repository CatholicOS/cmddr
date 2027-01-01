# CMDDR Data Schema

This document specifies the machine-readable model behind the two tables in the [README](README.md). It defines three entities
and how they relate:

```
Genre  (1) ──────< (n)  Document  (1) ──────< (n)  Assessment
registry of              individual                 discerned authority of a
document TYPES           documents                  passage within a document
```

- **Genre** — a document / speech *type* (Encyclical, Decree, …). Carries the *default register*, the *ceiling*, the roles that may issue it (`issuerTypes`) and the characteristics its documents may bear (`allowedCharacteristics`); optionally the `broader` genre it is a kind of (`angelus` is a kind of `prayer`). `broader` is taxonomy only: the narrower row states its own register, ceiling and scope, and views count its documents under the broader genre too. → [`schema/genre.schema.json`](schema/genre.schema.json)
- **Document** — one concrete document (e.g. *Evangelium Vitae*). References a `genre`. → [`schema/document.schema.json`](schema/document.schema.json)
- **Assessment** — the authority actually exercised in a single passage, keyed by a `locus`. References a `document`. → [`schema/assessment.schema.json`](schema/assessment.schema.json)

A **Genre** row alone fully describes documents that contain no definitive teaching. Doctrinally weighty documents additionally get
one **Assessment** per notable passage. A document whose operative act is not teaching — a blessing, an act of governance — says so
with `actKind`; the act itself is then not a statement Table 2 assesses, and the genre's default register does not describe it.
Any passage in such a document that does teach — the address before an Urbi et Orbi blessing, a doctrinal preamble — is still
assessed per statement, exactly as anywhere else.

---

## Controlled vocabularies

**`issuerType`** (role/capacity) — `ecumenical-council` · `pope` · `synod` · `bishop`. Used by `document.issuerType` (the role that issued it) and by `genre.issuerTypes` (the roles that may issue the genre). The issuer's *identity* (e.g. `rp:ioannes-paulus-ii`) is carried separately in `document.issuerId`. When a pope promulgates a document issued by another authority — chiefly a conciliar constitution, or a synod's document he approved and ordered published — the promulgating pope is recorded in the optional `document.promulgatedBy` (e.g. `rp:paulus-vi`), which does not change `issuerType`. A `synod` is one assembly of the Synod of Bishops, or a particular synod the Pope convoked (the Dutch bishops' of 1980), acting in its own name: it is consultative, and its documents rank below the papal acts (see *Issuer namespaces* below).

**Issuer namespaces** — `rp:` a Roman pontiff, from the vendored CRPDR list; `oec:` an ecumenical council, from the vendored COECDR list; `syn:` a synod, from the registry's own [`data/synods.json`](data/synods.json) (→ [`schema/synod.schema.json`](schema/synod.schema.json)), since no sister repository yet lists synods. A `syn:` id is `syn:synodus-{who}-{year}`: `synodus-episcoporum-{year}` for an assembly of the Synod of Bishops, the year it opened (`syn:synodus-episcoporum-2023`, whose two sessions of 2023 and 2024 are one assembly), and `synodus-{the church in the Latin genitive}-{year}` for a particular synod (`syn:synodus-nederlandiae-1980`). Each row carries the Latin `label` the AAS prints, its `kind` (`synod-of-bishops` or `particular-synod`), the `assembly` (ordinary, extraordinary or special) of a synod of bishops, its dates where the AAS or vatican.va evidences them, and `convokedBy`, the pope who convoked it (an `rp:` id). The id's `{issuer}` segment is the synod's local part: `mag:synodus-episcoporum-2023/synodal-document-2023-10-28`.

**`scope`** — `universal` · `local`. Juridical reach of the act (whom it binds), not its addressee: *Ordinatio Sacerdotalis* is addressed to the bishops and universal in scope, while the *Letter to Artists* is addressed to everyone and binds no one. `document.scope` overrides `genre.defaultScope`; an omitted `scope` is not materialised — it means the genre default applies, and the harvester never writes one because vatican.va gives it no evidence for it. For an `apostolic-letter`, whose genre spans universal teaching and local governance, it is expected to be set per document rather than inherited. A non-juridical scope is **not representable**: the vocabulary allows only `universal` and `local`, so the *Letter to Artists* currently inherits `letter`'s default and reads as `local`. That is a known limitation of the model, not a claim about the document; representing it, recording the addressee, and a possible `regional` value are all deferred to [#4](https://github.com/CatholicOS/cmddr/issues/4).

**`characteristics`** (non-exclusive document-level metadata a genre row *allows*) — `apostolic-constitution` · `dogmatic-definition` · `in-forma-brevis` · `motu-proprio` · `with-angelus`. The vocabulary is flat; which genre may bear which is declared per genre in `genre.allowedCharacteristics` (`papal-bull` allows the first two, `apostolic-letter` the next two, `discourse-address` and `homily` the last; a genre row without the field allows none) and enforced by invariant 22; `with-angelus` alone is bound to its two genres in `document.schema.json` as well (an `if`/`then` in its `allOf`), so a consumer reading the schema only rejects it on any other genre or a null one. A document may carry none, one, or several of the characteristics its genre allows (e.g. *Munificentissimus Deus* carries both bull characteristics; *Socialium Scientiarum* carries `motu-proprio`). `motu-proprio` records a mode of issuance — the pope acting on his own initiative — not a genre, and makes no authority claim. `in-forma-brevis` likewise records the form of the instrument — a brief, *Litterae Apostolicae in forma Brevis* sealed *sub anulo Piscatoris* — not a genre, and makes no authority claim. `with-angelus`, allowed on `discourse-address` and `homily`, records that the address or homily was given with the *Angelus Domini* or the *Regina Caeli* (its text closes with the prayer, introduces it, or prints the words said with it); it is written from the curated `WITH_ANGELUS` table (`tools/src/acta/curation.ts`, one row per act quoting the store's text, applied by `applyWithAngelus`), makes no authority claim, and is distinct from the genre `angelus`, whose act is the prayer itself.

**`descriptiveTitle`** (optional, mutually-exclusive title of a conciliar Constitution) — `dogmatic` · `pastoral`. Descriptive of purpose only, never a claim of authority; omit for a plain constitution (e.g. *Sacrosanctum Concilium*).

**`keywords`** (optional, non-exclusive descriptive subject tags, resolving against `data/keywords.json`) — currently `circumscription-erection`, `circumscription-elevation` and `circumscription-union`. Unlike `characteristics`, a keyword is **never authority-bearing**: it makes no claim about the document's register, definitiveness, or solemn form, and no invariant other than vocabulary membership (invariant 21) ever reads it.

**`actKind`** (optional) — `teaching` · `governance` · `liturgical`. What kind of act the document is; absent means `teaching`. A `governance` act erects a diocese, proclaims a patron or approves statutes; a `liturgical` act is a rite or blessing (an Urbi et Orbi). The operative act of a non-teaching document is not a statement Table 2 assesses, and the genre's default register does not describe it; a passage in such a document that does teach (the address before an Urbi et Orbi blessing) is assessed per statement as usual, so the flag never forbids an Assessment. Like `keywords`, `actKind` is **never authority-bearing**: it makes no claim about register or definitiveness, and no invariant reads it — the schema enum is its only check, and no rule couples it to a genre, a ceiling or an Assessment (a sanity note, deliberately not an invariant). The harvester derives it from the keyword pipeline, the single evidenced source: every document carrying a circumscription keyword is `governance`. See [#15](https://github.com/CatholicOS/cmddr/issues/15).

**`medium`** (optional) — `radio` · `video`. The medium the act was delivered by, where the source's heading names one; absent means the ordinary written or delivered text. Mutually exclusive — an act is delivered by one medium — so a field rather than a `characteristic`; distinct from `actKind` (what the act does) and from genre (what instrument it is): a *Radiomessaggio* that is a feast-day Urbi et Orbi keeps `genre: urbi-et-orbi` and `actKind: liturgical` and simply gains `medium: radio`. Like `keywords` and `actKind`, `medium` is **never authority-bearing**: it makes no claim about register or definitiveness, and no invariant reads it — the schema enum is its only check, and no rule couples it to a genre, a ceiling or an Assessment. The harvester reads it from the heading's own word and from nothing else — *Radiomessaggio* → `radio`, *Videomessaggio* → `video` — measured across every harvested title before the rule was accepted: the compound noun matches 9 radio and 2 video headings, while the bare words `radio` and `video` would also match a commission for cinema, radio and television (*Boni Pastoris*) or a Communications Day theme on videocassettes, a topic rather than a medium, and so are not the rule. See [#27](https://github.com/CatholicOS/cmddr/issues/27).

**`series`** (optional object `{ "id", "year", "ordinal"? }`, with `id` resolving against `data/series.json`) — membership in a numbered or dated annual series: the World Day of Peace, World Communications Day, the Lent message, the Christmas and Easter Urbi et Orbi. `id` is the occasion under a canonical English id (`world-day-of-peace`, `lent`, `urbi-et-orbi-easter`, …); each vocabulary row lists every vatican.va sub-shelf slug the occasion has been filed under (`missions` and `mission`), records whether the series is `numbered`, carries a `firstYear` only where a shelf reaches the first occasion, and may carry `renumberings` — resets of the printed numbering by the Holy See, each `{ "fromYear", "offset", "note" }` shifting every ordinal from `fromYear` on by `offset` (the Care of Creation message of 2025 repeats 2024's *X* so that the edition matched the tenth anniversary of *Laudato si'*, and 2026 is *XI*); the vocabulary records a reset, the registry never re-computes numbers from it. `year` (four-digit integer) is the **occasion year** as the title prints it — the 2025 Peace message is signed 8 December 2024 — never derived from `date`; where a title prints none, a hand-curated row supplies it. `ordinal` (integer ≥ 1) is the document's number within the series as the source prints it, omitted wherever the source prints none; it is never computed from `firstYear`. A document with `series` set takes the **series-form id** `mag:{issuer}/{series-id}-{year}` and is minted without an incipit (see *Identifier minting*); membership, not genre, triggers the rule — Francis's homilies for the World Day for Consecrated Life are `homily` and members of the series, and an item on a series shelf that is not a member (Paul VI's Holy Year day of the sick, 1975) is excluded by a curated row and takes the provisional form: invariants 10 and 12 read `series.year` and `series.id` in place of the date year and the incipit slug, invariant 24 checks `ordinal` against `firstYear`, and invariant 8 requires one document per `(issuer, series.id, series.year)`. Beyond the id, `series` is discovery metadata with **no bearing on register, ceiling or assent**. See [#16](https://github.com/CatholicOS/cmddr/issues/16) and [#4](https://github.com/CatholicOS/cmddr/issues/4).

**`acta`** (optional object `{ "series", "volume", "year", "page" }`, all four required when present) — where the act stands in the *Acta Apostolicae Sedis* (`series: "AAS"`, 1909–) or, before 1909, the *Acta Sanctae Sedis* (`"ASS"`): the citation of record every apparatus expects, *AAS 115 (2023) 1041* being `{ "series": "AAS", "volume": 115, "year": 2023, "page": 1041 }`. `volume` is the number the index prints (*Vol. CXV*), read, never computed, although for the AAS it is `year − 1908`; `year` is the volume year, which differs from `date` for a December act published in the next year's volume; `page` is the **first page of the act**, no range: the page the index cites, unless the volume shows the index wrong and the act opens on another, in which case the printing governs and both pages are recorded in the curated row or correction that carries it (the OCR's `530` for *Casti connubii* at 539; the chronological index's 948 for *Ad gentes*, which opens at 947 where the volume's own *Index analyticus* also cites it). An optional `part` (`"I"` / `"II"`) names the part of the two-part volumes of 1917 and 1983, whose pagination restarts per part: *AAS 9-I (1917) 417* is `{ "volume": 9, "part": "I", "page": 417 }` (every 1917 and every 1983 reference carries `"I"`; part II of each is the *Codex Iuris Canonici* of that year and has no chronological index). The reference **joins** the shelf harvest and does not replace it: `npm run harvest` writes it on the documents an entry of the AAS chronological index — the annual *Index generalis* PDFs of 2003–2024 (2003–2009 in phase 2b′, 2010, 2011, 2013 and 2014 in phase 2b-ii-c, 2012 in the sample, 2015–2024 in phase 1), and the index pages of the whole-volume PDFs of 1909, 1917-I, 1931, 1958 and 1978, the sample of phase 2b-i, of 1932–1957, AAS 24–49, phase 2b-ii-a, of 1959–1977, AAS 51–69, phase 2b-ii-b, of 1979–2002, AAS 71–94, phase 2b-ii-c, of 1926–1930, AAS 18–22, phase 2b-iii-a, and of 1909–1925, AAS 1–17, phase 2b-iii-b, whose pages the OCR lost and the volume bodies gave back (`tools/fixtures/acta/` for the fixtures and the sidecars, `tools/src/acta/`, `tools/src/acta/recover.ts` for the recovery), and — before 1909 — the *Acta Sanctae Sedis*, all 41 volumes of Pius IX, Leo XIII and Pius X (ASS 1–41: the five sample volumes of phase 2c-i, ASS 1, 12, 23, 33 and 41, then the rest; `docs/superpowers/specs/2026-09-21-ass-volumes-design.md`), whose entries are synthesised from the volume body (`tools/src/acta/ass.ts`, the fixtures `ass-{vol}-{year}.entries.json`, every entry quoting the lines it was read from) since the ASS print no chronological index, and checked for completeness against the volume's own *Summa actorum* (`tools/src/acta/summa.ts`); an ASS `year` is the **first year** of a two-year volume (ASS 33 (1900–01) is `{ "series": "ASS", "volume": 33, "year": 1900 }`) — matches by issuer, date and incipit (for the ASS, whose entries carry no incipit, the shelf's incipit as a word-boundary prefix of the act's opening words, read after the salutation), and reports rather than writes whatever it cannot evidence — an ambiguous entry, an act the shelves lack, a document two entries claim, two matched documents on one page the volume was not read for (the join reports are in `docs/superpowers/reports/`). A reference the **chronological index of the popes' acts cannot give** is written instead from a curated table quoting the page (`ACTA_CURATED_REFERENCES`, `tools/src/acta/curation.ts`), in two cases: where no entry exists at all (the constitution that promulgates a Code opens the Code's own volume, which carries no chronological index; the Latin printing of *Ubi arcano Dei consilio*, whose line lost its date columns), and where the entry stands in **a part the parser does not read** -- the sixteen documents of the Second Vatican Council, which the AAS enters under `ACTA SS. OECUMENICI CONCILII VATICANI II`, a part read as a part and then skipped as the dicasteries' are (phase 2d, acta volumes spec §12; the part was refused a reader of its own on its measured reach, and each row quotes the page as read in AAS 56-58). The **synod's sections** of the index (`SYNODUS EPISCOPORUM`, `ACTA SYNODI EPISCOPORUM`, `DOCUMENTA SYNODI EPISCOPORUM`, `ACTA SYNODALIA`), which the parser once read as parts and skipped with the dicasteries', are read under the volume's pope (the owner's ruling of 2026-12-28): a line naming the Pope as its author (*Summi Pontificis allocutio*) is his homily or address, read by its own words as a journeys line is, and the synod's own acts — its final document, its message or letter to the People of God, a particular synod's conclusions — are created under the synod's `syn:` id from a curated row each (`ACTA_SYNOD_ACTS`, `tools/src/acta/curation.ts`), quoting the line and naming the pope who approved the document, if any, in `promulgatedBy`. An act the *Acta* print twice has one citation of record — the first printing, unless the volume marks the later as a correction — decided per act in `ACTA_REPRINTS` (`tools/src/acta/curation.ts`) with the fascicles quoted. A page the index prints wrongly for an act it dates and names (the OCR's `530` for *Casti connubii* at 539) is replaced from `ACTA_PAGE_CORRECTIONS` (same file), both pages read in the volume, before the join matches or creates. For the acts the shelves lack, the reference is also the **source**: a document created from the index (phase 2a, `tools/src/acta/create.ts`) carries `source.shelf` of the form `aas/{volume-year}` and its `acta` says where the act was read. Like `keywords`, `series` and `actKind`, `acta` is **never authority-bearing**: it makes no claim about register, definitiveness or solemn form, and the only invariant that reads it is 25 (uniqueness of `(series, volume, part, page)`, since one page opens one act — except the pages a volume prints two short acts on, curated with the page quoted in `ACTA_SHARED_PAGES`, `tools/src/acta/curation.ts`) beside the schema's well-formedness. See [#25](https://github.com/CatholicOS/cmddr/issues/25).

**`coSignatories`** (optional array, at least one entry; each `{ "name", "label", "office", "body", "wikidata"? }`) — the other parties to a **common declaration**, on a document of genre `common-declaration` only, which names at least one (invariant 28; the owner's ruling of 2026-12-28, `docs/superpowers/specs/2026-12-28-common-declarations-design.md`). The Pope who signed is the `issuerId`, as the Catholic signatory; a co-signatory is **never an issuer**, has no id namespace and resolves against no data repository. `name` is the name as the *Acta* print it (the signature where the volume prints one: `MICHAEL, CANTUARENSIS`, `BARTHOLOMAIOS I`, `KH. Nasaruddin Umar`; else the text's own naming, `Athénagoras Ier`); `label` is the English name (`Michael Ramsey`, `Bartholomew I`); `office` the office held when signing (`Archbishop of Canterbury`, `Ecumenical Patriarch of Constantinople`); `body` the Church, communion or body the signatory heads or represents (`Anglican Communion`, `Lutheran World Federation`, `Istiqlal Mosque, Jakarta`); and `wikidata` the person's Wikidata item, where one was resolved (`Q336569`). `npm run harvest` writes it from the curated row that creates the declaration (`ACTA_COMMON_DECLARATIONS`, `tools/src/acta/curation.ts`), the page quoted. The genre also takes the joint texts the index heads otherwise but both parties sign, stating what both hold (the owner's second ruling of 2026-12-28): the *Document on Human Fraternity* with the Grand Imam of Al-Azhar (AAS 111 (2019) 349, `DOCUMENTUM`) and the Rabat Appeal on Jerusalem with King Mohammed VI (587, `ADHORTATIO`). The render prints it after the title, `(with Bartholomew I)`. Like `acta` and `place`, it is **never authority-bearing**: a co-signatory's signature adds no magisterial weight, and the only invariant that reads it is 28.

**`place`** (optional object `{ "id", "printed", "source", "venue"?, "near"?, "carried"? }`, with `id` resolving against `data/gazetteer.json`) — where the act was given, on a `homily`, a `discourse-address` or an `angelus` from the index (`PLACE_GENRES`), and on a `common-declaration` from its own text (`TEXT_PLACE_GENRES`; invariant 26): one place per act (places and journeys spec §5.2). `id` is a gazetteer place (a settlement or a named site with its Wikidata item, label and country; a site carries `within`, its municipality: St Peter's Basilica within Vatican City, the Lateran within Rome); `printed` is the place as the source prints it (`Puebla`, `Mexicopoli`); `source` is `aas-index`, the chronological index of the *Acta*, or, on a common declaration only, `acta-text`, the act's own text in the *Acta*: its dating line (*Cairo, 28th April 2017*), or where it prints none the text's naming of the place (*In the Cathedral Church of Christ at Canterbury*), curated on its `ACTA_COMMON_DECLARATIONS` row with the line quoted (the owner's ruling of 2026-12-28) -- the index's reader never places a declaration, whose line names the signatories (*Cantuariensis* for a declaration signed in Rome), not where they signed, and a text that names no place, or two (*Rome - Venice*), places none; or `vatican.va`, on a homily or a common declaration only (`VATICAN_PLACE_GENRES`), the title of the act's vatican.va page (homilies cross-match spec §5.5): added by the cross-match only where the record has no place, the index's reader withheld none (a reading unresolved, ambiguous, naming two places, conflicting or on a shared page stays unplaced), and the shelf title names exactly one gazetteer place (its `shelfNames`), `printed` being the name as the title prints it -- an *Acta* place is never replaced, and where the two disagree the cross-match report lists it; on a common declaration, `vatican.va` is instead the one place of signing its vatican.va page names, curated on its `ACTA_COMMON_DECLARATIONS` row (`shelfPlace`, the page's line quoted) where the *Acta* print none (homilies cross-match spec §8.2); `venue` is the building or site below the place, kept as printed text (`in aëroportu`), never a gazetteer place; `near: true` marks a place the line reads after *apud* — the act given near it, not in it — and is absent where the line also names the site, which is then the place (*In pago « Kehrsatz », apud Bernam*: Kehrsatz); `carried: true` marks a place printed once on a group's lead line and carried to the act's ditto line. `npm run harvest` writes it (`tools/src/places/apply.ts`) from the index entries the record's `acta` reference cites — the page's own, an entry citing it among its further pages, a later printing `ACTA_REPRINTS` ties to it — and from `data/gazetteer.json`, offline. A line the reader (`tools/src/places/read.ts`) reads no place for, and no curated override places, is read once more for a city closing a building phrase, `in <building> (up to four words) <City>` (*in Platea Maiore Bononiae*: Bologna, venue `in Platea Maiore`), and placed only where the gazetteer already knows the city's form (`resolveVenue`). An act whose entries name two places that do not lie one within the other, or whose reading is unresolved or shared by two places, carries none, and is listed in the places report (`docs/superpowers/reports/2026-12-26-places.md` §8). Like `acta`, `place` is **purely additive and never authority-bearing**: it does not enter the id, and the only invariant that reads it is 26.

**The gazetteer** (`data/gazetteer.json`, read by `tools/src/places/gazetteer.ts`) — every place a `place.id` names, keyed by a cmddr place id (a slug of the English label), each entry `{ "wikidata", "label", "country", "countries"?, "within"?, "level"?, "forms", "shelfNames"?, "status", "autoForms"?, "note"? }`: the Wikidata item; the English `label` the registry renders (*Homily at Puebla*); `country`, ISO 3166-1 alpha-2, or `null` with `countries` for a place in no single country (Jerusalem: `null`, `["IL", "PS"]`, as crmedr records it); `within`, for a site, the place it lies in; `level` (`country` · `region`) for a reading that names only a country or a region (*in Nigeria*), a place at that level and still searchable by country; `forms`, every printed form that names it; `shelfNames`, the place's Italian, English and language-neutral (`mul`) Wikidata labels and the curated names of fixed sites (`SHELF_NAME_ROWS`), for reading vatican.va's shelf titles, never read in the *Acta*; and `status` — `auto` (the evidence bar: exactly one Wikidata candidate is a human settlement or a country, with one country, and bears a Latin label equal to a nominative of the form, or failing that an English one equal to the form), `reviewed` (a curated row of `tools/src/places/curation.ts`, `PLACE_ROWS`, quoting a line that prints each form; a reviewed entry's forms the bar resolved are listed in `autoForms`) or `unresolved`. A form two places share (*Santiago*, *Laci*) waits in the review queue, `data/gazetteer-review.json`, with its candidates, and resolves to no place until a curated row names one. **Ruling 2** (the owner, 2026-12-26; places and journeys spec §7.2): every homily and address gets a place where a source states one, Rome and the Vatican included, and the place follows where the site lies: St Peter's Basilica and the Apostolic Palace are in Vatican City (`VA`); the Lateran, St Mary Major and St Paul's Outside the Walls are in Rome (`IT`), their extraterritorial status notwithstanding; Castel Gandolfo is its own place (`IT`). A line that prints a form naming another place than the act's (*(Romae)* after the prison of Velletri), reads after *apud* the site itself, or prints no place where the line before gives it, takes its place from a curated override (`PLACE_OVERRIDES`, keyed `year:page`, quoting the line). The gazetteer is written by **`npm run gazetteer`** (`tools/gazetteer.ts`) alone, the only step that may call the network, through a cache of Wikidata responses committed under `tools/fixtures/gazetteer/wikidata/`, so a second run writes the same bytes (`-- --offline` makes a missing response an error; `-- --prune` drops the responses no request read); `npm run harvest` only reads it. The order after a change to the reader or the curated rows is `npm run gazetteer`, `npm run harvest`, `npm run render`, then `npm run reports`; the places report (`docs/superpowers/reports/2026-12-26-places.md`) measures every step.

The registry renders the field (`npm run render`): a **Place** column citing the act with the gazetteer label (places and journeys spec §5.4: *Homily at Puebla, 28 January 1979*; *Address near Geneva, …* for a place read after *apud*; *Address in Malta, …* for a place at a country's or a region's `level`), the label linked to the place's page, the venue after it, and ‡ for a carried place, on every issuer and genre page where a document carries one; `registry/places/by-country/{CC}.md`, every homily and address given in a country, at a place there or at a site within one (a site takes the country of the place its `within` reaches, and a place's count includes the acts at its sites; Jerusalem's acts are listed on the Israel page and on the Palestine page, and each says so); and `registry/places/by-place/{id}.md`, the acts at a place and at the sites within it, with the place as each line prints it. `registry/documents.md` links every country's page.

**`source`** (optional object `{ "url", "shelf", "alsoShelvedAs"?, "shelfIncipit"?, "shelfUrl"?, "shelfLanguages"?, "shelfTitle"?, "shelfRetrieved"?, "languages"?, "retrieved" }`) — where the record was read from, never a claim about the act. For a shelf record: the vatican.va page (`url`), the shelf it was filed on (`shelf`: `apost_letters`, `messages/peace`, …; `null` for a flat-era page) and any other shelf the same act is filed on (`alsoShelvedAs`), the languages the page offers, and the date the fixture was fetched. For a document **created from the *Acta Apostolicae Sedis* index** because the shelves lack the act (the AAS-only documents of phase 2a of [#25](https://github.com/CatholicOS/cmddr/issues/25)): `shelf` is `aas/{volume-year}` (`aas/2023`), and for one created from the *Acta Sanctae Sedis* (phase 2c-iii) it is `ass/{volume-year}` (`ass/1900`, the volume's first year), read by `isActaShelf` exactly as `aas/` is, `url` is the whole-volume PDF for a volume source of 1909–2002 (`https://www.vatican.va/archive/aas/documents/AAS-23-1931-ocr.pdf`) and, for an ASS-born record, the ASS volume's own PDF (`https://www.vatican.va/archive/ass/documents/ASS-11-1878-ocr.pdf`, volume number and first year, never `null`) and `null` in the fascicle era (2003–), since the monthly fascicle holding a page is not derivable from the index, `languages` is omitted, and `retrieved` is the fixture's date (`tools/fixtures/acta/README.md`, `ACTA_SOURCES`). An AAS-born record is created in a created category whatever the pope's harvested shelves: the shelves are accessory and gate nothing, and the duplicate guard decides (#72). The created categories include the homilies, sermons and allocutions (*Homiliae*, *Sermones*, *Allocutiones*, the headings of the Second Vatican Council's opening and closing rites and of the solemn canonisations, and Pius XII's Lenten addresses under *Hortationes* by curated `ACTA_CREATE_AS` row): their AAS entries take the provisional id unless a curated `ACTA_ADDRESS_INCIPITS` row names the incipit, since the index heads them with the occasion or the addressee, and the join matches them to a shelf record only by a curated row; the guard holds one as a possible identity only against a same-date record of its own genre, and two of them on different pages are distinct acts (the owner's ruling of 2026-12-26). A line of the apostolic journeys (*Itinera Apostolica*) is created only where its own words name the act (a homily word: `homily`; *Allocutio*, *Sermo*, *Occursus* or a named addressee: `discourse-address`), or where a curated `ACTA_CREATE_AS` row, quoting the store page and vatican.va, creates a line that names only the rite as the homily it is; the rest are held with a reason (`itinera-rule`, or `listed-twice` where an entry of the address categories lists the same act). An ASS-born record likewise passes no shelf gate, and its guard reads every record of the pope, of any genre (ASS-born documents spec §6.1.1). The incipit of an ASS-born record is the first two words of the act's opening, with one run-on (§4.1, `assIncipit`): when the second word cannot end a phrase — a preposition before its object, an article, *et* / *ac* / *atque*, or *non* — the incipit takes the next word too, and goes on while each new word is again one of these (*Quod e re*, *Fra le tante*, *Non sine magna*; *In mezzo* and *Cum Nobis* stop at two), unless a curated `ASS_INCIPITS` row quotes a printed citation or an owner ruling. Its `title` is the volume's own description of the act as printed after its heading, not a curated title: some are OCR fragments and can be corrected later without touching the id. Either kind is created after a duplicate guard has found no shelf record it could be — a same-date record carrying its incipit or toponym under another class, a same-date record with no incipit at all, a same-incipit record a day off or anywhere in the pontificate — and every entry the guard or a rule holds is listed with its reason in the join report. When vatican.va later shelves an act the registry created from the *Acta*, the shelf record takes the pinned *Acta*-born id (`tools/fixtures/acta/acta-born-ids.json`), keeps the pinned incipit, and files the `aas/` or `ass/` shelf in `alsoShelvedAs`; where the shelf's own incipit has another slug than the pin's, it is kept as `shelfIncipit` (the incipit as vatican.va gives it, evidence of the join, never the record's incipit). The same field keeps a shelf heading's italic that an owner ruling replaced with the act's opening words as the AAS prints them (`SHELF_INCIPIT_RULINGS`, `tools/src/mappings/recovered-incipits.ts`: Paul VI's *Credo del Popolo di Dio*, whose AAS text opens *Sollemni hac Liturgia*), where the ruling also records the vatican.va shelves the harvest does not read in `alsoShelvedAs` (`homilies`). **The homilies cross-match** (`docs/superpowers/specs/2026-12-27-homilies-cross-match-design.md` §5.5, §5.6): `npm run harvest` joins vatican.va's *homilies* shelves, which mint no record, to the homily records (`tools/src/crossmatch/join.ts`), and writes each join (`tools/src/crossmatch/apply.ts`): `alsoShelvedAs` gains `homilies`; and where the join is not made by the record's own page — by the one homily of the pope's day, by the place the shelf title names among several, or by a curated `HOMILY_SHELF_JOINS` row — `shelfUrl` is the shelf's page, `shelfLanguages` the languages it offers, `shelfTitle` its heading as the shelf prints it, leading date included (*8 dicembre 1978, Santa Messa nella Solennità dell'Immacolata Concezione*), never the record's `title`, and `shelfRetrieved` the date the shelf fixtures were fetched. The four stand together, and only with `homilies` in `alsoShelvedAs` (invariant 29). `url`, `shelf` and `retrieved` stay as the record's own source gives them: the *Acta* PDF (or `null`) and `aas/{year}` for an AAS-born record. A record already carrying the page, or the same pope's file of the same name on another shelf (Francis's Consecrated Life homilies, filed under `messages/consecrated_life` and under `homilies/{year}`), joins by that page and gains only `homilies` in `alsoShelvedAs`.

**`register`** (mode of teaching)
| id | label |
|---|---|
| `extraordinary` | Extraordinary — solemn judgment / definition |
| `ordinary-universal` | Ordinary and Universal Magisterium |
| `authentic-ordinary` | Authentic Ordinary (non-definitive) magisterium |

**`intent`** — `definitive` · `non-definitive`

**`object`** (only meaningful when `intent = definitive`)
| id | label |
|---|---|
| `revealed` | Primary object — a divinely revealed truth (dogma) |
| `secondary` | Secondary object — not itself revealed, but strictly connected to revelation |

**`assent`** (four rungs, descending)
| id | label | owed to |
|---|---|---|
| `fides-divina-et-catholica` | Divine and Catholic faith | revealed dogma |
| `fides-ecclesiastica` | Firm acceptance / “firmly hold” | definitive teaching of the secondary object |
| `religiosum-obsequium` | Religious submission of intellect and will | authentic non-definitive teaching |
| `prudential` | Prudential caution | interventions in the prudential order |

**`reformability`** — `irreformable` · `reformable` *(derived — see invariants)*

**`status`** (provenance) — `settled` · `contested` · `draft`

---

## The `locus` identifier convention

An assessment is keyed to a passage by `document` + `section`:

- `id` = `{document.id}#{section}` (e.g. `mag:ioannes-paulus-ii/evangelium-vitae-1995#62`).
- `document` = the parent Document `id` (foreign key).
- `section` = the citation unit *as the document itself numbers it* (paragraph number, canon number,
  chapter+number). Store it as a string so ranges (`57-66`) and non-numeric units (`can.9`) are
  expressible.
- A document-wide assessment uses `section: "*"` and id `{document.id}#*`.

The separator is `#`, not `-`, because a document id already ends in a year: `…-1995-62` cannot be
parsed. The scholarly sigla (`EV`, `LG`) survives as the optional, display-only `document.sigla`, so
`EV 62` remains available as a human citation without being a key.

## Identifier minting

Document identifiers take the form `mag:{issuer}/{incipit-slug}-{year}`. The `{issuer}` segment is
the local part of `issuerId` and is always the **issuer**, never the promulgator — so a conciliar
constitution is `mag:vatican-ii/gaudium-et-spes-1965`, with the promulgating pope in
`promulgatedBy`. The year is unconditional: incipits collide even within one pontificate (Pius IX
issued two encyclicals titled *Ubi Primum*, in 1847 and 1849), and a discriminator added only on
collision would force existing identifiers to change. A document in an annual series is keyed by
its occasion rather than its first words — the **series form** `mag:{issuer}/{series-id}-{occasion-year}`
(`mag:franciscus-i/world-day-of-peace-2025`, `mag:ioannes-paulus-ii/urbi-et-orbi-easter-2005`), minted, with
`series.id` as the slug and `series.year` as the year; the signing date routinely falls in the year
before the occasion, which is why the id does not carry the year of `date`. Documents with no
conventional incipit and no series take a `provisional` id of the form
`mag:{issuer}/{genre-slug}-{YYYY}-{MM}-{DD}[-{n}]` (an Urbi et Orbi dated neither 25 December nor
Easter Sunday: `mag:franciscus-i/urbi-et-orbi-2020-03-27`), marked by `idStatus`. An incipit read from
the *Acta Apostolicae Sedis* index mints **exactly as a shelf incipit does** — `mag:franciscus-i/ius-nativum-2023`
whether the act was read on vatican.va or in AAS 115 (2023) 263 — with the same collision rule (two
beatification letters of one year sharing an incipit both take the full date:
`mag:franciscus-i/venite-benedicti-2013-04-07`, `…-2013-11-10`) and the same provisional form where the
index names a constitution by its toponym alone (`mag:franciscus-i/papal-bull-2022-12-14`); two acts of one
date with one incipit, which no form of the id tells apart, are held rather than minted. Full rules are in
[the identifiers spec](docs/superpowers/specs/2026-09-07-document-registry-identifiers-design.md)
and, for the series form, [the messages spec](docs/superpowers/specs/2026-09-12-messages-harvest-design.md).

---

## Validation invariants

These are the rules a linter/CI should enforce so the data can never re-collapse into the genre-fixes-authority error:

1. **Ceiling bound.** `register(assessment)` may not exceed `ceiling(genre(document))` on the ordering
   `authentic-ordinary < ordinary-universal < extraordinary`.
2. **Derived reformability.** `reformability = irreformable` **iff** `intent = definitive`. Do not store a value that contradicts
   `intent`; it may be omitted and computed.
3. **Object requires definitiveness.** `object` is set **iff** `intent = definitive`.
4. **Assent ↔ intent/object consistency.**
   - `intent = non-definitive` ⇒ `assent ∈ {religiosum-obsequium, prudential}`.
   - `intent = definitive` ⇒ `assent = fides-divina-et-catholica` (if `object = revealed`) or `fides-ecclesiastica` (if `object = secondary`).
5. **Computed infallibility.** Infallibility is **not stored**. It is `true` when `intent = definitive` **and** the document’s
   `issuerType` is the supreme magisterium (`issuerType ∈ {ecumenical-council, pope}` acting for the universal Church).
   Individual-bishop loci (`issuerType = bishop`) are never infallible, and neither are a synod's (`issuerType = synod`):
   the synod advises the Pope and exercises no magisterium of its own, whoever approves its document.
6. **The register fixes the intent.** `register ∈ {extraordinary, ordinary-universal}` ⇒ `intent = definitive`;
   `register = authentic-ordinary` ⇒ `intent = non-definitive`. `intent` stays a stored field and must agree with the register, so
   that an `authentic-ordinary` passage is never computed as infallible by invariant 5. In addition, **extraordinary must be
   manifest**: an assessment with `register = extraordinary` **must** carry a non-empty `provenance.note` justifying that the
   intent to define is manifest (canon-law standard), and **must not** be `status: draft`.
7. **`dogmatic-definition` characteristic must be backed (bundle-level).** If a document has the `dogmatic-definition` characteristic,
   at least one of its assessments must have `register = extraordinary` and `intent = definitive`. (Cross-resource; enforceable where
   a document and its assessments are validated together, e.g. an example bundle.) A conciliar Constitution's `descriptiveTitle` of
   `dogmatic` carries **no** such requirement — it is a title, not a definition.
8. **Id form and uniqueness.** `id` matches the form required by its `idStatus` (minted or provisional), and is globally unique;
    in particular one issuer has at most one document per `(series.id, series.year)`, since a series-form id is built from
    exactly that pair.
9. **Namespace matches issuer.** The id's namespace segment equals the local part of `issuerId`.
10. **Year matches date.** The id's year equals the year of `date` — or, when `series` is set, `series.year`, the occasion year
    the title prints.
11. **Collision requires the full-date form.** No two documents share (issuer, incipit-slug, year) unless **both** carry the
    full-date form. A series-form id takes no part in this rule: its collision rule is the uniqueness of rule 8.
12. **Slug round-trips.** `slugify(incipit)` equals the id's slug segment — or, when `series` is set, `series.id` does, whatever
    incipit the source may print.
13. **Issuer ids resolve.** `issuerId` and `promulgatedBy` resolve against vendored copies of the CRPDR and COECDR id lists,
    and a `syn:` `issuerId` against `data/synods.json`, whose ids are unique and whose `convokedBy` resolves against CRPDR too.
14. **Assessment id and document reference.** An assessment's `id` is `{document}#{section}`, and `document` names an existing
    document.
15. **Genre reference.** `genre`, when non-null, resolves to an id in `data/genres.json`; when null, `sourceGenreLabel` is present.
16. **Issuer namespace matches issuer type.** `issuerId` begins with `oec:` **iff** `issuerType = ecumenical-council`, and with
    `syn:` **iff** `issuerType = synod`.
17. **Issuer type is valid for the genre.** `issuerType`, when `genre` is non-null, is one of that genre's `issuerTypes` in `data/genres.json`.
18. **Title is present.** `title` is present and non-empty on every document.
19. **Provisional slug round-trips.** A `provisional` id's genre segment equals `slugify(genre)` — or `slugify(sourceGenreLabel)` when
    `genre` is null — so a provisional id is derivable from the record, exactly as invariant 12 requires of a minted one.
20. **Provisional ordinals are dense.** Provisional ordinals within an `(issuer, genre-slug, date)` group are dense and 1-based: a
    group of *n* carries exactly `-1 … -n`, and a group of 1 carries no ordinal.
21. **Keyword reference.** Every entry of `keywords`, when present, resolves to an id in `data/keywords.json`. This is the only
    invariant that reads `keywords` — the field carries no authority claim, unlike `characteristics`.
22. **Characteristics allowed by genre.** Every entry of `characteristics`, when `genre` is non-null, is one of that genre's
    `allowedCharacteristics` in `data/genres.json`; a genre row without the field allows none. The characteristic parallel of
    invariant 17. A null genre has no row to consult, so the other characteristics are not read on it, but `with-angelus`
    is bound to its genres even there: a record bearing it must be of a genre whose row allows it (`discourse-address` or
    `homily`, read from `data/genres.json`), and a record whose genre is null is rejected.
23. **Series reference.** `series.id`, when present, resolves to an id in `data/series.json`.
24. **Ordinal is consistent with the series' first year.** When `series.ordinal`, `series.year` and the vocabulary row's
    `firstYear` are all present, `ordinal = year − firstYear + 1 + Σ offset` over every `renumberings` entry of the row with
    `fromYear ≤ year`. It never fires when any of the three is absent — an ordinal
    is never computed from `firstYear` — and it is the check that catches a misread numeral or a miscount before it enters a
    permanent id's neighbourhood. Together with 10, 12 and the uniqueness fold of 8, this is everything that reads `series`;
    none of it bears on register, ceiling or assent.
25. **One page of the Acta opens one act.** No two documents share `(acta.series, acta.volume, acta.part, acta.page)` — save
    the pages a volume itself prints two short acts on, each curated with the page quoted (`ACTA_SHARED_PAGES`,
    `tools/src/acta/curation.ts`; *AAS 70 (1978) 150*, two apostolic letters; *AAS 24 (1932) 39*, *26 (1934) 19*, *28 (1936)
    102* and *45 (1953) 91*, the volumes of the 1930s and 1950s setting two short letters on one page as a matter of course),
    where exactly the documents the row names may share it; an entry created from the index whose page another act cites is
    held instead (`page-shared`, `create.ts`), since the OCR of a volume misreads page numbers onto another act's. Well-formedness of the reference is the schema's; this is the only invariant that reads `acta`, which bears on
    nothing but the citation — the harvest withholds a reference two index entries claim for one document rather than let
    this rule catch it.
26. **A place is a gazetteer place, on a homily, an address or a common declaration.** `place`, when present, stands, read
    from the index (`place.source: "aas-index"`), on a document of genre `homily`, `discourse-address` or `angelus` (the
    address given with the Angelus, where the Pope prays it), read from the act's own text (`"acta-text"`), on a
    `common-declaration`, or read from the title of its vatican.va page (`"vatican.va"`), on a `homily` or a
    `common-declaration` (on a common declaration, the one place of signing its vatican.va page names, curated on its
    `ACTA_COMMON_DECLARATIONS` row, `shelfPlace`, where the *Acta* print none); no source on another's genres (`PLACE_GENRES`, `TEXT_PLACE_GENRES`, `VATICAN_PLACE_GENRES`); and `place.id` resolves to an id in `data/gazetteer.json` whose `status` is not `unresolved`. This is the only invariant that reads
    `place`, which bears on nothing but where the act was given.
27. **A broader genre is a genre, and no genre is broader than itself.** A genre's `broader`, when present, names another
    id in `data/genres.json`; following `broader` from any genre never returns to it; and every one of the genre's
    `issuerTypes` is one of its broader genre's (a kind of prayer an issuer gives is a prayer that issuer gives). The one
    invariant on `data/genres.json` rather than on documents: no document rule reads `broader`, which carries no register,
    ceiling or scope from the broader row to the narrower.

28. **A common declaration names its co-signatories, and only a common declaration does.** A document of genre
    `common-declaration` carries `coSignatories` with at least one entry, and a document of any other genre carries no
    `coSignatories`. The only invariant that reads `coSignatories`, which bears on no register, ceiling or scope: the
    declaration's authority on the Catholic side is the Pope's, the genre's row decides it, and the other parties add none.

29. **A joined record's homilies-shelf page stands whole, and only on a record the homilies shelf files.** `source.shelfUrl`,
    `source.shelfLanguages`, `source.shelfTitle` and `source.shelfRetrieved` are all present or all absent, and present only
    with `homilies` in `source.alsoShelvedAs` (homilies cross-match spec §5.5). `homilies` there needs none of them: a record
    joined by its own page gains only the shelf. The only invariant that reads the four, which bear on nothing but where
    vatican.va also files the act.

There is deliberately no invariant on `actKind`: the schema enum is its only check, and nothing couples it to a genre, a
ceiling or an Assessment. A rule that forbade `governance` on an `encyclical` would be re-deriving the act from the genre, and a
rule that rejected an Assessment on a `liturgical` document would forbid assessing the address that precedes an Urbi et Orbi
blessing — in both cases inferring what a passage does from what its document is, the very inference the two-table model exists
to refuse.

---

## Example instances

**Genre** (`encyclical`)
```json
{
  "id": "encyclical",
  "label": "Encyclical",
  "issuerTypes": ["pope"],
  "defaultScope": "universal",
  "defaultRegister": "authentic-ordinary",
  "ceiling": "ordinary-universal",
  "description": "Circular letter of the pope to the universal Church; can invoke the ordinary and universal magisterium."
}
```

**Document** (`mag:ioannes-paulus-ii/evangelium-vitae-1995`)
```json
{
  "id": "mag:ioannes-paulus-ii/evangelium-vitae-1995",
  "title": "Evangelium Vitae",
  "genre": "encyclical",
  "issuerId": "rp:ioannes-paulus-ii",
  "issuerType": "pope",
  "date": "1995-03-25",
  "scope": "universal",
  "incipit": "Evangelium Vitae",
  "incipitLang": "la",
  "idStatus": "minted",
  "sigla": "EV"
}
```

**Assessment** (`mag:ioannes-paulus-ii/evangelium-vitae-1995#62`)
```json
{
  "id": "mag:ioannes-paulus-ii/evangelium-vitae-1995#62",
  "document": "mag:ioannes-paulus-ii/evangelium-vitae-1995",
  "section": "62",
  "topic": "The direct abortion of an innocent human being is gravely immoral.",
  "register": "ordinary-universal",
  "intent": "definitive",
  "object": "revealed",
  "assent": "fides-divina-et-catholica",
  "reformability": "irreformable",
  "provenance": {
    "assessedBy": "CMDDR editors",
    "sources": ["Sullivan, Creative Fidelity (1996), ch. 8"],
    "status": "contested",
    "note": "Taught 'by the ordinary and universal magisterium'; whether the object is primary or secondary is debated among theologians."
  }
}
```

A fuller worked example (the whole of *Evangelium Vitae* with several loci) is in
[`examples/evangelium-vitae.json`](examples/evangelium-vitae.json). It bundles a genre, a document, and its assessments in one
file, validated as a unit by the envelope schema [`schema/example-bundle.schema.json`](schema/example-bundle.schema.json), which
`$ref`s the three resource schemas so each nested resource is still checked strictly.
