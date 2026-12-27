import { describe, it, expect } from 'vitest';
import { readPlace, readPlaceForms, readVenueCity, placesForEntries, placeKey } from '../src/places/read.js';
import { actaSource, loadActaIndexes } from '../src/acta/join.js';
import { categoryForHeading } from '../src/acta/categories.js';
import { addressRuled, ITINERA } from '../src/acta/address.js';
import type { ActaEntry } from '../src/acta/index.js';

describe('readPlace', () => {
  // AAS 71 (1979), the *Itinera Apostolica* of the index (tools/fixtures/acta/aas-71-1979.txt, from l. 522).
  it('reads in urbe X', () => {
    expect(readPlace('In urbe Puebla habita homilia')).toEqual({ printed: 'Puebla' });
    // l. 537, the whole line: the addressee that follows is not a place.
    expect(readPlace('In urbe Puebla habita homilia; ad Episcopos Americae Latinae, III generali caetui adsistentes, allocutio')).toEqual({ printed: 'Puebla' });
  });

  it('reads a locative before the act\'s verb', () => {
    expect(readPlace('Mexicopoli habitae allocutiones')).toEqual({ printed: 'Mexicopoli' });
  });

  it('reads Statio X, not the apposition after it', () => {
    expect(readPlace('Statio Dominicopoli, in Reipublicae Dominicanae urbe principe, ibique habitae allocutiones et homiliae')).toEqual({ printed: 'Dominicopoli' });
  });

  it('reads a locative opening the line, with the region it prints (AAS 80 (1988), AAS 75 (1983))', () => {
    expect(readPlace('Manilae, ad sacros Praesules habita')).toEqual({ printed: 'Manilae' });
    expect(readPlace('Iacobopoli Chiliae, suburbanis')).toEqual({ printed: 'Iacobopoli Chiliae' });
    expect(readPlace('Iosephopoli in Ora Divite, ad episcopos Secretariatus episcopalis Americae Centralis et Panamae sodales habita')).toEqual({ printed: 'Iosephopoli in Ora Divite' });
  });

  it('never reads an addressee as a place (Review Focus 1)', () => {
    expect(readPlace('Ad episcopos Poloniae')).toBeNull();
    // AAS 70 (1978) and AAS 74 (1982), Allocutiones.
    expect(readPlace('Ad Archiepiscopos et Episcopos Poloniae, oblata occasione visitationis « Ad limina »')).toBeNull();
    expect(readPlace('Ad Poloniae episcopos occasione oblata « ad Limina » visitationis coram admissos')).toBeNull();
    // An envoy to the Holy See: *apud* names to whom he is sent.
    expect(readPlace('Ad novum Legatum Reipublicae Dominicanae apud Sedem Apostolicam')).toBeNull();
    // The bishops of a country, in the dative, before the verb.
    expect(readPlace('Columbiae episcopis')).toBeNull();
  });

  it('does not read a place that belongs to something else held there', () => {
    // AAS 63 (1971): the symposium was held in Manila (*habito*), and the line says nothing of the act.
    expect(readPlace('E.mis Patribus Cardinalibus et Exc.mis Praesulibus, qui « Episcoporum Symposio » ex universa Asia orientali, in urbe Manila habito, interfuerunt')).toBeNull();
    expect(readPlace('Iis qui interfuerunt Coetui de navanda caritatis opera, Romae habito')).toBeNull();
  });

  it('keeps a building as the venue, never the place (Review Focus 5)', () => {
    // AAS 59 (1967), l. 504.
    expect(readPlace('Smyrnae in aëroportu habita, antequam^Beatissimus^ Pater velivolum conscenderet, in Italiam rediturus'))
      .toEqual({ printed: 'Smyrnae', venue: 'in aëroportu' });
    // AAS 63 (1971): an airport named by its city's genitive.
    expect(readPlace('In aëroportu urbis Colombo, insulae Ceylon Capitis, itinere parumper intermisso')).toEqual({ printed: 'Colombo', venue: 'in aëroportu' });
    // AAS 75 (1983): a city's adjective on the building.
    expect(readPlace('In cathedrali templo Varsaviensi habita')).toEqual({ printed: 'Varsaviensi', venue: 'in cathedrali templo' });
    // A building alone is no place.
    expect(readPlace('In templo Sancti Spiritus habita homilia')).toBeNull();
  });

  it('gives two-places for a line naming two', () => {
    expect(readPlace('Mexicopoli et Oaxacae factae allocutiones')).toBe('two-places');
    expect(readPlace('In Mexicana et Guadalaiarensi urbe habitae allocutiones et homiliae')).toBe('two-places');
    expect(readPlace('Habitae in eadem urbe allocutiones et homiliae; Monachopoli habitae allocutiones ; in urbe Chicagia allocutiones')).toBe('two-places');
  });

  it('reads the rest of a line after its journey name, never the destination (AAS 102 (2010))', () => {
    expect(readPlace('Iter Apostolicum in Lusitaniam:Fatimae in Vesperarum celebratione apud ecclesiam Sanctissimae Trinitatis')).toEqual({ printed: 'Fatimae' });
    expect(readPlace('Iter apostolicum in Beninum - Dum traditur Adhortatio Apostolica « Africae munus »')).toBeNull();
  });

  it('reads a city in brackets closing the line, not a country (AAS 111 (2019))', () => {
    expect(readPlace('In Sancta Missa in Stadio Bentegodi (Veronae)')).toEqual({ printed: 'Veronae' });
    expect(readPlace('Ad Publicas Auctoritates apud Aedes Praesidiales (Albania)')).toBeNull();
  });

  it('reads the sites of Rome, the Vatican and Castel Gandolfo as printed (spec §7.2)', () => {
    expect(readPlace('In Basilica Vaticana habita')).toEqual({ printed: 'Basilica Vaticana' });
    expect(readPlace('In Patriarchali Archibasilica Lateranensi habita')).toEqual({ printed: 'Patriarchali Archibasilica Lateranensi' });
    expect(readPlace('Ad Patriarcham, in Arce Gandulfi coram admissum')).toEqual({ printed: 'Arce Gandulfi' });
    // A site and Rome are one place.
    expect(readPlace('Romae, in Basilica Vaticana habita')).toEqual({ printed: 'Basilica Vaticana' });
  });
});

