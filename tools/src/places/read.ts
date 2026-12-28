/**
 * The place reader (places and journeys spec §4.1, §7a; places phase 1 plan, Task 1): the place an
 * AAS index line prints for a homily or an address, read from the line's own words, the way
 * itineraClass (acta/address.ts) reads the act's kind. It reads only a few set forms whose meaning is
 * certain, and a line printed in no such form gives `null`, never a guess:
 *
 * - a **locative opening the line**, before a comma or the line's verb (*Manilae, ad sacros Praesules
 *   habita*; *Mexicopoli habitae allocutiones*; *Senae in Italia habita*), the qualifier it prints kept
 *   with it (*Iacobopoli Chiliae*, *Natali in Brasilia*), since it tells apart two cities of one name;
 * - a **locative before the act's verb** elsewhere in the line (*Sermo … Constantinopoli habitus*), the
 *   verb agreeing with the act (*habita*, *habitus*, *habitae*, *facta*, *prolata*): *Romae habito*
 *   agrees with a congress, not with the act, and is not read;
 * - ***in urbe X*** and its kin (*in oppido X*, *in pago X*, *in insula X*, *in Nassaviensi urbe*),
 *   only where the phrase ends the clause or is followed by the act's verb or its addressee: *in urbe
 *   Manila habito* (a symposium held there) is not read;
 * - ***Statio X*** (*Statio Dominicopoli, in Reipublicae Dominicanae urbe principe*);
 * - ***In X***, where X is a place named by a noun of geography (*In Portu Principis*, *In Litore
 *   Eburneo*, *In Insulis Philippinis*, *In Monte Haganone*), never a day, a feast or a rite;
 * - ***apud X***, X a place and not the Holy See (*apud Sedem Apostolicam* names to whom an envoy is
 *   sent) nor a building (*apud Basilicam*, kept as the venue); and never in an envoy's title (*in
 *   aedibus Italiae apud Turciam legati*);
 * - a **city's adjective on a building** (*in cathedrali templo Varsaviensi*, *in Teheraniensi
 *   aëroportu*): the adjective is the printed place, the building the venue;
 * - an **airport by its city's genitive** (*In urbis Romae aëronavium portu*, *In aëroportu urbis Colombo*);
 * - a **building dedicated, then its city** (*in Stadio « Renato Dall'Ara » dicato Bononiae*);
 * - a **city in brackets closing the line**, in the locative (*In Sancta Missa in Stadio Bentegodi (Veronae)*);
 *   a country in the nominative there (*(Albania)*) qualifies the line and is not read;
 * - the **sites of Rome, the Vatican and Castel Gandolfo** (*in Basilica Vaticana*, *In Patriarchali
 *   Archibasilica Lateranensi*, *In Aede Sixtina*, *in Arce Gandulfi*), kept as printed: the owner
 *   ruled that these acts get places too (spec §7.2), and the gazetteer maps each site.
 *
 * An addressee's genitive or adjective is never a place (*Ad episcopos Poloniae*: plan, Review Focus 1);
 * a building is a `venue`, never the place (Review Focus 5). A line naming two places gives
 * `'two-places'` (spec §5.2). A line's opening journey name (*Iter Apostolicum in Lusitaniam:*) names
 * the journey's destination, not the act's place, and is set aside (withoutJourney). placesForEntries
 * carries a lead line's place to its dittos (spec §7a), and the line before's to *eadem in urbe*.
 */
import { categoryForHeading } from '../acta/categories.js';
import { addressRuled, ITINERA, SYNOD } from '../acta/address.js';

/** The canonisations' heading (categories.ts). */
const CANONIZATIONES = 'Sollemnes canonizationes';
import { pagelessKey } from '../acta/recover.js';
import type { ActaEntry } from '../acta/index.js';

/** The place of one entry: the place phrase as printed, the building it names (if any), whether carried from a lead line, and the line read. */
export interface PlaceReading {
  printed: string;
  venue?: string;
  carried?: true;
  line: string;
}

/** The words of the line as printed: whitespace run together, a word the line breaks at its hyphen joined (as itineraClass reads them). */
export const lineWords = (s: string): string =>
  s.replace(/\s+/g, ' ').replace(/(\p{L})[\u00ad-]\s+(\p{L})/gu, '$1$2').trim();

/** The text the reader reads of an entry: its head and description; a quoted head (an incipit in guillemets) is the text's opening, not the line's, and is left out. */
export const entryText = (e: Pick<ActaEntry, 'incipit' | 'quoted' | 'description'>): string =>
  lineWords([e.quoted ? null : e.incipit, e.description].filter((x): x is string => x !== null && x !== '').join(' '));

// A capitalised word of a place name: letters, inner apostrophes and hyphens, or an abbreviation (`S.`).
const W = String.raw`(?:\p{Lu}[\p{L}'’-]*\.?)`;
// A place name: one to three such words, the connectors a name prints (`a Lacubus`, `de los`) allowed between.
const NAME = String.raw`${W}(?:\s+(?:(?:a(?!\s+(?:Summo|Beatissimo|Pontifice|Sancto|S\.))|de|del|de los|de la|di)\s+)?${W}){0,2}`;
// A name in guillemets (`« Bacolod »`), or bare; `v. d.` and `vulgo` before it allowed.
const QNAME = String.raw`(?:(?:v\.\s?d\.?|vulgo)\s+)?(?:«\s*([^»]{1,40}?)\s*»|(${NAME}))`;

/**
 * Words that open a line but name no place: the act, the addressee in the dative, a day or a feast,
 * the Pope, a time. A line-opening word followed by a comma is read as a locative unless it is one of these.
 */
