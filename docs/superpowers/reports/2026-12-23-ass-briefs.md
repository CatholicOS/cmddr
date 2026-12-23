# The ASS briefs the scan misses

A measurement of what the *Acta Sanctae Sedis* scanner (`tools/src/acta/ass.ts`) does not yet find among the pope's briefs and saints' acts, taken against the local volume store ASS 1-41 (1865-1908) and the committed entries and summa fixtures. It changes no scanner behaviour; each later rule of phase 2c-iii quotes the count it drives down.

*Claimed* in sections 2 and 3 means only that a scanned entry stands on the row's page of its volume; a page that carries several acts may be over-claimed.

| Section | Total | Held / claimed | Missed | Page unresolved |
|---|---:|---:|---:|---:|
| 1. Ring datelines in the store | 191 | 124 | 67 | - |
| 2. Brief rows of the summa outside the papal part | 53 | 26 | 25 | 2 |
| 3. Saints' acts (summa rows and Index alphabeticus) | 34 | 8 | 23 | 3 |

## 1. Ring datelines

191 lines of the store text read `sub Annulo Piscatoris` (all four capitalisations, `RING_RE`); 124 sit in the dateline of a scanned entry and 67 do not. A line is *held* when a scanned entry's `evidence.dateline`, on its page or up to sixty pages before it, contains the ring and the words after it. For the rest the reason is, in this order, `not-at-rome` (a `Datum` in the five lines around it that is not `Datum Romae`), `no-pontificatus` (no *Pontificatus Nostri* in them), `defect:<reason>` (the scan wrote a defect row for that page) or `unexplained`.

| Reason | Lines |
|---|---:|
| held by an entry | 124 |
| not-at-rome | 0 |
| no-pontificatus | 23 |
| defect | 30 |
| unexplained | 14 |

| Volume | Ring lines | Held | Missed |
|---|---:|---:|---:|
| ASS 1 (1865) | 3 | 0 | 3 |
| ASS 2 (1867) | 5 | 1 | 4 |
| ASS 3 (1867) | 8 | 5 | 3 |
| ASS 4 (1868) | 6 | 3 | 3 |
| ASS 5 (1869) | 6 | 3 | 3 |
| ASS 6 (1870) | 7 | 5 | 2 |
| ASS 7 (1872) | 1 | 0 | 1 |
| ASS 8 (1874) | 1 | 0 | 1 |
| ASS 9 (1876) | 10 | 7 | 3 |
| ASS 10 (1877) | 4 | 1 | 3 |
| ASS 11 (1878) | 4 | 2 | 2 |
| ASS 12 (1879) | 2 | 1 | 1 |
| ASS 13 (1880) | 6 | 5 | 1 |
| ASS 14 (1881) | 1 | 1 | 0 |
| ASS 15 (1882) | 3 | 0 | 3 |
| ASS 16 (1883) | 2 | 0 | 2 |
| ASS 17 (1884) | 1 | 0 | 1 |
| ASS 18 (1885) | 2 | 1 | 1 |
| ASS 19 (1886) | 6 | 4 | 2 |
| ASS 20 (1887) | 3 | 2 | 1 |
| ASS 21 (1888) | 4 | 3 | 1 |
| ASS 22 (1889) | 5 | 1 | 4 |
| ASS 24 (1891) | 5 | 2 | 3 |
| ASS 25 (1892) | 2 | 1 | 1 |
| ASS 26 (1893) | 3 | 2 | 1 |
| ASS 27 (1894) | 1 | 0 | 1 |
| ASS 28 (1895) | 5 | 2 | 3 |
| ASS 29 (1896) | 2 | 1 | 1 |
| ASS 30 (1897) | 1 | 1 | 0 |
| ASS 32 (1899) | 3 | 2 | 1 |
| ASS 33 (1900) | 5 | 4 | 1 |
| ASS 34 (1901) | 6 | 4 | 2 |
| ASS 35 (1902) | 13 | 10 | 3 |
| ASS 36 (1903) | 18 | 18 | 0 |
| ASS 37 (1904) | 9 | 6 | 3 |
| ASS 38 (1905) | 4 | 4 | 0 |
| ASS 39 (1906) | 7 | 6 | 1 |
| ASS 40 (1907) | 5 | 5 | 0 |
| ASS 41 (1908) | 12 | 11 | 1 |

### Ring lines no entry holds

