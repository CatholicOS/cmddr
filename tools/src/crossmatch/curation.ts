/**
 * The homilies cross-match's curated decisions (spec 2026-12-27-homilies-cross-match-design.md
 * §5.4): one row per decision the join (join.ts, joinHomilies) cannot make, or must not make, on
 * its own.
 *
 * - `join`: join the shelf item to `recordId`, whatever the reader says: a day off (the Davao
 *   Mass the *Acta* date 19 February 1981 and vatican.va 20 February), or a place the reader
 *   cannot compare. The record's date stays the *Acta*'s; only a correction row changes it.
 * - `forbid`: never join the item to `recordId`; the record leaves its candidates.
 * - `not-homily`: the item is not a homily (a greeting, an address the shelf files here).
 *
 * Keyed by `shelfKey(url)` (join.ts): the item's URL path without `/content/{pageSlug}/{lang}/`,
 * so every language link of one document shares the row. Conventions as ACTA_MATCH_OVERRIDES
 * (tools/src/acta/curation.ts): each row's `evidence` quotes both sides, the shelf's heading as
 * vatican.va prints it and the *Acta*'s line (or the record's title, date and place), and says
 * what agrees and what disagrees. The test `keeps HOMILY_SHELF_JOINS live` holds every key to an
 * item of the committed shelves and every `recordId` to a record of data/documents/.
 */
export type ShelfJoinRow =
  | { action: 'join'; recordId: string; evidence: string }
  | { action: 'forbid'; recordId: string; evidence: string }
  | { action: 'not-homily'; evidence: string };

export const HOMILY_SHELF_JOINS: Readonly<Record<string, ShelfJoinRow>> = {
  // The date conflicts only vatican.va raises (spec §8.1): the act's page agrees with the record, vatican.va dates it a day
  // off; the *Acta*'s date stands ("Let's stick with what the Acta print, with vatican.va adding links only").
  'homilies/1980/documents/hf_jp-ii_hom_19800709_fortaleza-brazil.html': {
    action: 'join',
    recordId: 'mag:ioannes-paulus-ii/homily-1980-07-08-2',
    evidence: "vatican.va '9 luglio 1980, Santa Messa a Fortaleza' (john-paul-ii-homilies-1980.html, ES IT PT); the Acta "
      + "'In urbe Fortalexiensi occasione oblata Eucharistici ex universa natione conventus habita', AAS 72 (1980) 937, PDF page 937 "
      + "of AAS-72-1980-ocr.pdf, read 2026-12-29, pdftotext: after '* * *', that heading, the text 'Senhor Cardeal Aloisio "
      + "Lorscheider, Arcebispo de Fortaleza', and its note '* Die 8 m. Iulii a. 1980.' -- 8 July 1980, the record's date. The "
      + "place agrees (Fortalexiensi, Fortaleza: the Eucharistic Congress Mass); the day does not (vatican.va 9 July). The "
      + "record's date stays the Acta's (spec §8.1). The page: https://www.vatican.va/content/john-paul-ii/it/homilies/1980/documents/hf_jp-ii_hom_19800709_fortaleza-brazil.html.",
  },
  'homilies/1983/documents/hf_jp-ii_hom_19830306_san-salvador.html': {
    action: 'join',
    recordId: 'mag:ioannes-paulus-ii/homily-1983-03-05',
    evidence: "vatican.va '6 marzo 1983, Santa Messa al «Metro Centro» di San Salvador' (john-paul-ii-homilies-1983.html, ES IT "
      + "PT); the Acta 'Salvatoriae, ad Christifideles in « Metro Centro » congregatos', AAS 75-I (1983) 729, PDF page 729 of "
      + "AAS-75-1983-I-ocr.pdf, read 2026-12-29, pdftotext: that heading, the text 'Nos hallamos reunidos en este Metro Centro, "
      + "para celebrar la Eucaristía del día del Señor, en el tercer domingo de cuaresma', and its note '* Die 5 m. Martii a. "
      + "1983.' -- 5 March 1983, the record's date. The place and the venue agree (Salvatoriae, San Salvador; the Metro Centro); "
      + "the day does not (vatican.va 6 March, the Sunday the text names). The record's date stays the Acta's (spec §8.1). "
      + "Without this row the day's one homily record joined the Panama Mass of 5 March by date alone, the place disagreeing. The page: https://www.vatican.va/content/john-paul-ii/it/homilies/1983/documents/hf_jp-ii_hom_19830306_san-salvador.html.",
  },
  'homilies/1985/documents/hf_jp-ii_hom_19850808_lome-togo.html': {
    action: 'join',
    recordId: 'mag:ioannes-paulus-ii/homily-1985-08-09',
    evidence: "vatican.va '8 agosto 1985, Celebrazione Eucaristica nella Piazza «2 febbraio» di Lomé (Togo)' "
      + "(john-paul-ii-homilies-1985.html, FR IT); the Acta 'In urbe Lomensi ad Christifideles congregatos habita', AAS 78 (1986) "
      + "28, PDF page 28 of AAS-78-1986-ocr.pdf, read 2026-12-29, pdftotext: that heading, the text '« Nous sommes le peuple que "
      + "le Seigneur conduit de sa main »', and its note '* Die 9 m. Augusti a. 1985.' -- 9 August 1985, the record's date. The "
      + "place agrees (Lomensi, Lomé); the day does not (vatican.va 8 August). The record's date stays the Acta's (spec §8.1). "
      + "Without this row the day's one homily record joined the Kara ordination Mass of 9 August by date alone. The page: https://www.vatican.va/content/john-paul-ii/it/homilies/1985/documents/hf_jp-ii_hom_19850808_lome-togo.html.",
  },
};

/**
 * The held *Itinera* lines, beyond the `rite-only` ones, whose own words name the Mass, so that the release may take
 * them (the owner's ruling R1 of 2026-12-29: "release only a line that names the Mass"; join.ts, releasableLine).
 * Curated by line, never guessed: a pattern on *Sacrum* (*Sacro*) by a verb of celebrating also takes `In Sacro Specu
 * Sublacensi anniversarium celebrantibus`, where an anniversary is celebrated and *Sacro* names the venue (the review
 * of PR #91). Keyed by the line's curationKey; `words` are the line's own words naming the Mass, which the line must
 * print (releasableLine throws otherwise), and `evidence` quotes the line.
 */
export const RELEASE_NAMES_THE_MASS: Readonly<Record<string, { words: string; evidence: string }>> = {
  '1967:593': {
    words: 'cum Sacrum Beatissimus Pater perageret',
    evidence: "AAS 59 (1967) 593, Paul VI's journey to Portugal, 13 May 1967 (Fátima): 'In Convalle Iriensi habita, cum "
      + "Sacrum Beatissimus Pater perageret', the text given while the Pope celebrated the Mass.",
  },
  '1971:78': {
    words: 'qui Sacro a Summo Pontifice peracto intererant',
    evidence: "AAS 63 (1971) 78, Paul VI's journey to Asia and Oceania, 4 December 1970 (Hong Kong): 'In urbe Hong Kong, in "
      + "continenti asiatico, ad omnes qui Sacro a Summo Pontifice peracto intererant', to those present at the Mass the Pope celebrated.",
  },
};