const NOT_A_PLACE = new Set([
  'Ad', 'In', 'Ob', 'Iis', 'Eis', 'Habita', 'Habitus', 'Habitae', 'Homilia', 'Hom', 'Allocutio', 'Allocutiones', 'Sermo', 'Nuntius', 'Nuntium', 'Post', 'Extra', 'Intra', 'Prope',
  'Apud', 'Ex', 'E', 'Cum', 'Dum', 'Summus', 'Beatissimus', 'Benedictus', 'Franciscus', 'Ioannes', 'Paulus', 'Occursus', 'Sancta', 'Sanctae', 'Oratio', 'Declaratio',
  'Itineris', 'Itinere', 'Statio', 'Telegrammata', 'Eucharistica', 'Dominica', 'Vigilia', 'Feria', 'Die', 'Calendis', 'Kalendis', 'Quibusdam', 'Viris', 'Mulieribus',
  'Moderatoribus', 'Christifidelibus', 'Missionariis', 'Phthisiologis', 'Rheumatologis', 'Sodalibus', 'Legatis', 'Episcopis', 'Clero', 'Precatio', 'Preces', 'Lasciate',
  'Magnus', 'Conventus', 'Visitatio', 'Valedictio', 'Salutatio', 'Adventus', 'Discessus', 'Profectio', 'Reditus', 'Sacrum', 'Missa', 'Celebratio',
  'A', 'Iter', 'Occasione', 'Optio', 'Consistorio', 'Coetui', 'Quandoquidem', 'Specialis', 'Summo', 'Revmis', 'Argentariis', 'Dialogus', 'Ritus', 'Caeremonia',
]);

/** A country's or region's genitive: closing a line it names whose bishops, people or farewell, not where (`valedictio Columbiae`). */
const COUNTRY_GENITIVE = /^(?:Italiae|Galliae|Hispaniae|Germaniae|Poloniae|Columbiae|Americae|Africae|Asiae|Europae|Indiae|Coreae|Bangladesae|Lusitaniae|Hungariae|Austriae|Helvetiae|Belgii|Hiberniae|Angliae|Scotiae|Croatiae|Sloveniae|Albaniae|Bulgariae|Romaniae|Lituaniae|Lettoniae|Estoniae|Ucrainae|Russiae|Graeciae|Turciae|Armeniae|Georgiae|Aegypti|Iordaniae|Palaestinae|Siciliae|Sardiniae|Liguriae|Lombardiae|Campaniae|Apuliae|Calabriae|Umbriae|Etruriae|Tusciae|Aemiliae|Venetiae|Siciliae|Mariae|Ecclesiae|Christi|Domini|Dei|Iesu)$/u;
/** Building nouns, capitalised, that open a venue a city closes. */
const VENUE_NOUN_CAP = String.raw`Palatio|Palatium|Nuntiaturam|Nuntiatura|Aedes|Aedibus|Domum|Domo|Centrum|Centro|Collegium|Collegio|Ecclesiam|Ecclesia|Cathedralem|Cathedrali|Stadium|Stadio|Aream|Area|Plateam|Platea|Forum|Foro|Hortos|Hortis|Campum|Campo|Sanctuarium|Sanctuario|Basilicam|Basilica|Templum|Templo|Seminarium|Seminario|Universitatem|Universitate|Aeroportum|Aeroportu|Monumentum|Memorialem|Musaeum|Institutum|Instituto|Sedem|Sede`;

/** A person's genitive before the act's verb (`servorum Dei habita`), not a locative. */
const PERSON_GENITIVE = /^(?:Dei|Domini|Christi|Iesu|Mariae|Virginis|Petri|Pauli|Ioannis|Iosephi|Ecclesiae|Concilii|Pontificis|Patris|Sancti|Beati|Beatae|Cardinalis|Italiae|Galliae|Hispaniae|Germaniae|Poloniae|Americae|Africae|Asiae|Europae|Urbi)$/u;

/** Building and setting nouns: a phrase of one of these is the `venue`, never the place. */
const VENUE_NOUN = String.raw`(?:aëroportu|aeroportu|aëronavium|portu|templo|templum|templi|ecclesia|ecclesiam|aede|aedibus|aedes|basilica|basilicam|cathedrali|cathedrale|sanctuario|sanctuarium|sacrario|coenobio|coenobii|seminario|stadio|foro|area|platea|hortis|horto|viridario|campo|palatio|palatium|aula|auditorio|domo|domum|nuntiatura|nuntiaturam|sedem|universitate|universitatem|collegio|collegium|curia|curiae|monasterio|monasterium|sacello|deversorio|amphitheatro|porticu|coemeterio|centro|centrum|fabricam|hospitale|paroecia|paroeciali|metropolitano|metropolitana|loco|suburbio)`;
const VENUE_RE = new RegExp(String.raw`^${VENUE_NOUN}\b`, 'iu');

/** The venue a place phrase prints beside it: `in` and a building, up to the clause's end, its verb, its addressee or its occasion. */
function venueAt(rest: string): string | undefined {
  const m = /^,?\s*(in\s+(?:\p{L}+\s+){0,2}?(?:aëroportu|aeroportu|aëronavium\s+portu|cathedrali\s+templo|templo|ecclesia|aede|aedibus|basilica|sanctuario|coenobio|seminario|stadio|foro|area|platea|hortis|viridario|palatio|aula)\b[^,;]*?)(?=\s*(?:[,;:]|$|\s(?:ad|habit\w*|fact\w*|prolat\w*|a Summo|ob|occasione|exeunte|ineunte|cum|antequam|inter|post)\b))/iu.exec(rest);
  return m?.[1]?.trim().replace(/\s*«\s*/g, ' « ').replace(/\s*»\s*/g, ' » ').replace(/\s+/g, ' ').trim();
}

/** The verbs that agree with the act (a homily, an address, a sermon, the acts of a stop): a locative before one of these is the act's place. */
const ACT_VERB = String.raw`(?:habit(?:a|ae|us|i)|fact(?:a|ae|us|i)|prolat(?:a|ae|us|i))\b`;