describe('placesForEntries over AAS 71 (1979), Itinera Apostolica (Review Focus 2)', () => {
  const parsed = loadActaIndexes([actaSource('1979')!]).parsed.get('1979')!;
  const entries = parsed.entries;
  const itinera = entries.filter((e) => categoryForHeading(e.category)?.id === ITINERA);
  const places = placesForEntries(entries);
  const at = (page: number): ActaEntry => {
    const e = itinera.find((x) => x.page === page);
    if (e === undefined) throw new Error(`no Itinera entry at 1979 p. ${page}`);
    return e;
  };
  const placeAt = (page: number) => places.get(placeKey(at(page)));

  it('reads each lead line\'s own place, not carried', () => {
    expect(placeAt(171)).toMatchObject({ printed: 'Mexicopoli' });
    expect(placeAt(171)).not.toHaveProperty('carried');
    // The carry from Mexicopoli stops at the line naming another place.
    expect(placeAt(182)).toMatchObject({ printed: 'Puebla' });
    expect(placeAt(182)).not.toHaveProperty('carried');
    expect(placeAt(206)).toBe('two-places');
  });

  it('carries only a group lead\'s place, to its dittos of the same day, each keeping its own venue', () => {
    // A single act's line never leads: *Constantinopoli, in templo S. Georgii … salutationis verba* (1589) gives nothing to 1590-1593.
    expect(placeAt(1589)).toMatchObject({ printed: 'Constantinopoli' });
    for (const page of [1590, 1592, 1593]) expect(placeAt(page)).toBeUndefined();
    // A group lead (*Mexicopoli habitae allocutiones*, 171) carries to a ditto of its day; the ditto keeps the venue it prints.
    const lead = at(171);
    const ditto = { ...at(1592), date: lead.date };
    expect(placesForEntries([lead, ditto]).get(placeKey(ditto))).toMatchObject({ printed: 'Mexicopoli', carried: true, venue: 'In cathedrali templo S. Ioannis Chrysostomi' });
    const single = { ...at(1589), date: lead.date };
    expect(placesForEntries([single, ditto]).get(placeKey(ditto))).toBeUndefined();
  });

  it('stops the carry at a new dated stop', () => {
    // 30 Nov., *In aedibus Delegationis Apostolicae ad polonos facta allocutio* (1598): a new day.
    expect(placeAt(1598)).toBeUndefined();
    // 30 Sept., *Allocutiones et homiliae* (1096), after *Statio in urbe Dublino* of the 29th (1068).
    expect(placeAt(1068)).toMatchObject({ printed: 'Dublino' });
    expect(placeAt(1096)).toBeUndefined();
  });

  it('gives *eadem in urbe* the line before\'s place, and two places beside another', () => {
    // 6 Oct. *Vasintoniae habitae* (1235), 7 Oct. *Eadem in urbe habitae homiliae et allocutiones* (1251).
    expect(placeAt(1235)).toMatchObject({ printed: 'Vasintoniae' });
    expect(placeAt(1251)).toMatchObject({ printed: 'Vasintoniae', carried: true });
    // 3 Oct.: *Eadem in urbe …; adventus in urbem Philadelphiam ibique …* names New York and Philadelphia.
    expect(placeAt(1175)).toBe('two-places');
  });

  it('stops the carry at a line naming a place in a form not read', () => {
    // 26 Jan.: *Adventus in Mexicopolis aëroportum …* names its place in a form the reader does not read.
    expect(placeAt(164)).toBeUndefined();
  });

  it('stops the carry at a new heading', () => {
    // The same two lines, the second under another heading (a new journey's, or a new category).
    const lead = at(171);
    const next = { ...at(1590), date: lead.date, category: 'HOMILIAE' };
    const m = placesForEntries([lead, next]);
    expect(m.get(placeKey(lead))).toMatchObject({ printed: 'Mexicopoli' });
    expect(m.get(placeKey(next))).toBeUndefined();
    const journey = { ...at(1590), date: lead.date, category: 'EX HABITIS DUM SUMMUS PONTIFEX TURCIAM PERAGRAT DELECTAE ALLOCUTIONES' };
    expect(categoryForHeading(journey.category)?.id).toBe(ITINERA);
    expect(placesForEntries([lead, journey]).get(placeKey(journey))).toBeUndefined();
  });

  it('stops the carry, and *eadem in urbe*, at an entry of a category the address rule does not cover', () => {
    // A new category heading stops the carry, though the reader reads none of that category's lines.
    const lead = at(171);
    const letter = { ...at(1590), page: 9001, date: lead.date, category: 'EPISTULAE' };
    expect(addressRuled(letter)).toBe(false);
    const ditto = { ...at(1592), date: lead.date };
    expect(placesForEntries([lead, ditto]).get(placeKey(ditto))).toMatchObject({ printed: 'Mexicopoli', carried: true });
    expect(placesForEntries([lead, letter, ditto]).get(placeKey(ditto))).toBeUndefined();
    const same = { ...ditto, description: 'Eadem in urbe habita homilia' };
    expect(placesForEntries([lead, same]).get(placeKey(same))).toMatchObject({ printed: 'Mexicopoli', carried: true });
    expect(placesForEntries([lead, letter, same]).get(placeKey(same))).toBeUndefined();
  });

  it('gives *eadem in urbe …; discessus* the line before\'s place, but carries it no further', () => {
    const before = at(1235);
    const leaving = { ...at(1251), description: 'Eadem in urbe habita homilia; discessus', page: 9002 };
    const ditto = { ...at(1592), category: before.category, date: leaving.date };
    const m = placesForEntries([before, leaving, ditto]);
    expect(m.get(placeKey(leaving))).toMatchObject({ printed: 'Vasintoniae', carried: true });
    expect(m.get(placeKey(ditto))).toBeUndefined();
    // Without the travel the same line leads its dittos.
    const staying = { ...leaving, description: 'Eadem in urbe habita homilia' };
    expect(placesForEntries([before, staying, ditto]).get(placeKey(ditto))).toMatchObject({ printed: 'Vasintoniae', carried: true });
  });

  it('keys every reading by pagelessKey and page, uniquely', () => {
    const keys = entries.map(placeKey);
    expect(new Set(keys).size).toBe(keys.length);
  });
});

