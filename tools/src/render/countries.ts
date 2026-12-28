/**
 * The English name of every country the gazetteer names (data/gazetteer.json `country` and `countries`), for the
 * registry's by-country pages. A static table, not `Intl.DisplayNames`, so that the checked-in pages do not
 * depend on the ICU data of the machine that renders them (the reason the render sorts by codepoint). The
 * names follow the gazetteer's own labels where it has a country's entry (*Ivory Coast*, *São Tomé and
 * Príncipe*). The render test checks that every code the gazetteer names is here.
 */
export const COUNTRY_NAMES: Readonly<Record<string, string>> = {
  AE: 'United Arab Emirates', AL: 'Albania', AM: 'Armenia', AO: 'Angola', AR: 'Argentina', AT: 'Austria', AU: 'Australia', AZ: 'Azerbaijan',
  BD: 'Bangladesh', BE: 'Belgium', BF: 'Burkina Faso', BG: 'Bulgaria', BI: 'Burundi', BJ: 'Benin', BO: 'Bolivia',
  BR: 'Brazil', BS: 'Bahamas', BZ: 'Belize', CA: 'Canada', CD: 'Democratic Republic of the Congo',
  CF: 'Central African Republic', CG: 'Republic of the Congo', CH: 'Switzerland', CI: 'Ivory Coast', CL: 'Chile', CM: 'Cameroon', CO: 'Colombia',
  CR: 'Costa Rica', CU: 'Cuba', CV: 'Cape Verde', CY: 'Cyprus', CZ: 'Czech Republic', DE: 'Germany', DK: 'Denmark',
  DO: 'Dominican Republic', EC: 'Ecuador', EG: 'Egypt', ES: 'Spain', FI: 'Finland', FJ: 'Fiji', FR: 'France', GA: 'Gabon',
  GB: 'United Kingdom', GH: 'Ghana', GM: 'Gambia', GN: 'Guinea', GQ: 'Equatorial Guinea', GR: 'Greece', GT: 'Guatemala',
  GU: 'Guam', HK: 'Hong Kong', HN: 'Honduras', HR: 'Croatia', HT: 'Haiti', HU: 'Hungary', ID: 'Indonesia',
  IE: 'Ireland', IL: 'Israel', IN: 'India', IR: 'Iran', IT: 'Italy', JO: 'Jordan', JP: 'Japan', KE: 'Kenya',
  KR: 'South Korea', LB: 'Lebanon', LI: 'Liechtenstein', LK: 'Sri Lanka', LS: 'Lesotho', LT: 'Lithuania',
  LU: 'Luxembourg', LV: 'Latvia', MA: 'Morocco', MG: 'Madagascar', MK: 'North Macedonia', ML: 'Mali',
  MN: 'Mongolia', MT: 'Malta', MU: 'Mauritius', MW: 'Malawi', MX: 'Mexico', MZ: 'Mozambique', NG: 'Nigeria',
  NI: 'Nicaragua', NL: 'Netherlands', NO: 'Norway', NZ: 'New Zealand', PA: 'Panama', PE: 'Peru',
  PG: 'Papua New Guinea', PH: 'Philippines', PL: 'Poland', PS: 'Palestine', PT: 'Portugal', PY: 'Paraguay',
  RE: 'Réunion', RO: 'Romania', RW: 'Rwanda', SB: 'Solomon Islands', SC: 'Seychelles', SD: 'Sudan', SE: 'Sweden',
  SG: 'Singapore', SI: 'Slovenia', SK: 'Slovakia', SN: 'Senegal', SS: 'South Sudan', ST: 'São Tomé and Príncipe',
  SV: 'El Salvador', TD: 'Chad', TG: 'Togo', TH: 'Thailand', TL: 'Timor-Leste', TN: 'Tunisia', TR: 'Turkey',
  TZ: 'Tanzania', UG: 'Uganda', US: 'United States', UY: 'Uruguay', VA: 'Vatican City', VE: 'Venezuela',
  ZM: 'Zambia', ZW: 'Zimbabwe',
};

/** A country's name; the code itself where the table lacks it (the render test keeps that from happening). */
export const countryName = (cc: string): string => COUNTRY_NAMES[cc] ?? cc;