/** The sites of Rome, the Vatican and Castel Gandolfo (spec §7.2), in the ablative after `in`: the printed site is the place. */
const BASILICA = String.raw`(?:[Aa]rchi|[Aa]rehi)?[Bb]asili[ce]ae?`;
const ROMAN_SITE = new RegExp(String.raw`\b[Ii]n\s+(?:sacrosancta\s+|sacra\s+)?((?:[Pp]atriarchali\s+|[Pp]apali\s+)?${BASILICA}\s+(?:[Pp]atriarchali\s+)?(?:Vaticana|Petriana|Lateranensi|Liberiana|Ostiensi|(?:S\.|Sancti)\s+Petri|(?:S\.|Sancti)\s+Pauli(?:\s+extra\s+[Mm]o?enia)?|(?:S\.|Sanctae)\s+Mariae\s+Maioris|(?:S\.|Sancti)\s+Ioannis\s+in\s+Laterano|(?:SS\.\s?mi|Sanctissimi)\s+Salvatoris)|(?:Vaticana|Petriana|Lateranensi|Liberiana|Ostiensi)\s+(?:[Pp]atriarchali\s+)?${BASILICA}|Petriano\s+templo|Aede\s+Sixtina|Sixtina\s+sacra\s+Aede|Sixtina\s+Aede|Aula\s+Sixtina|Sacello\s+Sixtino|Aula\s+(?:Paulina|Clementina|Pauli\s+VI|Benedictionum|Consistorii|Regia|Ducali)|[Aa]edibus\s+Vaticanis|Palatio\s+Apostolico|[Ff]oro\s+(?:S\.|Sancti)\s+Petri|[Ff]oro\s+Petriano|Petriano\s+foro|Arce\s+Gandulfi|Civitate\s+Vaticana|[Hh]ortis\s+Vaticanis)(?!\p{L})|\b[Aa]pud\s+((?:S\.|Sanctum)\s+Petrum|Lateranum|Arcem\s+Gandulfi|Vaticanos\s+hortos|Aedes\s+Vaticanas|Sacellum\s+Sixtinum|Basilicam\s+Petrianam)|\bad\s+(Arcem\s+Gandulfi)\b|(?<![Ii]n\s)\b(Arce\s+Gandulfi)\b`, 'gu');
/** Castel Gandolfo, its own place (spec §7.2): with *Romae* it is a second place, not a site of Rome. */
const GANDOLFO = /Gandulfi/u;
/** Castel Gandolfo in the locative (`Arcis Gandulfi habita`). */
const ARCIS_GANDULFI = /\bArcis Gandulfi\b(?=\s*(?:[,;]|$|\s(?:habit|coram|ad)\b))/u;

/** The Holy See after *apud*: to whom an envoy is sent, not where the act is. */
const HOLY_SEE = /^(?:Sedem|Sanctam|S\.|Apostolicam|Ap)\b/u;
/** An envoy's title around *apud*: *Italiae apud Turciam legati*, *Legatum … apud …*. */
const ENVOY = /\b(?:[Ll]egat\w*|[Oo]rator\w*|[Nn]unti(?:us|um|i|o)\b|[Aa]mbasciat\w*)/u;

/** Nouns of geography that, after a line-opening *In*, name a place (*In Portu Principis*, *In Litore Eburneo*). */
const GEO_HEAD = /^(?:Portu|Litore|Insula|Insulis|Monte|Eremo|Convalle|Urbe\s+\p{Lu})/u;

/** One reading: the printed place and the building it names. */
interface Found { printed: string; venue?: string; site?: true; apud?: true; at: number }

/** A congress, a meeting, a symposium: a participle after its place agrees with it, not with the act. */
const CONGRESS = /\b(?:[Cc]ongress\w*|[Cc]onvent(?:us|ui|um|u|ibus)|[Cc]oet(?:us|ui|um|u|ibus)|[Ss]ymposi\w*)\b/u;
/** The addressees as those who attended (`participes`, `qui … interfuerunt`). */
const ATTENDEES = /\b(?:participes|participibus|interfu\w*|adfu\w*|affu\w*)\b/u;
/** Whether a congress noun stands earlier in the clause of the phrase at `at` (`… Congressioni ab Europae cardiologis Romae habitae`, `eorum conventus Romae habiti`). */
const heldByCongress = (t: string, at: number): boolean => {
  const before = t.slice(0, at);
  const start = Math.max(before.lastIndexOf(','), before.lastIndexOf(';'), before.lastIndexOf(':')) + 1;
  return CONGRESS.test(before.slice(start));
};

/** Clean a printed name: guillemets and the trailing comma removed, whitespace run together. */
const clean = (s: string): string => s.replace(/[«»]/g, '').replace(/[,;:.]+$/u, '').replace(/\s+/g, ' ').trim();

/** What ends the clause of a place phrase: the line's end or punctuation, the act's verb, its addressee or its occasion (not a participle of something else held or living there: *in urbe Manila habito*). */
const CLAUSE_END = /^\s*(?:$|[,;:)]|ibique\b|eademque\b|ad\b|ob\b|apud\b|habit(?:a|ae|us|i)\b|fact(?:a|ae|us)\b|prolat\w*\b|a Summo\b|allocuti\w*|homili\w*|sermo\b|verba\b|occasione\b|exeunte\b|ineunte\b|dum\b|in\s+(?:\p{L}+\s+)?(?:aëroportu|aëronavium|templo|ecclesia|foro|area|stadio|hortis|platea|continenti)\b|\((?:in\s+)?\p{Lu})/u;

/** A word that is a building, an institution or a setting, or the title of a person: a name containing one names no city. */
const NOT_A_CITY_WORD = /^(?:Stadium|Stadio|Forum|Foro|Portum|Aream|Area|Plateam|Platea|Hortos|Hortis|Campum|Campo|Sacellum|Sacello|Castrum|Capitolium|Colisaeum|Coemeterium|Carcerem|Institut\w*|Istitut\w*|Universitat\w*|Synagog\w*|Meschit\w*|Seminari\w*|Hospiti\w*|Sedem|Sede|Aedes|Aedibus|Aedium|Monasterium|Monasterio|Patriarchat\w*|Abbati\w*|Aeroport\w*|Palace|Konzerthaus|Vallem|Montem|Congregation\w*|Secretariat\w*|Cathedral\w*|Basilic\w*|Ecclesi\w*|Templ\w*|Palati\w*|Domum|Domo|Centrum|Centro|Collegi\w*|Nuntiatur\w*|Crucem|Monument\w*|Memorial\w*|Mausoleum|Musaeum|Sanctuari\w*|Specum|Pontifici\w*|Moderatorem|Praesidem|Duce|Pontifice|Patre|Legat\w*|Conference|Air|Expo|Sports|Hub|City)$/u;