describe('placesForEntries: the Task 1 review rulings', () => {
  const { parsed } = loadActaIndexes([actaSource('1984')!, actaSource('1960')!, actaSource('1980')!, actaSource('1986')!]);
  const find = (key: string, page: number, cat?: string): ActaEntry => {
    const e = parsed.get(key)!.entries.find((x) => x.page === page && (cat === undefined || categoryForHeading(x.category)?.id === cat));
    if (e === undefined) throw new Error(`no entry at ${key} p. ${page}`);
    return e;
  };
  const placeOf = (key: string, page: number, cat?: string) => placesForEntries(parsed.get(key)!.entries).get(placeKey(find(key, page, cat)));

  it('carries no single act\'s place (AAS 76 (1984) 1010, at Port Moresby, after the Mount Hagen Mass)', () => {
    expect(placeOf('1984', 1010, ITINERA)).toBeUndefined();
  });

  it('reads no congress\'s place as the act\'s', () => {
    expect(placeOf('1960', 824)).toBeUndefined();
    expect(placeOf('1980', 1125)).toBeUndefined();
    expect(placeOf('1986', 154)).toBeUndefined();
    expect(readPlace('Iis qui interfuerunt tertiae Congressioni ab Europae cardiologis Romae habitae')).toBeNull();
    expect(readPlace('Ad eos qui conventui de cosmologia in Civitate Vaticana habito interfuerunt')).toBeNull();
    // A participle agreeing with the act is read, a council named before it notwithstanding (AAS 59 (1967) 59).
    expect(readPlace('Ad Civitatis Magistrum et Administratorum Coetum Florentiae habita')).toEqual({ printed: 'Florentiae' });
  });

  it('gives a canonisation\'s homily the place of its proclamation line (AAS 52 (1960) 499)', () => {
    expect(placeOf('1960', 499)).toMatchObject({ printed: 'Basilica Vaticana' });
  });
});