| Volume | Page | Reason | Line |
|---|---:|---|---|
| ASS 1 | 581 | `defect:no-heading` | Datum Romae apud S. Petrum sub Annulo Piscatoris die XII. |
| ASS 1 | 742 | `no-pontificatus` | posuere , Clausurae monasticae legem                                                         apud S. Petrum s… |
| ASS 1 | 746 | `unexplained` | Datum Romae apud S. Petrum sub annulo Piscatoris die XIII. |
| ASS 2 | 183 | `defect:no-heading` | Datum Romae apud S. Petrum sub annulo Piscatoris die IX. |
| ASS 2 | 361 | `no-pontificatus` | stolica item Nostra Auctoritate vi prae­                                            ctum Petrum sub annulo Pi… |
| ASS 2 | 535 | `no-pontificatus` | primis vesperis usque ad occasum solis                                                            sub Annulo … |
| ASS 2 | 536 | `defect:no-heading` | sibi aggregandi, eisque omnes et singu­                                      Annulo Piscatoris die iv. Novemb… |
| ASS 3 | 177 | `no-pontificatus` | cas quoque Nostras Litteras, annulo Piscatoris obsignatas, ac |
| ASS 3 | 195 | `no-pontificatus` | proximum a die, quo praesentes sub Annulo Piscatoris, et aliae |
| ASS 3 | 385 | `no-pontificatus` | » Datum Romae apud Sanctum Petrum sub annulo Piscatoris |
| ASS 4 | 119 | `no-pontificatus` | alias Nostras Litteras Annulo Piscatoris obsignatas incipientes |
| ASS 4 | 576 | `defect:no-heading` | plenariam similiter omnium pecca­                                         sub annulo Piscatoris die x. Iulii |
| ASS 4 | 679 | `unexplained` | » Datum Romae apud S. Petrum sub Annulo Piscatoris die |
| ASS 5 | 403 | `no-pontificatus` | « Datum Romae apud Sanctum Petrum sub Annulo Piscatoris |
| ASS 5 | 526 | `no-pontificatus` | Religiosas, expeditis sub annulo Piscatoris die XXIII Februarii |
| ASS 5 | 529 | `no-pontificatus` | annulo Piscatoris die quinta huius mensis, Nobis officium ac |
| ASS 6 | 170 | `defect:no-heading` | sub annulo Piscatoris die xxvi Mar­                         iniustitiam expulsis, aliquot Pontifi­ |
| ASS 6 | 187 | `no-pontificatus` | gnum omnibus et singulis praesenti­                    sub annulo Piscatoris die XIV No. |
| ASS 7 | 103 | `defect:no-heading` | « Datum Romae apud Sanctum Petrum sub annulo Piscatoris |
| ASS 8 | 377 | `unexplained` | mae apud S. Petrum sub Annulo Piscatoris die XIX Martii |
| ASS 9 | 515 | `defect:no-date` | tram sub annulo Piscatoris die decimaquinta septembris |
| ASS 9 | 620 | `defect:no-heading` | Mariam Maiorem sub Annulo Piscatoris die xx februa­ |
| ASS 9 | 622 | `defect:no-heading` | apud Sanctum Petrum sub annulo Piscatoris die xx apri­ |
| ASS 10 | 47 | `defect:no-heading` | sub annulo Piscatoris. Die 10 iu­                                                     consentiente, seu tacit… |
| ASS 10 | 201 | `no-pontificatus` | mae apud S, Marcum su!) annulo Piscatoris die 1. Septem­ |
| ASS 10 | 415 | `defect:no-heading` | Datum Romae apud Sanctum Petrum sub annulo Piscatoris die XVI. Novem­ |
| ASS 11 | 52 | `unexplained` | Datum Romae, apud S. Petrum, sub annulo Piscatoris |
| ASS 11 | 289 | `defect:no-date` | Datum Romae apud Sanctum Petrum sub Annulo Piscatoris |
| ASS 12 | 637 | `no-pontificatus` | Datum Romae apud s. Petrum sub Annulo piscatoris XIII |
| ASS 13 | 567 | `unexplained` | Datum Romae apud s. Petrum sub Annulo Piscatoris die VI |
| ASS 15 | 53 | `unexplained` | Datum Romae apud S. Petrum sub Annulo Piscatoris die VII. Iulii |
| ASS 15 | 56 | `unexplained` | Latum Romae apud Sanctum Petrum sub Annulo Piscatoris die |
| ASS 15 | 450 | `unexplained` | Datum Romae apud s. Petrum sub Annulo Piscatoris , die VT |
| ASS 16 | 63 | `defect:no-heading` | Datum Romae, apud s. Mariam Maiorem, sub annulo Piscatoris, |
| ASS 16 | 211 | `defect:no-heading` | Datum Romae apud S. Petrum sub annulo Piscatoris die XXIV |
| ASS 17 | 178 | `unexplained` | Datum Romae sub annulo Piscatoris anno millesimo octingen­ |
| ASS 18 | 602 | `defect:no-heading` | Datum Romae apud S. Petrum sub Annulo Piscatoris die |
| ASS 19 | 427 | `no-pontificatus` | per Litteras sub annulo Piscatoris, anteactis mensibus pro viderat |
| ASS 19 | 522 | `no-pontificatus` | Litteras sub annulo Piscatoris anteactis mensibus pro­ |
| ASS 20 | 223 | `no-pontificatus` | rat in antecessum per Suas Litteras sub annulo Piscatoris: |
| ASS 21 | 259 | `no-pontificatus` | anno superiore datas sub annulo Piscatoris, Apostolicum Sacerdo­ |
| ASS 22 | 61 | `defect:no-heading` | sub Annulo Piscatoris die VII Iulii                                         rum Antistitum, qui Romam con­ |
| ASS 22 | 63 | `no-pontificatus` | Romani tit. X de Translatione Fe­                                           Petrum sub Annulo Piscatoris die |
| ASS 22 | 203 | `no-pontificatus` | Datum Romae apud sanctum Petrum sub annulo Piscatoris die |
| ASS 22 | 410 | `defect:no-heading` | sis haberetur. Datum Romae, apud S. Petrum sub Annulo Piscatoris |
| ASS 24 | 131 | `defect:no-heading` | trum sub Annulo Piscatoris die xxi Iulii MDCCCXCI, Pontificatus |
| ASS 24 | 192 | `unexplained` | Datum Romae apud S. Petrum sub Annulo Piscatoris, die |
| ASS 24 | 264 | `defect:no-heading` | Datum Romae apud S. Petrum sub annulo Piscatoris die XV. Iunii |
| ASS 25 | 15 | `defect:no-heading` | Datum Romae apud S. Petrum, sub annulo Piscatoris, die |
| ASS 26 | 374 | `defect:no-heading` | Datum Romae apud S. Petrum sub annulo Piscatoris die |
| ASS 27 | 79 | `defect:no-heading` | Romae apud S. Petrum sub annulo Piscatoris die VI Aprilis |
| ASS 28 | 112 | `unexplained` | Romae apud S. Petrum sub annulo Piscatoris, die 16 Maii 1851. |
| ASS 28 | 430 | `defect:no-heading` | S. Petrum sub annulo Piscatoris die xxiv Septembris MDCCCXCV |
| ASS 28 | 438 | `defect:no-heading` | Datum Romae apud Sanctum Petrum sub annulo Piscatoris |
| ASS 29 | 755 | `unexplained` | Datum Romae apud S. Petrum sub annulo Piscatoris die |
| ASS 32 | 755 | `no-pontificatus` | S. Petrum sub annulo Piscatoris die xvni Aprilis MCM, Ponti- |
| ASS 33 | 303 | `defect:no-heading` | Datum Romae apud S. Petrum sub annulo Piscatoris die |
| ASS 34 | 426 | `unexplained` | Datum Romae apud S. Petrum sub annulo Piscatoris 21 De­ |
| ASS 34 | 552 | `defect:no-heading` | Datum Romae apud S. Petrum sub annulo Piscatoris die 13 Mar­ |
| ASS 35 | 32 | `no-pontificatus` | tii 1857, et per litteras sub Annulo Piscatoris, incip. Ad uni­ |
| ASS 35 | 661 | `defect:no-heading` | Datum Romae apud S. Petrum sub annulo Piscatoris, die |
| ASS 35 | 662 | `defect:no-heading` | Datum Romae apud S. Petrum sub annulo Piscatoris, die |
| ASS 37 | 634 | `defect:no-date` | Datum Romae, apud S. Petrum sub annulo Piscatoris |
| ASS 37 | 641 | `unexplained` | Datum Romae apud S. Petrum sdb annulo Piscatoris die |
| ASS 37 | 684 | `defect:no-date` | Datum Romae apud S. Petrum sub annulo piscatoris die' |
| ASS 39 | 574 | `no-pontificatus` | sub annulo Piscatoris expeditae fuissent, et inter Acta referri |
| ASS 41 | 664 | `no-pontificatus` | stolicae Litterae sub plumbo vel sub annulo Piscatoris datae |