/** A name that is not a city's: a word of NOT_A_CITY_WORD or of NOT_A_PLACE, an all-capitals acronym (*FAO*, *ILVA*), an adjective (*Glasguensem*, *Sybaritanam*), a word cut at the line's end (*Se-*). */
const notACity = (name: string): boolean => name.split(/\s+/).some((w) => {
  const x = w.replace(/[.,]$/u, '');
  return NOT_A_CITY_WORD.test(x) || NOT_A_PLACE.has(x) || /^\p{Lu}{2,}$/u.test(x) || /(?:ensem|ense|anam|inum|anum)$/u.test(x) || /-$/u.test(x);
});

function findAll(t: string): Found[] {
  const found: Found[] = [];
  const push = (printed: string, at: number, venue?: string, site?: true, apud?: true) => {
    const p = clean(printed);
    if (p !== '') found.push({ printed: p, at, ...(venue ? { venue } : {}), ...(site ? { site } : {}), ...(apud ? { apud } : {}) });
  };

  // The sites of Rome, the Vatican and Castel Gandolfo.
  for (const m of t.matchAll(ROMAN_SITE)) {
    // A site where a congress was held (`conventui … in Civitate Vaticana habito`) is the congress's.
    if (/^\s*habit(?:o|i|ae)\b/u.test(t.slice(m.index! + m[0].length)) && heldByCongress(t, m.index!)) continue;
    push(m[1] ?? m[2] ?? m[3] ?? m[4]!, m.index!, undefined, true);
  }
  const ag = ARCIS_GANDULFI.exec(t);
  if (ag) push('Arcis Gandulfi', ag.index, undefined, true);

  // Statio X.
  const st = new RegExp(String.raw`(?:^|;\s*)Statio\s+(?!in\b)(${NAME})`, 'u').exec(t);
  if (st && !notACity(st[1]!)) push(st[1]!, st.index);

  // A locative opening the line: `X,` or `X habita` / `X ad` / `X ob`, with the region it prints (`X in Region`, `X, in Region,`).
  const lead = new RegExp(String.raw`^(${NAME})((?:,?\s+in\s+(?!urbe\b|eadem\b)${W}(?:\s+${W})?(?=\s*(?:,|$|\s(?:ad|ob|habit\w*)\b)))?)(?=\s*(?:,|\s(?:et\s+${W}\s+)?${ACT_VERB}|\s(?:ad|ob|apud|dum)\b|\s+in\s+(?:\p{L}+\s+){0,2}?${VENUE_NOUN}\b|\s+in\s+(?:\p{L}+\s+)?(?:[Cc]elebration\w*|Vesper\w*|Missa|[Ss]ollemni\w*|ritu|Vigilia\w*)\b))`, 'u').exec(t);
  if (lead) {
    const head = lead[1]!;
    const words = head.split(/\s+/);
    const region = lead[2] ?? '';
    const regionWord = region.replace(/^,?\s+in\s+/u, '').split(/\s+/)[0] ?? '';
    const last = words[words.length - 1]!.replace(/\.$/u, '');
    const comma = /^\s*,/u.test(t.slice(head.length));
    // Not the act, a dative or an accusative: without its comma a locative ends in -ae, -i or -e (`Mexicopoli habitae`, `Vera Cruce`); with it, any ending but a dative's or an accusative's (`Bruxellis,`, `Roskilde,`).
    const caseOk = comma ? !/(?:ibus|as|um|am|em)$/u.test(last) : region !== '' ? !/(?:ibus|os|es|as|us|um|am|em)$/u.test(last) : /(?:ae|i|e)$/u.test(last);
    // A nominative noun opening the line is its subject (`Inauguratio Anni Academici apud …`), not a locative.
    if (caseOk && !notACity(head) && !/(?:tio|sio)$/u.test(words[0]!) && !/^(?:B|Beat\w+|Sanct(?:ae|o|i)\s+(?:Mariae|Ioannae|Ioannis|Petri|Pauli))\b/u.test(head) && !VENUE_RE.test(regionWord)) {
      push(head + region, 0, venueAt(t.slice(lead[0].length)));
      // `Mexicopoli et Oaxacae factae allocutiones`: a second locative joined to the first.
      const two = new RegExp(String.raw`^\s+et\s+(${W})\s+${ACT_VERB}`, 'u').exec(t.slice(lead[0].length));
      if (two) push(two[1]!, lead[0].length);
    }
  }

  // A locative before the act's verb elsewhere in the line (`… Constantinopoli habitus`), not opening it: one word in -ae or -i, not a person's genitive.
  for (const m of t.matchAll(new RegExp(String.raw`(?<=\s)(${W})(?:\s+in\s+(${W}))?\s+${ACT_VERB}`, 'gu'))) {
    const name = m[1]!.replace(/\.$/u, '');
    const before = t.slice(0, m.index!).trimEnd().split(/\s+/).pop() ?? '';
    // After a capitalised genitive, adjective or abbreviation, the word is part of a name (`Americae Latinae`, `S. Georgii`, `Arcem Gandulfi`); after a genitive plural (`servorum Dei`), a genitive. After an accusative in -um (`Coetum Florentiae habita`) or a lower-case word it is read.
    if (/^\p{Lu}.*(?:ae|i|is|orum|arum|us|a|o|em|am|\.)$/u.test(before) || /(?:orum|arum|publicae)$/u.test(before)) continue;
    if (notACity(name) || !/(?:ae|i)$/u.test(name) || /ensi$/u.test(name) || PERSON_GENITIVE.test(name)) continue;
    // `… Congressioni ab Europae cardiologis Romae habitae`: a participle agreeing with a congress earlier in the clause, not with the act (*habita*, *habitus*).
    if (!/habit(?:a|us)\s*$/u.test(m[0]) && heldByCongress(t, m.index!)) continue;
    push(m[2] ? `${name} in ${m[2]}` : name, m.index!);
  }

  // In sollemnibus X habitis: the place of the rite the act is given at.
  for (const m of t.matchAll(new RegExp(String.raw`\b[Ii]n sollemnibus\s+(${W})\s+habitis\b`, 'gu'))) push(m[1]!, m.index!);

  // in urbe X / in oppido X / in pago X / in insula X; X in guillemets or bare.
  for (const m of t.matchAll(new RegExp(String.raw`\b[Ii]n\s+(?:[Uu]rbe|oppido|pago|insula|vico)\s+(?:sancta\s+)?${QNAME}`, 'gu'))) {
    let name = (m[1] ?? m[2]!).trim();
    let after = t.slice(m.index! + m[0].length);
    // A bare name runs no further than the clause allows: `in urbe Mosqua Moderatorem` is not read.
    if (m[2] !== undefined && !CLAUSE_END.test(after)) {
      const ws = name.split(/\s+/);
      while (ws.length > 1 && !CLAUSE_END.test(after)) { after = ` ${ws.pop()}${after}`; }
      name = ws.join(' ');
    }
    if (/^(?:eadem|principe|ipsa)$/u.test(name) || !CLAUSE_END.test(after) || (m[2] !== undefined && notACity(name))) continue;
    // The place of a congress its addressees attended (`Ad participes Congressus … in urbe Puebla`), or of one held there (`in urbe Manila habito`), is the congress's.
    if (heldByCongress(t, m.index!) && (ATTENDEES.test(t.slice(0, m.index!)) || /^\s*habit(?:o|i|ae|is|um)\b/u.test(after))) continue;
    push(name, m.index!);
  }
  // in Adj urbe / Adj in urbe (`Statio in Nassaviensi urbe`, `Ancyrana in urbe`), Adj a city's.
  // Two adjectives on one city noun (`In Mexicana et Guadalaiarensi urbe`, `Mexicopolitana et Monterreyensi in urbe`) are two places.
  const CADJ = String.raw`\p{Lu}\p{L}+(?:ensi|ana)`;
  for (const m of t.matchAll(new RegExp(String.raw`\b(?:[Ii]n\s+(${CADJ})(?:\s+et\s+(${CADJ}))?\s+urbe|(${CADJ})(?:\s+et\s+(${CADJ}))?\s+in\s+urbe)\b`, 'gu'))) {
    if (!CLAUSE_END.test(t.slice(m.index! + m[0].length))) continue;
    push(m[1] ?? m[3]!, m.index!);
    const second = m[2] ?? m[4];
    if (second !== undefined) push(second, m.index! + 1);
  }
  // An airport named by its city's genitive: `In urbis Romae aëronavium portu(m)`, `In aëroportu urbis Colombo`.
  for (const m of t.matchAll(new RegExp(String.raw`\b[Ii]n\s+(?:urbis\s+(${W})\s+(aëronavium\s+portum?|aëroport(?:u|um))|(aëroportu|aëriportu|aëronavium\s+portu)\s+urbis\s+(${W}))`, 'gu'))) {
    push(m[1] ?? m[4]!, m.index!, `in ${(m[2] ?? m[3]!).replace(/portum$/u, 'portu')}`);
  }
  // A building named to its dedication and then its city: `in Stadio « Renato Dall'Ara » dicato Bononiae`.
  for (const m of t.matchAll(new RegExp(String.raw`\bdicat(?:um|o|is|ae|a|am)\s+(${W})(?=\s*(?:$|[,;(]|\s(?:et|atque|occasione)\b))`, 'gu'))) {
    if (!notACity(m[1]!) && /(?:ae|i|is)$/u.test(m[1]!) && !COUNTRY_GENITIVE.test(m[1]!)) push(m[1]!, m.index!);
  }
  // The city in brackets closing the line, in the locative (`In Sancta Missa in Stadio Bentegodi (Veronae)`, `(Bucarestiis)`); a country in the nominative (`(Albania)`) qualifies the line and is not read.
  const br = new RegExp(String.raw`\((${NAME})\)\s*\.?\s*$`, 'u').exec(t);
  if (br && /(?:ae|i|is)$/u.test(br[1]!) && !notACity(br[1]!) && !COUNTRY_GENITIVE.test(br[1]!)) push(br[1]!, br.index);
  // Adventus in urbem X ibique …: the acts there.
  for (const m of t.matchAll(new RegExp(String.raw`\bin\s+urbem\s+(${W})\s+ibique\b`, 'gu'))) push(m[1]!, m.index!);

  // In X, X a place named by a noun of geography, opening the line or a clause (`In Portu Principis`, `In Ludoviciano Portu`).
  for (const m of t.matchAll(new RegExp(String.raw`(?:^|[,;:]\s*)In\s+((?:${W}\s+)?(?:Portu|Litore|Insula|Insulis|Monte|Eremo|Convalle)(?:\s+(?:et\s+)?(?:${W}|\p{L}+ensi\w*|\p{L}+ano)){0,4}|Urbe\s+\p{Lu}\p{L}+)(?=\s*(?:[,;:]|$|\s(?:ad|ob|habit\w*|occasione|a Summo|dum|in)\b))`, 'gu'))) {
    const name = m[1]!;
    if (!GEO_HEAD.test(name) && !/^\S+\s+Portu$/u.test(name)) continue;
    if (/^(?:Portu|Litore|Insula|Insulis|Monte|Eremo|Convalle)$/u.test(name)) continue;
    push(name.replace(/^Urbe\s+/u, ''), m.index!, venueAt(t.slice(m.index! + m[0].length)));
  }

  // apud X: a city, not the Holy See, not a building (`apud Basilicam` is a venue), not in an envoy's title.
  for (const m of t.matchAll(new RegExp(String.raw`\b[Aa]pud\s+(?:urbem\s+)?${QNAME}`, 'gu'))) {
    const name = (m[1] ?? m[2]!).trim();
    const after = t.slice(m.index! + m[0].length);
    // A name in guillemets after a bare *apud* is a building's (`apud « Neuen Messe »`); an adjective in -ana a building's too (`apud Compostellana [basilicam]`).
    if (m[1] !== undefined && !/^[Aa]pud\s+urbem/u.test(m[0])) continue;
    if (HOLY_SEE.test(name) || notACity(name) || /ana$/u.test(name) || ENVOY.test(t.slice(Math.max(0, m.index! - 40), m.index! + m[0].length + 20))) continue;
    // A name before a lower-case noun is an adjective of it (`apud Sybaritanam planitiem`).
    if (!CLAUSE_END.test(after)) continue;
    push(name, m.index!, undefined, undefined, true);
  }
  // (apud Venue, City): the city of a venue the line names in brackets (`Sancta Missa (apud Hortos Tagi, Olisipone)`).
  for (const m of t.matchAll(new RegExp(String.raw`\(apud\s+([^,()]{2,60}),\s*(${NAME})\)`, 'gu'))) {
    if (!notACity(m[2]!)) push(m[2]!, m.index!, `apud ${clean(m[1]!)}`);
  }

  // A city's adjective on a building: `in cathedrali templo Varsaviensi`, `in Teheraniensi aëroportu`, `in Romano aëronavium portu`.
  const ADJ = String.raw`(\p{Lu}\p{L}+ensi|Romano)`;
  const BLD = String.raw`(aëroportu|aeroportu|aëronavium\s+portu|portu\s+aëronavium|(?:[Cc]athedrali|[Mm]etropolitano)\s+[Tt]emplo|[Tt]emplo\s+[Cc]athedrali|[Ss]tadio)`;
  for (const m of t.matchAll(new RegExp(String.raw`\b[Ii]n\s+(?:${BLD}\s+${ADJ}|${ADJ}\s+${BLD}|(aëronavium)\s+${ADJ}\s+(portu))\b`, 'gu'))) {
    const adj = m[2] ?? m[3] ?? m[6]!;
    const bld = m[1] ?? m[4] ?? `${m[5]} ${m[7]}`;
    push(adj, m.index!, `in ${bld}`);
  }

  return found;
}