describe('readPlace: the Task 1 review minors', () => {
  it('reads the further forms of the Roman sites', () => {
    expect(readPlace('In Petriano templo habita, XXV expleto anno ab inchoato Concilio Oecumenico Vaticano II')).toEqual({ printed: 'Petriano templo' });
    expect(readPlace('Habita in Sixtina sacra Aede, Eucharistico Sacrificio a Beatissimo Patre concelebrato')).toEqual({ printed: 'Sixtina sacra Aede' });
    expect(readPlace('Habita in Aula Sixtina sedecim diaconis e Pont. Collegio « Beda »')).toEqual({ printed: 'Aula Sixtina' });
    expect(readPlace('Apud Sacellum Sixtinum in Eucharistica celebratione et administratione Sacramenti Baptismi')).toEqual({ printed: 'Sacellum Sixtinum' });
    expect(readPlace('Occasione celebrationis Missae Chrismatis apud Basilicam Petrianam')).toEqual({ printed: 'Basilicam Petrianam' });
    expect(readPlace('Moderatoribus et sociis e Sodalitate v. d. «Apostolato della sofferenza», Arce Gandulfi a Beatissimo Patre coram admissis')).toEqual({ printed: 'Arce Gandulfi' });
    expect(readPlace('habita in sacrosancta patriarchali Basilica Vaticana post peractam sollemniter Cappellam Papalem')).toEqual({ printed: 'patriarchali Basilica Vaticana' });
    expect(readPlace('Habita in Patriarchali Archibasilicae Lateranensi, feria v in Coena Domini')).toEqual({ printed: 'Patriarchali Archibasilicae Lateranensi' });
    expect(readPlace('Habita in Patriarchali Arehibasiliea Lateranensi, feria quinta «in Gena Domini»')).toEqual({ printed: 'Patriarchali Arehibasiliea Lateranensi' });
  });

  it('reads the Sistine Chapel after *sacra* or before *Aede*, and the Lateran called *Papali* (AAS 59 (1967) 338, 68 (1976) 119 and 220, 116 (2024) 1458)', () => {
    expect(readPlace('In Sixtina Aede habita, die dominica «Laetare», Emo P. D. Hamleto Ioanni Cardinali Cicognani')).toEqual({ printed: 'Sixtina Aede' });
    expect(readPlace('In sacra Aede Sixtina a Beatissimo Patre habita, decem exactis annis a sublatis mutuis excommunicationibus')).toEqual({ printed: 'Aede Sixtina' });
    expect(readPlace('In sacra Sixtina Aede habita curionibus ceteroque clero Romanae dioecesis')).toEqual({ printed: 'Sixtina Aede' });
    expect(readPlace('Ad Conventum dioecesis Urbis « Resarcire lacerationem: praeter dissimilitudines » (in Papali Archibasilica S. Ioannis in Laterano)'))
      .toEqual({ printed: 'Papali Archibasilica S. Ioannis in Laterano' });
  });

  it('reads a Roman site only as a whole word: *in Aula Regiae Domus* (the Quirinal, AAS 32 (1940) 21) is no *Aula Regia*', () => {
    expect(readPlace('Ad Maiestates Suas Victorium Emmanuelem III Regem Italiae, Albaniae Imperatoremque Aethiopiae ac Reginam Imperatricem in Aula Regiae Domus')).toBeNull();
    expect(readPlace('In Aula Regia Palatii Apostolici Vaticani habita')).toEqual({ printed: 'Aula Regia' });
  });

  it('gives the distinct forms of a line, marking the city after *apud* (readPlaceForms)', () => {
    expect(readPlaceForms('In pago vulgo «Kehrsatz», apud Bernam, ad homines adscitos in Consilium Communitatum seiunctarum Helvetiae'))
      .toEqual({ forms: [{ printed: 'Kehrsatz' }, { printed: 'Bernam', apud: true }], sameCity: false });
    expect(readPlaceForms('In Insulis Philippinis, in Manilensi aëronavium portu')).toEqual({
      forms: [{ printed: 'Insulis Philippinis', venue: 'in Manilensi aëronavium portu' }, { printed: 'Manilensi', venue: 'in aëronavium portu' }], sameCity: false,
    });
    expect(readPlaceForms('Eadem in urbe habitae homiliae et allocutiones')).toEqual({ forms: [], sameCity: true });
  });

  it('reads a city\'s adjective on a building whatever its case of letter (AAS 74 (1982) 919)', () => {
    expect(readPlace('In Cathedrali templo Cantuariensi habita')).toEqual({ printed: 'Cantuariensi', venue: 'in Cathedrali templo' });
  });

  it('reads no monastery as a city, but Münster (AAS 115 (2023) 866)', () => {
    expect(readPlace('Vesperae cum Episcopis, Sacerdotibus, Diaconis, Viribus et Mulieribus Consecratis, Seminarii Tironibus necnon Operatoribus Pastoralibus (apud Monasterium Hieronymianorum, Olisipone)'))
      .toEqual({ printed: 'Olisipone', venue: 'apud Monasterium Hieronymianorum' });
    expect(readPlace('Monasterii, christifidelibus')).toEqual({ printed: 'Monasterii' });
  });

  it('gives Rome and Castel Gandolfo two places, Castel Gandolfo being its own (spec §7.2)', () => {
    expect(readPlace('Romae, in Arce Gandulfi habita')).toBe('two-places');
  });
});

