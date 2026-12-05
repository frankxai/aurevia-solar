/**
 * The single source of company identity for machine-readable output.
 *
 * Verified against the Impressum of BOTH live RIAL properties
 * (www.solarcarport.tech/impressum and www.pvlager.com/impressum, harvested 2026-08-05).
 * Both agree on every field. Nothing here is inferred.
 *
 * Aurevia trades as a brand of RIAL Energy GmbH, so this is Aurevia's Impressum too.
 * If Aurevia is ever spun into its own legal entity, this file is the only thing to change.
 *
 * Plain ESM (not TypeScript) so that `node --test` can import the same values the
 * JSON-LD emits, with no compiler and no dependencies. `lib/company.ts` re-exports it.
 */
export const COMPANY = {
  legalName: 'RIAL Energy GmbH',
  brand: 'Aurevia',
  street: 'Lautenthaler Str. 11 A',
  postalCode: 'D-38723',
  city: 'Seesen',
  region: 'Harz, Niedersachsen',
  managingDirector: 'Mihail Dohocher',
  register: 'Amtsgericht Braunschweig HRB 210762',
  vatId: 'DE360912776',
  taxNumber: '21/211/04806',
  phone: '+49 1590 6261350',
  phoneHref: '+4915906261350',
  email: 'info@solarcarport.tech',
};

export const COMPANY_ADDRESS_LINES = [
  COMPANY.legalName,
  COMPANY.street,
  `${COMPANY.postalCode} ${COMPANY.city}`,
];