/**
 * A line's opening journey name, removed (`Iter Apostolicum in Lusitaniam:`, `Iter apostolicum in Hispaniam -`,
 * `Iter apostolicum in Turciam`): the journey's destination, which is the journey's (spec §5.3), not
 * the act's place. The rest of the line is read as a line of its own, so that its opening locative is read
 * (`… in Lusitaniam:Fatimae in Vesperarum celebratione`). The name ends at its colon or dash, or else after
 * the destination's words in the accusative (`in Mexicum et Cubam`, `in Regnum Unitum`, `in Rempublicam Sancti Marini`).
 */
const JOURNEY_OPENING = /^Iter\s+(?:[Aa]postolic(?:um|am)|[Pp]astorale)?\s*(?:Summi\s+Pontificis\s+)?in\s+/u;
function withoutJourney(t: string): string {
  const m = JOURNEY_OPENING.exec(t);
  if (m === null) return t;
  const rest = t.slice(m[0].length);
  const cut = /^[^:]{1,80}?(?::|\s[-–]\s)\s*/u.exec(rest);
  if (cut !== null) return rest.slice(cut[0].length);
  const words = rest.split(/\s+/);
  let i = 0;
  // The destination: accusatives (and *et*), and a republic's genitive name (`Rempublicam Sancti Marini`, `Rem Publicam Azerbaigianiam`).
  while (i < words.length && (/^(?:et|urbem|Rem)$/u.test(words[i]!) || /^\p{Lu}\p{L}*(?:am|um|em|as|os|es|a|ae|is)$/u.test(words[i]!) && (i === 0 || /^(?:et|urbem|Rem|Regnum|Loca)$/u.test(words[i - 1]!) || /^(?:Unitum|Sancta|Publicam)$/u.test(words[i]!)))) i++;
  if (i > 0 && /^(?:Rempublicam|Publicam)$/u.test(words[i - 1]!)) while (i < words.length && /^\p{Lu}\p{L}*i$/u.test(words[i]!)) i++;
  return words.slice(i).join(' ');
}

