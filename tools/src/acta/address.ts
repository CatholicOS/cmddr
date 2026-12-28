/**
 * The address rule (homilies and addresses spec §5.1): the categories whose heads are mostly
 * occasions, and the incipit the registry reads for their entries. Its own module so that the
 * creator and the pins (pinFor) read the same rule without importing each other.
 */
import { categoryForHeading } from './categories.js';
import { ACTA_ADDRESS_INCIPITS, ACTA_CREATE_AS, ACTA_SYNOD_ACTS, curationKey, type AddressIncipitRow, type CreateAsRow, type SynodActRow } from './curation.js';
import type { ActaEntry } from './index.js';

/**
 * The categories of the address rule (homilies and addresses spec §5.1): their heads are mostly
 * occasions and addressees, not incipits. With the two sibling headings of the owner's ruling D
 * (spec §5.7).
 */
export const ADDRESS_CATEGORIES: ReadonlySet<string> = new Set(['Homiliae', 'Sermones', 'Allocutiones', 'Concilium Vaticanum II (ritus)', 'Sollemnes canonizationes', 'Itinera Apostolica', 'Synodus Episcoporum']);

/**
 * The journeys' heading (categories.ts), created by the owner's ruling 4 of 2026-12-26 (the Acta's
 * deferred addresses spec): an entry of the address rule like the others, but one heading for two
 * classes of act, so each line's class is read from its own words (itineraClass).
 */
export const ITINERA = 'Itinera Apostolica';

