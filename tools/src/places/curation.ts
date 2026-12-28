/**
 * The gazetteer's curated rows (places and journeys spec §5.1, §7.2, §7a; places phase 1 plan, Task 2). A row
 * is a decision by a person and gives a `reviewed` entry; every printed form a row names quotes a line that
 * reads it (`AAS v (year) page: …`), and the liveness test (tools/test/gazetteer.test.ts) checks that the
 * quoted entry still reads that form. tools/gazetteer.ts takes these rows first, before any Wikidata lookup.
 *
 * - PLACE_ROWS: an entry (its id, item, country, `within`) and the printed forms that name it: the Rome and
 *   Vatican sites of ruling 2, Jerusalem, and every form the review queue resolved by hand. A row whose item
 *   is also found by the evidence bar for another form takes that form in, and the entry is `reviewed`.
 * - PLACE_OVERRIDES: the place of one entry, keyed `year:page`, where the line prints a form that names
 *   another place than the act's (*(Romae)* after a prison outside Rome), or reads after *apud* the place
 *   that is the site itself (no `near`), or prints no place at all where the line before gives the act's
 *   (`printed: null`: the place is given as that line prints it, `from`, and `carried`; the liveness test
 *   checks that the line before still prints `from` and that the note quotes it as the index does).
 * - PLACE_QUALIFIERS: the country a printed qualifier names (*Senae in Italia*, *Iacobopoli Chiliae*): the
 *   evidence bar then takes only a candidate of that country.
 */
import type { ActaEntry } from '../acta/index.js';

export interface PlaceRow {
  /** The place id: a slug of the English label (spec §5.1), as ruled for the Roman sites. */
  id: string;
  wikidata: string;
  /** The English label; the item's English label where omitted. */
  label?: string;
  country: string | null;
  countries?: string[];
  within?: string;
  level?: 'country' | 'region';
  /** Where Wikidata gives the item another country than the row's (Saint-Denis lies in Réunion, `RE`, which Wikidata's P17 gives as France): the builder's check then expects this one. */
  wikidataCountry?: string;
  /** Each printed form this row maps, with the line that reads it. */
  forms: Record<string, string>;
  note?: string;
}

/** Ruling 2 (spec §7.2), verbatim: "St Peter's Basilica and the Apostolic Palace are in Vatican City (`VA`); the Lateran, St Mary Major and St Paul's Outside the Walls are in Rome (`IT`), their extraterritorial status notwithstanding; Castel Gandolfo is its own place (`IT`)." */
const RULING_2 = 'ruling 2 (spec §7.2)';

