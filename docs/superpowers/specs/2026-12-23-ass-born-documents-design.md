# ASS-born documents (phase 2c-iii of #25)

Status: design, 2026-12-23. Follows [the ASS volumes spec](2026-09-21-ass-volumes-design.md)
(phases 2c-i and 2c-ii) and [the AAS-only documents spec](2026-09-13-acta-only-documents-design.md)
(phase 2a), and applies the two rulings recorded in
[#66](https://github.com/CatholicOS/cmddr/issues/66).

## 1. Intent

The *Acta Sanctae Sedis* (ASS 1–41, 1865–1908) print papal acts that vatican.va does not
shelve. Today the registry only **joins** an ASS entry to a shelf record that already
exists: ASS spec decision 1 holds every unmatched entry `series-not-created`, and no
document carries an `ass/` shelf. As a result, the saints' acts of 1865–1908 are absent:
the briefs of beatification and the decretal letters of canonization. A consumer
(data.cathopedia.org, looking up beatification and canonization acts) found only two ASS
citations among them.

This phase reverses decision 1 for papal acts. An unmatched ASS entry becomes a document
of its own, exactly as an AAS-only entry does in phase 2a. The scanner is first taught to
find the briefs it misses today.

The owner's diagnosis, measured on 2026-12-23: all 41 volumes are scanned (41 entries
fixtures, 548 entries, 292 registry documents citing ASS 3–41), but only 7 beatification
briefs were read, all in ASS 41. The volumes' summae list more (`Breve solemnis
beatificationis Ven. Iuliae Billiart » 195`, `… VV. Martyrum Tunquinensium . . » 2o3`).

## 2. Goals, non-goals, anti-goals

**Goals**

1. **Create every unmatched papal act in a category the registry already holds** (owner,
   2026-12-23). This is not limited to beatifications and canonizations: the 84 `BREVE`,
   43 `LITTERAE APOSTOLICAE`, 33 `LITTERAE`, 22 `EPISTOLA`, 8 `LITTERAE IN FORMA BREVIS`,
   3 `MOTU PROPRIO`, 2 `CONSTITUTIO APOSTOLICA` and 1 `LITTERAE ENCYCLICAE` unmatched
   entries measured in #66, plus whatever the extended scan adds.
2. **Teach the scanner to find the briefs it misses** (owner, 2026-12-23): papal acts
   printed under the `EX SECRETARIA BREVIUM` heading, and acts given outside Rome.
3. **Apply #66's two rulings** (owner, 2026-12-23):
   1. an act sent *nomine* the Pope is the Pope's act, among his `in-forma-brevis` letters;
   2. evidence that an act's form is a brief (`sub anulo Piscatoris` in the dateline, a
      Secretariat of Briefs subscription) carries `in-forma-brevis`, whatever class heading
      the volume prints over it.
4. Every created document carries its `acta` reference (`series: "ASS"`), so that the
   consumer can cite it.

**Non-goals**

- **Acts of the Roman Curia.** The decrees of the Congregation of Rites (`cr:ritus-1588`)
  are the bulk of the summae's beatification lines (introduction of the cause, heroic
  virtue, miracles, *de tuto*), and they stay out. The registry's issuers remain
  `ecumenical-council`, `pope` and `bishop`. When curial issuers come (#4, using CRCDR's
  `cr:` ids), the first target is the doctrinal documents (Doctrine of the Faith, the
  pontifical commissions), not the steps of saints' causes (owner, 2026-12-23).
- **Conciliar acts are never minted from a gazette.** Vatican I's records already exist,
  and the ASS reference is joined to them (owner's ruling of 2026-09-26, ASS spec §5).
- **Allocutions and chirographs.** The registry does not harvest these categories for any
  pope, so their 57 + 1 unmatched entries stay held.
- **Reprints of earlier popes' acts** registered under their own issuers (ASS spec
  §8). They remain held, as today.
- **Reading the subject indexes.** The *Index alphabeticus* of ASS 38–39 and the *Index
  generalis conclusionum* of ASS 12 serve as a cross-check (§5.4), not as a source of
  entries.

**Anti-goals** (failure even if it runs):

- **A duplicate of a shelf record.** A false negative of the join must not become a second
  document. This guard is the one phase 2a learnt the hard way: a hold is cheap to release,
  but a duplicate permanent id is not.
- **An incipit the code judged.** The incipit rule must be one anyone can re-derive from
  the printed opening (§4.1).
- **A curial decree entering as a papal act.** The extended scan reads new parts of the
  volume, and each must stay bound to the pope's own datelines.

## 3. Approaches

| | Approach | Trade-off |
|---|---|---|
| **A (chosen)** | Extend `tools/src/acta/create.ts` to take ASS entries: lift the `series-not-created` hold for papal acts and reuse the duplicate guard, the category gate, the id and collision rules and the hold report. | One creator, one guard and one id rule. The ASS-specific parts are the incipit cut (§4.1) and the shelf form (§4.2). |
| B | A separate ASS creator module. | Free to follow the ASS's quirks, but two duplicate guards and two id rules would drift apart, and a drift mints duplicate permanent ids. Rejected. |

**Order (chosen): two PRs, the scanner first.** PR 1 extends the scanner and measures what
it recovers. PR 2 creates documents from the completed scan and applies the rulings. If
creation ran first, it would mint ids from an incomplete scan and then need a second pass.

The owner chose A and this order on 2026-12-23.

## 4. Decisions

### 4.1 The incipit: the first two words of the opening, run on past a word that cannot end a phrase

The ASS print **no index with incipits**. The summae give a description and a page. The
*Index alphabeticus* of ASS 38–39 is a subject index whose BEATIFICATIONES and
CANONIZATIONES entries name the beatus and the page. ASS entries therefore carry
`incipit: null` and an `opening`, the first eight words after the salutation.

The owner's rule (2026-12-23): **the incipit is the first two words of `opening`**, unless
a curated row says otherwise. This fits the registry's practice in the era (records
1846–1939: 1,118 two-word incipits, 550 of three words, 57 of four or more). ~~The cut is
exactly two words: there is no extension past function words.~~ Amended 2026-12-23 below.

**A second word that cannot end a phrase** (owner ruling, 2026-12-23: follow the precedent of
clearly defined incipits rather than rules of our own; the rule adopted from the AAS index's
practice, measured in `incipit-precedent-report.md` of the build notes). The incipit is the first
two words of `opening`. If the second word cannot end a phrase, the incipit takes the next word
too, and keeps going while each new word is also one of these. Words that cannot end a phrase:

- a preposition placed before its object (Latin *a, ab, abs, ad, cum, coram, de, e, ex, in, ob,
  per, prae, pro, sine, sub, super*; Italian *a, di, da, in, con, su, per, tra, fra* and the
  articulated forms *del, della, dei, alla, nel…*; French *à, de, du, des, au, aux, en, dans, sur,
  pour, par, avec…*);
- an article (Italian *il, lo, la, i, gli, le, l', un, uno, una*; French *le, la, les, l', un, une*);
- the coordinators *et, ac, atque* (Italian *e, ed*), and *non*.

Any other second word ends the incipit at two words: a noun, verb, adjective or adverb, a
pronoun (*Cum Nobis*, *Ut te*), a possessive, a particle (*sane, quidem, iam*), a relative or
demonstrative (*Ea quae*, *In hac*), and a preposition that follows its noun or stands as an
adverb (*Praeclara inter monumenta*; Latin *inter, intra, ante, post, erga, usque* are not in
the list for that reason: the index splits on them, 42 stop at two and 34 run on).

The precedent: in the AAS chronological index (7,624 incipits of acts that open with one,
1909–2024) the incipit runs on after such a second word 651 times in 663 (98%), stopping at
exactly the next word 580 times; and it ends on such a word 17 times in 7,422 incipits of two
or more words (0.2%). For any other second word its majority practice is to stop at two (75%;
79% in the registry's 1865–1908 titles). Examples: *Quod e re catholica* → `Quod e re`; *Opus
a Praeservatione Fidei* → `Opus a Praeservatione`; *Fra le tante dimostrazioni* → `Fra le
tante`; *Non sine magna animi* → `Non sine magna`; *Gratulationes et officia* → `Gratulationes
et officia`; *In mezzo alle ragioni* → `In mezzo`; *Cum Nobis nihil* → `Cum Nobis`.

- The code (`assIncipit`, `tools/src/acta/ass-incipit.ts`) holds the lists per language
  (`ASS_RUN_ON_WORDS`) and tells the language of the opening by words only Italian or French
  use (`openingLanguage`): Italian *dei* is Latin *Dei*, and *Postquam Dei* is two words.
- Owner exceptions (2026-12-23): ASS 36 (1903) 285 is `Mentre Ci accingiamo` by an
  `ASS_INCIPITS` row (8 of the index's 9 vernacular incipits with *Ci / Nous* in second place
  run on to the verb); ASS 40 (1907) 325, *Salvator ac D. N. I. Christus*, is held: the run-on
  after *ac* reaches the abbreviation *D.*, which the sanity guard holds, as it holds the
  *S. Alphonsus* of ASS 37:369.
- The rule was adopted before any ASS-born id was published, so the ids it moves were re-pinned
  (`tools/fixtures/acta/ass-born-ids.json`).

- The words are taken as printed, after the curated readings (`ASS_READINGS`) have
  corrected the OCR. Punctuation is dropped, and the slug follows `slugify` as for every id.
- A **curated incipit** row (a new table, or a field on the existing `ASS_READINGS` row
  for the act; the builder chooses) overrides the cut where the act is conventionally cited
  by more words. Every such row quotes the source that cites it so. No row is added
  without a printed citation.
- Collisions follow the existing rules unchanged: the full-date form when two acts of one
  year share a slug (invariant 11), and a hold when two acts of one date do.
- An entry with no usable opening (fewer than two words, or a defect row) takes the
  **provisional** form, as an incipit-less AAS entry does (`mag:{issuer}/{genre-slug}-{YYYY}-{MM}-{DD}`).

**Formula openings are salutations, and are skipped** (owner, 2026-12-23). The incipit is
the two words that follow them. The scanner already means to skip them (`GREETING_RE`,
`ass-headings.ts`, lists the perpetuity clauses and the *salutem* forms), but about 30
openings in the fixtures still begin with one, mostly where the formula runs into the
opening on the same line or across a line break. Examples:

- `Ad perpetuam rei memoriam. Iam alias ab hac` (ASS 4:675; also 2:365, 12:588, 32:700, 35:268);
- `Universis Christifidelibus praesentes Litteras inspecturis salutem et Apostolicam` (ASS 4:443;
  also 6:129, 10:69, 13:154, 36:347, 41:580);
- `Dilecte Fili Noster, Venerabiles Fratres, salutem …` (ASS 14:145, 21:257, 36:535, 40:390);
- `Vénérables Frères, très chers Fils` (ASS 24:519, 32:193, 40:3).

PR 1 fixes the scanner, so no id is minted from a formula. A salutation is the perpetuity
clause (*Ad perpetuam / futuram rei memoriam*), or an address closed by the greeting
(*salutem et Apostolicam Benedictionem*, *salut et Bénédiction Apostolique*). A vocative
that opens the text with no greeting after it is the text, and stays.

**Narrative openings are the incipit, as everywhere else in the registry** (owner,
2026-12-23: "be consistent"). The registry already holds 29 such records, from the shelves
and from the AAS index alike: `mag:pius-x/dilectus-filius-1905` (letters),
`mag:pius-xi/dilectus-filius-1922` (aas/1922), `mag:benedictus-xv/dilectus-filius-noster-1916`,
`mag:paulus-vi/venerabilis-frater-1975`. So *Dilectus filius Bonaventura Marrani …* (ASS 38:140)
is `dilectus-filius`. Two of one year take the full-date form, and two of one date are held,
by the existing collision rules.

### 4.2 Source shelf and reference

- `source.shelf` is `ass/{volume-year}`, where `volume-year` is the ASS `year`: the first
  year of a two-year volume (`ass/1900` for ASS 33 (1900–01)), matching `acta.year`.
- `source.url` is the volume's PDF where `ACTA_SOURCES` has one, otherwise `null`.
  `languages` is omitted, and `retrieved` is the fixture's date. This mirrors the AAS rule.
- `acta` is `{ "series": "ASS", "volume", "year", "page" }` as the join already writes it.
- SCHEMA.md's `source` section is extended to describe `ass/{year}` beside `aas/{year}`.
  The creator's `isActaShelf` predicate is widened (or paired with an ASS one), so that
  every reader of the prefix sees both.

### 4.3 Title

The title is the entry's description as the volume prints it (`Breve beatificationis
Ven. Servae Dei Mariae Magdalenae Postel, …`), after OCR curation. This mirrors the AAS
creator, which takes the index's entry as the title.

### 4.4 Genre and characteristics

The category gate and the class mapping are unchanged (`categories.ts`). `BREVE` and
`LITTERAE IN FORMA BREVIS` give `apostolic-letter` + `in-forma-brevis`. `LITTERAE
DECRETALES` gives `papal-bull`. `EPISTOLA`, `LITTERAE` and `LETTERA` give `letter`. Rulings
1 and 2 (§2, goal 3) add `in-forma-brevis` beyond the heading:

- **Ruling 2:** an entry whose dateline reads `sub anulo` / `sub annulo Piscatoris` is a brief.
  It carries `in-forma-brevis` and takes the `apostolic-letter` class whatever its heading.
  The dateline is already in `evidence.dateline`, so this is measurable from the scan.
- **Ruling 1:** an act headed `… NOMINE … PAPAE … MISSAE`, or subscribed with the
  Secretariat of Briefs' office phrase (`a Brev.`, `a Brevibus`, `a Secretis Brevium`), is
  the pope's act. It belongs among his `in-forma-brevis` letters: **`apostolic-letter` +
  `in-forma-brevis`**, whatever class heading the volume prints (#66: "belongs among his
  `in-forma-brevis` letters"; invariant 22 allows the characteristic on `apostolic-letter`
  alone). This needs the subscription, which PR 1 records (`evidence.subscription`, §5.2).
- **A cardinal's name alone is not ruling 1's evidence.** It is recorded, but nothing reads
  it. The measurement of 2026-12-23 over the store found about 60 cardinals' names in the
  four lines after a `sub annulo Piscatoris` dateline: Macchi (about 26), Merry del Val (9),
  Asquini, Paracciani, Ledóchowski, Mertel, Vannutelli, Rampolla. The volumes themselves
  name the office for Macchi (`Cardinali Macchi, a Brevibus Apostolicis Litteris
  Secretario`). But every one of these acts already carries the Piscator dateline, so
  ruling 2 makes it a brief, and its signer adds nothing. Without that dateline, a
  cardinal's signature alone, Rampolla's or Merry del Val's as Secretary of State, does
  not make an act the pope's. So no dated list of office holders is built.
- **Both rulings apply to the act, wherever it is registered** (owner, 2026-12-23: the
  taxonomy governs, the shelves are accessory). This includes a vatican.va record the
  entry matches: a matched `letter` that the evidence shows to be a brief becomes
  `apostolic-letter` + `in-forma-brevis`. The change goes through a table the harvester
  applies after the join, keyed by the ASS citation with the evidence quoted, not through
  the shelf mapping. Every changed record is listed in the report.

### 4.5 The pope's acts: every pope of 1865–1908

The issuers are Pius IX, Leo XIII and Pius X, already in `pontiffs.ts`. Vatican I's two
constitutions remain joined, never created.

## 5. PR 1: the scanner

### 5.1 The briefs under `EX SECRETARIA BREVIUM`

`summa.ts` pauses the papal part at the first dicastery heading. `DICASTERY_RE` includes
`EX SECRETARIA BREVIUM` and `Ex Secretaria Brevium`. Yet the briefs printed there are the
pope's own acts, *sub anulo Piscatoris*, and ASS 41's seven beatification briefs carry
`Ex Secretaria Brevium` as their running head.

- In the **summa**, `EX SECRETARIA BREVIUM` still pauses the papal part, and
  `parseSummaPapalPart`'s pause logic is unchanged. A separate parser, `parseSummaBriefRows`,
  reads the brief rows (`Breve`, `Litterae in forma brevis`, `Litterae decretales`) under any
  heading outside the papal part, and the summa check (`summa.briefs`) reports each as claimed
  or not by the briefs the body scan finds.
- In the **body**, the scanner already anchors on the pope's datelines (`DATUM_RE` +
  `PONTIFICATUS_RE`). The change is to make sure an act under that running head is not
  dropped on the header check (`header-mismatch`). The builder measures which of today's
  defect rows are such briefs. *As built:* none is. No ring dateline the scan misses has a
  `header-mismatch` defect (briefs report, section 1), so the header check is unchanged, and
  the summa's unclaimed brief rows are answered by curated readings.

### 5.2 Datelines outside Rome, and the subscription

- `DATUM_RE` matches only a dateline given at Rome (or the Vatican), and **stays so**. The
  plan to widen it to any `Datum <place>` followed by `PONTIFICATUS_RE` was measured over the
  41 volumes (2026-12-23), searching the store for non-Rome `Datum`/`Dat.` lines followed by
  the pontifical year: the widening added 0 acts and 1 false anchor, ASS 5 (1869) p. 42, an
  Avignon dateline (`Datum Avenione … Pontificatus nostri anno II`) quoted in a votum. The one
  non-Rome papal act in the store, ASS 8 (1874) pp. 445-448 (`Datum Bononiae`, `pon- /
  tificatus nostri`), is already a curated reading (`ASS_READINGS`, `ASS:8:445`). The rule is
  not adopted on that measurement.
  The measurement covered only ring datelines (`sub annulo Piscatoris`) and `Datum …
  Pontificatus` lines. The final review of PR 1 then found a motu proprio, which carries no
  ring, dated `Datum e Nostro Palatio Apostolico Vaticano die 25 Maii 1882` (ASS 15 (1882)
  p. 194, *In perdifficili*). `DATUM_RE` does not read this form, and the scan had given the
  act the dateline of the encyclical *Cum multa* (p. 246). The form occurs nowhere else in
  the store, so the date is curated (`ASS:15:193`, with `ASS:15:241` for *Cum multa*), not a
  rule.
- The scanner records a sixth evidence line: the **subscription**, the first line after
  the dateline that names an office or a cardinal (`F. CARD. ASQUINIUS`, `FRANCISCUS
  MERCURIALI SS. D. N. a Brev. ad Pr.`, `R. Card. MERRY DEL VAL`), or `null`. It is
  recorded, not interpreted. Ruling 1 reads it in PR 2. *As built* (`subscriptionAfter`,
  `datelineEnd`): the search covers the four lines after the dateline's end, which is the
  line completing `Pontificatus Nostri`, or the line after it when the year runs on
  (`… Pontificatus Nostri` / `anno vicesimo tertio.`). It stops at the next act's heading.
  A curated reading takes the subscription from the countersignature its evidence quotes.

### 5.3 What PR 1 writes

- Regenerated `ass-{vol}-{year}.entries.json` fixtures, and the era reports (`npm run
  reports`, including the store-reading ASS survey).
- A **recovery report** (`docs/superpowers/reports/`): per volume, the entries the extended
  scan adds, by class and by reason (briefs part, non-Rome dateline), with the quoted
  lines. It also lists summa rows still unclaimed. *As built:* this is the briefs-gap report,
  `2026-12-23-ass-briefs.md`. It covers ring datelines, summa brief rows (with page-unresolved
  rows) and saints' acts, and gives each unclaimed row's curated reading or reason. There is
  no non-Rome reason, since §5.2's widening was not adopted.
- No document is created. The join may attach new references to existing shelf records,
  which is the existing behaviour.

### 5.4 Cross-check

Each summa row naming a `Breve … beatificationis` or `Litterae decretales …
canonizationis` (and ASS 38–39's BEATIFICATIONES / CANONIZATIONES entries) is checked
against the scan, and the report lists the ones still missed with their page. This is a
finding, not a gate. Coverage of the saints' acts is the consumer's question, so the
report answers it directly.

## 6. PR 2: creation

### 6.1 The creator

In `create.ts`, the ASS branch of the unmatched loop stops holding every entry. An ASS
papal entry then passes through the same gates as an AAS entry (header of `create.ts`,
§2 there):

1. its category is in `CREATED_CATEGORIES`;
2. **no shelf gate** (§6.1.1);
3. the join found no match, and the entry is neither ambiguous nor one of two entries
   claiming a document;
4. the duplicate guard finds nothing;
5. the date resolves.

The `Brevia` row of `NOT_CREATED` becomes a `CREATED_CATEGORIES` row. Its note records
this phase's measurement. `Constitutiones dogmaticae` stays not-created.

#### 6.1.1 The shelf gate is dropped for ASS entries

Phase 2a creates only for a pope whose vatican.va shelf for the class is harvested. That
gate mixed two questions together:

- **where an act fits in the taxonomy**, which the genre registry answers from the class
  heading and the evidence, with no shelf involved (README, *On sources: chancery shelves
  are not a magisterial taxonomy*);
- **whether the act is already registered.** If a pope's shelf for a class wasn't
  harvested, the registry could not tell whether vatican.va already held the act.

Only the second is a real question, and it is about what has been harvested so far, not
about taxonomy (owner, 2026-12-23). A shelf is accessory data on a document (`source.shelf`,
`alsoShelvedAs`), and one act is registered once however many shelves file it. So, for
ASS entries:

- **The gate is dropped.** Pius IX's acts (his page is flat, `shelves: []`) and Pius X's
  briefs (he has no briefs shelf) are created like any other.
- **The duplicate guard is widened** to every record of the pope, of any genre and on any
  shelf. "Possible identity" means any same-date record without an incipit. "Same incipit"
  means any record of the pontificate whose incipit slug is a word-boundary prefix of the
  entry's `opening` slug, the rule the ASS join already uses. It does not compare the
  two-word cut, so a shelf record with a three-word incipit is still found. This is wider
  than the AAS guard's same-genre or same-year reach, deliberately: identity belongs to the
  act, not to its filing.
- **Future harvests join, never mint** (a requirement on the harvester, and a follow-up
  issue). When a vatican.va shelf not harvested today is added, an act it shares with an
  ASS-born (or AAS-born) document must join that document, which gains the shelf as
  accessory data (`source.url`, `alsoShelvedAs`). It must not become a second record. Until
  that join exists, adding a shelf to `pontiffs.ts` for Pius IX, Leo XIII or Pius X is
  blocked by a test that fails if any harvested record's id or incipit collides with an
  ASS-born document of the same date.
- **The AAS creator keeps its gate in this phase.** The same reasoning applies to it, but
  changing it would alter documents already in the registry. A follow-up issue records
  that.

### 6.2 Reports

The ASS era reports gain a *Created* section beside *Matches* and *Held*, with the minted
id, the incipit (marking a curated one), the reference and the quoted opening. Every hold
lists its reason, as today. Of the four ASS era reports, the sample and the three per-pope
reports, each gains the section.

### 6.3 #66's rulings and #53

- Both rulings apply to created and matched records alike (§4.4). A matched record that the
  evidence shows to be a brief becomes `apostolic-letter` + `in-forma-brevis`, and the
  report lists each one with its previous genre.
- The two acts of ASS 8 that prompted the rulings (`ASS:8:622`, `ASS:8:623`) are created
  under them. Their curated `ASS_READINGS` rows come with #65 (ASS 8's transposed leaves),
  which PR 2 therefore requires; they are not on `main` before it merges.
- #53 (three shelf acts filed as both apostolic letters and briefs) is the shelf-side
  parallel. It is closed here only if ruling 2's evidence reaches those three. Otherwise it
  is left open.

### 6.4 Validation

No new invariant. Invariants 8–12 and 19–20 already constrain the ids, and 25 constrains
the pages. A test asserts that every created ASS document's slug is `slugify` of the first
two words of its `opening`, unless a curated row names it. This is the check that keeps
§4.1 re-derivable.

## 7. Left to the builder

- Where the curated incipit override lives (§4.1).
- How the summa sub-part for the briefs is represented (§5.1).
- The exact subscription extraction bound and patterns (§5.2), learnt on the sample volumes
  and measured on the rest, under the ASS spec's discipline that a rule firing once
  becomes a curated row, not a branch.
- Test layout, following `tools/test/acta-*.test.ts`.

## 8. Calls made in writing this up (the owner may overturn them)

- Curated longer incipits ship only where a printed source already cites them, and with
  PR 2 at the latest, since ids are permanent.
- The collision test that guards future shelf additions (§6.1.1) stands in for the
  harvester's join until that join is built.
- The figures quoted from the fixtures (500 entries on `main`, against #66's 548) will move
  with PR 1's rescan. PR 1's report gives the new counts.