describe('placeKey over every fixture', () => {
  // placesForEntries keys its map by placeKey, which omits the series, volume and part: two entries the
  // address rule covers sharing a key would read one place for both. None do over every AAS index fixture
  // (loadActaIndexes); this guards the key against a new fixture rather than widening it.
  it('is unique among the entries the address rule covers, over every AAS index fixture', () => {
    const ruled = [...loadActaIndexes().parsed.values()].flatMap((p) => p.entries).filter(addressRuled);
    expect(ruled.length).toBeGreaterThan(6000);
    const seen = new Map<string, string>();
    const dups: string[] = [];
    for (const e of ruled) {
      const k = placeKey(e);
      const at = `${e.series} ${e.volume}${e.part ? ` ${e.part}` : ''} p. ${e.page}`;
      if (seen.has(k)) dups.push(`${k}: ${seen.get(k)} and ${at}`);
      else seen.set(k, at);
    }
    expect(dups).toEqual([]);
  });
});

describe('readVenueCity: a city closing a building phrase, read only where the line reads no other form (owner, 2026-12-27)', () => {
  it('reads the building as the venue and the city word after it (AAS 109 (2017) 1102, 110 (2018) 311)', () => {
    expect(readVenueCity('Summus Pontifex convenit operarios, opere carentes, Delgatos v. Unindustria, opificum Collegia, v. Confcooperative et Legacoop, et recitat orationem « Angelus » in Platea Maiore Bononiae'))
      .toEqual([{ printed: 'Bononiae', venue: 'in Platea Maiore' }]);
    expect(readVenueCity('Summus Pontifex salutat Auctoritates, cum Societate Civili et cum Corpore Legatorum in Palatio Gubernationis Limae'))
      .toEqual([{ printed: 'Limae', venue: 'in Palatio Gubernationis' }]);
  });

  it('keeps the venue to the building phrase itself (AAS 112 (2020) 1093) and writes its *in* in lower case (AAS 61 (1969) 503)', () => {
    expect(readVenueCity('Occasione XXXIV Occursus pro pace a Communitate Sancti Aegidii provecti in « spiritu Assisii » in foro Capitolino Romae'))
      .toEqual([{ printed: 'Romae', venue: 'in foro Capitolino' }]);
    // A congress's building places the congress, not the act (CodeRabbit, PR #87); an act-local building still places the act.
    expect(readVenueCity('Ad participes Congressus in Palatio Gubernationis Limae habiti')).toEqual([]);
    expect(readVenueCity('Ad participes Congressus in Palatio Gubernationis Limae')).toEqual([]);
    expect(readVenueCity('Ad Auctoritates in Palatio Gubernationis Limae')).toEqual([{ printed: 'Limae', venue: 'in Palatio Gubernationis' }]);
    expect(readVenueCity('In Aedibus Consilii Oecumenici Ecclesiarum Genavae habita')).toEqual([{ printed: 'Genavae', venue: 'in Aedibus Consilii Oecumenici Ecclesiarum' }]);
  });

  it("skips a saint's or a person's genitive after the building", () => {
    expect(readVenueCity('Quam habuit in Ecclesia S. Ludovici, Francorum Regis')).toEqual([]);
    expect(readVenueCity('Ad Patres in Basilica Sancti Petri')).toEqual([]);
  });

  it('gives a non-place genitive as a candidate only: the gazetteer gate (resolveVenue) refuses it', () => {
    expect(readVenueCity('In Aedibus Excellentissimi Viri Ugandensis Reipublicae Praesidis habita').map((c) => c.printed)).toEqual(['Praesidis']);
  });

  it('leaves the reader itself unchanged: a line it already reads keeps its reading (In aëroportu urbis Puebla)', () => {
    expect(readPlace('In aëroportu urbis Puebla')).toEqual({ printed: 'Puebla', venue: 'in aëroportu' });
    expect(readPlace('Summus Pontifex salutat Episcopos in Palatio Archiepiscopali Limae')).toBeNull();
  });
});
