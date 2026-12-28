/**
 * Hand-curated readings of the AAS chronological index (AAS-only documents spec §5), in
 * the style of series-curation.ts: nothing here is inferred, every row quotes the index
 * line it applies to and the evidence for the reading, and a row that matches no parsed
 * entry fails the data tests rather than sitting unnoticed.
 *
 * The corrections and holds are keyed `${volume year}:${page}`, the overrides
 * `AAS:${volume}:${page}` -- both the reference the index itself gives an act, unique by
 * invariant 25 (one page opens one act). The matcher (match.ts) reads the corrections and
 * the overrides, the creator (create.ts) the corrections and the holds: a corrected entry
 * matches its shelf record by the corrected date instead of being held or created under
 * the printed one, an overridden entry is the citation of the document the row names, and
 * a held entry is never created whatever the rules would otherwise do.
 */

export interface IndexCorrection {
  /** The date the index prints, ISO, after ditto resolution -- what the parser reads. */
  printed: string;
  /** The act's date, ISO, as its own dating formula gives it. */
  date: string;
  /** The index line, quoted as extracted. */
  indexLine: string;
  /** The act's own dating evidence, quoted, and where it was read. */
  evidence: string;
  /**
   * The row confirms its entry's ditto chain (the deferred addresses, ruling 3): the entry is
   * dated `????` (a year the index does not print), and the row's year is then the year of every
   * entry of the same chain (index.ts `dateNoteRef`) that no row of its own re-dates, the entries
   * before the row's as well as after it, and of no entry outside it (match.ts correctedEntries).
   * Written only where the evidence shows the chain's acts to be of that year.
   */
  chain?: true;
}

/**
 * Index misprints: an entry whose printed date the act itself contradicts. Phase 1 (PR #29)
 * read three; two are corrections, and the third -- *Episcopalis communio*, 2018 -- was a
 * parser defect, not a misprint: the index prints `  Sept. » Chengden.:` with no day two
 * entries before it, the parser skipped that line, and the two `» »` months that followed
 * inherited May from the entry before it instead of September. The parser now advances
 * the ditto month on a day-less line (index.ts), so *Episcopalis communio* reads 15
 * September 2018 and *Prisrensis-Priscensis* 5 September 2018 from the fixture as printed,
 * and neither needs a row here.
 */
export const ACTA_INDEX_CORRECTIONS: Readonly<Record<string, IndexCorrection>> = {
  // The synod's final document of 2018 (the owner's ruling of 2026-12-28 on synod issuers; docs/superpowers/specs/2026-12-28-acta-index-lost-sections-design.md):
  // the index prints ` 7 Oct.`, the day's first digit lost.
  '2018:1583': {
    printed: '2018-10-07',
    date: '2018-10-27',
    indexLine: ' 7 Oct. 2018 Documentum Finale .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  . 1583',
    evidence: "aas-indice-2018.txt l. 742, under l. 740 'II. – ACTA SYNODI EPISCOPORUM' / l. 741 'COETUS GENERALIS XV'. The act (acta-novembre2018.pdf, p. 1583, read 2026-12-28) "
      + "prints no dating formula on its first page ('SYNODUS EPISCOPORUM / COETUS GENERALIS XV / DOCUMENTUM FINALE * / INTRODUZIONE'); the assembly sat 3-28 October 2018, so 7 October "
      + "falls three weeks before its last vote, and vatican.va dates the document 'Documento final - XV Asamblea General Ordinaria del Sínodo de los obispos ... (27 de octubre de 2018)' "
      + "(https://www.vatican.va/roman_curia/synod/documents/rc_synod_doc_20181027_doc-final-instrumentum-xvassemblea-giovani_it.html, read 2026-12-28): 27 October 2018.",
  },
  '2016:602': {
    printed: '2016-03-31',
    date: '2016-05-31',
    indexLine: '2016 Mart. 31 « De Concordia inter Codices  ». Quibus nonnullae normae / '
      + 'Codicis Iuris Canonici immutantur  .  .  .  .  .  .  .  .  .  602',
    evidence: "The act's own dating formula reads 'Datum Romae, apud Sanctum Petrum, die XXXI "
      + "mensis Maii anno MMXVI, Pontificatus Nostri quarto' (vatican.va, "
      + '…/motu_proprio/documents/papa-francesco-motu-proprio_20160531_de-concordia-inter-codices.html, '
      + 'read 2026-09-12) -- 31 May 2016, the fourth year of a pontificate begun 13 March 2013. '
      + 'The index prints `Mart.` for `Maii`; the shelf record is '
      + '`mag:franciscus-i/de-concordia-inter-codices-2016`, dated 2016-05-31.',
  },
  '2016:835': {
    printed: '2016-07-29',
    date: '2016-06-29',
    indexLine: ' »  » 29 « Vultum Dei quaerere ». De vita contemplativa mulierum   .  .  835',
    evidence: "The act's own dating formula reads 'Datum Romae apud S. Petrum die XXIX mensis "
      + 'Iunii, in Sollemnitate SS. Petri et Pauli Apostolorum, anno MMXVI, Iubilaeo '
      + "Misericordiae, Pontificatus Nostri quarto' (vatican.va, "
      + '…/apost_constitutions/documents/papa-francesco_costituzione-ap_20160629_vultum-dei-quaerere.html, '
      + 'read 2026-09-12) -- 29 June 2016. The index enters it after the constitution of 20 '
      + 'July 2016 (*Brasiliensium fidelium*) with a ditto month, so it reads 29 July; the '
      + 'shelf record is `mag:franciscus-i/vultum-dei-quaerere-2016`, dated 2016-06-29.',
  },
  // Phase 2b-ii-a (AAS 24-49): dates the OCR of the volumes' text layer misread inside
  // the century, which the parser never repairs (index.ts: AAS 41 prints `1919` for 1948
  // and for 1949 alike), each against the act's own dating formula in the same volume,
  // read in the volume PDF on 2026-09-13. A row whose `date` equals a reading the parser
  // noted (a year no volume can print, `3939` or `1963`, read as the one year of the
  // volume's span a digit off) *confirms* the reading and lets the creator create the
  // entry -- and, through the dittos that inherit the reading, the entries after it.
  '1936:249': {
    printed: '1930-06',
    date: '1936-06-29',
    indexLine: '.1930 Iunii 2$> Vigilanti cura. - Venerabilibus Fratribus Foederatarum / '
      + 'Americae Civitatum Archiepiscopis, Episcopis aliis- / que locorum Ordinariis pacem et communionem cum / '
      + 'Apostolica Sede habentibus: De cinematographicis / spectaculis 249',
    evidence: "The encyclical's own dating formula reads 'Datum Romae, apud Sanctum Petrum, die xxix mensis "
      + "Iunii, in festo Ss. Apostolorum Petri et Pauli, anno MDCCCCXXXVI, Pontificatus Nostri quinto decimo' "
      + '(AAS 28 (1936) 263, PDF page 263 of AAS-28-1936-ocr.pdf, read 2026-09-13) -- 29 June 1936, the '
      + "fifteenth year of a pontificate begun 6 February 1922. The OCR reads the year as `1930` and the day "
      + 'as `2$>`, so the parser dates the entry to the month only, and to the wrong year; the shelf record '
      + 'is `mag:pius-xi/vigilanti-cura-1936`, dated 1936-06-29.',
  },
  '1936:5': {
    printed: '1935-12-26',
    date: '1935-12-20',
    indexLine: '1935 Doc. 26 Ad catholici sacerdotii. - Venerabilibus fratribus Patriar- / chis, Primatibus, Archiepiscopis, Episcopis aliisque / '
      + 'locorum Ordinariis pacem et communionem cum Apo- / stolica Sede habentibus: « De Sacerdotio Catholico ». 5',
    evidence: "The encyclical's own dating formula reads 'Datum Romae apud Sanctum Petrum, die xx mensis Decembris, anno MDCCCCXXXV, "
      + "ab inito a Nobis sacerdotio exeunte LVI, Pontificatus Nostri decimo quarto' (AAS 28 (1936) 53, PDF page 53 of "
      + 'AAS-28-1936-ocr.pdf, read 2026-09-13) -- 20 December 1935; the volume opens it at p. 5, the first page of the fascicle of '
      + "2 January 1936, under 'LITTERAE ENCYCLICAE'. The OCR reads the month as `Doc.` (read as December, index.ts) and the day as "
      + '`26`; the shelf record is `mag:pius-xi/ad-catholici-sacerdotii-1935`, dated 1935-12-20.',
  },
  '1939:413': {
    printed: '1930-10-20',
    date: '1939-10-20',
    indexLine: '1930 Oct. 20 Summi Pontificatus. - Venerabilibus fratribus Patriar- / chis, Primatibus, Archiepiscopis, Episcopis, aliisque / '
      + 'locorum Ordinariis pacem et communionem cum Apo- / stolica Sede habentibus 413',
    evidence: "The encyclical's own dating formula reads 'Datum ex Arce Gandulphi, prope Romam, die xx mensis Octobris, anno "
      + "MDCCCCXXXIX, Pontificatus Nostri primo' (AAS 31 (1939) 453, PDF page 453 of AAS-31-1939-ocr.pdf, read 2026-09-13) -- 20 "
      + "October 1939, the first year of a pontificate begun 2 March 1939; the volume opens it at p. 413, the first page of the "
      + "fascicle of 28 October 1939, under 'LITTERAE ENCYCLICAE'. The OCR reads the year column as `1930`; the shelf record is "
      + '`mag:pius-xii/summi-pontificatus-1939`, dated 1939-10-20.',
  },
  '1949:58': {
    printed: '1919-02-11',
    date: '1949-02-11',
    indexLine: '1919 Febr. 11 Ad universos Archiepiscopos, Episcopos aliosque locorum Ordinarios, / '
      + 'pacem et communionem cum Apostolica Sede habentes : de Missa / votiva celebranda in osorum Dei criminis expiattonem .... 58',
    evidence: "The exhortation's own dating formula reads 'Datum Romae apud Sanctum Petrum die xi Februarii anno "
      + "MCMXLIX, Pontificatus Nostri decimo' (AAS 41 (1949) 61, PDF page 61 of AAS-41-1949-ocr.pdf, read "
      + '2026-09-13) -- 11 February 1949, the tenth year of a pontificate begun 2 March 1939; its incipit, '
      + "which the index does not print, is *Conflictatio bonorum* (p. 58: 'Conflictatio bonorum et maiorum, "
      + "quorum semper commixtis moribus …'). The OCR reads the year as `1919`, before the pontificate; the "
      + 'shelf record is `mag:pius-xii/conflictatio-bonorum-1949`, dated 1949-02-11.',
  },
  // The constitutions of 1948 that AAS 41 (1949) prints under the line `19 IS Ian. 10
  // ICENSIS`, whose year the OCR has broken (index.ts: the year is left unprinted, `????`,
  // and the dittos after it inherit the blank), each against its dating formula.
  '1949:16': {
    printed: '????-07-15',
    date: '1948-07-15',
    indexLine: '  » » 15 GUAYAQUILENSIS (Fluminensis). - Christianae plebis. - A Dioecesi / Guayaquilensi Provincia civilis « Los Rios » '
      + 'dismembratur et / exinde novus erigitur Vicariatus Apostolicus Fluminensis ... 16',
    evidence: "The constitution's own dating formula reads 'Datum Romae apud S. Petrum, anno Domini millesimo nongentesimo "
      + "quadragesimo octavo, die quinta decima Iulii mensis, Pontificatus Nostri anno decimo' (AAS 41 (1949) 17, PDF page 17 of "
      + 'AAS-41-1949-ocr.pdf, read 2026-09-13) -- 15 July 1948, the tenth year of a pontificate begun 2 March 1939; the volume '
      + "opens the act at p. 16 under 'CONSTITUTIONES APOSTOLICAE / I / GUAYAQUILENSIS (FLUMINENSIS)'. The OCR reads the year "
      + 'column as `1919`. No shelf record carries the act.',
  },
  '1949:18': {
    printed: '????-07-17',
    date: '1948-07-17',
    indexLine: '  » » 17 EDMONTONENSIS {S. Pauli in Alberta). - Quo satis. - Ab archidioecesis / Edmontonensis territorio pars distrahitur '
      + 'quae in novam dioece- / sim S. Pauli in Alberta nomine erigitur . . 18',
    evidence: "The constitution's own dating formula reads 'Datum Romae apud S. Petrum, anno Domini millesimo nongentesimo "
      + "quadragesimo octavo, die decima septima Iulii mensis, Pontificatus Nostri anno decimo' (AAS 41 (1949) 20, PDF page 20 of "
      + "AAS-41-1949-ocr.pdf, read 2026-09-13) -- 17 July 1948; the volume opens the act at p. 18 under 'II / EDMONTONENSIS (S. "
      + "PAULI IN ALBERTA)'. The OCR reads the year column as `1919` and the toponym's parenthesis as `{`, so the entry is also "
      + 'held as OCR-damaged until its toponym is curated.',
  },
  '1949:62': {
    printed: '????-05-20',
    date: '1948-05-20',
    indexLine: '  » Maii 20 BOMBAYENSIS (Karachiensis). - Opportunis providentiae studiis. - Ab / Archidioecesi Bombayensi territorii pars '
      + 'seiungitur et nova / exinde erigitur Dioecesis, nomine « Karachiensis ...... 62',
    evidence: "The constitution's own dating formula reads 'Datum Romae apud S. Petrum, anno Domini millesimo nongentesimo "
      + "quadragesimo octavo, die vigesima Maii mensis, Pontificatus Nostri anno decimo' (AAS 41 (1949) 64, PDF page 64 of "
      + "AAS-41-1949-ocr.pdf, read 2026-09-13) -- 20 May 1948; the volume opens the act at p. 62 under 'CONSTITUTIO APOSTOLICA / "
      + "BOMBAYENSIS (KARACHIENSIS)'. The OCR reads the year column as `1919`. No shelf record carries the act.",
  },
  '1949:140': {
    printed: '????-07-08',
    date: '1948-07-08',
    indexLine: '  » Iulii 8 DE LULUA ET KATANGA (Lacus Moëri). - In Congo Belgico. - E Vica- / riatu Apostolico de Lulua et Katanga '
      + 'territorii pars distrahitur / et nova exinde Praefectura Apostolica erigitur, «Lacus Moëri» / nomine 140-',
    evidence: "The constitution's own dating formula reads 'Datum Romae apud S. Petrum, anno Domini millesimo nongentesimo "
      + "quadragesimo octavo, die octava mensis Iulii, Pontificatus Nostri anno decimo' (AAS 41 (1949) 142, PDF page 142 of "
      + 'AAS-41-1949-ocr.pdf, read 2026-09-13) -- 8 July 1948. The OCR reads the year column as `1919`. No shelf record carries the act.',
  },
  '1949:311': {
    printed: '????-08-07',
    date: '1948-08-07',
    indexLine: '  » Aug. 7 " OLIDENSIS ET RECIFENSIS (Caruaruensis). - Quo maiori. - Ab archidioe- / cesi Olidensi et Recifensi et a '
      + 'Dioecesibus Nazarensi et Pesquei- / rensi territoria distrahuntur, ex quibus nova Dioecesis Carua- / ruensis constituitur • 311',
    evidence: "The constitution's own dating formula reads 'Datum ex Arce Gandulphi, anno Domini millesimo nongentesimo "
      + "quadragesimo octavo, die septima Augusti mensis, Pontificatus Nostri anno decimo' (AAS 41 (1949) 313, PDF page 313 of "
      + "AAS-41-1949-ocr.pdf, read 2026-09-13) -- 7 August 1948; the volume opens the act at p. 311 under 'II / OLINDENSIS ET "
      + "RECIFENSIS (CARUARUENSIS)'. The OCR reads the year column as `1919`. No shelf record carries the act.",
  },
  '1949:161': {
    printed: '1919-04-15',
    date: '1949-04-15',
    indexLine: '1919 Aprilis 15 Redemptoris nostri cruciatus. - Ad Venerabiles Fratres Patriarchas, / Primates, Archiepiscopos, Episcopos '
      + 'aliosque locorum Ordinarios, / pacem et communionem cum Apostolica Sede habentes : de Sa- / cris Palaestinae Locis 161',
    evidence: "The encyclical's own dating formula reads 'Datum Romae, apud S. Petrum, die xv mensis Aprilis, feria sexta in "
      + "Parasceve, anno MCMXXXXIX, Pontificatus Nostri undecimo' (AAS 41 (1949) 164, PDF page 164 of AAS-41-1949-ocr.pdf, read "
      + "2026-09-13) -- 15 April 1949, Good Friday; the volume opens it at p. 161, the first page of the fascicle of 25 April 1949, "
      + "under 'EPISTULA ENCYCLICA' (the index's heading, `II - EPISTULA ENCÌCLICA` in the fixture's OCR). The OCR reads the year "
      + 'column as `1919`; the shelf record is `mag:pius-xii/redemptoris-nostri-cruciatus-1949`, dated 1949-04-15.',
  },
  '1940:42': {
    printed: '1939-11-20',
    date: '1939-11-20',
    indexLine: '3939 Nov. 20 Singulari animi. - Ad Exciimm P. D. Ioannem Panico, / Archiepiscopum tit. lustinianensem, eundemque De- / '
      + 'legatum Apostolicum in Australasia, quem Lega- / tum mittit ad Congressum Eucharisticum christifide- / lium Novae Zelandiae, '
      + 'in urbe Wellingtonensi cele- / brandum 42',
    evidence: "A confirmation: the OCR reads the year as `3939`, which no volume prints, and the parser reads 1939 and notes it. The "
      + "letter's own dating formula reads 'Datum Romae apud Sanctum Petrum, die xx mensis Novembris, anno MDCCCCXXXIX, Pontificatus "
      + "Nostri primo' (AAS 32 (1940) 43, PDF page 43 of AAS-32-1940-ocr.pdf, read 2026-09-13) -- 20 November 1939, the first year of "
      + "the pontificate; the volume opens it at p. 42 under 'EPISTULAE / I / AD EXCMUM P. D. IOANNEM PANICO, ARCHIEPISCOPUM TIT. "
      + "IUSTINIANENSEM …'. No shelf record carries the act.",
  },
  // Entries whose year the index does not print: a `»` in the year column with nothing
  // above it (the head of AAS 42's index), a year token the OCR has broken (`19 IS`,
  // `19Ö4`, `3918`) or misread beyond the parser's one-digit repair (`1961`), and the
  // dittos that inherit the blank. The parser dates each `????-MM-DD` (index.ts); these
  // rows supply the year from the act's own dating formula, read in the volume PDF, and
  // every row's month and day agree with the index's print. Where the act's page could
  // not be found under the index's page (AAS 41 (1949) 21, 27, 67, 69; AAS 45 (1953) 176,
  // 177, 266), or the OCR has damaged the incipit a row would mint (AAS 45 (1953) 173
  // `Qementium Solatrix`, 223 `Quanto praeseniius`, 267 `Quemadmodum piantana`, 489 `Qusi
  // praesidium`), no row is written and the entry stays held.
  "1950:753": {
    printed: "????-11-01",
    date: "1950-11-01",
    indexLine: " » Nov,. 1 Munificentissimus Deus. - Fidei Dogma definitur Deiparam Virgi- / nem Mariam corpore et anima fuisse ad caelestem gloriam as- / sumptam ................. 753",
    evidence: "The act's own dating formula reads 'Datum Romae, apud S. Petrum anno Iubilaei Maximi mil lesimo nongentesimo quinquagesimo, die prima mensis Novem bris, in festo omnium Sanctorum, Pontificatus Nostri anno duodecimo' (AAS 42 (1950) 771, PDF page 771 of AAS-42-1950-ocr.pdf, read 2026-09-13) -- 1950-11-01; the volume opens it at p. 753 under 'CONSTITUTIO APOSTOLICA / FIDEI DOGMA DEFINITUR DEIPARAM VIRGINEM MARIAM CORPORE ET ANIMA FUISSE AD CAELESTEM GLORIAM ASSUMPTAM / PIUS EPISCOPUS … Munificentissimus Deus, qui omnia potest', the first page of the fascicle of 4 November 1950. AAS 42's chronological index opens with this entry, whose year column prints `»` with nothing above it to inherit: the OCR lost the printed `1950`. The shelf record is `mag:pius-xii/munificentissimus-deus-1950`, dated 1950-11-01, the registry's dogmatic-definition bull.",
  },
  "1950:561": {
    printed: "????-08-12",
    date: "1950-08-12",
    indexLine: " » Aug. 12 Humani generis. - Ad Venerabiles Fratres Patriarchas, Primates, / Archiepiscopos, Episcopos aliosque Locorum Ordinarios, pacem et / communionem cum Apostolica Sede habentes : de nonnullis falsis / opinionibus, quae catholicae doctrinae fundamenta subruere mi- / minantur 561",
    evidence: "The act's own dating formula reads 'Datum Romae, apud S. Petrum, die xii mensis Augusti, anno MDCCCL, Pontificatus Nostri duodecimo. PIUS PP. XII' (the OCR's `MDCCCL` for MCML; AAS 42 (1950) 578, PDF page 578 of AAS-42-1950-ocr.pdf, read 2026-09-13) -- 1950-08-12, the twelfth year of a pontificate begun 2 March 1939; the volume opens it at p. 561 under 'LITTERAE ENCYCLICAE / AD VENERABILES FRATRES … DE NONNULLIS FALSIS OPINIONIBUS, QUAE CATHOLICAE DOCTRINAE FUNDAMENTA SUBRUERE MINANTUR', the first page of the fascicle of 2 September 1950. The second entry of AAS 42's index, inheriting by ditto the year the OCR lost on the first (`» Nov,. 1 Munificentissimus Deus`). The shelf record is `mag:pius-xii/humani-generis-1950`, dated 1950-08-12.",
  },
  "1955:5": {
    printed: "????-10-07",
    date: "1954-10-07",
    indexLine: "PAG. 19Ö4 Oet. 7 Ad Sinarum gentem. - Ad Venerabiles Fratres ac dilectos Mos / Archiepiscopos aliosque locorum Ordinarios ceterumque cle- / rum ac populum Sinarum, pacem et communionem cum / Apostolica Sede habentes: paterna impertiuntur hortamenta / in praesentibus rerum augustus 5",
    evidence: "The act's own dating formula reads 'Datum Romae, apud S. Petrum, die vii mensis Octobris, in festo Sacratissimi Rosarii Beatae Mariae Virginis, an. MDCCCCLIV, Pontificatus Nostri sexto decimo.' (AAS 47 (1955) 14, PDF page 14 of AAS-47-1955-ocr.pdf, read 2026-09-13) -- 1954-10-07; the volume opens it at p. 5 under 'EPISTULA ENCYCLICA / AD VENERABILES FRATRES AC DILECTOS FILIOS ARCHIEPISCOPOS … CLERUM AC POPULUM SINARUM … Ad Sinarum gentem', the first page of the fascicle of 28 January 1955. AAS 47's index opens with this entry, whose year the OCR reads `19Ö4` beside the column header (`PAG. 19Ö4 Oet. 7`, the page extracted in the default mode); the parser reads the month and day and leaves the year unprinted. The shelf record is `mag:pius-xii/ad-sinarum-gentem-1954`, dated 1954-10-07.",
  },
  "1955:664": {
    printed: "????-04-27",
    date: "1951-04-27",
    indexLine: "1961 Apr. 27 Haud parvae. - Beata Maria V. a Purissimo et Immaculato Corde / pro universa Huancavelicensi dioecesi, in Peruviana dicione, / praecipua Caelestis Patrona declaratur. 664",
    evidence: "The act's own dating formula reads 'Datum Romae, apud Sanctum Petrum, sub anulo Piscatoris, die XXVII mensis Aprilis, anno mcmli, Pontificatus Nostri tertio decimo. De speciali mandato Sanctissimi' (AAS 47 (1955) 665, PDF page 665 of AAS-47-1955-ocr.pdf, read 2026-09-13) -- 1951-04-27; The OCR reads the year as `1961` (`1961 Apr. 27 Haud parvae`), four years after the volume and beyond the parser's one-digit repair, so the year is left unprinted; the volume prints the act at p. 664. No shelf record carries the act.",
  },
  "1949:308": {
    printed: "????-01-10",
    date: "1948-01-10",
    indexLine: "19 IS Ian. 10 ICENSIS. - Cathedralia Capitula. - Canonicorum Capitulum in Cathe- / drali Ecclesia Icensi erigitur 308",
    evidence: "The act's own dating formula reads 'Datum Romae apud S. Petrum, anno Domini millesimo nongentesimo quadragesimo octavo, die decima Ianuarii mensis, Pontificatus Nostri anno nono.' (AAS 41 (1949) 310, PDF page 310 of AAS-41-1949-ocr.pdf, read 2026-09-13) -- 1948-01-10; The entry's year the OCR reads `19 IS` (`19 IS Ian. 10 ICENSIS. - Cathedralia Capitula`); the volume prints the act at p. 308. No shelf record carries the act.",
  },
  "1949:26": {
    printed: "????-08-06",
    date: "1948-08-06",
    indexLine: " » Aug. 6 Quintum ac vicesimum. - Ad Moderatores, Doctores et Alumnos Ca- / tholicae Studiorum Universitatis Noviomagensis, quinto ac vice- / simo anno ab eiusdem universitatis exordio 26",
    evidence: "The act's own dating formula reads 'Datum ex Arce Gandulphi, prope Romam, die Vi mensis Augusti, anno MDCCCCXXXXVIH, Pontificatus Nostri decimo. PIUS PP. XII ,' (AAS 41 (1949) 27, PDF page 27 of AAS-41-1949-ocr.pdf, read 2026-09-13) -- 1948-08-06; Inherits by ditto the year of AAS 41's line `3918 Iulii 11 Quinquagesimo`, which the OCR has broken beyond repair; the volume prints the act at the page the index cites. No shelf record carries the act.",
  },
  "1949:64": {
    printed: "????-12-04",
    date: "1948-12-04",
    indexLine: " » Dec. 4 Quemadmodum. - Ad Revnium P. Clementem a Milwaukee, Ordinis / Franciscanum Capulatorum Ministrum Generalem : de apostolatu / ab eodem Ordine provehendo 64",
    evidence: "The act's own dating formula reads 'Datum Romae, apud Sanetum Petrum, die iv mensis Decembris, anno MDCCCCXXXXVIII, Pontificatus Nostri decimo. Acta Pu Pp. XU 67' (AAS 41 (1949) 66, PDF page 66 of AAS-41-1949-ocr.pdf, read 2026-09-13) -- 1948-12-04; Inherits by ditto the year of AAS 41's line `3918 Iulii 11 Quinquagesimo`, which the OCR has broken beyond repair; the volume prints the act at the page the index cites. No shelf record carries the act.",
  },
  "1949:68": {
    printed: "????-12-15",
    date: "1948-12-15",
    indexLine: " » » 15 Agnovimus perlibenter. - Ad Revmum D. Laurentium Perosi, Anti- / stitem Urbanum, quinquagesimum annum magisterii Chori Xy- / stini a Summo Pontifice Leone XIII eidem crediti expleturum . 68",
    evidence: "The act's own dating formula reads 'Datum Romae apud Sanctum Petrum, die xv mensis Decembris, anno MDCCCCXXxxvni, Pontificatus Nostri decimo. PIUS PP. XII' (AAS 41 (1949) 69, PDF page 69 of AAS-41-1949-ocr.pdf, read 2026-09-13) -- 1948-12-15; Inherits by ditto the year of AAS 41's line `3918 Iulii 11 Quinquagesimo`, which the OCR has broken beyond repair; the volume prints the act at the page the index cites. No shelf record carries the act.",
  },
  "1949:216": {
    printed: "????-12-20",
    date: "1948-12-20",
    indexLine: " » » 20 Disertae admodum litterae. - Ad Emos PP. DD- Michaelem tit. / S. Anastasiae S. R. B. Presb. Card. Faulhaber, Archiepiscopum / Monacensem et Frisingensem, Iosephum tit. S. Ioannis ante Por- / tam Latinam, S. R. E. Presb. Card. Frings, Archiepiscopum Co- / loniensem, Conradum tit. S. Agathae, S. R. E- Presb. Card. / von Preysing, Episcopum Berolinensem ceterosque Germaniae / Archiepiscopos, Episcopos locorumque Ordinarios: omciosis lit- / teris respondet ex episcopali coetu datis 216",
    evidence: "The act's own dating formula reads 'Datum Romae apud Sanctum Petrum, die xx mensis Decembris, anno MDCCCCXXXXVIII, Pontificatus Nostri decimo. PIUS PP. XII' (AAS 41 (1949) 218, PDF page 218 of AAS-41-1949-ocr.pdf, read 2026-09-13) -- 1948-12-20; Inherits by ditto the year of AAS 41's line `3918 Iulii 11 Quinquagesimo`, which the OCR has broken beyond repair; the volume prints the act at the page the index cites. No shelf record carries the act.",
  },
  "1949:175": {
    printed: "????-12-21",
    date: "1948-12-21",
    indexLine: " » » 21 Opportunum. - Ad Revmum P. Gulielmum van Hees, Ordinis San- / ctae Crucis Magistrum Generalem : septimo exeunte saeculo ab / eiusdem Ordinis Constitutionum approbatione . . . . 175",
    evidence: "The act's own dating formula reads 'Datum Romae apud Sanctum Petrum, die xxi mensis Decembris, anno MDCCCCXXXXVIII, Pontificatus Nostri decimo. PIUS PP. XII' (AAS 41 (1949) 176, PDF page 176 of AAS-41-1949-ocr.pdf, read 2026-09-13) -- 1948-12-21; Inherits by ditto the year of AAS 41's line `3918 Iulii 11 Quinquagesimo`, which the OCR has broken beyond repair; the volume prints the act at the page the index cites. No shelf record carries the act.",
  },
  "1953:221": {
    printed: "????-04-13",
    date: "1951-04-13",
    indexLine: "1961 Apr. 13 Vetus est. - Beata Maria V., vulgo « Notre-Dame du Rempart » / invocata, totius civitatis Namurcensis Patrona caelestis / aeque principalis cum Sancto Albano renuntiatur 221",
    evidence: "The act's own dating formula reads 'Datum Romae, apud Sanctum Petrum, sub anulo Piscatoris, die XIII mensis Aprilis, anno MCMLI, Pontificatus Nostri tertio decimo. De speciali mandato Sanctissimi' (AAS 45 (1953) 222, PDF page 222 of AAS-45-1953-ocr.pdf, read 2026-09-13) -- 1951-04-13; The year the OCR reads `1961` (two years before the volume, outside the parser's repair span) is left unprinted; the volume prints the act at p. 221. No shelf record carries the act.",
  },
  "1953:175": {
    printed: "????-10",
    date: "1951-10-04",
    indexLine: " » Oct. Asisinas civis. - Sanctus Franciscus Asisinas, C, paroeciae loci / « Llavallol », intra fines archidioecesis Platensis positae, / praecipuus caelestis Patronus constituitur 175",
    evidence: "The act's own dating formula reads 'Datum ex Arce Gandulphi, sub anulo Piscatoris, die iv mensis Octo bris, anno MCMLI, Pontificatus Nostri tertio decimo. De speciali mandato Sanctissimi' (AAS 45 (1953) 176, PDF page 176 of AAS-45-1953-ocr.pdf, read 2026-09-13) -- 1951-10-04; Inherits by ditto the year of AAS 45's line `1961 Apr. 13 Vetus est`, which the OCR misreads (1951, two years before the volume: outside the parser's repair span); the volume prints the act at the page the index cites. No shelf record carries the act.",
  },
  "1953:149": {
    printed: "????-05-12",
    date: "1952-05-12",
    indexLine: " Maii 12 Vitae huius. - Beatae Mariae V., vulgo « de Làttani » dicta, titulo / « Regina mundi » honestata. dioecesium Calvensis et Thea- / nensis caelestis Patrona confirmatur 149",
    evidence: "The act's own dating formula reads 'Datum Romae, apud Sanctum Petrum, sub anulo Piscatoris, die xn mensis Maii, anno MCMLTI, Pontificatus Nostri quarto decimo. De speciali mandato Sanctissimi' (AAS 45 (1953) 150, PDF page 150 of AAS-45-1953-ocr.pdf, read 2026-09-13) -- 1952-05-12; Inherits by ditto the year of AAS 45's line `1961 Apr. 13 Vetus est`, which the OCR misreads (1951, two years before the volume: outside the parser's repair span); the volume prints the act at the page the index cites. No shelf record carries the act.",
  },
  "1953:150": {
    printed: "????-06-14",
    date: "1952-06-14",
    indexLine: " Iunii 14 Consociati in honesta. - Sanctus Franciscus Xaverius sodalitatis / « Federación Española de Sindicatos de Iniciativa y Turi- / smo » nuncupatae caelestis Patronus confirmatur 150",
    evidence: "The act's own dating formula reads 'Datum Romae, apud Sanctum Petrum, sub anulo Piscatoris, die xiv mensis Iunii, anno MOMLII, Pontificatus Nostri quarto decimo. De speciali mandato Sanctissimi' (AAS 45 (1953) 151, PDF page 151 of AAS-45-1953-ocr.pdf, read 2026-09-13) -- 1952-06-14; Inherits by ditto the year of AAS 45's line `1961 Apr. 13 Vetus est`, which the OCR misreads (1951, two years before the volume: outside the parser's repair span); the volume prints the act at the page the index cites. No shelf record carries the act.",
  },
  "1953:451": {
    printed: "????-08-12",
    date: "1952-08-12",
    indexLine: " 12 Ex quo ut supremus. - Beata Maria V. in Caelum Assumpta Zi- / paquirensis Dioecesis Caelestis Patrona renuntiatur ... 451",
    evidence: "The act's own dating formula reads 'Datum ex Arce Gandulphi, sub anulo Piscatoris, die xn mensis Au gusti, anno MCMLii, Pontificatus Nostri quarto decimo. De speciali mandato Sanctissimi' (AAS 45 (1953) 452, PDF page 452 of AAS-45-1953-ocr.pdf, read 2026-09-13) -- 1952-08-12; Inherits by ditto the year of AAS 45's line `1961 Apr. 13 Vetus est`, which the OCR misreads (1951, two years before the volume: outside the parser's repair span); the volume prints the act at the page the index cites. No shelf record carries the act.",
  },
  "1953:269": {
    printed: "????-10-16",
    date: "1952-10-16",
    indexLine: " Oct. 16 Solent Maximi. - Paroecialis ecclesia Sacratissimo Cordi Iesu / in urbe ac dioecesi Luganensi dicata Basilicis Minoribus / accensetur 269",
    evidence: "The act's own dating formula reads 'Datum ex Arce Gandulphi, sub anulo Piscatoris, die xvi mensis Octobris, anno MCMLII, Pontificatus Nostri quarto decimo. De speciali mandato Sanctissimi' (AAS 45 (1953) 270, PDF page 270 of AAS-45-1953-ocr.pdf, read 2026-09-13) -- 1952-10-16; Inherits by ditto the year of AAS 45's line `1961 Apr. 13 Vetus est`, which the OCR misreads (1951, two years before the volume: outside the parser's repair span); the volume prints the act at the page the index cites. No shelf record carries the act.",
  },
  "1953:452": {
    printed: "????-11",
    date: "1952-11-03",
    indexLine: " » Nov. Praeclaro Templo. - Templum Sancti Antonii, « do Embarè » / nuncupatum, in urbe ac Dioecesi « De Santos » positum, / titulo Basilicae Minoris ornatur 452",
    evidence: "The act's own dating formula reads 'Datum ex Arce Gandulphi, sub anulo Piscatoris, die III mensis Novembris, anno MDCCCCLII, Pontificatus Nostri quarto decimo. De speciali mandato Sanctissimi' (AAS 45 (1953) 453, PDF page 453 of AAS-45-1953-ocr.pdf, read 2026-09-13) -- 1952-11-03; Inherits by ditto the year of AAS 45's line `1961 Apr. 13 Vetus est`, which the OCR misreads (1951, two years before the volume: outside the parser's repair span); the volume prints the act at the page the index cites. No shelf record carries the act.",
  },
  "1953:453": {
    printed: "????-12",
    date: "1952-12-03",
    indexLine: " Dec. Augusta Dei Genetrix. -~ Beata Maria V., «a Septem Dolori- / bus » appellata, Dioecesis Pinnensis-Piscariensis Caelestis / Patrona aeque principalis cum Sancto Cetaeo et Sancto / Maximo declaratur 453",
    evidence: "The act's own dating formula reads 'Datum Romae, apud Sanctum Petrum, sub anulo Piscatoris, die III mensis Decembris, anno MCMLII, Pontificatus Nostri quarto decimo. De speciali mandato Sanctissimi' (AAS 45 (1953) 454, PDF page 454 of AAS-45-1953-ocr.pdf, read 2026-09-13) -- 1952-12-03; Inherits by ditto the year of AAS 45's line `1961 Apr. 13 Vetus est`, which the OCR misreads (1951, two years before the volume: outside the parser's repair span); the volume prints the act at the page the index cites. No shelf record carries the act.",
  },
  '1949:529': {
    printed: '1919-11-08',
    date: '1949-11-08',
    indexLine: '   » Nov. 8 Sollemnibus documentis. - Ad Venerabiles Fratres Patriarchas, Pri- / '
      + 'mates, Archiepiscopos, Episcopos, aliosque locorum Ordinarios / pacem et communionem eum Apostolica Sede habentes: iterum / '
      + 'indicuntur supplicationes pro Sacris Palaestinae Locis . . . 529',
    evidence: "The exhortation's own dating formula reads 'Datum ex Arce Gandulphi, prope Romam, die VIII mensis "
      + "Novembris, anno MDCCCCXXXXIX, Pontificatus Nostri undecimo' (AAS 41 (1949) 530, PDF page 530 of "
      + 'AAS-41-1949-ocr.pdf, read 2026-09-13) -- 8 November 1949, the eleventh year of the pontificate. The '
      + 'entry inherits the year of the line before it (`1919 Febr. 11`, corrected above) by a ditto mark; the '
      + 'shelf record is `mag:pius-xii/sollemnibus-documentis-1949`, dated 1949-11-08, which the corrected entry matches.',
  },
  // Phase 2b-ii-b (AAS 51-69): the head of Pius XII's part in AAS 51 (1959) prints `19Ö8
  // Apr. 19` for his last constitutions -- the year token broken, so the parser dates the
  // entry and the eight dittos after it `????` -- and AAS 55 (1963) 1081 prints `196S` for
  // 1963 on two acts of Paul VI. Each year below was read in the act's own dating formula
  // in the volume PDF on 2026-09-13 and agrees with the index's month and day.
  '1959:90': {
    printed: '????-04-19',
    date: '1958-04-19',
    indexLine: '19Ö8 Apr. 19 S. PAULI IN BRASILIA ET TAUBATENSIS (Apparitiopolitanae et / aliarum). Sacrorum Antistitum. - Ab archidioecesi S. Pauli / '
      + 'in Brasilia et a Taubatensi dioecesi quibusdam distraotis / territoriis, nova conditur archidioecesis, « Apparitiopolitana » / appellanda; … 90',
    evidence: "The constitution's own dating formula reads 'Datum Roma, apud S. Petrum, die undevicesimo mensis Aprilis, anno Domini "
      + "millesimo nongentesimo quinquagesimo octavo, Pontificatus Nostri vicesimo' (AAS 51 (1959) 94, PDF page 94 of AAS-51-1959-ocr.pdf, "
      + "read 2026-09-13; the act opens at p. 90 under 'ACTA PII PP. XII / CONSTITUTIONES APOSTOLICAE / I / S. PAULI IN BRASILIA ET TAUBATENSIS "
      + "(APPARITIOPOLITANAE ET ALIARUM)' with 'Sacrorum Antistitum Provinciae Ecclesiasticae S. Pauli in Brasilia …') -- 19 April 1958, the "
      + 'twentieth year of a pontificate begun 2 March 1939: the erection of Aparecida. The OCR reads the year column as `19Ö8`. No shelf record carries the act.',
  },
  '1959:94': {
    printed: '????-04-28',
    date: '1958-04-28',
    indexLine: '» » 28 KARACHIENSIS (Hyderabadensis in Pakistan). Eius in terris / Vicarii. - Ab archidioecesi Karachiensi quaedam territoria / '
      + 'detrahuntur, quibus nova dioecesis, « Hyderabadensis in Pa­ / kistan », constituitur 94',
    evidence: "The constitution's own dating formula reads 'Datum Roma, apud S. Petrum, die duodetricesimo mensis Aprilis, anno Domini millesimo "
      + "nongentesimo quinquagesimo octavo, Pontificatus Nostri vicesimo' (AAS 51 (1959) 96, PDF page 96 of AAS-51-1959-ocr.pdf; the act opens at "
      + "p. 94, 'II / KARACHIENSIS (HYDERABADENSIS IN PAKISTAN)', with 'Eius in terris Vicarii, qui e caelorum beatitate ignem venit mittere') -- "
      + '28 April 1958, inheriting the broken year of the entry above by ditto. No shelf record carries the act.',
  },
  '1959:21': {
    printed: '????-05-07',
    date: '1958-05-07',
    indexLine: '» Maii 7 G-UYANAE HOLLANDICAE (Paramariboënsis). Cum apostolicus. - / Apostolicus Vicariatus G-uyanae Hollandicae in gradum ca­ / '
      + 'thedralis sedis evehitur, « Paramariboënsis » posthac appel- / landae 21',
    evidence: "The constitution's own dating formula reads 'Datum Roma, apud Sanctum Petrum, die septimo mensis Maii, anno Domini millesimo "
      + "nongentesimo quinquagesimo octavo, Pontificatus Nostri vicesimo' (AAS 51 (1959) 22, PDF page 22 of AAS-51-1959-ocr.pdf; the act opens at "
      + "p. 21, 'CONSTITUTIONES APOSTOLICAE / I / GUYANAE HOLLANDICAE (PARAMARIBOËNSIS)', with 'Cum apostolicus vicariatus Guyanae Hollandicae') -- "
      + '7 May 1958: the erection of Paramaribo. The index prints the toponym as `G-UYANAE` (the OCR\'s), so the entry is also held as OCR-damaged.',
  },
  '1959:97': {
    printed: '????-05-10',
    date: '1958-05-10',
    indexLine: '» » 10 AUSTRALIAE. Singularem huius. - Exarchatus Apostolicus in / Australia pro fidelibus Euthenis ritus Byzantini ibi commo­ / rantibus constituitur 97',
    evidence: "The constitution's own dating formula reads 'Datum Roma, apud S. Petrum, die decimo mensis Maii, anno Domini millesimo nongentesimo "
      + "quinquagesimo octavo, Pontificatus Nostri vicesimo' (AAS 51 (1959) 98, PDF page 98 of AAS-51-1959-ocr.pdf; the act opens at p. 97, 'III / "
      + "AUSTRALIAE', with 'Singularem huius apostolicae et Romanae Sedis sollicitudinem') -- 10 May 1958: the Ukrainian exarchate in Australia. "
      + 'No shelf record carries the act.',
  },
  '1959:23': {
    printed: '????-05-15',
    date: '1958-05-15',
    indexLine: '» » 15 LIMANAE-HUARAZENSIS (Huachensis). Egregia quidem. - Archi­ / dioecesis Limanae et dioecesis Huarazensis quibusdam dis- / '
      + 'membratis territoriis, nova efficitur « Huachensis » dioecesis 23',
    evidence: "The constitution's own dating formula reads 'Datum Roma, apud Sanctum Petrum, die decimo quinto mensis Maii, anno Domini millesimo "
      + "nongentesimo quinquagesimo octavo, Pontificatus Nostri vicesimo' (AAS 51 (1959) 25, PDF page 25 of AAS-51-1959-ocr.pdf; the act opens at "
      + "p. 23, 'II / LIMANAE - HUARAZENSIS (HUACHENSIS)', with 'Egregia quidem spe ducti') -- 15 May 1958: the erection of Huacho. The shelf's two "
      + 'constitutions of the day (Tarma, Huari) are other acts, cited at AAS 50 (1958) 842 and 844.',
  },
  '1959:99': {
    printed: '????-05-19',
    date: '1958-05-19',
    indexLine: '» » 19 CAGAYANAE (Zamboangensis). Quasi mater. - Dioecesis Zam­ / boangensis, in Insulis Philippinis, ad gradum metropolitanae / '
      + 'Ecclesiae perducitur, atque caput novae ecclesiasticae pro­ / vinciae efficitur 99',
    evidence: "The constitution's own dating formula reads 'Datum Roma, apud S. Petrum, die undevicesimo mensis Maii, anno Domini millesimo "
      + "nongentesimo quinquagesimo octavo, Pontificatus Nostri vicesimo' (AAS 51 (1959) 100, PDF page 100 of AAS-51-1959-ocr.pdf; the act opens at "
      + "p. 99, 'IV / CAGAYANAE (ZAMBOANGENSIS)', with 'Quasi mater, quae se ad filiorum necessitates') -- 19 May 1958: Zamboanga a metropolitan see. "
      + 'No shelf record carries the act.',
  },
  '1959:101': {
    printed: '????-05-24',
    date: '1958-05-24',
    indexLine: '» » 24 CIVITATIS BOLIVARENSIS (Maturinensis). Begnum Dei. - Detractis / quibusdam territoriis a dioecesi Civitatis Bolivarensis, nova / '
      + 'dioecesis conditur, « Maturinensis » appellanda 101',
    evidence: "The constitution's own dating formula reads 'Datum Boma [sic, the OCR's], apud S. Petrum, die quarto et vicesimo mensis Maii, anno "
      + "Domini millesimo nongentesimo quinquagesimo octavo, Pontificatus Nostri vicesimo' (AAS 51 (1959) 103, PDF page 103 of AAS-51-1959-ocr.pdf; "
      + "the act opens at p. 101, 'V / CIVITATIS BOLIVARENSIS (MATURINENSIS)', with 'Regnum Dei, quod est Ecclesia') -- 24 May 1958: the erection of "
      + 'Maturín. The index prints the incipit as `Begnum Dei` (the OCR\'s `B` for `R`), so the entry is held by a curated row (ACTA_HOLDS) rather than minted under it.',
  },
  '1959:25': {
    printed: '????-05-25',
    date: '1958-05-25',
    indexLine: '» » 25 S. AUGUSTINI (Miamiensis). Cum supremum. - A dioecesi S. Au­ / gustini quaedam territoria detrahuntur, quibus nova dioe­ / '
      + 'cesis efficitur, « Miamiensis » appellanda 25',
    evidence: "The constitution's own dating formula reads 'Datum Roma, apud S. Petrum, die quinto et vicesimo mensis Maii, anno Domini millesimo "
      + "nongentesimo quinquagesimo octavo, Pontificatus Nostri vicesimo' (AAS 51 (1959) 27, PDF page 27 of AAS-51-1959-ocr.pdf; the act opens at "
      + "p. 25, 'III / S. AUGUSTINI (MIAMIENSIS)', with 'Cum supremum in omnes fideles imperium obtineamus') -- 25 May 1958: the erection of Miami. "
      + 'No shelf record carries the act.',
  },
  '1959:209': {
    printed: '????-06-21',
    date: '1958-06-21',
    indexLine: '» Iunii 21 CARACENSIS-CALABOCENSIS (Maracayensis). Qui Supremi. - Ab / archidioecesi Caracensi et a dioecesi Calabocensi quaedam / '
      + 'territorii pars detrahitur, quae in novae dioecesis formam / redigitur, « Maracayensis » appellandae 209',
    evidence: "The constitution's own dating formula reads 'Datum Roma, apud S. Petrum, die uno et vicesimo mensis Iunii, anno Domini millesimo "
      + "nongentesimo quinquagesimo octavo, Pontificatus Nostri vicesimo' (AAS 51 (1959) 211, PDF page 211 of AAS-51-1959-ocr.pdf; the act opens at "
      + "p. 209, 'ACTA PII PP. XII / CONSTITUTIONES APOSTOLICAE / I / CARACENSIS-CALABOCENSIS (MARACAYENSIS)', with 'Qui Supremi Pontificatus curas "
      + "Dei voluntate suscepimus') -- 21 June 1958: the erection of Maracay, the last of the chain. No shelf record carries the act.",
  },
  '1963:979': {
    printed: '????-11-04',
    date: '1963-11-04',
    indexLine: '196S Nov. 4 Summi Dei. - Ad Patriarchas, Primates, Archiepiscopos, Episcopos / orbis catholici : quarto exacto saeculo post constituta a Concilio / '
      + 'Oecumenico Tridentino sacra Seminaria 979',
    evidence: "The letter's own dating formula reads 'Datum Romae, apud S. Petrum, in festo S. Caroli Borromaei, die iv mensis Novembris anno "
      + "MDCCCCLXIII, Pontificatus Nostri primo' (AAS 55 (1963) 995, PDF page 995 of AAS-55-1963-ocr.pdf, read 2026-09-13; the act opens at p. 979 "
      + "under 'EPISTULA APOSTOLICA' with 'Summi Dei Verbum, lux vera quae illuminat omnem hominem') -- 4 November 1963, the first year of a "
      + 'pontificate begun 21 June 1963. The OCR reads the year as `196S`; the shelf record is `mag:paulus-vi/summi-dei-verbum-1963`, dated 1963-11-04.',
  },
  '1963:729': {
    printed: '????-09-14',
    date: '1963-09-14',
    indexLine: '196S Sept. 14 Cum proximus. - Ad universos Episcopos pacem et communionem / cum Apostolica Sede habentes : de felici exitu Concilii Oecume­ / '
      + 'nici Vaticani II precibus et paenitentiae operibus impetrando . 729',
    evidence: "The exhortation's own dating formula reads 'Datum Romae, apud Sanctum Petrum, die xiv mensis Septembris, in Exaltatione S. Crucis, anno "
      + "MCMLXIII, Pontificatus Nostri primo' (AAS 55 (1963) 733, PDF page 733 of AAS-55-1963-ocr.pdf, read 2026-09-13; the act opens at p. 729, the "
      + "first page of the fascicle of 7 October 1963, under 'ACTA PAULI PP. VI / ADHORTATIO APOSTOLICA' with 'CUM PROXIMUS accedat dies, quo altera "
      + "sessio Concilii Oecumenici') -- 14 September 1963. The OCR reads the year as `196S`. No shelf record carries the act.",
  },
  // Two index misprints of the era, each against the act's own dating formula in the volume.
  '1967:257': {
    printed: '1967-05-26',
    date: '1967-03-26',
    indexLine: '1967 Maii 26 Populorum progressio. - Ad Episcopos, ad Sacerdotes, ad Religio­ / sos, ad Christifideles totius Catholici Orbis, itemque ad uni­ / '
      + 'versos bonae voluntatis homines: de populorum progressione / promovenda 257',
    evidence: "The encyclical's own dating formula reads 'Datum Romae, apud S. Petrum, die xxvi mensis Martii, in festo Resurrectionis D. N. I. C., "
      + "anno MDCCCCLXVII, Pontificatus Nostri quarto' (AAS 59 (1967) 299, PDF page 299 of AAS-59-1967-ocr.pdf, read 2026-09-13; the act opens at "
      + "p. 257, the first page of the fascicle of 15 April 1967, under 'ACTA PAULI PP. VI / LITTERAE ENCYCLICAE') -- 26 March 1967, Easter Sunday, "
      + 'the fourth year of a pontificate begun 21 June 1963. The index prints `Maii` for `Mart.`; the shelf record is '
      + '`mag:paulus-vi/populorum-progressio-1967`, dated 1967-03-26.',
  },
  // Phase 2b-ii-c (AAS 71-94): the volumes of John Paul II.
  '1984:937': {
    printed: '????-10-10',
    date: '1983-10-16',
    indexLine: '1988 » » II. Beato Leopoldo Mandic" a Castro Novo, Sanctorum caelitum / honores decernuntur 937',
    evidence: "The decretal's own dating formula reads 'Datum Romae apud Sanctum Petrum die decimo sexto mensis Octobris anno Domini "
      + "millesimo nongentesimo octogesimo tertio Pontificatus Nostri sexto' (AAS 76 (1984) 944, PDF page 944 of AAS-76-1984-ocr.pdf, "
      + "read 2026-09-13; the act opens at p. 937 under 'LITTERAE DECRETALES / Beato Leopoldo Mandic a Castro Novo, Sanctorum caelitum "
      + "honores decernuntur') -- 16 October 1983, the canonisation of Leopold Mandić. The index numbers it `II.` under the Kolbe decretal "
      + '(`1982 Oct. 10 I. Beato Maximiliano Mariae Kolbe …`), prints the year as `1988` (a year no 1984 volume can print, one digit from '
      + '1983 and from 1984 alike, so the parser leaves it unprinted) and dittos the month and day, which the act contradicts too.',
  },
  '1993:309': {
    printed: '1992-01-15',
    date: '1993-01-15',
    indexLine: '1992 Ian. 15 Pontificia Commissio « Pro Russia » in Commissionem Interdi\u00adcasterialem Stabilem pro Ecclesia in Europa Orientali im\u00admutatur 309',
    evidence: "The motu proprio's own dating formula reads 'Datum Romae, apud Sanctum Petrum, die xv mensis Ianuarii, anno MCMXCIII, "
      + "Pontificatus Nostri quinto decimo' (AAS 85 (1993) 310, PDF page 310 of AAS-85-1993-ocr.pdf, read 2026-09-13; the act opens at "
      + "p. 309 under 'LITTERAE APOSTOLICAE MOTU PROPRIO DATAE / Pontificia Commissio « Pro Russia » in Commissionem Interdicasterialem "
      + "Stabilem pro Ecclesia in Europa Orientali immutatur' and begins 'Europae Orientalis fidelium solliciti') -- 15 January 1993, "
      + 'the fifteenth year of a pontificate begun 16 October 1978. The index prints `1992`; the shelf record is '
      + '`mag:ioannes-paulus-ii/europae-orientalis-1993`, dated 1993-01-15.',
  },
  // The 2013 index prints Francis's first encyclical a day early.
  '2013:555': {
    printed: '2013-06-28',
    date: '2013-06-29',
    indexLine: '2013 Iun. 28 Lumen Fidei  .   .   .   .   .   .   .   .   .   .   .   .   .   .   .   .   .   .   .   . 555',
    evidence: "The encyclical's own dating formula reads 'Datum Romae, apud Sanctum Petrum, die undetricesimo mensis Iunii, in "
      + "sollemnitate Apostolorum Petri et Pauli, anno Domini bis millesimo tertio decimo, ipso Anno Fidei, Pontificatus Nostri primo' "
      + '(AAS 105 (2013) 596, the July 2013 fascicle actaluglio2013.pdf, which opens at p. 555 with \'ACTA FRANCISCI PP. / LITTERAE '
      + "ENCYCLICAE / LUMEN FIDEI', read 2026-09-13) -- 29 June 2013, the solemnity of Peter and Paul. The index prints `Iun. 28`; the "
      + 'shelf record is `mag:franciscus-i/lumen-fidei-2013`, dated 2013-06-29.',
  },
  // Phase 2b′ (the annual index PDFs of 2003-2009): the 2004 index dates *Pastores gregis* to
  // a canonisation day, and the creation guard held it `same-incipit-elsewhere` (#44).
  '2004:825': {
    printed: '2003-10-05',
    date: '2003-10-16',
    indexLine: '2003 Oct. 5 Pastores gregis. – De Episcopo ministro Evangelii Iesu / Christipromundispe 825',
    evidence: "The exhortation's own dating formula reads 'Datum Romae, apud S. Petrum, die xvi mensis Octobris, anno MMIII, vicesimo quinto "
      + "anniversario die electionis Nostri ad Pontificatum' (AAS 96 (2004) 924, PDF page 924 of AAS-96-2004-ocr.pdf, read 2026-09-26; the act "
      + "opens at p. 825, the first page of the fascicle of 3 December 2004, under 'ACTA IOANNIS PAULI PP. II / ADHORTATIO APOSTOLICA "
      + "POST-SYNODALIS / DE EPISCOPO MINISTRO EVANGELII IESU CHRISTI PRO MUNDI SPE') -- 16 October 2003, the twenty-fifth anniversary of the "
      + 'election. The index prints `Oct. 5` as the volume\'s own index does too (AAS 96 (2004), PDF page 980, read in the page image), the day of '
      + 'the two canonisation decretals it enters on the same page (*De cetero, fratres*, 617; *Caritas Christi urget*, 713); the shelf record is '
      + '`mag:ioannes-paulus-ii/pastores-gregis-2003`, dated 2003-10-16.',
  },
  '1962:66': {
    printed: '1962-01-05',
    date: '1962-01-06',
    indexLine: '1962 Ian. 5 Sacrae laudis. - Ad Clerum universum pacem et communionem cum Apostolica Sede habentem: de Divino Officio pro felici exitu / '
      + 'Concilii Oecumenici Vaticani II impensiore pietate recitando . 66',
    evidence: "The exhortation's own dating formula reads 'Datum Romae, apud S. Petrum, die vi mensis Ianuarii, in festo Epiphaniae N. D. I. C., anno "
      + "MDCCCCLXII, Pontificatus Nostri quarto' (AAS 54 (1962) 75, PDF page 75 of AAS-54-1962-ocr.pdf, read 2026-09-13; the act opens at p. 66 under "
      + "'ADHORTATIO APOSTOLICA … IOANNES PP. XXIII … SACRAE LAUDIS concentum gratiarumque actiones') -- 6 January 1962, the Epiphany. The index "
      + 'prints `Ian. 5`; the shelf record is `mag:ioannes-xxiii/sacrae-laudis-1962`, dated 1962-01-06.',
  },
  // Phase 2b-iii-a: AAS 22 (1930), whose OCR reads the printed `1930` at the head of three
  // sections as `1J30`, `1030` and `1@30`. The parser repairs `1030` and notes it (the
  // dittos below it inherit the note); `1J30` and `1@30` leave the year unprinted for the
  // entry and every ditto that follows. Each act was read in the volume on 2026-09-18 and
  // its own dating formula quoted; the page the index prints was checked against the page
  // the act opens on, and a row is written only where the two agree. *Casti connubii* (index
  // `530`, the act opening at 539) and *In allocutione* (index `307`, the act at 337) get no
  // row: a date confirmed here would cite them at a page they do not open on, and a page
  // correction is a mechanism this phase does not add (the era report §2 names both).
  // *Casti connubii*'s page is the OCR's `530` corrected to 539 (ACTA_PAGE_CORRECTIONS), so
  // its year row is keyed on the act's page; the year is a ditto under the same `1J30`.
  '1930:539': {
    printed: '????-12-31',
    date: '1930-12-31',
    indexLine: '  » Dec. 31 Casti connubii. - Ad venerabiles fratres Patriarchas, Pri­ / mates, Archiepiscopos, Episcopos, aliosque locorum / Ordinarios, pacem et communionem cum Apostolica / Sede habentes: de Matrimonio christiano spectatis / praesentibus familiae et societatis conditionibus, ne­ / cessitatibus, erroribus, vitiis . 530',
    evidence: "The act's own dating formula reads 'Datum Romae apud Sanctum Petrum, die xxxi mensis Decembris anno MDCCCCXXX, Pontificatus Nostri nono. PIUS PP. XI' (the OCR's `xxxr`; AAS 22 (1930) 592, PDF page 592 of AAS-22-1930-ocr.pdf, read 2026-09-21) -- 1930-12-31; the volume opens it at p. 539 under 'LITTERAE ENCYCLICAE / AD VENERABILES FRATRES … DE MATRIMONIO CHRISTIANO … / Casti connubii quanta sit dignitas' (the page correction above). A ditto under the `1J30` of p. 201. The shelf record is `mag:pius-xi/casti-connubii-1930`, dated 1930-12-31.",
  },
  '1930:201': {
    printed: '????-04-20',
    date: '1930-04-20',
    indexLine: '1J30 Apr. 20 Ad salutem. - Ad venerabiles fratres Patriarchas, Prima­ / tes, Archiepiscopos, Episcopos, aliosque locorum Ordi­ / narios, pacem et communionem cum Apostolica Sede / habentes: de Sancto Augustino Episcopo Hipponensi / et Ecclesiae Doctore, millesimo et quingentésimo ab / eius obitu exeunte anno 201',
    evidence: "The act's own dating formula reads 'Datum Romae apud Sanctum Petrum die xx mensis Aprilis, in festo Paschae Resurrectionis D. N. I. C, anno MDCCCCXXX, Pontificatus Nostri nono. PIUS PP. XI' (AAS 22 (1930) 234, PDF page 234 of AAS-22-1930-ocr.pdf, read 2026-09-18) -- 1930-04-20; the volume opens it at p. 201, the first page of the fascicle of 1 May 1930, under 'ACTA PII PP. XI / LITTERAE ENCYCLICAE / AD VENERABILES FRATRES PATRIARCHAS, PRIMATES, ARCHIEPISCOPOS, EPISCOPOS, ALIOSQUE LOCORUM ORDINARIOS … DE SANCTO AUGUSTINO EPISCOPO HIPPONENSI ET ECCLESIAE DOCTORE … Ad salutem humani generis constitutae providenter Ecclesiae'. The first entry of the encyclicals section, whose year the OCR reads `1J30`. The shelf record is `mag:pius-xi/ad-salutem-humani-1930`, dated 1930-04-20.",
  },
  '1930:87': {
    printed: '1930-02-06',
    date: '1930-02-06',
    indexLine: '1030 Febr. 6 Già da qualche tempo. - Instituitur « Sectio Historica » pe­ / nes Sacrorum Bituum Congregationem ....... 87',
    evidence: "The act's own heading and text read 'MOTU PROPRIO / INSTITUITUR « SECTIO HISTORICA » PENES SACRORUM RITUUM CONGREGATIONEM. / PIUS PP. XI / Già da qualche tempo è venuta maturando in Noi la persuasione …' at AAS 22 (1930) 87 (PDF page 87 of AAS-22-1930-ocr.pdf, read 2026-09-18), in the fascicle of 6 February 1930, and the volume's own *Index generalis actorum* files the motu proprio at 87. The first entry of the motu proprio section, whose year the OCR reads `1030` and the parser repairs to 1930 with a note; this row confirms the reading, and with it the dittos that inherit it -- *Inde ab inito* (6 April 1930, p. 153, whose formula reads 'Datum Romae apud Sanctum Petrum, die dominico Passionis, vi mensis Aprilis anno MDCCCCXXX, Pontificatus Nostri nono', p. 154). No shelf record carries the act.",
  },
  '1930:309': {
    printed: '????-01-31',
    date: '1930-01-31',
    indexLine: '1@30 Ian. 31 Universa christifidelium cura. - De archidioecesis Begina- / tensis dismembratione et dioecesis Gravelburgensis / erectione 309',
    evidence: "The act's own dating formula reads 'Datum Romae apud S. Petrum, anno Domini millesimo nongentesimo trigesimo, die trigesima prima mensis Ianuarii, Pontificatus Nostri anno octavo. Fr. ANDREAS Card. FRÜHWIRTH, Cancellarius S. R. E.' (AAS 22 (1930) 311, PDF page 311 of AAS-22-1930-ocr.pdf, read 2026-09-18) -- 1930-01-31; the volume opens it at p. 309 under 'CONSTITUTIONES APOSTOLICAE / I / REGINATENSEM DE ARCHIDIOECESIS DISMEMBRATIONE ET DIOECESIS GRAVELBURGENSIS ERECTIONE. / PIUS EPISCOPUS SERVUS SERVORUM DEI AD PERPETUAM REI MEMORIAM / Universa christifidelium cura'. The first entry of the constitutions section, whose year the OCR reads `1@30`; the four dittos below it are the four rows that follow. No shelf record carries the act.",
  },
  '1930:312': {
    printed: '????-02-12',
    date: '1930-02-12',
    indexLine: '» Febr. 12 Ecclesiarum in Orbe. - De dioecesis Bockamptonen. dis­ / membratione ac de dioecesis de Townsville in Statu / Australiensi de Queenslandia erectione 312',
    evidence: "The act's own dating formula reads 'Datum Romae, apud Sanctum Petrum, anno Domini millesimo nongentesimo trigesimo, die duodecima mensis Februarii, Pontificatus Nostri anno nono. FR. ANDREAS CARD. FRÜHWIRTH, G. M. CARD. VAN ROSSUM' (AAS 22 (1930) 315, PDF page 315 of AAS-22-1930-ocr.pdf, read 2026-09-18; the OCR's `nnllesimo`) -- 1930-02-12; the volume opens it at p. 312 under 'II / ROCKAMPTONENSIS DE DIOECESIS DISMEMBRATIONE AC DE NOVAE DIOECESIS DE TOWNSVILLE IN STATU AUSTRALIENSI DE QUEENSLANDIA ERECTIONE. / PIUS EPISCOPUS SERVUS SERVORUM DEI'. A ditto under the `1@30` of p. 309. No shelf record carries the act.",
  },
  '1930:237': {
    printed: '????-02-12',
    date: '1930-02-12',
    indexLine: '» » » Curis ac laboribus. - De Pontificio Seminario seu Collegio / Aethiopico 237',
    evidence: "The act's own dating formula reads 'Datum Romae apud S. Petrum, anno Domini millesimo nongentesimo ac trigesimo, die decima secunda mensis Februarii, Pontificatus Nostri nono. Fr. ANDREAS Card. FRÜHWIRTH, ALOYSIUS Card. SINCERO' (AAS 22 (1930) 240, PDF page 240 of AAS-22-1930-ocr.pdf, read 2026-09-18) -- 1930-02-12; the volume opens it at p. 237 under 'CONSTITUTIO APOSTOLICA / DE PONTIFICIO SEMINARIO SEU COLLEGIO AETHIOPICO / PIUS EPISCOPUS SERVUS SERVORUM DEI AD PERPETUAM REI MEMORIAM / Curis ac laboribus nunquam Apostolica Sedes pepercit'. A ditto under the `1@30` of p. 309. No shelf record carries the act.",
  },
  '1930:340': {
    printed: '????-04-23',
    date: '1930-04-23',
    indexLine: '» Apr. 23 Ubi primum Cecoslovacha. - De Pontificio Collegio Nepo­ / muceno in Urbe 340',
    evidence: "The act's own dating formula reads 'Datum Romae apud S. Petrum, anno Domini millesimo nongentesimo ac trigesimo, die vigesima tertia mensis Aprilis, in festo S. Adalberti Ep. M., Pontificatus Nostri anno nono. FR. ANDREAS CARD. FRÜHWIRTH' (AAS 22 (1930) 342, PDF page 342 of AAS-22-1930-ocr.pdf, read 2026-09-18) -- 1930-04-23; the volume opens it at p. 340, below the end of the motu proprio *In allocutione*, under 'CONSTITUTIO APOSTOLICA / DE PONTIFICIO COLLEGIO NEPOMUCENO IN URBE / PIUS EPISCOPUS SERVUS SERVORUM DEI AD PERPETUAM REI MEMORIAM / Ubi primum Cecoslovacha Respublica'. A ditto under the `1@30` of p. 309. No shelf record carries the act.",
  },
  '1930:381': {
    printed: '????-06-05',
    date: '1930-06-05',
    indexLine: 'Iunii 5 Solemni Conventione. - De nova circumscriptione et ordi­ / natione hierarchica dioecesium rituum tam latini tam / graeci-rumeni in Bomaniae Begno 381',
    evidence: "The act's own dating formula reads 'Datum Romae apud Sanctum Petrum, anno Domini millesimo nongentesimo ac trigesimo, die quinta mensis Iunii, Pontificatus Nostri anno nono. D. CARD. SBARRETTI, FR. A. CARD. FRÜHWIRTH, A. CARD. SINCERO' (AAS 22 (1930) 386, PDF page 386 of AAS-22-1930-ocr.pdf, read 2026-09-18) -- 1930-06-05; the volume opens it at p. 381 under 'CONSTITUTIO APOSTOLICA / DE NOVA CIRCUMSCRIPTIONE ET ORDINATIONE HIERARCHICA DIOECESIUM RITUS TAM LATINI TAM GRAECI-RUMENI IN ROMANIAE REGNO. / PIUS EPISCOPUS SERVUS SERVORUM DEI AD PERPETUAM REI MEMORIAM / Solemni Conventione nuper inita et confirmata inter Apostolicam Sedem et Romaniae Regnum'. The last ditto under the `1@30` of p. 309 (its year column blank in the print). No shelf record carries the act.",
  },
  // Phase 2b-iii-b: AAS 9-I (1917), whose OCR reads the printed `1916` at the head of a run
  // of nine apostolic letters as `1910` (the sample report §1: nine letters of Benedict XV
  // dated before his election); the eight below the first inherit the year by ditto, so
  // each needs its own row. Every act was read in the store text on 2026-09-21 and its own
  // dating formula quoted (the pages are the index's, kept by the OCR on these lines); the
  // ninth, *Basilica B. M. V.*, is dated 20 May where the index dittoes 13 May.
  '1917:57': {
    printed: '1910-01-13',
    date: '1916-01-13',
    indexLine: '1910 Ian. 13 Eximia fidelium. - Templum B. M. V. vulgo « del Pino » / in Urbe « Las Palmas », Canariensis dioeceseos, ad / Basilicae minoris dignitatem in perpetuum evehitur 57',
    evidence: "The act's own dating formula reads 'Datum Romae apud S. Petrum, sub annulo Piscatoris, die xiii ianuarii MCMXVI, Pontificatus Nostri anno secundo. P. CARD. GASPARRI, a Secretis Status.' (AAS 9-I (1917) 58, PDF page 58 of AAS-09-I-1917-ocr.pdf, read 2026-09-21) -- 1916-01-13, the second year of a pontificate begun 3 September 1914; the volume opens it at p. 57 under 'VII / TEMPLUM B. M. V. VULGO « DEL PINO » IN URBE « LAS PALMAS », CANARIENSIS DIOECESEOS, AD BASILICAE MINORIS DIGNITATEM IN PERPETUUM EVEHITUR. / BENEDICTUS PP. XV / Ad perpetuam rei memoriam. — Eximia fidelium erga Deiparam'. The first entry of the run, whose year the OCR reads `1910`. No shelf record carries the act.",
  },
  '1917:58': {
    printed: '1910-01-18',
    date: '1916-01-18',
    indexLine: '18 Romani Pontifices. - «Parvum sanctuarium Mariae Virginis / perdolentis vulgo " Al Fiumícello „ », quod Neapoli / exstat, pontificio cognomine perpetuo de­ / coratur 58',
    evidence: "The act's own dating formula reads 'Datum Romae apud S. Petrum, sub annulo Piscatoris, die xviii ianuarii MCMXVI, Pontificatus Nostri anno secundo. P. CARD. GASPARRI, a Secretis Status.' (AAS 9-I (1917) 59, PDF page 59 of AAS-09-I-1917-ocr.pdf, read 2026-09-21) -- 1916-01-18; the volume opens it at p. 58 under 'VIII / « PARVUM SANCTUARIUM MARIAE VIRGINIS PERDOLENTIS VULGO \" AL FIUMICELLO „ », QUOD NEAPOLI EXSTAT, PONTIFICIO COGNOMINE PERPETUO DECORATUR. / BENEDICTUS PP. XV / Ad perpetuam rei memoriam. — Romani Pontifices Decessores'. A ditto under the `1910` of p. 57. No shelf record carries the act.",
  },
  '1917:59': {
    printed: '1910-02-16',
    date: '1916-02-16',
    indexLine: "Febr. 16 Nihil est profecto. - Confraternitas sub titulo « Ligue / de l'Evangile », in oppido « Montmagny », dioece­ / seos Versaliensis constituta, in archisodalitatem / perpetuo erigitur, cum facultate aggregandi ubique / terrarum. 59",
    evidence: "The act's own dating formula reads 'Datum Romae apud S. Petrum, sub annulo Piscatoris, die xvi februarii MCMXVI, Pontificatus Nostri anno secundo. P. CARD. GASPARRI, a Secretis Status.' (AAS 9-I (1917) 61, PDF page 61 of AAS-09-I-1917-ocr.pdf, read 2026-09-21) -- 1916-02-16; the volume opens it at p. 59 under 'IX / CONFRATERNITAS SUB TITULO « LIGUE DE L'EVANGILE », IN OPPIDO « MONTMAGNY » DIOECESEOS VERSALIENSIS CONSTITUTA, IN ARCHISODALITATEM PERPETUO ERIGITUR, CUM FACULTATE AGGREGANDI UBIQUE TERRARUM. / BENEDICTUS PP. XV / Ad perpetuam rei memoriam. — Nihil est profecto magis idoneum'. A ditto under the `1910` of p. 57. No shelf record carries the act.",
  },
  '1917:61': {
    printed: '1910-02-25',
    date: '1916-02-25',
    indexLine: "25 Romanorum Pontificum. - Preces quaedam ad Eccle­ / siae unitatem a Domino impetrandam indulgentiis / ditantur.... . . . . . . . . . . '. . 61",
    evidence: "The act's own dating formula reads 'Datum Romae apud S. Petrum, sub annulo Piscatoris, die xxv februarii MCMXVI, Pontificatus Nostri anno secundo.' (AAS 9-I (1917) 62, PDF page 62 of AAS-09-I-1917-ocr.pdf, read 2026-09-21; the OCR's `MGMxvr`) -- 1916-02-25; the volume opens it at p. 61 under 'X / PRECES QUAEDAM AD ECCLESIAE UNITATEM A DOMINO IMPETRANDAM INDULGENTIIS DITANTUR. / BENEDICTUS PP. XV / Ad perpetuam rei memoriam. — Romanorum Pontificum Decessorum'. A ditto under the `1910` of p. 57. No shelf record carries the act.",
  },
  '1917:63': {
    printed: '1910-04-27',
    date: '1916-04-27',
    indexLine: 'Apr. 27 Rhedonensi in Urbe. - Curiale templum Rhedonense, / sub titulo SSmi Salvatoris et B. M. V. de miraculis / et virtutibus, Basilicae minoris dignitate in perpe­ / tuum cohonestatur. . . . . . . . . ... 63',
    evidence: "The act's own dating formula reads 'Datum Romae apud S. Petrum, sub annulo Piscatoris, die xxvii aprilis MCMXVI, Pontificatus Nostri anno secundo. P. CARD. GASPARRI, a Secretis Status.' (AAS 9-I (1917) 64, PDF page 64 of AAS-09-I-1917-ocr.pdf, read 2026-09-21) -- 1916-04-27; the volume opens it at p. 63 under 'XI / CURIALE TEMPLUM RHEDONENSE, SUB TITULO SS.MI SALVATORIS ET B. M. V. DE MIRACULIS ET VIRTUTIBUS, BASILICAE MINORIS DIGNITATE IN PERPETUUM COHONESTATUR. / BENEDICTUS PP. XV / Ad perpetuam rei memoriam. — Rhedonensi in Urbe Curialis Ecclesia' (the OCR's `Rliedonensi`). A ditto under the `1910` of p. 57. No shelf record carries the act.",
  },
  '1917:64': {
    printed: '1910-04-27',
    date: '1916-04-27',
    indexLine: 'Conspicua Dei templa. - Titulus Basilicae minoris pro / parochiali ecclesia Rhedonensi S. Albino Ep. et 64',
    evidence: "The act's own dating formula reads 'Datum Romae apud S. Petrum, sub annulo Piscatoris, die xxvii aprilis MCMXVI, Pontificatus Nostri anno secundo. P. CARD. GASPARRI, a Secretis Status.' (AAS 9-I (1917) 65, PDF page 65 of AAS-09-I-1917-ocr.pdf, read 2026-09-21) -- 1916-04-27; the volume opens it at p. 64, below the end of *Rhedonensi in Urbe*, under 'XII / TITULUS BASILICAE MINORIS PRO PAROCHIALI ECCLESIA RHEDONENSI S. ALBINO EP. ET CONF. AC B. M. V. DE BONIS NUNTIIS DICATA. / BENEDICTUS PP. XV / Ad perpetuam rei memoriam. — Conspicua Dei templa, quae non'. A ditto under the `1910` of p. 57. No shelf record carries the act.",
  },
  '1917:66': {
    printed: '1910-05',
    date: '1916-05-02',
    indexLine: "Maii Dilectus filius Noster. - Sodalitio a catholica veritate, / vulgo « Catholic truth society »,'in Anglia instituto, / partiales ac plenariae indulgentiae conceduntur, / additis peculiaribus privilegiis pro sociis sacerdo­ / tibus 66",
    evidence: "The act's own dating formula reads 'Datum Romae apud sanctum Petrum, sub annulo Piscatoris, die ii maii MCMXVI, Pontificatus Nostri anno secundo. P. CARD. GASPARRI, a Secretis Status.' (AAS 9-I (1917) 68, PDF page 68 of AAS-09-I-1917-ocr.pdf, read 2026-09-21) -- 1916-05-02; the volume opens it at p. 66 under 'XIII / SODALITIO A CATHOLICA VERITATE, VULGO « CATHOLIC TRUTH SOCIETY », IN ANGLIA INSTITUTO, PARTIALES AC PLENARIAE INDULGENTIAE CONCEDUNTUR, ADDITIS PECULIARIBUS PRIVILEGIIS PRO SOCIIS SACERDOTIBUS. / BENEDICTUS PP. XV / Ad perpetuam rei memoriam. — Dilectus Filius Noster Franciscus'. A ditto under the `1910` of p. 57, and the index prints the month with no day (a month-only entry, the sample report §1.3): the formula supplies the day. No shelf record carries the act.",
  },
  '1917:68': {
    printed: '1910-05-13',
    date: '1916-05-13',
    indexLine: '13 Rector Ecclesiae B. M. V. - Christifidelibus loci « Perth », / dioecesis Dunkeldensis, ter salutationem angelicam / pro Scotiae conversione recitantibus, nonnullae / indulgentiae conceduntur . . . . . . . . . 68',
    evidence: "The act's own dating formula reads 'Datum Romae apud S. Petrum, sub annulo Piscatoris, die xiii maii anni MCMXVI, Pontificatus Nostri anno secundo. P. CARD. GASPARRI, a Secretis Status.' (AAS 9-I (1917) 69, PDF page 69 of AAS-09-I-1917-ocr.pdf, read 2026-09-21) -- 1916-05-13; the volume opens it at p. 68 under 'XIV / CHRISTIFIDELIBUS LOCI « PERTH », DIOECESIS DUNKELDENSIS, TER SALUTATIONEM ANGELICAM PRO SCOTIAE CONVERSIONE RECITANTIBUS, NONNULLAE INDULGENTIAE CONCEDUNTUR. / BENEDICTUS PP. XV / Ad perpetuam rei memoriam. — Rector Ecclesiae B. Mariae Virginis'. A ditto under the `1910` of p. 57. No shelf record carries the act.",
  },
  '1917:69': {
    printed: '1910-05-13',
    date: '1916-05-20',
    indexLine: 'Basilica B. M. V. - Sanctuarium B. M. V. Montis Be- / rici indulgentiis ac privilegiis ditatur 69',
    evidence: "The act's own dating formula reads 'Datum Romae apud sanctum Petrum, sub annulo Piscatoris, die xx maii MCMXVI, Pontificatus Nostri anno secundo.' (AAS 9-I (1917) 70, PDF page 70 of AAS-09-I-1917-ocr.pdf, read 2026-09-21) -- 1916-05-20; the volume opens it at p. 69, below the formula of *Rector Ecclesiae B. M. V.*, under 'XV / SANCTUARIUM B. M. VIRGINIS MONTIS BERICI INDULGENTIIS AC PRIVILEGIIS DITATUR. / BENEDICTUS PP. XV / Ad perpetuam rei memoriam. — Basilica B. Mariae Virginis Montis'. A ditto under the `1910` of p. 57 whose day column is blank too, so the parser reads the 13 May of the line above; the act is dated 20 May. No shelf record carries the act.",
  },
  // Phase 2b-iii-b: AAS 3 (1911), whose OCR reads the printed `1911` at the head of the
  // index page that opens the July letters as `191Í` (PDF page 682: `191Í Iulii 10 Nobis
  // quidem`), so that entry and the nine dittos below it, to November, print no readable
  // year. Every act was read in the store text on 2026-09-21 and its own dating formula
  // quoted; the pages are the recovery's (`aas-03-1911.pages.json`, rule `unique`), the
  // index printing none of them. Three dittos and the month-only entries take their day
  // or their date from the formula: *Laetamur utrumque* (12 July under a ditto of 10),
  // *Vobis plane* (`30` under July; dated `xxx Sextilis`, 30 August), *Societatem
  // Goerresianam* (22 July under a ditto of 10). *Ubi accepimus* (September, no day;
  // p. 565, the page *Societatem Goerresianam* opens) has no row: the table is keyed by
  // the page, and one page holds one row -- the era report names it.
  '1911:365': {
    printed: '????-07-10',
    date: '1911-07-10',
    indexLine: '191Í Iulii 10 Nobis quidem. - Ad V. E. Gregorium Mariam S. R. E. / Presb. Card. Aguirre, Archiepiscopum Toletanum.',
    evidence: "The act's own dating formula reads 'Datum Romae apud S. Petrum, die x mensis Iulii MCMXI, Pontificatus Nostri anno octavo. PIUS PP. X.' (AAS 3 (1911) 365, PDF page 365 of AAS-03-1911-ocr.pdf, read 2026-09-21) -- 1911-07-10, the eighth year of a pontificate begun 4 August 1903; the volume opens it at p. 365, below the end of the apostolic letter before it, under 'AD V. E. GREGORIUM MARIAM S. R. E. PRESB. CARD. AGUIRRE ARCHIEPISCOPUM TOLETANUM. / Dilecte fili Noster, salutem et apostolicam benedictionem. — Nobis quidem'. The first entry of the page, whose year the OCR reads `191Í`. No shelf record carries the act.",
  },
  '1911:521': {
    printed: '????-07-10',
    date: '1911-07-12',
    indexLine: 'Laetamur utrumque. - Ad Adamum Iosephum Schmitt, / praesidem coetus virorum Moguntino catholicorum / conventui apparando',
    evidence: "The act's own dating formula reads 'Datum Romae apud S. Petrum, die xii Iulii MCMXI, Pontificatus Nostri anno octavo. PIUS PP. X.' (AAS 3 (1911) 522, PDF page 522 of AAS-03-1911-ocr.pdf, read 2026-09-21; the OCR's `die-xn`) -- 1911-07-12; the volume opens it at p. 521, the first page of the fascicle of 15 October 1911, under 'ACTA PII PP. X / EPISTOLAE / I. / AD ADAMUM IOSEPHUM SCHMITT, PRAESIDEM COETUS VIRORUM CATHOLICORUM MOGUNTINO CONVENTUI APPARANDO. / Dilecte Fili, salutem et apostolicam benedictionem. — Laetamur utrumque'. A ditto under the `191Í` of p. 365, which the parser reads as 10 July; the act is dated 12 July. No shelf record carries the act.",
  },
  '1911:522': {
    printed: '????-07-30',
    date: '1911-08-30',
    indexLine: '30 Vobis plane. - Ad R. P. D. Patriarcham atque Archie­ / piscopos et Episcopos catholicos nationis Armenae / de nationali Synodo Romae celebranda ....',
    evidence: "The act's own dating formula reads 'Datum Romae apud S. Petrum, die xxx Sextilis MCMXI, Pontificatus Nostri anno nono.' (AAS 3 (1911) 523, PDF page 523 of AAS-03-1911-ocr.pdf, read 2026-09-21) -- 30 August 1911 (*Sextilis*, the old name of August; the ninth year of the pontificate began on 4 August 1911, which agrees), 1911-08-30; the volume opens it at p. 522 under 'II. / AD R. P. D. PATRIARCHAM ATQUE ARCHIEPISCOPOS ET EPISCOPOS CATHOLICOS NATIONIS ARMENAE, DE NATIONALI SYNODO ROMAE CELEBRANDA. / Venerabiles fratres, salutem et apostolicam benedictionem. — Vobis plane compertum est'. The index prints `30` under the July run headed `191Í`, so the parser reads 30 July with no year. No shelf record carries the act.",
  },
  '1911:562': {
    printed: '????-07-10',
    date: '1911-07-10',
    indexLine: 'Missam a vobis. - Ad RR. PP. DD. Archiepiscopos et / Episcopos Canadenses, post peractum feliciter Con­ / cilium Plenarium',
    evidence: "The act's own dating formula reads 'Datum Romae apud S. Petrum, die x mensis Iulii anno MCMXI, Pontificatus Nostri anno octavo.' (AAS 3 (1911) 564, PDF page 564 of AAS-03-1911-ocr.pdf, read 2026-09-21; the OCR's `MCMXT`) -- 1911-07-10; the volume opens it at p. 562 under 'EPISTOLAE / I. / AD RR. PP. DD. ARCHIEPISCOPOS ET EPISCOPOS CANADENSES, POST PERACTUM FELICITER CONCILIUM PLENARIUM. / Venerabiles Fratres, salutem et apostolicam benedictionem. — Missam a vobis'. A ditto under the `191Í` of p. 365. No shelf record carries the act.",
  },
  '1911:564': {
    printed: '????-07-10',
    date: '1911-07-10',
    indexLine: 'Quum quingentésimo. - Ad claros viros Balfour of / Burleigh, Rosebery, Iacobum Donaldson, modera­ / tores Universitatis Studiorum Sancti Andreae in / Scotia, de sollemnibus ob annum quingentesimum / ab instituta Universitate.',
    evidence: "The act's own dating formula reads 'Datum Romae apud S. Petrum, die x mensis Iulii MCMXI, Pontificatus Nostri anno octavo.' (AAS 3 (1911) 564, PDF page 564 of AAS-03-1911-ocr.pdf, read 2026-09-21) -- 1911-07-10; the volume opens it at p. 564, below the end of *Missam a vobis*, under 'II. / AD CLAROS VIROS BALFOUR OF BURLEIGH, ROSEBERY, IACOBUM DONALDSON, MODERATORES UNIVERSITATIS STUDIORUM SANCTI ANDREAE IN SCOTIA, DE SOLLEMNIBUS OB ANNUM D AB INSTITUTA UNIVERSITATE. / Clari viri, salutem. — Quum quingentesimo natali istius Academiae'. A ditto under the `191Í` of p. 365. No shelf record carries the act.",
  },
  '1911:565': {
    printed: '????-07-10',
    date: '1911-07-22',
    indexLine: 'Societatem Goerresianam. - Ad R. P. D. Stephanum / Elises, Protonotarium Apostolicum, accepto quinto / volumine operis a Societate Goerresiana instituti / Concilio Tridentino illustrando',
    evidence: "The act's own dating formula reads 'Datum Romae, apud S. Petrum, die xxii mensis Iulii MCMXI, Pontificatus Nostri anno octavo. PIUS PP. X.' (AAS 3 (1911) 565, PDF page 565 of AAS-03-1911-ocr.pdf, read 2026-09-21; the OCR's `xxn`) -- 1911-07-22; the volume opens it at p. 565 under 'III. / AD R. P. D. STEPHANUM EHSES, PROTONOTARIUM APOSTOLICUM, ACCEPTO QUINTO VOLUMINE OPERIS A SOCIETATE GOERRESIANA INSTITUTI CONCILIO TRIDENTINO ILLUSTRANDO. / Dilecte Fili, salutem et apostolicam benedictionem. — Societatem Goerresianam promovendis inter catholicos Germaniae'. A ditto under the `191Í` of p. 365, which the parser reads as 10 July; the act is dated 22 July. The page also opens *Ubi accepimus* (`Sept. Ubi accepimus. - Ad R. P. D. Eduardum Likowski …`, dated 'die xxvi mensis Septembris MCMXI' at p. 566, 1911-09-26), whose row this table cannot hold: the key is the page, and the page is this act's. No shelf record carries the act.",
  },
  '1911:566': {
    printed: '????-10',
    date: '1911-10-05',
    indexLine: 'Oct. Quoniam satis. - Ad R. D. Aloysium Talamoni, in Se­ / minario Modoetiensi professorem, ob exemplar vo- / ummis « Sunto di Storia Politica, terza edizione » / Beatissimo Patri reverenter exhibitum',
    evidence: "The act's own dating formula reads 'Datum Romae, apud Sanctum Petrum, die v Octobris MCMXI, Pontificatus Nostri anno nono.' (AAS 3 (1911) 566, PDF page 566 of AAS-03-1911-ocr.pdf, read 2026-09-21) -- 1911-10-05; the volume opens it at p. 566, below the formula of *Ubi accepimus*, under 'V. / AD R. D. ALOYSIUM TALAMONI, IN SEMINARIO MODOETIENSI PROFESSOREM, OB EXEMPLAR VOLUMINIS \" SUNTO DI STORIA POLITICA, TERZA EDIZIONE \" BEATISSIMO PATRI REVERENTER EXHIBITUM. / Dilecte Fili, salutem et apostolicam benedictionem. — Quoniam satis comperuimus'. The index prints the month with no day under the `191Í` of p. 365: the formula supplies the day. No shelf record carries the act.",
  },
  '1911:567': {
    printed: '????-10-10',
    date: '1911-10-10',
    indexLine: '10 Gratias vobis. - Ad RR. PP. DD. Episcopos Helve­ / tiorum de rebus communiter significatis gratulando / rescribit',
    evidence: "The act's own dating formula reads 'Datum Romae, apud S. Petrum, die x mensis Octobris MCMXI, Pontificatus Nostri anno nono.' (AAS 3 (1911) 567, PDF page 567 of AAS-03-1911-ocr.pdf, read 2026-09-21) -- 1911-10-10; the volume opens it at p. 567 under 'AD RR. PP. DD. EPISCOPOS HELVETIORUM DE REBUS COMMUNITER SIGNIFICATIS GRATULANDO RESCRIBIT. / Venerabiles Fratres, salutem et apostolicam benedictionem. — Gratias vobis'. A ditto under the `191Í` of p. 365. No shelf record carries the act.",
  },
  '1911:654': {
    printed: '????-11',
    date: '1911-11-04',
    indexLine: 'Nov. Expleverunt desiderii. - Ad V. E. Marianum Card. Ram­ / polla, patronum piae societatis a S. Caecilia post / annum primum ex quo schola superior musicae / sacrae, ob eiusdem societatis sollertiam, Romae con­ / dita est',
    evidence: "The act's own dating formula reads 'Datum Romae apud S. Petrum, die iv Novembris MCMXI, Pontificatus Nostri anno nono.' (AAS 3 (1911) 655, PDF page 655 of AAS-03-1911-ocr.pdf, read 2026-09-21) -- 1911-11-04; the volume opens it at p. 654, below the end of the apostolic letter before it, under 'EPISTOLA / AD V. E. MARIANUM CARD. RAMPOLLA, PATRONUM PIAE SOCIETATIS A S. CAECILIA, POST ANNUM PRIMUM EX QUO SCHOLA SUPERIOR MUSICAE SACRAE OB EIUSDEM SOCIETATIS SOLLERTIAM ROMAE CONDITA EST. / Dilecte Fili Noster, salutem et apostolicam benedictionem — Expleverunt desiderii Nostri expectationem'. The index prints the month with no day under the `191Í` of p. 365: the formula supplies the day. No shelf record carries the act.",
  },
  // Phase 2b-iii-b, Task 9: the dates of the acts ACTA_PAGE_READINGS gives a page -- keyed
  // by that page -- where the index prints the month alone, the wrong month, or a ditto of
  // the wrong year, each against the act's own dating formula read in the store text on
  // 2026-09-21 (the reading's evidence quotes the page it opens on).
  '1909:7': {
    printed: '1908-01-29',
    date: '1908-06-29',
    indexLine: '1908 Ian. 29 Constitutio « Sapienti Consilio » / DE ROMANA CURIA.',
    evidence: "The constitution's own dating formula reads 'Datum Romae apud Sanctum Petrum, anno Incarnationis Dominicae millesimo "
      + "nongentesimo octavo, die festo Sanctorum Apostolorum Petri et Pauli, III Kalendas Iulias, Pontificatus Nostri anno quinto' "
      + "(AAS 1 (1909) 19, PDF page 19 of AAS-01-1909-ocr.pdf, read 2026-09-21) -- 29 June 1908, the fifth year of a pontificate begun "
      + "4 August 1903. The index prints `Ian. 29`, its `Iun.` set apart four lines below the entry's sub-items (fixture line 55); the "
      + 'shelf record is `mag:pius-x/sapienti-consilio-1908`, dated 1908-06-29.',
  },
  '1914:565': {
    printed: '1914-11',
    date: '1914-11-01',
    indexLine: '1914 Nov. Ad beatissimi Apostolorum Principis. - Ad venera­ / biles Fratres Patriarchas, Primates, Archiepiscopos, / '
      + 'Episcopos, aliosque locorum Ordinarios pacem et / communionem cum Apostolica Sede habentes . .',
    evidence: "The encyclical's own dating formula reads 'Datum Romae apud S. Petrum die festo Sanctorum omnium, i Novembris mcmxiv, "
      + "Pontificatus Nostri anno primo' (AAS 6 (1914) 581, PDF page 581 of AAS-06-1914-ocr.pdf, read 2026-09-21) -- 1 November 1914. "
      + 'The index prints the month with no day; the shelf record is `mag:benedictus-xv/ad-beatissimi-apostolorum-1914`, dated 1914-11-01.',
  },
  '1918:305': {
    printed: '1918-07',
    date: '1918-07-01',
    indexLine: 'Iul. Tribus abhinc annis. - Sodalium Ssmi Crucifixi ad / S. Marcelli novas constitutiones ratas habet. . .',
    evidence: "The motu proprio's own dating formula reads 'Datum Romae apud S. Petrum die i mensis iulii, in festo Pretiosissimi "
      + "Sanguinis D, N. I. C. MDCCCCXVIII, Pontificatus Nostri anno quarto' (AAS 10 (1918) 306, PDF page 306 of AAS-10-1918-ocr.pdf, "
      + 'read 2026-09-21) -- 1 July 1918. The index prints the month with no day. No shelf record carries the act.',
  },
  '1918:473': {
    printed: '1918-12',
    date: '1918-12-01',
    indexLine: '1918 Dec. Per quas publicae indicuntur preces pro conventu / de pace componenda .',
    evidence: "The encyclical's own dating formula reads 'Datum Romae apud S. Petrum die i mensis decembris MDCCCCXVIII, Pontificatus "
      + "Nostri anno quinto' (AAS 10 (1918) 474, PDF page 474 of AAS-10-1918-ocr.pdf, read 2026-09-21) -- 1 December 1918; its incipit, "
      + "which the index does not print, is *Quod iam diu* (p. 473). The index prints the month with no day; the shelf record is "
      + '`mag:benedictus-xv/quod-iam-diu-1918`, dated 1918-12-01.',
  },
  '1920:457': {
    printed: '1920-10',
    date: '1920-10-05',
    indexLine: 'Oct. Principi Apostolomtm Petro. - Ad Patriarchas, Prima­ / tes, Archiepiscopos, Episcopos aliosque locorum / '
      + 'Ordinarios, pacem et communionem cum Aposto­ / lica Sede habentes : de sancto Ephrem Syro, monaco / Edesseno, doctore Ecclesiae renuntiando ....',
    evidence: "The encyclical's own dating formula reads 'Datum Romae apud Sanctum Petrum die v mensis Octobris anno MDCGCCXX, "
      + "Pontificatus Nostri septimo' (AAS 12 (1920) 471, PDF page 471 of AAS-12-1920-ocr.pdf, read 2026-09-21; the OCR's `MDCGCCXX`) "
      + '-- 5 October 1920. The index prints the month with no day; the shelf record is `mag:benedictus-xv/principi-apostolorum-petro-1920`, '
      + 'dated 1920-10-05.',
  },
  '1920:553': {
    printed: '1920-12',
    date: '1920-12-01',
    indexLine: 'Dec. Annus iam plenus. - Ad Patriarchas, Primates, Archie­ / piscopos, Episcopos aliosque locorum Ordinarios, / '
      + 'pacem et communionem cum Apostolica Sede ha­ / bentes: de pueris ex bello egentioribus iterum / . adiuvandis .',
    evidence: "The encyclical's own dating formula reads 'Datum Romae apud Sanctum Petrum die i mensis Decembris anno MDCCCCXX, "
      + "Pontificatus Nostri septimo' (AAS 12 (1920) 556, PDF page 556 of AAS-12-1920-ocr.pdf, read 2026-09-21) -- 1 December 1920. "
      + 'The index prints the month with no day; the shelf record is `mag:benedictus-xv/annus-iam-plenus-1920`, dated 1920-12-01.',
  },
  '1923:137': {
    printed: '1923-07-15',
    date: '1922-07-15',
    indexLine: 'iulii 15 Romani Pontifices. - Aversana. De erectione in Colle­ / giatam ad honorem ecclesiae paroecialis Sancti Sosii / '
      + 'martyris in civitate « Erattamaggiore »',
    evidence: "The constitution's own dating formula reads 'Datum Romae apud Sanctum Petrum, anno Domini millesimo nongentesimo "
      + "vigesimo secundo, die decimaquinta mensis iulii, Pontificatus Nostri' … (AAS 15 (1923) 140, PDF page 140 of AAS-15-1923-ocr.pdf, "
      + "read 2026-09-21) -- 15 July 1922, printed in the fascicle of 5 April 1923 (p. 137, 'CONSTITUTIONES APOSTOLICAE / AVERSANA') "
      + "under a ditto of the index's `1923`. Dated 1923 it was held by the same-incipit guard beside `mag:pius-xi/romani-pontifices-1923` "
      + '(17 March 1923), a different act; no shelf record carries this one.',
  },
  '1923:141': {
    printed: '1923-07-16',
    date: '1922-07-16',
    indexLine: '16 Apostolica Sedes. - Aversana. Do erectione in Collegia­ / tam ad honorem ecclesiae paroecialis Beatae Mariae / '
      + 'Virginis Immaculatae in civitate « Erattamaggiore »',
    evidence: "The constitution's own dating formula reads 'Datum Romae apud Sanctum Petrum, anno Domini millesimo nongentesimo "
      + "vigesimo secundo, die decima sexta mensis iulii, Pontificatus Nostri anno primo' (AAS 15 (1923) 143, PDF page 143 of "
      + 'AAS-15-1923-ocr.pdf, read 2026-09-21) -- 16 July 1922, the first year of a pontificate begun 6 February 1922, printed in the '
      + "fascicle of 5 April 1923 under a ditto of the index's `1923`. No shelf record carries the act.",
  },
  '1923:193': {
    printed: '1923-08-20',
    date: '1923-04-20',
    indexLine: '1923 i apr. 20 Post datam. - De Ordinariorum facultatibus quinquen­ / nalibus',
    evidence: "The motu proprio's own dating formula reads 'Datum Romae apud Sanctum Petrum, die xx mensis aprilis anno MCMXXIII, "
      + "Pontificatus Nostri secundo' (AAS 15 (1923) 194, PDF page 194 of AAS-15-1923-ocr.pdf, read 2026-09-21) -- 20 April 1923. The "
      + 'index OCR sets the month as `i apr.`, which the parser reads as the incipit, and the entry takes August from the line before '
      + 'it; the shelf record is `mag:pius-xi/post-datam-1923`, dated 1923-04-20.',
  },
  // PR #80 (CodeRabbit, round 5): addresses whose dittos inherit a year or a month from the entry before a
  // dated index line the parser drops -- an OCR year (`1.957`) or a line whose text the OCR lost -- each read
  // against the volume's own dating note.
  '1957:67': {
    printed: '1956-12-19',
    date: '1957-01-19',
    indexLine: '» » 19 Ad Excmum Virum Selwyn Lloyd, C. B. E., T. D., Q. C, M. / P., Ministrum ab Exteris Negotiis Magnae Britanniae . . 67',
    evidence: "The volume's dating note to the address reads '* Die 19 Ianuarii mensis a. 1957.' (AAS 49 (1957) 67, PDF page 67 of "
      + "AAS-49-1957-ocr.pdf, read with pypdf on 2026-12-26) -- 19 January 1957. The index line before the entry, `1.957 Ian. 16 Docentibus atque alumnis Universitatis studiorum Ibero-Ame- / ricanae in Mexico 65` (aas-49-1957.txt l. 474), prints the year as `1.957`, which the parser does not read as a year: the line is dropped (reported, §3) and the dittos after it inherit the year 1956 (and, on the next line, December) from *Docentibus Sodalitatum pro Schola Catholica in Bavaria* (31 December 1956). CodeRabbit, PR #80.",
  },
  '1957:129': {
    printed: '1956-02-24',
    date: '1957-02-24',
    indexLine: '» Febr. 24 Summus Pontifex, coram praeclaris medicis, chirurgis atque / studiosis, quaesitis respondit de catholica doctrina quoad / '
      + 'änaesthesiam, a Societate Italica de anaesthesiologia pro\u00ad / positis 129',
    evidence: "The volume's dating note to the address reads '* Habita die 24 Februarii mensis, a. 1957.' (AAS 49 (1957) 129, PDF page 129 of "
      + "AAS-49-1957-ocr.pdf, read with pypdf on 2026-12-26) -- 24 February 1957. The index line before the entry, `1.957 Ian. 16 Docentibus atque alumnis Universitatis studiorum Ibero-Ame- / ricanae in Mexico 65` (aas-49-1957.txt l. 474), prints the year as `1.957`, which the parser does not read as a year: the line is dropped (reported, §3) and the dittos after it inherit the year 1956 (and, on the next line, December) from *Docentibus Sodalitatum pro Schola Catholica in Bavaria* (31 December 1956). "
      + "CodeRabbit, PR #80.",
  },
  // PR #83's review (CodeRabbit, 2026-12-26): the Benin-Uganda-Sudan journey of February 1993, whose first index line prints
  // no year, so that its dittos inherit 1992 from the journey listed before it; each read against the volume's own dating note.
  '1993:937': {
    printed: '1992-02-03',
    date: '1993-02-03',
    indexLine: 'Febr. 3 Cotonuae, ad episcopos habita 937',
    evidence: 'The volume\'s dating note to the address reads \'* Die 3 m. Februarii a. 1993.\' (AAS 85 (1993) 937, the store text ~/development/sources/AAS/txt/aas-85-1993.txt (its form-feed page 937), read 2026-12-26, l. 45694) -- 3 February 1993. The index opens the journey\'s list, under `Ex HABITIS DUM SUMMUS PONTIFEX AFRICAM OCCIDENTALEM ET ORIENTALEM / PERAGRAT DELECTAE ALLOCUTIONES` (aas-85-1993.txt ll. 397-399), with `Febr. 3 Cotonuae, ad episcopos habita 937` (l. 402), printing no year: the line and its dittos inherit 1992 from the journey listed before it (Santo Domingo, October 1992, ll. 387-392). CodeRabbit, PR #83.',
  },
  '1993:943': {
    printed: '1992-02-03',
    date: '1993-02-08',
    indexLine: '» Kampalae, ad nationum oratores habita 943',
    evidence: 'The volume\'s dating note to the address reads \'* Die 8 m. Februarii a. 1993.\' (AAS 85 (1993) 943, the store text ~/development/sources/AAS/txt/aas-85-1993.txt (its form-feed page 943), read 2026-12-26, l. 45999) -- 8 February 1993. The index opens the journey\'s list, under `Ex HABITIS DUM SUMMUS PONTIFEX AFRICAM OCCIDENTALEM ET ORIENTALEM / PERAGRAT DELECTAE ALLOCUTIONES` (aas-85-1993.txt ll. 397-399), with `Febr. 3 Cotonuae, ad episcopos habita 937` (l. 402), printing no year: the line and its dittos inherit 1992 from the journey listed before it (Santo Domingo, October 1992, ll. 387-392), and this line, printing no day (l. 403), Cotonou\'s day 3 as well. CodeRabbit, PR #83.',
  },
  '1993:947': {
    printed: '1992-02-09',
    date: '1993-02-09',
    indexLine: '» 9 Kampalae, ad sodales Secretariae Synodi pro Africa habita . . 947',
    evidence: 'The volume\'s dating note to the address reads \'* Die 9 m. Februarii a. 1993.\' (AAS 85 (1993) 947, the store text ~/development/sources/AAS/txt/aas-85-1993.txt (its form-feed page 947), read 2026-12-26, l. 46200) -- 9 February 1993. The index opens the journey\'s list, under `Ex HABITIS DUM SUMMUS PONTIFEX AFRICAM OCCIDENTALEM ET ORIENTALEM / PERAGRAT DELECTAE ALLOCUTIONES` (aas-85-1993.txt ll. 397-399), with `Febr. 3 Cotonuae, ad episcopos habita 937` (l. 402), printing no year: the line and its dittos inherit 1992 from the journey listed before it (Santo Domingo, October 1992, ll. 387-392). CodeRabbit, PR #83.',
  },
  '1993:956': {
    printed: '1992-02-10',
    date: '1993-02-10',
    indexLine: '» 10 Khartumiae, ad Reipublicae praesidem habita 956',
    evidence: 'The volume\'s dating note to the address reads \'* Die 10 m. Februarii a. 1993.\' (AAS 85 (1993) 956, the store text ~/development/sources/AAS/txt/aas-85-1993.txt (its form-feed page 956), read 2026-12-26, l. 46701) -- 10 February 1993. The index opens the journey\'s list, under `Ex HABITIS DUM SUMMUS PONTIFEX AFRICAM OCCIDENTALEM ET ORIENTALEM / PERAGRAT DELECTAE ALLOCUTIONES` (aas-85-1993.txt ll. 397-399), with `Febr. 3 Cotonuae, ad episcopos habita 937` (l. 402), printing no year: the line and its dittos inherit 1992 from the journey listed before it (Santo Domingo, October 1992, ll. 387-392). CodeRabbit, PR #83.',
  },
  '1993:959': {
    printed: '1992-02',
    date: '1993-02-10',
    indexLine: '» » Khartumiae, ad Christifideles congregatos habita .... . 959',
    evidence: 'The volume\'s dating note to the address reads \'* Die 10 m. Februarii a. 1993\' (AAS 85 (1993) 959, the store text ~/development/sources/AAS/txt/aas-85-1993.txt (its form-feed page 959), read 2026-12-26, l. 46861) -- 10 February 1993. The index opens the journey\'s list, under `Ex HABITIS DUM SUMMUS PONTIFEX AFRICAM OCCIDENTALEM ET ORIENTALEM / PERAGRAT DELECTAE ALLOCUTIONES` (aas-85-1993.txt ll. 397-399), with `Febr. 3 Cotonuae, ad episcopos habita 937` (l. 402), printing no year: the line and its dittos inherit 1992 from the journey listed before it (Santo Domingo, October 1992, ll. 387-392). CodeRabbit, PR #83.',
  },
  '1986:302': {
    printed: '1985-10-17',
    date: '1985-11-17',
    indexLine: '» » 17 Ob decretos Pio a S. Aloisio, M. Teresiae a Iesu et Rebeccae / 302',
    evidence: "The volume's dating note to the homily reads '* Die 17 m. Novembris a. 1985.' (AAS 78 (1986), the act opening at p. 302, AAS-78-1986-ocr.pdf, "
      + "read with pypdf on 2026-12-26) -- 17 November 1985. The index line before it, `» Nov. 5 331` (aas-78-1986.txt l. 256; for the homily `» Nov. 235`, l. 181), prints the new month with a page and no text the OCR kept, so the parser opens no entry there (reported, §3) and the dittos after it inherit October from the entry before. CodeRabbit, PR #80.",
  },
  '1986:335': {
    printed: '1985-10-07',
    date: '1985-11-07',
    indexLine: '» » 7 Ad Exc.mum virum Eldon Pattyson Black, Canadae apud Se- / 335',
    evidence: "The volume's dating note to the address reads '* Die 7 m. Novembris a. 1985.' (AAS 78 (1986), the act opening at p. 335, AAS-78-1986-ocr.pdf, "
      + "read with pypdf on 2026-12-26) -- 7 November 1985. The index line before it, `» Nov. 5 331` (aas-78-1986.txt l. 256; for the homily `» Nov. 235`, l. 181), prints the new month with a page and no text the OCR kept, so the parser opens no entry there (reported, §3) and the dittos after it inherit October from the entry before. CodeRabbit, PR #80.",
  },
  '1986:342': {
    printed: '1985-10-09',
    date: '1985-11-09',
    indexLine: '» » 9 Ad eos qui plenario coetui Pont. Commissionis «Iustitia et / 342',
    evidence: "The volume's dating note to the address reads '* Die 9 m. Novembris a. 1985.' (AAS 78 (1986), the act opening at p. 342, AAS-78-1986-ocr.pdf, "
      + "read with pypdf on 2026-12-26) -- 9 November 1985. The index line before it, `» Nov. 5 331` (aas-78-1986.txt l. 256; for the homily `» Nov. 235`, l. 181), prints the new month with a page and no text the OCR kept, so the parser opens no entry there (reported, §3) and the dittos after it inherit October from the entry before. CodeRabbit, PR #80.",
  },
  '1986:346': {
    printed: '1985-10-09',
    date: '1985-11-09',
    indexLine: '» Ad sodales Societatis Iesu qui Universitates et alia academica / 346',
    evidence: "The volume's dating note to the address reads '* Die 9 m. Novembris a. 1980. (the OCR's `1980` for 1985)' (AAS 78 (1986), the act opening at p. 346, AAS-78-1986-ocr.pdf, "
      + "read with pypdf on 2026-12-26) -- 9 November 1985. The index line before it, `» Nov. 5 331` (aas-78-1986.txt l. 256; for the homily `» Nov. 235`, l. 181), prints the new month with a page and no text the OCR kept, so the parser opens no entry there (reported, §3) and the dittos after it inherit October from the entry before. CodeRabbit, PR #80.",
  },
  '1986:362': {
    printed: '1985-10-16',
    date: '1985-11-16',
    indexLine: '» » 16 Ad Exc.mum virum Gundisalvum Puente Ojea, apud Sedem / 362',
    evidence: "The volume's dating note to the address reads '* Die 16 m. Novembris a. 1985.' (AAS 78 (1986), the act opening at p. 362, AAS-78-1986-ocr.pdf, "
      + "read with pypdf on 2026-12-26) -- 16 November 1985. The index line before it, `» Nov. 5 331` (aas-78-1986.txt l. 256; for the homily `» Nov. 235`, l. 181), prints the new month with a page and no text the OCR kept, so the parser opens no entry there (reported, §3) and the dittos after it inherit October from the entry before. CodeRabbit, PR #80.",
  },
  '1986:423': {
    printed: '1985-10-22',
    date: '1985-11-22',
    indexLine: '» 22 Ad eos qui conventui de re oeconomica in mundo huius temporis / 423',
    evidence: "The volume's dating note to the address reads '* Die 22 m. Novembris a. 1985.' (AAS 78 (1986), the act opening at p. 423, AAS-78-1986-ocr.pdf, "
      + "read with pypdf on 2026-12-26) -- 22 November 1985. The index line before it, `» Nov. 5 331` (aas-78-1986.txt l. 256; for the homily `» Nov. 235`, l. 181), prints the new month with a page and no text the OCR kept, so the parser opens no entry there (reported, §3) and the dittos after it inherit October from the entry before. CodeRabbit, PR #80.",
  },
  '1986:426': {
    printed: '1985-10-24',
    date: '1985-11-24',
    indexLine: '» » 24 Ineunte secundo extraordinario coetu Synodi episcoporum, / viginti post annos quam Concilium Vaticanum II est con- / 426',
    evidence: "The volume's dating note to the address reads '* Die 24 m. Novembris a. 1985.' (AAS 78 (1986), the act opening at p. 426, AAS-78-1986-ocr.pdf, "
      + "read with pypdf on 2026-12-26) -- 24 November 1985. The index line before it, `» Nov. 5 331` (aas-78-1986.txt l. 256; for the homily `» Nov. 235`, l. 181), prints the new month with a page and no text the OCR kept, so the parser opens no entry there (reported, §3) and the dittos after it inherit October from the entry before. CodeRabbit, PR #80.",
  },
  // The deferred addresses, ruling 3 (owner, 2026-12-26): the address entries the index dates to the
  // month only, or prints without a readable year, dated from the act itself, read in the store on
  // 2026-12-26 (the volume text ~/development/sources/AAS/txt where it has the volume, the volume PDF
  // through pdftotext otherwise; line numbers are the extraction's, on the act's page). A date only
  // vatican.va gives is applied citing it, as 1919:111 and 1945:33, and listed in issue #81 part 2
  // (1913:147, 1967:960). The two rows marked `chain` (1963:89, 1963:671) confirm the year of their
  // whole ditto chain (match.ts correctedEntries). Then the index's wrong months the store exposed:
  // AAS 75-I (1983), the June journey to Poland under `1983 Ian. 20`; AAS 80 (1988), the March chain
  // after the fused 1296 and the June chain after the Reagan address's broken second line.
  "1911:655": {
    printed: "????-11",
    date: "1911-11-29",
    indexLine: "Vi ringrazio. - Habita occasione impositionis bireti / novis Cardinalibus",
    evidence: "AAS 3 (1911) 655, aas-03-1911.txt (form-feed page 655), read 2026-12-26, ll. 15-17 'ALLOCUTIO / HABITA OCCASIONE IMPOSITIONIS B FRETI NOVIS CARDINALIBUS / DIE XXIX NOVEMBRIS MCMXI.' (the OCR's `B FRETI` for BIRETI), l. 18 'Vi ringrazio, Signor Cardinale' -- 29 November 1911. The index prints the month only, under a year column the parser cannot read (`????-11`).",
  },
  "1915:33": {
    printed: "1915-01",
    date: "1915-01-22",
    indexLine: "1915 Ian. Convocare vos. - Habita in Consistorio ..... 33",
    evidence: "AAS 7 (1915) 33, aas-07-1915.txt (form-feed page 33), read 2026-12-26, ll. 5-6 'ALLOCUTIO / HABITA IN CONSISTORIO DIEI 22 IANUARII 1915', l. 8 'Convocare vos hodierno die visum est Nobis' -- 22 January 1915. The index prints the month only.",
  },
  "1915:509": {
    printed: "1915-12",
    date: "1915-12-06",
    indexLine: "Dec. Nostis profecto. - Habita in Consistorio . . . . . 509",
    evidence: "AAS 7 (1915) 509, aas-07-1915.txt (form-feed page 509), read 2026-12-26, ll. 5-12 'SACRUM CONSISTORIUM / … / Die 6 decembris 1915 in palatio apostolico Vaticano habitum est / Consistorium secretum, cuius Acta ex ordine referuntur: / i. - ALLOCUTIO SS. D. N. BENEDICTI PP. XV / … / Nostis profecto quaenam obstiterint caussae' -- 6 December 1915 (l. 1 is the fascicle's date, 9 December). The index prints the month only.",
  },
  "1916:95": {
    printed: "1916-03",
    date: "1916-03-06",
    indexLine: "1916 Mart. Al vescovo. - Ad divini verbi per Quadragesimam in / Urbe praecones.",
    evidence: "AAS 8 (1916) 95, aas-08-1916.txt (form-feed page 95), read 2026-12-26, ll. 14-17 'SERMO / HABITUS DIE VI MARTII AD DIVINI VERBI PER QUADRAGESIMALI IN URBE / PRAECONES. / Al Vescovo che, secondo un lodevole costume' -- 6 March, of the volume's year 1916. The index prints the month only.",
  },
  "1916:465": {
    printed: "1916-12",
    date: "1916-12-04",
    indexLine: "1916 Dec. Quandoquidem. - Habita in Consistorio.",
    evidence: "AAS 8 (1916) 465, aas-08-1916.txt (form-feed page 465), read 2026-12-26, ll. 5-12 'SACRUM CONSISTORIUM / … / Die 4 decembris 1916 in palatio apostolico Vaticano habitum est / Consistorium secretum, cuius Acta ex ordine referuntur: / i. - ALLOCUTIO SS. D. N. BENEDICTI PP. XV / … / Quandoquidem quae huic Apostolicae Sedi' -- 4 December 1916 (l. 1 is the fascicle's date, 9 December). The index prints the month only.",
  },
  "1920:223": {
    printed: "1920-05",
    date: "1920-05-13",
    indexLine: "In solemni canonizatione Bb. Gabrielis a Virgine per­ / dolente et Margaritae Mariae Alacoque, habita in / Basilica Vaticana, die 13 maii 1920, festo Ascen­ / sionis Domini........ / Homilia Sanctissimi Domini Nostri 223",
    evidence: "AAS 12 (1920) 222-223, aas-12-1920.txt, read 2026-12-26: form-feed page 222 (its running head OCR'd `322`) ll. 2-5 'IN SOLEMNI CANONIZATIONE / BB. GABRIELIS A VIRGINE PERDOLENTE ET MARGARITAE MARIAE ALACOQUE, / HABITA IN BASILICA VATICANA, DIE XIII MAII MCMXX, FESTO ASCENSIONIS / DOMINI.'; the homily p. 223 ll. 2-4 'HOMILIA SANCTISSIMI DOMINI NOSTRI / VENERABILES FRATRES, DILECTI FILII, / Triumphalem recolentibus hodierno die reditum Iesu Do-' -- 13 May 1920. The index prints the month only.",
  },
  "1921:93": {
    printed: "1921-02",
    date: "1921-02-07",
    indexLine: "Febr. È bello il nome. - Ad parochos et ad quadragesimae / in Urbe concionatores",
    evidence: "AAS 13 (1921) 93, aas-13-1921.txt (form-feed page 93), read 2026-12-26, ll. 2-5 'SERMO / AD PAROCHOS ET AD QUADRAGESIMALIS IN URBE CONCIONATORES / (VII februarii MCMXXI) / E bello il nome di «uomini di Dio»' -- 7 February 1921. The index prints the month only.",
  },
  "1948:144": {
    printed: "????-04-05",
    date: "1948-04-05",
    indexLine: "194S Apr. 5 Ad christifideles Romae coadunatos ad beatificationem Fratris Be­ / nildi celebrandam 144",
    evidence: "AAS 40 (1948) 144, PDF page 144 of AAS-40-1948-ocr.pdf, read 2026-12-26, pdftotext l. 27 '… celebrandam*' (the heading's mark), l. 33 '* H a b i t a d i e 5 A p r i l i s m e n s i s a. 1 9 4 8 .' -- 5 April 1948. The index's year `194S` is broken (`????-04-05`); the day and month are the index's.",
  },
  "1949:218": {
    printed: "1949-05",
    date: "1949-05-06",
    indexLine: "Maii Ad novum Legatum Reipublicae Panamensis 218",
    evidence: "AAS 41 (1949) 218, PDF page 218 of AAS-41-1949-ocr.pdf, read 2026-12-26, pdftotext l. 29 'Ad Excmum Virum Ramon Arias Feraud, Panamensis Reipublicae Legatum … litteras publicas porrigentem*', l. 38 '* Habita die 6 Maii mensis a. 1949.' -- 6 May 1949. The index prints the month only.",
  },
  "1949:283": {
    printed: "1949-05",
    date: "1949-05-07",
    indexLine: "» Ad Delegatos Sodalitatis, cui nomen « Union Internationale des As­ / sociations Patronales Catholiques », ob nonum Conventum inter­ / nationalem Romae coadunatos 283",
    evidence: "AAS 41 (1949) 283, PDF page 283 of AAS-41-1949-ocr.pdf, read 2026-12-26, pdftotext l. 36 '* Habita die 7 Maii mensis a. 1949.' -- 7 May 1949. The index prints the month only.",
  },
  "1949:547": {
    printed: "1949-09",
    date: "1949-09-11",
    indexLine: "» Sept. U Sociis Unionis sodalitatum cui nomen « Mouvement Ouvrier Chré­ / tien de Belgique », ad S. Sedem peregrinantibus ... . . 547",
    evidence: "AAS 41 (1949) 547, PDF page 547 of AAS-41-1949-ocr.pdf, read 2026-12-26, pdftotext l. 30 'de Belgique », ad S. Sedem peregrinantium. *', l. 34 '* Habita die 11 Septembris mensis a. 1948.' -- the footnote prints 1948, the index (volume 1949, `Sept.`) and vatican.va ('Aux membres du Mouvement ouvrier chrétien de Belgique', 11 septembre 1949) 1949: the day is common to all three, the year disputed. The entry is held all the same (ACTA_HOLDS '1949:547', issue #81 part 1); this row gives it the day.",
  },
  // Issue #81 part 1, settled by a third source (2026-12-27): John Paul I's possession of the Lateran, and the
  // Warsaw Mass of Benedict XVI. Each row replaces the hold that waited for that source (ACTA_HOLDS).
  "1978:747": {
    printed: "1978-09-13",
    date: "1978-09-23",
    indexLine: "» » 13 In Lateranensi Basilica, die quo eiusdem possessionem cepit, / Romanae dioecesis Episcopus . 747",
    evidence: "AAS 70 (1978) 744-745, PDF pages 744-745 of AAS-70-1978-ocr.pdf, read 2026-12-27: before the narrative the volume prints the Notification of the Master of Pontifical Ceremonies that announced the day (pdftotext -layout p. 744: 'Denique, quod spectaret ad possessionem, a Summo Pontifice capiendam, / Archibasilicae Patriarchalis Sanctissimi Salvatoris, Magister Caeremonia- / rum Pontificalium hanc Notificationem edendam mittendamque curavit: / Il Santo Padre Giovanni Paolo I, in occasione della presa di posses- / so della sua Cattedra di Vescovo di Roma, il 23 settembre p. v., alle ore / 18, presiederà alla Cappella Papale, celebrata nell'arcibasilica patriar- / cale di S. Giovanni in Laterano.'; p. 745: 'Città del Vaticano, 16 Settembre 1978. / Per mandato del Santo Padre / Virgilio Noè'). The narrative that follows opens 'Statuto die 13 m. septembris' -- 'on the appointed day', which a notice of 16 September appoints as the 23rd: the `13` (and the index's, taken from it) is a misprint for 23. The source beyond the AAS (owner, 2026-12-27): vatican.va dates the homily 'Patriarchal Archbasilica of St John Lateran / Saturday, 23 September 1978' (https://www.vatican.va/content/john-paul-i/en/homilies/documents/hf_jp-i_hom_23091978.html, read 2026-12-27), and the Pope's Angelus of the next day says 'Yesterday afternoon I went to St. John Lateran' ('Sunday, 24 September 1978', https://www.vatican.va/content/john-paul-i/en/angelus/documents/hf_jp-i_ang_24091978.html, read 2026-12-27).",
  },
  "1978:746": {
    printed: "1978-09-13",
    date: "1978-09-23",
    indexLine: "» » 13 Ad Romanae Civitatis supremum Moderatorem 747",
    evidence: "AAS 70 (1978) 746 (the index prints 747; ACTA_PAGE_CORRECTIONS): John Paul I's greeting to the Mayor of Rome at the Capitol, on his way to the Lateran the same day, which the narrative dates with the homily ('Statuto die 13 m. septembris', p. 745). The day is the Lateran possession's, 23 September 1978, by the Notification the volume prints at pp. 744-745 (ACTA_INDEX_CORRECTIONS '1978:747'); vatican.va dates the address 23 September 1978 ('Al sindaco di Roma', https://www.vatican.va/content/john-paul-i/it/speeches/documents/hf_jp-i_spe_23091978_rome-mayor.html, read 2026-12-26), and the homily of that day names the greeting: 'A few moments ago, Professor Argan, Syndic of Rome, made me a courteous address of greetings and good wishes' (https://www.vatican.va/content/john-paul-i/en/homilies/documents/hf_jp-i_hom_23091978.html, read 2026-12-27).",
  },
  "2006:465": {
    printed: "2006-05-25",
    date: "2006-05-26",
    indexLine: "2006 Maii 25 In eucaristica celebratione apud Varsaviensem aream vulgo / Pilsudski ................. 465",
    evidence: "AAS 98 (2006) 465: the index (aas-indice-2006.txt ll. 418-419) and the act's footnote print 25 May 2006 (giugno-2006.pdf, p. 465, pdftotext -layout ll. 1687-1689 'I / In eucharistica celebratione apud Varsaviensem aream vulgo Piłsudski.*', l. 1706 '* Die 25 Maii 2006.'). The Mass was on the Pope's second day in Poland, Friday 26 May 2006: vatican.va dates it 26 May ('Celebrazione eucaristica in Piazza Piłsudski, Varsavia', hf_ben-xvi_hom_20060526_varsavia, read 2026-12-26), and its journey page gives 25 May to the arrival at Okęcie, the clergy at St John's Cathedral and the ecumenical meeting, 26 May to 'Santa Messa nella Piazza Piłsudski' and Jasna Góra (https://www.vatican.va/content/benedict-xvi/it/travels/2006/outside/documents/polonia.html); the Associated Press, WARSAW, published May 26, 2006: 'About 270,000 people on Friday attended a Mass by Pope Benedict XVI' (https://www.foxnews.com/story/270000-attend-mass-by-pope-benedict-xvi), and the Voice of America, 26 May 2006: 'On his second day in Poland, Pope Benedict XVI celebrated morning mass in Warsaw under pouring rain' (https://www.voanews.com/a/a-13-2006-05-26-voa40/327431.html); all read 2026-12-27. The footnote's `25` is the journey's first day (the volume's heading: 'per Poloniam a die 25 ad diem 28 mensis Maii').",
  },
  "1955:551": {
    printed: "1955-07",
    date: "1955-07-26",
    indexLine: "Iulii » Dirigentibus ac Sociis Sodalitatis ab Actione Catholica Belgicae, / « Jeunesse Indépendante Catholique Féminine » nuncupatae, / XXV annos ab eadem Sodalitate instituta celebrantibus, / Romae peregrinationis causa coadunatis 551",
    evidence: "AAS 47 (1955) 551, PDF page 551 of AAS-47-1955-ocr.pdf, read 2026-12-26, pdftotext ll. 32-35 'ALLOCUTIO / Dirigentibus ac Sociis Sodalitatis ab Actione Catholica Belgicae, « Jvanesse Indépendante Catholique Féminine » nuncupatae, … causa coadunatis*', l. 38 (the footnote run into the text by the extraction) '* H a b i t a d i e 26 I u l i i m e n s i s a. 1955' -- 26 July 1955. The index prints the month only.",
  },
  "1955:601": {
    printed: "1955-08",
    date: "1955-08-26",
    indexLine: "Aug. » Iis quae interfuerunt Conventui internationali e Dirigentibus / catholicis puellarum, quae « guides » vulgo appellantur, Ro­ / mae habito 601",
    evidence: "AAS 47 (1955) 601, PDF page 601 of AAS-47-1955-ocr.pdf, read 2026-12-26, pdftotext l. 33 'puellarum, quae « guides » vulgo appellantur, Romae habito. *', l. 36 '* D i e 26 A u g u s t i m e n s i s a. 1955.' -- 26 August 1955. The index prints the month only.",
  },
  "1958:282": {
    printed: "1958-04",
    date: "1958-04-11",
    indexLine: "» » n Iis qui interfuerunt Conventui studiorum de Monachatu virorum / Orientalium, Romae habito . 282",
    evidence: "AAS 50 (1958) 282, PDF page 282 of AAS-50-1958-ocr.pdf, read 2026-12-26, pdftotext l. 14 'lis qui interfuerunt Conventui studiorum de Monachatu virorum Orientalium, Romae habito. *', l. 31 '* Habita die 11 Aprilis mensis a. 1958.' -- 11 April 1958. The index's day is the OCR's `n` (month only).",
  },
  "1961:728": {
    printed: "1961-11",
    date: "1961-11-07",
    indexLine: "» » Concilio Oecumenico Vaticano II apparando: Beatissimi / Patris spes et vota 728",
    evidence: "AAS 53 (1961) 728, PDF page 728 of AAS-53-1961-ocr.pdf, read 2026-12-26, pdftotext l. 13 'Habita in secunda plenaria Sessione Commissionis Centralis Concilio Oecumenico Vaticano H apparando: Beatissimi Patris spes et vota. *', l. 37 '* Die 7 Novembris mensis a. 1961.' -- 7 November 1961. The index prints the month only.",
  },
  "1962:786": {
    printed: "1962-10",
    date: "1962-10-11",
    indexLine: ")) » il Ad S. Concilii Patres, ineunte PRIMA CONCILII SESSIONE .... 786",
    evidence: "AAS 54 (1962) 785-786, PDF pages 785-786 of AAS-54-1962-ocr.pdf, read 2026-12-26, pdftotext: p. 785 ll. 22-34 'ACTA IOANNIS PP. XXIII / CONCILIUM OECUMENICUM VATICANUM II / SOLLEMNITER / INCHOATUR / Feria quinta, die xi Octobris anno m c m l x i i , Maternitatis Beatae Mariae / Virginis festo'; p. 786 ll. 14-21 'habita est haec / SUMMI PONTIFICIS ALLOCUTIO / Venerabiles / Fratres, / Gaudet Mater Ecclesia' -- 11 October 1962. The index's day is the OCR's `il` (month only). The row applies to the Allocutiones line alone (the other entry at the key, under *Concilium Vaticanum II (ritus)*, prints `1962 Oct. 11` and is held as OCR-damaged).",
  },
  "1966:649": {
    printed: "1966-07",
    date: "1966-07-11",
    indexLine: "» » il Iis qui interfuerunt Coetui v. d. « Simposio » a theologis doctisque / viris habito de originali peccato 649",
    evidence: "AAS 58 (1966) 649, PDF page 649 of AAS-58-1966-ocr.pdf, read 2026-12-26, pdftotext l. 31 '… habito de originali peccato. *', l. 37 '* Die 11 mensis iulii a. 1966.' -- 11 July 1966. The index's day is the OCR's `il` (month only).",
  },
  "1967:404": {
    printed: "1967-04",
    date: "1967-04-07",
    indexLine: "» » T Ad Excmos Praesules e Coetu Italicorum Episcoporum, qui Romae / secundo post exactam Oecumenicam Synodum Conventui inter­ / fuerunt 404",
    evidence: "AAS 59 (1967) 404, PDF page 404 of AAS-59-1967-ocr.pdf, read 2026-12-26, pdftotext l. 31 'secundo post exactam Oecumenicam Synodum Conventui interfuerunt. *', l. 50 '* Die 7 mensis aprilis a. 1967.' -- 7 April 1967. The index's day is the OCR's `T` (month only).",
  },
  "1967:513": {
    printed: "1967-05",
    date: "1967-05-10",
    indexLine: "» » IO Christifidelibus in Petriana Basilica coram admissis 513",
    evidence: "AAS 59 (1967) 513, PDF page 513 of AAS-59-1967-ocr.pdf, read 2026-12-26, pdftotext l. 6 'Christifidelibus in Petriana Basilica coram admissis. *', l. 36 '* Die .10 mensis maii a. 1967.' -- 10 May 1967. The index's day is the OCR's `IO` (month only).",
  },
  "1971:745": {
    printed: "1971-09",
    date: "1971-09-08",
    indexLine: "» Sept. S Ad Benedictinos monachos, in Sublacensi sacro Specu, quo / Summus Pontifex, proximo iam die Episcopalis Synodi / ineundae, peregrinatus est . 745",
    evidence: "AAS 63 (1971) 745, PDF page 745 of AAS-63-1971-ocr.pdf, read 2026-12-26, pdftotext l. 35 '… Pontifex, proximo iam die Episcopalis Synodi ineundae, peregrinatus est.*', l. 45 '* Die 8 mensis septembris a. 1971.' -- 8 September 1971. The index's day is the OCR's `S` (month only); the entry is one of the 75 of `XÍII - ALLOCUTIONES` (the deferred addresses, ruling 1).",
  },
  "1974:192": {
    printed: "1974-02",
    date: "1974-02-01",
    indexLine: "» Febr. i Iis qui interfuerunt legumlatorum Coetui « Euro-Africano » Ro­ / mae celebrato 192",
    evidence: "AAS 66 (1974) 192, PDF page 192 of AAS-66-1974-ocr.pdf, read 2026-12-26, pdftotext l. 18 'Iis qui interfuerunt legumlatorum Coetui « Euro-Africano » Romae celebrato. *', l. 39 '* Die 1 mensis februarii a. 1974.' -- 1 February 1974. The index's day is the OCR's `i` (month only).",
  },
  "1976:201": {
    printed: "1976-02",
    date: "1976-02-02",
    indexLine: "» Febr. antiquum morem traditi sunt 201",
    evidence: "AAS 68 (1976) 201, PDF page 201 of AAS-68-1976-ocr.pdf, read 2026-12-26, pdftotext l. 19 'In festo Praesentationis Domini, cum cerei, more antiquitus tradito, Beatissimo Patri oblati sunt. *', l. 31 '* Die 2 mensis februarii a. 1976.' -- 2 February 1976. The index prints the month only (its day lost to the line before).",
  },
  "1976:265": {
    printed: "1976-04",
    date: "1976-04-15",
    indexLine: "» Apr. Domini 265",
    evidence: "AAS 68 (1976) 265, PDF page 265 of AAS-68-1976-ocr.pdf, read 2026-12-26, pdftotext l. 7 'Domini », Beatissimo Patre Sacrum peragente. *', l. 31 '* Die 15 mensis aprilis a. 1976.' -- 15 April 1976. The index prints the month only.",
  },
  "1976:126": {
    printed: "1976-12",
    date: "1975-12-20",
    indexLine: "» » Romanae Civitatis magistro et administrorum coetui, Anno Sacri / Iubilaei ad finem vertente 126",
    evidence: "AAS 68 (1976) 126, PDF page 126 of AAS-68-1976-ocr.pdf, read 2026-12-26, pdftotext l. 6 'Romanae Civitatis magistro et Administratorum Coetui, Anno Sacro Iubilaei ad finem vertente. *', l. 34 (the footnote run into the text by the extraction) '* Die 20 mensis decembris a. 1975.' -- 20 December 1975, the Holy Year's end; the index's ditto reads December of 1976.",
  },
  "1976:458": {
    printed: "1976-06",
    date: "1976-06-11",
    indexLine: "» » il Flandrensibus Viris a Secretis operariorum Consociationum Bel­ / gicae nationis, Romae studii causa degentibus 458",
    evidence: "AAS 68 (1976) 458, PDF page 458 of AAS-68-1976-ocr.pdf, read 2026-12-26, pdftotext l. 14 'Flandrensihus Viris a Secretis operariorum consociationum Belgicae nationis, Romae studii causa degentibus.*', l. 31 '* Die 11 mensis iunii a. 1976.' -- 11 June 1976. The index's day is the OCR's `il` (month only).",
  },
  "1977:575": {
    printed: "1977-06",
    date: "1977-06-04",
    indexLine: "» » Ad sacros Praesules ineridianae Gallicae regionis, occasione visi- / 575",
    evidence: "AAS 69 (1977) 575, PDF page 575 of AAS-69-1977-ocr.pdf, read 2026-12-26, pdftotext l. 8 'Ad sacros Praesules meridianae Galliae Regionis, occasione ipsorum visitationis « Ad limina » coram admissos.*', l. 40 '* Die 4 m. iunii a. 1977.' -- 4 June 1977. The index prints the month only.",
  },
  "1978:111": {
    printed: "1977-12",
    date: "1977-12-03",
    indexLine: "» » Ad Nicolaum Parsberg Sigurdsson, Islandiae apud Sedem Apo­ / stolicam Legatum 111",
    evidence: "AAS 70 (1978) 111, PDF page 111 of AAS-70-1978-ocr.pdf, read 2026-12-26, pdftotext l. 9 '… Pontifici tradentem.*', l. 40 '* Die 3 m. decembris a. 1977.' -- 3 December 1977. The index prints the month only.",
  },
  "1978:112": {
    printed: "1977-12",
    date: "1977-12-03",
    indexLine: "» » » Ad Salah Omar Al-Ali, Reipublicae Iraquianae apud Sedem Apo­ / stolicam Legatum 112",
    evidence: "AAS 70 (1978) 112, PDF page 112 of AAS-70-1978-ocr.pdf, read 2026-12-26, pdftotext l. 7 'Ad Exc.um Virum Salali Omar Al-AIi, Reipublicae Iraquianae apud Sedem Apostolicam Legatum, demandati muneris testes Litteras Summo Pontifici tradentem.*', l. 34 '* Die 3 m. decembris a. 1977.' -- 3 December 1977. The index prints the month only.",
  },
  "1980:297": {
    printed: "1980-03",
    date: "1980-03-21",
    indexLine: "» » Ad Exc.mum Virum Ioannem Bernardum Moli, apud Sanctam / Sedem Ugandae Legatum constitutum, crediti sibi muneris / testes Litteras Summo Pontifici tradentem 297",
    evidence: "AAS 72 (1980) 297, PDF page 297 of AAS-72-1980-ocr.pdf, read 2026-12-26, pdftotext l. 15 '… Pontifici tradentem.*', l. 42 '* Die 21 m. Martii a. 1980.' -- 21 March 1980. The index prints the month only.",
  },
  "1985:642": {
    printed: "1985-01",
    date: "1985-01-11",
    indexLine: "» » II Ad Exc.mum Virum Joung Hoon Kang, Coreae apud Sedem / Apostolicam constitutum Legatum 642",
    evidence: "AAS 77 (1985) 642, PDF page 642 of AAS-77-1985-ocr.pdf, read 2026-12-26, pdftotext l. 11 'constitutum Legatum.*', l. 35 '* Die 11 m. Ianuarii a. 1985.' -- 11 January 1985. The index's day is the OCR's `II` (month only).",
  },
  "1986:409": {
    printed: "1985-10",
    date: "1985-10-28",
    indexLine: "» » Ad eos qui mutuas relationes fovent inter Catholicos et Iudaeos, / XX anno elapso a promulgata declaratione «Nostra aetate» 409",
    evidence: "AAS 78 (1986) 409, PDF page 409 of AAS-78-1986-ocr.pdf, read 2026-12-26, pdftotext l. 19 'habita.*', l. 39 '* Die 28 m. Octobris a. 1985.' -- 28 October 1985. The index prints the month only.",
  },
  "1986:356": {
    printed: "1985-10",
    date: "1985-11-14",
    indexLine: "» » Ad eos qui, in Statibus Foederatis Americae Sept. itinerum / 356",
    evidence: "AAS 78 (1986) 356, PDF page 356 of AAS-78-1986-ocr.pdf, read 2026-12-26, pdftotext l. 33 'procurationes exercent coram admissos.*', l. 46 '* Die 14 m. Novembris a. 1985.' -- 14 November 1985. The index prints no month of its own and its ditto reads October: the act is of November.",
  },
  "1986:369": {
    printed: "1985-10",
    date: "1985-11-18",
    indexLine: "» » Ad eos qui plenario coetui Pontifici Consilii «Cor unum» / 369",
    evidence: "AAS 78 (1986) 369, PDF page 369 of AAS-78-1986-ocr.pdf, read 2026-12-26, pdftotext l. 32 'coram admissos.*', l. 43 '* Die 18 m. Novembris a. 1985.' -- 18 November 1985. The index prints no month of its own and its ditto reads October: the act is of November.",
  },
  "1986:372": {
    printed: "1985-10",
    date: "1985-11-18",
    indexLine: "» » Ad sodales Congr. SS. Redemptoris qui generali capitulo inter- / 372",
    evidence: "AAS 78 (1986) 372, PDF page 372 of AAS-78-1986-ocr.pdf, read 2026-12-26, pdftotext l. 20 'Ad sodales Congregationis Ss.mi Redemptoris qui generali capitulo interfuerunt coram admissos.*', l. 39 '* Die 18 m. Novembris a. 1985.' -- 18 November 1985. The index prints no month of its own and its ditto reads October: the act is of November.",
  },
  "1986:420": {
    printed: "1985-10",
    date: "1985-11-21",
    indexLine: "» » » Ad academicas auctoritates, docentes alumnosque Pont. Insti- / 420",
    evidence: "AAS 78 (1986) 420, PDF page 420 of AAS-78-1986-ocr.pdf, read 2026-12-26, pdftotext l. 7 'Musica Sacra.*', l. 37 '* Die 21 m. Novembris a. 1985.' -- 21 November 1985. The index prints no month of its own and its ditto reads October: the act is of November.",
  },
  "1986:438": {
    printed: "1985-12",
    date: "1985-12-08",
    indexLine: "» » Post expletam Synodum extraordinariam in basilica Petriana, / 438",
    evidence: "AAS 78 (1986) 438, PDF page 438 of AAS-78-1986-ocr.pdf, read 2026-12-26, pdftotext l. 32 'Immaculatae in basilica Petriana mane habita.*', l. 50 '* Die 8 m. Decembris a. 1985.' -- 8 December 1985. The index prints the month only.",
  },
  "1986:613": {
    printed: "1985-12",
    date: "1985-12-19",
    indexLine: "» » Ad quosdam episcopos rituum Syro-Malabarici et Syro-Malan- / 613",
    evidence: "AAS 78 (1986) 613, PDF page 613 of AAS-78-1986-ocr.pdf, read 2026-12-26, pdftotext l. 31 'coram admissos.*', l. 36 '* Die 19 m. Decembris a. 1985.' -- 19 December 1985. The index prints the month only.",
  },
  "1988:369": {
    printed: "1987-10",
    date: "1987-10-01",
    indexLine: "» Oct. In Vaticana basilica habita, VII ineunte ordinario generali / coetu Synodi Episcoporum 369",
    evidence: "AAS 80 (1988) 369, PDF page 369 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 8 'episcoporum. *', l. 43 '* Die 1 m. Octobris a. 1987.' -- 1 October 1987. The index prints the month only.",
  },
  "1988:373": {
    printed: "1987-10",
    date: "1987-10-04",
    indexLine: "In Petriana basilica habita, ob decretos Marcello Callo, Pe- / trinae Morosini et Antoniae Mesina Beatorum caelitum / honores 373",
    evidence: "AAS 80 (1988) 373, PDF page 373 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 30 'caelitum honores.*', l. 53 '* Die 4 m. Octobris a. 1987.' -- 4 October 1987. The index prints the month only.",
  },
  "1988:702": {
    printed: "1987-11",
    date: "1987-11-01",
    indexLine: "» Nov. In Vaticana basilica habita, ob decretos fratri Amoldo, Ul- / daricae Nisch et Blandinae Merten Beatorum caelitum ho­ / nores 702",
    evidence: "AAS 80 (1988) 702, PDF page 702 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 10 'Udalricae Nisch et Blandinae Merten, Beatorum caelitum honores.*', l. 46 '* Die 1 m. Novembris a. 1987.' -- 1 November 1987. The index prints the month only.",
  },
  "1988:711": {
    printed: "1987-12",
    date: "1987-12-06",
    indexLine: "» Dec. In templo Sancti Petri habita, adstante Ss.mo Demetrio I Con­ / stantinopolitano archiepiscopo et oecumenico Patriarcha 711",
    evidence: "AAS 80 (1988) 711, PDF page 711 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 18 'In templo Sancti Petri habita, adstante Ss.mo Dimitrio I Constantinopolitano archiepiscopo et oecumenico Patriarcha.*', l. 39 '• D i e 6 m. Decembris a. 1887.' -- 6 December 1987 (the OCR's `1887`, a century before the pontificate, in a volume of 1987-88; Dimitrios I visited Rome from 3 to 7 December 1987). The index prints the month only.",
  },
  "1988:1107": {
    printed: "1988-02",
    date: "1988-02-02",
    indexLine: "» Febr. In Vaticana basilica ad Religiosos Religiosasque, Mariali anno / volvente 1107",
    evidence: "AAS 80 (1988) 1107, PDF page 1107 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 5 'In Vaticana basilica ad Religiosos Religiosasque Mariali anno volvente.*', l. 43 '* Die 2 m. Februarii a. 1988.' -- 2 February 1988. The index prints the month only.",
  },
  "1988:15": {
    printed: "1987-09",
    date: "1987-06-06",
    indexLine: "sept. Foed. Civ 15",
    evidence: "AAS 80 (1988) 15, PDF page 15 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 19 'Ad exc.mum virum Reginaldum Reagan, Praesidem Foederatarum Civitatum Americae Septemtrionalis.*', l. 45 '* Die 6 m. Iunii a. 1987.' -- 6 June 1987. The parsed entry is the second line of the Reagan entry, aas-80-1988.txt ll. 329-330 '1987 Iun. 6 Ad Exc.mum virum Reginaldum Reagan, Praesidem Americae / sept. Foed. Civ 15', whose `sept.` (of `Septemtrionalis`) the parser reads as a month: the line is the Reagan address, of 6 June 1987.",
  },
  "1989:643": {
    printed: "1988-11",
    date: "1988-11-10",
    indexLine: "» » Iis qui generali capitulo Instituti Caritatis interfuerunt . . . 643",
    evidence: "AAS 81 (1989) 643, PDF page 643 of AAS-81-1989-ocr.pdf, read 2026-12-26, pdftotext l. 14 'missos.*', l. 45 '* Die 10 m. Novembris a. 1988.' -- 10 November 1988. The index prints the month only.",
  },
  "1990:963": {
    printed: "1990-03",
    date: "1990-03-15",
    indexLine: "» » is Ad sodales Pont. Consilii de Communicationibus Socialibus . 963",
    evidence: "AAS 82 (1990) 963, aas-82-1990.txt (form-feed page 963), read 2026-12-26, l. 11 'cialibus interfuerunt coram admissos.*', l. 34 '* Die 15 m. Martii a. 1990.' -- 15 March 1990. The index's day is the OCR's `is` (month only).",
  },
  "1991:387": {
    printed: "????-10-07",
    date: "1990-10-07",
    indexLine: "1Ö90 Oct. 7 Ob decretos Beatorum honores Iosepho Allamano et Hannibali / M. Di Francia 387",
    evidence: "AAS 83 (1991) 387, PDF page 387 of AAS-83-1991-ocr.pdf, read 2026-12-26, pdftotext l. 7 'Hannibali Mariae Di Francia, Beatorum caelitum honores.*', l. 48 '* Die 7 m. Octobris a. 1990.' -- 7 October 1990. The index's year `1Ö90` is broken (`????`), and the dittos after it inherit the blank; the day and month are the index's.",
  },
  "1991:556": {
    printed: "????-11-04",
    date: "1990-11-04",
    indexLine: "» Nov. 4 Ob decretos Beatorum honores Marthae Le Bouteiller, Aloisiae / Montaignac de Chauvanee et Elisabeth Vendramini . . . 556",
    evidence: "AAS 83 (1991) 556, PDF page 556 of AAS-83-1991-ocr.pdf, read 2026-12-26, pdftotext l. 8 'In Petriana basilica habita, ob decretos Venerabilibus Marthae Le Bouteiller, Aloisiae de Montaignac de Chauvance, Mariae Schininà et Elisabethae Vendramini Bea[torum caelitum honores]', l. 41 '* Die 4 m. Novembris a. 1990.' -- 4 November 1990. The index's year `1Ö90` is broken (`????`), and the dittos after it inherit the blank; the day and month are the index's.",
  },
  "1991:715": {
    printed: "????-12-09",
    date: "1990-12-09",
    indexLine: "» Dec. 9 Ob decretos Margaritae d'Youville Sanctorum honores . . . 715",
    evidence: "AAS 83 (1991) 715, PDF page 715 of AAS-83-1991-ocr.pdf, read 2026-12-26, pdftotext l. 24 'Sanctorum caelitum honores.*', l. 63 '* Die 9 m. Decembris a. 1990.' -- 9 December 1990. The index's year `1Ö90` is broken (`????`), and the dittos after it inherit the blank; the day and month are the index's.",
  },
  "1992:497": {
    printed: "1991-07",
    date: "1991-07-06",
    indexLine: "» Iul. Ad quosdam Italiae episcopos sacra limina visitantes .... 497",
    evidence: "AAS 84 (1992) 497, PDF page 497 of AAS-84-1992-ocr.pdf, read 2026-12-26, pdftotext l. 24 'Ad quosdam Italiae episcopos sacra limina visitantes.*', l. 39 (the footnote run into the text) '* Die 6 m. Iulii a. 1991.' -- 6 July 1991. The index prints the month only.",
  },
  "1992:501": {
    printed: "1991-07",
    date: "1991-07-09",
    indexLine: "» » Ad exc.mum virum Carolum Salmas de Gortari, Mexici Prae­ / sidem 501",
    evidence: "AAS 84 (1992) 501, PDF page 501 of AAS-84-1992-ocr.pdf, read 2026-12-26, pdftotext l. 20 'Ad exc.mum virum Carolum Salmas de Gortari Mexici Praesidem.*', l. 44 '* Die 9 m. Iulii a. 1991.' -- 9 July 1991. The index prints the month only.",
  },
  "1992:504": {
    printed: "1991-07",
    date: "1991-07-09",
    indexLine: "» » » Ad quosdam Italiae sacros praesules limina Apostolorum visi­ / tantes 504",
    evidence: "AAS 84 (1992) 504, PDF page 504 of AAS-84-1992-ocr.pdf, read 2026-12-26, pdftotext l. 24 'Ad quosdam Italiae sacros praesules limina Apostolorum visitantes.*', l. 47 '* Die 9 m. Iulii a. 1991.' -- 9 July 1991. The index prints the month only.",
  },
  "1992:574": {
    printed: "1991-09",
    date: "1991-09-05",
    indexLine: "» Sept. Ad episcopos Angolae insulaeque S. Thomae et Principis coram / admissos 574",
    evidence: "AAS 84 (1992) 574, PDF page 574 of AAS-84-1992-ocr.pdf, read 2026-12-26, pdftotext l. 8 'Ad episcopos Angolae insulaeque S. Thomae et Principis coram admissos.*', l. 32 (the footnote run into the text) '* Die 5 Septembris 1991.' -- 5 September 1991. The index prints the month only.",
  },
  "2002:120": {
    printed: "2001-11",
    date: "2001-11-09",
    indexLine: "» » Ad sodales Pontificii Consilii pro Dialogo inter Religiones . 120",
    evidence: "AAS 94 (2002) 120, PDF page 120 of AAS-94-2002-ocr.pdf, read 2026-12-26, pdftotext l. 17 'Ad sodales Pontificii Consilii pro Dialogo inter Religiones.*', l. 42 '* Die 9 Novembris 2001.' -- 9 November 2001. The index prints the month only.",
  },
  "1913:147": {
    printed: "1913-12",
    date: "1913-02-23",
    indexLine: "La vostra presenza. - Ad christifideles, qui occasione / solemnium saecularium pacis per Constantinianum / edictum Ecclesiae partae, almam Urbem peregrini / petierunt",
    evidence: "AAS 5 (1913) 147, aas-05-1913.txt (form-feed page 147), read 2026-12-26, ll. 2-6 'ALLOCUTIO / AD CHRISTIFIDELES, QUI OCCASIONE SOLLEMNIUM SAECULARIUM PACIS PER / CONSTANTINIANUM EDICTUM ECCLESIAE PARTAE, ALMAM URBEM PERE- / GRINI PETIERUNT, / La vostra presenza, o figli diletti, Ci ricolma di grande leti-' -- the volume prints no date for the act. vatican.va dates it: 'Ai fedeli convenuti a Roma in occasione del XVI centenario della promulgazione dell'Editto di Costantino', 'Domenica, 23 febbraio 1913', opening 'La vostra presenza, o figli diletti, Ci ricolma di grande letizia' (https://www.vatican.va/content/pius-x/it/speeches/documents/hf_p-x_spe_19130223_pace-costantino.html, read 2026-12-26) -- 23 February 1913. A date only vatican.va gives (the precedent of 1919:111 and 1945:33), listed in issue #81 part 2 for the owner to confirm. The index (aas-05-1913.txt ll. 290-297) prints the line with no date of its own, after `Febr. ! 23 La vostra visita`, and the parser reads it `1913-12`.",
  },
  "1967:960": {
    printed: "1967-09",
    date: "1967-09-22",
    indexLine: "» Sept. Ad Sodales Congregationis Sanctissimi Redemptoris, qui Romam / convenerunt, ut Generali religiosae suae communitatis Consilio / interessent 960",
    evidence: "AAS 59 (1967) 960, PDF page 960 of AAS-59-1967-ocr.pdf, read 2026-12-26, pdftotext ll. 12-14 'ALLOCUTIONES / I / Ad Sodales Congregationis Sanctissimi Redemptoris, qui Romam convenerunt, ut Generali religiosae suae communitatis Consilio interessent. *', ll. 34-35 '* Allocutionis textum B. P. Sodalibus Coetum habentibus misit, cum illos tempore, / quo Generale Consilium coëgerunt (mense septembri exeunte), coram admittere non posset.' -- a text sent, no day. vatican.va dates it: 'Discorso di Paolo VI ai partecipanti al Capitolo Generale della Congregazione del SS.mo Redentore', 'Venerdì, 22 settembre 1967', opening 'Praesentia vestra haud mediocrem animi delectationem Nobis affert' (https://www.vatican.va/content/paul-vi/la/speeches/1967/september/documents/hf_p-vi_spe_19670922_congregazione-ss-redentore.html, read 2026-12-26) -- 22 September 1967. A date only vatican.va gives, listed in issue #81 part 2. The index prints the month only.",
  },
  "1963:89": {
    printed: "????-01-04",
    date: "1963-01-04",
    chain: true,
    indexLine: "1968 Ian. 4 Iis qui interfuerunt Conventui xxv ex universa Italica natione / Romae habito a Sodalitate v. «Movimento Laureati di Azione / Cattolica» 89",
    evidence: "AAS 55 (1963), AAS-55-1963-ocr.pdf, read 2026-12-26, pdftotext, each act at its PDF page = printed page. The index's year `1968` (aas-55-1963.txt, John XXIII's *Allocutiones*), a year after the volume's, is the OCR's for 1963: the parser leaves it unprinted (`????`), and the eighteen entries after it inherit the blank by ditto (index.ts `dateNoteRef` '1963:89'). This row confirms the chain's year, 1963 (`chain`, the deferred addresses ruling 3); the day and month of each entry are the index's, and each agrees with its act's footnote (the act at 330 opens at 336, ACTA_PAGE_CORRECTIONS; 171's `1968` is the same OCR misreading). The footnote of every act of the chain prints the year, p. 89 l. 43 '* Die 4 Ianuarii mensis a. 1963.'; p. 92 l. 53 '* Die 6 Ianuarii mensis a. 1963.'; p. 96 l. 48 '* Die 25 Ianuarii mensis a. 1963.'; p. 99 l. 43 '* Die 27 Ianuarii mensis a. 1963.'; p. 166 l. 40 '* Die 2 Februarii mensis a. 1963.'; p. 229 l. 35 '* Die 8 Februarii mensis a. 1963.'; p. 171 l. 40 '* Die 11 Februarii mensis a. 1968.'; p. 232 l. 38 '* Die 19 Februarii mensis a. 1963.'; p. 328 l. 48 '* Die 17 Martii mensis a. 1963.'; p. 332 l. 59 '* Die 17 Martii mensis a. 1963.'; p. 336 l. 45 '* Die 19 Martii mensis a. 1963.'; p. 343 l. 40 '* Die 20 Martii mensis a. 1963.'; p. 392 l. 68 '* Die U Aprilis mensis a. 1963.'; p. 395 l. 49 '* Die 14 Aprilis mensis a. 1963.'; p. 397 l. 40 '* Die 28 Aprilis mensis a. 1963.'; p. 448 l. 62 '* Die 10 Maii mensis a. 1963.'; p. 450 l. 45 '* Die 10 Maii mensis a. 1963.'; p. 455 l. 39 '* Die 11 Maii mensis a. 1963.'.",
  },
  "1963:671": {
    printed: "????-06-24",
    date: "1963-06-24",
    chain: true,
    indexLine: "1968 Iun. 24 Ad Emum P. D. Card. vicaria potestate Urbis Antistitem; ad / Einum P. D. Card. Pro-Vicarium Generalem; ad Excfiium sacras / in Urbe vices gerentem, Excmos Episcopos Auxiliares, Revmos / Officiales Vicariatus, Urbis curiones eorumque adiutores, qui / Beatissimo Patri nuper electo obsequium significarunt ... 671",
    evidence: "AAS 55 (1963), AAS-55-1963-ocr.pdf, read 2026-12-26, pdftotext, each act at its PDF page = printed page. The index's year `1968` (aas-55-1963.txt l. 637, Paul VI's *Allocutiones*, l. 636 'VI - ALLOCUTIONES') is the OCR's for 1963: the parser leaves it unprinted (`????`), and the eighteen entries after it inherit the blank by ditto, the four without a date column among them (index.ts `dateNoteRef` '1963:671'). This row confirms the chain's year, 1963 (`chain`, the deferred addresses ruling 3); the day and month are the index's. The act at 641 prints no footnote but its own words, l. 27 'quos die prima Iulii in Sacello Sixtino excepit, Summus Pontifex hunc habuit sermonem'. Five entries are held all the same: 744 by its disputed date (issue #81), and 648, 650, 652 and 746, whose lines the two-column layout interleaved (ACTA_HOLDS). The footnote of every act of the chain prints the year, p. 671 l. 33 '* Die 24 Iunii mensis a. 1963.'; p. 645 l. 34 '* Die 24 Iunii a. 1963.'; p. 647 l. 39 '* Die 29 Iunii a. 1963.'; p. 675 l. 32 '* Die 29 Iunii mensis a. 1963.'; p. 648 l. 38 '* Die 1 Iulii a. 1963.'; p. 649 l. 44 '* Die 2 Iulii a. 1963.'; p. 650 l. 54 '* Die 2 Iulii a. 1963'; p. 651 l. 34 '* Die 3 Iulii a. 1963.'; p. 652 l. 36 '* Die 11 Iulii a. 1963.'; p. 678 l. 29 '* Die 8 Iulii mensis a. 1963.'; p. 680 l. 33 '* Die 9 Iulii mensis a. 1963.'; p. 686 l. 41 '* Die 10 Iulii mensis a. 1963.'; p. 687 l. 34 '* Die 23 Iulii mensis a. 1963.'; p. 654 l. 36 '* Die 24 Iulii a. 1963.'; p. 689 l. 29 '* Die 30 Iulii mensis a. 1963.'; p. 744 l. 31 '* Die 30 Augusti mensis a. 1963.'; p. 746 l. 57 '* Die 31 Augusti mensis a. 1963.'; p. 750 l. 41 '* Die 6 Septembris mensis a. 1963.'.",
  },
  "1983:953": {
    printed: "1983-01-20",
    date: "1983-06-20",
    indexLine: "1983 Ian. 20 Posnaniae, ob decretos Servae Dei Ursulae Ledóchowska Bea­ / torum caelitum honores 953",
    evidence: "AAS 75-I (1983) 953, PDF page 953 of AAS-75-1983-I-ocr.pdf, read 2026-12-26, pdftotext l. 22 'tum honores.*', l. 39 '* Die 20 m. Iunii a. 1983.' -- 20 June 1983, the second journey to Poland (16-23 June). The index heads the chain's index page `1983 Ian. 20` (aas-75-1983-I.txt l. 621) where the month is June: every entry of pp. 953-997 inherits January.",
  },
  "1983:959": {
    printed: "1983-01-20",
    date: "1983-06-20",
    indexLine: "» » » Catovieiae, occasione oblata vespertini marialis cultus ante / Imaginem B.M.V. «Piekary» cognominatala 959",
    evidence: "AAS 75-I (1983) 959, PDF page 959 of AAS-75-1983-I-ocr.pdf, read 2026-12-26, pdftotext l. 25 'B. M. V. « Piekary » cognominatam.*', l. 50 '* Die 20 m. Iunii a. 1983.' -- 20 June 1983, the second journey to Poland (16-23 June). The index heads the chain's index page `1983 Ian. 20` (aas-75-1983-I.txt l. 621) where the month is June: every entry of pp. 953-997 inherits January.",
  },
  "1983:967": {
    printed: "1983-01-21",
    date: "1983-06-21",
    indexLine: "» » 21 Vratislaviae, a Summo Pontifice in honorem S. Edvigis sacris / litante habita 967",
    evidence: "AAS 75-I (1983) 967, PDF page 967 of AAS-75-1983-I-ocr.pdf, read 2026-12-26, pdftotext l. 32 'habita.*', l. 71 '* Die 21 m. Iunii a. 1983.' -- 21 June 1983, the second journey to Poland (16-23 June). The index heads the chain's index page `1983 Ian. 20` (aas-75-1983-I.txt l. 621) where the month is June: every entry of pp. 953-997 inherits January.",
  },
  "1983:974": {
    printed: "1983-01-21",
    date: "1983-06-21",
    indexLine: "» » » In templo Sanctuario S. Annae apud Opolium habita . . . 974",
    evidence: "AAS 75-I (1983) 974, PDF page 974 of AAS-75-1983-I-ocr.pdf, read 2026-12-26, pdftotext l. 75 'In templo Sanctuario S. Annae apud Opolium habita.*', l. 88 '* Die 21 m. Iunii a. 1983.' -- 21 June 1983, the second journey to Poland (16-23 June). The index heads the chain's index page `1983 Ian. 20` (aas-75-1983-I.txt l. 621) where the month is June: every entry of pp. 953-997 inherits January.",
  },
  "1983:980": {
    printed: "1983-01-22",
    date: "1983-06-22",
    indexLine: "» » 22 Cracoviae, ad academicas Auctoritates, professores et alumnos / Universitatis Iagellonicae . 980",
    evidence: "AAS 75-I (1983) 980, PDF page 980 of AAS-75-1983-I-ocr.pdf, read 2026-12-26, pdftotext l. 7 'tatis Iagellonicae.*', l. 60 '* Die 22 m. Iunii a. 1983.' -- 22 June 1983, the second journey to Poland (16-23 June). The index heads the chain's index page `1983 Ian. 20` (aas-75-1983-I.txt l. 621) where the month is June: every entry of pp. 953-997 inherits January.",
  },
  "1983:984": {
    printed: "1983-01-22",
    date: "1983-06-22",
    indexLine: "» » » Cracoviae, ob decretos Dei Servis Raphaeli Kalinowski et Al­ / berto Chmielowski, Beatorum caelitum honores .... 984",
    evidence: "AAS 75-I (1983) 984, PDF page 984 of AAS-75-1983-I-ocr.pdf, read 2026-12-26, pdftotext l. 21 'lowski, Beatorum caelitum honores.*', l. 46 '* Die 22 m. Iunii a. 1983.' -- 22 June 1983, the second journey to Poland (16-23 June). The index heads the chain's index page `1983 Ian. 20` (aas-75-1983-I.txt l. 621) where the month is June: every entry of pp. 953-997 inherits January.",
  },
  "1983:992": {
    printed: "1983-01-22",
    date: "1983-06-22",
    indexLine: "» » » Extra Cracoviam in suburbio « Nowa Huta », occasione oblata / dedicationis novi templi Deo O.M. in honorem S. Maxi­ / miliani Kolbe 992",
    evidence: "AAS 75-I (1983) 992, PDF page 992 of AAS-75-1983-I-ocr.pdf, read 2026-12-26, pdftotext l. 20 'tionis novi templi Deo O. M. in honorem S. Maximiliani Kolbe.*', l. 41 '* Die 22 m. Iunii a. 1983.' -- 22 June 1983, the second journey to Poland (16-23 June). The index heads the chain's index page `1983 Ian. 20` (aas-75-1983-I.txt l. 621) where the month is June: every entry of pp. 953-997 inherits January.",
  },
  "1983:997": {
    printed: "1983-01-23",
    date: "1983-06-23",
    indexLine: "» » 23 In aëronavium portu « Kraków-Balice » ad ecclesiasticas et / civiles Auctoritates habita 997",
    evidence: "AAS 75-I (1983) 997, PDF page 997 of AAS-75-1983-I-ocr.pdf, read 2026-12-26, pdftotext l. 43 'ritates habita.*', l. 63 '* Die 23 m. Iunii 1983.' -- 23 June 1983, the second journey to Poland (16-23 June). The index heads the chain's index page `1983 Ian. 20` (aas-75-1983-I.txt l. 621) where the month is June: every entry of pp. 953-997 inherits January.",
  },
  "1988:1299": {
    printed: "1988-02-04",
    date: "1988-03-04",
    indexLine: "» » 4 Ad quosdam seiunctos Fratres 1299",
    evidence: "AAS 80 (1988) 1299, PDF page 1299 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 6 'Ad quosdam seiunctos Fratres coram admissos.*', l. 71 '* Die 4 m. Martii a. 1988.' -- 4 March 1988. The index's month token ` 4 Mart. 3` (aas-80-1988.txt l. 451) is read into the fused entry at 1296 (the `4` the OCR's for a ditto), so the entries of pp. 1299-1347 inherit February from the line before it.",
  },
  "1988:1301": {
    printed: "1988-02-04",
    date: "1988-03-04",
    indexLine: "» » » Ad eos qui plenario coetui Pontificalium Operum Missionalium / Italiae interfuerunt 1301",
    evidence: "AAS 80 (1988) 1301, PDF page 1301 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 7 'interfuerunt coram admissos.*', p. 1302 l. 41 '• Die 4 m. Martii a. 1988.' (the footnote set on the next page) -- 4 March 1988. The index's month token ` 4 Mart. 3` (aas-80-1988.txt l. 451) is read into the fused entry at 1296 (the `4` the OCR's for a ditto), so the entries of pp. 1299-1347 inherit February from the line before it.",
  },
  "1988:1304": {
    printed: "1988-02-05",
    date: "1988-03-05",
    indexLine: "» » 5 Ad quosdam episcopos Americae Sept. Foed. Civ 1304",
    evidence: "AAS 80 (1988) 1304, PDF page 1304 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 8 'Ad quosdam episcopos Foederatarum Civitatum Americae Septemtrionalis limina Apostolorum visitantes.*', l. 40 '* Die 5. m. Martii a. 1988.' -- 5 March 1988. The index's month token ` 4 Mart. 3` (aas-80-1988.txt l. 451) is read into the fused entry at 1296 (the `4` the OCR's for a ditto), so the entries of pp. 1299-1347 inherit February from the line before it.",
  },
  "1988:1310": {
    printed: "1988-02-05",
    date: "1988-03-05",
    indexLine: "» » » Ad eos qui plenario coetui Secretariatus pro non credentibus / interfuerunt 1310",
    evidence: "AAS 80 (1988) 1310, PDF page 1310 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 31 'coram admissos.*', l. 60 '* Die 5 m. Martii a. 1988.' -- 5 March 1988. The index's month token ` 4 Mart. 3` (aas-80-1988.txt l. 451) is read into the fused entry at 1296 (the `4` the OCR's for a ditto), so the entries of pp. 1299-1347 inherit February from the line before it.",
  },
  "1988:1314": {
    printed: "1988-02-07",
    date: "1988-03-07",
    indexLine: "» » 7 Ad Benini episcopos 1314",
    evidence: "AAS 80 (1988) 1314, PDF page 1314 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 30 'Ad Benini episcopos in visitatione sacrorum liminum.*', l. 53 '* Die 7 m. Martii a. 1988.' -- 7 March 1988. The index's month token ` 4 Mart. 3` (aas-80-1988.txt l. 451) is read into the fused entry at 1296 (the `4` the OCR's for a ditto), so the entries of pp. 1299-1347 inherit February from the line before it.",
  },
  "1988:1319": {
    printed: "1988-02-11",
    date: "1988-03-11",
    indexLine: "» » 11 Ad eos qui plenario coetui Pont. Consilii Eucharisticis inter­ / nationalibus conventibus provehendis interfuerunt . . . 1319",
    evidence: "AAS 80 (1988) 1319, PDF page 1319 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 6 'Ad eos qui plenario coetui Pontifìcii Consilii Eucharisticis internationalibus Conventibus provehendis interfuerunt.*', l. 61 '* Die 11 m. Martii a. 1988.' -- 11 March 1988. The index's month token ` 4 Mart. 3` (aas-80-1988.txt l. 451) is read into the fused entry at 1296 (the `4` the OCR's for a ditto), so the entries of pp. 1299-1347 inherit February from the line before it.",
  },
  "1988:1323": {
    printed: "1988-02-14",
    date: "1988-03-14",
    indexLine: "» » 14 Ad eos qui interfuerunt conventui Romae habito, XX anno ex­ / pleto a die quo Litt. Enc. Humanae vitae publici iuris / evaserunt 1323",
    evidence: "AAS 80 (1988) 1323, PDF page 1323 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 7 'Encicl. « Humanae vitae » publici iuris evaserunt, coram admissos.*', l. 53 '* Die 14 m. Martii a. 1988.' -- 14 March 1988. The index's month token ` 4 Mart. 3` (aas-80-1988.txt l. 451) is read into the fused entry at 1296 (the `4` the OCR's for a ditto), so the entries of pp. 1299-1347 inherit February from the line before it.",
  },
  "1988:1325": {
    printed: "1988-02-17",
    date: "1988-03-17",
    indexLine: "» » 17 Ad Exc.mum virum Emmanuel Scammacca del Murgo e del­ / l'Agnone, Italiae apud S. Sedem Legatum 1325",
    evidence: "AAS 80 (1988) 1325, PDF page 1325 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 33 'Italiae apud Sanctam Sedem Legatum.*', l. 49 '* Die 17 m. Martii a. 1988.' -- 17 March 1988. The index's month token ` 4 Mart. 3` (aas-80-1988.txt l. 451) is read into the fused entry at 1296 (the `4` the OCR's for a ditto), so the entries of pp. 1299-1347 inherit February from the line before it.",
  },
  "1988:1329": {
    printed: "1988-02-17",
    date: "1988-03-17",
    indexLine: "» » » Ad sodales quosdam coetus legibus in Europa ferendis . . . 1329",
    evidence: "AAS 80 (1988) 1329, PDF page 1329 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 6 'Ad sodales quosdam coetus legibus in Europa ferentibus coram admissos.*', l. 44 '* Die 17 m. Martii a. 1988.' -- 17 March 1988. The index's month token ` 4 Mart. 3` (aas-80-1988.txt l. 451) is read into the fused entry at 1296 (the `4` the OCR's for a ditto), so the entries of pp. 1299-1347 inherit February from the line before it.",
  },
  "1988:1331": {
    printed: "1988-02-18",
    date: "1988-03-18",
    indexLine: "» » 18 Ad laicos qui in valetudinariis Ordinis Hospitalarii S. Ioannis / a Deo infirmorum curam suscipiunt 1331",
    evidence: "AAS 80 (1988) 1331, PDF page 1331 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 28 'infirmorum curam suscipiunt coram admissos.*', l. 41 '* Die 18 m. Martii a. 1988.' -- 18 March 1988. The index's month token ` 4 Mart. 3` (aas-80-1988.txt l. 451) is read into the fused entry at 1296 (the `4` the OCR's for a ditto), so the entries of pp. 1299-1347 inherit February from the line before it.",
  },
  "1988:1333": {
    printed: "1988-02-19",
    date: "1988-03-19",
    indexLine: "» » 19 Ad opifices publicis Urbis curribus operam navantes, extra Por­ / tam Maiorem 1333",
    evidence: "AAS 80 (1988) 1333, PDF page 1333 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 44 'Maiorem coram admissos.*', l. 61 '* Die 19 m. Martii a. 1988.' -- 19 March 1988. The index's month token ` 4 Mart. 3` (aas-80-1988.txt l. 451) is read into the fused entry at 1296 (the `4` the OCR's for a ditto), so the entries of pp. 1299-1347 inherit February from the line before it.",
  },
  "1988:1339": {
    printed: "1988-02-20",
    date: "1988-03-20",
    indexLine: "» » 20 Apud basilicam S. Pancratii in valetudinario mundi Salva­ / tori dicato 1339",
    evidence: "AAS 80 (1988) 1339, PDF page 1339 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 18 'Apud basilicam Pancratii in valetudinario mundi Salvatori dicato, habita.*', l. 44 '* Die 20 m. Martii a. 1988.' -- 20 March 1988. The index's month token ` 4 Mart. 3` (aas-80-1988.txt l. 451) is read into the fused entry at 1296 (the `4` the OCR's for a ditto), so the entries of pp. 1299-1347 inherit February from the line before it.",
  },
  "1988:1343": {
    printed: "1988-02-24",
    date: "1988-03-24",
    indexLine: "» » 24 Ad Exc.mum virum Tarek Abdul Razzak Razzouqi, Cuvaiti / apud S. Sedem Legatum . . . 1343",
    evidence: "AAS 80 (1988) 1343, PDF page 1343 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 16 'Apostolicam Legatum.*', l. 48 '* Die 24 m. Martii a. 1988.' -- 24 March 1988. The index's month token ` 4 Mart. 3` (aas-80-1988.txt l. 451) is read into the fused entry at 1296 (the `4` the OCR's for a ditto), so the entries of pp. 1299-1347 inherit February from the line before it.",
  },
  "1988:1346": {
    printed: "1988-02-25",
    date: "1988-03-25",
    indexLine: "» » 25 Ad Exc.mum virum Ioannem C. Labouba, Gabonis apud S. Se­ / dem Legatum 1347",
    evidence: "AAS 80 (1988) 1346, PDF page 1346 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 15 'Sedem Legatum.*', l. 46 '* Die 25 m. Martii a. 1988.' -- 25 March 1988. The index's month token ` 4 Mart. 3` (aas-80-1988.txt l. 451) is read into the fused entry at 1296 (the `4` the OCR's for a ditto), so the entries of pp. 1299-1347 inherit February from the line before it. The index prints the act at 1347 (ACTA_PAGE_CORRECTIONS).",
  },
  "1988:1347": {
    printed: "1988-02-26",
    date: "1988-03-26",
    indexLine: "» » 26 Ad Maliae episcopos 1347",
    evidence: "AAS 80 (1988) 1347, PDF page 1347 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 28 'Ad Maliae episcopos sacra limina visitantes.*', l. 43 '* Die 26 m. Martii a. 1988.' -- 26 March 1988. The index's month token ` 4 Mart. 3` (aas-80-1988.txt l. 451) is read into the fused entry at 1296 (the `4` the OCR's for a ditto), so the entries of pp. 1299-1347 inherit February from the line before it.",
  },
  "1988:17": {
    printed: "1987-09-19",
    date: "1987-06-19",
    indexLine: "» » 19 Ad Austriae episcopos 17",
    evidence: "AAS 80 (1988) 17, PDF page 17 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 19 'Ad Austriae episcopos sacra limina visitantes.*', l. 44 '* Die 19 m. Iunii a. 1987.' -- 19 June 1987. The entry before it in the index is the Reagan address's second line (`sept. Foed. Civ 15`, aas-80-1988.txt l. 330; ACTA_INDEX_CORRECTIONS '1988:15'), whose `sept.` the parser reads as a month, so the dittos after it (pp. 17-34) inherit September until `» Iul. 6` (l. 337).",
  },
  "1988:25": {
    printed: "1987-09-23",
    date: "1987-06-23",
    indexLine: "» » 23 Ad presbyteros qui curam pastoralem gerunt in consociatione / vulgo «Azione Cattolica Italiana» 25",
    evidence: "AAS 80 (1988) 25, PDF page 25 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 36 'Cattolica Italiana coram admissos.*', no footnote readable on pp. 25-28 (the act opens p. 25 ll. 34-36 'III / Ad presbyteros qui curam pastoralem gerunt in consociatione vulgo Azione / Cattolica Italiana coram admissos.*', between the acts of 19 and 25 June); vatican.va dates it 'Agli assistenti ecclesiastici dell'Azione Cattolica italiana riuniti in Convegno', 23 June 1987 (https://www.vatican.va/content/john-paul-ii/it/speeches/1987/june/documents/hf_jp-ii_spe_19870623_azione-cattolica.html, read 2026-12-26), the day the index prints -- 23 June 1987. The entry before it in the index is the Reagan address's second line (`sept. Foed. Civ 15`, aas-80-1988.txt l. 330; ACTA_INDEX_CORRECTIONS '1988:15'), whose `sept.` the parser reads as a month, so the dittos after it (pp. 17-34) inherit September until `» Iul. 6` (l. 337).",
  },
  "1988:29": {
    printed: "1987-09-25",
    date: "1987-06-25",
    indexLine: "» » 25 Ad Exc.mum virum Conradum Waldheim, Austriae Praesidem 29",
    evidence: "AAS 80 (1988) 29, PDF page 29 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 6 'Ad exc.mum Virum Conradum Waldheim, Austriae Praesidem qui Summum Pontificem invisit.*', l. 40 '* Die 25 m. Iunii a. 1987.' -- 25 June 1987. The entry before it in the index is the Reagan address's second line (`sept. Foed. Civ 15`, aas-80-1988.txt l. 330; ACTA_INDEX_CORRECTIONS '1988:15'), whose `sept.` the parser reads as a month, so the dittos after it (pp. 17-34) inherit September until `» Iul. 6` (l. 337).",
  },
  "1988:31": {
    printed: "1987-09-26",
    date: "1987-06-26",
    indexLine: "» » 26 Ad eos qui in Italia Christianorum unitatem fovent .... 31",
    evidence: "AAS 80 (1988) 31, PDF page 31 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 31 'Ad eos qui in Italia Christianorum unitatem fovent coram admissos.*', l. 41 '* Die 26 m. Iunii a. 1987.' -- 26 June 1987. The entry before it in the index is the Reagan address's second line (`sept. Foed. Civ 15`, aas-80-1988.txt l. 330; ACTA_INDEX_CORRECTIONS '1988:15'), whose `sept.` the parser reads as a month, so the dittos after it (pp. 17-34) inherit September until `» Iul. 6` (l. 337).",
  },
  "1988:34": {
    printed: "1987-09-27",
    date: "1987-06-27",
    indexLine: "» » 27 Ad christifideles qui e Lituania Romam petierunt, VI expleto / saeculo ab Evangelio illic nuntiato 34",
    evidence: "AAS 80 (1988) 34, PDF page 34 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext l. 18 'Evangelio illic nuntiato.*', l. 43 '* Die 27 in. Iunii a. 1987.' -- 27 June 1987. The entry before it in the index is the Reagan address's second line (`sept. Foed. Civ 15`, aas-80-1988.txt l. 330; ACTA_INDEX_CORRECTIONS '1988:15'), whose `sept.` the parser reads as a month, so the dittos after it (pp. 17-34) inherit September until `» Iul. 6` (l. 337).",
  },
  // The journeys' sub-heading (2026-12-28; spec docs/superpowers/specs/2026-12-28-journeys-subheadings-design.md §11.6): the
  // acts it creates whose own page dates them otherwise than the index, each read in the volume, vatican.va as corroboration.
  "1988:193": {
    printed: "1987-04-05",
    date: "1987-04-08",
    indexLine: "» » 5 Saltae, V imminente saeculo ab Evangelio in America nun­ / tiato 193",
    evidence: "AAS 80 (1988) 193, PDF page 193 of AAS-80-1988-ocr.pdf, read 2026-12-28, pdftotext: the heading 'Saltae, V imminente saeculo ab Evangelio nuntiato.*' and its note '* Die 8 m. Aprilis a. 1987.' -- 8 April 1987. The index prints the day `5` (aas-80-1988.txt l. 582, the journey to Uruguay, Chile and Argentina) after Temuco's `7` (l. 579) and Viedma's `8` (l. 580): the days of Temuco and Salta are not the acts'. vatican.va agrees with the page: '8 April 1987, Liturgy of the Word in Salta, Argentina', hf_jp-ii_hom_19870408_celebraz-salta (https://www.vatican.va/content/john-paul-ii/es/homilies/1987/documents/hf_jp-ii_hom_19870408_celebraz-salta.html, read 2026-12-28).",
  },
  "1988:178": {
    printed: "1987-04-07",
    date: "1987-04-05",
    indexLine: "» » 7 Temuci, in Chilia, autocthonibus et agricolis . ; 178",
    evidence: "AAS 80 (1988) 178, PDF page 178 of AAS-80-1988-ocr.pdf, read 2026-12-28, pdftotext: after '* * *', the heading 'Temuci, ad autochtones et agrícolas habita.*' and its note '* Die 5 m. Aprilis a. 1987.' -- 5 April 1987. The index prints the day `7` (aas-80-1988.txt l. 579), and `5` on the Salta line (l. 582): the days of Temuco and Salta are not the acts'. vatican.va agrees with the page: '5 April 1987, Liturgy of the Word with the rural workers and aboriginals in Temuco, Chile', hf_jp-ii_hom_19870405_campesinos-indigeni (https://www.vatican.va/content/john-paul-ii/es/homilies/1987/documents/hf_jp-ii_hom_19870405_campesinos-indigeni.html, read 2026-12-28).",
  },
  "1989:222": {
    printed: "1988-06-23",
    date: "1988-06-24",
    indexLine: "» » » In aëronavium portu Trausford, christifidelibus ex Austria, / Hungaria et Croatia 222",
    evidence: "AAS 81 (1989) 222, PDF page 222 of AAS-81-1989-ocr.pdf, read 2026-12-28, pdftotext: the heading 'In aëronavium portu Trausdorf ad Christifideles ex Austria, Hungaria et Croatia simul congregatos habita.*' and its note '* Die 24 m. Iunii a. 1988.' -- 24 June 1988, the feast of St John the Baptist, whose Gospel the homily reads ('Die besonderen Umstände der Geburt des Johannes'). The index prints no day (`» » »`, aas-81-1989.txt l. 512), and the line inherits the 23rd from `1988 Iun. 23 Vindobonae, christifidelibus 211` (l. 510). vatican.va agrees with the page: '24 June 1988, Holy Mass on the feast of Saint John the Baptist in Eisenstadt-Trausdorf', hf_jp-ii_hom_19880624_eisenstadt-trausdorf (https://www.vatican.va/content/john-paul-ii/de/homilies/1988/documents/hf_jp-ii_hom_19880624_eisenstadt-trausdorf.html, read 2026-12-28).",
  },
  "1983:928": {
    printed: "1983-06-18",
    date: "1983-06-19",
    indexLine: "» » » Cestochoviae, VI expleto saeculo ab insigni mariali sacrario / Jasnagorensi condito 928",
    evidence: "AAS 75-I (1983) 928, PDF page 928 of AAS-75-1983-I-ocr.pdf, read 2026-12-28, pdftotext: after '* * *', the heading 'Cestochoviae, VI expleto saeculo ab insigni mariali sacrario Jasnagorensi condito.*' and its note '* Die 19 m. Iunii a. 1983.' -- 19 June 1983. The index prints no day (`» » »`, aas-75-1983-I.txt l. 611), and the line inherits the 18th from Niepokalanów (l. 606, `» » 18`). vatican.va agrees with the page: '19 June 1983, Eucharistic liturgy in Jasna Góra for the closing of jubilee celebrations', hf_jp-ii_hom_19830619_jasna-gora (https://www.vatican.va/content/john-paul-ii/it/homilies/1983/documents/hf_jp-ii_hom_19830619_jasna-gora.html, read 2026-12-28).",
  },
  "1983:935": {
    printed: "1983-06-18",
    date: "1983-06-19",
    indexLine: "» » » Cestochoviae, occasione oblata coronationis quattuor Imagi­ / num Beatae Mariae Virginis 935",
    evidence: "AAS 75-I (1983) 935, PDF page 935 of AAS-75-1983-I-ocr.pdf, read 2026-12-28, pdftotext: after '* * *', the heading 'Cestochoviae, occasione oblata coronationis quattuor Imaginum Beatae Mariae Virginis.*' and its note '* Die 19 m. Iunii a. 1983.' -- 19 June 1983. The index prints no day (`» » »`, aas-75-1983-I.txt l. 613), and the line inherits the 18th from Niepokalanów (l. 606, `» » 18`). vatican.va agrees with the page: 'Ceremony of coronation of four Marian images in Jasna Gora (June 19, 1983)', hf_jp-ii_spe_19830619_incoronazione-czestochowa (https://www.vatican.va/content/john-paul-ii/it/speeches/1983/june/documents/hf_jp-ii_spe_19830619_incoronazione-czestochowa.html, read 2026-12-28).",
  },
  "1983:948": {
    printed: "1983-06-18",
    date: "1983-06-19",
    indexLine: "» » » Cestochoviae, sollemnis Summi Pontificis precatio ad Beatam / Virginem Mariam 948",
    evidence: "AAS 75-I (1983) 948, PDF page 948 of AAS-75-1983-I-ocr.pdf, read 2026-12-28, pdftotext: the heading 'Cestochoviae, sollemnis Summi Pontificis precatio ad Beatam Virginem Mariam.*', the text 'W godzinie Apelu Jasnogórskiego pragnę naprzód podziękować', and its note '* Die 19 m. Iunii a. 1983.' -- 19 June 1983. The index prints no day (`» » »`, aas-75-1983-I.txt l. 617), and the line inherits the 18th from Niepokalanów (l. 606, `» » 18`). vatican.va agrees with the page: 'Appeal to Our Lady of Jasna Gora (June 19, 1983)', hf_jp-ii_spe_19830619_appello-jasna-gora (https://www.vatican.va/content/john-paul-ii/it/speeches/1983/june/documents/hf_jp-ii_spe_19830619_appello-jasna-gora.html, read 2026-12-28).",
  },
};

export interface MatchOverride {
  /** The document the entry is the citation of. */
  documentId: string;
  /** The index line, quoted as extracted -- or, for an ASS entry, whose volume prints no index, the lines of the page the entry was read from. */
  indexLine: string;
  /**
   * The headings of the document chosen and of the one the class rule chose, and why the rule
   * picked wrong -- or, where the class rule reaches no candidate at all, why it cannot -- or,
   * where it reaches the right candidate and refuses it, what agrees (pope, day and, where the
   * entry has an `opening`, the incipit) and what disagrees, naming the category row and the
   * class term that does the refusing.
   */
  evidence: string;
}

/**
 * Entries the matcher's rules resolve wrongly -- to the wrong document, to no document
 * at all, or to none where the day offers the right one -- keyed by the reference the index
 * gives the act (`AAS:{volume}:{page}`, or `ASS:{volume}:{page}` for a volume that prints no
 * index) and consulted before the class rule (match.ts): the override names the document
 * outright and does not require it to satisfy the class rule, since the class rule is what
 * was wrong. Of the table's fourteen rows, five (the AAS keys) are a measured harm of the
 * discussion #30 question -- the shelf and the *Acta* disagree about the class -- and quote
 * the index line and both headings; two of Pius X's are a provisional shelf record with no
 * incipit to tell two acts of a day apart. The count was "most rows" while the table held
 * seven; phase 2c-ii-d doubled it, so the partition is stated as the numbers it is
 * (final review, M2). Shape (ii) below is the same #30 disagreement in its other symptom,
 * so ten of the fourteen answer to #30 on the wider reading.
 *
 * Seven rows are a **third case**, in two shapes, and neither shape overrides a wrong act:
 * in both there was no wrong act to override, so the row supplies an identity the rules
 * cannot express rather than suppressing a rule's mistake.
 *
 * **(i) No candidate at all**, two rows added in phase 2c-ii-d (Task 3b), because the
 * document's issuer is not the entry's pope. The
 * candidates of an entry are keyed `${issuerId}|${date}` (match.ts), and a conciliar act
 * the ASS prints under the pope who promulgated it is keyed to the council, so the pope has
 * nothing on the date and the entry would stand unmatched with an empty same-date list. The
 * owner's ruling of 2026-09-26 -- "whether they are printed under the council or under the
 * Pope that issued them on behalf of the council, they are the same documents and an ASS
 * reference should be recorded" -- is recorded where the principle belongs, in ass volumes
 * spec §5, and its two instances are carried here. A general rule reading the records' own
 * `promulgatedBy` was built and measured against the whole corpus first: it produces the
 * identical match set and nothing else changes, so on equal numbers this project's
 * tie-breaker takes the curated row (Task 3b, the owner's ruling on the reviewer's
 * recommendation), and the general rule is left to the phase that can measure its whole
 * reach (issue #56, Vatican II's sixteen).
 *
 * **(ii) The right candidate, refused**, five rows added in phase 2c-ii-d (Task 4b) on the
 * owner's ruling of 2026-09-26: the class rule reaches exactly one candidate on the date --
 * the act itself -- and filters it out. Five entries of Pius IX's volumes stood unmatched
 * beside a shelf record of the same pope and the same day (Task 4's join), four of them with
 * the same incipit too, and the class was the only thing refusing them: the #30 disagreement
 * in its second symptom, where the first is a wrong match and this is no match at all. The
 * remedy is a row and never a rule. A general rule matching on pope and day while ignoring
 * class would make every same-day coincidence a match and empty the class rule of the purpose
 * it exists for, which is to keep such disagreements visible as findings; and relaxing the one
 * exclusion that refuses the fifth of them -- `excludes: ['in-forma-brevis']` on the
 * `Litterae Apostolicae` row (categories.ts) -- would pair *Venerabilis Decessor* with
 * *Superiore iam aetate*, both of 8 September 1950. Each of the five rows records what agrees
 * and what disagrees, and quotes the page it rests on.
 */
export const ACTA_MATCH_OVERRIDES: Readonly<Record<string, MatchOverride>> = {
  // Phase 2c-ii-d, Task 3b: the two dogmatic constitutions of the First Vatican Council,
  // the third case the table carries (see the doc comment) -- an act whose candidate key
  // the entry's pope cannot reach, because the record is the council's. Each row names the
  // document and quotes the page that prints it under the pope; the pages themselves are
  // read in full in ASS_READINGS (`ASS:5:481`, `ASS:6:40`), which is what puts an entry at
  // these pages at all, neither act being reachable by any rule of the scanner.
  'ASS:5:481': {
    documentId: 'mag:vatican-i/dei-filius-1870',
    indexLine: 'PIUS EPISCOPUS / SERVUS SERVORUM DEI / SACRO APPROBANTE CONCILIO / Ad perpetuam rei memoriam / « Dei Filius et generis humani Redemptor Dominus Noster',
    evidence: "ASS 5 (1869) 481 opens the first dogmatic constitution of the First Vatican Council, which the volume prints inside its conciliar narrative with no class heading over it: ll. 31-34 'PIUS EPISCOPUS / SERVUS SERVORUM DEI / SACRO APPROBANTE CONCILIO / Ad perpetuam rei memoriam', ll. 37-38 '« Dei Filius et generis humani Redemptor Dominus Noster / Iesus Christus, ad Patrem caelestem rediturus, cum Ecclesia sua'. The pope confirms it in his own words on the same page, ll. 6-10 'Tum surgens Pontifex haec verba coram Synodo protulit : « De- / « creta et Canones, qui in Constitutione modo lecta continentur, / « placuerunt omnibus Patribus, nemine dissentiente; Nosque, sa- / « ero approbante Concilio, illa et illos ita ut lecta sunt defi- / « nimus et Apostolica Auctoritate confirmamus ».' (the OCR's 'sa- / ero' for 'sacro'). The whole page reading is quoted in ASS_READINGS `ASS:5:481`, which is the entry this row keys. Why the class rule chose nothing to override: it reached no candidate at all. The act is `mag:vatican-i/dei-filius-1870`, dated 1870-04-24, genre `constitution`, issuer `oec:vatican-i` with `promulgatedBy: rp:pius-ix`; the matcher keys candidates `${issuerId}|${date}` and the entry's pope is Pius IX, whose shelf carries **nothing whatever on 1870-04-24** (his nearest record of the era is the brief *Apostolici ministerii* of 1870-04-05), so the entry would stand unmatched with an empty same-date list and no near-miss. Nor could the class rule have fired if it had: the `Constitutiones dogmaticae` category's class is the `constitution` genre, which this record carries, but no candidate of the pope exists to be filtered. The identity is the registry's own statement, `promulgatedBy: rp:pius-ix` on the record, and the volume's, which prints the act under the pope with the council's approval. Measured before this row was written: a general rule making a conciliar document a candidate of the pope its `promulgatedBy` names produces exactly this match and no other change anywhere in the corpus (157 sources, 18,113 entries, 4,975 shelf documents; matched 3,370 to 3,372, ambiguous 447, conflicts 40, shared pages 0, before and after), so the row and the rule are equal in outcome and the row is what the project's tie-breaker takes.",
  },
  'ASS:6:40': {
    documentId: 'mag:vatican-i/pastor-aeternus-1870',
    indexLine: 'PIUS EPISCOPUS / SERVUS SERVORUM DEI / SACRO APPROBANTE CONCILIO / Ad perpetuam rei memoriam. / «r Pastor aeternus et episcopus animarum nostrarum, ut sa- / lutiferum',
    evidence: "ASS 6 (1870) 40 opens the second dogmatic constitution of the First Vatican Council, again inside the conciliar narrative and again with no class heading: ll. 9-14 'PIUS EPISCOPUS / SERVUS SERVORUM DEI / SACRO APPROBANTE CONCILIO / Ad perpetuam rei memoriam.', ll. 17-18 '«r Pastor aeternus et episcopus animarum nostrarum, ut sa- / lutiferum redemptionis opus perenne redderet, sanctam aedificare' (the OCR's '«r' for the opening guillemet), the reading before it naming who read it aloud, ll. 4-6 'Episcopus itaque Fabrianensis ambonem conscendens elata voce / Constitutionem legit, quam Patres prae manibus eliam habebant, / quaeque tenoris est qui sequitur.'. The whole page reading is quoted in ASS_READINGS `ASS:6:40`, which is the entry this row keys. Why the class rule chose nothing to override: as `ASS:5:481`, it reached no candidate at all. The act is `mag:vatican-i/pastor-aeternus-1870`, dated 1870-07-18, genre `constitution`, issuer `oec:vatican-i` with `promulgatedBy: rp:pius-ix`, and Pius IX's shelf carries nothing whatever on 1870-07-18. The identity is the registry's own field and the volume's own printing; the volume's summa states it too, calling the act 'Constitutio dogmatica prima de Ecclesia / Christi, Pastor aeternus, in Concilio / Vaticano confirmata' under its papal part's heading ACTA SOLEMNIORA ROM. PONTIFICIS (summa p. 597 ll. 12-17). Measured as the other row was, with the same result.",
  },
  // Phase 2c-ii-d, Task 4b: the five entries of Pius IX's volumes whose shelf record the class
  // rule refuses -- shape (ii) of the table's third case (see the doc comment) -- on the
  // owner's ruling of 2026-09-26, after Task 4's join found them standing unmatched beside a
  // record of the same pope and the same day. Four are encyclicals the volumes head as
  // letters, and for each of the four the record's incipit slug is a word-boundary prefix of
  // the entry's own `opening` slug (`incipitAgrees`, match.ts), so pope, day AND incipit agree
  // and the opening rule would have taken the record had the class filter left one to choose;
  // the class is the only thing refusing them. The fifth, ASS 11 p. 420, is the opposite case:
  // its `opening` is OCR debris (the heading's footnote marker, read as the act's first words),
  // so no incipit rule could ever have reached it, and what refuses it is the
  // `excludes: ['in-forma-brevis']` of the `Litterae Apostolicae` category row -- which stays,
  // being what keeps *Venerabilis Decessor* off *Superiore iam aetate*, both of 8 September
  // 1950 (categories.ts) -- while the page itself prints the brief's own dating formula, *sub
  // annulo piscatoris*, and so evidences the very characteristic the record carries. Four of
  // the five references are Pius IX's; ASS 11 p. 420's act is of 15 February 1879, after his
  // death on 7 February 1878, so it is Leo XIII's. Every line below was read in the store
  // (`~/development/sources/ASS/txt/`) on 2026-09-26, with the store's soft hyphen (U+00AD)
  // rendered `-` as the other ASS rows of this table and of `ASS_READINGS` render it.
  // 2c-iii PR 2 (the fix of the wrong readings, 2026-12-23): an ASS 20 act whose one
  // same-day candidate the class rule refuses, as for the five of 2c-ii-d Task 4b below.
  'ASS:20:209': {
    documentId: 'mag:leo-xiii/vi-e-ben-noto-1887',
    indexLine: 'LITTERAE Sanctissimi D. N- Leonis Papae XIII ad Episcopos Italiae / de SS- Rosario, / Venerabili Fratelli. Venerabiles Fratres. / Vi è noto quanta fiducia, in Vos probe nostis, his luetuosis tem-',
    evidence: "ASS 20 (1887) 209-215, ass-20-1887.txt (the curated reading ASS:20:209): p. 209 ll. 4-5 the heading 'LITTERAE Sanctissimi D. N- Leonis Papae XIII ad Episcopos Italiae / de SS- Rosario,', l. 9 'Venerabili Fratelli.' beside 'Venerabiles Fratres.', l. 11 the Italian column's first words 'Vi è noto quanta fiducia, in' beside the Latin 'Vos probe nostis, his luetuosis tem-'; dated p. 215 ll. 14-16 'Ex Aedib. Vaticanis / Die vicesima septembris anno 1887.' beside 'Dal Vaticano li 20 Sett. 1887.', signed l. 18 'LEO PP. XIII.' -- 20 September 1887. "
      + "WHAT AGREES: the pope, the day, the addressees and the subject -- `mag:leo-xiii/vi-e-ben-noto-1887` is Leo XIII's letter of 1887-09-20 to the bishops of Italy on the Rosary, its Italian text (…/it/encyclicals/documents/hf_l-xiii_enc_20091887_vi-e-ben-noto.html) opening as the volume's Italian column does, the volume printing 'Vi è noto' where vatican.va prints 'Vi è ben noto'; the shelf holds no other act of Leo XIII that day. "
      + "WHAT DISAGREES: the class alone -- the volume heads the act `LITTERAE`, whose category class is `{ genre: 'letter' }`, and vatican.va files it on the encyclicals shelf (`encyclical`), so the class rule refuses the one same-day candidate, as for ASS:7:629. Neither the opening rule nor `unique` can reach it: the Latin opening 'Vos probe nostis' is not the shelf's Italian incipit.",
  },
  'ASS:4:129': {
    documentId: 'mag:pius-ix/arcano-divinae-1868',
    indexLine: 'SANCTISSIMI DOMINI NOSTRI / PII / DIVINA PROVIDENTIA / PAP JL E IX. / LITTERAE APOSTOLICAE. / Ad omnes Episcopos Ecclesiarum Ritus Orientalis communionem / cum Apostolica Sede non habentes. / PIUS PP. IX. / « Arcano Divinae Providentiae consilio, licet sine ullis meri- / tis Nostris, in hac sublimi Cathedra haeredes Beatissimi Apo-',
    evidence: "ASS 4 (1868) 129, ass-04-1868.txt: l. 1 the running head '129', ll. 2-8 the by-line 'SANCTISSIMI DOMINI NOSTRI / PII / DIVINA PROVIDENTIA / PAP JL E IX.' (the OCR's 'PAP JL E IX.' for 'PAPAE IX.'), l. 10 the class heading 'LITTERAE APOSTOLICAE.', ll. 12-13 the addressee 'Ad omnes Episcopos Ecclesiarum Ritus Orientalis communionem / cum Apostolica Sede non habentes.', l. 18 the salutation 'PIUS PP. IX.', ll. 20-21 the act's first words '« Arcano Divinae Providentiae consilio, licet sine ullis meri- / tis Nostris, in hac sublimi Cathedra haeredes Beatissimi Apo-'. Dated at p. 131 ll. 19-20, '» Datum Romae apud S. Petrum die 8 Septembris anno 1868. / Pontificatus Nostri Anno Yieesimotertio. »' (the OCR's 'Yieesimotertio' for 'Vicesimotertio') -- 8 September 1868. WHAT AGREES: the pope (Pius IX), the day, and the incipit -- the record `mag:pius-ix/arcano-divinae-1868` is dated 1868-09-08 with incipit 'Arcano divinae', whose slug is a word-boundary prefix of the entry's `opening` slug, so `incipitAgrees` is true of the pair. WHAT DISAGREES: the class, and nothing else. The volume heads the act `LITTERAE APOSTOLICAE`, whose category class is `{ genre: 'apostolic-letter', excludes: ['motu-proprio', 'in-forma-brevis'] }` (categories.ts), and the registry files the record's genre as `encyclical`, so the one candidate the date offers is filtered out and the entry stands unmatched with that record beside it as its `sameDate` -- the discussion #30 disagreement refusing a match rather than making a wrong one. And vatican.va disagrees with itself about this very act: the record's url reads `litterae-apostolicae-arcano-divinae-8-septembris-1868.html`, as the volume heads it, while its `sourceGenreLabel` -- the listing label the genre is read from -- reads `Enciclica` (`source.shelf` is null, Pius IX being a flat-era pope).",
  },
  'ASS:4:131': {
    documentId: 'mag:pius-ix/iam-vos-omnes-1868',
    indexLine: 'SANCTISSIMI DOMINI NOSTRI / PII / DIVINA PROVIDENTIA / PAPAE IX, / LITTERAE APOSTOLICAE / Ad omnes Protestantes, aliosque acatholicos. / « Iam vos omnes noveritis, Nos licet immerentes ad hanc Petri / Cathedram evecto», et iccirco supremo universae catholicae Ec-',
    evidence: "ASS 4 (1868) 131, ass-04-1868.txt: l. 1 the running head 'LITTERAE APOSTOLICAE. 131', ll. 26-30 the by-line 'SANCTISSIMI DOMINI NOSTRI / PII / DIVINA PROVIDENTIA / PAPAE IX,', l. 31 the class heading 'LITTERAE APOSTOLICAE', l. 33 the addressee 'Ad omnes Protestantes, aliosque acatholicos.' (no salutation line: the entry's `evidence.salutation` is null), ll. 37-38 the act's first words '« Iam vos omnes noveritis, Nos licet immerentes ad hanc Petri / Cathedram evecto», et iccirco supremo universae catholicae Ec-' (the OCR's 'evecto»' for 'evectos'). Dated at p. 135 ll. 5-6, '»Datum Romae aqud S. Petrum die 13 Septembris 1868. / Pontificatus Nostri Anno Vicesimotertio.»' (the OCR's 'aqud' for 'apud') -- 13 September 1868. The page carries the close of the previous act as well, ll. 19-20 being the dateline of *Arcano Divinae* (`ASS:4:129` above), but it OPENS only this one, so invariant 25 is untouched and no `ACTA_SHARED_PAGES` row is owed. WHAT AGREES: the pope, the day, and the incipit -- `mag:pius-ix/iam-vos-omnes-1868` is dated 1868-09-13 with incipit 'Iam vos omnes', a word-boundary prefix of the entry's `opening` slug (`incipitAgrees` true). WHAT DISAGREES: the class alone -- `LITTERAE APOSTOLICAE` asks genre `apostolic-letter`, the record's genre is `encyclical`, read from a `sourceGenreLabel` of `Enciclica` while the same record's url reads `litterae-apostolicae-iam-vos-omnes-13-septembris-1868.html` -- vatican.va against itself, as at `ASS:4:129`.",
  },
  'ASS:5:594': {
    documentId: 'mag:pius-ix/quo-impensiore-1870',
    indexLine: 'LITTERAE APOSTOLICAE / DE SEDITIONE IN PATRIARCHAT U CILICIAE ARMENORUM / Dilectis Filiis Armenis Catholicis Patriarchatus Ciliciae / PIUS PP. IX. / Dilecti Filii, Salutem et Apostolicam Benedictionem. / « Quo impensiore studio afflictas Armenorum Ecclesiae res / erigere nisi sumus, et ad eum adducere ordinem eamque con-',
    evidence: "ASS 5 (1869) 594, ass-05-1869.txt: l. 1 'LITTERAE APOSTOLICAE', which the scan reads both as the page's running header and as the act's class heading -- the same words head every page of the section (p. 595 l. 1 'LITTERAE APOSTOLICAE 595', p. 596 l. 1 '596 LITTERAE APOSTOLICAE') -- l. 5 the subject 'DE SEDITIONE IN PATRIARCHAT U CILICIAE ARMENORUM' (the OCR's 'PATRIARCHAT U' for 'PATRIARCHATU'), l. 8 the addressee 'Dilectis Filiis Armenis Catholicis Patriarchatus Ciliciae', l. 10 the salutation 'PIUS PP. IX.', l. 12 the greeting 'Dilecti Filii, Salutem et Apostolicam Benedictionem.', ll. 14-15 the act's first words '« Quo impensiore studio afflictas Armenorum Ecclesiae res / erigere nisi sumus, et ad eum adducere ordinem eamque con-'. Dated at p. 598 ll. 20-21, '« Datum Romae apud S. Petrum die vigesima Maii MDCCCLXX / Pontificatus Nostri anno XXIV ».', signed l. 23 'PIUS PP. IX.' -- 20 May 1870, within ASS 5's span (the volume is titled 1869 with `yearTo: 1870`). WHAT AGREES: the pope, the day, and the incipit -- `mag:pius-ix/quo-impensiore-1870` is dated 1870-05-20 with incipit 'Quo impensiore', a word-boundary prefix of the entry's `opening` slug (`incipitAgrees` true). WHAT DISAGREES: the class alone -- `LITTERAE APOSTOLICAE` asks genre `apostolic-letter`, the record's genre is `encyclical`, read from a `sourceGenreLabel` of `Enciclica` while the same record's url reads `litterae-apostolicae-quo-impensiore-20-maii-1870.html` -- vatican.va against itself, as at `ASS:4:129` and `ASS:4:131`. The act itself names the earlier letter of 24 February of the same year, ll. 21-23 'excitata et iugiter invalescentia enumeravimus litteris Nostris / Apostolicis « Non sine gravissimo » quas dedimus die vigesima / quarta Februarii huius anni, dum ad ea compescenda et dirimenda'; the shelf does hold that one, `mag:pius-ix/non-sine-gravissimo-1870`, an apostolic letter of 1870-02-24 carrying no reference of either series, and it is a different act from this.",
  },
  'ASS:7:629': {
    documentId: 'mag:pius-ix/omnem-sollicitudinem-1874',
    indexLine: 'EX ACTIS AD INSTAR CONSISTORIALIUM / SS.MI DOMINI NOSTRI PII DIVINA PROVIDENTIA PAPAE IX / EPISTOLA / AD ARCHIEPISCOPUM LEOPOLIEN. HALICIEN. ET CAMENECIEN. RU- / THENORUM ALIOSQUE EPISCOPOS EIUSDEM RITUS GRATIAM ET / COMMUNIONEM CUM APOSTOLICA SEDE HABENTES / PIUS PAPA IX. / VENERABILES FRATRES SALUTEM ET APOSTOLICAM BENEDICTIONEM / Omnem sollicitudinem vel a primis diuturni Pontificatus / Nostri annis adhibuimus atque operam dedimus ad spirituale',
    evidence: "ASS 7 (1872) 629, ass-07-1872.txt: l. 1 the running head of the volume's appendix, 'EX ACTIS AD INSTAR CONSISTORIALIUM', l. 5 the by-line 'SS.MI DOMINI NOSTRI PII DIVINA PROVIDENTIA PAPAE IX', l. 8 the class heading 'EPISTOLA', ll. 10-14 the addressee 'AD ARCHIEPISCOPUM LEOPOLIEN. HALICIEN. ET CAMENECIEN. RU- / THENORUM ALIOSQUE EPISCOPOS EIUSDEM RITUS GRATIAM ET / COMMUNIONEM CUM APOSTOLICA SEDE HABENTES', l. 17 the salutation 'PIUS PAPA IX.', l. 19 the greeting 'VENERABILES FRATRES SALUTEM ET APOSTOLICAM BENEDICTIONEM', ll. 21-22 the act's first words 'Omnem sollicitudinem vel a primis diuturni Pontificatus / Nostri annis adhibuimus atque operam dedimus ad spirituale'. Dated at p. 634 ll. 21-22, 'Datum Romae apud S. Petrum die decimatertia maii / MDCCCLXXIV Pontificatus Nostri anno vicesimoctavo.', signed l. 26 'PIUS PP. IX.' -- 13 May 1874. WHAT AGREES: the pope, the day, and the incipit -- `mag:pius-ix/omnem-sollicitudinem-1874` is dated 1874-05-13 with incipit 'Omnem sollicitudinem', a word-boundary prefix of the entry's `opening` slug (`incipitAgrees` true). WHAT DISAGREES: the class alone -- the volume heads the act `EPISTOLA`, whose category class is `{ genre: 'letter' }` (the *Epistulae* row, categories.ts), and the registry files the record's genre as `encyclical` (url `enciclica-omnem-sollicitudinem-13-maggio-1874.html`, `sourceGenreLabel` `Enciclica`): unlike the three above, here vatican.va is consistent with itself and it is the volume alone that calls the act a letter. Two notes on the page itself, both pinned in the data tests. The reference is dated later than its volume's FIRST year + 1, ASS 7 being titled 1872-73 and printing two acts of 1874 in this appendix (the other is *Vix dum a Nobis* of 7 March at p. 565, matched by rule in Task 4): it is admitted by the scanner's own bound, `(yearTo ?? year) + 1`. And p. 629 lies OUTSIDE `ASS_PAGE_OFFSETS`' one range for this volume (PDF pp. 496-547), so the printed page and the PDF page are the same page here.",
  },
  'ASS:11:420': {
    documentId: 'mag:leo-xiii/pontifices-maximi-1879',
    indexLine: 'SS.MI DOMINI NOSTRI / LEONIS DIVINA PROVIDENTIA PAPAE XIII / LITTERAE APOSTOLICAE / quibus indicitur iubilaeum universale ad implorandum divi- / 1 / num auxilium. / LEO PP. XIII / UNIVERSIS CHRISTIFIDELIBUS PRAESENTES LITTERAS INSPECTURIS / SALUTEM ET APOSTOLICAM BENEDICTIONEM. / Pontifices Maximi Praedecessores Nostri ex veteri Roma- / nae Ecclesiae instituto, ab ipso susceptae Apostolicae servi-',
    evidence: "ASS 11 (1878) 420, ass-11-1878.txt: ll. 1-3 the by-line 'SS.MI DOMINI NOSTRI / LEONIS DIVINA PROVIDENTIA PAPAE XIII', l. 5 the class heading 'LITTERAE APOSTOLICAE', then the subject broken by a footnote marker the OCR sets on its own line, ll. 6-9 'quibus indicitur iubilaeum universale ad implorandum divi- / 1 / num auxilium.', l. 13 the salutation 'LEO PP. XIII', ll. 15-17 the addressee and greeting 'UNIVERSIS CHRISTIFIDELIBUS PRAESENTES LITTERAS INSPECTURIS / SALUTEM ET APOSTOLICAM BENEDICTIONEM.', ll. 19-20 the act's first words 'Pontifices Maximi Praedecessores Nostri ex veteri Roma- / nae Ecclesiae instituto, ab ipso susceptae Apostolicae servi-'. THE DATELINE IS THE ARGUMENT, at p. 426 ll. 12-14: 'Datum Romae, apud S. Petrum sub annulo piscatoris / die xv mensis februarii anno MDCCCLXXIX, Pontificatus Nostri / anno primo.', countersigned l. 15 'L. Card. NINA.' -- 15 February 1879, and *sub annulo piscatoris* is the brief's own formula, so the ASS itself evidences the `in-forma-brevis` characteristic the shelf record carries. WHAT AGREES: the pope (Leo XIII -- the act is of 15 February 1879, after Pius IX's death on 7 February 1878, so `mag:leo-xiii/pontifices-maximi-1879` on his `briefs` shelf is the right record), the day (1879-02-15), and the genre (`apostolic-letter`, which the category asks for). WHAT DISAGREES: the characteristic. The record carries `characteristics: ['in-forma-brevis']` and the `Litterae Apostolicae` category row is `{ genre: 'apostolic-letter', excludes: ['motu-proprio', 'in-forma-brevis'] }` (categories.ts), so the one candidate of the day is excluded -- which is barely a class disagreement at all, the page agreeing with the record about what the act is; what is wrong is that the ASS heads a brief `LITTERAE APOSTOLICAE` where the AAS volumes head it `LITTERAE IN FORMA BREVIS` or `BREVE` (the *Brevia* row, which requires the characteristic). THE EXCLUSION IS NOT RELAXED: it is what keeps *Venerabilis Decessor* off *Superiore iam aetate*, both of 8 September 1950, and the exception is carried by this row instead. Nor could any incipit rule have helped: the entry's `opening` is the broken heading read as first words, '1 num auxilium.', so `incipitAgrees` is FALSE against the record's 'Pontifices maximi' even though the page prints exactly that at ll. 19-20.",
  },
  // Phase 2c-ii-b: two entries of Pius X's volumes whose only shelf record is a provisional
  // one, keyed by date and carrying no incipit, so the join cannot tell which act it is.
  // Each row names the act the record's own title describes.
  'ASS:37:145': {
    documentId: 'mag:pius-x/letter-1904-09-21',
    indexLine: 'LITTERAE / Pii PP. X ad E.mum Urbis Vicarium de iniuria Deo atque / Pontifici irrogata a Congressu internationali « liberae cogi- / tationis » Romae habito (i).',
    evidence: "ASS 37 (1904) 145 heads the act 'LITTERAE / Pii PP. X ad E.mum Urbis Vicarium de iniuria Deo atque / Pontifici irrogata a Congressu internationali « liberae cogi- / tationis » Romae habito', opening 'Nuova cagione di amarezze si e aggiunta in questi giorni' and dated 'Dal Vaticano il 21 Settembre 1904'. The shelf holds two letters of Pius X on that date: mag:pius-x/letter-1904-09-21, a provisional id with no incipit, titled 'La protesta del Papa contro il Congresso del libero pensiero' -- the same act, named by its subject where the ASS names it by its addressee -- and mag:pius-x/novies-saecularia-1904, incipit 'Novies saecularia', a different act. The provisional record carries no incipit, so the opening rule cannot choose between them and the entry is held `ambiguous`; this row names the one the title describes.",
  },
  'ASS:40:130': {
    documentId: 'mag:pius-x/letter-1907-01-20',
    indexLine: 'EPISTOLA / Pii PP. X ad Directionem Unionis oeconomicae socialis pro / catholicis Italiae.',
    evidence: "ASS 40 (1907) 130 heads the act 'EPISTOLA / Pii PP. X ad Directionem Unionis oeconomicae socialis pro / catholicis Italiae.', opening 'Diletti figli, salute e Apostolica benedizione. Per la'. The volume prints a second act of the same date at p. 193, 'EPISTOLA / Pii PP. X ad Legatum Apostolicum Vallis Pompeianae.', opening 'Ut te deligeremus, qui Nobis a largitionibus esses,'. The shelf holds one record for 20 January 1907, the provisional mag:pius-x/letter-1907-01-20, titled 'Ai componenti la direzione provvisoria dell' Unione economico sociale per i cattolici italiani' -- the act of p. 130, not of p. 193. Both entries claimed it and neither reference was written; this row gives it to p. 130. The act of p. 193 has no shelf record at all and stays unmatched, a gap of the shelf rather than of the scan.",
  },
  // Task 9b (2026-12-23): four ASS entries Task 9's creator held, each an act the shelf already
  // holds under a date or a class the join cannot pass. Read in the store on 2026-12-23.
  'ASS:24:203': {
    documentId: 'mag:leo-xiii/pastoralis-officii-1891',
    indexLine: 'EPISTOLA Sanctissimi D. N. Leonis XIII ad Archiepiscopos et Episcopos / Imperii Germanici et Austro-Hungarici, de prava duellorum consuetudine. / Pastoralis officii conscientia et proximorum caritate per-',
    evidence: "ASS 24 (1891) 203-207, ass-24-1891.txt: p. 203 ll. 30-31 the heading 'EPISTOLA Sanctissimi D. N. Leonis XIII ad Archiepiscopos et Episcopos / Imperii Germanici et Austro-Hungarici, de prava duellorum consuetudine.', l. 33 'Pastoralis officii conscientia et proximorum caritate per- / moti'; dated p. 207 ll. 17-18 'Datum Romae apud S. Petrum die XXII Septembris anno / MDCCCXCI, Pontificatus Nostri Decimoquarto.', signed l. 20 'LEO PP. XIII.' (the dateline the scan gave the entry, p. 203 ll. 24-25, is the one of *Octobri mense* above it, of the same day). "
      + "WHAT AGREES: the pope, the incipit and the subject -- `mag:leo-xiii/pastoralis-officii-1891` is Leo XIII's encyclical *Pastoralis officii* to the bishops of Germany and Austria-Hungary on the duel (…/encyclicals/documents/hf_l-xiii_enc_12091891_pastoralis-officii.html). "
      + "WHAT DISAGREES: the day -- the volume prints XXII September 1891 and the shelf files 12 September -- and the class: the volume heads the act `EPISTOLA` (a letter) and the shelf files an encyclical. Neither rule can reach it (the opening rule needs the day), so the creator held the entry `possible-identity` beside the other encyclical of 22 September, *Octobri mense* (`ASS:24:193`), which it is not. The entry keeps the volume's date; the record keeps the shelf's.",
  },
  'ASS:26:129': {
    documentId: 'mag:leo-xiii/constanti-hungarorum-1893',
    indexLine: 'EPISTOLA ENCYCLICA Sanctissimi D. N. Leonis XIII ad Episcopos Hungariae; qua / dolet, quod nuper per leges civiles fuerint decreta alia non minus perniciosa / Ecclesiae catholicae, quam quae antea decreta fuerant.',
    evidence: "ASS 26 (1893) 129-136, ass-26-1893.txt (the curated reading ASS:26:129): p. 129 l. 10 'Constanti H unga PO rum in hanc Apostolicam Sedem pietati' (the OCR of 'Constanti Hungarorum'), dated p. 136 ll. 21-22 'Datum Romae apud S. Petrum, die 11 Septembris An. 1893, / Pontificatus Nostri decimo sexto.'. "
      + "WHAT AGREES: the pope, the class (an encyclical), the addressees and the incipit -- `mag:leo-xiii/constanti-hungarorum-1893` is the encyclical *Constanti Hungarorum* to the bishops of Hungary (…/encyclicals/documents/hf_l-xiii_enc_02091893_constanti-hungarorum.html). "
      + "WHAT DISAGREES: the day alone -- the volume prints 11 September 1893, the shelf files 2 September -- so the opening rule, which needs the day, cannot reach the record. The entry keeps the volume's date; the record keeps the shelf's.",
  },
  'ASS:26:449': {
    documentId: 'mag:leo-xiii/illud-est-1894',
    indexLine: 'LITTERAE in forma Brevis Sanctissimi D. N. Leonis XIII; quibus novae exhibentur / instructiones quoad Canonicos ad honorem.',
    evidence: "ASS 26 (1893) 449-451, ass-26-1893.txt (the curated reading ASS:26:449): p. 449 l. 10 'Illud est proprium humanarum institutionum et legum, ut', dated p. 451 ll. 13-14 'Datum Romae apud S. Petrum sub Annulo Piscatoris die / xxix Ianuarii MDCCCXCIV. Pontificatus Nostri Anno Decimosexto.'. "
      + "WHAT AGREES: the pope, the day (29 January 1894) and the incipit -- `mag:leo-xiii/illud-est-1894` is Leo XIII's *Illud est* of 1894-01-29 (…/letters/documents/hf_l-xiii_let_18940129_illud-est.html), the shelf holding no other act of his that day. "
      + "WHAT DISAGREES: the class alone -- the volume heads the act `LITTERAE in forma Brevis`, whose class is `{ genre: 'apostolic-letter', requires: 'in-forma-brevis' }`, and the shelf files it on letters (`letter`), so the class rule refuses the one same-day candidate, as for ASS:20:209.",
  },
  'ASS:36:10': {
    documentId: 'mag:leo-xiii/praestans-fidei-1903',
    indexLine: 'LITTERAE APOSTOLICAE / quibus LEO PP. XIII gratulatur Archiepiscopo Cameracen, de felici exitu Incorona- / tionis B. Mariae Virginis « Des Dunes ».',
    evidence: "ASS 36 (1903) 10-11, ass-36-1903.txt: p. 10 l. 5 'LITTERAE APOSTOLICAE', ll. 6-7 'quibus LEO PP. XIII gratulatur Archiepiscopo Cameracen, de felici exitu Incorona- / tionis B. Mariae Virginis « Des Dunes ».', l. 10 'LÉON XIII, PAPE.', l. 13 'L'éclatant exemple de foi et de piété donné publiquement,' (the French text), dated p. 11 ll. 8-9 'Donné a Rome près Saint-Pierre, le 10 Juin 1903, de Notre / Pontificat la vingt sixième année.'; then l. 20 '(Versio)', l. 21 'LEO PP. XIII.', l. 25 'Praestans fidei ac pietatis exemplum urbe Dunkerque inter' (the Latin version of the same letter). One act, printed in French with its Latin version. "
      + "WHAT AGREES: the pope, the day and the act -- `mag:leo-xiii/praestans-fidei-1903` is the letter of 1903-06-10 the shelf files under the Latin version's incipit, *Praestans fidei*, in French and Latin (…/fr/letters/documents/hf_p-x_let_19030610_praestans-fidei.html). "
      + "WHAT DISAGREES: the class -- the volume heads the act `LITTERAE APOSTOLICAE` and the shelf files a letter (`letter`) -- and the opening: the entry opens with the French text, which no incipit rule can join to the Latin incipit.",
  },
  'AAS:116:189': {
    documentId: 'mag:franciscus-i/apostolic-letter-2024-01-16-2',
    indexLine: ' 16 Ian. 2024 « Finis et modus ». De limitibus et de rationibus administratio- / '
      + 'nis ordinariae.  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  .  189',
    evidence: "The act is vatican.va's 'Lettera Apostolica in forma di Motu Proprio circa i limiti e le "
      + "modalità dell'ordinaria amministrazione' (apost_letters, 16 January 2024, "
      + '`mag:franciscus-i/apostolic-letter-2024-01-16-2`): the same subject as the index\'s *De limitibus '
      + 'et de rationibus administrationis ordinariae*, and the heading itself says motu proprio. The '
      + 'shelf files it on apost_letters alone, so the record carries no `motu-proprio` characteristic '
      + "(discussion #30), and the class rule found one candidate of the class on the date instead -- the "
      + "'Decreto del Sommo Pontefice Francesco relativo alla pubblicazione di provvedimenti normativi "
      + "nello Stato della Città del Vaticano' (motu_proprio, `mag:franciscus-i/apostolic-letter-2024-01-16-1`), "
      + 'which the index lists separately under *Decreta* (AAS 116 (2024) 194, *Res quae pertinent ad '
      + 'promulgationem provisionum normarum Status Civitatis Vaticanae*). Phase 1 wrote the reference on '
      + 'the decree; this row sends it to the letter.',
  },
  // Phase 2b-ii-a: the volumes of 1933 and 1937 print an encyclical twice -- the Latin text
  // and, at its own page, a vernacular one -- and index both under the encyclical's date,
  // so two entries claim one shelf record and the matcher's evidence rule cannot choose
  // (the OCR has misspelt the Latin incipit: `Dilectissimo, Nobis`, `Firmissimum
  // constantiam`). The override names the document for the entry of the Latin text, whose
  // page is the citation of record; the vernacular entry is held (ACTA_HOLDS below).
  'AAS:25:261': {
    documentId: 'mag:pius-xi/dilectissima-nobis-1933',
    indexLine: '  » Iunii 3 Dilectissimo, Nobis. - Ad Emos PP. DD. Franciscum / S. R. E. Presb. Card. Vidal et Barraquer Archiepisco- / '
      + 'pum Tarraconensem, Eustachium S. R. E. Presb. Card. / Ilundain et Esteban Archiepiscopum Hispalensem, / '
      + 'ceterisque RR. PP. DD. Archiepiscopis et Episcopis / atque universo clero et populo Hispaniae: De iniusta / '
      + 'rei catholicae condicione in Hispania 261',
    evidence: 'AAS 25 (1933) 261 opens the Latin text of the encyclical *Dilectissima Nobis* of 3 June 1933 to the '
      + "bishops of Spain (the shelf record `mag:pius-xi/dilectissima-nobis-1933`, encyclicals, 1933-06-03), whose "
      + 'incipit the OCR of the index reads `Dilectissimo, Nobis`; p. 275 of the same volume prints the Spanish '
      + "text under 'CARTA ENCÍCLICA … PIO PP. XI … Siempre Nos fué sumamente amada la noble Nación Española' "
      + '(PDF pages 261 and 275 of AAS-25-1933-ocr.pdf, read 2026-09-13), which the index enters after it with '
      + 'ditto marks (`» » » Siempre Nos fué. - A los Eminentísimos Señores … 275`). One act, two entries: the '
      + 'Latin page is the citation.',
  },
  'AAS:29:189': {
    documentId: 'mag:pius-xi/firmissimam-constantiam-1937',
    indexLine: '  » » 28 Firmissimum constantiam. - Ad Venerabiles fratres Ar- / chiepiscopos et Episcopos, aliosque locorum Ordinarios / '
      + 'foederatarum Mexici civitatum pacem et communio- / nem cum Apostolica Sede habentes: de rei catholicae / in Mexico condicione . 189',
    evidence: "AAS 29 (1937) 189 opens the Latin text of the encyclical of 28 March 1937 to the bishops of Mexico ('EPISTULA "
      + "ENCYCLICA … Firmissimam constantiam plane cognitam habemus'; the shelf record `mag:pius-xi/firmissimam-constantiam-1937`, "
      + 'encyclicals, 1937-03-28), whose incipit the OCR of the index reads `Firmissimum constantiam`; p. 200 prints the '
      + "Spanish text ('CARTA APOSTOLICA DE SU SANTIDAD EL PAPA PIO XI AL EPISCOPADO MEJICANO: SOBRE LA SITUACIÓN RELIGIOSA'; "
      + 'PDF pages 189 and 200 of AAS-29-1937-ocr.pdf, read 2026-09-13), which the index enters after it with ditto marks '
      + '(`» » » Al Episcopado Mejicano sobre la situación religiosa . . . 200`). The Latin page is the citation.',
  },
  // AAS 49 (1957) 885 and AAS 50 (1958) 24 print two constitutions of 10 April 1957, and
  // the shelf's provisional `Santaremensis (Obidensis)` has no incipit to tell them apart;
  // the 1958 entry's toponym is the OCR's (`SANTABEMENSIS (Obidendis)`), so the evidence
  // rule cannot read it either, and both claims would be dropped (the sample's 1958
  // reference with them). The volume page names the act.
  'AAS:50:24': {
    documentId: 'mag:pius-xii/santaremensis-obidensis-1957',
    indexLine: '1957 Apr. 10 SANTABEMENSIS (Obidendis). Cum sit. - Distractis quibusdam muni- / cipiis a praelatura « nullius » Santaremensi, nova conditur / '
      + 'praelatura, « Obidensis » appellanda 24',
    evidence: "AAS 50 (1958) p. 24 (PDF page 24 of AAS-50-1958-ocr.pdf, read 2026-09-13) opens 'CONSTITUTIONES APOSTOLICAE / I / "
      + 'SANTAREMENSIS / (OBIDENSIS) / DISTRACTIS QUIBUSDAM MUNICIPIIS A PRAELATURA « NULLIUS » SANTAREMENSI, NOVA CONDITUR PRAELATURA, '
      + "« OBIDENSIS » APPELLANDA. / PIUS EPISCOPUS … Cum sit animorum curatio gravissimi ponderis negotium', the act vatican.va's "
      + "apost_constitutions shelf files as 'Santaremensis (Obidensis)' (`mag:pius-xii/santaremensis-obidensis-1957`, 1957-04-10). The "
      + 'other constitution of the day, *In similitudinem* for Ciudad Juárez (AAS 49 (1957) 885), is a different act, which the '
      + 'creator creates.',
  },
  // AAS 60 (1968) 433 opens the Credo of the People of God, and the motu_proprio shelf
  // carries two acts of 30 June 1968 (the Credo, and *Romanae dioecesis* on the benefices
  // of Rome), neither with an incipit the index prints (the entry describes the act:
  // `A Paulo VI Pont. Max. pronuntiata …`), so the class rule leaves the entry ambiguous.
  // The volume page names the act.
  'AAS:60:433': {
    // The record's id since the owner's ruling of PR #86 (SHELF_INCIPIT_RULINGS: incipit *Sollemni hac Liturgia*).
    documentId: 'mag:paulus-vi/sollemni-hac-liturgia-1968',
    indexLine: '1968 Iun. 30 A Paulo VT Pont. Max. pronuntiata ante Basilicam Petrianam / die XXX mensis Iunii anno MCMLXVIII, anno a fide vo­ / '
      + 'cato, et saec. xix a martyrio SS. Petri et Pauli App. com­ / pletis 433',
    evidence: "AAS 60 (1968) p. 433 (PDF page 433 of AAS-60-1968-ocr.pdf, read 2026-09-13), the first page of the fascicle of 10 August 1968, "
      + "opens 'ACTA PAULI PP. VI / SOLLEMNIS PROFESSIO FIDEI / A Paulo VI Pont. Max. pronuntiata ante Basilicam Petrianam die XXX mensis Iunii "
      + "anno MCMLXVIII, anno a fide vocato, et saec. XIX a martyrio SS. Petri et Pauli App. completis. / Venerabiles Fratres ac dilecti Filii, / 1. "
      + "Sollemni hac Liturgia concludimus …', the act vatican.va's motu_proprio shelf files as 'Credo del Popolo di Dio - Solenne Professione di "
      + "fede' (`mag:paulus-vi/sollemni-hac-liturgia-1968`, once `mag:paulus-vi/credo-del-popolo-di-dio-1968`, 1968-06-30, …/motu_proprio/documents/hf_p-vi_motu-proprio_19680630_credo.html). "
      + 'The other motu proprio of the day, *Romanae dioecesis* (…/hf_p-vi_motu-proprio_19680630_romanae-dioecesis.html), is a different act.',
  },
  // The owner's ruling E of 2026-12-26 (homilies and addresses spec §5.7): thirteen entries of the address
  // categories joined to the shelf record the addresses report (§6) names beside them. The join runs no
  // class rule for those categories, so each reached the creator unmatched and was held against the
  // record. Three allocutions of the ASS, each read in the store, and Francis's homily of the World Day
  // for Consecrated Life on ten dates -- not 2023, whose entry is a message (NUNTII, AAS 115 (2023) 199),
  // and not the other addresses of 2 February 2018 and 2019. Declined by the same ruling, no row: the
  // message of 1998 (AAS 90 (1998) 786) and ASS 2 (1867) 261 against *Non semel* (1848).
  'ASS:1:193': {
    documentId: 'mag:pius-ix/multiplices-inter-1865',
    indexLine: "SANCTISSIMI DOMINI NOSTRI / PII / DIVINA PROVIDENTIA / PAPAE IX. / ALLOCVTIO / HABITA IN CONSISTORIO SECRETO / DIE XXV SEPTEMBRIS MDCCCLXV. / VENERABILES FRATRES / « Multiplices inter machinationes artesque, quibus Christiani / nominis hostes adoriri Ecclesiam Dei",
    evidence: "ASS 1 (1865) 193, ass-01-1865.txt (the store text, read 2026-12-26; the curated reading ASS:1:193): l. 2 the running head 'EX ACTIS COMTOBIALIBE' (the OCR's reading of CONSISTORIALIBUS), ll. 6-10 'SANCTISSIMI DOMINI NOSTRI / PII / DIVINA PROVIDENTIA / PAPAE IX.', l. 12 'ALLOCVTIO', l. 14 'HABITA IN CONSISTORIO SECRETO', l. 17 'DIE XXV SEPTEMBRIS MDCCCLXV.', l. 21 the addressees 'VENERABILES FRATRES', ll. 22-23 the act's first words '« Multiplices inter machinationes artesque, quibus Christiani / nominis hostes adoriri Ecclesiam Dei' -- the allocution of the secret consistory of 25 September 1865 on the Masonic sects. "
      + "WHAT AGREES: the pope, the day, the class and the incipit -- `mag:pius-ix/multiplices-inter-1865` is Pius IX's allocution (discourse-address) of 1865-09-25, incipit 'Multiplices inter' (…/pius-ix/it/documents/allocutio-multiplices-inter-25-septembris-1865.html), and the page opens with those words, addressed to the cardinals ('Venerabiles Fratres') in consistory. "
      + "Why a row: the join runs no class rule for the address categories, so the entry reached the creator unmatched and was held (class-mismatch) beside this record (addresses report §6). Joined (owner, 2026-12-26 (spec §5.7 E)).",
  },
  'ASS:10:577': {
    documentId: 'mag:leo-xiii/ubi-primum-1878',
    indexLine: 'SANCTISSIMI DOMINI NOSTRI / LEONIS / DIVINA PROVIDENTIA / PAPAE XIII. / ALLOCUTIO / HABITA IN CONSISTORIO SECRETO DIE XXVIII MARTII 1878«',
    evidence: "ASS 10 (1877) 577, ass-10-1877.txt (the store text, read 2026-12-26): l. 1 the page number '877' (the OCR's 8 for 5), ll. 2-6 'SANCTISSIMI DOMINI NOSTRI / LEONIS / DIVINA PROVIDENTIA / PAPAE XIII.', l. 8 'ALLOCUTIO', l. 10 'HABITA IN CONSISTORIO SECRETO DIE XXVIII MARTII 1878«', l. 14 the addressees 'Venerabiles Fratres,', ll. 16-17 the act's first words 'Ubi primum superiori mense, Vobis suffragia ferentibus, / ad suscipienda Ecclesiae universae gubernacula' -- Leo XIII's first consistorial allocution, 28 March 1878 (the volume is titled 1877 and runs into 1878). "
      + "WHAT AGREES: the pope, the day, the class and the incipit -- `mag:leo-xiii/ubi-primum-1878` is Leo XIII's discourse-address of 1878-03-28 on the speeches shelf, incipit 'Ubi primum' (…/leo-xiii/it/speeches/documents/hf_l-xiii_speeches_18780328_ubi-primum.html), and the page opens with those words to the cardinals in consistory. "
      + "Why a row: as ASS:1:193, the entry reached the creator unmatched and was held (class-mismatch) beside this record (addresses report §6). Joined (owner, 2026-12-26 (spec §5.7 E)).",
  },
  'ASS:32:321': {
    documentId: 'mag:leo-xiii/auspicandae-celebritatis-sacrae-1899',
    indexLine: 'ALLOCUTIO Sanctissimi Domini Nostri Leonis Papae XIII habita in Consistorio / diei 14 Decembris 1899.',
    evidence: "ASS 32 (1899) 321, ass-32-1899.txt (the store text, read 2026-12-26): l. 1 the running head 'EX ACTIS CONSISTORIALIBUS', ll. 6-7 'ALLOCUTIO Sanctissimi Domini Nostri Leonis Papae XIII habita in Consistorio / diei 14 Decembris 1899.', l. 9 the addressees 'Venerabiles Fratres', ll. 10-11 the act's first words 'Auspicandae celebritatis sacrae, quam mense Maio per apo- / stolicas Litteras indixeramus, iam prope sumus in limine.' -- the allocution of the consistory of 14 December 1899 before the opening of the Holy Year. "
      + "WHAT AGREES: the pope, the day, the class and the incipit -- `mag:leo-xiii/auspicandae-celebritatis-sacrae-1899` is Leo XIII's discourse-address of 1899-12-14 on the speeches shelf, incipit 'Auspicandae celebritatis sacrae' (…/leo-xiii/la/speeches/documents/hf_l-xiii_speeches_18991214_auspicandae.html), and the page opens with those three words to the cardinals in consistory. "
      + "Why a row: as ASS:1:193, the entry reached the creator unmatched and was held (class-mismatch) beside this record (addresses report §6). Joined (owner, 2026-12-26 (spec §5.7 E)).",
  },
  'AAS:106:72': {
    documentId: 'mag:franciscus-i/world-day-for-consecrated-life-2014',
    indexLine: "» Febr. 2 In Die Vitae Consecratae Dicato . . . . . . . . . . . . 72",
    evidence: "AAS 106 (2014) 72, aas-indice-2014.txt l. 222 under l. 209 'VII – HOMILIAE': the homily of the 18th World Day for Consecrated Life, 2014-02-02. The record `mag:franciscus-i/world-day-for-consecrated-life-2014` is vatican.va's homily of that day (messages/consecrated_life, 2014-02-02, 'XVIII Giornata Mondiale della Vita Consacrata - Festa della Presentazione del Signore', https://www.vatican.va/content/francesco/it/messages/consecrated_life/documents/papa-francesco_20140202_omelia-vita-consacrata.html), member 2014 of the `world-day-for-consecrated-life` series. WHAT AGREES: the pope, the day, the class (a homily, under HOMILIAE) and the occasion. Why a row: the join runs no class rule for the address categories, so the entry reached the creator unmatched and was held as possible identity against this record (addresses report §6). Joined (owner, 2026-12-26 (spec §5.7 E)).",
  },
  'AAS:107:152': {
    documentId: 'mag:franciscus-i/world-day-for-consecrated-life-2015',
    indexLine: "» Febr. 2 Occasione Diei Vitae Consecratae . . . . . . . . . 152",
    evidence: "AAS 107 (2015) 152, aas-indice-2015.txt l. 340 under l. 320 'VIII – HOMILIAE': the homily of the 19th World Day for Consecrated Life, 2015-02-02. The record `mag:franciscus-i/world-day-for-consecrated-life-2015` is vatican.va's homily of that day (messages/consecrated_life, 2015-02-02, 'XIX Giornata Mondiale della Vita Consacrata - Festa della Presentazione del Signore', https://www.vatican.va/content/francesco/it/messages/consecrated_life/documents/papa-francesco_20150202_omelia-vita-consacrata.html), member 2015 of the `world-day-for-consecrated-life` series. WHAT AGREES: the pope, the day, the class (a homily, under HOMILIAE) and the occasion. Why a row: the join runs no class rule for the address categories, so the entry reached the creator unmatched and was held as possible identity against this record (addresses report §6). Joined (owner, 2026-12-26 (spec §5.7 E)).",
  },
  'AAS:108:113': {
    documentId: 'mag:franciscus-i/world-day-for-consecrated-life-2016',
    indexLine: "» Febr. 2 Occasione Diei Vitae Consecratae Dicati . . . . . . . . . 113",
    evidence: "AAS 108 (2016) 113, aas-indice-2016.txt l. 336 under l. 312 'X – HOMILIAE': the homily of the 20th World Day for Consecrated Life, 2016-02-02. The record `mag:franciscus-i/world-day-for-consecrated-life-2016` is vatican.va's homily of that day (messages/consecrated_life, 2016-02-02, 'XX Giornata Mondiale della Vita Consacrata - Giubileo Straordinario della Misericordia: Giubileo della Vita Consacrata e Chiusura dell’Anno della Vita Consacrata', https://www.vatican.va/content/francesco/it/messages/consecrated_life/documents/papa-francesco_20160202_omelia-vita-consacrata.html), member 2016 of the `world-day-for-consecrated-life` series. WHAT AGREES: the pope, the day, the class (a homily, under HOMILIAE) and the occasion. Why a row: the join runs no class rule for the address categories, so the entry reached the creator unmatched and was held as possible identity against this record (addresses report §6). Joined (owner, 2026-12-26 (spec §5.7 E)).",
  },
  'AAS:109:125': {
    documentId: 'mag:franciscus-i/world-day-for-consecrated-life-2017',
    indexLine: "2 Feb. » In Praesentatione Domini et XXI Die Vitae Consacratae di - / cato. . . . . . . . . . . . . . . . . . . . . . 125",
    evidence: "AAS 109 (2017) 125, aas-indice-2017.txt ll. 313-314 under l. 297 'VIII – HOMILIAE': the homily of the 21st World Day for Consecrated Life, 2017-02-02. The record `mag:franciscus-i/world-day-for-consecrated-life-2017` is vatican.va's homily of that day (messages/consecrated_life, 2017-02-02, 'XXI Giornata Mondiale della Vita Consacrata - Festa della Presentazione del Signore', https://www.vatican.va/content/francesco/it/messages/consecrated_life/documents/papa-francesco_20170202_omelia-vita-consacrata.html), member 2017 of the `world-day-for-consecrated-life` series. WHAT AGREES: the pope, the day, the class (a homily, under HOMILIAE) and the occasion. Why a row: the join runs no class rule for the address categories, so the entry reached the creator unmatched and was held as possible identity against this record (addresses report §6). Joined (owner, 2026-12-26 (spec §5.7 E)).",
  },
  'AAS:110:205': {
    documentId: 'mag:franciscus-i/world-day-for-consecrated-life-2018',
    indexLine: "2 Feb. » In Sancta Missa celebrata in Festo Praesentationis Domini et / XXII Die Mundiali Vitae Consecratae dicato . . . . . 205",
    evidence: "AAS 110 (2018) 205, aas-indice-2018.txt ll. 340-341 under l. 316 'X – HOMILIAE': the homily of the 22nd World Day for Consecrated Life, 2018-02-02. The record `mag:franciscus-i/world-day-for-consecrated-life-2018` is vatican.va's homily of that day (messages/consecrated_life, 2018-02-02, 'XXII Giornata Mondiale della Vita Consacrata - Festa della Presentazione del Signore', https://www.vatican.va/content/francesco/it/messages/consecrated_life/documents/papa-francesco_20180202_omelia-vita-consacrata.html), member 2018 of the `world-day-for-consecrated-life` series. WHAT AGREES: the pope, the day, the class (a homily, under HOMILIAE) and the occasion. Why a row: the join runs no class rule for the address categories, so the entry reached the creator unmatched and was held as possible identity against this record (addresses report §6). Joined (owner, 2026-12-26 (spec §5.7 E)). The index's other entry of 2 February 2018, under ALLOCUTIONES, is another act and is not joined: 'Ad participes Sessionis « De consideranda violentia in nomine religionis commissa »' (AAS 110 (2018) 241, aas-indice-2018.txt ll. 439-440).",
  },
  'AAS:111:279': {
    documentId: 'mag:franciscus-i/world-day-for-consecrated-life-2019',
    indexLine: "2 Feb. » In Missa occasione XXIII Diei Mundialis Vitae Consecratae 279",
    evidence: "AAS 111 (2019) 279, aas-indice-2019.txt l. 488 under l. 470 'XII – HOMILIAE': the homily of the 23rd World Day for Consecrated Life, 2019-02-02. The record `mag:franciscus-i/world-day-for-consecrated-life-2019` is vatican.va's homily of that day (messages/consecrated_life, 2019-02-02, 'XXIII Giornata Mondiale della Vita Consacrata - Festa della Presentazione del Signore', https://www.vatican.va/content/francesco/it/messages/consecrated_life/documents/papa-francesco_20190202_omelia-vita-consacrata.html), member 2019 of the `world-day-for-consecrated-life` series. WHAT AGREES: the pope, the day, the class (a homily, under HOMILIAE) and the occasion. Why a row: the join runs no class rule for the address categories, so the entry reached the creator unmatched and was held as possible identity against this record (addresses report §6). Joined (owner, 2026-12-26 (spec §5.7 E)). The index's other entries of 2 February 2019, under ALLOCUTIONES, are other acts and are not joined: 'Ad Coetum Legatorum Consilii Nationalis Principatus Monoecensis' (AAS 111 (2019) 286, aas-indice-2019.txt ll. 586-587) and 'Ad Sodales Consilii Directionis Motus Italici pro Vita' (AAS 111 (2019) 289, l. 588).",
  },
  'AAS:112:144': {
    documentId: 'mag:franciscus-i/world-day-for-consecrated-life-2020',
    indexLine: "1 Feb. » Occasione celebrationis in festo Praesentationis Domini et / XXIV Diei Mundialis Vitae Consecratae . . . . . . . 144",
    evidence: "AAS 112 (2020) 144, aas-indice-2020.txt ll. 314-315 under l. 299 'XII – HOMILIAE': the homily of the 24th World Day for Consecrated Life, 2020-02-01. The record `mag:franciscus-i/world-day-for-consecrated-life-2020` is vatican.va's homily of that day (messages/consecrated_life, 2020-02-01, 'XXIV Giornata Mondiale della Vita Consacrata - Festa della Presentazione del Signore', https://www.vatican.va/content/francesco/it/messages/consecrated_life/documents/papa-francesco_20200201_omelia-vitaconsacrata.html), member 2020 of the `world-day-for-consecrated-life` series. WHAT AGREES: the pope, the day, the class (a homily, under HOMILIAE) and the occasion. Why a row: the join runs no class rule for the address categories, so the entry reached the creator unmatched and was held as possible identity against this record (addresses report §6). Joined (owner, 2026-12-26 (spec §5.7 E)).",
  },
  'AAS:113:193': {
    documentId: 'mag:franciscus-i/world-day-for-consecrated-life-2021',
    indexLine: "2 Feb. » Occasione celebrationis in festo Praesentationis Domini et / XXV Diei Mundialis Vitae Consecratae . . . . . . . 193",
    evidence: "AAS 113 (2021) 193, aas-indice-2021.txt ll. 333-334 under l. 318 'VIII – HOMILIAE': the homily of the 25th World Day for Consecrated Life, 2021-02-02. The record `mag:franciscus-i/world-day-for-consecrated-life-2021` is vatican.va's homily of that day (messages/consecrated_life, 2021-02-02, 'XXV Giornata Mondiale della Vita Consacrata - Festa della presentazione del Signore', https://www.vatican.va/content/francesco/it/messages/consecrated_life/documents/papa-francesco_20210202_omelia-vitaconsacrata.html), member 2021 of the `world-day-for-consecrated-life` series. WHAT AGREES: the pope, the day, the class (a homily, under HOMILIAE) and the occasion. Why a row: the join runs no class rule for the address categories, so the entry reached the creator unmatched and was held as possible identity against this record (addresses report §6). Joined (owner, 2026-12-26 (spec §5.7 E)).",
  },
  'AAS:114:227': {
    documentId: 'mag:franciscus-i/world-day-for-consecrated-life-2022',
    indexLine: "2 Feb. » In festo Praesentationis Domini et XXVI Die Mundiali Vitae / Consecratae . . . . . . . . . . . . . . . . . . 227",
    evidence: "AAS 114 (2022) 227, aas-indice-2022.txt ll. 365-366 under l. 352 'IX – HOMILIAE': the homily of the 26th World Day for Consecrated Life, 2022-02-02. The record `mag:franciscus-i/world-day-for-consecrated-life-2022` is vatican.va's homily of that day (messages/consecrated_life, 2022-02-02, 'XXVI Giornata Mondiale della Vita Consacrata - Festa della presentazione del Signore', https://www.vatican.va/content/francesco/it/messages/consecrated_life/documents/20220202_omelia-vitaconsacrata.html), member 2022 of the `world-day-for-consecrated-life` series. WHAT AGREES: the pope, the day, the class (a homily, under HOMILIAE) and the occasion. Why a row: the join runs no class rule for the address categories, so the entry reached the creator unmatched and was held as possible identity against this record (addresses report §6). Joined (owner, 2026-12-26 (spec §5.7 E)).",
  },
  'AAS:116:207': {
    documentId: 'mag:franciscus-i/world-day-for-consecrated-life-2024',
    indexLine: "2 Feb. » In festo Praesentationis Domini et in XXVIII Die Mundiali / Vitae Consecratae . . . . . . . . . . . . . . . . 207",
    evidence: "AAS 116 (2024) 207, aas-indice-2024.txt ll. 376-377 under l. 363 'XIII – HOMILIAE': the homily of the 28th World Day for Consecrated Life, 2024-02-02. The record `mag:franciscus-i/world-day-for-consecrated-life-2024` is vatican.va's homily of that day (messages/consecrated_life, 2024-02-02, 'XXVIII Giornata Mondiale della Vita Consacrata - Festa della Presentazione del Signore', https://www.vatican.va/content/francesco/it/messages/consecrated_life/documents/20240202_omelia-vita-consacrata.html), member 2024 of the `world-day-for-consecrated-life` series. WHAT AGREES: the pope, the day, the class (a homily, under HOMILIAE) and the occasion. Why a row: the join runs no class rule for the address categories, so the entry reached the creator unmatched and was held as possible identity against this record (addresses report §6). Joined (owner, 2026-12-26 (spec §5.7 E)).",
  },
};

/** The override key of an entry: the index's own reference, series, volume and first page. */
export const overrideKey = (e: { series: string; volume: number; page: number }): string =>
  `${e.series}:${e.volume}:${e.page}`;

export interface ActaHold {
  /** The index line, quoted as extracted. */
  indexLine: string;
  /** Why the owner has decided the entry is not to become a document. */
  reason: string;
  /**
   * Where the page carries the same act twice and one entry is to stand (the deferred addresses'
   * ruling 2): the held entry's pageless key (`{date}|{CATEGORY}|{incipit}|{description, 60
   * characters}`, recover.ts pagelessKey). The row holds that entry alone, and the others at the
   * key are not held by it. Absent, the row holds every unmatched entry at the key.
   */
  entry?: string;
}

/**
 * Entries the owner has decided are not to be created regardless of the rules (spec §5).
 * Empty until needed: the discussion #30 acts and the Tarragona letters (#31) are held by
 * the duplicate guard and the ambiguity rule, not by a row here.
 *
 * A hold never applies to a curated entry (ACTA_CURATED_ENTRIES): the curated row is the ruling,
 * and create.ts skips the holds for it. To withhold a curated entry, remove its row. A hold at a
 * curated key therefore holds only the parsed line beside it (1920:585), and the join throws
 * where there is none (join.ts, applyCuratedEntries).
 */
export const ACTA_HOLDS: Readonly<Record<string, ActaHold>> = {
  // The synod sections (the owner's ruling of 2026-12-28 on synod issuers; docs/superpowers/specs/2026-12-28-acta-index-lost-sections-design.md): lines that are no
  // act of the synod's, read on their pages.
  '1971:897': {
    indexLine: '1971 Nov. 30 Rescriptum ex Audientia 897',
    reason: "The rescript ex audientia that publishes the synod's two documents of 1971, signed by the Secretariat of State: 'Beatissimus Pater ... decernit, ut praedicta documenta publici iuris fiant. / "
      + "Sanctitas Sua iam nunc probat atque confirmat omnes conclusiones, quae in praedictis documentis cum vigentibus normis congruunt' ... 'I. Cardinalis VILLOT / a publicis Ecclesiae negotiis' "
      + "(AAS 63 (1971) 897). An act of the Secretariat of State, as the dicasteries' parts are, not created; its approval is recorded as promulgatedBy rp:paulus-vi on the two documents.",
  },
  '2001:804': {
    indexLine: '2001 Sept. 30 - Oct. 27 Coetus generalis ordinarius 804',
    reason: "No act: p. 804 is the Diarium Romanae Curiae, whose notice reads 'Dal 30 settembre al 27 ottobre 2001 il Santo Padre ha presieduto la X Assemblea generale ordinaria del "
      + "Sinodo dei Vescovi.' (AAS 93 (2001) 804, AAS-93-2001-ocr.pdf, extracted 2026-12-27), between the audiences and the Secretariat of State's nominations.",
  },
  '2018:1659': {
    indexLine: ' » » » Votazioni del Documentum Finale   .  .  .  .  .  .  .  .  .  .  .  1659',
    reason: "The tally of the votes on the final document ('Votazioni del Documento finale / AVENTI DIRITTO = 268 / VOTAZIONE I e II parte - PRESENTI = 249', AAS 110 (2018) 1659): "
      + "a record of the vote, not an act; the document is created at 1583.",
  },
  '2019:1786': {
    indexLine: ' » » » Votación del Documento Final  .  .  .  .  .  .  .  .  .  .  .   1786',
    reason: "The tally of the votes on the final document (AAS 111 (2019) 1786), as in 2018 (p. 1659): a record of the vote, not an act; the document is created at 1740.",
  },
  '2023:1315': {
    indexLine: '  » » » Votazioni del Documento di Sintesi .  .  .  .  .  .  .  .  .  .  . 1315',
    reason: "The tally of the votes on the synthesis report (AAS 115 (2023) 1315), as in 2018 (p. 1659): a record of the vote, not an act; the report is created at 1258.",
  },
  '2024:1553': {
    indexLine: '  »  »  » Votazioni del Documento Finale  .  .  .  .  .  .  .  .  .  .  .  .   1553',
    reason: "The tally of the votes on the final document (AAS 116 (2024) 1553), as in 2018 (p. 1659): a record of the vote, not an act; the document is created at 1487.",
  },
  '2024:1683': {
    indexLine: '24 Nov.  » Nota comitatus Documenti finalis XVI Coetus Generalis Ordi- / narii Synodi Episcoporum   .  .  .  .  .  .  .  .  .  .  .  .   1683',
    entry: '2024-11-24|ACTA SYNODI EPISCOPORUM||Nota comitatus Documenti finalis XVI Coetus Generalis Ordina',
    reason: "The Pope's own note, not the synod's: the page is headed 'Acta Francisci Pp. 1683 / NOTA' and speaks in his person ('Nei diversi momenti del cammino del Sinodo da me avviato', "
      + "AAS 116 (2024) 1683, acta-dicembre2024.pdf, read 2026-12-28), and the index enters it in the Pope's part under 'XVII – NOTA' at the same date and page (aas-indice-2024.txt ll. 822-824): "
      + "one act listed twice, its entry there kept and created as a note (the owner's ruling of 2026-12-28 creating the genre `note`).",
  },
  // Phase 2b-ii-a: the vernacular text of an encyclical the volume prints beside the
  // Latin, which the index enters as a second act under the same date (four in 1933 and
  // 1937). Not an act of its own: never created, and never the citation (the Latin
  // entry's page is, by the match overrides above and the evidence rule).
  '1933:275': {
    indexLine: '  » » » Siempre Nos fué. - A los Eminentísimos Señores, Cardenal / Francisco Vidal y Barraquer, Arzobispo de Tarragona, / '
      + 'Cardenal Eustaquio Ilundáin y Esteban, Arzobispo de / Sevilla y a los otros Excelentísimos Arzobispos y Obis- / '
      + 'pos y a todo el clero y pueblo de España: Sobre la / injusta situación creada a la Iglesia católica en España. 275',
    reason: 'the Spanish text of the encyclical *Dilectissima Nobis* (3 June 1933; the Latin text at AAS 25 (1933) 261, '
      + '`mag:pius-xi/dilectissima-nobis-1933`): AAS 25 p. 275 is headed \'CARTA ENCÍCLICA … PIO PP. XI … Siempre Nos fué '
      + "sumamente amada la noble Nación Española' (PDF page 275 of AAS-25-1933-ocr.pdf, read 2026-09-13). One act, not two.",
  },
  '1937:168': {
    indexLine: '  » » » Ai Venerabili Fratelli, Arcivescovi e Vescovi e altri Ordi- / narii di Germania, aventi pace e comunione con la Sede / '
      + 'Apostolica: sulla situazione della Chiesa Cattolica nel / Reich Germanico 168',
    reason: 'the Italian text of the encyclical *Mit brennender Sorge* (14 March 1937; the German text at AAS 29 (1937) 145, '
      + "`mag:pius-xi/mit-brennender-sorge-1937`): AAS 29 p. 168 is headed 'LETTERA ENCICLICA AI VENERABILI FRATELLI ARCIVESCOVI "
      + "E VESCOVI E ALTRI ORDINARI DI GERMANIA … PIO PAPA XI' (PDF page 168 of AAS-29-1937-ocr.pdf, read 2026-09-13). One act, not two.",
  },
  '1937:107': {
    indexLine: '  » » » Ai Patriarchi, Primati, Arcivescovi, Vescovi e altri Ordi- / narii aventi pace e comunione con la Sede Apostolica: / « del comunismo ateo 107',
    reason: 'the Italian text of the encyclical *Divini Redemptoris* (19 March 1937; the Latin text at AAS 29 (1937) 65, '
      + "`mag:pius-xi/divini-redemptoris-1937`, matched): AAS 29 p. 107 is headed 'LETTERA ENCICLICA AI PATRIARCHI, PRIMATI, "
      + "ARCIVESCOVI, VESCOVI E ALTRI ORDINARII AVENTI PACE E COMUNIONE CON LA SEDE APOSTOLICA: « DEL COMUNISMO ATEO ». PIO PAPA XI' "
      + '(PDF page 107 of AAS-29-1937-ocr.pdf, read 2026-09-13). One act, not two.',
  },
  // Phase 2b-ii-b: an incipit the OCR misspells into another well-formed word, which the
  // damage rule (create.ts) cannot see and the volume page contradicts. Held, not minted
  // under a word the act does not open with; a curated incipit reading is a mechanism this
  // phase does not add.
  '1959:101': {
    indexLine: '» » 24 CIVITATIS BOLIVARENSIS (Maturinensis). Begnum Dei. - Detractis / quibusdam territoriis a dioecesi Civitatis Bolivarensis, nova / '
      + 'dioecesis conditur, « Maturinensis » appellanda 101',
    reason: "the index's `Begnum Dei` is the OCR's: the constitution erecting Maturín (24 May 1958, AAS 51 (1959) 101, PDF page 101 of "
      + "AAS-51-1959-ocr.pdf, read 2026-09-13) opens 'Regnum Dei, quod est Ecclesia, quodque Christus tam amplum fore'. A record minted from "
      + 'the index line would carry an incipit the act does not print; held until an incipit correction can be curated.',
  },
  // Phase 2b-ii-c: an incipit the OCR misspells into a well-formed word (as *Begnum Dei*
  // above), and a statute the index lists as an entry of its own under the act that gives it.
  '1983:541': {
    indexLine: '         Dec. 4 FOEDERATAE CIVITATES AMERICAE SEPTEUTBIOJÏALIS. Bomenorum / multitudo. - Exarchatus Apostolicus pro fidelibus ritus / '
      + 'byzantini Romenorum in Foederatis Civitatibus Americae / Septentrionalis commorantibus constituitur 541',
    reason: "the index's `Bomenorum multitudo` is the OCR's: the constitution erecting the Romanian exarchate in the United States (4 December "
      + "1982, AAS 75 (1983) 541, PDF page 541 of AAS-75-1983-I-ocr.pdf, read 2026-09-13) opens 'Romenorum multitudo ritus byzantini, exeunte "
      + "superiore saeculo'. A record minted from the index line would carry an incipit the act does not print; held until an incipit "
      + 'correction can be curated.',
  },
  '1994:843': {
    indexLine: '  » » » Officii Laboris Apostolicae Sedis ordinatio . 843',
    reason: 'not an act: AAS 86 (1994) 843 (PDF page 843 of AAS-86-1994-ocr.pdf, read 2026-09-13) prints \'Officii Laboris apud Sedem '
      + "Apostolicam ordinatio. / STATUTO DELL'UFFICIO DEL LAVORO DELLA SEDE APOSTOLICA / Art. 1', the statute the motu proprio *La "
      + "sollecitudine* of 30 September 1994 (p. 841, `mag:ioannes-paulus-ii/la-sollecitudine-1994`) gives, which the index lists under the "
      + 'act with the same ditto date as its two *Adnexa* at 851 and 853 (consumed as sub-items, index.ts); this line alone is not headed '
      + '*Adnexum*, so it is held by row.',
  },
  '1937:200': {
    indexLine: '  » » » Al Episcopado Mejicano sobre la situación religiosa . . . 200',
    reason: 'the Spanish text of the encyclical *Firmissimam constantiam* (28 March 1937; the Latin text at AAS 29 (1937) 189, '
      + "`mag:pius-xi/firmissimam-constantiam-1937`): AAS 29 p. 200 is headed 'CARTA APOSTOLICA DE SU SANTIDAD EL PAPA PIO XI AL "
      + "EPISCOPADO MEJICANO: SOBRE LA SITUACIÓN RELIGIOSA' (PDF page 200 of AAS-29-1937-ocr.pdf, read 2026-09-13). One act, not two.",
  },
  // Phase 2b-iii-a: the Italian original of *Divini illius Magistri* (31 December 1929),
  // printed in the December fascicle of AAS 21 (1929) 723-762 under its own heading and
  // entered by the 1929 index as an encyclical of its own; the Latin follows at AAS 22
  // (1930) 49-86, which the shelf record cites (`mag:pius-xi/divini-illius-magistri-1929`).
  // One act, not two: the same shape as the four of 1933 and 1937 above.
  '1929:723': {
    indexLine: '  » » 31 Rappresentanti in terra. — Ad Venerabiles Fratres, Patriar­ / chas, Primates, Archiepiscopos, Episcopos, aliosque / '
      + 'locorum Ordinarios pacem et communionem cum Apo­ / stolica Sede habentes et ad dilectos filios christi­ / '
      + 'fideles orbis universos: De christiana iuventae edu­ / catione 723',
    reason: 'the Italian text of the encyclical *Divini illius Magistri* (31 December 1929; the Latin text at AAS 22 (1930) 49, '
      + "`mag:pius-xi/divini-illius-magistri-1929`): AAS 21 p. 723 is headed 'III / AD VENERABILES FRATRES PATRIARCHAS, PRIMATES, "
      + "ARCHIEPISCOPOS, EPISCOPOS, ALIOSQUE LOCORUM ORDINARIOS … DE CHRISTIANA IUVENTAE EDUCATIONE. / PIO PP. XI / VENERABILI FRATELLI E "
      + "DILETTI FIGLI / SALUTE E APOSTOLICA BENEDIZIONE / Rappresentanti in terra di quel Divino Maestro …' (PDF page 723 of "
      + 'AAS-21-1929-ocr.pdf, read 2026-09-18). One act, not two.',
  },
  // Phase 2b-iii-b: incipits the index OCR misspells into a well-formed word, which the
  // damage rule (create.ts) cannot see, on entries whose page the recovery read back by
  // the fuzzy rule -- the body line the sidecar quotes (`aas-XX-YYYY.pages.json`) is the
  // contradiction, read again in the store text on 2026-09-21. Held, not minted under a
  // word the act does not open with, as *Begnum Dei* (1959) and *Bomenorum multitudo*
  // (1983) are; each waits for a curated incipit reading.
  '1913:30': {
    indexLine: '1913 Ian. 23 Una cum ofíiciosis. - Ad R. P. D. Petrum E. Garcia Naranjo, / archiepiscopum Limanum, ceterosque Pe- / ruanae reipublicae. Episcopos, post concilium ab / eisdem Limae celebratum',
    reason: "the index's `ofíiciosis` is the OCR's: the letter to the bishops of Peru (23 January 1913, AAS 5 (1913) 30, PDF page 30 of "
      + "AAS-05-1913-ocr.pdf, read 2026-09-21) opens 'Venerabiles fratres, salutem et apostolicam benedictionem. — Una / cum officiosis "
      + "litteris vestris acta accepimus Limani Concilii'. A record minted from the index line would carry `ofiiciosis`; held until an "
      + 'incipit correction can be curated.',
  },
  '1921:186': {
    indexLine: '» 27 Incumbentes Nobis. - Erigitur Vicariatus Apostolicus de / Ontario Septemtrionali',
    reason: "the index's `Incumbentes` is the OCR's or the index's: the letter erecting the vicariate of Northern Ontario (27 November "
      + "1920, AAS 13 (1921) 186, PDF page 186 of AAS-13-1921-ocr.pdf, read 2026-09-21) opens 'Ad perpetuam rei memoriam. — Incumbentis "
      + "Nobis pastoralis officii', the genitive the sentence needs. A record minted from the index line would carry an incipit the act "
      + 'does not print; held until an incipit correction can be curated.',
  },
  '1921:194': {
    indexLine: '21 Placet oculog. - R. P. Albanus Schachleiter,, Ordinis sancti / Benedicti, abbas de Spanheim renuntiatur.',
    reason: "the index's `oculog` is the OCR's: the letter naming Albanus Schachleiter abbot of Spanheim (21 March 1921, AAS 13 (1921) "
      + "194, PDF page 194 of AAS-13-1921-ocr.pdf, read 2026-09-21) opens 'Dilecte fili, salutem et apostolicam benedictionem. - Placet "
      + "oculos'. A record minted from the index line would carry `oculog`; held until an incipit correction can be curated.",
  },
  '1925:301': {
    indexLine: '14 Eapallensi in civitate. - Titulo et privilegiis Basilicae / minoris exornatur ecclesia paroecialis ad SS. Ger- / vasii et Protasii, in civitate « Rapallo », dioecesis / Clavarensis',
    reason: "the index's `Eapallensi` is the OCR's `E` for `R`: the letter for the parish church of Rapallo (14 June 1925, AAS 17 (1925) "
      + "301, PDF page 301 of AAS-17-1925-ocr.pdf, read 2026-09-21) opens 'Ad perpetuam rei memoriam. — Rapallensi in civitate exstat "
      + "paroecia'. A record minted from the index line would carry `Eapallensi`; held until an incipit correction can be curated.",
  },
  '1925:302': {
    indexLine: '21 Pretioso purpúrala. - Ven. Dei Famuli Ioannes de Bré­ / beuf, Isaacus Jogues, Gabriel Lalemant, Antonius / Daniel, Carolus Garnier, Natalis Chabanel, presby­ / teri; Senatus Goupil et Ioannes de la Lande, coa­ / diutores, omnes e Societate Iesu, Beati renuntiantur.',
    reason: "the index's `purpúrala` is the OCR's: the letter beatifying the Canadian martyrs (21 June 1925, AAS 17 (1925) 302, PDF page "
      + "302 of AAS-17-1925-ocr.pdf, read 2026-09-21) opens 'Ad perpetuam rei memoriam.—Pretioso purpurata martyrum sanguine'. A record "
      + "minted from the index line would carry `purpurala`; held until an incipit correction can be curated.",
  },
  // PR #79 (CodeRabbit; the owner's ruling of 2026-12-26): the fascicle signature at the foot of an
  // index page, read as an entry. Not an act: never created.
  '1918:35': {
    indexLine: '    Acta, vol. X, n. 12. - 5-12-918.                                                                                           35538                                                 Index documentorum',
    reason: "the sheet signature of the fascicle, not an act (the owner's ruling of 2026-12-26): 'Acta, vol. X, n. 12. - 5-12-918.' -- "
      + 'volume X, fascicle 12, printed 5-12-1918 -- at the foot of the index page after the last Epistula (*Diem vertentis*), run '
      + "into the page number and the running header 'Index documentorum' (aas-10-1918.txt l. 270; the store text "
      + "~/development/sources/AAS/txt/aas-10-1918.txt reads the same line, 'Acta, vol. X, n. 12. - 5-12-918. 35 538 Index documentorum'). "
      + 'The parser read it as an Epistula dated 1918-05-12 at p. 35.',
  },
  // The owner's ruling C of 2026-12-26 (homilies and addresses spec §5.7), as corrected by the second
  // rulings: of the 22 entries the addresses report (§4) lists as consistory acts or press conferences,
  // 12 are held, each by its own row -- the three acts of the 1920 consistory the filter lists, the seven
  // in-flight press conferences of 2008-2012 and two question-and-answer dialogues -- and 10 are released
  // as addresses. A fourth act of that consistory, the Optio at 588, is held by ruling A of the final review.
  '1920:585': {
    indexLine: "1920 Dec. 16 Consistorium secretum. 585",
    reason: "AAS 12 (1920) 585, aas-12-1920.txt l. 378: the line names the secret consistory of 16 December 1920 itself, whose acts open at p. 585 -- the volume (the store text ~/development/sources/AAS/txt/aas-12-1920.txt, read 2026-12-26) prints there 'Consistorium secretum, cuius Acta ex ordine referuntur: / I. - CAMERARIATUS SACRI S. R. E. CARDINALIUM COLLEGII', then on the same page 'II. - ALLOCUTIO SS. D. N. BENEDICTI PP. XV / Cum multa hoc tempore'. The line is the consistory, not an address: the allocution it opens with is created from its own curated entry (ACTA_CURATED_ENTRIES '1920:585', the index's l. 380 'Allocutio'). The word filter of the addresses report (§4) listed 22 entries as consistory acts or press conferences; the owner sorted them, holding 12 and releasing 10 as addresses. Held, not created (owner, 2026-12-26 (spec §5.7, second rulings; the line reworded by ruling A of the final review))."
  },
  // The owner's ruling A of 2026-12-26 (final review): the option for the suburbicarian see of
  // Frascati, which the parser read under the Allocutio heading, is a consistory act like the
  // provision and the pallium. The word filter of §4 did not list it.
  '1920:588': {
    indexLine: "Optio ad Ecclesiam suburbicariam Tusculanam . . 588",
    reason: "AAS 12 (1920) 588, aas-12-1920.txt l. 381: the option of Cardinal Cagliero for the suburbicarian church of Frascati in the consistory of 16 December 1920. The parser reads the line under the index's l. 380 'Allocutio', but the volume (the store text ~/development/sources/AAS/txt/aas-12-1920.txt, read 2026-12-26) prints it as the consistory's third act, after the allocution: 'III. - OPTIO AD TUSCULANAM ECCLESIAM / Postea Emus et Rmus D. Ioannes, tituli Sancti Bernardi ad Thermas, S. R. E. Presbyter Cardinalis Cagliero, optavit ecclesiam suburbicariam Tusculanam.' An act of the consistory, as the provision (589) and the pallium (593) are, not an address. Held, not created (owner, 2026-12-26 (ruling A of the final review))."
  },
  '1920:589': {
    indexLine: "Provisio ecclesiarum 589",
    reason: "AAS 12 (1920) 589, aas-12-1920.txt l. 382: the provision of churches made in the consistory of 16 December 1920. An act of the consistory of 16 December 1920, not an address. The word filter of the addresses report (§4) listed 22 entries as consistory acts or press conferences; the owner sorted them, holding 12 and releasing 10 as addresses. Held, not created (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  // The controller's ruling of 2026-12-26 (CodeRabbit, PR #80, r5060335962): a fused entry the fused-entry
  // guard cannot see, the pageless line before it dropped by the parser.
  '1976:179': {
    indexLine: "2 In festo Praesentationis Domini, cum cerei Summo Pontifici ad inter populos paci dicato 179",
    reason: "AAS 68 (1976) 179, aas-68-1976.txt ll. 362-364 under 'XIII - HOMILIAE': the index's two columns are interleaved. "
      + "l. 362 '1976 Ian. 1 In Basilica Vaticana, die per totum orbem terrarum fovendae' (the World Day of Peace, 1 January, "
      + "printing no page, which the parser drops), l. 363 '2 In festo Praesentationis Domini, cum cerei Summo Pontifici ad inter "
      + "populos paci dicato 179', l. 364 '» Febr. antiquum morem traditi sunt 201': the 1 January homily runs on as '[fovendae] "
      + "paci dicato 179', and the Presentation homily (2 February) as 'In festo Praesentationis Domini, cum cerei Summo Pontifici "
      + "ad antiquum morem traditi sunt 201' (the 201 entry is held month-only). Read as one entry, the record would carry the "
      + "date 1976-01-02, which is neither act's, and the head of the one with the page of the other. Held, not created, until a "
      + "curated split repairs both (CodeRabbit, PR #80, r5060335962; the controller's ruling, 2026-12-26; owner follow-up).",
  },
  '1920:593': {
    indexLine: "Sacri Pallii expostulatio et concessio 593",
    reason: "AAS 12 (1920) 593, aas-12-1920.txt l. 383: the petition for the sacred pallium and its grant in the consistory of 16 December 1920. An act of the consistory of 16 December 1920, not an address. The word filter of the addresses report (§4) listed 22 entries as consistory acts or press conferences; the owner sorted them, holding 12 and releasing 10 as addresses. Held, not created (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '2008:718': {
    indexLine: "» » 12 Dialogus cum diurnariis habitus in aereo itinere ex urbe / Roma in urbem Lutetiam Parisiorum ...... 718",
    reason: "AAS 100 (2008) 718, aas-indice-2008.txt ll. 450-451 under l. 381 'VIII – ALLOCUTIONES': the dialogue with journalists on the flight from Rome to Paris. An in-flight press conference, not an address. The word filter of the addresses report (§4) listed 22 entries as consistory acts or press conferences; the owner sorted them, holding 12 and releasing 10 as addresses. Held, not created (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '2009:297': {
    indexLine: "» » 17 Colloquium cum diurnariis dum iter aereum Roma in / urbem Yaundensem suscipitur ......... 297",
    reason: "AAS 101 (2009) 297, aas-indice-2009.txt ll. 432-433 under l. 404 'XI – ALLOCUTIONES': the conversation with journalists on the flight from Rome to Yaoundé. An in-flight press conference, not an address. The word filter of the addresses report (§4) listed 22 entries as consistory acts or press conferences; the owner sorted them, holding 12 and releasing 10 as addresses. Held, not created (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '2010:397': {
    indexLine: "» » 10 Colloquium Summi Pontificis cum quibusdam presbyteris / dum celebratur Vigilia intercessionis occasione conven- / tus internationalis Presbyterorum Sacerdotali exeunte / Iubilaeo.................. 397",
    reason: "AAS 102 (2010) 397, aas-indice-2010.txt ll. 396-399 under l. 341 'X – ALLOCUTIONES': the Pope's question-and-answer dialogue (`colloquium`) with priests at the vigil closing the Year for Priests, the priests asking and the Pope answering. A question-and-answer dialogue, not an address. The word filter of the addresses report (§4) listed 22 entries as consistory acts or press conferences; the owner sorted them, holding 12 and releasing 10 as addresses. Held, not created (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '2010:625': {
    indexLine: "» » 16 Itinere perdurante aerio in Regnum Unitum, Summi Pon- / tificis colloquium cum diurnariis ........ 625",
    reason: "AAS 102 (2010) 625, aas-indice-2010.txt ll. 407-408 under l. 341 'X – ALLOCUTIONES': the conversation with journalists on the flight to the United Kingdom. An in-flight press conference, not an address. The word filter of the addresses report (§4) listed 22 entries as consistory acts or press conferences; the owner sorted them, holding 12 and releasing 10 as addresses. Held, not created (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '2011:470': {
    indexLine: "» Iun. 4 Colloquium cum diurnariis in aerio itinere in Croatiam . . 470",
    reason: "AAS 103 (2011) 470, aas-indice-2011.txt l. 359 under l. 316 'VII – ALLOCUTIONES': the conversation with journalists on the flight to Croatia. An in-flight press conference, not an address. The word filter of the addresses report (§4) listed 22 entries as consistory acts or press conferences; the owner sorted them, holding 12 and releasing 10 as addresses. Held, not created (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '2011:659': {
    indexLine: "» » 22 Iter apostolicum in Germaniam - Colloquium Summi Pon- / tificis cum diurnariis, itinere perdurante aerio in / Germaniam ................ 659",
    reason: "AAS 103 (2011) 659, aas-indice-2011.txt ll. 386-388 under l. 316 'VII – ALLOCUTIONES': the conversation with journalists on the flight to Germany. An in-flight press conference, not an address. The word filter of the addresses report (§4) listed 22 entries as consistory acts or press conferences; the owner sorted them, holding 12 and releasing 10 as addresses. Held, not created (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '2012:338': {
    indexLine: "» Mart. 23 Iter apostolicum in Mexicum et Cubam. Colloquium Beatissi - / mi Patris cum diurnariis dum iter aërium suscipit . . . 338",
    reason: "AAS 104 (2012) 338, aas-indice-2012.txt ll. 329-330 under l. 305 'VII – ALLOCUTIONES': the conversation with journalists on the flight to Mexico and Cuba. An in-flight press conference, not an address. The word filter of the addresses report (§4) listed 22 entries as consistory acts or press conferences; the owner sorted them, holding 12 and releasing 10 as addresses. Held, not created (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '2012:808': {
    indexLine: "» » 14 Iter apostolicum in Libanum: Colloquium Beatissimi Patris / cum diurnariis dum iter aërium suscipit . . . . . . . 808",
    reason: "AAS 104 (2012) 808, aas-indice-2012.txt ll. 354-355 under l. 305 'VII – ALLOCUTIONES': the conversation with journalists on the flight to Lebanon. An in-flight press conference, not an address. The word filter of the addresses report (§4) listed 22 entries as consistory acts or press conferences; the owner sorted them, holding 12 and releasing 10 as addresses. Held, not created (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '2014:362': {
    indexLine: "» » 31 Colloquium Beatissimi Patris Francisci cum aliquibus Belgicis / iuvenibus . . . . . . . . . . . . . . . . . . . 362",
    reason: "AAS 106 (2014) 362, aas-indice-2014.txt ll. 320-321 under l. 291 'VIII – ALLOCUTIONES': the question-and-answer dialogue (`colloquium`) of Pope Francis with young people from Belgium. A question-and-answer dialogue, not an address. The word filter of the addresses report (§4) listed 22 entries as consistory acts or press conferences; the owner sorted them, holding 12 and releasing 10 as addresses. Held, not created (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  // The owner's second rulings of 2026-12-26 (homilies and addresses spec §5.7, canonisations): a
  // *Sollemnes canonizationes* line that prints only the rite's page, or only *Proclamatio*, is the decree
  // (act) of canonisation, not the homily. Held for good (the deferred addresses' ruling 5, 2026-12-26): the
  // formula is not a document of its own, the decretal letter (`papal-bull`) being the instrument; the
  // rite's homily is a record, twelve of them by ACTA_CURATED_ENTRIES. The lines that print a Homilia page stay created as homilies (16 rows: 13 + 3 of
  // the addresses report §8.2).
  '1940:169': {
    indexLine: "1940 Maii 2 Sanctarum Mariae a S. Euphrasia Pelletier et Gem- mae Galgani, Vv 169",
    reason: "AAS 32 (1940) 169, aas-32-1940.txt ll. 340-341 under l. 339 'VII - SOLLEMNIA CANONIZATIONUM': the line prints one page for the rite, with neither *Proclamatio* nor *Homilia*, so it is the decree (act) of canonisation of 1940-05-02, not the homily. The homily of the day is the *Homiliae* entry at AAS 32 (1940) 171 (owner). Held for good: the formula pronounced in the rite is not a document of its own, the decretal letter (`papal-bull`) being the instrument (owner, 2026-12-26, the deferred addresses' ruling 5).",
  },
  '1947:281': {
    indexLine: "» Iulii 6 Beati Michaelis Garicoïts, Confessoris, et beatae Elisabethae Bichier des Ages, Virginis, in Vaticana Basilica peracta. Proclamatio . 281",
    reason: "AAS 39 (1947) 281, aas-39-1947.txt ll. 212-213 under l. 204 'IX - SOLLEMNES CANONIZATIONIS': the line prints *Proclamatio* and its page, which the parser reads; the next line's 'Homilia 282' it drops, so the entry it reads is the decree (act) of canonisation of 1947-07-06, not the homily. The rite's homily, at p. 282, is created from the curated entry ACTA_CURATED_ENTRIES '1947:282'. Held for good: the formula pronounced in the rite is not a document of its own, the decretal letter (`papal-bull`) being the instrument (owner, 2026-12-26, the deferred addresses' ruling 5).",
  },
  '1950:369': {
    indexLine: "» Maii 7 Beati Antonii Mariae Claret, Archiepiscopi, Proclamatio . . 369",
    reason: "AAS 42 (1950) 369, aas-42-1950.txt ll. 367-368 under l. 362 'IX - SOLLEMNES CANONIZATIONES': the line prints *Proclamatio* and its page, which the parser reads; the next line's 'Homilia 370' it drops, so the entry it reads is the decree (act) of canonisation of 1950-05-07, not the homily. The rite's homily, at p. 370, is created from the curated entry ACTA_CURATED_ENTRIES '1950:370'. Held for good: the formula pronounced in the rite is not a document of its own, the decretal letter (`papal-bull`) being the instrument (owner, 2026-12-26, the deferred addresses' ruling 5).",
  },
  '1950:579': {
    indexLine: "» » 24 Beatae Mariae Goretti, V. M., Proclamatio .... 579",
    reason: "AAS 42 (1950) 579, aas-42-1950.txt ll. 380-381 under l. 362 'IX - SOLLEMNES CANONIZATIONES': the line prints *Proclamatio* and its page, which the parser reads; the next line's 'Homilia 580' it drops, so the entry it reads is the decree (act) of canonisation of 1950-06-24, not the homily. The rite's homily, at p. 580, is created from the curated entry ACTA_CURATED_ENTRIES '1950:580'. Held for good: the formula pronounced in the rite is not a document of its own, the decretal letter (`papal-bull`) being the instrument (owner, 2026-12-26, the deferred addresses' ruling 5).",
  },
  '1954:306': {
    indexLine: "1954 Maii 29 Beati Pii Papae X, in platea S. Petri ad valvas Basilicae Va­ ticanae peracta 306",
    reason: "AAS 46 (1954) 306, aas-46-1954.txt ll. 267-268 under l. 265 'VI - IN SOLLEMNIBUS CANONIZATIONIBUS': the line prints one page for the rite, with neither *Proclamatio* nor *Homilia*, so it is the decree (act) of canonisation of 1954-05-29, not the homily. The rite's preached text is the *Allocutiones* entry at AAS 46 (1954) 307. Held for good: the formula pronounced in the rite is not a document of its own, the decretal letter (`papal-bull`) being the instrument (owner, 2026-12-26, the deferred addresses' ruling 5).",
  },
  '1954:357': {
    indexLine: "» Iunii 12 Beatorum Petri Aloisii Chanel, Martyris, Gasparis Del Bufalo, Iosephi Pignatelli, Dominici Savio, Confessorum, et Beatae Mariae Crucifixae Di Rosa, Virginis, in platea S. Petri ad valvas Basilicae Vaticanae peracta 357",
    reason: "AAS 46 (1954) 357, aas-46-1954.txt ll. 269-272 under l. 265 'VI - IN SOLLEMNIBUS CANONIZATIONIBUS': the line prints one page for the rite, with neither *Proclamatio* nor *Homilia*, so it is the decree (act) of canonisation of 1954-06-12, not the homily. The rite's preached text is the *Allocutiones* entry at AAS 46 (1954) 358. Held for good: the formula pronounced in the rite is not a document of its own, the decretal letter (`papal-bull`) being the instrument (owner, 2026-12-26, the deferred addresses' ruling 5).",
  },
  '1960:497': {
    indexLine: "1960 Iun. 12 Beati Ioannis de Ribera, Confessoris, in Basilica Vaticana, in festo SSmae Trinitatis, peracta . . 497",
    reason: "AAS 52 (1960) 497, aas-52-1960.txt ll. 26-27 under l. 25 'III - IN SOLLEMNI CANONIZATIONE': the line prints one page for the rite, with neither *Proclamatio* nor *Homilia*, so it is the decree (act) of canonisation of 1960-06-12, not the homily. The rite's homily, at p. 499, is created from the curated entry ACTA_CURATED_ENTRIES '1960:499'. Held for good: the formula pronounced in the rite is not a document of its own, the decretal letter (`papal-bull`) being the instrument (owner, 2026-12-26, the deferred addresses' ruling 5).",
  },
  '1961:289': {
    indexLine: "1961 Maii 11 Beatae Mariae Bertillae Boscardin, Virginis, ex Instituto Soro­ rum Magistrarum a S. Dorothea Filiarum Sacrorum Cor­ dium, in Basilica Vaticana, in festo Ascensionis D. N. I. Ch., peracta 289",
    reason: "AAS 53 (1961) 289, aas-53-1961.txt ll. 75-78 under l. 72 'IV - IN SOLLEMNI CANONIZATIONE': the line prints one page for the rite, with neither *Proclamatio* nor *Homilia*, so it is the decree (act) of canonisation of 1961-05-11, not the homily. The rite's homily, at p. 291, is created from the curated entry ACTA_CURATED_ENTRIES '1961:291'. Held for good: the formula pronounced in the rite is not a document of its own, the decretal letter (`papal-bull`) being the instrument (owner, 2026-12-26, the deferred addresses' ruling 5).",
  },
  '1964:901': {
    indexLine: "1964 Oct. 18 Beatorum Caroli Lwanga, Matthiae Mulumba Kalemba et viginti sociorum Martyrum Ugandensium, die xvin mensis Octobris a. MCMLXIV, dominica xxii post Pentecosten, in Basilica Vati­ cana peracta ...... .... 901",
    reason: "AAS 56 (1964) 901, aas-56-1964.txt ll. 111-114 under l. 110 'IV - IN SOLLEMNI CANONIZATIONE': the line prints one page for the rite, with neither *Proclamatio* nor *Homilia*, so it is the decree (act) of canonisation of 1964-10-18, not the homily. The store text (~/development/sources/AAS/txt/aas-56-1964.txt, read 2026-12-26) prints at p. 901 'IN SOLLEMNI CANONIZATIONE' and the postulation 'Ad postulationem instanter, instantius, instantissime factam', at p. 902 the formula 'Ad honorem Sanctae et individuae Trinitatis' … 'Sanctos esse decernimus', and at p. 903 'HOMILIA / Venerabiles Fratres ac dilecti filii,' -- the homily, which the index gives no page of its own; it is created at p. 903 from the curated entry ACTA_CURATED_ENTRIES '1964:903' (owner, 2026-12-26). Held for good: the formula pronounced in the rite is not a document of its own, the decretal letter (`papal-bull`) being the instrument (owner, 2026-12-26, the deferred addresses' ruling 5).",
  },
  '1967:1017': {
    indexLine: "1967 Oct. 29 Beati Benildi, ex Instituto Fratrum Scholarum Christianarum, in Patriarchali Basilica Vaticana, in festo Domini nostri Iesu Christi Regis, peracta 1017",
    reason: "AAS 59 (1967) 1017, aas-59-1967.txt ll. 66-68 under l. 64 'SOLLEMNIS CANONIZATIO': the line prints one page for the rite, with neither *Proclamatio* nor *Homilia*, so it is the decree (act) of canonisation of 1967-10-29, not the homily. The rite's homily, at p. 1018, is created from the curated entry ACTA_CURATED_ENTRIES '1967:1018'. Held for good: the formula pronounced in the rite is not a document of its own, the decretal letter (`papal-bull`) being the instrument (owner, 2026-12-26, the deferred addresses' ruling 5).",
  },
  '1970:81': {
    indexLine: "1970 Ian. 25 Beatae Mariae a Solitudine Torres Acosta, virginis, funda­ tricis Instituti Servarum Infirmis Ministrantium, die XXV mensis ianuarii a. MCMLXX, dominica tertia per annum, in Basilica Vaticana peracta 81",
    reason: "AAS 62 (1970) 81, aas-62-1970.txt ll. 37-40 under l. 35 'III - SOLLEMNES CANONIZATIONES': the line prints one page for the rite, with neither *Proclamatio* nor *Homilia*, so it is the decree (act) of canonisation of 1970-01-25, not the homily. The rite's homily, at p. 82, is created from the curated entry ACTA_CURATED_ENTRIES '1970:82'. Held for good: the formula pronounced in the rite is not a document of its own, the decretal letter (`papal-bull`) being the instrument (owner, 2026-12-26, the deferred addresses' ruling 5).",
  },
  '1970:385': {
    indexLine: "» Maii 3 Beati Leonardi Murialdi, Confessoris, conditoris Piae So­ cietatis Taurinensis a S. Ioseph, die III mensis maii a. MCMLXX, dominica sexta Paschae, in Basilica Vaticana peracta 385",
    reason: "AAS 62 (1970) 385, aas-62-1970.txt ll. 41-44 under l. 35 'III - SOLLEMNES CANONIZATIONES': the line prints one page for the rite, with neither *Proclamatio* nor *Homilia*, so it is the decree (act) of canonisation of 1970-05-03, not the homily. The rite's homily, at p. 386, is created from the curated entry ACTA_CURATED_ENTRIES '1970:386'. Held for good: the formula pronounced in the rite is not a document of its own, the decretal letter (`papal-bull`) being the instrument (owner, 2026-12-26, the deferred addresses' ruling 5).",
  },
  '1970:394': {
    indexLine: "» » 10 Beatae Mariae Victoriae Teresiae Couderc, virginis, funda­ tricis Societatis Dominae Nostrae a Recessu Cenaculi, die x mensis maii a. MCMLXX, dominica septima Paschae, in Basilica Vaticana peracta 394",
    reason: "AAS 62 (1970) 394, aas-62-1970.txt ll. 45-48 under l. 35 'III - SOLLEMNES CANONIZATIONES': the line prints one page for the rite, with neither *Proclamatio* nor *Homilia*, so it is the decree (act) of canonisation of 1970-05-10, not the homily. The rite's homily, at p. 395, is created from the curated entry ACTA_CURATED_ENTRIES '1970:395'. Held for good: the formula pronounced in the rite is not a document of its own, the decretal letter (`papal-bull`) being the instrument (owner, 2026-12-26, the deferred addresses' ruling 5).",
  },
  '1970:481': {
    indexLine: "» » 31 Beati Ioannis de Avila, Presbyteris Confessoris, die xxxi mensis maii a. MCMLXX, dominica secunda post Pente­ costem in Basilica Vaticana peracta 481",
    reason: "AAS 62 (1970) 481, aas-62-1970.txt ll. 49-51 under l. 35 'III - SOLLEMNES CANONIZATIONES': the line prints one page for the rite, with neither *Proclamatio* nor *Homilia*, so it is the decree (act) of canonisation of 1970-05-31, not the homily. The rite's homily, at p. 482, is created from the curated entry ACTA_CURATED_ENTRIES '1970:482'. Held for good: the formula pronounced in the rite is not a document of its own, the decretal letter (`papal-bull`) being the instrument (owner, 2026-12-26, the deferred addresses' ruling 5).",
  },
  '1970:488': {
    indexLine: "» Iun. 21 Beati Nicolai Tavelié et sociorum martyrum ex ordine Fra­ trum Minorum, die xxi mensis iunii a. MCMLXX, domi­ nica quinta post Pentecosten, in Basilica Vaticana pe­ racta 488",
    reason: "AAS 62 (1970) 488, aas-62-1970.txt ll. 52-55 under l. 35 'III - SOLLEMNES CANONIZATIONES': the line prints one page for the rite, with neither *Proclamatio* nor *Homilia*, so it is the decree (act) of canonisation of 1970-06-21, not the homily. The rite's homily, at p. 489, is created from the curated entry ACTA_CURATED_ENTRIES '1970:489'. Held for good: the formula pronounced in the rite is not a document of its own, the decretal letter (`papal-bull`) being the instrument (owner, 2026-12-26, the deferred addresses' ruling 5).",
  },
  '1970:745': {
    indexLine: "» Oct. 25 Beatorum Quadraginta Martyrum Angliae et Cambriae, die XXV mensis octobris a. MCMLXX, in Basilica Vaticana peracta 745",
    reason: "AAS 62 (1970) 745, aas-62-1970.txt ll. 56-58 under l. 35 'III - SOLLEMNES CANONIZATIONES': the line prints one page for the rite, with neither *Proclamatio* nor *Homilia*, so it is the decree (act) of canonisation of 1970-10-25, not the homily. The rite's homily, at p. 746, is created from the curated entry ACTA_CURATED_ENTRIES '1970:746'. Held for good: the formula pronounced in the rite is not a document of its own, the decretal letter (`papal-bull`) being the instrument (owner, 2026-12-26, the deferred addresses' ruling 5).",
  },
  // The deferred addresses (owner 2026-12-26, Task 1 review): a journeys line whose head names a crowd,
  // the summary after it an addressee the class rule reads (itineraClass) -- held, not created from the summary's words.
  '1981:64': {
    indexLine: '» » 16 Osnabrugae, in stadio « Illos-Höhe » ad Christifideles in diaspora Germaniae septemtrionalis et Scandiae commorantes habita ad firmam externamque catholicae Fidei professionem, ad audiendi sacrum praeceptum observandum, ad benevolen­ tiam in spe unitatis erga Christianos fratres a Sede Apo­ stolica seiunctos omnes Summus Pontifex hortatur . . 64',
    reason: "AAS 73 (1981) 64, aas-73-1981.txt ll. 392-397 (*Itinera Apostolica*, the German journey of November 1980): the head addresses a crowd, `ad Christifideles in diaspora … commorantes habita`, which the journeys' class rule holds; the *Christianos fratres a Sede Apostolica seiunctos* it would read as a named addressee are the words of the summary the volume prints after *habita*, not the addressee. Held for the later round that reads the crowd lines in the store (owner, 2026-12-26, the deferred addresses' ruling 4).",
  },
  // The deferred addresses (owner, 2026-12-26, ruling 2): one act the index lists twice on a page, the
  // duplicate line held by its pageless key (`entry`) and the other kept. (The two acts of John Paul I's
  // possession of the Lateran, held here until issue #81 was settled, are dated by ACTA_INDEX_CORRECTIONS '1978:747', '1978:746'.)
  "1977:47": {
    indexLine: "» » 25 In sollemnitate Nativitatis D.N.I.Ch., Apostolicam Benedictio­ / nem «Urbi et Orbi» impertiens . 47",
    entry: "1976-12-25|ALLOCUTIONES||In sollemnitate Nativitatis D.N.I.Ch., Apostolicam Benedicti",
    reason: "AAS 69 (1977) 47, aas-69-1977.txt ll. 271-272 under l. 256 'VIII - ALLOCUTIONES': the Christmas message *Urbi et Orbi* of 25 December 1976, which the index also lists under l. 445 'X - NUNTII RADIOTELEVISIFICI' (l. 447 '1976 Dec. 25 In sollemnitate Nativitatis D.N.I.C, ex externo Basilicae Vaticanae podio 47'), the entry matched to the shelf record `mag:paulus-vi/urbi-et-orbi-christmas-1976`. The volume prints one act at p. 47 (PDF page 47 of AAS-69-1977-ocr.pdf, read 2026-12-26, pdftotext ll. 5-8: 'II / Ad universos Christifideles, in sollemnitate Nativitatis D. N. I. Ch., antequam ex externo Basilicae Vaticanae podio « Urbi et Orbi » Beatissimus Pater impertiit Benedictionem Apostolicam. *'; footnote l. 80 'Die 25 m. decembris a. 1976'). The same act listed twice: held, the message's entry being the act's (owner, 2026-12-26, the deferred addresses' ruling 2).",
  },
  "2017:605": {
    indexLine: "12 Maii » Fatimae, Benedictio candelarum in Sacello Apparitionum / Sanctuarii Nostrae Dominae de Fátima . . . . . . . 605",
    entry: "2017-05-12|HOMILIAE||Fatimae, Benedictio candelarum in Sacello Apparitionum Sanct",
    reason: "AAS 109 (2017) 605, aas-indice-2017.txt ll. 322-323 under l. 297 'VIII – HOMILIAE': the blessing of candles at Fatima, 12 May 2017, listed out of order (between 1 March, l. 320, and 25 March, l. 326) and again in order at l. 344 ('12 » » Fatima, Benedictio candelarum in sacello Apparitionum . . 605'), and a third time under l. 670 'XIII – ITINERA APOSTOLICA' (ll. 690-691, held listed-twice). The fascicle acta-giugno2017.pdf prints one act at p. 605 (PDF page 55, read 2026-12-26, pdftotext ll. 5-12: 'ITINERA APOSTOLICA / PEREGRINATIO IN “SANCTUARIUM NOSTRAE DOMINAE DE FATIMA” / (12-13 MAII) / I / Benedictio candelarum in Sacello Apparitionum Sanctuarii Nostrae Dominae de Fatima.*'; footnote l. 33 '* Die 12 Maii 2017.'). The same act listed twice: this line held, the in-order line at l. 344 the act's (owner, 2026-12-26, the deferred addresses' ruling 2).",
  },
  "2017:607": {
    indexLine: "13 » » Fatimae, Sancta Missa et Canonizatio Beatorum Francisci / Marto et Hyacinthae Marto . . . . . . . . . . . . 607",
    entry: "2017-05-13|HOMILIAE||Fatimae, Sancta Missa et Canonizatio Beatorum Francisci Mart",
    reason: "AAS 109 (2017) 607, aas-indice-2017.txt ll. 324-325 under l. 297 'VIII – HOMILIAE': the Mass and canonisation of Francisco and Jacinta Marto at Fatima, 13 May 2017, listed out of order (between 1 March, l. 320, and 25 March, l. 326) and again in order at ll. 345-346 ('13 » » Fatima, Sancta Missa et Canonizatio beatorum Francisci et Hyacinthae Marto . . 607'), and a third time under l. 670 'XIII – ITINERA APOSTOLICA' (held listed-twice). The fascicle acta-giugno2017.pdf prints one act at p. 607 (PDF page 57, read 2026-12-26, pdftotext ll. 5-6: 'II / Sancta Missa et Canonizatio beatorum Francisci Marto et Hyacinthae Marto.*'; footnote l. 34 '* Die 13 Maii 2017.'). The same act listed twice: this line held, the in-order line at ll. 345-346 the act's (owner, 2026-12-26, the deferred addresses' ruling 2).",
  },
  "2018:315": {
    indexLine: "20 » » In Sancta Missa in planities urbis Huanchacensis . . . . . 315",
    entry: "2018-01-20|ALLOCUTIONES||In Sancta Missa in planities urbis Huanchacensis",
    reason: "AAS 110 (2018) 315, aas-indice-2018.txt l. 420 under l. 382 'XI – ALLOCUTIONES': the Mass at Huanchaco, 20 January 2018, which the index also lists under l. 316 'X – HOMILIAE' (l. 331 '20 » » In Sancta Missa in planitie urbis Huanchacensis. . . . . . . 315'). The fascicle acta-febbraio2018.pdf prints one act at p. 315 (PDF page 141, read 2026-12-26, pdftotext ll. 1-6: '315 / Acta Francisci Pp. / XIV / In Sancta Missa in planitie urbis Huanchacensis.*'; footnote l. 37 '* Die 20 Ianuarii 2018.'), a homily. The same act listed twice: held, the *Homiliae* entry being the act's (owner, 2026-12-26, the deferred addresses' ruling 2).",
  },
  // The deferred addresses, ruling 3: the dates in dispute (issue #81 part 1), dated by ACTA_INDEX_CORRECTIONS so that the
  // hold names the dispute; and four entries of AAS 55 (1963) whose lines the index's layout interleaved.
  "1949:547": {
    indexLine: "» Sept. U Sociis Unionis sodalitatum cui nomen « Mouvement Ouvrier Chré­ / tien de Belgique », ad S. Sedem peregrinantibus ... . . 547",
    reason: "The address to the Mouvement Ouvrier Chrétien de Belgique (AAS 41 (1949) 547, ACTA_INDEX_CORRECTIONS '1949:547'): the act's footnote prints 'Habita die 11 Septembris mensis a. 1948' (PDF page 547 of AAS-41-1949-ocr.pdf, pdftotext l. 34), where the index (`Sept.`, in the volume of 1949) and vatican.va ('Aux membres du Mouvement ouvrier chrétien de Belgique', 11 septembre 1949) give 1949. A disputed date, issue #81 part 1 (owner, 2026-12-26): held until a third source settles the date.",
  },
  "1963:744": {
    indexLine: "» Aug. 30 Moderatoribus atque Sodalibus Congregationis a Missione, qui / tertio et tricesimo Generali Conventui interfuerunt .... 744",
    reason: "Paul VI's address to the Congregation of the Mission (AAS 55 (1963) 744): the act's footnote and the index print 30 August 1963 (PDF page 744 of AAS-55-1963-ocr.pdf, pdftotext l. 31 '* Die 30 Augusti mensis a. 1963.'), vatican.va dates the address 31 August 1963. A disputed date, issue #81 part 1 (owner, 2026-12-26): held until a third source settles the date.",
  },
  "1963:648": {
    indexLine: "Ad clarissimos Viros e Legationibus extra ordinem ad sollemnia ginam 648",
    reason: "AAS 55 (1963), aas-55-1963.txt ll. 649-686 (Paul VI's *Allocutiones*): the index's two-column layout sets here the lines of two entries on one line, and the parser reads an entry from the second column's line with the first column's words. Line 650 sets 'Ad clarissimos Viros e Legationibus extra ordinem ad sollemnia' (the entry at 641) beside 'ginam 648', the end of l. 649 '» Iul. 1 Ad Maiestatis Suas Balduinum, Belgarum Regem, et Fabiolam Re-'. The act at 648 is that address to the King and Queen of the Belgians (PDF page 648 of AAS-55-1963-ocr.pdf, pdftotext l. 6 'Ad Maiestates Suas Balduinum, Belgarum Regem, et Fabiolam Reginam.*', l. 38 '* Die 1 Iulii a. 1963.'), whose line the parser leaves without a page: the entry's description is another act's. Held until a curated entry reads both lines (the deferred addresses, ruling 3; read 2026-12-26).",
  },
  "1963:641": {
    indexLine: "» » » Coronationis missos, quos in Sacello Sixtino Summus Pontifex / comiter excepit 641",
    reason: "AAS 55 (1963), aas-55-1963.txt ll. 649-653 (Paul VI's *Allocutiones*): the index's two-column layout sets the entry's first line, 'Ad clarissimos Viros e Legationibus extra ordinem ad sollemnia' (l. 650), beside 'ginam 648', the end of the line before it, so the parser reads that line as the entry at 648 (held, ACTA_HOLDS '1963:648') and this entry from its last two lines alone, 'Coronationis missos, quos in Sacello Sixtino Summus Pontifex / comiter excepit' (ll. 651-653): its title would lack its beginning. The act at 641 is the address of 1 July 1963 to the extraordinary missions at the coronation (PDF page 641 of AAS-55-1963-ocr.pdf, pdftotext ll. 26-28 'Ad clarissimos autem Viros ex recensitis extra ordinem Legationibus, / quos die prima Iulii in Sacello Sixtino excepit, Summus Pontifex hunc habuit sermonem : / Excellences, chers Messieurs,'), its date the index's. Held until a curated entry reads both lines, as the entry at 648 is (the deferred addresses, ruling 3; CodeRabbit, PR #83; read 2026-12-26).",
  },
  "1963:650": {
    indexLine: "Ad Excellentissimus Viros Leonidam Suzzi-Valli et Stelvium Monti-sidem 650",
    reason: "AAS 55 (1963), aas-55-1963.txt ll. 649-686 (Paul VI's *Allocutiones*): the index's two-column layout sets here the lines of two entries on one line, and the parser reads an entry from the second column's line with the first column's words. Line 657 sets 'Ad Excellentissimus Viros Leonidam Suzzi-Valli et Stelvium Monti-' (the entry at 651, the Captains Regent of San Marino) beside 'sidem 650', the end of l. 656 '» » » Ad Excellentissimum Virum Edmundum de Valera, Hiberniae Prae-'. The act at 650 is the address to President de Valera (PDF page 650 of AAS-55-1963-ocr.pdf, pdftotext l. 54 '* Die 2 Iulii a. 1963', the text in English, continued at 651 ll. 5-16 on Ireland's faith), whose line the parser leaves without a page: the entry's description is another act's. Held until a curated entry reads both lines (the deferred addresses, ruling 3; read 2026-12-26).",
  },
  "1963:652": {
    indexLine: "Iis qui interfuerunt Coetui Romae habito a iuvenibus e variis natio­Secretarium 652",
    reason: "AAS 55 (1963), aas-55-1963.txt ll. 649-686 (Paul VI's *Allocutiones*): the index's two-column layout sets here the lines of two entries on one line, and the parser reads an entry from the second column's line with the first column's words. Line 670 sets 'Iis qui interfuerunt Coetui Romae habito a iuvenibus e variis natio-' (the entry at 687) beside 'Secretarium 652', the end of l. 669 '» » 11 Ad Excellentissimum Virum U Thant, Consilii Nationum Unitarum'. The act at 652 is the address of 11 July 1963 (PDF page 652 of AAS-55-1963-ocr.pdf, pdftotext l. 36 '* Die 11 Iulii a. 1963.'), the index's U Thant line, which the parser leaves without a page: the entry's description is another act's. Held until a curated entry reads both lines (the deferred addresses, ruling 3; read 2026-12-26).",
  },
  "1963:746": {
    indexLine: "Iis qui ex italico clero interfuerunt Coetui XIII per hebdomadam gationis causa susceptis, seu v. «tourisme» ....... 746",
    reason: "AAS 55 (1963), aas-55-1963.txt ll. 649-686 (Paul VI's *Allocutiones*): the index's two-column layout sets here the lines of two entries on one line, and the parser reads an entry from the second column's line with the first column's words. Line 685 sets 'Iis qui ex italico clero interfuerunt Coetui XIII per hebdomadam' (the entry at 750, the clergy week at Orvieto) beside 'gationis causa susceptis, seu v. «tourisme» ....... 746', the end of the entry ll. 683-684 '>•> » 31 Iis qui interfuerunt Coetui ex omnibus nationibus Romae habito; / Consilii Unitarum Nationum opera, de peregrinationibus dele-', which the parser reads as no entry. The act at 746 is that address on tourism (PDF page 746 of AAS-55-1963-ocr.pdf, pdftotext ll. 20-22 'II / Iis qui interfuerunt Coetui … de peregrinationibus delectationis causa …', l. 57 '* Die 31 Augusti mensis a. 1963.'), of 31 August, where the entry inherits the 30th: its description and its day are another act's. Held until a curated entry reads the lines (the deferred addresses, ruling 3; read 2026-12-26).",
  },
  // The deferred addresses, ruling 3: entries dated from the act whose index line the OCR has left no title for.
  "1967:404": {
    indexLine: "» » T Ad Excmos Praesules e Coetu Italicorum Episcoporum, qui Romae / secundo post exactam Oecumenicam Synodum Conventui inter­ / fuerunt 404",
    reason: "The index's day is the OCR's `T` (aas-59-1967.txt l. 632), which the parser reads as no day and leaves at the head of the description, so the title would open `T `. Dated from the act by ACTA_INDEX_CORRECTIONS (the deferred addresses, ruling 3, read 2026-12-26); held until a curated entry or title reads the line, since the record's title would carry the OCR's text, never the act's.",
  },
  "1967:513": {
    indexLine: "» » IO Christifidelibus in Petriana Basilica coram admissis 513",
    reason: "The index's day is the OCR's `IO` (aas-59-1967.txt l. 670), which the parser reads as no day and leaves at the head of the description, so the title would open `IO `. Dated from the act by ACTA_INDEX_CORRECTIONS (the deferred addresses, ruling 3, read 2026-12-26); held until a curated entry or title reads the line, since the record's title would carry the OCR's text, never the act's.",
  },
  "1971:745": {
    indexLine: "» Sept. S Ad Benedictinos monachos, in Sublacensi sacro Specu, quo / Summus Pontifex, proximo iam die Episcopalis Synodi / ineundae, peregrinatus est . 745",
    reason: "The index's day is the OCR's `S` (aas-63-1971.txt l. 609), which the parser reads as no day and leaves at the head of the description, so the title would open `S `. Dated from the act by ACTA_INDEX_CORRECTIONS (the deferred addresses, ruling 3, read 2026-12-26); held until a curated entry or title reads the line, since the record's title would carry the OCR's text, never the act's.",
  },
  "1985:642": {
    indexLine: "» » II Ad Exc.mum Virum Joung Hoon Kang, Coreae apud Sedem / Apostolicam constitutum Legatum 642",
    reason: "The index's day is the OCR's `II` (aas-77-1985.txt l. 325), which the parser reads as no day and leaves at the head of the description, so the title would open `II `. Dated from the act by ACTA_INDEX_CORRECTIONS (the deferred addresses, ruling 3, read 2026-12-26); held until a curated entry or title reads the line, since the record's title would carry the OCR's text, never the act's.",
  },
  "1988:15": {
    indexLine: "sept. Foed. Civ 15",
    reason: "The parsed entry is the second line of the address to President Reagan (aas-80-1988.txt ll. 329-330 '1987 Iun. 6 Ad Exc.mum virum Reginaldum Reagan, Praesidem Americae / sept. Foed. Civ 15'), whose first line the parser leaves without a page and whose `sept.` (of *Septemtrionalis*) it reads as a month: the title would be `Foed. Civ`. Dated from the act by ACTA_INDEX_CORRECTIONS (the deferred addresses, ruling 3, read 2026-12-26); held until a curated entry or title reads the line, since the record's title would carry the OCR's text, never the act's.",
  },
  "1976:265": {
    indexLine: "» Apr. Domini 265",
    reason: "The index runs two entries together here (aas-68-1976.txt ll. 367-368, '» Mart. 15 In Patriarchali Archibasilica Lateranensi, feria V in Cena 7 In Basilica\" Vaticana, i expleto saeculo ab obitu Pii XII P. M. . 216' / '» Apr. Domini 265'): the entry at 265 is the Holy Thursday homily at the Lateran (PDF page 265 of AAS-68-1976-ocr.pdf, pdftotext l. 7 'Domini », Beatissimo Patre Sacrum peragente. *', l. 31 '* Die 15 mensis aprilis a. 1976.'), whose description the parser reads as the single word `Domini`. Dated from the act by ACTA_INDEX_CORRECTIONS (the deferred addresses, ruling 3, read 2026-12-26); held until a curated entry or title reads the line, since the record's title would carry the OCR's text, never the act's.",
  },
  // ... and in the ASS, the three allocutions of issue #81 part 1, keyed `ASS:{volume}:{page}` (curationKey), the indexLine their scanned heading.
  "ASS:37:150": {
    indexLine: "Quam Pius PP. X habuit ad peregrinos operarios Galliae, prosperitatem et gloriam nationis Gallicae adseribens eius­ dem fidelitati ac devotioni erga Ecclesiam catholicam (i).",
    reason: "Pius X's address to the French workers' pilgrimage (ASS 37 (1904) 150): the store dates the speeches it answers 8 September 1904 (ass-37-1904.txt p. 150 l. 17), vatican.va dates the address 9 September 1904 ('Soyez les bienvenus'). The date is ASS_READINGS 'ASS:37:150', the store's. A disputed date, issue #81 part 1 (owner, 2026-12-26): held until a third source settles it.",
  },
  "ASS:37:154": {
    indexLine: "Pii PP. X ad Gallicam Societatem iuvenum de « Sillon », eo­ rum in fide et in opere fortitudinem commendantis (i).",
    reason: "Pius X's address to the Sillon (ASS 37 (1904) 154): the store's day is the OCR's `n` (ass-37-1904.txt p. 154 l. 27 'die n septembris igo4'), vatican.va dates the address 2 September 1904 ('Al movimento Le Sillon'). The date is ASS_READINGS 'ASS:37:154', the store's. A disputed date, issue #81 part 1 (owner, 2026-12-26): held until a third source settles it.",
  },
  "ASS:40:667": {
    indexLine: "Pii PP. X ad Legationem extraordinariam Abyssiniae (i).",
    reason: "Pius X's address to the extraordinary legation of Abyssinia (ASS 40 (1907) 667): the store's footnote dates the legate's speech 7 October 1907 (ass-40-1907.txt p. 667 l. 36), vatican.va dates the address 8 October 1907 ('Alla legazione straordinaria d'Abissinia'). The date is ASS_READINGS 'ASS:40:667', the store's. A disputed date, issue #81 part 1 (owner, 2026-12-26): held until a third source settles it.",
  },
  // PR #83's second review: a title the OCR misspells (`ineridianae` for *meridianae*) and the line cut at its wrap
  // (`occasione visi-`), the entry's date already corrected by ACTA_INDEX_CORRECTIONS '1977:575'. Held, as the
  // misspelled incipits above are, rather than minting a title the act does not print.
  "1977:575": {
    indexLine: "» » Ad sacros Praesules ineridianae Gallicae regionis, occasione visi- / 575",
    reason: "the index's `ineridianae Gallicae regionis, occasione visi-` is the OCR's misspelling, cut at the line's wrap: the address of 4 June 1977 "
      + "(AAS 69 (1977) 575, PDF page 575 of AAS-69-1977-ocr.pdf, pdftotext, read 2026-12-26) is headed 'Ad sacros Praesules meridianae Galliae "
      + "Regionis, occasione ipsorum visitationis « Ad limina » coram admissos.*'. A record created from the line would carry a title the act does "
      + "not print; held until a title correction can be curated (aas-69-1977.txt l. 360).",
  },
};

export interface PageCorrection {
  /** The page the index line prints, as the parser reads it; the row applies only while it still does. */
  printed: number;
  /** The page the volume opens the act at. */
  page: number;
  /** The index line, quoted as extracted. */
  indexLine: string;
  /** What the volume prints at the corrected page (heading, incipit, dating formula), what the printed page opens instead, and where both were read. */
  evidence: string;
}

/**
 * Pages the index prints wrongly for an entry it dates and names -- the OCR's reading of a
 * digit (`530` for 539, `205` for 265) or the index's own slip (`946` for 947) -- keyed
 * `{source}|{pageless key}` as the readings are, each row giving the page the volume
 * opens the act at, with both pages read. Applied first of all in the join (join.ts,
 * applyPageCorrections), so the matcher, the creator and the shared-page check see the
 * act's page; a row whose entry the parser no longer opens, or whose printed page the
 * index no longer reads, is a hard error. The first eight rows are the cases phases 2b-ii-c,
 * 2b-iii-a and 2b-iii-b named for this table (PR #37, #40, #41); every page was read in
 * the volume text on 2026-09-21. The nineteen after them are the deferred addresses' (ruling 2): sixteen
 * from the shared pages, three from the shifted page column of AAS 80 (1988); read on 2026-12-26.
 * Then the journeys' Mass at Mount Hagen, AAS 76 (1984) 1007 (Task 4b review, 2026-12-26), and the address to the
 * sick at Vienna, AAS 76 (1984) 160, which the sub-heading rule creates beside the Hofburg address (2026-12-28), and the Lyon
 * amphitheatre, AAS 79 (1987) 295 (the same, §11.6).
 */
export const ACTA_PAGE_CORRECTIONS: Readonly<Record<string, PageCorrection>> = {
  // AAS 17 (1925): the index gives *Ex Apostolico officio* (Valença, 27 March 1925) the page
  // `289`, which the volume gives to *Inter praecipuas* (6 January 1925, a curated reading
  // above); the constitution opens at 516.
  '1925|1925-03-27|CONSTITUTIONES APOSTOLICAE|Ex Apostolico officio|Erectionis dioecesis Valentinae': {
    printed: 289,
    page: 516,
    indexLine: '              martii            27       Ex Apostolico officio. - Erectionis dioecesis Valentinae                                                         289',
    evidence: "AAS 17 (1925) p. 516 (PDF page 516 of AAS-17-1925-ocr.pdf, read 2026-09-21) prints, after the end of the constitution before it, 'II / VALENTINA IN BRASILIA ERECTIONIS DIOECESIS / PIUS EPISCOPUS SERVUS SERVORUM DEI AD PERPETUAM REI MEMORIAM / Ex Apostolico officio Nobis commisso ad Nos spectat …', dated 'anno Domini millesimo nongentesimo vigesimo quinto, die vigesima septima mensis martii, Pontificatus Nostri anno quarto' (p. 518). P. 289 opens *Inter praecipuas* (the ecclesiastical province of San Cristóbal, 6 January 1925), the act the reading above cites there.",
  },
  // AAS 19 (1927): the OCR reads `205` for 265 on *Pro Apostolico* (Vicenza and Padua, 28
  // January 1927) -- p. 205 opens the letter *Quoniam annus* -- and `268` for 267 on *Quae ad
  // rei* (Mackenzie and Athabaska, 15 March 1927), whose last lines and formula are on 268.
  '1927|1927-01-28|CONSTITUTIONES APOSTOLICAE|Pro Apostolico|Dismembrationis et aggregationis, inter dioec. Pata viii. et': {
    printed: 205,
    page: 265,
    indexLine: '   » » 28 Pro Apostolico. - Dismembrationis et aggregationis, inter / dioec. Pata viii. et Vicentin. 205',
    evidence: "AAS 19 (1927) p. 265 (PDF page 265 of AAS-19-1927-ocr.pdf, read 2026-09-21), the first page of the fascicle of 1 August 1927 (Num. 8), prints 'ACTA PII PP. XI / CONSTITUTIO APOSTOLICA / VICENTINA ET PATAVINA / DISMEMBRATIONIS ET AGGREGATIONIS / PIUS EPISCOPUS SERVUS SERVORUM DEI AD PERPETUAM REI MEMORIAM / Pro Apostolico munere quo, licet immerito, fungimur …', dated 'anno Domini millesimo nongentesimo vigesimo septimo, die vigesima octava mensis Ianuarii, Pontificatus Nostri anno quinto' (p. 266). P. 205 opens 'EPISTOLAE / I / AD EMUM P. D. ALEXIUM … CARD. CHAROST … / Quoniam annus mox celebrabitur' (14 March 1927).",
  },
  '1927|1927-03-15|LITTERAE APOSTOLICAE|Quae ad rei|Nova delimitatio inter vicariatus apostolicos de Mackenzie e': {
    printed: 268,
    page: 267,
    indexLine: '   » » 15 Quae ad rei. - Nova delimitatio inter vicariatus apostoli­ / cos de Mackenzie et de Athabaska, qui est in posterum / de Grouard denominandus 268',
    evidence: "AAS 19 (1927) p. 267 (PDF page 267 of AAS-19-1927-ocr.pdf, read 2026-09-21) prints 'LITTERAE APOSTOLICAE / I / NOVA DELIMITATIO INTER VICARIATUS APOSTOLICOS DE MACKENZIE ET DE ATHABASKA, QUI EST IN POSTERUM DE GROUARD DENOMINANDUS. / PIUS PP. XI / Ad futuram rei memoriam. — Quae ad rei sacrae procurationem melius gerendam …', dated 'die xv mensis Martii anno MDCCCCXXVII, Pontificatus Nostri sexto' (p. 268). P. 268 prints the letter's end and then 'II / IMMUTATIO FINIUM INTER VICARIATUM APOSTOLICUM DE ORANGE … / In omnes catholici orbis partes' (16 March 1927), the act the index cites at 268 too.",
  },
  // AAS 22 (1930): three pages the OCR misread -- `323` for 319 (the beatification of Konrad
  // von Parzham, 15 June 1930; p. 323 prints the letter's end and opens the epistle *Nono
  // exeunte saeculo*), `530` for 539 (*Casti connubii*; p. 530 is inside the Christmas
  // address to the cardinals) and `307` for 337 (the motu proprio *In allocutione*; p. 307
  // opens the public consistory of 3 July 1930). Each was held for this table by phase
  // 2b-iii-a (PR #40): the ACTA_HOLDS row on the motu proprio is retired with this one.
  '1930|1930-06-15|LITTERAE APOSTOLICAE|Ordinis Capuccinarum|Venerabilis Servus Dei CoDradus a Parzham, laicus professus ': {
    printed: 323,
    page: 319,
    indexLine: '  » » 15 Ordinis Capuccinarum. - Venerabilis Servus Dei CoDradus / a Parzham, laicus professus Ordinis Minorum Capucci­ / norum, Beatus renuntiatur 323',
    evidence: "AAS 22 (1930) p. 319 (PDF page 319 of AAS-22-1930-ocr.pdf, read 2026-09-21) prints, after a letter dated 8 June 1930, 'III / VENERABILIS SERVUS DEI CONRADUS A PARZHAM LAICUS PROFESSUS ORDINIS MINORUM CAPUCCINORUM BEATUS RENUNTIATUR. / PIUS PP. XI / Ad perpetuam rei memoriam. — Ordinis Capuccinorum sodales inter laicos satis compertum est …' (the index's *Capuccinarum* is its own reading), dated 'die xv mensis Iunii, anno MDCCCCXXX, Pontificatus Nostri nono' (p. 323). P. 323 prints that formula and opens 'V / EPISTOLA / AD EMUM P. D. IUSTINIANUM … CARD. SERÉDI … / Nono exeunte saeculo' (2 June 1930).",
  },
  '1930|????-12-31|LITTERAE ENCYCLICAE|Casti connubii|Ad venerabiles fratres Patriarchas, Primates, Archiepiscopos': {
    printed: 530,
    page: 539,
    indexLine: '  » Dec. 31 Casti connubii. - Ad venerabiles fratres Patriarchas, Pri­ / mates, Archiepiscopos, Episcopos, aliosque locorum / Ordinarios, pacem et communionem cum Apostolica / Sede habentes: de Matrimonio christiano spectatis / praesentibus familiae et societatis conditionibus, ne­ / cessitatibus, erroribus, vitiis . 530',
    evidence: "AAS 22 (1930) p. 539 (PDF page 539 of AAS-22-1930-ocr.pdf, read 2026-09-21) prints, after the last lines of the Christmas address to the cardinals, 'LITTERAE ENCYCLICAE / AD VENERABILES FRATRES PATRIARCHAS, PRIMATES, ARCHIEPISCOPOS, EPISCOPOS ALIOSQUE LOCORUM ORDINARIOS, PACEM ET COMMUNIONEM CUM APOSTOLICA SEDE HABENTES: DE MATRIMONIO CHRISTIANO … / PIUS PP. XI / VENERABILES FRATRES SALUTEM ET APOSTOLICAM BENEDICTIONEM / Casti connubii quanta sit dignitas …', dated 'die xxxi mensis Decembris anno MDCCCCXXX, Pontificatus Nostri nono' (p. 592; the OCR's `xxxr`). P. 530 is inside that address. The entry's year is a ditto under the `1J30` the OCR reads for 1930 (the correction row on *Ad salutem* above); with its page corrected it matches the shelf record `mag:pius-xi/casti-connubii-1930` through the correction keyed on this page.",
  },
  '1930|1930-08-05|MOTU PROPRIO|In allocutione|De novo opere in locum Leoniani operis de Fidei praeservatio': {
    printed: 307,
    page: 337,
    indexLine: '  » Aug. 5 In allocutione. - De novo opere in locum Leoniani operis / de Fidei praeservatione sufficiendo 307',
    evidence: "AAS 22 (1930) p. 337 (PDF page 337 of AAS-22-1930-ocr.pdf, read 2026-09-21), the first page of the fascicle of 7 August 1930 (Num. 8), prints 'ACTA PII PP. XI / MOTU PROPRIO / DE NOVO OPERE IN LOCUM LEONIANI OPERIS DE FIDEI PRAESERVATIONE SUFFICIENDO. / PIUS PP. XI / In Allocutione habita in Consistorio …', dated 'die v mensis Augusti, in festo Dedicationis Sanctae Mariae ad Nives, anno MDCCCCXXX, Pontificatus Nostri nono' (p. 340). P. 307 opens 'II. - CONSISTORIUM PUBLICUM / Feria V, 3 Iulii 1930 …'. The entry's year is the parser's repair of `1030`, confirmed by the row on p. 87 above.",
  },
  // AAS 76 (1984) and 82 (1990), the two pages phase 2b-ii-c found two acts cited at where the
  // volume prints one (PR #37): the index's `946` for Cabinda's constitution, which opens at
  // 947 (p. 946 opens Port Blair's), and its `43` for *Fidelem populum*, which opens at 42
  // (p. 43 opens *Inter sacras aedes*).
  '1984|1984-07-02|CONSTITUTIONES APOSTOLICAE|Catholicae prosperitas|In Angola nova dioecesis conditur Cabindana nomine': {
    printed: 946,
    page: 947,
    indexLine: '  » Iul. 2 CABINDANA. Catholicae prosperitas. - In Angola nova dioecesis / conditur Cabindana nomine 946',
    evidence: "AAS 76 (1984) p. 947 (PDF page 947 of AAS-76-1984-ocr.pdf, read 2026-09-21) prints, after the end of Port Blair's constitution, 'III / CABINDANA / In Angola nova dioecesis conditur Cabindanae nomine. / IOANNES PAULUS EPISCOPUS SERVUS SERVORUM DEI AD PERPETUAM REI MEMORIAM / Catholicae prosperitas communitatis in Angoliensi natione …', dated 'die altero mensis Iulii, anno Domini millesimo nongentesimo octogesimo quarto, Pontificatus Nostri sexto' (p. 948). P. 946 opens *Ex quo Christus* (Portus Blairensis, 22 June 1984), which the index cites there.",
  },
  '1990|1989-10-10|LITTERAE APOSTOLICAE|Fidelem populum|B.M.V, in caelum Assumpta dioecesis Bataënsis Patrona confir': {
    printed: 43,
    page: 42,
    indexLine: '   » » 10 Fidelem populum. - B.M.V, in caelum Assumpta dioecesis Ba- / taënsis Patrona confirmatur 43',
    evidence: "AAS 82 (1990) p. 42 (PDF page 42 of AAS-82-1990-ocr.pdf, read 2026-09-21) prints, after a letter dated 23 September 1989, 'II / Beata Maria Virgo in caelum Assumpta dioecesis Bataënsis Patrona confirmatur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — Fidelem populum, ad beatam patriam …' (10 October 1989). P. 43 opens *Inter sacras aedes* (Ouidah, 9 November 1989), which the index cites there.",
  },
  // The deferred addresses (owner, 2026-12-26, ruling 2): an address or homily the index cites at its
  // neighbour's page, each held page-shared until now; every page read in the volume on 2026-12-26. The
  // correction releases the neighbour too.
  // AAS 32 (1940): the index's `116` for the Easter homily, which opens at 146 (p. 116 opens the constitution *Aleppensis*).
  "1940|1940-03-24|HOMILIAE||A Sanctissimo D. N. Pio Pp. XII, in Basilica Vaticana habita": {
    printed: 116,
    page: 146,
    indexLine: "1940 Martii 24 A Sanctissimo D. N. Pio Pp. XII, in Basilica Vaticana / habita, inter sacra Paschatis sollemnia .... 116",
    evidence: "AAS 32 (1940) p. 146 (PDF page 146 of AAS-32-1940-ocr.pdf, read 2026-12-26, pdftotext ll. 28-30) prints 'HOMILIA / A SANCTISSIMO D. N. PIO PP. XII, DIE XXIV MENSIS MARTII ANNI MDCCCCXXXX IN BASILICA VATICANA HABITA, INTER SACRA PASCHATIS SOLLEMNIA.' and opens 'Venerabiles Fratres ac Dilecti Filii,' (l. 32). P. 116 (ll. 26-41) opens 'IV / ALEPPENSIS (DE ISTANBUL) / A VICARIATU APOSTOLICO ALEPPENSI TERRITORIA URBIUM « ADANA », « MERSINA » AC « TARSO » SEPARANTUR ATQUE VICARIATUI APOSTOLICO DE ISTANBUL ADIUNGUNTUR' (9 December 1939), which the index cites there (aas-32-1940.txt l. 91) and the pinned `mag:pius-xii/papal-bull-1939-12-09` carries. The homily's line is aas-32-1940.txt l. 345 under l. 344 'VIII - HOMILIAE'.",
  },
  // AAS 47 (1955): the index's `755` for the address to the European Broadcasting Union, which opens at 775 (p. 755 opens *Etsi paterna*).
  "1955|1955-10-21|ALLOCUTIONES||Iis qui interfuerunt Conventui totius Unionis Europaeae de R": {
    printed: 755,
    page: 775,
    indexLine: "» 21 Iis qui interfuerunt Conventui totius Unionis Europaeae de / Radiodiffusione, Romae habito 755",
    evidence: "AAS 47 (1955) p. 775 (PDF page 775 of AAS-47-1955-ocr.pdf, read 2026-12-26, pdftotext ll. 31-32) prints 'II / Iis qui interfuerunt Conventui totius Unionis Europaeae de Radiodiffusione, Romae habito. *', opening 'En vous souhaitant une cordiale bienvenue, Messieurs' (l. 33), the footnote 'Habita die 21 Octobris mensis a. 1955' (l. 37). P. 755 (ll. 58-68) opens 'II / S. IOSEPHI DE AMAZONES / APOSTOLICA PRAEFECTURA S. IOSEPHI DE AMAZONES AD GRADUM PERDUCITUR APOSTOLICI VICARIATUS …' (3 July 1956), which the index cites there (aas-47-1955.txt l. 165) and the pinned `mag:pius-xii/etsi-paterna-1956` carries. The address's line is aas-47-1955.txt l. 490 under l. 441 'VIII - ALLOCUTIONES'.",
  },
  // AAS 52 (1960): the index's `1001` for the address to the preparatory commissions of Vatican II, which opens at 1004 (p. 1001 opens *Quemadmodum Apostolici*).
  "1960|1960-11-14|ALLOCUTIONES||Habita in Petriana Basilica ad consilia coetusque Concilio V": {
    printed: 1001,
    page: 1004,
    indexLine: "» » 14 Habita in Petriana Basilica ad consilia coetusque Concilio Va­ / ticano II apparando . 1001",
    evidence: "AAS 52 (1960) p. 1004 (PDF page 1004 of AAS-52-1960-ocr.pdf, read 2026-12-26, pdftotext ll. 5-9) prints 'ALLOCUTIONES / I / Habita in Petriana Basilica ad consilia coetusque Concilio Vaticano II apparando. * / Venerabiles Fratres, dilecti filii,', the footnote 'Die 14 Novembris mensis a. 1960' (l. 33). P. 1001 (ll. 14-18) opens 'II / NOVA DELEGATIO APOSTOLICA INSULAE MADAGASCARIAE ERIGITUR / IOANNES PP. XXIII / Ad perpetuam rei memoriam. — Quemadmodum Apostolici officii' (3 May 1960), which the index cites there (aas-52-1960.txt l. 287) and the shelf record `mag:ioannes-xxiii/quemadmodum-apostolici-1960` carries. The address's line is aas-52-1960.txt l. 540 under l. 427 'XIII - ALLOCUTIONES'.",
  },
  // AAS 68 (1976): the index's `489` for the address to the Libreria Editrice Vaticana, which opens at 498, the digits transposed (p. 489 opens *Ut de latere*).
  "1976|1976-07-10|ALLOCUTIONES||Ad Moderatorem et administros Officinae Librariae, cui est v": {
    printed: 489,
    page: 498,
    indexLine: "» » 10 Ad Moderatorem et administros Officinae Librariae, cui est vulgo / appellatio « Libreria Editrice Vaticana », quinquaginta exactis / annis ab eius constitutione 489",
    evidence: "AAS 68 (1976) p. 498 (PDF page 498 of AAS-68-1976-ocr.pdf, read 2026-12-26, pdftotext ll. 19-24) prints 'ALLOCUTIONES / I / Ad Moderatorem et administros Officinae Librariae, cui vulgo appellatio « Libreria Editrice Vaticana », quinquaginta exactis annis ab eius constitutione. * / Carissimi figli della Libreria Editrice Vaticana,', the footnote 'Die 10 mensis iulii a. 1976' (l. 31). P. 489 (ll. 17-20) opens the apostolic letter '… Mariae Droste zu Vischering a divino Corde Iesu honores Beatorum deferuntur. / PAULUS PP. VI / Ad perpetuam rei memoriam. — Ut de latere Christi' (1 November 1975), which the index cites there (aas-68-1976.txt l. 141) and the pinned `mag:paulus-vi/ut-de-latere-1975` carries. The address's line is aas-68-1976.txt l. 474 under l. 389 'XIV - ALLOCUTIONES'.",
  },
  // AAS 69 (1977): the index's `528` for the address to the bishops of Provence-Méditerranée, which opens at 523 (p. 528 opens the next address, to Madagascar's bishops, which the index also cites at 528).
  "1977|1977-05-05|ALLOCUTIONES||Ad sacros Praesules Galliae ecclesiasticarum circumscription": {
    printed: 528,
    page: 523,
    indexLine: "» » 5 Ad sacros Praesules Galliae ecclesiasticarum circumscriptionum / Mediterraneam Provinciam spectantium, occasione visitationis / 528",
    evidence: "AAS 69 (1977) p. 523 (PDF page 523 of AAS-69-1977-ocr.pdf, read 2026-12-26, pdftotext ll. 5-7) prints 'VI / Ad sacros Praesules ecclesiasticarum Galliae circumscriptionum Mediterraneam Provinciam spectantium, occasione visitationis « Ad limina » coram admissos. / Chers Frères', the footnote 'Die 5 m. maii a. 1977' (l. 34). P. 528 (ll. 19-21) opens 'VII / Ad Madagascariae sacros Praesules, occasione visitationis « Ad limina » coram admissos.*' (6 May 1977), cited there by the index's next line (aas-69-1977.txt l. 346). The entry's line is aas-69-1977.txt l. 343 under l. 256 'VIII - ALLOCUTIONES'.",
  },
  // AAS 70 (1978): the index's `747` for John Paul I's greeting to the Mayor of Rome on the day he took possession of the Lateran, which the volume prints at 746 (p. 747 opens the Lateran homily). The entry and the homily are dated 23 September 1978 (ACTA_INDEX_CORRECTIONS '1978:746', '1978:747'; issue #81).
  "1978|1978-09-13|ALLOCUTIONES||Ad Romanae Civitatis supremum Moderatorem": {
    printed: 747,
    page: 746,
    indexLine: "» » 13 Ad Romanae Civitatis supremum Moderatorem 747",
    evidence: "AAS 70 (1978) p. 746 (PDF page 746 of AAS-70-1978-ocr.pdf, read 2026-12-26, pdftotext ll. 5-8) prints, in the narrative begun on p. 745 (l. 31 'Statuto die 13 m. septembris, e Vaticanis Aedibus profectus, Patriarchalem Basilicam Lateranensem Ioannes Paulus I adiit'), 'Consistens ad Capitolium, Civitatis Moderatorem his verbis salutavit : / Onorevole Signor Sindaco, / Le sono vivamente grato per queste espressioni deferenti e sincere'. P. 747 (ll. 5-12) prints 'In Lateranensem deinde Basilicam ingressus est … hanc Homiliam pronuntiavit … / Ringrazio di cuore il Cardinale Vicario', the homily the index cites there (aas-70-1978.txt l. 400 under l. 396 'III - HOMILIAE'). The address's line is aas-70-1978.txt l. 417 under l. 404 'IV - ALLOCUTIONES'.",
  },
  // AAS 70 (1978): the index's `983` for John Paul II's address to the extraordinary missions, which opens at 978 (p. 983 opens his greeting to the Mayor of Rome, which the index also cites at 983); the index's page column is broken by the OCR here.
  "1978|1978-10-23|ALLOCUTIONES||Ad Legationes extra ordinem, eadem de causa praesentes": {
    printed: 983,
    page: 978,
    indexLine: "» » 23 Ad Legationes extra ordinem, eadem de causa praesentes . . 983",
    evidence: "AAS 70 (1978) p. 978 (PDF page 978 of AAS-70-1978-ocr.pdf, read 2026-12-26, pdftotext ll. 13-16) prints 'Postridie autem, 23 m. octobris, mane, clarissimos eosdem Viros ex supra recensitis extra Ordinem Legationibus, in Aula Benedictionum coram admissos, consalutavit ad eosque hanc allocutionem habuit: / Excellences, Mesdames, Messieurs,'. P. 983 (ll. 18-21) prints 'Statuto die 12 m. novembris … Consistens ad Capitolium, Civitatis supremum Moderatorem hisce verbis resalutavit : / Signor Sindaco!' (12 November 1978), which the index cites there (aas-70-1978.txt l. 463). The entry's line is aas-70-1978.txt l. 462 under l. 446 'II - ALLOCUTIONES'.",
  },
  // AAS 74 (1982): the index's `436` for the address to bishops of Nigeria, which opens at 434 (p. 436 opens the next address, to the bishops of Piedmont, which the index also cites at 436).
  "1982|1982-01-21|ALLOCUTIONES||Ad quosdam Nigeriae sacros praesules occasione oblata «ad Li": {
    printed: 436,
    page: 434,
    indexLine: "» » 21 Ad quosdam Nigeriae sacros praesules occasione oblata «ad Li­ / mina » visitationis coram admissos 436",
    evidence: "AAS 74 (1982) p. 434 (PDF page 434 of AAS-74-1982-ocr.pdf, read 2026-12-26, pdftotext ll. 15-17) prints 'VIII / Ad quosdam Nigeriae sacros praesules occasione oblata « ad Limina » visitationis coram admissos. *', the footnote 'Die 21 m. Ianuarii a. 1982' (l. 69). P. 436 (ll. 45-46) opens 'IX / Ad Pedemontii et Vallis Augustanae episcopos occasione oblata « ad Limina » visitationis coram admissos. *' (23 January 1982), cited there by the index's next line (aas-74-1982.txt l. 481). The entry's line is aas-74-1982.txt l. 479 under l. 370 'X - ALLOCUTIONES'.",
  },
  // AAS 76 (1984): the index's `260` for the address to bishops of Mexico, which opens at 360 (p. 260 opens *Fuisse Mariam*).
  "1984|1983-10-01|ALLOCUTIONES||Ad quosdam Mexici episcopos occasione oblata « ad Limina » v": {
    printed: 260,
    page: 360,
    indexLine: "» Oct. 1 Ad quosdam Mexici episcopos occasione oblata « ad Limina » / visitationis coram admissos 260",
    evidence: "AAS 76 (1984) p. 360 (PDF page 360 of AAS-76-1984-ocr.pdf, read 2026-12-26, pdftotext ll. 16-20) prints 'II / Ad quosdam Mexici episcopos occasione oblata « ad Limina » visitationis coram admissos.* / Queridos Hermanos en el episcopado:', the footnote '* Die 1 m. Octobris a. 1983.' (l. 40). P. 260 (ll. 4-10) opens 'LITTERAE APOSTOLICAE / I / Maria, « Dei Mater », dioecesis Phanthietensis, in Vietnamia, Patrona confirmatur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — Fuisse Mariam' (24 November 1983), which the index cites there (aas-76-1984.txt l. 176) and the shelf record `mag:ioannes-paulus-ii/fuisse-mariam-1983` carries. The address's line is aas-76-1984.txt l. 316 under l. 277 'XI - ALLOCUTIONES'.",
  },
  // AAS 77 (1985): the index's `137` for the address to the Italian bishops, which opens at 139 (p. 137 opens the address to the Argentine ambassador, which the index also cites at 137).
  "1985|1984-10-15|ALLOCUTIONES||Ad Italiae episcopos coram admissos": {
    printed: 137,
    page: 139,
    indexLine: "» » 15 Ad Italiae episcopos coram admissos 137",
    evidence: "AAS 77 (1985) p. 139 (PDF page 139 of AAS-77-1985-ocr.pdf, read 2026-12-26, pdftotext ll. 5-6) prints 'V / Ad Italiae episcopos coram admissos.*', the footnote 'Die 15 m. Octobris a. 1984' (l. 37). P. 137 (ll. 5-7) opens 'IV / Ad Exc.mum Virum Iacobum Emmanuel de Estrada, Argentinae apud Sedem Apostolicam constitutum Legatum.*' (9 October 1984), cited there by the index's line before (aas-77-1985.txt l. 267). The entry's line is aas-77-1985.txt l. 270 under l. 261 'XIII - ALLOCUTIONES'.",
  },
  // AAS 78 (1986): the index's `1225` for the address to the priests of Cesena, which opens at 1235 (p. 1225 opens the address to members of the Opera di Maria, which the index also cites at 1225).
  "1986|1986-05-10|ALLOCUTIONES||Cesenae, ad presbyteros": {
    printed: 1225,
    page: 1235,
    indexLine: "» » 10 Cesenae, ad presbyteros 1225",
    evidence: "AAS 78 (1986) p. 1235 (PDF page 1235 of AAS-78-1986-ocr.pdf, read 2026-12-26, pdftotext ll. 28-29) prints 'VII / Cesenae, in Italia, ad presbyteros habita.*', the footnote 'Die 10 m. Maii a. 1986' (l. 50). P. 1225 (ll. 25-26) opens 'V / Ad quosdam sodales Operis Mariae coram admissos.*' (4 May 1986), cited there by the index's line before (aas-78-1986.txt l. 387). The entry's line is aas-78-1986.txt l. 390 under l. 206 'X - ALLOCUTIONES'.",
  },
  // AAS 79 (1987): the index's `1503` for the address to the bishops of Malta, which opens at 1513 (p. 1503 opens the address to the Liberian ambassador, which the index also cites at 1503).
  "1987|1987-06-04|ALLOCUTIONES||Melitae episcopis": {
    printed: 1503,
    page: 1513,
    indexLine: "» Melitae episcopis 1503",
    evidence: "AAS 79 (1987) p. 1513 (PDF page 1513 of AAS-79-1987-ocr.pdf, read 2026-12-26, pdftotext ll. 43-44) prints 'XIV / Ad Melitae episcopos sacra limina visitantes.*', the footnote 'Die 4 m. Iunii a. 1987' (l. 72). P. 1503 (ll. 25-27) opens 'XI / Ad exc.mum virum Guillelmum A. Givens, Liberiae apud Sanctam Sedem constitutum Legatum.*' (1 June 1987), cited there by the index's line before (aas-79-1987.txt l. 401). The entry's line is aas-79-1987.txt l. 406 under l. 258 'X - ALLOCUTIONES'. The volume's Index generalis gives Malta 1513 (evidence of 2026-12-26, its p. 1571 l. 32).",
  },
  // AAS 80 (1988): the index's `1347` for the address to the ambassador of Gabon, which opens at 1346 (p. 1347 opens the address to the bishops of Mali, which the index also cites at 1347). The key carries the parser's date, February: the volume dates both addresses March (below), the month the index prints as ` 4 Mart. 3` (aas-80-1988.txt l. 451), which the parser reads into the fused entry at 1296 (report §2.2), so the chain 1988-02-04…26 (pp. 1299-1347) carries a wrong month, which the ACTA_INDEX_CORRECTIONS rows '1988:1299' … '1988:1347' re-date to March (the deferred addresses, ruling 3). The key goes stale only if the parser learns to read that token: page corrections apply before index splits (join.ts), a split only inserts its row's entry and re-dates no ditto entry after it, and ACTA_INDEX_CORRECTIONS dates apply after the join.
  "1988|1988-02-25|ALLOCUTIONES||Ad Exc.mum virum Ioannem C. Labouba, Gabonis apud S. Sedem L": {
    printed: 1347,
    page: 1346,
    indexLine: "» » 25 Ad Exc.mum virum Ioannem C. Labouba, Gabonis apud S. Se­ / dem Legatum 1347",
    evidence: "AAS 80 (1988) p. 1346 (PDF page 1346 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext ll. 13-15) prints 'XV / Ad exc.mum virum Ioannem Claudium Labouba, Gabonis apud Sanctam Sedem Legatum.*', the footnote 'Die 25 m. Martii a. 1988' (l. 46). P. 1347 (ll. 27-28) opens 'XVI / Ad Maliae episcopos sacra limina visitantes.*' (footnote l. 43 'Die 26 m. Martii a. 1988'), cited there by the index's next line (aas-80-1988.txt l. 478). The entry's line is aas-80-1988.txt l. 476 under l. 327 'XII - ALLOCUTIONES'.",
  },
  // AAS 82 (1990): the index's `422` for the homily of the canonisation of Agnes of Bohemia and Albert Chmielowski, which opens at 427 (p. 422 opens the homily of 1 November 1989, which the index also cites at 422).
  "1990|1989-11-12|HOMILIAE||Ob decretos Agneti de Bohemia et Alberto Chmielowski Sanctor": {
    printed: 422,
    page: 427,
    indexLine: "» » 12 Ob decretos Agneti de Bohemia et Alberto Chmielowski Sanc­ / torum honores . . 422",
    evidence: "AAS 82 (1990) p. 427 (PDF page 427 of AAS-82-1990-ocr.pdf, read 2026-12-26, pdftotext ll. 16-18) prints 'II / In Petriana basilica habita ob decretos Beatis Agneti a Bohemia et Alberto Chmielowski Sanctorum caelitum honores.*', the footnote 'Die 12 m. Novembris a. 1989' (l. 50). P. 422 (ll. 15-18) opens 'HOMILIAE / I / In foro S. Petri habita ob decretos Dei Servis Gaspari Bertoni et Richardo Pampuri Beatorum caelitum honores.*' (1 November 1989), cited there by the index's line before (aas-82-1990.txt l. 190). The entry's line is aas-82-1990.txt l. 192 under l. 182 'XI - HOMILIAE'.",
  },
  // AAS 94 (2002): the index's `21` for the address to the bishops of Nicaragua, which opens at 40 -- the parser read the day, 21, as the page, the page column standing apart (p. 21 opens *Utinam beatam*).
  "2002|2001-09-21|ALLOCUTIONES||Ad episcopos Nicaraguae": {
    printed: 21,
    page: 40,
    indexLine: "» » 21 Ad episcopos Nicaraguae 21",
    evidence: "AAS 94 (2002) p. 40 (PDF page 40 of AAS-94-2002-ocr.pdf, read 2026-12-26, pdftotext ll. 21-23) prints 'III / Ad episcopos Nicaraguae.* / Amadísimos Hermanos en el episcopado:', the footnote '* Die 21 Septembris 2001.' (l. 31). P. 21 (ll. 5-9) opens 'V / Venerabili Dei Servae Mariae a Sancti Ioannis Patrocinio Beatorum honores decernuntur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — « Utinam beatam' (11 March 2001), which the index cites there (aas-94-2002.txt l. 125) and the shelf record `mag:ioannes-paulus-ii/utinam-beatam-2001` carries. The address's line is aas-94-2002.txt l. 239 under l. 233 'XI - ALLOCUTIONES'.",
  },
  // AAS 106 (2014): the index's `69` for the homily of the Baptism of the Lord, which opens at 68 (p. 69 opens the vespers homily of 25 January, which the index also cites at 69).
  "2014|2014-01-12|HOMILIAE||In Die Festo Baptismatis Domini, dum S.P. Eucharistiam celeb": {
    printed: 69,
    page: 68,
    indexLine: "» » 12 In Die Festo Baptismatis Domini, dum S.P. Eucharistiam ce- / lebrat atque nonnullos pueros Sacro Fonte lustrat . . . 69",
    evidence: "AAS 106 (2014) p. 68, the fascicle acta-febbraio2014.pdf (PDF page 6, read 2026-12-26, pdftotext ll. 1-6), prints '68 / … / II / In Die Festo Baptismatis Domini, dum Summus Pontifex Eucharistiam celebrat atque nonnullos pueros Sacro Fonte lustrat.*', the footnote '* Die 12 Ianuarii 2014.' (l. 29). P. 69 (PDF page 7, ll. 3-6) opens 'III / Exeunte Hebdomada Precationis pro Unitate Christianorum.*' (footnote l. 33 '* Die 25 Ianuarii 2014.'), cited there by the index's next line (aas-indice-2014.txt l. 221). The entry's line is aas-indice-2014.txt ll. 219-220 under l. 209 'VII – HOMILIAE'.",
  },
  // AAS 80 (1988): the index's page column shifted across four addresses of May 1988 (1532/1538/1543/1546,
  // owner 2026-12-26): three corrections, Zambia's 1538 being right. Two of the entries were created by PR #80
  // and take their corrected references; the report lists them in §0.
  "1988|1988-05-03|ALLOCUTIONES||Ad Italiae episcopos": {
    printed: 1538,
    page: 1532,
    indexLine: "  » » 3 Ad Italiae episcopos 1538",
    evidence: "AAS 80 (1988) p. 1532 (PDF page 1532 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext ll. 38-39) prints, after the end of the address to the workers of Falerii of 1 May (the index's `Faleriis in Italia ad opifices 1527`), 'II / Ad Italiae episcopos habita.* / 1. « Salutatevi l'un l'altro col bacio di carità »', the footnote 'Die 3 m. Maii a. 1988' (l. 68). P. 1538 (ll. 5-6) opens 'III / Ad Zambiae episcopos sacra limina visitantes.*' (footnote l. 47 'Die 5 m. Maii a. 1988'), cited there by the index's next line (l. 495). The index's page column is shifted across four lines here (aas-80-1988.txt ll. 494-501 under l. 327 'XII - ALLOCUTIONES': `3 Ad Italiae episcopos 1538`, `5 Ad Zambiae episcopos 1538`, `» Ad eos qui conventui … slavo-byzantino … 1532`, `6 Ad eos qui conventui Pont. Operum Missionalium … 1543`), against the volume's 1532, 1538, 1543 and 1546.",
  },
  "1988|1988-05-05|ALLOCUTIONES||Ad eos qui conventui Romae habito de originibus et progressi": {
    printed: 1532,
    page: 1543,
    indexLine: "  » » » Ad eos qui conventui Romae habito de originibus et progres­ / sione Christianae religionis in Oriente slavo-byzantino in­ / terfuerunt 1532",
    evidence: "AAS 80 (1988) p. 1543 (PDF page 1543 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext ll. 18-21) prints, after the end of an address in English, 'IV / Ad eos qui conventui Romae habito de originibus et progressione Christianae religionis in Oriente slavo-byzantino interfuerunt coram admissos.* / Mesdames,', the footnote 'Die 5 m. Maii a. 1988' (l. 52). P. 1532 opens the address to the Italian bishops (the row above). The index's page column is shifted across four lines here (aas-80-1988.txt ll. 494-501 under l. 327 'XII - ALLOCUTIONES': `3 Ad Italiae episcopos 1538`, `5 Ad Zambiae episcopos 1538`, `» Ad eos qui conventui … slavo-byzantino … 1532`, `6 Ad eos qui conventui Pont. Operum Missionalium … 1543`), against the volume's 1532, 1538, 1543 and 1546. The record PR #80 created from the line, `mag:ioannes-paulus-ii/discourse-address-1988-05-05`, takes this reference (owner, 2026-12-26, ruling 2: one entry's page is wrong, correct it).",
  },
  "1988|1988-05-06|ALLOCUTIONES||Ad eos qui conventui Pont. Operum Missionalium interfuerunt": {
    printed: 1543,
    page: 1546,
    indexLine: " 1988 Mai. 6 Ad eos qui conventui Pont. Operum Missionalium interfuerunt 1543",
    evidence: "AAS 80 (1988) p. 1546 (PDF page 1546 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext ll. 7-11) prints 'V / Ad eos qui conventui Pontificalium Operum Missionalium interfuerunt coram admissos.* / 1. Ringrazio il Cardinale Prefetto della Congregazione per l'Evangelizzazione dei Popoli', the footnote 'Die 6 m. Maii a. 1988' (l. 51). P. 1543 opens the address to the conference on Slavo-Byzantine Christianity (the row above). The index's page column is shifted across four lines here (aas-80-1988.txt ll. 494-501 under l. 327 'XII - ALLOCUTIONES': `3 Ad Italiae episcopos 1538`, `5 Ad Zambiae episcopos 1538`, `» Ad eos qui conventui … slavo-byzantino … 1532`, `6 Ad eos qui conventui Pont. Operum Missionalium … 1543`), against the volume's 1532, 1538, 1543 and 1546. The record PR #80 created from the line, `mag:ioannes-paulus-ii/discourse-address-1988-05-06`, takes this reference (owner, 2026-12-26, ruling 2).",
  },
  // AAS 55 (1963): the index's `330` for John XXIII's address to the faithful of Bergamo at the beatification of Luigi Palazzolo (19 March 1963), which opens at 336; p. 330 lies inside the homily of 17 March for Elizabeth Seton (pp. 328-). The deferred addresses, ruling 3 (the index errors item 2 lists).
  "1963|????-03-19|ALLOCUTIONES||Christifidelibus, e Bergomensi dioecesi quam plurimis, qui i": {
    printed: 330,
    page: 336,
    indexLine: "» » 19 Christifidelibus, e Bergomensi dioecesi quam plurimis, qui in Pe­ / triana Basilica interfuerunt sollemnibus beatificationis Venera-\" / bilis Servi Dei Aloisii Mariae Palazzolo 330",
    evidence: "AAS 55 (1963) p. 336 (PDF page 336 of AAS-55-1963-ocr.pdf, read 2026-12-26, pdftotext ll. 12-20) prints, after the close of the address of 17 March to the Cardinals (p. 332 ll. 6-, its footnote p. 332 l. 59 '* Die 17 Martii mensis a. 1963.'), 'III / Christifidelibus, e Bergomensi dioecesi quam plurimis, qui in Petriana / Basilica interfuerunt sollemnibus / beatificationis / Venerabilis Servi Dei / Aloisii Mariae Palazzolo. *', its footnote l. 45 '* Die 19 Martii mensis a. 1963.'. P. 330 (ll. 5-22) is the Italian text of the homily for Elizabeth Seton, which opens at 328 and runs to 332. The line is aas-55-1963.txt l. 488.",
  },
  // AAS 76 (1984): the index's `1022` for the Mass at Mount Hagen (8 May 1984), which opens at 1007; p. 1022 opens the address to the faithful of Bangkok (10 May), the next index line's own act (Task 4b review).
  "1984|1984-05-08|EX HABITIS DUM SUMMUS PONTIFEX ASIAM ET OCEANIAM PERAGRAT DELECTAE ALLOCUTIONES||In Monte Haganone, occasione oblata Missae ad Fidem catho-": {
    printed: 1022,
    page: 1007,
    indexLine: "» » 8 In Monte Haganone, occasione oblata Missae ad Fidem catho- / 1022",
    evidence: "AAS 76 (1984) p. 1007 (PDF page 1007 of AAS-76-1984-ocr.pdf, read 2026-12-26, pdftotext) prints, after the close of the address at Port Moresby ('Trinity: Father, Son and Holy Spirit. Amen.', l. 22; '* * *', l. 27), l. 28 'In Monte Haganone, occasione oblata Missae ad Fidem catholicam propagandam habita.*', l. 32 'I greet you, people of the Highlands and Citizens of Papua New', and the footnote l. 50 '* Die 8 m. Maii a. 1984.' -- the Mass of 8 May 1984 at Mount Hagen. P. 1022 (same reading) closes the address to the King of Thailand (l. 18 'TJpon Your Majesty and Her Majesty the Queen'), then l. 21 'Bancokii, ad Christifideles congregatos habita.*', l. 23 'Dear brothers and sisters in Christ,', l. 40 '* Die 10 m. Maii a. 1984.': the act of the index's next line, `» » » Bancokii, ad Christifideles congregatos habita 1022` (aas-76-1984.txt l. 549), which keeps its page. No record of the data cites AAS 76 (1984) 1007, and no index line but this one is read there.",
  },
  // AAS 76 (1984): the index sets `163` on both lines of 11 September 1983 at Vienna; the address to the sick opens at 160,
  // the Hofburg address at 163 (the journeys' sub-heading, 2026-12-28: once both lines are created, the shared page held both).
  "1984|1983-09-11|ITINERA APOSTOLICA||Vindobonae, ad aegrotos in domo a Misericordia degentes habi": {
    printed: 163,
    page: 160,
    indexLine: "   »          »         »     Vindobonae, ad aegrotos in domo a Misericordia degentes habita                                                 163",
    evidence: "AAS 76 (1984) p. 160 (AAS-76-1984-ocr.pdf, read 2026-12-28) prints, after the close of the homily before it ('Laßt uns aufbrechen und zu Ihm gehen ! Das ist unsere Hoffnung ! Amen. / * * *'), 'Vindobonae, ad aegrotos in domo a Misericordia degentes habita.* / Liebe Kranke! / Liebe pflegebedürftige Brüder und Schwestern hier im Haus der Barmherzigkeit', its footnote '* Die 11 m. Septembris a. 1983.' P. 163 prints the end of that address ('segne Euch alle in seiner reichen Barmherzigkeit und Liebe ! / * * *') and then 'Vindobonae, in Palatio « Hofburg » ad civiles Auctoritates habita.* / Sehr verehrter Herr Bundespräsident!': the act of the index's line above (aas-76-1984.txt l. 522), which keeps its page and its record, mag:ioannes-paulus-ii/discourse-address-1983-09-11.",
  },
  // AAS 79 (1987): the index's `294` for the prayer meeting in the Roman amphitheatre at Lyon (4 October 1986), which opens at 295 (the journeys' sub-heading, 2026-12-28).
  "1987|1986-10-04|EX HABITIS DUM SUMMUS PONTIFEX GALLIAM PERAGRAT DELECTAE ALLOCUTIONES||Lugduni, in romano amphitheatro": {
    printed: 294,
    page: 295,
    indexLine: "1986 Oct. 4 Lugduni, in romano amphitheatro 294",
    evidence: "AAS 79 (1987) p. 295 (PDF page 295 of AAS-79-1987-ocr.pdf, read 2026-12-28, pdftotext) prints, after the close of an Italian address to bishops ('Maria Santissima, nostra Madre celeste, vi illumini sempre, vi conforti, vi accompagni. È il voto che faccio, e che accompagno con la mia Benedizione.'), 'ITINERA APOSTOLICA / EX HABITIS DUM SUMMUS PONTIFEX GALLIAM LUGDUNENSEM PERAGRAT DELECTAS ALLOCUTIONES. / Lugduni, in romano amphiteatro habita.* / Chers Frères et Sœurs dans le Christ, / 1. Vous avez voulu que ma visite pastorale dans cette région de France commence par cette rencontre de prière', and the note '* Die 4 m. Octobris a. 1986.'. P. 294 (read the same day) holds the body of that Italian address ('È in questa realtà complessa e contraddittoria che deve dispiegarsi la vostra azione pastorale … Nel mio discorso a Loreto'), no heading of an act. The index prints 294 (aas-79-1987.txt l. 480, `1986 Oct. 4 Lugduni, in romano amphitheatro 294`). vatican.va files the act among the speeches: 'Ecumenical meeting in Lyon (October 4, 1986)', hf_jp-ii_spe_19861004_incontro-ecumenico-lione-francia (https://www.vatican.va/content/john-paul-ii/fr/speeches/1986/october/documents/hf_jp-ii_spe_19861004_incontro-ecumenico-lione-francia.html). The journeys' sub-heading spec, 2026-12-28 (§11.6).",
  },
};

export interface IndexSplit {
  /** The index lines of both entries, quoted as extracted. */
  indexLines: string;
  /** The text of the merged entry's description at which the second entry begins (cut off, with what follows). */
  at: string;
  /** The second entry, as its index lines print it and its own text dates and pages it. */
  /** `category`: the heading the second entry stands under, when the merged entry runs over into the next heading (the merged entry's otherwise). `incipit` null: the index names the act by its description alone. */
  entry: { incipit: string | null; description: string; date: string; page: number; category?: string };
  /**
   * The page the first entry's own line prints, where the parser gave the merged entry the second's
   * (the line's last number): `at` opens with it. Absent where the merged entry's page is the first's.
   */
  firstPage?: number;
  /** The page the second entry opens, its dating formula, and the first entry's close, quoted with where they were read. */
  evidence: string;
}

/**
 * Two index entries the parser read as one -- the second's date column lost to the OCR, so its
 * line ran on as the first's continuation -- keyed `{source}|{pageless key}` of the merged entry
 * as the page corrections are, each row cutting the merged description at `at` and opening the
 * second entry with its incipit, date and page. Applied after the pages (join.ts, applyIndexSplits),
 * so the merged entry's key is the one its sidecar row names; a row whose entry the parser no longer
 * reads, or whose description no longer carries `at` followed by the second entry's text, is a hard
 * error. Two rows (PR #79, CodeRabbit; the owner's rulings of 2026-12-26), and eighteen on twelve entries
 * the parser fused (the deferred addresses' ruling 6; two of them, 1968:636 and 1971:81, held by the
 * journeys' class rule before the fused-entry check could see them).
 */
export const ACTA_INDEX_SPLITS: Readonly<Record<string, IndexSplit>> = {
  // AAS 63 (1971): the synod's two documents and the rescript publishing them, read as one entry, their
  // date column printed once (the owner's ruling of 2026-12-28 on synod issuers; docs/superpowers/specs/2026-12-28-acta-index-lost-sections-design.md). The first cut
  // takes the rescript off; the second, keyed on what is left, divides the two documents.
  '1971|1971-11-30|DOCUMENTA SYNODI EPISCOPORUM||Rescriptum ex Audientia 897 I. De Sacerdotio ministeriali 89': {
    indexLines: '1971 Nov. 30 Rescriptum ex Audientia 897 / I. De Sacerdotio ministeriali 898 / II. De Iustitia in mundo 923 (aas-63-1971.txt ll. 791-793)',
    at: '897 ',
    firstPage: 897,
    // The page its first act opens (898): the second row cuts the third act off at 923.
    entry: { incipit: null, description: 'I. De Sacerdotio ministeriali 898 II. De Iustitia in mundo', date: '1971-11-30', page: 898 },
    evidence: "The volume (AAS-63-1971-ocr.pdf, pp. 897-898, extracted 2026-12-27) prints p. 897 'DOCUMENTA SYNODI EPISCOPORUM / RESCRIPTUM EX AUDIENTIA / Die 30 novembris 1971', "
      + "signed 'I. Cardinalis VILLOT / a publicis Ecclesiae negotiis', and opens p. 898 'I / DE SACERDOTIO MINISTERIALI / PROOEMIUM': three acts at three pages, the date printed once for all.",
  },
  '1971|1971-11-30|DOCUMENTA SYNODI EPISCOPORUM||I. De Sacerdotio ministeriali 898 II. De Iustitia in mundo': {
    indexLines: 'I. De Sacerdotio ministeriali 898 / II. De Iustitia in mundo 923 (aas-63-1971.txt ll. 792-793)',
    at: '898 ',
    firstPage: 898,
    entry: { incipit: null, description: 'II. De Iustitia in mundo', date: '1971-11-30', page: 923 },
    evidence: "The volume (AAS-63-1971-ocr.pdf, p. 923, extracted 2026-12-27) opens p. 923 'II / DE IUSTITIA IN MUNDO / PROOEMIUM / Convenientes ex universo mundo': the second document, at its own page.",
  },
  // AAS 9-I (1917): the day column of the *Il 27 aprile* letter (5 May 1917) is lost and its `Il`
  // OCR'd `H`, so the parser ran it on as the continuation of *Habet hoc virtus* (30 April 1917).
  '1917-I|1917-04-30|EPISTOLAE|Habet hoc virtus|Ad R. P. D. Ioannem Cavanaugh, e Congregatione Sanctae Cruci': {
    indexLines: '                          30      Habet hoc virtus. - Ad R. P. D. Ioannem Cavanaugh, / '
      + 'e Congregatione Sanctae Crucis, moderatorem stu\u00ad / diorum Universitatis a Nostra Domina nuncupatae, / '
      + 'exeunte anno LXXV a condita eadem Universitate / '
      + '             Maii                 H 27 aprile. - Ad Petrum S. R. E. card. Gasparri, / '
      + 'a Secretis Status Sanctitatis Suae, de pace a Iesu / Christo, per intercessionem Sanctissimae Eius Geni\u00ad / '
      + 'tricis Mariae, crebris supplicationibus impetranda (aas-09-1917-I.txt ll. 321-328)',
    at: 'aprile. - ',
    entry: {
      incipit: 'Il 27 aprile',
      description: 'Ad Petrum S. R. E. card. Gasparri, a Secretis Status Sanctitatis Suae, de pace a Iesu Christo, per intercessionem Sanctissimae Eius Genitricis Mariae, crebris supplicationibus impetranda',
      date: '1917-05-05',
      page: 265,
    },
    evidence: "AAS 9-I (1917), the store text ~/development/sources/AAS/txt/aas-09-1917-I.txt (read 2026-12-26): the Cavanaugh letter "
      + "closes p. 264 'Datum Romae apud S. Petrum, die xxx aprilis MCMXVII, Pontificatus Nostri anno tertio. BENEDICTUS PP. XV' "
      + "(l. 9070); p. 265 ('Acta Benedicti PP. XV 265', l. 9072) opens 'III / AD PETRUM S. R. E. CARD. GASPARRI, A SECRETIS STATUS "
      + "SANCTITATIS SUAE, / DE PACE A IESU CHRISTO, PER INTERCESSIONEM SANCTISSIMAE EIUS GENI- / TRICIS MARIAE, CREBRIS SUPPLICATIONIBUS "
      + "IMPETRANDA. / Signor Cardinale, / Il 27 aprile i915, con la Lettera diretta al rev. P. Crawley-Boevey' (ll. 9074-9078, the "
      + "OCR's 'i915'), and closes 'Dal Vaticano, 5 maggio 1917. / BENEDICTUS PP. XV' (l. 9151). A letter of its own, incipit "
      + "*Il 27 aprile*, 5 May 1917, at p. 265; the index files it under the Epistulae, after *Habet hoc virtus*.",
  },
  // AAS 11 (1919): the day and page columns of the Lenten sermon of 3 March 1919 are lost, so the
  // parser ran its heading (`VII. - SERMO.`) and line on as the continuation of *Nobis quidem* (3 July 1919).
  '1919|1919-07-03|ALLOCUTIONES|Nobis quidem|Allocutio SS. D. N. Benedicti PP. XV, 257 i i VII. - SERMO. ': {
    indexLines: 'Iulii 3 Nobis quidem. - Allocutio SS. D. N. Benedicti PP. XV, / 257 i / i VII. - SERMO. 1. / I » Mart. / '
      + 'co Ai dilettissimi figli. - Ad parochos et ad quadragesi- (aas-11-1919.txt ll. 282-286)',
    at: 'i i VII. - SERMO. 1. I » Mart. co Ai dilettissimi figli. - ',
    entry: {
      incipit: 'Ai dilettissimi figli',
      description: 'Ad parochos et ad quadragesi-',
      date: '1919-03-03',
      page: 111,
      category: 'SERMO',
    },
    evidence: "AAS 11 (1919), the store text ~/development/sources/AAS/txt/aas-11-1919.txt (read 2026-12-26): p. 111 ('Acta Benedicti PP. XV "
      + "111', PDF page 111 of AAS-11-1919-ocr.pdf), in Num. 4 (12 Martii 1919), prints after a brief dated 23 January 1919 'SERMO / "
      + "AD PAROCHOS ET AD QUADRAG-ESIMALES IN URBE CONCIONATORES / (ni martii MCMXIX) / Ai dilettissimi figli convenuti in quest'alma "
      + "Città per annunziarvi la divina parola nell'imminente quaresima' (ll. 3744-3748); the analytical index cites it at 'III' (the "
      + "OCR's 111). The dateline's day, OCR'd 'ni', is the small capitals 'iii': 3 March 1919, as vatican.va dates the sermon "
      + "(hf_ben-xv_spe_19190303_dilettissimi-figli, https://www.vatican.va/content/benedict-xv/it/speeches/documents/"
      + "hf_ben-xv_spe_19190303_dilettissimi-figli.html). A sermon of its own, incipit *Ai dilettissimi figli*, 3 March 1919, at p. 111, "
      + "under the index's SERMO heading; *Nobis quidem* (p. 257) keeps its own entry (owner, 2026-12-26).",
  },
  // The deferred addresses' ruling 6 (owner, 2026-12-26; CodeRabbit, PR #80): the entries held as fused-entry
  // whose acts the store gives each with its page, date and head. The index prints each act's page; the parser
  // gave the merged entry the last, so the first row of each gives the first entry its own (`firstPage`), and a
  // line of three or more acts is cut by one row per act, each keyed on the entry the row before split off.
  // AAS 59 (1967): the Fatima journey's index lists the Mass at the Cova da Iria (593) and the address to President Thomaz (597) on two lines, the second printing no date; the parser ran them together.
  "1967|1967-05-13|SUMMI PONTIFICIS PEREGRINANTE ITER IN LUSITANIAM||In Convalle Iriensi habita, cum Sacrum Beatissimus Pater per": {
    indexLines: "1967 Maii 13 In Convalle Iriensi habita, cum Sacrum Beatissimus Pater perageret 593 / Ad Excellentissimum Virum Americum Thomaz, Lusitanae Reipu­ / blicae Praesidem, in aëroportu «Monte Real» habita . . 597 (aas-59-1967.txt ll. 450-452)",
    at: "593 ",
    firstPage: 593,
    entry: { incipit: null, description: "Ad Excellentissimum Virum Americum Thomaz, Lusitanae Reipublicae Praesidem, in aëroportu «Monte Real» habita", date: '1967-05-13', page: 597 },
    evidence: "AAS 59 (1967), PDF pages 593 and 597 of AAS-59-1967-ocr.pdf (pdftotext, read 2026-12-26): p. 593 l. 16 'PEREGRINANTES ITER IN LUSITANIAM', l. 17 'Die XIII mensis maii a. MCMLXVII Beatissimus Pater, summo mane ex Urbe discedens', ll. 28-29 'Circiter meridiem, in Convalle Iriensi (v. Cova da Iria), magna circumdatus fidelium multitudine, sub divo Sacrum peregit'; p. 597 ll. 22-24 'Ceterae autem Allocutiones eodem die a Beatissimo Patre in Lusitania habitae hic referuntur : / Ad Excellentissimum Virum Americum Thomaz, Lusitanae Reipublicae'. Two acts of 13 May 1967: the first at 593, the address to the President at 597.",
  },
  // AAS 59 (1967): the Turkish journey's first two acts, the airport greeting to the President (833) and the address in the cathedral of the Holy Spirit (834), run together.
  "1967|1967-07-25|SUMMI PONTIFICIS ITER IN TURCARUM REMPUBLICAM||In aëroportu v. d. « Yesilkoy » ad Turcarum Nationis Praesid": {
    indexLines: "1967 Iul. 25 In aëroportu v. d. « Yesilkoy » ad Turcarum Nationis Praesidem / Constantinopoli prolata 833 / Clero et Christifidelibus, adunatis in ecclesia cathedrali Spiritui / Sancto Constantinopoli dicata . . 834 (aas-59-1967.txt ll. 470-473)",
    at: "833 ",
    firstPage: 833,
    entry: { incipit: null, description: "Clero et Christifidelibus, adunatis in ecclesia cathedrali Spiritui Sancto Constantinopoli dicata", date: '1967-07-25', page: 834 },
    evidence: "AAS 59 (1967), PDF pages 833-834 of AAS-59-1967-ocr.pdf (pdftotext, read 2026-12-26): p. 833 l. 16 'ITER IN TURCARUM REMPUBLICAM', l. 17 'Die XXV mensis iulii a. MCMLXVII Beatissimus Pater', ll. 28-29 'Haec sunt salutationis verba, quae Beatissimus Pater in aëroportu protulit / Nationis Praesidi :'; p. 834 ll. 26-27 'Clero et Christifidelibus, adunatis in ecclesia cathedrali Spiritui Sancto / Constantinopoli dicata. *', its note l. 37 '* Die 25 mensis iulii a. 1967.'. Two acts of 25 July 1967, at 833 and 834.",
  },
  // AAS 59 (1967): the five acts of 26 July 1967 (Istanbul and Smyrna), printed on five lines with one date, run together by the parser; four rows cut them in turn.
  "1967|1967-07-26|SUMMI PONTIFICIS ITER IN TURCARUM REMPUBLICAM||Habita in paroeciali ecclesia S. Antonii Patavini, catholici": {
    indexLines: "» » 26 Habita in paroeciali ecclesia S. Antonii Patavini, catholicis Chri­ / stifidelibus in urbe Istanbul commorantibus, qui Sacro inter­ / fuerunt a Beatissimo Patre peracto 844 / Excellentissimis Viris Turcarum Reipublicae Praesidi, Supremi / Consilii publicae rei administrandae Praesidi aliisque publicae / rei Moderatoribus, qui Beatissimum Patrem in aëronavium por­ / tu salutarunt, antequam Smyrnam petens Constantinopoli di­ / scederet 846 / Ad urbis Smyrnae Praefectum, Civitatis Rectores plurimosque cives, / qui laeti receperunt advenientem Summum Pontificem indeque / progredientem, autoraeda vectum, ad antiquam urbem Ephe- / sum, ut sacra loci illius monumenta inviseret 847 / Ad Smyrnaeos catholicos Christifideles, in ecclesia cathedrali S. Ioannis 848 / Smyrnae in aëroportu habita, antequam^Beatissimus^ Pater veli- / volum conscenderet, in Italiam rediturus 849 (aas-59-1967.txt ll. 487-501)",
    at: "844 ",
    firstPage: 844,
    entry: { incipit: null, description: "Excellentissimis Viris Turcarum Reipublicae Praesidi, Supremi Consilii publicae rei administrandae Praesidi aliisque publicae rei Moderatoribus, qui Beatissimum Patrem in aëronavium portu salutarunt, antequam Smyrnam petens Constantinopoli discederet 846 Ad urbis Smyrnae Praefectum, Civitatis Rectores plurimosque cives, qui laeti receperunt advenientem Summum Pontificem indeque progredientem, autoraeda vectum, ad antiquam urbem Ephesum, ut sacra loci illius monumenta inviseret 847 Ad Smyrnaeos catholicos Christifideles, in ecclesia cathedrali S. Ioannis 848 Smyrnae in aëroportu habita, antequam^Beatissimus^ Pater velivolum conscenderet, in Italiam rediturus", date: '1967-07-26', page: 846 },
    evidence: "AAS 59 (1967), PDF pages 844-849 of AAS-59-1967-ocr.pdf (pdftotext, read 2026-12-26), each act with its note '* Die 26 mensis iulii a. 1967.': p. 844 l. 11 'Habita in paroeciali ecclesia S. Antonii Patavini, catholicis Christifidelibus' (note l. 39); p. 846 ll. 27-30 'Excellentissimis Viris Turcarum Reipublicae Praesidi, Supremi Consilii / publicae rei administrandae Praesidi aliisque publicae rei Moderatoribus, … Smyrnam petens Costantinopoli discederet. *' (note l. 50); p. 847 l. 24 'Ad urbis Smyrnae Praefectum, Civitatis Rectores plurimosque cives' (note l. 39); p. 848 l. 11 'Ad Smyrnaeos catholicos Christifideles, in ecclesia cathedrali S. Ioannis. *' (note l. 36); p. 849 l. 26 'Smyrnae in aeroporto habita, antequam Beatissimus Pater velivolum' (note l. 39).",
  },
  "1967|1967-07-26|SUMMI PONTIFICIS ITER IN TURCARUM REMPUBLICAM||Excellentissimis Viris Turcarum Reipublicae Praesidi, Suprem": {
    indexLines: "» » 26 Habita in paroeciali ecclesia S. Antonii Patavini, catholicis Chri­ / stifidelibus in urbe Istanbul commorantibus, qui Sacro inter­ / fuerunt a Beatissimo Patre peracto 844 / Excellentissimis Viris Turcarum Reipublicae Praesidi, Supremi / Consilii publicae rei administrandae Praesidi aliisque publicae / rei Moderatoribus, qui Beatissimum Patrem in aëronavium por­ / tu salutarunt, antequam Smyrnam petens Constantinopoli di­ / scederet 846 / Ad urbis Smyrnae Praefectum, Civitatis Rectores plurimosque cives, / qui laeti receperunt advenientem Summum Pontificem indeque / progredientem, autoraeda vectum, ad antiquam urbem Ephe- / sum, ut sacra loci illius monumenta inviseret 847 / Ad Smyrnaeos catholicos Christifideles, in ecclesia cathedrali S. Ioannis 848 / Smyrnae in aëroportu habita, antequam^Beatissimus^ Pater veli- / volum conscenderet, in Italiam rediturus 849 (aas-59-1967.txt ll. 487-501)",
    at: "846 ",
    entry: { incipit: null, description: "Ad urbis Smyrnae Praefectum, Civitatis Rectores plurimosque cives, qui laeti receperunt advenientem Summum Pontificem indeque progredientem, autoraeda vectum, ad antiquam urbem Ephesum, ut sacra loci illius monumenta inviseret 847 Ad Smyrnaeos catholicos Christifideles, in ecclesia cathedrali S. Ioannis 848 Smyrnae in aëroportu habita, antequam^Beatissimus^ Pater velivolum conscenderet, in Italiam rediturus", date: '1967-07-26', page: 847 },
    evidence: "As the row before: AAS 59 (1967), PDF pages 844-849 of AAS-59-1967-ocr.pdf (pdftotext, read 2026-12-26), each act with its note '* Die 26 mensis iulii a. 1967.'. The cut at 846.",
  },
  "1967|1967-07-26|SUMMI PONTIFICIS ITER IN TURCARUM REMPUBLICAM||Ad urbis Smyrnae Praefectum, Civitatis Rectores plurimosque ": {
    indexLines: "» » 26 Habita in paroeciali ecclesia S. Antonii Patavini, catholicis Chri­ / stifidelibus in urbe Istanbul commorantibus, qui Sacro inter­ / fuerunt a Beatissimo Patre peracto 844 / Excellentissimis Viris Turcarum Reipublicae Praesidi, Supremi / Consilii publicae rei administrandae Praesidi aliisque publicae / rei Moderatoribus, qui Beatissimum Patrem in aëronavium por­ / tu salutarunt, antequam Smyrnam petens Constantinopoli di­ / scederet 846 / Ad urbis Smyrnae Praefectum, Civitatis Rectores plurimosque cives, / qui laeti receperunt advenientem Summum Pontificem indeque / progredientem, autoraeda vectum, ad antiquam urbem Ephe- / sum, ut sacra loci illius monumenta inviseret 847 / Ad Smyrnaeos catholicos Christifideles, in ecclesia cathedrali S. Ioannis 848 / Smyrnae in aëroportu habita, antequam^Beatissimus^ Pater veli- / volum conscenderet, in Italiam rediturus 849 (aas-59-1967.txt ll. 487-501)",
    at: "847 ",
    entry: { incipit: null, description: "Ad Smyrnaeos catholicos Christifideles, in ecclesia cathedrali S. Ioannis 848 Smyrnae in aëroportu habita, antequam^Beatissimus^ Pater velivolum conscenderet, in Italiam rediturus", date: '1967-07-26', page: 848 },
    evidence: "As the row before: AAS 59 (1967), PDF pages 844-849 of AAS-59-1967-ocr.pdf (pdftotext, read 2026-12-26), each act with its note '* Die 26 mensis iulii a. 1967.'. The cut at 847.",
  },
  "1967|1967-07-26|SUMMI PONTIFICIS ITER IN TURCARUM REMPUBLICAM||Ad Smyrnaeos catholicos Christifideles, in ecclesia cathedra": {
    indexLines: "» » 26 Habita in paroeciali ecclesia S. Antonii Patavini, catholicis Chri­ / stifidelibus in urbe Istanbul commorantibus, qui Sacro inter­ / fuerunt a Beatissimo Patre peracto 844 / Excellentissimis Viris Turcarum Reipublicae Praesidi, Supremi / Consilii publicae rei administrandae Praesidi aliisque publicae / rei Moderatoribus, qui Beatissimum Patrem in aëronavium por­ / tu salutarunt, antequam Smyrnam petens Constantinopoli di­ / scederet 846 / Ad urbis Smyrnae Praefectum, Civitatis Rectores plurimosque cives, / qui laeti receperunt advenientem Summum Pontificem indeque / progredientem, autoraeda vectum, ad antiquam urbem Ephe- / sum, ut sacra loci illius monumenta inviseret 847 / Ad Smyrnaeos catholicos Christifideles, in ecclesia cathedrali S. Ioannis 848 / Smyrnae in aëroportu habita, antequam^Beatissimus^ Pater veli- / volum conscenderet, in Italiam rediturus 849 (aas-59-1967.txt ll. 487-501)",
    at: "848 ",
    entry: { incipit: null, description: "Smyrnae in aëroportu habita, antequam^Beatissimus^ Pater velivolum conscenderet, in Italiam rediturus", date: '1967-07-26', page: 849 },
    evidence: "As the row before: AAS 59 (1967), PDF pages 844-849 of AAS-59-1967-ocr.pdf (pdftotext, read 2026-12-26), each act with its note '* Die 26 mensis iulii a. 1967.'. The cut at 848.",
  },
  // AAS 60 (1968): three addresses of 23 August 1968 in Colombia (618, 619, 624), printed on three lines with one date, run together; two rows cut them in turn.
  "1968|1968-08-23|SUMMI PONTIFICIS PEREGRINANTE ITER IN COLUMBIAM||Ad Excellentissimum Virum Carolum Lleras Restrepo, Columbian": {
    indexLines: "» » 23 Ad Excellentissimum Virum Carolum Lleras Restrepo, Colum- / bianae Reipublicae Praesidem, quem Beatissimus Pater / invisit 618 / Ad quamplurimos Columbianos agri cultores v. d. « campesi­ / nos», undique in Campo v. d. «S. José de Mosquera» coadu­ / natos 619 / Diurnariis technicisque Eadiophoniae ac Televisionis . . . 624 (aas-60-1968.txt ll. 336-342)",
    at: "618 ",
    firstPage: 618,
    entry: { incipit: null, description: "Ad quamplurimos Columbianos agri cultores v. d. « campesinos», undique in Campo v. d. «S. José de Mosquera» coadunatos 619 Diurnariis technicisque Eadiophoniae ac Televisionis", date: '1968-08-23', page: 619 },
    evidence: "AAS 60 (1968), PDF pages 618, 619 and 624 of AAS-60-1968-ocr.pdf (pdftotext, read 2026-12-26), each with its note '* Die 23 mensis augusti a. 1968.': p. 618 l. 19 'Ad Excellentissimum Virum Carolum Lleras Restrepo, Columbianae Reipublicae Praesidem, quem Beatissimus Pater invisit. *' (note l. 35); p. 619 l. 24 'Ad quamplurimis Columbianos agri cultores v. d. « campesinos », undique in Campo v. « S. José de Mosquera » coadunatos. *' (note l. 28); p. 624 l. 5 'Diurnariis technicisque Radiophoniae ac Televisionis. *' (note l. 32).",
  },
  "1968|1968-08-23|SUMMI PONTIFICIS PEREGRINANTE ITER IN COLUMBIAM||Ad quamplurimos Columbianos agri cultores v. d. « campesinos": {
    indexLines: "» » 23 Ad Excellentissimum Virum Carolum Lleras Restrepo, Colum- / bianae Reipublicae Praesidem, quem Beatissimus Pater / invisit 618 / Ad quamplurimos Columbianos agri cultores v. d. « campesi­ / nos», undique in Campo v. d. «S. José de Mosquera» coadu­ / natos 619 / Diurnariis technicisque Eadiophoniae ac Televisionis . . . 624 (aas-60-1968.txt ll. 336-342)",
    at: "619 ",
    entry: { incipit: null, description: "Diurnariis technicisque Eadiophoniae ac Televisionis", date: '1968-08-23', page: 624 },
    evidence: "As the row before: AAS 60 (1968), PDF pages 618, 619 and 624 of AAS-60-1968-ocr.pdf (pdftotext, read 2026-12-26), each with its note '* Die 23 mensis augusti a. 1968.'. The cut at 619.",
  },
  // AAS 63 (1971): two addresses of 28 November 1970 at Manila (19, 21) run together.
  "1971|1970-11-28|SUMMI PONTIFICIS PEREGRINANTES ITER IN ASIAM ET OCEANIAM||In aede Studiorum Universitatis S. Thomae dicatae, ad iuvene": {
    indexLines: "» » 28 In aede Studiorum Universitatis S. Thomae dicatae, ad iuve­ / nes Athenea frequentantes 19 / E.mis Patribus Cardinalibus et Exc.mis Praesulibus, qui « Epi­ / scoporum Symposio » ex universa Asia orientali, in urbe / Manila habito, interfuerunt . . . 21 (aas-63-1971.txt ll. 393-397)",
    at: "19 ",
    firstPage: 19,
    entry: { incipit: null, description: "E.mis Patribus Cardinalibus et Exc.mis Praesulibus, qui « Episcoporum Symposio » ex universa Asia orientali, in urbe Manila habito, interfuerunt", date: '1970-11-28', page: 21 },
    evidence: "AAS 63 (1971), PDF pages 19 and 21 of AAS-63-1971-ocr.pdf (pdftotext, read 2026-12-26): p. 19 l. 19 'In aede Studiorum Universitatis S. Thomae dicatae, ad iuvenes Athenaea / frequentantes.'; p. 21 ll. 22-23 'E.mis Patribus Cardinalibus et Exc.mis Praesulibus, qui « Episcoporum / Symposio » ex universa Asia orientali in urbe Manila habito interfuerunt.'. The volume prints no date of its own for either (the narrative dates the departure, p. 10 l. 17 'die xxvi mensis novembris', and the arrival in Manila, p. 14 l. 5 'Postridie'); the index dates both 28 November, as vatican.va does ('Al mondo universitario delle Filippine (Manila, 28 novembre 1970)', hf_p-vi_spe_19701128_universitari; 'A tutti i Vescovi del continente, Manila, Filippine (28 novembre 1970', hf_p-vi_spe_19701128_vescovi; https://www.vatican.va/content/paul-vi/it/speeches/1970.index.html, read 2026-12-26).",
  },
  // AAS 63 (1971): the three acts of the arrival at Sydney, 30 November 1970 (50, 51, 52), run together; two rows cut them in turn.
  "1971|1970-11-30|SUMMI PONTIFICIS PEREGRINANTES ITER IN ASIAM ET OCEANIAM||In aëroportu Sydneyensi ad Exc.mos Viros Paulum Hasluck, Rei": {
    indexLines: "1970 Nov. 30 In aëroportu Sydneyensi ad Exc.mos Viros Paulum Hasluck, / Reipublicae Moderatorem, Ioannem Gorton, Primum Ad­ / ministrum, ceterasque civiles et ecclesiasticas Auctoritates 50 / Sydneyensis urbis Magistro 51 / Clero et Christifidelibus habita in ecclesia cathedrali, B. Ma­ / riae Virgini dicata, Beatissimo Patre Sacrum ibidem per- / agente . 52 (aas-63-1971.txt ll. 420-426)",
    at: "50 ",
    firstPage: 50,
    entry: { incipit: null, description: "Sydneyensis urbis Magistro 51 Clero et Christifidelibus habita in ecclesia cathedrali, B. Mariae Virgini dicata, Beatissimo Patre Sacrum ibidem peragente", date: '1970-11-30', page: 51 },
    evidence: "AAS 63 (1971), PDF pages 50-52 of AAS-63-1971-ocr.pdf (pdftotext, read 2026-12-26): p. 50 ll. 20-21 'Die XXX mensis novembris, hora 17,30, in aëroportu Sydneyensi, ubi velivolum terram attigit, Beatissimus Pater haec habuit verba ad Exc.mos Viros / Paulum Hasluck'; p. 51 ll. 28-29 'E ceteris allocutionibus a Summo Pontifice habitis in urbe Sydney, hae referuntur: / Sydneyensis urbis Magistro.'; p. 52 ll. 44-45 'Clero et Christifidelibus habita in ecclesia cathedrali, B. Mariae Virgini / dicata, Beatissimo Patre Sacrum ibidem peragente.'. The volume dates the first; the index dates all three 30 November, as vatican.va dates the second and third ('Al Lord Mayor di Sydney (30 novembre 1970)', hf_p-vi_spe_19701130_lord-mayor; 'Santa Messa nella Cattedrale di Santa Maria a Sydney, in Australia', 30 novembre 1970, hf_p-vi_hom_19701130_australia; the speeches and homilies indexes of 1970, https://www.vatican.va/content/paul-vi/it/speeches/1970.index.html and …/homilies/1970.index.html, read 2026-12-26).",
  },
  "1971|1970-11-30|SUMMI PONTIFICIS PEREGRINANTES ITER IN ASIAM ET OCEANIAM||Sydneyensis urbis Magistro 51 Clero et Christifidelibus habi": {
    indexLines: "1970 Nov. 30 In aëroportu Sydneyensi ad Exc.mos Viros Paulum Hasluck, / Reipublicae Moderatorem, Ioannem Gorton, Primum Ad­ / ministrum, ceterasque civiles et ecclesiasticas Auctoritates 50 / Sydneyensis urbis Magistro 51 / Clero et Christifidelibus habita in ecclesia cathedrali, B. Ma­ / riae Virgini dicata, Beatissimo Patre Sacrum ibidem per- / agente . 52 (aas-63-1971.txt ll. 420-426)",
    at: "51 ",
    entry: { incipit: null, description: "Clero et Christifidelibus habita in ecclesia cathedrali, B. Mariae Virgini dicata, Beatissimo Patre Sacrum ibidem peragente", date: '1970-11-30', page: 52 },
    evidence: "As the row before: AAS 63 (1971), PDF pages 50-52 of AAS-63-1971-ocr.pdf (pdftotext, read 2026-12-26). The cut at 51.",
  },
  // AAS 63 (1971): two addresses of 1 December 1970 at Sydney (53, 57) run together.
  "1971|1970-12-01|SUMMI PONTIFICIS PEREGRINANTES ITER IN ASIAM ET OCEANIAM||Ad Exc.mos Praesules ex universae Oceaniae regionibus, qui E": {
    indexLines: "» Dec. 1 Ad Exc.mos Praesules ex universae Oceaniae regionibus, qui / Episcoporum Coetui interfuerunt 53 / Universo clero in cathedrali ecclesia coadunato ... .57 (aas-63-1971.txt ll. 427-429)",
    at: "53 ",
    firstPage: 53,
    entry: { incipit: null, description: "Universo clero in cathedrali ecclesia coadunato", date: '1970-12-01', page: 57 },
    evidence: "AAS 63 (1971), PDF pages 53 and 57 of AAS-63-1971-ocr.pdf (pdftotext, read 2026-12-26): p. 53 l. 57 'Ad Exc.mos Praesules ex universae Oceaniae regionibus, qui Episcoporum'; p. 57 l. 44 'Universo clero in cathedrali ecclesia coadunato.'. The volume prints no date of its own; the index dates both 1 December, as vatican.va does ('Ai partecipanti alla Conferenza Episcopale Panoceanica (Sydney, 1° dicembre 1970)', hf_p-vi_spe_19701201_conferenza-panoceanica; 'Ai membri del clero (Sydney, 1° dicembre 1970)', hf_p-vi_spe_19701201_clero; https://www.vatican.va/content/paul-vi/it/speeches/1970.index.html, read 2026-12-26).",
  },
  // AAS 77 (1985): the date column of the Ottawa address (19 September 1984) is OCR'd '! » 19' at the end of the Fort Simpson line, so the parser ran it on.
  "1985|1984-09-18|ITINERA APOSTOLICA||Ad auctochthones Simpsoniae Arcis habita 417 ! » 19 Ottavae ": {
    indexLines: "» » 18 Ad auctochthones Simpsoniae Arcis habita 417 / ! » 19 Ottavae / », ad civiles Auctoritates et Nationum Legatos habita . . 423 (aas-77-1985.txt ll. 475-477)",
    at: "417 ! » 19 ",
    firstPage: 417,
    entry: { incipit: null, description: "Ottavae », ad civiles Auctoritates et Nationum Legatos habita", date: '1984-09-19', page: 423 },
    evidence: "AAS 77 (1985), PDF pages 417 and 423 of AAS-77-1985-ocr.pdf (pdftotext, read 2026-12-26): p. 417 l. 17 'Ad autochthones Simpsoniae Arcis habita.', note l. 43 '* Die 18 m. Septembris a. 1984.'; p. 423 l. 7 'Ottavae, ad civiles Auctoritates et Nationum Legatos habita.*', note l. 34 '* Die 19 m. Septembris a. 1984.'. Two acts: 18 September at 417, 19 September at 423.",
  },
  // AAS 80 (1988): the date column of the address of 3 March 1988 is OCR'd '4 Mart. 3' after the page of the English bishops' address (29 February), so the parser ran it on. The re-dated chain after it (pp. 1299-1347, ACTA_INDEX_CORRECTIONS) and the 1347 page correction are keyed on the parser's February dates, which the split leaves as they are.
  "1988|1988-02-29|ALLOCUTIONES||Ad quosdam Angliae episcopos 1226 4 Mart. 3 Ad eos qui plena": {
    indexLines: "» » 29 Ad quosdam Angliae episcopos 1226 / 4 Mart. 3 Ad eos qui plenario coetui Pont. Consilii instrumentis commu­ / nicationis socialis praepositi interfuerunt 1296 (aas-80-1988.txt ll. 450-452)",
    at: "1226 4 Mart. 3 ",
    firstPage: 1226,
    entry: { incipit: null, description: "Ad eos qui plenario coetui Pont. Consilii instrumentis communicationis socialis praepositi interfuerunt", date: '1988-03-03', page: 1296 },
    evidence: "AAS 80 (1988), PDF pages 1226 and 1296 of AAS-80-1988-ocr.pdf (pdftotext, read 2026-12-26): p. 1226 l. 35 'Ad quosdam Angliae episcopos occasione oblata visitationis sacrorum liminum coram admissos.*', note l. 58 '* Die 29 m. Februarii a. 1988.'; p. 1296 l. 9 'Ad eos qui plenario coetui Pontificii Consilii instrumentis communicationis', note l. 42 '* Die 3 m. Martii a. 1988.'. Two acts: 29 February at 1226, 3 March at 1296.",
  },
  // AAS 83 (1991): the date column of the Camerino address (19 March 1991) is OCR'd '» 2 19' after the page of the Italian bishops' address (16 March), so the parser ran it on.
  "1991|1991-03-16|ALLOCUTIONES||Ad quosdam Italiae episcopos 1042 » 2 19 Camerini, ad academ": {
    indexLines: "» » » Ad quosdam Italiae episcopos 1042 / » 2 19 Camerini, ad academicas auctoritates, docentes alumnosque / Universitatis 1047 (aas-83-1991.txt ll. 345-347)",
    at: "1042 » 2 19 ",
    firstPage: 1042,
    entry: { incipit: null, description: "Camerini, ad academicas auctoritates, docentes alumnosque Universitatis", date: '1991-03-19', page: 1047 },
    evidence: "AAS 83 (1991), PDF pages 1042 and 1047 of AAS-83-1991-ocr.pdf (pdftotext, read 2026-12-26): p. 1042 l. 33 'Ad quosdam Italiae episcopos in visitatione Apostolorum liminum.*', note l. 49 '* Die 16 m. Martii a. 1991.'; p. 1047 l. 20 'Camerini, in Italia, ad academicas Auctoritates docentes alumnosque', note l. 64 '* Die 19 m. Martii a. 1991.'. Two acts: 16 March at 1042, 19 March at 1047.",
  },
  // AAS 60 (1968): two acts of 24 August 1968 in Bogotá (635, 636) run together; masked until now by the journeys' crowd hold (Task 4 review).
  "1968|1968-08-24|SUMMI PONTIFICIS PEREGRINANTE ITER IN COLUMBIAM||Infirmis habita in paroeciali ecclesia S. Caeeiliae, Beatiss": {
    indexLines: "1968 Aug. 24 Infirmis habita in paroeciali ecclesia S. Caeeiliae, Beatissimo / Patre Sacrum ibidem peragente 635 / Christifidelibus paroeciae S. Caeeiliae, praesertim pueris atque / puellis ad sacram Sinaxim primum accedentibus .... 636 (aas-60-1968.txt ll. 352-355)",
    at: "635 ",
    firstPage: 635,
    entry: { incipit: null, description: "Christifidelibus paroeciae S. Caeeiliae, praesertim pueris atque puellis ad sacram Sinaxim primum accedentibus", date: '1968-08-24', page: 636 },
    evidence: "AAS 60 (1968), PDF pages 635-636 of AAS-60-1968-ocr.pdf (pdftotext, read 2026-12-26): p. 635 l. 16 'Infirmis habita, in paroeciali ecclesia S. Caeciliae, Beatissimo Patre Sacrum ibidem peragente. *', note l. 32 '* Die 24 mensis augusti a. 1968.'; p. 636 l. 5 'Christifidelibus paroeciae S. Caeciliae, praesertim pueris atque puellis', note l. 36 '* Die 24 mensis augusti a. 196S.' (the OCR's 'S'). Two acts of 24 August 1968, at 635 and 636.",
  },
  // AAS 63 (1971): the three acts of 4 December 1970 (Hong Kong 78, Colombo 80 and 81) run together; masked until now by the journeys' crowd hold (Task 4 review). Two rows cut them in turn.
  "1971|1970-12-04|SUMMI PONTIFICIS PEREGRINANTES ITER IN ASIAM ET OCEANIAM||In urbe Hong Kong, in continenti asiatico, ad omnes qui Sacr": {
    indexLines: "» » 4 In urbe Hong Kong, in continenti asiatico, ad omnes qui Sacro / a Summo Pontifice peracto intererant 78 / In aëroportu urbis Colombo, insulae Ceylon Capitis, itinere / parumper intermisso 80 / Ad Christifideles quam plurimos, qui in aëroportu intererant Sacro 81 (aas-63-1971.txt ll. 449-453)",
    at: "78 ",
    firstPage: 78,
    entry: { incipit: null, description: "In aëroportu urbis Colombo, insulae Ceylon Capitis, itinere parumper intermisso 80 Ad Christifideles quam plurimos, qui in aëroportu intererant Sacro", date: '1970-12-04', page: 80 },
    evidence: "AAS 63 (1971), PDF pages 78-81 of AAS-63-1971-ocr.pdf (pdftotext, read 2026-12-26): p. 78 l. 47 'Die iv mensis decembris, Beatissimus Pater terram attigit in urbe Hong'; p. 80 l. 49 'In aëroportu urbis Colombo, insulae Ceylon capitis, itinere parumper intermisso, Summus Pontifex Reipublicae Moderatori ceterisque Auctoritatibus qui'; p. 81 l. 18 'Christifideles quam plurimos, qui in aëroportu intererant Sacro, Beatissimus Pater ita alloquitur:'. The volume dates the first; the index dates all three 4 December, as vatican.va dates the Colombo acts ('Cerimonia di benvenuto all'Aeroporto di Colombo, Ceylon (4 dicembre 1970)', hf_p-vi_spe_19701204_arrivo-ceylon; 'Santa Messa all'Aeroporto di Colombo, capitale di Ceylon', 4 dicembre 1970, hf_p-vi_hom_19701204_colombo; https://www.vatican.va/content/paul-vi/it/speeches/1970.index.html and …/homilies/1970.index.html, read 2026-12-26).",
  },
  "1971|1970-12-04|SUMMI PONTIFICIS PEREGRINANTES ITER IN ASIAM ET OCEANIAM||In aëroportu urbis Colombo, insulae Ceylon Capitis, itinere ": {
    indexLines: "» » 4 In urbe Hong Kong, in continenti asiatico, ad omnes qui Sacro / a Summo Pontifice peracto intererant 78 / In aëroportu urbis Colombo, insulae Ceylon Capitis, itinere / parumper intermisso 80 / Ad Christifideles quam plurimos, qui in aëroportu intererant Sacro 81 (aas-63-1971.txt ll. 449-453)",
    at: "80 ",
    entry: { incipit: null, description: "Ad Christifideles quam plurimos, qui in aëroportu intererant Sacro", date: '1970-12-04', page: 81 },
    evidence: "As the row before: AAS 63 (1971), PDF pages 78-81 of AAS-63-1971-ocr.pdf (pdftotext, read 2026-12-26). The cut at 80.",
  },
};

/** An index line the parser reads no entry from, curated into an entry of its own. */
export interface CuratedEntry {
  /** The fixture the lines are quoted from, and their 1-based line numbers, first and last. */
  file: string;
  lines: readonly [number, number];
  /** The lines as extracted, each trimmed, joined by ` / `; they become the entry's `raw`. */
  indexLine: string;
  /** The category heading the lines stand under, normalised as the parser reads it. */
  category: string;
  /** The pope as the part heading names him. */
  pope: string;
  /** The act's date, ISO, read from the act. */
  date: string;
  /** The page the line prints. */
  page: number;
  /** The description the entry carries, read from the act's own heading (the line prints none, or none the parser reads). */
  description: string;
  /** Why the parser reads no entry, the act at the page, and the ruling. */
  evidence: string;
}

/**
 * Index lines the parser reads no entry from, curated into entries (homilies and addresses spec
 * §5.7, the owner's second rulings of 2026-12-26, G), keyed by curationKey. The join adds each to
 * its source's parsed index after the splits (join.ts, applyCuratedEntries), marked `pageSource:
 * 'curated'`, so the matcher, the creator and the reports see an ordinary entry; the join throws
 * if the parser comes to read an entry at the key itself. The data test holds every row's lines to
 * its fixture and the parser to reading no entry there. Sixteen rows: the Lenten addresses of 1945,
 * whose line prints no date (dated from vatican.va, the act printing none), and of 1949, whose line
 * prints no head; the homily of the 1964 canonisation of the Uganda martyrs, which the index gives no
 * page of its own; and the allocution of the 1920 consistory, which the index names by its heading
 * alone. Twelve more: the homilies of the canonisations of 1947-1970 whose line the parser reads as
 * the decree (the deferred addresses' ruling 5).
 */
export const ACTA_CURATED_ENTRIES: Readonly<Record<string, CuratedEntry>> = {
  // The owner's ruling of 2026-12-28 on synod issuers (docs/superpowers/specs/2026-12-28-acta-index-lost-sections-design.md): two synod documents whose lines the parser reads no entry from.
  '1980:215': {
    file: 'tools/fixtures/acta/aas-72-1980.txt',
    lines: [579, 581],
    indexLine: '1980 Ian. 31 Synodi particularis Episcoporum Nederlandiae enuntiata ultima, / lingua gallica et nederlandica perscripta, quae Summus / Pontifex rata habuit et publici iuris fieri iussit .... 215',
    category: 'DOCUMENTA SYNODI EPISCOPORUM',
    pope: 'Ioannes Paulus II',
    date: '1980-01-31',
    page: 215,
    description: 'Synodi particularis Episcoporum Nederlandiae enuntiata ultima, lingua gallica et nederlandica perscripta, quae Summus Pontifex rata habuit et publici iuris fieri iussit',
    evidence: "aas-72-1980.txt l. 577 'XIII - DOCUMENTA SYNODI EPISCOPORUM', ll. 579-581: the parser opens the entry at l. 579 and reads ll. 580-581 as lines outside it ('entry without a page "
      + "number', 'line outside any entry: Pontifex rata habuit et publici iuris fieri iussit .... 215'), so no entry carries the page. The line names the act, its date and its page; "
      + "vatican.va's synod shelf files it as 'Concluding document of the Particular Synod of Bishops of the Netherlands (January 31, 1980)' "
      + "(https://www.vatican.va/roman_curia/synod/index.htm, read 2026-12-28). Created under syn:synodus-nederlandiae-1980 by its ACTA_SYNOD_ACTS row.",
  },
  '2015:1161': {
    file: 'tools/fixtures/acta/aas-indice-2015.txt',
    lines: [753, 753],
    indexLine: '2015 Coetus generalis XIV, Relatio finalis . . . . . . . . . . . . . . 1161',
    category: 'ACTA SYNODI EPISCOPORUM',
    pope: 'Franciscus',
    date: '2015-10-24',
    page: 1161,
    description: 'Coetus generalis XIV, Relatio finalis',
    evidence: "aas-indice-2015.txt l. 753, under the part heading 'II – ACTA SYNODI EPISCOPORUM': the index prints the year alone, no month or day, so the parser opens no entry "
      + "('line outside any entry'). The act (acta-novembre2015.pdf, p. 1161, read 2026-12-28) opens 'ACTA SYNODI EPISCOPORUM / SYNODUS EPISCOPORUM / COETUS GENERALIS XIV / "
      + "RELATIO FINALIS* / INTRODUZIONE / 1. Noi Padri, riuniti in Sinodo intorno a Papa Francesco' and prints no date on its first page. vatican.va dates it: 'RELAZIONE FINALE DEL "
      + "SINODO DEI VESCOVI AL SANTO PADRE FRANCESCO / Città del Vaticano 24 ottobre 2015' (https://www.vatican.va/roman_curia/synod/documents/rc_synod_doc_20151026_relazione-finale-xiv-assemblea_it.html, "
      + "read 2026-12-28). Dated 24 October 2015 as vatican.va dates it; created under syn:synodus-episcoporum-2015 by its ACTA_SYNOD_ACTS row.",
  },
  // The owner's ruling of 2026-12-26 (PR #80): the Lenten address of 1945, dated from vatican.va.
  '1945:33': {
    file: 'tools/fixtures/acta/aas-37-1945.txt',
    lines: [278, 281],
    indexLine: 'IX - IUSTRUCTIO PASTORALIS / PAG. / Ad Parochos Urbis et concionatores sacri temporis qua\u00ad / dragesimalis : de Sacramentis . 33',
    category: 'IUSTRUCTIO PASTORALIS',
    pope: 'Pius XII',
    date: '1945-02-17',
    page: 33,
    description: 'Ad Parochos Urbis et concionatores sacri temporis quadragesimalis: de Sacramentis',
    evidence: "aas-37-1945.txt l. 278 'IX - IUSTRUCTIO PASTORALIS' (the OCR's *Instructio*), ll. 280-281 'Ad Parochos Urbis et "
      + "concionatores sacri temporis qua- / dragesimalis : de Sacramentis . 33': a head and a page, but no date, so the parser opens "
      + "no entry. The act prints none either: the volume (~/development/sources/AAS/pdf/AAS-37-1945-ocr.pdf, pp. 33-43, read with "
      + "pdftotext on 2026-12-26) opens p. 33 'INSTRUCTIO PASTORALIS / Ad Parochos Urbis et concionatores sacri temporis quadragesimalis: / "
      + "de Sacramentis.' and closes p. 43 '… la Nostra paterna / Apostolica Benedizione.' with no dateline and no dating note; the only "
      + "date is the fascicle's, '28 Februarii 1945' (Num. 2). vatican.va dates it 'Sabato, 17 febbraio 1945', 'Ai Parroci e ai "
      + "Quaresimalisti di Roma (17 febbraio 1945)', opening 'In meno di un anno, dall'ultima volta cioè che avemmo la consolazione di "
      + "trovarCi in mezzo a voi, diletti figli' (hf_p-xii_spe_19450217_quaresimalisti, https://www.vatican.va/content/pius-xii/it/"
      + "speeches/1945/documents/hf_p-xii_spe_19450217_quaresimalisti.html, and the PDF of the same name, read 2026-12-26), with the "
      + "note that the audience, put off to Monday the 19th, 'a causa di una indisposizione influenzale di Sua Santità, viene sospesa', "
      + "and that L'Osservatore Romano printed the text on 17 February 1945. Pius XII's Lenten address to the parish priests and "
      + "Lenten preachers of Rome, on the Sacraments, dated 17 February 1945 as vatican.va dates it (owner, 2026-12-26); created as "
      + "discourse-address by its ACTA_CREATE_AS row.",
  },
  '1949:182': {
    file: 'tools/fixtures/acta/aas-41-1949.txt',
    lines: [475, 477],
    indexLine: 'XII - HORTATIO / 1949 Martii 23 182',
    category: 'HORTATIO',
    pope: 'Pius XII',
    date: '1949-03-23',
    page: 182,
    description: 'Ad parochos Urbis et concionatores sacri temporis quadragesimalis',
    evidence: "aas-41-1949.txt l. 475 'XII - HORTATIO', l. 477 '1949 Martii 23 182': a date and a page, but no head and no "
      + "description, so the parser opens no entry (addresses report §10). The volume (~/development/sources/AAS/pdf/AAS-41-1949-ocr.pdf, "
      + "p. 182, read with pdftotext on 2026-12-26) prints under the running head '182 Acta Apostolicae Sedis - Commentarium Officiale' "
      + "'HORTATIO / AD PAROCHOS URBIS ET CONCIONATORES SACRI TEMPORIS QUADRAGESIMALIS *', opening 'Il santo tempo quadragesimale vi ha "
      + "riuniti ancora una volta intorni / a Noi, diletti figli', with the note '* Data die 23 Martii mensis a. 1949.' -- Pius XII's "
      + "Lenten address to the parish priests and Lenten preachers of Rome, 23 March 1949, as the line dates it. Added as a curated entry "
      + "(owner, 2026-12-26 (spec §5.7, second rulings)); created as discourse-address by its ACTA_CREATE_AS row.",
  },
  // The owner's ruling A of 2026-12-26 (final review): the allocution of the 1920 consistory, which the
  // index enters by the heading 'Allocutio' alone, no page beside it. Its key is the page the parser's
  // line for the consistory itself (ACTA_HOLDS '1920:585', held) reads: the allocution opens on that page.
  // The two share AAS:12:585, and so the pin minted there, which is the allocution's: a later shelf match
  // against the held line (phase 2, the vatican.va cross-match) must not take it (pins.ts, pinFor).
  '1920:585': {
    file: 'tools/fixtures/acta/aas-12-1920.txt',
    lines: [378, 380],
    indexLine: '1920 Dec. 16 Consistorium secretum. 585 / Camerariatus sacri S. R. E. Cardinalium Collegii . . / Allocutio',
    category: 'ALLOCUTIO',
    pope: 'Benedictus XV',
    date: '1920-12-16',
    page: 585,
    description: 'Allocutio in Consistorio secreto',
    evidence: "aas-12-1920.txt l. 378 '1920 Dec. 16 Consistorium secretum. 585', l. 379 'Camerariatus sacri S. R. E. Cardinalium Collegii . .', "
      + "l. 380 'Allocutio': the index names the allocution of the secret consistory of 16 December 1920 by its heading alone, with no page, "
      + "so the parser opens no entry for it (it reads l. 378 as the consistory, held as ACTA_HOLDS '1920:585', and l. 381 as the Optio, "
      + "held as ACTA_HOLDS '1920:588'). The volume (the store text ~/development/sources/AAS/txt/aas-12-1920.txt, read 2026-12-26) prints at "
      + "p. 585 'SACRUM CONSISTORIUM / Die 16 decembris 1920, in palatio Apostolico Vaticano, habitum est / Consistorium secretum, cuius Acta "
      + "ex ordine referuntur: / I. - CAMERARIATUS …', then 'II. - ALLOCUTIO SS. D. N. BENEDICTI PP. XV / Cum multa hoc tempore, ut scitis, "
      + "Nobis sollicitudinis sint', running to p. 588 'Restat ut Episcoporum ordinem suppleamus.' vatican.va gives the same act: "
      + "'Allocuzione durante il Concistoro segreto (16 dicembre 1920)', headed 'CONCISTORO SEGRETO / ALLOCUZIONE DEL SANTO PADRE BENEDETTO XV "
      + "/ CUM MULTA HOC', 'Giovedì, 16 dicembre 1920' (hf_ben-xv_spe_19201216_concistoro-segreto, https://www.vatican.va/content/benedict-xv/it/"
      + "speeches/documents/hf_ben-xv_spe_19201216_concistoro-segreto.html; the PDF of the same name, read 2026-12-26). No record cites "
      + "p. 585: the Camerariatus, which the page also opens, is not an entry. Added as a curated entry (owner, 2026-12-26 (ruling A of "
      + "the final review)).",
  },
  // The owner's ruling of 2026-12-26 on the 1964 canonisation: the line at 901 is the decree, held
  // (ACTA_HOLDS '1964:901'); the homily the same rite prints at 903 is created at its own page.
  '1964:903': {
    file: 'tools/fixtures/acta/aas-56-1964.txt',
    lines: [111, 114],
    indexLine: '1964 Oct. 18 Beatorum Caroli Lwanga, Matthiae Mulumba Kalemba et viginti / sociorum Martyrum Ugandensium, die xvin mensis Octobris / a. MCMLXIV, dominica xxii post Pentecosten, in Basilica Vati\u00ad / cana peracta ...... .... 901',
    category: 'IN SOLLEMNI CANONIZATIONE',
    pope: 'Paulus VI',
    date: '1964-10-18',
    page: 903,
    description: 'Homilia in sollemni canonizatione Beatorum Caroli Lwanga, Matthiae Mulumba Kalemba et viginti sociorum Martyrum Ugandensium',
    evidence: "aas-56-1964.txt l. 110 'IV - IN SOLLEMNI CANONIZATIONE', ll. 111-114: the canonisation of the Uganda martyrs, 18 October "
      + "1964, printed with the one page 901, which the parser reads as the entry held as the decree (ACTA_HOLDS '1964:901'). The store "
      + "text (~/development/sources/AAS/txt/aas-56-1964.txt, read 2026-12-26) prints at p. 901 'ACTA PAULI PP. VI / IN SOLLEMNI "
      + "CANONIZATIONE / Beatorum Caroli Lwanga, Matthiae Mulumba Kalemba et viginti sociorum / Martyrum Ugandensium' and the postulation "
      + "'Ad postulationem instanter, instantius, instantissime factam'; at p. 902 the formula 'Ad honorem Sanctae et individuae Trinitatis' "
      + "… 'Kalemba et viginti socios Martyres Sanctos esse decernimus'; and at p. 903 'HOMILIA / Venerabiles Fratres ac dilecti filii,'. "
      + "The homily of the rite, at its own page, created as a homily as the other canonisation homilies are (owner, 2026-12-26: "
      + "'create the homily at p. 903').",
  },
  // The deferred addresses' ruling 5 (owner, 2026-12-26): the homilies of the other twelve canonisations whose
  // line the parser reads as the decree, held (ACTA_HOLDS), created at their own pages as 1964:903 is. Three
  // lines (1947, 1950 twice) print the homily's page on a line the parser drops; nine print the rite's alone.
  '1947:282': {
    file: 'tools/fixtures/acta/aas-39-1947.txt',
    lines: [212, 214],
    indexLine: "» Iulii 6 Beati Michaelis Garicoïts, Confessoris, et beatae Elisabethae Bichier / des Ages, Virginis, in Vaticana Basilica peracta. Proclamatio . 281 / Homilia 282",
    category: 'SOLLEMNES CANONIZATIONIS',
    pope: 'Pius XII',
    date: '1947-07-06',
    page: 282,
    description: "Homilia in sollemni canonizatione Beati Michaelis Garicoïts, Confessoris, et Beatae Ioannae Elisabethae Bichier des Ages, Virginis",
    evidence: "aas-39-1947.txt l. 204 'IX - SOLLEMNES CANONIZATIONIS', ll. 212-214: the line prints *Proclamatio* and its page (281), which the parser reads as the entry held as the decree (ACTA_HOLDS '1947:281'), and on the next line 'Homilia 282' (l. 214), which it drops, opening no entry for it. The store text (AAS 39 (1947), PDF pages 281-282 of AAS-39-1947-ocr.pdf: the formula runs from p. 281 to p. 282 ll. 4-6 'Elisabeth Bichier des Ages, virginem, Sanctos esse decernimus / et definimus ac Sanctorum Catalogo adscribimus'; p. 282 l. 13 'HOMILIA SANCTISSIMI DOMINI NOSTRI', l. 14 'VENERABILES FRATRES, DILECTI FILII,', l. 16 'Quisquis rerum eventus, ad catholicam Ecclesiam quod'; pdftotext, read 2026-12-26). The homily of the rite, at its own page, created as a homily as the other canonisation homilies are: the formula pronounced in the rite is not a document of its own (owner, 2026-12-26, the deferred addresses' ruling 5; the 1964:903 precedent).",
  },
  '1950:370': {
    file: 'tools/fixtures/acta/aas-42-1950.txt',
    lines: [367, 369],
    indexLine: "» Maii 7 Beati Antonii Mariae Claret, Archiepiscopi, / Proclamatio . . 369 / Homilia 370",
    category: 'SOLLEMNES CANONIZATIONES',
    pope: 'Pius XII',
    date: '1950-05-07',
    page: 370,
    description: "Homilia in sollemni canonizatione Beati Antonii Mariae Claret, Archiepiscopi",
    evidence: "aas-42-1950.txt l. 362 'IX - SOLLEMNES CANONIZATIONES', ll. 367-369: the line prints *Proclamatio* and its page (369), which the parser reads as the entry held as the decree (ACTA_HOLDS '1950:369'), and on the next line 'Homilia 370' (l. 369), which it drops, opening no entry for it. The store text (AAS 42 (1950), PDF pages 369-370 of AAS-42-1950-ocr.pdf: the formula ends p. 370 l. 6 'consilio; Beatum Antonium Mariam Claret, Episcopum, Confessorem, Sanctum esse decernimus et definimus'; p. 370 l. 11 'HOMILIA SANCTISSIMI DOMINI NOSTRI', l. 12 'VENERABILES FRATRES, DILECTI FILII,', l. 14 'Cum vitam sancti caelitis Antonii Mariae Claret intenta'; pdftotext, read 2026-12-26). The homily of the rite, at its own page, created as a homily as the other canonisation homilies are: the formula pronounced in the rite is not a document of its own (owner, 2026-12-26, the deferred addresses' ruling 5; the 1964:903 precedent).",
  },
  '1950:580': {
    file: 'tools/fixtures/acta/aas-42-1950.txt',
    lines: [380, 382],
    indexLine: "» » 24 Beatae Mariae Goretti, V. M., / Proclamatio .... 579 / Homilia ...... 580",
    category: 'SOLLEMNES CANONIZATIONES',
    pope: 'Pius XII',
    date: '1950-06-25',
    page: 580,
    description: "Homilia in sollemni canonizatione Beatae Mariae Goretti, Virginis et Martyris",
    evidence: "aas-42-1950.txt l. 362 'IX - SOLLEMNES CANONIZATIONES', ll. 380-382: the line prints *Proclamatio* and its page (579), which the parser reads as the entry held as the decree (ACTA_HOLDS '1950:579'), and on the next line 'Homilia 580' (l. 382), which it drops, opening no entry for it. The store text (AAS 42 (1950), PDF pages 579-580 of AAS-42-1950-ocr.pdf: the formula at p. 579 ll. 76-81; p. 580 ll. 5-23 'Postridie vero in sollemni Missa Papali, post Evangelium haec fuit' (one word a line), l. 25 'HOMILIA SANCTISSIMI DOMINI NOSTRI', l. 26 'VENERABILES FRATRES, DILECTI FILII,', l. 29 '« Virginitas angelicum est vitae genus »'. The homily was preached the next day, in the Mass of 25 June 1950 ('Postridie'; the rite's line dates the canonisation, 24 June): the act's date, as vatican.va dates it ('Messa per la canonizzazione di Santa Maria Goretti', 25 giugno 1950, https://www.vatican.va/content/pius-xii/it/homilies.index.html, read 2026-12-26); pdftotext, read 2026-12-26). The homily of the rite, at its own page, created as a homily as the other canonisation homilies are: the formula pronounced in the rite is not a document of its own (owner, 2026-12-26, the deferred addresses' ruling 5; the 1964:903 precedent).",
  },
  '1960:499': {
    file: 'tools/fixtures/acta/aas-52-1960.txt',
    lines: [26, 27],
    indexLine: "1960 Iun. 12 Beati Ioannis de Ribera, Confessoris, in Basilica Vaticana, in / festo SSmae Trinitatis, peracta . . 497",
    category: 'IN SOLLEMNI CANONIZATIONE',
    pope: 'Ioannes XXIII',
    date: '1960-06-12',
    page: 499,
    description: "Homilia in sollemni canonizatione Beati Ioannis de Ribera, Confessoris",
    evidence: "aas-52-1960.txt l. 25 'III - IN SOLLEMNI CANONIZATIONE', ll. 26-27: the line prints one page for the rite, 497, which the parser reads as the entry held as the decree (ACTA_HOLDS '1960:497'); the index gives the homily no page of its own. The store text (AAS 52 (1960), PDF pages 497-499 of AAS-52-1960-ocr.pdf: the formula ends p. 499 l. 9 'Beatum Ioannem de Ribera Confessorem Sanctum esse decernimus et definimus'; ll. 13-15 'Tunc, praecinente Beatissimo Patre, hymnus Te Deum … decantatus est: postea, ante Missam Pontificalem, haec / subsecuta est', l. 17 'HOMILIA SANCTISSIMI DOMINI NOSTRI', l. 24 'Quod hodie arcanum augustissimae Trinitatis dogma'; pdftotext, read 2026-12-26). The homily of the rite, at its own page, created as a homily as the other canonisation homilies are: the formula pronounced in the rite is not a document of its own (owner, 2026-12-26, the deferred addresses' ruling 5; the 1964:903 precedent).",
  },
  '1961:291': {
    file: 'tools/fixtures/acta/aas-53-1961.txt',
    lines: [75, 78],
    indexLine: "1961 Maii 11 Beatae Mariae Bertillae Boscardin, Virginis, ex Instituto Soro­ / rum Magistrarum a S. Dorothea Filiarum Sacrorum Cor­ / dium, in Basilica Vaticana, in festo Ascensionis D. N. I. Ch., / peracta 289",
    category: 'IN SOLLEMNI CANONIZATIONE',
    pope: 'Ioannes XXIII',
    date: '1961-05-11',
    page: 291,
    description: "Homilia in sollemni canonizatione Beatae Mariae Bertillae Boscardin, Virginis",
    evidence: "aas-53-1961.txt l. 72 'IV - IN SOLLEMNI CANONIZATIONE', ll. 75-78: the line prints one page for the rite, 289, which the parser reads as the entry held as the decree (ACTA_HOLDS '1961:289'); the index gives the homily no page of its own. The store text (AAS 53 (1961), PDF pages 289-291 of AAS-53-1961-ocr.pdf: the formula at p. 290 ll. 75-80, ending p. 291 l. 9 'In nomine Pa … tris et Fi … Spiritus … Sancti. Amen.'; p. 291 l. 46 'SUMMI PONTIFICIS HOMILIA', l. 48 'Hodierno die, quadragesimo post Paschalia sollemnia, triumphans Christi Iesu celebratur in caelum reditus'; pdftotext, read 2026-12-26). The homily of the rite, at its own page, created as a homily as the other canonisation homilies are: the formula pronounced in the rite is not a document of its own (owner, 2026-12-26, the deferred addresses' ruling 5; the 1964:903 precedent).",
  },
  '1967:1018': {
    file: 'tools/fixtures/acta/aas-59-1967.txt',
    lines: [66, 68],
    indexLine: "1967 Oct. 29 Beati Benildi, ex Instituto Fratrum Scholarum Christianarum, in / Patriarchali Basilica Vaticana, in festo Domini nostri Iesu / Christi Regis, peracta 1017",
    category: 'SOLLEMNIS CANONIZATIO',
    pope: 'Paulus VI',
    date: '1967-10-29',
    page: 1018,
    description: "Homilia in sollemni canonizatione Beati Benildi, ex Instituto Fratrum Scholarum Christianarum",
    evidence: "aas-59-1967.txt l. 64 'SOLLEMNIS CANONIZATIO', ll. 66-68: the line prints one page for the rite, 1017, which the parser reads as the entry held as the decree (ACTA_HOLDS '1967:1017'); the index gives the homily no page of its own. The store text (AAS 59 (1967), PDF pages 1017-1018 of AAS-59-1967-ocr.pdf: p. 1018 l. 13 'Ad honorem Sanctae et Individuae Trinitatis', the formula to l. 20; ll. 21-22 'Infra Missam concelebratam … haec lecta est Summi Pontificis', l. 24 'HOMILIA', l. 29 'Un Santo, un Santo nuovo Noi abbiamo ora dichiarato appartenere'; pdftotext, read 2026-12-26). The homily of the rite, at its own page, created as a homily as the other canonisation homilies are: the formula pronounced in the rite is not a document of its own (owner, 2026-12-26, the deferred addresses' ruling 5; the 1964:903 precedent).",
  },
  '1970:82': {
    file: 'tools/fixtures/acta/aas-62-1970.txt',
    lines: [37, 40],
    indexLine: "1970 Ian. 25 Beatae Mariae a Solitudine Torres Acosta, virginis, funda­ / tricis Instituti Servarum Infirmis Ministrantium, die / XXV mensis ianuarii a. MCMLXX, dominica tertia per / annum, in Basilica Vaticana peracta 81",
    category: 'SOLLEMNES CANONIZATIONES',
    pope: 'Paulus VI',
    date: '1970-01-25',
    page: 82,
    description: "Homilia in sollemni canonizatione Beatae Mariae a Solitudine Torres Acosta, Virginis",
    evidence: "aas-62-1970.txt l. 35 'III - SOLLEMNES CANONIZATIONES', ll. 37-40: the line prints one page for the rite, 81, which the parser reads as the entry held as the decree (ACTA_HOLDS '1970:81'); the index gives the homily no page of its own. The store text (AAS 62 (1970), PDF pages 81-82 of AAS-62-1970-ocr.pdf: p. 82 l. 26 '« Ad honorem Sanctae et individuae Trinitatis', ll. 28-29 'Beatam Mariam a Solitudine Torres / Acosta Sanctam esse decernimus et definimus'; l. 33 'Post lectum Evangelium, a Summo Pontifice haec habita est', l. 35 'HOMILIA', l. 36 'Venerati Fratelli e diletti figli!'; pdftotext, read 2026-12-26). The homily of the rite, at its own page, created as a homily as the other canonisation homilies are: the formula pronounced in the rite is not a document of its own (owner, 2026-12-26, the deferred addresses' ruling 5; the 1964:903 precedent).",
  },
  '1970:386': {
    file: 'tools/fixtures/acta/aas-62-1970.txt',
    lines: [41, 44],
    indexLine: "» Maii 3 Beati Leonardi Murialdi, Confessoris, conditoris Piae So­ / cietatis Taurinensis a S. Ioseph, die III mensis maii a. / MCMLXX, dominica sexta Paschae, in Basilica Vaticana / peracta 385",
    category: 'SOLLEMNES CANONIZATIONES',
    pope: 'Paulus VI',
    date: '1970-05-03',
    page: 386,
    description: "Homilia in sollemni canonizatione Beati Leonardi Murialdo, Confessoris",
    evidence: "aas-62-1970.txt l. 35 'III - SOLLEMNES CANONIZATIONES', ll. 41-44: the line prints one page for the rite, 385, which the parser reads as the entry held as the decree (ACTA_HOLDS '1970:385'); the index gives the homily no page of its own. The store text (AAS 62 (1970), PDF pages 385-386 of AAS-62-1970-ocr.pdf: p. 386 l. 15 'Ad honorem Sanctae et Individuae Trinitatis', ll. 18-19 'Beatum Leonardum Murialdo presbyterum Confessorem Sanctum / esse decernimus ac definimus'; l. 23 'Post lectum Evangelium, a Summo Pontifice haec habita est', l. 25 'HOMILIA', l. 26 'Ecco un momento di gaudio pieno per la Chiesa pellegrina'; pdftotext, read 2026-12-26). The homily of the rite, at its own page, created as a homily as the other canonisation homilies are: the formula pronounced in the rite is not a document of its own (owner, 2026-12-26, the deferred addresses' ruling 5; the 1964:903 precedent).",
  },
  '1970:395': {
    file: 'tools/fixtures/acta/aas-62-1970.txt',
    lines: [45, 48],
    indexLine: "» » 10 Beatae Mariae Victoriae Teresiae Couderc, virginis, funda­ / tricis Societatis Dominae Nostrae a Recessu Cenaculi, / die x mensis maii a. MCMLXX, dominica septima Paschae, / in Basilica Vaticana peracta 394",
    category: 'SOLLEMNES CANONIZATIONES',
    pope: 'Paulus VI',
    date: '1970-05-10',
    page: 395,
    description: "Homilia in sollemni canonizatione Beatae Mariae Victoriae Teresiae Couderc, Virginis",
    evidence: "aas-62-1970.txt l. 35 'III - SOLLEMNES CANONIZATIONES', ll. 45-48: the line prints one page for the rite, 394, which the parser reads as the entry held as the decree (ACTA_HOLDS '1970:394'); the index gives the homily no page of its own. The store text (AAS 62 (1970), PDF pages 394-395 of AAS-62-1970-ocr.pdf: p. 395 l. 8 'Ad honorem Sanctae et Individuae Trinitatis', l. 10 'Beatam Teresiam Couderc Sanctam esse decernimus et definimus'; l. 13 'Post lectum Evangelium, a Summ,o Pontifice haec habita est', l. 15 'HOMILIA', l. 16 'La solennità di questo momento e di questo luogo'; pdftotext, read 2026-12-26). The homily of the rite, at its own page, created as a homily as the other canonisation homilies are: the formula pronounced in the rite is not a document of its own (owner, 2026-12-26, the deferred addresses' ruling 5; the 1964:903 precedent).",
  },
  '1970:482': {
    file: 'tools/fixtures/acta/aas-62-1970.txt',
    lines: [49, 51],
    indexLine: "» » 31 Beati Ioannis de Avila, Presbyteris Confessoris, die xxxi / mensis maii a. MCMLXX, dominica secunda post Pente­ / costem in Basilica Vaticana peracta 481",
    category: 'SOLLEMNES CANONIZATIONES',
    pope: 'Paulus VI',
    date: '1970-05-31',
    page: 482,
    description: "Homilia in sollemni canonizatione Beati Ioannis de Avila, Presbyteri, Confessoris",
    evidence: "aas-62-1970.txt l. 35 'III - SOLLEMNES CANONIZATIONES', ll. 49-51: the line prints one page for the rite, 481, which the parser reads as the entry held as the decree (ACTA_HOLDS '1970:481'); the index gives the homily no page of its own. The store text (AAS 62 (1970), PDF pages 481-482 of AAS-62-1970-ocr.pdf: p. 482 l. 24 'Ad honorem Sanctae et Individuae Trinitatis', ll. 26-27 'Beatum Ioannem de Avila presbyterum / Sanctum esse decernimus et definimus'; ll. 30-32 'Post lectum Evangelium, … a Summo Pontifice haec habita est', l. 34 'HOMILIA', l. 35 'Ringraziamo Iddio che, mediante questa esaltazione del'; pdftotext, read 2026-12-26). The homily of the rite, at its own page, created as a homily as the other canonisation homilies are: the formula pronounced in the rite is not a document of its own (owner, 2026-12-26, the deferred addresses' ruling 5; the 1964:903 precedent).",
  },
  '1970:489': {
    file: 'tools/fixtures/acta/aas-62-1970.txt',
    lines: [52, 55],
    indexLine: "» Iun. 21 Beati Nicolai Tavelié et sociorum martyrum ex ordine Fra­ / trum Minorum, die xxi mensis iunii a. MCMLXX, domi­ / nica quinta post Pentecosten, in Basilica Vaticana pe­ / racta 488",
    category: 'SOLLEMNES CANONIZATIONES',
    pope: 'Paulus VI',
    date: '1970-06-21',
    page: 489,
    description: "Homilia in sollemni canonizatione Beati Nicolai Tavelić et sociorum martyrum ex ordine Fratrum Minorum",
    evidence: "aas-62-1970.txt l. 35 'III - SOLLEMNES CANONIZATIONES', ll. 52-55: the line prints one page for the rite, 488, which the parser reads as the entry held as the decree (ACTA_HOLDS '1970:488'); the index gives the homily no page of its own. The store text (AAS 62 (1970), PDF pages 488-489 of AAS-62-1970-ocr.pdf: p. 489 l. 47 'Ad honorem Sanctae et Individuae Trinitatis', ll. 49-51 'beatos Nicolaum Tavelié, Deodatum de / Euticinio, Stephanum de Cuneo, Petrum de Narbona, fratres / Ordinis Minorum, Sanctos esse decernimus et definimus'; l. 53 'Post lectum Evangelium, a Summo Pontifice haec habita est.', l. 55 'HOMILIA', l. 56 'Ecco riconosciuta la gloria della santità a Nicola Tavelié di'; pdftotext, read 2026-12-26). The homily of the rite, at its own page, created as a homily as the other canonisation homilies are: the formula pronounced in the rite is not a document of its own (owner, 2026-12-26, the deferred addresses' ruling 5; the 1964:903 precedent).",
  },
  '1970:746': {
    file: 'tools/fixtures/acta/aas-62-1970.txt',
    lines: [56, 58],
    indexLine: "» Oct. 25 Beatorum Quadraginta Martyrum Angliae et Cambriae, die / XXV mensis octobris a. MCMLXX, in Basilica Vaticana / peracta 745 Index documentorum chronologico ordine digestus 869",
    category: 'SOLLEMNES CANONIZATIONES',
    pope: 'Paulus VI',
    date: '1970-10-25',
    page: 746,
    description: "Homilia in sollemni canonizatione Beatorum Quadraginta Martyrum Angliae et Cambriae",
    evidence: "aas-62-1970.txt l. 35 'III - SOLLEMNES CANONIZATIONES', ll. 56-58: the line prints one page for the rite, 745, which the parser reads as the entry held as the decree (ACTA_HOLDS '1970:745'); the index gives the homily no page of its own. The store text (AAS 62 (1970), PDF pages 745-746 of AAS-62-1970-ocr.pdf: p. 746 l. 17 'Ad honorem Sanctae et Individuae Trinitatis', l. 26 'Sanctos esse decernimus ac definimus, ac Sanctorum Catalogo adscribimus'; l. 29 'Post lectum Evangelium, a Summo Pontifice haec habita est', l. 31 'HOMILIA', l. 32 'We extend our greeting first of all to our venerable brother'; pdftotext, read 2026-12-26). The homily of the rite, at its own page, created as a homily as the other canonisation homilies are: the formula pronounced in the rite is not a document of its own (owner, 2026-12-26, the deferred addresses' ruling 5; the 1964:903 precedent).",
  },
};

export interface PageReading {
  /** The act's first page, read in the volume. */
  page: number;
  /** The index line, quoted as extracted (without a page, as the OCR left it). */
  indexLine: string;
  /** The heading and incipit as the volume prints them at that page, and where they were read. */
  evidence: string;
}

/**
 * Pages read by hand for entries the recovery (recover.ts) leaves without one -- the acts
 * that matter most first: encyclicals, constitutions -- keyed `{source}|{pageless key}`
 * (`1921|1921-12-31|LITTERAE ENCYCLICAE|Casti connubii|Ad venerabiles ...`), each quoting the
 * volume. Consulted before the sidecar (join.ts). The seventeen rows are the acts of
 * weight the era report of phase 2b-iii-b (AAS 1-17) named in its *Page not recovered*
 * block, each read in the store text; a reading whose act the index also misdates has
 * its ACTA_INDEX_CORRECTIONS row keyed by the page read here.
 */
export const ACTA_PAGE_READINGS: Readonly<Record<string, PageReading>> = {
  // Phase 2b-iii-b, Task 9: the encyclicals, constitutions and motu proprio the recovery
  // (recover.ts) left without a page -- the era report's *Page not recovered* block -- each
  // read in the store text on 2026-09-21 at the page it opens on, with the act's own dating
  // formula; where the index's date is wrong or prints no day, an ACTA_INDEX_CORRECTIONS
  // row keyed by the page read here supplies it. Every row names why the recovery missed
  // the act. Not read: the 1909 motu proprio the index describes without an incipit and
  // *Vix dum* (1914), *Quandoquidem* (1915), none of them a shelf record awaiting its
  // reference; and *Ubi arcano Dei consilio* (AAS 14 (1922) 673), whose index line prints
  // no date at all and opens no entry (index.ts: a line outside any entry), so no key of
  // this table can name it -- ACTA_CURATED_REFERENCES cites it (controller ruling 15).
  '1909|1908-01-29|CONSTITUTIONES APOSTOLICAE|Sapienti Consilio|DE ROMANA CURIA.': {
    page: 7,
    indexLine: '1908 Ian. 29 Constitutio « Sapienti Consilio » / DE ROMANA CURIA.',
    evidence: "AAS 1 (1909) p. 7 (PDF page 7 of AAS-01-1909-ocr.pdf, read 2026-09-21) prints 'CONSTITUTIO APOSTOLICA / DE ROMANA "
      + "CURIA / PIUS EPISCOPUS / SERVUS SERVORUM DEI / AD PERPETUAM REI MEMORIAM / Sapienti consilio sa. me. Pontifex Xystus V' (the "
      + "drop capital sets the S on its own line), under the running header 'Constitutio Apostolica Sapienti consilio.. 7'; dated at "
      + "p. 19 'Datum Romae apud Sanctum Petrum, anno Incarnationis Dominicae millesimo nongentesimo octavo, die festo Sanctorum "
      + "Apostolorum Petri et Pauli, III Kalendas Iulias, Pontificatus Nostri anno quinto' -- 29 June 1908, which the index prints as "
      + '`Ian. 29` (ACTA_INDEX_CORRECTIONS `1909:7`). The recovery found the incipit at p. 295 only, outside the constitutions\' run '
      + "of the Index generalis, because the drop capital breaks 'Sapienti' across two lines at p. 7. The shelf record is "
      + '`mag:pius-x/sapienti-consilio-1908`.',
  },
  '1914|1914-11|LITTERAE ENCYCLICAE|Ad beatissimi Apostolorum Principis|Ad venerabiles Fratres Patriarchas, Primates, Archiepiscopos': {
    page: 565,
    indexLine: '1914 Nov. Ad beatissimi Apostolorum Principis. - Ad venera­ / biles Fratres Patriarchas, Primates, Archiepiscopos, / '
      + 'Episcopos, aliosque locorum Ordinarios pacem et / communionem cum Apostolica Sede habentes . .',
    evidence: "AAS 6 (1914) p. 565 (PDF page 565 of AAS-06-1914-ocr.pdf, read 2026-09-21), the first page of the fascicle of 18 "
      + "November 1914, prints 'ACTA BENEDICTI PP. XV / LITTERAE ENCYCLICAE / AD VENERABILES FRATRES PATRIARCHAS PRIMATES ARCHIEPISCOPOS "
      + "EPISCOPOS ALIOSQUE LOCORUM ORDINARIOS PACEM ET COMMUNIONEM CUM APOSTOLICA SEDE HABENTES. / BENEDICTUS PP. XV / … / Ad beatissimi "
      + "Apostolorum Principis cathedram arcano Dei providentis consilio'; dated at p. 581 'Datum Romae apud S. Petrum die festo Sanctorum "
      + "omnium, i Novembris mcmxiv, Pontificatus Nostri anno primo' -- 1 November 1914 (ACTA_INDEX_CORRECTIONS `1914:565`; the index "
      + "prints the month only). The recovery found the incipit at pp. 565 and 585 both: p. 585 (the fascicle of 25 November) heads the "
      + "'VERSIONES AUTHENTICAE' of the same encyclical (`« AD BEATISSIMI APOSTOLORUM PRINCIPIS », DIEI 1 NOVEMBRIS 1914`). The shelf "
      + 'record is `mag:benedictus-xv/ad-beatissimi-apostolorum-1914`.',
  },
  '1915|1915-03-21|CONSTITUTIONES APOSTOLICAE||De Abbatia Sublacensi': {
    page: 197,
    indexLine: 'Mart. 21 Coenobium Sublacense. - De Abbatia Sublacensi . .',
    evidence: "AAS 7 (1915) p. 197 (PDF page 197 of AAS-07-1915-ocr.pdf, read 2026-09-21), the first page of the fascicle of 6 May "
      + "1915, prints 'ACTA BENEDICTI PP. XV / CONSTITUTIO APOSTOLICA / DE ABBATIA SUBLACENSI / BENEDICTUS EPISCOPUS / SERVUS SERVORUM "
      + "DEI / AD PERPETUAM REI MEMORIAM / Coenobium Sublacense, utpote ab ipso Monachorum per occidentem Patriarcha, sancto Benedicto, "
      + "conditum'; dated at p. 200 'Datum Romae apud S. Petrum, anno Incarnationis Dominicae millesimo nongentesimo decimo quinto, die "
      + "vicesima prima martii, in festo sancti Patris Benedicti, Pontificatus Nostri anno primo' -- 21 March 1915, as the index prints. "
      + "The parser reads the index's `Coenobium Sublacense` as a toponym and gives the entry no incipit, so the recovery had nothing to "
      + 'search for; the act opens with those words. No shelf record carries the act.',
  },
  '1918|1918-12|LITTERAE ENCYCLICAE||Per quas publicae indicuntur preces pro conventu de pace com': {
    page: 473,
    indexLine: '1918 Dec. Per quas publicae indicuntur preces pro conventu / de pace componenda .',
    evidence: "AAS 10 (1918) p. 473 (PDF page 473 of AAS-10-1918-ocr.pdf, read 2026-09-21), the first page of the fascicle of 5 "
      + "December 1918, prints 'ACTA BENEDICTI PP. XV / LITTERAE ENCYCLICAE / AD VENERABILES FRATRES, PATRIARCHAS, PRIMATES, "
      + "ARCHIEPISCOPOS, EPISCOPOS ALIOSQUE LOCORUM ORDINARIOS, PACEM ET COMMUNIONEM CUM APOSTOLICA SEDE HABENTES, PER QUAS PUBLICAE "
      + "INDICUNTUR PRECES PRO CONVENTU DE PACE COMPONENDA. / BENEDICTUS PP. XV / … / Quod iam diu orbis terrarum anxie expetebat'; "
      + "dated at p. 474 'Datum Romae apud S. Petrum die i mensis decembris MDCCCCXVIII, Pontificatus Nostri anno quinto' -- 1 December "
      + "1918 (ACTA_INDEX_CORRECTIONS `1918:473`; the index prints the month only). The index describes the act by its heading and "
      + "prints no incipit, so the recovery had nothing to search for; the act is found by the heading's words. The shelf record is "
      + '`mag:benedictus-xv/quod-iam-diu-1918`.',
  },
  '1918|1918-07|MOTU PROPRIO|Tribus abhinc annis|Sodalium Ssmi Crucifixi ad S. Marcelli novas constitutiones ': {
    page: 305,
    indexLine: 'Iul. Tribus abhinc annis. - Sodalium Ssmi Crucifixi ad / S. Marcelli novas constitutiones ratas habet. . .',
    evidence: "AAS 10 (1918) p. 305 (PDF page 305 of AAS-10-1918-ocr.pdf, read 2026-09-21), the first page of the fascicle of 1 "
      + "August 1918, prints 'ACTA BENEDICTI PP. XV / MOTU PROPRIO / SODALIUM SS. CRUCIFIXI AD S. MARCELLI NOVAS CONSTITUTIONES RATAS "
      + "HABET / BENEDICTUS PP. XV / Tribus abhinc annis, cum sanctissima Iesu Crucifixi Imago'; dated at p. 306 'Datum Romae apud S. "
      + "Petrum die i mensis iulii, in festo Pretiosissimi Sanguinis D, N. I. C. MDCCCCXVIII, Pontificatus Nostri anno quarto' -- 1 July "
      + "1918 (ACTA_INDEX_CORRECTIONS `1918:305`; the index prints the month only). The recovery found the incipit at p. 305 only, "
      + "outside the motu proprio run of the Index generalis. No shelf record carries the act.",
  },
  '1920|1920-10|LITTERAE ENCYCLICAE|Principi Apostolomtm Petro|Ad Patriarchas, Primates, Archiepiscopos, Episcopos aliosque': {
    page: 457,
    indexLine: 'Oct. Principi Apostolomtm Petro. - Ad Patriarchas, Prima­ / tes, Archiepiscopos, Episcopos aliosque locorum / '
      + 'Ordinarios, pacem et communionem cum Aposto­ / lica Sede habentes : de sancto Ephrem Syro, monaco / Edesseno, doctore Ecclesiae renuntiando ....',
    evidence: "AAS 12 (1920) p. 457 (PDF page 457 of AAS-12-1920-ocr.pdf, read 2026-09-21), the first page of the fascicle of 2 "
      + "November 1920, prints 'ACTA BENEDICTI PP. XV / LITTERAE ENCYCLICAE / AD PATRIARCHAS, PRIMATES, ARCHIEPISCOPOS, EPISCOPOS "
      + "ALIOSQUE LOCORUM ORDINARIOS, PACEM ET COMMUNIONEM CUM APOSTOLICA SEDE HABENTES, DE SANCTO EPHREM SYRO MONACO EDESSENO DOCTORE "
      + "ECCLESIAE RENUNTIANDO. / BENEDICTUS PP. XV / … / Principi Apostolorum Petro illud est a divino Ecclesiae Conditore attributum'; "
      + "dated at p. 471 'Datum Romae apud Sanctum Petrum die v mensis Octobris anno MDCGCCXX, Pontificatus Nostri septimo' (the OCR's "
      + "`MDCGCCXX`) -- 5 October 1920 (ACTA_INDEX_CORRECTIONS `1920:457`; the index prints the month only). The index OCR reads the "
      + "incipit as `Apostolomtm`, which the body does not print, so the recovery found nothing. The shelf record is "
      + '`mag:benedictus-xv/principi-apostolorum-petro-1920`.',
  },
  '1920|1920-12|LITTERAE ENCYCLICAE|Annus iam plenus|Ad Patriarchas, Primates, Archiepiscopos, Episcopos aliosque': {
    page: 553,
    indexLine: 'Dec. Annus iam plenus. - Ad Patriarchas, Primates, Archie­ / piscopos, Episcopos aliosque locorum Ordinarios, / '
      + 'pacem et communionem cum Apostolica Sede ha­ / bentes: de pueris ex bello egentioribus iterum / . adiuvandis .',
    evidence: "AAS 12 (1920) p. 553 (PDF page 553 of AAS-12-1920-ocr.pdf, read 2026-09-21), the first page of the fascicle of 1 "
      + "December 1920, prints 'ACTA BENEDICTI PP. XV / EPISTOLA ENCYCLICA / AD PATRIARCHAS, PRIMATES, ARCHIEPISCOPOS, EPISCOPOS ALIOSQUE "
      + "LOCORUM ORDINARIOS, PACEM ET COMMUNIONEM CUM APOSTOLICA SEDE HABENTES I DE PUERIS EX BELLO EGENTIORIBUS ITERUM ADIUVANDIS. / "
      + "BENEDICTUS PP. XV / … / Annus iam plenus est, cum, recenti adhuc bello'; dated at p. 556 'Datum Romae apud Sanctum Petrum die i "
      + "mensis Decembris anno MDCCCCXX, Pontificatus Nostri septimo' -- 1 December 1920 (ACTA_INDEX_CORRECTIONS `1920:553`; the index "
      + "prints the month only). The recovery found the incipit at p. 553 and refused it because the OCR of the running header reads "
      + "'Annus XII • Vol. XII 1 Decembris 1920 Nun. 13'. The shelf record is `mag:benedictus-xv/annus-iam-plenus-1920`.",
  },
  '1921|1918-08-02|CONSTITUTIONES APOSTOLICAE||Creantur novae dioeceses Nazarensis et Garanhunensis in Bras': {
    page: 463,
    indexLine: 'Aug. 2 Archidioecesis Olindensis-Recifensis. - Creantur novae / dioeceses Nazarensis et Garanhunensis in Brasilia, / '
      + 'et transfertur sedes episcopalis Florestensis . . .',
    evidence: "AAS 13 (1921) p. 463 (PDF page 463 of AAS-13-1921-ocr.pdf, read 2026-09-21) prints, below the end of the constitution "
      + "before it, 'III / OLINDENSIS-RECIFENSIS / CREANTUR NOVAE DIOECESES NAZARENSIS ET GARANHUNENSIS IN BRASILIA, ET TRANSFERTUR SEDES "
      + "EPISCOPALIS FLORESTENSIS. / BENEDICTUS EPISCOPUS / SERVUS SERVORUM DEI / AD PERPETUAM REI MEMORIAM / Archidioecesis "
      + "Olindensis-Recifensis, quae olim civilem Statum de Pernambuco ex integro complectebatur'; dated at p. 466 'Datum Romae apud "
      + "Sanctum Petrum, anno Domini millesimo nongentesimo decimo octavo, die secunda mensis augusti, Pontificatus Nostri anno quarto' "
      + "-- 2 August 1918, as the index prints (a constitution of 1918 the volume of 1921 prints late, with the two of 1917 and 1918 at "
      + "pp. 457 and 461). The parser reads the index's `Archidioecesis Olindensis-Recifensis` as a toponym and gives the entry no "
      + 'incipit, so the recovery had nothing to search for; the act opens with those words. No shelf record carries the act.',
  },
  '1921|1921-02-16|CONSTITUTIONES APOSTOLICAE|Praedecessorum nostrorum|Erectionis novae provinciae ecclesiasticae S. Iosephi Costar': {
    page: 252,
    indexLine: '» 16 Praedecessorum nostrorum. - Erectionis novae pro­ / vinciae ecclesiasticae S. Iosephi Costaricensis, novae / '
      + 'dioecesis Alajuelensis, novique vicariatus aposto­ / lici Limonensis',
    evidence: "AAS 13 (1921) p. 252 (PDF page 252 of AAS-13-1921-ocr.pdf, read 2026-09-21) prints 'II / SANCTI IOSEPHI COSTARICENSIS / "
      + "ERECTIONIS NOVAE PROVINCIAE ECCLESIASTICAE EIUSDEM NOMINIS, NOVAE DIOECESIS ALAJUELENSIS, NOVIQUE VICARIATUS APOSTOLICI "
      + "LIMONENSIS. / BENEDICTUS EPISCOPUS / SERVUS SERVORUM DEI / AD PERPETUAM REI MEMORIAM / Praedecessorum Nostrorum vestigiis "
      + "inhaerentes'; dated at p. 255 'Datum Romae apud sanctum Petrum, anno Domini millesimo nongentesimo vigesimo primo, die decima "
      + "sexta mensis februarii, Pontificatus Nostri anno septimo' -- 16 February 1921, as the index prints. The recovery found the "
      + "incipit at p. 252 and refused it because the OCR of the running header reads '25Î- Acta Apostolicae Sedis - Commentarium "
      + "Officiale'. No shelf record carries the act.",
  },
  '1921|1921-05-06|CONSTITUTIONES APOSTOLICAE|Eximia Benedictini Ordinis|Dismembrationis et erectionis in abbatiam nullius S. Petri d': {
    page: 290,
    indexLine: 'Maii 6 Eximia Benedictini Ordinis. - Dismembrationis et ere­ / ctionis in abbatiam nullius S. Petri de Muenster.',
    evidence: "AAS 13 (1921) p. 290 (PDF page 290 of AAS-13-1921-ocr.pdf, read 2026-09-21) prints 'CONSTITUTIO APOSTOLICA / SANCTI "
      + "PETRI APUD MUENSTER / DISMEMBRATIONIS ET ERECTIONIS IN ABBATIAM NULLIUS / BENEDICTUS EPISCOPUS / SERVUS SERVORUM DEI / AD "
      + "PERPETUAM REI MEMORIAM / Eximia Benedictini Ordinis tum in Ecclesiam tum in civilem societatem gesta nemo est qui ignoret'; "
      + "dated at p. 293 'Datum Romae apud Sanctum Petrum, anno Domini millesimo nongentesimo vigesimo primo, die sexta mensis maii, "
      + "Pontificatus Nostri anno septimo' -- 6 May 1921, as the index prints. The recovery found the incipit at p. 290 only, outside "
      + "the constitutions' run of the Index generalis (the running header of p. 290 prints no page number). No shelf record carries "
      + 'the act.',
  },
  '1923|1923-08-20|MOTU PROPRIO|i apr|20 Post datam. - De Ordinariorum facultatibus quinquennalibu': {
    page: 193,
    indexLine: '1923 i apr. 20 Post datam. - De Ordinariorum facultatibus quinquen­ / nalibus',
    evidence: "AAS 15 (1923) p. 193 (PDF page 193 of AAS-15-1923-ocr.pdf, read 2026-09-21), the first page of the fascicle of 5 May "
      + "1923, prints 'ACTA PII PP. XI / MOTU PROPRIO / DE ORDINARIORUM FACULTATIBUS QUINQUENNALIBUS / PIUS PP. XI / Post datam "
      + "instructionem et statutam normam pro facultatum quinquennalium concessione'; dated at p. 194 'Datum Romae apud Sanctum Petrum, "
      + "die xx mensis aprilis anno MCMXXIII, Pontificatus Nostri secundo' -- 20 April 1923 (ACTA_INDEX_CORRECTIONS `1923:193`). The "
      + "index OCR sets the month column as `i apr.` and the parser reads it as the incipit, dating the entry 1923-08-20 and searching "
      + "the body for `i apr`; the incipit is *Post datam*. The shelf record is `mag:pius-xi/post-datam-1923` (motu_proprio, 1923-04-20).",
  },
  '1923|1923-07-16|CONSTITUTIONES APOSTOLICAE|Apostolica Sedes|Aversana. Do erectione in Collegiatam ad honorem ecclesiae p': {
    page: 141,
    indexLine: '16 Apostolica Sedes. - Aversana. Do erectione in Collegia­ / tam ad honorem ecclesiae paroecialis Beatae Mariae / '
      + 'Virginis Immaculatae in civitate « Erattamaggiore »',
    evidence: "AAS 15 (1923) p. 141 (PDF page 141 of AAS-15-1923-ocr.pdf, read 2026-09-21) prints 'II / AVERSANA / DE ERECTIONE IN "
      + "COLLEGIATAM AD HONOREM ECCLESIAE PAROECIALIS BEATAE MARIAE VIRGINIS IMMACULATAE IN CIVITATE « FRATTAMAGGIORE ». / PIUS EPISCOPUS "
      + "/ SERVUS SERVORUM DEI / AD PERPETUAM REI MEMORIAM / Apostolica Sedes, quoties eidem se praebuit occasio'; dated at p. 143 "
      + "'Datum Romae apud Sanctum Petrum, anno Domini millesimo nongentesimo vigesimo secundo, die decima sexta mensis iulii, "
      + "Pontificatus Nostri anno primo' -- 16 July 1922, the first year of a pontificate begun 6 February 1922, printed in the fascicle "
      + "of 5 April 1923 under a ditto of the index's `1923` (ACTA_INDEX_CORRECTIONS `1923:141`; the constitution before it, *Romani "
      + "Pontifices* for the same town at p. 137, is dated 15 July 1922 the same way, `1923:137`). The recovery found the incipit at pp. "
      + "141 and 258 both and read no formula to settle them. No shelf record carries the act.",
  },
  '1923|1923-02-18|CONSTITUTIONES APOSTOLICAE|Apostolica Sedes|Clavarensis. Erectionis collegiatae ad honorem': {
    page: 258,
    indexLine: '» 18 Apostolica Sedes. - Clavarensis. Erectionis collegiatae / ad honorem',
    evidence: "AAS 15 (1923) p. 258 (PDF page 258 of AAS-15-1923-ocr.pdf, read 2026-09-21) prints 'CONSTITUTIONES APOSTOLICAE / I / "
      + "CLAVARENSIS / ERECTIONIS COLLEGIATAE AD HONOREM / PIUS EPISCOPUS / SERVUS SERVORUM DEI / AD PERPETUAM REI MEMORIAM / Apostolica "
      + "Sedes, de Ecclesiarum omnium decore sollicita'; dated at p. 260 'Datum Romae apud Sanctum Petrum, anno Domini millesimo "
      + "nongentesimo vigesimo tertio, die decima octava mensis februarii, Pontificatus Nostri anno secundo' (the OCR's `Eomae`) -- 18 "
      + "February 1923, as the index prints. The recovery found the incipit at pp. 141 and 258 both and read no formula to settle them. "
      + 'No shelf record carries the act.',
  },
  '1924|1924-07-25|CONSTITUTIO APOSTOLICA|Ad munus pastorale|Dismembrationis et erectionis Praelaturae Nullius Sancti Ios': {
    page: 424,
    indexLine: '25 Ad munus pastorale. - Dismembrationis et erectionis / Praelaturae Nullius Sancti Iosephi de « Alto To- / cantins »',
    evidence: "AAS 16 (1924) p. 424 (PDF page 424 of AAS-16-1924-ocr.pdf, read 2026-09-21) prints 'II / GOYASENSIS / DISMEMBRATIONIS "
      + "ET ERECTIONIS PRAELATURAE « NULLIUS » SANCTI IOSEPHI DE « ALTO TOCANTINS ». / PIUS EPISCOPUS / SERVUS SERVORUM DEI / AD PERPETUAM "
      + "REI MEMORIAM / Ad muniis pastorale Nobis commissum ab aeterno Pastorum Principe' (the OCR's `muniis`, which is why the recovery "
      + "found no hit); dated at p. 426 'Datum Romae apud Sanctum Petrum, anno Domini millesimo nongentesimo vigesimo quarto, die "
      + "vigesima quinta mensis iulii, Pontificatus Nostri anno tertio' -- 25 July 1924, as the index prints. No shelf record carries "
      + 'the act.',
  },
  '1924|1924-10-20|MOTU PROPRIO|Latinarum litterarum|De peculiari litterarum latinarum schola in Athenaeo Gregori': {
    page: 417,
    indexLine: 'oct. 20 Latinarum litterarum. - De peculiari litterarum lati­ / narum schola in Athenaeo Gregoriano constituenda.',
    evidence: "AAS 16 (1924) p. 417 (PDF page 417 of AAS-16-1924-ocr.pdf, read 2026-09-21), the first page of the fascicle of 5 "
      + "November 1924, prints 'ACTA PII PP. XI / MOTU PROPRIO / DE PECULIARI LITTERARUM LATINARUM SCHOLA IN ATHENAEO GREGORIANO "
      + "CONSTITUENDA. / PIUS PP. XI / Latinarum litterarum quae quantaque sit dignitas ac praestantia' (the OCR's `MOTU PBOPBIO`); "
      + "dated at p. 420 'Datum Romae apud Sanctum Petrum, die xx mensis octobris anno MDCCCCXXIV, Pontificatus Nostri tertio' -- 20 "
      + "October 1924, as the index prints. The recovery found the incipit at p. 417 and refused it because the OCR of the running "
      + "header reads 'Anijius XVI - Vol. XVI 5 Novembris 192á Num. U'. The index heads it `IV.?- MOTU PROPRIO` (the OCR's `?`), a "
      + "heading the parser now reads (index.ts); the shelf record is `mag:pius-xi/latinarum-litterarum-1924` (motu_proprio).",
  },
  '1925|1925-01-06|CONSTITUTIONES APOSTOLICAE|Inter praecipuas|~ Erectionis provinciae ecclesiasticae Sancti Christophori d': {
    page: 289,
    indexLine: '1925 ian. 6 Inter praecipuas. ~ Erectionis provinciae ecclesiasticae / Sancti Christophori de Habana',
    evidence: "AAS 17 (1925) p. 289 (PDF page 289 of AAS-17-1925-ocr.pdf, read 2026-09-21), the first page of the fascicle of 1 July "
      + "1925, prints 'ACTA PII PP. XI / CONSTITUTIO APOSTOLICA / SANCTI CHRISTOPHORI DE HABANA / ERECTIONIS PROVINCIAE ECCLESIASTICAE "
      + "SANCTI CHRISTOPHORI DE HABANA / PIUS EPISCOPUS / SERVUS SERVORUM DEI / AD PERPETUAM REI MEMORIAM / Inter praecipuas Apostolicae "
      + "Sedis curas haec quoque constans fuit' (the OCR's `CHEISTOPHOEI` in the first heading line); dated at p. 290 'Datum Romae apud "
      + "Sanctum Petrum, anno Domini millesimo nongentesimo vigesimo quinto, die sexta mensis ianuarii, Pontificatus Nostri anno "
      + "tertio' -- 6 January 1925, as the index prints. The recovery found the incipit at p. 289 and refused it because the OCR of the "
      + "running header reads 'Annus XVII-Toi. XVII 1 Iulii 1925 Num, 9'. No shelf record carries the act (`inter-praecipuas-1923` is "
      + "the constitution of 11 June 1923 for Caracas). The index's OCR sets this entry's `289` on the line of the entry after it, "
      + "*Ex Apostolico officio* (27 March 1925, the diocese of Valença), which opens at p. 516 ('II / VALENTINA IN BRASILIA / ERECTIONIS "
      + "DIOECESIS / … / Ex Apostolico officio Nobis commisso', dated at p. 519 'die vigesima septima mensis martii'); the two entries "
      + 'cite one page and invariant 25 holds both until a page correction can be curated, as *Casti connubii* (1930) is held.',
  },
  '1925|1925-06-10|CONSTITUTIONES APOSTOLICAE|Vertit in animarum|Dismembrationis et unionis partis territorii dioecesium Medi': {
    page: 569,
    indexLine: '1925 iunii 10 Vertit in animarum. - Dismembrationis et unionis partis / territorii dioecesium Mediolanensis et Papiensis',
    evidence: "AAS 17 (1925) p. 569 (PDF page 569 of AAS-17-1925-ocr.pdf, read 2026-09-21) prints, below the end of the constitution "
      + "before it, 'IV / MEDIOLANEN, ET PAPIEN. / DISMEMBRATIONIS ET UNIONIS / PIUS EPISCOPUS / SERVUS SERVORUM DEI / AD PERPETUAM REI "
      + "MEMORIAM / Vertit in animarum bonum ut paroeciae, quae ab habituali sui Ordinarii residentia distant'; dated at p. 570 'Datum "
      + "Romae apud Sanctum Petrum, anno Domini millesimo nongentesimo vigesimo quinto, die decima mensis iunii, Pontificatus Nostri "
      + "anno quarto' (the OCR's `Eomae`) -- 10 June 1925, as the index prints. The recovery found the incipit at p. 569 only, outside "
      + "the constitutions' run of the Index generalis. No shelf record carries the act.",
  },
};

export interface CuratedReference {
  acta: { series: 'AAS'; volume: number; year: number; part?: 'I' | 'II'; page: number };
  /**
   * The reference key (`AAS:{volume}:{page}`, overrideKey) of the matched entry this
   * reference displaces -- allowed only with evidence in the row that the displaced entry
   * is not the act's citation of record (controller ruling 15). The match moves to
   * `superseded` (join.ts); a key that names no match of the document is a stale row.
   */
  supersedes?: string;
  /** Where the page was read and what it prints, and the act's own dating formula. */
  evidence: string;
}

/**
 * References the **chronological index of the popes' acts** cannot give, in two cases.
 *
 * *No entry exists.* The constitution that promulgates a Code opens the Code's own volume,
 * which has no chronological index (AAS 9-II, 1917; AAS 75-II, 1983); and the Latin printing
 * of an encyclical whose index line lost its date columns opens no entry at all, while the
 * vernacular printing's entry matched the shelf record (AAS 14 (1922) 673, *Ubi arcano Dei
 * consilio*).
 *
 * *The entry stands in a part the parser does not read.* The AAS enters the sixteen documents
 * of the Second Vatican Council in `ACTA SS. OECUMENICI CONCILII VATICANI II` (`ACTA PATRUM S.
 * CONCILII OECUMENICI VATICANI II` in AAS 54), which index.ts reads as a part and then skips as
 * it skips the dicasteries'. That part was refused a reader of its own on its measured reach
 * (acta volumes spec §12.1, §12.2, phase 2d): **four such parts across every non-ASS source and
 * 107 distinct skipped part headings in all**, holding 18 entries of which 16 are the
 * registry's, filed by title and never by incipit, one of them undated and one pair fused onto
 * a single OCR line. A rule for eighteen entries that cannot grow, the council having closed in
 * 1965, is the trade this project has twice refused on measurement; the accounting a reader
 * would have bought is taken instead by the phase's report generator, which reads the part's
 * lines (tools/src/acta/conciliar.ts).
 *
 * Applied after the join (applyActa); a document the join has also matched is an error unless
 * the row names that match in `supersedes`.
 */
export const ACTA_CURATED_REFERENCES: Readonly<Record<string, CuratedReference>> = {
  'mag:benedictus-xv/providentissima-mater-1917': {
    acta: { series: 'AAS', volume: 9, year: 1917, part: 'II', page: 5 },
    evidence: "AAS 9 (1917) part II (AAS-09-II-1917-ocr.pdf, 594 pages, PDF page 5 read with pypdf on 2026-09-21) opens at p. 5 with "
      + "'VENERABILIBVS FRATRIBVS ET DILECTIS FILIIS PATRIARCHIS, PRIMATIBVS, ARCHIEPISCOPIS, EPISCOPIS ALIISQVE ORDINARIIS AC PRAETEREA "
      + "CATHOLICARVM STUDIORVM VNIVERSITATVM AC SEMINARIORVM DOCTORIBVS ATQVE AVDITORIBVS. / BENEDICTVS EPISCOPVS / SERVVS SERVORVM DEI / "
      + "AD PERPETVAM REI MEMORIAM. / Providentissima Mater Ecclesia, ita a Conditore Christo constituta' (the drop capital P is not in "
      + "the text layer; the running header of p. 7 reads 'Constitutio Apostolica 7', that of p. 6 'Codex Iuris Canonici'), dated at "
      + "p. 8 'Datum Romae apud S. Petrum die festo Pentecostes anno millesimo nongentesimo decimo septimo, Pontificatus Nostri tertio' "
      + "-- Pentecost, 27 May 1917: the promulgation of the Codex Iuris Canonici that fills the rest of the part, which has no "
      + "chronological index (tools/fixtures/acta/README.md). *Sacrae disciplinae leges* (25 January 1983) opens AAS 75 (1983) part II "
      + "at pp. VII-XIV, Roman-numbered (README.md, the 1979-2014 report), which `acta.page` cannot carry: no reference, recorded here.",
  },
  // Controller ruling 15 (phase 2b-iii-b, Task 9 fix round 1): the 1922 index's line for the
  // Latin prints no date and opens no entry (index.ts: a line outside any entry), so no
  // reading or correction can name it, and the 1923 index's entry for the Italian printing
  // matched the shelf record by date and class. The Latin is the citation of record.
  'mag:pius-xi/ubi-arcano-dei-consilio-1922': {
    acta: { series: 'AAS', volume: 14, year: 1922, page: 673 },
    supersedes: 'AAS:15:5',
    evidence: "AAS 14 (1922) p. 673 (PDF page 673 of AAS-14-1922-ocr.pdf, read 2026-09-21), the first page of the fascicle of 27 "
      + "December 1922, prints 'ACTA PII PP. XI / LITTERAE ENCYCLICAE / AD VENERABILES FRATRES PATRIARCHAS, PRIMATES, ARCHIEPISCOPOS, "
      + "EPISCOPOS, ALIOSQUE LOCORUM ORDINARIOS PACEM ET COMMUNIONEM CUM APOSTOLICA SEDE HABENTES: DE PACE CHRISTI IN REGNO CHRISTI "
      + "QUAERENDA. / PIUS PP. XI / … / Ubi arcano Dei consilio ac nutu Nos, qui nullis sane meritis commendaremur'; dated at p. 700 "
      + "'Datum Romae apud Sanctum Petrum, die xxiii Decembris MDCCCCXXII, Pontificatus Nostri anno primo' -- 23 December 1922, the "
      + "shelf record's date (`mag:pius-xi/ubi-arcano-dei-consilio-1922`, encyclicals). The 1922 index enters it under `I. - LITTERAE "
      + "ENCYCLICAE` with no year, month or day on its line (`Ubi arcano Dei consilio. - Ad venerabiles fratres Pa­ / triarchas, "
      + "Primates, Archiepiscopos, Episcopos / aliisque locorum Ordinarios pacem et communio­ / nem cum Apostolica Sede habentes : de "
      + "pace Chri­ / sti in regno Christi quaerenda`, fixture aas-14-1922.txt lines 123-127), and the parser opens no entry for it. "
      + "The displaced match, AAS 15 (1923) p. 5 (PDF page 5 of AAS-15-1923-ocr.pdf, read 2026-09-21), the first page of the fascicle "
      + "of 15 January 1923, prints the Italian text: 'LETTERA-ENCICLICA / AI VENERABILI FRATELLI, PATRIARCHI, PRIMATI, ARCIVESCOVI, "
      + "VESCOVI ED ALTRI ORDINARI AVENTI PACE E COMUNIONE CON LA SEDE APOSTOLICA: SU LA RESTAURAZIONE DEL REGNO DI CRISTO PER LA "
      + "PACIFICAZIONE IN CRISTO. / PIO PP. XI / … / Fin dal primo momento in cui, per gli imperscrutabili disegni di Dio', which the "
      + "1923 index enters as `1922 dec. 23 Fin dal primo momento. - Ai venerabili fratelli Patriar­ / chi, Primati, Arcivescovi, "
      + "Vescovi ed altri Ordinari / aventi pace e comunione con la Sede Apostolica: / su la restaurazione del regno di Cristo per la "
      + "pacifi­ / cazione in Cristo .` -- one act, two printings: the Latin page is the citation, as for the vernaculars of 1929, "
      + "1933 and 1937 (ACTA_HOLDS).",
  },
  // Phase 2d (acta volumes spec §12): the sixteen documents of the Second Vatican Council. The
  // AAS enters each in `ACTA SS. OECUMENICI CONCILII VATICANI II`, a part index.ts reads as a
  // part (PART_HEADING_RE matches any heading opening `ACTA`) and then skips, POPE_PART_RE
  // failing on `SS.`; its heading is in the parse result's `skippedParts`. A reader for that part
  // was refused on its measured reach -- four such parts across every source, 18 entries, filed
  // by title and not by incipit (spec §12.1, §12.2) -- so the references are curated, on the
  // owner's ruling that a conciliar act printed under the pope who promulgated it is the same
  // document (ass volumes spec §5, the ruling that cites Vatican I's two).
  // Every one of the sixteen is subscribed `Romae, apud S. Petrum, die ... anno ...` by the pope
  // as `Ego PAULUS Catholicae Ecclesiae Episcopus` and then by the Council Fathers -- the
  // conciliar formula, which carries no `Datum` -- and every subscription's date is its record's.
  // Each quotation is the page as the OCR prints it; fixture line numbers are lines of the file
  // as `sed -n Np` counts them (a form feed does not open a line).
  'mag:vatican-ii/sacrosanctum-concilium-1963': {
    acta: { series: 'AAS', volume: 56, year: 1964, page: 97 },
    evidence: "AAS 56 (1964) p. 97 (PDF page 97 of AAS-56-1964-ocr.pdf, read 2026-09-27), the first page of the fascicle of 15 "
      + "February 1964 ('An. et vol. LVI 15 Februarii 1964 (Ser. HI, v. VI) - N. 2'), prints 'SACROSANCTUM / CONCILIUM "
      + "OECUMENICUM VATICANUM II / CONSTITUTIO DE SACRA LITURGIA / PAULUS EPISCOPUS / SERVUS SERVORUM DEI / UNA CUM "
      + "SACROSANCTI CONCILII PATRIBUS / AD PERPETUAM REI MEMORIAM / 1. SACROSANCTUM CONCILIUM, cum sibi proponat vitam "
      + "christianam inter fideles in dies augere'; subscribed at p. 134 'Romae, apud S. Petrum, die iv Decembris anno "
      + "MCMLXIII. / Ego PAULUS Catholicae Ecclesiae Episcopus' and by the Council Fathers -- 4 December 1963, the "
      + "record's date. The index enters it in the council's part, `aas-56-1964.txt` l. 820, '1963 Dec. 4 Constitutio de "
      + "Sacra Liturgia 97', which the parser skips with the part (spec §12.1).",
  },
  'mag:vatican-ii/inter-mirifica-1963': {
    acta: { series: 'AAS', volume: 56, year: 1964, page: 145 },
    evidence: "AAS 56 (1964) p. 145 (PDF page 145 of AAS-56-1964-ocr.pdf, read 2026-09-27), the first page of the fascicle of "
      + "21 March 1964 ('An. et vol. LVI 21 Martii 1964 (Ser. HI, v. VI) - N. 3'), prints 'SACROSANCTUM / CONCILIUM "
      + "OECUMENICUM VATICANUM II / DECRETUM / De instrumentis communicationis socialis / PAULUS EPISCOPUS / SERVUS "
      + "SERVORUM DEI / UNA CUM SACROSANCTI CONCILII PATRIBUS / AD PERPETUAM REI MEMORIAM / 1. INTER MIRIFICA technicae "
      + "artis inventa'; subscribed at p. 153 'Romae, apud S. Petrum, die iv Decembris anno MCMLXIII. / Ego PAULUS "
      + "Catholicae Ecclesiae Episcopus' and by the Council Fathers -- 4 December 1963, the record's date. The index "
      + "enters it in the council's part, `aas-56-1964.txt` l. 821, '» » » Decretum de instrumentis communicationis "
      + "socialis 145', which the parser skips with the part (spec §12.1).",
  },
  'mag:vatican-ii/lumen-gentium-1964': {
    acta: { series: 'AAS', volume: 57, year: 1965, page: 5 },
    evidence: "AAS 57 (1965) p. 5 (PDF page 5 of AAS-57-1965-ocr.pdf, read 2026-09-27), the first page of the fascicle of 30 "
      + "January 1965 (the OCR's 'An. et VQL LVII 30 Ianuarii 1965 N.l'), prints 'SACROSANCTUM / CONCILIUM OECUMENICUM "
      + "VATICANUM II / CONSTITUTIO DOGMATICA DE ECCLESIA / PAULUS EPISCOPUS / SERVUS SERVORUM DEI / UNA CUM SACROSANCTI "
      + "CONCILII PATRIBUS / AD PERPETUAM REI MEMORIAM / CAPUT I / De Ecclesiae mysterio'; subscribed at p. 67 'Romae, "
      + "apud S. Petrum, die xxi mensis Novembris anno MCMLXIV. / Ego PAULUS Catholicae Ecclesiae Episcopus' and by the "
      + "Council Fathers -- 21 November 1964, the record's date. The index enters it in the council's part, "
      + "`aas-57-1965.txt` l. 867, '1964 Nov. 21 Constitutio Dogmatica de Ecclesia . 5', which the parser skips with the "
      + "part (spec §12.1).",
  },
  'mag:vatican-ii/orientalium-ecclesiarum-1964': {
    acta: { series: 'AAS', volume: 57, year: 1965, page: 76 },
    evidence: "AAS 57 (1965) p. 76 (PDF page 76 of AAS-57-1965-ocr.pdf, read 2026-09-27), under the running header '76 Acta "
      + "Apostolicae Sedis - Commentarium Officiale', prints 'DECRETUM / DE ECCLESIIS ORIENTALIBUS CATHOLICIS / PAULUS "
      + "EPISCOPUS / SERVUS SERVORUM DEI / UNA CUM SACROSANCTI CONCILII PATRIBUS / AD PERPETUAM REI MEMORIAM / PROOEMIUM "
      + "/ 1. ORIENTALIUM ECCLESIARUM instituta, ritus liturgicos, traditiones ecclesiasticas atque vitae christianae "
      + "disciplinam Ecclesia catholica magni facit'; subscribed at p. 85 'Romae, apud S. Petrum, die xxi mensis "
      + "Novembris anno MCMLXIV. / Ego PAULUS Catholicae Ecclesiae Episcopus' and by the Council Fathers -- 21 November "
      + "1964, the record's date. The index enters it in the council's part, `aas-57-1965.txt` l. 868, '» » » Decretum de "
      + "Ecclesiis Orientalibus Catholicis 76', which the parser skips with the part (spec §12.1).",
  },
  'mag:vatican-ii/unitatis-redintegratio-1964': {
    acta: { series: 'AAS', volume: 57, year: 1965, page: 90 },
    evidence: "AAS 57 (1965) p. 90 (PDF page 90 of AAS-57-1965-ocr.pdf, read 2026-09-27), under the running header '90 Acta "
      + "Apostolicae Sedis - Commentarium Officiale', prints 'DECRETUM DE OECUMENISMO / PAULUS EPISCOPUS / SERVUS "
      + "SERVORUM DEI / UNA CUM SACROSANCTI CONCILII PATRIBUS / AD PERPETUAM REI MEMORIAM / PROOEMIUM / 1. UNITATIS "
      + "REDINTEGRATIO inter universos Christianos promovenda unum est ex praecipuis Sacrae Oecumenicae Synodi Vaticanae "
      + "Secundae propositis'; subscribed at p. 107 'Romae, apud S. Petrum, die xxi mensis Novembris anno MCMLXIV. / Ego "
      + "PAULUS Catholicae Ecclesiae Episcopus' and by the Council Fathers -- 21 November 1964, the record's date. The "
      + "index enters it in the council's part, `aas-57-1965.txt` l. 869, '» » » Decretum de Oecumenismo 90', which the "
      + "parser skips with the part (spec §12.1).",
  },
  'mag:vatican-ii/christus-dominus-1965': {
    acta: { series: 'AAS', volume: 58, year: 1966, page: 673 },
    evidence: "AAS 58 (1966) p. 673 (PDF page 673 of AAS-58-1966-ocr.pdf, read 2026-09-27), the first page of the fascicle of 8 "
      + "October 1966 ('An. et vol. LVÎII 8 Octobris 1966 N. 10'), prints 'SACROSANCTUM / CONCILIUM OECUMENICUM VATICANUM "
      + "II / DECRETUM / DE PASTORALI EPISCOPORUM / MUNERE IN ECCLESIA / PAULUS EPISCOPUS / SERVUS SERVORUM DEI'; "
      + "subscribed at p. 696 'Romae, apud S. Petrum, die xxvin mensis octobris anno MCMLXV. / Ego PAULUS Catholicae "
      + "Ecclesiae Episcopus' and by the Council Fathers -- 28 October 1965, the record's date. The index enters it in "
      + "the council's part, `aas-58-1966.txt` l. 790, '1965 Oct. 28 Decretum de pastorali Episcoporum munere in Ecclesia "
      + ".... 673', which the parser skips with the part (spec §12.1). The subscription is quoted as the page prints it, "
      + "the OCR's 'xxvin' for xxviii.",
  },
  'mag:vatican-ii/perfectae-caritatis-1965': {
    acta: { series: 'AAS', volume: 58, year: 1966, page: 702 },
    evidence: "AAS 58 (1966) p. 702 (PDF page 702 of AAS-58-1966-ocr.pdf, read 2026-09-27), under the running header '702 Acta "
      + "Apostolicae Sedis - Commentarium Officiale', prints 'DECRETUM / DE ACCOMMODATA RENOVATIONE / VITAE RELIGIOSAE / "
      + "PAULUS EPISCOPUS / SERVUS SERVORUM DEI ; / UNA CUM SACROSANCTI CONCILII PATRIBUS / AD PERPETUAM REI MEMORIAM / "
      + "1. PERFECTAE CARITATIS per consilia evangelica prosecutionem Sacrosancta Synodus praevie ostendit'; subscribed "
      + "at p. 712 'Romae, apud S. Petrum, die xxvin mensis octobris anno MCMLXV. / Ego PAULUS Catholicae Ecclesiae "
      + "Episcopus' and by the Council Fathers -- 28 October 1965, the record's date. The index enters it in the "
      + "council's part, `aas-58-1966.txt` l. 791, '» » » Decretum de accommodata renovatione vitae religiosae .... 702', "
      + "which the parser skips with the part (spec §12.1). The subscription is quoted as the page prints it, the OCR's "
      + "'xxvin' for xxviii.",
  },
  'mag:vatican-ii/optatam-totius-1965': {
    acta: { series: 'AAS', volume: 58, year: 1966, page: 713 },
    evidence: "AAS 58 (1966) p. 713 (PDF page 713 of AAS-58-1966-ocr.pdf, read 2026-09-27), under the running header 'Concilium "
      + "Oecumenicum Vaticanum II 713', prints 'DECRETUM / DE INSTITUTIONE SACERDOTALI / PAULUS EPISCOPUS / SERVUS "
      + "SERVORUM DEI / UNA CUM SACROSANCTI CONCILII PATRIBUS / AD PERPETUAM REI MEMORIAM / PROOEMIUM / OPTATAM TOTIUS "
      + "Ecclesiae renovationem probe noscens Sancta Synodus a sacerdotum ministerio, Christi spiritu animato, magna ex "
      + "parte pendere'; subscribed at p. 727 'Eomae, apud S, Petrum, die xxvin mensis octobris anno MCMLXV. / Ego PAULUS "
      + "Catholicae Ecclesiae Episcopus' and by the Council Fathers -- 28 October 1965, the record's date. The index "
      + "enters it in the council's part, `aas-58-1966.txt` l. 792, '» » » Decretum de institutione sacerdotali 713', "
      + "which the parser skips with the part (spec §12.1). The subscription is quoted as the page prints it: 'Eomae' for "
      + "Romae, 'S,' for S., 'xxvin' for xxviii.",
  },
  'mag:vatican-ii/gravissimum-educationis-1965': {
    acta: { series: 'AAS', volume: 58, year: 1966, page: 728 },
    evidence: "AAS 58 (1966) p. 728 (PDF page 728 of AAS-58-1966-ocr.pdf, read 2026-09-27), under the running header '728 Acta "
      + "Apostolicae Sedis - Commentarium Officiale', prints 'DECLARATIO / DE EDUCATIONE CHRISTIANA / PAULUS EPISCOPUS / "
      + "SERVUS SERVORUM DEI / UNA CUM SACROSANCTI CONCILII PATRIBUS / AD PERPETUAM REI MEMORIAM / GRAVISSIMUM "
      + "EDUCATIONIS momentum in vita hominis eiusque influxum semper maiorem in socialem huius aetatis progressum Sancta "
      + "Oecumenica Synodus attente perpendit'; subscribed at p. 739 'Romae, apud S. Petrum, die xxvin mensis octobris "
      + "anno MCMLXV. / Ego PAULUS Catholicae Ecclesiae Episcopus' and by the Council Fathers -- 28 October 1965, the "
      + "record's date. The index enters it in the council's part, `aas-58-1966.txt` l. 793, '» » » Declaratio de "
      + "educatione christiana 728', which the parser skips with the part (spec §12.1). The subscription is quoted as the "
      + "page prints it, the OCR's 'xxvin' for xxviii.",
  },
  'mag:vatican-ii/nostra-aetate-1965': {
    acta: { series: 'AAS', volume: 58, year: 1966, page: 740 },
    evidence: "AAS 58 (1966) p. 740 (PDF page 740 of AAS-58-1966-ocr.pdf, read 2026-09-27), under the running header '740 Acta "
      + "Apostolicae Sedis - Commentarium Officiale', prints 'DECLARATIO / DE ECCLESIAE HABITUDINE / AD RELIGIONES "
      + "NON-CHRISTIANAS / PAULUS EPISCOPUS / SERVUS SERVORUM DEI / UNA CUM SACROSANCTI CONCILII PATRIBUS / AD PERPETUAM "
      + "REI MEMORIAM / 1. NOSTRA AETATE, in qua genus humanum in dies arctius unitur et necessitudines inter varios "
      + "populos augentur'; subscribed at p. 744 'Eomae, apud S. Petrum, die xxvin mensis octobris anno MCMLXV. / Ego "
      + "PAULUS Catholicae Ecclesiae Episcopus' and by the Council Fathers -- 28 October 1965, the record's date. The "
      + "index enters it in the council's part, `aas-58-1966.txt` l. 794, '» » » Declaratio de Ecclesiae habitudine ad "
      + "religiones non-christianas . 740', which the parser skips with the part (spec §12.1). The subscription is quoted "
      + "as the page prints it: 'Eomae' for Romae, 'xxvin' for xxviii.",
  },
  'mag:vatican-ii/dei-verbum-1965': {
    acta: { series: 'AAS', volume: 58, year: 1966, page: 817 },
    evidence: "AAS 58 (1966) p. 817 (PDF page 817 of AAS-58-1966-ocr.pdf, read 2026-09-27), the first page of the fascicle of 5 "
      + "November 1966 ('An. et vol. LVHI 5 Novembris 1966 N. 12'), prints 'SACROSANCTUM / CONCILIUM OECUMENICUM "
      + "VATICANUM II / CONSTITUTIO DOGMATICA / DE DIVINA REVELATIONE / PAULUS EPISCOPUS / SERVUS SERVORUM DEI / UNA CUM "
      + "SACROSANCTI CONCILII PATRIBUS'; subscribed at p. 830 'Romae, apud S. Petrum, die xvui mensis novembris anno "
      + "MCMLXV. / Ego PAULUS Catholicae Ecclesiae Episcopus' and by the Council Fathers -- 18 November 1965, the "
      + "record's date. The index enters it in the council's part, `aas-58-1966.txt` l. 795, '» Nov. 18 Constitutio "
      + "dogmatica de divina Revelatione 817 » » Decretum de apostolatu laicorum 837', which the parser skips with the "
      + "part (spec §12.1). That index line is fused, the OCR setting two entries on it: this act is its first half, to "
      + "817. The subscription is quoted as the page prints it, the OCR's 'xvui' for xviii.",
  },
  'mag:vatican-ii/apostolicam-actuositatem-1965': {
    acta: { series: 'AAS', volume: 58, year: 1966, page: 837 },
    evidence: "AAS 58 (1966) p. 837 (PDF page 837 of AAS-58-1966-ocr.pdf, read 2026-09-27), under the running header 'Concilium "
      + "Oecumenicum Vaticanum II 837', prints 'DECRETUM / DE APOSTOLATU LAICORUM / PAULUS EPISCOPUS / SERVUS SERVORUM "
      + "DEI / UNA CUM SACROSANCTI CONCILII PATRIBUS / AD PERPETUAM REI MEMORIAM / PROOEMIUM / 1. Apostolicam "
      + "actuositatem populi Dei impensiorem reddere volens, Sacrosancta Synodus sollicite se vertit ad christifideles "
      + "laicos'; subscribed at p. 864 'Romae, apud S. Petrum, die xvm mensis novembris anno MCMLXV. / Ego PAULUS "
      + "Catholicae Ecclesiae Episcopus' and by the Council Fathers -- 18 November 1965, the record's date. The index "
      + "enters it in the council's part, `aas-58-1966.txt` l. 795, '» Nov. 18 Constitutio dogmatica de divina "
      + "Revelatione 817 » » Decretum de apostolatu laicorum 837', which the parser skips with the part (spec §12.1). "
      + "That index line is fused, the OCR setting two entries on it: this act is its second half, to 837. The "
      + "subscription is quoted as the page prints it, the OCR's 'xvm' for xviii.",
  },
  'mag:vatican-ii/dignitatis-humanae-1965': {
    acta: { series: 'AAS', volume: 58, year: 1966, page: 929 },
    evidence: "AAS 58 (1966) p. 929 (PDF page 929 of AAS-58-1966-ocr.pdf, read 2026-09-27), the first page of the fascicle of "
      + "30 November 1966 ('An. et vol. LvUI 30 Novembris 1966 N. 14'), prints 'SACROSANCTUM / CONCILIUM OECUMENICUM "
      + "VATICANUM II / DECLARATIO / DE LIBERTATE RELIGIOSA / PAULUS EPISCOPUS / SERVUS SERVORUM DEI / UNA CUM "
      + "SACROSANCTI CONCILII PATRIBUS'; subscribed at p. 941 'Romae, apud S. Petrum, die VII mensis decembris anno "
      + "MCMLXV. / Ego PAULUS Catholicae Ecclesiae Episcopus' and by the Council Fathers -- 7 December 1965, the record's "
      + "date. The index enters it in the council's part, `aas-58-1966.txt` l. 797, '» Dec. 7 Declaratio de libertate "
      + "religiosa 929', which the parser skips with the part (spec §12.1).",
  },
  'mag:vatican-ii/ad-gentes-1965': {
    acta: { series: 'AAS', volume: 58, year: 1966, page: 947 },
    evidence: "AAS 58 (1966) p. 947 (PDF page 947 of AAS-58-1966-ocr.pdf, read 2026-09-27), under the running header 'Concilium "
      + "Oecumenicum Vaticanum II 947', prints 'DECRETUM / DE ACTIVITATE MISSIONALI ECCLESIAE / PAULUS EPISCOPUS / SERVUS "
      + "SERVORUM DEI / UNA CUM SACROSANCTI CONCILII PATRIBUS / AD PERPETUAM REI MEMORIAM / 1. AD GENTES DIVINITUS missa "
      + "ut sit «universale salutis sacramentum» Ecclesia ex intimis propriae catholicitatis exigentiis'; subscribed at "
      + "p. 990 'Romae, apud S. Petrum, die VII mensis decembris anno MCMLXV. / Ego PAULUS Catholicae Ecclesiae "
      + "Episcopus' and by the Council Fathers -- 7 December 1965, the record's date. The index enters it in the "
      + "council's part, `aas-58-1966.txt` l. 798, '» » , » Decretum de activitate missionali Ecclesiae . . . . . . . "
      + "948', which the parser skips with the part (spec §12.1). The index's page is wrong and the printing is cited: "
      + "that line enters the decree at 948, but p. 948 prints article 2 under 'CAPUT I / DE PRINCIPIIS DOCTRINALIBUS' "
      + "('2. Ecclesia peregrinans natura sua missionaria est'), and the volume's own Index analyticus at p. 1250 cites "
      + "the decree at 947 and that article at 948 -- 'Missionalis Ecclesiae activitas. Concilium Oecumenicum principia "
      + "huius activitatis delineat, 947 ss. ; Ecclesia peregrinans natura sua missionaria est, 948 ss.' "
      + "ACTA_PAGE_CORRECTIONS cannot carry the correction, keying as it does off a parsed entry, and this entry stands "
      + "in the part the parser skips.",
  },
  'mag:vatican-ii/presbyterorum-ordinis-1965': {
    acta: { series: 'AAS', volume: 58, year: 1966, page: 991 },
    evidence: "AAS 58 (1966) p. 991 (PDF page 991 of AAS-58-1966-ocr.pdf, read 2026-09-27), under the running header 'Concilium "
      + "Oecumenicum Vaticanum II 991', prints 'DECRETUM / DE PRESBYTERORUM MINISTERIO ET VITA / PAULUS EPISCOPUS / "
      + "SERVUS SERVORUM DEI / UNA CUM SACROSANCTI CONCILII PATRIBUS / AD PERPETUAM REI MEMORIAM / PROOEMIUM / 1. "
      + "PRESBYTERORUM ORDINIS in Ecclesia excellentiam iam pluries haec Sacrosancta Synodus in memoriam omnium "
      + "revocavit'; subscribed at p. 1024 'Eomae, apud S. Petrum, die VII mensis decembris anno MCMLXV. / Ego PAULUS "
      + "Catholicae Ecclesiae Episcopus' and by the Council Fathers -- 7 December 1965, the record's date. The index "
      + "enters it in the council's part, `aas-58-1966.txt` l. 799, '» » » Decretum de presbyterorum ministerio et vita , "
      + "991', which the parser skips with the part (spec §12.1). The subscription is quoted as the page prints it, the "
      + "OCR's 'Eomae' for Romae.",
  },
  'mag:vatican-ii/gaudium-et-spes-1965': {
    acta: { series: 'AAS', volume: 58, year: 1966, page: 1025 },
    evidence: "AAS 58 (1966) p. 1025 (PDF page 1025 of AAS-58-1966-ocr.pdf, read 2026-09-27), the first page of the fascicle of "
      + "7 December 1966 ('An. et vol. L vHI 7 Decembris 1966 N. 15'), prints 'SACROSANCTUM / CONCILIUM OECUMENICUM "
      + "VATICANUM II / CONSTITUTIO PASTORALIS DE ECCLESIA / IN MUNDO HUIUS TEMPORIS* / PAULUS EPISCOPUS / SERVUS "
      + "SERVORUM DEI / UNA CUM SACROSANCTI CONCILII PATRIBUS'; subscribed at p. 1115 'Romae, apud S. Petrum, die VII "
      + "mensis decembris^anno MCMLXV. / Ego PAULUS Catholicae Ecclesiae Episcopus' and by the Council Fathers -- 7 "
      + "December 1965, the record's date. The index enters it in the council's part, `aas-58-1966.txt` l. 800, '-» » » "
      + "Constitutio pastoralis de Ecclesia in mundo huius temporis . . 1025', which the parser skips with the part (spec "
      + "§12.1). The title carries the asterisk of the volume's own footnote. The subscription is quoted as the page "
      + "prints it, the OCR's 'decembris^anno' for decembris anno.",
  },
};

export interface AssReading {
  /** The pope as popes.ts labels him ('Leo XIII'). */
  pope: string;
  /** The class heading as the volume prints it, normalised ('EPISTOLA ENCYCLICA'). */
  category: string;
  /** ISO date from the act's own dating formula, or `????-??-??` when the act prints none. */
  date: string;
  /** The first eight words after the salutation, as printed. */
  opening: string;
  description: string;
  /** The heading, salutation, opening and dateline as the volume prints them, and where they were read (the store text, page and lines). */
  evidence: string;
  /** The PDF page of the store text the act was read at (its `\f`-separated page, counted from 1). Equal to the key's printed page unless the scan's leaves are out of order, and then the evidence says `the act was read at PDF p. N`. Every row states it, so a divergence can never be left unsaid. */
  pdfPage: number;
  /**
   * The act's own dateline, quoted as the volume prints it with its line breaks joined (as the
   * scanner's `evidence.dateline` is), where #66's ruling 2 reads it (`sub annulo Piscatoris`,
   * ASS-born documents spec §4.4). Optional: written where a row's act is dated under the
   * ring, which the data test requires for every reading the join matches to a shelf record;
   * absent, the entry's `evidence.dateline` is null.
   */
  dateline?: string;
  /**
   * The key of the reading that replaces the scanned entry this act was merged into, when the
   * scan anchored on this act's dateline and walked back past its heading to an earlier act's
   * (ASS 20 (1887): the brief at p. 215 inside the entry at p. 209). It lets the row stand at a
   * page no finding of the scan names, and applyAssReadings checks it strictly: the named
   * reading replaces a scanned entry, that entry carries this row's `dateline`, and this page
   * lies after it and before the next anchor. Curated, one row in the 41 volumes.
   */
  withinEntry?: string;
}

/** A curated incipit for an ASS-born document. */
export interface AssIncipitRow {
  /** The incipit, as the act is cited. */
  incipit: string;
  /** The printed citation of the act by this incipit, or the owner ruling that settles the cut, quoted. */
  citation: string;
}

/**
 * Curated incipits of ASS entries (ASS-born documents spec §4.1), keyed by `overrideKey`
 * (`ASS:{volume}:{page}`). A row overrides the default cut (assIncipit: the first two words of
 * the entry's `opening`, run on past a word that cannot end a phrase) and quotes, in
 * `citation`, a printed citation of the act by incipit or the owner's ruling that settles
 * the cut: ids are permanent, so no row is written on the code's or the OCR's judgement.
 */
export const ASS_INCIPITS: Readonly<Record<string, AssIncipitRow>> = {
  // Pius X's Italian brief to the XIX Italian Catholic Congress, 1903: the default cut gives
  // *Mentre Ci*; in the AAS index 8 of the 9 vernacular incipits with a clitic pronoun in
  // second place (Ci, Nous, vous) run on to the verb (*Ci si è domandato*, *Nous vous avons*).
  'ASS:36:285': {
    incipit: 'Mentre Ci accingiamo',
    citation: 'Owner ruling 2026-12-23, following AAS vernacular precedent (8 of 9 incipits with Ci/Nous in second place run on to the verb). Opening: "Mentre Ci accingiamo a restaurare Turnan genere in"',
  },
  // Pius X to the French jurists, 15 October 1904: the default cut gives *Mi è*, a copula without its complement. The AAS
  // index runs a copula or auxiliary in second place on to its complement (*Chi è fedele*, AAS 115 (2023) 1; *Ci è
  // pervenuta*, AAS 23 (1931) 425), and no incipit ends on the adverb *ben* (*È certo ben noto*, AAS 43 (1951) 548, runs
  // on past it). The registry's *Vi è ben noto* (`mag:leo-xiii/vi-e-ben-noto-1887`) is cut the same way.
  'ASS:37:359': {
    incipit: 'Mi è ben grata',
    citation: 'Owner ruling 2026-12-27 (PR #85), following AAS precedent; vatican.va cites the act by incipit: "Mi è ben grata", 15 ottobre 1904 (hf_p-x_spe_19041015_giureconsulti-francesi.html). Opening: "Mi è ben grata la vostra presenza, o"',
  },
  // Pius X to the bishops present for the jubilee of the Immaculate Conception, 12 December 1904: the default
  // cut gives *Io avrei*, the auxiliary without its participle. In the AAS index every Italian incipit whose
  // second word is an auxiliary runs on to the participle -- *Si è annunciato* (AAS 18 (1926) 84), *Ci è
  // pervenuta* (AAS 23 (1931) 425), *Ci si è domandato* (AAS 21 (1929) 297), *Mi hai informato* (AAS 109
  // (2017) 441): 4 of 4 -- and every one opening on *Abbiamo* or *Ho* before a participle keeps it (*Abbiamo
  // ricevuto*, AAS 6 (1914) 106; *Abbiamo avuto*, AAS 49 (1957) 207 and 59 (1967) 329; *Abbiamo appreso*,
  // AAS 67 (1975) 689; *Ho appreso con gioia*, AAS 109 (2017) 1181): none ends on the auxiliary. vatican.va
  // cites the act by the same three words.
  'ASS:37:433': {
    incipit: 'Io avrei voluto',
    citation: 'vatican.va cites the act by incipit: "Io avrei voluto", 12 dicembre 1904 (https://www.vatican.va/content/pius-x/it/speeches.index.html; hf_p-x_spe_19041212_vescovi.html, read 2026-12-27); the cut follows the AAS index, where no Italian incipit ends on an auxiliary before its participle (4 of 4 with the auxiliary in second place run on, and 5 of 5 opening on it). Opening: "Io avrei voluto ricevervi ad uno ad uno,"',
  },
};

/** An ASS entry whose two-word incipit passes the sanity guard's shape but is not the text as printed. */
export interface AssIncipitHold {
  /** The entry's `opening`, quoted from the fixture as the scanner read it. */
  opening: string;
  /** What is wrong with the two words, and what a curated reading must settle. */
  reason: string;
}

/**
 * ASS entries held `incipit-suspect` by name (ASS-born documents, Task 9), keyed by
 * `overrideKey`: the sanity guard (create.ts, `assIncipitSuspect`) reads the shape of the
 * two words, and these are well-formed words the OCR or the scanner made out of something
 * else -- a misread letter, or a heading read as the opening. Ids are permanent, so they are
 * held, not minted, until a reading of the store (ASS_READINGS or ASS_INCIPITS, Task 9b)
 * settles the text. A row is removed with that reading, never kept beside it. Empty since Task 9b:
 * its two rows (ASS 2 (1867) 181, `tit` for *ut*; ASS 11 (1878) 99, the address line read as the
 * opening) were replaced by the readings `ASS:2:181` and `ASS:11:99`.
 */
export const ASS_INCIPIT_HOLDS: Readonly<Record<string, AssIncipitHold>> = {};

/** Two acts of one issuer and date, evidenced as distinct, so an ASS entry may be created beside the registered record. */
export interface AssDistinctRow {
  /** The registered records of the date the entry is not. */
  distinctFrom: readonly string[];
  /** Quoted from the store: the two acts' own openings and datelines, showing two different acts. */
  evidence: string;
}

/**
 * ASS entries created beside a same-date record of their issuer (ASS-born documents, Task 9
 * fix round 1), keyed by `overrideKey`. Without a row, a would-mint ASS entry is held
 * `possible-identity` whenever a registered record of the pope bears its date, whatever that
 * record's incipit or genre: the volumes print one act in two languages (ASS 23 (1890) 193 and
 * 206, *Dall'alto dell'Apostolico Seggio* and *Ab Apostolici Solii*), and an opening that
 * differs from the shelf's incipit is no evidence of a second act. A row is written only where
 * a reading of the store shows two acts (Task 9b: six rows; PR #83's open items: two more), and the data test holds every
 * `distinctFrom` id to a registered record of the entry's issuer and date.
 */
export const ASS_DISTINCT: Readonly<Record<string, AssDistinctRow>> = {
  // Task 9b (2026-12-23): each entry read in the store beside the same-date record(s) it was
  // held against; the two acts' own openings, addressees and subjects differ.
  'ASS:36:349': {
    distinctFrom: ['mag:pius-x/opus-a-catechismis-1903', 'mag:pius-x/quas-e-1903'],
    evidence: "ASS 36 (1903) 349-351, ass-36-1903.txt: p. 349 l. 3 'ROMANA', ll. 4-5 'ADMINISTRATIO Sixtini Sacrarii in Basilica S. Mariae Maioris de Urbe existentis / committitur Cardinali Archipresbytero et Capitulo Liberiano.', l. 7 'PIUS PP. X', l. 8 'Ad perpetuam rei memoriam', l. 10 'Pietate Nos studioque adducti, quo beatissimam Dei Ma- / trem venerari'; dated p. 351 ll. 24-25 'Datum Romae apud S. Petrum sub annulo Piscatoris die / VIII Decembris MDCCCCIII, Pontificatus Nostri anno primo.', countersigned l. 27 'A. CARD. MACCHI.'. A brief on the Sixtine chapel of St Mary Major. The two letters of 8 December 1903 are other acts, printed in ASS 38 (1905): `opus-a-catechismis-1903` at p. 378 ll. 12-21, 'EPISTOLA / Pii PP. X ad Archiepiscopum Parisiensem commendantis / \" Opus a catechismis „.', to Cardinal Richard, opening 'Opus a catechismis sollerti et actuosa egregiarum femi- / narum pietate'; and `quas-e-1903` at p. 379 ll. 21-33, 'EPISTOLA / Qua Pontifex Episcopos Austriae incitat ad obsistendum', to Cardinal Gruscha and the bishops of Austria, opening 'Quas e Vindobonensi conventu vestro litteras'.",
  },
  'ASS:36:578': {
    distinctFrom: ['mag:pius-x/arduum-sane-munus-1904'],
    evidence: "ASS 36 (1903) 578-579, ass-36-1903.txt: p. 578 l. 2 'LITTERAE APOSTOLICAE', l. 4 'Sanctissimi Pii PP. X de actione populari christiana moderanda.', l. 6 'PIUS PP. X', l. 7 'Diletto figlio.', l. 9 'Fra le tante dimostrazioni di affetto alla Nostra persona e' -- an Italian letter to the president of the Second Group of the Opera dei Congressi (l. 13 'II. Gruppo dell'Opera dei Congressi') -- dated p. 579 l. 26 'Dal Vaticano, 19 Marzo 1904.', signed l. 28 'PIUS PP. X'. `arduum-sane-munus-1904` is the motu proprio on the codification of canon law, which the same volume prints as another act at p. 549 ll. 14-17, 'MOTU PROPRIO / De Ecclesiae legibus in unum redigendis. / PIUS PP. X / Arduum sane munus universae Ecclesiae regendae'.",
  },
  'ASS:37:16': {
    distinctFrom: ['mag:pius-x/librum-1904'],
    evidence: "ASS 37 (1904) 16-17, ass-37-1904.txt: p. 16 ll. 12-13 'Conceditur indulgentia recitantibus invocationem : «Nostra / Domina a Sacro Corde, ora pro nobis ».', l. 15 'PIUS PP. X', l. 17 'AD PERPETUAM REI MEMORIAM', l. 19 'Benigne annuentes oblatis Nobis piis precibus a dilecto / filio Praeposito Generali Missionariorum Sacri Cordis'; dated p. 17 ll. 3-4 'Datum Romae apud S. Petrum sub annulo Piscatoris die / XXVIII Iunii MDCCCCIV, Pontificatus Nostri anno primo.', countersigned l. 6 'Pro Dno Card. MACCHI'. A brief of indulgence. `librum-1904` is another act, the letter to the Bishop of La Rochelle on his book against Loisy, ASS 39 (1906) 137 ll. 24-33, 'EPISTOLA / Pii PP. X commendantis volumen ab Episcopo Rupellensi / editum, in quo Loisyani errores repelluntur. ... Librum, quem Nos ipsi ut conscriberes desideravimus'.",
  },
  'ASS:39:531': {
    distinctFrom: ['mag:pius-x/gravissimo-officii-munere-1906'],
    evidence: "ASS 39 (1906) 531-532, ass-39-1906.txt: p. 531 ll. 25-26 'Associatio \"Sacerdotalis Eucharistici Foederis,, in archias- / sociationem primariam erigitur et privilegiis decoratur.', l. 28 'PIUS PP. X', l. 30 'AD PERPETUAM REI MEMORIAM', l. 32 'Romanorum Pontificum Decessorum Nostrorum vestigiis / inhaerentes pias societates'; dated p. 534 ll. 32-33 'Datum Romae apud S. Petrum, sub annulo Piscatoris / die x Augusti MCMVI, Pontificatus Nostri quarto.', countersigned l. 35 'Pro Dno Card. MACCHI' (the dateline at p. 531 ll. 15-16, of 11 July, closes the brief above it). A brief raising the Priests' Eucharistic League to an archconfraternity. `gravissimo-officii-munere-1906` is the encyclical to the bishops of France on the associations of worship, which the shelf already cites at ASS 39 (1906) 385.",
  },
  // PR #83's open items (2026-12-27): the two Pius X addresses held `possible-identity`, each read in the
  // store beside the same-date records it was held against; the addressees, languages and forms differ.
  'ASS:37:433': {
    distinctFrom: ['mag:pius-x/ad-suppetias-1904', 'mag:pius-x/descriptum-ornatumque-1904'],
    evidence: "ASS 37 (1904) 433-434, ass-37-1904.txt (form-feed pages 433-434, read 2026-12-27): p. 433 l. 4 'ALLOCUTIO', ll. 5-6 'Pii PP. X ad Episcopos solemniis quinquagenariis / Immaculatae B. M.V. Conceptionis praesentes in Urbe (i).', l. 7 'Venerabili fratelli,', l. 8 'Io avrei voluto ricevervi ad uno ad uno, in udienza par-', its note l. 26 '(i) SSmus Dominus Noster die 12 Decembris 1904, excipiens Episcopos'; an Italian address to the bishops in Rome, which vatican.va files among the speeches ('Io avrei voluto', 12 dicembre 1904, hf_p-x_spe_19041212_vescovi.html). The two letters of 12 December 1904 are other acts, in Latin, to other addressees: `ad-suppetias-1904`, printed at ASS 39 (1906) 405 ll. 16-29, 'EPISTOLA / Pii X ad Praesidem Sodalitatis Germanicae feminarum puel- / larumque sacris expeditionibus adiuvandis. ... BARONI DE HAXTHAUSEN ... FULDAM ... Ad suppetias expetitionibus sacris ferendas convertere'; and `descriptum-ornatumque-1904`, to the moderator of the Marian sodality of the English Ladies at Burghausen, opening 'Descriptum ornatumque affabre libellum excepimus' and dated 'die XII Decembris MDCCCCIV' (hf_p-x_let_19041212_descriptum-ornatumque.html, read 2026-12-27).",
  },
  'ASS:39:28': {
    distinctFrom: ['mag:pius-x/provida-sapientique-cura-1906'],
    evidence: "ASS 39 (1906) 28-29, ass-39-1906.txt (form-feed pages 28-29, read 2026-12-27): p. 28 l. 3 'ALLOCUTIO', ll. 4-5 'Pii PP. X ad Patriarcham Ciliciae Armenorum, de unione Ec- / clesiae Orientalis cum Latina pro viribus fovenda.', l. 7 'I sentimenti, che Voi, Venerabile Fratello, mi avete', its note l. 36 '(i) In Audientia diei 18 Ianuarii 1906 Summus Pontifex respondit sermoni / habito a S. E. Revma Paulo Petro XII Sabbaghian, Patriarcha Ciliciae Armeno- / rum'; an Italian address in audience to the Armenian Patriarch, which vatican.va files among the speeches ('Al Patriarca di Cilicia degli Armeni', 18 gennaio 1906, hf_p-x_spe_19060118_patriarca-armeni.html, opening 'I sentimenti, che Voi, Venerabile Fratello', read 2026-12-27). `provida-sapientique-cura-1906` is another act: the apostolic constitution extending the Tridentine law on clandestinity to all Germany, opening 'Provida sapientique cura quavis aetate Sancta Ecclesia legibus latis ea disposuit' and dated 'die XVIII Ianuarii MDCCCCVI' (hf_p-x_apc_19060118_provida-sapientique-cura.html, read 2026-12-27).",
  },
  'ASS:40:193': {
    distinctFrom: ['mag:pius-x/letter-1907-01-20'],
    evidence: "ASS 40 (1907) 193-194, ass-40-1907.txt: p. 193 ll. 3-4 'EPISTOLA / Pii PP. X ad Legatum Apostolicum Vallis Pompeianae.', ll. 6-12 'VENERABILI FRATRI / AUGUSTO ARCHIEPISCOPO TITULARI / CAESARIENSIUM PONTI / ... NOSTROQUE LEGATO / AEDI SACRAE PIISQUE POMPEIANIS / OPERIBUS REGUNDIS.', l. 17 'Ut te deligeremus, qui Nobis a largitionibus esses, tua'; dated p. 194 ll. 35-36 'Datum Romae apud S. Petrum die xx Ianuarii anno / MCMVii, Pontificatus Nostri quarto.'. `letter-1907-01-20` is the other letter of the day, 'Ai componenti la direzione provvisoria dell' Unione economico sociale per i cattolici italiani', which the volume prints at p. 130 ('EPISTOLA / Pii PP. X ad Directionem Unionis oeconomicae socialis pro / catholicis Italiae.', opening 'Diletti figli, salute e Apostolica benedizione. Per la') and ACTA_MATCH_OVERRIDES gives to `ASS:40:130`.",
  },
  'ASS:40:195': {
    distinctFrom: ['mag:pius-x/religiosorum-ordinum-1906'],
    evidence: "ASS 40 (1907) 195-203, ass-40-1907.txt (the curated reading ASS:40:195): p. 195 ll. 6-7 'Breve solemnis beatificationis Ven. Iuliae Billiart, institu- / tricis Congregationis Sororum Beatae Mariae Virginis.', l. 12 'Quod Ioannes vidit in monte Sion Virginum agmen sequi'; dated p. 203 ll. 19-20 'Datum Romae apud Sanctum Petrum sub annulo Pisca- / toris, die XIX Martii anno MCMVI, Pontificatus Nostri anno III.'. The brief of the beatification of Julie Billiart. `religiosorum-ordinum-1906` is another act of the day, the motu proprio *Religiosorum Ordinum* (…/motu_proprio/documents/hf_p-x_motu-proprio_19060319_religiosorum-ordinum.html), whose incipit and form (a motu proprio, not a brief) differ.",
  },
};

/** Two index entries of one issuer and one incipit, ruled distinct acts, so the in-run guard creates both. */
export interface ActaDistinctRow {
  /** The references (pinKey, `AAS:{volume}[-{part}]:{page}`) of the other entries or pinned records the entry is not. */
  distinctFrom: readonly string[];
  /** The index lines of both entries, quoted, and the ruling. */
  evidence: string;
}

/**
 * AAS entries the in-run guard (create.ts, #72) would hold against another entry of the run, or a
 * pinned record, carrying the same incipit, which a ruling has found to be two acts -- the
 * *Acta* counterpart of ASS_DISTINCT, keyed by the entry's reference (pinKey). A row applies both
 * ways: the entry is not held against the references it names, nor they against it. The data test
 * holds every key and `distinctFrom` reference to an entry of the run with the same issuer and incipit.
 */
export const ACTA_DISTINCT: Readonly<Record<string, ActaDistinctRow>> = {
  // PR #79 (CodeRabbit): John XXIII's two letters for a cardinal's eightieth birthday open alike.
  'AAS:52:43': {
    distinctFrom: ['AAS:55:164'],
    evidence: "The owner's ruling of 2026-12-26: two acts. AAS 52 (1960) 43, to Cardinal Micara, 12 December 1959: "
      + "'» » 12 Octogesimum mox. - Ad Emum P. D. Clementem S. R. E. Car- / dinalem Micara, Episcopum Veliternum ac vice sacra Urbis / "
      + "Antistitem, octogesimum aetatis annum implentem . . 43' (aas-52-1960.txt ll. 324-326); AAS 55 (1963) 164, to Cardinal "
      + "Cicognani, 24 February 1963: '» » 24 Octogesimum mox. - Ad Emum P. D. Hamletum Ioannem tit. Ec- / clesiae suburbicariae "
      + "Tusculanae S. R. E. Cardinalem Cicognani, / publicis Ecclesiae negotiis praepositum, octogesimum diem na- / talem celebraturum 164' "
      + '(aas-55-1963.txt ll. 424-427). Two addressees, two dates three years apart, one stock opening.',
  },
};

/** The class evidence of the Lenten addresses under *Hortationes* (ACTA_CREATE_AS). */
const LENTEN_EVIDENCE = "Pius XII's yearly Lenten address to the parish priests and Lenten preachers of Rome, filed this year under the exhortation heading. The index files the same address under ALLOCUTIONES in other years: aas-35-1943.txt l. 161 'VII - ALLOCUTIONES', l. 168 '» Martii 13 Ad Parochos Urbis et Concionatores sacri temporis' (AAS 35 (1943) 105); aas-47-1955.txt l. 441 'VIII - ALLOCUTIONES', l. 443 '1955 Mart. 10 Ad parochos Urbis et concionatores sacri temporis' (AAS 47 (1955) 212). So its class is discourse-address (spec §5.1, owner 2026-12-26). The spec names AAS 46 (1954) 99 as that precedent, but the 1954 index prints the address under 'XII - NUNTII RADIOPHONICI' (aas-46-1954.txt ll. 558, 571), so the precedent is quoted from 1943 and 1955.";

/** The curated incipit of an entry of the address categories (create.ts ADDRESS_CATEGORIES), or of an ACTA_CREATE_AS entry. */
export interface AddressIncipitRow {
  /** The index line, quoted as extracted. */
  indexLine: string;
  /** The opening words of the act's text, Latin or vernacular, which the id is minted from. */
  incipit: string;
  /** Where the incipit is read, quoted, and the owner's sorting it follows. */
  evidence: string;
  /**
   * The parser's head, as the OCR reads it, that the incipit corrects (`F piaciuto` for *È
   * piaciuto*): the title then reads the incipit in its place, before the index's description
   * (the owner's ruling B of the final review, 2026-12-26). The creator throws if the parser's
   * head is no longer this.
   */
  printed?: string;
}

/**
 * The true incipits among the heads the index prints under *Homiliae*, *Sermones* and
 * *Allocutiones* (homilies and addresses spec §5.1, the owner's ruling 1 of 2026-12-26): an
 * entry of these categories takes the provisional id unless a row here names its incipit,
 * keyed by curationKey. The 31 rows: 29 for the 28 heads the owner confirmed from the draft list of the
 * addresses report §3 heads (the second rulings of 2026-12-26, spec §5.7 B; *La vostra presenza* opens
 * two acts), three of them with the OCR corrected; the sermon of 1919 split from *Nobis quidem* (AAS 11 (1919) 111);
 * and the allocution of the 1920 consistory (AAS 12 (1920) 585, a curated entry; ruling A of the final
 * review). Every other head stays provisional. The data test holds every key
 * to a parsed AAS entry whose raw text carries the quoted line.
 */
export const ACTA_ADDRESS_INCIPITS: Readonly<Record<string, AddressIncipitRow>> = {
  '1913:147': {
    indexLine: "La vostra presenza. - Ad christifideles, qui occasione solemnium saecularium pacis per Constantinianum edictum Ecclesiae partae, almam Urbem peregrini petierunt",
    incipit: "La vostra presenza",
    evidence: "AAS 5 (1913) 147, aas-05-1913.txt ll. 294-297: the index sets the act's opening words before its description, as it cites a letter (`La vostra presenza. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1920:585': {
    indexLine: "Allocutio",
    incipit: "Cum multa hoc tempore",
    evidence: "AAS 12 (1920) 585, the curated entry ACTA_CURATED_ENTRIES '1920:585' (aas-12-1920.txt l. 380 'Allocutio'): the volume prints 'II. - ALLOCUTIO SS. D. N. BENEDICTI PP. XV / Cum multa hoc tempore, ut scitis, Nobis sollicitudinis sint' (the store text ~/development/sources/AAS/txt/aas-12-1920.txt, read 2026-12-26), and vatican.va heads the allocution 'CUM MULTA HOC' (hf_ben-xv_spe_19201216_concistoro-segreto). An incipit (owner, 2026-12-26 (ruling A of the final review))."
  },
  '1936:373': {
    indexLine: "1936 Sept. 14 La vostra presenza. - In Arce Gandulphi, Ssmus D. N. Pius Pp. XI, adstantibus Episcopis, sacerdotibus, re­ ligiosis et fidelibus ex Hispania profugis, haec verba fecit 373",
    incipit: "La vostra presenza",
    evidence: "AAS 28 (1936) 373, aas-28-1936.txt ll. 336-339: the index sets the act's opening words before its description, as it cites a letter (`La vostra presenza. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1919:111': {
    indexLine: "co Ai dilettissimi figli. - Ad parochos et ad quadragesi-",
    incipit: "Ai dilettissimi figli",
    evidence: "AAS 11 (1919) 111, aas-11-1919.txt l. 286, the entry ACTA_INDEX_SPLITS divides from *Nobis quidem*: the index sets the act's opening words before its description (`Ai dilettissimi figli. - …`), and p. 111 opens 'Ai dilettissimi figli convenuti in quest'alma Città' (the store text, l. 3747). An act distinct from *Ai dilettissimi nostri figli* (AAS 9-I (1917) 108). Confirmed an incipit (owner, 2026-12-26).",
  },
  '1917:108': {
    indexLine: "1917 Febr. 11 Ai dilettissimi nostri figli. - Ad sacros quadragesi- 108",
    incipit: "Ai dilettissimi nostri figli",
    evidence: "AAS 9-I (1917) 108, aas-09-1917-I.txt ll. 409-410: the index sets the act's opening words before its description, as it cites a letter (`Ai dilettissimi nostri figli. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1916:95': {
    indexLine: "1916 Mart. Al vescovo. - Ad divini verbi per Quadragesimam in Urbe praecones.",
    incipit: "Al vescovo",
    evidence: "AAS 8 (1916) 95, aas-08-1916.txt ll. 243-244: the index sets the act's opening words before its description, as it cites a letter (`Al vescovo. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1919:97': {
    indexLine: "i » Martii 10 Antequam Ordinem. - Allocutio SS. D. N. Benedi­ 3 3 cti PP. XV, habita in Consistorio diei 10 martii 1919 98 j",
    incipit: "Antequam Ordinem",
    evidence: "AAS 11 (1919) 97, aas-11-1919.txt ll. 278-280: the index sets the act's opening words before its description, as it cites a letter (`Antequam Ordinem. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1930:529': {
    indexLine: "1930 Dec. 24 Benedetto il Natale: ad Emos Patres Cardinales una simul cum Praelatis Romanae Curiae in aulam Con­ sistorialem conventos ad ominandum Beatissimo Patri in pervigilio Nativitatis D. N. Iesu Christi .... 529",
    incipit: "Benedetto il Natale",
    evidence: "AAS 22 (1930) 529, aas-22-1930.txt ll. 352-355: the index sets the act's opening words before its description, as it cites a letter (`Benedetto il Natale: …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1915:33': {
    indexLine: "1915 Ian. Convocare vos. - Habita in Consistorio ..... 33",
    incipit: "Convocare vos",
    evidence: "AAS 7 (1915) 33, aas-07-1915.txt l. 248: the index sets the act's opening words before its description, as it cites a letter (`Convocare vos. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1943:5': {
    indexLine: "1942 Dec. 24 Di anno in anno il Nostro cuore. - Quem Ssmus D. N. Pius Pp. XII habuit in penâgilio Nativitatis D. N. Iesu Christi, adstantibus Emis PP. DD. Cardinali­ bus et Excmis DD. Episcopis ac Romanae Curiae Praelatis * 5",
    incipit: "Di anno in anno il Nostro cuore",
    evidence: "AAS 35 (1943) 5, aas-35-1943.txt ll. 154-158: the index sets the act's opening words before its description, as it cites a letter (`Di anno in anno il Nostro cuore. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1914:253': {
    indexLine: ",1914 Maii 25 Ex quo postremum. - Habita in Consistorio. . . .",
    incipit: "Ex quo postremum",
    evidence: "AAS 6 (1914) 253, aas-06-1914.txt l. 183: the index sets the act's opening words before its description, as it cites a letter (`Ex quo postremum. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1932:65': {
    indexLine: "1932 Febr. 12 F piaciuto. - Ad Christi fideles universos: habita in sacro­ sancta patriarchali Basilica Vaticana post peractam sollemniter Cappellani Papalem, die coronationis Sanctitatis Suae . .65",
    incipit: "È piaciuto",
    evidence: "AAS 24 (1932) 65, aas-24-1932.txt ll. 370-373: the index sets the act's opening words before its description, as it cites a letter (`F piaciuto. - …`); the index's `F piaciuto` is the OCR's `F` for `È`; corrected by the owner's ruling, in the title too (ruling B of the final review). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
    printed: "F piaciuto",
  },
  '1929:103': {
    indexLine: "1929 Febr. 11 II Nostro benvenuto. - Ad Parochos Urbis et concionato­ res sacri temporis quadragesimalis 103",
    incipit: "Il Nostro benvenuto",
    evidence: "AAS 21 (1929) 103, aas-21-1929.txt ll. 336-337: the index sets the act's opening words before its description, as it cites a letter (`II Nostro benvenuto. - …`); the index's `II` is the OCR's for `Il`; corrected by the owner's ruling, in the title too (ruling B of the final review). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
    printed: "II Nostro benvenuto",
  },
  '1926:432': {
    indexLine: "1926 oct. 28 Iam finis. - Ad novensiles Episcopos e clero indigena Si­ nensi, habita inter Missarum solemnia consecrationis eorumdem in festo SS. App. Simonis et Iudae die xxviii octobris MDCCCCXXVI in Basilica Vaticana . . . 432",
    incipit: "Iam finis",
    evidence: "AAS 18 (1926) 432, aas-18-1926.txt ll. 319-322: the index sets the act's opening words before its description, as it cites a letter (`Iam finis. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1914:260': {
    indexLine: "» 27 Il grave dolore. - Habita occasione impositionis bireti novis cardinalibus",
    incipit: "Il grave dolore",
    evidence: "AAS 6 (1914) 260, aas-06-1914.txt ll. 184-185: the index sets the act's opening words before its description, as it cites a letter (`Il grave dolore. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1945:5': {
    indexLine: "1944 Dec. 24 In questa vigilia del Santo Natale. - Quem Ssmus D. N. Pius Pp. XII habuit, in pervigilio Nativitatis D. N. Iesu Christi, adstantibus Emis PP. DD. Cardinali­ bus et Excniis DD. Episcopis ac Romanae Curiae Praelatis . . . . . ... . . . . . . . 5",
    incipit: "In questa vigilia del Santo Natale",
    evidence: "AAS 37 (1945) 5, aas-37-1945.txt ll. 270-274: the index sets the act's opening words before its description, as it cites a letter (`In questa vigilia del Santo Natale. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1940:5': {
    indexLine: "1939 Dec. 24 In questo giórno. - A Ssmo D. N. Pio Pp. XII habito, in pervigilio Nativitatis D. N. I. Ch., adstantibus Emis PP. DD. Cardinalibus et Excmis DD. Episcopis ac Romanae Curiae Praelatis 5",
    incipit: "In questo giorno",
    evidence: "AAS 32 (1940) 5, aas-32-1940.txt ll. 360-363: the index sets the act's opening words before its description, as it cites a letter (`In questo giórno. - …`); the index's `giórno` carries an OCR accent; corrected by the owner's ruling, in the title too (ruling B of the final review). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
    printed: "In questo giórno",
  },
  '1912:261': {
    indexLine: "1912 Apr. 14 Je vous remercie. - Ad pueros prima vice sacra Com­ munione refectos, qui, Sedem apostolicam venera­ turi, e Gallia peregrinantes advenerunt ....",
    incipit: "Je vous remercie",
    evidence: "AAS 4 (1912) 261, aas-04-1912.txt ll. 331-333: the index sets the act's opening words before its description, as it cites a letter (`Je vous remercie. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1942:167': {
    indexLine: "1942 Maii 14 Lasciate, diletti figli dell'Urbe. - A Summo Pontifice Pio Papa XII infra Missam in Basilica Vaticana su­ per tropaeum Beati Petri Principis Apostolorum ha­ bitus, in festo Ascensionis D. N. Iesu Christi, coram Urbis populo annum XXV ab inito Episcopatu Bea­ tissimi Patris devote celebrante 167",
    incipit: "Lasciate, diletti figli dell'Urbe",
    evidence: "AAS 34 (1942) 167, aas-34-1942.txt ll. 215-220: the index sets the act's opening words before its description, as it cites a letter (`Lasciate, diletti figli dell'Urbe. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1918:92': {
    indexLine: "Febr.. 11 Negli anni scorsi. - Habitus ad parochos et ad qua- dragesimales in Urbe concionatores .....",
    incipit: "Negli anni scorsi",
    evidence: "AAS 10 (1918) 92, aas-10-1918.txt ll. 399-400: the index sets the act's opening words before its description, as it cites a letter (`Negli anni scorsi. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1946:15': {
    indexLine: "1945 Dec. 24 Negli ultimi sei anni. - A Ssmo D. N. Pio Pp. XII habitus, in pervigilio Nativitatis D. N. Iesu Christi, adstantibus Emis PP. DD. Cardinalibus et Excmis DD. Episcopis ac Romanae Curiae Praelatis . .. 15",
    incipit: "Negli ultimi sei anni",
    evidence: "AAS 38 (1946) 15, aas-38-1946.txt ll. 244-247: the index sets the act's opening words before its description, as it cites a letter (`Negli ultimi sei anni. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1919:257': {
    indexLine: "Iulii 3 Nobis quidem. - Allocutio SS. D. N. Benedicti PP. XV, 257 i i VII. - SERMO. 1. I » Mart.",
    incipit: "Nobis quidem",
    evidence: "AAS 11 (1919) 257, aas-11-1919.txt ll. 282-285 (l. 286, the 1919 Lenten sermon's, is split off: ACTA_INDEX_SPLITS): the index sets the act's opening words before its description, as it cites a letter (`Nobis quidem. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1915:509': {
    indexLine: "Dec. Nostis profecto. - Habita in Consistorio . . . . . 509",
    incipit: "Nostis profecto",
    evidence: "AAS 7 (1915) 509, aas-07-1915.txt l. 249: the index sets the act's opening words before its description, as it cites a letter (`Nostis profecto. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1916:465': {
    indexLine: "1916 Dec. Quandoquidem. - Habita in Consistorio.",
    incipit: "Quandoquidem",
    evidence: "AAS 8 (1916) 465, aas-08-1916.txt l. 239: the index sets the act's opening words before its description, as it cites a letter (`Quandoquidem. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1939:245': {
    indexLine: "1939 Iunii 24 Sollemnis conventus. - Quem Beatissimus Pater, die 24 mensis Iunii anno 1939, in Palatio Apostolico Vaticano habuit ad alumnos Seminariorum, Colle­ giorum et Institutorum utriusque cleri atque ex- omni gente, qui in Alma Urbe ad sacerdotium effor­ mantur 245",
    incipit: "Sollemnis conventus",
    evidence: "AAS 31 (1939) 245, aas-31-1939.txt ll. 391-396: the index sets the act's opening words before its description, as it cites a letter (`Sollemnis conventus. - …`); the received designation of Pius XII's allocution of 24 June 1939 to the students of the ecclesiastical institutes of Rome (owner). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1932:355': {
    indexLine: ". » Oct. 27 Tante opere d'arte. - Ex allocutione habita ad Emos Pa­ tres Cardinales ceterosque conventos, die 27 Octobris 1932, occasione dedicationis novae Pinacothecae Va­ ticanae, in ipsa sede : de arte sacra 355",
    incipit: "Tante opere d'arte",
    evidence: "AAS 24 (1932) 355, aas-24-1932.txt ll. 374-377: the index sets the act's opening words before its description, as it cites a letter (`Tante opere d'arte. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1944:5': {
    indexLine: "1943 Dec. 24 Una tradizionale e cara consuetudine. - A Ssmo D. N. Pio Pp. XII habitus in pervigilio Nativitatis D. N. Iesu Christi, adstantibus Emis PP. DD. Cardinali­ bus et Excmis DD. Episcopis ac Romanae Curiae Praelatis . 5",
    incipit: "Una tradizionale e cara consuetudine",
    evidence: "AAS 36 (1944) 5, aas-36-1944.txt ll. 178-182: the index sets the act's opening words before its description, as it cites a letter (`Una tradizionale e cara consuetudine. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1911:655': {
    indexLine: "Vi ringrazio. - Habita occasione impositionis bireti novis Cardinalibus",
    incipit: "Vi ringrazio",
    evidence: "AAS 3 (1911) 655, aas-03-1911.txt ll. 403-404: the index sets the act's opening words before its description, as it cites a letter (`Vi ringrazio. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1929:110': {
    indexLine: "» » 13 Vogliamo anzitutto. - Ad antecessores et alumnos Mediola­ nensis catholicae Universitatis a Ssmo Corde Iesu . . 110",
    incipit: "Vogliamo anzitutto",
    evidence: "AAS 21 (1929) 110, aas-21-1929.txt ll. 338-339: the index sets the act's opening words before its description, as it cites a letter (`Vogliamo anzitutto. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1953:181': {
    indexLine: "1953 Mart. 15 Vous savez. - Ad Docentes et Alumnos Collegii Brugensis, vulgo « Collège d'Europe » nuncupati 181",
    incipit: "Vous savez",
    evidence: "AAS 45 (1953) 181, aas-45-1953.txt ll. 513-514: the index sets the act's opening words before its description, as it cites a letter (`Vous savez. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
  '1921:93': {
    indexLine: "Febr. È bello il nome. - Ad parochos et ad quadragesimae in Urbe concionatores",
    incipit: "È bello il nome",
    evidence: "AAS 13 (1921) 93, aas-13-1921.txt ll. 347-348: the index sets the act's opening words before its description, as it cites a letter (`È bello il nome. - …`). Confirmed an incipit from the draft list of the addresses report §3 heads (owner, 2026-12-26 (spec §5.7, second rulings)).",
  },
};

/** The owner's rulings of 2026-12-27 that create the Angelus genre and file its acts there, quoted. */
const ANGELUS_RULING = "The owner's rulings of 2026-12-27: 'Yes let's create an Angelus genre'; 'Angelus can be a subtype of prayer'; "
  + "'Yes, own genre with `broader: \"prayer\"`'. The genre is the papal address given with the Angelus Domini, or the Regina Caeli in "
  + "Eastertide (data/genres.json `angelus`). The owner's second rulings of 2026-12-27 (PR #86): when the act's own text shows an Angelus, "
  + "it is `angelus`, whatever the vatican.va shelf; the shelf, where it agrees, corroborates.";

/** An entry created under another class than its heading's. */

/** One act of a dossier the index enters as a single line (ACTA_DOSSIER_ACTS). */
export interface DossierAct {
  /** The page the act opens at, read in the volume. */
  page: number;
  /** The act's date, from its dating formula or its footnote. */
  date: string;
  genre: 'letter' | 'homily' | 'discourse-address' | 'papal-bull';
  /** The act's incipit, where the act opens with one (a letter, a bull); none for an address or homily, as the index's practice is. */
  incipit?: string;
  /** The heading the volume prints over the act. */
  title: string;
  /** What the volume prints at the page, quoted. */
  evidence: string;
}

export interface DossierRow {
  /** The index line, quoted as extracted (lines joined by ' / '). */
  indexLine: string;
  /** Who issues the acts: the pope of the index's part. */
  issuerId: string;
  acts: readonly DossierAct[];
  /** Why the line is a dossier and not one act. */
  note: string;
}

/**
 * Index lines that enter a dossier of several acts under one heading and one page, each act created
 * at its own page from a quoted reading (create.ts). The one row is the Ukrainian bishops'
 * extraordinary synod of March 1980 (AAS 72 (1980) 674-686, index `XIV - ACTA SYNODALIA`): its five
 * pieces are John Paul II's, which the index enters nowhere else (the owner's ruling of 2026-12-28:
 * "Create John Paul II's five acts printed on the Ukrainian synod's pages"). The synod's own act --
 * the list of three candidates the bishops voted -- is not printed: the dossier records no act the
 * synod issued, so no `syn:` issuer is created for it. Read in AAS-72-1980-ocr.pdf on 2026-12-28.
 */
export const ACTA_DOSSIER_ACTS: Readonly<Record<string, DossierRow>> = {
  '1980:674': {
    indexLine: '1980 Mart. 24 Acta Synodi extraordinariae hierarchiae ecclesiae catholicae / Ucrainorum ad indicandos candidatos relate ad nomina\u00ad / tionem coadiutoris cum iure successionis Em.mi P. D. Io\u00ad / sephi S.R.E. Cardinalis Slipyj Archiepiscopi Maioris Leopo\u00ad / litani Ucrainorum a Summo Pontifice convocatae diebus a / quarto et vicesimo ad septimum et vicesimum mensis martii / anni MCMLXXX 674',
    issuerId: 'rp:ioannes-paulus-ii',
    note: "the heading 'ACTA SYNODI EXTRAORDINARIAE HIERARCHIAE ECCLESIAE CATHOLICAE UCRAINORUM ... A SUMMO PONTIFICE CONVOCATAE' (p. 674) over five numbered pieces, each the Pope's",
    acts: [
      { page: 674, date: '1980-03-01', genre: 'letter', incipit: 'Probe nostis', title: 'Epistula qua Synodus Extraordinaria convocatur. Venerabili Fratri Nostro Archiepiscopo Maiori Leopolitano et dilectis filiis Archiepiscopis et Episcopis Catholicae Ucrainorum Ecclesiae',
        evidence: "p. 674: 'I / Epistula qua Synodus Extraordinaria convocatur. / VENERABILI FRATRI NOSTRO ARCHIEPISCOPO MAIORI LEOPOLITANO ET DILECTIS FILIIS ARCHIEPISCOPIS ET EPISCOPIS CATHOLICAE UCRAINORUM ECCLESIAE. / IOANNES PAULUS PP. II / Venerabiles Fratres, salutem et Apostolicam Benedictionem, / Probe nostis, Venerabiles Fratres, quanta benignitate Romani Pontifices ...'; p. 675: 'Datum Romae, apud Sanctum Petrum, die i mensis Martii, anno MCMLXXX, Pontificatus Nostri secundo.' The allocution of p. 680 calls it 'Epistula Nostra « Probe nostis » inscripta'; the bull of p. 685 'Apostolicas Nostras Litteras « Probe nostis »'." },
      { page: 675, date: '1980-03-24', genre: 'homily', title: 'Homilia a Summo Pontifice lingua ucraina in Xystino sacello habita sacris simul Archiepiscopo Maiore aliisque synodalibus Episcopis ritu byzantino-ucraino litantibus',
        evidence: "p. 675: 'II / Homilia a Summo Pontifice lingua ucraina in Xystino sacello habita sacris simul Archiepiscopo Maiore aliisque synodalibus Episcopis ritu byzantino-ucraino litantibus.* / Venerabiles Fratres, dilecti Filii, / Summo cum gaudio in hac Actione sanctissima ...', footnote '* Die 24 m. Martii a. 1980.'" },
      { page: 680, date: '1980-03-24', genre: 'discourse-address', title: 'Allocutio lingua ucraina a Summo Pontifice in Vaticanis aedibus habita ineunte synodali sessione in qua Episcopi, adstante Sanctitate Sua ianuis clausis suffragia dederunt',
        evidence: "p. 680: 'III / Allocutio lingua ucraina a Summo Pontifice in Vaticanis aedibus habita ineunte synodali sessione in qua Episcopi, adstante Sanctitate Sua ianuis clausis suffragia dederunt.* / Venerabilis Frater Noster, Venerabiles Fratres, / Epistula Nostra « Probe nostis » inscripta ...', footnote '* Die 24 m. Martii a. 1980.'" },
      { page: 684, date: '1980-03-27', genre: 'discourse-address', title: 'Allocutio lingua ucraina a Summo Pontifice habita, exeunte Synodo Extraordinaria, ad Archiepiscopum Maiorem et reliquos Episcopos Ucrainos coram admissos',
        evidence: "p. 684: 'IV / Allocutio lingua ucraina a Summo Pontifice habita, exeunte Synodo Extraordinaria, ad Archiepiscopum Maiorem et reliquos Episcopos Ucrainos coram admissos. Beatissimus Pater nominationem Exc.mi P. D. Miroslai Ivani Lubachivsky ... publici iuris facit.* / Venerabiles Fratres in Episcopatu, / En feliciter, Deo adiuvante, ad metam pervenimus ...', footnote '* Die 27 m. Martii a. 1980.'" },
      { page: 685, date: '1980-03-27', genre: 'papal-bull', incipit: 'Cum Synodus', title: 'Litterae Apostolicae sub plumbo datae quibus Exc.mus Coadiutor nominatur. Leopolitana Ucrainorum',
        evidence: "p. 685: 'V / Litterae Apostolicae sub plumbo datae quibus Exc.mus Coadiutor nominatur. / LEOPOLITANA UCRAINORUM / IOANNES PAULUS EPISCOPUS / SERVUS SERVORUM DEI / Venerabili Fratri Miroslao Ivano Lubachivsky ... salutem et Apostolicam Benedictionem. / Cum Synodus Extraordinaria Episcoporum ritus byzantini Ucrainorum ...'; p. 686: 'Datum Romae, apud S. Petrum, die vicesimo septimo mensis Martii, anno Domini millesimo nongentesimo octogesimo, Pontificatus Nostri secundo. ... Loco Plumbi'." },
    ],
  },
};

/** One act a synod issued, created under its `syn:` issuer (ACTA_SYNOD_ACTS). */
export interface SynodActRow {
  /** The index line, quoted as extracted (its words joined by single spaces); the entry's own line must carry it. */
  indexLine: string;
  /** The synod, a row of data/synods.json. */
  issuerId: `syn:${string}`;
  /** The genre the act is, a genre of data/genres.json whose issuerTypes name `synod`. */
  genre: 'synodal-document' | 'message' | 'letter';
  /** The pope who approved the act and ordered it published, where the volume says so (as for a conciliar document). */
  promulgatedBy?: `rp:${string}`;
  /** The title, where the line's own words carry a numeral or a prefix the act's heading does not print. */
  title?: string;
  /** `local`, where the synod is a particular synod of one Church's bishops. */
  scope?: 'local';
  /** The act's heading, its issuer's name, and any approval, quoted with where they were read. */
  evidence: string;
}

/**
 * The acts a synod issued in its own name, created under the synod (issuerType `synod`, data/synods.json)
 * -- the owner's ruling of 2026-12-28: "Yes add a synod issuer type and create those four acts under it"
 * (docs/superpowers/specs/2026-12-28-acta-index-lost-sections-design.md). Keyed by curationKey. A synod line that names the Pope as its act's author is read by the
 * synod's class rule (address.ts, synodClass) and created under the Pope; every other line of a synod
 * section is an act of the synod's, created by a row here, or no act, held by an ACTA_HOLDS row (a vote
 * tally, the Diarium's notice, a dossier of papal acts). A line with neither is held `synod-issued`, so a
 * new volume's synod section cannot be created or dropped silently.
 */
export const ACTA_SYNOD_ACTS: Readonly<Record<string, SynodActRow>> = {
  '1971:898': {
    indexLine: 'I. De Sacerdotio ministeriali 898',
    issuerId: 'syn:synodus-episcoporum-1971', genre: 'synodal-document', promulgatedBy: 'rp:paulus-vi', title: 'De Sacerdotio ministeriali',
    evidence: "aas-63-1971.txt l. 792, under l. 789 'IV - DOCUMENTA SYNODI EPISCOPORUM'; the volume opens p. 898 'I / DE SACERDOTIO MINISTERIALI / PROOEMIUM'. The rescript before it "
      + "(p. 897) names the synod's assembly as the author ('duos textus complectentes vota prolata ab altero Generali Coetu Synodi Episcoporum') and Paul VI's approval: 'Summus Pontifex "
      + "decernit, ut praedicta documenta publici iuris fiant. Sanctitas Sua iam nunc probat atque confirmat omnes conclusiones, quae in praedictis documentis cum vigentibus normis congruunt'.",
  },
  '1971:923': {
    indexLine: 'II. De Iustitia in mundo 923',
    issuerId: 'syn:synodus-episcoporum-1971', genre: 'synodal-document', promulgatedBy: 'rp:paulus-vi', title: 'De Iustitia in mundo',
    evidence: "aas-63-1971.txt l. 793; the volume opens p. 923 'II / DE IUSTITIA IN MUNDO / PROOEMIUM / Convenientes ex universo mundo', the bishops speaking in their own name. "
      + "The rescript of p. 897, as at 1971:898. vatican.va's synod shelf lists it as 'Justice in the World (November 30, 1971)'.",
  },
  '1980:215': {
    indexLine: '1980 Ian. 31 Synodi particularis Episcoporum Nederlandiae enuntiata ultima, / lingua gallica et nederlandica perscripta, quae Summus / Pontifex rata habuit et publici iuris fieri iussit .... 215',
    issuerId: 'syn:synodus-nederlandiae-1980', genre: 'synodal-document', promulgatedBy: 'rp:ioannes-paulus-ii', scope: 'local',
    evidence: "aas-72-1980.txt ll. 579-581 (the ACTA_CURATED_ENTRIES row): the particular synod's concluding statements, 'quae Summus Pontifex rata habuit et publici iuris fieri iussit' -- "
      + "John Paul II's approval and order to publish, recorded as promulgatedBy. A particular synod of one Church's bishops: scope local.",
  },
  '2005:988': {
    indexLine: '2005 Oct. 22 Nuntius datus ab XI Coetu Generali Ordinario Synodi / Episcoporum............... 988',
    issuerId: 'syn:synodus-episcoporum-2005', genre: 'message',
    evidence: "aas-indice-2005.txt ll. 501-502, under l. 499 'VIII – SYNODUS EPISCOPORUM': 'Nuntius datus ab XI Coetu Generali Ordinario Synodi Episcoporum', the assembly named as the "
      + "author. vatican.va's synod shelf: 'Message of the Synod of Bishops to the People of God, at the conclusion of the XI Ordinary General Assembly of the Synod of Bishops (October 22, 2005)'. "
      + "The store lacks the November 2005 fascicle, so the page was not read.",
  },
  '2005:998': {
    indexLine: '» » » Ad Episcopos Sinenses, delegatos ad XI Coetum Generalem / Ordinarium, absentes tamen ab Aula Synodi: Exc.mum / R.P. Antonium Li Duan, Xı¨’an, Exc.mum R.P. Lucam / Li Jingfeng, Fengsiang, Exc.mum R.P. Aloisium Jim / Luxian, S.I., Shanghai, Exc.mum R.P. Iosephum Wei / Jingyi,Qiqihar............... 998',
    issuerId: 'syn:synodus-episcoporum-2005', genre: 'letter',
    evidence: "aas-indice-2005.txt ll. 503-508: a letter to the four Chinese bishops named delegates to the assembly and absent from it, under the synod's heading and after its message of "
      + "the same day (the ditto date, 22 October 2005), the line naming no act of the Pope's. The store lacks the November 2005 fascicle, so the page was not read.",
  },
  '2014:887': {
    indexLine: '2014 Oct. 18 Relatio Synodi, III Conventus Generalis Extraodinarii Epis - / coporum Synodi: « Provocationes pastorales aetatis nos- / trae de re familiari in Evangelizationis conexu »  .  .  .  . 887',
    issuerId: 'syn:synodus-episcoporum-2014', genre: 'synodal-document',
    evidence: "aas-indice-2014.txt ll. 657-659, under l. 655 'II – ACTA SYNODI EPISCOPORUM' / l. 656 'SECRETARIA GENERALIS'. The act (acta-novembre2014.pdf, p. 887, read 2026-12-28): "
      + "'ACTA SYNODI EPISCOPORUM / SECRETARIA GENERALIS / « Relatio Synodi » III Conventus Generalis Extraodinarii Episcoporum Synodi', opening 'Il Sinodo dei Vescovi riunito intorno al "
      + "Papa rivolge il suo pensiero a tutte le famiglie del mondo'.",
  },
  '2015:1161': {
    indexLine: '2015 Coetus generalis XIV, Relatio finalis    .  .  .  .  .  .  .  .  .  .  .  .  .  .   1161',
    issuerId: 'syn:synodus-episcoporum-2015', genre: 'synodal-document',
    evidence: "The ACTA_CURATED_ENTRIES row 2015:1161: 'SYNODUS EPISCOPORUM / COETUS GENERALIS XIV / RELATIO FINALIS', opening 'Noi Padri, riuniti in Sinodo intorno a Papa Francesco, Lo "
      + "ringraziamo per averci convocato ... A Lui offriamo il frutto del nostro lavoro' -- the assembly's report to the Pope, in its own name.",
  },
  '2018:1583': {
    indexLine: '7 Oct. 2018 Documentum Finale . . . . . . . . . . . . . . . . . 1583',
    issuerId: 'syn:synodus-episcoporum-2018', genre: 'synodal-document',
    evidence: "aas-indice-2018.txt l. 742, under ll. 740-741 'II. – ACTA SYNODI EPISCOPORUM' / 'COETUS GENERALIS XV'. The act (acta-novembre2018.pdf, p. 1583, read 2026-12-28): 'SYNODUS "
      + "EPISCOPORUM / COETUS GENERALIS XV / DOCUMENTUM FINALE', opening 'L'evento sinodale che abbiamo vissuto'. Dated 27 October 2018 by its ACTA_INDEX_CORRECTIONS row.",
  },
  '2019:1740': {
    indexLine: '26 Oct. 2019 Documentum Finale . . . . . . . . . . . . . . . . . 1740',
    issuerId: 'syn:synodus-episcoporum-2019', genre: 'synodal-document',
    evidence: "aas-indice-2019.txt l. 1070, under ll. 1068-1069 'II – ACTA SYNODI EPISCOPORUM' / 'COETUS SPECIALIS PRO REGIONE AMAZONICA'. The act (acta-novembre2019.pdf, p. 1740, read "
      + "2026-12-28): 'SYNODUS EPISCOPORUM / COETUS SPECIALIS PRO REGIONE AMAZONICA / DOCUMENTUM FINALE'. vatican.va: 'Final Document of the Synod of Bishops (26 October 2019)'.",
  },
  '2023:1254': {
    indexLine: '» » » Litterae XVI Coetus Generalis Ordinarii Synodi Episcoporum / ad populum Dei . . . . . . . . . . . . . . . . . 1254',
    issuerId: 'syn:synodus-episcoporum-2023', genre: 'letter',
    evidence: "aas-indice-2023.txt ll. 883-884. The act (acta-novembre2023.pdf, p. 1254, read 2026-12-28): 'SYNODUS EPISCOPORUM / LITTERAE / Litterae XVI Coetus Generalis Ordinarii "
      + "Synodi Episcoporum ad populum Dei. / Care sorelle, cari fratelli, / mentre si avviano alla conclusione i lavori della prima sessione ... vogliamo, con tutti voi, rendere grazie'.",
  },
  '2023:1258': {
    indexLine: '28 » » Breviarium Primae Sessionis XVI Coetus Generalis Ordinarii / Synodi Episcoporum (4-29 Octobris 2023) . . . . . . 1258',
    issuerId: 'syn:synodus-episcoporum-2023', genre: 'synodal-document',
    evidence: "aas-indice-2023.txt ll. 885-886. The act (acta-novembre2023.pdf, p. 1258, read 2026-12-28): 'XVI COETUS GENERALIS ORDINARIUS SYNODI EPISCOPORUM / Prima Sessio (4-29 Octobris "
      + "2023 ) / Breviarium / UNA CHIESA SINODALE IN MISSIONE', the assembly's synthesis report ('abbiamo fatto in questa Prima Sessione dell'Assemblea sinodale').",
  },
  '2024:1487': {
    indexLine: '» » » Documentum finale II Sessionis Coetus Generalis Ordinarii / Synodi Episcoporum (2-27 Octobris 2024) . . . . . . 1487',
    issuerId: 'syn:synodus-episcoporum-2023', genre: 'synodal-document', promulgatedBy: 'rp:franciscus-i',
    evidence: "aas-indice-2024.txt ll. 992-993. The act (acta-novembre2024.pdf, p. 1487, read 2026-12-28): 'XVI COETUS GENERALIS ORDINARIUS SYNODI EPISCOPORUM / Secunda Sessio (2-27 Octobris "
      + "2024) / Documentum Finale'. Francis's note of 24 November 2024 (AAS 116 (2024) 1683) records his approval and order to publish: 'il Documento finale che il 26 ottobre scorso è stato "
      + "votato e approvato dall'Assemblea in tutte le sue parti. Anch'io l'ho approvato e, firmandolo, ne ho disposto la pubblicazione'.",
  },
};

export interface CreateAsRow {
  /** The index line, quoted as extracted (whitespace run together). */
  indexLine: string;
  genre: 'discourse-address' | 'homily' | 'angelus' | 'prayer' | 'message';
  /** Why the entry is of the class, quoted. */
  evidence: string;
}

/**
 * Entries created as another class than their heading maps to, keyed by curationKey (homilies
 * and addresses spec §5.1, owner 2026-12-26): Pius XII's Lenten addresses to the parish priests
 * of Rome under *Hortationes*, whose mapping (the exhortation class, for *Ad clerum indigenam*)
 * does not change. A held entry of the heading stays held. The address rule (create.ts
 * addressIncipit) applies to these entries as to the address categories. The parser reads no
 * entry at the spec's other two (the 1945 line prints no date, the 1949 line no head): both are
 * curated entries (ACTA_CURATED_ENTRIES), the 1945 one, AAS 37 (1945) 33 (`IUSTRUCTIO PASTORALIS`),
 * dated from vatican.va, the act printing no date (owner, 2026-12-26). And two *Itinera Apostolica* lines
 * whose words name the setting, not the act (the Sydney cathedral and the Colombo airport Mass, 1970),
 * each created as the homily the store prints (the deferred addresses, Task 4 review): the row outranks the journeys' class rule.
 * And the journeys' lines the class rule holds as rite-only (a rite named, the act not) whose page
 * the store prints as the Pope's homily, vatican.va filing it among the homilies (owner, 2026-12-26:
 * 'If they are homilies yes; other discourses and addresses have a different genre'; Task 4b).
 * And one *Allocutiones* line whose words and page print *Homilia*, the canonisation of 13 May 1920 (PR #83's review).
 * And the Angelus and Regina Caeli addresses (owner, 2026-12-27: the `angelus` genre, a kind of prayer): each act's own line or
 * text shows the Marian prayer, whatever its vatican.va shelf (the second rulings, PR #86); one is a *Homiliae* line (AAS 108 (2016)
 * 228), one a journeys line the class rule holds as other-kind (AAS 109 (2017) 1102, created by its row).
 */
export const ACTA_CREATE_AS: Readonly<Record<string, CreateAsRow>> = {
  // The owner's ruling of 2026-12-26 (PR #80): the curated entry, dated from vatican.va (ACTA_CURATED_ENTRIES '1945:33').
  '1945:33': {
    indexLine: 'Ad Parochos Urbis et concionatores sacri temporis qua\u00ad dragesimalis : de Sacramentis . 33',
    genre: 'discourse-address',
    evidence: "aas-37-1945.txt l. 278 'IX - IUSTRUCTIO PASTORALIS', ll. 280-281, the curated entry ACTA_CURATED_ENTRIES '1945:33' (owner, 2026-12-26). " + LENTEN_EVIDENCE,
  },
  '1946:182': {
    indexLine: '1946 Martii 16 Ad Parochos Urbis et concionatores sacri temporis quadragesimalis . . . . 182',
    genre: 'discourse-address',
    evidence: "aas-38-1946.txt l. 333 'XI - HORTATIO PASTORALIS', ll. 334-335. " + LENTEN_EVIDENCE,
  },
  '1948:315': {
    indexLine: '1948 Martii 10 Ad parochos Urbis et concionatores sacri temporis quadragesimalis 315',
    genre: 'discourse-address',
    evidence: "aas-40-1948.txt l. 461 'XI - HORTATIONES', l. 463. " + LENTEN_EVIDENCE,
  },
  // The owner's second rulings of 2026-12-26 (spec §5.7, G): the entry the parser cannot read, curated (ACTA_CURATED_ENTRIES).
  '1949:182': {
    indexLine: '1949 Martii 23 182',
    genre: 'discourse-address',
    evidence: "aas-41-1949.txt l. 475 'XII - HORTATIO', l. 477, the curated entry ACTA_CURATED_ENTRIES '1949:182' (owner, 2026-12-26 (spec §5.7, second rulings)). " + LENTEN_EVIDENCE,
  },
  // The owner's ruling 4 of 2026-12-28 (the lost-sections spec, docs/superpowers/specs/2026-12-28-acta-index-lost-sections-design.md):
  // the Rio ordination of 2 July 1980, which the journeys' rule reads as an address (`Presbyteralis`), "file it as a
  // homily by a curated row, considering it is an ordination Mass".
  // The journeys' lines the sub-heading rule (the owner's ruling 2 of 2026-12-28) would read as addresses, whose own volume heading names
  // another class: four lines naming a prayer (*precatio*),
  // which the other-kind guard now reads in lower case too, and the volume prints the prayer itself (2026-12-28). Filed as `prayer` from the heading the volume prints.
  '1980:480': {
    indexLine: 'Summi Pontificis ad Deum ardens precatio, Kisanganiae, prope sepulcrum missionariorum anno MCMLXIV interfectorum, habita 480',
    genre: 'prayer',
    evidence: "AAS 72 (1980) p. 480 (AAS-72-1980-ocr.pdf, read 2026-12-28): 'Summi Pontificis ad Deum ardens precatio, Kisanganiae, prope sepulcrum missionariorum anno MCMLXIV interiectorum, habita.* / Agenouillés en ce cimetière sur la tombe des missionnaires venus de loin, Seigneur, nous te prions. / Béni sois-tu, Seigneur'. The text is a prayer addressed to God.",
  },
  '1980:506': {
    indexLine: 'Accrae in Gana, habita precatio ad Beatam Virginem Mariam 506',
    genre: 'prayer',
    evidence: "AAS 72 (1980) p. 506 (AAS-72-1980-ocr.pdf, read 2026-12-28): 'Accrae in Gana, habita precatio ad Beatam Virginem Mariam.* / On this day of joy as we gather in your présence, O Mary, Mother of Jesus and Mother of his Church'. The text is a prayer addressed to Mary.",
  },
  '1983:948': {
    indexLine: 'Cestochoviae, sollemnis Summi Pontificis precatio ad Beatam Virginem Mariam 948',
    genre: 'prayer',
    evidence: "AAS 75 (1983) p. 948 (AAS-75-1983-I-ocr.pdf, read 2026-12-28): 'Cestochoviae, sollemnis Summi Pontificis precatio ad Beatam Virginem Mariam.* / Niech będzie pochwalony Jezus Chrystus! / 1. W godzinie Apelu Jasnogórskiego pragnę naprzód podziękować Ci, Matko mojego Narodu'. The Jasna Góra Appeal, a prayer addressed to Mary.",
  },
  '1984:988': {
    indexLine: 'Seuil, precatio habita ad B. M. V. Immaculatam 988',
    genre: 'prayer',
    evidence: "AAS 76 (1984) p. 988 (AAS-76-1984-ocr.pdf, read 2026-12-28): 'Seuli, precatio habita ad B. Mariam V. Immaculatam.* / We are gathered here this morning in this Cathedral of the Immaculate Conception ... to renew once more the age-old prayer of the faithful'. A prayer to Mary; the index's OCR reads the place `Seuil`.",
  },
  // Two journeys' lines the index enters by place and addressee alone (`Delii, ad Christifideles`), which the
  // sub-heading rule reads as addresses: the volume heads each with the homily rule's own words, *a Summo Pontifice
  // sacris litante habita* (ITINERA_WORDS.homily), the Mass the Pope celebrated (2026-12-28).
  '1986:740': {
    indexLine: 'Delii, ad Christifideles 740',
    genre: 'homily',
    evidence: "AAS 78 (1986) p. 740 (AAS-78-1986-ocr.pdf, read 2026-12-28): 'Delii, ad Christifideles congregatos a Summo Pontifice sacris litante habita.* / Dear Brothers and Sisters, / 1. This afternoon, Jesus Christ repeats to us the words of the Gospel: \"I am the way, and the truth, and the life\"'.",
  },
  '1986:771': {
    indexLine: 'Bombaiae, ad Christifideles 771',
    genre: 'homily',
    evidence: "AAS 78 (1986) p. 771 (AAS-78-1986-ocr.pdf, read 2026-12-28): 'Bombaiae, ad Christifideles congregatos a Summo Pontifice sacris litante habita.* / \"I will put my spirit within you\". / Dear Brothers and Sisters, / 1. These words of the Prophet Ezekiel find their fulfilment'.",
  },
  // Journeys' lines under the sub-heading the other-kind guard holds on a word that names no other act here
  // (`litterarum studio`, `compendiariis litteris UNESCO`; `in aedibus Apostolici Nuntii`, AAS 72 (1980) 834, is no longer held since PR #88's review and needs no row), and two it holds rightly
  // that the taxonomy has a class for: the act of entrustment at Fatima (a prayer) and the message to the native
  // peoples of America (2026-12-28). The joint declaration at Canterbury (AAS 74 (1982) 924) stays held: no genre fits.
  '1980:533': {
    indexLine: 'Ad iuventam litterarum studio deditam, in urbe v. d. Ya- moussoukro congregatam, habita: Fides, progrediente aeta\u00ad te, perspicienda et pertentanda est 533',
    genre: 'homily',
    evidence: "AAS 72 (1980) p. 533 (AAS-72-1980-ocr.pdf, read 2026-12-28): 'Ad iuventam litterarum studio deditam, in urbe v. d. Yamoussoukro congregatam, habita: Fides, progrediente aetate, perspicienda et pertentanda est.* / Chers étudiants et étudiantes, / Chers jeunes prêtres, qui concélébrez avec moi ce soir': given at a Mass the Pope concelebrated. vatican.va files it among the homilies: '11 May 1980, Apostolic Journey to Africa, Mass for the students' (https://www.vatican.va/content/john-paul-ii/fr/homilies/1980/documents/hf_jp-ii_hom_19800511_students-africa.html, read 2026-12-28). A homily (the owner's ruling 1 of 2026-12-28: \"Yes Yamoussoukro is a homily, as is evident from the vatican.va shelving: https://www.vatican.va/content/john-paul-ii/fr/homilies/1980/documents/hf_jp-ii_hom_19800511_students-africa.html\").",
  },
  '1980:735': {
    indexLine: 'Lutetiae Parisiorum ad eos qui conventui Consilii ab exsecu\u00ad tione internationalis organismi compendiariis litteris UNESCO nuncupati affuere . . .735',
    genre: 'discourse-address',
    evidence: "AAS 72 (1980) p. 735 (AAS-72-1980-ocr.pdf, read 2026-12-28): 'Lutetiae Parisiorum ad eos qui conventui Consilii ab exsecutione internationalis organismi compendiariis litteris UNESCO nuncupati affuere.* / Monsieur le Président de la Conférence générale, / Monsieur le Président du Conseil exécutif': an address; `litteris` names the acronym, not a letter.",
  },

  '1982:910': {
    indexLine: 'Post Missae celebrationem Summus Pontifex totum mundum Beatae Mariae Virgini concredidit et consecravit .... 910',
    genre: 'prayer',
    evidence: "AAS 74 (1982) p. 910 (AAS-74-1982-ocr.pdf, read 2026-12-28): 'Post Missae celebrationem Summus Pontifex, totum mundum Beatae Mariae Virgini concredidit et consecravit. / « À vossa protecção nos acolhemos, Santa Mãe de Deus » ! / Ao pronunciar estas palavras da antífona ... encontro-me hoje neste lugar escolhido por Vós, ó Mãe': the act of entrustment of 13 May 1982 at Fatima, a prayer addressed to Mary.",
  },
  '1993:832': {
    indexLine: 'Nuntius ad totius Americae autochthones 832',
    genre: 'message',
    evidence: "AAS 85 (1993) p. 832 (AAS-85-1993-ocr.pdf, read 2026-12-28): 'Nuntius ad totius Americae autochthones.* / Amadísimos hermanos y hermanas indígenas del Continente americano: / 1. En el marco de la conmemoración del V Centenario del inicio de la evangelización del Nuevo Mundo'. A message (*Nuntius*), printed among the journey's addresses.",
  },
  '1980:873': {
    indexLine: 'In collatione sacri ordinis Presbyteralis habita: ex divina institutione laici pro clericis in muneribus ipsorum propriis substitui nequeunt 873',
    genre: 'homily',
    evidence: "aas-72-1980.txt ll. 739-741, under 'EX HABITIS DUM SUMMUS PONTIFEX IN BRASILIAM / PERAGRAT DELECTAE ALLOCUTIONES' (the journeys of AAS 72 (1980), read since the lost-sections fix): "
      + "'» » » In collatione sacri ordinis Presbyteralis habita: ex divina / institutione laici pro clericis in muneribus ipsorum propriis / substitui nequeunt 873'. "
      + "The volume (AAS-72-1980-ocr.pdf, extracted 2026-12-27) prints at p. 873, after the heading: 'Venerávels irmãos e caríssimos filhos / 1. Ë solene esta hora. … Ë em nome / d'Eie que estamos reunidos para a Ordenação Presbiteral destes jovens / que estão aqui, diante do altar': the homily of an ordination Mass (the owner, 2026-12-28). vatican.va files it among the homilies: '2 July 1980, Ordination of new priests in Rio de Janeiro' (https://www.vatican.va/content/john-paul-ii/pt/homilies/1980/documents/hf_jp-ii_hom_19800702_priests-brazil.html, read 2026-12-28).",
  },
  // The owner's ruling 1 of 2026-12-28 (the same spec): Paul VI's act at the Mass opening the 1977 synod, which the
  // line names an allocution at the Mass (`allocutio, in sacra aede Xystina Missam celebrantis`) and the synod's rule
  // therefore holds as naming both kinds; the volume names it a homily.
  '1977:625': {
    indexLine: '.1977 Sept. 30 Ineunte V Synodo Episcoporum, Summi Pontificis allocutio, in sacra aede Xystina Missam celebrantis 625',
    genre: 'homily',
    evidence: "aas-69-1977.txt ll. 492-493, under l. 488 'II - SYNODUS EPISCOPORUM': '.1977 Sept. 30 Ineunte V Synodo Episcoporum, Summi Pontificis allocutio, in / sacra aede Xystina Missam celebrantis 625'. "
      + "The volume (AAS-69-1977-ocr.pdf, extracted 2026-12-27) prints at p. 625: 'Ineunte V Synodo Episcoporum, die 30 m. Septembris a. 1977, Summus / Pontifex banc [hanc] habuit Patribus Synodalibus, una cum eo in sacra Xystina / aede Missam celebrantibus, homiliam.'",
  },
  // PR #83's review (2026-12-26): Benedict XV's homily at the canonisation of 13 May 1920, read under *Allocutiones*,
  // whose line and page print *Homilia*: created as a homily, as the canonisation homilies are (the 1964:903 precedent).
  '1920:223': {
    indexLine: 'In solemni canonizatione Bb. Gabrielis a Virgine per\u00ad dolente et Margaritae Mariae Alacoque, habita in Basilica Vaticana, die 13 maii 1920, festo Ascen\u00ad sionis Domini........ Homilia Sanctissimi Domini Nostri 223',
    genre: 'homily',
    evidence: "aas-12-1920.txt ll. 365-373, under l. 354 'VIII. - SACRUM CONSISTORIUM' and the line l. 356 'Allocutio' the parser reads as the *Allocutiones* heading (the address class): 'In solemni canonizatione Bb. Gabrielis a Virgine per\u00ad / dolente et Margaritae Mariae Alacoque, habita in / … / Basilica Vaticana, die 13 maii 1920, festo Ascen\u00ad / sionis Domini........ / Homilia Sanctissimi Domini Nostri 223'. "
      + "The volume (the store text ~/development/sources/AAS/txt/aas-12-1920.txt, read 2026-12-26, as ACTA_INDEX_CORRECTIONS '1920:223' quotes it; ll. 7502-7504) prints at p. 222 ll. 2-5 'IN SOLEMNI CANONIZATIONE / BB. GABRIELIS A VIRGINE PERDOLENTE ET MARGARITAE MARIAE ALACOQUE, / HABITA IN BASILICA VATICANA, DIE XIII MAII MCMXX, FESTO ASCENSIONIS / DOMINI.' "
      + "and at p. 223 ll. 2-4 'HOMILIA SANCTISSIMI DOMINI NOSTRI / VENERABILES FRATRES, DILECTI FILII, / Triumphalem recolentibus hodierno die reditum Iesu Do-': the homily of the rite, created as a homily as the other canonisation homilies are (the owner's ruling 5 of 2026-12-26; the 1964:903 precedent).",
  },
  // The deferred addresses (Task 4 review, 2026-12-26): the Mass in St Mary's Cathedral, Sydney, a line the split
  // AAS 63 (1971) 50/51/52 opens (ACTA_INDEX_SPLITS); the "Sacrum … peragente" synonym stays dropped (Task 1 review).
  '1971:52': {
    indexLine: 'Clero et Christifidelibus habita in ecclesia cathedrali, B. Ma\u00ad riae Virgini dicata, Beatissimo Patre Sacrum ibidem per- agente . 52',
    genre: 'homily',
    evidence: "aas-63-1971.txt ll. 424-426 under the journey's heading 'SUMMI PONTIFICIS PEREGRINANTES ITER IN ASIAM ET OCEANIAM', the third act of "
      + "the line split by ACTA_INDEX_SPLITS (30 November 1970): its words name the addressees and the setting ('Beatissimo Patre Sacrum ibidem "
      + "peragente'), so the journeys' class rule reads it as an address. The store (PDF page 52 of AAS-63-1971-ocr.pdf, pdftotext, read "
      + "2026-12-26) prints ll. 44-45 'Clero et Christifidelibus habita in ecclesia cathedrali, B. Mariae Virgini / dicata, Beatissimo Patre "
      + "Sacrum ibidem peragente.' and opens l. 46 '\" Grace to you and peace from God the Father and the Lord Jesus', the Mass's greeting: "
      + "the text preached at the Mass. vatican.va files it among the homilies: 'Santa Messa nella Cattedrale di Santa Maria a Sydney, in "
      + "Australia', 30 novembre 1970 (hf_p-vi_hom_19701130_australia, https://www.vatican.va/content/paul-vi/it/homilies/1970/documents/"
      + "hf_p-vi_hom_19701130_australia.html). A homily (controller's ruling, Task 4 review, 2026-12-26).",
  },
  // The same ruling for the Mass at Colombo airport, the third act of the line split at AAS 63 (1971) 78/80/81.
  '1971:81': {
    indexLine: 'Ad Christifideles quam plurimos, qui in aëroportu intererant Sacro 81',
    genre: 'homily',
    evidence: "aas-63-1971.txt l. 453 under the journey's heading 'SUMMI PONTIFICIS PEREGRINANTES ITER IN ASIAM ET OCEANIAM', the third act of "
      + "the line split by ACTA_INDEX_SPLITS (4 December 1970): its words name the congregation of a Mass ('qui in aëroportu intererant Sacro'), "
      + "so the journeys' class rule holds it as a crowd. The store (PDF page 81 of AAS-63-1971-ocr.pdf, pdftotext, read 2026-12-26) prints l. 18 "
      + "'Christifideles quam plurimos, qui in aëroportu intererant Sacro, Beatissimus Pater ita alloquitur:', and the text speaks within the Mass: "
      + "ll. 21-22 'have made it possible for us to share together / in this Eucharistie célébration, on Lanka's lo ved and holy soil', ll. 47-50 "
      + "'if, in / this highest and characteristic act of our religion, we turn now to you / the fellow members of our Catholic Faith, to say how one "
      + "we are — we / who share this one Bread at the altar'. vatican.va files it among the homilies: 'Santa Messa all'Aeroporto di Colombo, "
      + "capitale di Ceylon', 4 dicembre 1970 (hf_p-vi_hom_19701204_colombo, https://www.vatican.va/content/paul-vi/it/homilies/1970/documents/"
      + "hf_p-vi_hom_19701204_colombo.html). A homily (controller's ruling, Task 4 review, 2026-12-26).",
  },
  // The rite-only *Itinera Apostolica* lines the store prints as the Pope's homily (owner, 2026-12-26: 'If they are homilies yes'; the deferred addresses, Task 4b).
  '1967:844': {
    indexLine: "» » 26 Habita in paroeciali ecclesia S. Antonii Patavini, catholicis Chri­ stifidelibus in urbe Istanbul commorantibus, qui Sacro inter­ fuerunt a Beatissimo Patre peracto 844",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 844 of AAS-59-1967-ocr.pdf, pdftotext, read 2026-12-26) prints l. 11 'Habita in paroeciali ecclesia S. Antonii Patavini, catholicis Christifidelibus' and the text, l. 24 'diletti Figli e Figlie, che vi stringete in preghiera attorno all'altare della Nostra Messa'; l. 39 '* Die 26 mensis iulii a. 1967.': the Pope's homily at the rite. vatican.va files it among the homilies: 'Santa Messa nella Chiesa di Sant'Antonio ad Istanbul, 26 luglio 1967', hf_p-vi_hom_19670726 (https://www.vatican.va/content/paul-vi/it/homilies/1967/documents/hf_p-vi_hom_19670726.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1971:32': {
    indexLine: "» » 29 Christifidelibus quam plurimis, praesertim iuvenibus, qui Sacri­ ficio Eucharistico adfuerunt a Summo Pontifice celebrato in foro v.d; «Quezon Circle» .......... 32",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 32 of AAS-63-1971-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 11-12 'Christifidelibus quam plurimis, praesertim iuvenibus, qui Sacrificio Eucharistico adfuerunt a Summo Pontifice celebrato in foro v. d. « Quezon / Circle ».' and the text, l. 13 'I, Paul, the successor of Saint Peter, charged with the pastoral mission for the whole Church'; the page prints no date note, the index's date agreeing with vatican.va's: the Pope's homily at the rite. vatican.va files it among the homilies: 'Santa Messa al «Quezon circle» di Manila, 29 novembre 1970', hf_p-vi_hom_19701129 (https://www.vatican.va/content/paul-vi/it/homilies/1970/documents/hf_p-vi_hom_19701129.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1971:63': {
    indexLine: "» » 2 Ingenti iuvenum multitudini qui Sacro interfuerunt peracto a Beatissimo Patre . 63",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 63 of AAS-63-1971-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 20-21 'Ingenti iuvenum multitudini qui Sacro interfuerunt peracto a Beatissimo / Patre.' and the text, ll. 22-24 'Dear sons and daughters, / It was our wish to include in the programme of our meetings this / special contact with your world: that of the young people of Australia'; the page prints no date note, the index's date agreeing with vatican.va's: the Pope's homily at the rite. vatican.va files it among the homilies: 'Santa Messa ai giovani dell'Australia, Sydney, 2 dicembre 1970', hf_p-vi_hom_19701202 (https://www.vatican.va/content/paul-vi/it/homilies/1970/documents/hf_p-vi_hom_19701202.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1981:340': {
    indexLine: "» » » In sollemnibus Manilae habitis ob decretos Ven. Dei Servis Laurentio Ruiz et Sociis eius beatorum caelitum honores 340",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 340 of AAS-73-1981-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 5-6 'In sollemnibus Manilae habitis ob decretos Ven. Dei Servis Laurentio Ruiz / et Sociis eius beatorum caelitum honores.*' and the text, ll. 8-9 'Dear brothers and sisters in the Lord, / 1. The City of Manila and all the Philippines are filled with joy'; l. 48 '* Die 18 m. Februarii a. 1981.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19810218_beatificazione-ruiz (https://www.vatican.va/content/john-paul-ii/it/homilies/1981/documents/hf_jp-ii_hom_19810218_beatificazione-ruiz.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1983:300': {
    indexLine: "1982 Nov. 5 In sollemnibus Hispali habitis ob decretos Ven. Dei Servae An- gelae a Cruce beatorum caelitum honores 300",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 300 of AAS-75-1983-I-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 5-6 'In sollemnibus Hispali habitis ob decretos Ven. Dei Servae Angelae a / Cruce beatorum caelitum honores.*' and the text, ll. 8-11 'Señor Cardenal, / Hermanos en el episcopado, / queridos hermanos y hermanas: / 1. Hoy tengo la dicha de encontrarme por vez primera bajo el cielo'; l. 35 '* Die 5 m. Novembris a. 1982.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19821105_suorangela-siviglia (https://www.vatican.va/content/john-paul-ii/it/homilies/1982/documents/hf_jp-ii_hom_19821105_suorangela-siviglia.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1983:320': {
    indexLine: "» » 8 Valentiae, in collatione sacri ordinis Presbyteralis habita . . 320",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 320 of AAS-75-1983-I-ocr.pdf, pdftotext, read 2026-12-26) prints l. 12 'Valentiae, in collatione sacri ordinis Presbyteralis habita.*' and the text, ll. 16-18 '1. Somos hoy testigos de un gran acontecimiento : 141 diáconos, / procedentes de toda España, van a recibir la ordenación sacerdotal. / A esta celebración eucaristica se asocian'; l. 34 '* Die 8 m. Novembris a. 1982.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19821108_valencia (https://www.vatican.va/content/john-paul-ii/it/homilies/1982/documents/hf_jp-ii_hom_19821108_valencia.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1983:765': {
    indexLine: "» » » In Portu Principis, occasione oblata Eucharistici conventus . 765",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 765 of AAS-75-1983-I-ocr.pdf, pdftotext, read 2026-12-26) prints l. 8 'In Portu Principis, occasione oblata Eucharistici conventus.*' and the text, l. 17 'Nous célébrons en effet la clôture de votre grand Congrès eucharistique'; l. 37 '* Die 9 m. Martii a. 1983.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19830309_congresso-eucaristico (https://www.vatican.va/content/john-paul-ii/it/homilies/1983/documents/hf_jp-ii_hom_19830309_congresso-eucaristico.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1983:953': {
    indexLine: "1983 Ian. 20 Posnaniae, ob decretos Servae Dei Ursulae Ledóchowska Bea­ torum caelitum honores 953",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 953 of AAS-75-1983-I-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 20-22 'Posnaniae, ob decretos Servae Dei Ursulae Ledóchowska Beatorum caeli- / tum honores.*' and the text, ll. 24-25 'Mech będzie pochwalony Jezus Chrystus! / 1. « T y jesteś Mesjasz (Chrystus), Syn Boga żywego))!'; l. 39 '* Die 20 m. Iunii a. 1983.': the Pope's homily at the rite. vatican.va files it among the homilies: 'Solenne beatificazione di Madre Urszula Ledóchowska a Poznań, 20 giugno 1983', hf_jp-ii_hom_19830620_beatificazione-ledochowska (https://www.vatican.va/content/john-paul-ii/it/homilies/1983/documents/hf_jp-ii_hom_19830620_beatificazione-ledochowska.html). The index's date is not the act's: ACTA_INDEX_CORRECTIONS '1983:953' (the June 1983 chain) dates it 1983-06-20. A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1983:959': {
    indexLine: "» » » Catovieiae, occasione oblata vespertini marialis cultus ante Imaginem B.M.V. «Piekary» cognominatala 959",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 959 of AAS-75-1983-I-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 24-25 'Catoviciae, occasione oblata vespertini marialis cultus ante Imaginem / B. M. V. « Piekary » cognominatam.*' and the text, ll. 27-29 'Niech będzie pochwalony Jezus Chrystus! / 1. Drodzy Bracia i Siostry ! Z całego serca dziękuję Wam za zaprosze- / nie do Piekar.'; l. 50 '* Die 20 m. Iunii a. 1983.': the Pope's homily at the rite. vatican.va files it among the homilies: 'Celebrazione mariana di ringraziamento e di implorazione a Katowice, 20 giugno 1983', hf_jp-ii_hom_19830620_katowice (https://www.vatican.va/content/john-paul-ii/it/homilies/1983/documents/hf_jp-ii_hom_19830620_katowice.html). The index's date is not the act's: ACTA_INDEX_CORRECTIONS '1983:959' (the June 1983 chain) dates it 1983-06-20. A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1983:984': {
    indexLine: "» » » Cracoviae, ob decretos Dei Servis Raphaeli Kalinowski et Al­ berto Chmielowski, Beatorum caelitum honores .... 984",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 984 of AAS-75-1983-I-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 20-21 'Cracoviae, ob decretos Dei Servis Raphaeli Kalinowski et Alberto Chmie- / lowski, Beatorum caelitum honores.*' and the text, ll. 23-26 'Niech będzie pochwalony Jezus Chrystus! / 1. « Pan jest moim pasterzem »... / Umiłowani moi Rodacy! / Pragnę dziś wspólnie z Wami oddać chwałę Panu'; l. 46 '* Die 22 m. Iunii a. 1983.': the Pope's homily at the rite. vatican.va files it among the homilies: 'Solenne beatificazione di Padre Raffaele Kalinowski e di Fratel Alberto Chmielowski a Cracovia, 22 giugno 1983', hf_jp-ii_hom_19830622_beatificazione-kalinowski-chmielowski (https://www.vatican.va/content/john-paul-ii/it/homilies/1983/documents/hf_jp-ii_hom_19830622_beatificazione-kalinowski-chmielowski.html). The index's date is not the act's: ACTA_INDEX_CORRECTIONS '1983:984' (the June 1983 chain) dates it 1983-06-22. A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1983:992': {
    indexLine: "» » » Extra Cracoviam in suburbio « Nowa Huta », occasione oblata dedicationis novi templi Deo O.M. in honorem S. Maxi­ miliani Kolbe 992",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 992 of AAS-75-1983-I-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 19-20 'Extra Cracoviam in suburbio « Nowa Huta », occasione oblata dedica- / tionis novi templi Deo O. M. in honorem S. Maximiliani Kolbe.*' and the text, l. 25 'Powtarzam te słowa za pierwszym czytaniem liturgii poświęcenia'; l. 41 '* Die 22 m. Iunii a. 1983.': the Pope's homily at the rite. vatican.va files it among the homilies: 'Consacrazione della nuova chiesa a Mistrzejowice a Nowa Huta, 22 giugno 1983', hf_jp-ii_hom_19830622_nowa-huta (https://www.vatican.va/content/john-paul-ii/it/homilies/1983/documents/hf_jp-ii_hom_19830622_nowa-huta.html). The index's date is not the act's: ACTA_INDEX_CORRECTIONS '1983:992' (the June 1983 chain) dates it 1983-06-22. A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1985:397': {
    indexLine: "» » » Marianopoli, ob decretos Ven. Servae Dei Leoniae Paradis Beatorum caelitum honores 397",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 397 of AAS-77-1985-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 12-13 'Marianopoli, ob decretos Ven. Servae Dei Leoniae Paradis Beatorum / caelitum honores.*' and the text, ll. 15-16 'Frères et Sœurs bien-aimés dans le Christ, / Je suis heureux d'être aujourd'hui chez vous, à Montréal'; l. 36 '* Die 11 m. Septembris a. 1984.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19840911_beatificazione-suor-paradis (https://www.vatican.va/content/john-paul-ii/it/homilies/1984/documents/hf_jp-ii_hom_19840911_beatificazione-suor-paradis.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1986:37': {
    indexLine: "» » 10 Abidiani, occasione oblata dedicationis novae ecclesiae cathe­ dralis 37",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 37 of AAS-78-1986-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 16-17 'Abidiani, occasione oblata dedicationis novi cathedralis templi sub titulo / Dominae Nostrae ab Africa.*' and the text, ll. 19-20 '1. « Les vrais adorateurs adoreront le Père en esprit et en vérité ». / Une femme de Samarie interroge Jésus'; l. 37 '* Die 10 m. Augusti a. 1985.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19850810_cattedrale-abidjan (https://www.vatican.va/content/john-paul-ii/it/homilies/1985/documents/hf_jp-ii_hom_19850810_cattedrale-abidjan.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1986:71': {
    indexLine: "» » 15 Kinsasae, ob decretos Mariae Clementinae, in saeculo Nengapeta A. Anwarite, Beatorum caelitum honores ...... 71",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 71 of AAS-78-1986-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 11-13 'Kinsasae ob decretos S. D. Mariae Clementinae, religiosae professae / Instituti a Sacra Familia, in saeculo Nengapeta A. Anwarite, Beatorum / caelitum honores.*' and the text, ll. 15-17 '1. Aujourd'hui, l'Eglise regarde les cieux ouverts … Nous célébrons l'Assomption de Marie'; l. 45 '* Die 15 m. Augusti a. 1985.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19850815_beatificazione-kinshasa (https://www.vatican.va/content/john-paul-ii/it/homilies/1985/documents/hf_jp-ii_hom_19850815_beatificazione-kinshasa.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1986:83': {
    indexLine: "» » 18 Nairobiae, exeunte XLIII Eucharistico ab omnibus nationibus conventu . . . . . . . . . . . . . ..... 83",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 83 of AAS-78-1986-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 12-13 'Nairobiae, exeunte XLIII Eucharistico ab omnibus nationibus conventu, / habita.*' and the text, ll. 15-16 '\"Unless a grain of wheat falls on the ground and dies, / it remains only a single grain ; but if it dies, it yields a rieh harvest\"'; l. 43 '* Die 18 m. Augusti a. 1985.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19850818_congresso-eucaristico (https://www.vatican.va/content/john-paul-ii/it/homilies/1985/documents/hf_jp-ii_hom_19850818_congresso-eucaristico.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1987:80': {
    indexLine: "» » 5 Medellii, in collatione sacri Ordinis presbyteratus .... 80",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 80 of AAS-79-1987-ocr.pdf, pdftotext, read 2026-12-26) prints l. 23 'Medellii, in collatione sacri Ordinis presbyteratus habita.*' and the text, ll. 25-29 'Queridos hermanos en el sacerdocio de Cristo: / « No os llamo ya siervos... » / Durante la celebración de la última Cena Jesucristo pronunció'; l. 56 '* Die 5 m. Iulii a. 1986.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19860705_medellin (https://www.vatican.va/content/john-paul-ii/it/homilies/1986/documents/hf_jp-ii_hom_19860705_medellin.html) (vatican.va's title calls the ordinations episcopal; the store's head and text, l. 25 'Queridos hermanos en el sacerdocio de Cristo:', priestly). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1987:301': {
    indexLine: "» » » Lugduni, ob decretos Antonio Chevrier Beatorum honores . 301",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 301 of AAS-79-1987-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 9-10 'Lugduni, ob decretos Dei servo Antonio Chevrier Beatorum caelitum / honores.*' and the text, ll. 12-14 '1. Père, Seigneur du ciel et de la terre, je proclame ta louange … / Ces paroles ont été prononcées pour la première fois par Jésus'; l. 46 '* Die 4 m. Octobris a. 1986.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19861004_beatificazione-lione-francia (https://www.vatican.va/content/john-paul-ii/it/homilies/1986/documents/hf_jp-ii_hom_19861004_beatificazione-lione-francia.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1988:163': {
    indexLine: "» » » Iacobopoli, ob decretos Teresiae de los Andes Beatorum honores 163",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 163 of AAS-80-1988-ocr.pdf, pdftotext, read 2026-12-26) prints l. 34 'Iacopoli, ob decretos Ven. Servae Dei Teresiae ex Andis Beatorum caelitum honores.*' and the text, ll. 39-40 'Estas palabras de San Pablo … resuenan con tonos nuevos en esta celebración eucaristica'; l. 49 '* Die 3 m. Aprilis a. 1987.': the Pope's homily at the rite. vatican.va files it among the homilies: 'Messa per la beatificazione di Suor Teresa de los Andes (Cile), 3 aprile 1987', hf_jp-ii_hom_19870403_beatificazione-suor-teresa (https://www.vatican.va/content/john-paul-ii/it/homilies/1987/documents/hf_jp-ii_hom_19870403_beatificazione-suor-teresa.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1988:206': {
    indexLine: "» » 10 Bonaëropoli, in collatione Presbyteratus Ordinis 206",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 206 of AAS-80-1988-ocr.pdf, pdftotext, read 2026-12-26) prints l. 32 'Bonaeropoli, in collatione sacri Ordinis presbyteratus habita.*' and the text, ll. 34-36 '« Familias de los pueblos, aclamad al Señor, … » / 1. La liturgia que estamos celebrando hoy, amadísimos en el Señor'; l. 58 '* Die 10 m. Aprilis a. 1987.': the Pope's homily at the rite. vatican.va files it among the homilies: 'Messa per i consacrati e gli operatori della pastorale a Buenos Aires (Argentina)', 10 aprile 1987, hf_jp-ii_hom_19870410_messa-buenos-aires (https://www.vatican.va/content/john-paul-ii/it/homilies/1987/documents/hf_jp-ii_hom_19870410_messa-buenos-aires.html): the same text, its epigraph 'Familias de los pueblos, aclamad al Señor', its opening 'La liturgia que estamos celebrando hoy, amadísimos en el Señor' and 'Somos totalmente suyos por la ordenación sacerdotal' (the Spanish page, read 2026-12-26), where the store heads it an ordination of priests. A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1988:297': {
    indexLine: "» Mai. 1 Coloniae Agrippinae, ob decretos Editae Stein Beatorum ho­ nores 297",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 297 of AAS-80-1988-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 32-33 'Coloniae Agrippinae, ob decretos Servae Dei Edithae Stein Beatorum / caelitum honores.*' and the text, ll. 35-39 '»Selig sind, die aus der großen Bedrängnis kommen …« / 1. Unter diesen seligen Männern und Frauen grüßen wir heute'; l. 45 '* Die 1 m. Maii a. 1987.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19870501_messa-stadio-koln (https://www.vatican.va/content/john-paul-ii/it/homilies/1987/documents/hf_jp-ii_hom_19870501_messa-stadio-koln.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1988:319': {
    indexLine: "» » 3 Monachii, ob decretos Ruperto Mayer Beatorum honores . . 319",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 319 of AAS-80-1988-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 5-6 'Monachii, ob decretos Servo Dei Ruperto Mayer Beatorum caelitum / honores.*' and the text, l. 14 'Verehrte Mitbrüder, liebe Brüder und Schwestern !'; l. 43 '• Die 3 m. Maii a. 1987.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19870503_messa-monaco (https://www.vatican.va/content/john-paul-ii/it/homilies/1987/documents/hf_jp-ii_hom_19870503_messa-monaco.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1988:405': {
    indexLine: "» » » Lublini, in collatione Presbyteralis Ordinis 405",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 405 of AAS-80-1988-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 32-33 'Lublini, in collatione Sacri Ordinis Presbyteralis sub diu in regione / « Czuby » habita.*' and the text, ll. 35-36 '1. « Nazwałem was przyjaciółmi)).' / Dzisiaj na szlaku mojego pielgrzymowania w Ojczyźnie znajduje'; l. 40 '* Die 9 m. Iunii a. 1987.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19870609_ordinaz-sacerdotali (https://www.vatican.va/content/john-paul-ii/it/homilies/1987/documents/hf_jp-ii_hom_19870609_ordinaz-sacerdotali.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1988:412': {
    indexLine: "» » 10 Tarnoviae, ob decretos Carolinae Kózka Beatorum, honores . . 412",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 412 of AAS-80-1988-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 7-8 'Tarnoviae, ob decretos Servae Dei Carolinae Kózka Beatorum caelitum / honores, praesertim agricolis adstantibus, habita.*' and the text, ll. 10-11 '1. « Błogosławieni jesteście ». / Wysłuchaliśmy Chrystusowych słów z Kazania na Górze.'; l. 58 '* Die 10 m. Iunii a. 1987.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19870609_beatificaz-carolina-kozka (https://www.vatican.va/content/john-paul-ii/it/homilies/1987/documents/hf_jp-ii_hom_19870609_beatificaz-carolina-kozka.html). vatican.va's id carries 9 June 1987 (`19870609`), a day before the act; its page dates the homily 'Tarnów - Mercoledì, 10 giugno 1987' (read 2026-12-26). The AAS governs: the index (`» » 10 Tarnoviae …`) and the store's note (l. 58) agree on 10 June 1987 (issue #81). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1988:482': {
    indexLine: "» » 14 Varsaviae, ob decretos Michaeli Kozal Beatorum honores, exeun­ te Eucharistico ex universa Polonia conventu 482",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 482 of AAS-80-1988-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 7-9 'Varsaviae, in foro « Defilad », ob decretos Servo Dei Michaeli Kozal Bea- / torum caelitum honores, exeunte Eucharistico ex Universa Polonia con- / ventu habita.*' and the text, l. 11 'Zanim rozpocznę homilię, pragnę serdecznie powitać i pozdrowić'; l. 55 '* Die 14 m. Iunii a. 1987.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19870614_cong-eucar-polacco (https://www.vatican.va/content/john-paul-ii/it/homilies/1987/documents/hf_jp-ii_hom_19870614_cong-eucar-polacco.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1989:339': {
    indexLine: "» » 15 Maseri, ob decretos Iosepho Gérard Beatorum caelitum honores 339",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 339 of AAS-81-1989-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 5-6 'Maseri, ob decretos ven. Dei Servo Iosepho Gérard, Beatorum caelitum / honores.*' and the text, ll. 12-13 'Bear Brothers and Sisters in Christ, / 1. On the day after the feast of the Triumph of the Cross of Christ'; l. 50 '* Die 15 m. Septembris a. 1988.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19880915_maseru (https://www.vatican.va/content/john-paul-ii/it/homilies/1988/documents/hf_jp-ii_hom_19880915_maseru.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1989:1238': {
    indexLine: "» Mai. 2 Dionysiopoli Henoseos, ob decretos Ioanni B. Rousseau (fratri Scubilioni) Beatorum honores 1238",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 1238 of AAS-81-1989-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 5-7 'Dionysiopoli Henoseos, ob decretos Dei Servo Ioanni Bernardo Rousseau, / qui ab autochtonis Frater Scubilion appellatur, Beatorum caelitum ho- / nores.*' and the text, ll. 9-10 '1. « Vous êtes le sel de la terre ! Vous êtes la lumière du monde ! » Dans l'Evangile de saint Matthieu'; l. 45 '• Die 2 m. Mali a. 1989.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19890502_saint-denis (https://www.vatican.va/content/john-paul-ii/it/homilies/1989/documents/hf_jp-ii_hom_19890502_saint-denis.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1990:157': {
    indexLine: "1989 Oct. 8 Seuli, exeunte XLIV Eucharistico ab omnibus nationibus conventu 157",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 157 of AAS-82-1990-ocr.pdf, pdftotext, read 2026-12-26) prints l. 7 'Seuli, exeunte XLIV Eucharistico ab omnibus nationibus conventu, habita.*' and the text, l. 56 'of celebrating this solemn Eucharist at the closing of the Forty-fourth'; l. 82 '* Die 8 m. Octobris a. 1989.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19891008_chiusura-congresso (https://www.vatican.va/content/john-paul-ii/it/homilies/1989/documents/hf_jp-ii_hom_19891008_chiusura-congresso.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1990:1401': {
    indexLine: "1990 Mai. 6 Mexicopoli, ob decretos nonnullis Servis Dei Beatorum ho­ nores 1401",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 1401 of AAS-82-1990-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 30-32 'Mexicopoli, ob decretos Dei Servis Ioanni Didaco, confessori, Christo- / phoro, Antonio et Ioanni Tlaxcalensibus pueris martyribus, necnon Io- / sepho Mariae de Yermo …' and the text, l. 65 'sita pastoral a México desde este lugar sagrado'; l. 71 '* Die 6 m. Maii a. 1990': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19900506_citta-del-messico (https://www.vatican.va/content/john-paul-ii/it/homilies/1990/documents/hf_jp-ii_hom_19900506_citta-del-messico.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1992:356': {
    indexLine: "1991 Iun. 2 Intra fines dioecesis Premisliensis habita ob decretos Dei servo Iosepho Sebastiano Pelczar Beatorum caelitum honores . . 356",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 356 of AAS-84-1992-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 20-21 'Intra fines dioecesis Premisliensis habita ob decretos Dei servo Iosepho Seba- / stiano Pelczar Beatorum caelitum honores.*' and the text, ll. 22-27 '1. « Nie każdy, który Mi mówi: \"Panie, Panie!\", wejdzie do królestwa niebieskiego … » / W dzisiejszym uroczystym dniu Kościół rzymski'; l. 41 '* Die 2 m. Iunii a. 1991.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19910601_messa-rzeszow (https://www.vatican.va/content/john-paul-ii/it/homilies/1991/documents/hf_jp-ii_hom_19910601_messa-rzeszow.html). vatican.va's id carries 1 June 1991 (`19910601`), a day before the act; its page dates the homily 'Chiesa del Sacro Cuore (Rzeszów) - Domenica, 2 giugno 1991' (read 2026-12-26). The AAS governs: the index (`1991 Iun. 2 …`) and the store's note (l. 41) agree on 2 June 1991 (issue #81). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1992:360': {
    indexLine: "» » 5 Intra fines dioecesis Bialostocensis habita, ob decretos Dei ser­ vae Boleslavae Lament Beatorum caelitum honores . . . 360",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 360 of AAS-84-1992-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 34-35 'Intra fines dioecesis Białostocensis habita, ob decretos Dei servae Boleslavae La- / ment Beatorum caelitum honores.*' and the text, ll. 36-37 '1. « Witaj Królowo, Matko Miłosierdzia! » / Miasto Białystok oddalone jest prawie 200 km od Ostrej Bramy.'; l. 61 '* Die 5 m. Iunii a. 1991.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19910605_beatificazione-bialystok (https://www.vatican.va/content/john-paul-ii/it/homilies/1991/documents/hf_jp-ii_hom_19910605_beatificazione-bialystok.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1992:376': {
    indexLine: "» » 9 Varsaviae, ob decretos Dei servo Raphaeli Chylinski Beatorum caelitum honores 376",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 376 of AAS-84-1992-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 22-23 'Varsaviae, ob decretos Dei servo Raphaeli Chyliński Beatorum caelitum / honores.*' and the text, ll. 24-28 '1. « Będziesz miłował (...) ». / Na poprzednich etapach mojego pielgrzymowania po ziemi ojczystej'; l. 43 '* Die 9 m. Iunii a. 1991.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19910609_beatificazione-varsavia (https://www.vatican.va/content/john-paul-ii/it/homilies/1991/documents/hf_jp-ii_hom_19910609_beatificazione-varsavia.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1992:609': {
    indexLine: "1991 Oct. 13 Natali in Brasilia, exeunte XII conventu Eucharistico .... 609",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 609 of AAS-84-1992-ocr.pdf, pdftotext, read 2026-12-26) prints l. 32 'Natali in Brasilia, exeunte XII conventu Eucharistico.*' and the text, ll. 33-38 '1. « Minha carne é verdadeiramente urna comida e meu sangue verda- / deramente urna bebida »- / Confesso junto a todos vós, caros irmäos e irmäs'; l. 39 '* Die 13 m. Octobris a. 1991.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19911013_congresso-eucaristico (https://www.vatican.va/content/john-paul-ii/it/homilies/1991/documents/hf_jp-ii_hom_19911013_congresso-eucaristico.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1992:629': {
    indexLine: "» » 18 Florianopoli ob decretos Dei servae Paulinae a Sacro Corde Iesu Beatorum caelitum honores 629",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 629 of AAS-84-1992-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 28-29 'Florianopoli ob decretos Dei servae Paulinae a Sacro Corde Iesu Beatorum cae- / litum honores.*' and the text, ll. 30-33 '1. « Quando aparecer Cristo, que é a vossa vida … » / Minha alegría no dia de hoje, queridos irmäos e irmäs de Florianópolis e / de Santa Catarina, tem um motivo todo especial: a beatifìcacao da Madre'; l. 41 '* Die 18 m. Octobris a 1991.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19911018_florianopolis (https://www.vatican.va/content/john-paul-ii/it/homilies/1991/documents/hf_jp-ii_hom_19911018_florianopolis.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1992:873': {
    indexLine: "1991 Aug. 13 Cracoviae, ob decretos Dei servae Angelae Salawa Beatorum caelitum honores 873",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 873 of AAS-84-1992-ocr.pdf, pdftotext, read 2026-12-26) prints l. 34 'Cracoviae, ob decretos Dei servae Angelae Salawa Beatorum caelitum honores.*' and the text, ll. 35-36 '« Otrzymaliście ducha przybrania za synów ». / Panie prezydencie Rzeczypospolitej'; l. 39 '* Die 13 m. Augusti a. 1991.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19910813_beatificazione-salawa (https://www.vatican.va/content/john-paul-ii/it/homilies/1991/documents/hf_jp-ii_hom_19910813_beatificazione-salawa.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1993:171': {
    indexLine: "» » 25 Konakriae, occasione oblata sacrorum Ordinum collationis habita 171",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 171 of AAS-85-1993-ocr.pdf, pdftotext, read 2026-12-26) prints l. 5 'Konakriae, occasione oblata sacrorum Ordinum collationis habita.*' and the text, ll. 6-10 '1. « Le Seigneur... m'a envoyé »- / Quand Jésus avait trente ans, il est entré un jour de sabbat dans la'; l. 52 '* Die 25 m. Februarii a. 1992.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19920225_stadio-conakry (https://www.vatican.va/content/john-paul-ii/it/homilies/1992/documents/hf_jp-ii_hom_19920225_stadio-conakry.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1993:795': {
    indexLine: "1992 Oct. 11 Sancti Dominici, ob decretos beato Ezechieli Moreno Sanctorum caelitum honores 795",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 795 of AAS-85-1993-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 46-47 'Sancti Dominici, ob decretos beato Ezechieli Moreno Sanctorum caelitum / honores.*' and the text, ll. 48-49 '« Levántate y resplandece, pues ha llegado tu luz » / 1. La conmemoración del V Centenario del comienzo de la evangelización del Nuevo Mundo'; l. 50 '* Die 11 m. Octobris a. 1992.': the Pope's homily at the rite. vatican.va files it among the homilies: hf_jp-ii_hom_19921011_v-centenario (https://www.vatican.va/content/john-paul-ii/it/homilies/1992/documents/hf_jp-ii_hom_19921011_v-centenario.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1994:265': {
    indexLine: "1993 Iun. 13 Hispali, exeunte Eucharistico coetu ab omnibus nationibus . . 265",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 265 of AAS-86-1994-ocr.pdf, pdftotext, read 2026-12-26) prints l. 19 'Hispali, exeunte Eucharistico coetu ab omnibus nationibus.*' and the text, ll. 20-24 '1. ¡Alabado sea el Santísimo Sacramento del Altar! … congregados en torno a este altar, / que es hoy como el corazón de toda la Iglesia: Statio orbis'; l. 37 '* Die 13 m. Iunii a. 1993': the Pope's homily at the rite. vatican.va files it among the homilies: 'Santa Messa per la conclusione del XLV Congresso Eucaristico Internazionale nel «Campo de Feria» di Siviglia, 13 giugno 1993', hf_jp-ii_hom_19930613_statio-orbis (https://www.vatican.va/content/john-paul-ii/es/homilies/1993/documents/hf_jp-ii_hom_19930613_statio-orbis.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1994:281': {
    indexLine: "» » 16 Matriti, ob decretos beato Henrico de Osso et Cervello Sancto­ rum caelitum honores 281",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 281 of AAS-86-1994-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 15-16 'Matriti, ob decretos beato Henrico de Osso et Cervello, Sanctorum caelitum / honores.*' and the text, ll. 17-20 '1. « Vosotros sois la sal de la tierra … » / Estas palabras del Señor resuenan … cada vez que la Iglesia se reúne para celebrar el don de la santidad'; l. 42 '* Die 16 m. Iunii a. 1993.': the Pope's homily at the rite. vatican.va files it among the homilies: 'Canonizzazione del sacerdote spagnolo Enrique de Ossó y Cervelló nella «Plaza de Colón» a Madrid, 16 giugno 1993', hf_jp-ii_hom_19930616_canonizzazione-madrid (https://www.vatican.va/content/john-paul-ii/it/homilies/1993/documents/hf_jp-ii_hom_19930616_canonizzazione-madrid.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '2006:712': {
    indexLine: "» » » Vesperarum celebratione in cathedrali templo Monacensi . 712",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (ottobre-2006.pdf (AAS 98 (2006), the October fascicle), p. 712, read 2026-12-26) prints ll. 928-930 (pdftotext -layout of the whole fascicle; l. 918 the running head '712 Acta Apostolicae Sedis – Commentarium Officiale') 'II / Vesperarum celebratione in cathedrali templo Monacensi.*' and the text, ll. 933-939 'Liebe Kommunionkinder! / Liebe Eltern und Erzieher! / Liebe Schwestern und Brüder! / Die Lesung, die wir jetzt gerade gehört haben, ist dem letzten Buch der / neutestamentlichen Schriften, der sogenannten Offenbarung des Johannes / entnommen'; l. 960 '* Die 10 Septembris 2006.': the Pope's homily at the rite. vatican.va files it among the homilies: 'Celebrazione dei Vespri nella Cattedrale di München, 10 settembre 2006', hf_ben-xvi_hom_20060910_vespers-munich (https://www.vatican.va/content/benedict-xvi/it/homilies/2006/documents/hf_ben-xvi_hom_20060910_vespers-munich.html). A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1984:976': {
    indexLine: "» » 5 Taeguae, in collatione sacri ordinis Presbyteralis habita . . . 976",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 976 of AAS-76-1984-ocr.pdf, pdftotext, read 2026-12-26) prints l. 13 'Taeguae, in collatione sacri ordinis Presbyteralis habita.*' and the text, ll. 15-18 'Dear brothers and sisters in Christ, / Dear young men who are receiving the priesthood in this / impressile assembly of faith and fervent prayer, / 1. Here, this morning, in Taegu'; l. 48 '* Die 5 m. Maii a. 1984.': the Pope's homily at the rite. vatican.va files it among the homilies: 'Santa Messa con Ordinazioni Sacerdotali a Taegu', hf_jp-ii_hom_19840505_messa-taegu (https://www.vatican.va/content/john-paul-ii/it/homilies/1984/documents/hf_jp-ii_hom_19840505_messa-taegu.html). The parser dates it from the journey's first index line, which prints a date and a page but no words (index.ts `WORDLESS_DATED_RE`): 1984-05-05, the act's own date. A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1984:990': {
    indexLine: "» » » Seuli, ob decretos Coreanis martyribus Sanctorum caelitum ho- 990",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 990 of AAS-76-1984-ocr.pdf, pdftotext, read 2026-12-26) prints l. 5 'Seuli, ob decretos Coreanis martyribus Sanctorum caelitum honores.*' and the text, ll. 7-9 '\"Was it not necessary that the Ohrist should suffer these things / and enter into his glory\"? / 1. These words, taken from today's Gospel'; l. 47 '* Die 6 m. Maii a. 1984.': the Pope's homily at the rite. vatican.va files it among the homilies: 'Santa Messa per la Canonizzazione di 103 martiri coreani', hf_jp-ii_hom_19840506_martiri-coreani (https://www.vatican.va/content/john-paul-ii/it/homilies/1984/documents/hf_jp-ii_hom_19840506_martiri-coreani.html). The parser dates it from the journey's first index line, which prints a date and a page but no words (index.ts `WORDLESS_DATED_RE`): 1984-05-06, the act's own date. A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  '1988:1603': {
    indexLine: "» » 16 Assumptionopoli, ob decretos Rocho González et sociis Sancto- 1603",
    genre: 'homily',
    evidence: "The *Itinera Apostolica* line names the rite, not the act (the journeys' class rule holds it as rite-only). The store (PDF page 1603 of AAS-80-1988-ocr.pdf, pdftotext, read 2026-12-26) prints ll. 5-6 'Assumptionopoli, ob decretos Ven. Dei Servis Rocho González et Sociis / eius, Sanctorum caelitum honores.*' and the text, ll. 8-12 '« j Señor, dueño nuestro, / qué admirable es tu nombre / en toda la tierra ! » / 1. Hoy, amadísimos hermanos y hermanas de Asunción'; l. 42 '* Die 16 m. Maii a. 1988.': the Pope's homily at the rite. vatican.va files it among the homilies: 'Canonizzazione di Padre Rocco González, Alfonso Rodríguez e Juan del Castillo nel Campo «Ñu Guazú» di Asunción (Paraguay)', hf_jp-ii_hom_19880516_asuncion (https://www.vatican.va/content/john-paul-ii/it/homilies/1988/documents/hf_jp-ii_hom_19880516_asuncion.html). The parser dates it from the journey's first index line, which prints a date and a page but no words (index.ts `WORDLESS_DATED_RE`): 1988-05-16, the act's own date. A homily (owner, 2026-12-26, the rite-only journeys lines: 'If they are homilies yes').",
  },
  // The Angelus genre (owner, 2026-12-27): the Angelus and Regina Caeli addresses, filed under *Allocutiones*, the journeys or *Homiliae*.
  '1962:859': {
    indexLine: "» » 28 Ad Christifideles in Petriano foro die dominica adstantes, hora meridiana, post recitatas «angelicae salutationis» preces . . 859",
    genre: 'angelus',
    evidence: "aas-54-1962.txt l. 606, under l. 462 'XIV - ALLOCUTIONES': 'Ad Christifideles in Petriano foro die dominica adstantes, hora meridiana, post recitatas «angelicae salutationis» preces . . 859' -- the Sunday address at noon after the Angelus. vatican.va files it on John XXIII's angelus shelf: 'Angelus, 28 ottobre 1962, Solennità di Cristo Re' (https://www.vatican.va/content/john-xxiii/it/angelus/documents/hf_j-xxiii_ang_19621028.html, read 2026-12-27)." + ' ' + ANGELUS_RULING,
  },
  '1963:48': {
    indexLine: "» » 25 Die Nativitatis Domini Iesu Christi, adstantibus in foro S. Petri, post recitatas « angelicae salutationis » preces 48",
    genre: 'angelus',
    evidence: "aas-55-1963.txt ll. 451-452, under l. 436 'XI - ALLOCUTIONES': 'Die Nativitatis Domini Iesu Christi, adstantibus in foro S. Petri, / post recitatas « angelicae salutationis » preces 48' -- the Christmas address after the Angelus. vatican.va files it on John XXIII's angelus shelf: 'Angelus, 25 dicembre 1962' (https://www.vatican.va/content/john-xxiii/it/angelus/documents/hf_j-xxiii_ang_19621225_natale.html, read 2026-12-27)." + ' ' + ANGELUS_RULING,
  },
  '1979:1028': {
    indexLine: "In summo monte v. « Marmolada » allocutio, ante recitatas preces « Angelus Domini » 1028",
    genre: 'angelus',
    evidence: "aas-71-1979.txt ll. 559-560, under l. 522 'XIV - ITINERA APOSTOLICA': 'In summo monte v. « Marmolada » allocutio, ante recitatas / preces « Angelus Domini » 1028' -- the address before the Angelus. vatican.va files it on John Paul II's angelus shelf: 'Angelus, 26 agosto 1979, Marmolada (Belluno)' (https://www.vatican.va/content/john-paul-ii/it/angelus/1979/documents/hf_jp-ii_ang_19790826.html, read 2026-12-27)." + ' ' + ANGELUS_RULING,
  },
  '2009:524': {
    indexLine: "» » » In recitatione antiphonae « Regina Caeli » in Cenaculo . . 524",
    genre: 'angelus',
    evidence: "aas-indice-2009.txt l. 463, under l. 404 'XI – ALLOCUTIONES': 'In recitatione antiphonae « Regina Caeli » in Cenaculo . . 524' -- the Regina Caeli of Eastertide. vatican.va files it on Benedict XVI's angelus shelf: 'Regina Cæli, 12 May 2009 - Jerusalem (Holy Land)' (https://www.vatican.va/content/benedict-xvi/en/angelus/2009/documents/hf_ben-xvi_reg_20090512_gerusalemme.html, read 2026-12-27)." + ' ' + ANGELUS_RULING,
  },
  '2012:40': {
    indexLine: "2012 Ian. 6 In publica precationis «Angelus» recitatione, nuntius de Con - sistorii celebratione ad novos Cardinales creandos . . . 40",
    genre: 'angelus',
    evidence: "aas-indice-2012.txt ll. 313-314, under l. 305 'VII – ALLOCUTIONES': '2012 Ian. 6 In publica precationis «Angelus» recitatione, nuntius de Con - / sistorii celebratione ad novos Cardinales creandos . . . 40' -- the Epiphany Angelus, at which the Pope announced the consistory. vatican.va files it on Benedict XVI's angelus shelf: 'Angelus, 6 January 2012, Solemnity of the Epiphany of the Lord' (https://www.vatican.va/content/benedict-xvi/en/angelus/2012/documents/hf_ben-xvi_ang_20120106_epifania.html, read 2026-12-27)." + ' ' + ANGELUS_RULING,
  },
  '2016:228': {
    indexLine: "Iter Apostolicum in Mexicum: Dum Summus Pontifex in urbe Ecatepec salutationem Angelicam recitat. . . . . . . 228",
    genre: 'angelus',
    evidence: "aas-indice-2016.txt ll. 346-347, under l. 312 'X – HOMILIAE': 'Iter Apostolicum in Mexicum: Dum Summus Pontifex in urbe / Ecatepec salutationem Angelicam recitat. . . . . . . . 228'; the journey's list, l. 781, 'Dies 14 Hom. dum in urbe Ecatepec salutationem Angelicam recitat . . . 228'. The index files it under *Homiliae*, but its words name the Angelus as the act, and vatican.va files it on Francis's angelus shelf: 'Angelus, 14 February 2016, Mexico' (https://www.vatican.va/content/francesco/en/angelus/2016/documents/papa-francesco_angelus-messico_20160214.html, read 2026-12-27). It moves with the others: the owner made the genre for these acts." + ' ' + ANGELUS_RULING,
  },
  '2017:1082': {
    indexLine: "Carthagine Columbiae, Oratio « Angelus » apud ecclesiam Sancti Petri Claver atque visitatio apud Domum Sanc- tuarium Sancti Petri Claver",
    genre: 'angelus',
    evidence: "aas-indice-2017.txt ll. 512-514, under l. 381 'IX – ALLOCUTIONES': 'Carthagine Columbiae, Oratio « Angelus » apud ecclesiam / Sancti Petri Claver atque visitatio apud Domum Sanc- / tuarium Sancti Petri Claver . . . 1082'; the journeys' twin of the line (l. 724, 'Oratio « Angelus » apud ecclesiam Sancti Petri Claver') stays held as listed-twice: the row quotes the *Allocutiones* line, which createAsRow (address.ts) reads. The Angelus at the church of St Peter Claver, with the visit to his house after it. vatican.va files it on Francis's angelus shelf: 'Apostolic Journey to Colombia: Angelus, 10 September 2017, Cartagena de Indias (Colombia)' (https://www.vatican.va/content/francesco/en/angelus/2017/documents/papa-francesco_angelus-colombia_20170910.html, read 2026-12-27)." + ' ' + ANGELUS_RULING,
  },
  '2023:904': {
    indexLine: "6 » » Salutatio Angelica (apud Hortos Tagi, Olisipone) . . . . . 904",
    genre: 'angelus',
    evidence: "aas-indice-2023.txt l. 617, under l. 464 'XI – ALLOCUTIONES': 'Salutatio Angelica (apud Hortos Tagi, Olisipone) . . . . . 904'; the journey's list, l. 845, 'Dies 6. All. in Salutatione Angelica (apud Hortos Tagi, Olisipone) . . . . . 904'. The Angelus at the close of the World Youth Day. vatican.va files it on Francis's angelus shelf: 'Apostolic Journey to Portugal: Angelus at \"Parque Tejo\", 6 August 2023' (https://www.vatican.va/content/francesco/en/angelus/2023/documents/20230806-portogallo-angelus.html, read 2026-12-27)." + ' ' + ANGELUS_RULING,
  },
  // The owner's second rulings (PR #86, 2026-12-27): the act's own text shows the Angelus, whatever the shelf.
  '2017:1102': {
    indexLine: "Summus Pontifex convenit operarios, opere carentes, Delgatos v. Unindustria, opificum Collegia, v. Confcoo- perative et Legacoop, et recitat orationem « Angelus » in Platea Maiore Bononiae",
    genre: 'angelus',
    evidence: "aas-indice-2017.txt ll. 736-739, under the journeys' heading, the day's lines opening at l. 730 ('1 Oct. 2017 Beatissimus Pater cives convenit Caesenae'): 'Summus Pontifex convenit operarios, opere carentes, / Delgatos v. Unindustria, opificum Collegia, v. Confcoo- / perative et Legacoop, et recitat orationem « Angelus » in / Platea Maiore Bononiae . . . 1102'. The class rule holds the line as other-kind (itineraClass: *Angelus*); the row creates it, the line and the page naming the Angelus as the act. The store (acta-ottobre2017.pdf, AAS 109 (2017), the October fascicle, pdftotext -layout of the whole fascicle, read 2026-12-27) prints at p. 1102 ll. 4884-4887 'IV / Summus Pontifex convenit operarios, opere carentes, Delgatos v. Unindustria, / opificum Collegia, v. Confcooperative et Legacoop, et recitat orationem « An- / gelus » in Platea Maiore Bononiae.*', at p. 1103 l. 4918 '* Die 1 Octobris 2017.', and closes ll. 4948-4951 'A Lei, così venerata da tutti i bolognesi, ci rivolgiamo ora con la preghiera / dell’Angelus. / Angelus domini...'. vatican.va files it on Francis's angelus shelf: 'Angelus, 1 October 2017, Bologna' (https://www.vatican.va/content/francesco/en/angelus/2017/documents/papa-francesco_angelus-bologna_20171001.html, read 2026-12-27). No record of the day stands on the page (the day's other acts are at pp. 1090, 1094, 1099, 1105, 1114 and 1118). The owner's ruling (PR #86): 'create it as `angelus`'." + ' ' + ANGELUS_RULING,
  },
  '2019:558': {
    indexLine: "25 » » In occasione itineris Summi Pontificis in Lauretum . . . . 558",
    genre: 'angelus',
    evidence: "aas-indice-2019.txt l. 617, under *Allocutiones*: 'In occasione itineris Summi Pontificis in Lauretum . . . . 558'; the visits' list, ll. 936-937, 'Visitatio die 25 Martii ad Sanctuarium Lauretanum: / Occasione occursus cum fidelibus in Salutatione Angelica . . . 558'. The store (acta-aprile2019.pdf, AAS 111 (2019), the April fascicle, pdftotext -layout of the whole fascicle, read 2026-12-27) prints at p. 558 ll. 6795-6796 'V / In occasione itineris Summi Pontificis in Lauretum.*', l. 6829 '* Die 25 Martii 2019.', and closes at p. 561 ll. 6946-6947 'Con queste intenzioni, ora ci uniamo insieme nella preghiera dell’An- / gelus.' vatican.va files it on the speeches shelf, 'Visit to Loreto: Meeting with the faithful (25 March 2019)' (https://www.vatican.va/content/francesco/en/speeches/2019/march/documents/papa-francesco_20190325_visita-loreto.html, read 2026-12-27), and not on the angelus shelf: the act's text decides (the owner's ruling, PR #86)." + ' ' + ANGELUS_RULING,
  },
  '2022:1423': {
    indexLine: "Occursus Precis et Salutatio Angelica cum Episcopis, Sacer - dotibus, Viris et Mulieribus Consecratis",
    genre: 'angelus',
    evidence: "aas-indice-2022.txt ll. 606-609, under *Allocutiones*: 'Occursus Precis et Salutatio Angelica cum Episcopis, Sacer - / dotibus, Viris et Mulieribus Consecratis, Seminarii Tiro- / nibus et Operatoribus Pastoralibus (in ecclesia Sacratis - / simi Cordis, Manamae) . . . 1423'; the journey's list, l. 811, 'Dies 6. All. in Occursu Precis et Salutationis Angelicae cum Episcopis'. The store (acta-novembre2022.pdf, AAS 114 (2022), the November fascicle, pdftotext -layout of the whole fascicle, read 2026-12-27) prints at p. 1423 ll. 3499-3502 'VII / Occursus Precis et Salutatio Angelica cum Episcopis, Sacerdotibus, Viris et / Mulieribus Consecratis, Seminarii Tironibus et Operatoribus Pastoralibus (in / ecclesia Sacratissimi Cordis, Manamae).*' and l. 3533 '* Die 6 Novembris 2022.': the prayer meeting that closes with the Angelus, *Salutatio Angelica* being the Latin name of the Angelus devotion (the owner, PR #86). The act closes, at p. 1428 ll. 3721-3724, by turning to the Marian prayer: 'Ed ora invochiamo l’intercessione materna della Vergine Maria, / che sono felice di venerare come Nostra Signora d’Arabia. Ella ci aiuti a / lasciarci sempre guidare dallo Spirito Santo e ci mantenga gioiosi, uniti / nell’affetto e nella preghiera. Ci conto: non dimenticatevi di pregare per me.' (PDF pp. 97-102 hold printed pp. 1423-1428; the owner points to this close, PR #86). The Angelus's own words are not printed: the heading's *Salutatio Angelica* and this close show it. vatican.va files it on the speeches shelf only, 'Apostolic Journey to the Kingdom of Bahrain: Prayer Meeting and Angelus', headed 'Prayer meeting and Angelus with bishops, priests, consecrated persons, seminarians and pastoral workers' (https://www.vatican.va/content/francesco/en/speeches/2022/november/documents/20221106-chiesa-bahrain.html, read 2026-12-27): the act's text decides (the owner's ruling, PR #86)." + ' ' + ANGELUS_RULING,
  },
  // The journeys' lines the sub-heading rule reads as addresses whose text vatican.va files among the homilies (the owner's
  // ruling 2 of 2026-12-28: "check each text, and cross reference with the vatican.va shelving for evidence"). Each text was
  // read in the store: none names another kind of act; two name themselves a homily, the rest are silent or speak to the
  // Mass's readings or rite. Each row quotes the page and the vatican.va homily it matches (docs/superpowers/specs/
  // 2026-12-28-journeys-subheadings-design.md §9). The lines vatican.va files among the speeches stay addresses.
  '1980:424': {
    indexLine: "» » 3 Ad Christianos sponsos, Kinsasae in ecclesia Sancti Petri Ap. congregatos, habita: de charactere monogamico primi ma­ trimonii divinitus instituti 424",
    genre: 'homily',
    evidence: "AAS 72 (1980) p. 424 (AAS-72-1980-ocr.pdf, pdftotext, read 2026-12-28) prints 'Ad Christianos sponsos, Kinsasae in ecclesia Sancti Petri Ap. congregatos, habita: de charactere monogamico primi matrimonii divinitus instituti.* Chers époux chrétiens, pères et mères de famille, 1. …' and '* Die 3 m. Maii a. 1980.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '3 May 1980, Apostolic Journey to Africa, Mass for families' (https://www.vatican.va/content/john-paul-ii/fr/homilies/1980/documents/hf_jp-ii_hom_19800503_families-africa.html, read 2026-12-28), headed 'VOYAGE APOSTOLIQUE EN AFRIQUE (2-12 MAI 1980) MESSE POUR LES FAMILLES À KINSHASA HOMÉLIE DU SAINT-PÈRE JEAN-PAUL II Kinshasa (Zaïre) Samedi 3'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1980:448': {
    indexLine: "» » 4 Kinsasae habita: de episcoporum officiis in Christi Ecclesia . 448",
    genre: 'homily',
    evidence: "AAS 72 (1980) p. 448 (AAS-72-1980-ocr.pdf, pdftotext, read 2026-12-28) prints 'Kinsasae habita: de episcoporum officiis in Christi Ecclesia.* Chers Frères dans le Christ, En ce jour de grande joie, en cette circonstance solennelle, je m'adresse d'abord à vous qui allez recevoir …' and '* Die 4 m. Maii a. 1980.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '4 May 1980, Apostolic Journey to Africa, Episcopal Ordinations, Zaire' (https://www.vatican.va/content/john-paul-ii/fr/homilies/1980/documents/hf_jp-ii_hom_19800504_ordinazioni-zaire.html, read 2026-12-28), headed 'P È LERINAGE APOSTOLIQUE EN AFRIQUE (2-12 MAI 1980) HOMÉLIE DU SAINT-PÈRE JEAN-PAUL II À L'OCCASION DE L'ORDINATION'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1980:475': {
    indexLine: "» » 6 Kisanganiae, ante cathedrale templum B.M.V, a Rosario di­ catum, habita: agricolarum in humana consortione momen­ tum exprimitur 475",
    genre: 'homily',
    evidence: "AAS 72 (1980) p. 475 (AAS-72-1980-ocr.pdf, pdftotext, read 2026-12-28) prints 'Chers Frères et Sœurs, Chers Fils et Filles de l'Eglise, 1. Notre brève rencontre d'hier soir sur la place de cette cathédrale m'avait laissé entrevoir que vous seriez très nombreux à participer à …' and '* Die 6 m. Maii a. 1980.'. The text names no kind of act, but speaks within the Mass: '… de cette cathédrale m'avait laissé entrevoir que vous seriez très nombreux à participer à l'Eucharistie de ce matin. Merci de tout cœur ! Merci à vous, merci à tous ceux …'. vatican.va files it among the homilies: '6 May 1980, Apostolic Journey to Africa, Kisangani' (https://www.vatican.va/content/john-paul-ii/fr/homilies/1980/documents/hf_jp-ii_hom_19800506_kisangani-africa.html, read 2026-12-28), headed 'PÈLERINAGE APOSTOLIQUE EN AFRIQUE (2-12 MAI 1980) MESSE À KISANGANI HOMÉLIE DU SAINT-PÈRE JEAN-PAUL II Kisangani (Zaïre) Jeudi 6'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1980:488': {
    indexLine: "» » 7 Nairobiae, in magnis hortis v. d. TJhuru Park, habita: ad omnia in Christo instauranda Christifideles excitantur .... 488",
    genre: 'homily',
    evidence: "AAS 72 (1980) p. 488 (AAS-72-1980-ocr.pdf, pdftotext, read 2026-12-28) prints 'Nairobiae, in magnis hortis v. d. Uhuru Park, habita: ad omnia in Christo instauranda Christifideles excitantur.* Venerable Brothers in the Episcopate, Bear br other s and sisters in Christ, 1. We …' and '* Die 7 m. Maii a. 1980.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '7. Mai 1980, Apostolische Reise nach Afrika, Nairobi' (https://www.vatican.va/content/john-paul-ii/en/homilies/1980/documents/hf_jp-ii_hom_19800507_nairobi-africa.html, read 2026-12-28), headed 'APOSTOLIC JOURNEY TO AFRICA HOMILY OF JOHN PAUL II Nairobi (Kenya), 7 May'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1980:508': {
    indexLine: "» » 9 Ad Christianae doctrinae institutores Cumasiae in Gana habita : eorum munus pressius definitur 508",
    genre: 'homily',
    evidence: "AAS 72 (1980) p. 508 (AAS-72-1980-ocr.pdf, pdftotext, read 2026-12-28) prints 'Ad Christianae doctrinae institutores Cumasiae in Gana habita: eorum munus pressius definitur.* Bear brothers and sisters, 1. Today is a day of great joy, and I have looked forward to this day for a …' and '* Die 9 m. Maii a. 1980.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '9 May 1980, Apostolic Journey to Africa, Kumasi' (https://www.vatican.va/content/john-paul-ii/en/homilies/1980/documents/hf_jp-ii_hom_19800509_kumasi-africa.html, read 2026-12-28), headed 'APOSTOLIC JOURNEY TO AFRICA HOMILY OF JOHN PAUL II Kumasi (Ghana), 9 May'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1980:524': {
    indexLine: "» » 10 Vehemens Summi Pontificis incitamentum ad homines aquarum penuria afflictos sublevandos, in urbe Uagaduguensi ante cathedrale templum elatum 524",
    genre: 'homily',
    evidence: "AAS 72 (1980) p. 524 (AAS-72-1980-ocr.pdf, pdftotext, read 2026-12-28) prints 'Chers Frères et Sœurs dans le Christ, 1. (( Les pauvres et ceux qui sont dans le besoin cherchent de l'eau ... moi, dit le Seigneur, je les exaucerai... Je changerai le désert en étangs ... »- «L'eau …' and '* Die 10 m. Maii a. 1980.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '10 May 1980, Apostolic Journey to Africa, Ouagadougou' (https://www.vatican.va/content/john-paul-ii/fr/homilies/1980/documents/hf_jp-ii_hom_19800510_ouagadougou-africa.html, read 2026-12-28), headed 'VOYAGE APOSTOLIQUE EN AFRIQUE (2-12 MAI 1980) MESSE À OUAGADOUGOU HOMÉLIE DU PAPE JEAN-PAUL II Ouagadougou (Haute-Volta) Samedi 10'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1980:690': {
    indexLine: "» » » Lutetiae Parisiorum in area metropolitanae Basilicae habita: de Petri ministerio in Ecclesia 690",
    genre: 'homily',
    evidence: "AAS 72 (1980) p. 690 (AAS-72-1980-ocr.pdf, pdftotext, read 2026-12-28) prints 'Lutetiae Parisiorum in area metropolitanae Basilicae habita: de Petri ministerio in Ecclesia.* 1. Aimes-tu? Question fondamentale, question courante. C'est la question qui ouvre le cœur — et qui …' and '* Die 30 m. Maii a. 1980.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '30 May 1980, Pastoral visit to Paris and Lisieux' (https://www.vatican.va/content/john-paul-ii/fr/homilies/1980/documents/hf_jp-ii_hom_19800530_parigi-francia.html, read 2026-12-28), headed 'VOYAGE APOSTOLIQUE À PARIS ET LISIEUX (30 MAI-2 JUIN 1980) MESSE DANS LA CATHÉDRALE NOTRE-DAME DE PARIS HOMÉLIE DU SAINT-PÈRE JEAN-PAUL II Paris Vendredi 30 mai'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1980:706': {
    indexLine: "» » » Extra Lutetiam Parisiorum ad Christifideles in Basilica Sancti Dionysii congregatos habita: hominum iura amore non odio tutantur 706",
    genre: 'homily',
    evidence: "AAS 72 (1980) p. 706 (AAS-72-1980-ocr.pdf, pdftotext, read 2026-12-28) prints '1. «Heureuse es-tu ... ». Permettez-moi, chers Frères et Sœurs réunis à l'intérieur et autour de cette vénérable basilique de Saint-Denis qui abrite les tombeaux des rois de France, de saluer avec …' and '* Die 31 m. Maii a. 1980.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '31 May 1980, Pastoral visit to Paris and Lisieux' (https://www.vatican.va/content/john-paul-ii/fr/homilies/1980/documents/hf_jp-ii_hom_19800531_lavoratori-francia.html, read 2026-12-28), headed 'VOYAGE APOSTOLIQUE À PARIS ET LISIEUX (30 MAI-2 JUIN 1980) MESSE POUR LES TRAVAILLEURS EN LA FÊTE DE LA VISITATION DE MARIE HOMÉLIE DU PAPE JEAN-PAUL II Basilique de Saint-Denis, Paris'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1980:716': {
    indexLine: "1980 Iun. 1 In aëronaviuin portu « Le Bourget » prope Lutetiam Parisiorum ad Christifideles ibidem congregatos habita 716",
    genre: 'homily',
    evidence: "AAS 72 (1980) p. 716 (AAS-72-1980-ocr.pdf, pdftotext, read 2026-12-28) prints 'Je commencerai par remercier du fond du cœur tous ceux qui ont tenu à se rassembler ici ce matin, en venant même des lointaines pro­ vinces de la France. A tous, mes souhaits les plus fervents, et en …' and '* Die 1 m. Iunii a. 1980.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '1 June 1980, Pastoral visit to Paris and Lisieux' (https://www.vatican.va/content/john-paul-ii/fr/homilies/1980/documents/hf_jp-ii_hom_19800601_parigi-francia.html, read 2026-12-28), headed 'VOYAGE APOSTOLIQUE À PARIS ET LISIEUX (30 MAI-2 JUIN 1980) HOMÉLIE DU SAINT-PÈRE JEAN-PAUL II Le Bourget Dimanche 1'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1980:825': {
    indexLine: "1980 Iun. 30 Brasiliopoli ante cathedrale templum habita: Brasiliae cul­ tura in Fide catholica penitus defigitur . 825",
    genre: 'homily',
    evidence: "AAS 72 (1980) p. 825 (AAS-72-1980-ocr.pdf, pdftotext, read 2026-12-28) prints 'Irmäos e filhos carissimos 1. Ao celebrar esta primeira Eucaristia em terra brasileira, aos pés da Cruz, desejo professar juntamente convosco a verdade fundamental da fé e da vida crista: que todo o …' and '* Die 30 m. Iunii a. 1980.'. The text names no kind of act, but speaks within the Mass: '… e filhos carissimos 1. Ao celebrar esta primeira Eucaristia em terra brasileira, aos pés da Cruz, desejo professar juntamente …'. vatican.va files it among the homilies: '30 June 1980, Cathedral of Brasilia' (https://www.vatican.va/content/john-paul-ii/pt/homilies/1980/documents/hf_jp-ii_hom_19800630_brasilia.html, read 2026-12-28), headed 'VIAGEM APOSTÓLICA DO SANTO PADRE AO BRASIL (30 DE JUNHO - 12 DE JULHO DE 1980) HOMILIA DO PAPA JOÃO PAULO II NA CATEDRAL DE'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1980:836': {
    indexLine: "» Iul. 1 In Bellohorizontina urbe ad iuventam habita: vera iustitia socialis in uniuscuiusque iurium tutela nititur .... 836",
    genre: 'homily',
    evidence: "AAS 72 (1980) p. 836 (AAS-72-1980-ocr.pdf, pdftotext, read 2026-12-28) prints 'In Bellohorizontina urbe ad iuventam habita: vera iustitia socialis in uniuscuiusque iurium tutela nititur.* Queridos fovens e meus amigos Agradeço as palavras de saudaçâo do Senhor Arcebispo Dom …' and '* Die 1 m. Iulii a. 1980.'. The text names itself a homily: '… dizer : que belo horizonte ! 1. Voces nâo se surpreenderâo que o Papa comece esta homilia com uma confissâo. Eu já havia lido muitas vezes que vosso Pais tem …'. vatican.va files it among the homilies: '1 July 1980, Mass for the Brazilian youth in Belo Horizonte' (https://www.vatican.va/content/john-paul-ii/pt/homilies/1980/documents/hf_jp-ii_hom_19800701_youth-brazil.html, read 2026-12-28), headed 'VIAGEM APOSTÓLICA DO SANTO PADRE AO BRASIL (30 DE JUNHO - 12 DE JULHO DE 1980) HOMILIA DO PAPA JOÃO PAULO II AOS JOVENS DE'. A homily: the text names itself one (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1980:841': {
    indexLine: "» » » In urbe Flumenianuariensi ad Christianos sponsos habita: familiae tuitio legum quoque civilium ope obtinenda 841",
    genre: 'homily',
    evidence: "AAS 72 (1980) p. 841 (AAS-72-1980-ocr.pdf, pdftotext, read 2026-12-28) prints 'In urbe Flumenianuariensi ad Christianos sponsos habita: familiae tuitio legum quoque civilium ope obtinenda.* Meu irmëo muito caro, Arcebispo de Säo Sebastiäo do Rio de Janeiro e seus Bispos …'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '1 July 1980, Mass for families in Brazil' (https://www.vatican.va/content/john-paul-ii/pt/homilies/1980/documents/hf_jp-ii_hom_19800701_families-brazil.html, read 2026-12-28), headed 'VIAGEM APOSTÓLICA DO SANTO PADRE AO BRASIL (30 DE JUNHO - 12 DE JULHO DE 1980) HOMILIA DO PAPA JOÃO PAULO II NA SANTA MISSA'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1980:909': {
    indexLine: "» » 6 Ad migrantes Curitibae habita 909",
    genre: 'homily',
    evidence: "AAS 72 (1980) p. 909 (AAS-72-1980-ocr.pdf, pdftotext, read 2026-12-28) prints 'Ad migrantes Curitibae habita.* Senhor Arcebispo, Dom Amados irmãos Episcopado no Pedro Antônio e no Fedalto, Presbiterado, Queridos Religiosos e Religiosas e caríssimos irmãos e irmãs: 1. Como …' and '* Die 6 m. Iulii a. 1980.'. The text names no kind of act, but speaks to the readings of the liturgy: '… com seu longínquo primeiro Predecessor naquela sua pregação referida na leitura desta Liturgia. Este Estado do Paraná, esta Cidade de Curitiba onde me encontro, …'. vatican.va files it among the homilies: '6 July 1980, Mass in Curitiba' (https://www.vatican.va/content/john-paul-ii/pt/homilies/1980/documents/hf_jp-ii_hom_19800706_curitiba-brazil.html, read 2026-12-28), headed 'VIAGEM APOSTÓLICA DO SANTO PADRE AO BRASIL (30 DE JUNHO - 12 DE JULHO DE 1980) HOMILIA DO PAPA JOÃO PAULO II Curitiba, 6 de'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1980:924': {
    indexLine: "» » 7 In Urbe Cautensi ad agrícolas habita: iustae leges agrariae ferendae * 924",
    genre: 'homily',
    evidence: "AAS 72 (1980) p. 924 (AAS-72-1980-ocr.pdf, pdftotext, read 2026-12-28) prints 'In urbe Cautensi ad agrícolas habita: iustae leges agrariae ferendae.* Caro Irmão Arcebispo Dom Helder Câmara, irmão dos pobres e meu irmão, e demais Irmãos no Episcopado, Queridos irmãos e irmãs, …' and '* Die 7 m. Iulii a. 1980.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '7 July 1980, Mass in Recife' (https://www.vatican.va/content/john-paul-ii/pt/homilies/1980/documents/hf_jp-ii_hom_19800707_recife-brazil.html, read 2026-12-28), headed 'VIAGEM APOSTÓLICA DO SANTO PADRE AO BRASIL (30 DE JUNHO - 12 DE JULHO DE 1980) HOMILIA DO PAPA JOÃO PAULO II NA SANTA MISSA'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1980:932': {
    indexLine: "» » 8 In urbe Bethléem habita: grata in populum pietas, praesertim erga Beatam Virginem Mariam, fovenda 932",
    genre: 'homily',
    evidence: "AAS 72 (1980) p. 932 (AAS-72-1980-ocr.pdf, pdftotext, read 2026-12-28) prints 'In urbe Bethleem habita: grata in populum pietas, praesertim erga Bea­ tam Virginem Mariam, fov enda.* Senhor Arcebispo Dom Albert o Gaudêncio Ramos, Senhor Bispo Auxiliar Dom Taãeu Prost , Meus …' and '* Die 8 m. Iulii a. 1980.'. The text names no kind of act, but speaks within the Mass: '… com os bens da Salvação por Ele operada, e que nós agora aqui celebramos. Nesta Eucaristia, nesta ação de graças por excelência, como é sem­ pre a Missa, com …'. vatican.va files it among the homilies: '8 July 1980, Mass in Belém' (https://www.vatican.va/content/john-paul-ii/pt/homilies/1980/documents/hf_jp-ii_hom_19800708_belem-brazil.html, read 2026-12-28), headed 'VIAGEM APOSTÓLICA DO SANTO PADRE AO BRASIL (30 DE JUNHO - 12 DE JULHO DE 1980) HOMILIA DO PAPA JOÃO PAULO II NA SANTA MISSA'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1980:937': {
    indexLine: "» » » In urbe Fortalexiensi occasione oblata Eucharistici ex universa natione conventus habita 937",
    genre: 'homily',
    evidence: "AAS 72 (1980) p. 937 (AAS-72-1980-ocr.pdf, pdftotext, read 2026-12-28) prints 'In urbe Fortalexiensi occasione oblata Eucharistici ex universa natione conventus habita. * Senhor Cardeal Aloisio Lorscheider, Arcebispo de Fortaleza, Meus amados Irmãos no Episcopado, no …' and '* Die 8 m. Iulii a. 1980.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '9 July 1980, Mass in Fortaleza' (https://www.vatican.va/content/john-paul-ii/pt/homilies/1980/documents/hf_jp-ii_hom_19800709_fortaleza-brazil.html, read 2026-12-28), headed 'VIAGEM APOSTÓLICA DO SANTO PADRE AO BRASIL (30 DE JUNHO - 12 DE JULHO DE 1980) HOMILIA DO PAPA JOÃO PAULO II NA SANTA MISSA'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1981:42': {
    indexLine: "1980 Nov. 15 Coloniae Agrippinae, in aëronavium portu «Butzweiler Hof», ad Christianos sponsos habita: matrimonii indissolubilitas collaudatur 42",
    genre: 'homily',
    evidence: "AAS 73 (1981) p. 42 (AAS-73-1981-ocr.pdf, pdftotext, read 2026-12-28) prints '1. »Das Himmelreich gleicht einem Netz ...(c. 1 Erlaubt mir, verehrter Oberhirt der altehrwürdigen Kirche von Köln, verehrte Mitbrüder, Kardinäle und Bischöfe, erlaubt mir, ihr alle, liebe Brüder und …' and '* Die 15 m. Novembris a. 1980.'. The text names no kind of act, but speaks to the readings of the liturgy: '… unersetzliche Gemeinschaft von Personen, von der der heilige Paulus in der 2. Lesung von heute spricht. Er hat dabei natürlich die christliche Familie seiner Zeit …'. vatican.va files it among the homilies: '15 November 1980, Apostolic journey to West Germany, Mass in Köln' (https://www.vatican.va/content/john-paul-ii/de/homilies/1980/documents/hf_jp-ii_hom_19801115_colonia-germany.html, read 2026-12-28), headed 'APOSTOLISCHE REISE IN DIE BUNDESREPUBLIK DEUTSCHLAND PREDIGT VON JOHANNES PAUL II. Köln, 15. November 1980'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1981:105': {
    indexLine: "» » 19 Monachii, in « Theresienwiese » foro, ad iuventam habita : qui hominem in loco Dei ponit veritatem salvificam numquam agnoscet 105",
    genre: 'homily',
    evidence: "AAS 73 (1981) p. 105 (AAS-73-1981-ocr.pdf, pdftotext, read 2026-12-28) prints 'Monachii, in « Theresieriwiese » foro, ad iuventam habita: qui hominem in loco Dei ponit veritatem salvificam numquam agnoscet.* Liebe Brüder und Schwestern, liebe Jugend! 1. Wenn Christus über das …' and '* Die 19 m. Novembris a. 1980.'. The text names no kind of act, but speaks to the readings of the liturgy: '… da nicht in die Versuchung der Vereinsamung und Verlorenheit? Darauf gibt die heutige Lesung vom Propheten Ezechiel die Antwort. Dieser spricht da von einem …'. vatican.va files it among the homilies: '19 November 1980, Apostolic journey to West Germany, Mass in Munich' (https://www.vatican.va/content/john-paul-ii/de/homilies/1980/documents/hf_jp-ii_hom_19801119_monaco-germany.html, read 2026-12-28), headed 'APOSTOLISCHE REISE IN DIE BUNDESREPUBLIK DEUTSCHLAND MESSE FÜR DIE JUGEND PREDIGT VON JOHANNES PAUL II. München, 19. November 1980'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1981:362': {
    indexLine: "» » » Caebuae, ad Christianos sponsos habita 362",
    genre: 'homily',
    evidence: "AAS 73 (1981) p. 362 (AAS-73-1981-ocr.pdf, pdftotext, read 2026-12-28) prints 'Dear brothers and sisters in Christ, 1. Finding myself in this important city known as the cradle of Christianity in the Philippines, I want to express my deep joy and profound thanksgiving to the …' and '* Die 19 m. Februarii a. 1981.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '19 February 1981: Mass for families, Cebu City, Philippines' (https://www.vatican.va/content/john-paul-ii/en/homilies/1981/documents/hf_jp-ii_hom_19810219_famiglie.html, read 2026-12-28), headed 'APOSTOLIC JOURNEY TO PAKISTAN, PHILIPPINES I, GUAM (UNITED STATES OF AMERICA II), JAPAN, ANCHORAGE (UNITED STATES OF AMERICA II) (FEBRUARY 16-27, 1981) HOLY MASS FOR FAMILIES HOMILY OF THE POPE JOHN PAUL II Cebu City'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1981:384': {
    indexLine: "» » 21 Legaspiae ad agrícolas et opifices habita 384",
    genre: 'homily',
    evidence: "AAS 73 (1981) p. 384 (AAS-73-1981-ocr.pdf, pdftotext, read 2026-12-28) prints 'Dear brothers and sisters, 1. The readings of today's liturgy, listened to against the background of your beautiful May on, acquire a special meaning and a living clarity. The almost perfect cone of …' and '* Die 21 m. Februarii a. 1981.'. The text names no kind of act, but speaks to the readings of the liturgy: '… brothers and sisters, 1. The readings of today's liturgy, listened to against the background of your beautiful May on, …'. vatican.va files it among the homilies: '21 February 1981: Mass for farmers in Legazpi City, Philippines' (https://www.vatican.va/content/john-paul-ii/en/homilies/1981/documents/hf_jp-ii_hom_19810221_agricoltori.html, read 2026-12-28), headed 'APOSTOLIC JOURNEY TO PAKISTAN, PHILIPPINES I, GUAM (UNITED STATES OF AMERICA II), JAPAN, ANCHORAGE (UNITED STATES OF AMERICA II) (FEBRUARY 16-27, 1981) HOLY MASS FOR FARMERS IN LEGAZPI CITY HOMILY OF THE POPE JOHN PAUL II Legazpi City'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1981:398': {
    indexLine: "» » 22 In urbe « Baguio » ad autochthonas homines habita .... 398",
    genre: 'homily',
    evidence: "AAS 73 (1981) p. 398 (AAS-73-1981-ocr.pdf, pdftotext, read 2026-12-28) prints 'In urbe « Baguio » ad autochthonos homines habita.* My dear brothers and sisters in Christ, 1. It is a joy for me to celebrate with you the Holy Eucharist, to come to you among your beautiful …' and '* Die 22 m. Februarii a. 1981.'. The text names no kind of act, but speaks within the Mass: '… habita.* My dear brothers and sisters in Christ, 1. It is a joy for me to celebrate with you the Holy Eucharist, to come to you among your beautiful mountains to be nourished by …'. vatican.va files it among the homilies: '22 February 1981: Mass for the indigenous tribes, Baguio City, Philippines' (https://www.vatican.va/content/john-paul-ii/en/homilies/1981/documents/hf_jp-ii_hom_19810222_indigeni.html, read 2026-12-28), headed 'APOSTOLIC JOURNEY TO PAKISTAN, PHILIPPINES I, GUAM (UNITED STATES OF AMERICA II), JAPAN, ANCHORAGE (UNITED STATES OF AMERICA II) (FEBRUARY 16-27, 1981) HOLY MASS FOR THE INDIGENOUS TRIBES HOMILY OF THE HOLY FATHER JOHN PAUL II Baguio'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1982:919': {
    indexLine: "» » 29 In Cathedrali templo Cantuariensi habita 919",
    genre: 'homily',
    evidence: "AAS 74 (1982) p. 919 (AAS-74-1982-ocr.pdf, pdftotext, read 2026-12-28) prints 'In cathedrali templo Cantuariensi habita.* 1. The passage which has j u s t been read is taken from the Gospel according to J o h n and contains Jfche words of our Lord J e s u s Christ on the ève of …' and '* Die 29 m. Maii a. 1982.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '29 May 1982, Eccumenical Celebration Canterbury Cathedral' (https://www.vatican.va/content/john-paul-ii/en/homilies/1982/documents/hf_jp-ii_hom_19820529_canterbury.html, read 2026-12-28), headed 'PASTORAL VISIT TO GREAT BRITAIN ECCUMENICAL CELEBRATION IN CANTERBURY CATHEDRAL HOMILY OF JOHN PAUL II Saturday, 29 May 1982'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1983:287': {
    indexLine: "» » 3 Matriti, in stadio «Bernabéu», ad iuventam habita .... 287",
    genre: 'homily',
    evidence: "AAS 75 (1983) p. 287 (AAS-75-1983-I-ocr.pdf, pdftotext, read 2026-12-28) prints 'Queridos jóvenes: 1. Es éste uno de los encuentros que más esperaba en mi visita a España. Y que me permite tener un contacto directo con la juventud española, en el marco del estadio Santiago …' and '* Die 3 m. Novembris a. 1982.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '3 November 1982, Mass for the youth, Madrid' (https://www.vatican.va/content/john-paul-ii/es/homilies/1982/documents/hf_jp-ii_hom_19821103_giovani-madrid.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A ESPAÑA CELEBRACIÓN DE LA PALABRA CON LOS JÓVENES HOMILÍA DE JUAN PABLO II Madrid, 3 de noviembre'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1983:293': {
    indexLine: "» » 4 Sego viae, in honorem Sancti Ioannis a Cruce habita .... 293",
    genre: 'homily',
    evidence: "AAS 75 (1983) p. 293 (AAS-75-1983-I-ocr.pdf, pdftotext, read 2026-12-28) prints '1. (( En la grandeza y hermosura de las criaturas, proporcionalmente se puede contemplar a su Hacedor original... Y si se admiraron del poder y de la fuerza, debieran deducir de aquí cuánto más …' and '* Die 4 m. Novembris a. 1982.'. The text names no kind of act, but speaks to the readings of the liturgy: '… del Resucitado que libera con el poder de su cruz ! 9. Hemos recordado en la lectura del Evangelio las palabras del profeta Isaías, asumidas por Cristo : « E l …'. vatican.va files it among the homilies: '4 November 1982, Liturgy of the Word in honour of St John of the Cross, Segovia' (https://www.vatican.va/content/john-paul-ii/es/homilies/1982/documents/hf_jp-ii_hom_19821104_segovia.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A ESPAÑA CELEBRACIÓN DE LA PALABRA EN HONOR DE SAN JUAN DE LA CRUZ HOMILÍA DE JUAN PABLO II Segovia, 4 de noviembre'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1983:703': {
    indexLine: "» » 3 Iosephopoli in Ora Divite, ad Christifideles in magnis hortis «de la Sabana» congregatos 703",
    genre: 'homily',
    evidence: "AAS 75 (1983) p. 703 (AAS-75-1983-I-ocr.pdf, pdftotext, read 2026-12-28) prints 'Amados Hermanos en el episcopado, queridos hermanos y hermanas: 1. Con profunda alegría acudo a esta cita de oración en el parque metropolitano de la Sabana, para encontrarme con vosotros, fieles de …' and '* Die 3 m. Martii a. 1983.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '3 March 1983, Mass in San José - Costa Rica' (https://www.vatican.va/content/john-paul-ii/es/homilies/1983/documents/hf_jp-ii_hom_19830303_san-jose-sabana.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A AMÉRICA CENTRAL ORACIÓN EN EL PARQUE METROPOLITANO DE LA SABANA HOMILÍA DEL SANTO PADRE JUAN PABLO II San José'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1983:718': {
    indexLine: "» » » Managuae, ad Christifideles in foro «XIX Julio» congregatos 718",
    genre: 'homily',
    evidence: "AAS 75 (1983) p. 718 (AAS-75-1983-I-ocr.pdf, pdftotext, read 2026-12-28) prints 'Queridos Hermanos en el episcopado, amados hermanos y hermanas: 1. Nos hallamos aquí reunidos junto al altar del Señor. ¡ Qué alegría encontrarme entre vosotros, mis queridos sacerdotes, religiosos, …' and '* Die 4 m. Martii a. 1983.'. The text names no kind of act, but speaks within the Mass: '… en el episcopado, amados hermanos y hermanas: 1. Nos hallamos aquí reunidos junto al altar del Señor. ¡ Qué alegría encontrarme entre vosotros, mis queridos sacerdotes, …'. vatican.va files it among the homilies: '4 March 1983, Mass in Managua - Nicaragua' (https://www.vatican.va/content/john-paul-ii/es/homilies/1983/documents/hf_jp-ii_hom_19830304_managua.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A AMÉRICA CENTRAL SANTA MISA EN MANAGUA HOMILÍA DEL SANTO PADRE JUAN PABLO II Managua, viernes'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1983:729': {
    indexLine: "» » » Salvatoriae, ad Christifideles in «Metro Centro» congregatos 729",
    genre: 'homily',
    evidence: "AAS 75 (1983) p. 729 (AAS-75-1983-I-ocr.pdf, pdftotext, read 2026-12-28) prints 'Amados Hermanos en el episcopado, queridos hermanos y hermanas: 1. Nos hallamos reunidos en este Metro Centro, para celebrar la Eucaristía del día del Señor, en el tercer domingo de cuaresma. A …' and '* Die 5 m. Martii a. 1983.'. The text names no kind of act, but speaks within the Mass: '… los hermanos en la fe de América Central y del mundo, se congrega con el Papa junto al altar del Señor, viene a buscar en El la raíz de su unión, de su vida y esperanza, …'. vatican.va files it among the homilies: '6 March 1983, Mass in San Salvador' (https://www.vatican.va/content/john-paul-ii/es/homilies/1983/documents/hf_jp-ii_hom_19830306_san-salvador.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A AMÉRICA CENTRAL SANTA MISA EN EL METRO CENTRO DE EL SALVADOR HOMILÍA DEL SANTO PADRE JUAN PABLO II El Salvador,'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1983:734': {
    indexLine: "» » 7 Guatimalopoli, in foro « Campo di Marte » habita 734",
    genre: 'homily',
    evidence: "AAS 75 (1983) p. 734 (AAS-75-1983-I-ocr.pdf, pdftotext, read 2026-12-28) prints 'Señor Cardenal, amados Hermanos en el episcopado, queridos hermanos y hermanas: 1. Con cuánta ilusión he esperado este día en que, peregrino de la paz y del amor por los países de América Central, …' and '* Die 7 m. Martii a. 1983.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '7 March 1983, Liturgy of the Word in Guatemala City' (https://www.vatican.va/content/john-paul-ii/es/homilies/1983/documents/hf_jp-ii_hom_19830307_campo-di-marte.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A AMÉRICA CENTRAL CELEBRACIÓN DE LA PALABRA EN EL CAMPO DE MARTE HOMILÍA DEL SANTO PADRE JUAN PABLO II Guatemala de'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1983:750': {
    indexLine: "» » » Tegucigalpae, in templo Sanctuario B.M.V, «de Suyapa» . . 750",
    genre: 'homily',
    evidence: "AAS 75 (1983) p. 750 (AAS-75-1983-I-ocr.pdf, pdftotext, read 2026-12-28) prints 'Amados Hermanos en el episcopado, queridos hermanos y hermanas: 1. Aquí, junto a la Madre común, saludo ante todo con afecto al Pastor de esta sede arzobispal de Tegucigalpa, a los otros hermanos …' and '* Die 8 m. Martii a. 1983.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '8 March 1983, Mass at the Shrine of Our Lady of Suyapa in Tegucigalpa - Honduras' (https://www.vatican.va/content/john-paul-ii/es/homilies/1983/documents/hf_jp-ii_hom_19830308_tegucigalpa.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A AMÉRICA CENTRAL SANTA MISA EN EL SANTUARIO DE NUESTRA SEÑORA DE SUYAPA HOMILÍA DEL SANTO PADRE JUAN PABLO II Tegucigalpa, 8'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1983:756': {
    indexLine: "» » » Petropoli Sulensi, ad Christianae doctrinae institutores . . . 756",
    genre: 'homily',
    evidence: "AAS 75 (1983) p. 756 (AAS-75-1983-I-ocr.pdf, pdftotext, read 2026-12-28) prints 'Amados Hermanos en el episcopado, queridos hermanos y hermanas: 1. Llegue ante todo mi saludo cordial al Obispo y Pastor de la diócesis, así como a todos los miembros de esta familia eclesial …' and '* Die 8 m. Martii a. 1983.'. The text names no kind of act, but speaks to the readings of the liturgy: '… ineludibles de vuestra vocación de Delegados de la Palabra. Hemos oído en la lectura del profeta Isaías que la Palabra de Dios, « como la lluvia y la nieve de los …'. vatican.va files it among the homilies: '8 March 1983, Mass in St Pedro Sula - Honduras' (https://www.vatican.va/content/john-paul-ii/es/homilies/1983/documents/hf_jp-ii_hom_19830308_san-pedro-sula.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A AMÉRICA CENTRAL ENCUENTRO CON LOS DELEGADOS DE LA PALABRA HOMILÍA DEL SANTO PADRE JUAN PABLO II San Pedro'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1983:760': {
    indexLine: "» » 9 In aëronavium portu Belizensi ad Christifideles ibidem con­ gregatos 760",
    genre: 'homily',
    evidence: "AAS 75 (1983) p. 760 (AAS-75-1983-I-ocr.pdf, pdftotext, read 2026-12-28) prints 'In aëronavium portu Belizensi ad Christifideles congregatos.* Dear brothers and sisters in Christ, 1. It is a great joy for me to be able to spend some time together with you, in Belize, at the end …' and '* Die 9 m. Martii a. 1983.'. The text names no kind of act, but speaks to the readings of the liturgy: '… Apostolicae Sedis - Commentarium Officiale 762 3. We have all heard, in the reading of the Gospel just proclaimed, the repeated références to unity among his …'. vatican.va files it among the homilies: '9 March 1983, Eucharistic celebration in Belize with ecumenical presence' (https://www.vatican.va/content/john-paul-ii/en/homilies/1983/documents/hf_jp-ii_hom_19830309_belize.html, read 2026-12-28), headed 'APOSTOLIC JOURNEY TO PORTUGAL II, COSTA RICA, NICARAGUA I, PANAMA, EL SALVADOR I, GUATEMALA I, HONDURAS, BELIZE AND HAITI EUCHARISTIC CELEBRATION IN BELIZE WITH ECUMENICAL PRESENCE HOMILY OF JOHN PAUL II Belize Wednesday, 9 March'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1983:891': {
    indexLine: "» » » In cathedrali templo Varsaviensi habita 891",
    genre: 'homily',
    evidence: "AAS 75 (1983) p. 891 (AAS-75-1983-I-ocr.pdf, pdftotext, read 2026-12-28) prints 'Mech będzie pochwalony Jezus Chrystus! 1. ((Dla nas Chrystus stał się posłuszny aż do śmierci, a była to śmierć krzyżowa. Dlatego Bóg wywyższył Go nad wszystko i dał Mu imię, które jest ponad …' and '* Die 16 m. Iunii a. 1983.'. The text names no kind of act, but speaks to the readings of the liturgy: '… Kościoła i Ojczyzny. Liturgia dzisiejszej Mszy świętej wywołuje w pierwszym czytaniu obraz sługi, w którym wszyscy rozpoznajemy profetyczną figurę …'. vatican.va files it among the homilies: '16 June 1983, Mass of the Holy Cross in the Cathedral of Warsaw' (https://www.vatican.va/content/john-paul-ii/pl/homilies/1983/documents/hf_jp-ii_hom_19830616_cattedrale-varsavia.html, read 2026-12-28), headed 'PELLEGRINAGGIO APOSTOLICO IN POLONIA MESSA DELLA SANTA CROCE NELLA CATTEDRALE DI VARSAVIA OMELIA DI GIOVANNI PAOLO II Varsavia (Polonia) Giovedì, 16'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1983:906': {
    indexLine: "» » » Varsaviae, ad Christifideles in stadio «X Anno» congregatos 906",
    genre: 'homily',
    evidence: "AAS 75 (1983) p. 906 (AAS-75-1983-I-ocr.pdf, pdftotext, read 2026-12-28) prints 'Varsaviae, ad Christifideles in stadio «X Anno » congregatos.* Niech będzie pochwalony Jezus Chrystus! 1. Pozdrawiam tym chrześcijańskim pozdrowieniem zgromadzonych w tej wspólnocie liturgicznej …' and '* Die 17 m. IunU a. 1983.'. The text names no kind of act, but speaks to the readings of the liturgy: '… 1 Chrystus jest ((Panem przyszłego wieku)), jak o tym świadczy pierwsze czytanie dzisiejszej liturgii z Księgi Apokalipsy. To On, Chrystus …'. vatican.va files it among the homilies: '17 June 1983, Concelebration in honour of Our Lady of Grace in the Stadium of Warsaw' (https://www.vatican.va/content/john-paul-ii/pl/homilies/1983/documents/hf_jp-ii_hom_19830617_stadio-x-anno.html, read 2026-12-28), headed 'PELLEGRINAGGIO APOSTOLICO IN POLONIA SOLENNE CONCELEBRAZIONE IN ONORE DELLA MADONNA DELLA GRAZIA NELLO STADIO «X ANNO» OMELIA DI GIOVANNI PAOLO II Varsavia (Polonia) Venedrì, 17'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1983:913': {
    indexLine: "» » 18 In oppido Immaculatae Conceptionis, seu « Niepokalanow » a S. Maximiliano Kolbe condito 913",
    genre: 'homily',
    evidence: "AAS 75 (1983) p. 913 (AAS-75-1983-I-ocr.pdf, pdftotext, read 2026-12-28) prints 'In oppido Immaculatae Conceptionis, seu «Niepokalanów» a S. Maxi­ miliano Kolbe condit©.* Niech będzie pochwalony Jezus Chrystus! Księże Prymasie, Księża Kardynałowie, Arcybiskupi, Biskupi, Kapłani, …' and '* Die 18 m. Iunii a. 1983.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '18 June 1983, Concelebration in Niepokalanóv, «City of the Immaculate»' (https://www.vatican.va/content/john-paul-ii/it/homilies/1983/documents/hf_jp-ii_hom_19830618_niepokalanow.html, read 2026-12-28), headed 'PELLEGRINAGGIO APOSTOLICO IN POLONIA (16-23 GIUGNO 1983) SOLENNE CONCELEBRAZIONE NELLA «CITTÀ DELL'IMMACOLATA» OMELIA DI GIOVANNI PAOLO II Niepokalanów, 18 giugno 1983'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1983:928': {
    indexLine: "» » » Cestochoviae, VI expleto saeculo ab insigni mariali sacrario Jasnagorensi condito 928",
    genre: 'homily',
    evidence: "AAS 75 (1983) p. 928 (AAS-75-1983-I-ocr.pdf, pdftotext, read 2026-12-28) prints 'Cestochoviae, VI expleto saeculo ab insigni mariali sacrario Jasnagorensi condito.* Niech będzie pochwalony Jezus Chrystus! 1. ((Wielki jest Pan i godzien wielkiej chwały w mieście naszego Boga. …' and '* Die 19 m. Iunii a. 1983.'. The text names no kind of act, but speaks to the readings of the liturgy: '… jędrnym streszcze­ niu w liście świętego Pawła do Galatów? (dzisiejsze drugie czytanie). ((Bóg zesłał swojego Syna, zrodzonego z niewiasty zrodzonego pod …'. vatican.va files it among the homilies: '19 June 1983, Eucharistic liturgy in Jasna Góra for the closing of jubilee celebrations' (https://www.vatican.va/content/john-paul-ii/it/homilies/1983/documents/hf_jp-ii_hom_19830619_jasna-gora.html, read 2026-12-28), headed 'PELLEGRINAGGIO APOSTOLICO IN POLONIA (16-23 GIUGNO 1983) LITURGIA EUCARISTICA A JASNA GÓRA PER LA CHIUSURA DELLE CELEBRAZIONI GIUBILARI OMELIA DEL SANTO PADRE GIOVANNI PAOLO II Czestochowa, 19'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1983:974': {
    indexLine: "» » » In templo Sanctuario S. Annae apud Opolium habita . . . 974",
    genre: 'homily',
    evidence: "AAS 75 (1983) p. 974 (AAS-75-1983-I-ocr.pdf, pdftotext, read 2026-12-28) prints 'In templo Sanctuario S. Annae apud Opolium habita.* Niech będzie pochwalony Jezus Chrystus! 1. Pozdrawiam z całego serca wszystkich Pielgrzymów zgromadzo­ nych na Górze Świętej Anny. Przybywam tutaj, …' and '* Die 21 m. Iunii a. 1983.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '21 June 1983, Celebration of Vespers at the Shrine of St Anne' (https://www.vatican.va/content/john-paul-ii/it/homilies/1983/documents/hf_jp-ii_hom_19830621_santa-anna.html, read 2026-12-28), headed 'PELLEGRINAGGIO APOSTOLICO IN POLONIA (16-23 GIUGNO 1983) NEL CORSO DEI VESPRI PRESSO IL SANTUARIO DI SANT'ANNA OMELIA DI GIOVANNI PAOLO II Martedì, 21 giugno 1983'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1984:139': {
    indexLine: "1983 Sept. 10 Vindobonae, ad Christifideles in foro «Heldenplatz» cognomi- 139",
    genre: 'homily',
    evidence: "AAS 76 (1984) p. 139 (AAS-76-1984-ocr.pdf, pdftotext, read 2026-12-28) prints 'Der Friede sei mit Euch ! Friede dieser Stadt ! Diesem Land Österreich ! Und allen seinen Nachbarn im Norden, Osten, Süden und Westen ! 1. Einen besonderen Gruß und Friedenswunsch Euch …' and '* Die 10 m. Septembris a. 1983.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '10 September 1983, Celebration of Vespers of Europe at Heroes' Square in Vienna' (https://www.vatican.va/content/john-paul-ii/de/homilies/1983/documents/hf_jp-ii_hom_19830910_celebrazione-vespri.html, read 2026-12-28), headed 'PASTORALBESUCH IN ÖSTERREICH EUROPAVESPER AUF DEM HELDENPLATZ PREDIGT VON J OHANNES PAUL II. Wien (Österreich) -'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1984:167': {
    indexLine: "» » 12 Vindobonae, in Cathedrali templo S. Stephani ad homines in 167",
    genre: 'homily',
    evidence: "AAS 76 (1984) p. 167 (AAS-76-1984-ocr.pdf, pdftotext, read 2026-12-28) prints 'Vindobonae, in Cathedrali templo S. Stephani ad homines in catholicas associationes adscitos habita.* Gelobt sei Jesus Christus ! 1. Ich grüße Euch im Namen Jesus Christi ; denn »in keinem anderen …' and '* Die 12 m. Septembris a. 1983.'. The text names no kind of act, but speaks to the readings of the liturgy: '… nun die Apostel die Sendung erfüllen, die er an sie weitergegeben hat. Die zweite Lesung der heutigen Liturgie stellt uns die Apostel vor Augen, wie sie in …'. vatican.va files it among the homilies: '12 September 1983, Mass in the Cathedral of St Stephen in Vienna' (https://www.vatican.va/content/john-paul-ii/de/homilies/1983/documents/hf_jp-ii_hom_19830912_duomo-s-stefano.html, read 2026-12-28), headed 'PASTORALBESUCH IN ÖSTERREICH HL. MESSE IM STEPHANSDOM PREDIGT VON J OHANNES PAUL II. Wien - Montag,'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1984:967': {
    indexLine: "» » 4 Cuanginae, ad catechumenos et ad Christifideles congregatos . 967",
    genre: 'homily',
    evidence: "AAS 76 (1984) p. 967 (AAS-76-1984-ocr.pdf, pdftotext, read 2026-12-28) prints 'Cuanginae, ad catechumenos et ad Christifideles congregatos habita.* Dear Brothers and Sisters in Christ, 1. I am very pleased to be with you for this célébration of the Eucharist. The Church in …' and '* Die 4 m. Maii a. 1984.'. The text names no kind of act, but speaks to the readings of the liturgy: '… them on the meaning of their encounter with Ohrist in these sacraments. Our first reading today, taken from Saint Paul's Letter to the Eomans, sums up what …'. vatican.va files it among the homilies: '4 May 1984, Mass at Mudung Stadium in Kwangju' (https://www.vatican.va/content/john-paul-ii/en/homilies/1984/documents/hf_jp-ii_hom_19840504_messa-kwangju.html, read 2026-12-28), headed 'APOSTOLIC JOURNEY TO KOREA, PAPUA NEW GUINEA, SOLOMON ISLANDS AND THAILAND (MAY 2-11, 1984) MASS WITH THE CONFERRAL OF THE SACRAMENTS OF BAPTISM AND CONFIRMATION HOMILY OF POPE JOHN PAUL II Municipal Stadium Mudung'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1984:994': {
    indexLine: "» » » Seuli, ad eos qui conventui pastorali ex universa Corea inter- 994",
    genre: 'homily',
    evidence: "AAS 76 (1984) p. 994 (AAS-76-1984-ocr.pdf, pdftotext, read 2026-12-28) prints 'Seuli, ad eos qui conventui pastorali ex universa Corea interfuerunt.* Dear brothers and sistere in Christ, i 1 \"Go therefore and make disciples of ail nations\". This last command of the Eisen Lord, …' and '* Die 6 m. Maii a. 1984.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '6 May 1984, Inauguration of the Korean Pastoral Conference' (https://www.vatican.va/content/john-paul-ii/en/homilies/1984/documents/hf_jp-ii_hom_19840506_conferenza-pastorale-coreana.html, read 2026-12-28), headed 'APOSTOLIC JOURNEY TO KOREA, PAPUA NEW GUINEA, SOLOMON ISLANDS AND THAILAND (MAY 2-11, 1984) INAUGURATION OF THE NATIONAL PASTORAL CONFERENCE HOMILY OF POPE JOHN PAUL II \"Maria Hall\", Catholic'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1984:1015': {
    indexLine: "» » 9 Honiarae, ad Christifideles congregatos habita 1015",
    genre: 'homily',
    evidence: "AAS 76 (1984) p. 1015 (AAS-76-1984-ocr.pdf, pdftotext, read 2026-12-28) prints 'Dear brothers and sisters in Jesus Christ, \"When the time had fully come, God sent forth his Son, born of a woman\". 1 1. Today's first reading speaks of the fullness o f time. This refers to the …' and '* Die 9 m. Maii a. 1984.'. The text names no kind of act, but speaks to the readings of the liturgy: '… \"When the time had fully come, God sent forth his Son, born of a woman\". 1 1. Today's first reading speaks of the fullness o f time. This refers to the fulfìlment of …'. vatican.va files it among the homilies: '9 May 1984, Mass in honour of the Blessed Virgin Mary' (https://www.vatican.va/content/john-paul-ii/en/homilies/1984/documents/hf_jp-ii_hom_19840509_nome-maria.html, read 2026-12-28), headed 'APOSTOLIC JOURNEY TO KOREA, PAPUA NEW GUINEA, SOLOMON ISLANDS AND THAILAND (MAY 2-11, 1984) MASS IN HONOUR OF THE BLESSED VIRGIN MARY HOMILY OF POPE JOHN PAUL II Honiara (Solomon Islands)'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1984:1022': {
    indexLine: "» » » Bancokii, ad Christifideles congregatos habita 1022",
    genre: 'homily',
    evidence: "AAS 76 (1984) p. 1022 (AAS-76-1984-ocr.pdf, pdftotext, read 2026-12-28) prints 'Bancokii, ad Christifideles congregatos habita.* Dear brothers and sisters in Christ, 1. It is our privilège as members of the Church to gather around the table of our Lord Jesus Christ and to …' and '* Die 10 m. Maii a. 1984.'. The text names no kind of act, but speaks to the readings of the liturgy: '… your own? Sacred Scripture gives insights for an answer to this question. The second reading from the Letter of Saint James speaks of an earthly wisdom which is …'. vatican.va files it among the homilies: '10 May 1984, Mass for World Peace' (https://www.vatican.va/content/john-paul-ii/it/homilies/1984/documents/hf_jp-ii_hom_19840510_messa-pace.html, read 2026-12-28), headed 'VIAGGIO APOSTOLICO IN COREA, PAPUA NUOVA GUINEA, ISOLE SALOMONE E THAILANDIA MESSA PER LA PACE NEL MONDO OMELIA DI GIOVANNI PAOLO II Stadio Nazionale di Bangkok'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1985:16': {
    indexLine: "1984 Iun. 12 Lucani, ad Christifideles congregatos habita 16",
    genre: 'homily',
    evidence: "AAS 77 (1985) p. 16 (AAS-77-1985-ocr.pdf, pdftotext, read 2026-12-28) prints '1. (( I fratelli erano assidui nell'ascoltare l'insegnamento degli apostoli e nell'unione fraterna, nella frazione del pane e nelle preghiere ) ) . ' Il testo del secondo capitolo degli Atti degli …' and '* Die 12 m. Iunii a. 1984.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '12 June 1984, Mass in the stadium of Lugano' (https://www.vatican.va/content/john-paul-ii/it/homilies/1984/documents/hf_jp-ii_hom_19840612_messa-lugano.html, read 2026-12-28), headed 'VISITA PASTORALE IN SVIZZERA OMELIA DI GIOVANNI PAOLO II Stadio cittadino «Cornadero» (Lugano)'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1985:45': {
    indexLine: "» » » In area ante domum S. Nicolai a Flüe, Helvetiae Patroni, ad Christifideles congregatos habita 45",
    genre: 'homily',
    evidence: "AAS 77 (1985) p. 45 (AAS-77-1985-ocr.pdf, pdftotext, read 2026-12-28) prints 'In area ante domum S. Nicolai a Flüe, Helvetiae Patroni, ad Christifideles congregatos habita.* Liebe Brüder und Schwestern! »Der Name Jesus sei euer Gruß ! « . Mit diesem Grußwort eures Landesvaters …' and '* Die 14 m. Iunii a. 1984.'. The text names no kind of act, but speaks to the readings of the liturgy: '… Gerechtigkeit, Friede und Freude im Heiligen Geist«, so hörten wir eben in der Lesung aus dem Römerbrief. Der Apostel Paulus hat diese Worte der Gemeinde von Rom …'. vatican.va files it among the homilies: '14 June 1984, Eucharistic Concelebration in front of the house of Saint Nicholas of Flüe' (https://www.vatican.va/content/john-paul-ii/de/homilies/1984/documents/hf_jp-ii_hom_19840614_concelebrazione-flueli.html, read 2026-12-28), headed 'PASTORALBESUCH IN DER SCHWEIZ EUCHARISTIEFEIER AUF DER WIESE VOR DEM HAUS DES \"HL. BRUDERS KLAUS\" PREDIGT VON JOHANNES PAUL II. Flüeli - Donnerstag, 14.'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1985:383': {
    indexLine: "1984 Sept. 9 Quebeci, ad Christifideles congregatos habita 383",
    genre: 'homily',
    evidence: "AAS 77 (1985) p. 383 (AAS-77-1985-ocr.pdf, pdftotext, read 2026-12-28) prints '« Tu es le Christ, le Fils du Dieu vivant ! w. 1. Ces paroles ont été prononcées pour la première fois aux environs de Cesaree de Philippe, en réponse à la question de Jésus : « Le Fils de Phonime, …' and '* Die 9 m. Septembris a. 1984.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '9 September 1984, Mass celebrated at «Laval» Catholic University in Québec' (https://www.vatican.va/content/john-paul-ii/fr/homilies/1984/documents/hf_jp-ii_hom_19840909_universita-quebec.html, read 2026-12-28), headed 'VOYAGE APOSTOLIQUE AU CANADA (9-20 SEPTEMBRE 1984) CONC É L É BRATION À LA UNIVERSITÉ CATHOLIQUE «LAVAL» HOM ÉLIE DU PAPE JEAN-PAUL II Université Catholique «Laval» de Québec Dimanche, 9 septembre'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1985:411': {
    indexLine: "» » 15 Toronti, ad Christifideles congregatos habita 411",
    genre: 'homily',
    evidence: "AAS 77 (1985) p. 411 (AAS-77-1985-ocr.pdf, pdftotext, read 2026-12-28) prints 'Toronti, ad Christifideles congregatos habita. \" \"Wisdom speaks her own praises, in the midst of her people she glories in herself. I came forth from the mouth of the Most High, and I covered the …' and '* Die 15 m. Septembris a. 1984.'. The text names no kind of act, but speaks to the readings of the liturgy: '… Bishop Borecky and the other Bishops, to proclaim God's eternai Wisdom. The liturgical readings of the Mass lead us in our praise of this eternai Wisdom. The …'. vatican.va files it among the homilies: '15 September 1984, Eucharistic Celebration in Toronto' (https://www.vatican.va/content/john-paul-ii/en/homilies/1984/documents/hf_jp-ii_hom_19840915_messa-toronto.html, read 2026-12-28), headed 'APOSTOLIC JOURNEY TO CANADA (SEPTEMBER 9-20, 1984) EUCHARISTIC CONCELEBRATION AT TORONTO HOMILY OF POPE JOHN PAUL II Downsview Airport (Toronto)'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1985:828': {
    indexLine: "1985 Ian. 27 Caracis, ad Christifideles congregatos 828",
    genre: 'homily',
    evidence: "AAS 77 (1985) p. 828 (AAS-77-1985-ocr.pdf, pdftotext, read 2026-12-28) prints 'Señor Cardenal, Hermanos obispos, Autoridades, queridas familias cristianas, amados hijos e hijas de Venezuela: 1. Como Obispo de Roma, Sucesor del Apóstol San Pedro y hoy peregrino en vuestra …' and '* Die 27 m. Ianuarii a. 1985.'. The text names no kind of act, but speaks to the readings of the liturgy: '… las palabras de la liturgia, en particular con las que hemos escuchado en la primera lectura, del libro de los Proverbios. Lo hacemos obedeciendo a una necesidad …'. vatican.va files it among the homilies: '27 January 1985, Eucharistic celebration in Caracas' (https://www.vatican.va/content/john-paul-ii/es/homilies/1985/documents/hf_jp-ii_hom_19850127_celebrazione-caracas.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A VENEZUELA, ECUADOR, PERÚ, TRINIDAD Y TOBAGO CELEBRACIÓN EUCARÍSTICA EN CARACAS HOMILÍA DEL SANTO PADRE JUAN PABLO II Caracas, 27'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1985:846': {
    indexLine: "» » 30 Quiti, quarto expleto cum dimidio saeculo ab Evangelio nuntiato 846",
    genre: 'homily',
    evidence: "AAS 77 (1985) p. 846 (AAS-77-1985-ocr.pdf, pdftotext, read 2026-12-28) prints 'Señor Cardenal, Hermanos en el episcopado, Autoridades, queridos hermanos y hermanas: 1 (( Vosotros seréis mi pueblo y jo seré vuestro Dios x». 1. Con estas palabras tomadas de la primera lectura de …' and '* Die 30 m. Ianuarii a. 1985.'. The text names no kind of act, but speaks to the readings of the liturgy: '… mi pueblo y jo seré vuestro Dios x». 1. Con estas palabras tomadas de la primera lectura de la liturgia de hoy, deseo conmemorar este día importante en la …'. vatican.va files it among the homilies: '30 January 1985, Mass on the 450th anniversary of the evangelization of Ecuador' (https://www.vatican.va/content/john-paul-ii/es/homilies/1985/documents/hf_jp-ii_hom_19850130_evangelizzazione.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A VENEZUELA, ECUADOR, PERÚ, TRINIDAD Y TOBAGO MISA EN EL 450 ANIVERSARIO DE LA EVANGELIZACIÓN DE ECUADOR HOMILÍA DEL SANTO PADRE JUAN PABLO II Miércoles, 30'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1985:874': {
    indexLine: "» » 3 Cusci, ad agrícolas habita 874",
    genre: 'homily',
    evidence: "AAS 77 (1985) p. 874 (AAS-77-1985-ocr.pdf, pdftotext, read 2026-12-28) prints 'Cusci, ad agrícolas habita.* Queridos hermanos y hermanas: 1. La palabra de Dios que hemos escuchado nos conduce al campo en el que los segadores recogen las espigas. Esta palabra del Antiguo …' and '* Die 3 m. Februarii a. 1985.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '3 February 1985, Liturgy of the Word in Cuzco - Peru' (https://www.vatican.va/content/john-paul-ii/es/homilies/1985/documents/hf_jp-ii_hom_19850203_cuzco.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A VENEZUELA, ECUADOR, PERÚ, TRINIDAD Y TOBAGO LITURGIA DE LA PALABRA EN CUZCO HOMILÍA DEL SANTO PADRE JUAN PABLO II Domingo 3'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1986:536': {
    indexLine: "» » 16 Luxemburgi, die festo Ascensionis Domini, ad fideles .... 536",
    genre: 'homily',
    evidence: "AAS 78 (1986) p. 536 (AAS-78-1986-ocr.pdf, pdftotext, read 2026-12-28) prints 'Luxemburg!, in festo Ascensionis D. N. Iesu Christi ad Christifideles congregatos habita.* 1 1. »Verkündet das Evangelium allen Geschöpfen«. Diese Worte des Herrn gelten für jeden Tag, seit fast 2000 …' and '* Die 16 m. Maii a. 1985.'. The text names no kind of act, but speaks within the Mass: '… sich dem kirchlichen Leben entfremdet haben. Auch diesen, wo immer sie unsere Eucharistiefeier am Fest Christi Himmelfahrt verfolgen, gilt unser Gruß und unsere …'. vatican.va files it among the homilies: '16 May 1985, Mass on the Solemnity of the Ascension of the Lord - Luxembourg' (https://www.vatican.va/content/john-paul-ii/de/homilies/1985/documents/hf_jp-ii_hom_19850516_ascensione.html, read 2026-12-28), headed 'PASTORALBESUCH IN DEN NIEDERLANDEN PREDIGT VON PAPST JOHANNES PAUL II. Hochfest der Himmelfahrt'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1986:545': {
    indexLine: "1985 Mai. 17 Iprae, occasione celebrationis pro pace 545",
    genre: 'homily',
    evidence: "AAS 78 (1986) p. 545 (AAS-78-1986-ocr.pdf, pdftotext, read 2026-12-28) prints 'Dierbare vrienden, 1. Vrede zij met u ! Ik heb er prijs op gesteld naar Ieper te komen om ver schillende redenen. Vooreerst is deze stad gelegen in het hart van het slagveld van de eerste …' and '* Die 17 m. Maii a. 1985.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '17 May 1985, Solemn celebration in Ieper' (https://www.vatican.va/content/john-paul-ii/nl/homilies/1985/documents/hf_jp-ii_hom_19850517_ieper.html, read 2026-12-28), headed 'VISITA PASTORALE NEI PAESI BASSI SOLENNE CELEBRAZIONE A IEPER OMELIA DI GIOVANNI PAOLO II Venerdì, 17 maggio 1985'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1986:562': {
    indexLine: "» » 20 Bruxellis, ad artium cultores 562",
    genre: 'homily',
    evidence: "AAS 78 (1986) p. 562 (AAS-78-1986-ocr.pdf, pdftotext, read 2026-12-28) prints 'Bruxellis, ad artium cultores habita.* 1. (( Dieu n'est pas loin de chacun de nous, puisque c'est en lui que nous avons la vie, le mouvement et l'être w. C'est ainsi que P Apôtre Paul jugeait bon …' and '* Die 20 m. Maii a. 1985.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '20 May 1985, Mass for artists in Brussels' (https://www.vatican.va/content/john-paul-ii/fr/homilies/1985/documents/hf_jp-ii_hom_19850520_artisti.html, read 2026-12-28), headed 'VOYAGE APOSTOLIQUE AUX PAYS-BAS SAINTE MESSE POUR LES ARTISTES HOMÉLIE DU PAPE JEAN-PAUL II Bruxelles Lundi, 20 mai'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1986:28': {
    indexLine: "1985 Aug. 9 In Urbe Lomensi, ad Christifideles congregatos 28",
    genre: 'homily',
    evidence: "AAS 78 (1986) p. 28 (AAS-78-1986-ocr.pdf, pdftotext, read 2026-12-28) prints '1. (( Nous sommes le peuple que le Seigneur conduit de sa main )).* Aujourd'hui, au cours de cette liturgie eucharistique solennelle, vous tous, chers Frères et Soeurs, fils et filles de ce pays du …'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '8 August 1985, Eucharistic celebration in Lomé - Togo' (https://www.vatican.va/content/john-paul-ii/fr/homilies/1985/documents/hf_jp-ii_hom_19850808_lome-togo.html, read 2026-12-28), headed 'VOYAGE APOSTOLIQUE AU TOGO, EN CÔTE D'IVOIRE, AU CAMEROUN I, EN RÉPUBLIQUE CENTRAFRICAINE, AU ZAÏRE II, AU KENYA II, AU MAROC HOMÉLIE DU PAPE JEAN-PAUL II Lomé (Togo) Jeudi, 8'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1986:62': {
    indexLine: "» » 14 Banguiae, ad Christifideles 62",
    genre: 'homily',
    evidence: "AAS 78 (1986) p. 62 (AAS-78-1986-ocr.pdf, pdftotext, read 2026-12-28) prints 'Banguiae, ad Christifideles congregatos habita.* 1. (( Ce qui fait la gloire de mon Père, c'est que vous donniez beaucoup de fruits : ainsi vous serez pour moi des disciples )).* Chers Frères et …' and '* Die 14 m. Augusti a. 1985.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '14 August 1985, Eucharistic liturgy «for the Church» at \"Avenue des Martyrs\" in Bangui - Central African Republic' (https://www.vatican.va/content/john-paul-ii/fr/homilies/1985/documents/hf_jp-ii_hom_19850814_bangui.html, read 2026-12-28), headed 'VOYAGE APOSTOLIQUE AU TOGO, EN CÔTE D'IVOIRE, AU CAMEROUN I, EN RÉPUBLIQUE CENTRAFRICAINE, AU ZAÏRE II, AU KENYA II, AU MAROC HOMÉLIE DU PAPE JEAN-PAUL II Avenue des Martyrs -'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1986:77': {
    indexLine: "» » 17 Nairobiae, ad iu venta m Christianosque sponsos 77",
    genre: 'homily',
    evidence: "AAS 78 (1986) p. 77 (AAS-78-1986-ocr.pdf, pdftotext, read 2026-12-28) prints 'Nairobiae, ad iuvent a m Christianosque sponsos habita.* \"There was a wedding at Cana in Galilée. The mother of Jesus was there, and Jesus and his disciples had also been invited\". 1 Dear Brothers …' and '* Die 17 m. Augusti a. 1985.'. The text names no kind of act, but speaks to the readings of the liturgy: '… and to the many Other young people who have assemblea in this stadium. The reading from thê Gospel of Saint John helps us to enter into this thème and to under stand …'. vatican.va files it among the homilies: '17 August 1985, Mass for youth and celebration of marriages in Nairobi - Kenya' (https://www.vatican.va/content/john-paul-ii/en/homilies/1985/documents/hf_jp-ii_hom_19850817_giovani-nairobi.html, read 2026-12-28), headed 'APOSTOLIC JOURNEY TO TOGO, IVORY COAST, CAMEROON, CENTRAL AFRICAN REPUBLIC, ZAIRE, KENYA AND MOROCCO MASS FOR YOUNG PEOPLE AND CELEBRATION OF MARRIAGES HOMILY OF POPE JOHN PAUL II Nairobi (Kenya) Saturday,'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1987:73': {
    indexLine: "» » 3 Chiquinquirae, in templo sanctuario B. M. V 73",
    genre: 'homily',
    evidence: "AAS 79 (1987) p. 73 (AAS-79-1987-ocr.pdf, pdftotext, read 2026-12-28) prints 'Chiquinquirae, in templo Sanctuario Beatae Mariae Virginis habita.* 1 1. j Dichosa tú que has creído ! Como peregrino a tu Santuario de Chiquinquirá, me postro ante ti, oh Madre de Jesús, …'. The text names no kind of act, but speaks to the readings of the liturgy: '… nos entregas con amor de madre. El profeta Isaías nos dice del Mesías en la primera lectura de esta celebración litúrgica : « Se llamará su nombre : Maravilla …'. vatican.va files it among the homilies: '3 July 1986, Eucharistic Concelebration at \"Juan Pablo II\" Park in Chiquinquirá' (https://www.vatican.va/content/john-paul-ii/es/homilies/1986/documents/hf_jp-ii_hom_19860703_chiquinquira.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A COLOMBIA MISA EN EL SANTUARIO MARIANO DE CHIQUINQUIRÁ HOMILÍA DEL SANTO PADRE JUAN PABLO II Jueves 3'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1987:101': {
    indexLine: "» » 6 Carthagenae, v expleto saeculo ab Evangelio D. N. I. C. in Columbia nuntiato 101",
    genre: 'homily',
    evidence: "AAS 79 (1987) p. 101 (AAS-79-1987-ocr.pdf, pdftotext, read 2026-12-28) prints 'Queridos hermanos en el episcopado, amadísimos hermanos y hermanas: 1. ¡ Qué hermoso y significativo es el canto que acaba de salir de vuestros labios y de vuestro corazón ! « Anunciaremos tu Reino, …'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '6 July 1986, Crowning of the image of \"Our Lady of Candelora\" in Cartagena' (https://www.vatican.va/content/john-paul-ii/es/homilies/1986/documents/hf_jp-ii_hom_19860706_cartagena.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A COLOMBIA CORONACIÓN DE LA IMAGEN DE LA VIRGEN DE LA CANDELARIA EN LA EXPLANADA DE CHAMBACÚ HOMILÍA DEL SANTO PADRE JUAN PABLO II Cartagena de'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1987:310': {
    indexLine: "» » 5 Apud Paray-le-Monial 310",
    genre: 'homily',
    evidence: "AAS 79 (1987) p. 310 (AAS-79-1987-ocr.pdf, pdftotext, read 2026-12-28) prints 'Apud « Paray-le-Monial », intra fines dioecesis Augustodunensis, habita.* 1. (( Je vous donnerai un cœur nouveau ... y>} Nous nous trouvons en un lieu où ces paroles du prophète Ezékiel retentissent …'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '5 October 1986, Mass in Paray le Monial' (https://www.vatican.va/content/john-paul-ii/fr/homilies/1986/documents/hf_jp-ii_hom_19861005_paray-le-monial-francia.html, read 2026-12-28), headed 'PÈLERINAGE APOSTOLIQUE EN FRANCE HOMÉLIE DU PAPE JEAN-PAUL II Paray-le-Monial (France) Dimanche, 5'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1987:922': {
    indexLine: "» » 20 Singapurae, ad christifideles 922",
    genre: 'homily',
    evidence: "AAS 79 (1987) p. 922 (AAS-79-1987-ocr.pdf, pdftotext, read 2026-12-28) prints '\"Rejoice in the Lord always; again I will say, rejoice\". 1 Dear Archbishop Yong, Dear Cardinals and brother Bishops, Dear Brothers and Sisters, 1. I do indeed rejoice in the Lord as I celebrate the …' and '* Die 20 m. Novembris a. 1986.'. The text names no kind of act, but speaks to the readings of the liturgy: '… together in the Sacred Liturgy, following the exhortation of Saint Paul in the second reading : \"Rejoice with those who rejoice\". We who have been baptized into …'. vatican.va files it among the homilies: '20 November 1986, Singapore' (https://www.vatican.va/content/john-paul-ii/en/homilies/1986/documents/hf_jp-ii_hom_19861120_stadio-singapore.html, read 2026-12-28), headed 'APOSTOLIC PILGRIMAGE TO BANGLADESH, SINGAPORE, FIJI ISLANDS, NEW ZEALAND, AUSTRALIA AND SEYCHELLES HOMILY OF JOHN PAUL II Singapore, 20 November 1986'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1987:983': {
    indexLine: "» Dec. 1 In Insulis Seisellensibus, ad christifideles 983",
    genre: 'homily',
    evidence: "AAS 79 (1987) p. 983 (AAS-79-1987-ocr.pdf, pdftotext, read 2026-12-28) prints 'In Insulis Seisellensibus, ad Christifideles congregatos habita. Wi, mon bann frer ek ser, I en gran vwayaz lo lanmer pou vin kot zot... Me prezan nou tre kontan ki nou parmi zot, pou dir zot bonzour …' and '* Die 1 m. Decembris a. 1986.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '1 December 1986, Victoria (Seychelles)' (https://www.vatican.va/content/john-paul-ii/it/homilies/1986/documents/hf_jp-ii_hom_19861201_seychelles.html, read 2026-12-28), headed 'PELLEGRINAGGIO APOSTOLICO IN BANGLADESH, SINGAPORE, FIJI, NUOVA ZELANDA, AUSTRALIA E ISOLE SEICHELLES CONCELEBRAZIONE EUCARISTICA A VICTORIA OMELIA DI GIOVANNI PAOLO II Victoria (Seychelles), 1° dicembre'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1988:134': {
    indexLine: "1987 Apr. 1 Montisvidei, christifidelibus 134",
    genre: 'homily',
    evidence: "AAS 80 (1988) p. 134 (AAS-80-1988-ocr.pdf, pdftotext, read 2026-12-28) prints '1. (( El Señor es mi pastor »Estas palabras que la Iglesia proclama en la liturgia de hoy quiero repetirlas de nuevo para saludar cordialmente, en el nombre del Señor, Pastor de nuestras almas, a …' and '* Die 2 m. Aprilis a. 1987.'. The text names no kind of act, but speaks to the readings of the liturgy: '… las palabras del profeta se refieren al Mesías, a él mismo. 3 4. Hoy, en la lectura del Evangelio hemos escuchado a Jesús que pregunta a sus discípulos : « ¿Quién …'. vatican.va files it among the homilies: '1 April 1987, Eucharistic concelebration in Montevideo, Uruguay' (https://www.vatican.va/content/john-paul-ii/es/homilies/1987/documents/hf_jp-ii_hom_19870401_messa-montevideo.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A URUGUAY, CHILE Y ARGENTINA HOMILÍA DEL SANTO PADRE JUAN PABLO II Explanada «Tres'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1988:140': {
    indexLine: "» » 2 Iacobopoli Chiliae, suburbanis 140",
    genre: 'homily',
    evidence: "AAS 80 (1988) p. 140 (AAS-80-1988-ocr.pdf, pdftotext, read 2026-12-28) prints 'Amadísimos hermanos y hermanas en Cristo Jesús: 1. Al verme hoy en medio de vosotros, queridos pobladores de la periferia y de los barrios más pobres de Santiago, no puedo ocultaros que un inmenso …' and '* Die 2 m. Aprilis a. 1987.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '2 April 1987, Liturgy of the Word for the people of the suburb of Santiago, Chile' (https://www.vatican.va/content/john-paul-ii/es/homilies/1987/documents/hf_jp-ii_hom_19870402_incontro-emarginati.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A URUGUAY, CHILE Y ARGENTINA CELEBRACIÓN DE LA PALABRA CON LOS HABITANTES DE LAS \"POBLACIONES\" DE SANTIAGO HOMILÍA DEL SANTO PADRE JUAN PABLO II Santiago de'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1988:193': {
    indexLine: "» » 5 Saltae, V imminente saeculo ab Evangelio in America nun­ tiato 193",
    genre: 'homily',
    evidence: "AAS 80 (1988) p. 193 (AAS-80-1988-ocr.pdf, pdftotext, read 2026-12-28) prints '(( Les prediqué que era necesario arrepentirse y convertirse a Dios, manifestando su conversión en obras »- 1 Amadísimos hermanos y hermanas: 1. Con estas palabras, recogidas en el libro de los …' and '* Die 8 m. Aprilis a. 1987.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '8 April 1987, Liturgy of the Word in Salta, Argentina' (https://www.vatican.va/content/john-paul-ii/es/homilies/1987/documents/hf_jp-ii_hom_19870408_celebraz-salta.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A URUGUAY, CHILE Y ARGENTINA CELEBRACIÓN DE LA PALABRA EN SALTA HOMILÍA DEL SANTO PADRE JUAN PABLO II Miércoles 8'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1988:178': {
    indexLine: "» » 7 Temuci, in Chilia, autocthonibus et agricolis . ; 178",
    genre: 'homily',
    evidence: "AAS 80 (1988) p. 178 (AAS-80-1988-ocr.pdf, pdftotext, read 2026-12-28) prints 'Temuci, ad autochtones et agrícolas habita.* ¡ Alabado sea Jesucristo ! Queridos hermanos y hermanas: 1. Mi corazón se siente feliz al encontrarme hoy con los habitantes de La Frontera en esta ciudad …' and '* Die 5 m. Aprilis a. 1987.'. The text names no kind of act, but speaks to the readings of the liturgy: '… y responsable, como co­ rresponde a la dignidad humana y cristiana. 3. En la lectura de la carta a los Colosenses que hace poco hemos escuchado, el Apóstol nos pide, …'. vatican.va files it among the homilies: '5 April 1987, Liturgy of the Word with the rural workers and aboriginals in Temuco, Chile' (https://www.vatican.va/content/john-paul-ii/es/homilies/1987/documents/hf_jp-ii_hom_19870405_campesinos-indigeni.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A URUGUAY, CHILE Y ARGENTINA CELEBRACIÓN DE LA PALABRA CON LOS CAMPESINOS Y LOS INDÍGENAS HOMILÍA DEL SANTO PADRE JUAN PABLO II Temuco (Chile)'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1988:200': {
    indexLine: "» » 9 Paranae, ad mîgratores temporis elapsi et praesentis .... 200",
    genre: 'homily',
    evidence: "AAS 80 (1988) p. 200 (AAS-80-1988-ocr.pdf, pdftotext, read 2026-12-28) prints '(( Nuestros antepasados ... reconociendo que eran extranjeros y pere­ grinos sobre la tierra ... buscaban una patria »1 Amados Hermanos en el episcopado, queridísimos hermanos y hermanas : 1. Nos …' and '* Die 9 m. Aprilis a. 1987.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '9 April 1987, Liturgy of the Word reflecting on the theme of immigration in Paraná, Argentina' (https://www.vatican.va/content/john-paul-ii/es/homilies/1987/documents/hf_jp-ii_hom_19870409_celebraz-parana.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A URUGUAY, CHILE Y ARGENTINA CELEBRACIÓN DE LA PALABRA SOBRE EL TEMA DE LA INMIGRACIÓN HOMILÍA DEL PAPA JUAN PABLO II Aeropuerto de Paraná'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1988:221': {
    indexLine: "» » 11 Rosarii, christifidelibus 221",
    genre: 'homily',
    evidence: "AAS 80 (1988) p. 221 (AAS-80-1988-ocr.pdf, pdftotext, read 2026-12-28) prints 'Rosarii, ad viros et mulieres laicos Christifideles habita.* (( Vosotros sois la sal de la tierra (...) vosotros sois la luz del mundo )).* 1. Sean estas palabras de Jesús, apenas escuchadas en la …' and '* Die 11 m. Aprilis a. 1987.'. The text names no kind of act, but speaks to the readings of the liturgy: '… la luz del mundo )).* 1. Sean estas palabras de Jesús, apenas escuchadas en la lectura del Evangelio, portadoras de mi saludo a todos los aquí reunidos. ¡ Con cuánta …'. vatican.va files it among the homilies: '11 April 1987, Holy Mass in Rosario, Argentina' (https://www.vatican.va/content/john-paul-ii/es/homilies/1987/documents/hf_jp-ii_hom_19870411_messa-rosario.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A URUGUAY, CHILE Y ARGENTINA HOMILÍA DEL SANTO PADRE JUAN PABLO II Parque Independencia'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1988:305': {
    indexLine: "» » » Monasterii, christifidelibus 305",
    genre: 'homily',
    evidence: "AAS 80 (1988) p. 305 (AAS-80-1988-ocr.pdf, pdftotext, read 2026-12-28) prints 'Monasterii, ad Christifideles ad Vesperas congregatos.* Verehrter Herr Bischof, liebe Brüder und Schwestern! Als Bischof von Rom und Nachfolger des Apostels Petrus freue ich mich von Herzen, heute in …' and '* Die 1 m. Maii a. 1987.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '1 May 1987, Liturgy of the Word with the faithful of Münster' (https://www.vatican.va/content/john-paul-ii/de/homilies/1987/documents/hf_jp-ii_hom_19870501_fedeli-munster.html, read 2026-12-28), headed 'APOSTOLISCHE REISE IN DIE BUNDESREPUBLIK DEUTSCHLAND WORTGOTTESDIENST MIT DEN GLÄUBIGEN IN MÜNSTER PREDIGT VON JOHANNES PAUL II. Schlossplatz (Münster) - Freitag,'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1988:327': {
    indexLine: "» » 4 Noviomagi seu Spirae, christifidelibus 327",
    genre: 'homily',
    evidence: "AAS 80 (1988) p. 327 (AAS-80-1988-ocr.pdf, pdftotext, read 2026-12-28) prints 'Noviomagi seu Spirae, ad Christifideles congregatos.* »Gnade sei mit euch und Friede von Gott, unserem Vater, und dem Herrn Jesus Christus«. Mit diesem Segenswunsch des Apostels Paulus grüße ich euch …'. The text names no kind of act, but speaks to the readings of the liturgy: '… Schwestern ! 1. »Komm herüber nach Mazedonien und hilf uns!«. Diese Worte der heutigen ersten Lesung hörte der Apostel Paulus in einer Vision auf einer Missionsreise an …'. vatican.va files it among the homilies: '4 May 1987, Eucharistic concelebration in the square before the Cathedral of Speyer' (https://www.vatican.va/content/john-paul-ii/de/homilies/1987/documents/hf_jp-ii_hom_19870504_conceleb-spira.html, read 2026-12-28), headed 'APOSTOLISCHE REISE IN DIE BUNDESREPUBLIK DEUTSCHLAND PREDIGT VON JOHANNES PAUL II. Dom zu Speyer -'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1988:398': {
    indexLine: "» » » Lublini, ad docentes alumnosque catholicae Universitatis . . . 398",
    genre: 'homily',
    evidence: "AAS 80 (1988) p. 398 (AAS-80-1988-ocr.pdf, pdftotext, read 2026-12-28) prints '1. Wysłuchaliśmy słów Ewangelii Janowej, od których zaczyna się opis Ostatniej Wieczerzy. Opis ten wprowadza nas w stan duszy Jezusa Chrystusa u początku wydarzeń paschalnych. ((Jezus... wiedząc, że …' and '* Die 9 m. Iunii a. 1987.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '9 June 1987, Liturgy of the Word at the Catholic University of Lublin' (https://www.vatican.va/content/john-paul-ii/pl/homilies/1987/documents/hf_jp-ii_hom_19870609_celebraz-parola-lublino.html, read 2026-12-28), headed 'VIAGGIO APOSTOLICO IN POLONIA CELEBRAZIONE DELLA PAROLA NELL ’UNIVERSITÀ CATTOLICA DI LUBLINO OMELIA DI GIOVANNI PAOLO II Martedì, 9 giugno 1987'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1988:424': {
    indexLine: "» » 11 Stettini, ad christianos coniuges 424",
    genre: 'homily',
    evidence: "AAS 80 (1988) p. 424 (AAS-80-1988-ocr.pdf, pdftotext, read 2026-12-28) prints 'Stettini, ad Christianos coniuges habita.* 1. (( ... że cię nie opuszczę aż do śmierci)). Drodzy Bracia i Siostry! Synowie i córki Kościoła na ziemi szcze­ cińskiej ! Dziękuję Waszemu Biskupowi za …'. The text names no kind of act, but speaks to the readings of the liturgy: '… Dzisiaj także do tego Was zapraszam, abyście razem ze mną rozważyli wszystkie czytania liturgii z uroczystości Najświętszej Ro­ dziny, którą tu, w …'. vatican.va files it among the homilies: '11 June 1987, Eucharistic concelebration in Stettin' (https://www.vatican.va/content/john-paul-ii/pl/homilies/1987/documents/hf_jp-ii_hom_19870611_messa-stettino.html, read 2026-12-28), headed 'VIAGGIO APOSTOLICO IN POLONIA OMELIA DI GIOVANNI PAOLO II Stettino - Mercoledì, 10'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1988:441': {
    indexLine: "» » » Gedani, nautis . . 441",
    genre: 'homily',
    evidence: "AAS 80 (1988) p. 441 (AAS-80-1988-ocr.pdf, pdftotext, read 2026-12-28) prints '1. Benedicite, maria et flumina, Domino. « Błogosławcie Pana, morza i rzeki. Błogosław Pana, wszystka ziemio )).* Trzeba, ażeby na tym miejscu odezwał się kantyk całego stworzenia, które oddaje …' and '* Die 12 m. Iunii a. 1987.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '11 June 1987, Liturgy of the Word with the people of the sea in Gdynia' (https://www.vatican.va/content/john-paul-ii/pl/homilies/1987/documents/hf_jp-ii_hom_19870611_gente-mare.html, read 2026-12-28), headed 'VIAGGIO APOSTOLICO IN POLONIA CELEBRAZIONE DELLA PAROLA CON LA GENTE DEL MARE OMELIA DI GIOVANNI PAOLO II Molo della Piazza Ko'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1988:448': {
    indexLine: "» » 12 Gedani, ad iuventam . . . 448",
    genre: 'homily',
    evidence: "AAS 80 (1988) p. 448 (AAS-80-1988-ocr.pdf, pdftotext, read 2026-12-28) prints 'Gedani, ad iuvetitam habita.* 1. Wam, którzy jesteście dziś zgromadzeni tu, na Westerplatte, Wam, młode pokolenie ludzi polskiego morza i Pomorza i Wam, młodym na całej ojczystej ziemi, przekazuję …' and '* Die 12 m. Iunii a. 1987.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '12 June 1987, Liturgy of the Word for the young people in Westerplatte Peninsula (Danzig)' (https://www.vatican.va/content/john-paul-ii/pl/homilies/1987/documents/hf_jp-ii_hom_19870612_giovani-danzica.html, read 2026-12-28), headed 'VIAGGIO APOSTOLICO IN POLONIA CELEBRAZIONE DELLA PAROLA CON I GIOVANI DI DANZICA OMELIA DI GIOVANI PAOLO II Penisola di Westerplatte di'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1988:456': {
    indexLine: "» » » Gedani, ad opifices 456",
    genre: 'homily',
    evidence: "AAS 80 (1988) p. 456 (AAS-80-1988-ocr.pdf, pdftotext, read 2026-12-28) prints '1. (( Twoja cześć, chwała, nasz wieczny Panie )). Gdy wyrusza procesja na Boże Ciało, rozlega się wśród ulic miasta albo wśród wiejskich dróg ta staropolska pieśń. W tych dniach ten hymn wspaniały …' and '* Die 12 m. Iunii a. 1987.'. The text names no kind of act, but speaks to the readings of the liturgy: '… I pozostają wciąż zadaniem do spełnienia! 7. Przejdźmy jeszcze do drugiego czytania dzisiejszej liturgii. ((Jeden drugiego brzemiona noście » — pisze …'. vatican.va files it among the homilies: '12 June 1987, Mass for the representatives of the world of labour in Danzig' (https://www.vatican.va/content/john-paul-ii/pl/homilies/1987/documents/hf_jp-ii_hom_19870612_mondo-lavoro-danzica.html, read 2026-12-28), headed 'VIAGGIO APOSTOLICO IN POLONIA MESSA PER IL MONDO DEL LAVORO A DANZICA OMELIA DI GIOVANNI PAOLO II Venerdì, 12 giugno 1987'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1988:476': {
    indexLine: "» » » Varsaviae, in templo S. Crucis, ad homines studiis et artibus liberalibus excultos 476",
    genre: 'homily',
    evidence: "AAS 80 (1988) p. 476 (AAS-80-1988-ocr.pdf, pdftotext, read 2026-12-28) prints 'Varsaviae, in templo S. Crucis, ad homines studiis et artibus liberalibus excultos habita.* Drodzy Państwo! Czcigodni Bracia i Siostry! 1. Pozwólcie, że nawiążę do fragmentu z Dziejów Apostolskich, …' and '* Die 13 m. Iunii a. 1987.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '13 June 1987, Liturgy of the Word for the world of culture and art in Warsaw' (https://www.vatican.va/content/john-paul-ii/pl/homilies/1987/documents/hf_jp-ii_hom_19870613_mondo-cultura-varsavia.html, read 2026-12-28), headed 'VIAGGIO APOSTOLICO IN POLONIA CELEBRAZIONE DELLA PAROLA CON IL MONDO DELLA CULTURA E DELL ’ARTE OMELIA DI GIOVANNI PAOLO II Chiesa della Santa Croce'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1989:211': {
    indexLine: "1988 Iun. 23 Vindobonae, christifidelibus 211",
    genre: 'homily',
    evidence: "AAS 81 (1989) p. 211 (AAS-81-1989-ocr.pdf, pdftotext, read 2026-12-28) prints 'Liebe Brüder und Schwestern in Christus! 1. »Es trat ein Mensch auf, der von Gott gesandt war; sein Name war Johannes. Er kam als Zeuge, um Zeugnis abzulegen für das Licht, damit alle durch ihn zum …'. The text names no kind of act, but speaks to the readings of the liturgy: '… für das Licht«. 2 Der Prolog des Johannesevangeliums, in dem sich diese Worte der heutigen Lesung finden, lenkt unseren gläubigen Blick auf das Geheim* Die 23 m. …'. vatican.va files it among the homilies: '23 June 1988, Celebration of the Vespers in the Cathedral of Vienna' (https://www.vatican.va/content/john-paul-ii/de/homilies/1988/documents/hf_jp-ii_hom_19880623_duomo-vienna.html, read 2026-12-28), headed 'PASTORALBESUCH IN ÖSTERREICH VESPER UND VIGIL AM FEST DES HL. JOHANNES DES TÄUFERS PREDIGT VON J OHANNES PAUL II. Stephansdom - Donnerstag,'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1989:222': {
    indexLine: "» » » In aëronavium portu Trausford, christifidelibus ex Austria, Hungaria et Croatia 222",
    genre: 'homily',
    evidence: "AAS 81 (1989) p. 222 (AAS-81-1989-ocr.pdf, pdftotext, read 2026-12-28) prints 'Liebe Brüder und Schwestern! 1. »Herr, du hast mich erforscht, und du kennst mich alle meine Wege sind dir bekannt«. 1 So beten wir mit dem Psalmisten in der heutigen Liturgie. Seine Worte drücken …' and '* Die 24 m. Iunii a. 1988.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '24 June 1988, Holy Mass on the feast of Saint John the Baptist in Eisenstadt-Trausdorf' (https://www.vatican.va/content/john-paul-ii/de/homilies/1988/documents/hf_jp-ii_hom_19880624_eisenstadt-trausdorf.html, read 2026-12-28), headed 'PASTORALBESUCH IN ÖSTERREICH H L. MESSE AM FEST DES HL. JOHANNES DES TÄUFERS PREDIGT VON J OHANNES PAUL II. Flughafen Eisenstadt-Trausdorf -'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1989:350': {
    indexLine: "» » 18 Ad christifideles 350",
    genre: 'homily',
    evidence: "AAS 81 (1989) p. 350 (AAS-81-1989-ocr.pdf, pdftotext, read 2026-12-28) prints 'Maputi, ad Christifideles congregatos habita.* 1. (( Senhor, salvai-me pelo vosso nome, e com o vosso poder fazei-me justiça » . 1 Amados irmâos e irmàs, Reunidos hoje nesta cidade, que é a capital …'. The text names no kind of act, but speaks to the readings of the liturgy: '… ser ... o servo de todos». 10 11 1 2 13 6. Refere-se ao mesmo assunto também a segunda Leitura, tirada da Carta do Apóstolo Säo Tiago. Nela se contém urna …'. vatican.va files it among the homilies: '18 September 1988, Holy Mass in the Stadium of \"Machava\" in Maputo (Mozambique)' (https://www.vatican.va/content/john-paul-ii/pt/homilies/1988/documents/hf_jp-ii_hom_19880918_mozambico-maputo.html, read 2026-12-28), headed 'VIAGEM APOSTÓLICA DO PAPA JOÃO PAULO II AO ZIMBÁBUE, BOTSUANA, LESOTO, SUAZILÂNDIA E MOÇAMBIQUE 10-19 DE SETEMBRO DE 1988 CELEBRAÇÃO EUCARÍSTICA NO « ESTÁDIO DE MACHAVA » HOMILIA DO SANTO PADRE Maputo, Moçambique Domingo, 18 de'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1989:1231': {
    indexLine: "» » 30 Ob decretos Victoriae Rosoamanarivo Beatorum honores . . 1231",
    genre: 'homily',
    evidence: "AAS 81 (1989) p. 1231 (AAS-81-1989-ocr.pdf, pdftotext, read 2026-12-28) prints 'Tananarivi, ob decretos Servae Dei Victoriae Rasoamanarivo caelitum Beatorum honores habita.* 1. Derào i Jesòa Kristy Tòmpo ! [Loué soit Jésus Ohrist!]. « Si quelqu'un m'aime, il restera fidèle à ma …'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '30 April 1989, Beatification of Vittoria Rasoamanarivo in Antananarivo, Madagascar' (https://www.vatican.va/content/john-paul-ii/fr/homilies/1989/documents/hf_jp-ii_hom_19890430_antananarivo.html, read 2026-12-28), headed 'VOYAGE APOSTOLIQUE À MADAGASCAR, LA R ÉUNION, ZAMBIE ET MALAWI SOLENNELLE B É ATIFICATION DE VICTOIRE RASOAMANARIVO HOM É LIE DE JEAN-PAUL II Antananarivo (Madagascar) Dimanche , 30 avril 1989 1.'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1990:164': {
    indexLine: "» » 10 Iogiacartae, Christifidelibus 164",
    genre: 'homily',
    evidence: "AAS 82 (1990) p. 164 (AAS-82-1990-ocr.pdf, pdftotext, read 2026-12-28) prints 'Dear Brothers and Sisters, Para putera-puteriku yang tarkasih dalam Kristus, khususnya yang berasal dari keuskupan Agung Semarang, keuskupan Purwokerto, Surabaya, Malang, Denpasar, Banjarmasin, …' and '* Die 10 m. Octobris a. 1989.'. The text names no kind of act, but speaks to the readings of the liturgy: '… through ali nations and cultures. As Saint Paul says to the Philippians in our first reading, Christ is constantly \"enCouraging\" self-sacrifìcing love. love\" 19 …'. vatican.va files it among the homilies: '10 October 1989, Holy Mass for the faithful of the Archdiocese of Semarang in Yogyakarta, Indonesia' (https://www.vatican.va/content/john-paul-ii/en/homilies/1989/documents/hf_jp-ii_hom_19891010_yogyakarta.html, read 2026-12-28), headed 'APOSTOLIC JOURNEY TO THE FAR EAST AND MAURITIUS HOLY MASS FOR THE FAITHFUL OF THE ARCHDIOCESE OF SEMARANG HOMILY OF HIS HOLINESS JOHN PAUL II Yogyakarta (Indonesia)'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1990:181': {
    indexLine: "» » 14 In Ludoviciano Portu, Christifidelibus 181",
    genre: 'homily',
    evidence: "AAS 82 (1990) p. 181 (AAS-82-1990-ocr.pdf, pdftotext, read 2026-12-28) prints '1. (( Seigneur, Dieu de nos pères, que le ciel et la terre te bénissent, ainsi que toutes les créatures qui s'y trouvent y). 1 En prononçant cette prière du Livre de Tobie, chers Frères et Sœurs qui …' and '* Die 14 m. Octobris a. 1989.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '14 October 1989, Celebration in the park of \"Marie Reine de la Paix\" in Port Louis (Mauritius)' (https://www.vatican.va/content/john-paul-ii/fr/homilies/1989/documents/hf_jp-ii_hom_19891014_port-louis.html, read 2026-12-28), headed 'VOYAGE APOSTOLIQUE EN EXTR Ê ME ORIENT ET À MAURICE C ÉLÉ BRATION AU PARC DU MONUMENT «MARIE REINE DE LA PAIX» HOM É LIE DE JEAN-PAUL II Port-Louis (Maurice) Samedi, 14 octobre 1989 1. «Seigneur,'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1990:804': {
    indexLine: "1990 Ian. 26 Praiae, in Fortunatis Insulis, Christifidelibus 804",
    genre: 'homily',
    evidence: "AAS 82 (1990) p. 804 (AAS-82-1990-ocr.pdf, pdftotext, read 2026-12-28) prints 'Amados irmäos e irmäs em Cristo: 1. « Dai ao Senhor, ó familias dos povos, / dai ao Senhor gloria e poder, / dai ao Senhor a gloria do seu nome ».* Com estas palavras do Salmista, a Liturgia convida …' and '* Die 26 m. Ianuarii a. 1990.'. The text names no kind of act, but speaks to the readings of the liturgy: '… misericordia e paz, da parte de Deus Pai », como 4 proclamava Sao Paulo, na primeira Leitura de hoje. Trouxe-nos a vida eterna que Deus Pai nos prometerá n'Ele. …'. vatican.va files it among the homilies: '26 January 1990, Liturgy of the Word in Praia (Cape Verde)' (https://www.vatican.va/content/john-paul-ii/pt/homilies/1990/documents/hf_jp-ii_hom_19900126_capo-verde-praia.html, read 2026-12-28), headed 'VIAGEM APOSTÓLICA DO PAPA JOÃO PAULO II A CABO VERDE, GUINÉ-BISSAU, MALI E BURKINA FASO [25 DE JANEIRO - 1º DE FEVEREIRO] CELEBRAÇÃO NA ESPLANADA DE «QUEBRA CANELA» EM PRAIA HOMILIA DO SANTO PADRE Praia (Cabo Verde), Sexta-feira, 26'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1990:811': {
    indexLine: "» » 28 Bamaci, in Malia, Christifidelibus 811",
    genre: 'homily',
    evidence: "AAS 82 (1990) p. 811 (AAS-82-1990-ocr.pdf, pdftotext, read 2026-12-28) prints '1. (( Vous êtes la lumière du monde ... Vous êtes le sel de la terre )).* Chers frères et sœurs, Ces paroles, le Seigneur Jésus les a adressées à ses disciples. Il continue à les adresser à ceux et à …' and '* Die 28 m. Ianuarii a. 1990.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '28 January 1990, Holy Mass in Bamako (Mali)' (https://www.vatican.va/content/john-paul-ii/fr/homilies/1990/documents/hf_jp-ii_hom_19900128_bamako.html, read 2026-12-28), headed 'VOYAGE APOSTOLIQUE AU CAP VERT, GUINÉE BISSAU, MALI, BURKINA-FASO ET TCHAD CÉLÉBRATION DE LA MESSE DANS LE STADE «OMNISPORT» HOMÉLIE DU PAPE JEAN-PAUL II Bamako (Mali) Dimanche 28'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1990:1408': {
    indexLine: "» » 7 Vera Cruce, V exeunte saeculo ab Evangelio in Mexico nuntiato 1408",
    genre: 'homily',
    evidence: "AAS 82 (1990) p. 1408 (AAS-82-1990-ocr.pdf, pdftotext, read 2026-12-28) prints 'Verae Crucis, V exeunte saeculo ab Evangelio in Mexico nuntiato.* Amadísimos hermanos y hermanas : 1. Desde las orillas del golfo de México, camino providencial para la llegada del Evangelio a esta …' and '* Die 7 m. Maii a. 1990.'. The text names no kind of act, but speaks to the readings of the liturgy: '… el Evangelio a todas las naciones, —que como acabamos de escuchar en la lectura del evangelio de san Marcos, Cristo encomendó a su Iglesia— es una responsabilidad …'. vatican.va files it among the homilies: '7 May 1990, Liturgy of the Word in Veracruz (Mexico)' (https://www.vatican.va/content/john-paul-ii/es/homilies/1990/documents/hf_jp-ii_hom_19900507_veracruz.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A MÉXICO Y CURAÇAO LITURGIA DE LA PALABRA EN EL MALECÓN DE VERACRUZ HOMILÍA DEL SANTO PADRE JUAN PABLO II Veracruz, México'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1990:1415': {
    indexLine: "» » 8 Ioannopoli a Lacubus, ad iuventam 1415",
    genre: 'homily',
    evidence: "AAS 82 (1990) p. 1415 (AAS-82-1990-ocr.pdf, pdftotext, read 2026-12-28) prints 'Ioannopoli a Lacubus, ad Mexici iuventam habita.* Queridos jóvenes : 1. Ha llegado para mí uno de los momentos más esperados de mi viaje a México : el encuentro con vosotros los jóvenes. He sabido la …' and '* Die 8 m. Maii a. 1990.'. The text names no kind of act, but speaks to the readings of the liturgy: '… de María, la madre de Jesús, y de sus hermanos», hemos escuchado en la primera lectura de nuestra celebración eucaristica. 10 María estaba presente en …'. vatican.va files it among the homilies: '8 May 1990, Holy Mass for the youth in San Juan de los Lagos (Mexico)' (https://www.vatican.va/content/john-paul-ii/es/homilies/1990/documents/hf_jp-ii_hom_19900508_san-juan-de-los-lagos.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A MÉXICO Y CURAÇAO SANTA MISA PARA LOS JÓVENES EN LA EXPLANADA DE «EL ROSARIO» HOMILÍA DEL SANTO PADRE JUAN PABLO II San Juan'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1990:1428': {
    indexLine: "» » 10 Chihuahuae, ad coniuges Christianos 1428",
    genre: 'homily',
    evidence: "AAS 82 (1990) p. 1428 (AAS-82-1990-ocr.pdf, pdftotext, read 2026-12-28) prints '(( Dichoso el seno que te llevó y los pechos que te criaron 1. Una mujer de la muchedumbre que seguía a Jesús de Nazaret, una de aquellas que escuchaban sus enseñanzas, expresó con estas palabras su …' and '* Die 10 m. Maii a. 1990.'. The text names no kind of act, but speaks to the readings of the liturgy: '… demás ». 7 Esta perspectiva adquiere más amplias dimensiones a la luz de la primera lectura bíblica que hemos escuchado y que alude a aquella mujer, María, de …'. vatican.va files it among the homilies: '10 May 1990, Liturgy of the Word in Chihuahua (Mexico)' (https://www.vatican.va/content/john-paul-ii/es/homilies/1990/documents/hf_jp-ii_hom_19900510_chihuahua.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A MÉXICO Y CURAÇAO CELEBRACIÓN DE LA PALABRA CON LAS FAMILIAS HOMILÍA DEL SANTO PADRE JUAN PABLO II Chihuahua, México'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1990:1434': {
    indexLine: "» » 11 Tuxtlae, ad autochthones vulgo Trotzil et Zoque cognominatos 1434",
    genre: 'homily',
    evidence: "AAS 82 (1990) p. 1434 (AAS-82-1990-ocr.pdf, pdftotext, read 2026-12-28) prints 'Tuxtlae, ad autoctones vulgo Trotzil et Zoque cognominatos habita.* Amadísimos hermanos y hermanas: 1. Me siento muy feliz por encontrarme en Tuxtla Gutiérrez, bella capital del Estado de Chiapas, …' and '* Die 11 m. Maii a. 1990.'. The text names no kind of act, but speaks to the readings of the liturgy: '… : aman vuestras personas, vuestra cultura, vuestras tradiciones ». 2. En la primera lectura que hemos .escuchado, el profeta Isaías pone en labios del pueblo …'. vatican.va files it among the homilies: '11 May 1990, Liturgy of the Word in Tuxtla Gutiérrez (Mexico)' (https://www.vatican.va/content/john-paul-ii/es/homilies/1990/documents/hf_jp-ii_hom_19900511_tuxtla-gutierrez.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A MÉXICO Y CURA ÇAO LITURGIA DE LA PALABRA EN LA COLONIA «PATRIA NUEVA» HOMILÍA DEL SANTO PADRE JUAN PABLO II Tuxtla Gutiérrez,'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1991:230': {
    indexLine: "» » » In Litore Eburneo, dum novum templum D. N. a Pace dedicat 230",
    genre: 'homily',
    evidence: "AAS 83 (1991) p. 230 (AAS-83-1991-ocr.pdf, pdftotext, read 2026-12-28) prints '1. (( Vous êtes le temple de Dieu. L'Esprit de Dieu habite en vous »Frères et sœurs, ces paroles de l'Apôtre Paul sont au cœur de cette liturgie solennelle pour la dédicace de la Basilique Notre-Dame …' and '* Die 10 m. Septembris a. 1990.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '10 September 1990, Consecration of the Basilica of Notre Dame de la Paix in Yamoussoukro (Ivory Coast)' (https://www.vatican.va/content/john-paul-ii/fr/homilies/1990/documents/hf_jp-ii_hom_19900910_yamoussoukro.html, read 2026-12-28), headed 'VOYAGE APOSTOLIQUE EN TANZANIE, BURUNDI, RWANDA ET YAMOUSSOUKRO DÉDICACE DE LA BASILIQUE DE «NOTRE-DAME DE LA PAIX» HOMÉLIE DU PAPE JEAN-PAUL II Yamoussoukro (Côte-d’Ivoire) Lundi, 10'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1992:878': {
    indexLine: "» » 15 In area templi sanctuarii Beatae Mariae Virginis Claromontanae ad iuventam ex omnibus nationibus congregatami habita . 878",
    genre: 'homily',
    evidence: "AAS 84 (1992) p. 878 (AAS-84-1992-ocr.pdf, pdftotext, read 2026-12-28) prints 'In area templi sanctuarii Beatae Mariae Virginis Claromontanae ad iuventam ex omnibus nationibus congregatam habita.* 1. « Wszyscy ci, których prowadzi Duch Boży, są synami Bożymi ». 1 Młodzi …' and '* Die 15 m. Augusti a. 1991.'. The text names itself a homily: '… bracia i siostry z Polski i z różnych stron świata. Z drżeniem rozpoczynam tę homilię, wypowiadaną w całości w języku polskim. A jeżeli coś jest dla mnie …'. vatican.va files it among the homilies: '15 August 1991, Sixth World Youth Day - Czestochowa' (https://www.vatican.va/content/john-paul-ii/pl/homilies/1991/documents/hf_jp-ii_hom_19910815_jasna-gora-gmg.html, read 2026-12-28), headed 'VIAGGIO APOSTOLICO IN POLONIA E UNGHERIA VI GIORNATA MONDIALE DELLA GIOVENTÙ OMELIA DI GIOVANNI PAOLO II Spianata antistante le mura'. A homily: the text names itself one (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1992:892': {
    indexLine: "» » 16 Strigoniae, in area metropolitam templi ad Christifideles con­ gregatos habita 892",
    genre: 'homily',
    evidence: "AAS 84 (1992) p. 892 (AAS-84-1992-ocr.pdf, pdftotext, read 2026-12-28) prints 'Strigoniae, in area metropolitani templi ad Christifid eles congregatos habita.* 1. « Az Úr az én pásztorom ». Vajon nem erre gondolt­e Simon Péter a genezáreti tónál? Nem ez jutott­e eszébe, amikor …' and '* Die 16 m. Angusti a. 1991.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '16 August 1991, Cathedral Basilica of Esztergom' (https://www.vatican.va/content/john-paul-ii/it/homilies/1991/documents/hf_jp-ii_hom_19910816_messa-esztergom.html, read 2026-12-28), headed 'VIAGGIO APOSTOLICO IN POLONIA E UNGHERIA (13-20 AGOSTO 1991) OMELIA DI GIOVANNI PAOLO II Piazza antistante la Basilica'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1992:897': {
    indexLine: "» » 20 Budapestini, in festo sancti Stephani Hungariae regis, ad Chri­ stifideles congregatos habita 897",
    genre: 'homily',
    evidence: "AAS 84 (1992) p. 897 (AAS-84-1992-ocr.pdf, pdftotext, read 2026-12-28) prints 'Budapestini, in festo sancti Stephani Hungariae regis, ad Christifideles congre­ gatos habita.* 1. « Sziklára építette házát ». í m e István, Magyarország királya, a szent, aki lerakta házatok alap­ …' and '* Die 20 m. Augusti a. 1991.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '20 August 1991, Mass on the Feast of Saint Stephen, Patron of Hungary - Budapest' (https://www.vatican.va/content/john-paul-ii/it/homilies/1991/documents/hf_jp-ii_hom_19910820_messa-budapest.html, read 2026-12-28), headed 'VIAGGIO APOSTOLICO IN POLONIA E UNGHERIA (13-20 AGOSTO 1991) SANTA MESSA NEL GIORNO DELLA FESTA DI SANTO STEFANO PATRONO D'UNGHERIA OMELIA DI GIOVANNI PAOLO II Piazza degli Eroi (Budapest)'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1992:620': {
    indexLine: "» » 14 Sancti Ludovici in Maragnano ad Christifideles congregatos . . 620",
    genre: 'homily',
    evidence: "AAS 84 (1992) p. 620 (AAS-84-1992-ocr.pdf, pdftotext, read 2026-12-28) prints 'Sancti Ludovici in Maragnano ad Christifideles congregatos.* 1. « Foi do agrado de vosso Pai dar-vos o Reino Jesus de Nazaré anuncia a vinda sobre a terra do reino de Deus. É o dom do Pai eterno. E o …' and '* Die 14 m. Octobris a. 1991.'. The text names no kind of act, but speaks to the readings of the liturgy: '… rnern, de um rico egoísta, é da mesma forma apresentado pelo profeta Isaías na primeira leitura como um problema social. Nao é difícil comprovar naquela parábola, à …'. vatican.va files it among the homilies: '14 October 1991, Mass for the faithful of the Archdiocese of São Luís, Brazil' (https://www.vatican.va/content/john-paul-ii/pt/homilies/1991/documents/hf_jp-ii_hom_19911014_sao-luis.html, read 2026-12-28), headed 'VIAGEM APOSTÓLICA DO PAPA JOÃO PAULO II AO BRASIL [12-21 DE OUTUBRO DE 1991] HOMILIA DO SANTO PADRE NA MISSA CELEBRADA PARA OS'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1993:500': {
    indexLine: "1992 Iun. 6 In Insula S. Thomae et Principis ad Christifideles congregatos habita 500",
    genre: 'homily',
    evidence: "AAS 85 (1993) p. 500 (AAS-85-1993-ocr.pdf, pdftotext, read 2026-12-28) prints '1. « A palavra de Cristo permaneça em vos abundantemente ».* Saúdo em nome de Cristo a Igreja que está nas Ilhas de Säo Tomé e Príncipe. Saúdo a todos os que aqui se encontram, com a palavra da …' and '* Die 7 m. Iunii a. 1992.'. The text names no kind of act, but speaks within the Mass: '… 2 Presidente e demais Autoridades, a quem agradeço a presença e participaçao nesta Eucaristia. 2. A verdade divina contida no Verbo Incarnado é ao mesmo tempo a …'. vatican.va files it among the homilies: '6 June 1992, Mass in São Tomé' (https://www.vatican.va/content/john-paul-ii/pt/homilies/1992/documents/hf_jp-ii_hom_19920606_sao-tome.html, read 2026-12-28), headed 'VIAGEM APOSTÓLICA DO PAPA JOÃO PAULO II A ANGOLA E SÃO TOMÉ E PRÍNCIPE (4 - 10 DE JUNHO DE 1992) HOMILIA DO SANTO PADRE NA PRAÇA DIANTE DO PALÁCIO'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1993:510': {
    indexLine: "» » » Luandae, V expleto saeculo ab Evangelio ibi nuntiato habita . 510",
    genre: 'homily',
    evidence: "AAS 85 (1993) p. 510 (AAS-85-1993-ocr.pdf, pdftotext, read 2026-12-28) prints 'Luandae, V expleto saeculo ab Evangelio ibi nuntiato habita.* 1. « Enviai o vosso Espirito e renovareis a face da terra ». 2 Este grito do Salmista do Antigo Testamento tem o seu cumprimento no dia …' and '* Die 7 m. Iunii a. 1992.'. Neither the heading nor the text names the kind of act (the text is silent). vatican.va files it among the homilies: '7 June 1992, Closing of the Commemorative Year on the Fifth Centenary of Evangelization of Angola, Luanda' (https://www.vatican.va/content/john-paul-ii/pt/homilies/1992/documents/hf_jp-ii_hom_19920607_luanda-angola.html, read 2026-12-28), headed 'VIAGEM APOSTÓLICA DO PAPA JOÃO PAULO II A ANGOLA E SÃO TOMÉ E PRÍNCIPE (4 - 10 DE JUNHO DE 1992) HOMILIA DO SANTO PADRE DURANTE A CONCELEBRAÇÃO DA SANTA'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1993:802': {
    indexLine: "» » 12 Sancti Dominici, in templo sanctuario « de Altagracia » habita . 802",
    genre: 'homily',
    evidence: "AAS 85 (1993) p. 802 (AAS-85-1993-ocr.pdf, pdftotext, read 2026-12-28) prints '« Al llegar la plenitud de los tiempos, Dios envió a su Hijo, nacido de mujer ».* 1. Estas palabras del apóstol san Pablo, queridos hermanos y herma­ nas, nos introducen en el misterio de aquella …' and '* Die 12 m. Octobris a. 1992.'. The text names no kind of act, but speaks to the readings of the liturgy: '… de los tiempos, nos envió a su Hijo, nacido de mujer, como hemos oído en la segunda lectura de la Santa Misa. 2 * Die 12 m. Octobris a. 1992. 1 2 Gal 4, 4. Cf. …'. vatican.va files it among the homilies: '12 October 1992, Mass at the Shrine of Our Lady of Altagracia in Higüey, Dominican Republic' (https://www.vatican.va/content/john-paul-ii/es/homilies/1992/documents/hf_jp-ii_hom_19921012_altagracia.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A SANTO DOMINGO SANTA MISA EN EL SANTUARIO DE NUESTRA SEÑORA DE LA ALTAGRACIA HOMILÍA DEL SANTO PADRE JUAN PABLO II Higüey, República'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1993:959': {
    indexLine: "» » Khartumiae, ad Christifideles congregatos habita .... . 959",
    genre: 'homily',
    evidence: "AAS 85 (1993) p. 959 (AAS-85-1993-ocr.pdf, pdftotext, read 2026-12-28) prints '\"Come to me, ali you who are tired from carrying heavy loads, and I will give you rest\". 1 Dear brothers and sisters of the Sudan, 1. In every age and place, these words of our Lord Jesus Christ have …' and '* Die 10 m. Februarii a. 1993'. The text names no kind of act, but speaks to the readings of the liturgy: '… reach you, Brothers and Sisters of the South. Like the people mentioned in the First Reading of this Liturgy, you too may be tempted to say: \"The Lord has …'. vatican.va files it among the homilies: 'Apostolic Journey to Khartoum (Sudan): Eucharistic Concelebration in honour of blessed Josephine Bakhita, Khartoum (10 February 1993)' (https://www.vatican.va/content/john-paul-ii/en/homilies/1993/documents/hf_jp-ii_hom_19930210_khartoum.html, read 2026-12-28), headed 'APOSTOLIC JOURNEY TO BENIN, UGANDA AND KHARTOUM (SUDAN) EUCHARISTIC CONCELEBRATION IN HONOR OF BLESSED JOSEPHINE BAKHITA HOMILY OF HIS HOLINESS JOHN PAUL II Green Square,'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
  '1994:270': {
    indexLine: "» » 14 Onobae, v expleto saeculo ab Evangelio in novo mundo nun­ tiato 270",
    genre: 'homily',
    evidence: "AAS 86 (1994) p. 270 (AAS-86-1994-ocr.pdf, pdftotext, read 2026-12-28) prints 'Onobae, V expleto saeculo ab Evangelio in novo mundo nuntiato. 1. « El Espíritu Santo descenderá sobre ti Estas palabras que el ángel san Gabriel dirige a María en Nazaret son un eco de las que hemos …' and '* Die 14 m. Iunii a. 1993.'. The text names no kind of act, but speaks to the readings of the liturgy: '… san Gabriel dirige a María en Nazaret son un eco de las que hemos oído en la primera lectura del profeta Isaías, cuando anuncia que « brotará un renuevo del …'. vatican.va files it among the homilies: '14 June 1993, Mass at the Shrine of Our Lady \"de la Cinta\", Huelva' (https://www.vatican.va/content/john-paul-ii/es/homilies/1993/documents/hf_jp-ii_hom_19930614_cinta-huelva.html, read 2026-12-28), headed 'VIAJE APOSTÓLICO A ESPAÑA CELEBRACIÓN EUCARÍSTICA EN EL SANTUARIO DE NUESTRA SEÑORA DE LA CINTA HOMILÍA DEL SANTO PADRE JUAN PABLO II Huelva, lunes'. A homily: the text is silent or speaks within the liturgy, and vatican.va files it among the homilies (owner, 2026-12-28: 'check each text, and cross reference with the vatican.va shelving for evidence').",
  },
};

/**
 * #66's rulings on a record a shelf already holds (ASS-born documents spec §4.4; ass-rulings.ts).
 * Keyed by `overrideKey` of the matched ASS entry (`ASS:{volume}:{page}`).
 */
export interface AssBriefFormRow {
  /** The shelf record the join matched the entry to, which the row changes. */
  documentId: string;
  /** The record's genre as its shelf filed it (it carried no `in-forma-brevis`). */
  was: string;
  /** The evidence line `briefEvidence` fired on, quoted from the fixture, and where the store prints it. */
  evidence: string;
}

/**
 * The matched shelf records #66's rulings make briefs: each becomes `apostolic-letter` and
 * gains `in-forma-brevis` (invariant 22 allows the characteristic on no other genre). The
 * harvest applies the table after the join (applyAssBriefForm), and the data test holds it in
 * agreement with `briefEvidence` both ways: one row per matched entry whose evidence fires and
 * whose record its shelf did not file as a brief, and no other. The join reads each changed
 * record as its shelf filed it (asFiled), so the match a row rests on survives a re-run of the
 * join over data/.
 */
export const ASS_BRIEF_FORM: Readonly<Record<string, AssBriefFormRow>> = {
  'ASS:20:419': {
    documentId: 'mag:leo-xiii/vicario-sulla-terra-1887', was: 'letter',
    evidence: "'Dat. Romae ad S. Petri sub annulo Piscatoris die 26 Decembris anno 1887 Pontificatus nostri X.' -- the act's own dateline, ASS 20 (1887) p. 422 ll. 34-36 (the Latin column; the Italian beside it reads 'sotto l'anello del Pescatore'), ass-20-1887.txt (read 2026-12-23), countersigned p. 422 l. 38 'M. Card. LEDOCHOWSKIUS.' (which the reading's prose does not quote, so its evidence.subscription is null). The volume heads it 'LITTERAE Sanctissimi D. N. Leonis XIII, quibus praecipitur cunctis / Locorum Ordinariis, ...' (p. 419 ll. 14-17, the curated reading ASS:20:419); the shelf files it `letter`. Ruling 2 (#66): evidence that an act's form is a brief carries `in-forma-brevis`, whatever class heading the volume prints over it.",
  },
  'ASS:21:577': {
    documentId: 'mag:leo-xiii/libentes-intelleximus-1889', was: 'letter',
    evidence: "'Datum Romae apud S. Petrum sub Annulo Piscatoris die 19 Aprilis Anno 1889, Pontificatus Nostri duodecimo.' -- the act's own dateline, ASS 21 (1888) p. 578 l. 8, ass-21-1888.txt (read 2026-12-23), signed by the Pope alone (no countersignature in the four lines after it). The volume heads it 'LITTERAE Sanctissimi D. N. Leonis XIII ad Episcopum Cremonae (i).'; the shelf files it `letter`. Ruling 2 (#66): evidence that an act's form is a brief carries `in-forma-brevis`, whatever class heading the volume prints over it.",
  },
  'ASS:24:264': {
    documentId: 'mag:leo-xiii/sapienter-olim-1891', was: 'apostolic-letter',
    evidence: "'Datum Romae apud S. Petrum sub anulo Piscatoris die xxx Novembris an. MDGGGXCI, Pontificatus Nostri decimoquarto.' -- the act's own dateline, ASS 24 (1891) p. 267 l. 16, ass-24-1891.txt (read 2026-12-23), signed by the Pope alone (no countersignature in the four lines after it). The volume heads it 'LITTERAE APOSTOLICAE Sanctissimi D. N. Leonis Papae XIII, quibus / Collegium clericis Maroniticis instituendis in urbe constituitur.'; the shelf files it `apostolic-letter`. Ruling 2 (#66): evidence that an act's form is a brief carries `in-forma-brevis`, whatever class heading the volume prints over it.",
  },
  'ASS:26:449': {
    documentId: 'mag:leo-xiii/illud-est-1894', was: 'letter',
    evidence: "'Datum Romae apud S. Petrum sub Annulo Piscatoris die xxix Ianuarii MDCCCXCIV. Pontificatus Nostri Anno Decimosexto.' -- the act's own dateline, ASS 26 (1893) p. 451 ll. 13-14, ass-26-1893.txt (read 2026-12-23; the curated reading ASS:26:449, Task 9b), countersigned l. 16 'M. CARD. RAMPOLLA.'. The volume heads it 'LITTERAE in forma Brevis Sanctissimi D. N. Leonis XIII; quibus novae exhibentur / instructiones quoad Canonicos ad honorem.' (p. 449 ll. 3-4); the shelf files it `letter`. Ruling 2 (#66): evidence that an act's form is a brief carries `in-forma-brevis`, whatever class heading the volume prints over it.",
  },
  'ASS:28:204': {
    documentId: 'mag:leo-xiii/universis-christi-1895', was: 'letter',
    evidence: "'Datum Romae apud Sanctum Petrum sub annulo Piscatoris die xxiv Septembris MDCCCXCV, Pontificatus Nostri anno decimo octavo.' -- the act's own dateline, ASS 28 (1895) p. 205 ll. 11-13, ass-28-1895.txt (read 2026-12-23; the curated reading ASS:28:204), signed l. 14 'LEO PP. XIII.' alone. The volume heads it 'LITTERAE SSmi D. N. Leonis XIII quibus conceduntur plures indulgentiae pro die 15 / Decembris huius anni, ...' (p. 204 ll. 11-13); the shelf files it `letter`. Ruling 2 (#66): evidence that an act's form is a brief carries `in-forma-brevis`, whatever class heading the volume prints over it.",
  },
  'ASS:33:286': {
    documentId: 'mag:leo-xiii/rei-catholicae-1900', was: 'apostolic-letter',
    evidence: "'Datum Romae apud Sanctum Petrum, sub anulo Piscatoris, die 20 octobris anno 1900, Pontificatus Nostri vicesimo tertio.' -- the act's own dateline, ASS 33 (1900) p. 289 l. 5, ass-33-1900.txt (read 2026-12-23), countersigned 'A. CARD. MACCHI.'. The volume heads it 'LITTERAE APOSTOLICAE Sanctissimi Domini Nostri Leonis Papae XIII de Collegio / Clericorum Lusitanorum in Urbe condendo.'; the shelf files it `apostolic-letter`. Ruling 2 (#66): evidence that an act's form is a brief carries `in-forma-brevis`, whatever class heading the volume prints over it.",
  },
  'ASS:34:193': {
    documentId: 'mag:leo-xiii/parta-humano-generi-1901', was: 'apostolic-letter',
    evidence: "'Datum Romae apud Sanctum Petrum sub annulo Piscatoris, die 8 Sept. 1901, Pontificatus Nostri anno vicesimo quarto. A. CARD. MACCHI.' -- the act's own dateline, ASS 34 (1901) p. 195 l. 38, ass-34-1901.txt (read 2026-12-23), countersigned 'A. CARD. MACCHI.'. The volume heads it 'LITTERAE APOSTOLICAE Sanctissimi D. N. Leonis PP. XIII de consecratione novi / templi Beatae Mariae Virginis a Sacratissimo Rosario ad oppidum Lourdes in / Gallus mense Octobri 1901.'; the shelf files it `apostolic-letter`. Ruling 2 (#66): evidence that an act's form is a brief carries `in-forma-brevis`, whatever class heading the volume prints over it.",
  },
  'ASS:34:196': {
    documentId: 'mag:leo-xiii/slavorum-gentem-1901', was: 'apostolic-letter',
    evidence: "'Datum Romae apud S. Petrum sub annulo Piscatoris, die 1 Augusti 1901, Pontificatus Nostri anno vicesimo quarto.' -- the act's own dateline, ASS 34 (1901) p. 201 l. 28, ass-34-1901.txt (read 2026-12-23), countersigned 'A. CARD. MACCHI'. The volume heads it 'LITTERAE APOSTOLICAE SS. D. N. Leonis Pp. XIII quibus extinguitur capitulum / Ecclesiae Collegiatae S. Hieronymi Illyricorum et Collegium Hieronymianum / in urbe erigitur.'; the shelf files it `apostolic-letter`. Ruling 2 (#66): evidence that an act's form is a brief carries `in-forma-brevis`, whatever class heading the volume prints over it.",
  },
  'ASS:35:234': {
    documentId: 'mag:leo-xiii/vigilantiae-studiique-1902', was: 'apostolic-letter',
    evidence: "'Datum Romae apud S. Petrum sub anulo Piscatoris die 30 Octobris anno 1902, Pontificatus Nostri vicesimo quinto.' -- the act's own dateline, ASS 35 (1902) p. 238 l. 12, ass-35-1902.txt (read 2026-12-23), countersigned 'A. Card. MACCHI.'. The volume heads it 'LITTERAE APOSTOLICAE Ss.mi D. N. Leonis divina providentia Papae Xlil quibus / consilium instituitur studiis sacrae Scripturae provehendis'; the shelf files it `apostolic-letter`. Ruling 2 (#66): evidence that an act's form is a brief carries `in-forma-brevis`, whatever class heading the volume prints over it.",
  },
  'ASS:35:385': {
    documentId: 'mag:leo-xiii/non-mediocri-1902', was: 'apostolic-letter',
    evidence: "'Datum Romae apud S. Petrum sub anulo Piscatoris die XXX Iulii MDCCCCII, Pontificatus Nostri Anno xxv.' -- the act's own dateline, ASS 35 (1902) p. 388 l. 25, ass-35-1902.txt (read 2026-12-23), countersigned 'A. CARD. MACCHI'. The volume heads it 'LITTERAE APOSTOLICAE Sanctissimi Domini Nostri Leonis Divina Providentia Pa­ / pae XIII de Ordine Cisterciensium Reformatorum seu strictioris observantiae'; the shelf files it `apostolic-letter`. Ruling 2 (#66): evidence that an act's form is a brief carries `in-forma-brevis`, whatever class heading the volume prints over it.",
  },
  'ASS:36:530': {
    documentId: 'mag:pius-x/scripturae-sanctae-1904', was: 'apostolic-letter',
    evidence: "'Datum Romae apud S. Petrum sub annulo Piscatoris die XXIII Februarii, festo S. Petri Damiani, an. MDCGCCIV, Pontificatus Nostri anno primo.' -- the act's own dateline, ASS 36 (1903) p. 532 l. 2, ass-36-1903.txt (read 2026-12-23), countersigned 'A. CARD. MACCHI.'. The volume heads it 'LITTERAE APOSTOLICAE / SS.mi D. N. Pii PP. X de academicis in Sacra Scriptura gradibus a Commissione / Biblica conferendis.'; the shelf files it `apostolic-letter`. Ruling 2 (#66): evidence that an act's form is a brief carries `in-forma-brevis`, whatever class heading the volume prints over it.",
  },
  'ASS:36:580': {
    documentId: 'mag:pius-x/in-apostolicum-1904', was: 'apostolic-letter',
    evidence: "'Datum Romae apud S, Petrum sub annulo Piscatoris die XXV Martii MDCCCCIV, Pontificatus Nostri anno primo.' -- the act's own dateline, ASS 36 (1903) p. 582 l. 25, ass-36-1903.txt (read 2026-12-23), countersigned 'ALOIS. CARD. MACCHI.'. The volume heads it 'LITTERAE APOSTOLICAE / Quibus Pio Operi Propagationis Fidei Patronus caelestis datur Franciscus Xaverius, / huiusque sollemne ad ritum duplicem maiorem evehitur.'; the shelf files it `apostolic-letter`. Ruling 2 (#66): evidence that an act's form is a brief carries `in-forma-brevis`, whatever class heading the volume prints over it.",
  },
  'ASS:39:77': {
    documentId: 'mag:pius-x/quoniam-in-re-1906', was: 'apostolic-letter',
    evidence: "'Datum Romae apud S. Petrum sub anulo Piscatoris die xxvii Martii anno MDCCCCVI, Pontificatus Nostri tertio. L. «f* S. A. Card. MACCHI' -- the act's own dateline, ASS 39 (1906) p. 80 l. 32, ass-39-1906.txt (read 2026-12-23), countersigned 'L. «f* S. A. Card. MACCHI'. The volume heads it 'LITTERAE APOSTOLICAE / SS. D. Nostri Pii div. prov. Papae X, de ratione studiorum / Sacrae Scripturae in Seminariis Clericorum servanda.'; the shelf files it `apostolic-letter`. Ruling 2 (#66): evidence that an act's form is a brief carries `in-forma-brevis`, whatever class heading the volume prints over it.",
  },
};

/**
 * Matched readings whose evidence quotes a ring dateline that is NOT the act's own, held for
 * the owner rather than given a `dateline` (and so a row): the data test excludes exactly these.
 */
export const ASS_BRIEF_FORM_HELD: Readonly<Record<string, string>> = {};

/**
 * The papal acts of the ASS the scanner (ass.ts) missed or misread, read by hand in the
 * store text (ass volumes spec §6): keyed `ASS:{volume}:{page}`, the page the act opens on.
 *
 * The page is the one the **volume prints**, never the PDF page it was read at, since a scan can
 * set the leaves out of order: ASS 8's file exchanges the leaves printed 623 and 625 (#56 §2, the
 * only scan vatican.va serves -- byte-identical on a re-fetch of 2026-09-27). A row whose key is
 * not the PDF page says which PDF page the act was read at, in the words `the act was read at PDF
 * p. N`; every row states its PDF page in `pdfPage`, and today exactly one row differs (`ASS:8:623`); a test
 * pins that. ASS 8 is not the only volume whose PDF and printed pages differ: in ASS 7 PDF pp.
 * 496-547 print two pages higher (`ASS_PAGE_OFFSETS`), but no reading is keyed inside that range.
 *
 * **The printed page must be verified, because the printed number can itself be an OCR artifact.**
 * All 57 keys were checked against the store on 2026-09-27: 56 are confirmed by the running head
 * of the key page or of a neighbour -- a page that opens an act prints a display heading and no
 * number at all, and the digits slip freely (`2G1` for 261, `588` for 388, `574`/`576` bracketing
 * 375) -- and the 57th, ASS 8's 623, is confirmed by **reading order** instead, its own header
 * being the artifact: PDF 623 prints `623` where the leaf is the volume's 625. Where a file's
 * leaves are out of order the header cannot settle the page and continuity must; where they are in
 * order, the header or its neighbours' can.
 * A row is applied by the loader (join.ts) as an entry with `anchor: 'reading'` -- added
 * where the scan has no entry at the page, replacing the scanned entry where it has one --
 * and is stale (a hard error) unless it answers a finding (the controller's ruling of the
 * Task 4 fix round, which Task 5 implements): its page is a scanned entry's page, an
 * unclaimed summa row's page, a defect's page, or -- for a `no-heading` defect, whose page
 * is the anchor's -- any page from the previous anchor's page through the defect's page; or
 * the volume's scan and summa are both empty (ASS 1). Every row names why the scan missed
 * the act.
 */
export const ASS_READINGS: Readonly<Record<string, AssReading>> = {
  // Phase 2c-i, Task 4 (the first curation round): read in the store text on 2026-09-21 at
  // the page the act opens on. The page in the key is the PDF page, which equals the printed
  // page in every sample volume; `evidence` quotes the lines and names the finding the row
  // answers -- a defect of the scan, an unclaimed summa row, or a scanned entry misread.
  // ASS 1 (1865-66): the scan reads no act and the summa has no papal part (its rows sit
  // under the dicasteries), so the volume's three papal acts are read by hand under the
  // ruling's last clause.
  'ASS:1:193': {
    pdfPage: 193,
    pope: 'Pius IX', category: 'ALLOCUTIO', date: '1865-09-25',
    opening: 'Multiplices inter machinationes artesque, quibus Christiani nominis hostes',
    description: 'SS. D. N. PII PAPAE IX HABITA IN CONSISTORIO SECRETO DIE XXV SEPTEMBRIS MDCCCLXV.',
    evidence: "ASS 1 (1865) 193-197, ass-01-1865.txt. p. 193 l. 2 'EX ACTIS COMTOBIALIBE' (the running head, the OCR's reading of CONSISTORIALIBUS), ll. 6-10 'SANCTISSIMI DOMINI NOSTRI / PII / DIVINA PROVIDENTIA / PAPAE IX.', l. 12 'ALLOCVTIO' (the OCR's V for U), l. 14 'HABITA IN CONSISTORIO SECRETO', l. 17 'DIE XXV SEPTEMBRIS MDCCCLXV.', l. 21 'VENERABILES FRATRES', l. 22 '« Multiplices inter machinationes artesque, quibus Christiani / nominis hostes adoriri Ecclesiam Dei'; no dateline (an allocution), dated from its heading, 25 September 1865; the running heads of the following pages read '194 ALLOCUTIO SS. D. N. PII PAPAE IX.'. Why the row stands: until phase 2c-ii-d `ALLOCVTIO` was no class heading and nothing anchored, so the volume's scan was empty and this act was read wholly by hand. That phase repaired the OCR's V for U (HEADING_OCR, ass-headings.ts) and the scan now reads the act at this page, `anchor: 'heading'`, `category: 'ALLOCUTIO'` -- so the row is a **replacement**, and what it still supplies is the date: the heading sets it as `DIE XXV SEPTEMBRIS MDCCCLXV.`, a capital-Roman day and a Roman year, where HEADING_DATE_RE reads `die N Month YYYY`, so the scanned entry carries `????-??-??`. ASS 1's summa (pp. 747-752) still has no papal part -- its row ('Allocutio SSmi, qua iterum reprobantur et damnantur Massonicae sectae. 193') sits under EX ACTIS CONSISTORIALIBUS -- so the summa claims nothing here either way.",
  },
  'ASS:1:578': {
    pdfPage: 578,
    dateline: 'Datum Romae apud S. Petrum sub Annulo Piscatoris die XII. Februarii Anno MDCCCLXVI. Pontificatus Nostri Anno Vicesimo.',
    pope: 'Pius IX', category: 'LITTERAE APOSTOLICAE', date: '1866-02-12',
    opening: 'Gravissimum supremi Nostri Apostolici ministerii munus omnino postulat,',
    description: 'Litterae Apostolicae in forma Brevis quibus Romanae ephemeridi cui titulus La Civiltà Cattolica perennitati et perpetuitati consulitur (the editor\'s preface, p. 577).',
    evidence: "ASS 1 (1865) 577-581, ass-01-1865.txt. p. 577 l. 4 'LITERA E APOSTOLICAE,' (the volume's single-T spelling, OCR-split) then the editor's preface, l. 12 'Sequentes Apostolicas Literas in forma Brevi expeditas re- / ferimus, quibus Sanctissimus Dominus Noster … praeclarissima encomiis Romanae ephemeridi / cui titulus - LA CIVILTÀ CATTOLICA - merito tributis, eiusdem peren- / nitati, et perpetuitati consulere dignatus est.'; the act opens p. 578 (running head '578 LITERAE APOSTOLICAE.'): l. 2 'PIUS PP. IX.', l. 3 'AD PERPETUAM REI MEMORIAM.', l. 4 '« Gravissimum supremi Nostri Apostolici ministerii munus / omnino postulat, ut intentissimo studio'. Dated p. 581 ll. 26-28 'Datum Romae apud S. Petrum sub Annulo Piscatoris die XII. / Februarii Anno MDCCCLXVI. Pontificatus Nostri Anno Vicesimo. / Locus*Sigilli PIUS PP. IX.'. Why the scan misses it: `LITERAE APOSTOLICAE` is no class heading of the list -- and phase 2c-ii-d measured adding the one-T spelling at **0 acts over all 41 volumes** and rejected it, so it will not become one; here the page prints it OCR-split as `LITERA E APOSTOLICAE,` besides, which no spelling in the list could match. The anchor at p. 581 therefore finds no heading (the `no-heading` defect at 581, the anchor's page, whose span from the previous anchor at 325 is what admits this row), and the summa's own row sits under EX SECRETARIA BREVIUM, so the check claims nothing. Keyed 578, where the act itself opens after the preface.",
  },
  'ASS:1:744': {
    pdfPage: 744,
    dateline: 'Datum Romae apud S. Petrum sub annulo Piscatoris die XIII. Aprilis Anno MDCCCLXV1. Pontificatus Nostri Anno Vigesimo.',
    pope: 'Pius IX', category: 'LITTERAE APOSTOLICAE', date: '1866-04-13',
    opening: 'Quamvis Urbs Roma Beatissimos Apostolorum Principes tamquam praecipuos',
    description: 'Litterae Apostolicae in forma Brevis quibus S. Catharina Senensis inter secundarios Almae Urbis coelestes Patronos recensetur (the editor\'s preface, p. 744).',
    evidence: "ASS 1 (1865) 744-746, ass-01-1865.txt. p. 744 l. 2 'Il SECRETARIA BREVIUM.' (the part's running head), l. 8 'LITERAE APOSTOLICAE,' (the volume's single-T spelling) then the editor's preface, l. 11 'Quamvis iam Decretum retulerimus pag. 630, quo SSmus / Dominus Noster electam Virginem S. Catharinam Senensem in- / ter secundarios Almae Urbis coelestes Patronos recensendam / declaravit; praetermittere tamen nolumus Apostolicas Literas in / forma Brevis', l. 28 'Literae autem Apostolicae sunt sequentis tenoris.', l. 31 'PIUS PP. IX.', l. 32 'AD PERPETUAM REI MEMORIAM.', l. 33 '« Quamvis Urbs Roma Beatissimos Apostolorum Principes tam* / quam praecipuos Patronos suos veneretur'. Dated p. 746 ll. 10-11 'Datum Romae apud S. Petrum sub annulo Piscatoris die XIII. / Aprilis Anno MDCCCLXV1. Pontificatus Nostri Anno Vigesimo.' (the OCR's `1` for `I`). Why the scan misses it: as ASS:1:578 -- `LITERAE APOSTOLICAE` is no class heading and phase 2c-ii-d rejected the one-T spelling on 0 acts over 41 volumes. Since phase 2c-ii-a's brevia rule the walk-back does reach this page from the ring of the Fisherman, but the act is then refused on its date (`MDCCCLXV1`, the OCR's 1 for I), so the finding this row answers is the **`no-date` defect at p. 744**, its own page. The summa lists the act under EX SECRETARIA BREVIUM, so the check claims nothing. Keyed 744, where the heading, the preface and the act's own first words all stand.",
  },
  'ASS:12:3': {
    pdfPage: 3,
    pope: 'Leo XIII', category: 'LITTERAE', date: '1879-06-01',
    opening: 'Ingens Nobis attulit gaudium pastoralis sollicitudo vestra, Venerabiles',
    description: 'SSMI D. N. LEONIS XIII AD ARCHIEPISCOPOS ET EPISCOPOS ECCLESIASTICARUM PROVINCIARUM TAURINI, VERCELLAE ET GENUAE.',
    evidence: "ASS 12 (1879) 3-12, ass-12-1879.txt. Printed in Italian with the Latin version below it page by page: p. 3 ll. 3-11 'LETTERA / DI / SUA SANTITÀ PAPA LEONE XIII / AGLI ARCIVESCOVI E VESCOVI DELL' ECCLESIASTICHE PROVINCIE / DI TORINO. VERCELLI E GENOVA.', l. 14 'Venerabili Fratelli', l. 16 'Ci siamo grandemente compiaciuti della vostra pastorale solle-'; the Latin at l. 27 '(Versio latina) LITTERAE / SSMI D. N. LEONIS XIII / AD ARCHIEPISCOPOS ET EPISCOPOS ECCLESIASTICARUM PROVINCIARUM / TAURINI, VERCELL-AE ET GENUAE.', l. 35 'Venerabiles Fratres', l. 37 'Ingens Nobis attulit gaudium pastoralis sollicitudo vestra, Ve- / nerabiles Fratres'. Dated p. 12 l. 40 'Romae ex Aedibus Vaticanis, die Pentecostes, 1 Iunii 1879.' (the Italian at l. 19 'Roma dal Vaticano, il giorno di Pentecoste, 1 Giugno 1879.'). Why the scan missed it: the dateline prints neither `Pontificatus Nostri` nor the pope's signature within four lines, so nothing anchors it. Answers the summa's unclaimed row p. 3 ('Litterae SSmi D. N. Leonis XIII ad Archiepiscopos et Episcopos Ecclesiasticarum Provinciarum Taurini, Vercellarum et Genuae').",
  },
  'ASS:15:193': {
    pdfPage: 193,
    pope: 'Leo XIII', category: 'MOTU PROPRIO', date: '1882-05-25',
    opening: 'In perdifficili aerumnisque plena, quae facta est',
    description: 'SS. D. N. LEONIS XIII ; quo in Aedibus Vaticanis instituitur Tribunal ad dirimendas controversias, quae enasci possent, contractuum causa, cum administratione Aedium earumdem.',
    evidence: "ASS 15 (1882) 193, ass-15-1882.txt. p. 193 l. 1 'MOTU PROPRIO', ll. 3-5 'SS. D. N. LEONIS XIII ; quo in Aedibus Vaticanis instituitur Tribunal / ad dirimendas controversias, quae enasci possent, contractuum / causa, cum administratione Aedium earumdem.', then two columns, Italian left and Latin right, interleaved line by line: l. 9 'u Nella penosa e diffìcile si- / tuazione fatta alla Santa Sede' (left) beside 'In per difficili aerumnisque / plena, quae facta est Apostolicae' (right). No salutation. The Latin column opens 'In perdifficili aerumnisque plena, quae facta est': the OCR prints 'per difficili', which is its split of the single Latin word *perdifficili*, so the row records the word whole. Dated at p. 194 ll. 34-36, in the same two columns, Italian 'u Dato dal Nostro Palazzo A- / postolico del Vaticano il 25 mag- / gio 1882, quinto del nostro Pon-' (left) beside Latin 'Datum e Nostro Palatio Apo- / stolico Vaticano die 25 Maii / 1882 V. Pontificatus Nostri.' (right): 1882-05-25, a curated date, because `DATUM_RE` does not read the *Datum e Nostro Palatio* form and the form occurs nowhere else in the 41-volume store, so it is a row and not a rule (spec §5.2). The scan dated the entry 1882-12-08 from the next dateline it reached, p. 246 l. 39 'Datum Romae aquds.Petrum die VIII decem. A. MDCCCLXXXII.', which closes the encyclical *Cum multa* (p. 241, `ASS:15:241`), not this act. Why the scan misread the opening: the two columns are one line each, so the line-level opening is the Italian column's first words joined to the Latin's ('u Nella penosa e diffìcile si- In per'), which belongs to neither version. The opening is the Latin column's, the Acta's own language, as the other bilingual acts (`ASS:6:264`, `ASS:29:268`). Answers the scanned entry at p. 193, whose opening it replaces.",
  },
  'ASS:18:3': {
    pdfPage: 3,
    pope: 'Leo XIII', category: 'LITTERAE', date: '1885-06-17',
    opening: 'Literae tuae filialis erga Nos amoris et sincerae',
    description: 'SSmi D. N. LEONIS Papae- XIII. de subiectione quae scriptoribus incumbit quoad negotia religiosa et quoad Ecclesiae actionem in catholicam Societatem.',
    evidence: "ASS 18 (1885) 3, ass-18-1885.txt. p. 3 ll. 1-3 'LITTERAE SSmi D. N. LEONIS Papae- XIII. de subiectione quae scri- / ptoribus incumbit quoad negotia religiosa et quoad Ecclesiae actio- / nem in catholicam Societatem.', ll. 5-6 'LEO EPISCOPUS / SERVUS SERVORUM DEI', l. 8 'AD PERPETUAM REI MEMORIAM.' (the formula, skipped), then two columns interleaved: l. 9 'La vostra lettera, piena dei' (Italian, left) beside 'Literae tuae filialis erga Nos' (Latin, right), ll. 10-11 'amoris et sincerae devotionis sen- / sibus exquisitissimis refertae'. The Latin column opens 'Literae tuae filialis erga Nos amoris et sincerae'. Dated, the columns interleaved, Italian 'Dato a Roma, presso S. Pietro, il 17 giugno 1885' and Latin 'Lat. Romae apud S. Petrum die 17 Iunii anni 1885' (1885-06-17, as the scan reads it). Why the scan misread it: the opening joins the Italian column's words to the Latin's ('La vostra lettera, piena dei Literae tuae filialis'), which belongs to neither version. The opening is the Latin column's, as for `ASS:29:268`. Answers the scanned entry at p. 3, whose opening it replaces.",
  },
  'ASS:20:209': {
    pdfPage: 209,
    pope: 'Leo XIII', category: 'LITTERAE', date: '1887-09-20',
    opening: 'Vos probe nostis, his luetuosis temporibus, in praeclara',
    description: 'Sanctissimi D. N- Leonis Papae XIII ad Episcopos Italiae de SS- Rosario,',
    evidence: "ASS 20 (1887) 209-215, ass-20-1887.txt. p. 209 ll. 4-5 'LITTERAE Sanctissimi D. N- Leonis Papae XIII ad Episcopos Italiae / de SS- Rosario,', l. 9 'Venerabili Fratelli.' (Italian, left) beside 'Venerabiles Fratres.' (Latin, right; the salutation, skipped), then two columns interleaved: l. 11 'Vi è noto quanta fiducia, in' beside 'Vos probe nostis, his luetuosis tem- / poribus, in praeclara Virgine, quae'. The Latin column opens 'Vos probe nostis, his luetuosis temporibus, in praeclara'. "
      + "Dated p. 215, Latin ll. 14-15 'Ex Aedib. Vaticanis / Die vicesima septembris anno 1887.' beside the Italian l. 16 'Dal Vaticano li 20 Sett. 1887.', signed l. 18 'LEO PP. XIII.' / 'LEO PAPA XIII.' (1887-09-20). "
      + "CORRECTED 2026-12-23: this row was written with 1 October 1887, the date of the NEXT act's dateline (p. 216 ll. 38-39), which closes the brief *Quod primo* headed p. 215 l. 23 (ASS:20:215); the scan had anchored on that dateline and walked back past the brief's heading, which the OCR prints 'LITTEME', to this one. With that date the join matched this entry to `mag:leo-xiii/quod-primo-1887`. "
      + "Why the scan misread the opening: it joins the Italian column's words to the Latin's ('Vi noto quanta fiducia, in Vos probe nostis,'). The opening is the Latin column's, as for `ASS:29:268`. Answers the scanned entry at p. 209, whose opening and date it replaces. The act is the encyclical vatican.va files as *Vi è ben noto* (ACTA_MATCH_OVERRIDES `ASS:20:209`).",
  },
  'ASS:20:215': {
    pdfPage: 215,
    pope: 'Leo XIII', category: 'LITTERAE IN FORMA BREVIS', date: '1887-10-01',
    withinEntry: 'ASS:20:209',
    // p. 216 ll. 38-39: 'Datum Romae apud S. Petrum, sub Annulo Piscatoris, die / 1 Octobris MDCCCLXXXVII, Pontificatus Nostri anno x.'
    dateline: 'Datum Romae apud S. Petrum, sub Annulo Piscatoris, die 1 Octobris MDCCCLXXXVII, Pontificatus Nostri anno x.',
    opening: 'Quod primo adventantis anni die, Deo favente, Sacerdotalis',
    description: 'in forma Brevis de Iubilaeo sacerdotali',
    evidence: "ASS 20 (1887) 215-216, ass-20-1887.txt, read 2026-12-23. p. 215 l. 23 'LITTEME in forma Brevis de Iubilaeo sacerdotali.' (the OCR's LITTEME for LITTERAE), l. 24 'LEO PP. XIII.', ll. 26-27 the greeting 'Universis Christifidelibus praesentes Litteras inspecturis sa- / lutem et Apostolicam Benedictionem.' (a salutation, skipped) and the act's first words 'Quod primo adventantis anni / die, Deo favente, Sacerdotalis iubilaei'. "
      + "Dated p. 216 ll. 38-39 'Datum Romae apud S. Petrum, sub Annulo Piscatoris, die / 1 Octobris MDCCCLXXXVII, Pontificatus Nostri anno x.' and countersigned l. 43 'M. Card. LEDOCHOWSKI.' (1887-10-01). The summa lists it, 'Litterae eiusdem Pontificis in for- / ma Rrevis, de Iubilaeo sacerdo- / tali.. » 215', but its papal part does not parse for this volume (no rows), so no summa row is unclaimed here. "
      + "WHY THE SCAN MISSED IT: the scan anchored on this act's dateline and walked back past its heading (LITTEME, not a class heading the scanner reads) to the Rosary letter's at p. 209, so the scanned entry at p. 209 carried this act's date; the act lies inside that entry, which ASS:20:209 replaces (`withinEntry`, checked by applyAssReadings). vatican.va files it on Leo XIII's letters shelf as *Quod primo* (GENRE_OVERRIDES `leo-xiii|quod-primo|1887-10-01`).",
  },
  'ASS:20:419': {
    pdfPage: 419,
    // p. 422 ll. 34-36, right (Latin) column: 'Dat. Romae ad S. Petri sub an- / nulo Piscatoris die 26 Decembris / anno 1887 Pontificatus nostri X.'
    dateline: 'Dat. Romae ad S. Petri sub annulo Piscatoris die 26 Decembris anno 1887 Pontificatus nostri X.',
    pope: 'Leo XIII', category: 'LITTERAE', date: '1887-12-26',
    opening: 'Domini et Salvatoris nostri Iesu Christi, qui ut',
    description: 'Sanctissimi D. N. Leonis XIII, quibus praecipitur cunctis Locorum Ordinariis, ut saltem semel quotannis indigentiae Terrae Sanctae commendentur fidelium claritati in unaquaque Ecclesia parochiali.',
    evidence: "ASS 20 (1887) 419, ass-20-1887.txt. p. 419 ll. 14-17 'LITTERAE Sanctissimi D. N. Leonis XIII, quibus praecipitur cunctis / Locorum Ordinariis, ut saltem semel quotannis indigentiae Terrae / Sanctae commendentur fidelium claritati in unaquaque Ecclesia pa- / rochiali.', l. 19 'LEONE XIII. / LEO XIII.', l. 20 'A perpetuo ricordo delia cosa' (Italian, left) beside 'Ad perpetuam rei memoriam' (Latin, right; the formula, skipped), then two columns interleaved: l. 22 'Vicario sulla terra, malgrado' beside 'Domini et Salvatoris nostri Iesu', l. 23 'Christi, qui ut Mundum redimeret'. The Latin column opens, as the OCR reads it, 'Domini et Salvatoris nostri Iesu Christi, qui ut' (the first words of the sentence, which the OCR places above the left column's 'Vicario', are not on the page text; the reading starts mid-sentence because the OCR drops the column's first words, and it mints nothing, since the entry matches the shelf record `mag:leo-xiii/vicario-sulla-terra-1887`). Dated, Italian 'Dato a Roma, presso S. Pietro ... il 26 dicembre 1887' and Latin 'Dat. Romae ad S. Petri sub annulo Piscatoris die 26 Decembris' (1887-12-26, as the scan reads it). Why the scan misread it: the opening joined the Italian column's 'A perpetuo ricordo della cosa' to the Latin formula 'Ad perpetuam rei memoriam', neither of which is the text. The opening is the Latin column's, as for `ASS:29:268`. Answers the scanned entry at p. 419, whose opening it replaces.",
  },
  'ASS:23:206': {
    pdfPage: 206,
    pope: 'Leo XIII', category: 'LITTERAE ENCYCLICAE', date: '1890-10-15',
    opening: 'Ab apostolici Solii celsitudine, ubi Nos ad prospiciendum',
    description: 'SS. D. N. Leonis XIII ad Episcopos, Clerum et Populum Italiae.',
    evidence: "ASS 23 (1890) 206-222, ass-23-1890.txt. p. 206 l. 15 '(Versio latina)', ll. 17-18 'LITTERAE Encyclicae SS. D. N. Leonis XIII ad Episcopos, Clerum / et Populum Italiae.', l. 20 'Ab apostolici Solii celsitudine, ubi Nos ad prospiciendum'; no salutation line. Dated p. 222 'Datum Romae apud Sanet. Petrum Idibus Octobris anno / MDCCCLXXXX. Pontificatus nostri XIII.': the Ides of October, 15 October 1890 -- the date the Italian text prints at p. 206 l. 8 ('Dato a Roma presso S. Pietro, li 15 Ottobre 1890'). The Latin version of the Italian encyclical the scan reads at p. 193 (`LETTERA Enciclica … Dall' alto dell' Apostolico seggio`): one act, two printings. Why the scan missed the date: the Ides form is not read by rule. Answers the scan's no-date defect at p. 206 and the summa's row p. 206 ('Versio latina earumdem litterarum').",
  },
  'ASS:23:318': {
    pdfPage: 318,
    pope: 'Leo XIII', category: 'LITTERAE', date: '1890-11-20',
    opening: 'Novum argumentum perspecti tui erga hanc Apostolicam Sedem',
    description: 'Sanctissimi Patris N. Leonis XIII ad Emum Archiepiscopum florentinum quoad cultum sacrae Familiae praestandum. — Adiicitur formula consecrationis familiarum et oratio quotidie recitanda.',
    evidence: "ASS 23 (1890) 318-319, ass-23-1890.txt. p. 318 l. 1 '-318' (the running header, the OCR's stray hyphen before the number), ll. 3-5 'LITTERAE Sanctissimi Patris N.Leonis XIII ad Emum Archiepiscopum floren- / tinum quoad cultum sacrae Familiae praestandum. — Adiicitur formula / consecrationis familiarum et oratio quotidie recitanda.', l. 10 'Novum argumentum perspecti tui erga hanc Apostolicam'; no salutation line. Dated p. 319 ll. 22-23 'Datum Romae apud S. Petrum die xx Novembris Anno / MDCCCXC, Pontificatus Nostri Decimotertio.', signed 'LEO PAPA XIII.'. Why the scan refused it: the header token `-318` carries an extra character and headerAgrees (recover.ts) refuses it; the PDF page is the printed page. Answers the scan's header-mismatch defect at p. 318 and the summa's row p. 318.",
  },
  'ASS:23:427': {
    pdfPage: 427,
    pope: 'Leo XIII', category: 'LITTERAE APOSTOLICAE', date: '1890-11-12',
    opening: 'Religiosus Ordo Benedicti Patris de rationibus Ecclesiae reique',
    description: 'Sanctissimi D. N. Leonis XIII de regimine et disciplina Congregationis Anglo-Benedictinae novanda.',
    evidence: "ASS 23 (1890) 427, ass-23-1890.txt. p. 427 ll. 3-4 'LITTERAE APOSTOLICAE Sanctissimi D. N. Leonis XIII de regimine et / disciplina Congregationis Anglo-Benedictinae novanda.', l. 5 'LEO EPISCOPUS', l. 6 'SERVUS SERVORUM DEI', l. 7 'ad perpetuam rei memoriam', l. 9 'Religiosus Ordo Benedicti Patris de rationibus Ecclesiae rei- / que publicae'. Dated (the dateline the scan quoted in its defect) 'Datum Romae apud S. Petrum, Anno Incarnationis Dominicae Millesimo Octingentesimo Nonagésimo, Pridie Idus Novembris Pontificatus Nostri anno XIII.': the day before the Ides of November, 12 November 1890. Why the scan missed the date: the Ides form is not read by rule. Answers the scan's no-date defect at p. 427 and the summa's row p. 427.",
  },
  'ASS:23:513': {
    pdfPage: 513,
    pope: 'Leo XIII', category: 'LITTERAE APOSTOLICAE', date: '1890-11-08',
    opening: 'Praeclara inter monumenta, quae maiorum pietas in Italia',
    description: 'Sanctissimi D. N. Leonis XIII; de iuribus Archiepiscopi bariensis et privilegiis magni Prioris Basilicae s. Nicolai.',
    evidence: "ASS 23 (1890) 513-518, ass-23-1890.txt. p. 513 ll. 3-4 'LITTERAE apostolicae Sanctissimi D. N. Leonis XIII ; de iuribus Archiepi- / scopi bariensis et privilegiis magni Prioris Basilicae s. Nicolai.', l. 12 'Praeclara inter monumenta, quae maiorum pietas iii Italia' (the OCR's `iii` for `in`); no salutation line. Dated p. 517 l. 41 - p. 518 l. 3 'Datum Romae apud S. Petrum, Anno Incarnationis Domi- / [p. 518] nicae Millesimo Octingentesimo Nonagésimo, Sexto Idus Novem- / bris, Pontificatus Nostri anno XIII.': the sixth day before the Ides of November, 8 November 1890. Why the scan missed it: the dateline crosses the page break, so `Pontificatus Nostri` is not within the anchor's window, and the Ides form is not read by rule. Answers the summa's unclaimed row p. 513.",
  },
  'ASS:23:522': {
    pdfPage: 522,
    pope: 'Leo XIII', category: 'MOTU PROPRIO', date: '1891-03-14',
    opening: 'Ut mysticam Sponsam Christi, qui lux vera est,',
    description: 'Sanctissimi D. N. Leonis XIII; de vaticana specula astronomica restituenda et amplificanda.',
    evidence: "ASS 23 (1890) 522-526, ass-23-1890.txt. p. 522 ll. 37-38 'MOTU-PRQPRIO Sanctissimi D. N. Leonis XIII ; de vaticana specula astro- / nomica restituenda et amplificanda.' (the OCR's `PRQPRIO`, the hyphenated class the running heads print too: `MOTU-PROPRIO 525`), l. 40 'Ut mysticam Sponsam Christi, qui lux vera est, in contem- / ptum'; no salutation line. Dated p. 526 ll. 18-19 'Datum Romae apud S. Petrum die xiv Martii anno MDCCCXCI, / Pontificatus Nostri decimo quarto.', signed 'LEO PP. XIII.'. Why the scan missed it: `MOTU-PRQPRIO` is no class heading (one act in the sample: a reading, not a spelling), so the anchor at p. 526 walked back to the previous anchor and found no heading. Answers the scan's no-heading defect at p. 526 (the anchor's page; the act opens at 522) -- the summa's own row (`Motu-Proprio … 522`, summa p. 753) is lost in the OCR's word-by-word interleaving of that page's two columns.",
  },
  'ASS:28:196': {
    pdfPage: 196,
    pope: 'Leo XIII', category: 'LITTERAE', date: '1895-10-08',
    opening: 'Publici ac populares, praeter morem, clamores, quorum ultimus',
    description: 'SSmi D. N. Leonis Papae XIII ad Emum Cardinalem Marianum Rampolla del Tindaro, quoad publicos clamores Romae peractos die vigesima Sept. 1895.',
    evidence: "ASS 28 (1895) 196-204, ass-28-1895.txt. p. 196 ll. 3-4 'LITTERAE SSmi D. N. Leonis Papae XIII ad Emum Cardinalem Marianum Rampolla / del Tindaro, quoad publicos clamores Romae peractos die vigesima Sept. 1895.', l. 7 'Signor Cardinale.' (Italian, left) beside 'Eme Cardinalis' (Latin, right; the salutation, skipped), then two columns interleaved: l. 9 'Le insolite manifestazioni po- / litiche, delle quali è spento ap-' beside 'Publici ac populares, praeter / morem, clamores, quorum ul- / timus per Urbis vias sonus vix'. The Latin column opens 'Publici ac populares, praeter morem, clamores, quorum ultimus'. "
      + "Dated p. 204 ll. 4-5, Latin 'Ex Vaticano : Die viii Octo- / bris MDCCCXCV.' beside the Italian 'Dal Vaticano, 8 Ottobre 1895.', signed l. 7 'LEO PP. XIII. LEO PAPA XIII.' (1895-10-08). "
      + "CORRECTED 2026-12-23: this row was written with 24 September 1895, the date of the NEXT act's dateline (p. 205 ll. 11-13), which closes the letter headed p. 204 l. 11 (ASS:28:204); with that date the join matched this entry to `mag:leo-xiii/universis-christi-1895`. It now matches `mag:leo-xiii/le-insolite-1895`, the shelf's record of this letter by its Italian incipit. "
      + "Why the scan misread the opening: the salutation line carries both columns ('Signor Cardinale. Eme Cardinalis'), which the scan took for the opening's start, and the lines after it interleave. The opening is the Latin column's, as for `ASS:29:268`. Answers the scanned entry at p. 196, whose opening and date it replaces.",
  },
  'ASS:28:204': {
    pdfPage: 204,
    pope: 'Leo XIII', category: 'LITTERAE', date: '1895-09-24',
    // p. 205 ll. 11-13: 'Datum Romae apud Sanctum Petrum sub annulo Pisca- / toris die xxiv Septembris MDCCCXCV, Pontificatus Nostri anno / decimo octavo.'
    dateline: 'Datum Romae apud Sanctum Petrum sub annulo Piscatoris die xxiv Septembris MDCCCXCV, Pontificatus Nostri anno decimo octavo.',
    opening: 'Cum sicut ad Nos relatum pluribus in Catholici',
    description: 'SSmi D. N. Leonis XIII quibus conceduntur plures indulgentiae pro die 15 Decembris huius anni, quo solemni ritu celebratur iubilare festum patronale s. Iosephi, V. Mariae Sponsi.',
    evidence: "ASS 28 (1895) 204-205, ass-28-1895.txt, read 2026-12-23. p. 204 ll. 11-13 'LITTERAE SSmi D. N. Leonis XIII quibus conceduntur plures indulgentiae pro die 15 / Decembris huius anni, quo solemni ritu celebratur iubilare festum patronale / s. Iosephi, V. Mariae Sponsi.', ll. 15-16 the greeting 'Universis Christi fidelibus praesentes litteras inspecturis sa- / lutem et Apostolicam benedictionem.' (a salutation, skipped), l. 17 the act's first words 'Cum sicut ad Nos relatum pluribus in Catholici orbis dioe-'. "
      + "Dated p. 205 ll. 11-13 'Datum Romae apud Sanctum Petrum sub annulo Pisca- / toris die xxiv Septembris MDCCCXCV, Pontificatus Nostri anno / decimo octavo.', signed l. 14 'LEO PP. XIII.' (1895-09-24). Answers the summa's unclaimed row at p. 204 ('Litterae SSmi D. N. Leonis XIII, quibus conceduntur plures indulgentiae pro die 15 Decembris 1895'). "
      + "WHY THE SCAN MISSED IT: the scan anchored on this act's dateline and walked back past its heading to the letter to Cardinal Rampolla at p. 196 (ASS:28:196), giving that entry this act's date. vatican.va files it on Leo XIII's letters shelf as *Universis Christi* (`mag:leo-xiii/universis-christi-1895`, 1895-09-24).",
  },
  'ASS:31:3': {
    pdfPage: 3,
    pope: 'Leo XIII', category: 'MOTU PROPRIO', date: '1898-07-04',
    opening: 'Ea animi sollicitudo, quae in his praesertim rerum',
    description: 'Sanctissimi D. N. Leonis XIII, quo Vacabilia abolita declarantur.',
    evidence: "ASS 31 (1898) 3, ass-31-1898.txt. p. 3 l. 3 'MOTU PROPRIO Sanctissimi D. N. Leonis XIII, quo Vacabilia abolita declarantur.', then two columns, Italian left and Latin right, interleaved line by line: l. 7 'La cura che incessantemente' beside 'Ea animi sollicitudo, quae in', l. 8 'Ci muove a procurare, soprat- ' beside 'his praesertim rerum publica- / rum adiunctis'. No salutation. The Latin column opens 'Ea animi sollicitudo, quae in his praesertim rerum'. Dated, Italian 'Dato in Roma dal Palazzo Apostolico del Vaticano questo dì 4 luglio 1898, anno vigesimo' (1898-07-04, as the scan reads it). Why the scan misread it: the opening joins the Italian column's words to the Latin's ('La cura che incessantemente Ea animi sollicitudo'). The opening is the Latin column's, as for `ASS:29:268`. Answers the scanned entry at p. 3, whose opening it replaces.",
  },
  'ASS:31:193': {
    pdfPage: 193,
    pope: 'Leo XIII', category: 'LITTERAE', date: '1898-08-20',
    opening: 'Maximo cum animi nostri solatio ex tuis litteris',
    description: 'SSmi D. N. Leonis Papae XIII ad Emum Card. Langenieux Archiepiscop. Rhemen, quoad societatem in Gallia constitutam pro conservatione et tuitione Sanctorum Locorum in Regione orientali',
    evidence: "ASS 31 (1898) 193, ass-31-1898.txt. p. 193 ll. 3-5 'LITTERAE SSmi D. N. Leonis Papae XIII ad Emum Card. Langénieux Archiepiscop. / Rhemen, quoad societatem in Gallia constitutam pro conservatione et tuitione / Sanctorum Locorum in Regione orientali', l. 8 'Carissimo Figlio.' (Italian, left) beside 'Fili Carissime.' (Latin, right; the salutation, skipped), then two columns interleaved: l. 10 'Con viva soddisfazione ab- ' beside 'Maximo cum animi nostri', l. 11 'biamo appreso dalla tua lettera,' beside 'solatio ex tuis litteris accepi- / mus'. The Latin column opens 'Maximo cum animi nostri solatio ex tuis litteris'. Dated, Latin, 'Datum Romae ad S. Petri, die 20 Augusti; anno 1898, Pontificatus nostri vicesimo primo.' (1898-08-20). Why the scan misread it: the opening joined the Italian column's 'Con viva soddisfazione ab-' to the Latin's 'Maximo cum animi nostri'. The opening is the Latin column's, as for `ASS:29:268`. Answers the scanned entry at p. 193, whose opening it replaces.",
  },
  'ASS:33:341': {
    pdfPage: 341,
    pope: 'Leo XIII', category: 'CONSTITUTIO APOSTOLICA', date: '1900-12-08',
    opening: 'Conditae a Christo Ecclesiae ea vis divinitus inest',
    description: 'Sanctissimi Domini Nostri Leonis Divina Providentia Papae XIII de Religiosorum Institutis vota simplicia profitentium.',
    evidence: "ASS 33 (1900) 341-347, ass-33-1900.txt. p. 341 ll. 3-4 'CONSTITUTIO APOSTOLICA Sanctissimi Domini Nostri Leonis Divina Providentia / Papae XIII de Religiosorum Institutis vota simplicia profitentium.', l. 7 'LEO EPISCOPUS', l. 9 'SERVUS SERVORUM DEI', l. 10 'Ad perpetuam rei memoriam.', l. 12 'Conditae a Christo Ecclesiae ea vis divinitus inest ac fe- / cunditas'. Dated p. 347 ll. 26-28 'Datum Romae apud Sanctum Petrum anno Incarnationis / Dominicae millesimo noningentésimo, sexto idus décembres, / Pontificatus Nostri vicesimo tertio.': the sixth day before the Ides of December, 8 December 1900. Why the scan missed the date: the Ides form is not read by rule. Answers the scan's no-date defect at p. 341 and the summa's row p. 341.",
  },
  'ASS:33:349': {
    pdfPage: 349,
    pope: 'Leo XIII', category: 'LITTERAE', date: '1900-12-25',
    opening: 'Temporis quidem sacri, quod solemni caeremoniarum religione hesterno',
    description: 'SS.mi D. N. Leonis, quibus universalis iubilaeus in urbe celebratus anno Domini millesimo nonigentesimo ad universum catholicum orbem extenditur.',
    evidence: "ASS 33 (1900) 349-355, ass-33-1900.txt. p. 349 l. 1 '5' (the running header, the OCR's reading of 349), ll. 3-4 'LITTERAE SS.mi D. N. Leonis, quibus universalis iubilaeus in urbe celebratus anno / Domini millesimo nonigentesimo ad universum catholicum orbem extenditur.', l. 6 'LEO EPISCOPUS', l. 8 'SERVUS SERVORUM DEI', ll. 9-10 'Universis christifidelibus praesentes litteras inspeeturis / salutem et apostolicam benedictionem.', l. 12 'Temporis quidem sacri, quod solemni caeremoniarum re- / ligione hesterno die conclusimus'. Dated p. 355 ll. 2-4 'Datum Romae apud S. Petrum Anno Incarnationis Domi- / nicae Millesimo nongentesimo, Octavo Calendas Ianuarii, Pon- / tificatus Nostri anno vicesimo tertio.': the eighth day before the Kalends of January, 25 December 1900. Why the scan missed the date: the Kalends form is not read by rule. Answers the scan's no-date defect at p. 349 and the summa's row p. 349.",
  },
  'ASS:33:355': {
    pdfPage: 355,
    pope: 'Leo XIII', category: 'LITTERAE', date: '1900-12-23',
    opening: "Au milieu des consolations que Nous procurait l'Année",
    description: 'SS.mi D. N. Leonis XIII ad E.mum Archiepiscopum Parisiensem quoad religiosorum Congregationes in Gallia.',
    evidence: "ASS 33 (1900) 355-363, ass-33-1900.txt. p. 355 l. 1 'LITTERAE 555' (the running header, the OCR's `5` for `3`), ll. 23-24 'LITTERAE SS.mi D. N. Leonis Xlil ad E.mum Archiepiscopum Parisiensem / quoad religiosorum Congregationes in Gallia.', l. 26 \"Au milieu des consolations que Nous procurait l'Année / Sainte par le pieux empressement des pèlerins\"; no salutation line. Dated p. 363 \"Donné à Rome, près de Saint-Pierre, le 23 Décembre de / l'an 1900, de Notre Pontificat le vingt-troisième.\", signed 'LEO PP. XIII.'. Why the scan refused it: the header's `555` is another number to headerAgrees (recover.ts); the PDF page is the printed page. Answers the scan's header-mismatch defect at p. 355 and the summa's row p. 355.",
  },
  'ASS:33:385': {
    pdfPage: 385,
    pope: 'Leo XIII', category: 'EPISTOLA ENCYCLICA', date: '1901-01-18',
    opening: 'Graves de communi re oeconomica disceptationes, quae non',
    description: 'Sanctissimi Domini Nostri Leonis divina providentia Papae XIII de democratia christiana.',
    evidence: "ASS 33 (1900) 385-396, ass-33-1900.txt. p. 385 l. 1 '585' (the running header, the OCR's `5` for `3`), ll. 3-4 'EPISTOLA ENCYCLICA Sanctissimi Domini Nostri Leonis divina providentia Pa- / pae XIII de democratia christiana.', l. 8 'Graves de communi re oeconomica disceptationes, quae'; no salutation line. Dated p. 396 ll. 5-6 'Datum Romae apud Sanctum Petrum die 18 ianuarii an- / no 1901, Pontificatus Nostri vicesimo tertio.', signed 'LEO PP. XIII'. Why the scan refused it: the header's `585` is another number to headerAgrees (recover.ts); the PDF page is the printed page. Answers the scan's header-mismatch defect at p. 385 and the summa's row p. 385.",
  },
  'ASS:33:449': {
    pdfPage: 449,
    pope: 'Leo XIII', category: 'LITTERAE', date: '1901-02-11',
    opening: 'In maximis occupationibus variisque acerbitatibus solatium Nobis non',
    description: 'SS.mi Patris Leonis XIII ad E.mum Archiepiscopum Vestmonasteriensem et ad alios Provinciae Episcopos de catholicismo liberali et rationalismo.',
    evidence: "ASS 33 (1900) 449-450, ass-33-1900.txt. p. 449 l. 1 'U9' (the running header, the OCR's reading of 449), ll. 3-4 'LITTERAE SS.mi Patris Leonis Xiil ad E.mum Archiepiscopum Vestmonasterien - / sem et ad alios Provinciae Episcopos de catholicismi) liberali et rationalismo.', ll. 7-8 'Venerabiles Fratres / Salutem et Apostolicam Benedictionem.', l. 10 'In maximis occupationibus variisque acerbitatibus solatium'; no salutation line. Dated p. 450 ll. 38-39 'Datum Romae apud Sanctum Petrum, die 11 februarii 1901, / anno Pontificatus Nostri vicesimo tertio.', signed 'LEO PP. XIII.'. Why the scan refused it: the header's `U9` is two characters from 449 and headerAgrees (recover.ts) admits one; the PDF page is the printed page. Answers the scan's header-mismatch defect at p. 449 and the summa's row p. 449.",
  },
  'ASS:33:643': {
    pdfPage: 643,
    pope: 'Leo XIII', category: 'LITTERAE', date: '1901-06-09',
    opening: 'Iucundas scito Nobis communes litteras vestras fuisse. Memoriam',
    description: 'SSmi D. N. Leonis XIII ad Herbertum Story Praefectum et Vice-Cancellarium, item Rectorem, Doctores atque auditores Universitatis Studiorum Glasgaensis (Glascow), recolentes his diebus annum 450 ab institutione istius universitatis.',
    evidence: "ASS 33 (1900) 643-644, ass-33-1900.txt. p. 643 ll. 29-32 'IITTERAE SSmi D. N. Leonis XIII ad Herbertum Story Praefectum et Vice-Cancel- / larium, item Rectorem, Doctores atque auditores Universitatis Studiorum Glas- / gaensis (Glascow), recolentes his diebus annum 450 ab institutione istius / universitatis.', l. 34 'Iucundas scito Nobis communes litteras vestras fuisse. Me- / moriam beneficiorum colere'; no salutation line. Dated p. 644 'Datum Romae apud S. Petrum die IX Iunii Anno MDCCCCL / Pontificatus Nostri vicesimo quarto (1).', signed 'LFO PP. XIII.': the OCR's `MDCCCCL` (1950) is `MDCCCCI`, 1901 -- the volume's second year, the twenty-fourth of the pontificate the dateline names, and the year of the 450th anniversary the heading names. Why the scan missed the date: the year read is outside the volume's bound, and the `L` for `I` is not among the numeral repairs (one act). Answers the scan's no-date defect at p. 643 and the summa's row p. 643.",
  },
  // Phase 2c-ii-b, the curation round. ASS 39 (1906) 139: the act's `opening` was its
  // salutation, because the addressee's style stands where the greeting does and no rule
  // reads it -- `AUGUSTISSIMAE POTENTISSIMAEQUE PRINCIPI / IMPERATRICI SINARUM / PEKINUM`,
  // then `Augustissima et potentissima Imperatrix, / salutem et prosperitatem.`. The shape
  // occurs in this one volume of the 41 (`Augustissima et potentissima`, ass-39-1906.txt
  // alone), so it is a row and not a rule. With the true opening the act matches the shelf
  // uniquely: it is *Nunciatum est*, which the shelf already holds.
  'ASS:39:139': {
    pdfPage: 139,
    pope: 'Pius X', category: 'EPISTOLA', date: '1904-07-06',
    opening: 'Nunciatum est Nobis Maiestatem Tuam proximo Octobri mense',
    description: 'Qua Pius PP. X gratulatur cum Imperatrice Sinarum septuagesimum aetatis annum proxime initura.',
    evidence: "ASS 39 (1906) 139-140, ass-39-1906.txt. p. 139 'EPISTOLA', 'Qua Pius PP. X gratulatur cum Imperatrice Sinarum septua- / gesimum aetatis annum proxime initura.', then the addressee block 'AUGUSTISSIMAE POTENTISSIMAEQUE PRINCIPI / IMPERATRICI SINARUM / PEKINUM', 'PIUS PP. x', and the salutation 'Augustissima et potentissima Imperatrix, / salutem et prosperitatem.'; the act itself opens on the same page 'Nunciatum est Nobis Maiestatem Tuam proximo Octobri / mense inituram septuagesimum aetatis annum, felicemque / hanc rem ingenti gaudio futuram universo Sinarum populo.' Dated p. 140 'Datum Romae apud S. Petrum, die vi Iulii MDCCCCIV, / Pontificatus Nostri anno primo.' -- 6 July 1904, the same day as the act that ends on p. 139. Why the scan misread it: GREETING_RE does not know the addressee's style as a salutation, so the scan took 'Augustissima et potentissima Imperatrix, salutem et prosperitatem.' for the opening, which told the act apart from nothing and left it `ambiguous` against the pope's two letters of that date. Answers that ambiguity: the true opening is the shelf's incipit, mag:pius-x/nunciatum-est-1904.",
  },
  // Phase 2c-ii-c, the curation round: the fifteen acts of Leo XIII's volumes dated in the
  // solemn form -- the year of the Incarnation spelled out in words and the day by the Roman
  // calendar (Kalends, Nones, Ides), in Roman numerals or spelled-out ordinals, in the
  // accusative with a count or in the bare ablative. `assDate` reads none of it, and the
  // owner ruled (2026-09-26) that the series' 23 instances are curated rows as phase 2c-i's
  // eight were, not a Roman-calendar reader: the date is what the join matches on, so a
  // conversion that went wrong would fail quietly or match the wrong act. Every date below
  // was checked against the pontificate year its own dateline states -- Leo XIII was elected
  // 20 February 1878 -- and three of them are named acts whose dates are independently
  // known: *Apostolicae curae* (ASS 29 (1896) 193), *Officiorum ac munerum* (ASS 29 388 and
  // ASS 30 39) and *Quod Romani Pontifices* (ASS 29 513).
  'ASS:14:97': {
    pdfPage: 97,
    pope: 'Leo XIII', category: 'LITTERAE APOSTOLICAE', date: '1881-07-05',
    opening: 'Ex hac augusta Principis Apostolorum Cathedra, in qua Deo',
    description: 'LEONIS / DIVINA PROVIDENTIA / PAPAE XIII / LITTERAE APOSTOLICAE',
    evidence:
      'ASS 14 (1881) 97, ass-14-1881.txt. The page heads the act \'SANCTISSIMI DOMINI NOSTRI / LEONIS / DIVINA '
      + 'PROVIDENTIA / PAPAE XIII / LITTERAE APOSTOLICAE\', and the act opens \'Ex hac augusta Principis '
      + 'Apostolorum Cathedra, in qua Deo\'. Dated \'Anno Incarnationis Dominicae millesimo octingentesimo '
      + 'octogesimo primo III Nonas Iulii, Pontificatus Nostri Anno IV.\'. Why the scan missed the date: the '
      + 'Nones of July fall on the 7th, so III Nonas is 5 July 1881. Answers the scan\'s no-date defect at p. '
      + '97.'
  },
  'ASS:14:529': {
    pdfPage: 529,
    pope: 'Leo XIII', category: 'LITTERAE APOSTOLICAE', date: '1882-06-10',
    opening: 'In suprema rei christianae procuratione,',
    description: 'De Missae Sacrificio in singulos dies festos pro populo ab omnibus / Catholici Orbis Episcopis celebrando',
    evidence:
      'ASS 14 (1881) 529, ass-14-1881.txt. The page heads the act \'LITTERAE APOSTOLICAE / De Missae '
      + 'Sacrificio in singulos dies festos pro populo ab omnibus / Catholici Orbis Episcopis celebrando\', and '
      + 'the act opens \'In suprema rei christianae procuratione,\'. Dated \'anno incarnationis Dominicae '
      + 'millesimo octingentesimo octuagesimo secundo, IV Id. Iunii, Pontificatus Nostri Anno V.\'. Why the scan '
      + 'missed the date: the Ides of June fall on the 13th, so IV Idus is 10 June 1882. Answers the scan\'s '
      + 'no-date defect at p. 529.'
  },
  'ASS:15:451': {
    pdfPage: 451,
    pope: 'Leo XIII', category: 'LITTERAE', date: '1883-03-08',
    opening: 'Incorruptae fidei et egregiae in Nos voluntatis vestrae',
    description: 'LITTERAE ad Praesidem catholicae Societatis Hungariae.',
    evidence: "ASS 15 (1882) 451, ass-15-1882.txt. The page heads the act 'LITTERAE ad Praesidem catholicae Societatis Hungariae.' (l. 3), l. 7 'LEO PP. XIII.', l. 9 'Dilecte Fili salutem et Apostolicam benedictionem.', and the act opens l. 11 'Incorruptae fidei et egregiae in IS os voluntatis vestrae' (the OCR's 'IS os' for Nos). "
      + "Dated p. 451 ll. 40-41 'Datum Romae apud s. Petrum die 8 Martii an. 1883. Pontifi- / t ìli- Nocivi Anno Sexto.' (the OCR's 't ìli- Nocivi' for 'catus Nostri'), signed l. 43 'LEO PP. XIII.' (1883-03-08). Why the scan missed the date: PONTIFICATUS_RE cannot read the OCR's 'Pontifi- / t ìli- Nocivi'. "
      + "CORRECTED 2026-12-23: this row was written with 30 May 1883 from 'anno Incarnationis Dominicae Mi% / lesimo octingentesimo octogesimo tertio, III Kalendas Iunias' -- the dateline of the bull *Misericors Dei Filius* at p. 520, 69 pages on, not this letter's; the letter matched nothing either way. Answers the scan's no-date defect at p. 451.",
  },
  'ASS:17:175': {
    pdfPage: 175,
    pope: 'Leo XIII', category: 'LITTERAE APOSTOLICAE', date: '1884-10-25',
    opening: 'Ubi primum latissimae Americae Septentrionalis plagae deductis ex Europa',
    description: 'Collegii statuum foederatorum Americae Septentrionalis',
    evidence:
      'ASS 17 (1884) 175, ass-17-1884.txt. The page heads the act \'LITTERAE APOSTOLICAE SSmi D. N. Leonis '
      + 'XIII. de erectione Urbani / Collegii statuum foederatorum Americae Septentrionalis\', and the act opens '
      + '\'Ubi primum latissimae Americae Septentrionalis plagae deductis ex Europa\'. Dated \'anno millesimo '
      + 'octingentesimo octuagesimo quarto die xxv Octobris, Pontificatus Nostri anno septimo.\'. Why the scan '
      + 'missed the date: the day is given plainly, 25 October 1884; only the year in words defeated the '
      + 'reader. Answers the scan\'s no-date defect at p. 175.'
  },
  'ASS:17:209': {
    pdfPage: 209,
    pope: 'Leo XIII', category: 'LITTERAE APOSTOLICAE', date: '1884-11-10',
    opening: 'Materna Ecclesiae caritas, quamquam est in omne nominum genus',
    description: 'scopali Carthaginensi restituenda',
    evidence:
      'ASS 17 (1884) 209, ass-17-1884.txt. The page heads the act \'LITTERAE APOSTOLICAE SSmi D. N. Leonis '
      + 'XIII. de Sede Archiepi- / scopali Carthaginensi restituenda\', and the act opens \'Materna Ecclesiae '
      + 'caritas, quamquam est in omne nominum genus\'. Dated \'anno Incarnationis Dominicae Millesimo '
      + 'octingentesimo octogesimo quarto, Quarto Idus Novembris, Pontificatus Nostri anno septimo\'. Why the '
      + 'scan missed the date: the Ides of November fall on the 13th, so Quarto Idus is 10 November 1884; the '
      + 'count is spelled out. Answers the scan\'s no-date defect at p. 209.'
  },
  'ASS:17:262': {
    pdfPage: 262,
    pope: 'Leo XIII', category: 'LITTERAE APOSTOLICAE', date: '1884-11-01',
    opening: 'Deus Omnipotens, qui mirabilis est in Sanctis suis, providentissime',
    description: 'Compostellano latum super identitate corporis s. Iacobi M. Apo- / stoli, et ss. Athanasii et Theodori discipulorum eius.',
    evidence:
      'ASS 17 (1884) 262, ass-17-1884.txt. The page heads the act \'LITTERAE APOSTOLICAE quibus confirmatur '
      + 'iudicium ab Archiepiscopo / Compostellano latum super identitate corporis s. Iacobi M. Apo- / stoli, '
      + 'et ss. Athanasii et Theodori discipulorum eius.\', and the act opens \'Deus Omnipotens, qui mirabilis '
      + 'est in Sanctis suis, providentissime\'. Dated \'anno Incarnationis Dominicae millesimo octingentesimo '
      + 'octuagesimo quarto, Kal. Novembris, Pontificatus Nostri anno septimo\'. Why the scan missed the date: '
      + 'the Kalends themselves, with no count before them: 1 November 1884. The page also carries the end of '
      + 'the preceding act, dated 18 December 1884. Answers the scan\'s no-date defect at p. 262.'
  },
  'ASS:19:176': {
    pdfPage: 176,
    pope: 'Leo XIII', category: 'LITTERAE APOSTOLICAE', date: '1886-09-01',
    opening: 'Humanae salutis auctor Iesus Christus, cum nos sanguine suo',
    description: 'pali in Indiis orientalibus constituenda',
    evidence:
      'ASS 19 (1886) 176, ass-19-1886.txt. The page heads the act \'LITTERAE APOSTOLICAE SS. D. N. Leonis XIII '
      + 'de Hierarchia episco- / pali in Indiis orientalibus constituenda\', and the act opens \'Humanae salutis '
      + 'auctor Iesus Christus, cum nos sanguine suo\'. Dated \'Anno Incarnationis Dominicae millesimo '
      + 'octingentesimo octogesimo sexto, Calendis Septembribus, Pontificatus Nostri Nono.\'. Why the scan '
      + 'missed the date: the ablative Calendis Septembribus is the Kalends themselves, 1 September 1886. '
      + 'Answers the scan\'s no-date defect at p. 176.'
  },
  'ASS:28:257': {
    pdfPage: 257,
    pope: 'Leo XIII', category: 'LITTERAE APOSTOLICAE', date: '1895-11-26',
    opening: 'Christi Domini, Redemptoris humani generis, auctoris conservatorisque Ecclesiae,',
    description: 'De Patriarchatu Alexandrino Coptorum',
    evidence:
      'ASS 28 (1895) 257, ass-28-1895.txt. The page heads the act \'LITTERAE APOSTOLICAE Sanctissimi D. N. PP. '
      + 'Leonis XIII / De Patriarchatu Alexandrino Coptorum\', and the act opens \'Christi Domini, Redemptoris '
      + 'humani generis, auctoris conservatorisque Ecclesiae,\'. Dated \'anno Incarnationis Dominicae millesimo '
      + 'octingentesimo nonagesimo quinto, sexto Calendas Decembres, Pontificatus Nostri decimo octavo\'. Why '
      + 'the scan missed the date: November has 30 days, so sexto Calendas Decembres is 26 November 1895; the '
      + 'count is spelled out and the OCR accents Decembres. Answers the scan\'s no-date defect at p. 257.'
  },
  'ASS:29:193': {
    pdfPage: 193,
    pope: 'Leo XIII', category: 'LITTERAE APOSTOLICAE', date: '1896-09-13',
    opening: 'Apostolicae curae et caritatis, qua Pastorem magnum ovium Dominum',
    description: 'De ordinationibus anglicanis.',
    evidence:
      'ASS 29 (1896) 193, ass-29-1896.txt. The page heads the act \'LITTERAE APOSTOLICAE SSmi D. N. Leonis '
      + 'Papae XIII. / De ordinationibus anglicanis.\', and the act opens \'Apostolicae curae et caritatis, qua '
      + 'Pastorem magnum ovium Dominum\'. Dated \'anno Incarnationis Dominicae millesimo octingentesimo '
      + 'nonagesimo sexto, idibus septembribus, Pontificatus Nostri decimo nono\'. Why the scan missed the date: '
      + 'the ablative idibus septembribus is the Ides themselves, 13 September 1896: the act is *Apostolicae '
      + 'curae*. Answers the scan\'s no-date defect at p. 193.'
  },
  // The two-column Negus letter: the scan reads the greeting's first words, because the
  // French and Latin columns are interleaved on every line and the greeting ('salut et
  // prospérité.' / 'salutem prosperitatemque.') is a column pair, not a line the rule reads.
  // One act prints the shape in the series, so it is a reading, not a rule (spec §6).
  'ASS:29:268': {
    pdfPage: 268,
    pope: 'Leo XIII', category: 'LITTERAE', date: '1896-05-20',
    opening: 'Placuit tibi olim Pontificatus Nostri exordia omnino sponte',
    description: 'Sanctissimi D. N. Papae Leonis XIII ad Aethiopiae Imperatorem, quibus eum exorat ut captivos milites reddat Italiae.',
    evidence: "ASS 29 (1896) 268-269, ass-29-1896.txt. p. 268 ll. 3-4 'LITTERAE Sanctissimi D. N. Papae Leonis XIII ad Aethiopiae Imperatorem, / quibus eum exorat ut captivos milites reddat Italiae.', then two columns, French left and Latin right, interleaved line by line: l. 8 'Très Puissant Negus Negesti, / Potentissime Negus Negesti,', l. 9 'salut et prospérité. / salutem prosperitatemque.', ll. 10-11 'Il vous a plu jadis de saluer / par un acte spontané le com- / mencement de Notre Pontificat,' (left) and 'Placuit tibi olim Pontificatus / Nostri exordia omnino sponte / fausto omine salutare;' (right). The Latin column's text opens 'Placuit tibi olim Pontificatus Nostri exordia omnino sponte', after its greeting 'Potentissime Negus Negesti, salutem prosperitatemque.'. Dated p. 269 ll. 37-39, left 'Pierre, le 11 Mai de l'année ... de Notre Pontificat la dix- / neuvième.', right 'Dat. Romae apud S. Petrum, die XX Maii, anno MDCCCXCVI. / Pontificatus nostri anno xix.', l. 41 'LEO PP. XIII. / LEO PAPA XIII.': the Latin column gives 20 May 1896, which the scan's dateline already reads; the French column prints 'le 11 Mai', a discrepancy within the printed act, and the row keeps the Latin date, as the scan does. The opening is the Latin column's, the Acta's own language and the precedent of the bilingual act ASS 6 (1870) 264 (`ASS:6:264`, which reads the Latin version). Why the scan misread it: the line-level greeting rule sees 'Très Puissant Negus Negesti, Potentissime Negus Negesti,' (both columns on one line) and the next line 'salut et prospérité. salutem prosperitatemque.', which it does not take for a greeting, so the opening came out as 'Très Puissant Negus Negesti, Potentissime Negus Negesti, salut'. Answers the scanned entry at p. 268, whose opening it replaces.",
  },
  'ASS:29:388': {
    pdfPage: 388,
    pope: 'Leo XIII', category: 'CONSTITUTIO APOSTOLICA', date: '1897-01-25',
    opening: 'Officiorum ac munerum, quae diligentissime sanctissimeque servari in hoc',
    description: 'Papae XIII. De prohibitione et censura librorum',
    evidence:
      'ASS 29 (1896) 388, ass-29-1896.txt. The page heads the act \'CONSTITUTIO APOSTOLICA Sanctissimi Domini '
      + 'Nostri Leonis divina providentia / Papae XIII. De prohibitione et censura librorum\', and the act opens '
      + '\'Officiorum ac munerum, quae diligentissime sanctissimeque servari in hoc\'. Dated \'anno Incarnationis '
      + 'Dominicae millesimo octingentesimo nonagesimo septimo, VIII Kal. Februarias, Pontificatus Nostri '
      + 'decimo nono\'. Why the scan missed the date: January has 31 days, so VIII Kalendas Februarias is 25 '
      + 'January 1897: the act is *Officiorum ac munerum*, which ASS 30 (1897) 39 prints again. Answers the '
      + 'scan\'s no-date defect at p. 388.'
  },
  'ASS:29:513': {
    pdfPage: 513,
    pope: 'Leo XIII', category: 'LITTERAE APOSTOLICAE', date: '1896-01-18',
    opening: 'Quod Romani Pontifices sui maxime muneris esse duxerunt,',
    description: 'pae XIII',
    evidence:
      'ASS 29 (1896) 513, ass-29-1896.txt. The page heads the act \'LITTERAE APOSTOLICAE Sanctissimi Domini '
      + 'Nostri Leonis Divina Providentia Pa- / pae XIII\', and the act opens \'Quod Romani Pontifices sui maxime '
      + 'muneris esse duxerunt,\'. Dated \'anno Incarnationis Dominicae millesimo octingentesimo nonagesimo '
      + 'sexto, xv Kalendas Februarias, Pontificatus Nostri decimo nono\'. Why the scan missed the date: January '
      + 'has 31 days, so xv Kalendas Februarias is 18 January. The two figures of this dateline disagree: the '
      + 'year words give 1896 while `Pontificatus Nostri decimo nono` spans 20 February 1896 to 19 February '
      + '1897 and would require 1897. The shelf settles it -- mag:leo-xiii/quod-romani-pontifices-1896 is dated '
      + '1896-01-18 and nothing stands on 1897-01-18 -- and the act\'s own opening is that record\'s incipit. The '
      + 'pontificate figure is the slip, and the owner may wish to see the printed page. Answers the scan\'s '
      + 'no-date defect at p. 513.'
  },
  'ASS:30:39': {
    pdfPage: 39,
    pope: 'Leo XIII', category: 'CONSTITUTIO APOSTOLICA', date: '1897-01-25',
    opening: 'Officiorum ac munerum, quae diligentissime sanctissimeque servari in hoc',
    description: 'LEONIS / DIVINA PROVIDENTIA / PAPAE XIII / CONSTITUTIO APOSTOLICA',
    evidence:
      'ASS 30 (1897) 39, ass-30-1897.txt. The page heads the act \'SANCTISSIMI DOMINI NOSTRI / LEONIS / DIVINA '
      + 'PROVIDENTIA / PAPAE XIII / CONSTITUTIO APOSTOLICA\', and the act opens \'Officiorum ac munerum, quae '
      + 'diligentissime sanctissimeque servari in hoc\'. Dated \'anno Incarnationis Dominicae millesimo '
      + 'octingentesimo nonagesimo septimo, VIII. Kalendas Februarias, Pontificatus Nostri decimo nono\'. Why '
      + 'the scan missed the date: the same act and the same date as ASS 29 (1896) 388, printed again under the '
      + 'solemn display heading: 25 January 1897. ACTA_REPRINTS keys this later printing to the first. Answers '
      + 'the scan\'s no-date defect at p. 39.'
  },
  'ASS:30:225': {
    pdfPage: 225,
    pope: 'Leo XIII', category: 'CONSTITUTIO APOSTOLICA', date: '1897-10-04',
    opening: 'Felicitate quadam nec sane fortuito factum putamus, ut Nobis',
    description: 'Papae XIII de Collegio Bohemorum in Urbe condendo',
    evidence:
      'ASS 30 (1897) 225, ass-30-1897.txt. The page heads the act \'CONSTITUTIO APOSTOLICA Sanctissimi Domini '
      + 'Nostri Leonis Divina Providentia / Papae XIII de Collegio Bohemorum in Urbe condendo\', and the act '
      + 'opens \'Felicitate quadam nec sane fortuito factum putamus, ut Nobis\'. Dated \'quarto nonas Octobris, '
      + 'anno Incarnationis Dominicae millesimo octingentesimo nonagesimo septimo, Pontificatus Nostri anno '
      + 'vicesimo.\'. Why the scan missed the date: the Nones of October fall on the 7th, so quarto nonas is 4 '
      + 'October 1897; the day stands before the year, not after it. Answers the scan\'s no-date defect at p. '
      + '225.'
  },
  'ASS:31:257': {
    pdfPage: 257,
    pope: 'Leo XIII', category: 'CONSTITUTIO APOSTOLICA', date: '1898-10-02',
    opening: 'Ubi primum, arcano divinae providentiae consilio, ad supremam',
    description: 'ac privilegiis Sodalitatis Presbyterorum a Missione',
    evidence:
      'ASS 31 (1898) 257, ass-31-1898.txt. The page heads the act \'CONSTITUTIO APOSTOLICA SSmi D. N. Leonis '
      + 'XIII de legibus, iuribus / ac privilegiis Sodalitatis Presbyterorum a Missione\', and the act opens '
      + '\'Ubi primum, arcano divinae providentiae consilio, ad supremam\'. Dated \'anno Incarnationis Dominicae '
      + 'millesimo octingentesimo nonagesimo octavo, sexto nonas Octobris, Pontificatus Nostri anno vicesimo '
      + 'primo.\'. Why the scan missed the date: the Nones of October fall on the 7th, so sexto nonas is 2 '
      + 'October 1898. Answers the scan\'s no-date defect at p. 257.'
  },
  'ASS:32:265': {
    pdfPage: 265,
    pope: 'Leo XIII', category: 'LITTERAE APOSTOLICAE', date: '1899-10-21',
    opening: 'Quoniam divinae bonitatis munere contigit Nobis Iubilaeum magnum',
    description: 'Cardinalem Maiorem Poenitentiarium deputatis et confessariis a Cardinali / Urbis Vicario designandis facultates pro anno Iubilaei conceduntur.',
    evidence:
      'ASS 32 (1899) 265, ass-32-1899.txt. The page heads the act \'LITTERAE APOSTOLICAE quibus '
      + 'Poenitentiariis in Basilicis et Ecclesiis Urbis per / Cardinalem Maiorem Poenitentiarium deputatis et '
      + 'confessariis a Cardinali / Urbis Vicario designandis facultates pro anno Iubilaei conceduntur.\', and '
      + 'the act opens \'Quoniam divinae bonitatis munere contigit Nobis Iubilaeum magnum\'. Dated \'anno '
      + 'Incarnationis Dominicae millesimo octingentesimo\' nonagesimo nono, duodecimo Kal. Novembris, '
      + 'Pontificatus Nostri anno vicesimo secundo.\'. Why the scan missed the date: October has 31 days, so '
      + 'duodecimo Kalendas Novembris is 21 October 1899; the count is spelled out. Answers the scan\'s no-date '
      + 'defect at p. 265.'
  },
  'ASS:41:3': {
    pdfPage: 3,
    pope: 'Pius X', category: 'LITTERAE APOSTOLICAE', date: '1907-06-14',
    opening: 'Ea semper fuit Apostolicae Sedis peculiaris quaedam ac',
    description: 'SS. D. N. Pii div. prov. PP. X quibus ritus ruthenus constituitur in Statibus foederatis Americae Septentrionalis.',
    evidence: "ASS 41 (1908) 3-12, ass-41-1908.txt. p. 3 l. 3 'LITTERAE APOSTOLICAE', ll. 4-5 'SS. D. N. Pii div. prov. PP. X quibus ritus ruthenus consti- / tuitur in Statibus foederatis Americae Septentrionalis.', l. 7 'PIUS EPISCOPUS', l. 8 'SERVUS SERVORUM DEI', l. 9 'Ad perpetuam rei memoriam.', l. 11 'Ea semper fuit Apostolicae Sedis peculiaris quaedam ac / propria sollicitudo'. Dated p. 12 'Datum Romae, apud Sanctum Petrum, anno Incarnationis Dominicae millesimo nongentesimo septimo, decimo octavo calendas Iulias, die festo S. Basilii Magni, Pontificatus Nostri …': the eighteenth day before the Kalends of July, 14 June 1907. Why the scan missed the date: the Kalends form is not read by rule. Answers the scan's no-date defect at p. 3 and the summa's row p. 3.",
  },
  'ASS:41:195': {
    pdfPage: 195,
    pope: 'Pius X', category: 'EPISTOLA', date: '1907-09-28',
    opening: 'Tempus propediem aderit, vestrae maxime genti expectatum, memoriam',
    description: 'Pii X ad Episcopos Hungariae pro solemniis septem saecularibus S. Elisabeth Hungaricae.',
    evidence: "ASS 41 (1908) 195-198, ass-41-1908.txt. p. 195 l. 16 'EPISTOLA', ll. 17-18 'Pii X ad Episcopos Hungariae pro solemniis septem saecu- / laribus S. Elisabeth Hungaricae.', ll. 19-23 the addressee in capitals ('DILECTIS FILIIS NOSTRIS / CLAUDIO S. R. E. PRESB. CARD. VASZARY ARCHIEP. STRIGONIENSI / …'), l. 24 'PIUS PP. X', ll. 25-26 'Dilecti Filii Nostri et Venerabiles Fratres, / salutem et Apostolicam benedictionem.', l. 27 'Tempus propediem aderit, vestrae maxime genti expecta- / tum, memoriam Sanctae Elisabethae'. Dated p. 198 ll. 8-9 'Datum rtomae apud S. Petrum , die xxvni Septem- / bris MCMVii, Pontificatus Nostri anno quinto.', signed 'PIUS PP. X'. Why the scan missed it: the OCR's `rtomae` for `Romae` is no anchor (one act). Answers the summa's unclaimed row p. 195.",
  },
  'ASS:41:298': {
    pdfPage: 298,
    pope: 'Pius X', category: 'EPISTOLA', date: '1908-03-23',
    opening: 'Nunciasti nobis inter ceteras qui istic strenue pro',
    description: 'Qua Pius PP. X laudat edentes Commentaria a " Nova Gallia „ nuncupata.',
    evidence: "ASS 41 (1908) 298, ass-41-1908.txt. p. 298 ll. 1-3 '2 … Epistola' / '98' (the running header, its number split over two lines by the OCR), l. 4 'EPISTOLA', ll. 5-6 'Qua Pius PP. X laudat edentes Commentaria a \" Nova Gal- / lia „ nuncupata.', ll. 8-11 'VENERABILI FRATRI / LUDOVICO NAZARIO / ARCHIEPISCOPO QUEBECENSIUM.', l. 13 'PIUS PP. X', l. 14 'Venerabilis Frater, salutem et Apostolicam benedictionem.', l. 16 'Nunciasti nobis inter ceteras qui istic strenue pro reli- / gione operantur'. Dated p. 298 ll. 36-37 'Datum Romae apud Sanctum Petrum, die xxin Mar- / tii MCMViii, Pontificatus Nostri anno quinto.' (the OCR's `xxin` for `xxiii`), signed 'PIUS PP. X'. Why the scan refused it: the header's first line prints `2` alone and headerAgrees (recover.ts) reads the first line only; the PDF page is the printed page. Answers the scan's header-mismatch defect at p. 298 and the summa's row p. 298.",
  },
  'ASS:41:361': {
    pdfPage: 361,
    pope: 'Pius X', category: 'EPISTOLA', date: '1908-05-17',
    opening: 'Le moment Nous parait venu de vous faire',
    description: 'Qua Pius PP. X reprobat Mutualitates ecclesiasticas sic dictas approbatas in Gallia.',
    evidence: "ASS 41 (1908) 361-364, ass-41-1908.txt. p. 361 l. 3 'EPISTOLA', ll. 4-5 'Qua Pius PP. X reprobat Mutualitates ecclesiasticas sic di- / ctas approbatas in Gallia.', l. 7 'PIUS PP. X', ll. 9-10 'A NOS TRÈS CHERS FILS / LES CARDINAUX', ll. 12-15 the four cardinals' names ('VICTOR-LUCIEN Card. LECOT, Archevêque de Bordeaux.' …), l. 17 'Nos très chers Fils,', l. 19 'Le moment Nous parait venu de vous faire connaître les / décisions'. Dated p. 364 ll. 14-15 \"Donné à Rome, 17 Mai de l'année 1908, de Notre Pon- / tificat la cinquième.\", signed 'PIUS PP. X'. Why the scan misread it: the cardinals' names, set in mixed case after a blank line below the caps addressee, are read as the opening (one act: the French addressee list); the reading replaces the scanned entry at p. 361, whose date and heading it keeps.",
  },
  'ASS:41:425': {
    pdfPage: 425,
    pope: 'Pius X', category: 'CONSTITUTIO APOSTOLICA', date: '1908-06-29',
    opening: 'Sapienti consilio sa. me. Pontifex Xystus V, Decessorum',
    description: 'SS. D. N. Pii div. prov. Papae X, de Romana Curia.',
    evidence: "ASS 41 (1908) 425-440, ass-41-1908.txt. p. 425 l. 1 'CONSTITUTIO APOSTOLICA', l. 3 'SS. D. N. Pii div. prov. Papae X, de Romana Curia.', l. 5 'PIUS EPISCOPUS', l. 7 'SERVUS SERVORUM DEI', l. 9 'A d perpetuam rei memoriam.', l. 11 'Sapienti consilio sa. me. Pontifex Xystus V, Decessorum / vestigiis inhaerens'. Dated p. 440 'Datum Romae apud Sanctum Petrum, anno Incarnationis Dominicae millesimo nongentesimo octavo, die festo Sanctorum Apostolorum Petri et Pauli, III Kal. Iulias, Pontificatus …': the third day before the Kalends of July, 29 June 1908. Why the scan missed the date: the Kalends form is not read by rule. Answers the scan's no-date defect at p. 425; the summa (Index analyticus, p. 799) cites the constitution at `pag. 427`, two pages after its heading, and that row stays unclaimed.",
  },
  'ASS:41:495': {
    pdfPage: 495,
    pope: 'Pius X', category: 'EPISTOLA', date: '1908-04-09',
    opening: 'Si vota semper, faustiore quavis ecclesiarum redeunte memoria',
    description: 'Pii X ob saecularia solemnia archidioecesis Neo-Eboracensis.',
    evidence: "ASS 41 (1908) 495-496, ass-41-1908.txt. p. 495 ll. 1-2 'Epistola … 5' / '49' (the running header, its number split over two lines by the OCR), l. 30 'EPISTOLA', l. 31 'Pii X ob saecularia solemnia archidioecesis Neo-Eboracensis.', ll. 32-34 'VENERABILI FRATRI / IOANNI M. FARLEY ARCHIEPISCOPO NEO—EBORACENSIUM / NEO—EBORACUM', l. 35 'PIUS PP. x', l. 36 'Venerabilis Frater, salutem et Apostolicam benedictionem.', l. 38 'Si vota semper, faustiore quavis ecclesiarum redeunte me- / moria , placet concipere'. Dated p. 496 ll. 18-19 'Datum Romae apud S. Petrum, die ix Aprilis MCMVIII, / Pontificatus Nostri anno quinto.'. Why the scan refused it: the header's first line prints `5` and headerAgrees (recover.ts) reads the first line only; the PDF page is the printed page. Answers the scan's header-mismatch defect at p. 495 and the summa's row p. 495.",
  },
  // Phase 2c-i, after the final review: the greeting broken before its `salutem` was a
  // scanner branch that fired once in the sample; the branch is gone and the act is read
  // by hand instead (spec §6: a shape that occurs once is a curated row, not a rule).
  'ASS:41:12': {
    pdfPage: 12,
    pope: 'Pius X', category: 'EPISTOLA', date: '1905-06-08',
    opening: 'Quibus Nos litteris septuagesimum aetatis annum faustum et',
    description: 'Qua Pontifex grati animi sensus profitetur erga imperatorem Sinarum.',
    evidence: "ASS 41 (1908) 12-13, ass-41-1908.txt. p. 12 l. 27 'EPISTOLA', ll. 28-29 'Qua Pontifex grati animi sensus profitetur erga imperatorem / Sinarum.', l. 31 'AUGUSTISSIMO POTENTISSIMOQUE IMPERATORI SINARUM', l. 32 'PEKINUM', l. 33 'PIUS PP. x', ll. 34-35 'Augustissime et potentissime Imperator, / salutem et prosperitatem.', ll. 37-38 'Quibus Nos litteris septuagesimum aetatis annum faustum / et felicem Maiestati Suae Imperatrici Sinarum ominabamur,'. Dated p. 13 ll. 15-16 'Datum Romae apud S. Petrum, die VIII Iunii MDCCCCV, / Pontificatus Nostri anno secundo.'. Why the scan misread it: the greeting is broken before its `salutem`, and its first line ('Augustissime et potentissime Imperator,') carries none of the vocabulary the greeting rule knows, so the preamble skip stops there and the opening is read from the greeting itself. One act of the sample prints the shape (p. 18 l. 13 sets the same greeting on one line, which the rule reads whole), so it is read here rather than given a rule. Answers the scanned entry at p. 12, whose opening it replaces.",
  },
  'ASS:41:555': {
    pdfPage: 555,
    pope: 'Pius X', category: 'EXHORTATIO', date: '1908-08-04',
    opening: 'Haerent animo penitus, suntque plena formidinis, quae gentium',
    description: 'AD CLERUM CATHOLICUM SS. D. N. Pii div. prov. Papae X in quinquagesimo natali sacerdotii sui.',
    evidence: "ASS 41 (1908) 555-577, ass-41-1908.txt. p. 555 l. 4 'EXHORTATIO AD CLERUM CATHOLICUM', ll. 6-7 'SS. D. N. Pii div. prov. Papae X in quinquagesimo natali / sacerdotii sui.' (after a blank line), l. 9 'PIUS PP. X', l. 10 'Dilecti Filii, salutem et Apostolicam benedictionem.', l. 12 'Haerent animo penitus, suntque plena formidinis, quae / gentium Apostolus'. Dated p. 577 ll. 26-27 'Datum Romae, apud Sanctum Petrum, die iv Augusti / anno MCMVIII, Pontificatus Nostri ineunte sexto.', signed 'PIUS PP. X.'. Why the scan missed it: the heading's block ends at the blank line before the by-line, and the by-line (mixed case) stands between the block and the salutation, so neither the block, the lines above it nor the salutation rule opens the act (one act in the sample); the anchor at p. 577 then found no heading. Answers the summa's unclaimed row p. 555 and the scan's no-heading defect at p. 577.",
  },
  'ASS:41:619': {
    pdfPage: 619,
    pope: 'Pius X', category: 'CONSTITUTIO APOSTOLICA', date: '1908-09-29',
    opening: 'Promulgandi pontificias Constitutiones ac leges non idem semper',
    description: 'De promulgatione legum et evulgatione actorum S. Sedis.',
    evidence: "ASS 41 (1908) 619-620, ass-41-1908.txt. p. 619 l. 3 'CONSTITUTIO APOSTOLICA', l. 4 'De promulgatione legum et evulgatione actorum S. Sedis.', l. 6 'PIUS EPISCOPUS', l. 7 'SERVUS SERVORUM DEI', l. 8 'Ad perpetuam rei memoriam.', l. 10 'Promulgandi pontificias Constitutiones ac leges non idem / semper decursu temporis'. Dated p. 620 ll. 29-31 'Datum Romae apud S. Petrum, anno Incarnationis Do- / minicae millesimo nongentesimo octavo, in Kalendas Octo- / bres, Pontificatus Nostri sexto.': `in Kalendas` is the OCR's reading of `III Kalendas` (the volume reads `III` as `in` again at p. 298, `xxin` for `xxiii`), the third day before the Kalends of October, 29 September 1908 -- a literal `in Kalendas` is no Roman date. Why the scan missed the date: the Kalends form is not read by rule. Answers the scan's no-date defect at p. 619 and the summa's row p. 619.",
  },
  // Phase 2c-ii-d, the curation round (Pius IX, ASS 2-11). Seven rows, and each one is a
  // shape this era's volumes print in ONE volume, so a row and not a rule -- the era's two
  // rules are elsewhere (the `ALLOCVTIO` repair of HEADING_OCR, and ASS 7's papal heading in
  // PAPAL_HEAD_FORMS). Three populations:
  //
  //   1. The three allocutions of the earliest volumes that print their date in the display
  //      heading, in Roman numerals and with no `die N Month YYYY` for HEADING_DATE_RE to
  //      read (`DIE XXIX. OCTOBRIS MDCCCLXVI.`). The scan reads the act and dates it
  //      `????-??-??`; the row supplies the date, as `ASS:1:193` already does for ASS 1.
  //   2. The two ASS 3 allocutions whose caps block the OCR destroyed at the pope's own
  //      name (`MI` and `PI 1` for `PII`), leaving `PAPAE IX.` with no name for POPE_RE to
  //      attach a numeral to, so the scan raised `unknown-pope`. Inferring the pope from
  //      `Papae IX` alone was measured over all 41 volumes and rejected: it reads these two
  //      acts and relabels one defect in ASS 27, which is two volumes, below the threshold.
  //   3. The three letters headed `EPISTOLA SANCTISSIMI PATRIS`, which names the pope by
  //      style and never by name. The shared heading is a red herring -- the scan fails at a
  //      different place in each. On two of the three pages `PIUS PP. IX` does stand on the
  //      page, 16 lines below the heading at ASS 5 p. 220 and 12 at p. 532, but outside every
  //      window that looks for it, because pastPreamble stops at l. 3 in both; the third page
  //      (ASS 6 p. 264) carries his name nowhere near the heading at all.
  'ASS:2:261': {
    pdfPage: 261,
    pope: 'Pius IX', category: 'ALLOCUTIO', date: '1866-10-29',
    opening: 'Non semel, Venerabiles Fratres, afflictas iamdiu in Italia',
    description: 'SANCTISSIMI DOMINI NOSTRI PII DIVINA PROVIDENTIA PAPAE IX. HABITA IN CONSISTORIO SECRETO DIE XXIX. OCTOBRIS MDCCCLXVI.',
    evidence: "ASS 2 (1867) 261-267, ass-02-1867.txt. p. 261 l. 1 '2G1' (the running header, the OCR's G for 6), ll. 2-6 'SANCTISSIMI DOMINI NOSTRI / PII / DIVINA PROVIDENTIA / PAPAE IX.', l. 7 'ALLOCVTIO' (the OCR's V for U, which phase 2c-ii-d repairs in HEADING_OCR and which is why the scan reads this act at all), l. 9 'HABITA IN CONSISTORIO SECRETO', l. 11 'DIE XXIX. OCTOBRIS MDCCCLXVI.', l. 15 'Venerabiles Fratres', l. 16 '«Non semel, Venerabiles Fratres, afflictas iamdiu in Italia / sanctissimae nostrae religionis res'; no dateline (an allocution), and no salutation line. Dated from the heading's own formula, 29 October 1866. Why the scan missed the date: HEADING_DATE_RE reads `die N Month YYYY` with an arabic or lower-case Roman day and a four-digit year, and this heading sets the day in capital Roman numerals and the year as MDCCCLXVI, so the entry carries `????-??-??`. Answers the scanned entry at p. 261, whose date it supplies.",
  },
  'ASS:2:268': {
    pdfPage: 268,
    pope: 'Pius IX', category: 'ALLOCUTIO', date: '1866-10-29',
    opening: 'Luctuosum et nunquam satis deplorandum catholicae Ecclesiae in',
    description: 'SANCTISSIMI DOMINI NOSTRI PII DIVINA PROVIDENTIA PAPAE IX, HABITA IN CONSISTORIO SECRETO DIE XXIX. OCTOBRIS MDCCCLXVI.',
    evidence: "ASS 2 (1867) 268-273, ass-02-1867.txt. p. 268 l. 1 '215' (the running header, which is neither 268 nor one edit from it), ll. 2-6 'SANCTISSIMI DOMINI NOSTRI / PII / DIVINA PROVIDENTIA / PAPAE IX,', l. 7 'ALLOCVTIO', l. 9 'HABITA IN CONSISTORIO SECRETO', l. 12 'DIE XXIX. OCTOBRIS MDCCCLXVi.' (the OCR's final lower-case i), l. 15 'Venerabiles Fratres', l. 17 '«Luctuosum et nunquam satis deplorandum catholicae Ec- / clesiae in Poloniae Regno, ac Russiarum Imperio statum'; no dateline (an allocution), and no salutation line. Dated from the heading's own formula, 29 October 1866 -- the same day as the allocution of p. 261, which the volume prints six pages earlier on the affairs of Italy where this one is on Poland and Russia. Why the scan refused it: the running header reads '215', which headerAgreesASS cannot admit against 268, so the act was read and then refused as a header-mismatch. Answers the scan's header-mismatch defect at p. 268; the PDF page is the printed page, and the two pages that bracket it prove it -- p. 267 l. 1 prints 'ALLOCVTIO 207' (the OCR's 0 for 6) and p. 269 l. 1 prints 'ÀLLOCVTIO. 269' (the OCR's grave on the A). ASS 2 has no page-offset range: the survey's corpus-wide offset scan (§5, runs of four or more supporting pages over all 30,021 pages) finds runs in ASS 7, 8, 13, 16, 29, 33 and 38 and none in ASS 2.",
  },
  'ASS:3:113': {
    pdfPage: 113,
    pope: 'Pius IX', category: 'ALLOCUTIO', date: '1867-09-20',
    opening: 'Universus catholicus orbis noscit, Venerabiles Fratres, maxima damna',
    description: 'SANCTISSIMI DOMINI NOSTRI PII DIVINA PROVIDENTIA PAPAE IX. HABITA IN CONSISTORIO SECRETO DIE XX. SEPTEMBRIS MDCCCLXVII.',
    evidence: "ASS 3 (1867) 113-117, ass-03-1867.txt. p. 113 l. 1 '113' (the running header), ll. 2-5 'SANCTISSIMI DOMINI NOSTRI / MI / DIVINA PROVIDENTIA / PAPAE IX.' (l. 3's 'MI' is the OCR's reading of 'PII'), l. 7 'ALLOCUTIO', l. 8 'HABITA IN CONSISTORIO SECRETO', l. 10 'DIE XX. SEPTEMBRIS MDCCCXXVII.', l. 14 'Venerabiles Fratres.', l. 16 '« Universus catholicus orbis noscit, Venerabiles Fratres, ma- / xima damna, gravissimasque iniurias Catholicae Ecclesiae'; no dateline (an allocution), and no salutation line. The heading's printed year MDCCCXXVII is 1827, twenty years before the pontificate began, so it is the OCR's damage of MDCCCLXVII; the date is fixed from two witnesses in the volume itself, neither of them an inference from the volume's year. (i) The summa lists this act as 'Allocutio Eiusdem diei 20 Septem. 1867, qua reprobavit et damnavit legem a Gubernio Subalpino ...' (summa p. 665, the row the parser reads at p. 394 of the woven column), and the act's own text is that condemnation ('idem vero Gubernium ... eo iniustitiae devenit, ut minime exhorruerit legem pro-', ll. 23-26). (ii) The volume's own consistorial record names both the date and this page: p. 273 l. 2 'EX ÂCTiS CONSISTORIALIBUS.', l. 8 'Lie 20 Septembris Í867.' (the OCR's 'Lie' for 'Die' and 'Í867' for '1867'), ll. 11-12 'Sanctissimus Dominus Noster, quem Deus incolumem diu / servet, Consistorium secretum habuit die 20 Septembris 1867,', and ll. 20-21 'Habita deinde Allocutione, quam dedimus in fasciculo XXVII, / p. 113'. Why the scan missed it: the caps block gives 'PAPAE IX.' with no name word beside the numeral, so POPE_RE matches nothing and popeOf cannot name him. Answers the scan's unknown-pope defect at p. 113.",
  },
  'ASS:3:289': {
    pdfPage: 289,
    pope: 'Pius IX', category: 'ALLOCUTIO', date: '1867-12-20',
    opening: 'Dives in misericordia Deus, qui consolatur nos in',
    description: 'SANCTISSIMI DOMINI NOSTRI PII DIVINA PROVIDENTIA PAPAE IX. HABITA IN CONSISTORIO SECRETO DIE XX. DECEMBRIS MDCCCLXVII.',
    evidence: "ASS 3 (1867) 289-295, ass-03-1867.txt. p. 289 l. 1 '289' (the running header), l. 2 'U ACTIS CONSISTORIALIBUS.' (the part's running head, the OCR's reading of 'EX ACTIS CONSISTORIALIBUS'), l. 7 'SANCTISSIMI DOMINI NOSTRI', l. 9 'PI 1' (the OCR's reading of 'PII'), l. 11 'DIVINA PROVIDENTIA', l. 12 'PAPAE IX.', l. 14 'ALLOCUTIO', l. 17 'HABITA IN CONSISTORIO SECRETO', l. 19 'DIE XX. DECEMBRIS MDCCCLXVIi.' (the OCR's final lower-case i), l. 24 'Venerabiles Fratres', l. 26 '« Dives in misericordia Deus, qui consolatur nos in omni'; no dateline (an allocution), and no salutation line. Dated 20 December 1867 from the heading, which the volume's own summa states in words: 'Allocutio habita die 20 Decembris 1867' (the row whose page token the OCR took from the wrapped year, so the parser reads it as page 1867). Why the scan missed it: 'PI 1' is not a name word to POPE_RE, and it carries a trailing digit, so capsAbove reads it as a running head and stops there -- the block passed to popeOf is 'DIVINA PROVIDENTIA / PAPAE IX.' with no name at all. Answers the scan's unknown-pope defect at p. 289 and the summa's unclaimed row p. 289.",
  },
  'ASS:5:220': {
    pdfPage: 220,
    pope: 'Pius IX', category: 'EPISTOLA', date: '1869-10-30',
    opening: 'Quum in litteris ad te, Venerabilis Frater, datis',
    description: 'AD ARCHIEPISCOPUM WESTMONASTERIENSEM HENRICUM EDUARDUM MANNING DATA DIE XXX OCTOBRIS MDCCCLXIX DE INVITATIONE DISSIDENTIUM AD CATHOLICAM FIDEM.',
    evidence: "ASS 5 (1869) 220-221, ass-05-1869.txt. p. 220 l. 1 'EPISTOLA SANCTISSIMI PATRIS', l. 3 'Al) AECH[EPISCOPUM WESTMONASTERIENSIS!' (the OCR's reading of 'AD ARCHIEPISCOPUM WESTMONASTERIENSEM'), l. 5 'HENRICUM EDUARDUM MANNÍNG' (the OCR's acute on the I), l. 8 'DATA DIE XXX OCTOBRIS MDCCCLXIX DE INVITATIONE DISSIDENTIUM', l. 11 'AD CATHOLICAM FIDEM.', l. 17 'PIUS PP. IX', ll. 19-21 '« Venerabili Fratri; Henrico Eduardo, Archiepiscopo West- / monasteriensi. / « Venerabilis Frater - Salutem et Apostolicam Benedictionem.', l. 22 'Quum in litteris ad te, Venerabilis Frater, datis die 4 praeteriti'. Dated p. 221 ll. 22-24 '« Datum Romae apud S. Petrum die 30 Octobris 1869, Pon- / tificatus Nostri Anno XXIV. / « Pius PP. IX ».' -- 30 October 1869, the day the heading itself names. Why the scan missed it: the heading names the pope by style only ('SANCTISSIMI PATRIS'), and his own signature two lines below is out of reach, because l. 3's OCR set a lower-case l in 'Al)' so isCaps refuses the addressee line and pastPreamble stops there, fourteen lines short of 'PIUS PP. IX'. Answers the scan's unknown-pope defect at p. 220 and the summa's unclaimed row p. 220 ('Altera ad eundem epistola de invitatione dissidentium ad catholicam fidem').",
  },
  'ASS:5:532': {
    pdfPage: 532,
    pope: 'Pius IX', category: 'EPISTOLA', date: '1870-03-12',
    opening: 'Dolendum profecto est, dilecte fili, nonnullos esse inter',
    description: 'Ad R.mum Abbatem Solesmensem, qui SS.mo Patri librum polemicum obtulit, cui titulus: De la monarchie Pontificale à propos du livre de Mons. l’Évêque de Sura.',
    evidence: "ASS 5 (1869) 532-533, ass-05-1869.txt. p. 532 l. 1 'EPISTOLA SANCTISSIMI PATRIS', ll. 3-5 'Ad R.mum Abbatem Solesmensem, qui SS.mo Patri librum pole- / micum obtulit, cui titulus: De la monarchie Pontificale à / propos du livre de Mons. VEvêque de Sura.' (the OCR's 'VEvêque' for 'l'Évêque'), ll. 9-10 'Dilecto Filio Prospero Guéranger, / e Congregatione Benedictina Galliarum, Abbati Solesmensi', l. 13 'PIUS PP. IX', l. 15 '« Dilecte fili, salutem et Apostolicam Benedictionem. Do- / lendum profecto est, dilecte fili, nonnullos esse inter catholicos'. Dated p. 533 ll. 30-33 '« Datum Romae apud S. Petrum, die 12 Martii 1870, Ponti- / ficatus Nostri Anno XXIV ».' signed 'PIUS PP. IX.' -- 12 March 1870. Why the scan missed it: the heading names the pope by style only ('SANCTISSIMI PATRIS'), and the descriptive lines under it are set in lower case, which is neither a caps line nor a dative addressee, so pastPreamble stops at l. 3 and never reaches 'PIUS PP. IX' at l. 13. Answers the scan's unknown-pope defect at p. 532.",
  },
  'ASS:6:264': {
    pdfPage: 264,
    pope: 'Pius IX', category: 'EPISTOLA', date: '1871-03-02',
    opening: 'Ecclesia Dei, tamquam Regina gemmatis vestibus ornata, quemadmodum',
    description: 'AD EMINENTISSIMUM CARDINALEM URBIS VICARIUM DATA DIE 2 MARTII 1871, QUAE COMMEMORATUR IN LITTERIS ENCYCLICIS MODO RELATIS.',
    evidence: "ASS 6 (1870) 264-268, ass-06-1870.txt. Printed in Italian with the Latin version below it page by page. p. 264 l. 1 'EPISTOLA SANCTISSIMI PATRIS', ll. 4-6 'AD EMINENTISSIMUM CARDINALEM URBIS VICARIUM / DATA DIE 2 MARTII 1871, QUAE COMMEMORATUR / IN LITTERIS ENCYCLICIS MODO RELATIS.', l. 9 'Venerabile Fratello Nostro, Salute ed Apostolica Benedizione.', l. 13 'DOCUMENTUM. «La Chiesa di Dio, quale Regina abbigliata di / gemmate vesti'; the Latin on the same page at l. 27 'Venerabilis Frater, Salutem et Apostolicam Benedictionem.' and ll. 30-31 'VERSIO. Ecclesia Dei, tamquam Regina gemmatis vestibus or- / nata, quemadmodum conspicuo nonnullorum Ordinum Regularium'. Dated p. 268, the Italian at ll. 11-13 '» Dato a Roma, presso S. Pietro, il di 2 Marzo dell'anno 1871, / vigesimo quinto del Nostro Pontificato.» / PIO PP. IX.' and the Latin at ll. 24-26 'Batum Romae apud S. Petrum die secunda Martii MDCCCLXXL / Pontificatus Nostri anno XXV. / PIUS PP. IX.' (the OCR's 'Batum' for 'Datum' and 'MDCCCLXXL' for 'MDCCCLXXI'): 2 March 1871, which the heading itself names and both versions agree on. The opening is the Latin version's, as for the other bilingual acts of the series (ASS:12:3, ASS:23:206). Why the scan missed it: the heading names the pope by style only ('SANCTISSIMI PATRIS'), no salutation line follows -- the Italian greeting 'Venerabile Fratello Nostro, Salute ed Apostolica Benedizione.' is neither GREETING_RE's nor SALUTATION_RE's -- and the page carries the pope's name nowhere near the heading, so popeOf had nothing to read. Answers the scan's unknown-pope defect at p. 264 and the summa's unclaimed row p. 264.",
  },
  // Phase 2c-ii-d, fix round 1: the four acts the first pass left unread. Two of them are the
  // owner's fallback branch on the V-for-U ruling -- *if the measurement is not clean, curate
  // the acts ASS 2 and ASS 4 print under those spellings* -- which the first pass rejected the
  // rule for and then did not execute. ASS 4 turns out to owe nothing: its four `LITERAE`
  // lines (ass-04-1868.txt ll. 26621, 26660, 26703, 26742) are all running heads over pp.
  // 676-679, and the act they head opens at p. 675, which the scan already reads. ASS 2 owes
  // two, and neither would have been reached by the rejected rule -- p. 273 because the OCR
  // prints `LITERAS`, p. 181 because the page carries no class word at all -- which is why
  // this is the textbook case for a row over a regex. The other two are ASS 8's, promoted
  // from the era report's own list of acts it called genuine and unread.
  'ASS:2:181': {
    pdfPage: 181,
    dateline: 'Datum Romae apud S. Petrum sub annulo Piscatoris die IX. ianuarii MDCCCLXVI. Pontificatus Nostri Anno Vicesimo.',
    pope: 'Pius IX', category: 'LITTERAE APOSTOLICAE', date: '1866-01-09',
    opening: 'Existit, ut nuper Nobis exponendum curavit Dilectus Filius',
    description: 'PIA ARCHISODALITAS SUB TITULO B. V. M. IN COELUM ASSUMPTAE AD ANIMAS PURGATORIO IGNE DETENTAS IUVANDAS IN ECCLESIA S. MARIAE IN MONTERONE ALMAE URBIS CANONICE ERECTA.',
    evidence: "ASS 2 (1867) 181-183, ass-02-1867.txt. p. 181 l. 1 '181' (the running header), l. 2 'EX SECRETARIA BREVIUM' (the part's heading), l. 7 'PIA ARCHISODALITAS', l. 9 'SUB TITULG' (the OCR's G for O), ll. 11-14 'B. V. M. IN COELUM ASSUMPTAE AD ANIMAS PURGATORIO / IGNE DETENTAS IUVANDAS / IN ECCLESIA S. MARIAE IN MONTERONE ALMAE URBIS / CANONICE ERECTA.', then the editor's preface, ll. 17-26 'Haec pia Archisodalitas iam in Orbe catholico nota est, / quamvis recentis sit institutionis. ... ut patet ex sequentibus Apostolicis Literis in earum / favorem datis (1).'; the act opens l. 28 'PIUS PP. IX.', l. 30 'AD PERPETUAM REI MEMORIAM.', ll. 31-32 'Existit, tit nuper Nobis exponendum curavit Dilectus Filius / Brixius Queloz Procurator Generalis' (the OCR's 'tit' for 'ut', which the opening above reads as printed, *ut*: the sentence runs 'Existit, ut nuper Nobis exponendum curavit ..., ut praefertur, ... ut asseritur, erecta pia Archisodalitas'). Dated p. 183 ll. 16-17 'Datum Romae apud S. Petrum sub annulo Piscatoris die IX. / ianuarii MDCCCLXVI. Pontificatus Nostri Anno Vicesimo.', with 'Loco Sigilli' and 'N. Card. Paracciani Claretti.' under it at ll. 19-20. Why the scan misses it: the page carries no class word at all -- `PIA ARCHISODALITAS` is no heading of the list -- and the brevia rule cannot read it either, because the run of non-blank lines above `PIUS PP. IX.` is the editor's ten-line preface, longer than `BREVE_TITLE_LINES`; ass-headings.ts's `breveTitle` doc comment cites this very page as its example of that refusal ('... ut patet ex sequentibus Apostolicis Literis in earum favorem datis (1).', seven lines over `PIUS PP. IX`, ASS 2 (1867) 181). The anchor at p. 183 therefore found no heading. Answers the scan's no-heading defect at p. 183 (the anchor's page; the span from the previous anchor, which is the volume's start, covers p. 181). It also explains the summa's unclaimed row at p. 481 ('Literae apostolicae, quibus novis favoribus aucta est pia Archisodalitas ad animas purgatorio igne detentas precibus iuvandas instituta. 481'): that row is this act, and its page token is a misread of 181 -- PDF p. 481 carries a Congregation of Rites piece on the Japanese martyrs under the running head '1AP0NEN. 181', and pp. 479 and 480 print '479' and '480' correctly, so it is a single-digit misread and not an offset. The row at 481 therefore stays unclaimed and the act is cited at 181.",
  },
  'ASS:2:273': {
    pdfPage: 273,
    pope: 'Pius IX', category: 'LITTERAE', date: '1866-03-17',
    opening: 'Gratulamur tibi, Dilecte Fili, quod semen a te',
    description: 'QUIBUS CANONICO P. GADUEL VIC. GEN. AURELIANENSI GRATULATUR, QUOD SEMEN AB EO IACTUM PER COMMENTARIUM DE VITA ET GESTIS VENERABILIS BARTHOLOMAEI HOLTZHAUSER IN BONAM TERRAM INCIDERIT, ATQUE AMPLA INCREMENTA OMINATUR.',
    evidence: "ASS 2 (1867) 273-275, ass-02-1867.txt. p. 273 l. 1 '273' (the running header), l. 2 'LITERAS REGNANTIS ROMANI PONTIFICIS,' (the OCR's S for E; the running heads of the two following pages read '274 LITERAE REGNANTIS ROMANI PONTIFICIS.' and 'LITERAE REGNANTIS ROMANI PONTIFICIS. 275'), ll. 4-17 the display heading 'QUIBUS CANONICO / P. GADUEL VIC.GEN. AURELIANENSI GRATULATUR, / QUOD SEMEN AB EO IACTUM / P1B COMMENTARIUM DE VITA ET GESTiS / VENERABILIS BARTHOLOMAEI HOLTZHAUSER / IN BONAM TERRAM INCIDERIT, / ATQUE AMPLA INCREMENTA OMINATUR (*).' (the OCR's 'P1B' for 'PER' and 'GESTiS' for 'GESTIS'), l. 21 the addressee 'Dilecto Filio canonico P. Gaduel, vicario generali Aurelianensi.', l. 23 'PIUS. PP. IX.', ll. 25-27 the greeting and the opening on one line, '«Dilecte Fili, salutem et Apostolicam Benedictionem. Gratu- / lamur tibi, Dilecte Fili, quod semen a te iactum per commen- / tarium de vita et gestis venerabilis Bartholomaei Holtzhauser'. Dated p. 275 ll. 15-17 '» Datum Romae apud S. Petrum die 17 Martii 1866. Pontifi- / catus Nostri anno XX. » / PIUS. PP. IX.'. Why the scan misses it: the heading word is `LITERAS`, not `LITERAE` -- the OCR's S for E -- so it is no class heading, and it would not have become one even if the one-T spelling had been admitted, which phase 2c-ii-d measured at 0 acts over all 41 volumes and rejected. The anchor at p. 275 therefore walked back to the previous anchor (the allocution of p. 268) and found no heading. Answers the summa's unclaimed row p. 273 ('Literae regnantis Romani Pontificis, quibus Canonico P. Gaduel Vic. gen. Aurelianensi gratulatur, quod semen ab eo iactum per commentarium de vita et gestis Ven. Bartholomaei Holtzhauser in bonam terram inciderit, atque ampla incrementa ominatur') and the scan's no-heading defect at p. 275.",
  },
  'ASS:8:251': {
    pdfPage: 251,
    pope: 'Pius IX', category: 'EPISTOLA ENCYCLICA', date: '1875-02-05',
    opening: 'Quod nunquam eventurum arbitrati sumus, animo reputantes ea,',
    description: 'SANCTISSIMI DOMINI NOSTRI PII DIVINA PROVIDENTIA PAPAE IX. AD ARCHIEPISCOPOS ET EPISCOPOS REGNI BORUSSICI.',
    evidence: "ASS 8 (1874) 251-255, ass-08-1874.txt. p. 251 l. 1 '251' (the running header), ll. 3-7 'SANCTISSIMI DOMINI NOSTRI / PII / DIVINA PROVIDENTIA / PAPAE IX.', l. 9 'EPISTOLA ENCYCLICA', l. 10 'AD ARCHIEPISCOPOS ET EPISCOPOS REGNI BORVSS1CÍ' (the OCR's V for U and 1 for I in BORUSSICI), ll. 15-16 the addressee 'VENBRABILIBVS FRATRIBVS ARCHIEPISCOPIS / ET EPISCOPIS REGNI BO'<VS*ICI.', l. 18 the salutation 'PIVS PP. IX.' (the display V for U again), ll. 20-21 'Venerabiles Fratres / Salutem et Apostolicam Benedictionem.', ll. 23-24 'Quod nunquam eventurum arbitrati sumus, animo repu- / tantes ea, quae ab hac Apostolica Sede communi consilio'. Dated p. 255 ll. 14-15 'Datum Romae apud S. Petrum die 5. Februarii Anno 1875. / Pontificatus Nosti! An. XXIX.', signed l. 17 'PIVS PP. IX.'. Why the scan misses it: the dateline is intact and `DATUM_RE` reads it, but the line under it prints 'Pontificatus Nosti!' -- the OCR dropped the r of Nostri -- and `PONTIFICATUS_RE` (`Pontificatus\\s+[NnÑ]ostri`) refuses it, so `findAnchors` raises no anchor at all and the act is never attempted; it is not even a defect. Answers the summa's unclaimed row p. 251 ('Sanctissimi Domini nostri Pii Divina providentia Papae IX. Epistola Encyclica ad Archiepiscopos et Episcopos Regni Borussici').",
  },
  'ASS:8:375': {
    pdfPage: 375,
    dateline: 'Datum Romae apud S. Petrum sub Annulo Piscatoris die XIX Martii MDCCCLXXV. Pontificatus Nostri Anno XXIX.',
    pope: 'Pius IX', category: 'LITTERAE APOSTOLICAE', date: '1875-03-19',
    opening: 'Ecclesiasticis viris, quos nostra haec tulit aetas, religione,',
    description: 'Quibus Abbati pro tempore S. Petri Solesmesis conceditur in perpetuum usus Cappae Magnae et locus inter Consultores S. Rituum Congregationis.',
    evidence: "ASS 8 (1874) 375-377, ass-08-1874.txt. p. 375 l. 1 'EX SECRETARIA BREVIUM' (the part's heading), l. 13 'LITTERAE APOSTOLICAE', ll. 16-18 'Quibus Abbati pro tempore S. Petri Solesmesis conceditur in per- / petuum usus C&ppae Magnae et locus inter Consult.rej S. Bituum / Congregationis.' (the OCR's 'C&ppae' for 'Cappae', 'Consult.rej' for 'Consultores' and 'Bituum' for 'Rituum'), l. 20 'PIUS PP. IX.', l. 23 'AD FUTURAM REI MEMORIAM', ll. 26-29 'Ecclesiasticis viris, quos nostra haec tulit aetas, religione, / doctrina, et Catholicae rei provehendae studio atque industria / maxime insignes, optimo quidem iure adscribendus est dile- / ctus filius Prosper Gueranger Abbas ad S. Petri Solesmesis'. Dated p. 377 ll. 10-12 '... caeterisque contrariis quibuscumque. Datum Ro- / mae apud S. Petrum sub Annulo Piscatoris die XIX Martii / MDCCCLXXV. Pontificatus Nostri Anno XXIX.'. Why the scan misses it: the dateline breaks `Ro-/mae` across the line end and stands mid-line after the act's last words, so `DATUM_RE` cannot match (it needs `Rom` and a vowel on one line, and the line offers only `Datum Ro-`) and `DATUM_BROKEN_RE` cannot either (it needs `Datum` itself at the line end, and here `Ro-` follows it). No anchor is raised and the act is never attempted; it is not even a defect. Answers the summa's unclaimed row p. 375 ('Litterae Apostolicae quibus Abbati pro tempore S. Petri Solesmesi conceditur in perpetuum usus Cappae Magnae').",
  },
  // Issue #58/#56: the Guntherian dossier of ASS 8, three letters of earlier years the
  // volume reprints under one running head `LITTERAE APOSTOLICAE` (pp. 436-448), each
  // opening on an addressee in capitals over `PIUS PAPA IX.` and each carried by an
  // unclaimed row of the volume's own summa (pp. 436, 443, 445, every one headed `Altera
  // Epistola`). Two are read here; the third, p. 436's letter to the Archbishop of Munich
  // and Freising, is not, because its dateline's day is destroyed (p. 442 ll. 36-38 `Datum
  // Romae apud S. Petrum die z\ Decerni)iis / Anno 1S63. / Pontificatus Nostri Anuo
  // Decimoctavo.`) and the summa prints no date for it, so no date can be read without
  // inference: `mag:pius-ix/tuas-libenter-1863` stays uncited, and the act is recorded in
  // the era report and in #56 instead. The owner ruled (2026-09-26) that an act the ASS
  // reprints is cited at the volume that reprints it, a lag being no reprint in the sense
  // `ACTA_REPRINTS` governs -- an act the *Acta* print twice -- and the ASS begins in 1865.
  'ASS:8:443': {
    pdfPage: 443,
    pope: 'Pius IX', category: 'LITTERAE APOSTOLICAE', date: '1860-04-30',
    opening: 'Dolore haud mediocri litteris quas nuper ad Nos',
    description: "Altera Epistola eiusdem S. Pontificis ad Henricum Episcopum Uratislaviensem in qua loquitur de doctrina Ioannis B. Battzer Uratislaviensis Ecclesiae Canonici circa hominis naturam (the volume's own summa row, p. 727).",
    evidence: "ASS 8 (1874) 443-444, ass-08-1874.txt. p. 443 l. 1 'LITTERAE APOSTOLICAE' (the dossier's running head, which pp. 442 and 444 print as '442 LITTERAE APOSTOLICAE' and '44i LITTERAE APOSTOLICAE'; the page carries no class heading of its own), l. 3 'VENERABILI FRATRI HENRICO EPISCOPO URATISLAVIEMSI' (the OCR's final I-with-diaeresis for N), l. 5 'PIUS PAPA IX.', l. 7 'VENERAI»! Ii FRATER SALUTEM ET APOSTOLICAM BKNH;>I TI O N F.M.' (the OCR's reading of VENERABILIS FRATER SALUTEM ET APOSTOLICAM BENEDICTIONEM), ll. 9-10 'Dolore haud mediocri litteris quas nuper ad Nos dedisti / percepì m us dissidia catholicorum per Antonii Guntheri phi-'. Dated p. 444 ll. 36-37 'pertiamur. Datum Romae apud S. Petrum die XXX aprilis / MDOOCLX, P. N. anno decimocuarto.' -- 30 April 1860 (the OCR's MDOOCLX for MDCCCLX; the fourteenth pontifical year runs 16 June 1859 to 15 June 1860, which agrees). Why the scan misses it: the dateline abbreviates *Pontificatus Nostri* to 'P. N.', which `PONTIFICATUS_RE` (ass.ts) does not know, so no anchor is raised and the act is never attempted -- it is not even a defect; and `assDate`'s span bound would refuse 1860 in a volume of 1874-75 regardless. Answers the summa's unclaimed row p. 443.",
  },
  'ASS:8:445': {
    pdfPage: 445,
    pope: 'Pius IX', category: 'LITTERAE APOSTOLICAE', date: '1857-06-15',
    opening: 'Eximiam tuam Nobisque plane cognitam pastoralem in catholica',
    description: "Altera Epistola ad Emum Card. de Geissel Archiepiscopum Coloniensem in qua loquitur de variis sententiis et opinionibus censura dignis quae reperiuntur in operibus Presbyteri Antonii Gunther (the volume's own summa row, p. 727).",
    evidence: "ASS 8 (1874) 445-448, ass-08-1874.txt. p. 445 l. 1 'LITTERAE APOSTOLICAE                UH' (the dossier's running head, the OCR reading the page number 445 as UH; the page carries no class heading of its own), ll. 4-5 'DILECTO FILIO NOSTRO IOANNI / TITULI S. LAURENTII IX VIMINALI PRESBYTERO' (the OCR's IX for IN), l. 7 'S. R. E. CARDINALI DE GEISSEL ARCHIEPISCOPO COLONIENSI', l. 9 'PIUS PAPA IX.', ll. 11-12 'Eximiam tuam Nobisque plane cognitam pastoralem in / catholica doctrina tuenda curam et sollicitudinem non mediocri'. Dated p. 448 ll. 16-18 'ster, et gregi tuae vigilantiae commisso peramanter impertimur. / Datum Bononiae die XV Iunii anno MDCCCLVII pon- / tificatus nostri anno undecimo.' -- 15 June 1857, given at Bologna (the eleventh pontifical year runs 16 June 1856 to 15 June 1857, whose last day it is, which agrees). Why the scan misses it: the act is dated away from Rome, and `DATUM_RE` (ass.ts) matches only a dateline given at Rome, so `Datum Bononiae` raises no anchor at all -- the first act of the series found to be invisible for that reason, now recorded at the regex itself. The four pages are one continuous letter: the running head stands on every one and 'dilecte fili Noster' recurs at pp. 445 l. 14, 447 l. 17 and 448 ll. 10 and 15. Answers the summa's unclaimed row p. 445.",
  },
  // #56 §2, read 2026-09-27: the store's PDF of ASS 8 has the leaves printed 623 and 625
  // **exchanged**. Reading order runs PDF 622 -> 625 -> 624 -> 623 -> 626, proved twice over --
  // PDF 622 ends 'quae nec vos abduci sinat ab ipso,' where PDF 625 opens 'nec commoveri ab
  // adversis', and PDF 625 ends 'nun-' where PDF 624 opens 'cupati' -- and confirmed by the
  // running heads: PDF 625 prints 'LITTERAE APOSTOLICAE 623' while PDF 624 prints '624'. The
  // volume's own summa is right on both acts; the file is wrong. Re-fetched on 2026-09-27 and
  // byte-identical to the store's copy (sha256 5bc48307...aafaada, 2,980,766 bytes), and
  // vatican.va's ASS index links exactly one file for the volume, so this is the only scan there
  // is: the disorder cannot be re-fetched away, and is curated here.
  //
  // `ASS_PAGE_OFFSETS` is not the instrument: it expresses a constant delta over a range, and this
  // is two leaves exchanged. These are the first rows in the series whose key is the page the
  // volume **prints** rather than the PDF page the act was read at; each says so in its evidence.
  // Neither writes a reference -- Pius IX's shelf holds two records dated 1875, neither in June --
  // so what they buy is the volume's accounting and a date in committed data that was wrong.
  'ASS:8:622': {
    pdfPage: 622,
    pope: 'Pius IX', category: 'LITTERAE', date: '1875-06-28',
    opening: 'In Ecclesiae vexatione tam acri tantaque veritatis oppugnatione',
    description: 'Litterae nomine Pii Papae IX missae ad Directores ephemeridis cui titulus il Credente cattolico',
    evidence: "ASS 8 (1874) 622-623, ass-08-1874.txt. REPLACES the scanned entry, whose date was wrong: the scanner "
      + "anchors on a dateline and walks back to a heading, and across the exchanged leaves the nearest dateline "
      + "preceding this act's heading in FILE order is the *Mella* brief's on PDF p. 624 ll. 16-18 ('Datum Romae apud "
      + "Sanctum Petrum sub an- / nulo Piscatoris die XXII iunii MDCCCLXXV, Pontificatus / Nostri anno trigesimo'), so "
      + "the entry carried 22 June 1875 -- the brief's date, not this letter's. WHAT THE PAGES PRINT: PDF p. 622 l. 1 "
      + "the running head '622 LITTERAE AI'OSiOLlCAE' (the OCR of LITTERAE APOSTOLICAE), ll. 14-15 the heading "
      + "'LITTERAE NOMINE PII PAPAE IX MISSAE AD DIRECTORES EPHE- / MERIDIS CUI TITULUS il Credente cattolico.', l. 16 "
      + "the salutation 'Perillustres et adm. Rendi Domini.', ll. 17-18 the act's first words 'In Ecclesiae vexatione "
      + "tam acri tantaque veritatis oppu- / gnatione'. It closes on the leaf the volume prints as 623 (PDF p. 625) "
      + "ll. 8-12, 'Vestri, perillustres et adm. RR. Domini - Ro- / mae 28 Iunii 1875 - Addictis. Famulus FRANCISCUS "
      + "MER- / CURIALI SS. D. N. a Brev. ad Pr. - Perillustribus et adm. / Rendis Dominis Scriptoribus ephemeridis, "
      + "cui titulus II Cre- / dente Cattolico.' -- 28 June 1875, which is this row's date. The dateline on PDF p. 622 "
      + "l. 11 ('Datum Romae apud S. Petrum die 5 Iulii anno 1875.', signed l. 13 'Pius PP. IX.') belongs to the act "
      + "ABOVE this heading and to neither of these two. THE CLASS, ruled and recorded: the volume's heading says the "
      + "letter was sent *nomine* Pii Papae IX and it is countersigned not by the Pope but by 'FRANCISCUS MERCURIALI "
      + "SS. D. N. a Brev. ad Pr.', the Secretary a Brevibus ad Principes. The owner ruled on 2026-09-27 that an act "
      + "sent in the Pope's name is the Pope's act and belongs among his `in-forma-brevis` letters. It cannot be "
      + "applied here: `characteristics` is a field on a document, this act has none, and no ASS entry creates one "
      + "(the spec's decision 1 defers creation to 2c-iii). The ruling is #66's, to apply over the series. The page "
      + "in this key, 622, is both the printed page and the PDF page -- the exchange is of 623 and 625 only.",
  },
  'ASS:8:623': {
    pope: 'Pius IX', category: 'LITTERAE APOSTOLICAE', date: '1875-06-22',
    pdfPage: 625,
    // PDF p. 624 ll. 16-18: '— Datum Romae apud Sanctum Petrum sub an- / nulo Piscatoris die XXII iunii MDCCCLXXV, Pontificatus / Nostri anno trigesimo. — >fe Loco sigilli.'
    dateline: 'Datum Romae apud Sanctum Petrum sub annulo Piscatoris die XXII iunii MDCCCLXXV, Pontificatus Nostri anno trigesimo.',
    opening: 'Qui animi causa bonas excolunt artes, easdemque in',
    description: 'Dilecto filio Eduardo Arborio Mella Comiti Verceliae',
    evidence: "ASS 8 (1874) 623-624, ass-08-1874.txt. ANSWERS the summa's unclaimed row at printed p. 623. **The key is "
      + "the printed page; the act was read at PDF p. 625**, the leaf this file sets out of order and whose own running "
      + "head, l. 1, prints 'LITTERAE APOSTOLICAE 623'. The header of PDF p. 623 is no help and is itself the "
      + "artifact: it prints '623' where that leaf is the volume's 625, a 5 read as a 3 as this volume reads 444 "
      + "as '44i' and 446 as 'Ufi'. Reading order settles it -- the leaves run 622, [623], 624, [625], 626, so the "
      + "two unnumbered-by-OCR positions take 623 and 625 in that order. WHAT THE PAGES PRINT: PDF p. 625 l. 13 the addressee 'Dilecto "
      + "filio Eduardo Ar borio Mella Corniti Verceliae.' (the OCR's spacing, and 'Corniti' for Comiti), l. 14 the "
      + "salutation 'Pius PP. IX.', l. 15 the greeting 'Dilecte fili, salutem et apostolicam benedictionem.' and then "
      + "the act's first words 'Qui / animi causa bonas excolunt artes, easdemque in rei sacrae / bonum singulari "
      + "studio et assiduitate exercent'; the act runs on to the leaf printed 624 (PDF p. 624), where it is dated "
      + "ll. 16-18 'Datum Romae apud Sanctum Petrum sub an- / nulo Piscatoris die XXII iunii MDCCCLXXV, Pontificatus / "
      + "Nostri anno trigesimo.' and countersigned l. 19 'F. CARD. ASQUINIUS.' -- 22 June 1875, the thirtieth year of "
      + "Pius IX (16 June 1875 - 15 June 1876), which agrees. WHY THE SCAN MISSED IT: no class heading stands over the "
      + "act, its class being the running head's, and the one dateline it carries sits on the leaf the file places "
      + "BEFORE it, so the walk-back reached the previous act's heading instead (see ASS:8:622). THE FORM, ruled and "
      + "recorded: 'sub anulo Piscatoris' with the Cardinal Secretary's subscription is the form of a brief, and the "
      + "owner ruled on 2026-09-27 that evidence of brief form carries the `in-forma-brevis` characteristic whatever "
      + "class heading the volume prints -- here LITTERAE APOSTOLICAE, which is what `category` records. It cannot be "
      + "applied here, the characteristic being a field on a document this act does not have and no ASS entry "
      + "creating one (2c-iii): the ruling is #66's, with #53 the parallel question on the shelf side.",
  },
  // Phase 2c-ii-d, Task 3b: the two dogmatic constitutions of the First Vatican Council,
  // on the owner's ruling of 2026-09-26 -- whether they are printed under the council or
  // under the Pope that issued them on behalf of the council, they are the same documents
  // and an ASS reference should be recorded -- which closes the question ass volumes spec
  // §5 deferred to this phase. Both stand inside their volume's conciliar narrative, both
  // open on the formula `PIUS EPISCOPUS / SERVUS SERVORUM DEI / SACRO APPROBANTE CONCILIO`,
  // neither carries a class heading or a dateline of its own, and no rule of the scanner
  // reaches either. Each row supplies the page the act opens on, the category (the volume's
  // own summa's word for it, `CONSTITUTIO DOGMATICA`) and the session's date. The reading is
  // what puts an entry at the page; what matches it to the council's record is the
  // `ACTA_MATCH_OVERRIDES` row of the same key, since candidates are keyed by issuer and the
  // entry's pope has nothing on either date.
  'ASS:5:481': {
    pdfPage: 481,
    pope: 'Pius IX', category: 'CONSTITUTIO DOGMATICA', date: '1870-04-24',
    opening: 'Dei Filius et generis humani Redemptor Dominus Noster',
    description: 'Constitutio Dogmatica de fide catholica (the volume\'s summa, p. 693).',
    evidence: "ASS 5 (1869) 481-493, ass-05-1869.txt. p. 481 l. 1 'VATICANI CONCILII' and '481' (the recto running head of the conciliar part; the verso reads 'EX ACTIS', pp. 480 and 482 l. 1), ll. 6-10 the pope's own confirmation before the Fathers, 'Tum surgens Pontifex haec verba coram Synodo protulit : « De- / « creta et Canones, qui in Constitutione modo lecta continentur, / « placuerunt omnibus Patribus, nemine dissentiente; Nosque, sa- / « ero approbante Concilio, illa et illos ita ut lecta sunt defi- / « nimus et Apostolica Auctoritate confirmamus ».' (the OCR's 'sa- / ero' for 'sacro'), ll. 26-28 'Decretum itaque quod dum est primum Concilii Vaticani fru- / ctus, est simul mundo primum eiusdem Concilii semen, fructum / tempore suo daturum, tenoris est qui sequitur.'; then the act, ll. 31-34 'PIUS EPISCOPUS / SERVUS SERVORUM DEI / SACRO APPROBANTE CONCILIO / Ad perpetuam rei memoriam', ll. 37-38 '« Dei Filius et generis humani Redemptor Dominus Noster / Iesus Christus, ad Patrem caelestem rediturus, cum Ecclesia sua'; the page closes l. 42 'Acta, tomo V, fase. LVII.' with the signature '31'. No class heading stands over the act and the ASS prints no dateline for it: the text runs to p. 493 l. 16 'scriptae et prohibitae sunt ».' and stops -- no `Datum Romae`, no subscription. The date is the session's, which the volume states twice in the pages that lead to it: p. 477 l. 43 'Dominica in Albis, die 24 currentis mensis Aprilis.' and p. 478 l. 26 'DE TERTIA PUBLICA SESSIONE' with ll. 32-34 '« Die vigesimaquarta Aprilis anni 1870 Dominica in Albis / hora nona antimeridiana in patriarchali basilica S. Petri in Va- / ticano habebitur sessio III sacri Concilii Oecumenici.' -- 24 April 1870, the date `mag:vatican-i/dei-filius-1870` carries. The category is the volume's own summa's word for the act, there being none on the page. Why the scan misses it: nothing anchors it. `findAnchors` raises an anchor on one of three datelines (DATUM_RE behind PONTIFICATUS_RE, the brevia's broken form, a signed dateline) or on an `ALLOCUTIO` heading that opens an act, and a conciliar constitution has neither -- it is the one shape of papal act in the series that closes without a dateline of its own. Nor does the volume's check name it: ASS 5's summa does print the row (summa p. 693 ll. 23-24, left column, 'Constitutio Dogmatica de fide catho- / lica .481'), but under its own subhead 'DE TERTIA PUBLICA SESSIONE.' (p. 693 l. 19), past where `parseSummaPapalPart` closes the pope's part, so it is not one of the fifteen rows the check reads and p. 481 is no unclaimed page. What admits this row is therefore the scan's `no-heading` defect at p. 525, whose span from the previous anchor at p. 466 covers p. 481 -- a geographical admission and not a statement about this act, recorded as such in Task 3b's report.",
  },
  'ASS:6:40': {
    pdfPage: 40,
    pope: 'Pius IX', category: 'CONSTITUTIO DOGMATICA', date: '1870-07-18',
    opening: 'Pastor aeternus et episcopus animarum nostrarum, ut salutiferum',
    description: 'Constitutio dogmatica prima de Ecclesia Christi, Pastor aeternus, in Concilio Vaticano confirmata (the volume\'s summa, p. 597).',
    evidence: "ASS 6 (1870) 40-47, ass-06-1870.txt. p. 40 l. 1 '40 EX ACTI»' (the verso running head, the OCR's » for the S of ACTIS; the recto reads 'VATICANI CONCILII.', p. 47 l. 1), ll. 4-6 'Episcopus itaque Fabrianensis ambonem conscendens elata voce / Constitutionem legit, quam Patres prae manibus eliam habebant, / quaeque tenoris est qui sequitur.'; then the act, ll. 9-14 'PIUS EPISCOPUS / SERVUS SERVORUM DEI / SACRO APPROBANTE CONCILIO / Ad perpetuam rei memoriam.', ll. 17-18 '«r Pastor aeternus et episcopus animarum nostrarum, ut sa- / lutiferum redemptionis opus perenne redderet, sanctam aedificare' (the OCR's '«r' for the opening guillemet). No class heading stands over the act and the ASS prints no dateline for it: the text ends p. 47 ll. 15-16 '»Si quis autem huic Nostrae definitioni contradicere, quod Deus / avertat, praesumpserit; anathema sit.»' and the narrative resumes at l. 17 'Absoluta lectione idem Fabrianensis Episcopus surgens ita sub-'. The date is the session's: p. 37 l. 7 'est dies 18 Iulii, hora per schedam designanda.', l. 24 'DE QUARTA PUBLICA SESSIONE' and l. 29 '« Die decima octava Iulii anni 1870 Feria II hora nona an-' -- 18 July 1870, the date `mag:vatican-i/pastor-aeternus-1870` carries. (That page's own running head reads 'VATICANI CONCILII. 87', the OCR's 8 for 3.) The category is the volume's own summa's word for the act, there being none on the page. Why the scan misses it: as `ASS:5:481` -- no dateline of any of the three forms `findAnchors` reads, and no class heading, so no anchor is raised and the act is never attempted. Answers the summa's unclaimed row at p. 40 -- and disposes of the one at p. 51. The summa prints ONE row for this act, 'Constitutio dogmatica prima de Ecclesia / Christi, Pastor aeternus, in Concilio / Vaticano confirmata, pag. 40 et 51' (summa p. 597 ll. 15-17, under 'ACTA SOLEMNIORA ROM. PONTIFICIS' at l. 12), which `ROW_END_RE`'s `N et M` rule splits into two rows of the one description. They are not two constitutions: p. 51 is the session narrative after the vote, ll. 16-18 'Adfuerunt itaque hac in Sessione Patres numero 535, ex qui- / bus 533 responderunt, placet; duo autem, idest Episcopus Caiacensis, / et Episcopus Petriculanus responderunt, non placet.', and the summa's conciliar part indexes the two separately -- 'Constitutio Dogmatica prima de Ecclesia / Christi » 40' (summa p. 599 ll. 32-33, right column) and 'Confirmatio Constitutionis et exitus ses- / sionis adnotatione dignus . . » 51' (ll. 36-37). The act is cited at 40, where it opens; the row at 51 stays unclaimed, a finding of the era report and not a second act.",
  },
  // Phase 2c-iii, Task 5 (the briefs the scan misses): the briefs the summa lists outside its papal part (`summa.briefs`,
  // parseSummaBriefRows) that no scanned entry sits on, read by hand in the store text. Each quotes the page and the
  // dateline's page; the scan's own reasons for missing them are the briefs report's (docs/superpowers/reports/2026-12-23-ass-briefs.md).
  'ASS:9:513': {
    pdfPage: 513,
    dateline: 'Datum Romae apud S. Petrum sub annulo Piscatoris die decimaquinta septembris millesimo octingentesimo septuagesimo sexto, Pontificatus Nostri anno trigesimo primo.',
    pope: "Pius IX", category: 'BREVE', date: "1876-09-15",
    opening: "Cum omnes religiosae actus pietatis, tum illi sunt",
    description: "Breve quo indulgentia 300 dierum conceditur ad instantiam Emi Card. Archiepiscopi Dioecesis Firmanae cuidam piae Societati erigendae ad promovendum cultum externum SS. Sacramenti.",
    evidence: "ASS 9 (1876) 513-516, ass-09-1876.txt. p. 513 l. 29 'Brere qno indulgentia 300 dierum conceditur ad instantiam Emi- / nentissimi Card. Archiepiscopi Dioecesis Firmanae cuidam / piae Societati erigendae ad promovendum cultum externum / SS. Sacramenti.' (the OCR's 'Brere qno' for 'Breve quo'), then 'PIUS PP. IX.' and 'AD PERPETUAM REI MEMORIAM.', l. 36 'Cum omnes religiosae actus pietatis, tum illi sunt / maxime christifidelibus salutares'. The dateline is p. 514 l. 37 'Datum Romae apud S. Petrum sub annulo Piscatoris die' / p. 515 ll. 3-5 'decimaquinta septembris millesimo octingentesimo septuagesimo sexto, Pontificatus Nostri anno trigesimo primo.', signed 'Pro D. Cardinali ASQUINIO. D. Jacobini, Substitutum'. Why the scan misses it: no entry stands on p. 513 and the summa row (p. 513 'Breve, quo indulgentia 300 dierum conceditur ad instantiam Eminentissimi Card. Archiepiscopi Dioeceseos Firmanae') is unclaimed; the dateline's ring is on p. 514 and its date on the next page. The running head 'Ex S. C. Indulgentiarum' (p. 514) is the part's, not the brief's.",
  },
  'ASS:9:515': {
    pdfPage: 515,
    dateline: 'Datum Romae apud S. Petrum sub annulo Piscatoris die vigesimo sexto septembris millesimo octingentesimo septuagesimo sexto; Pontificatus nostri anno trigesimo primo.',
    pope: "Pius IX", category: 'BREVE', date: "1876-09-26",
    opening: "Spirituali Fidelium bono et consolationi quantum in Domino",
    description: "Breve quo plenaria conceditur indulgentia fidelibus Dioecesis Brugensis pro octava festivitatis omnium Sanctorum.",
    evidence: "ASS 9 (1876) 515-516, ass-09-1876.txt. p. 515 ll. 20-21 'BREVE QUO PLENARIA CONCEDITUR INDULGENTIA FIDELIBUS DIOE- / CESIS BRUGENSIS PRO OCTAVA FESTIVITATIS OMNIUM SANCTORUM.' (the OCR's 'BRUG-ENSIS'), l. 23 'PIUS PP. IX.', l. 24 'AD PERPETUAM REI MEMORIAM.', l. 26 'Spirituali Fidelium bono et consolationi quantum in / Domino possumus consulere'. The dateline is p. 516 ll. 13-16 'Datum Romae apud S. Petrum sub annulo Piscatoris / die vigesimo sexto septembris millesimo octingentesimo / septuagesimo sexto; Pontificatus nostri anno trigesimo / primo.', signed 'Pro D. Cardinali ASQUINIO'. The act opens on p. 515, not on p. 514 where the summa lists it ('Breve, quo plenaria conceditur indulgentia fidelibus Dioecesis Brugensis ... 514'; p. 514 carries only the end of the Firmana brief, `ASS:9:513`), so the summa's page is a page off and the row keys the page the act opens on; it answers the scan's `no-date` defect at p. 515.",
  },
  'ASS:11:289': {
    pdfPage: 289,
    dateline: 'Datum Romae apud Sanctum Petrum sub Annulo Piscatoris die xv novembris JMDCCCLXXVIII. Pontificatus Nostri Anno Primo.',
    pope: "Leo XIII", category: 'BREVE', date: "1878-11-15",
    opening: "Sacrorum concentuum dignitati consulere, potissimum vero Gregoriani Cantus",
    description: "SSmi D. N. Leonis Papae XIII Breve, quo editio Gradualis Romani, iam confecta, nec non Antiphonarii et Psalterii iam aggressa ab equite Friderico Pustet probatur et authentica declaratur.",
    evidence: "ASS 11 (1878) 289, ass-11-1878.txt. p. 289 l. 1 'Breve Leonis XIII' (the running head), ll. 4-7 'SSmi D. N. Leonis Papae XIII Breve, quo editio Gradualis / Romani, iam confecta, nec non Antiphonarii et Psalterii / iam aggressa ab equite Friderico Pustet probatur et authen- / tica declaratur.', l. 9 'LEO PP. XIII.', l. 10 'DILECTE FILI, SALUTEM ET APOSTOLICAM BENEDICTIONEM.' (the salutation, skipped), l. 12 'Sacrorum concentuum dignitati consulere, potissimum vero Gre- / goriani Cantus uniformitati providere'. The dateline is p. 289 ll. 42-43 'Datum Romae apud Sanctum Petrum sub Annulo Piscatoris / die xv novembris MDCCCLXXVIII. Pontificatus Nostri Anno Primo.', signed 'Pr. D. Card. ASQUINIO'. Why the scan misses it: the summa row (p. 289 'Breve SSmi D. N. Leonis Papae XIII, quo editio gradualis Romani ...') is unclaimed and no entry stands on the page.",
  },
  'ASS:12:636': {
    pdfPage: 636,
    dateline: 'Datum Romae apud s. Petrum sub Annulo piscatoris XIII Augusti MDCCCLXXIX.',
    pope: "Leo XIII", category: 'BREVE', date: "1879-08-13",
    opening: "Ex debito Pastoralis officii humilitati Nostrae Divinitus commendati,",
    description: "Litterae in forma Brevis, quibus Vicariatus Apostolicus Hu-nam dividitur in duas partes, septentrionalem et meridionalem. Pars autem septentrionalis in Vicariatum distinctum erigitur et Fratribus Augustinianis Provinciae Insularum Philippinarum concreditur.",
    evidence: "ASS 12 (1879) 636-637, ass-12-1879.txt. p. 636 l. 2 'EX SECRETARIA BREVIUM', ll. 6-9 'Litterae in forma Brevis, quibus Vicariatus Apostolicus Hu-nam / dividitur in duas partes, septentionalem et meridionalem. Pars / autem septem, in Vicariatum distinctum erigitur et Fratribus / Augustinianis Provinciae Insularum Philippinarum concreditur.' (the OCR's 'septentionalem', 'septem' for 'septentrionalem'), l. 11 'LEO PP. XIII.', l. 13 'AD FUTURAM REI MEMORIAM' (the formula, skipped), l. 14 'Ex debito Pastoralis officii humiiitati Nostrae Divinitus / commendati' (the OCR's 'humiiitati'). The dateline is p. 637 ll. 28-29 'Datum Romae apud s. Petrum sub Annulo piscatoris XIII / Augusti MDCCCLXXIX.' The Secretariat's own 'Datum Romae ex Secretaria eiusdem sacrae Congnis die 19 Iulii 1879' that follows (p. 638) is the Congregation of Propaganda's copy, not the brief's. The summa row (p. 636) is unclaimed and no entry stands on the page.",
  },
  'ASS:13:565': {
    pdfPage: 565,
    dateline: 'Datum Romae apud s. Petrum sub Annulo Piscatoris die VI Maii MDCCCLXXXl. Pontificatus Nostri Anno Quarto.',
    pope: "Leo XIII", category: 'BREVE', date: "1881-05-06",
    opening: "Cum, sicuti relatum est Nobis, cura pii Catholicorum",
    description: "Breve: quo speciales conceduntur Indulgentiae, ut eo magis propagetur consuetudo peragendi ss. peregrinationes ad insigniora tum Romae, tum Italiae totius sanctuaria.",
    evidence: "ASS 13 (1880) 565-567, ass-13-1880.txt. p. 565 ll. 29-31 'BREVE: quo speciales conceduntur Indulgentiae, ut eo magis propage- / tur consuetudo peragendi ss. peregrinationes ad insigniora tum Ro- / mae, tum Italiae totius sanctuaria.', l. 33 'LEO PAPA XIII', l. 35 'Ad perpetuam rei memoriam', l. 37 'Cum, sicuti relatum est Nobis, cura pii Catholicorum Con- / gressuum Operis'; the brief opens in the lower half of a page whose upper part is the end of an *Interpretatio* of the Congregation of the Council. The dateline is p. 567 ll. 7-8 'Datum Romae apud s. Petrum sub Annulo Piscatoris die VI / Maii MDCCCLXXXl. Pontificatus Nostri Anno Quarto.' (the OCR's 'MDCCCLXXXl' for 1881). The summa row (p. 565) is unclaimed and no entry stands on the page.",
  },
  'ASS:15:49': {
    pdfPage: 49,
    dateline: 'Datum Romae apud S. Petrum sub Annulo Piscatoris die VII. Iulii MDCCCXXXXII. Pontificatus Nostri Anno Quinto.',
    pope: "Leo XIII", category: 'BREVE', date: "1882-07-07",
    opening: "Quo universi utriusque sexus fideles in tertium s.",
    description: "Breve quo una eademque constituitur formula absolutionis tum generalis tum in articulo mortis, et benedictionis papalis, adhibenda penes Tertiarios Franciscales, alias eiusdem Ordinis familias, nec non penes alios Regulares Ordines ac Tertiarios ad ipsos pertinentes.",
    evidence: "ASS 15 (1882) 49-53, ass-15-1882.txt. p. 49 ll. 2-5 'BREVE quo una eademque constituitur formula absolutionis tum gene- / ralis tum in articulo mortis, et benedictionis papalis, adhibenda / penes Tertiarios Franciscales, alias eiusdem Ordinis familias, nec / non penes alios Regulares Ordines ac Tertiarios ad ipsos pertinentes.', l. 9 'LEO PP. XIII.', l. 10 'AD FUTURAM REI MEMORIAM.', l. 13 'Quo universi utriusque sexus fideles in tertium s. Francisci / Asisinatis Ordinem adscripti'. The dateline is p. 53 ll. 32-33 'Datum Romae apud S. Petrum sub Annulo Piscatoris die VII. Iulii / MDCCCXXXXII. Pontificatus Nostri Anno Quinto.' (the OCR's 'MDCCCXXXXII' for MDCCCLXXXII: the fifth year of the pontificate is 1882). The summa row (p. 49) is unclaimed and no entry stands on the page.",
  },
  'ASS:15:54': {
    pdfPage: 54,
    dateline: 'Latum Romae apud Sanctum Petrum sub Annulo Piscatoris die XXVIII Iulii MDCCCLXXXII. Pontificatus Nostri Anno quinto.',
    pope: "Leo XIII", category: 'BREVE', date: "1882-07-28",
    opening: "Nullo unquam tempore Romani Pontifices Antecessores Nostri praetermiserunt",
    description: "Breve quo nonnulla inseruntur sanctorum officia in Kalendario tum universali tum Cleri Romani, simulque praecipitur quomodo mutanda sit rubrica generalis Breviarii Romani tit. 1 de translatione festorum, ut in utroque Kalendario habeantur sedes liberae ad nova officia introducenda.",
    evidence: "ASS 15 (1882) 54-56, ass-15-1882.txt. p. 54 ll. 3-7 'BREVE quo nonnulla inseruntur sanctorum officia in Kalendario tum / universali tum Cleri Romani, simulque praecipitur quomodo mutan- / da sit rubrica generalis Breviarii Romani tit. 1 de translatione / festorum, ut in utroque Kalendario habeantur sedes liberae ad / nova officia introducenda.', l. 13 'LEO PP. XIII.', l. 18 'AD PERPETUAM REI MEMORIAM.', l. 22 'Nullo unquam tempore Romani Pontifices Antecessores Nostri / praetermiserunt Sanctorum virorum'. The dateline is p. 56 ll. 25-26 'Latum Romae apud Sanctum Petrum sub Annulo Piscatoris die / XXVIII Iulii MDCCCLXXXII. Pontificatus Nostri Anno quinto.' ('Latum' for 'Datum', the print's own slip), which is one of the ring lines the briefs report counts as unexplained. The summa row (p. 54) is unclaimed and no entry stands on the page.",
  },
  'ASS:15:449': {
    pdfPage: 449,
    dateline: 'Datum Romae apud s. Petrum sub Annulo Piscatoris , die VT jnensis Martii arari MDCCCLXXXIII Pontificatus Nostri Anno Sexto-',
    pope: "Leo XIII", category: 'BREVE', date: "1883-03-06",
    opening: "Hac in adversitate temporum, dum tot tamque scelera videt",
    description: "Breve, quo Sodalitio ab Adoratione Reparatrice nuncupato variae conceduntur Indulgentiae.",
    evidence: "ASS 15 (1882) 449-451, ass-15-1882.txt. p. 449 ll. 4-5 'BREVE, quo Sodalitio ab ADORATIONE REPARATRICE nuncupato / variae conceduntur Indulgentiae.', l. 8 'LEO PP. XIII.', l. 10 'Ad perpetuam rei memoriam', l. 12 'Hac in adversitate temporum, dum tot tamque scelera videt / lugetque Christianus Orbis'. The dateline is p. 450 ll. 33-34 'Datum Romae apud s. Petrum sub Annulo Piscatoris , die VT / jnensis Martii arari MDCCCLXXXIII Pontificatus Nostri Anno Sexto-' (the OCR's 'VT jnensis arari' for 'VI mensis anni'), countersigned l. 37 'TH. Card. MERTBL.' (the OCR's MERTBL for MERTEL). The summa row (p. 449) is unclaimed and no entry stands on the page; the ring line at p. 450 is among those the briefs report counts as unexplained. The day: the OCR's 'VT' is VI with its I read as T, and the ASS itself confirms it, citing this brief in the Summary of Indulgences of the Sodality's statutes, ASS 31 (1898) 504 ll. 9-12 'Leo PP. XIII rata esse voluit quae / iam decrevit, per litteras in forma Brevis datas die 6 Martii / anni 1883, sacrarum Indulgentiarum munera iis omnibus qui / ordini Sodalium ab Adoratione Reparatrice dederint nomen.', and twice by its grants, l. 27 '(Breve 6 Martii 1883)' after the Forty Hours' indulgences of p. 450 and l. 43 '(Breve 6 Martii 1883)' after the monthly plenary one. The 'Datum Romae apud s. Petrum die 8 Martii an. 1883' of p. 451 l. 40 is not a copy of this brief: it is the dateline of the next act, the LITTERAE ad Praesidem catholicae Societatis Hungariae (p. 451).",
  },
  'ASS:25:8': {
    pdfPage: 8,
    dateline: 'Datum Romae apud S. Petrum, sub annulo Piscatoris, die xiv Iunii MDCCcxcii Pontificatus Nostri Anno xv.',
    pope: "Leo XIII", category: 'BREVE', date: "1892-06-14",
    opening: "Neminem fugit rei privatae et publicae faustitatem a domestica",
    description: "Litterae in forma Brevis; de institutione Consociationis sacrae Familiae, unicae et universalis.",
    evidence: "ASS 25 (1892) 8-12, ass-25-1892.txt. p. 8 l. 2 'EX SECRETARIA BREVIUM', ll. 8-9 'LITTERAE in forma Brevis; de institutione Consociationis sacrae Familiae, / unicae et universalis.', l. 11 'Neminem fugit rei privatae et publicae faustitatem a dome- / stica potissimum institutione pendere.'; there is no pope's name and no salutation over it. The pope is the volume's, Leo XIII (the text names Pius IX as 'decessor Noster' on p. 10 ll. 4-6). The brief resumes after the statutes (pp. 10-12, in Italian and Latin) and closes at p. 15 ll. 4-5 'Datum Romae apud S. Petrum, sub annulo Piscatoris, die / xiv Iunii MDCCcxcii Pontificatus Nostri Anno xv.', signed l. 7 'S. Card. VANNUTELLI.' (the scan's `no-heading` defect at p. 15 is this dateline). The summa row (p. 8, 'Litterae in forma brevis ; de institutione Consociationis Sacrae Familiae unicae et universalis') is unclaimed and no entry stands on the page. The pope is not named on the page; he is Leo XIII by the regnal year of the dateline, p. 15 l. 5 'Pontificatus Nostri Anno xv' (the fifteenth year of Leo XIII's pontificate, 1892-93).",
  },
  'ASS:26:440': {
    pdfPage: 440,
    // p. 443 ll. 4-5: 'Datum Romae apud Sanctum Petrum sub annulo Piscato- / ris die XXIII ianuarii anno MDCCCXCIV Pontificatus Nostri xvi.'
    dateline: 'Datum Romae apud Sanctum Petrum sub annulo Piscatoris die XXIII ianuarii anno MDCCCXCIV Pontificatus Nostri xvi.',
    pope: "Leo XIII", category: 'BREVE', date: "1894-01-23",
    opening: "Felix Nazarethana Domus, in qua designatam Dei Matrem",
    description: "Litterae in forma Brevis, quibus privilegia et indulgentiae concedantur.",
    evidence: "ASS 26 (1893) 440-443, ass-26-1893.txt. p. 440 l. 1 '440 LITTERAE' (the running head), ll. 6-7 'Datum Romae, apud S. Petrum die xxv ian. an. MDCCCXCIV, / pontificatus Nostri sextodecimo.' and l. 9 'LEO PP. XIII.' close the previous act (a letter of 25 January 1894, which begins before the page); then l. 14 'LITTERAE in forma Brevis, quibus privilegia et indulgentiae concedantur.', l. 16 'Felix Nazarethana Domus, in qua designatam Dei Matrem / Angelo salutante'; no pope's name or salutation heads this brief. The dateline is p. 443 ll. 4-5 'Datum Romae apud Sanctum Petrum sub annulo Piscato- / ris die XXIII ianuarii anno MDCCCXCIV Pontificatus Nostri xvi.', signed 'Pro Domino CARD. SERAFINI NICOLAUS MARINI Substitutus.' The summa row (p. 440, under EX S. C. EP. ET REG.) is unclaimed and no entry stands on the page, whose own dateline (l. 6) is the previous act's. The pope is not named on the page; he is Leo XIII by the regnal year of the dateline, p. 443 l. 5 'Pontificatus Nostri xvi' (the sixteenth year of Leo XIII, 1893-94).",
  },
  'ASS:27:58': {
    pdfPage: 58,
    dateline: 'Datum Romae apud Sanctum Petrum sub Annulo Piscatoris, die 9 decembris 1892, Pontificatus Nostri anno decimo quinto.',
    pope: "Leo XIII", category: 'BREVE', date: "1892-12-09",
    opening: "Qua ex singulari Divinae Providentiae consilio totius catholici",
    description: "Litterae in forma brevis, quibus in Borussia instituitur dies pro precibus solemnibus agendis.",
    evidence: "ASS 27 (1894) 58-60, ass-27-1894.txt. p. 58 l. 2 'EX SEGRETARIA BREVIUM' (the OCR's G for C), ll. 6-7 'LITTERAE in forma Brevis, quibus in Borussia instituitur dies pro precibus / solemnibus agendis.', l. 9 'Die 9 Decembris 1892.', l. 10 'Qua ex singulari Divinae Providentiae consilio totius catho- / lici gregis cura urgemur'; no pope's name heads it. The dateline is p. 60 ll. 24-26 'Datum Romae apud Sanctum Petrum sub Annulo Pisca- / toris, die 9 decembris 1892, Pontificatus Nostri anno decimo / quinto.' The brief is of 1892 though the volume is of 1894. The summa row (p. 58) is unclaimed and no entry stands on the page. The pope is not named on the page; he is Leo XIII by the regnal year of the dateline, p. 60 l. 25 'Pontificatus Nostri anno decimo quinto' (the fifteenth year of Leo XIII).",
  },
  'ASS:27:75': {
    pdfPage: 75,
    dateline: 'Datum Romae apud S. Petrum sub annulo Piscatoris die VI Aprilis MDCCCXCIV. Pontificatus Nostri Anno Decimoséptimo.',
    pope: "Leo XIII", category: 'BREVE', date: "1894-04-06",
    opening: "Apostolicis operariis, quos Evangelicus Dominus ad vineam suam",
    description: "Breve quo indulgetur tuto procedi posse ad solemnem beatificationem ven. Servi Dei Ioannis de Avila.",
    evidence: "ASS 27 (1894) 75-79, ass-27-1894.txt. p. 75 ll. 3-4 'BREVE quo indulgetur tuto procedi posse ad solemnem beatificationem ven. Servi / Dei Ioannis de Avila.', l. 8 'Apostolicis operariis, quos Evangelicus Dominus ad vineam / suam excolendam providentissime mittit'; no pope's name or salutation heads it. The dateline is p. 79 ll. 16-17 'Romae apud S. Petrum sub annulo Piscatoris die VI Aprilis / MDCCCXCIV. Pontificatus Nostri Anno Decimoseptimo.' (the 'Datum' ending l. 15, '... hisce litteris ostensis haberetur. Datum'), the ring line the briefs report lists at p. 79 as a no-heading defect. The summa row (p. 75) is unclaimed and no entry stands on the page. A beatification brief, the earliest in the series (the briefs report, section 2). The pope is not named on the page; he is Leo XIII by the regnal year of the dateline, p. 79 l. 17 'Pontificatus Nostri Anno Decimoseptimo' (the seventeenth year of Leo XIII).",
  },
  'ASS:29:753': {
    pdfPage: 753,
    dateline: 'Datum Romae apud S. Petrum sub annulo Piscatoris die VIII Maii MDCCCXCVII Pontificatus Nostri anno vigesimo.',
    pope: "Leo XIII", category: 'BREVE', date: "1897-05-08",
    opening: "Pias fidelium Sodalitates, quae ad divini nominis gloriam peculiari",
    description: "Breve Sanctissimi D. N. Leonis XIII quo ad dignitatem Archisodalitatis evehitur Sodalitas erecta in Aede ss. Andreae et Claudii Romae, eo fine ut honor et cultus SSmi Sacramenti longe lateque proferatur per solemnem atque perpetuam Eius expositionem et adorationem.",
    evidence: "ASS 29 (1896) 753-755, ass-29-1896.txt. p. 753 ll. 32-35 'BREVE Sanctissimi D. N. Leonis XIII quo ad dignitatem Archisodalitatis evehitur / Sodalitas erecta in Aede ss. Andreae et Claudii Romae, eo fine ut honor et / cultus SSmi Sacramenti longe lateque proferatur per solemnem atque perpe- / tuam Eius expositionem et adorationem.', l. 37 'Die 8 Maii 1897.', l. 38 'LEO PAPA XIII.', l. 39 'Ad perpetuam rei memoriam. — Pias fidelium Sodalitates, / quae ad divini nominis gloriam peculiari cultu provehendam'; the brief opens in the lower half of a page whose upper part is a decree of the Congregation of Bishops and Regulars (l. 1 'EX S. C. EP. ET REG.', dated 11 July 1896). The dateline is p. 755 ll. 8-10 'Datum Romae apud S. Petrum sub annulo Piscatoris die / VIII Maii MDCCCXCVII Pontificatus Nostri anno vigesimo.', signed 'ALOIS. CARD. MACCHI' -- the ring line the briefs report lists at p. 755 as unexplained. The summa row (p. 753) is unclaimed and no entry stands on the page.",
  },
  'ASS:30:280': {
    pdfPage: 280,
    pope: "Leo XIII", category: 'BREVE', date: "1897-11-28",
    opening: "Providentissimus Deus fortiter suaviterque disponens omnia, singulari",
    description: "Breve quo coelestis patronus coetuum eucharisticorum constituitur s. Paschalis Baylon.",
    evidence: "ASS 30 (1897) 280-282, ass-30-1897.txt. p. 280 l. 25 'EX SECRETARIA BREVIUM', ll. 29-30 'BREVE quo coelestis patronus coetuum eucharisticorum constituitur / s. Paschalis Baylon.', l. 32 'Providentissimus Deus fortiter suaviterque disponens omnia, / singulari quadam cura Ecclesiae suae'; the brief opens in the lower part of a page whose upper part is a decree of the Congregation of Rites (l. 1 'EX S. C. RITUUM', dated 9 August 1897). No pope's name heads it. The dateline is p. 282 ll. 17-18 'Datum Romae apud S. Petrum sub anulo Piscatoris die / XXVIII Novembris MDCCCXCVII, Pontificatus Nostri anno Vicesimo.', signed 'ALOIS. CARD. MACCHI'. The summa row (p. 280) is unclaimed and no entry stands on the page. The pope is not named on the page; he is Leo XIII by the regnal year of the dateline, p. 282 l. 18 'Pontificatus Nostri anno Vicesimo' (the twentieth year of Leo XIII, 1897-98).",
  },
  'ASS:30:282': {
    pdfPage: 282,
    dateline: 'Datum Romae apud Sanctum Petrum sub annulo Piscatoris die 28 Iulii MDGGGXCVII, Pontificatus Nostri anno vicesimo',
    pope: "Leo XIII", category: 'BREVE', date: "1897-07-28",
    opening: "Suavi quodam iucunditatis sensu animum Nostrum perfundit nuntius",
    description: "Breve quoad solemnia celebranda Carpineti occasione sexti saeculi abeuntis ab obitu S. Ludovici Archiepiscopi Tolosani.",
    evidence: "ASS 30 (1897) 282-284, ass-30-1897.txt. p. 282 ll. 23-24 'Breve quoad solemnia celebranda Carpineti occasione sexti saeculi abeuntis ab obitu / S. Ludovici Archiepiscopi Tolosani.', l. 26 'Suavi quodam iucunditatis sensu animum Nostrum per- / fundit nuntius qui Nobis affertur'; the brief opens below the dateline of the previous one (the Baylon brief, `ASS:30:280`, l. 17 'Datum Romae apud S. Petrum sub anulo Piscatoris die XXVIII Novembris MDCCCXCVII'), and no pope's name heads it. The dateline is p. 284 ll. 7-8 'Datum Romae apud Sanctum Petrum sub annulo Piscato- / ris die 28 Iulii MDGGGXCVII, Pontificatus Nostri anno vicesimo', signed 'A. Card. MACCHI.' (the OCR's 'MDGGGXCVII'). The summa row (p. 282) is unclaimed and no entry stands on the page, which carries the end of another brief's dateline at l. 17. The pope is not named on the page; he is Leo XIII by the regnal year of the dateline, p. 284 l. 8 'Pontificatus Nostri anno vicesimo' (the twentieth year of Leo XIII).",
  },
  'ASS:33:404': {
    pdfPage: 404,
    pope: "Leo XIII", category: 'BREVE', date: "1900-03-10",
    opening: "Oblatis Nobis precibus a dilecto filio Caesare Cagliero",
    description: "Breve, quo indulgentia tercentum dierum conceditur recitantibus subiectam in calce orationem Mariae Auxiliatrici dicatam.",
    evidence: "ASS 33 (1900) 404-405, ass-33-1900.txt. p. 404 l. 1 'EX SEGRETARIA BREVIUM' (the OCR's G for C), ll. 3-4 'BREVE, quo indulgentia tercentum dierum conceditur recitantibus subiectam in / calce orationem Mariae Auxiliatrix dicatam.', l. 6 'LEO PP. XIII.', l. 7 'Ad perpetuam rei memoriam.', l. 9 'Oblatis Nobis precibus a dilecto filio Caesare Cagliero Pro- / curatore Generali Congregationis Salesianorum'. The dateline is p. 404 ll. 37-39 'servato tamen tenore Nostrae Constitutionis de suspensione In- / dulgentiarum vertente hoc anno universalis Iubilaei. Datum / Romae apud S. Petrum sub anulo Piscatoris die 10 martii 1900, / Pontificatus Nostri anno vigesimotertio.', signed 'Pro Dno CARD. MACCHI NICOLAUS MARINI, Substitutus.'; the Congregation of Indulgences' 'Datum Romae ex eadem Secretaria die 17 martii 1900' at the head of p. 405 is its copy. The summa row (p. 404) is unclaimed and no entry stands on the page.",
  },
  'ASS:35:659': {
    pdfPage: 659,
    dateline: 'Datum Romae apud S. Petrum sub annulo Piscatoris, die XVII Martii MDCCCCIII, Pontificatus Nostri anno vigesimo sexto.',
    pope: "Leo XIII", category: 'BREVE', date: "1903-03-17",
    opening: "Sacris aedibus Deo in honorem Deiparae Virginis dicatis, quae",
    description: "Breve quo Sanctuarium Genestanum B. Mariae Virginis titulo \"Matris Boni Consilii\" ad dignitatem Basilicae Minoris evehitur.",
    evidence: "ASS 35 (1902) 659-661, ass-35-1902.txt. p. 659 l. 1 'EX ACTIS CONSISTORIALIBUS' (the running head of the page's upper part, an account of a consistory), l. 23 'SECRETARIA BREVIUM', ll. 27-28 'Sanctuarium Genestanum B. Mariae Virginis titulo \"Matris Boni Consilii,, ad di- / gnitatem Basilicae Minoris evehitur *).', l. 30 'Sacris aedibus Deo in honorem Deiparae Virginis dicatis, / quae Sanctuaria appellantur'; no pope's name heads it. The dateline is p. 661 ll. 8-9 'Datum Romae apud S. Petrum sub annulo Piscatoris, die / XVII Martii MDCCCCIII, Pontificatus Nostri anno vigesimo sexto.', signed 'ALOIS. CARD. MACCHI.' (p. 661 l. 12). The summa row (p. 659) is unclaimed and no entry stands on the page. The pope is not named on the page; he is Leo XIII by the regnal year of the dateline, p. 661 l. 9 'Pontificatus Nostri anno vigesimo sexto' (the twenty-sixth year of Leo XIII, 1903-04).",
  },
  'ASS:35:661': {
    pdfPage: 661,
    dateline: 'Datum Romae apud S. Petrum sub annulo Piscatoris, die iv Maii MCMIII, Pontificatus Nostri anno vigesimosexto.',
    pope: "Leo XIII", category: 'BREVE', date: "1903-05-04",
    opening: "Romanorum Pontificum Decessorum Nostrorum vestigiis insistentes templa",
    description: "Breve quo Ecclesia Parochialis Valentina SS. Bartholomaei Apostoli et Michaelis Archangeli in Collegiatam erigitur.",
    evidence: "ASS 35 (1902) 661-662, ass-35-1902.txt. p. 661 ll. 17-18 'Ecclesia Parochialis Valentina SS. Bartholomaei Apostoli et Michaelis Archangeli / in Collegiatam erigitur.' (the title's first line, 'Breve quo', is lost to the OCR), l. 20 'Romanorum Pontificum Decessorum Nostrorum vestigiis / insistentes tempia Dei' (the OCR's 'tempia'); the page's upper part (l. 8 'Datum Romae apud S. Petrum sub annulo Piscatoris, die XVII Martii MDCCCCIII') ends the previous brief, `ASS:35:659`. The dateline is p. 662 ll. 27-28 'Datum Romae apud S. Petrum sub annulo Piscatoris, die / iv Maii MCMIII, Pontificatus Nostri anno vigesimosexto.' The summa row (p. 661, 'Breve quo Ecclesia Parochialis Valentina ...') is unclaimed and no entry stands on the page. The pope is not named on the page; he is Leo XIII by the regnal year of the dateline, p. 662 l. 28 'Pontificatus Nostri anno vigesimosexto' (the twenty-sixth year of Leo XIII).",
  },
  'ASS:37:634': {
    pdfPage: 634,
    dateline: 'Datum Romae apud S. Petrum sdb annulo Piscatoris die xxix Augusti MGMiv, Pontificatus Nostri anno secundo.',
    pope: "Pius X", category: 'BREVE', date: "1904-08-29",
    opening: "Salutare illud praeceptum, quod Redemptor humani generis Christus",
    description: "Breve solemnis Beatificationis Ven. Servi Dei Gasparis del Bufalo, Institutoris Congregationis Missionariorum Pretiosissimi Sanguinis D. N. I. C.",
    evidence: "ASS 37 (1904) 634-641, ass-37-1904.txt. p. 634 l. 1 'Ex Secretaria Brevium', ll. 14-16 'Breve solemnis Beatificationis Ven. Servi Dei Gasparis dei / Bufalo, Institutoris Congregationis Missionariorum Pretio- / sissimi Sanguinis D. N. I. C.' (the OCR's 'dei' for 'del'), l. 17 'PIUS PP. X', l. 18 'AD PERPETUAM REI MEMORIAM', l. 19 'Salutare illud praeceptum, quod Redemptor humani ge- / neris Christus dedit discipulis suis'; the page's upper part (ll. 8-11, 'Datum Romae, apud S. Petrum sub annulo Piscatoris diei XXI Iunii MCMIV') ends the previous brief. The dateline is p. 641 ll. 12-14 'Datum Romae apud S. Petrum sdb annulo Piscatoris die / xxix Augusti MGMiv, Pontificatus Nostri anno secundo.' (the OCR's 'sdb', 'MGMiv'), the ring line the briefs report lists at p. 641 as unexplained. The summa row (p. 634) is unclaimed and no entry stands on the page.",
  },
  'ASS:38:133': {
    pdfPage: 133,
    dateline: 'Datum Romae, apud S. Petrum sub annulo Piscatoris die VIII Septembris MCMIV, Pontificatus Nostri anno secundo.',
    pope: "Pius X", category: 'BREVE', date: "1904-09-08",
    opening: "Divinae semper fuit Providentiae consilium, ut in Ecclesia",
    description: "Breve solemnis Beatificationis Ven. Servi Dei Ioannis Mariae Baptistae Vianney, parochi vici \"Ars\".",
    evidence: "ASS 38 (1905) 133-140, ass-38-1905.txt. p. 133 l. 1 'Ex Secretaria Brevium 133', l. 2 'EX SECRETARIA BREVIUM', ll. 5-6 'Breve solemnis Beatificationis Ven. Servi Dei Ioannis Mariae / Baptistae Vianney, parochi vici \" Ars ,,.', l. 7 'PIUS PP. X .', l. 8 'AD PERPETUAM REI MEMORIAM', l. 9 'Divinae semper fuit Providentiae consilium, ut in Ecclesia / sancti viri nulla aetate deessent'. The dateline is p. 140 ll. 23-24 'Datum Romae, apud S. Petrum sub annulo Piscatoris / die VIII Septembris MCMIV, Pontificatus Nostri anno secundo.', signed 'S. ALOISIUS Card. MACCHI'. The summa row reads 'Breve solemnis Beatificationis Ven. Ioannis Mariae Baptistae Vianney ... 133' with a stray 'ag- 133-' for its page, and the volume's Index alphabeticus lists it under BEATIFICATIONES as 'Breve solemnis beatificationis Ven. Ioannis M. B. Vianney 133'. The summa row is unclaimed and no entry stands on the page.",
  },
  'ASS:40:325': {
    pdfPage: 325,
    dateline: 'Datum Romae apud S. Petrum sub anulo Piscatoris, die XXI Maii MDCCCCVI, Pontificatus Nostri anno tertio.',
    pope: "Pius X", category: 'BREVE', date: "1906-05-21",
    opening: "Salvator ac D. N. I. Christus, qui infirma mundi eligit,",
    description: "Breve solemnis beatificationis Ven. Servi Dei Bonaventurae a Barcinone, laici professi Ordinis Minorum.",
    evidence: "ASS 40 (1907) 325-334, ass-40-1907.txt. p. 325 l. 1 'Ex Secretaria Brevium', l. 3 'EX SECRETARIA BREVIUM', ll. 6-7 'Breve solemnis beatificationis Ve,i. Servi Dei Bonaventurae / a Barcinone, laici professi Ordinis Minorum.', l. 8 'PIUS PP. X', l. 9 'AD PERPETUAM REI MEMORIAM', l. 11 'Salvator ac D. N. I. Christus, qui infirma mundi eligit, / ut fortia quaeque confundat'. The dateline is p. 334 ll. 12-13 'Datum Romae apud S. Petrum sub anulo Piscatoris, die / XXI Maii MDCCCCVI, Pontificatus Nostri anno tertio.' (the `no-heading` defect at p. 334). The summa row prints its page as the OCR's '3st5' (the t for a digit), which `normalisePage` rejects: the row used to run into the next (`Nova privilegia ... 394`) and take its page, so the brief looked claimed by the scanned brief at p. 394; `parseSummaBriefRows` now closes a row at an unreadable token (`parseSummaUnreadBriefRows`), and this reading is the one the page, found by hand, supplies.",
  },
  'ASS:40:195': {
    pdfPage: 195,
    dateline: 'Datum Romae apud Sanctum Petrum sub annulo Piscatoris, die XIX Martii anno MCMVI, Pontificatus Nostri anno III.',
    pope: "Pius X", category: 'BREVE', date: "1906-03-19",
    opening: "Quod Ioannes vidit in monte Sion Virginum agmen",
    description: "Breve solemnis beatificationis Ven. Iuliae Billiart, institutricis Congregationis Sororum Beatae Mariae Virginis.",
    evidence: "ASS 40 (1907) 195-203, ass-40-1907.txt. p. 195 l. 1 'Ex Secretaria Brevium i95', l. 3 'EX SECRETARIA BREVIUM', ll. 6-7 'Breve solemnis beatificationis Ven. Iuliae Billiart, institu- / tricis Congregationis Sororum Beatae Mariae Virginis.', l. 9 'PIUS PP. X', l. 10 'AD PERPETUAM REI MEMORIAM', l. 12 'Quod Ioannes vidit in monte Sion Virginum agmen sequi / quocumque ierit Agnum'. The dateline is p. 203 ll. 19-20 'Datum Romae apud Sanctum Petrum sub annulo Pisca- / toris, die XIX Martii anno MCMVI, Pontificatus Nostri anno III.', signed 'ALOYSIUS Card. MACCHI.' The summa row (p. 195) is unclaimed and no entry stands on the page.",
  },
  'ASS:40:203': {
    pdfPage: 203,
    dateline: 'Datum Romae apud S. Petrum sub anulo Piscatoris, die XV Aprilis MCMVi, Pontificatus Nostri anno tertio.',
    pope: "Pius X", category: 'BREVE', date: "1906-04-15",
    opening: "Martyrum purpurata sanguine vel ab ipsis primordiis Ecclesia",
    description: "Breve solemnis beatificationis VV. Martyrum tunquinensium, ex Ordine Praedicatorum.",
    evidence: "ASS 40 (1907) 203-211, ass-40-1907.txt. p. 203 ll. 26-27 'Breve solemnis beatificationis VV. Martyrum tunquinensium, / ex Ordine Praedicatorum.', l. 29 'PIUS PP. X', l. 30 'AD PERPETUAM REI MEMORIAM', l. 32 'Martyrum purpurata sanguine vel ab ipsis primordiis Ec- / clesia Dei exhibere postea'; the page's upper part (ll. 19-20, 'Datum Romae apud Sanctum Petrum sub annulo Piscatoris, die XIX Martii anno MCMVI') ends the previous brief, `ASS:40:195`. The dateline is p. 211 ll. 25-26 'Datum Romae apud S. Petrum sub anulo Piscatoris, die / XV Aprilis MCMVi, Pontificatus Nostri anno tertio.', signed 'ALOISIUS Card. MACCHI.' The summa row (p. 203) is unclaimed and no entry stands on the page.",
  },
  // Phase 2c-iii, the final review of PR 1: two entries that would otherwise mint, wrongly, in PR 2.
  // ASS 13 (1880) 385: the own-line address 'Venerabiles Fratres, et dilecti Filii' prints no
  // trailing punctuation, so `isOwnLineAddress` keeps it and the opening was the address. The
  // shape occurs once more, ASS 39 (1906) 3 (*Vehementer Nos*, matched, harmless), so it is a
  // row and not a rule. ASS 15 (1882) 241: the encyclical *Cum multa*, whose dateline (p. 246)
  // the scan gave to the motu proprio at p. 193 (`ASS:15:193`), leaving the encyclical no entry.
  'ASS:13:385': {
    pdfPage: 385,
    pope: "Leo XIII", category: 'LITTERAE APOSTOLICAE', date: "1881-03-12",
    opening: "Militans Iesu Christi Ecclesia, quae hominum generi maxime",
    description: "QUIBUS EXTRAORDINARIUM IUBILAEUM INDICITUR",
    evidence: "ASS 13 (1880) 385-389, ass-13-1880.txt. p. 385 ll. 2-12 'SANCTISSIMI DOMINI NOSTRI / LEONIS / DIVINA PROVIDENTIA / PAPAE XIII / LITTERAE APOSTOLICAE / QUIBUS EXTRAORDINARIUM IUBILAEUM INDICITUR', ll. 16-19 'VENERABILIBUS FRATRIBUS / Patriarchis, Primatibus, Archiepiscopis et Episcopis cum Apostolica / Sede pacem et communionem habentibus, et dilectis Filiis univer- / sis Christi Fidelibus Salutem et Apostolicam Benedictionem.', l. 21 'LEO PP. XIII.', l. 22 'Venerabiles Fratres, et dilecti Filii' (the address, on a line of its own with no trailing punctuation, skipped as the salutation), l. 23 'Militans Iesu Christi Ecclesia , quae hominum generi maxime' (the OCR's space before the comma, dropped). Dated p. 389 ll. 37-38 'Datum Romae apud s. Petrum sub annulo Piscatoris die XII Mar- / tii A. MDCCCLXXXI, Pontificatus Nostri anno Quarto.' (1881-03-12), signed l. 40 'LEO PP. XIII.'. Why the scan misread it: `isOwnLineAddress` takes an address line only when it ends in `,` or `.`, so the opening was 'Venerabiles Fratres, et dilecti Filii Militans Iesu Christi', a salutation incipit that would have minted a duplicate of `mag:leo-xiii/militans-iesu-1881` (the same act, 1881-03-12, on the briefs shelf). Answers the scanned entry at p. 385, whose opening it replaces.",
  },
  'ASS:15:241': {
    pdfPage: 241,
    pope: "Leo XIII", category: 'EPISTOLA ENCYCLICA', date: "1882-12-08",
    opening: "Cum multa sint, in quibus excellit generosa ac",
    description: "Epistola Encyclica SS. D. N. LEONIS PAPAE XIII ad venerabiles Fratres Archiepiscopos et Episcopos universos in regione Hispana.",
    evidence: "ASS 15 (1882) 241-246, ass-15-1882.txt. p. 241 ll. 3-4 'Epistola Encyclica SS. D. N. LEONIS PAPAE XIII ad venerabiles Fra- / tres Archiepiscopos et Episcopos universos in regione Hispana.', l. 7 'LEO PP. XIII.', ll. 9-10 'VENERABILES FRATRES ET DILECTI FILII SALUTEM / ET APOSTOLICAM BENEDICTIONEM', l. 13 'Cum multa sint, in quibus excellit generosa ac nobilis Hispa-'. Dated p. 246 ll. 39-40 'Datum Romae aquds.Petrum die VIII decem. A. MDCCCLXXXII. / Pontificatus Nostri Anno Quinto.' (the OCR's 'aquds.' for 'apud S.'; 1882-12-08), signed l. 42 'LEO PP. XIII.'. Why the scan missed it: the scanner anchored this dateline to the motu proprio *In perdifficili* at p. 193 (`ASS:15:193`, whose own dateline is p. 194 and which the scan does not read), so no entry stood at p. 241. The summa row (p. 241, 'Epistola Encyclica SSmi D. N. Leonis Papae XIII ad venerabiles fratres Archiepiscopos et Episcopos universos in regione Hispana') is unclaimed. The act is `mag:leo-xiii/cum-multa-sint-1882` (1882-12-08), which the shelf already holds.",
  },
  // Task 9b (2026-12-23): the ASS entries Task 9's creator held `incipit-suspect` or
  // `possible-identity`, read in the store. Each row REPLACES the scanned entry at its page,
  // whose opening the scan took from something other than the act's first words (a date line
  // before the text, a broken first line, an address, OCR debris) or whose dateline was
  // another act's; the incipit is cut from the corrected opening by assIncipit (the first
  // two words, run on past a word that cannot end a phrase, spec §4.1), and every row carries the act's own dateline as `dateline`.
  'ASS:3:322': {
    pdfPage: 322,
    pope: 'Pius IX', category: 'LITTERAE APOSTOLICAE', date: '1866-06-12',
    opening: 'Universi Dominici gregis cura Nobis utpote Beatissimi Petri',
    description: '',
    dateline: '» Datum Romae apud Sanctum Petrum sub Annulo Piscatoris die XII. Iunii Anno MDCCCLXVI. Pontificatus Nostri Vicesimo.»',
    evidence: "ASS 3 (1867) 322-326, ass-03-1867.txt. p. 322 ll. 15-19 the editor's note 'Sequentes Apostolicas Litteras referimus, quae iam publici / factae sunt iuris, quibus animadversum est in Emum Card. Hie- / ronymum D'Andrea, ...', l. 20 'EX SECRETARIA BREVIUM,', l. 24 'LITTERAE APOSTOLICAE.', l. 25 'PIUS PP. IX.', l. 26 'AD FUTURAM REI MEMORIAM.', l. 28 'Die 12 Iunii 1866.', l. 29 '« Universi Dominici gregis cura Nobis utpote Beatissimi Petri' (the act's first words; the volume sets the whole act in guillemets, as it does the acts it reprints). Dated p. 326 ll. 7-8 '» Datum Romae apud Sanctum Petrum sub Annulo Piscatoris / die XII. Iunii Anno MDCCCLXVI. Pontificatus Nostri Vicesimo.»', signed l. 10 'N. Card. PARACCIANI CLARELLI.'; the next act, '« Quamquam Illius Nos gerentes in terris vices' of 29 September 1867, opens at p. 326 l. 15 'PIUS PP. IX.'. Why the scan misread it: the date line 'Die 12 Iunii 1866.' (l. 28), printed between the salutation and the text, was taken as the opening, so the incipit was cut as `Die 12`. Answers the scanned entry at p. 322, whose opening it replaces.",
  },
  'ASS:3:380': {
    pdfPage: 380,
    pope: 'Pius IX', category: 'LITTERAE APOSTOLICAE', date: '1868-01-14',
    opening: 'Apostolici Nostri officii memores per similes in forma Brevis',
    description: "QUIBUS CARDINALIS HIERONYMUS D'ANDREA AD INSIGNIA ET PRIVILEGIA CARDINALITIAE DIGNITATIS RESTITUITUR.",
    dateline: '» Datum Romae apud Sanctum Petrum sub Annulo Piscatoris die XIV. Ianuarii anno MDCCCLXVIII.» Pontificatus Nostri Anno XXII.',
    evidence: "ASS 3 (1867) 380-382, ass-03-1867.txt. p. 380 l. 10 'EX SECRETARIA BREVIUM.', l. 13 'LITTERAE APOSTOLICAE.', ll. 14-17 'SANCTISSIMI DOMINI NOSTRI / PII / DIVINA PROVIDENTIA / r A PA E IX.' (the OCR's for 'PAPAE IX.'), ll. 18-20 'QUIBUS CARDINALIS HIERONYMUS D'ANDREA AD INSIGNIA / ET PRIVILEGIA CARDINALITIAE DIGNITATIS / RESTITUITUR.', l. 23 'PIUS PP. IX.', l. 24 'Ad futuram rei memoriam.', l. 25 'u Apostolici Nostri officii memores per similes in forma Brevis' (the OCR's 'u' for the opening guillemet «, which the volume sets before the act's first word). Dated p. 382 ll. 4-6 '» Datum Romae apud Sanctum Petrum sub Annulo Piscatoris / die XIV. Ianuarii anno MDCCCLXVIII.» / Pontificatus Nostri Anno XXII.', signed l. 7 'N. Card. PARACCJANI CLARELLI.'; the next act, 'LITTERAE APOSTOLICAE / QUIBUS ORDO EQUESTRIS S. SEPULCRI HONORIS INSIGNIBUS DECORATUR.', is headed at p. 382 l. 14. Why the scan misread it: the guillemet read as the letter `u` made the incipit `u Apostolici`. Answers the scanned entry at p. 380, whose opening it replaces.",
  },
  'ASS:5:121': {
    pdfPage: 121,
    pope: 'Pius IX', category: 'EPISTOLA', date: '1869-09-04',
    opening: 'Per ephemerides accepimus, Doctorem Cumming Scotum quaesivisse a',
    description: 'SANCTISSIMI PATRIS AD ARCHIEPISCOPUM WESTMONASTERIENSEM',
    dateline: 'Datum Romae apud S. Petrum die 4 Septembris 1869. Pontificatus Nostri anno XXIV.',
    evidence: "ASS 5 (1869) 121, ass-05-1869.txt. ll. 1-2 'EPISTOLA. SANCTISSIMI PATRIS / AD ARCHIEPISCOPUM WESTMONASTERIENSI!*' (the OCR's for WESTMONASTERIENSEM), l. 5 'VENERABILI FRATRI HERNICO EDUARDO', l. 7 'ARCHIEPISCOPO WESTMONASTERIENSI', l. 9 'PIUS PP. IX.', l. 10 'Ven. Frater Salutem et Apostolicam Benedictionem.', l. 11 'te, num in futuro Concilio dissidentibus facienda sit potestas ea proferendi argumenta« Per ephemerides accepimus, Doctorem Gumming Scotum quaesivisse a' -- the OCR has read the page's two half-lines out of order, so that the second half ('te, num in futuro Concilio ...') stands before the first: the act opens '« Per ephemerides accepimus, Doctorem Cumming Scotum quaesivisse a / te, num in futuro Concilio dissidentibus facienda sit potestas ea proferendi argumenta' (the OCR's 'Gumming' for Cumming). The act is the whole page; it closes l. 47 'r impertimus ».', and the dateline, read in the same disorder, is l. 48 'anno XXIV. Datum Romae apud S. Petrum die 4 Septembris 1869. Pontificatus Nostri' -- that is, 'Datum Romae apud S. Petrum die 4 Septembris 1869. Pontificatus Nostri anno XXIV.' -- signed l. 50 'PIUS PP. IX.'; p. 122 opens 'EX S. CONGREGATIONE CONCILII'. Why the scan misread it: it took the OCR's line order, so the opening began mid-sentence (`te, num`). Answers the scanned entry at p. 121, whose opening and dateline it replaces.",
  },
  'ASS:11:99': {
    pdfPage: 99,
    pope: 'Leo XIII', category: 'LITTERAE', date: '1878-06-26',
    opening: 'In mezzo alle ragioni di letizia e di conforto che',
    description: 'DI SUA SANTITÀ PAPA LEONE XIII Al Sig. Card. MONACO LA VALLETTA VICARIO GENERALE DI ROMA.',
    dateline: 'Dal Vaticano, li 26 giugno 1878.',
    evidence: "ASS 11 (1878) 99-110, ass-11-1878.txt. The volume prints the act twice over pp. 99-110, the Italian text above and a Latin version below on each page. p. 99 ll. 1-2 'LETTERA / DI SUA SANTITÀ PAPA LEONE XIII', l. 4 'Al Sig. Card. MONACO LA VALLETTA', l. 6 'VICARIO GENERALE DI ROMA.', l. 9 'Signor Cardinale,', l. 11 'In mezzo alle ragioni di letizia e di conforto che fino dai pri-' (the act's first words); then l. 23 '( Versio)', l. 24 'LITTERAE', l. 25 'SANCTISSIMI D. N. LEONIS PAPAE XIII', l. 27 'Ad Emum Card. MONACO LA VALLETTA', l. 29 'VICARIUM GENERALEM ROMAE.', l. 32 'Tot inter solaminis atque laetitiae argumenta, quibus ab exordio'. The Italian is dated p. 110 l. 23 'Dal Vaticano, li 26 giugno 1878.', signed l. 25 'LEONE XIII.'; the Latin version l. 45 'Ex Aedibus Vaticanis die 26 iunii anni 1878.', signed l. 47 'LEO PP. XIII.'; p. 111 opens 'EX S. CONGREGATIONE CONCILII TRIDENTINI'. The Latin is marked '(Versio)': the act is the Italian letter, and its opening and dateline are the Italian's, as the registry cites Leo XIII's Italian acts by their Italian words (`mag:leo-xiii/vi-e-ben-noto-1887`, `mag:leo-xiii/dall-alto-dell-apostolico-seggio-1890`, whose Latin texts the volumes print beside them); the category is the volume's class heading over the act, 'LITTERAE' (the Italian 'LETTERA'). Why the scan misread it: it read the Latin version's heading and took its address line, 'Ad Emum Card. MONACO LA VALLETTA', as the opening. Answers the scanned entry at p. 99, whose opening it replaces (and the ASS_INCIPIT_HOLDS row that held it, removed with this reading).",
  },
  'ASS:13:337': {
    pdfPage: 337,
    pope: 'Leo XIII', category: 'LITTERAE', date: '1880-11-12',
    opening: 'Apostolatus officium, meritis licet imparibus, Nobis ex alto commissum,',
    description: 'SSmi D. N. LEONIS XIII quibus Isidorus Iosephus De Roussaux nominatur Episcopus Tornacensis.',
    dateline: 'Datum Romae, apud sanctum Petrum, sub Annulo Piscatoris, die XII Novembris MDCCCLXXX, Pontificatus Nostri Anno Tertio.',
    evidence: "ASS 13 (1880) 337-338, ass-13-1880.txt. p. 337 ll. 3-4 'LITTERAE SSmi D. N. LEONIS XIII quibus Isidoras Iosephus De Rous- / saux nominatur Episcopus Tornacensis.' (the OCR's 'Isidoras'), ll. 9-11 'VENERABILI FRATRI ISIDORO-IOSEPHO BE ROUSSAUX, / EPISCOPO EUMENIENSI IN PARTIBUS INFIDELIUM, / ADMINISTRATORI APOSTOLICO ECCLESIAE TORNACENSIS, ETC.', l. 12 'LEO PP. XIII.', l. 13 'Venerabilis Frater, Salutem et Apostolicam Benedictionem.', l. 15 'commissum, quo Ecclesiarum omnium regimini Divina dispositione praesidemusApostolatus officium, meritis licet imparibus, Nobis ex alto' -- the OCR has set the act's first line after its second: the act opens 'Apostolatus officium, meritis licet imparibus, Nobis ex alto / commissum, quo Ecclesiarum omnium regimini Divina dispositione praesidemus, utiliter exsequi ...', the opening of the briefs that provide a church with its bishop. Dated p. 338 ll. 27-28 'Datum Romae, apud sanctum Petrum, sub Annulo Piscatoris, / die XII Novembris MDCCCLXXX, Pontificatus Nostri Anno Tertio.', countersigned l. 29 'TH. CARD. MERTEL.'; the next act, 'LITTERAE SSmi D. N. LEONIS XIII ad Revmum Canonicum Lebeurier', is headed at p. 338 l. 31. Why the scan misread it: it took the OCR's line order, so the opening began mid-sentence (`commissum, quo`). Answers the scanned entry at p. 337, whose opening it replaces.",
  },
  'ASS:13:529': {
    pdfPage: 529,
    pope: 'Leo XIII', category: 'LITTERAE', date: '1880-11-15',
    opening: 'Gratulamur vobis, venerabilis frater et dilecti filii, quod cum',
    description: 'SSmi D. N. Leonis XIII ad Episcopum Pineroli; quibus gaudet quod adhaereat doctrinis Angelici Doctoris, aliis posthabitis.',
    dateline: 'Datum Romae apud s. Petrum die 15 Novembris 1880, Pontificatus Nostri anno tertio.',
    evidence: "ASS 13 (1880) 529, ass-13-1880.txt. ll. 3-4 'LITTERAE SSmi D. N. Leonis XIII ad Episcopum Pineroli; quibus gau- / det quod adhaereat doctrinis Angelici Doctoris, aliis posthabitis.', l. 7 'LEO PP. XIII.', ll. 10-11 'Venerabilis Frater et dilecti filii, salutem et apostolicam bene- / dictionem.', l. 12 'Gratulamur vobis, venerabilis frater et* dilecti filii , quod cum' (the OCR's '*' and the space before the comma, dropped). Dated ll. 37-38 'Datum Romae apud s. Petrum die 15 Novembris 1880, Ponti- / ficatus Nostri anno tertio.', signed l. 40 'LEO PP. XIII.'; p. 530 opens 'EX ACTIS CONSISTORIALIBUS'. Why the scan misread it: the salutation's last word, broken across the line ('bene- / dictionem.', ll. 10-11), left 'dictionem.' as the opening, so the incipit was cut from a fragment. Answers the scanned entry at p. 529, whose opening it replaces.",
  },
  'ASS:21:65': {
    pdfPage: 65,
    pope: 'Leo XIII', category: 'LITTERAE IN FORMA BREVIS', date: '1888-07-17',
    opening: 'Quod singulari Dei concessu et munere adeo provecti sunt',
    description: 'SSmi D. N. Leonis XIII, quibus iubetur conflari insigne habens formam crucis in memoria quinquagesimi anni sui sacerdotii.',
    dateline: 'Datum Romae apud Sanctum Petrum sub Annulo Piscatoris, die XVII. Iulii MDCCCLXXXVIII, Pontificatus Nostri Undecimo.',
    evidence: "ASS 21 (1888) 65-67, ass-21-1888.txt. p. 65 ll. 3-5 'LITTERAE in forma Brevis, SSmi D. N. Leonis XIII, quibus iubetur conflari / insigne habens formam crucis in memoria quinquagesimi anni sui sa- / cerdotii.', l. 11 'LEO Ï»E». XIII.' (the OCR's for 'LEO PP. XIII.'), ll. 17-18 'RJRA.3Vr EE / -A-33 ZPTJTTJI 2S¿L¥12I¿LOJEIIA.2H3:' (OCR debris of a display line in another type, not the act's words), l. 21 'Quod singulari Dei concessu et munere adeo provecti sunt No- / strae aetatis anni' (the act's first words). Dated p. 67 ll. 9-10 'Datum Romae apud Sanctum Petrum sub Annulo Piscatoris, / die XVII. Iulii MDCCCLXXXVIII, Pontificatus Nostri Undecimo.', countersigned l. 12 'M. Card. LEDOCHOWSKI.'; the encyclical *Paterna caritas* is headed at p. 67 l. 17. The brief institutes the cross 'Pro Ecclesia et Pontifice' (p. 66 l. 40). Why the scan misread it: the debris of ll. 17-18 was taken as the opening. Answers the scanned entry at p. 65, whose opening it replaces.",
  },
  'ASS:26:129': {
    pdfPage: 129,
    pope: 'Leo XIII', category: 'EPISTOLA ENCYCLICA', date: '1893-09-11',
    opening: 'Constanti Hungarorum in hanc Apostolicam Sedem pietati observantiaeque',
    description: 'Sanctissimi D. N. Leonis XIII ad Episcopos Hungariae; qua dolet, quod nuper per leges civiles fuerint decreta alia non minus perniciosa Ecclesiae catholicae, quam quae antea decreta fuerant.',
    dateline: 'Datum Romae apud S. Petrum, die 11 Septembris An. 1893, Pontificatus Nostri decimo sexto.',
    evidence: "ASS 26 (1893) 129-136, ass-26-1893.txt. p. 129 ll. 3-5 'EPISTOLA ENCYCLICA Sanctissimi D. N. Leonis XIII ad Episcopos Hungariae; qua / dolet, quod nuper per leges civiles fuerint decreta alia non minus perniciosa / Ecclesiae catholicae, quam quae antea decreta fuerant.', l. 10 'Constanti H unga PO rum in hanc Apostolicam Sedem pietati' (the OCR's for 'Constanti Hungarorum', the word set in letter-spaced type), l. 11 'observantiaeque paterna semper pontificum romanorum bene-'. Dated p. 136 ll. 21-22 'Datum Romae apud S. Petrum, die 11 Septembris An. 1893, / Pontificatus Nostri decimo sexto.', signed l. 24 'LEO PP. XIII.'; p. 136 l. 27 opens 'EX S. CONGR. EPISC. ET REGULARIUM'. Why the scan misread it: the spaced word broke into four tokens, and the incipit was cut as `Constanti H`. Answers the scanned entry at p. 129, whose opening it replaces. The act is `mag:leo-xiii/constanti-hungarorum-1893` (ACTA_MATCH_OVERRIDES `ASS:26:129`).",
  },
  'ASS:26:439': {
    pdfPage: 439,
    pope: 'Leo XIII', category: 'LITTERAE', date: '1894-01-25',
    opening: 'Communis gratulationis testis eademque laeta faustitatis nuncia, epistola',
    description: 'SSmi D. N. Leonis XIII ad Episcopum Recinetensem et Lauretanum de celebranda memoria saeculi sexti expleti, ex quo illa Dioecesis nobilitatur alma Domo B. M. V.',
    dateline: 'Datum Romae, apud S. Petrum die xxv ian. an. MDCCCXCIV, pontificatus Nostri sextodecimo.',
    evidence: "ASS 26 (1893) 439-440, ass-26-1893.txt. p. 439 ll. 22-24 'LITTERAE SSmi 0. N. Leonis XIII ad Episcopum Recinetensem et Lauretanum de / celebranda memoria saeculi sexti expleti, ex quo illa Dioecesis nobilitatur alma / Domo B. M. V.' (the OCR's '0.' for 'D.'), l. 27 'Communis gratulationis testis eademque laeta faustitatis nun- / cia, epistola quoque tua non ita pridem iucunda advenit.'. The letter closes p. 440 ll. 6-7 'Datum Romae, apud S. Petrum die xxv ian. an. MDCCCXCIV, / pontificatus Nostri sextodecimo.', signed l. 9 'LEO PP. XIII.' -- 25 January 1894, and no ring. The brief *Felix Nazarethana* opens the same page at l. 14 ('LITTERAE in forma Brevis, quibus privilegia et indulgentiae concedantur.', l. 16 'Felix Nazarethana Domus') and is dated p. 443 ll. 4-5 'Datum Romae apud Sanctum Petrum sub annulo Piscato- / ris die XXIII ianuarii anno MDCCCXCIV Pontificatus Nostri xvi.' (the curated reading `ASS:26:440`). Two acts: the letter sends the brief ('propriis datis / Litteris Apostolicis, quarum exemplar una ad te cum hac epi- / stola curavimus perferendum', p. 439 ll. 39-41). Why the scan misread it: anchoring on the brief's ring at p. 443, it walked back past the brief's heading to this letter's, so the entry carried the brief's date (1894-01-23) and ring. REPLACES the scanned entry at p. 439, whose date and dateline it corrects.",
  },
  'ASS:26:449': {
    pdfPage: 449,
    pope: 'Leo XIII', category: 'LITTERAE IN FORMA BREVIS', date: '1894-01-29',
    opening: 'Illud est proprium humanarum institutionum et legum, ut',
    description: 'Sanctissimi D. N. Leonis XIII; quibus novae exhibentur instructiones quoad Canonicos ad honorem.',
    dateline: 'Datum Romae apud S. Petrum sub Annulo Piscatoris die xxix Ianuarii MDCCCXCIV. Pontificatus Nostri Anno Decimosexto.',
    evidence: "ASS 26 (1893) 449-451, ass-26-1893.txt. p. 449 ll. 3-4 'LITTERAE in forma Brevis Sanctissimi D. N. Leonis XIII; quibus novae exhibentur / instructiones quoad Canonicos ad honorem.', l. 7 'Die 29 Ianuarii 1894.', l. 10 'Illud est proprium humanarum institutionum et legum, ut' (the act's first words). Dated p. 451 ll. 13-14 'Datum Romae apud S. Petrum sub Annulo Piscatoris die / xxix Ianuarii MDCCCXCIV. Pontificatus Nostri Anno Decimosexto.', countersigned l. 16 'M. CARD. RAMPOLLA.'; p. 451 l. 19 opens 'EX S. CONGREGATIONE CONCILII'. Why the scan misread it: the date line 'Die 29 Ianuarii 1894.' (l. 7), printed before the text, was taken as the opening. Answers the scanned entry at p. 449, whose opening it replaces. The act is `mag:leo-xiii/illud-est-1894` (ACTA_MATCH_OVERRIDES `ASS:26:449`).",
  },
  // The deferred addresses, ruling 3 (owner, 2026-12-26): the allocutions the scan reads from their headings with no
  // date, dated from the store (the heading, the narrative or the footnote; read 2026-12-26), or from vatican.va where
  // the store prints none (36:268, 37:677; issue #81 part 2). The three in dispute (37:150, 37:154, 40:667) are dated
  // so that their ACTA_HOLDS rows name issue #81 part 1. ASS 36 (1903) 544 (identity with vatican.va's text uncertain)
  // and ASS 12 (1879) 13 and 486 (no date in either source) are left as the scan reads them.
  "ASS:4:10": {
    pdfPage: 10,
    pope: "Pius IX", category: "ALLOCUTIO", date: "1868-06-22",
    opening: "Nunquam certe fore putavissemus, Venerabiles Fratres, ut post",
    description: "HABITA IN CONSISTORIO SECRETO DIE XXIL JUNII MDCCCLXV1II.",
    evidence: "ASS 4 (1868) 10, ass-04-1868.txt (form-feed page 10), read 2026-12-26: l. 33 'HABITA IN CONSISTORIO SECRETO DIE XXIL JUNII MDCCCLXV1II.' (the OCR's `XXIL` for XXII and `LXV1II` for LXVIII) -- 22 June 1868. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`), but the heading sets the date in a form HEADING_DATE_RE does not read (a capital-Roman day or year, `Kal.`, or the date on a line of its own), so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date (the precedent of `ASS:1:193`).",
  },
  "ASS:4:641": {
    pdfPage: 641,
    pope: "Pius IX", category: "ALLOCUTIO", date: "1869-06-25",
    opening: "Novam, et catholicae Ecclesiae, eiusque immunitati, libertati, et",
    description: "HABITA IN CONSISTORIO SECRETO",
    evidence: "ASS 4 (1868) 641, ass-04-1868.txt (form-feed page 641), read 2026-12-26: ll. 10-13 'HABITA IN CONSISTORIO SECRETO / … / DIE XXV. IUNII MDCCCLXIX.' -- 25 June 1869, in the volume of 1868-69. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`), but the heading sets the date in a form HEADING_DATE_RE does not read (a capital-Roman day or year, `Kal.`, or the date on a line of its own), so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date (the precedent of `ASS:1:193`).",
  },
  "ASS:5:245": {
    pdfPage: 245,
    pope: "Pius IX", category: "ALLOCUTIO", date: "1869-12-02",
    opening: "Sacri Oecumenici Vaticani Concilii conventus post paucos hinc",
    description: "« Habita in Congregatione Generali ante primam Sessionem Con­ cilii Vaticani a Sanctissimo Domino nostro Pio Divina Pro­ videntia PP. IX die 2 Decembris anno. 1869 ad Episcopos Catholici Orbis qui ad idem Concilium Romam convenerunt ».",
    evidence: "ASS 5 (1869) 245, ass-05-1869.txt (form-feed page 245), read 2026-12-26: ll. 6-8 '« Habita in Congregatione Generali ante primam Sessionem Con- / cilii Vaticani a Sanctissimo Domino nostro Pio Divina Pro- / videntia PP. IX die 2 Decembris anno. 1869' -- 2 December 1869. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`), but the heading sets the date in a form HEADING_DATE_RE does not read (a capital-Roman day or year, `Kal.`, or the date on a line of its own), so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date (the precedent of `ASS:1:193`).",
  },
  "ASS:6:369": {
    pdfPage: 369,
    pope: "Pius IX", category: "ALLOCUTIO", date: "1871-10-27",
    opening: "Ordinem Vestrum amplissimum, usitati ritus solemnitate intermissa, huc",
    description: "HABITA DIE XXVII. OCTOBRIS MDCCCLXXI.",
    evidence: "ASS 6 (1870) 369, ass-06-1870.txt (form-feed page 369), read 2026-12-26: l. 13 'HABITA DIE XXVII. OCTOBRIS MDCCCLXXI.' -- 27 October 1871, in the volume of 1870-71. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`), but the heading sets the date in a form HEADING_DATE_RE does not read (a capital-Roman day or year, `Kal.`, or the date on a line of its own), so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date (the precedent of `ASS:1:193`).",
  },
  "ASS:7:165": {
    pdfPage: 165,
    pope: "Pius IX", category: "ALLOCUTIO", date: "1872-12-23",
    opening: "Iustus et misericors Deus, cuius inscrutabilia iudicia et",
    description: "HABITA DIE XXIII DECEMBRIS MDCCCLXXII",
    evidence: "ASS 7 (1872) 165, ass-07-1872.txt (form-feed page 165), read 2026-12-26: l. 22 'EX ACTIS PONTIFICIS LOCO CONSISTORIALIUM', l. 30 'HABITA DIE XXIII DECEMBRIS MDCCCLXXII' -- 23 December 1872. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`), but the heading sets the date in a form HEADING_DATE_RE does not read (a capital-Roman day or year, `Kal.`, or the date on a line of its own), so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date (the precedent of `ASS:1:193`).",
  },
  "ASS:7:363": {
    pdfPage: 363,
    pope: "Pius IX", category: "ALLOCUTIO", date: "1873-07-25",
    opening: "Quod praenunciavimus, Venerabiles Fratres, dum Vos alloquebamur, exeunte",
    description: "HABITA DIE XXV IULII MDCCCLXXIII AD S. R. ECCLESIAE CARDINALES IN AEDIBUS VATICANIS.",
    evidence: "ASS 7 (1872) 363, ass-07-1872.txt (form-feed page 363), read 2026-12-26: l. 1 'EX ACTIS PONTIFICIS LOCO CONSISTORIALIUM', l. 10 'HABITA DIE XXV IULII MDCCCLXXIII' -- 25 July 1873, in the volume of 1872-73. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`), but the heading sets the date in a form HEADING_DATE_RE does not read (a capital-Roman day or year, `Kal.`, or the date on a line of its own), so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category and description kept, and supplies the date (the precedent of `ASS:1:193`). The opening is the act's own words, not the scan's: the volume sets the first word letter-spaced, which the OCR splits (l. 14 '« Quod prae nuncia vi mus, Venerabiles Fratres, dum Vos', l. 15 'alloquebamur, exeunte'), read *Quod praenunciavimus* (CodeRabbit, PR #83, second review).",
  },
  "ASS:8:177": {
    pdfPage: 177,
    pope: "Pius IX", category: "ALLOCUTIO", date: "1874-12-21",
    opening: "Conspicientes Nos quo acerbitates et gravitatis tribulationes Ecclesiae",
    description: "HABITA DIE XXI. DECEMBRIS MDCCCLXXIV. AD S. R. E. CARDINALES IN AEDIBUS VATICANIS",
    evidence: "ASS 8 (1874) 177, ass-08-1874.txt (form-feed page 177), read 2026-12-26: l. 13 'HABITA DIE XXI. DECEMBRIS MDCCCLXXIV.' -- 21 December 1874. The description is the scan's without the OCR of the printer's rule under the heading (l. 15 '—>&&>&5&4?*&&*—'; CodeRabbit, PR #83). Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`), but the heading sets the date in a form HEADING_DATE_RE does not read (a capital-Roman day or year, `Kal.`, or the date on a line of its own), so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category and description kept, and supplies the date (the precedent of `ASS:1:193`). The opening is the act's own words, not the scan's: the volume sets the first word letter-spaced, which the OCR splits (l. 20 'Conspici ente s Nos quo acerbitates et gravitatis tribulationes', l. 21 'Ecclesiae Dei'), read *Conspicientes Nos* (CodeRabbit, PR #83, second review).",
  },
  "ASS:8:301": {
    pdfPage: 301,
    pope: "Pius IX", category: "ALLOCUTIO", date: "1875-03-15",
    opening: "Curarum nostrarum partem esse agnoso.mles his praesertim miserrimis",
    description: "HABITA DIE XV MARTII MDCCCLXXV AD S. R. E. CARDINALES",
    evidence: "ASS 8 (1874) 301, ass-08-1874.txt (form-feed page 301), read 2026-12-26: l. 14 'HABITA DIE XV MARTII MDCCCLXXV AD S. R. E. CARDINALES' -- 15 March 1875, in the volume of 1874-75. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`), but the heading sets the date in a form HEADING_DATE_RE does not read (a capital-Roman day or year, `Kal.`, or the date on a line of its own), so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date (the precedent of `ASS:1:193`).",
  },
  "ASS:10:161": {
    pdfPage: 161,
    pope: "Pius IX", category: "ALLOCUTIO", date: "1877-06-22",
    opening: "Gratissimum est Nobis hodie conspectu frui frequentiaque Vestra,",
    description: "HABITA DII XXII IUNII MDCCCLXXVII AD S. R. E. CARDINALIS",
    evidence: "ASS 10 (1877) 161, ass-10-1877.txt (form-feed page 161), read 2026-12-26: l. 15 'HABITA DII XXII IUNII MDCCCLXXVII AD S. R. E. CARDINALIS' (the OCR's `DII` for DIE) -- 22 June 1877. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`), but the heading sets the date in a form HEADING_DATE_RE does not read (a capital-Roman day or year, `Kal.`, or the date on a line of its own), so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date (the precedent of `ASS:1:193`).",
  },
  "ASS:13:49": {
    pdfPage: 49,
    pope: "Leo XIII", category: "ALLOCUTIO", date: "1880-08-20",
    opening: "Summi Pontificatus sacrosancta maiestas, quam sicut habemus ipsa",
    description: "HABITA DIE XX AUGUSTI MDCCCLXXX AD S. R. E. CARDINALES IN AEDIBUS VATICANIS",
    evidence: "ASS 13 (1880) 49, ass-13-1880.txt (form-feed page 49), read 2026-12-26: l. 14 'HABITA DIE XX AUGUSTI MDCCCLXXX' -- 20 August 1880. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`), but the heading sets the date in a form HEADING_DATE_RE does not read (a capital-Roman day or year, `Kal.`, or the date on a line of its own), so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date (the precedent of `ASS:1:193`).",
  },
  "ASS:13:198": {
    pdfPage: 198,
    pope: "Leo XIII", category: "ALLOCUTIO", date: "1880-12-13",
    opening: "Si fuit in re christiana tempus ullum difficile",
    description: "HABITA DIE XIII DECEMBRIS MDCCCLXXX AD S. R. E. CARDINALES IN AEDIBUS VATICANIS",
    evidence: "ASS 13 (1880) 198, ass-13-1880.txt (form-feed page 198), read 2026-12-26: l. 12 'HABITA DIE XIII DECEMBRIS MDCCCLXXX AD S. R. E. CARDINALES' -- 13 December 1880. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`), but the heading sets the date in a form HEADING_DATE_RE does not read (a capital-Roman day or year, `Kal.`, or the date on a line of its own), so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date (the precedent of `ASS:1:193`).",
  },
  "ASS:14:49": {
    pdfPage: 49,
    pope: "Leo XIII", category: "ALLOCUTIO", date: "1881-08-04",
    opening: "Convocare ad Nos maturavimus amplissimum Collegium Vestrum, ut",
    description: "HABITA DIE IV AUGUSTI MDCCCLXXXI AD S. R. E. CARDINALES IN AEDIBUS VATICANIS",
    evidence: "ASS 14 (1881) 49, ass-14-1881.txt (form-feed page 49), read 2026-12-26: l. 4 'De Consistorio secreto habito die 4 Augusti 1881.', l. 20 'HABITA DIE IV AUGUSTI MDCCCLXXXI AD S. R. E. CARDINALES' -- 4 August 1881. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`), but the heading sets the date in a form HEADING_DATE_RE does not read (a capital-Roman day or year, `Kal.`, or the date on a line of its own), so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date (the precedent of `ASS:1:193`).",
  },
  "ASS:16:353": {
    pdfPage: 353,
    pope: "Leo XIII", category: "ALLOCUTIO", date: "1884-03-24",
    opening: "Post excitatus seditionum fluctus, quorum immanes impetus in",
    description: "SSmi D. N. Leonis Papae XTIt; qua iterum damnatur et improbatur quidquid Romae actum est et agitur cum iniuria Apo­ stolicae Sedis.",
    evidence: "ASS 16 (1883) 353, ass-16-1883.txt (form-feed page 353), read 2026-12-26: l. 1 'EX ACTIS CONSISTORIALIBUS', l. 8 'Hie ¿4 Marnt 1884.' (the OCR's for `Die 24 Martii 1884`), over the allocution -- 24 March 1884, in the volume of 1883-84. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`); the act's date stands in the volume's narrative or footnote, not in the heading, so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date.",
  },
  "ASS:17:216": {
    pdfPage: 216,
    pope: "Leo XIII", category: "ALLOCUTIO", date: "1884-11-10",
    opening: "Quam aspera in Ecclesiam saevire procella pergat, quam",
    description: "SSmi D. N. LEONIS Papae XIII.",
    evidence: "ASS 17 (1884) 216, ass-17-1884.txt (form-feed page 216), read 2026-12-26: l. 2 'EX ACTIS CONSISTORIALIBUS', l. 11 'EX CONSISTORIO HABITO DIE IO NOVEMBRIS 1884' (the OCR's `IO` for 10) -- 10 November 1884. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`); the act's date stands in the volume's narrative or footnote, not in the heading, so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date.",
  },
  "ASS:18:49": {
    pdfPage: 49,
    pope: "Leo XIII", category: "ALLOCUTIO", date: "1885-07-27",
    opening: "Ex quo Nos in hac ipsa dignitate loci",
    description: "Sanctissimi D. N. LEONIS. XIII.",
    evidence: "ASS 18 (1885) 49, ass-18-1885.txt (form-feed page 49), read 2026-12-26: l. 2 'EX ACTIS CONSISTORIALIBUS', l. 7 'Be Consistorio habito feria II die 27 \"Iulii 1885.' -- 27 July 1885. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`); the act's date stands in the volume's narrative or footnote, not in the heading, so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date.",
  },
  "ASS:18:309": {
    pdfPage: 309,
    pope: "Leo XIII", category: "ALLOCUTIO", date: "1886-01-15",
    opening: "Etsi res, de qua dicere instituimus, in communi",
    description: "SS. D. N. Leonis Papae XIII.",
    evidence: "ASS 18 (1885) 309, ass-18-1885.txt (form-feed page 309), read 2026-12-26: l. 2 'EX ACTIS CONSISTORIALIBUS', ll. 6-13 'De Consistorio habito die 15 Ianuarii 1866. In Palatio Apo- / stolico Vaticano fuit Consistorium secretum, … Postea habita' -- 15 January 1886 (the OCR's `1866`, before the pontificate, in the volume of 1885-86). Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`); the act's date stands in the volume's narrative or footnote, not in the heading, so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date.",
  },
  "ASS:20:614": {
    pdfPage: 614,
    pope: "Leo XIII", category: "ALLOCUTIO", date: "1888-06-01",
    opening: "Mirandum sane fidei pietatisque publicae exemplum toto hoc",
    description: "SANCTISSIMI DOMINI NOSTRI LEONIS DIVINA PROVIDENTIA PAPAE XIII HABITA IN CONSISTORIO KAL. IUNII AN. 1888.",
    evidence: "ASS 20 (1887) 614, ass-20-1887.txt (form-feed page 614), read 2026-12-26: ll. 7-8 'Feria VI. Die 1. Iunii 1888 SSmus Dnus Noster Leo PP. XIII / in Palatio aplico. Vaticano habuit Consistorium secretum', l. 22 'HABITA IN CONSISTORIO KAL. IUNII AN. 1888.' -- 1 June 1888, in the volume of 1887-88. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`), but the heading sets the date in a form HEADING_DATE_RE does not read (a capital-Roman day or year, `Kal.`, or the date on a line of its own), so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date (the precedent of `ASS:1:193`).",
  },
  "ASS:21:705": {
    pdfPage: 705,
    pope: "Leo XIII", category: "ALLOCUTIO", date: "1889-06-30",
    opening: "Quod nuper, cum Vos hoc ipso in loco",
    description: "Sanctissimi D. N. Leonis Papae XIII habita in Consistorio die 30 Iunii anno 1889, qua dolet de conditione facta romano Pontifici quoad eius libertatem et dignitatem.",
    evidence: "ASS 21 (1888) 705, ass-21-1888.txt (form-feed page 705), read 2026-12-26: ll. 2-3 'ALLOCUTIO Sanctissimi D. N. Leonis Papae XIII habita in Consistorio die / 30 Iunii anno 1889' -- 30 June 1889, in the volume of 1888-89. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`), but the heading sets the date in a form HEADING_DATE_RE does not read (a capital-Roman day or year, `Kal.`, or the date on a line of its own), so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date (the precedent of `ASS:1:193`).",
  },
  "ASS:31:267": {
    pdfPage: 267,
    pope: "Leo XIII", category: "ALLOCUTIO", date: "1898-11-28",
    opening: "Priusquam referamus hodierno die ad amplissimum Collegium vestrum",
    description: "SSmi D. N. Leonis XIII.",
    evidence: "ASS 31 (1898) 267, ass-31-1898.txt (form-feed page 267), read 2026-12-26: l. 26 'EX ACTIS CONSISTORIALIBUS', l. 31 'DE CONSISTORIO HABITO DIE 28 NOVEMBRIS 1898.', l. 33 'ALLOCUTIO SSmi D. N. Leonis XIII.' -- 28 November 1898. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`); the act's date stands in the volume's narrative or footnote, not in the heading, so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date.",
  },
  "ASS:33:396": {
    pdfPage: 396,
    pope: "Leo XIII", category: "ALLOCUTIO", date: "1900-12-17",
    opening: "Prope iam exegimus piacularis anni urbana solemnia spatiumque",
    description: "SS.mi 0. N. Leonis PP. XIII",
    evidence: "ASS 33 (1900) 396, ass-33-1900.txt (form-feed page 396), read 2026-12-26: l. 11 'EX ACTIS CONSISTORIALIBUS', l. 16 'DE CONSISTORIO HABITO DIE 17 DECEMBRIS 1900.', l. 19 'ALLOCUTIO SS.mi 0. N. Leonis PP. XIII' -- 17 December 1900. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`); the act's date stands in the volume's narrative or footnote, not in the heading, so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date.",
  },
  "ASS:34:260": {
    pdfPage: 260,
    pope: "Leo XIII", category: "ALLOCUTIO", date: "1901-12-16",
    opening: "Afferre iucundiora velimus: at contra impellimur ac propemodum",
    description: "SSmi D. N. Leonis Papae XIII.",
    evidence: "ASS 34 (1901) 260, ass-34-1901.txt (form-feed page 260), read 2026-12-26: l. 21 'EX ACTIS CONSISTORIALIBUS', l. 25 'De Consistorio habito die 16 Decembris 1901' -- 16 December 1901. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`); the act's date stands in the volume's narrative or footnote, not in the heading, so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date.",
  },
  "ASS:35:643": {
    pdfPage: 643,
    pope: "Leo XIII", category: "ALLOCUTIO", date: "1903-06-22",
    opening: "Nobis quidem apprime gratum, quod vos in huius",
    description: "D. N. Leonis Divina Providentia Papae XIII habita in Consistorio die XXII Iunii anno MDCCCCIII.",
    evidence: "ASS 35 (1902) 643, ass-35-1902.txt (form-feed page 643), read 2026-12-26: l. 21 'Die 22 Iunii 1903 in Palatio Apostolico Vaticano SSmus D. N. / Leo Papa XIII Consistorium Secretum habuit', l. 28 'Sanctitas Sua sequentem habuit allocutionem :', l. 31 'ALLOCUTIO D. N. Leonis Divina Providentia Papae XIII habita in Consistorio die' -- 22 June 1903, in the volume of 1902-03. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`), but the heading sets the date in a form HEADING_DATE_RE does not read (a capital-Roman day or year, `Kal.`, or the date on a line of its own), so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date (the precedent of `ASS:1:193`).",
  },
  "ASS:37:231": {
    pdfPage: 231,
    pope: "Pius X", category: "ALLOCUTIO", date: "1904-09-23",
    opening: "Si Nous n'avions pas déjà d'autres motifs pour",
    description: "Quam Pius PP. X habuit ad Commissionem peregrinorum Parisiensium de amore Dei erga Galliam (2).",
    evidence: "ASS 37 (1904) 231, ass-37-1904.txt (form-feed page 231), read 2026-12-26: l. 33 '(2) Die 23 septembris 1904 Sanctitas Sua per relatam allocutionem re-' -- 23 September 1904; vatican.va agrees ('Si Nous n'avions', 23 settembre 1904). Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`); the act's date stands in the volume's narrative or footnote, not in the heading, so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date.",
  },
  "ASS:37:296": {
    pdfPage: 296,
    pope: "Pius X", category: "ALLOCUTIO", date: "1904-09-25",
    opening: "Réconforté par les nobles sentiments exprimés dans l'adresse",
    description: "Quam Pius PP. X habuit ad catholicam Associationem Iuventutis Gallicae de pietate, scientia et actione (i).",
    evidence: "ASS 37 (1904) 296, ass-37-1904.txt (form-feed page 296), read 2026-12-26: l. 37 'quem die 2.5 Septembris 1904 nomine Associationis Iuventutis catholicae Galliae' (the OCR's `2.5` for 25) -- 25 September 1904; vatican.va agrees ('Réconforté', 25 settembre 1904). Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`); the act's date stands in the volume's narrative or footnote, not in the heading, so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope and category kept, and supplies the date. The opening is the act's own words, not the scan's, which read the editorial footnote (l. 36 '(i) Per relatam allocutionem Beatitudo Sua respondere dignata est sermoni,'): the act opens at l. 29 'Réconforté par les nobles sentiments exprimés dans l'adresse' (CodeRabbit, PR #83, second review). The description is the act's heading alone (ll. 27-28, 'Quam Pius PP. X habuit ad catholicam Associationem Iuventutis Gallicae de pietate, scientia et actione (i).'), without the address the scan ran on into (PR #83, third review).",
  },
  "ASS:37:359": {
    pdfPage: 359,
    pope: "Pius X", category: "ALLOCUTIO", date: "1904-10-15",
    opening: "Mi è ben grata la vostra presenza, o",
    description: "Qua Pius PP. X commendat studium Associationis Iuriscon­ sultorum Galliae in iuribus Dei, Ecclesiae et Christifidelium defendendis (i).",
    evidence: "ASS 37 (1904) 359, ass-37-1904.txt (form-feed page 359), read 2026-12-26: l. 34 '(i) Die i5 Octobris 1904 Sanctitas Sua in Audientia recepit Associationem' (the OCR's `i5` for 15) -- 15 October 1904; vatican.va agrees ('Mi è ben grata', 15 ottobre 1904). Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`); the act's date stands in the volume's narrative or footnote, not in the heading, so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope and category kept, and supplies the date. The opening is the act's own words, not the scan's, which read the editorial footnote (l. 34 '(i) Die i5 Octobris 1904 Sanctitas Sua in Audientia recepit Associationem'): the act opens at l. 26 'Mi è ben grata la vostra presenza, o figli diletti, chiari' (CodeRabbit, PR #83, second review). The description is the act's heading alone (ll. 23-25, 'Qua Pius PP. X commendat studium Associationis Iuriscon- / sultorum Galliae in iuribus Dei, Ecclesiae et Christifidelium defendendis (i).'), without the address the scan ran on into (PR #83, third review).",
  },
  "ASS:37:433": {
    pdfPage: 433,
    pope: "Pius X", category: "ALLOCUTIO", date: "1904-12-12",
    opening: "Io avrei voluto ricevervi ad uno ad uno,",
    description: "Pii PP. X ad Episcopos solemniis quinquagenariis Immaculatae B. M.V. Conceptionis praesentes in Urbe.",
    evidence: "ASS 37 (1904) 433, ass-37-1904.txt (form-feed page 433), read 2026-12-26: l. 26 '(i) SSmus Dominus Noster die 12 Decembris 1904, excipiens Episcopos' -- 12 December 1904; vatican.va agrees ('Io avrei voluto', 12 dicembre 1904). Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`); the act's date stands in the volume's narrative or footnote, not in the heading, so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope and category kept, and supplies the date. The opening is the act's own words after the salutation (l. 7 'Venerabili fratelli,'), not the scan's, which read the editorial footnote (l. 26 '(i) SSmus Dominus Noster die 12 Decembris 1904, excipiens Episcopos'): the act opens at l. 8 'Io avrei voluto ricevervi ad uno ad uno, in udienza par-' (CodeRabbit, PR #83, second review). The description is the act's heading alone (ll. 5-6, 'Pii PP. X ad Episcopos solemniis quinquagenariis Immaculatae B. M.V. Conceptionis praesentes in Urbe (i).'), without the salutation and address the scan ran on into (the same-kind sweep of PR #83's third review).",
  },
  "ASS:37:768": {
    pdfPage: 768,
    pope: "Pius X", category: "ALLOCUTIO", date: "1905-04-24",
    opening: "Maximae sint tibi grates, Venerabilis Frater, qui diserta",
    description: "Quam Pius PP. X habuit ad iuvenes catholicos Poloniae (i).",
    evidence: "ASS 37 (1904) 768, ass-37-1904.txt (form-feed page 768), read 2026-12-26: l. 35 '(i) Die 24 Aprilis 1905 Sanctitas Sua in privata Audientia excepit iuvenes' -- 24 April 1905, in the volume of 1904-05; vatican.va agrees ('Maximae sint', 24 aprile 1905). Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`); the act's date stands in the volume's narrative or footnote, not in the heading, so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope and category kept, and supplies the date. The opening is the act's own words, not the scan's, which read the editorial footnote (l. 35 '(i) Die 24 Aprilis 1905 Sanctitas Sua in privata Audientia excepit iuvenes'): the act opens at l. 5 'Maximae sint tibi grates, Venerabilis Frater, qui diserta' (CodeRabbit, PR #83, second review). The description is the act's heading alone (l. 4, 'Quam Pius PP. X habuit ad iuvenes catholicos Poloniae (i).'), without the address the scan ran on into (PR #83, third review).",
  },
  "ASS:39:28": {
    pdfPage: 28,
    pope: "Pius X", category: "ALLOCUTIO", date: "1906-01-18",
    opening: "I sentimenti, che Voi, Venerabile Fratello, mi avete",
    description: "Pii PP. X ad Patriarcham Ciliciae Armenorum, de unione Ecclesiae Orientalis cum Latina pro viribus fovenda.",
    evidence: "ASS 39 (1906) 28, ass-39-1906.txt (form-feed page 28), read 2026-12-26: l. 36 '(i) In Audientia diei 18 Ianuarii 1906 Summus Pontifex respondit sermoni' -- 18 January 1906. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`); the act's date stands in the volume's narrative or footnote, not in the heading, so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date.",
  },
  "ASS:39:30": {
    pdfPage: 30,
    pope: "Pius X", category: "ALLOCUTIO", date: "1906-02-21",
    opening: "Gravissimum apostolici muneris officium impleturi, vos hodierno die",
    description: "SS. D. N. Pii div. prov. PP. X habita in Consistorio die XXI Februarii anno MDCCCCVI, in qua solemniter da­ mnatur lex separationis inter Ecclesiam et Statum in Gal­ lus sancita.",
    evidence: "ASS 39 (1906) 30, ass-39-1906.txt (form-feed page 30), read 2026-12-26: ll. 5-6 'SS. D. N. Pii div. prov. PP. X habita in Consistorio die / XXI Februarii anno MDCCCCVI' -- 21 February 1906. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`), but the heading sets the date in a form HEADING_DATE_RE does not read (a capital-Roman day or year, `Kal.`, or the date on a line of its own), so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date (the precedent of `ASS:1:193`).",
  },
  "ASS:40:266": {
    pdfPage: 266,
    pope: "Pius X", category: "ALLOCUTIO", date: "1907-04-17",
    opening: "Accogliamo colla più viva compiacenza i sentimenti di",
    description: "Quam Pius PP. X habuit ad noviter creatos Cardinales die 17 Aprilis 1907, contra neo-reformismum religiosum.",
    evidence: "ASS 40 (1907) 266, ass-40-1907.txt (form-feed page 266), read 2026-12-26: ll. 23-24 'Quam Pius PP. X habuit ad noviter creatos Cardinales die / 17 Aprilis 1907' -- 17 April 1907 (the date on a line of its own). Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`), but the heading sets the date in a form HEADING_DATE_RE does not read (a capital-Roman day or year, `Kal.`, or the date on a line of its own), so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date (the precedent of `ASS:1:193`).",
  },
  "ASS:41:21": {
    pdfPage: 21,
    pope: "Pius X", category: "ALLOCUTIO", date: "1907-12-16",
    opening: "Relicturus Ecclesiam, quam sanguine suo acquisiverat, ac transiturus",
    description: "Quam Pius X habuit in Consistorio secreto diei 16 Dec. 1907, de mandaci ac insolenti modernistarum superbia.",
    evidence: "ASS 41 (1908) 21, ass-41-1908.txt (form-feed page 21), read 2026-12-26: l. 12 'Quam Pius X habuit in Consistorio secreto diei 16 Dec. 1907,' -- 16 December 1907 (`Dec.` abbreviated). Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`), but the heading sets the date in a form HEADING_DATE_RE does not read (a capital-Roman day or year, `Kal.`, or the date on a line of its own), so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date (the precedent of `ASS:1:193`).",
  },
  "ASS:41:31": {
    pdfPage: 31,
    pope: "Pius X", category: "ALLOCUTIO", date: "1907-12-18",
    opening: "Vi ringrazio, Signor Cardinale, dei sentimenti di devozione",
    description: "Pii PP. X die 18 Dec. 1907 habita ad novos Cardinales.",
    evidence: "ASS 41 (1908) 31, ass-41-1908.txt (form-feed page 31), read 2026-12-26: l. 38 'Pii PP. X die 18 Dec. 1907 habita ad novos Cardinales.' -- 18 December 1907 (`Dec.` abbreviated). Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`), but the heading sets the date in a form HEADING_DATE_RE does not read (a capital-Roman day or year, `Kal.`, or the date on a line of its own), so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date (the precedent of `ASS:1:193`).",
  },
  "ASS:41:622": {
    pdfPage: 622,
    pope: "Pius X", category: "ALLOCUTIO", date: "1908-09-07",
    opening: "L'emozione che, voi Monsignore Arcivescovo, provate con i",
    description: "A Pio X die 7 Sept. 1908 habita ad peregrinos Galliae.",
    evidence: "ASS 41 (1908) 622, ass-41-1908.txt (form-feed page 622), read 2026-12-26: l. 5 'A Pio X die 7 Sept. 1908 habita ad peregrinos Galliae.' -- 7 September 1908 (`Sept.` abbreviated). Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`), but the heading sets the date in a form HEADING_DATE_RE does not read (a capital-Roman day or year, `Kal.`, or the date on a line of its own), so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date (the precedent of `ASS:1:193`).",
  },
  "ASS:36:273": {
    pdfPage: 273,
    pope: "Pius X", category: "ALLOCUTIO", date: "1903-11-30",
    opening: "Volentieri benedico la Società di S. Girolamo per",
    description: "Pii PP. X ad Societatem S. Hieronymi pro Sanctorum Evangeliorum diffusione. (1)",
    evidence: "ASS 36 (1903) 273, ass-36-1903.txt (form-feed page 273), read 2026-12-26: ll. 24-25, the footnote on the society, 'Pontificatum, benemeritam Societatem laudavit atque approbavit ; die vero 30 No- / vembris 1903 dignatus est in Sua Audientia admittere socios in Urbe residentes:' -- 30 November 1903; vatican.va agrees ('Alla Società di S. Girolamo per la diffusione dei santi Vangeli', 30 novembre 1903, https://www.vatican.va/content/pius-x/it/speeches/documents/hf_p-x_spe_19031130_societa-san-girolamo.html, read 2026-12-26). Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`); the act's date stands in the volume's narrative or footnote, not in the heading, so the scanned entry carries `????-??-??`; the row is a replacement, the scan's pope, category, description and opening kept, and supplies the date.",
  },
  "ASS:36:268": {
    pdfPage: 268,
    pope: "Pius X", category: "ALLOCUTIO", date: "1903-09-28",
    opening: "Vi sono estremamente riconoscente dei sentimenti di obbedienza,",
    description: "A Pio PP. X habita ad Pontificium Seminarium Gallicum de Urbe. (1)",
    evidence: "ASS 36 (1903) 268, ass-36-1903.txt (form-feed page 268), read 2026-12-26: ll. 26-27 'ALLOCUTIO / A Pio PP. X habita ad Pontificium Seminarium Gallicum de Urbe. (1)'; the footnote (ll. 34-39) gives the seminary's history only ('iam inde ab anno 1855 inchoatum fuit', 'die 14 Iulii a. 1859 per Bullam « In sublimi »'), no date for the act. vatican.va dates it: 'Ai sacerdoti del Pontificio Seminario Francese', 28 settembre 1903 (https://www.vatican.va/content/pius-x/it/speeches/documents/hf_p-x_spe_19030928_pontificio-seminario-francese.html, read 2026-12-26) -- 28 September 1903.  A date only vatican.va gives (the precedent of 1919:111 and 1945:33), listed in issue #81 part 2 for the owner to confirm. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`) and finds no date; the row is a replacement, the scan's pope, category and description kept, and supplies vatican.va's date. The opening is the act's own words after the salutation, not the scan's: l. 29 'Sacerdoti e chierici dilettissimi,' is the salutation on a line of its own, as `Venerabili fratelli,` at ASS 37 p. 433, and the act opens at l. 30 '« Vi sono estremamente riconoscente dei sentimenti di ob- / bedienza' (the same-kind sweep of PR #83's second review).",
  },
  "ASS:37:677": {
    pdfPage: 677,
    pope: "Pius X", category: "ALLOCUTIO", date: "1905-06-04",
    opening: "Dopo avere innalzato un inno di lode e",
    description: "Quam Pius PP. X occasione XVI Conventus Internationalis Eucharistici habuit circa salutares Eucharistiae effectus (i).",
    evidence: "ASS 37 (1904) 677, ass-37-1904.txt (form-feed page 677), read 2026-12-26: ll. 36-37 '(i) Hic Conventus solemniter celebratus fuit Romae a die i ad 7 Iu- / nii 1905 (N. R.).' -- the congress's days, not the act's. vatican.va dates it: 'Ai partecipanti al XVI Congresso internazionale eucaristico', 4 giugno 1905 (https://www.vatican.va/content/pius-x/it/speeches/documents/hf_p-x_spe_19050604_congresso-eucaristico.html, read 2026-12-26) -- 4 June 1905, within the congress's days.  A date only vatican.va gives (the precedent of 1919:111 and 1945:33), listed in issue #81 part 2 for the owner to confirm. Why the row stands: the scan reads the act at this page from its heading (`anchor: 'heading'`) and finds no date; the row is a replacement, the scan's pope and category kept, and supplies vatican.va's date. The opening is the act's own words, not the scan's, which read the editorial footnote (l. 36 '(i) Hic Conventus solemniter celebratus fuit Romae a die i ad 7 Iu-'): the act opens at l. 6 'Dopo avere innalzato un inno di lode e di ringrazia-' (CodeRabbit, PR #83, second review). The description is the act's heading alone (ll. 4-5, 'Quam Pius PP. X occasione XVI Conventus Internationalis Eucharistici habuit circa salutares Eucharistiae effectus (i).'), without the address the scan ran on into (PR #83, third review).",
  },
  "ASS:37:150": {
    pdfPage: 150,
    pope: "Pius X", category: "ALLOCUTIO", date: "1904-09-08",
    opening: "Soyez les bienvenus, très chers fils, qui venez,",
    description: "Quam Pius PP. X habuit ad peregrinos operarios Galliae, prosperitatem et gloriam nationis Gallicae adseribens eius­ dem fidelitati ac devotioni erga Ecclesiam catholicam (i).",
    evidence: "ASS 37 (1904) 150, ass-37-1904.txt (form-feed page 150), read 2026-12-26: l. 17 'habitis die 8 septembris igo4 ab Exmo ac Revmo D. Germain, Archiepiscopo' (the footnote: the address answers the speeches made on 8 September 1904; the OCR's `igo4` for 1904) -- the store's 8 September 1904, where vatican.va dates the address ('Soyez les bienvenus') 9 settembre 1904.  The entry is held all the same (ACTA_HOLDS), the date being disputed: issue #81 part 1 (owner, 2026-12-26). Why the row stands: the scan finds no date at the heading (`anchor: 'heading'`, `????-??-??`); the row is a replacement, the scan's pope, category, description and opening kept, so that the hold names the dispute.",
  },
  "ASS:37:154": {
    pdfPage: 154,
    pope: "Pius X", category: "ALLOCUTIO", date: "1904-09-11",
    opening: "Chaque fois que les auteurs des Livres inspirés",
    description: "Pii PP. X ad Gallicam Societatem iuvenum de « Sillon », eo­ rum in fide et in opere fortitudinem commendantis (i).",
    evidence: "ASS 37 (1904) 154, ass-37-1904.txt (form-feed page 154), read 2026-12-26: l. 27 '(i) Sanctitas Sua die n septembris igo4 infra relata Allocutione respon-' (the OCR's `n` for a day, 11 read with the evidence of 2026-12-26 as likeliest, `igo4` for 1904) -- the store's day is unclear, and vatican.va dates the address ('Al movimento Le Sillon') 2 settembre 1904.  The entry is held all the same (ACTA_HOLDS), the date being disputed: issue #81 part 1 (owner, 2026-12-26). Why the row stands: the scan finds no date at the heading (`anchor: 'heading'`, `????-??-??`); the row is a replacement, the scan's pope, category, description and opening kept, so that the hold names the dispute.",
  },
  "ASS:40:667": {
    pdfPage: 667,
    pope: "Pius X", category: "ALLOCUTIO", date: "1907-10-07",
    opening: "Sono veramente lieto dei sentimenti, che in nome",
    description: "Pii PP. X ad Legationem extraordinariam Abyssiniae (i).",
    evidence: "ASS 40 (1907) 667, ass-40-1907.txt (form-feed page 667), read 2026-12-26: l. 30 'ALLOCUTIO', l. 36 '(1) En nobilis sermo quem die 7 Octobris 1907 Legatus extraordinarius' -- the footnote dates the legate's speech that the pope answered, 7 October 1907; vatican.va dates the address ('Alla legazione straordinaria d'Abissinia') 8 ottobre 1907.  The entry is held all the same (ACTA_HOLDS), the date being disputed: issue #81 part 1 (owner, 2026-12-26). Why the row stands: the scan finds no date at the heading (`anchor: 'heading'`, `????-??-??`); the row is a replacement, the scan's pope, category, description and opening kept, so that the hold names the dispute.",
  },
};

export interface AssPageOffset {
  /** The PDF page range the offset holds over (inclusive), the store text's own page numbers. */
  from: number;
  to: number;
  /** The printed page minus the PDF page, over the range. */
  delta: number;
  /** The pages read to establish the range's bounds, quoted, and where. */
  evidence: string;
}

/**
 * The one genuine page offset the whole-series survey found (2c-ii Task 6, fix round 1):
 * ASS 7 (1872) skips printed pp. 496-497 in the scan, so PDF pp. 496-547 print two more
 * than the PDF page reads and `headerAgreesASS`'s relaxation, which reads a clean
 * digit-for-digit misread as OCR noise, would otherwise admit every one of them -- exactly
 * the guard `header-mismatch` exists to keep. Consulted by the ASS header check
 * (`assPageOffset`, ass.ts): inside a listed range the relaxation does not apply, and the
 * page is refused as `headerAgrees` alone refuses it. Keyed by volume; a volume may have
 * more than one range if a later survey finds one, so the value is an array.
 */
export const ASS_PAGE_OFFSETS: Readonly<Record<number, readonly AssPageOffset[]>> = {
  7: [{
    from: 496, to: 547, delta: 2,
    evidence: "ASS 7 (1872), ass-07-1872.txt (read 2026-09-23). PDF p. 495 prints '495' (correct, the last page "
      + "before the offset), PDF p. 496 prints '498 Litterae Apostolicae' (the offset begins: printed pp. 496-497 "
      + "are absent from the scan), and the +2 delta holds unbroken to PDF p. 547, which prints '549'; PDF p. 548 "
      + "prints '548' again (correct, the offset ends). The range sits inside the scanned body -- the volume's "
      + "summa begins at PDF p. 751 -- but no act opens in it today (its defects there are all `no-heading`), so "
      + "nothing downstream has yet recorded a page from inside it.",
  }],
};

/** The key of ACTA_INDEX_CORRECTIONS and ACTA_HOLDS: `{year}:{page}` for the AAS (the volume year and first page the index cites); `ASS:{volume}:{page}` for the ASS, whose volumes 2 and 3 share a year. */
export const curationKey = (e: { series?: string; volume?: number; year: number; page: number }): string =>
  e.series === 'ASS' ? `ASS:${e.volume}:${e.page}` : `${e.year}:${e.page}`;

export interface SharedPage {
  /** The documents the page opens, by id. */
  documentIds: readonly string[];
  /** Where in the volume the page was read, and what it prints. */
  evidence: string;
}

/**
 * Pages of the *Acta* that open more than one act (acta volumes spec, sample report
 * §2): invariant 25 reads "one page opens one act", which holds for every act long
 * enough to fill a page and fails for two short apostolic letters set one after the
 * other. Keyed `AAS:{volume}[-{part}]:{page}`; the validator exempts exactly the listed
 * documents from rule 25 on that page, and any other document citing it still fails.
 * Every row quotes the page as the volume prints it -- never an inference from the index.
 */
export const ACTA_SHARED_PAGES: Readonly<Record<string, SharedPage>> = {
  'AAS:70:150': {
    documentIds: ['mag:paulus-vi/sacra-illa-1978', 'mag:paulus-vi/quoniam-beatissima-1978'],
    evidence: 'AAS 70 (1978) p. 150 (PDF page 150 of AAS-70-1978-ocr.pdf, read 2026-09-13) prints two '
      + "apostolic letters under one running header: 'Ad perpetuam rei memoriam. — Sacra illa aedes, "
      + "quae, Beatae Ma-' (9 January 1978, the parish church of Nicaea a minor basilica) and, lower on "
      + "the same page, 'Ad perpetuam rei memoriam. — Quoniam beatissima Deipara Virgo' (11 January 1978, "
      + 'Our Lady of Monte Berico patron of Vicenza). The chronological index cites both at 150 '
      + '(`1978 Ian. 9 Sacra illa … 150`, `1978 Ian. 11 Quoniam beatissima … 150`).',
  },
  // Phase 2b-ii-a (AAS 24-49): the volumes of the 1930s and 1950s set two short letters on
  // one page as a matter of course, numbered I and II under one heading. Every page below
  // was read in the volume PDF on 2026-09-13; a page two entries cite that the volume
  // does not print two acts on (an OCR misreading of the page number) is held by the
  // creator instead (create.ts, `page-shared`) and listed in the report.
  'AAS:24:39': {
    documentIds: ['mag:pius-xi/constitutione-apostolica-1931', 'mag:pius-xi/apostolicum-munus-1931'],
    evidence: "AAS 24 (1932) p. 39 (PDF page 39 of AAS-24-1932-ocr.pdf) is headed 'LITTERAE APOSTOLICAE' and prints "
      + "'I / PRAEFECTURAE APOSTOLICAE DE SINU NOMEN FIT A SANCTO GEORGIO / PIUS PP. XI / Ad futuram rei memoriam. — "
      + "Constitutione Apostolica Nostra, die XII mensis Iunii an. MDCCCCXXIV data …' (dated 'die XII mensis Ianuarii an. "
      + "MDCCCCXXXI') and, lower on the same page, 'II / SEPARATO TERRITORIO E VICARIATU APOSTOLICO CAMERONENSI NOVA "
      + "ERIGITUR PRAEFECTURA APOSTOLICA DE DOUALA / PIUS PP. XI / Ad futuram rei memoriam. — Apostolicum munus, quod in "
      + "terris gerimus …'. The index cites both at 39 (`1931 Ian. 12 Constitutione Apostolica … 39`, `» Martii 31 "
      + 'Apostolicum munus … 39`).',
  },
  'AAS:26:19': {
    documentIds: ['mag:pius-xi/quum-perlibenter-1933', 'mag:pius-xi/nobilissima-cui-praesides-1933'],
    evidence: "AAS 26 (1934) p. 19 (PDF page 19 of AAS-26-1934-ocr.pdf) carries the end of the letter 'I / AD EMUM P. D. "
      + "MICHAELEM EPISCOPUM TUSCULANUM S. R. E. CARDINALEM LEGA … / Quum perlibenter cognoverimus …' (begun on p. 18 under "
      + "'EPISTOLAE', dated 'die XIV mensis Septembris, anno MDCCCCXXXIII') and, at its foot, 'II / AD EMUM P. D. CAROLUM "
      + "DALMATIUM TIT. S. EUSEBII S. R. E. PRESB. CARD. MINORETTI, ARCHIEPISCOPUM IANUENSEM … / PIUS PP. XI / Dilecte fili "
      + "Noster, salutem et apostolicam Benedictionem. — Nobilissima, cui praesides, Ecclesia …'. The index cites both at 19 "
      + '(`1933 Sept. 14 Quum perlibenter … 19`, `» Nov. 1 Nobilissima, cui praesides … 19`): the first letter opens on '
      + 'p. 18 in the volume and the index cites its last page, which the second opens on.',
  },
  'AAS:28:102': {
    documentIds: ['mag:pius-xi/cum-in-republica-estoniensi-1933', 'mag:pius-xi/cum-aterradensis-1933'],
    evidence: "AAS 28 (1936) p. 102 (PDF page 102 of AAS-28-1936-ocr.pdf) is headed 'LITTERAE APOSTOLICAE' and prints "
      + "'I / IN REPUBLICA ESTONIENSI NUNTIATURA APOSTOLICA CONSTITUITUR / PIUS PP. XI / Ad perpetuam rei memoriam. — Cum in "
      + "Republica Estoniensi …' (dated 'die XI m. Septembris, an. MCMXXXIII') and, lower on the same page, 'II / S. RAPHAËL "
      + "ARCHANGELUS DIOECESIS ATERRADENSIS PATRONUS COELESTIS DECLARATUR / PIUS PP. XI / Ad perpetuam rei memoriam. — Cum "
      + "Aterradensis dioecesis in Brasilia …'. The index cites both at 102 (`1933 Sept. 11 Cum in República Estoniensi … 102`, "
      + '`» » 29 Cum Aterradensis … 102`).',
  },
  'AAS:45:91': {
    documentIds: ['mag:pius-xii/quinto-ac-vicesimo-1952', 'mag:pius-xii/peculiari-animi-1952'],
    evidence: "AAS 45 (1953) p. 91 (PDF page 91 of AAS-45-1953-ocr.pdf) is headed 'EPISTULAE' and prints 'I / AD EMUM P. D. "
      + "PETRUM TIT. SANCTAE MARIAE TRANS TIBERIM S. R. E. PRESB. CARDINALEM SEGURA Y SAENZ … / PIUS PP. XII / Dilecte Fili "
      + "Noster, salutem et Apostolicam Benedictionem — Quinto ac vicesimo exeunte anno …' (dated 'die VI mensis Decembris, "
      + "anno MDCCCCLII') and, lower on the same page, 'II / AD EMUM P. D. NORMANNUM THOMAM TIT. SANCTORUM QUATTUOR "
      + "CORONATORUM S. R. E. PRESB. CARDINALEM GILROY, ARCHIEPISCOPUM SYDNEYENSEM … / PIUS PP. XII / … Peculiari animi "
      + "delectatione accepimus …'. The index cites both at 91 (`1952 Dec. 6 Quinto ac vicesimo … 91`, `» » 8 Peculiari animi … 91`).",
  },
  // Phase 2b-ii-b (AAS 51-69): Paul VI's apostolic letters of 1973-1977, two to a page,
  // numbered under one heading. Every page below was read in the volume PDF on 2026-09-13.
  'AAS:65:237': {
    documentIds: ['mag:paulus-vi/quoniam-universae-1973', 'mag:paulus-vi/quam-ardens-1973'],
    evidence: "AAS 65 (1973) p. 237 (PDF page 237 of AAS-65-1973-ocr.pdf) prints 'IV / Nuntiatura Apostolica in Australia conditur. / PAULUS PP. VI / "
      + "Ad perpetuam rei memoriam. — Quoniam universae Ecclesiae regendae …' (dated 'die v mensis Martii, anno MDCCCCLXXIII') and, lower on the "
      + "same page, 'V / Beata Maria Virgo Perdolens patrona Congregationis Passionis Iesu Christi declaratur. / PAULUS PP. VI / Ad perpetuam rei "
      + "memoriam. — Quam ardens usque fuerit …'. The index cites both at 237 (`1973 Mart. 5 Quoniam universae … 237`, `» » 8 Quam ardens … 237`).",
  },
  'AAS:68:256': {
    documentIds: ['mag:paulus-vi/summae-ac-paene-1975', 'mag:paulus-vi/verba-domini-1975'],
    evidence: "AAS 68 (1976) p. 256 (PDF page 256 of AAS-68-1976-ocr.pdf) carries the end of the letter beatifying Giovanna Francesca Michelotti "
      + "(begun on p. 254 under 'V', dated 'die i mensis Novembris, anno MDCCCCLXXV, Pontificatus Nostri tertio decimo') and, at its foot, 'VI / "
      + "Venerabilis Dei Famulus Gaspar Bertoni, sacerdos et legifer pater Congregationis a Sacris Stigmatibus D.N.I.Ch., Beatorum Caelitum honoribus "
      + "decoratur. / PAULUS PP. VI / Ad perpetuam rei memoriam. — Verba Domini in Evangelio locuti …'. The index cites both at 256 (`» » » Summae ac "
      + 'paene … 256`, `» » » Verba Domini … 256`): the first letter opens earlier in the volume and the index cites its last page, which the second opens on.',
  },
  'AAS:68:400': {
    documentIds: ['mag:paulus-vi/usu-iamdudum-1976', 'mag:paulus-vi/peculiare-et-assiduum-1976'],
    evidence: "AAS 68 (1976) p. 400 (PDF page 400 of AAS-68-1976-ocr.pdf) prints 'III / Nuntiatura Apostolica in Nigeria constituitur. / PAULUS PP. VI / "
      + "Ad perpetuam rei memoriam. — Usu iam dudum est comprobatum …' (dated 'die XXIX mensis Aprilis, anno MCMLXXVI') and, lower on the same page, "
      + "'IV / Beata Maria Virgo sub titulo Matris Divini Pastoris principalis confirmatur apud Deum Patrona dioecesis S. Caroli in Venetiola. / PAULUS "
      + "PP. VI / Ad perpetuam rei memoriam. — Peculiarem et assiduum considerantes cultum …'. The index cites both at 400 (`» Apr. 29 Usu iamdudum … "
      + '400`, `» Maii 26 Peculiare et assiduum … 400`), the incipits as it spells them.',
  },
  'AAS:69:252': {
    documentIds: ['mag:paulus-vi/quo-expeditius-1976', 'mag:paulus-vi/omnia-et-in-omnibus-1976'],
    evidence: "AAS 69 (1977) p. 252 (PDF page 252 of AAS-69-1977-ocr.pdf) is headed 'LITTERAE APOSTOLICAE' and prints 'I / In Republica Capitis Viridis "
      + "Nuntiatura Apostolica conditur. / PAULUS PP. VI / Ad perpetuam rei memoriam. — Quo expeditius regimini provideatur …' (dated 'die xiii mensis "
      + "Maii, anno MCMLXXVI') and, lower on the same page, 'II / Beatae Caelitis honores tribuuntur Venerabili Servae Dei Mariae a Iesu López de Rivas "
      + "Carmelitidi Excalceatae. / PAULUS PP. VI / Ad perpetuam rei memoriam. — « Omnia et in omnibus Christus » (Col. 3, 11) …'. The index cites both "
      + 'at 252 (`1976 Maii 13 Quo expeditius … 252`, `» Nov. 14 Omnia et in omnibus … 252`).',
  },
  'AAS:69:198': {
    documentIds: ['mag:paulus-vi/vehementi-flagrantes-1977', 'mag:paulus-vi/quam-altas-1977'],
    evidence: "AAS 69 (1977) p. 198 (PDF page 198 of AAS-69-1977-ocr.pdf) is headed 'LITTERAE APOSTOLICAE' and prints 'I / In Republica Populari "
      + "Congensi Nuntiatura Apostolica constituitur. / PAULUS PP. VI / Ad perpetuam rei memoriam. — Vehementi flagrantes amore …' (dated 'die XXXI "
      + "mensis Ianuarii, anno MCMLXXVII') and, lower on the same page, 'II / Beata Maria Virgo sub titulo Dominae Nostrae a Salute principalis dioecesis "
      + "Legazpiensis Patrona constituitur ac declaratur. / PAULUS PP. VI / Ad perpetuam rei memoriam. — Quam altas radices …'. The index cites both at "
      + '198 (`1977 Ian. 31 Vehementi flagrantes … 198`, `» Febr. 7 Quam altas … 198`).',
  },
  // Two pages of the era that open two acts the shelves *both* hold: the matcher cites
  // each shelf record at the page the index gives it, and invariant 25 admits the pair.
  'AAS:60:10': {
    documentIds: ['mag:paulus-vi/quantum-utilitatis-1967-08-19', 'mag:paulus-vi/recte-asseverat-1967'],
    evidence: "AAS 60 (1968) p. 10 (PDF page 10 of AAS-60-1968-ocr.pdf, read 2026-09-13) prints 'V / Nuntiatura Apostolica in Regno Lesothiano "
      + "erigitur / PAULUS PP. VI / Ad perpetuam rei memoriam. — Quantum utilitatis e publicis officiorum rationibus …' (dated 'die xix mensis "
      + "Augusti, anno MCMLXVII') and, lower on the same page, 'VI / Titulo ac privilegiis Basilicae Minoris ecclesia S. Udalrici in oppido "
      + "« Kreuzungen » sita, dioecesis Basileensis, honestatur. / PAULUS PP. VI / Ad perpetuam rei memoriam. — Recte asseverat Sanctus Augustinus "
      + "…'. The index cites both at 10 (`1967 Aug. 19 Quantum utilitatis … 10`, `» » 21 Recte asseverat … 10`); both are on the apost_letters shelf.",
  },
  'AAS:64:471': {
    documentIds: ['mag:paulus-vi/cum-sit-1972', 'mag:paulus-vi/quantopere-aestimanda-1972'],
    evidence: "AAS 64 (1972) p. 471 (PDF page 471 of AAS-64-1972-ocr.pdf, read 2026-09-13) prints 'II / Nuntiatura Apostolica Reipublicae "
      + "Algeriensis constituitur. / PAULUS PP. VI / Ad perpetuam rei memoriam. — Cum sit e maioribus apostolici officii Nostri munus …' (dated "
      + "'die xiii mensis Aprilis, anno MDCCCCLXXII') and, lower on the same page, 'III / In Republica Tunetana Apostolica Nuntiatura constituitur, "
      + "cuius sedes in urbe Icosio seu Alger, ut gallica lingua, collocatur. / PAULUS PP. VI / Ad perpetuam rei memoriam. — Quantopere aestimanda "
      + "ac facienda sit amicitia …'. The index cites both at 471 (`» Apr. 13 Cum sit … 471`, `» » » Quantopere aestimanda … 471`); both are on the "
      + 'apost_letters shelf.',
  },
  // Phase 2b-ii-c (AAS 71-94): John Paul II's apostolic letters, which the volumes set two
  // to a page as a matter of course -- a nunciature erected and a basilica raised, a
  // patroness confirmed and a beatification -- and which his apost_letters shelf carries
  // both of: eighteen pages of matched pairs, each read in the volume PDF on 2026-09-13
  // (the second act's dating formula stands on the page after). Two more pages the index
  // gives two matched acts (AAS 76 (1984) 946 and AAS 82 (1990) 43) print one -- the OCR's
  // 946 for Cabinda's 947, the index's 43 for *Fidelem populum*'s 42 -- and are withheld by
  // the join (match.ts, `sharedPages`) for a curated page correction this phase does not
  // attempt.
  'AAS:71:920': {
    documentIds: ['mag:ioannes-paulus-ii/pro-nostro-1979', 'mag:ioannes-paulus-ii/qui-a-pueris-1979'],
    evidence: "AAS 71 (1979) p. 920 (PDF page 920 of AAS-71-1979-ocr.pdf, read 2026-09-13) prints 'V / Regiones Civitatis Beninensis et "
      + "Toganae seiunguntur ab Apostolica Nuntiatura Abidianensi et ad Accraè'nsem adiciuntur. / IOANNES PAULUS PP. II / Ad "
      + "perpetuam rei memoriam. — Pro Nostro munere Patris et Pastoris universae Ecclesiae, intenti quidem ad singulas etiam…' "
      + "(dated 'Datum Romae, apud Sanctum Petrum, sub anulo Piscatoris, die n mensis Maii, anno MCMLXXIX, Pontificatus Nostri "
      + "primo.') and, lower on the same page, 'VI / Christi Mater sub titulo « Immaculatum Cor Beatae Mariae Virginis » Patrona "
      + "dioecesis Sinceleiensis confirmatur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — Qui a pueris, ac fere ab ipsa "
      + "nativitate sincero ac tenero amore in beatissimam Virginem…'. The index cites both at 920; both are on the apost_letters "
      + "shelf.",
  },
  'AAS:71:975': {
    documentIds: ['mag:ioannes-paulus-ii/cum-cathedrale-1979', 'mag:ioannes-paulus-ii/innumera-fere-1979'],
    evidence: "AAS 71 (1979) p. 975 (PDF page 975 of AAS-71-1979-ocr.pdf, read 2026-09-13) prints 'IV / Templum cathedrale dioecesis "
      + "Galvestoniensis-Houstoniensis ad gradum Basilicae Minoris evehitur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — "
      + "Cum cathedrale dioecesis Galvestoniensis-Houstoniensis templum ut ad Basilicae Minoris g…' (dated 'Datum Romae, apud S. "
      + "Petrum, sub anulo Piscatoris, die II mensis Augusti, anno MCMLXXIX, Pontificatus Nostri primo.') and, lower on the same "
      + "page, 'V / Sacra aedes in dioecesi S. Marci Argentanensis Beatae Mariae Virginis Nativitati dicata, quae vulgari sermone « "
      + "Maria Santissima del Pettoruto » cognominatur, ad gradum et dignitatem Basilicae Minoris evehitur. / IOANNES PAULUS PP. II / "
      + "Ad perpetuam rei memoriam. — Innúmera fere sunt templa a populo Christiano toto terrarum orbe per labentem saeculorum…'. The "
      + "index cites both at 975; both are on the apost_letters shelf.",
  },
  'AAS:72:384': {
    documentIds: ['mag:ioannes-paulus-ii/beatam-ac-semper-episcopo-plocensi-1980', 'mag:ioannes-paulus-ii/amor-noster-1980'],
    evidence: "AAS 72 (1980) p. 384 (PDF page 384 of AAS-72-1980-ocr.pdf, read 2026-09-13) prints 'III / Episcopo Plocensi conceditur ut "
      + "possit imaginem B. M. V. coronare pretioso diademate, in loco Sierpe, in finibus suae ipsius dioecesis veneratam. / IOANNES "
      + "PAULUS PP. II / Ad perpetuam rei memoriam. — Beatam ac semper Virginem Mariam, Christi Matrem sanctissimam, eandemque "
      + "hominum decus a…' (dated 'Datum Romae, apud S. Petrum, sub Anulo Piscatoris, die xxv mensis Aprilis, anno MDCCCCLXXX, "
      + "Pontificatus Nostri altero.') and, lower on the same page, 'IV / In loco Niepokalanów, qui est in Polonia, templum B. M. V. "
      + "Immaculatae, Mediatricis omnium gratiarum, ad dignitatem Basilicae Minoris evehitur. / IOANNES PAULUS PP. II / Ad perpetuam "
      + "rei memoriam. — Amor Noster in beatissimam Virginem Mariam, Christi Matrem, tam in pectore regnat et tam…'. The index cites "
      + "both at 384; both are on the apost_letters shelf.",
  },
  'AAS:72:592': {
    documentIds: ['mag:ioannes-paulus-ii/vigilem-curam-1980', 'mag:ioannes-paulus-ii/ecclesia-sancta-1980'],
    evidence: "AAS 72 (1980) p. 592 (PDF page 592 of AAS-72-1980-ocr.pdf, read 2026-09-13) prints 'IV / In Republica Maliana Nuntiatura "
      + "Apostolica constituitur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — Vigilem curam agentes de Christi Ecclesia, "
      + "quae divino mandato omnes populos invitat ad Ev…' (dated 'Datum Romae, apud Sanctum Petrum, sub anulo Piscatoris, die III "
      + "mensis Iunii, anno MCMLXXX, Pontificatus Nostri secundo.') and, lower on the same page, 'V / Templum S. Hyacinthi de "
      + "Yaguachi, in archidioecesi Guayaquilensi, ad dignitatem Basilicae Minoris evehitur. / IOANNES PAULUS PP. II / Ad perpetuam "
      + "rei memoriam. — Ecclesia sancta catholica, a primaeva sui aetate, cultum Sanctorum non modo non reprehen…'. The index cites "
      + "both at 592; both are on the apost_letters shelf.",
  },
  'AAS:73:477': {
    documentIds: ['mag:ioannes-paulus-ii/quandoquidem-publicae-1980', 'mag:ioannes-paulus-ii/in-variis-vitae-1980'],
    evidence: "AAS 73 (1981) p. 477 (PDF page 477 of AAS-73-1981-ocr.pdf, read 2026-09-13) prints 'I / In Re publica Zimbabuae constituitur "
      + "Apostolica Nuntiatura. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — Quandoquidem publicae nuper necessitudinis "
      + "ratione inter Apostolicam Sedem et Civitatem…' (dated 'Datum Romae, apud Sanctum Petrum, sub anulo Piscatoris, die xxvii "
      + "mensis Iunii anno MCMLXXX, Pontificatus Nostri secundo.') and, lower on the same page, 'II / Venerabili Servo Dei Aloisio "
      + "Orione Beatorum honores decernuntur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — « In variis vitae generibus et "
      + "officiis una sanctitas excolitur ab omnibus, qui a Spiritu…'. The index cites both at 477; both are on the apost_letters "
      + "shelf.",
  },
  'AAS:75-I:877': {
    documentIds: ['mag:ioannes-paulus-ii/magnopere-curae-1982', 'mag:ioannes-paulus-ii/quantum-denique-suetiae-natione-1982'],
    evidence: "AAS 75-I (1983) p. 877 (PDF page 877 of AAS-75-1983-I-ocr.pdf, read 2026-09-13) prints 'III / In Norvegia Nuntiatura "
      + "Apostolica constituitur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — Magnopere curae est Nobis ad effectum "
      + "consilia adducere, quibus putamus commune religionis…' (dated 'Datum, apud Sanctum Petrum, sub anulo Piscatoris, die i "
      + "mensis Augusti, anno Domini MCMLXXXII, Pontificatus Nosfri quarto.') and, lower on the same page, 'IV / In Suetiae natione "
      + "Apostolica constituitur Nuntiatura. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — Quantum denique pacis optatae ac "
      + "prosperitatis, quanta insuper ipsius progressionis social…'. The index cites both at 877; both are on the apost_letters "
      + "shelf.",
  },
  'AAS:75-I:17': {
    documentIds: ['mag:ioannes-paulus-ii/quecumque-domus-1982', 'mag:ioannes-paulus-ii/quantum-denique-santa-rita-de-cascia-1982'],
    evidence: "AAS 75-I (1983) p. 17 (PDF page 17 of AAS-75-1983-I-ocr.pdf, read 2026-09-13) prints 'II / In Italia templum cathedrale "
      + "Calliense, Beatae Mariae Virgini in caelum Assumptae sacrum, ad honorem Basilicae Minoris evehitur. / IOANNES PAULUS PP. II "
      + "/ Ad perpetuam rei memoriam. — Quaecumque Domus Dei decorem Nobis augere videntur, ea libenti animo studemus comparare. Q…' "
      + "(dated 'Datum Romae, apud Sanctum Petrum, sub anulo Piscatoris, die XXIV mensis Septembris, anno MCMLXXXII, Pontificatus "
      + "Nostri quarto.') and, lower on the same page, 'III / Sancta Rita de Cascia oppidi ac municipii « Viçosa », intra fines "
      + "archidioecesis Marianensis in Brasilia, Patrona principalis confirmatur. / IOANNES PAULUS PP. II / Ad perpetuam rei "
      + "memoriam. — Quantum denique cultus Sanctae Ritae de Cascia contulerit Christifidelium pietati inflamma…'. The index cites "
      + "both at 17; both are on the apost_letters shelf.",
  },
  'AAS:77:931': {
    documentIds: ['mag:ioannes-paulus-ii/qui-dei-consilio-1983', 'mag:ioannes-paulus-ii/sacerdotalis-usquequaque-1984'],
    evidence: "AAS 77 (1985) p. 931 (PDF page 931 of AAS-77-1985-ocr.pdf, read 2026-09-13) prints 'I / Nuntiatura Apostolica in Regno "
      + "Nepaliae conditur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — Qui Dei consilio universae Ecclesiae praesumus, "
      + "sicut in eius negotiis expediendis usum…' (dated 'Datum Romae, apud Sanctum Petrum, sub anulo Piscatoris, die x mensis "
      + "Septembris, anno MCMLXXXIII, Pontificatus Nostri quinto.') and, lower on the same page, 'II / Venerabili Servo Dei Clementi "
      + "Marchisio honores Beatorum caelitum rite decernuntur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — Sacerdotalis "
      + "usquequaque animi ac studii vitae ac disciplinae exemplaria numquam non conqu…'. The index cites both at 931; both are on "
      + "the apost_letters shelf.",
  },
  'AAS:76:262': {
    documentIds: ['mag:ioannes-paulus-ii/ex-quo-1983', 'mag:ioannes-paulus-ii/ipsum-quo-1983'],
    evidence: "AAS 76 (1984) p. 262 (PDF page 262 of AAS-76-1984-ocr.pdf, read 2026-09-13) prints 'III / Delegationis Apostolicae in "
      + "Malaysia nomen mutatur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — Ipsum quo fungimur munus Christi Ecclesiam "
      + "regendi postulat ut quae sint animarum bono uti…' (dated 'Datum Romae, apud S. Petrum, sub anulo Piscatoris, die VII mensis "
      + "Decembris, anno MCMLXXXIII, Pontificatus Nostri sexto.') and, lower on the same page, 'IV / Delegatio Apostolica Laosiana "
      + "constituitur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — Ex quo Dei consilio beatissimo Petro, Apostolorum "
      + "Principi, in regimen totius Ecclesiae su…'. The index cites both at 262; both are on the apost_letters shelf.",
  },
  'AAS:77:281': {
    documentIds: ['mag:ioannes-paulus-ii/ut-ecclesiae-ipsius-1984', 'mag:ioannes-paulus-ii/inspicienti-cuique-1984'],
    evidence: "AAS 77 (1985) p. 281 (PDF page 281 of AAS-77-1985-ocr.pdf, read 2026-09-13) prints 'II / Nuntiatura Apostolica in Insulis "
      + "Seicellensibus constituitur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — Ut Ecclesiae ipsius, quae Christi "
      + "caritate nullam non prosequitur per orbem gentem, regimi…' (dated 'Datum Romae, apud Sanctum Petrum, sub anulo Piscatoris, "
      + "die xxvii mensis Iulii anno MCMLXXXIV, Pontificatus Nostri sexto.') and, lower on the same page, 'III / B. Virgo Maria sub "
      + "titulo Immaculati Cordis Patrona Angolae confirmatur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — Inspicienti "
      + "cuique tam ortum Christiani nominis quam ipsius progressum haec quinque per su…'. The index cites both at 281; both are on "
      + "the apost_letters shelf.",
  },
  'AAS:83:18': {
    documentIds: ['mag:ioannes-paulus-ii/quo-aptius-1990', 'mag:ioannes-paulus-ii/templum-beatae-mariae-virgini-1990'],
    evidence: "AAS 83 (1991) p. 18 (PDF page 18 of AAS-83-1991-ocr.pdf, read 2026-09-13) prints 'IV / In Republica « Myanmar » nuncupata "
      + "Delegatio Apostolica constituitur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — Quo aptius Evangelizationis operi "
      + "necnon Ecclesiae regimini in Republica « Myanmar » nuncu…' (dated 'Datum Romae, apud Sanctum Petrum, sub anulo Piscatoris, "
      + "die XIII mensis Septembris, anno MCMXC, Pontificatus Nostri duodecimo.') and, lower on the same page, 'V / In « Morbio "
      + "Inferiore », quod oppidum ad dioecesim Luganensem pertinet, templum B.M.V, vulgo « Madonna dei Miracoli » dicatum titulo "
      + "Basilicae Minoris exornatur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — Templum Beatae Mariae Virgini « Madonna "
      + "dei Miracoli » vulgo appellatae dicatum, quod in l…'. The index cites both at 18; both are on the apost_letters shelf.",
  },
  'AAS:92:312': {
    documentIds: ['mag:ioannes-paulus-ii/armeniam-nationem-1992', 'mag:ioannes-paulus-ii/nos-vos-1998'],
    evidence: "AAS 92 (2000) p. 312 (PDF page 312 of AAS-92-2000-ocr.pdf, read 2026-09-13) prints 'III / In Republica Armenia Nuntiatura "
      + "Apostolica conditur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — Armeniam Nationem Romani Pontifices singulari "
      + "prorsus cogitatione curaque per saeculorum…' (dated 'Datum Romae, apud Sanctum Petrum, sub anulo Piscatoris, die xxiv mensis "
      + "Maii, anno MCMXCII, Pontificatus Nostri decimo quarto.') and, lower on the same page, 'IV / Dei Venerabilis Servus, Iosephus "
      + "Antonius Tovini, caelitum Beatorum refertur in fastos. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — « Nos vos me "
      + "elegistis, sed Ego elegi vos et posui vos, ut vos eatis et fructum afferatis,…'. The index cites both at 312; both are on "
      + "the apost_letters shelf.",
  },
  'AAS:85:127': {
    documentIds: ['mag:ioannes-paulus-ii/qui-pro-nostro-1992', 'mag:ioannes-paulus-ii/in-florenti-et-clarissima-1992'],
    evidence: "AAS 85 (1993) p. 127 (PDF page 127 of AAS-85-1993-ocr.pdf, read 2026-09-13) prints 'III / In Foederatis Civitatibus "
      + "Mexicanis conditur Nuntiatura Apostolica. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — Qui pro Nostro munere de "
      + "universa Ecclesia solliciti sumus, etiam in Nuntiaturas in Gentib…' (dated 'Datum Romae, apud Sanctum Petrum, sub anulo "
      + "Piscatoris, die xxi mensis Septembris, anno Domini MCMXCII, Pontificatus Nostri quinto decimo.') and, lower on the same "
      + "page, 'IV / Sanctuarium Beatae Mariae Virginis Lapurdensis, quod in urbe Sancti Iacobi in Chilia exstat, ad Basilicae "
      + "Minoris gradum dignitatemque evehitur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — In fiorenti et clarissima "
      + "quidem urbe Sancti Iacobi in Chilia probe novimus eminere Sanctu…'. The index cites both at 127; both are on the "
      + "apost_letters shelf.",
  },
  'AAS:86:394': {
    documentIds: ['mag:ioannes-paulus-ii/ad-plenius-1993', 'mag:ioannes-paulus-ii/est-quidem-1994'],
    evidence: "AAS 86 (1994) p. 394 (PDF page 394 of AAS-86-1994-ocr.pdf, read 2026-09-13) prints 'I / In Republica Insularum "
      + "Marshallensium Nuntiatura Apostolica conditur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — Ad plenius "
      + "confirmandas necessitudinis rationes, quae inter hanc Apostolicam Sedem et Re…' (dated 'Datum Romae, apud Sanctum Petrum, "
      + "sub anulo Piscatoris, die xxx mensis Decembris, anno MCMXCIII, Pontificatus Nostri sexto decimo.') and, lower on the same "
      + "page, 'II / Beata Maria Virgo titulo « Domina nostra Palaestinae Regina » invocata, Patrona apud Deum Ordinis Equestris S. "
      + "Sepulcri Hierosolymitani confirmatur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — Est quidem notum sodales "
      + "illustris Ordinis Equestris S. Sepulcri Hierosolymitani singula…'. The index cites both at 394; both are on the "
      + "apost_letters shelf.",
  },
  'AAS:86:571': {
    documentIds: ['mag:ioannes-paulus-ii/ad-firmiores-republica-africae-australis-1994', 'mag:ioannes-paulus-ii/fideles-ecclesialis-de-guadalupe-1994'],
    evidence: "AAS 86 (1994) p. 571 (PDF page 571 of AAS-86-1994-ocr.pdf, read 2026-09-13) prints 'VI / Nuntiatura in Republica Africae "
      + "Australie erigitur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — Ad firmiores magisque frugiferas reddendas "
      + "publicae necessitudinis rationes, quae inter…' (dated 'Datum Romae, apud Sanctum Petrum, sub anulo Piscatoris, die v mensis "
      + "Martii, anno MCMXCIV, Pontificatus Nostri sexto decimo.') and, lower on the same page, 'VII / Beata Maria Virgo sub titulo « "
      + "de Guadalupe » Patrona apud Deum dioecesis Colimensis confirmatur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — "
      + "Fideles ecclesialis communitatis Colimensis, a Leone Pp. XIII die xi mensis Decembris an…'. The index cites both at 571; "
      + "both are on the apost_letters shelf.",
  },
  'AAS:86:791': {
    documentIds: ['mag:ioannes-paulus-ii/sacra-illa-loco-podgorze-1994', 'mag:ioannes-paulus-ii/notae-sunt-dioecesis-coatzacoalsensis-1994'],
    evidence: "AAS 86 (1994) p. 791 (PDF page 791 of AAS-86-1994-ocr.pdf, read 2026-09-13) prints 'III / Imago Beatae Mariae Virginis de "
      + "Perpetuo Succursu, pie servata in ecclesia paroeciali Sanctissimo Redemptori dicata, loco Podgórze, Cracoviae in regione, "
      + "pretioso diademate redimiri sinitur « nomine et auctoritate Summi Pontificis ». / IOANNES PAULUS PP. II / Ad perpetuam rei "
      + "memoriam. — Sacra illa paroecialis aedes Sanctissimo Redemptori dicata loco Podgórze, Cracoviae in r…' (dated 'Datum Romae, "
      + "apud Sanctum Petrum, sub anulo Piscatoris, die quarto decimo mensis Maii, anno MCMXCIV, Pontificatus Nostri sexto decimo.') "
      + "and, lower on the same page, 'IV / Sanctus Ioseph, Beatae Mariae Virginis Sponsus, Patronus apud Deum dioecesis "
      + "Coatzacoalsensis confirmatur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — Notae sunt pietas ac veneratio quibus "
      + "sanctus Ioseph, Beatae Mariae Virginis Sponsus, coli…'. The index cites both at 791; both are on the apost_letters shelf.",
  },
  'AAS:89:607': {
    documentIds: ['mag:ioannes-paulus-ii/evangelii-disseminationem-1997', 'mag:ioannes-paulus-ii/inter-sacras-rengo-1997'],
    evidence: "AAS 89 (1997) p. 607 (PDF page 607 of AAS-89-1997-ocr.pdf, read 2026-09-13) prints 'II / Templum cathedrale Deo dicatum in "
      + "honorem S. Ioannis Baptistae in dioecesi Saltensi in Uruguay ad gradum Basilicae Minoris evehitur. / IOANNES PAULUS PP. II / "
      + "Ad perpetuam rei memoriam. — Evangelii disseminationem dum prospicimus per orbem terrarum, singulari ratione communit…' "
      + "(dated 'Datum Romae, apud Sanctum Petrum, sub anulo Piscatoris, die VIII mensis Aprilis, anno MCMXCVII, Pontificatus Nostri "
      + "undevicesimo.') and, lower on the same page, 'III / Templum paroeciale Sanctae Annae, quod in urbe « Rengo » intra fines "
      + "Rancaguensis dioecesis exstat, ad Basilicae Minoris gradum dignitatemque evehitur. / IOANNES PAULUS PP. II / Ad perpetuam "
      + "rei memoriam. — Inter sacras aedes Rancaguensis dioecesis in Chilia merito celebratur templum paroeciale…'. The index cites "
      + "both at 607; both are on the apost_letters shelf.",
  },
  'AAS:90:385': {
    documentIds: ['mag:ioannes-paulus-ii/praeclarum-confert-1998', 'mag:ioannes-paulus-ii/universos-cohortamur-1998'],
    evidence: "AAS 90 (1998) p. 385 (PDF page 385 of AAS-90-1998-ocr.pdf, read 2026-09-13) prints 'III / Imago Beatae Mariae Virginis sub "
      + "titulo « Nuestra Señora del Remedio », quae in Lucentina ecclesia concathedrali pie colitur, pretioso diademate redimitur. / "
      + "IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — Praeclarum confert donum christifidelibus diligens Deiparae cultus. "
      + "Merito ideo multis i…' (dated 'Datum Romae, apud Sanctum Petrum, sub anulo Piscatoris, die iv mensis Aprilis, anno "
      + "MCMXCVIII, Pontificatus Nostri vicesimo.') and, lower on the same page, 'IV / Ecclesiae paroeciali Assumptionis Beatae "
      + "Virginis Mariae dicatae in loco v.d. « Krzeszów », in dioecesi Legnicensi, Basilicae minoris dignitas tribuitur. / IOANNES "
      + "PAULUS PP. II / Ad perpetuam rei memoriam. — Universos cohortamur homines ut, secundum proprias traditas consuetudines, "
      + "cotidie cum V…'. The index cites both at 385; both are on the apost_letters shelf.",
  },
  // Phase 2b-iii-a (AAS 18-22): the volumes of the late 1920s set two short letters on one
  // page as the 1930s do. Of the four pages the era's index gives two acts each, one was
  // read in the volume PDF on 2026-09-18 and prints two; the other three print one act
  // opening and the other act's *end* -- AAS 19 (1927) 205 (*Pro Apostolico* opens at 265;
  // the index's `205` is the OCR's), 268 (*Quae ad rei* opens at 267 and ends here) and
  // AAS 22 (1930) 323 (*Ordinis Capuccinarum* opens at 320 and ends here) -- and are held
  // by the creator (`page-shared`) with both acts, listed in the report with the true pages.
  'AAS:19:130': {
    documentIds: ['mag:pius-xi/cum-ex-apostolico-munere-1926', 'mag:pius-xi/non-sine-1927'],
    evidence: "AAS 19 (1927) p. 130 (PDF page 130 of AAS-19-1927-ocr.pdf) prints 'III / IMMUTATUR NOMEN VICARIATUS APOSTOLICI DE UELLÉ "
      + "ORIENTALI / PIUS PP. XI / Ad futuram rei memoriam. — Cum ex Apostolico munere, quo fungimur …', dated 'die xiv mensis Decembris, "
      + "anno MDCCCCXXVI Pontificatus Nostri quinto. P. CARD. GASPARRI, a Secretis Status', and, lower on the same page, 'IV / PRAEFECTURA "
      + "APOSTOLICA DE KONG-MOON IN SINIS AD VICARIATUM APOSTOLICUM EVEHITUR. / PIUS PP. XI / Ad futuram rei memoriam. — Non sine magna "
      + "animi Nostri laetitia comperimus …' (3 February 1927). The index cites both at 130 (`» Dec. 14 Cum ex apostólico munere. - "
      + "Immutatur nomen vicariatus / apostolici de Uellé Orientali 130`, `» » » Non sine. - Praefectura apostolica de Kong-moon in Sinis / "
      + "ad vicariatum apostolicum evehitur 130`).",
  },
  // Phase 2b-iii-b (AAS 1-17): the volumes of 1909-1925 set two short letters on one page
  // as the later ones do. Of the eight pages the era's index gives two acts each (seven of
  // them through the pages the recovery read back from the body: two incipits found on
  // one page), six were read in the store text on 2026-09-21 and print two acts; they are
  // the rows below. AAS 5 (1913) 361 opens *Eximiae caritatis* alone (the index's `361` for
  // the French letter *L'échéance jubilaire* is the OCR's; the letter opens at p. 362), and
  // AAS 2 (1910) 905 prints *Binas nuper* and *Communes litterae* both, but the second is
  // dated `die xxvi Octobris MDMX` at p. 906 where the index dittoes 13 October under the
  // first: a correction keyed `1910:905` would move both entries, so the page stays
  // uncurated and both letters held (the era report names it).
  'AAS:4:269': {
    documentIds: ['mag:pius-x/quae-tu-nuper-1911', 'mag:pius-x/praeclarum-sane-1911'],
    evidence: "AAS 4 (1912) p. 269 (PDF page 269 of AAS-04-1912-ocr.pdf, read 2026-09-21) prints 'EPISTOLAE. / I. / AD R. P. D. RUDOLPHUM "
      + "H1TTMAIR, EPISCOPUM LINCIENSEM, RESCRIBENS, EIUS PASTORALEM DILIGENTIAM LAUDAT. / Venerabilis Frater, salutem et apostolicam "
      + "benedictionem. — Quae tu nuper scripsisti ad Nos …', dated 'Datum Romae apud S. Petrum, die xx Decembris MCMXI, Pontificatus Nostri "
      + "anno nono. PIUS PP. X.', and, lower on the same page, 'IL / AD R. D. ANTONIUM FIAT, ANTISTITEM GENERALEM CONGREGATIONIS VINCENTIANAE, "
      + "MODERATOREM ARCHISODALITATIS AB AGONIA D. N. I. C. NUNCUPATAE, GRATULANDO RESCRIBIT. / Dilecte Fili, salutem et apostolicam "
      + "benedictionem. — Praeclarum sane munus cum pietatis tum etiam caritatis …' (dated at p. 270 'die xx Decembris MCMXI'). The index "
      + "prints neither page (`Dec. 20 Quae tu nuper. - Ad R. P. D. Rodulphum Hittmair, / Episcopum Linciensem, ob eius pastoralem diligen­ / "
      + "tiam, gratulationis ergo`, `Praeclarum sane. - Ad R. D. Antonium Fiat, Anti­ / stitem generalem Congregationis Vincentianae, mo­ / "
      + "deratorem Archisodalitatis ab agonia D. N. I. C. nun­ / cupatae, gratulandi causa`); both pages are the recovery's "
      + '(`aas-04-1912.pages.json`, rule `unique`).',
  },
  'AAS:5:424': {
    documentIds: ['mag:pius-x/iamdudum-noveramus-1913', 'mag:pius-x/levandis-opificum-1913'],
    evidence: "AAS 5 (1913) p. 424 (PDF page 424 of AAS-05-1913-ocr.pdf, read 2026-09-21) prints 'III. / AD CAROLUM CARD. DE HORNIG, "
      + "VESZPRIMIENSIUM EPISCOPUM, VIGESIMUM QUINTUM EPISCOPALIS MUNERIS ANNUM EXPLENTEM. / Dilecte Fili Noster, salutem et apostolicam "
      + "benedictionem. — Iamdudum noveramus te nullam unquam officii partem deserere …', dated 'Datum Romae apud S. Petrum, die i mensis "
      + "augusti anno MCMXIII, Pontificatus Nostri decimo. PIUS PP. X.', and, lower on the same page, 'IV. / AD R. P. D. MICHAELEM C. VASQUEZ, "
      + "EPISCOPUM TIT. LEGIONENSEM, PRAESIDEM VIRORUM COETUS REGENDO OPERI A LEONE XIII NUNCUPATO … / Venerabilis Frater, salutem et "
      + "apostolicam benedictionem. — Levandis opificum angustiis fovendaeque in iisdem religioni …' (dated at p. 425 'die i augusti MCMXIII'). "
      + "The index cites the first at 424 (`Aug. 1 Iamdudum noveramus. - Ad Carolum card. de Hornig, / Veszprimiensium episcopum, vigesimum "
      + "quintum / episcopalis muneris annum explentem 424`) and prints no page for the second (`Levandis opificum. - Ad R. P. D. Michaelem C. "
      + "Va- / squez, episcopum tit. Legionensem, praesidem vi­ / rorum coetus regendo Operi a Leone XIII nuncu­ / pato …`), which the recovery "
      + 'read back (`aas-05-1913.pages.json`, rule `unique`).',
  },
  'AAS:9-I:53': {
    documentIds: ['mag:benedictus-xv/benigne-annuentes-1915', 'mag:benedictus-xv/cum-in-sancta-1915'],
    evidence: "AAS 9-I (1917) p. 53 (PDF page 53 of AAS-09-I-1917-ocr.pdf, read 2026-09-21) prints 'IV / PLENARIA INDULGENTIA CONCEDITUR PRO "
      + "FESTO BB. AGATHANGELI ET CASSIANI. / BENEDICTUS PP. XV / Ad perpetuam rei memoriam. — Benigne annuentes piis precibus nobis "
      + "porrectis a Procuratore Generali Ordinis Minorum …', dated 'Datum Romae apud S. Petrum, sub annulo Piscatoris, die xi augusti MCMXV, "
      + "Pontificatus Nostri anno primo. P. CARD. GASPARRI, a Secretis Status.', and, lower on the same page, 'V / CONCEDUNTUR PLENARIAE ET "
      + "PARTIALES INDULGENTIAE SODALITATIBUS SUB TITULO « FOEDUS MISSAE QUOTIDIANAE » IN HIBERNIA ERECTIS VEL ERIGENDIS. / BENEDICTUS PP. XV / "
      + "Ad perpetuam rei memoriam. — Cum in sancta Altaris Hostia Christus Redemptor Noster …' (16 September 1915). The index cites the "
      + "first at 53 (`Aug. 11 Benigne annuentes. - Plenaria indulgentia conceditur / pro festo Bb. Agathangeli et Cassiani ..... 53`) and "
      + "prints no page for the second (`Sept. 16 Cum in sancta. - Conceduntur plenariae et partiales / indulgentiae sodalitatibus sub titulo "
      + "« Foedus Mis­ / sae quotidianae » in Hibernia erectis vel erigendis.`), which the recovery read back (`aas-09-1917-I.pages.json`, "
      + 'rule `unique`).',
  },
  'AAS:9-I:424': {
    documentIds: ['mag:benedictus-xv/ad-augendam-fidelium-religionem-1917', 'mag:benedictus-xv/ut-aucto-pastorum-numero-1917'],
    evidence: "AAS 9-I (1917) p. 424 (PDF page 424 of AAS-09-I-1917-ocr.pdf, read 2026-09-21) prints 'LITTERAE APOSTOLICAE / I / VISITANTIBUS, "
      + "CERTIS DIEBUS, ECCLESIAM PAROCHIALEM S. VINCENTII A PAULO IN CIVITATE NANCEYENSI INDULGENTIA PLENARIA IN PERPETUUM CONCEDITUR. / "
      + "BENEDICTUS PP. XV / Ad perpetuam rei memoriam. — Ad augendam fidelium religionem animarumque salutem procurandam …', dated 'Datum "
      + "Romae apud S. Petrum, sub annulo Piscatoris, die x iulii MCMXVII, Pontificatus Nostri anno tertio. P. CARD. GASPARRI, a Secretis "
      + "Status.', and, lower on the same page, 'II / ERIGITUR NOVA DIOECESIS DE WAGGA-WAGGA IN AUSTRALIA / BENEDICTUS PP. XV / Ad perpetuam "
      + "rei memoriam. — Ut, aucto Pastorum numero, potiore studio dominici gregis custodiae provideretur …' (10 July 1917). The index cites "
      + "the first at 424 (`Iul. 10 Ad augendam fidelium religionem. - Visitantibus, cer­ / tis diebus, ecclesiam parochialem S. Vincentii a / "
      + "Paulo in civitate Nanceyensi indulgentia plenaria in / perpetuum conceditur, .v 424`) and prints no page for the second (`Ut, aucto "
      + "Pastorum numero. - Erigitur nova dioecesis / de Wagga-Wagga in Australia. .......`), which the recovery read back "
      + '(`aas-09-1917-I.pages.json`, rule `unique`).',
  },
  'AAS:14:499': {
    documentIds: ['mag:pius-xi/felicis-exitus-1922', 'mag:pius-xi/dimisso-conventu-1922'],
    evidence: "AAS 14 (1922) p. 499 (PDF page 499 of AAS-14-1922-ocr.pdf, read 2026-09-21) prints 'IV / AD R. P. D. LUCAM PIERGIOVANNI, "
      + "EPISCOPUM CORNETANUM ET CENTUMCELLARUM, CETEROSQUE EPISCOPOS LATII SUPERIORIS: DE COMMUNI CONVENTU NUPER HABITO. / Venerabiles "
      + "fratres, salutem et apostolicam benedictionem. — Felicis exitus conventus, quem proxime celebraturi estis …', dated 'Datum Romae "
      + "apud Sanctum Petrum, die xvi maii MCMXXII, Pontificatus Nostri anno primo. PIUS PP. XI', and, lower on the same page, 'V / AD R. P. "
      + "D. IOANNEM BEDAM CARDINALE, ARCHIEPISCOPUM PERUSINUM, CETEROSQUE UMBRIAE EPISCOPOS: OFFICIOSIS LITTERIS RESPONDET EX ANNUO CONVENTU "
      + "DATIS. / Venerabiles fratres, salutem et apostolicam benedictionem. — Dimisso conventu, quem Asisii dudum egistis …' (dated at p. 500 "
      + "'die xviii maii MCMXXII'). The index prints neither page (`16 Felicis exitus. - Ad R. P. D. Lucam Piergiovanni, / episcopum Latii "
      + "superioris : de communi conventu / nuper habito`, `18 Dimisso conventu. - Ad R. P. D. Ioannem Bedam / Cardinale, archiepiscopum "
      + "Perusinum, ceterosque / Umbriae Episcopos: officiosis litteris respondet ex / annuo conventu datis .`); both pages are the recovery's "
      + '(`aas-14-1922.pages.json`, rule `unique`).',
  },
  'AAS:15:510': {
    documentIds: ['mag:pius-xi/probe-meminimus-1923', 'mag:pius-xi/quae-ab-initio-1923'],
    evidence: "AAS 15 (1923) p. 510 (PDF page 510 of AAS-15-1923-ocr.pdf, read 2026-09-21; the running header reads `5ie`) prints 'XIII / AD "
      + "MARIAM PRINCIPEM VIDUAM RADZIWILL: DE TEMPLO IN HONOREM SACRATISSIMI CORDIS IESU IN VARSAVIAE SUBURBIO EIUS SUMPTIBUS EXSTRUCTO. / "
      + "Dilecta in Christo filia, salutem et apostolicam benedictionem. — Probe meminimus, Nos, cum Nuntii Apostolici munere istic "
      + "fungeremur …', dated 'Datum Romae apud Sanctum Petrum, die xxiii mensis augusti, anno MDCCCCXXIII, Pontificatus Nostri secundo. PIUS "
      + "PP. XI', and, lower on the same page, 'XIV / AD R. P. D. ELIAM HUAYEK, PATRIARCHAM ANTIOCHENSEM MARONITARUM: AD GRATULANDUM QUINTUM AC "
      + "VICESIMUM PATRIARCHALIS DIGNITATIS ANNUM. / Venerabilis frater, salutem et apostolicam benedictionem. — Quae ab initio vertentis anni "
      + "Syri Maronitae agunt …' (dated at p. 511 'die xxvii mensis augusti, anno MDCCCCXXIII'). The index cites both at 510 (`23 Probe "
      + "meminimus. - Ad Mariam principem viduam / Eadziwill: de templo in honorem Sacratissimi / Cordis Iesu in Varsaviae suburbio eius "
      + "sumptibus / exstructo 510`, `27 Quae ab initio. - Ad E. P. D. Eliam Huayek, patriar­ / cham Antiochensem Maronitarum: ad gratulandum "
      + "/ quintum ac vicesimum patriarchalis dignitatis annum 510`).",
  },
  // Phase 2b-iii-b, the pages two *matched* shelf letters cite through the recovery (the
  // join withholds both references unless the page is curated, match.ts): the six below
  // were read in the store text on 2026-09-21 and each prints two letters. Pius X's and
  // Pius XI's letters of 1910 and 1923 are short, and the fascicles set them two to a page.
  'AAS:2:51': {
    documentIds: ['mag:pius-x/libentissime-legimus-1910', 'mag:pius-x/venerabilem-fratrem-1910'],
    evidence: "AAS 2 (1910) p. 51 (PDF page 51 of AAS-02-1910-ocr.pdf, read 2026-09-21) prints, after the end of the letter before it, 'IV. / "
      + "VENERABILI FRATRI VINCENTIO, EPISCOPO FANENSI, DE SEMINARIO THEOLOGICO TOTIUS PICENI SUPERIORIS. / Venerabilis Frater, salutem et "
      + "apostolicam benedictionem. — Libentissime legimus tuas litteras …', dated 'Datum Romae apud S. Petrum, die x Ianuarii MCMX, "
      + "Pontificatus Nostri anno septimo. PIUS PP. X.', and, lower on the same page, 'V. / DILECTIS FILIIS ALOISIO SALVATORELLI ARCHIPRESBYTERO "
      + "ET CANONICIS ECCLESIAE PERUSINAE, OB LIBENTER EXCEPTUM DELEGATUM APOSTOLICUM. / Dilecti filii, salutem et apostolicam benedictionem. — "
      + "Venerabilem Fratrem, quem istuc ad dioecesim procurandam misimus Delegatum …' (10 January 1910). The index prints neither page "
      + "(`Libentissime legimus. - Ad R. P. D. Vincentium Fran¬ / ceschini Episcopum Fanensem, de seminario theo­ / logico totius Piceni "
      + "superioris.`, `Venerabilem Fratrem. - Ad R. D. Aloysium Salvatorelli / Archipresbyterum et Canonicos Perusinos, ob libenter / exceptum "
      + 'Delegatum Apostolicum`); both are the recovery\'s (`aas-02-1910.pages.json`, rule `unique`), and both letters are on the letters shelf.',
  },
  'AAS:2:53': {
    documentIds: ['mag:pius-x/gratias-primum-1910', 'mag:pius-x/ex-annalibus-1910'],
    evidence: "AAS 2 (1910) p. 53 (PDF page 53 of AAS-02-1910-ocr.pdf, read 2026-09-21) prints 'VII. / VENERABILI FRATRI PAULO, EPISCOPO "
      + "BRUNENSI, DE NUPER HABITA SYNODO DIOECESANA. / Venerabilis frater, salutem et apostolicam benedictionem. — Gratias primum …', dated "
      + "'Datum Romae apud S. Petrum, die xxiv Ianuarii MCMX, Pontificatus Nostri anno septimo. PIUS PP. X.', and, lower on the same page, "
      + "'VIII. / DILECTO FILIO H. OSTER CONSOCIATIONIS « A SANCTA IESU INFANTIA » MODERATORI PER GERMANIAM, OB COLLECTAM STIPEM IN FAVOREM "
      + "OPERIS « A SANCTA IESU INFANTIA ». / Dilecte fili, salutem et apostolicam benedictionem. — Ex annalibus …' (January 1910, the index "
      + "printing no day). The index prints neither page (`Gratias primum. - Ad R. P. D. Paulum Huyn, Episco­ / pum Brunensem, de nuper habita "
      + "synodo dioecesana`, `1910 Ian. Ex annalibus. - Ad R. D. H. Oster, consociationis / « A Sancta Iesu Infantia » Moderatorem per Ger­ / "
      + 'maniam ob collectam stipem …`); both are the recovery\'s (`aas-02-1910.pages.json`, rule `unique`), and both letters are on the '
      + 'letters shelf (the second matched within its month by incipit).',
  },
  'AAS:2:191': {
    documentIds: ['mag:pius-x/exeunte-anno-1910', 'mag:pius-x/quae-nuper-1910'],
    evidence: "AAS 2 (1910) p. 191 (PDF page 191 of AAS-02-1910-ocr.pdf, read 2026-09-21) prints 'III. / DILECTIS FILIIS CAROLO KANTER ADLECTO "
      + "INTER ANTISTITES DOM. PONT. ET MARCHIONISSAE ADELI PALLAVICINI PRAESIDIBUS PIAE SOCIETATIS « AB ALTARI », IN QUINQUAGESIMO A CONDITA "
      + "SOCIETATE ANNIVERSARIO. / Dilecti filii, salutem et apostolicam benedictionem. — Exeunte anno …', dated 'Datum Romae, apud S. Petrum "
      + "die XXVII Februarii MCMX, Pontificatus Nostri anno septimo. PIUS PP. X.', and, lower on the same page, 'IV. / DILECTO FILIO NOSTRO PETRO "
      + "S. R. E. PRESB. CARD. COUILLIÉ, ARCHIEPISCOPO LUGDUNENSI. / Dilecte fili Noster, salutem et apostolicam benedictionem. — Quae nuper "
      + "facta sunt Romae hostiliter et contumeliose in Ecclesiam sanctam …' (14 March 1910). The index prints neither page (`27 Exeunte anno. "
      + "- Ad R. D. Carolum Kanter et Marchio­ / nissam Ad elem Pallavicini Praesides piae Societatis / ab altari …`, `Mart. 14 Quae nuper. - Ad "
      + 'Petrum S. R. E. presbyterum Car­ / dinalem Coullié, Archiepiscopum Lugdunensem`); both are the recovery\'s (`aas-02-1910.pages.json`, '
      + 'rule `unique`), and both letters are on the letters shelf.',
  },
  'AAS:2:446': {
    documentIds: ['mag:pius-x/litteras-istinc-1910', 'mag:pius-x/optimum-sane-1910'],
    evidence: "AAS 2 (1910) p. 446 (PDF page 446 of AAS-02-1910-ocr.pdf, read 2026-09-21) prints 'EPISTOLAE. / I. / AD R. P. D. SEPTIMIUM "
      + "CARACCIOLO DI TORCHIAROLO, EPISCOPUM ALIPHANUM, SACERDOTII SUI ANNIVERSARIUM VIGESIMUM QUINTUM CELEBRANTEM, GRATULANDI CAUSA. / … "
      + "Litteras istinc accepimus communis laetitiae nuncias …', dated 'Datum Romae apud S. Petrum, die xx Maii MCMX, Pontificatus Nostri anno "
      + "septimo. PIUS PP. X.', and, lower on the same page, 'II. / AD R. P. D. IOSEPHUM DERNAZ, LAUSANENSIUM ET GENEVENSIUM EPISCOPUM, "
      + "SEXAGESIMUM SACERDOTII SUI ANNIVERSARIUM EXPLENTEM, GRATULATIONIS ERGO. / … Optimum sane consilium iniisti cum, appetente sacerdotii "
      + "tui natali sexagesimo …' (21 May 1910). The index prints neither page (`20 Litterae istinc. - Ad R. P. D. Septimium Caracciolo / di "
      + "Torchiarolo, Episcopum Aliphanum, sacerdotii / sui anniversarium vigesimum quintum celebrantem, / gratulandi causa`, `21 Optimum sane. - "
      + "Ad R. P. D. Iosephum Deruaz, Lau­ / sanensium et Genevensium Episcopum, sexagesi­ / mum sacerdotii sui anniversarium explentem, gra­ / "
      + "tulationis ergo`); both are the recovery's (`aas-02-1910.pages.json`, the first fuzzy -- the index's `Litterae` for the volume's "
      + "`Litteras` -- the second unique), and both letters are on the letters shelf.",
  },
  'AAS:2:509': {
    documentIds: ['mag:pius-x/qui-tristia-saepius-1910', 'mag:pius-x/etsi-pro-tua-modestia-1910'],
    evidence: "AAS 2 (1910) p. 509 (PDF page 509 of AAS-02-1910-ocr.pdf, read 2026-09-21) prints 'EPISTOLAE / I. / AD R. P. D. ALFREDUM WILLIEZ, "
      + "ATREBATENSIUM EPISCOPUM, DE VIGESIMO QUINTO SACERDOTII ANNIVERSARIO GRATULANDI CAUSA. / Venerabilis Frater, salutem et apostolicam "
      + "benedictionem. — Qui tristia saepius …', dated 'Datum Romae apud Sanctum Petrum, die XXIII Maii MCMX, Pontificatus Nostri anno "
      + "septimo. PIUS PP. X.', and, lower on the same page, 'II. / AD R. P. D. GUGLIELMUM VAN DE VEN, BUSCODUCENSEM EPISCOPUM. / Venerabilis "
      + "Frater, salutem et apostolicam benedictionem. — Etsi pro tua modestia …' (23 May 1910). The index prints neither page (`23 Qui tristia "
      + "saepius. - Ad R. P. D. Alfredum Williez, / Atrebatensium Episcopum, de vigesimo quinto sa­ / cerdotii anniversario gratulandi causa`, "
      + "`Etsi pro tua modestia. - Ad R. P. D. Guglielmum van / de Ven, Buscoducensem Episcopum`); both are the recovery's "
      + "(`aas-02-1910.pages.json`, rule `unique`), and both letters are on the letters shelf.",
  },
  'AAS:15:353': {
    documentIds: ['mag:pius-xi/ceteriores-nos-1923', 'mag:pius-xi/quando-nel-principio-1923'],
    evidence: "AAS 15 (1923) p. 353 (PDF page 353 of AAS-15-1923-ocr.pdf, read 2026-09-21) prints 'XII / AD R. P. D. PAULUM JACUZIO, "
      + "ARCHIEPISCOPUM SURRENTINUM: QUINQUAGESIMO EXEUNTE ANNO EX QUO ARCHIDIOECESIS PUBLICE CORDI SACRATISSIMO IESU CONSECRATA EST. / "
      + "Venerabilis frater, salutem et apostolicam benedictionem. — Certiores Nos nuper fecisti …', dated 'Datum Romae apud Sanctum Petrum, "
      + "die xi mensis iunii, anno MDCCCCXXIII, Pontificatus Nostri secundo. PIUS PP. XI', and, lower on the same page, 'XIII / AD EMUM P. D. "
      + "PETRUM TIT. S. LAURENTII IN LUCINA S. R. E. CARD. GASPARRI, A SECRETIS STATUS: DE DISSIDIIS COMPONENDIS QUAE PACEM POPULIS AFFULGERE "
      + "NONDUM SINUNT. / Signor Cardinale. — Quando nel principio del Nostro Pontificato …' (24 June 1923). The index cites both at 353 (`11 "
      + "Certiores. - Ad E. P. D. Paulum Jacuzio, Archiepi­ / scopum Surrentinum: quinquagesimo exeunte anno / ex quo archidioecesis publice "
      + "Cordi Sacratissimo / Iesu consecrata est 353`, `24 Quando nel principio. - Ad Emum P. D. Petrum titulo / S. Laurentii in Lucina, S. E. "
      + "E. Card. Ga- / sparri, a secretis Status: de dissidiis componendis / quae pacem populis affulgere nondum sinunt . . 353`); both letters "
      + "are on the letters shelf (the shelf's slug of the first reads `ceteriores-nos`, vatican.va's own spelling).",
  },
  'ASS:33:3': {
    documentIds: ['mag:leo-xiii/i-luttuosi-avvenimenti-1900', 'mag:leo-xiii/quas-tu-1900'],
    evidence: "ASS 33 (1900) p. 3 (page 3 of ass-33-1900.txt) prints 'IITTERAE Sanctissimi D. N. Leonis XIII ad Emum. Cardinalem "
      + "Vicarium ut exci- / tet Religiosorum Communitates ad effundendas Deo preces pro luctuosis fidelium in Sinis casibus' (the OCR "
      + "reads the L as I), opening 'I luttuosi avvenimenti, che si succedono in Gina,' and dated 16 July 1900, and, lower on the same "
      + "page, 'IITTERAE in forma Brevis SSmi. D. N. Leonis XIII ad Emum. Archiepiscopum Me- / diolanensem quoad interessentiam comitiis "
      + "ad oratores populi eligendos', opening 'Quas Tu caeterique provinciae Antistites ad nos communiter' and dated 8 June 1900. The "
      + "scanner enters both at 3 (ass-33-1900.entries.json, anchor `dateline`). They are of different classes -- the first a letter of "
      + "the letters shelf, the second an apostolic letter in forma Brevis -- and vatican.va files both on Leo XIII's letters shelf.",
  },
  'ASS:33:641': {
    documentIds: ['mag:leo-xiii/de-ingenii-1901', 'mag:leo-xiii/le-nostre-ferme-speranze-1901'],
    evidence: "ASS 33 (1900) p. 641 (page 641 of ass-33-1900.txt, read 2026-09-21) prints 'LITTERAE SS.mi Patris Leonis XIII ad "
      + "auctorem libri in quo exposita est admira­ / bilis inhabitatio Sancti Spiritus in animis iustis. / Dilecto Filio Bartholomeo "
      + "Froget Sodali Dominicano. / Pictavium. / Dilecte Fili, salutem et Apostolicam Benedictionem. — De ingenii doctrinaeque "
      + "fructibus quos nobis frequentes catholicorum exhibet pietas …', dated on the same page 'Datum Romae apud Sanctum Petrum die 20 "
      + "februarii 1901, Pontificatus Nostri vicesimo quarto. LEO PP. XIII.', and, lower on the same page, 'LITTERAE SS.mi D. N. Leonis "
      + "XIII quoad consociationem Rosarii perpetui. / Al diletto Figlio Costanzo Maria Becchi, dei Predicatori, Direttore dell'Assoc. "
      + "del Rosario Perpetuo in Italia. / Le nostre ferme speranze di quattro anni fa, quando scrivemmo l'Enciclica sul Rosario di "
      + "Maria …', which runs onto p. 642 and is dated there 'Dato a Roma, presso S. Pietro, il giorno 28 marzo dell'anno 1901, "
      + "vigesimoquarto del Nostro Pontificato. LEO PP. XIII.' (the shelf's URL slug dates it 19010228, its record 1901-03-28, the "
      + "dateline's). The scanner enters both at 641 (ass-33-1900.entries.json, anchor `dateline`), and both letters are on the "
      + "letters shelf.",
  },
  // The deferred addresses (owner, 2026-12-26, ruling 2): the pages where two acts really begin, an
  // address or homily beside a short letter or another address, each page read in the volume.
  "AAS:51:190": {
    documentIds: ["mag:ioannes-xxiii/octogesimum-natalem-1959", "mag:ioannes-xxiii/discourse-address-1959-02-10"],
    evidence: "AAS 51 (1959) p. 190 (PDF page 190 of AAS-51-1959-ocr.pdf, read 2026-12-26, pdftotext ll. 9-31) opens two acts: 'II / AD EXCMUM P. D. LUDOVICUM SHVOY, EPISCOPUM ALBAE REGALENSIS, OCTOGESIMUM NATALEM AGENTEM. / IOANNES PP. XXIII / Octogesimum natalem, quem tu, Venerabilis Frater, mox celebraturus es …', a short letter ended on the page ('Ex Aedibus Vaticanis, die xxv m. Februarii a. MCMLIX.', l. 25), and, below it, 'ALLOCUTIONES / I / Ad Concionatores sacri temporis Quadragesimalis in Urbe. * / Diletti figli,' (ll. 28-31; footnote l. 36 'Habita die 10 Februarii mensis a. 1959'). The index cites both at 190 (aas-51-1959.txt l. 549 `25 Octogesimum natalem. - Ad Excmum P. D, Ludovicum Shvoy … 190`, l. 662 `» Febr. 10 Ad Concionatores sacri temporis Quadragesimalis in Urbe . . 190`).",
  },
  "AAS:58:512": {
    documentIds: ["mag:paulus-vi/discourse-address-1966-06-16", "mag:paulus-vi/discourse-address-1966-06-20"],
    evidence: "AAS 58 (1966) p. 512 (PDF page 512 of AAS-58-1966-ocr.pdf, read 2026-12-26, pdftotext ll. 5-32) prints two short addresses: 'XI / Ad Excellentissimum Virum Mohamad Nazir Isa Datuk Basa Nan Balimo, Reipublicae Indonesiae cum auctoritate Legatum, qui Summo Pontifici Litteras concrediti muneris fidem facientes tradidit.* / Mister Ambassador,' and, lower on the same page, 'XII / Ad Excellentissimum Virum Ioannem Schwarzenberg, Reipublicae Foederatarum Austriae Civitatum cum auctoritate Legatum … / Hochgeehrter Herr Botschafter!' (footnotes ll. 37-38 'Die 16 mensis iunii a. 1966', 'Die 20 mensis iunii a. 1966'). The index cites both at 512 (aas-58-1966.txt l. 627 `» » 16 Ad Excellentissimum Virum Mohamad Nazir Isa Datuk Basa Nan …`, l. 632 `1966 Iun. 20 Ad Excellentissimum Virum Ioannem Schwarzenberg …`).",
  },
  "AAS:58:902": {
    documentIds: ["mag:paulus-vi/discourse-address-1966-10-06", "mag:paulus-vi/discourse-address-1966-10-08"],
    evidence: "AAS 58 (1966) p. 902 (PDF page 902 of AAS-58-1966-ocr.pdf, read 2026-12-26, pdftotext ll. 5-33) prints two short addresses: 'VII / Ad Excellentissimum Virum Nyemba Wales Mbekeani, Summo Pontifici demandati muneris testes tradentem Litteras, quibus primus apud Sedem Apostolicam Reipublicae Malaviensis liberis cum mandatis Legatus constituitur. * / Mister Ambassador,' and, lower on the same page, 'VIII / Iis qui interfuerunt Coetui sexto Romae habito a Sodalitate Internationali Biologiae Clinicae. ** / Chers Messieurs,' (footnotes ll. 37-38 'Die 6 mensis octobris a. 1966', 'Die 8 mensis octobris a. 1966'). The index cites both at 902 (aas-58-1966.txt l. 682 `» » 6 Ad Excellentissimum Virum Nyemba Wales Mbekeani …`, l. 686 `» » 8 Iis qui interfuerunt Coetui sexto … Biologiae Clinicae 902`).",
  },
  "AAS:59:151": {
    documentIds: ["mag:paulus-vi/discourse-address-1967-01-30", "mag:paulus-vi/discourse-address-1967-02-06-1"],
    evidence: "AAS 59 (1967) p. 151 (PDF page 151 of AAS-59-1967-ocr.pdf, read 2026-12-26, pdftotext ll. 5-31) prints two short addresses: 'IX / Ad Excellentissimum Virum Il Yung Chung, Coreanae Reipublicae liberis cum mandatis Legatum, Summo Pontifici Litteras commissi muneris testes tradentem. * / Mister Ambassador,' and, lower on the same page, 'X / Ad Excellentissimum Virum Ioannem Baptistam Fritz, Haitianae Reipublicae cum auctoritate Legatum, Summo Pontifici Litteras demandati muneris testes tradentem. **' (footnotes ll. 42-43 'Die 30 mensis ianuarii 1967', 'Die 6 mensis februarii 1967'). The index cites both at 151 (aas-59-1967.txt l. 583 `» » 30 Ad Excellentissimum Virum II Yung Chung …`, l. 586 `» Febr. 6 Ad Excellentissimum Virum Ioannem Baptistam Fritz …`).",
  },
  "AAS:60:344": {
    documentIds: ["mag:paulus-vi/discourse-address-1968-05-30", "mag:paulus-vi/discourse-address-1968-06-03"],
    evidence: "AAS 60 (1968) p. 344 (PDF page 344 of AAS-60-1968-ocr.pdf, read 2026-12-26, pdftotext ll. 5-48) prints two short addresses: 'VII / Ad Excellentissimum Virum Iosephum Dudley Lawrence, Liberianae Reipublicae primum apud Sedem Apostolicam cum auctoritate Legatum … / Mister Ambassador,' and, lower on the same page, 'VIII / Ad Excellentissimum Virum Iosephum Desideratum Mobutu, Congolensis Reipublicae Praesidem. ** / Monsieur le Président,' (footnotes ll. 52-53 'Die 30 mensis maii a. 1968', 'Die 3 mensis iunii a. 1968'). The index cites both at 344 (aas-60-1968.txt l. 457 `» » 30 Ad Excellentissimum Virum Iosephum Dudley Lawrence …`, l. 461 `» Iun. 3 Ad Excellentissimum Virum Iosephum Desideratum Mobutu …`).",
  },
  "AAS:61:309": {
    documentIds: ["mag:paulus-vi/discourse-address-1969-04-16-1", "mag:paulus-vi/discourse-address-1969-04-16-2"],
    evidence: "AAS 61 (1969) p. 309 (PDF page 309 of AAS-61-1969-ocr.pdf, read 2026-12-26, pdftotext ll. 10-29) prints, after the end of an address in Spanish, 'II / Christifidelibus coram admissis, post habitum sermonem, Beatissimus Pater nuntiat Se proximo mense iunio Genavam iturum … / Il tema di queste Nostre parole' and, lower on the same page, 'III / Iis qui interfuerunt Coetui Internationali Societatum Biblicarum Catholicarum, Romae habito. ** / On April 24 of last year' (footnotes ll. 34-35, both 'Die 16 mensis aprilis a. 1969'). The index cites both at 309 (aas-61-1969.txt l. 444 `1969 Apr. 16 Christifidelibus coram admissis …`, l. 449 `» » » Iis qui interfuerunt Coetui Internationali Societatum Biblicarum Catholicarum …`); of one date, their ordinals follow the page's order.",
  },
  "AAS:61:568": {
    documentIds: ["mag:paulus-vi/discourse-address-1969-07-28", "mag:paulus-vi/discourse-address-1969-07-30"],
    evidence: "AAS 61 (1969) p. 568 (PDF page 568 of AAS-61-1969-ocr.pdf, read 2026-12-26, pdftotext ll. 5-60) prints two short addresses: 'VI / Ad Excellentissimum Virum Georgium M. Kamba, primum apud Sedem Apostolicam Reipublicae Ugandensis cum auctoritate Legatum … / Mister Ambassador,' and, lower on the same page, 'VII / Christifidelibus coram admissis habita a Beatissimo Patre, pridie quam in Ugandam iter faceret. ** / Diletti' (footnotes ll. 71-72 'Die 28 mensis iulii a. 1969', 'Die 30 mensis iulii a. 1969'). The index cites both at 568 (aas-61-1969.txt l. 538 `» » 28 Ad Excellentissimum Virum Georgium M. Kamba …`, l. 542 `» » 30 Christifidelibus coram admissis habita a Beatissimo Patre …`).",
  },
  "AAS:62:293": {
    documentIds: ["mag:paulus-vi/discourse-address-1970-04-23", "mag:paulus-vi/discourse-address-1970-04-24-1"],
    evidence: "AAS 62 (1970) p. 293 (PDF page 293 of AAS-62-1970-ocr.pdf, read 2026-12-26, pdftotext ll. 5-56) prints two short addresses: 'VII / Ad Excellentissimum Virum Ioannem Everett Robbins, Canadensis Nationis primum cum auctoritate Legatum … / Mister Ambassador,' and, lower on the same page, 'VIII / In Calaritano aëronavium portu habita ad honorabilem Virum Lucium Abis, Regionis Sardae Praesidem … / Signor Presidente della Regione Sarda!' (footnotes ll. 58-59 'Die 23 mensis aprilis a. 1970', 'Die 24 mensis aprilis a. 1970'). The index cites both at 293 (aas-62-1970.txt l. 405 `» » 23 Ad Excellentissimum Virum Ioannem Everett Robbins …`, l. 409 `» » 24 In Calaritano aëronavium portu habita …`).",
  },
  "AAS:68:661": {
    documentIds: ["mag:paulus-vi/discourse-address-1976-10-16", "mag:paulus-vi/discourse-address-1976-10-21-1"],
    evidence: "AAS 68 (1976) p. 661 (PDF page 661 of AAS-68-1976-ocr.pdf, read 2026-12-26, pdftotext ll. 5-26) prints two short addresses: 'III / Ad Patriarchatus Russiae peregrinos, coram admissos. * / Soyez les bienvenus ici, pèlerins de l'Eglise Russe' and, lower on the same page, 'IV / Ad Exc.mum Virum Liberinum Ndabakwaje, Burundiae apud Sedem Apostolicam liberis cum mandatis Legatum … / Monsieur' (footnotes ll. 34-35 'Die 16 m. octobris a. 1976', 'Die 21 m. octobris a. 1976'). The index cites both at 661 (aas-68-1976.txt l. 505 `» » 16 Ad Patriarchatus Russiae peregrinos, coram admissos . . . 661`, l. 506 `» » 21 Ad Exc.mum Virum Liberium Ndabakwaje …`).",
  },
  "AAS:74:266": {
    documentIds: ["mag:ioannes-paulus-ii/valde-optabile-1981", "mag:ioannes-paulus-ii/homily-1982-01-01"],
    evidence: "AAS 74 (1982) p. 266 (PDF page 266 of AAS-74-1982-ocr.pdf, read 2026-12-26, pdftotext ll. 15-54) prints 'IV / In Guinea Aequinoctiali seu « Aequatoriali » Nuntiatura Apostolica constituitur. / IOANNES PAULUS PP. II / Ad perpetuam rei memoriam. — Valde optabile est Nobis …', a short letter ended on the page ('die XXVIII mensis Decembris, anno Domini MCMLXXXI', ll. 27-28), and, below it, 'HOMILIA / Calendis Ianuariis in Vaticana basilica habita.* / « La Pace, dono di Dio affidato agli uomini »' (ll. 51-53; footnote l. 60 'Die 1 m. Ianuarii a. 1982'). The index cites both at 266 (aas-74-1982.txt l. 195 `» » 28 Valde optabile. - In Guinea Aequinoctiali …`, l. 318 `1982 Ian. 1 Calendis Ianuariis in Vaticana Basilica habita 266`).",
  },
  "AAS:80:603": {
    documentIds: ["mag:ioannes-paulus-ii/discourse-address-1987-10-01", "mag:ioannes-paulus-ii/discourse-address-1987-10-29-1"],
    evidence: "AAS 80 (1988) p. 603 (PDF page 603 of AAS-80-1988-ocr.pdf, read 2026-12-26, pdftotext ll. 5-34) prints 'ALLOCUTIONES / I / VII ineunte ordinario generali coetu Synodi episcoporum habita.* / In hac prima Synodi Episcoporum congressione …', a short address ended on the page (ll. 31-32), and, below it, 'II / Ad exc.mum virum Paulum Verbeek Rei publicae Foederatae Germaniae constitutum Legatum.*' (footnotes ll. 41-42 'Die 1 mensis Octobris a. 1987', 'Die 29 m. Octobris a. 1987'). The index cites both at 603 (aas-80-1988.txt l. 351 `» Oct. 1 VII ineunte ordinario generali coetu Synodi episcoporum . . 603`, l. 352 `» » 29 Ad Exc.mum virum Paulum Verbeek …`).",
  },
};

export interface Reprint {
  /** Whether the later printing is a plain re-issue of the act, or a correction the volume marks as such. */
  kind: 'reissue' | 'corrigendum';
  /** The reference of the citation of record (`AAS:104:482`): the first printing for a re-issue, the later one for a corrigendum. */
  citationOf: string;
  /** Both index lines, quoted as extracted: the first printing's and the later one's. */
  indexLines: readonly [string, string];
  /** What the later printing prints, read in the fascicle or volume, and the differences found. */
  evidence: string;
}

/**
 * Acts the *Acta* print twice (acta volumes spec §9, decided in phase 2b-ii-c). One act has
 * one citation of record, and the *Acta* are the promulgating instrument (CIC can. 8 §1):
 * the **first printing** is the citation, since it is the one that promulgated the act and
 * the one every apparatus cites, **unless the volume marks the later printing as a
 * correction** -- a *corrigendum* heading, a note that the earlier text was faulty -- in
 * which case the corrected text is the act as the Holy See wants it read and the later
 * printing is the citation (`kind: 'corrigendum'`). A later printing that re-sets the text
 * without saying why, even with emended readings, is a re-issue (`kind: 'reissue'`): the
 * reader who follows the first citation finds the act, and the emendations are recorded
 * here, not adjudicated. Keyed by the reference of the printing that is *not* the
 * citation; the matcher and the creator read the table (match.ts, create.ts): the entry so
 * keyed is neither a claim on a shelf record nor a record of its own, it is listed as a
 * reprint, and the index's other entry for the act carries the one reference. An entry
 * the index itself cites at two pages (`… 138, 261`, the 2014 index) is created only when
 * the further page is keyed here; otherwise it is held. Every row was read in the
 * fascicles or volumes on 2026-09-13.
 */
export const ACTA_REPRINTS: Readonly<Record<string, Reprint>> = {
  // The owner's second rulings of 2026-12-26 (homilies and addresses spec §5.7): Francis's address of
  // 3 December 2015 to the plenary session of the Congregation for the Evangelization of Peoples,
  // printed in the December 2015 fascicle and again in January 2016. One act, one record.
  'AAS:108:25': {
    kind: 'reissue',
    citationOf: 'AAS:107:1325',
    indexLines: [
      '» Dec. 3 Ad participes sessionis plenariae Congregationis pro Gentium / Evangelizatione . . . . . . . . . . . . . . . 1325',
      '2015 Dec. 3 Ad participes Plenariae Sessionis Congregationis pro Gen - / tium Evangelizatione. . . . . . . . . . . . . . . 25',
    ],
    evidence: "AAS 107 (2015) 1325 (aas-indice-2015.txt ll. 557-558, under l. 398 'X – ALLOCUTIONES'; the fascicle "
      + "~/development/sources/AAS/pdf/acta-dicembre2015.pdf, read with pdftotext on 2026-12-26) prints at the page headed 'Acta Francisci Pp. 1325' "
      + "'XII / Ad participes sessionis plenariae Congregationis pro Gentium Evangelizatione.*', the note '* Die 3 Decembris 2015.', and opens "
      + "'Signori Cardinali, / Cari fratelli Vescovi e Sacerdoti, / Cari fratelli e sorelle, / Vi accolgo in occasione della vostra Assemblea "
      + "Plenaria, nella quale / avete fatto il punto sulla missio ad gentes'. AAS 108 (2016) 25 (aas-indice-2016.txt ll. 431-432, under l. 430 "
      + "'XI – ALLOCUTIONES'; acta-gennaio2016.pdf) prints at 'Acta Francisci Pp. 25' 'ALLOCUTIONES / I / Ad participes Plenariae Sessionis "
      + "Congregationis pro Gentium Evangelizatione.*', the same note '* Die 3 Decembris 2015.', and the same opening words. The two texts were "
      + "compared word for word: they differ only in the heading's word order (`sessionis plenariae` / `Plenariae Sessionis`), the running "
      + "heads, one full stop and a footnote's place, and neither printing carries a corrigendum heading or a note of why it is set again: "
      + "a re-issue. The citation of record is the first printing, AAS 107 (2015) 1325 (owner, 2026-12-26 (spec §5.7, second rulings): "
      + "'keep a single record citing both if they print the same address').",
  },
  // Phase 2c-i (the ASS sample): the one page of the five sample volumes that two matched
  // shelf letters cite. Read in the store text on 2026-09-21; the ASS sets Leo XIII's short
  // letters one after the other under their own headings, as the AAS fascicles do.
  // Phase 2c-i finding 9, settled in this change: p. 3 opens two acts of different classes,
  // and both are matched only once the brevis carries `in-forma-brevis` (GENRE_OVERRIDES).
  // Until that row was written the page held one matched act and invariant 25 never fired.
  // Phase 2c-ii-c: the one act the ASS itself prints twice. *Officiorum ac munerum*, Leo XIII's
  // constitution on the prohibition and censorship of books, stands at ASS 29 (1896) 388 and
  // again at ASS 30 (1897) 39 -- the second time under the solemn display heading -- both dated
  // VIII Kalendas Februarias of the year of the Incarnation 1897, 25 January 1897. Both entries
  // are curated readings of this phase, so before this row the join claimed the document twice
  // and wrote neither reference. This table's rule decides: the citation of record is the first
  // printing, which is the earlier volume's.
  'ASS:30:39': {
    kind: 'reissue',
    citationOf: 'ASS:29:388',
    indexLines: [
      'CONSTITUTIO APOSTOLICA Sanctissimi Domini Nostri Leonis divina providentia / Papae XIII. De prohibitione et censura librorum',
      'SANCTISSIMI DOMINI NOSTRI / LEONIS / DIVINA PROVIDENTIA / PAPAE XIII / CONSTITUTIO APOSTOLICA',
    ],
    evidence: "ASS 29 (1896) 388 (ass-29-1896.txt) heads the act 'CONSTITUTIO APOSTOLICA Sanctissimi Domini Nostri Leonis divina "
      + "providentia / Papae XIII. De prohibitione et censura librorum' and opens 'Officiorum ac munerum, quae diligentissime "
      + "sanctissimeque servari in hoc'; ASS 30 (1897) 39 (ass-30-1897.txt) heads the same act under the display form "
      + "'SANCTISSIMI DOMINI NOSTRI / LEONIS / DIVINA PROVIDENTIA / PAPAE XIII / CONSTITUTIO APOSTOLICA' and opens with the same "
      + "words. Each dateline reads 'anno Incarnationis Dominicae millesimo octingentesimo nonagesimo septimo, VIII Kalendas "
      + "Februarias, Pontificatus Nostri decimo nono' -- 25 January 1897, January having 31 days -- and neither prints a "
      + "corrigendum heading or a note of why the act is set again: a re-issue. The citation of record is the first printing, "
      + "ASS 29 (1896) 388.",
  },
  // Task 9b (2026-12-23): ASS 23 (1890) prints Leo XIII's encyclical to the Italians in Italian
  // (p. 193, matched to the shelf's Italian record) and, after it, in a Latin version (p. 206,
  // the curated reading ASS:23:206). One act, two printings in one volume: the Latin entry was
  // held `possible-identity`; by this table's rule the first printing is the citation.
  'ASS:23:206': {
    kind: 'reissue',
    citationOf: 'ASS:23:193',
    indexLines: [
      "LETTERA Enciclica del Papa Leone XIII ai Vescovi, al Clero / e al Popolo d'Italia.",
      '(Versio latina) / LITTERAE Encyclicae SS. D. N. Leonis XIII ad Episcopos, Clerum / et Populum Italiae.',
    ],
    evidence: "ASS 23 (1890) 193 (ass-23-1890.txt) heads the act 'LETTERA Enciclica del Papa Leone XIII ai Vescovi, al Clero / e al Popolo d'Italia.' (ll. 2-3) and opens l. 6 'Dall' alto dell' Apostolico seggio, dove la Provvidenza di- / vina Ci ha collocato'; it closes p. 206 ll. 8-9 'Dato a Roma presso S. Pietro, li 15 Ottobre 1890, anno / decimoterzo del Nostro Pontificato.', signed l. 11 'LEO PP. XIII.'. The same page then prints l. 15 '(Versio latina)', ll. 17-18 'LITTERAE Encyclicae SS. D. N. Leonis XIII ad Episcopos, Clerum / et Populum Italiae.', l. 20 'Ab apostolici Solii celsitudine, ubi Nos ad prospiciendum', dated p. 222 'Datum Romae apud Sanet. Petrum Idibus Octobris anno / MDCCCLXXXX. Pontificatus nostri XIII.' -- the Ides of October, the same 15 October 1890. The volume marks the second text a version, not a correction: a re-issue by this table's rule, whose citation of record is the first printing, ASS 23 (1890) 193 (`mag:leo-xiii/dall-alto-dell-apostolico-seggio-1890`).",
  },
  // Benedict XVI's *Ibi vacabimus* (3 July 2011, the beatification of János Scheffler),
  // printed in AAS 104 (2012) 482-485 and again in AAS 112 (2020) 479-482. Both entries
  // were held by the id-collision rule from phase 2b-i to 2b-ii-b.
  'AAS:112:479': {
    kind: 'reissue',
    citationOf: 'AAS:104:482',
    indexLines: [
      '2011 Iul. 3 « Ibi vacabimus». – Venerabili Dei Servo Ioanni Scheffler, Bea- / torum honores decernuntur .  .  .  .  .  .  .  .  .  .  .  . 482',
      '  3 Iul. 2011 « Ibi vacabimus ». Venerabili Servo Dei Ioanni Scheffler Bea - / torum honores decernuntur .  .  .  .  .  .  .  .  .  .  .  . 479',
    ],
    evidence: "AAS 104 (2012) p. 482 (the June 2012 fascicle, giugno2012.pdf, read 2026-09-13) prints 'III / Venerabili Dei Servo Ioanni "
      + "Scheffler, Beatorum honores decernuntur. / BENEDICTUS PP. XVI / Ad perpetuam rei memoriam. — « Ibi vacabimus et videbimus …', "
      + "dated 'die III mensis Iulii, anno MMXI, Pontificatus Nostri septimo', 'In Secret. Status tab., n. 168.425' (p. 485). AAS 112 "
      + "(2020) p. 479 (the May 2020 fascicle, acta-maggio2020.pdf) prints the same letter under a part of its own after the Congregations, "
      + "'ACTA BENEDICTI XVI PP. / LITTERAE APOSTOLICAE / II / Venerabili Servo Dei Ioanni Scheffler Beatorum honores decernuntur', the "
      + 'same text word for word, the same dating formula and the same protocol number (p. 482), with no note of why it is printed again '
      + "and no heading of corrigenda: a re-issue (the 2020 fascicle re-prints two beatification letters of 2010-2011, *Ego autem* at p. 476 "
      + 'with it, which no earlier index lists). The citation of record is the first printing, AAS 104 (2012) 482.',
  },
  // Benedict XVI's *Deus caritas* (8 October 2011, the beatification of Anna Maria Janer
  // Anglarill), printed in AAS 106 (2014) 138-140 (the February fascicle) and again at
  // 261-263 (the March fascicle); the 2014 index cites both pages on one line.
  'AAS:106:261': {
    kind: 'reissue',
    citationOf: 'AAS:106:138',
    indexLines: [
      ' »  Oct. 8 « Deus caritas ». – Venerabili Servae Dei Mariae Janer Angla- / rill Beatorum honores decernuntur 138, 261',
      ' »  Oct. 8 « Deus caritas ». – Venerabili Servae Dei Mariae Janer Angla- / rill Beatorum honores decernuntur 138, 261',
    ],
    evidence: "AAS 106 (2014) p. 138 (acta-febbraio2014.pdf, read 2026-09-13) prints 'ACTA BENEDICTI XVI PP. / LITTERAE APOSTOLICAE / I / "
      + "Venerabili Dei Servae Annae Mariae Janer Anglarill Beatorum honores decernuntur. / BENEDICTUS PP. XVI / Ad perpetuam rei memoriam. — "
      + "« Deus caritas est, et, qui manet in caritate, in Deo manet, et Deus in eo manet » (1 Io 4, 16)'; p. 261 (acta-marzo2014.pdf) prints "
      + "'Acta Benedicti Pp. XVI / II / Venerabili Dei Servae Annae Mariae Janer Anglarill Beatorum honores decernuntur' and the same letter "
      + 'again, re-set in the fascicle\'s small capitals, with two emended readings ("Ipsa est nata familiae prorsus christianae" at p. 138 '
      + 'reads "ipsa est nata ex familia prorsus christiana" at p. 261; "plurimas publicarum eversiones" reads "plurimas publicarum rerum '
      + 'eversiones") and no note of correction and no corrigenda heading. The index enters the act once and cites both pages '
      + '(`138, 261`). A re-issue by this table\'s rule: the citation of record is the first printing, AAS 106 (2014) 138; the emendations '
      + 'are recorded here for the owner, who may re-key the row as a corrigendum.',
  },
  // Phase 2b-iii-a: Pius XI's *Quo maiori rerum* (30 March 1930, the prefecture apostolic
  // of Umtata separated from the vicariate of Mariannhill), printed in AAS 22 (1930)
  // 483-484 and again at the head of AAS 23 (1931) 41-42, whose chronological index
  // enters it a second time. Both entries were held by the id-collision rule before this row.
  'AAS:23:41': {
    kind: 'reissue',
    citationOf: 'AAS:22:483',
    indexLines: [
      '  » » » Quo maiori rerum. - Dis tracto territorio e vicariatu apo­ / stolico de Mariannhill erigitur praefectura apostolica / de umtata 483',
      '1930 Martii 30 Quo maiori rerum. - Distracto territorio e vicariatu apo­ / stolico de Mariannhill erigitur praefectura apostolica / de TTmtata 41',
    ],
    evidence: "AAS 22 (1930) p. 483 (PDF page 483 of AAS-22-1930-ocr.pdf, read 2026-09-18) prints 'VII / DISTRACTO TERRITORIO A VICARIATU "
      + "APOSTOLICO DE MARIANNHILL ERIGITUR PRAEFECTURA APOSTOLICA DE UMTATA. / PIUS PP. XI / Ad perpetuam rei memoriam. — Quo maiori "
      + "rerum fidei incremento consideret, Delegatus Apostolicus Africae Meridionalis …', dated 'die xxx mensis Martii anno MDCCCCXXX, "
      + "Pontificatus Nostri nono. E. CARD. PACELLI, a Secretis Status' (p. 484). AAS 23 (1931) p. 41 (PDF page 41 of AAS-23-1931-ocr.pdf) "
      + "prints, after the constitution that ends the page's top half, 'LITTERAE APOSTOLICAE / I / DISTRACTO TERRITORIO A VICARIATU "
      + "APOSTOLICO DE MARIANNHILL ERIGITUR PRAEFECTURA APOSTOLICA DE UMTATA. / PIUS PP. XI / Ad perpetuam rei memoriam. — Quo maiori rerum "
      + "fidei incremento consuleret, Delegatus Apostolicus Africae Meridionalis …' and the same letter again, the same dating formula and "
      + "signature (p. 42), with no note of why it is printed again and no heading of corrigenda (the one difference the OCR shows, "
      + "'consideret' against 'consuleret', is the OCR's). A re-issue by this table's rule: the citation of record is the first "
      + 'printing, AAS 22 (1930) 483.',
  },
  // Phase 2c-i (the ASS sample): the two constitutions of 1908 the first fascicle of the AAS
  // (1 January 1909) prints again from ASS 41 -- *Sapienti consilio* (29 June 1908, the
  // Roman Curia) and *Promulgandi* (29 September 1908, the AAS itself instituted). Until the
  // ASS was joined, AAS 1 (1909) 7 and 5 were the registry's references (phase 2b-iii-b, a
  // curated page reading and a recovered page); with ASS 41 read, each act is claimed twice
  // and this table's rule decides: the first printing is the citation of record, the ASS
  // being the Holy See's official organ since 1904 (*Ex actis*, 23 May 1904). The owner may
  // prefer the AAS by canonical usage (the *Fontes* cite both at AAS 1); that needs a kind
  // this table does not have (a later printing cited over a plain first one), so the rule
  // stands and the era report names both printings. The first "index line" of each row is
  // the ASS heading the reading quotes, the ASS having no chronological index.
  'AAS:1:7': {
    kind: 'reissue',
    citationOf: 'ASS:41:425',
    indexLines: [
      'CONSTITUTIO APOSTOLICA / SS. D. N. Pii div. prov. Papae X, de Romana Curia.',
      '1908    Ian.   29    Constitutio « Sapienti Consilio » / DE ROMANA CURIA.',
    ],
    evidence: "ASS 41 (1908) p. 425 (page 425 of ass-41-1908.txt, read 2026-09-21; the curated reading ASS:41:425) prints "
      + "'CONSTITUTIO APOSTOLICA / SS. D. N. Pii div. prov. Papae X, de Romana Curia. / PIUS EPISCOPUS / SERVUS SERVORUM DEI / "
      + "A d perpetuam rei memoriam. / Sapienti consilio sa. me. Pontifex Xystus V, Decessorum / vestigiis inhaerens eorumque coepta "
      + "perficiens, sacros Car- / dinalium coetus, seu Romanas Congregationes …', dated p. 440 'Datum Romae apud Sanctum Petrum, anno "
      + "Incarnationis Dominicae millesimo nongentesimo octavo, die festo Sanctorum Apostolorum Petri et Pauli, III Kal. Iulias' -- 29 "
      + "June 1908 -- in the fascicle of the summer of 1908. AAS 1 (1909) p. 7 (page 7 of aas-01-1909.txt, read 2026-09-21), under the "
      + "running head 'Constitutio Apostolica Sapienti consilio.. 7', prints 'CONSTITUTIO APOSTOLICA / DE ROMANA CURIA / PIUS EPISCOPUS "
      + "/ SERVUS SERVORUM DEI / AD PERPETUAM REI MEMORIAM / Sapienti consilio sa. me. Pontifex Xystus V, Decessorum ve- / stigiis "
      + "inhaerens eorumque coepta perficiens, sacros Cardi- / nalium coetus, seu Romanas Congregationes …', the same text (the ASS's "
      + "'suis quaeque finibus' reads 'suis quamque finibus' in the AAS) and the same dating formula at p. 19 ('Datum Romae apud Sanctum "
      + "Petrum, anno Incarnationis … III Kalendas Iulias'), in the first fascicle of the AAS (1 January 1909, 'Annus I. - Vol. I. Die 1 "
      + "Ianuarii 1909. Num. 1.'), with no note of why it is printed again and no heading of corrigenda: a re-issue. The 1909 index "
      + "enters it under `I. - CONSTITUTIONES APOSTOLICAE` as `1908 Ian. 29 Constitutio « Sapienti Consilio » / DE ROMANA CURIA.` (the "
      + "`Ian.` corrected to June by ACTA_INDEX_CORRECTIONS '1909:7', the page read by ACTA_PAGE_READINGS). The citation of record is the "
      + "first printing, ASS 41 (1908) 425.",
  },
  'AAS:1:5': {
    kind: 'reissue',
    citationOf: 'ASS:41:619',
    indexLines: [
      'ACTA ROMANI PONTIFICIS / CONSTITUTIO APOSTOLICA / De promulgatione legum et evulgatione actorum S. Sedis.',
      '             Sept.                Constitutio « Promulgandi », de promulgatione legum / et evulgatione actorum S. Sedis',
    ],
    evidence: "ASS 41 (1908) p. 619 (page 619 of ass-41-1908.txt, read 2026-09-21; the curated reading ASS:41:619) prints 'ACTA ROMANI "
      + "PONTIFICIS / CONSTITUTIO APOSTOLICA / De promulgatione legum et evulgatione actorum S. Sedis. / PIUS EPISCOPUS / SERVUS SERVORUM "
      + "DEI / Ad perpetuam rei memoriam. / Promulgandi pontificias Constitutiones ac leges non idem / semper decursu temporis in Ecclesia "
      + "catholica fuit modus …', dated p. 620 'Datum Romae apud S. Petrum, anno Incarnationis Do- / minicae millesimo nongentesimo "
      + "octavo, in Kalendas Octo- / bres, Pontificatus Nostri sexto.' (the OCR's `in` for `III`: 29 September 1908), signed 'A. Card. "
      + "Di PIETRO R. Card. MERRY DEL VAL / Datarius a Secretis Status'. AAS 1 (1909) p. 5 (page 5 of aas-01-1909.txt, read 2026-09-21), "
      + "the first page of the first fascicle ('Annus I. - Vol. I. Die 1 Ianuarii 1909. Num. 1.'), prints 'CONSTITUTIO APOSTOLICA / DE "
      + "PROMULGATIONE LEGUM ET EVULGATIONE ACTORUM S. SEDIS / PIUS EPISCOPUS / SERVUS SERVORUM DEI / AD PERPETUAM REI MEMORIAM / "
      + "Promulgandi pontificias Constitutiones ac leges non idem / semper decursu temporis in Ecclesia catholica fuit modus …', the same "
      + "text, the same formula at p. 6 ('… nicae millesimo nongentesimo octavo, III Kalendas Octobres, / Pontificatus Nostri sexto.') and "
      + "the same signatures, with no note of why it is printed again and no heading of corrigenda: a re-issue -- the AAS opening with "
      + "the constitution that instituted it. The 1909 index enters it as `Sept. Constitutio « Promulgandi », de promulgatione legum / et "
      + "evulgatione actorum S. Sedis` (the page recovered from the body, aas-01-1909.pages.json). The citation of record is the first "
      + "printing, ASS 41 (1908) 619.",
  },
};

/** One act WITH_ANGELUS marks: the record and the store's text that shows the prayer. */
export interface WithAngelusRow {
  /** The record the row marks, cited at the row's key. */
  documentId: string;
  /** The store's text of the act that shows the Angelus or the Regina Caeli, quoted with its page and line. */
  evidence: string;
}

/** The owner's request and approval (2026-12-27), quoted in every row. */
const WITH_ANGELUS_RULING = "The owner (2026-12-27): \"anything that ends with the prayer of the angelus, even if classified as an address, "
  + "should also carry an 'Angelus' marker\"; the `with-angelus` characteristic, covering the Regina Caeli too, approved the same day "
  + "(venues-and-angelus-marker spec §3).";

/**
 * The addresses and homilies given with the Angelus or, in Eastertide, the Regina Caeli: the act's text closes with
 * the prayer, introduces it, or prints the words said with it (venues-and-angelus-marker spec §3). Keyed by the
 * record's AAS reference (`AAS:{volume}:{page}`, the act's first page); each row was read by hand in the store's
 * text of the act (pdftotext -layout of the volume or fascicle, read 2026-12-27). The harvest adds `with-angelus`
 * to each record (applyWithAngelus, with-angelus.ts) after every id is final; a row whose record is gone, cites
 * another page or is not an address or a homily is a hard error. The genre `angelus` is for acts whose act *is*
 * the Marian prayer (ACTA_CREATE_AS); this marker is for an address or a homily that ends with it.
 */
export const WITH_ANGELUS: Readonly<Record<string, WithAngelusRow>> = {
  'AAS:55:33': {
    documentId: 'mag:ioannes-xxiii/discourse-address-1962-12-07',
    evidence: "AAS-55-1963-ocr.pdf (pdftotext -layout, read 2026-12-27) p. 33 l. 1309: 'Etenim modo recitata marialis precatio Angelus Domini, quae Nobis / suavissima est, vestras Congregationes Generales conclusit' -- the address to the Council Fathers closing the first series of General Congregations (7 December 1962), given after the Angelus it names." + ' ' + WITH_ANGELUS_RULING,
  },
  'AAS:82:157': {
    documentId: 'mag:ioannes-paulus-ii/homily-1989-10-08',
    evidence: "AAS-82-1990-ocr.pdf (pdftotext -layout, read 2026-12-27) p. 162 l. 6564: 'Post Missam Summus Pontifex, dicta precatione ((Angelus Domini)), / haec verba addidit:' -- the Seoul Mass closing the 44th International Eucharistic Congress (8 October 1989, the homily from p. 157), the words after the Angelus printed with it." + ' ' + WITH_ANGELUS_RULING,
  },
  'AAS:82:1390': {
    documentId: 'mag:ioannes-paulus-ii/discourse-address-1990-04-22',
    evidence: "AAS-82-1990-ocr.pdf (pdftotext -layout, read 2026-12-27) p. 1395 l. 66030: 'Precatione Regina Caeli, una cum Christifidelibus recitata, beatis' -- (the line goes on 'simus Pater adstantes linguis Slovachiensi, Polonica, Ungarica, Ale-'); Velehrad (22 April 1990, the act from p. 1390), the Regina Caeli prayed with the faithful at its close." + ' ' + WITH_ANGELUS_RULING,
  },
  'AAS:83:476': {
    documentId: 'mag:ioannes-paulus-ii/discourse-address-1990-10-14',
    evidence: "AAS-83-1991-ocr.pdf (pdftotext -layout, read 2026-12-27) p. 478 l. 23104: 'vi animano; a Lei adesso ci rivolgiamo con la preghiera dell'Angelus.' -- the address to the people of Genoa (the act from p. 476, headed 'Ianuae, in Italia, ad cives congregatos habita'), whose last words introduce the Angelus." + ' ' + WITH_ANGELUS_RULING,
  },
  'AAS:93:448': {
    documentId: 'mag:ioannes-paulus-ii/discourse-address-2001-03-16',
    evidence: "AAS-93-2001-ocr.pdf (pdftotext -layout, read 2026-12-27) p. 449 l. 19440: 'Al termine del discorso, dopo la preghiera dell'« Angelus Domini», il Santo / Padre ha detto:' -- the address to the plenary of the Pontifical Council for Social Communications (16 March 2001, the act from p. 448), the words after the Angelus printed with it." + ' ' + WITH_ANGELUS_RULING,
  },
  'AAS:100:544': {
    documentId: 'mag:benedictus-xvi/homily-2008-07-20',
    evidence: "agosto-2008.pdf (pdftotext -layout, read 2026-12-27) p. 550 l. 1452: 'Expleta eucharistica celebratione, post antiphonam “Angelus” Summus Pon- / tifex omnibus valedixit:' -- the closing Mass of World Youth Day, Sydney (20 July 2008, the homily from p. 544), the farewell after the Angelus printed with it." + ' ' + WITH_ANGELUS_RULING,
  },
  'AAS:106:461': {
    documentId: 'mag:franciscus-i/homily-2014-05-25',
    evidence: "acta-giugno2014.pdf (pdftotext -layout, read 2026-12-27) p. 463 l. 1451: '(è seguita la recita del Regina Caeli, preceduta dalle parole del Papa)' -- the Mass in Manger Square, Bethlehem (25 May 2014, the homily from p. 461), the Regina Caeli after it." + ' ' + WITH_ANGELUS_RULING,
  },
  'AAS:107:547': {
    documentId: 'mag:franciscus-i/discourse-address-2015-06-05',
    evidence: "acta-giugno2015.pdf (pdftotext -layout, read 2026-12-27) p. 549 l. 1997: 'Possiamo pregare insieme l’Angelus.' -- the address to the Pontifical Mission Societies (5 June 2015, the act from p. 547), its last words." + ' ' + WITH_ANGELUS_RULING,
  },
  'AAS:108:724': {
    documentId: 'mag:franciscus-i/discourse-address-2016-06-04',
    evidence: "acta-luglio2016.pdf (pdftotext -layout, read 2026-12-27) p. 726 l. 550: 'E vi invito a pregare insieme l’Angelus.' -- the address to the Pontifical Mission Societies (4 June 2016, the act from p. 724), its last words." + ' ' + WITH_ANGELUS_RULING,
  },
  'AAS:108:1105': {
    documentId: 'mag:franciscus-i/discourse-address-2016-09-17',
    evidence: "acta-ottobre2016.pdf (pdftotext -layout, read 2026-12-27) p. 1113 l. 2380: 'Vi invito a pregare insieme l’Angelus. È mezzogiorno.' -- the audience for the meeting of papal representatives (17 September 2016, the act from p. 1105), its last words." + ' ' + WITH_ANGELUS_RULING,
  },
  'AAS:109:359': {
    documentId: 'mag:franciscus-i/discourse-address-2017-03-17',
    evidence: "acta-aprile2017.pdf (pdftotext -layout, read 2026-12-27) p. 363 l. 1084: 'Vi invito – è l’ora – a pregare l’Angelus insieme: “Angelus Domini…” / [Benedizione]' -- the address to the course on the internal forum of the Apostolic Penitentiary (17 March 2017, the act from p. 359), its close." + ' ' + WITH_ANGELUS_RULING,
  },
  'AAS:111:862': {
    documentId: 'mag:franciscus-i/discourse-address-2019-05-10',
    evidence: "acta-giugno2019.pdf (pdftotext -layout, read 2026-12-27) p. 873 l. 1813: 'Grazie tante, pregate per me e vi invito a pregare insieme / il Regina Caeli.' -- the address to the UISG plenary (10 May 2019, the act from p. 862), its last words." + ' ' + WITH_ANGELUS_RULING,
  },
  'AAS:111:899': {
    documentId: 'mag:franciscus-i/discourse-address-2019-06-06',
    evidence: "acta-giugno2019.pdf (pdftotext -layout, read 2026-12-27) p. 901 l. 2951: 'È mezzogiorno, preghiamo il Regina Caeli insieme.' -- the address to the congress of the national vocations services of Europe (6 June 2019, the act from p. 899), its last words." + ' ' + WITH_ANGELUS_RULING,
  },
  'AAS:114:96': {
    documentId: 'mag:franciscus-i/discourse-address-2021-12-05',
    evidence: "acta-gennaio2022.pdf (pdftotext -layout, read 2026-12-27) p. 100 l. 3722: 'Adesso preghiamo la Madonna tutti insieme.' -- and l. 3724 '[Angelus]'; the visit to the refugees at Mytilene (5 December 2021, the act from p. 96), its close." + ' ' + WITH_ANGELUS_RULING,
  },
  'AAS:114:645': {
    documentId: 'mag:franciscus-i/homily-2022-04-03',
    evidence: "acta-maggio2022.pdf (pdftotext -layout, read 2026-12-27) p. 648 l. 3514: 'Angelus al termine della Messa' -- the Mass at the Granaries, Floriana (3 April 2022, the homily from p. 645), the Angelus address printed after it." + ' ' + WITH_ANGELUS_RULING,
  },
  'AAS:114:1363': {
    documentId: 'mag:franciscus-i/discourse-address-2022-10-26',
    evidence: "acta-novembre2022.pdf (pdftotext -layout, read 2026-12-27) p. 1380 l. 1967: 'Grazie tante, cari! Adesso preghiamo la Madonna perché ci aiuti tutti.' -- and ll. 1969-1971 '[Angelus domini …]', '[Benedizione]'; the meeting with seminarians and priests studying in Rome (the act from p. 1363, its footnote 'Die 26 Octobris 2022'), its close." + ' ' + WITH_ANGELUS_RULING,
  },
  'AAS:115:550': {
    documentId: 'mag:franciscus-i/homily-2023-04-30',
    evidence: "acta-maggio2023.pdf (pdftotext -layout, read 2026-12-27) p. 553 l. 2846: 'Parole prima della recita del Regina Caeli' -- the Mass in Kossuth Lajos Square, Budapest (30 April 2023, the homily from p. 550), the Regina Caeli address printed after it." + ' ' + WITH_ANGELUS_RULING,
  },
  'AAS:116:1261': {
    documentId: 'mag:franciscus-i/homily-2024-09-08',
    evidence: "acta-ottobre2024.pdf (pdftotext -layout, read 2026-12-27) p. 1262 l. 2666: 'prima di concludere questa celebrazione, ci rivolgiamo alla Vergine Maria / con la preghiera dell’Angelus.' -- the Mass at the Sir John Guise Stadium, Port Moresby (8 September 2024, the homily from p. 1261), the Angelus at its close." + ' ' + WITH_ANGELUS_RULING,
  },
  'AAS:116:1330': {
    documentId: 'mag:franciscus-i/homily-2024-09-29',
    evidence: "acta-ottobre2024.pdf (pdftotext -layout, read 2026-12-27) p. 1334 l. 5251: 'Ci rivolgiamo ora alla Vergine Maria recitando insieme l’Angelus.' -- the Mass at the King Baudouin Stadium, Brussels (29 September 2024, the homily from p. 1330), the Angelus at its close." + ' ' + WITH_ANGELUS_RULING,
  },
};
