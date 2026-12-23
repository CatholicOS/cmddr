import { issuerLocalPart, mintId } from '../ids.js';
import { slugify } from '../slug.js';
import type { DocumentRecord } from '../types.js';

/**
 * Two distinct documents from the same issuer can share both an incipit slug and a year
 * without being duplicates -- e.g. Pius X's two unrelated "Constat apprime" apostolic
 * letters of 1910 (4 May, granting a domestic-prelate title; 21 June, raising Lviv
 * cathedral to a minor basilica). mintId's default year-only suffix then collides; the
 * resolution (spec invariant 11) is to re-mint every id in the colliding group with its
 * full date, which is always unique since pass 1's merge key already includes it.
 * A provisional id already carries its own full date and is never name-based, so it
 * cannot collide the way two minted ids can (its own ordinal pass handles its one
 * collision mode: two of the same genre on the same date). Only minted records
 * participate here. Idempotent: the harvest runs it over the shelf records and again over
 * the merged set after the Acta-born records are appended.
 */
export function resolveIncipitCollisions(docs: DocumentRecord[]): void {
  const collisionGroups = new Map<string, DocumentRecord[]>();
  for (const doc of docs) {
    // A series-form id is keyed by occasion and never extended to the full date; its own
    // collision rule is the occasion-uniqueness check.
    if (doc.idStatus !== 'minted' || doc.series) continue;
    collisionGroups.set(collisionKey(doc), [...(collisionGroups.get(collisionKey(doc)) ?? []), doc]);
  }
  for (const group of collisionGroups.values()) {
    if (group.length < 2) continue;
    for (const doc of group) {
      doc.id = mintId(doc.issuerId, doc.incipit ?? doc.title, doc.date, { fullDate: true });
    }
  }
}

/** The key two minted records collide on: issuer, slug of the incipit (or the title, where there is none), year. */
export const collisionKey = (doc: Pick<DocumentRecord, 'issuerId' | 'incipit' | 'title' | 'date'>): string =>
  `${issuerLocalPart(doc.issuerId)}|${slugify(doc.incipit ?? doc.title)}|${doc.date.slice(0, 4)}`;