export const PLACE_ROWS: readonly PlaceRow[] = [
  // ——— The common declarations' places, read from their dating lines (the owner's ruling of 2026-12-28: "place on
  // common declarations: Yes"; tools/src/acta/curation.ts ACTA_COMMON_DECLARATIONS) ———
  // The four places no index line had named. Each item read on Wikidata 2026-12-28.
  {
    id: 'athens', wikidata: 'Q1524', label: 'Athens', country: 'GR',
    forms: { Athens: "AAS 93 (2001) 513: the joint declaration with Christódoulos, dated 'Athens, at the Areopagus, 4 May 2001'" },
  },
  {
    id: 'cairo', wikidata: 'Q85', label: 'Cairo', country: 'EG',
    forms: { Cairo: "AAS 109 (2017) 511: the common declaration with Tawadros II, dated 'Cairo, 28th April 2017'" },
  },
  {
    id: 'abu-dhabi', wikidata: 'Q1519', label: 'Abu Dhabi', country: 'AE',
    forms: { 'Abu Dhabi': "AAS 111 (2019) 356: the Document on Human Fraternity, dated 'Abu Dhabi, 4 febbraio 2019'" },
  },
  {
    id: 'lund', wikidata: 'Q2167', label: 'Lund', country: 'SE',
    forms: { Lund: "AAS 108 (2016) 1260: the joint statement with the Lutheran World Federation, 'this moment of common prayer in the Cathedral of Lund'" },
  },
  // ——— The journeys of AAS 72 (1980), read since the lost-sections fix (docs/superpowers/specs/2026-12-28-acta-index-lost-sections-design.md) ———
  // Africa (May 1980) and Brazil (June-July 1980): curated, the evidence bar finding no candidate for the Latin forms, and taking
  // *Bethléem* for a hamlet of Quebec. Each item read on Wikidata 2026-12-28.
  {
    id: 'brazzaville', wikidata: 'Q3844', label: 'Brazzaville', country: 'CG',
    forms: {
      'Brazapolitana': 'AAS 72 (1980) 469: In urbe Brazapolitana, sacris ob pacem et iustitiam instaurandas Summo Pontifice litante, habita',
    },
  },
  {
    id: 'kisangani', wikidata: 'Q146723', label: 'Kisangani', country: 'CD',
    forms: {
      'Kisanganiae': 'AAS 72 (1980) 475: Kisanganiae, ante cathedrale templum B.M.V, a Rosario dicatum, habita',
    },
  },
  {
    id: 'accra', wikidata: 'Q3761', label: 'Accra', country: 'GH',
    forms: {
      'Accrae': 'AAS 72 (1980) 502: Ad Exc.mum Virum Hilla Limann, Ganae Praesidem, Accrae habita',
      'Accrae in Gana': 'AAS 72 (1980) 506: Accrae in Gana, habita precatio ad Beatam Virginem Mariam',
    },
  },
  {
    id: 'kumasi', wikidata: 'Q182059', label: 'Kumasi', country: 'GH',
    forms: {
      'Cumasiae': 'AAS 72 (1980) 513: Ad Ganeanos episcopos Cumasiae habita',
      'Cumasiae in Gana': 'AAS 72 (1980) 508: Ad Christianae doctrinae institutores Cumasiae in Gana habita',
    },
  },
  {
    id: 'porto-alegre', wikidata: 'Q40269', label: 'Porto Alegre', country: 'BR',
    forms: {
      'Portalegrensi': 'AAS 72 (1980) 901: Ad sacrorum alumnos in urbe Portalegrensi habita: Seminaria ad sacerdotalem institutionem necessaria sunt',
    },
  },
  {
    id: 'belem', wikidata: 'Q12829733', label: 'Belém', country: 'BR',
    forms: {
      // Belém do Pará, on 8 July 1980 between Recife (7 July) and Fortaleza (9-10 July): not Bethlehem, nor the Quebec hamlet the evidence bar took.
      'Bethléem': 'AAS 72 (1980) 932: In urbe Bethléem habita: grata in populum pietas, praesertim erga Beatam Virginem Mariam, fovenda',
    },
  },
  {
    id: 'fortaleza', wikidata: 'Q43463', label: 'Fortaleza', country: 'BR',
    forms: {
      'Fortalexiensi': 'AAS 72 (1980) 944: Ad Brasilienses sacros Praesules in urbe Fortalexiensi habita',
    },
  },
  {
    id: 'manaus', wikidata: 'Q40236', label: 'Manaus', country: 'BR',
    forms: {
      'Manausii': 'AAS 72 (1980) 960: Ad autochthonos homines, Indios quos vocant, Manausii habita',
    },
  },
  // ——— Rome and the Vatican (ruling 2) ———
  {
    id: 'vatican-city', wikidata: 'Q237', label: 'Vatican City', country: 'VA',
    forms: {
      'Civitate Vaticana': 'AAS 70 (1978) 939: Ad diurnarios scriptores, in Civitate Vaticana publice probatos',
      'Sanctum Petrum': 'AAS 92 (2000) 727: Apud Sanctum Petrum, Eucharistico internationali conventu exeunte',
      'Aula Paulina': 'AAS 72 (1980) 206: Ad Christifideles in Aula Paulina coram admissos: immunitas Legatorum ad normam iuris gentium vindicatur',
    },
    note: `${RULING_2}. *Apud Sanctum Petrum* names St Peter's, the basilica or its square, and is given the city. *Aula Paulina* is a hall of the Vatican, the Pauline Chapel of the Apostolic Palace or the Paul VI Hall: the city, which holds both.`,
  },
  {
    id: 'st-peters-basilica', wikidata: 'Q12512', label: "St. Peter's Basilica", country: 'VA', within: 'vatican-city',
    forms: {
      'Basilica Vaticana': 'AAS 12 (1920) 223: …rdolente et Margaritae Mariae Alacoque, habita in Basilica Vaticana, die 13 maii 1920, festo Ascensionis Do…',
      'Vaticana Basilica': 'AAS 39 (1947) 250: …rdini Realino et Iosephi Cafasso, Confessorum, in Vaticana Basilica peracta. Proclamatio. 249 Homilia',
      'Vaticana basilica': 'AAS 74 (1982) 1213: In Vaticana basilica habita, ob decretos Venerabilibus Dei S…',
      'basilica Vaticana': 'AAS 72 (1980) 597: In basilica Vaticana habita, occasione oblata Beatificationi…',
      'Patriarchali Basilica Vaticana': 'AAS 51 (1959) 245: Die Paschatis Resurrectionis D. N. I. Ch. habita, in Sollemni Missa Papali, in Patriarchali Basilica Vaticana',
      'patriarchali Basilica Vaticana': 'AAS 24 (1932) 65: …Christi fideles universos: habita in sacrosancta patriarchali Basilica Vaticana post peractam sollemniter Cappellani Pa…',
      'Petriana Basilica': 'AAS 51 (1959) 814: In Petriana Basilica habita a Summo Pontifice, in anniversar…',
      'Petriana basilica': 'AAS 75-I (1983) 19: In Petriana basilica habita, ob decretos Beatae Margaritae B…',
      'Basilica Petriana': 'AAS 54 (1962) 437: Habita in Basilica Petriana, in festo Pentecostes, ad Emos Patres C…',
      'basilica Petriana': 'AAS 74 (1982) 987: In basilica Petriana habita, ob decretos Beato Crispino a Viterbio Sanctorum caelitum honores',
      'Basilicam Petrianam': 'AAS 107 (2015) 351: Dum Summus Pontifex Missam Chrismalem apud Basilicam Petrianam celebrat',
      'Basilica Sancti Petri': 'AAS 46 (1954) 218: …um Marialem Romae coadunatis, Beatissimo Patri in Basilica Sancti Petri acclamantibxis',
      'basilica Sancti Petri': 'AAS 80 (1988) 1521: In basilica Sancti Petri habita, Millennio exeunte a Baptismate regionis Rus’ Kiovensis',
      'Petriano templo': 'AAS 77 (1985) 1025: In Petriano templo ob decretos Servis Dei Benedicto Menni et Petro Friedhofen Beatorum caelitum honores',
    },
    note: RULING_2,
  },
  {
    id: 'st-peters-square', wikidata: 'Q83425', label: "St. Peter's Square", country: 'VA', within: 'vatican-city',
    forms: {
      'foro Sancti Petri': 'AAS 37 (1945) 111: A Beatissimo Patre, habita coram populo in foro Sancti Petri in Vaticano ob paenitentiales supplicationes coadunato',
      'Foro Sancti Petri': 'AAS 36 (1944) 97: …belli in Urbem profugis, ceterisque de populo, in Foro Sancti Petri in Vaticano providentissime Patri concl…',
      'foro S. Petri': 'AAS 39 (1947) 5: …Pontifice habita coram christifidelibus Urbis, in foro S. Petri in Vaticano providentissimo atque amati…',
      'foro Petriano': 'AAS 67 (1975) 482: In foro Petriano, die festo SS. Apostolorum Petri et Pauli habita, CCCLIX sacerdotibus a Beatissimo Patre ordinatis',
      'Petriano foro': 'AAS 46 (1954) 307: Post peractam Canonizationem Sancti Pii Pp. X, in Petriano foro, coram multitudine fidelium Veneratissi…',
    },
    note: `${RULING_2}: a site of Vatican City, as the basilica is (the implementer's call: the square is a named site with its own item, not a venue).`,
  },
  {
    id: 'apostolic-palace', wikidata: 'Q145093', label: 'Apostolic Palace', country: 'VA', within: 'vatican-city',
    forms: {
      'Palatio Apostolico': 'AAS 31 (1939) 245: …tissimus Pater, die 24 mensis Iunii anno 1939, in Palatio Apostolico Vaticano habuit ad alumnos Seminariorum…',
      'aedibus Vaticanis': 'AAS 72 (1980) 394: …, Patriarcham Antiochenum Syrorum Ortodoxorum, in aedibus Vaticanis coram admissum',
      'Aedibus Vaticanis': 'AAS 47 (1955) 285: …latur, quinto exeunte saeculo ab eiusdem obitu in Aedibus Vaticanis ordinatam, adstantibus locutus est',
      'Aedes Vaticanas': 'AAS 68 (1976) 729: …emicarum studiis ecclesiasticis provehendis, apud Aedes Vaticanas ob II internationalem Conventum congreg…',
      'Aula Clementina': 'AAS 55 (1963) 166: in festo Purificationis Beatae Mariae Virginis habita, cereis Beatissimo Patri in Aula Clementina oblatis',
      'Aula Regia': 'AAS 55 (1963) 448: In Aula Regia Palatii Apostolici Vaticani habita, cum…',
    },
    note: `${RULING_2}. The Clementine Hall and the Sala Regia are rooms of the palace: the palace is the place, the room below it.`,
  },
  {
    id: 'sistine-chapel', wikidata: 'Q2943', label: 'Sistine Chapel', country: 'VA', within: 'apostolic-palace',
    forms: {
      'Aede Sixtina': 'AAS 53 (1961) 265: In Aede Sixtina habita, postquam Excmum P. D. Gabrielem…',
      'Sixtina Aede': 'AAS 59 (1967) 338: In Sixtina Aede habita, die dominica «Laetare», Emo P.…',
      'Sixtina sacra Aede': 'AAS 58 (1966) 1172: Habita in Sixtina sacra Aede, Eucharistico Sacrificio a Beatissimo P…',
      'Aula Sixtina': 'AAS 59 (1967) 147: Habita in Aula Sixtina sedecim diaconis e Pont. Collegio « Bed…',
      'Sacello Sixtino': 'AAS 57 (1965) 173: In Sacello Sixtino habita ad Legatorum Civitatum Coetum, nocte Nativitatis Domini nostri Iesu Christi, Beatissimo Patre Sacrum peragente',
      'Sacellum Sixtinum': 'AAS 101 (2009) 1051: Dum Summus Pontifex apud Sacellum Sixtinum Artifices alloquitur',
    },
    note: `${RULING_2}: within the Apostolic Palace, where the chapel lies (Wikidata: "chapel in the Apostolic Palace"), and so within Vatican City (the implementer's call).`,
  },
  {
    id: 'vatican-gardens', wikidata: 'Q42003', label: 'Vatican Gardens', country: 'VA', within: 'vatican-city',
    forms: {
      'Hortis Vaticanis': 'AAS 116 (2024) 724: In tempore precis occurrente decimo anno ab « Invocatione pro pace in Terra Sancta » (in Hortis Vaticanis)',
      'Vaticanos hortos': 'AAS 106 (2014) 538: …cum Praesibus Shimon Peres et Mahmoud Abbas apud Vaticanos hortos pro Pace in Terra Sancta Deum invocat',
    },
    note: `${RULING_2}: a site of Vatican City.`,
  },
  {
    id: 'rome', wikidata: 'Q220', label: 'Rome', country: 'IT',
    forms: {
      Romae: 'AAS 62 (1970) 830: A Beatissimo Patre, Romae habita, in aede Consilii v. d. « Food a…',
      Romano: 'AAS 71 (1979) 1275: Allocutio in Romano aëronavium portu, itinere confecto',
    },
    note: `${RULING_2}. *In Romano aëronavium portu*, Rome's airport, is given Rome as printed, though Fiumicino and Ciampino lie outside the comune.`,
  },
  {
    id: 'lateran-basilica', wikidata: 'Q84090', label: 'Archbasilica of Saint John Lateran', country: 'IT', within: 'rome',
    forms: {
      'Patriarchali Archibasilica Lateranensi': 'AAS 51 (1959) 307: Habita in Patriarchali Archibasilica Lateranensi, ubi aderant Religiosi Sodales ex unive…',
      'patriarchali Archibasilica Lateranensi': 'AAS 61 (1969) 238: Habita in patriarchali Archibasilica Lateranensi, feria quinta « in Coena Domini » Beati…',
      'Patriarchali Archibasilicae Lateranensi': 'AAS 56 (1964) 349: Habita in Patriarchali Archibasilicae Lateranensi, feria v in Coena Domini, ad Emos Patre…',
      'Patriarchali Arehibasiliea Lateranensi': 'AAS 57 (1965) 381: Habita in Patriarchali Arehibasiliea Lateranensi, feria quinta «in Gena Domini», sacrum…',
      'Archibasilica Lateranensi': 'AAS 59 (1967) 413: Habita in Archibasilica Lateranensi, Clero atque Christifidelibus qui solle…',
      'Lateranensi Basilica': 'AAS 54 (1962) 286: Habita in Lateranensi Basilica, feria quinta Maioris Hebdomadae, episc…',
      'Lateranensi Archibasiliea': 'AAS 72 (1980) 280: In Lateranensi Archibasiliea habita, Feria V in Coena Domini: consci…',
      'patriarchali Arehibasilica SS.mi Salvatoris': 'AAS 69 (1977) 53: In patriarchali Arehibasilica SS.mi Salvatoris, Romae, die promulgationis Constitution…',
      'Papali Basilica Sanctissimi Salvatoris': 'AAS 109 (2017) 729: …tionis Conventus Ecclesialis Dioecesis Romanae in Papali Basilica Sanctissimi Salvatoris ac Sanctorum Ioannis Baptistae et Ioann…',
      'Papali Archibasilica S. Ioannis in Laterano': 'AAS 116 (2024) 1458: …cire lacerationem: praeter dissimilitudines » (in Papali Archibasilica S. Ioannis in Laterano)',
      Lateranum: 'AAS 72 (1980) 197: …qui Romae animarum curam persequuntur habita apud Lateranum, post audita verba a quibusdam presbyte…',
    },
    note: `${RULING_2}. *Apud Lateranum* names the Lateran, which the ruling names: its basilica is given.`,
  },
  {
    id: 'st-mary-major', wikidata: 'Q186282', label: 'St. Mary Major', country: 'IT', within: 'rome',
    forms: {
      'Patriarchali Basilica Liberiana': 'AAS 51 (1959) 135: Habita in Patriarchali Basilica Liberiana ad terminanda saecularia sollemnia ob m…',
      'Basilica Liberiana': 'AAS 61 (1969) 723: Habita in Basilica Liberiana, cum coetus haberentur Extraordinariae Episcoporum coactae Synodi',
      'basilica Liberiana': 'AAS 55 (1963) 872: Habita in basilica Liberiana, die festo Maternitatis Beatae Mariae V…',
      'Basilica Sanctae Mariae Maioris': 'AAS 109 (2017) 1183: Concelebratio Eucharistica in Basilica Sanctae Mariae Maioris in occasione Visitationis apud Pontific…',
      'Papali Basilica S. Mariae Maioris': 'AAS 116 (2024) 1444: In Prece sacratissimi Rosarii pro Pace invocanda (in Papali Basilica S. Mariae Maioris)',
    },
    note: `${RULING_2}. House-style label (owner ruling 2026-12-27, PR #85): the sources' name, where Wikidata's English label is "Santa Maria Maggiore": vatican.va, "Visit to the Basilica of St. Mary Major (December 8, 1978)" (https://www.vatican.va/content/john-paul-ii/en/homilies/1978/documents/hf_jp-ii_hom_19781208_s-maria-maggiore.html).`,
  },
  {
    id: 'st-pauls-outside-the-walls', wikidata: 'Q231699', label: 'St. Paul Outside the Walls', country: 'IT', within: 'rome',
    forms: {
      'Patriarchali Basilica Ostiensi': 'AAS 51 (1959) 65: …t Missarum sollemnia, quibus Beatissimus Pater in Patriarchali Basilica Ostiensi interfuerat',
      'basilica Ostiensi': 'AAS 78 (1986) 493: In basilica Ostiensi nuntius datur de conventu ad pacem fovendam Asisii habendo',
      'Basilica Ostiensi': 'AAS 74 (1982) 381: In Basilica Ostiensi habita a Summo Pontifice ad Christianorum unitatem fovendam sacris litante',
      'Basilica Sancti Pauli': 'AAS 71 (1979) 14: In Basilica Sancti Pauli',
      'Basilica S. Pauli': 'AAS 67 (1975) 112: In Basilica S. Pauli Apostoli in Via Ostiensi, cum ritus celebraretur ad unitatem Christianorum implorandam',
      'Basilica Patriarchali S. Pauli': 'AAS 70 (1978) 390: In Basilica Patriarchali S. Pauli in Urbe, die festo Corporis et Sanguinis Domini',
    },
    note: `${RULING_2}. House-style label (owner ruling 2026-12-27, PR #85): the sources' name, where Wikidata's English label is "St. Paul's Outside the Walls": vatican.va, "Basilica of St. Paul Outside the Walls / Wednesday, 25 January 2012" (https://www.vatican.va/content/benedict-xvi/en/homilies/2012/documents/hf_ben-xvi_hom_20120125_week-prayer.html) and "Basilica of St. Paul Outside-the-Walls / Monday, 25 January 2016" (https://www.vatican.va/content/francesco/en/homilies/2016/documents/papa-francesco_20160125_vespri-conversione-san-paolo.html).`,
  },
  {
    id: 'castel-gandolfo', wikidata: 'Q242105', label: 'Castel Gandolfo', country: 'IT',
    forms: {
      'Arce Gandulfi': 'AAS 59 (1967) 864: …e Sodalitate v. d. «Apostolato della sofferenza», Arce Gandulfi a Beatissimo Patre coram admissis',
      'Arcem Gandulfi': 'AAS 54 (1962) 581: …rundam Religiosorum Ordinum ac Congregationum, ad Arcem Gandulfi habita, Eucharistico peracto sacrificio…',
    },
    note: `${RULING_2}: its own place, not a site of Rome.`,
  },
  // ——— Places in no single country (spec §7a, after crmedr) ———
  {
    id: 'jerusalem', wikidata: 'Q1218', label: 'Jerusalem', country: null, countries: ['IL', 'PS'],
    forms: { Hierosolymae: 'AAS 92 (2000) 625: Hierosolymae, ad Sancti Sepulcri' },
    note: 'spec §7a: a place in no single country, as crmedr gives it.',
  },
  // ——— The review queue, resolved by hand (the implementer's reading of each line, for the owner's review) ———
  // Each row names the item of the place the line was given at, chosen by its English label and country
  // (the item with the most sitelinks, where Wikidata has several: the city, not its municipality's chief
  // town or a namesake). A row whose note names the evidence bar corrects an `auto` reading that was wrong.
  {
    id: 'warsaw', wikidata: 'Q270', label: 'Warsaw', country: 'PL',
    forms: {
      Varsaviae: 'AAS 75-I (1983) 896: Varsaviae, ad civiles Auctoritates in palatio «del Belvedere» habita',
      Varsaviensi: 'AAS 75-I (1983) 891: In cathedrali templo Varsaviensi habita',
      Varsaviani: 'AAS 80 (1988) 384: In aëronavium portu « Okeeie », apud Varsaviani',
    },
  },
  {
    id: 'madrid', wikidata: 'Q2807', label: 'Madrid', country: 'ES',
    forms: {
      Matriti: 'AAS 75-I (1983) 238: Matriti, in aëronavium portu vulgo Barajas cognominato habita',
    },
  },
  {
    id: 'antananarivo', wikidata: 'Q3915', label: 'Antananarivo', country: 'MG',
    forms: {
      Antananarivi: 'AAS 111 (2019) 1601: Vigilia cum Iuvenibus in Campo Dioecesano v.d Soamandrakizay (Antananarivi)',
    },
  },
  {
    id: 'bangkok', wikidata: 'Q1861', label: 'Bangkok', country: 'TH',
    forms: {
      Bancokii: 'AAS 76 (1984) 1021: Bancokii, ad Thailandiae Regem, qui S. P. humaniter recepit',
    },
  },
  {
    id: 'czestochowa', wikidata: 'Q103217', label: 'Częstochowa', country: 'PL',
    forms: {
      Cestochoviae: 'AAS 75-I (1983) 920: Cestochoviae, ad opifices peregrinos e dioecesi Sedinensi-Caminensi',
    },
  },
  {
    id: 'fatima', wikidata: 'Q191133', label: 'Fátima', country: 'PT',
    forms: {
      Fatimae: 'AAS 102 (2010) 321: Iter Apostolicum in Lusitaniam:Fatimae in Vesperarum celebratione apud ecclesiam Sanctissimae Trinitatis',
      Fatima: 'AAS 109 (2017) 605: Fatima, Benedictio candelarum in sacello Apparitionum',
    },
  },
  {
    id: 'genoa', wikidata: 'Q1449', label: 'Genoa', country: 'IT',
    forms: {
      Ianuae: 'AAS 83 (1991) 476: Ianuae, ad cives',
      'Ianuae, in Italia': 'AAS 77 (1985) 1120: Ianuae, in Italia, habita ob decretos Servae Dei Virginiae Centurione Bracelli Beatorum caelitum honores',
    },
  },
  {
    id: 'bucharest', wikidata: 'Q19660', label: 'Bucharest', country: 'RO',
    forms: {
      Bucarestiis: 'AAS 111 (2019) 967: Oratio Dominicae Precis in nova Ecclesia cathedrali orthodoxa (Bucarestiis)',
    },
  },
  {
    id: 'medellin', wikidata: 'Q48278', label: 'Medellín', country: 'CO',
    forms: {
      Metellini: 'AAS 109 (2017) 1068: Metellini, Sancta Missa apud Aeroportum « Henrico Olaya Herrera » dicatum',
    },
  },
  {
    id: 'munich', wikidata: 'Q1726', label: 'Munich', country: 'DE',
    forms: {
      Monachii: 'AAS 73 (1981) 105: Monachii, in « Theresienwiese » foro, ad iuventa…',
      Monacensi: 'AAS 98 (2006) 712: Vesperarum celebratione in cathedrali templo Monacensi',
    },
  },
  {
    id: 'seoul', wikidata: 'Q8684', label: 'Seoul', country: 'KR',
    forms: {
      Seuli: 'AAS 76 (1984) 990: Seuli, ob decretos Coreanis martyribus Sanctorum caelitum ho-',
      Seuil: 'AAS 76 (1984) 988: Seuil, precatio habita ad B. M. V. Immaculatam',
    },
    note: '*Seuil* (AAS 76 (1984) 988), on the Korean journey between *Seuli* lines, is the index\'s misprint of *Seuli*.',
  },
  {
    id: 'sofia', wikidata: 'Q472', label: 'Sofia', country: 'BG',
    forms: {
      Sophiae: 'AAS 111 (2019) 927: Sancta Missa in Foro Principis Alexandri I (Sophiae)',
    },
  },
  {
    id: 'baku', wikidata: 'Q9248', label: 'Baku', country: 'AZ',
    forms: {
      'Bacuënsi': 'AAS 108 (2016) 1147: …mmaculatae dicatum Eucharistiam celebrat, in urbe Bacuënsi',
    },
  },
  {
    id: 'bologna', wikidata: 'Q1891', label: 'Bologna', country: 'IT',
    forms: {
      Bononiae: 'AAS 80 (1988) 1762: Bononiae in aedibus almae Matris studiorum, IX exeunte',
      'Bononiae, in Italia': 'AAS 74 (1982) 776: Bononiae, in Italia, ad Clerum et Religiosas sorores habita',
    },
  },
  {
    id: 'brussels', wikidata: 'Q239', label: 'Brussels', country: 'BE',
    forms: {
      Bruxellis: 'AAS 78 (1986) 562: Bruxellis, ad artium cultores',
    },
  },
  {
    id: 'cotonou', wikidata: 'Q43595', label: 'Cotonou', country: 'BJ',
    forms: {
      Cotonuae: 'AAS 74 (1982) 624: Cotonuae, ad Exc.mum Virum Matthaeum Kerekou, Benini Praesidem, quem Summus Pontifex in eiusdem palatio invisit',
    },
  },
  {
    id: 'einsiedeln', wikidata: 'Q68950', label: 'Einsiedeln', country: 'CH',
    forms: {
      'Eremo S. Mariae': 'AAS 77 (1985) 51: In Eremo S. Mariae ad episcopos habita',
    },
    note: '*In Eremo S. Mariae*: the abbey of Our Lady of the Hermits, Einsiedeln, on the Swiss journey of June 1984 (AAS 77 (1985), between Fribourg and Kehrsatz).',
  },
  {
    id: 'santiago-chile', wikidata: 'Q2887', label: 'Santiago', country: 'CL',
    forms: {
      Iacobopoli: 'AAS 80 (1988) 147: Iacobopoli, episcopis',
      Iacabapoli: 'AAS 80 (1988) 172: Iacabapoli, ad sodales oeconomici coetus pro America Latina et Insulis Caraibicis',
      'Iacobopoli Chiliae': 'AAS 80 (1988) 140: Iacobopoli Chiliae, suburbanis',
    },
    note: '*Iacobopoli* (AAS 80 (1988) 147, 157, 163) is Santiago de Chile: the Chilean journey of 1987, *Iacobopoli Chiliae* its first line and Teresa of the Andes beatified there; *Iacabapoli* (172) is a misprint of it.',
  },
  {
    id: 'milan', wikidata: 'Q490', label: 'Milan', country: 'IT',
    forms: {
      Mediolani: 'AAS 75-I (1983) 824: Mediolani, in area Cathedralis basilicae habita,…',
    },
  },
  {
    id: 'mainz', wikidata: 'Q1720', label: 'Mainz', country: 'DE',
    forms: {
      Mogontiaci: 'AAS 73 (1981) 71: Mogontiaci ad reverendos Viros adscitos in consili…',
    },
  },
  {
    id: 'santo-domingo', wikidata: 'Q34820', label: 'Santo Domingo', country: 'DO',
    forms: {
      'Sancti Dominici': 'AAS 85 (1993) 795: Sancti Dominici, ob decretos beato Ezechieli Moreno Sanctorum caelitum honores',
    },
    note: '*Sancti Dominici* (AAS 85 (1993)): Santo Domingo, the IV General Conference of the Latin American bishops (1992).',
  },
  {
    id: 'skopje', wikidata: 'Q384', label: 'Skopje', country: 'MK',
    forms: {
      Scopiae: 'AAS 111 (2019) 944: Sancta Missa in Foro Macedoniae (Scopiae)',
    },
  },
  {
    id: 'tokyo', wikidata: 'Q1490', label: 'Tokyo', country: 'JP',
    forms: {
      Tokii: 'AAS 73 (1981) 405: Tokii, ad sacros Praesules habita',
    },
  },
  {
    id: 'washington-dc', wikidata: 'Q61', label: 'Washington, D.C.', country: 'US',
    forms: {
      Vasintoniae: 'AAS 71 (1979) 1235: Vasintoniae habitae allocutiones et homiliae',
    },
  },
  {
    id: 'assisi', wikidata: 'Q20103', label: 'Assisi', country: 'IT',
    forms: {
      Assisii: 'AAS 79 (1987) 865: Assisii, occasione sollemnis precationis pro pa…',
      Asisii: 'AAS 105 (2013) 916: Iter pastorale in Asisium Asisii, ad pauperes in aula Episcopii vulgo « della Spoliazione »',
    },
  },
  {
    id: 'asuncion', wikidata: 'Q2933', label: 'Asunción', country: 'PY',
    forms: {
      Assumptionopoli: 'AAS 80 (1988) 1603: Assumptionopoli, ob decretos Rocho González et sociis Sancto-',
    },
  },
  {
    id: 'bari', wikidata: 'Q3519', label: 'Bari', country: 'IT',
    forms: {
      Barii: 'AAS 76 (1984) 661: Barii ad Christifideles congregatos habita',
    },
    note: 'The evidence bar gave Bar (Ukraine), whose Latin name *Barium* is also Bari\'s: a namesake.',
  },
  {
    id: 'mumbai', wikidata: 'Q1156', label: 'Bombay', country: 'IN',
    forms: {
      Bombaiae: 'AAS 78 (1986) 771: Bombaiae, ad Christifideles',
    },
    note: 'House-style label (owner ruling 2026-12-27, PR #85): the sources\' name, where Wikidata\'s English label is "Mumbai": the AAS prints *Bombaiae*, and vatican.va "Visit to Holy Name Cathedral in Bombay (February 9, 1986)" (https://www.vatican.va/content/john-paul-ii/en/speeches/1986/february.index.html).',
  },
  {
    id: 'cagliari', wikidata: 'Q1897', label: 'Cagliari', country: 'IT',
    forms: {
      Calari: 'AAS 78 (1986) 318: Calari ad iuventam totius Sardiniae',
    },
  },
  {
    id: 'chittagong', wikidata: 'Q376749', label: 'Chittagong', country: 'BD',
    forms: {
      Chittagongensi: 'AAS 109 (2017) 1380: …ones et novitias apud ecclesiam Sancti Rosarii in Chittagongensi urbe',
    },
  },
  {
    id: 'ciudad-juarez', wikidata: 'Q26590', label: 'Ciudad Juárez', country: 'MX',
    forms: {
      'Ciudad Juárez': 'AAS 108 (2016) 274: Iter Apostolicum in Mexicum Ad Residentes Centri Reeducationis Socialis [CeReSo n. 3] in urbe Ciudad Juárez',
    },
  },
  {
    id: 'dakar', wikidata: 'Q3718', label: 'Dakar', country: 'SN',
    forms: {
      Dacariae: 'AAS 85 (1993) 153: Dacariae, ad nationum Legatos',
      Dacariam: 'AAS 85 (1993) 157: Apud Dacariam, in Goreana insula habita',
    },
  },
  {
    id: 'guatemala-city', wikidata: 'Q1555', label: 'Guatemala City', country: 'GT',
    forms: {
      Guatimalopoli: 'AAS 75-I (1983) 734: Guatimalopoli, in foro « Campo di Marte » habita',
    },
  },
  {
    id: 'yaounde', wikidata: 'Q3808', label: 'Yaoundé', country: 'CM',
    forms: {
      Iaundensi: 'AAS 78 (1986) 43: In urbe Iaundensi, ad Camaruniae praesidem nationumque legatos',
      Yaundensi: 'AAS 101 (2009) 309: Yaundensi in urbe ad sodales Coetus Specialis pro Africa Synodi Episcoporum',
    },
  },
  {
    id: 'san-jose', wikidata: 'Q3070', label: 'San José', country: 'CR',
    forms: {
      'Iosephopoli in Ora Divite': 'AAS 75-I (1983) 695: Iosephopoli in Ora Divite, ad episcopos Secretariatus episcopalis Americae Centralis et Panamae sodales habita',
      Iosephopoli: 'AAS 75-I (1983) 707: Iosephopoli, ad iuventam habita',
    },
    note: '*Iosephopoli* (AAS 75-I (1983) 707), on the Central American journey of 1983 after *Iosephopoli in Ora Divite*, is San José, Costa Rica, not the Californian city the evidence bar gave.',
  },
  {
    id: 'khartoum', wikidata: 'Q1963', label: 'Khartoum', country: 'SD',
    forms: {
      Khartumiae: 'AAS 85 (1993) 956: Khartumiae, ad Reipublicae praesidem habita',
    },
  },
  {
    id: 'conakry', wikidata: 'Q3733', label: 'Conakry', country: 'GN',
    forms: {
      Konakriae: 'AAS 85 (1993) 171: Konakriae, occasione oblata sacrorum Ordinum collationis habita',
    },
  },
  {
    id: 'loreto', wikidata: 'Q124110', label: 'Loreto', country: 'IT',
    forms: {
      Laureti: 'AAS 71 (1979) 1377: Laureti, ante templum B.M.V',
      'Laureti in Piceno': 'AAS 77 (1985) 956: Laureti in Piceno, ad Italiae episcopos, quosdamque presbyteros et laicos simul congregatos habita',
    },
  },
  {
    id: 'lima', wikidata: 'Q2868', label: 'Lima', country: 'PE',
    forms: {
      Limae: 'AAS 77 (1985) 869: Limae, ad Peruviae episcopos',
    },
  },
  {
    id: 'ivory-coast', wikidata: 'Q1008', label: 'Ivory Coast', country: 'CI', level: 'country',
    forms: {
      'Litore Eburneo': 'AAS 83 (1991) 224: In Litore Eburneo, ad eos qui specialem coetum pro Africae Synodo episcoporum parant',
    },
  },
  {
    id: 'luxembourg', wikidata: 'Q1842', label: 'Luxembourg', country: 'LU',
    forms: {
      Luxemburgi: 'AAS 78 (1986) 531: Luxemburgi, ad organismos ab omni Europa ibi exstantes',
    },
    note: 'The city, where the European institutions the line names have their seats.',
  },
  {
    id: 'natal', wikidata: 'Q131620', label: 'Natal', country: 'BR',
    forms: {
      'Natali in Brasilia': 'AAS 84 (1992) 609: Natali in Brasilia, exeunte XII conventu Eucharistico',
    },
  },
  {
    id: 'altotting', wikidata: 'Q256669', label: 'Altötting', country: 'DE',
    forms: {
      Ottingae: 'AAS 73 (1981) 92: Ottingae, in urbis platea, ad Religiosos utriusque sexus habita',
      'Ottinga Vetere': 'AAS 98 (2006) 719: Homilia ad Mariales Vesperas apud Basilicam Sanctae Annae in urbe Ottinga Vetere',
    },
  },
  {
    id: 'palermo', wikidata: 'Q2656', label: 'Palermo', country: 'IT',
    forms: {
      Panormi: 'AAS 75-I (1983) 130: Panormi, ad Auctoritates et congregatos cives, habita',
    },
  },
  {
    id: 'port-moresby', wikidata: 'Q36526', label: 'Port Moresby', country: 'PG',
    forms: {
      'Portu Moresbiensi': 'AAS 76 (1984) 1003: In Portu Moresbiensi, ad vocationes ecclesiasticas et religiosas',
    },
  },
  {
    id: 'port-au-prince', wikidata: 'Q34261', label: 'Port-au-Prince', country: 'HT',
    forms: {
      'Portu Principis': 'AAS 75-I (1983) 765: In Portu Principis, occasione oblata Eucharistici conventus',
    },
  },
  {
    id: 'port-louis', wikidata: 'Q3929', label: 'Port Louis', country: 'MU',
    forms: {
      'Portus Aloisii': 'AAS 111 (2019) 1616: Missa apud Monumentum Mariae Reginae Pacis (Portus Aloisii)',
      'Ludoviciano Portu': 'AAS 82 (1990) 181: In Ludoviciano Portu, Christifidelibus',
    },
  },
  {
    id: 'villavicencio', wikidata: 'Q749224', label: 'Villavicencio', country: 'CO',
    forms: {
      Vincentiopoli: 'AAS 109 (2017) 1060: Vincentiopoli, Sancta Missa et Beatificatio',
    },
    note: '*Vincentiopoli* (AAS 109 (2017) 1060): Villavicencio, the beatification of the martyrs of Armero and Jaramillo on the Colombian journey of 2017.',
  },
  {
    id: 'abidjan', wikidata: 'Q1515', label: 'Abidjan', country: 'CI',
    forms: {
      Abidiani: 'AAS 78 (1986) 37: Abidiani, occasione oblata dedicationis novae ecclesiae cathedralis',
    },
  },
  {
    id: 'ayacucho', wikidata: 'Q504215', label: 'Ayacucho', country: 'PE',
    forms: {
      Aiacutzi: 'AAS 77 (1985) 882: Aiacutzi, ad Christifideles congregatos',
    },
  },
  {
    id: 'alice-springs', wikidata: 'Q17872', label: 'Alice Springs', country: 'AU',
    forms: {
      Alexiae: 'AAS 79 (1987) 973: Alexiae, autochthonibus',
    },
    note: '*Alexiae, autochthonibus* (AAS 79 (1987) 973): the address to the Aboriginal peoples at Alice Springs (1986).',
  },
  {
    id: 'amersfoort', wikidata: 'Q992', label: 'Amersfoort', country: 'NL',
    forms: {
      Amersfordiae: 'AAS 78 (1986) 524: Amersfordiae, ad iuventam',
    },
  },
  {
    id: 'amman', wikidata: 'Q3805', label: 'Amman', country: 'JO',
    forms: {
      Ammana: 'AAS 101 (2009) 504: Dum invisit Centrum « Regina Pacis » in urbe Ammana',
    },
  },
  {
    id: 'ankara', wikidata: 'Q3640', label: 'Ankara', country: 'TR',
    forms: {
      Ancyrana: 'AAS 98 (2006) 902: Summus Pontifex convenit Praesidem a Religiosis Negotiis apud « Diyanet » Ancyrana in urbe',
    },
  },
  {
    id: 'los-angeles', wikidata: 'Q65', label: 'Los Angeles', country: 'US',
    forms: {
      Angelopoli: 'AAS 80 (1988) 781: Angelopoli, ad eos qui operam dant instrumentis communica-',
    },
  },
  {
    id: 'ars-sur-formans', wikidata: 'Q206665', label: 'Ars-sur-Formans', country: 'FR',
    forms: {
      Ars: 'AAS 79 (1987) 317: Apud Ars, ad clerum Gallicum',
    },
    note: 'The evidence bar gave a namesake in Catalonia: the line (*ad clerum Gallicum*) is on the French journey of 1986.',
  },
  {
    id: 'aversa', wikidata: 'Q19279', label: 'Aversa', country: 'IT',
    forms: {
      Aversae: 'AAS 83 (1991) 657: Aversae, ad agrícolas',
    },
  },
  {
    id: 'bacolod', wikidata: 'Q5217', label: 'Bacolod', country: 'PH',
    forms: {
      Bacolod: 'AAS 73 (1981) 373: In urbe «Bacolod» ad sacchariferae arundinis cultores habita',
    },
  },
  {
    id: 'baguio', wikidata: 'Q1822', label: 'Baguio', country: 'PH',
    forms: {
      Baguio: 'AAS 73 (1981) 398: In urbe « Baguio » ad autochthonas homines habita',
    },
  },
  {
    id: 'bamako', wikidata: 'Q3703', label: 'Bamako', country: 'ML',
    forms: {
      'Bamaci, in Malia': 'AAS 82 (1990) 811: Bamaci, in Malia, Christifidelibus',
    },
  },
  {
    id: 'bangui', wikidata: 'Q3832', label: 'Bangui', country: 'CF',
    forms: {
      Banguiae: 'AAS 78 (1986) 62: Banguiae, ad Christifideles',
    },
  },
  {
    id: 'banjul', wikidata: 'Q3726', label: 'Banjul', country: 'GM',
    forms: {
      Baniulae: 'AAS 85 (1993) 165: Baniulae, ad Clericos, Religiososque habita',
    },
  },
  {
    id: 'barcelona', wikidata: 'Q1492', label: 'Barcelona', country: 'ES',
    forms: {
      Barcinonae: 'AAS 75-I (1983) 312: Barcinonae, ad opifices et operum conductores habita',
    },
  },
  {
    id: 'barranquilla', wikidata: 'Q62823', label: 'Barranquilla', country: 'CO',
    forms: {
      Barranquillae: 'AAS 79 (1987) 108: Barranquillae, ad pacem et concordiam fovendam',
    },
  },
  {
    id: 'belize-city', wikidata: 'Q108223', label: 'Belize City', country: 'BZ',
    forms: {
      Belizensi: 'AAS 75-I (1983) 760: In aëronavium portu Belizensi ad Christifideles ibidem congregatos',
    },
  },
  {
    id: 'belluno', wikidata: 'Q6558', label: 'Belluno', country: 'IT',
    forms: {
      Bellunensi: 'AAS 71 (1979) 1030: Post meridiem in stadio Bellunensi homilia habita',
    },
  },
  {
    id: 'blantyre', wikidata: 'Q188693', label: 'Blantyre', country: 'MW',
    forms: {
      Blantiriae: 'AAS 81 (1989) 1252: Blantiriae, Malaviae episcopis',
    },
  },
  {
    id: 'buenos-aires', wikidata: 'Q1486', label: 'Buenos Aires', country: 'AR',
    forms: {
      Bonaerensi: 'AAS 74 (1982) 1041: In aëronavium Bonaerensi portu ad Auctoritates ibi adstantes',
    },
  },
  {
    id: 'bujumbura', wikidata: 'Q3854', label: 'Bujumbura', country: 'BI',
    forms: {
      Buiumburae: 'AAS 83 (1991) 213: Buiumburae, ad Burundiae episcopos',
    },
  },
  {
    id: 'zaragoza', wikidata: 'Q10305', label: 'Zaragoza', country: 'ES',
    forms: {
      Caesaraugustae: 'AAS 75-I (1983) 305: Caesaraugustae, a Summo Pontifice sacris in honorem Beatae Mariae Virginis litante habita',
    },
  },
  {
    id: 'canterbury', wikidata: 'Q29303', label: 'Canterbury', country: 'GB',
    forms: {
      Cantuariensi: 'AAS 74 (1982) 919: In Cathedrali templo Cantuariensi habita',
    },
  },
  {
    id: 'carpi', wikidata: 'Q100041', label: 'Carpi', country: 'IT',
    forms: {
      Carpii: 'AAS 109 (2017) 354: Carpii, Hom in Platea Martyrum,',
    },
  },
  {
    id: 'cartagena', wikidata: 'Q657461', label: 'Cartagena', country: 'CO',
    forms: {
      Carthagenae: 'AAS 79 (1987) 101: Carthagenae, v expleto saeculo ab Evangelio D. N. I. C. in Columbia nuntiato',
      'Carthagine Columbiae': 'AAS 109 (2017) 1082: Carthagine Columbiae, Oratio « Angelus » apud ecclesiam Sanc…',
      'Carthagini Columbiae': 'AAS 109 (2017) 1085: Carthagini Columbiae, Sancta Missa in area portus et valedictio Columbiae',
    },
  },
  {
    id: 'castelnuovo-di-porto', wikidata: 'Q242126', label: 'Castelnuovo di Porto', country: 'IT',
    forms: {
      'Castelnuovo di Porto': 'AAS 108 (2016) 483: …pud Sedem acceptionis asylum expetentibus in vico Castelnuovo di Porto',
    },
  },
  {
    id: 'katowice', wikidata: 'Q588', label: 'Katowice', country: 'PL',
    forms: {
      Catovieiae: 'AAS 75-I (1983) 959: Catovieiae, occasione oblata vespertini marialis cultus ante Imaginem B.M.V. «Piekary» cognominatala',
    },
  },
  {
    id: 'cesena', wikidata: 'Q6662', label: 'Cesena', country: 'IT',
    forms: {
      Cesenae: 'AAS 78 (1986) 1235: Cesenae, ad presbyteros',
    },
  },
  {
    id: 'chihuahua', wikidata: 'Q61302', label: 'Chihuahua City', country: 'MX',
    forms: {
      Chihuahuae: 'AAS 82 (1990) 1428: Chihuahuae, ad coniuges Christianos',
    },
  },
  {
    id: 'chiquinquira', wikidata: 'Q951897', label: 'Chiquinquirá', country: 'CO',
    forms: {
      Chiquinquirae: 'AAS 79 (1987) 73: Chiquinquirae, in templo sanctuario B. M. V',
    },
  },
  {
    id: 'colombo', wikidata: 'Q35381', label: 'Colombo', country: 'LK',
    forms: {
      Colombo: 'AAS 63 (1971) 80: In aëroportu urbis Colombo, insulae Ceylon Capitis, itinere parumper intermisso',
      Columbi: 'AAS 107 (2015) 169: Iter Apostolicum in Srilankam et Philippinas Occasione salutationis Pontificis advenientis in aëriportu urbis Columbi',
      'Columbopoli in Taprobane': 'AAS 87 (1995) 996: Columbopoli in Taprobane, occasione oblata beatificationis Iosephi Vaz',
    },
    note: '*Columbi* (AAS 107 (2015) 169) is Colombo on the journey to Sri Lanka, not the Ohio city the evidence bar gave.',
  },
  {
    id: 'cologne', wikidata: 'Q365', label: 'Cologne', country: 'DE',
    forms: {
      Coloniensi: 'AAS 73 (1981) 49: …rofessores et alumnos publicarum Universitatum in Coloniensi metropolitano templo habita: Ecclesia r…',
    },
  },
  {
    id: 'santiago-de-compostela', wikidata: 'Q14314', label: 'Santiago de Compostela', country: 'ES',
    forms: {
      Compostelae: 'AAS 75-I (1983) 328: Compostelae, in cathedrali templo Sancti Iacobi, ad…',
    },
  },
  {
    id: 'cova-da-iria', wikidata: 'Q3696292', label: 'Cova da Iria', country: 'PT', within: 'fatima',
    forms: {
      'Convalle Iriensi': 'AAS 59 (1967) 593: In Convalle Iriensi habita, cum Sacrum Beatissimus Pater perageret',
    },
    note: 'The site of the apparitions at Fátima.',
  },
  {
    id: 'krakow', wikidata: 'Q31487', label: 'Kraków', country: 'PL',
    forms: {
      Cracoviensi: 'AAS 80 (1988) 420: In templo cathedrali Cracoviensi, infra Missam',
    },
  },
  {
    id: 'gwangju', wikidata: 'Q41283', label: 'Gwangju', country: 'KR',
    forms: {
      Cuanginae: 'AAS 76 (1984) 967: Cuanginae, ad catechumenos et ad Christifideles congregatos',
    },
  },
  {
    id: 'cuiaba', wikidata: 'Q170762', label: 'Cuiabá', country: 'BR',
    forms: {
      Cuiabae: 'AAS 84 (1992) 626: Cuiabae ad autochthones habita',
    },
  },
  {
    id: 'saint-denis', wikidata: 'Q47045', label: 'Saint-Denis', country: 'RE', wikidataCountry: 'FR',
    forms: {
      'Dionysiopoli Henoseos': 'AAS 81 (1989) 1238: Dionysiopoli Henoseos, ob decretos Ioanni B. Rousseau (fratri Scubilioni) Beatorum honores',
    },
  },
  {
    id: 'ecatepec-de-morelos', wikidata: 'Q8972', label: 'Ecatepec', country: 'MX',
    forms: {
      Ecatepec: 'AAS 108 (2016) 225: Iter Apostolicum in Mexicum Occasione celebrationis Eucharisticae in urbe Ecatepec',
    },
    note: 'House-style label (owner ruling 2026-12-27, PR #85): the sources\' name, where Wikidata\'s English label is "Ecatepec de Morelos": the AAS prints *in urbe Ecatepec*, and vatican.va "Apostolic Journey to Mexico: Holy Mass in the area of the Study Centre of Ecatepec (14 February 2016)" (https://www.vatican.va/content/francesco/en/homilies/2016.index.html).',
  },
  {
    id: 'edinburgh', wikidata: 'Q23436', label: 'Edinburgh', country: 'GB',
    forms: {
      Edimburgi: 'AAS 74 (1982) 931: Edimburgi, ad Christianos fratres ab Apostolica Sede seiunctos habita',
    },
  },
  {
    id: 'ephesus', wikidata: 'Q47611', label: 'Ephesus', country: 'TR',
    forms: {
      Ephesi: 'AAS 71 (1979) 1608: Ephesi, ad domum B.M.V, habita inter Missarum sollemnia homilia',
    },
    note: 'The House of the Virgin Mary, near Ephesus (*ad domum B.M.V.*).',
  },
  {
    id: 'fano', wikidata: 'Q13142', label: 'Fano', country: 'IT',
    forms: {
      'Fani, in Italia': 'AAS 77 (1985) 467: Fani, in Italia, ad Christifideles congregatos habita',
    },
  },
  {
    id: 'ferrara', wikidata: 'Q13362', label: 'Ferrara', country: 'IT',
    forms: {
      Ferrariae: 'AAS 83 (1991) 393: Ferrariae, ad cives',
    },
  },
  {
    id: 'rio-de-janeiro', wikidata: 'Q8678', label: 'Rio de Janeiro', country: 'BR',
    forms: {
      Flumenianuariensi: 'AAS 106 (2014) 370: Ad Sodales Comitatus Moderatoris Diei Mundialis Iuventutis in urbe Flumenianuariensi',
    },
  },
  {
    id: 'freiburg-im-breisgau', wikidata: 'Q2833', label: 'Freiburg im Breisgau', country: 'DE',
    forms: {
      'Friburgo Brisgavorum': 'AAS 103 (2011) 674: Iter apostolicum in Germaniam - In urbe Friburgo Brisgavorum ad catholicos christifideles rem pastoralem curantes',
    },
  },
  {
    id: 'freising', wikidata: 'Q6998', label: 'Freising', country: 'DE',
    forms: {
      Frisingensi: 'AAS 98 (2006) 743: Summus Pontifex convenit presbyteros et diaconos permanentes in cathedrali templo Frisingensi',
    },
  },
  {
    id: 'guadalajara', wikidata: 'Q9022', label: 'Guadalajara', country: 'MX',
    forms: {
      Guadalaiarensi: 'AAS 71 (1979) 217: In Mexicana et Guadalaiarensi urbe habitae allocutiones et homiliae',
    },
  },
  {
    id: 'guayaquil', wikidata: 'Q43509', label: 'Guayaquil', country: 'EC',
    forms: {
      Guayaquilli: 'AAS 77 (1985) 866: Guayaquilli, ad Christifideles regionis «Guasmo»',
    },
  },
  {
    id: 'harare', wikidata: 'Q3921', label: 'Harare', country: 'ZW',
    forms: {
      'Hararae, in Zimbabua': 'AAS 81 (1989) 322: Hararae, in Zimbabua, ad episcopos Africae Merid',
    },
  },
  {
    id: 'asti', wikidata: 'Q6122', label: 'Asti', country: 'IT',
    forms: {
      Hastae: 'AAS 86 (1994) 396: Hastae habita, ob decretos Dei Servo Iosepho Marello Beatorum caelitum honores',
    },
  },
  {
    id: 'otranto', wikidata: 'Q52174', label: 'Otranto', country: 'IT',
    forms: {
      'Hidrunti in Italia': 'AAS 72 (1980) 1011: Hidrunti in Italia habita, quinto expleto saeculo a martyrio Beati Antonii Primaldo et Sociorum eius',
    },
  },
  {
    id: 'iasi', wikidata: 'Q46852', label: 'Iași', country: 'RO',
    forms: {
      Iasensi: 'AAS 111 (2019) 975: Occursus Marianus cum iuvenibus et cum familiis in Foro ante Palatium Culturae in urbe Iasensi',
    },
  },
  {
    id: 'niepokalanow', wikidata: 'Q1283855', label: 'Niepokalanów', country: 'PL',
    forms: {
      'Immaculatae Conceptionis': 'AAS 75-I (1983) 913: In oppido Immaculatae Conceptionis, seu « Niepokalanow » a S. Maximiliano Kolbe condito',
    },
  },
  {
    id: 'imola', wikidata: 'Q50195', label: 'Imola', country: 'IT',
    forms: {
      Imolae: 'AAS 78 (1986) 1230: Imolae, in administratione sacrae Confirmationis',
    },
  },
  {
    id: 'sao-tome-and-principe', wikidata: 'Q1039', label: 'São Tomé and Príncipe', country: 'ST', level: 'country',
    forms: {
      'Insula S. Thomae et Principis': 'AAS 85 (1993) 500: In Insula S. Thomae et Principis ad Christifideles congregatos habita',
    },
  },
  {
    id: 'philippines', wikidata: 'Q928', label: 'Philippines', country: 'PH', level: 'country',
    forms: {
      'Insulis Philippinis': 'AAS 63 (1971) 14: In Insulis Philippinis, in Manilensi aëronavium portu',
    },
  },
  {
    id: 'terni', wikidata: 'Q8621', label: 'Terni', country: 'IT',
    forms: {
      'Interamnae, in Italia': 'AAS 73 (1981) 266: Interamnae, in Italia, habita in sollemnitate Sancti Ioseph',
    },
    note: '*Interamnae, in Italia, habita in sollemnitate Sancti Ioseph* (AAS 73 (1981) 266): Terni, the visit of 19 March 1981.',
  },
  {
    id: 'san-juan-de-los-lagos', wikidata: 'Q1709669', label: 'San Juan de los Lagos', country: 'MX',
    forms: {
      'Ioannopoli a Lacubus': 'AAS 82 (1990) 1415: Ioannopoli a Lacubus, ad iuventam',
    },
  },
  {
    id: 'yogyakarta', wikidata: 'Q7568', label: 'Yogyakarta', country: 'ID',
    forms: {
      Iogiacartae: 'AAS 82 (1990) 164: Iogiacartae, Christifidelibus',
    },
  },
  {
    id: 'ypres', wikidata: 'Q102728', label: 'Ypres', country: 'BE',
    forms: {
      Iprae: 'AAS 78 (1986) 545: Iprae, occasione celebrationis pro pace',
    },
  },
  {
    id: 'iquique', wikidata: 'Q14440', label: 'Iquique', country: 'CL',
    forms: {
      Iquiquensi: 'AAS 110 (2018) 294: Sancta Missa et salutatio finalis apud Campum vulgo « Lobito » in urbe Iquiquensi',
    },
  },
  {
    id: 'iquitos', wikidata: 'Q193289', label: 'Iquitos', country: 'PE',
    forms: {
      Iquiti: 'AAS 77 (1985) 895: Iquiti, ad autochthones',
    },
  },
  {
    id: 'dar-es-salaam', wikidata: 'Q1960', label: 'Dar es Salaam', country: 'TZ',
    forms: {
      'Irenopoli Tanzaniae': 'AAS 83 (1991) 209: Irenopoli Tanzaniae, ad nationum Legatos',
    },
  },
  {
    id: 'kigali', wikidata: 'Q3859', label: 'Kigali', country: 'RW',
    forms: {
      Kigaliae: 'AAS 83 (1991) 218: Kigaliae, ad Ruandae praesules',
    },
  },
  {
    id: 'kinshasa', wikidata: 'Q3838', label: 'Kinshasa', country: 'CD',
    forms: {
      Kinsasae: 'AAS 78 (1986) 71: Kinsasae, ob decretos Mariae Clementinae, in saeculo Nengapeta A. Anwarite, Beatorum caelitum honores',
    },
  },
  {
    id: 'krosno', wikidata: 'Q826068', label: 'Krosno', country: 'PL',
    forms: {
      Krosno: 'AAS 90 (1998) 399: In oppido « Krosno » habita occasione oblata canonizationis beati Ioannis de Dukla',
    },
  },
  {
    id: 'latacunga', wikidata: 'Q379338', label: 'Latacunga', country: 'EC',
    forms: {
      'Latacungae in Aequatoria': 'AAS 77 (1985) 859: Latacungae in Aequatoria, ad autochthones',
    },
  },
  {
    id: 'maribor', wikidata: 'Q1010', label: 'Maribor', country: 'SI',
    forms: {
      Lavantiae: 'AAS 92 (2000) 48: Lavantiae, in beatificatione Antonii Martini Slomsek, episcopi',
    },
    note: '*Lavantiae, in beatificatione Antonii Martini Slomsek* (AAS 92 (2000) 48): Maribor, see of the diocese of Lavant, where Slomšek was beatified in 1999.',
  },
  {
    id: 'legazpi', wikidata: 'Q1696', label: 'Legazpi', country: 'PH',
    forms: {
      Legaspiae: 'AAS 73 (1981) 384: Legaspiae ad agrícolas et opifices habita',
    },
  },
  {
    id: 'leon', wikidata: 'Q208151', label: 'León', country: 'NI',
    forms: {
      'Leone in Nicaragua': 'AAS 75-I (1983) 713: Leone in Nicaragua, ad Laicos institutores',
    },
  },
  {
    id: 'lesbos', wikidata: 'Q128087', label: 'Lesvos', country: 'GR', level: 'region',
    forms: {
      Lesbo: 'AAS 108 (2016) 551: Ad profugos apud campum receptorium vulgo Maria refugee camp in insula Lesbo',
    },
    note: 'House-style label (owner ruling 2026-12-27, PR #85): the sources\' name, where Wikidata\'s English label is "Lesbos": vatican.va "Visit to Lesvos (Greece): Meeting with refugees (16 April 2016)" (https://www.vatican.va/content/francesco/en/speeches/2016/april.index.html).',
  },
  {
    id: 'lodz', wikidata: 'Q580', label: 'Łódź', country: 'PL',
    forms: {
      Lodzae: 'AAS 80 (1988) 469: Lodzae, ad opifices',
    },
  },
  {
    id: 'lome', wikidata: 'Q3792', label: 'Lomé', country: 'TG',
    forms: {
      Lomensi: 'AAS 78 (1986) 28: In Urbe Lomensi, ad Christifideles congregatos',
    },
  },
  {
    id: 'leuven', wikidata: 'Q118958', label: 'Leuven', country: 'BE',
    forms: {
      Lovanii: 'AAS 78 (1986) 579: Lovanii, ad academicas Auctoritates Universitatis Catholicae',
    },
  },
  {
    id: 'luanda', wikidata: 'Q3897', label: 'Luanda', country: 'AO',
    forms: {
      Luandensi: 'AAS 101 (2009) 316: In ritu quo Summus Pontifex in aeroportu Luandensi feliciter excipitur',
    },
  },
  {
    id: 'chennai', wikidata: 'Q1352', label: 'Madras', country: 'IN',
    forms: {
      Madrasae: 'AAS 78 (1986) 766: Madrasae, ad quosdam religionum non Christianarum moderatores',
    },
    note: 'House-style label (owner ruling 2026-12-27, PR #85): the sources\' name, where Wikidata\'s English label is "Chennai": the AAS prints *Madrasae*, and vatican.va "Meeting with members of Non-Christian religions in the Rajaji Hall of Madras (February 5, 1986)" (https://www.vatican.va/content/john-paul-ii/en/speeches/1986/february.index.html).',
  },
  {
    id: 'malabo', wikidata: 'Q3818', label: 'Malabo', country: 'GQ',
    forms: {
      Malabensi: 'AAS 74 (1982) 631: Ad Exc.mum Virum Theodorum Obiang Nguema, Guineae Aequinoctialis Praesidem, in aëronavium Malabensi portu habita',
    },
  },
  {
    id: 'managua', wikidata: 'Q3274', label: 'Managua', country: 'NI',
    forms: {
      Managuae: 'AAS 75-I (1983) 718: Managuae, ad Christifideles in foro «XIX Julio» congregatos',
    },
  },
  {
    id: 'manila', wikidata: 'Q1461', label: 'Manila', country: 'PH',
    forms: {
      Manilensi: 'AAS 63 (1971) 14: In Insulis Philippinis, in Manilensi aëronavium portu',
    },
  },
  {
    id: 'matelica', wikidata: 'Q83056', label: 'Matelica', country: 'IT',
    forms: {
      Matilicae: 'AAS 83 (1991) 1053: Matilicae, ad opifices',
    },
  },
  {
    id: 'melbourne', wikidata: 'Q3141', label: 'Melbourne', country: 'AU',
    forms: {
      Melburni: 'AAS 79 (1987) 968: Melburni, iis qui operam dant in scholis magnarum disciplinarum',
    },
  },
  {
    id: 'mexico-city', wikidata: 'Q1489', label: 'Mexico City', country: 'MX',
    forms: {
      Mexicana: 'AAS 71 (1979) 217: In Mexicana et Guadalaiarensi urbe habitae allocutiones et homiliae',
      Mexicopolitana: 'AAS 71 (1979) 235: Mexicopolitana et Monterreyensi in urbe habitae allocutiones',
    },
  },
  {
    id: 'munster', wikidata: 'Q2742', label: 'Münster', country: 'DE',
    forms: {
      Monasterii: 'AAS 80 (1988) 305: Monasterii, christifidelibus',
    },
  },
  {
    id: 'mount-hagen', wikidata: 'Q1017362', label: 'Mount Hagen', country: 'PG',
    forms: {
      'Monte Haganone': 'AAS 76 (1984) 1007: In Monte Haganone, occasione oblata Missae ad Fidem catho-',
    },
  },
  {
    id: 'monterrey', wikidata: 'Q81033', label: 'Monterrey', country: 'MX',
    forms: {
      Monterreyensi: 'AAS 71 (1979) 235: Mexicopolitana et Monterreyensi in urbe habitae allocutiones',
    },
  },
  {
    id: 'montevideo', wikidata: 'Q1335', label: 'Montevideo', country: 'UY',
    forms: {
      Montisvidei: 'AAS 80 (1988) 134: Montisvidei, christifidelibus',
    },
  },
  {
    id: 'nassau', wikidata: 'Q2467', label: 'Nassau', country: 'BS',
    forms: {
      Nassaviensi: 'AAS 71 (1979) 247: Statio in Nassaviensi urbe, capite Insularum Bahamensium, ibique habita allocutio',
    },
  },
  {
    id: 'naples', wikidata: 'Q2634', label: 'Naples', country: 'IT',
    forms: {
      Neapoli: 'AAS 83 (1991) 649: Neapoli, ad rei publicae regionis, municipiorum aliorumque officiorum administratores',
    },
  },
  {
    id: 'ndjamena', wikidata: 'Q3659', label: 'N\'Djamena', country: 'TD',
    forms: {
      'Nediamenae, in Tzadia': 'AAS 82 (1990) 821: Nediamenae, in Tzadia, ad nationum legatos in aedibus organismi CEFOD nuncupati',
    },
  },
  {
    id: 'nicosia', wikidata: 'Q3856', label: 'Nicosia', country: 'CY',
    forms: {
      Nicosiae: 'AAS 102 (2010) 391: Iter Apostolicum in Cyprum:Nicosiae apud Palatium Praesidis ad Publicas Auctoritates et Legatos Nationum',
    },
  },
  {
    id: 'norcia', wikidata: 'Q20494', label: 'Norcia', country: 'IT',
    forms: {
      'Nursiae in Umbria': 'AAS 72 (1980) 268: Nursiae in Umbria habita Sanctus Benedictus monachorum pater et cultioris vitae usus princeps',
    },
  },
  {
    id: 'lisbon', wikidata: 'Q597', label: 'Lisbon', country: 'PT',
    forms: {
      Olisiponensi: 'AAS 102 (2010) 339: Iter Apostolicum in Lusitaniam:Dum in aeroportu internationali « Portela », Olisiponensi in urbe, feliciter excipitur',
    },
  },
  {
    id: 'onitsha', wikidata: 'Q852238', label: 'Onitsha', country: 'NG',
    forms: {
      Onitshae: 'AAS 90 (1998) 976: Onitshae, volvente ritu beatificationis Dei servi Cypriani Michaelis Iwene Tansi',
    },
  },
  {
    id: 'huelva', wikidata: 'Q12246', label: 'Huelva', country: 'ES',
    forms: {
      Onobae: 'AAS 86 (1994) 270: Onobae, v expleto saeculo ab Evangelio in novo mundo nuntiato',
    },
  },
  {
    id: 'opole', wikidata: 'Q92212', label: 'Opole', country: 'PL',
    forms: {
      Opolium: 'AAS 75-I (1983) 974: In templo Sanctuario S. Annae apud Opolium habita',
    },
    note: '*In templo Sanctuario S. Annae apud Opolium*: the sanctuary of St Anne\'s Mountain, near Opole.',
  },
  {
    id: 'oslo', wikidata: 'Q585', label: 'Oslo', country: 'NO',
    forms: {
      Osloae: 'AAS 81 (1989) 1334: Osloae, Europae Sept episcopis',
    },
  },
  {
    id: 'geneva', wikidata: 'Q71', label: 'Geneva', country: 'CH',
    forms: {
      'Palexpo Genevae': 'AAS 110 (2018) 1003: Homilia in Sancta Missa apud Palexpo Genevae',
    },
  },
  {
    id: 'parana', wikidata: 'Q44213', label: 'Paraná', country: 'AR',
    forms: {
      Paranae: 'AAS 80 (1988) 200: Paranae, ad mîgratores temporis elapsi et praesentis',
    },
  },
  {
    id: 'sao-paulo', wikidata: 'Q174', label: 'São Paulo', country: 'BR',
    forms: {
      Paulopoli: 'AAS 99 (2007) 420: In canonizatione beati Antonii de Sant’Ana Galva˜ o Paulopoli habita in « Campo de Marte »',
    },
  },
  {
    id: 'san-pedro-sula', wikidata: 'Q274584', label: 'San Pedro Sula', country: 'HN',
    forms: {
      'Petropoli Sulensi': 'AAS 75-I (1983) 756: Petropoli Sulensi, ad Christianae doctrinae institutores',
    },
  },
  {
    id: 'philadelphia', wikidata: 'Q1345', label: 'Philadelphia', country: 'US',
    forms: {
      Philadelphiam: 'AAS 71 (1979) 1175: Eadem in urbe habitae allocutiones et homiliae; adventus in urbem Philadelphiam ibique habitae allocutiones et homiliae',
    },
  },
  {
    id: 'pisa', wikidata: 'Q13375', label: 'Pisa', country: 'IT',
    forms: {
      Pisae: 'AAS 82 (1990) 286: Pisae, in aedibus Universitatis, ad academicas auctoritates, docentes et alumnos',
    },
  },
  {
    id: 'popenguine', wikidata: 'Q7148115', label: 'Popenguine', country: 'SN',
    forms: {
      Poponguine: 'AAS 85 (1993) 148: In oppido v.d Poponguine, intra fines Senegaliae, ad episcopos a…',
    },
  },
  {
    id: 'porto', wikidata: 'Q36433', label: 'Porto', country: 'PT',
    forms: {
      'Portu Cale': 'AAS 102 (2010) 328: Iter Apostolicum in Lusitaniam:In Portu Cale dum peragitur celebratio eucharistica i…',
    },
  },
  {
    id: 'praia', wikidata: 'Q3751', label: 'Praia', country: 'CV',
    forms: {
      'Praiae, in Fortunatis Insulis': 'AAS 82 (1990) 804: Praiae, in Fortunatis Insulis, Christifidelibus',
    },
    note: 'The line\'s *in Fortunatis Insulis* (the classical Canaries) stands for Cape Verde: the journey of 1990.',
  },
  {
    id: 'presov', wikidata: 'Q26119', label: 'Prešov', country: 'SK',
    forms: {
      Presoviae: 'AAS 113 (2021) 1024: Divina Liturgia byzantina s. Ioannis Chrysostomi (apud forum Mestská športová hala, Presoviae)',
    },
  },
  {
    id: 'quebec-city', wikidata: 'Q2145', label: 'Quebec City', country: 'CA',
    forms: {
      Quebeci: 'AAS 77 (1985) 383: Quebeci, ad Christifideles congregatos habita',
    },
  },
  {
    id: 'quetzaltenango', wikidata: 'Q334577', label: 'Quetzaltenango', country: 'GT',
    forms: {
      Quezaltenangum: 'AAS 75-I (1983) 740: Apud Quezaltenangum, ad autochthonas habita',
    },
  },
  {
    id: 'dubrovnik', wikidata: 'Q1722', label: 'Dubrovnik', country: 'HR',
    forms: {
      Ragusii: 'AAS 96 (2004) 10: Ragusii, in honorem beatae sororis Mariae Petkovic´',
    },
  },
  {
    id: 'reggio-calabria', wikidata: 'Q8471', label: 'Reggio Calabria', country: 'IT',
    forms: {
      'Regii Iulii': 'AAS 80 (1988) 1410: Regii Iulii, exeunte ab omnibus Italiae regionibus Eucharistico conventu',
    },
  },
  {
    id: 'rosario', wikidata: 'Q52535', label: 'Rosario', country: 'AR',
    forms: {
      Rosarii: 'AAS 80 (1988) 221: Rosarii, christifidelibus',
    },
  },
  {
    id: 'havana', wikidata: 'Q1563', label: 'Havana', country: 'CU',
    forms: {
      'S. Christophori de Habana': 'AAS 104 (2012) 346: …d internationalem aëroportum «José Martí» in urbe S. Christophori de Habana',
    },
  },
  {
    id: 'salamanca', wikidata: 'Q15695', label: 'Salamanca', country: 'ES',
    forms: {
      Salmanticae: 'AAS 75-I (1983) 259: Salmanticae, ad sacrae Theologiae tradendae munere fungentes habita',
    },
  },
  {
    id: 'salvador', wikidata: 'Q36947', label: 'Salvador', country: 'BR',
    forms: {
      'Salvatore in Brasilia': 'AAS 84 (1992) 634: Salvatore in Brasilia ad pueros habita',
      // Soteropolis, the city of the Saviour, Salvador's Latin name: the 1980 Brazil journey, between Curitiba (909) and Recife.
      'Soteropoli': 'AAS 72 (1980) 916: Soteropoli habita: in societate hominum nova locum Christi Ecclesiae servandum',
    },
  },
  {
    id: 'san-giovanni-rotondo', wikidata: 'Q51951', label: 'San Giovanni Rotondo', country: 'IT',
    forms: {
      'Sancti Ioannis Rotundi': 'AAS 101 (2009) 587: In Eucharistica celebratione apud Sanctuarium Sancti Pii a Pietrelcina, in urbe Sancti Ioannis Rotundi',
    },
  },
  {
    id: 'sao-luis', wikidata: 'Q28441', label: 'São Luís', country: 'BR',
    forms: {
      'Sancti Ludovici in Maragnano': 'AAS 84 (1992) 620: Sancti Ludovici in Maragnano ad Christifideles congregatos',
    },
  },
  {
    id: 'savona', wikidata: 'Q13320', label: 'Savona', country: 'IT',
    forms: {
      Savonensi: 'AAS 100 (2008) 370: Homilia Savonensi in urbe apud Aream Populi prolata',
    },
  },
  {
    id: 'siena', wikidata: 'Q2751', label: 'Siena', country: 'IT',
    forms: {
      'Senae in Italia': 'AAS 72 (1980) 995: Senae in Italia habita, sexto expleto saeculo ab obitu S. Catharinae, virginis et Ecclesiae doctoris',
    },
  },
  {
    id: 'santa-cruz-de-la-sierra', wikidata: 'Q170688', label: 'Santa Cruz de la Sierra', country: 'BO',
    forms: {
      'Stauropoli in Bolivia': 'AAS 80 (1988) 1580: Stauropoli in Bolivia, ad christianae doctrinae institutores et',
    },
  },
  {
    id: 'esztergom', wikidata: 'Q171353', label: 'Esztergom', country: 'HU',
    forms: {
      Strigoniae: 'AAS 84 (1992) 892: Strigoniae, in area metropolitam templi ad Christifideles congregatos habita',
    },
  },
  {
    id: 'sydney', wikidata: 'Q3130', label: 'Sydney', country: 'AU',
    forms: {
      Sydneyensi: 'AAS 63 (1971) 50: In aëroportu Sydneyensi ad Exc.mos Viros Paulum Hasluck, Reipub…',
    },
  },
  {
    id: 'daegu', wikidata: 'Q20927', label: 'Daegu', country: 'KR',
    forms: {
      Taeguae: 'AAS 76 (1984) 976: Taeguae, in collatione sacri ordinis Presbyteralis habita',
    },
  },
  {
    id: 'tarnow', wikidata: 'Q106281', label: 'Tarnów', country: 'PL',
    forms: {
      Tarnoviae: 'AAS 80 (1988) 412: Tarnoviae, ob decretos Carolinae Kózka Beatorum, honores',
    },
  },
  {
    id: 'tehran', wikidata: 'Q3616', label: 'Tehran', country: 'IR',
    forms: {
      Teheraniensi: 'AAS 63 (1971) 12: In Teheraniensi aëroportu ad Celsissimum Virum Reza Pah…',
    },
  },
  {
    id: 'teramo', wikidata: 'Q13137', label: 'Teramo', country: 'IT',
    forms: {
      'Terami, in Italia': 'AAS 78 (1986) 144: Terami, in Italia, occasione Eucharistici dioecesani conventus',
    },
  },
  {
    id: 'newfoundland', wikidata: 'Q48335', label: 'Newfoundland', country: 'CA', level: 'region',
    forms: {
      'Terrae Novae': 'AAS 77 (1985) 405: Terrae Novae, in templo sanctuario S. Ioannis Baptistae, ad institutores catholicos habita',
    },
    note: '*Terrae Novae, in templo sanctuario S. Ioannis Baptistae* (AAS 77 (1985) 405): the island, its basilica at St. John\'s.',
  },
  {
    id: 'tirana', wikidata: 'Q19689', label: 'Tirana', country: 'AL',
    forms: {
      Tiranae: 'AAS 86 (1994) 259: Tiranae, ad plebem universam congregatam una cum civilibus Albaniae auctoritatibus habita',
    },
  },
  {
    id: 'torun', wikidata: 'Q47554', label: 'Toruń', country: 'PL',
    forms: {
      Toruni: 'AAS 91 (1999) 1045: Toruni, in beatificatione Dei servi Vincentii Frelichowski',
    },
  },
  {
    id: 'trento', wikidata: 'Q3376', label: 'Trento', country: 'IT',
    forms: {
      Tridenti: 'AAS 88 (1996) 147: Tridenti habita, ob decretos Dei Servo Ioanni Nepomuceno de Tschiderer Beatorum caelitum honores',
    },
  },
  {
    id: 'tunis', wikidata: 'Q3572', label: 'Tunis', country: 'TN',
    forms: {
      Tuneti: 'AAS 88 (1996) 844: Tuneti ad episcopos congregatos habita',
    },
  },
  {
    id: 'tuxtla-gutierrez', wikidata: 'Q207429', label: 'Tuxtla Gutiérrez', country: 'MX',
    forms: {
      'Tuxtla Gutiérrez': 'AAS 108 (2016) 269: Iter Apostolicum in Mexicum Ad familias in urbe Tuxtla Gutiérrez',
      Tuxtlae: 'AAS 82 (1990) 1434: Tuxtlae, ad autochthones vulgo Trotzil et Zoque cognominatos',
    },
  },
  {
    id: 'ouagadougou', wikidata: 'Q3777', label: 'Ouagadougou', country: 'BF',
    forms: {
      Uagadugi: 'AAS 82 (1990) 816: Uagadugi, in aedibus Consilii CEAO nuncupati, ad civiles auctoritates',
    },
  },
  {
    id: 'uppsala', wikidata: 'Q25286', label: 'Uppsala', country: 'SE',
    forms: {
      Upsalae: 'AAS 81 (1989) 1361: Upsalae, ad academicas auctoritates, docentes alumnosque Universitatis',
    },
  },
  {
    id: 'valencia', wikidata: 'Q8818', label: 'Valencia', country: 'ES',
    forms: {
      Valentiae: 'AAS 75-I (1983) 320: Valentiae, in collatione sacri ordinis Presbyteralis habita',
    },
    note: '*Valentiae* (AAS 75-I (1983) 320) is on the Spanish journey of 1982, not the Venezuelan city the evidence bar gave.',
  },
  {
    id: 'aosta-valley', wikidata: 'Q1222', label: 'Aosta Valley', country: 'IT', level: 'region',
    forms: {
      'Vallis Augustanae': 'AAS 98 (2006) 594: Preces habitae in Ecclesia loci v. Rhemes Saint-George (Vallis Augustanae)',
    },
  },
  {
    id: 'velehrad', wikidata: 'Q1004655', label: 'Velehrad', country: 'CZ',
    forms: {
      'Veleradii, in Moravia': 'AAS 82 (1990) 1390: Veleradii, in Moravia, ad Christifideles Bohemos, Moravos, Slovachos finitimosque',
    },
  },
  {
    id: 'wellington', wikidata: 'Q23661', label: 'Wellington', country: 'NZ',
    forms: {
      'Vellingtonii, in Nova Zelandia': 'AAS 79 (1987) 935: Vellingtonii, in Nova Zelandia, ad episcopos',
    },
  },
  {
    id: 'venice', wikidata: 'Q641', label: 'Venice', country: 'IT',
    forms: {
      Venetiis: 'AAS 116 (2024) 583: In Sancta Missa in Foro Sancti Marci (Venetiis)',
    },
  },
  {
    id: 'london', wikidata: 'Q84', label: 'London', country: 'GB',
    forms: {
      Vestmonasteriensi: 'AAS 102 (2010) 616: …tica perdurante celebratione in Cathedrali Templo Vestmonasteriensi',
    },
    note: '*In Cathedrali Templo Vestmonasteriensi*: Westminster Cathedral, in London.',
  },
  {
    id: 'viedma', wikidata: 'Q44240', label: 'Viedma', country: 'AR',
    forms: {
      'Viedmae, in Argentina': 'AAS 80 (1988) 186: Viedmae, in Argentina, civilibus auctoritatibus et christifidelibus',
    },
  },
  {
    id: 'vigevano', wikidata: 'Q40832', label: 'Vigevano', country: 'IT',
    forms: {
      Vigevani: 'AAS 99 (2007) 335: In Eucharistica celebratione Vigevani habita apud aream Ducalem (Italia)',
    },
  },
  {
    id: 'delhi', wikidata: 'Q1353', label: 'Delhi', country: 'IN',
    forms: {
      Delii: 'AAS 78 (1986) 737: Delii, prope monumentum Gandhi vulgo «Raj Ghat» cognominatami',
    },
    note: 'The evidence bar gave Delia (Sicily): the line (*prope monumentum Gandhi*) is in Delhi.',
  },
  {
    id: 'durango', wikidata: 'Q112813', label: 'Durango', country: 'MX',
    forms: {
      Durangi: 'AAS 82 (1990) 1421: Durangi, ad moderatores machinariarum bonis gignendis societatum',
    },
    note: 'On the Mexican journey of 1990, not the Spanish town the evidence bar gave.',
  },
  {
    id: 'guam', wikidata: 'Q16635', label: 'Guam', country: 'GU',
    forms: {
      Guam: 'AAS 73 (1981) 401: In insula « Guam » a Summo Pontifice sacris pro populo litante habita',
    },
    note: 'The island and territory (its own ISO code), not the Missouri community the evidence bar gave.',
  },
  {
    id: 'lugano', wikidata: 'Q7024', label: 'Lugano', country: 'CH',
    forms: {
      Lucani: 'AAS 77 (1985) 16: Lucani, ad Christifideles congregatos habita',
    },
    note: '*Lucani* (AAS 77 (1985) 16) opens the Swiss journey of June 1984: Lugano, not the Serbian town the evidence bar gave.',
  },
  {
    id: 'maputo', wikidata: 'Q3889', label: 'Maputo', country: 'MZ',
    forms: {
      Maputi: 'AAS 81 (1989) 345: Maputi, ad Mozambici praesidem et civiles auctoritates',
    },
    note: 'Not the Philippine place the evidence bar gave: the line names Mozambique\'s president.',
  },
  {
    id: 'montreal', wikidata: 'Q340', label: 'Montreal', country: 'CA',
    forms: {
      Marianopoli: 'AAS 77 (1985) 389: Marianopoli, in templo sanctuario S. Ioseph, ad presbyteros habita',
    },
    note: '*Marianopoli* (AAS 77 (1985) 389, 397): Montreal (Ville-Marie), on the Canadian journey of 1984, not the Sicilian town the evidence bar gave.',
  },
  {
    id: 'laquila', wikidata: 'Q3476', label: 'L\'Aquila', country: 'IT',
    forms: {
      'Aquilae in Italia': 'AAS 72 (1980) 989: Aquilae in Italia habita, sexto expleto saeculo a nativitate S. Bernardini Senensis, presbyteri',
    },
    note: 'Not the contrada of Siena the evidence bar gave.',
  },
  {
    id: 'oruro', wikidata: 'Q35246', label: 'Oruro', country: 'BO',
    forms: {
      Oruri: 'AAS 80 (1988) 1566: Oruri, ad agrícolas, fossores metallarios, opifices et suburbanos',
    },
    note: 'On the Bolivian journey of 1988, not the Ugandan locality the evidence bar gave.',
  },
  {
    id: 'maseru', wikidata: 'Q3909', label: 'Maseru', country: 'LS',
    forms: {
      Maseri: 'AAS 81 (1989) 339: Maseri, ob decretos Iosepho Gérard Beatorum caelitum honores',
    },
    note: '*Maseri, ob decretos Iosepho Gérard Beatorum caelitum honores* (AAS 81 (1989) 339): Maseru, Lesotho, where Joseph Gérard was beatified in 1988, not the Italian Maser the evidence bar gave.',
  },
  {
    id: 'san-salvador', wikidata: 'Q3110', label: 'San Salvador', country: 'SV',
    forms: {
      Salvatoriae: 'AAS 75-I (1983) 729: Salvatoriae, ad Christifideles in «Metro Centro» congregatos',
    },
    note: '*Salvatoriae, ad Christifideles in « Metro Centro » congregatos*: the city of San Salvador, not the country the evidence bar gave.',
  },
  {
    id: 'lamezia-terme', wikidata: 'Q53643', label: 'Lamezia Terme', country: 'IT',
    forms: {
      Neocastri: 'AAS 103 (2011) 738: Neocastri in Eucharistica celebratione',
    },
    note: '*Neocastri* (AAS 103 (2011) 738): Nicastro, now Lamezia Terme, where Benedict XVI said Mass on 9 October 2011.',
  },
  // ——— Task 2 review round (the coordinator's rulings) ———
  {
    id: 'riese-pio-x', wikidata: 'Q46787', label: 'Riese Pio X', country: 'IT',
    forms: {
      'Riesii, in Italia': 'AAS 78 (1986) 247: Riesii, in Italia, occasione commemorationis S. Pii X',
    },
    note: 'The visit of 15 June 1985 to Riese Pio X (Treviso), the birthplace of St Pius X: not the Sicilian Riesi the evidence bar gave (Q477653), whose Latin name the form also matches.',
  },
  {
    id: 'panama-city', wikidata: 'Q3306', label: 'Panama City', country: 'PA',
    forms: {
      Panama: 'AAS 111 (2019) 172: Summus Pontifex convenit Episcopos Americae Mediae in sacra aede Sancti Francisci Assisiensis in urbe Panama',
    },
    note: 'The coordinator\'s ruling (Task 2 review): a line that names a city (*in urbe Panama*) gives the city, not the country (Q804) the bare form matched. *Panamae* (AAS 75-I (1983) 724) is given Penonomé by PLACE_OVERRIDES.',
  },
  {
    id: 'pagani', wikidata: 'Q81263', label: 'Pagani', country: 'IT',
    forms: {
      'Luceriam Alfaternam': 'AAS 83 (1991) 652: Apud Luceriam Alfaternam, ad sepulcrum S. Alfonsi M. de’ Liguori',
    },
    note: 'The coordinator\'s ruling (Task 2 review): *ad sepulcrum S. Alfonsi* is the tomb of St Alphonsus Liguori, at Pagani (Salerno), near Nocera (*Nuceria Alfaterna*). The index misprints *Nuceriam* as *Luceriam*.',
  },
  {
    id: 'civita-castellana', wikidata: 'Q160954', label: 'Civita Castellana', country: 'IT',
    forms: {
      'Faleriis in Italia': 'AAS 80 (1988) 1527: Faleriis in Italia ad opifices',
    },
    note: 'Falerii, Civita Castellana: vatican.va lists for 1 May 1988 "Incontro con i lavoratori nella palestra comunale di Civita Castellana" (speeches/1988/may.index.html), the line\'s *ad opifices* of that date. Not the comune of Faleria.',
  },
  // ——— House-style labels (owner ruling 2026-12-27, PR #85) ———
  // Auto entries whose English label the sources (the AAS text, vatican.va's English pages) do not use: a row keeps the
  // entry's id and Wikidata item, quotes the line that reads its form, and gives the sources' name as its label.
  {
    id: 'vagharshapat', wikidata: 'Q183394', label: 'Etchmiadzin', country: 'AM',
    forms: {
      Etchmiadzin: 'AAS 108 (2016) 787: Iter Apostolicum in Armeniam Dum Summus Pontifex Episcopos Armenios Catholicos invisit atque Divinam Liturgiam celebrat, in urbe sancta Etchmiadzin',
    },
    note: 'House-style label (owner ruling 2026-12-27, PR #85): the sources\' name, where Wikidata\'s English label is "Vagharshapat": the AAS prints *in urbe sancta Etchmiadzin*, and vatican.va "Apostolic Journey to Armenia: Visit and prayer to the Armenian Apostolic Cathedral (Etchmiadzin, 24 June 2016)" (https://www.vatican.va/content/francesco/en/speeches/2016/june.index.html).',
  },
  {
    id: 'davao-city', wikidata: 'Q1473', label: 'Davao', country: 'PH',
    forms: {
      Davao: 'AAS 73 (1981) 368: In aëronavium portu, apud urbem « Davao », a Summo Pontifice sacris pro populo litante habita',
    },
    note: 'House-style label (owner ruling 2026-12-27, PR #85): the sources\' name, where Wikidata\'s English label is "Davao City": the AAS prints *apud urbem « Davao »*, and vatican.va "Mass for the Community of Davao, Philippines" (20 February 1981, https://www.vatican.va/content/john-paul-ii/en/homilies/1981.index.html) and "Meeting with Muslim representatives at the Airport of Davao (February 20, 1981)".',
  },
  {
    id: 'iloilo-city', wikidata: 'Q459787', label: 'Iloilo', country: 'PH',
    forms: {
      Iloilo: 'AAS 73 (1981) 380: In urbe « Iloilo » ad homines in Catholicas consociationes adscitos habita',
    },
    note: 'House-style label (owner ruling 2026-12-27, PR #85): the sources\' name, where Wikidata\'s English label is "Iloilo City": the AAS prints *In urbe « Iloilo »*, and vatican.va "Meeting with representatives of Catholic Organizations and Movements in the Cathedral of Jaro in Iloilo (February 20, 1981)" (https://www.vatican.va/content/john-paul-ii/en/speeches/1981/february.index.html).',
  },
  {
    id: 'oaxaca-city', wikidata: 'Q131429', label: 'Oaxaca', country: 'MX',
    forms: {
      Oaxacae: 'AAS 71 (1979) 206: Mexicopoli et Oaxacae factae allocutiones',
    },
    note: 'House-style label (owner ruling 2026-12-27, PR #85): the sources\' name, where Wikidata\'s English label is "Oaxaca City": vatican.va "Meeting with the Archbishop of Oaxaca, Airport of Oaxaca, Republic of Mexico (January 29, 1979)" (https://www.vatican.va/content/john-paul-ii/en/speeches/1979/january.index.html).',
  },
  {
    id: 'izmir', wikidata: 'Q35997', label: 'Smyrna', country: 'TR',
    forms: {
      Smyrnae: 'AAS 71 (1979) 1612: In urbis Smyrnae aëronavium portu allocutio',
    },
    note: 'House-style label (owner ruling 2026-12-27, PR #85): the sources\' name, where Wikidata\'s English label is "İzmir": the AAS prints *Smyrnae*, and vatican.va "To Turkish authorities in Smyrna (November 30, 1979)" (https://www.vatican.va/content/john-paul-ii/en/speeches/1979/november.index.html).',
  },
  {
    id: 'kolkata', wikidata: 'Q1348', label: 'Calcutta', country: 'IN',
    forms: {
      Calcuttae: 'AAS 78 (1986) 759: Calcuttae, in hospitale pro agonizantibus, vulgo «Nirmal Hriday» cognominato',
    },
    note: 'House-style label (owner ruling 2026-12-27, PR #85): the sources\' name, where Wikidata\'s English label is "Kolkata": the AAS prints *Calcuttae*, and vatican.va "Prayer at Nirmal Hriday, place of loving care for the sick and dying of Mother Theresa, in Calcutta (February 3, 1986)" (https://www.vatican.va/content/john-paul-ii/en/speeches/1986/february.index.html).',
  },
  {
    id: 'cusco', wikidata: 'Q5582862', label: 'Cuzco', country: 'PE',
    forms: {
      Cusci: 'AAS 77 (1985) 874: Cusci, ad agrícolas habita',
    },
    note: 'House-style label (owner ruling 2026-12-27, PR #85): the sources\' name, where Wikidata\'s English label is "Cusco": vatican.va "Mass in Plaza de Armas in Cuzco - Peru" (1 February 1985) and "Liturgy of the Word in Cuzco - Peru" (3 February 1985) (https://www.vatican.va/content/john-paul-ii/en/homilies/1985.index.html).',
  },
  // ——— The places the overrides name ———
  {
    id: 'velletri', wikidata: 'Q189236', label: 'Velletri', country: 'IT', forms: {},
    note: 'The place of AAS 111 (2019) 693 (PLACE_OVERRIDES), whose line prints *Domum Detentionis Velitrarum (Romae)*.',
  },
  {
    id: 'castiglione-delle-stiviere', wikidata: 'Q42890', label: 'Castiglione delle Stiviere', country: 'IT', forms: {},
    note: 'The place of AAS 84 (1992) 311 (PLACE_OVERRIDES), whose line prints *Apud Mantuam*.',
  },
  {
    id: 'rhemes-saint-georges', wikidata: 'Q35324', label: 'Rhêmes-Saint-Georges', country: 'IT', forms: {},
    note: 'The place of AAS 98 (2006) 594 (PLACE_OVERRIDES), whose line prints *loci v. Rhemes Saint-George (Vallis Augustanae)*.',
  },
  {
    id: 'le-grand-saconnex', wikidata: 'Q69714', label: 'Le Grand-Saconnex', country: 'CH', forms: {},
    note: 'The place of AAS 110 (2018) 1003 (PLACE_OVERRIDES), whose line prints *apud Palexpo Genevae*: Palexpo stands at Route François-Peyrot 30, 1218 Le Grand-Saconnex (https://www.palexpo.ch/?p=53788).',
  },
  {
    id: 'cottonera', wikidata: 'Q680230', label: 'Cottonera', country: 'MT', forms: {},
    note: 'The place of AAS 83 (1991) 59 (PLACE_OVERRIDES), whose line prints *Melitae*. The label is the sources\': vatican.va '
      + 'heads the act "Saint Margherita Square, Cottonera"; Wikidata\'s English label is "Three Cities" (the three towns of the Cottonera).',
  },
  {
    id: 'penonome', wikidata: 'Q654169', label: 'Penonomé', country: 'PA', forms: {},
    note: 'The place of AAS 75-I (1983) 724 (PLACE_OVERRIDES), whose line prints *Panamae*.',
  },
];

