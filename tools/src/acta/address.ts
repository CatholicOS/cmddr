/**
 * The address rule (homilies and addresses spec §5.1): the categories whose heads are mostly
 * occasions, and the incipit the registry reads for their entries. Its own module so that the
 * creator and the pins (pinFor) read the same rule without importing each other.
 */
import { categoryForHeading } from './categories.js';
import { ACTA_ADDRESS_INCIPITS, ACTA_CREATE_AS, curationKey, type AddressIncipitRow } from './curation.js';
import type { ActaEntry } from './index.js';

/**
 * The categories of the address rule (homilies and addresses spec §5.1): their heads are mostly
 * occasions and addressees, not incipits. With the two sibling headings of the owner's ruling D
 * (spec §5.7).
 */
export const ADDRESS_CATEGORIES: ReadonlySet<string> = new Set(['Homiliae', 'Sermones', 'Allocutiones', 'Concilium Vaticanum II (ritus)', 'Sollemnes canonizationes']);

/**
 * Whether the address rule governs the entry: an AAS entry of ADDRESS_CATEGORIES, or one ACTA_CREATE_AS names.
 * It also decides the owner's rule A (spec §5.7): such an entry is held as a possible identity only
 * against a record of its own genre, and two such entries of one date on different pages are distinct acts.
 */
export const addressRuled = (entry: ActaEntry): boolean =>
  entry.series !== 'ASS'
  && (ADDRESS_CATEGORIES.has(categoryForHeading(entry.category)?.id ?? '') || ACTA_CREATE_AS[curationKey(entry)] !== undefined);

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
