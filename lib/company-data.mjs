/**
 * The single source of company identity for machine-readable output.
 *
 * Identity ruled by the operator on 2026-12-08: AER is the brand, the former
 * RIAL Energy GmbH designation is retired. Values below are the registered form
 * (AER GmbH, Herrhäuser Str. 11, 38723 Seesen, Amtsgericht Braunschweig HRB 212636,
 * USt-ID DE458901946, Geschäftsführer Ivan Albot).
 *
 * STREET SPELLING, recorded on purpose: the registered form is "Herrhäuser Str. 11"
 * (two words). The solarcarport.tech Impressum renders the same address as the
 * compound "Herrhäuserstr. 11". This file uses the registered spaced form. If that
 * page is ever re-issued it should adopt the same spaced form, so both properties
 * print one street; until then the two spellings differ by a space, nothing else.
 *
 * Aurevia is published here as a brand of AER GmbH, i.e. this is Aurevia's Impressum
 * too. [LEGAL] Whether Aurevia is a "brand of AER" or a separate product line is a
 * legal/product decision, not a code decision. The relationship is carried over
 * unchanged from the pre-migration data — only the entity name and its register
 * details changed. If Aurevia ever becomes its own legal entity, this file is the
 * only thing to change.
 *
 * Plain ESM (not TypeScript) so that `node --test` can import the same values the
 * JSON-LD emits, with no compiler and no dependencies. `lib/company.ts` re-exports it.
 */
export const COMPANY = {
  legalName: 'AER GmbH',
  brand: 'Aurevia',
  street: 'Herrhäuser Str. 11',
  postalCode: 'D-38723',
  city: 'Seesen',
  region: 'Harz, Niedersachsen',
  managingDirector: 'Ivan Albot',
  register: 'Amtsgericht Braunschweig HRB 212636',
  vatId: 'DE458901946',
  // [LEGAL] The pre-migration Steuernummer belonged to the retired entity and must not
  // be republished under AER. AER's own Steuernummer is not known in this lane, so it is
  // null and the Impressum omits the row; the USt-ID above satisfies § 5 DDG. Supply the
  // number here and the row reappears without touching the page.
  taxNumber: null,
  phone: '+49 1590 6261350',
  phoneHref: '+4915906261350',
  email: 'info@solarcarport.tech',
};

export const COMPANY_ADDRESS_LINES = [
  COMPANY.legalName,
  COMPANY.street,
  `${COMPANY.postalCode} ${COMPANY.city}`,
];