/**
 * The place of one entry, where its line prints a form that names another place than the act's, or
 * reads it after *apud* where it is the site itself (no `near`), or prints no place where the line
 * before gives the act's (`printed: null`, the place then given as `from` prints it, and `carried`).
 */
export interface PlaceOverride {
  /** `year:page` (overrideKeyOf). */
  key: string;
  /** The form the line reads, which this row sets aside; `null` where the line reads none. */
  printed: string | null;
  /** Where the line reads none: the form of the line the place is taken from, as it prints it. */
  from?: string;
  /** Where the line reads none: the building it names, as printed. */
  venue?: string;
  /** The place id given instead. */
  place: string;
  /** The line. */
  quote: string;
  note: string;
}

export const PLACE_OVERRIDES: readonly PlaceOverride[] = [
  {
    key: '2019:693', printed: 'Romae', place: 'velletri',
    quote: 'AAS 111 (2019) 693: In Sancta Missa « in Cena Domini » apud Domum Detentionis Velitrarum (Romae)',
    note: 'The prison of Velletri (*Domum Detentionis Velitrarum*), outside Rome: the index prints *(Romae)*, as for the diocese (the coordinator\'s ruling, Task 1 review).',
  },
  {
    key: '1971:81', printed: null, from: 'Colombo', venue: 'in aëroportu', place: 'colombo',
    quote: 'AAS 63 (1971) 81: Ad Christifideles quam plurimos, qui in aëroportu intererant Sacro',
    note: 'The line before, under the same journey heading (SUMMI PONTIFICIS PEREGRINANTES ITER IN ASIAM ET OCEANIAM) and of the same day, '
      + "4 December 1970, is AAS 63 (1971) 80: 'In aëroportu urbis Colombo, insulae Ceylon Capitis, itinere parumper intermisso'. "
      + 'That line is a single act, which leads no dittos (read.ts GROUP_LEAD), so the reader carries nothing; the airport of the Mass is '
      + "Colombo's (the coordinator's ruling, Task 3 review).",
  },
  {
    key: '1971:51', printed: null, from: 'Sydneyensi', place: 'sydney',
    quote: 'AAS 63 (1971) 51: Sydneyensis urbis Magistro',
    note: 'The line before, of the same day, 30 November 1970, under the same journey heading, is '
      + "AAS 63 (1971) 50: 'In aëroportu Sydneyensi ad Exc.mos Viros Paulum Hasluck, Reipublicae Moderatorem, Ioannem Gorton, Primum Administrum, ceterasque civiles et ecclesiasticas Auctoritates'. "
      + 'That line is a single act, which leads no dittos, so the reader carries nothing; and the reader reads no place from the '
      + "adjective of *Sydneyensis urbis Magistro*. The act's own page groups it under 'E ceteris allocutionibus a Summo Pontifice "
      + "habitis in urbe Sydney, hae referuntur:' (AAS 63 (1971) 51, before the address to the Lord Mayor and the cathedral homily).",
  },
  {
    key: '1971:52', printed: null, from: 'Sydneyensi', venue: 'in ecclesia cathedrali', place: 'sydney',
    quote: 'AAS 63 (1971) 52: Clero et Christifidelibus habita in ecclesia cathedrali, B. Mariae Virgini dicata, Beatissimo Patre Sacrum ibidem peragente',
    note: 'The nearest line before that reads a place, of the same day, 30 November 1970, over AAS 63 (1971) 51 (PLACE_OVERRIDES), is '
      + "AAS 63 (1971) 50: 'In aëroportu Sydneyensi ad Exc.mos Viros Paulum Hasluck, Reipublicae Moderatorem, Ioannem Gorton, Primum Administrum, ceterasque civiles et ecclesiasticas Auctoritates'. "
      + "The act's own page groups it under 'E ceteris allocutionibus a Summo Pontifice habitis in urbe Sydney, hae referuntur:' "
      + '(AAS 63 (1971) 51), and vatican.va titles it "Santa Messa nella Cattedrale di Santa Maria a Sydney, in Australia", 30 novembre 1970 '
      + '(https://www.vatican.va/content/paul-vi/it/homilies/1970/documents/hf_p-vi_hom_19701130_australia.html; ACTA_CREATE_AS \'1971:52\').',
  },
  {
    key: '2018:1003', printed: 'Palexpo Genevae', place: 'le-grand-saconnex',
    quote: 'AAS 110 (2018) 1003: Homilia in Sancta Missa apud Palexpo Genevae',
    note: 'The Mass at Palexpo, which vatican.va heads "Palexpo (Geneva) / Thursday, 21 June 2018" (https://www.vatican.va/content/francesco/en/'
      + 'homilies/2018/documents/papa-francesco_20180621_omelia-pellegrinaggio-ginevra.html): the exhibition centre lies in the commune of '
      + 'Le Grand-Saconnex, not in the city of Geneva (its address: Route François-Peyrot 30, 1218 Le Grand-Saconnex). The site\'s commune, '
      + 'not the city it was near (owner ruling 2026-12-27, PR #85).',
  },
  {
    key: '1991:59', printed: 'Melitae', place: 'cottonera',
    quote: 'AAS 83 (1991) 59: Melitae, ad opifices',
    note: 'The address to the workers of Malta, 26 May 1990 (the act\'s footnote: *Die 26 m. Maii a. 1990*; it greets "the many who work in the '
      + 'nearby shipyards"). vatican.va gives the place: "To the workers of Malta in Cottonera (May 26, 1990)", headed "Saint Margherita Square, '
      + 'Cottonera" (https://www.vatican.va/content/john-paul-ii/en/speeches/1990/may/documents/hf_jp-ii_spe_19900526_cottonera.html). '
      + 'The index prints the country (owner ruling 2026-12-27, PR #85: Cottonera where the sources name it).',
  },
  {
    key: '1983:724', printed: 'Panamae', place: 'penonome',
    quote: 'AAS 75-I (1983) 724: Panamae, ad agrícolas habita',
    note: 'The meeting with the campesinos, 5 March 1983 (the act\'s footnote: *Die 5 m. Martii a. 1983*). vatican.va gives the place: '
      + '"Meeting with campesinos in Penonomé - Panama (March 5, 1983)" (https://www.vatican.va/content/john-paul-ii/en/speeches/1983/march.index.html). '
      + 'The index prints the country (owner ruling 2026-12-27, PR #85). The entry makes no record yet (held by the journeys\' class rule, '
      + 'no-act): this row places it when it is released.',
  },
  {
    key: '1991:652', printed: 'Luceriam Alfaternam', place: 'pagani',
    quote: "AAS 83 (1991) 652: Apud Luceriam Alfaternam, ad sepulcrum S. Alfonsi M. de' Liguori",
    note: '*Ad sepulcrum S. Alfonsi*: the tomb of St Alphonsus is at Pagani itself, the place the form resolves to, so the act was given '
      + 'in it, not near it: no `near` (the coordinator\'s ruling, Task 3 review).',
  },
  {
    key: '2013:697', printed: 'Sumaré', place: 'rio-de-janeiro',
    quote: 'AAS 105 (2013) 697: Ad comitatum coordinationis Coetus Episcoporum Americae Latinae (C.E.L.AM) apud studiorum sedem in urbe Sumaré',
    note: 'The Sumaré study centre (Centro de Estudos do Sumaré) in Rio de Janeiro, where Francis met the CELAM coordinating committee on 28 July 2013, during World Youth Day. The index prints *in urbe Sumaré*, which is not the place: the evidence bar found a municipality of São Paulo state (Q942135), a São Paulo neighbourhood (Q10374776) and two settlements (Q20059480, Q32152192) of that name (data/gazetteer-review.json), none of them where the meeting was held.',
  },
  {
    key: '2022:563', printed: 'Romae', place: 'civitavecchia',
    quote: 'AAS 114 (2022) 563: In Sancta Missa « in Cena Domini » apud Novum Institutum Paenitentiarium Centumcellarum (Romae)',
    note: 'The prison of Civitavecchia (*Institutum Paenitentiarium Centumcellarum*), outside Rome: the index prints *(Romae)* (the coordinator\'s ruling, Task 1 review).',
  },
  {
    key: '2022:643', printed: 'Basilica Sancti Pauli', place: 'rabat-malta',
    quote: 'AAS 114 (2022) 643: Visitatio cavernae Sancti Pauli (in Basilica Sancti Pauli, Rabati Melitae)',
    note: 'The grotto of St Paul under the collegiate church of St Paul at Rabat, Malta, on the journey of 2-3 April 2022: the line itself '
      + 'prints *Rabati Melitae*, which the reader does not read, and its *Basilica Sancti Pauli* resolves to St Paul\'s Outside the Walls. '
      + 'vatican.va, the journey\'s programme for 3 April 2022: "8:30 Visita alla Grotta di San Paolo", at the Basilica of St Paul '
      + 'in Rabat (https://www.vatican.va/content/francesco/it/travels/2022/outside/documents/malta-2022.html, read 2026-12-27). '
      + 'Rabat is the town of AAS 102 (2010) 287 (*Specum sancti Pauli in urbe Rabat*), the same grotto.',
  },
  {
    key: '1987:317', printed: 'Ars', place: 'ars-sur-formans',
    quote: 'AAS 79 (1987) 317: Apud Ars, ad clerum Gallicum',
    note: 'The retreat for priests, deacons and seminarians given at Ars itself on the French journey of 1986: the act\'s heading '
      + 'prints *Apud « Ars », intra fines dioecesis Bellicensis, ad clerum gallicum habita* (AAS 79 (1987) 317), and vatican.va dates '
      + 'it "Ars (France) Lundi, 6 octobre 1986" (https://www.vatican.va/content/john-paul-ii/fr/speeches/1986/october/documents/'
      + 'hf_jp-ii_spe_19861006_ars-ritiro-spirituale-francia.html). *Apud* names the place, as at Pagani (1991:652): no `near`.',
  },
  {
    key: '1992:311', printed: 'Mantuam', place: 'castiglione-delle-stiviere',
    quote: 'AAS 84 (1992) 311: Apud Mantuam, in Italia, ad iuventam allocutio habita, IV expleto saeculo ab obitu sancti Aloisii o Gonzaga',
    note: 'The address to the young people for the fourth centenary of the death of St Aloysius Gonzaga, given at his birthplace in '
      + 'the province of Mantua: the act\'s heading prints *Apud Mantuani, in Italia, ad iuventam habita* and opens *Carissimi ragazzi e '
      + 'ragazze di Mantova!* (footnote: *Die 22 m. Iunii a. 1991*), and vatican.va gives the place: "Piazza della Repubblica di '
      + 'Castiglione delle Stiviere - Sabato, 22 giugno 1991" (https://www.vatican.va/content/john-paul-ii/it/homilies/1991/documents/'
      + 'hf_jp-ii_hom_19910622_giovani-stiviere.html). The site, not the city it was near, as at Pagani (1991:652) and Sumaré (2013:697).',
  },
  {
    key: '2006:594', printed: 'Vallis Augustanae', place: 'rhemes-saint-georges',
    quote: 'AAS 98 (2006) 594: Preces habitae in Ecclesia loci v. Rhemes Saint-George (Vallis Augustanae)',
    note: 'The line names the village, *loci v. Rhemes Saint-George*, and the region after it, which is all the reader reads: Benedict XVI '
      + 'prayed in the parish church of Rhêmes-Saint-Georges during his summer stay at Les Combes. vatican.va: "chiesa parrocchiale di '
      + 'Rhêmes-Saint Georges in Val d\'Aosta", 23 luglio 2006 (https://www.vatican.va/content/benedict-xvi/it/speeches/2006/july/documents/'
      + 'hf_ben-xvi_spe_20060723_parrocchia-rhemes.html). The village, not the region, as the line itself gives it.',
  },
];