/**
 * The place an index line prints, from its own words only: `{ printed, venue? }`, `null` for a line that
 * prints none in a form read, or `'two-places'` for a line naming two. A site of Rome and *Romae* or *in
 * Urbe* are one place (the site lies there); any other two printed places are two.
 */
export function readPlace(description: string): { printed: string; venue?: string } | null | 'two-places' {
  const { forms, sameCity } = readPlaceForms(description);
  if (forms.length === 0) return null;
  if (forms.length > 1 || sameCity) return 'two-places';
  const f = forms[0]!;
  return { printed: f.printed, ...(f.venue ? { venue: f.venue } : {}) };
}

/** One distinct place a line prints: as printed, its venue, and whether it follows *apud* (a city the act was near: the owner's ruling). */
export interface PrintedForm { printed: string; venue?: string; apud?: true }

/**
 * The distinct places a line prints, in line order, as readPlace counts them (a site of Rome takes *Romae* in;
 * a name read with and without its qualifier is one), and whether it names *the same city* as the line before.
 * readPlace gives `'two-places'` where there are two or more forms or *eadem in urbe* beside one; the gazetteer's
 * resolveReading collapses two forms where one place lies within the other, or one follows *apud* (Task 2).
 */
export function readPlaceForms(description: string): { forms: PrintedForm[]; sameCity: boolean } {
  const t = withoutJourney(lineWords(description));
  const found = findAll(t);
  if (found.length === 0) return { forms: [], sameCity: SAME_CITY.test(t) };
  // One place per printed form; a site of Rome takes Rome in.
  const byPrinted = new Map<string, Found>();
  for (const f of found.sort((a, b) => a.at - b.at)) if (!byPrinted.has(f.printed)) byPrinted.set(f.printed, f);
  let distinct = [...byPrinted.values()];
  if (distinct.some((f) => f.site && !GANDOLFO.test(f.printed))) distinct = distinct.filter((f) => f.site || !/^(?:Romae|Roma|Urbe)$/u.test(f.printed));
  // A name read twice, once with its qualifier (`Natali in Brasilia` and `Natali`): one place.
  distinct = distinct.filter((f) => !distinct.some((g) => g !== f && g.printed.startsWith(`${f.printed} `)));
  // A line naming its place and *the same city* as the line before (`Eadem in urbe …; adventus in urbem Philadelphiam …`) names two.
  return {
    forms: distinct.map((f) => ({ printed: f.printed, ...(f.venue ? { venue: f.venue } : {}), ...(f.apud ? { apud: f.apud } : {}) })),
    sameCity: SAME_CITY.test(t),
  };
}

/** The building nouns of the venue rule (readVenueCity), in the ablative, either case. */
const VENUE_CITY_NOUNS = ['platea', 'plateam', 'foro', 'forum', 'stadio', 'stadium', 'templo', 'aede', 'aedibus', 'basilica', 'ecclesia',
  'cathedrali', 'sanctuario', 'aëroportu', 'aeroportu', 'aëriportu', 'campo', 'area', 'hortis', 'palatio', 'aula', 'paroecia', 'seminario',
  'collegio', 'universitate', 'domo', 'centro', 'coemeterio', 'monasterio'].flatMap((n) => [n, n[0]!.toUpperCase() + n.slice(1)]).join('|');