/** The words of the journeys' class rule (itineraClass), each a Latin form the index prints; shown by the addresses report. */
export const ITINERA_WORDS = {
  /** The act named a homily: *Homilia* (`Hom.`), the Mass (*Missa*, capitalised: the lower-case *missa* is "sent"), the eucharistic celebration (*eucharistica*, and *eucaristica* as AAS 98 (2006) 465 and 475 print it), and the Pope celebrating the Mass the text is delivered at (*a Summo Pontifice sacris litante habita*). *Sacrum … peragente* is no homily word: it names the setting, not the act (AAS 60 (1968) 636, an address to the sick, `Beatissimo Patre Sacrum ibidem peragente`; owner, 2026-12-26). */
  homily: /\b[Hh]omili\w*|\bHom\b|\bMiss(?:a|ae|am|arum)\b|[Cc]elebratione euc?h?aristica|[Ee]uc?h?aristica celebratio\w*|\bsacris\b[^.;]{0,60}?\blitant\w*/u,
  /** The act named an address: *Allocutio*, *Sermo*, *Occursus*, a greeting or farewell (*salutatio*, *salutat*, *valedictio*), *alloquitur*. */
  address: /\b[Aa]llocuti\w*|\b[Ss]ermo(?:nem)?\b|\b[Oo]ccurs\w*|\b[Vv]aledicti\w*|\b[Ss]alutati\w*|\bsalutat\b|\balloqu\w*/u,
  /**
   * A named addressee, in the case an addressee takes (after *ad*, *cum*, *convenit*, *salutat*, or the
   * dative): bishops, cardinals, ambassadors, the clergy, priests and deacons, religious, the authorities
   * and heads of state, a city's officials (its prefect, rectors, mayor: *Praefectum*, *Rectores*, *Magistro*,
   * AAS 59 (1967) 847, 63 (1971) 51, 81 (1989) 686; PR #83's review), academics, Jews, and other Christians -- the explicit addressees of the
   * evidence's list (item 3). A crowd (*christifideles*, *iuvenes*, *populus*) is no named addressee:
   * on a journey it is as often the congregation of a Mass.
   */
  addressee: /\b(?:episcop(?:os|is|um|o)|praesul(?:es|ibus|em|i)|cardinal(?:es|ibus)|legat(?:os|is|um|o)|corpus legatorum|cler(?:um|o|icis|icos)|sacerdot(?:es|ibus)|presbyter(?:os|is)|diacon(?:os|is)|religios(?:os|as|is)|auctoritat(?:es|ibus)|praesid(?:em|i)|regem|regi|imperatorem|praefect(?:um|o|os|is)|rector(?:es|ibus|em|i)|magistr(?:um|o)|academic(?:os|is)|professor(?:es|ibus)|iudae(?:os|is)|patriarch(?:am|ae)|lutheran(?:os|is)|(?:fratr|christian)\w*\b[^,;]{0,60}?\b(?:seiunct|separat)\w*|(?:nationum|gentium) oratores|oratores (?:gentium|nationum))\b/iu,
  /** A line summing up several acts (`allocutiones et homiliae habitae`, 1979). */
  summary: /\b(?:[Aa]llocutiones|[Hh]omiliae|[Ss]ermones|Delectae)\b/u,
  /**
   * An act of another kind: a prayer (*precatio* in lower case too, the journeys' sub-heading spec), a message or telegram, a declaration, a blessing, a letter. *Apostolici
   * Nuntii* is the Nuncio, not a message: the genitive of the place an address is given (AAS 72 (1980) 834, `Ad
   * exterarum nationum Legatos in aedibus Apostolici Nuntii`; PR #88's review), as *Pro-Nuntii* already is
   * (AAS 74 (1982), `in Apostolici Pro-Nuntii aedibus`). Nor is every *litterae* a letter: *litterarum studio deditam*
   * (AAS 72 (1980) 533, students) and *compendiariis litteris* (735, an acronym) name none (PR #88's review).
   */
  otherKind: /\b(?:Prec\w*|precati(?:o|one|onem)|[Pp]reces|Oratio|[Oo]ratione|Angelus|Regina [Cc][oa]eli|[Tt]elegramm\w*|[Dd]eclarati\w*|[Bb]enedictio|consecravit|concredidit|[Ee]pistul\w*)\b|(?<!compendiariis )\b[Ll]itter\w*\b(?!\s+studi)|(?<![-\w])(?<!Apostolici )[Nn]unti(?:us|um|i)\b/u,
  /**
   * A prayer named as the setting of an address, not as the act: *ante* or *post* (*recitatas*) *preces*
   * (*orationem*, *precationem*), with the prayer's name in guillemets -- AAS 71 (1979) 1028, `allocutio, ante
   * recitatas preces « Angelus Domini »` (PR #83's review). Set aside before the other-kind test only where the
   * line names an address (the *address* words); a line naming a prayer as its act, or a prayer beside another
   * act (AAS 56 (1964) 158, 109 (2017) 1082 and 1102), is held as before.
   */
  prayerContext: /\b(?:ante|post)\s+(?:recitat\w*\s+)?(?:preces|precem|precationem|orationem)\b(?:\s*«[^»]*»)?/u,
  /** A rite named without its act: a beatification or canonisation (*ob decretos … honores*), an ordination, a dedication, a coronation, Vespers, a eucharistic congress, a Mass attended. */
  rite: /ob decretos|[Bb]eatific\w*|[Cc]anoniz\w*|[Oo]rdin(?:is|um|ationis|atione)\b|[Pp]resbyter(?:alis|atus)\b|[Dd]edicati\w*|[Cc]oronati\w*|[Vv]esper\w*|[Ee]ucharistic\w* (?:ab omnibus|ex universa|conventu|coetu)|[Cc]onventu [Ee]ucharistic\w*|Sacro inter\w*|Sacrificio Eucharistic\w*/u,
  /** A crowd as the only addressee. */
  crowd: /\b(?:[Cc]hristifidel\w*|[Ff]idel\w*|[Ii]uven\w*|[Pp]opul\w*|[Cc]ives|[Cc]ivibus|[Mm]ultitudin\w*|[Ff]amili\w*|[Ii]ncol\w*|[Pp]eregrin\w*|catholicis)\b/u,
} as const;

/** Why the journeys' class rule creates nothing from a line: each a hold for a later curated row. */
export type ItineraUnread = 'journey-list' | 'summary' | 'other-kind' | 'both-kinds' | 'rite-only' | 'crowd' | 'no-act';
export const ITINERA_UNREAD: Readonly<Record<ItineraUnread, string>> = {
  'journey-list': 'a line of the list of the year\'s journeys (`SUMMUS PONTIFEX HAS NATIONES INVISIT`), not an act',
  'summary': 'a line summing up several acts',
  'other-kind': 'the line names an act of another kind (a prayer, a message or telegram, a declaration, a blessing)',
  'both-kinds': 'the line names both a homily and an address',
  'rite-only': 'the line names the rite (a beatification, an ordination, a dedication, a eucharistic congress, a Mass attended), not the act',
  'crowd': 'the line names a crowd as its only addressee, as often the congregation of a Mass',
  'no-act': 'the line names neither a homily nor an address, nor an addressee of the rule\'s list',
};