/** The key of an entry in PLACE_OVERRIDES: its year and page. */
export const overrideKeyOf = (e: Pick<ActaEntry, 'year' | 'page'>): string => `${e.year}:${e.page}`;

/**
 * The country a printed qualifier names: the words after the head, after *in* (*Senae in Italia*, *Lapurdi,
 * in Gallia*) or in the genitive (*Iacobopoli Chiliae*). A region names the country it lies in (*Nursiae in
 * Umbria*: IT). Each is quoted by the form that prints it.
 */
export const PLACE_QUALIFIERS: Readonly<Record<string, { country: string; quote: string }>> = {
  Italia: { country: 'IT', quote: 'Senae in Italia' },
  Umbria: { country: 'IT', quote: 'Nursiae in Umbria' },
  Piceno: { country: 'IT', quote: 'Laureti in Piceno' },
  Gallia: { country: 'FR', quote: 'Lapurdi, in Gallia' },
  Brasilia: { country: 'BR', quote: 'Natali in Brasilia' },
  Maragnano: { country: 'BR', quote: 'Sancti Ludovici in Maragnano' },
  Nicaragua: { country: 'NI', quote: 'Leone in Nicaragua' },
  Aequatoria: { country: 'EC', quote: 'Latacungae in Aequatoria' },
  Chilia: { country: 'CL', quote: 'Temuci, in Chilia' },
  Chiliae: { country: 'CL', quote: 'Iacobopoli Chiliae' },
  Columbiae: { country: 'CO', quote: 'Carthagini Columbiae' },
  Tanzaniae: { country: 'TZ', quote: 'Irenopoli Tanzaniae' },
  Argentina: { country: 'AR', quote: 'Viedmae, in Argentina' },
  Bolivia: { country: 'BO', quote: 'Stauropoli in Bolivia' },
  Zimbabua: { country: 'ZW', quote: 'Hararae, in Zimbabua' },
  Dania: { country: 'DK', quote: 'Havniae, in Dania' },
  Moravia: { country: 'CZ', quote: 'Veleradii, in Moravia' },
  Malia: { country: 'ML', quote: 'Bamaci, in Malia' },
  Tzadia: { country: 'TD', quote: 'Nediamenae, in Tzadia' },
  Slovakia: { country: 'SK', quote: 'Posonii in Slovakia' },
  Taprobane: { country: 'LK', quote: 'Columbopoli in Taprobane' },
  'Nova Zelandia': { country: 'NZ', quote: 'Vellingtonii, in Nova Zelandia' },
  'Insulis Fisiensibus': { country: 'FJ', quote: 'Suvae, in Insulis Fisiensibus' },
  'Ora Divite': { country: 'CR', quote: 'Iosephopoli in Ora Divite' },
};

/**
 * Names vatican.va's Italian shelf titles give a fixed site that its Wikidata labels do not, by place id,
 * each quoting a title of the homilies shelves (tools/fixtures) that prints it. tools/gazetteer.ts adds them
 * to the entry's `shelfNames`; the *Acta* reader never reads them.
 */
export const SHELF_NAME_ROWS: Readonly<Record<string, { names: string[]; evidence: string }>> = {
  'st-peters-basilica': {
    names: ['Basilica Vaticana', 'Basilica di San Pietro'],
    evidence: "John Paul II homilies 1980: 'Veglia Pasquale nella Basilica Vaticana'; 1985: 'Santa Messa per gli sposi nella Basilica di San Pietro'",
  },
  'st-peters-square': {
    names: ['Piazza San Pietro'],
    evidence: "John Paul II homilies 1988: 'Solenne Canonizzazione di Maddalena di Canossa in Piazza San Pietro'",
  },
};
