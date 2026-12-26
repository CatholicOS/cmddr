import { describe, it, expect } from 'vitest';
import { readPlace, placesForEntries, placeKey } from '../src/places/read.js';
import { actaSource, loadActaIndexes } from '../src/acta/join.js';
import { categoryForHeading } from '../src/acta/categories.js';
import { ITINERA } from '../src/acta/address.js';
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

  it('carries a lead line\'s place to its dittos of the same day', () => {
    // 29 Nov.: *Constantinopoli, in templo S. Georgii …* (1589), then three acts of the day that print no place.
    expect(placeAt(1589)).toMatchObject({ printed: 'Constantinopoli' });
    for (const page of [1590, 1592, 1593]) expect(placeAt(page)).toMatchObject({ printed: 'Constantinopoli', carried: true });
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
    const lead = at(1589);
    const next = { ...at(1590), category: 'HOMILIAE' };
    const m = placesForEntries([lead, next]);
    expect(m.get(placeKey(lead))).toMatchObject({ printed: 'Constantinopoli' });
    expect(m.get(placeKey(next))).toBeUndefined();
    const journey = { ...at(1590), category: 'EX HABITIS DUM SUMMUS PONTIFEX TURCIAM PERAGRAT DELECTAE ALLOCUTIONES' };
    expect(categoryForHeading(journey.category)?.id).toBe(ITINERA);
    expect(placesForEntries([lead, journey]).get(placeKey(journey))).toBeUndefined();
  });

  it('keys every reading by pagelessKey and page, uniquely', () => {
    const keys = entries.map(placeKey);
    expect(new Set(keys).size).toBe(keys.length);
  });
});