## 2. Brief rows of the summa outside the papal part

53 rows of the summae, outside the papal part `parseSummaPapalPart` reads, begin `Breve`, `Litterae in forma brevis` or `Litterae decretales`; 26 stand on a page a scanned entry claims, 25 do not, and 2 end in a page token the OCR leaves unreadable (page unresolved, listed below). 12 of them name a beatification.

Read by `parseSummaBriefRows` (`tools/src/acta/summa.ts`). A row's heading is the last section heading before it in column-read order (`splitColumns` reads the left column, then the right), so a right-column row can carry the heading of the left column's last section: ASS 38 (1905) 417 files its two `EX SECRETARIA BREVIUM` beatification briefs (133, 197) under `EX SACRO CONSISTORIO`.

| Heading | Rows | Claimed | Page unresolved |
|---|---:|---:|---:|
| (before any heading) | 7 | 3 | 0 |
| EX ACTIS CONCISTORIALIBUS | 1 | 1 | 0 |
| EX S. C. EP. ET REG. | 2 | 1 | 0 |
| EX S. CONGR. BREVIUM | 2 | 1 | 0 |
| EX S. CONGR. RITUUM | 1 | 0 | 0 |
| EX S. CONGREGATIONE BREVIUM. | 2 | 1 | 0 |
| EX SACRO CONSISTORIO | 2 | 1 | 0 |
| EX SECRETARIA BREVIUM | 36 | 18 | 2 |