/**
 * A journey's sub-heading naming its acts addresses: `EX HABITIS DUM SUMMUS PONTIFEX IN AFRICAM
 * PERAGRAT DELECTAE ALLOCUTIONES` (AAS 72 (1980) to 86 (1994); the OCR's `DETECTAE`, AAS 80 (1988),
 * and `DELECTAS`, 80 and 81). The owner's ruling 2 of 2026-12-28: "let the sub-heading count as the
 * address word for the lines beneath it". A line under it naming no homily is read as an address; a
 * line naming a homily stays a homily (the sub-heading names the addresses *selected* from the
 * journey, and the index names the homilies among them), and a summary or an act of another kind
 * stays held, as those are read before the address word.
 */
export const ALLOCUTIONES_SUB_HEADING = /\bDE[LT]ECTA[ES] ALLOCUTIONES\b/;

/**
 * The class of an *Itinera Apostolica* line, read from its own words (the owner's ruling 4 of
 * 2026-12-26: "create only where the line names the act"): `homily` where it names a homily or the Mass,
 * `discourse-address` where it names an address or a named addressee (ITINERA_WORDS), and otherwise why
 * not. A line of the journey list, a summary, one naming an act of another kind, one naming both kinds,
 * a rite, or a crowd only is not read: held -- except that a line whose words name neither a homily nor an
 * address is an address where its journey's sub-heading (or the category it continues) names the
 * addresses, `DELECTAE ALLOCUTIONES` (ALLOCUTIONES_SUB_HEADING; the owner's ruling 2 of 2026-12-28).
 */
export function itineraClass(entry: Pick<ActaEntry, 'category' | 'incipit' | 'description'> & { subHeading?: string }): { genre: 'homily' | 'discourse-address' } | { unread: ItineraUnread } {
  if (/HAS NATIONES INVISIT/.test(entry.category)) return { unread: 'journey-list' };
  const allocutiones = ALLOCUTIONES_SUB_HEADING.test(entry.category) || (entry.subHeading !== undefined && ALLOCUTIONES_SUB_HEADING.test(entry.subHeading));
  // The words as printed, a word the line breaks at its hyphen (soft or printed) joined.
  const t = [entry.incipit, entry.description].filter((x): x is string => x !== null && x !== '').join(' ')
    .replace(/\s+/g, ' ').replace(/(\p{L})[\u00ad-]\s+(\p{L})/gu, '$1$2');
  const w = ITINERA_WORDS;
  if (w.summary.test(t)) return { unread: 'summary' };
  // A prayer that is only the setting of a named address is not the act (prayerContext).
  if (w.otherKind.test(w.address.test(t) ? t.replace(w.prayerContext, ' ') : t)) return { unread: 'other-kind' };
  const homily = w.homily.test(t);
  const address = w.address.test(t) || w.addressee.test(t);
  if (homily && address) return { unread: 'both-kinds' };
  if (homily) return { genre: 'homily' };
  if (address || allocutiones) return { genre: 'discourse-address' };
  if (w.rite.test(t)) return { unread: 'rite-only' };
  if (w.crowd.test(t)) return { unread: 'crowd' };
  return { unread: 'no-act' };
}

/** The synod's heading (categories.ts): the Pope's acts and the synod's own under one heading (synodClass). */
export const SYNOD = 'Synodus Episcoporum';

/**
 * The Pope named as the act's author on a synod line, in the genitive the index gives him there:
 * `Summi Pontificis allocutio` (AAS 69 (1977) 625-631), `All. S.P.`, `Hom. S.P.` (2023-2024),
 * `Beatissimi Patris`. A line that names him otherwise names the synod as the act's author: `quae
 * Summus Pontifex rata habuit` (AAS 72 (1980) 215, the Dutch synod's conclusions), `Nuntius datus ab
 * XI Coetu Generali` (2005 988), `Documentum Finale`, `Relatio Synodi`.
 */