/** `in <building> (up to four words) <City>`, the city one capitalised word in -ae, -i or -is closing the clause. */
const VENUE_CITY = new RegExp(String.raw`\b[Ii]n\s+(?:(?![Ii]n\b)\p{L}+\s+){0,2}?(?:${VENUE_CITY_NOUNS})\b(?:\s+(?:«[^»]{1,50}»|[\p{L}.'’-]+)){0,4}?\s+(\p{Lu}[\p{L}'’-]*(?:ae|i|is))(?=\s*(?:$|[,;:.)]|\s(?:ad|habit\w*|fact\w*|ob|occasione|et|atque|dum|a\s+Summo|cum)\b))`, 'gu');
/** Genitives of saints, persons, titles and countries closing a building phrase: never the city. */
const VENUE_CITY_NOT = /^(?:Mariae|Virginis|Petri|Pauli|Ioannis|Iosephi|Dei|Domini|Christi|Iesu|Ecclesiae|Sancti|Sanctae|Beati|Beatae|Apostoli|Apostolorum|Italiae|Galliae|Hispaniae|Germaniae|Poloniae|Americae|Africae|Europae|Asiae|Indiae|Urbi|Pontificis|Patris|Cordis|Crucis|Spiritus|Trinitatis|Annae|Francisci|Antonii|Benedicti|Ignatii|Augustini|Dominici|Laurentii|Stephani|Andreae|Iacobi|Nicolai|Martini|Georgii|Michaelis|Gabrielis|Raphaelis|Sebastiani|Agnetis|Ceciliae|Teresiae|Catharinae|Ritae|Luciae|Clarae|Helenae|Monicae|Bernardi|Bonaventurae|Thomae|Lucae|Marci|Matthaei|Philippi|Bartholomaei|Simonis|Iudae|Mattiae|Barnabae|Timothei|Titi|Silvestri|Gregorii|Leonis|Pii|Clementis|Sixti|Innocentii|Bonifatii|Urbani|Callixti|Fabiani|Cornelii|Cypriani|Ambrosii|Hieronymi|Basilii|Athanasii|Chrysostomi|Cyrilli|Methodii|Carmeli|Lauretanae|Pompeianae|Guadalupensis)$/u;
/** The word before the city that makes it a genitive of a saint, a person or a building, not a city. */
const VENUE_CITY_AFTER = /^(?:S\.|SS\.|Sancti|Sanctae|Sanctorum|B\.|Beati|Beatae|BMV|Dominae|Nostrae|de|Mariae|Palatii|Praesidis|Archiepiscopi|collis)$/u;

/**
 * The venue rule (owner, 2026-12-27; venues-and-angelus-marker spec §2): the cities a line prints closing a
 * building phrase, `in <building> (up to four words) <City>` (*in Platea Maiore Bononiae*, *in Palatio
 * Gubernationis Limae*), each with the phrase as its venue, in line order. A candidate only: it is read for a
 * line the reader reads no place for (placesForEntries gives none), and the place is given only where the
 * gazetteer already knows the form (resolveVenues, gazetteer.ts), so the rule adds no form to the gazetteer and
 * never sets a reading aside.
 */
export function readVenueCity(description: string): Array<{ printed: string; venue: string }> {
  const t = lineWords(description);
  const out: Array<{ printed: string; venue: string }> = [];
  for (const m of t.matchAll(VENUE_CITY)) {
    const city = m[1]!;
    const venue = m[0].slice(0, m[0].length - city.length).trim().replace(/^In\b/u, 'in');
    const prev = venue.split(/\s+/).pop() ?? '';
    if (VENUE_CITY_NOT.test(city) || VENUE_CITY_AFTER.test(prev)) continue;
    // A building of a congress its addressees attended (`Ad participes Congressus in Palatio … Limae`), or of one held
    // there (`Congressus in Palatio … Limae habiti`), places the congress, not the act: the same exclusion as `in urbe X`.
    const after = t.slice(m.index! + m[0].length);
    if (heldByCongress(t, m.index!) && (ATTENDEES.test(t.slice(0, m.index!)) || /^\s*habit(?:o|i|ae|is|um)\b/u.test(after))) continue;
    out.push({ printed: city, venue });
  }
  return out;
}

/**
 * Whether a line names a place in a form not read: travel (*adventus*, *discessus*, *profectio*, *versus*,
 * *iter*), a city, town or island named by its noun, an airport, the departure *ex urbe*. Such a line
 * stops a carried place (Review Focus 2) and is given none.
 */
export const PLACE_HINT = new RegExp([
  // Travel, and acts in flight.
  String.raw`\b(?:[Aa]dventus|[Dd]iscessus|[Pp]rofectio|[Rr]editus|reversurus|rediturus|versus|[Ii]nitium|[Ii]tiner\w*|[Ii]ter|[Ss]tatio|[Pp]eregrinat\w*|velivol\w*|aëri\w*|aërio|aëreo|vehicul\w*)\b`,
  // A city, a town, an island, a suburb or a spot named by its noun; an airport; outside or near a place.
  String.raw`\b(?:[Uu]rb(?:e|is|em|s)|oppid\w*|pag(?:o|um)|vic(?:o|um)|insul\w*|suburbi\w*|in loco|aëroport\w*|aeroport\w*|aëronavium|[Ee]xtra|[Aa]pud|[Pp]rope)\b`,
  // A city's adjective (`Edimburgensis`, `Claromontano`, `Manilensi`).
  String.raw`\b\p{Lu}\p{L}+(?:ens(?:i|is|em|e|ium|ibus)|an(?:o|a|um|ae)|in(?:o|a|um))\b`,
  // A locative closing the line (`… apud Collegium Nostrae Dominae Daccae`).
  String.raw`\b\p{Lu}\p{L}+(?:ae|i)\s*[.)]?\s*$`,
].join('|'), 'u');

/** *The same city* as the line before (`Eadem in urbe habitae homiliae`, `Habitae in eadem urbe`): the line names its place by the line before's. */
export const SAME_CITY = /\b(?:[Ee]adem\s+in\s+urbe|[Ii]n\s+eadem\s+urbe)\b/u;