| Volume | Page | Heading | Row | Claimed |
|---|---:|---|---|---|
| ASS 9 | 167 | (before any heading) | Breve SSmi D. N. Pii Papae IX ad Emum Archiepiscopum Bononiensem, quo indulgentiae quaedam conceduntur, | yes |
| ASS 9 | 169 | (before any heading) | Breve S. Pontificis Pii Papae VI, quo variae conceduntur indulgentiae recitantibus hymnum Veni Creator, | no |
| ASS 9 | 514 | (before any heading) | Breve, quo plenaria conceditur indulgentia fidelibus Dioecesis Brugensis pro octava festivitatis omnium Sanct… | no |
| ASS 9 | 509 | (before any heading) | Breve, quo variae conceduntur indulgentiae recitantibus hymn., Veni Creator, | no |
| ASS 9 | 511 | (before any heading) | Breve, quo extenduntur ad alias Dioeceses indulgentiae pro una tantum concessae, quoad S. Sca- pulare SSmi Co… | yes |
| ASS 9 | 513 | (before any heading) | Breve, quo indulgentia 300 dierum conceditur cuidam piae Societati Dioecesis Firmanae, | no |
| ASS 10 | 69 | EX ACTIS CONCISTORIALIBUS | Breve Sanctissimi D. N. concedens plenariam indulgentiam occasione sui quinquagesimi anni Episcopalis honoris | yes |
| ASS 11 | 289 | EX S. CONGREGATIONE BREVIUM. | Breve SSmi D. N. Leonis Papae XIII, quo editio gradualis Romani, iam confecta, nec non antiphonarii et psalte… | no |
| ASS 11 | 594 | EX S. CONGREGATIONE BREVIUM. | Breve, quo indulgentia tercentum dierum conceditur illi qui iacula- toriae Sia benedetta etc. adiecerit Madre… | yes |
| ASS 12 | 331 | EX S. CONGR. RITUUM | Litterae in forma brevis, quibus conceditur, ut in universa ecclesia festum et officium Immacu- culatae Conce… | no |
| ASS 12 | 588 | EX S. CONGR. BREVIUM | Breve quo Sodalitates ab adoratione perpetua SSmi Sacramenti etc. nuncupatae, plenaria ditantur Indulgentia, … | yes |
| ASS 12 | 636 | EX S. CONGR. BREVIUM | Litterae in forma Brevis, quibus Vicariatus Apostolicus Hu-nam dividitur in duas partes, septem- trionalem et… | no |
| ASS 13 | 565 | EX SECRETARIA BREVIUM | Breve: quo conceduntur speciales indulgentiae peregrinantes ad sanctuaria insigniora, tum Romae tum italiae t… | no |
| ASS 15 | 49 | EX SECRETARIA BREVIUM | Breve; quo una eademque constituitur formula absolutionis, tum generalis, tum in articulo mortis, et benedict… | no |
| ASS 15 | 54 | EX SECRETARIA BREVIUM | Breve; quo nonnulla inseruntur sanctorum officia ^Kalendario tum universali , tum cleri Romani ; simulque pra… | no |
| ASS 15 | 449 | EX SECRETARIA BREVIUM | Breve; quo Sodalitio ab adoratione reparatrice nuncupato variae conceduntur Indulgentiae | no |
| ASS 20 | 369 | (before any heading) | Litterae in forma Brevis, quibus SS. Pater concedit ut Patriarhaè, Archiepiscopi et Episcopi birreto violacei… | yes |
| ASS 25 | 8 | EX SECRETARIA BREVIUM | Litterae in forma brevis ; de institutione Consociationis Sacrae Familiae unicae et universalis | no |
| ASS 26 | 168 | EX S. C. EP. ET REG. | Litterae in forma brevis, quibus validatur decretum praecedens | yes |
| ASS 26 | 440 | EX S. C. EP. ET REG. | Litterae in forma Brevis, quibus privilegia et indulgentiae conceduntur | no |
| ASS 27 | 58 | EX SECRETARIA BREVIUM | Litterae in forma brevis, quibus in Borussia instituitur dies pro precibus solemnibus agendis | no |
| ASS 27 | 75 | EX SECRETARIA BREVIUM | Breve, quo indulgetur tuto procedi posse ad solemnem beatificationem ven. servi Dei Ioannis de Avila | no |
| ASS 27 | 645 | EX SECRETARIA BREVIUM | Breve SSmi. D. N. Leonis XIII, quo Catholicis commendantur peculiares preces per solemnia sacrae Pentecostes | yes |
| ASS 28 | 312 | EX SECRETARIA BREVIUM | Breve SSmi. D. N. Leonis XIII, quo approbantur constitutiones Congregationis a SS. Sacramento | yes |
| ASS 28 | 683 | EX SECRETARIA BREVIUM | Breve SSmi D. N. Leonis XIII, quo plura indulgentur privilegia pe- regrinantibus ad Sancta Palaestinae loca | yes |
| ASS 29 | 636 | EX SECRETARIA BREVIUM | Breve quo conceditur indulgentia plenaria occasione exeuntis anni 25, quo Leo XIII adscriptus fuit in tertio … | yes |
| ASS 29 | 753 | EX SECRETARIA BREVIUM | Breve SSmi D. N. Leonis XIII, quo ad dignitatem Archisodalitatis e- vehitur Sodalitas erecta in Aede ss. Andr… | no |
| ASS 30 | 280 | EX SECRETARIA BREVIUM | Breve quo celestis patronus coetuum eucharisticorum constituitur S. Paschalis Baylon | no |
| ASS 30 | 282 | EX SECRETARIA BREVIUM | Breve quoad solemnia celebranda Carpineti occasione sexti saeculi abeuntis ab obitu S. Ludovici Archiepiscopi… | no |
| ASS 30 | 478 | EX SECRETARIA BREVIUM | Breve, quo indulgentia plenaria donatur fidelis, qui per tredecim ferias tertias, vel dominicas continuas vac… | yes |
| ASS 32 | 757 | EX SECRETARIA BREVIUM | Breve quo conceditur indulgentia tercentum dierum recitantibus orationem in calce relatam, in honorem Mariae … | yes |
| ASS 33 | 401 | EX SECRETARIA BREVIUM | Breve quo indulgentia centum dierum conceditur recitantibus orationem pro conversione hebraeorum et turcarum | yes |
| ASS 33 | 404 | EX SECRETARIA BREVIUM | Breve quo indulgentia tercentum dierum conceditur recitantibus orationem, Mariae auxiliatrici dicatam | no |
| ASS 34 | 636 | EX SECRETARIA BREVIUM | Breve, quo indulgentia plenaria conceditur visitantibus ecclesias Patrum Capuccinorum in quibusdam anni diebus | yes |
| ASS 34 | 636 | EX SECRETARIA BREVIUM | Breve, quo conceduntur indulgentiae favore Scapularis sacrorum Cordium Iesu et Mariae | yes |
| ASS 35 | 578 | EX SECRETARIA BREVIUM | Breve quo plures conceduntur indulgentiae Pio Operi « ab indu- mentis pauperum » nuncupato | yes |
| ASS 35 | 580 | EX SECRETARIA BREVIUM | Breve quo Archiepiscopo Taurinensi committitur facultas solemniter coronandi imaginem Mariae SS. Auxiliatricis | yes |
| ASS 35 | 582 | EX SECRETARIA BREVIUM | Breve institutionis Archisodalitatis Eucharistici Cordis Iesu in Templo S. Ioachimi de Urbe | yes |
| ASS 35 | 659 | EX SECRETARIA BREVIUM | Breve quo Sanctuarium Genestanum B. M. V. titulo « Matris Boni Consilii » ad Basilicam Minorem evehitur | no |
| ASS 35 | 661 | EX SECRETARIA BREVIUM | Breve quo Ecclesia Parochialis Valentina SS. Bartholomaei Apostoli et Michaelis Archangeli in Collegiatam eri… | no |
| ASS 36 | 593 | EX SECRETARIA BREVIUM | Breve Pii PP. X ad ephemerides Les Missions Catholiques | yes |
| ASS 37 | 634 | EX SECRETARIA BREVIUM | Breve solemnis beatificationis Ven. Servi Dei Gasparis del Bufalo | no |
| ASS 38 | 133 | EX SACRO CONSISTORIO | Breve solemnis Beatificationis Ven. Ioannis Mariae Baptistae Vian- ag- | no |
| ASS 38 | 197 | EX SACRO CONSISTORIO | Breve solemnis Beatificationis Venn. Agathangeli Vendomensis et Cassiani Nannetensis | yes |
| ASS 39 | 263 | EX SECRETARIA BREVIUM | Brevia solemnis beatificationis Venn. Marci Crisini, Stephani Pongra- czii et Melchioris Grodeczii; nec non V… | yes |
| ASS 40 | 195 | EX SECRETARIA BREVIUM | Breve solemnis beatificationis Ven. Iuliae Billiart | no |
| ASS 40 | 203 | EX SECRETARIA BREVIUM | Breve solemnis beatificationis VV. Martyrum Tunquinensium | no |
| ASS 40 | 457 | EX SECRETARIA BREVIUM | Breve solemnis beatificationis VV. Monialium Compendiensium | yes |
| ASS 41 | 301 | EX SECRETARIA BREVIUM | Breve quo sacerdotibus qui operam suam impendent pio Operi Propagationis Fidei facultas benedicendi Rosaria e… | yes |
| ASS 41 | 748 | EX SECRETARIA BREVIUM | Breve beatificationis Ven. Servae Dei Mariae Magdalenae Postel, in- stitutricis sororum scholarum christianar… | yes |
| ASS 41 | 766 | EX SECRETARIA BREVIUM | Breve beatificationis Ven. Servi Dei Gabrielis a dolorosa Virgine, clerici professi congregationis Clericorum… | yes |

