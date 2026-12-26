/**
 * The `source.shelf` forms of Acta-born documents, kept apart from create.ts so that pins.ts
 * can read them without importing create.ts (which will import pins.ts once the id carry-over is wired in: that would be a cycle).
 */
/** The `source.shelf` prefix of a document created from the *Acta*: `aas/2023`. */
export const ACTA_SHELF_PREFIX = 'aas/';
export const actaShelf = (volumeYear: number): string => `${ACTA_SHELF_PREFIX}${volumeYear}`;
/** The `source.shelf` prefix of a document created from the *Acta Sanctae Sedis*: `ass/1900`. */
export const ASS_SHELF_PREFIX = 'ass/';
export const assShelf = (volumeYear: number): string => `${ASS_SHELF_PREFIX}${volumeYear}`;
/** The AAS-born form only (`aas/{year}`). */
export const isAasShelf = (shelf: string | null | undefined): shelf is string =>
  typeof shelf === 'string' && shelf.startsWith(ACTA_SHELF_PREFIX);
/** The ASS-born form only (`ass/{year}`). */
export const isAssShelf = (shelf: string | null | undefined): shelf is string =>
  typeof shelf === 'string' && shelf.startsWith(ASS_SHELF_PREFIX);
/** Born of either Acta series: `aas/` or `ass/`. Every caller that excludes Acta-born records uses this. */
export const isActaShelf = (shelf: string | null | undefined): shelf is string =>
  isAasShelf(shelf) || isAssShelf(shelf);