export const SYNOD_POPE_AUTHOR = /\bSummi Pontificis\b|\bS\.\s?P\.(?=\s|$)|\bBeatissimi Patris\b/u;

/**
 * The class of a synod line (the owner's ruling 1 of 2026-12-28): an act the line names the Pope as
 * the author of is read as a journeys line is (itineraClass), its class from its own words; any other
 * act is the synod's, created under its `syn:` id from ACTA_SYNOD_ACTS (synodActRow) or else held `synod-issued`.
 */
export function synodClass(entry: Pick<ActaEntry, 'category' | 'incipit' | 'description'>): ReturnType<typeof itineraClass> | { synodIssued: true } {
  const t = [entry.incipit, entry.description].filter((x): x is string => x !== null && x !== '').join(' ').replace(/\s+/g, ' ');
  if (!SYNOD_POPE_AUTHOR.test(t)) return { synodIssued: true };
  return itineraClass({ ...entry, category: SYNOD });
}

const flatLine = (t: string): string => t.replace(/\s+/g, ' ').trim();

/**
 * The ACTA_CREATE_AS row an AAS entry is created by: the row at its curation key whose quoted index
 * line the entry's own line carries. The quote, not the key alone, names the entry, so that where the
 * index lists one act twice at one page (AAS 109 (2017) 1082, the Cartagena Angelus, under
 * *Allocutiones* and under the journeys) the row names the one it quotes, and the other stays the
 * journeys' twin, held as listed-twice.
 */
export const createAsRow = (entry: ActaEntry, table: Readonly<Record<string, CreateAsRow>> = ACTA_CREATE_AS): CreateAsRow | undefined => {
  if (entry.series === 'ASS') return undefined;
  const row = table[curationKey(entry)];
  return row !== undefined && flatLine(entry.raw).includes(flatLine(row.indexLine)) ? row : undefined;
};

/**
 * The ACTA_SYNOD_ACTS row a synod act is created by (the owner's ruling of 2026-12-28 on synod
 * issuers): the row at the entry's curation key whose quoted index line -- its lines joined by ` / `
 * -- the entry's own line carries, as createAsRow reads its rows.
 */
export const synodActRow = (entry: ActaEntry, table: Readonly<Record<string, SynodActRow>> = ACTA_SYNOD_ACTS): SynodActRow | undefined => {
  if (entry.series === 'ASS') return undefined;
  const row = table[curationKey(entry)];
  return row !== undefined && flatLine(entry.raw).includes(flatLine(row.indexLine.replace(/ \/ /g, ' '))) ? row : undefined;
};

/**
 * Whether the address rule governs the entry: an AAS entry of ADDRESS_CATEGORIES, or one ACTA_CREATE_AS names (createAsRow).
 * It also decides the owner's rule A (spec §5.7): such an entry is held as a possible identity only
 * against a record of its own genre, and two such entries of one date on different pages are distinct acts.
 */
export const addressRuled = (entry: ActaEntry): boolean =>
  entry.series !== 'ASS'
  && (ADDRESS_CATEGORIES.has(categoryForHeading(entry.category)?.id ?? '') || createAsRow(entry) !== undefined);

/**
 * The incipit the creator reads for an entry (the owner's ruling 1 of 2026-12-26): for an AAS
 * entry of the address categories, or an ACTA_CREATE_AS entry, only a curated
 * ACTA_ADDRESS_INCIPITS row's, since the parser's head there is usually an occasion or an
 * addressee (`Ad novum Legatum Reipublicae Dominicanae`, AAS 40 (1948) 73) -- so the entry takes
 * the provisional id, and stays in the incipit-less class of the possible-identity rule (spec
 * §5.2). Any other entry's own `incipit`. The title keeps the head (actaTitle), unless the row
 * corrects it (`printed`, toActaDocument); an ASS entry is never affected (its incipit is assIncipit's). The matcher reads `entry.incipit` unchanged.
 */
export function addressIncipit(entry: ActaEntry, table: Readonly<Record<string, AddressIncipitRow>> = ACTA_ADDRESS_INCIPITS): string | null {
  return addressRuled(entry) ? table[curationKey(entry)]?.incipit ?? null : entry.incipit;
}