### Unclaimed brief rows and what became of each

25 rows: 22 are answered by a curated reading in `ASS_READINGS` (the page quoted, the act created later) and 3 are no papal act of the registry's, for the reason given.

| Volume | Page | Row | Resolution |
|---|---:|---|---|
| ASS 9 | 169 | Breve S. Pontificis Pii Papae VI, quo variae conceduntur indulgentiae… | a brief of Pius VI (26 April 1796) printed as the text of an indulgence decree of 1875-76; Pius VI is not in the pope table (`ACTA_POPES` begins with Pius IX), so no entry can carry it |
| ASS 9 | 514 | Breve, quo plenaria conceditur indulgentia fidelibus Dioecesis Brugen… | curated reading `ASS:9:515` (the summa's page is a page off: the act opens on the next) |
| ASS 9 | 509 | Breve, quo variae conceduntur indulgentiae recitantibus hymn., Veni C… | a second brief of Pius VI, *Vehementer Nos* (26 May 1796), printed beside the first, *Salvator Noster* (26 April 1796, ASS 9:169); also outside the pope table |
| ASS 9 | 513 | Breve, quo indulgentia 300 dierum conceditur cuidam piae Societati Di… | curated reading `ASS:9:513` |
| ASS 11 | 289 | Breve SSmi D. N. Leonis Papae XIII, quo editio gradualis Romani, iam … | curated reading `ASS:11:289` |
| ASS 12 | 331 | Litterae in forma brevis, quibus conceditur, ut in universa ecclesia … | the *Decretum Urbis et Orbis* of the Congregation of Rites that orders the brief, not the brief: it is not a papal act |
| ASS 12 | 636 | Litterae in forma Brevis, quibus Vicariatus Apostolicus Hu-nam dividi… | curated reading `ASS:12:636` |
| ASS 13 | 565 | Breve: quo conceduntur speciales indulgentiae peregrinantes ad sanctu… | curated reading `ASS:13:565` |
| ASS 15 | 49 | Breve; quo una eademque constituitur formula absolutionis, tum genera… | curated reading `ASS:15:49` |
| ASS 15 | 54 | Breve; quo nonnulla inseruntur sanctorum officia ^Kalendario tum univ… | curated reading `ASS:15:54` |
| ASS 15 | 449 | Breve; quo Sodalitio ab adoratione reparatrice nuncupato variae conce… | curated reading `ASS:15:449` |
| ASS 25 | 8 | Litterae in forma brevis ; de institutione Consociationis Sacrae Fami… | curated reading `ASS:25:8` |
| ASS 26 | 440 | Litterae in forma Brevis, quibus privilegia et indulgentiae concedunt… | curated reading `ASS:26:440` |
| ASS 27 | 58 | Litterae in forma brevis, quibus in Borussia instituitur dies pro pre… | curated reading `ASS:27:58` |
| ASS 27 | 75 | Breve, quo indulgetur tuto procedi posse ad solemnem beatificationem … | curated reading `ASS:27:75` |
| ASS 29 | 753 | Breve SSmi D. N. Leonis XIII, quo ad dignitatem Archisodalitatis e- v… | curated reading `ASS:29:753` |
| ASS 30 | 280 | Breve quo celestis patronus coetuum eucharisticorum constituitur S. P… | curated reading `ASS:30:280` |
| ASS 30 | 282 | Breve quoad solemnia celebranda Carpineti occasione sexti saeculi abe… | curated reading `ASS:30:282` |
| ASS 33 | 404 | Breve quo indulgentia tercentum dierum conceditur recitantibus oratio… | curated reading `ASS:33:404` |
| ASS 35 | 659 | Breve quo Sanctuarium Genestanum B. M. V. titulo « Matris Boni Consil… | curated reading `ASS:35:659` |
| ASS 35 | 661 | Breve quo Ecclesia Parochialis Valentina SS. Bartholomaei Apostoli et… | curated reading `ASS:35:661` |
| ASS 37 | 634 | Breve solemnis beatificationis Ven. Servi Dei Gasparis del Bufalo | curated reading `ASS:37:634` |
| ASS 38 | 133 | Breve solemnis Beatificationis Ven. Ioannis Mariae Baptistae Vian- ag- | curated reading `ASS:38:133` |
| ASS 40 | 195 | Breve solemnis beatificationis Ven. Iuliae Billiart | curated reading `ASS:40:195` |
| ASS 40 | 203 | Breve solemnis beatificationis VV. Martyrum Tunquinensium | curated reading `ASS:40:203` |

### Brief rows whose page the OCR leaves unreadable

2 brief rows end in a page token `normalisePage` rejects (`parseSummaUnreadBriefRows`); they are closed there, not run into the next row, and listed here. ASS 40's Bonaventura a Barcinone (`3st5`, the act opens at p. 325) is curated as `ASS:40:325`; ASS 41's Barat (`7$7`, p. 757) is a scanned entry's page already.

| Volume | Heading | Row |
|---|---|---|
| ASS 40 | EX SECRETARIA BREVIUM | Breve solemnis beatificationis Ven. Bonaventurae a Barcinone |
| ASS 41 | EX SECRETARIA BREVIUM | Breve beatificationis Ven. Servae Dei Magdalenae Sophiae Barat, institutricis Societatis … |

Beatification briefs among them, by volume: ASS 27 (1894) 1, ASS 37 (1904) 1, ASS 38 (1905) 2, ASS 39 (1906) 1, ASS 40 (1907) 4, ASS 41 (1908) 3. The earliest is ASS 27; ASS 1-26 (1865-1894) list none. Volumes after it with none: ASS 28-36 (1895-1904).

## 3. Saints' acts

34 entries name a beatification, a canonisation or decretal letters: the rows of section 2 and of the papal part that read `beatific`, `canoniz` or `decretal`, and the entries under BEATIFICATIONES and CANONIZATIONES in the *Index alphabeticus* of ASS 38-39 (1905-1906). The section 2 rows include those whose page the OCR leaves unreadable. 8 stand on a page a scanned entry claims and 23 do not; 3 have no readable page (the summa's or the index's page token is unreadable), so they are marked *page unresolved*, neither claimed nor missed. The Index alphabeticus also lists decrees of the Congregation of Rites, which are not papal acts: they are counted here so that the scanner's own pages can be told from them. The BEATIFICATIONES and CANONIZATIONES heads found: ASS 38 2, ASS 39 2.

| Volume | Page | Where | Text | Claimed |
|---|---:|---|---|---|
| ASS 27 | 75 | summa, EX SECRETARIA BREVIUM | Breve, quo indulgetur tuto procedi posse ad solemnem beatificationem ven. servi Dei Ioannis de Avila | no |
| ASS 37 | 634 | summa, EX SECRETARIA BREVIUM | Breve solemnis beatificationis Ven. Servi Dei Gasparis del Bufalo | no |
| ASS 38 | 133 | summa, EX SACRO CONSISTORIO | Breve solemnis Beatificationis Ven. Ioannis Mariae Baptistae Vian- ag- | no |
| ASS 38 | 197 | summa, EX SACRO CONSISTORIO | Breve solemnis Beatificationis Venn. Agathangeli Vendomensis et Cassiani Nannetensis | yes |
| ASS 39 | 263 | summa, EX SECRETARIA BREVIUM | Brevia solemnis beatificationis Venn. Marci Crisini, Stephani Pongra- czii et Melchioris Grodeczii; nec non V… | yes |
| ASS 40 | 195 | summa, EX SECRETARIA BREVIUM | Breve solemnis beatificationis Ven. Iuliae Billiart | no |
| ASS 40 | 203 | summa, EX SECRETARIA BREVIUM | Breve solemnis beatificationis VV. Martyrum Tunquinensium | no |
| ASS 40 | 457 | summa, EX SECRETARIA BREVIUM | Breve solemnis beatificationis VV. Monialium Compendiensium | yes |
| ASS 41 | 748 | summa, EX SECRETARIA BREVIUM | Breve beatificationis Ven. Servae Dei Mariae Magdalenae Postel, in- stitutricis sororum scholarum christianar… | yes |
| ASS 41 | 766 | summa, EX SECRETARIA BREVIUM | Breve beatificationis Ven. Servi Dei Gabrielis a dolorosa Virgine, clerici professi congregationis Clericorum… | yes |
| ASS 40 | ? | summa, EX SECRETARIA BREVIUM (page unreadable) | Breve solemnis beatificationis Ven. Bonaventurae a Barcinone | page unresolved |
| ASS 41 | ? | summa, EX SECRETARIA BREVIUM (page unreadable) | Breve beatificationis Ven. Servae Dei Magdalenae Sophiae Barat, institutricis Societatis sororum a S. Corde I… | page unresolved |
| ASS 14 | 241 | summa, papal part | Responsum Leonis XIII allocutione quam coram Eodem habuerunt Praesules quiRomam convenerant, solemnis canoniz… | no |
| ASS 30 | 10 | summa, papal part | Epistola SSmi D. N. Leonis XIII ad Emum Card. Oreglia, decanum s. Collegii, aliosque Emos Cardinales et Episc… | yes |
| ASS 36 | 257 | summa, papal part | Litterae Apostolicae Canonizationis B. Petri Fourier | no |
| ASS 36 | 641 | summa, papal part | Litterae Apostolicae Canonizationis B. Antonii Mariae Zaccaria, fundatoris Clericorum Reg. S. Pauli et Virgin… | no |
| ASS 36 | 464 | summa, papal part | Allocutio Pii PP. X occasione proclamatione Decretorum Beatificationis Marci Crisini, Stephani Pongracz et Me… | no |
| ASS 39 | 513 | summa, papal part | Litterae Decretales Pii PP. X quibus B. Alexandro Sauli et B. Gerardo Majella Sanctorum honores decernuntur .… | no |
| ASS 38 | 98 | Index alphabeticus BEATIFICATIONES | Decretum super introductione causae beatificationis Ven. Dominici Lentini 98 | no |
| ASS 38 | 166 | Index alphabeticus BEATIFICATIONES | necnon Ven. Antonii Pennacchi 166 | no |
| ASS 38 | 107 | Index alphabeticus BEATIFICATIONES | Decretum super virtutibus Ven. Gabrielis a Deipara Perdolente 107 | no |
| ASS 38 | 162 | Index alphabeticus BEATIFICATIONES | Decretum super martyrio Venn. Theresiae a S. Augustino et socia- rum eius 162 | no |
| ASS 38 | 237 | Index alphabeticus BEATIFICATIONES | item Venn. Hieronymi Hermosilla, Valentini Berrio— Ochoa, Petri Almato et Iosephi Khang 237 | no |
| ASS 38 | 133 | Index alphabeticus BEATIFICATIONES | Breve solemnis beatificationis Ven. Ioannis M. B. Vianney 133 | no |
| ASS 38 | 197 | Index alphabeticus BEATIFICATIONES | et Venn. Agathan- geli Vendomensis et Cassiani Nannetensis 197 | yes |
| ASS 38 | 242 | Index alphabeticus CANONIZATIONES | Decretum super reassumptione causae canonizationis B. Ioannae de Lestonnac 242 | no |
| ASS 39 | 13 | Index alphabeticus BEATIFICATIONES | Decretum super introductione causae pro beatificatione Ven. Magdalenae ab Austria r 13 | no |
| ASS 39 | 233 | Index alphabeticus BEATIFICATIONES | nec non Ven. Francisci Iosephi Rodigier 233 | no |
| ASS 39 | 166 | Index alphabeticus BEATIFICATIONES | Decretum super cultu Ven. Ignatii Falzon 166 | no |
| ASS 39 | 230 | Index alphabeticus BEATIFICATIONES | Decretum super confirmatione cultus SS. Placidi M. et Sigis- berti A. 23o | no |
| ASS 39 | ? | Index alphabeticus BEATIFICATIONES | Breve solemnis beatificationis Venn. Marci Crisini, Stephani Pongraczii et Melchioris Grodeczii 14Ó | page unresolved |
| ASS 39 | 263 | Index alphabeticus BEATIFICATIONES | item VeN. Stephani Bellesini 2 63. | yes |
| ASS 39 | 390 | Index alphabeticus CANONIZATIONES | Litterae decretales canonizationis B. Alexandri Sauli 390 | no |
| ASS 39 | 513 | Index alphabeticus CANONIZATIONES | et B. Gerardi Majella 513. | no |
