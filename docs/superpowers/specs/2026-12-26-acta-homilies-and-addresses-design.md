# Homilies, sermons and allocutions from the *Acta*: design

**Status:** the owner's rulings of 2026-12-26 are in (§5.6); for the owner's approval. It builds on PR #79 (#72, the ungated AAS creator) and stacks on its branch until #79 merges.

## 1. Intent

The owner wants to **cite a papal homily, sermon or allocution by its *Acta* reference**: for example, "AAS 108 (2016) 7", the Mass that opened the Holy Door on 8 December 2015, should resolve to a registry record. Today it does not. The index entries of *Homiliae*, *Sermones* and *Allocutiones* are read, classed and then held `not-created-category`. The acts are lost to the registry, as the two 1919 allocutions of PR #79 showed.

The work has two phases (the owner's decision, 2026-12-26):

1. **This spec.** Create the records from the *Acta*, so that every such act the index prints has an id and its reference.
2. **Later, a separate spec.** Cross-match the vatican.va `speeches` and `homilies` shelves with these records, so that each also carries a vatican.va URL and a vernacular title. A matched shelf act joins its *Acta*-born record. Where that record's pin is minted, the shelf act takes the pinned id (#71, PR #78) and never mints a second one. A provisional pin is never imposed (`pinFor`): a shelf act matched to a provisional record's reference keeps its own id, and `checkPins` reports the pin as changed (`changedProvisional`) for a ruling.

## 2. Goals, non-goals, anti-goals

**Goals**
- Create a record for each index entry under *Homiliae* (`homily`), *Sermones* and *Allocutiones* (both `discourse-address`), in the AAS (1909–2024) and the ASS (1865–1908; ASS headings `ALLOCUTIO`). Every other creation rule stays as #72 left it: the duplicate guards, the pins, and the holds for unresolvable dates, OCR damage and shared pages.
- Measure the sibling headings that also carry papal homilies and addresses (§5.3), so the owner can rule on including them.
- **Measure before applying,** as #72 did. A generated report shows what would be created, held and flagged, per pope, category and hold reason. The owner rules on it. Only then are the records harvested and pinned.
- Pin every new id in `tools/fixtures/acta/acta-born-ids.json`.

**Non-goals**
- Harvesting the vatican.va `speeches`/`homilies` shelves (phase 2). Their status in `categories.ts` stays "not harvested".
- The other classes the creator does not create: *Nuntii* and *Nuntii radiophonici* (#4, #27), *Orationes*, *Decreta* and *Adhortatio*. Each keeps its NOT_CREATED row. *Hortationes* keeps its row and its mapping to the exhortation class; only its addresses come in, by curated row (§5.1). Its diplomatic message, *Le Souverain Pontife* (AAS 31 (1939) 335), stays held with the messages (#4).
- The two 1914 exhortations the index prints without a page: Benedict XV's *Ubi primum*, in `data/` with no AAS reference, and Pius X's *Dum Europa*, with no record. They get curated page readings in a separate small PR.
- Releasing existing holds, or the scanner for the 2025–26 fascicles, which have no index.

**Anti-goals** (this work fails if it does any of these, however well it runs)
- It creates a second record of an act the registry already holds. Examples: Francis's eleven homilies for the World Day for Consecrated Life, members of a series on the *Messaggi* shelf; Pius IX's allocutions already in `data/` (`quibus-quantisque-1849`, `non-semel-1848`, …).
- A pinned id changes silently, or an existing record changes, beyond what the owner rules.
- Report prose carries hand-typed counts.

## 3. What exists today

- **Classing is done.** `tools/src/acta/categories.ts` maps:
  - *Homiliae* (`HOMILIAE`, `HOMILIA`, `HOMILIA IN SOLLEMNI CANONIZATIONE`) → `homily`;
  - *Sermones* (`SERMONES`, `SERMO`) → `discourse-address`;
  - *Allocutiones* (`ALLOCUTIONES`, `ALIOCUTIONES`, `ALLOCUTIO`) → `discourse-address`.
  
  All three are `harvested: 'no'` and absent from `CREATED_CATEGORIES` (`tools/src/acta/create.ts`). One creator path serves the ASS and the AAS, so adding the categories covers both.
- **Scale.** Summing the per-era category tables of the committed join reports gives roughly 1,100 homily entries, 30 sermons and 4,900 allocutions. The figure is an upper bound: the sample report overlaps the era reports. The measurement (§5.3) gives the real counts.
- **Most entries carry no incipit.** From the 1940s on, the index names the occasion or addressee: "Ad novum Legatum Reipublicae Dominicanae" (AAS 40 (1948) 73); "Dum Summus Pontifex Eucharistiam celebrat in sollemnitate Inmaculatae Conceptionis…" (AAS 108 (2016) 7). Early AAS volumes and the ASS print incipits: *Antequam Ordinem* (1919); Pius IX's consistorial allocutions, *Multiplices inter* (ASS 1 (1865) 193).
- **The `speeches` shelf is partly harvested.** The 18 Leo XIII `discourse-address` records carry `source.shelf: "speeches"`. Wherever this spec says the speeches shelf is "not harvested", it means for the other popes.
- **Provisional ids already exist** for acts without an incipit. `mintProvisionalId(issuer, genre, date)` gives the genre slug plus the full date, e.g. `mag:benedictus-xvi/message-2008-06-21`. `tools/src/harvest/ordinals.ts` adds `-2`, `-3` when one issuer has several acts of one genre on one date.

## 4. Approaches

1. **From the *Acta* alone, now; vatican.va later (chosen by the owner).** The registry gets the AAS citation, which is what the owner wants, at once. The cost is that the records carry no URL or vernacular title until phase 2, and phase 2 must join them by date, occasion and addressee: a Latin index line against a vernacular title, often with several acts a day.
2. **vatican.va shelves first, then the *Acta*.** This gives URLs from the start, but it meets the same matching problem on day one. It is also a much larger project, thousands of shelf acts per pope from Paul VI on, before any AAS citation exists. Not chosen.

## 5. Design

### 5.1 Creation
- Add *Homiliae*, *Sermones* and *Allocutiones* to `CREATED_CATEGORIES`. Each note points to the measurement report, not to counts, as the three categories #72 added do. The report's comparison run (§5.3) needs a way to hold the three as before. `LEGACY_NOT_CREATED` and `legacyGate` stay as they are, since they belong to #72's report.
- **Ids: provisional by default, incipits only by curated row** (ruling 1). In these categories, the parser's head is usually not an incipit. Of the 259 heads `asIncipit` (`tools/src/acta/index.ts`) reads under the three categories, most are journey names (`Iter Apostolicum Summi Pontificis in Regnum Unitum`, on about nine acts of 2010), addressees cut at an abbreviation (`Ad S.R.E`, `Ad sodales O.F.M`) or occasions (`Die festo Praesentationis Domini, in Aula Clementina`).
  - An entry of these categories therefore takes the provisional form (`homily-YYYY-MM-DD`, `discourse-address-YYYY-MM-DD`, with an ordinal) unless a curated row names its head as a true incipit. True incipits are the opening words of the text, Latin or vernacular: *Antequam Ordinem*, *Nostis profecto*, `Vi ringrazio`, `Je vous remercie`, after Leo XIII's `la-devozione-1889`.
  - The report (§5.3) lists all the heads for the owner to sort. The curated list is built from his sorting.
  - The title is the index's own entry, as for every *Acta*-born record.
- **Entries that are no address, homily or sermon** (ruling 2). Under *Allocutiones* the indexes also file:
  - consistory business (`Consistorium secretum`, `Provisio Ecclesiarum`, `Sacri Pallii expostulatio et concessio`, AAS 12 (1920));
  - in-flight press conferences (`Colloquium … cum diurnariis`, 2012);
  - excerpts (`Ex allocutione habita`, 1932);
  - an address prepared and never delivered (1958-10-19).
  
  The report lists every such head. The owner rules kind by kind: create, or hold with a curated reason. No such entry is created before the ruling.
- **Pius XII's Lenten addresses under *Hortationes*** (owner, 2026-12-26). The heading `Hortationes` maps to the exhortation class: its one exhortation, *Ad clerum indigenam*, AAS 40 (1948) 374, matched vatican.va's *In auspicando super*. Its other entries are the yearly address *Ad Parochos Urbis et concionatores sacri temporis quadragesimalis*:
  - AAS 37 (1945) 33, heading `IUSTRUCTIO PASTORALIS` (the parser reads no entry here: the line prints no date);
  - AAS 38 (1946) 182;
  - AAS 40 (1948) 315;
  - AAS 41 (1949), the 23 March entry (the parser reads no entry here: the line prints a date and a page but no head).
  
  The 1945 and 1949 addresses need a curated entry; they go to the owner with the measurement (Task 3).
  
  Curated rows name these entries by reference, quoting the index line, and create them as `discourse-address`. That is the class of the same address in 1943 (AAS 35 (1943) 105) and 1955 (AAS 47 (1955) 212), which the index files under *Allocutiones*. The 1954 one, AAS 46 (1954) 99, it files under *Nuntii radiophonici* (Task 2 report, 2026-12-26). The heading's mapping does not change. A liveness test keeps each row on a parsed entry.
- **Ordinals by page** (ruling 3). Several allocutions a day are common, so among the *Acta*-born records of one provisional stem the ordinal follows the *Acta* reference: series, volume, part, page. Shelf records of the same stem come after them, ordered as today.
  - Title order would let any later addition renumber pinned siblings: a released hold, an OCR title fix, or a phase-2 vatican.va record with no *Acta* match. Page order protects the pinned siblings only from an addition at a later page. An addition at an earlier page of the stem still renumbers the siblings after it, and so does a second member of a stem that had one (its bare id gains the ordinal `-1`).
  - The change must renumber **no existing pinned id**. The report lists any existing stem whose ordinals would move, and if any would, the owner rules before it lands.
  - `checkPins` already makes a moved ordinal loud (`changedProvisional`).

### 5.2 Duplicate guards
- The widened guard of #72 compares each AAS entry with every shelf record of the pope, by incipit and by possible identity.
  - The possible-identity rule already reaches entries with neither an incipit nor a toponym (`tools/src/acta/create.ts`, about line 823; builder check, 2026-12-26). Provisional-by-default keeps the occasion heads in that class.
  - The ASS same-date rule catches the Pius IX allocutions already in `data/`. No new guard is needed.
- **Join the acts the registry already holds** (ruling 5). The aim is citation by *Acta* reference, so the known matches are joined by curated `ACTA_MATCH_OVERRIDES` rows rather than left held. Each row quotes its evidence, and each such record gains its `acta` reference. The matches are:
  - the eleven Francis Consecrated Life homilies;
  - the Pius IX and Leo XIII `discourse-address` records whose ASS entries the guards hold.
  
  The report lists each candidate pair, and the rows are written from that list. This changes existing records, by the owner's ruling.
- **Shared pages.** Short allocutions may begin on the same page. Rule 25 (one page opens one act) and the `page-shared` hold apply as today. The report lists every page-shared group, and the owner rules on them: curated `ACTA_SHARED_PAGES` rows where both acts are real, or holds. This spec does not change rule 25.

### 5.3 Measurement (before any record is committed)
- Add a generated report, `tools/acta-addresses-report.ts` → `docs/superpowers/reports/2026-12-26-acta-addresses.md`, registered in `REPORTS` and built like `tools/aas-ungated-report.ts`. It compares the creator with and without the three categories, from committed `data/`, and gives:
  - **new** records per pope and per category, and how many are minted and how many provisional;
  - **held** entries by reason;
  - **flags**, with the §4.1/§4.2 split of the ungated report;
  - the page-shared groups;
  - the largest same-day ordinal runs;
  - a sample of provisional ids with their index lines;
  - **every head** `asIncipit` reads under the three categories, for the owner to sort into true incipits and the rest (ruling 1);
  - **every head that is no address, homily or sermon**, grouped by kind (ruling 2);
  - **any existing provisional stem whose ordinals page order would move** (ruling 3);
  - **the candidate joins** of §5.2 (ruling 5);
  - **the sibling headings** (ruling 4): `Concilium Vaticanum II (ritus)` (*Gaudet Mater Ecclesia*, Paul VI's allocutions of 7 and 8 December 1965), `Sollemnes canonizationes` (1938–1954, a homily per canonisation) and `Itinera Apostolica` (about 450 entries, 1979–2005). For each heading the report gives its entries and how many of them the three categories also list, by date and page. The question is whether John Paul II's journeys of 1979–1996 appear only under *Itinera*. They are measured, not created, and the owner rules on including them.
- **STOP** at the measurement for the owner's rulings. No harvest is committed before them.

### 5.4 Apply
After the rulings: harvest and render; pin every new id, with existing pin rows byte-unchanged; regenerate every report; make any prose the harvest makes false generated; run `npm run check`; then a second harvest, which must change nothing.

### 5.5 Phase 2 readiness (no code in this spec)
The phase-2 cross-match needs the Latin index line, the date and the page. The records already keep all three: the title, the `date` and the `acta` reference. Nothing else is added now.

### 5.6 The owner's rulings (2026-12-26)
1. Provisional ids by default for these categories; an incipit only by curated row, built from the owner's sorting of the reported heads.
2. Heads that are no address, homily or sermon are listed, and the owner rules kind by kind.
3. Ordinals of *Acta*-born records follow page order; no existing pinned id is renumbered without a ruling.
4. The sibling headings (*Concilium Vaticanum II (ritus)*, *Sollemnes canonizationes*, *Itinera Apostolica*) are measured; inclusion is ruled after.
5. Acts the registry already holds are joined by curated match rows, adding their `acta` reference.

### 5.7 The owner's rulings on the measurement (2026-12-26)
The measurement report is `docs/superpowers/reports/2026-12-26-acta-addresses.md`, at commit 085d2b0.

- **A. Same-day addresses.** Two entries of the address categories that begin on different pages are distinct acts. The in-run guard does not hold one against the other. An address entry is held as possible identity only against a record of its own genre: a homily against a homily, an address against an address. A letter, bull or message of the same date no longer holds it, and raises no flag on it. Before Task 5, the report re-measures under this rule.
- **B. Heads.** The controller drafts the list of true incipits from report §3, and the owner confirms or strikes each one before the rows land.
- **C. Entries that are no address.** The consistory entries (§4, 7) and the press conferences (15) are held by curated rows. The excerpt of 1932-10-27 and the undelivered address of 1958-10-19 are created.
- **D. Sibling headings.** *Concilium Vaticanum II (ritus)* (`discourse-address`) and *Sollemnes canonizationes* (`homily`, at the homily's page) come in as create-only categories. *Itinera Apostolica* is a follow-up, because each of its entries must be ruled a homily or an address.
- **E. Joins.** Curated `ACTA_MATCH_OVERRIDES` rows join:
  - Francis's World Day for Consecrated Life homilies on 10 dates, not 2023 and not the other same-day addresses of 2018 and 2019;
  - *Multiplices inter* (ASS 1 (1865) 193) to `mag:pius-ix/multiplices-inter-1865`;
  - ASS 10:577 to `mag:leo-xiii/ubi-primum-1878`;
  - ASS 32:321 to `mag:leo-xiii/auspicandae-celebritatis-sacrae-1899`.
  
  Each ASS join is checked against the store text first. The 1998 message and *Non semel* (1848) are declined.
- **F. Shared pages.** They stay held. Reading those pages is a follow-up.
- **G. The 1945 and 1949 Lenten addresses** (AAS 37 (1945) 33; AAS 41 (1949) 182) are added as curated entries quoting their index lines.
- **The owner's second rulings (2026-12-26), after the re-measure and the curated rows:**
  - **Canonisations.** A *Sollemnes canonizationes* line distinguishes the decree (act) of canonisation from the homily. Where a Homilia page is printed, the homily is created at that page. A line printing only the rite's page or only *Proclamatio* is the decree, and is held for a later phase that cross-matches the decrees with *Notitiae*. This covers AAS 32 (1940) 169 (the decree; the homily is the *Homiliae* entry at 171), AAS 39 (1947) 281, and AAS 42 (1950) 369 and 579. No decree is minted now: the genre of a papal decree of canonisation is not in `genres.json`, where `decree` is the councils' genre and decretal letters are `papal-bull`.
  - **Francis, 3 December 2015.** AAS 107 (2015) 1325 and AAS 108 (2016) 25: if both print the same address, one record cites both.
  - **C, corrected.** The word filter's 22 holds are sorted.
    - Held (12):
      - the three acts of the 1920 consistory: AAS 12 (1920) 585, 589 and 593;
      - the seven in-flight press conferences of 2008–2012;
      - two question-and-answer dialogues: AAS 102 (2010) 397 and AAS 106 (2014) 362.
    - Released as addresses (10): 1946:152, 1960:1014, 1963:675, 1963:864, 1967:505, 2010:635, 2014:77, 2014:173, 2015:155 and 2015:189.
  - **G.** A small table of curated entries for index lines the parser does not read. Each row quotes its line. A liveness test fails if the parser comes to read that line.
  - **B.** The draft's 28 incipits are confirmed, with the OCR corrected: *È piaciuto*, *Il Nostro benvenuto*, *In questo giorno*. *Sollemnis conventus* (AAS 31 (1939) 245) is the received designation of Pius XII's allocution of 24 June 1939 to the students of the ecclesiastical institutes of Rome. All other heads stay provisional.

## 6. Constraints (as for #72)
- Harvest and reports are deterministic, and the harvest never reads the previous `data/`.
- A pinned id never changes silently.
- Report prose comes from data: no hand-typed counts.
- Curated rows that quote their evidence are preferred to regexes, and a rule's corpus-wide effect is counted before it is accepted.
- Owner rulings are quoted where they are applied.

## 7. Calls made without the owner (check these)
1. The ASS allocutions are in scope with the AAS ones. Reason: one creator path serves both, and the owner's purpose, citing by *Acta* reference, covers ASS references too.
2. *Hortationes*: only Pius XII's Lenten addresses come in, by curated row; *Le Souverain Pontife* stays held (owner, 2026-12-26).
3. Rule 25 is not changed. Page-shared allocutions go to the owner as rulings.
4. Three categories, one PR, with one measurement and one set of rulings.

## 8. Left to the builder
- How the report's comparison run is wired (a flag beside `legacyGate`, or a categories override).
- The test fixtures.
- Where the curated incipit list and the non-address holds live: an existing curated table or a sibling, with liveness tests like the others.