/**
 * A group lead (the owner's ruling, Task 1 review): a line naming several acts (`Mexicopoli habitae allocutiones`,
 * `Allocutiones et homiliae habitae`), a stop and the acts there (`Statio Dominicopoli … ibique habitae …`), or
 * *eadem in urbe*. Only a group lead carries its place to the lines after it: a single act's line never does
 * (AAS 76 (1984) 1010, after *In Monte Haganone, occasione oblata Missae …*, was at Port Moresby).
 */
export const GROUP_LEAD = /\b(?:(?:habitae|factae)\s+(?:allocutiones|homiliae)|[Aa]llocutiones(?:\s+et\s+homiliae)?\s+(?:habitae|factae)|[Hh]omiliae(?:\s+et\s+allocutiones)?\s+(?:habitae|factae))\b|\bStatio\b.*\bibique\b|\b(?:[Ee]adem\s+in\s+urbe|[Ii]n\s+eadem\s+urbe)\b/u;

/** Travel words: a line naming its place and a journey's leg leads no dittos. */
const TRAVEL = /\b(?:[Aa]dventus|[Dd]iscessus|[Pp]rofectio|[Rr]editus|reversurus|rediturus|versus|[Ii]nitium|[Ii]tiner\w*|[Ii]ter)\b/u;

/**
 * The text an entry's place is read from: its entryText; but a canonisation's homily whose own text reads no
 * place takes the place its entry's proclamation line prints (the owner's ruling, Task 1 review): `raw` is that
 * line (AAS 52 (1960) 499). The reader, the gazetteer builder and resolveReading all read this one text.
 */
export function placeText(e: Pick<ActaEntry, 'incipit' | 'quoted' | 'description' | 'category' | 'raw'>): string {
  const t = entryText(e);
  return categoryForHeading(e.category)?.id === CANONIZATIONES && readPlace(t) === null ? lineWords(e.raw) : t;
}

/** The key of an entry in placesForEntries' map: pagelessKey and the page. */
export const placeKey = (e: ActaEntry): string => `${pagelessKey(e)}|${e.page}`;

/**
 * The place of every entry the address rule covers (addressRuled), in index order, keyed by placeKey.
 * An entry's own reading comes first. An *Itinera Apostolica* entry that prints no place takes the place of
 * the lead line before it (`carried: true`, spec §7a), as a ditto line takes its date, and only while:
 *
 * - it prints no place of its own, in a form read or not (PLACE_HINT): a line naming another place stops the carry;
 * - it is under the same heading (a new journey's heading, or a new category, stops it);
 * - it has the lead line's date: a new dated stop stops it (AAS 71 (1979) 1096, *Allocutiones et homiliae*
 *   of 30 September, follows *Statio in urbe Dublino* of the 29th and was given at Galway and Knock);
 * - the lead line named one place (`'two-places'` carries nothing).
 *
 * An entry with no reading and no carry is absent from the map.
 */
export function placesForEntries(entries: readonly ActaEntry[]): Map<string, PlaceReading | 'two-places'> {
  const out = new Map<string, PlaceReading | 'two-places'>();
  type Lead = { printed: string; category: string; date: string; source: string };
  // The lead line whose place its dittos take; and the line before, whose place *eadem in urbe* takes.
  let lead: Lead | null = null;
  let before: Lead | null = null;
  for (const e of entries) {
    // An entry the address rule does not cover is still a line of the index: its heading stops the carry and *eadem in urbe*.
    // So is a synod line (the lost-sections spec, 2026-12-28): its acts are given in Rome, and the one word the reader
    // takes from them is the occasion, not a place (AAS 69 (1977) 631, `Exeunte Episcoporum Synodo, Summi Pontificis allocutio`).
    if (!addressRuled(e) || categoryForHeading(e.category)?.id === SYNOD) { lead = null; before = null; continue; }
    const source = `${e.series}|${e.volume}|${e.part ?? ''}`;
    const t = entryText(e);
    const line = lineWords(e.raw);
    const itinera = categoryForHeading(e.category)?.id === ITINERA;
    // A line of the year's list of journeys (`SUMMUS PONTIFEX HAS NATIONES INVISIT`) is no act (itineraClass): it is not read.
    // A canonisation's homily reads its proclamation line where its own text reads nothing (placeText).
    const own = /HAS NATIONES INVISIT/u.test(e.category) ? null : readPlace(placeText(e));
    const prior = before;
    before = null;
    if (own === 'two-places') { out.set(placeKey(e), own); lead = null; continue; }
    if (own !== null) {
      out.set(placeKey(e), { printed: own.printed, ...(own.venue ? { venue: own.venue } : {}), line });
      const here = { printed: own.printed, category: e.category, date: e.date, source };
      // Only a group lead leads dittos (GROUP_LEAD); and not one that also travels (`… discessus …`): the acts after it may be in flight or at the next stop.
      lead = itinera && GROUP_LEAD.test(t) && !TRAVEL.test(t) ? here : null;
      before = itinera ? here : null;
      continue;
    }
    const same = (l: Lead | null): l is Lead => l !== null && itinera && l.category === e.category && l.source === source;
    // *Eadem in urbe*, the line's only place: the line before's, on whatever day (AAS 71 (1979) 1251, after *Vasintoniae habitae* of the day before).
    // A carried place keeps the venue the line itself prints (`In cathedrali templo S. Ioannis Chrysostomi prolata verba`).
    const venue = venueAt(t);
    if (SAME_CITY.test(t) && same(prior)) {
      out.set(placeKey(e), { printed: prior.printed, ...(venue ? { venue } : {}), carried: true, line });
      const here = { ...prior, date: e.date };
      // As an explicit lead: one that also travels (`Eadem in urbe …; discessus`) leads no dittos.
      lead = TRAVEL.test(t) ? null : here;
      before = here;
      continue;
    }
    if (same(lead) && !PLACE_HINT.test(t) && lead.date === e.date) {
      out.set(placeKey(e), { printed: lead.printed, ...(venue ? { venue } : {}), carried: true, line });
      before = lead;
      continue;
    }
    lead = null;
  }
  return out;
}
