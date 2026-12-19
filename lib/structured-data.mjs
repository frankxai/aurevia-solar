/**
 * The JSON-LD graph emitted on every page.
 *
 * Rules this file follows (see `tests/public-invariants.test.mjs`):
 *  - NAP is AER GmbH exactly as this property's Impressum prints it. No invented phone,
 *    no invented opening hours, no second entity's address, no geo coordinates.
 *  - `Service` describes the consulting offer. It carries no `Offer`, because the
 *    honourar is agreed per project ("Honorar nach Umfang", lib/pricing.ts).
 *  - `Offer` exists only where a price is actually published and the thing is actually
 *    obtainable today. On this property that is exactly one item: the free (0 EUR)
 *    Estate Architect skill, which has a live download.
 *  - The Zola Pod is a real product, so it gets a `Product` node - but no `Offer` and
 *    no price, because this site publishes no hardware price (/proof and /atelier both
 *    state that Aurevia shows no stock, prices or reservations).
 *  - Anything marked "in Entwicklung" / "noch nicht bestellbar" (29 EUR prompt pack,
 *    79 EUR BOM engine, 149 EUR swarm suite, 499 EUR white-label template) gets no node
 *    and no price at all.
 */
import { COMPANY } from './company-data.mjs';
import { SITE_URL } from './site-routes.mjs';

const ORG_ID = `${SITE_URL}/#organisation`;
const SERVICE_ID = `${SITE_URL}/#autarkie-beratung`;
const POD_ID = `${SITE_URL}/#zola-pod`;
const SKILL_ID = `${SITE_URL}/#estate-architect-skill`;

const AREA_SERVED = [
  { '@type': 'AdministrativeArea', name: 'Niedersachsen' },
  { '@type': 'AdministrativeArea', name: 'Harz' },
];

/** German PLZ as schema.org expects it: five digits, no country prefix. */
function schemaPostalCode(postalCode) {
  return postalCode.replace(/^D-/, '');
}

export function buildStructuredData() {
  const postalCode = schemaPostalCode(COMPANY.postalCode);

  const organisation = {
    '@type': 'LocalBusiness',
    '@id': ORG_ID,
    name: COMPANY.legalName,
    alternateName: COMPANY.brand,
    url: `${SITE_URL}/`,
    description:
      'Objektbezogene Beratung für die Energieautonomie von Wohnhäusern, Höfen und privaten Anwesen in Niedersachsen und im Harz.',
    address: {
      '@type': 'PostalAddress',
      streetAddress: COMPANY.street,
      postalCode,
      addressLocality: COMPANY.city,
      addressRegion: 'Niedersachsen',
      addressCountry: 'DE',
    },
    telephone: COMPANY.phone,
    email: COMPANY.email,
    vatID: COMPANY.vatId,
    identifier: {
      '@type': 'PropertyValue',
      propertyID: 'Handelsregister',
      value: COMPANY.register,
    },
    areaServed: AREA_SERVED,
    sameAs: ['https://www.solarcarport.tech', 'https://www.pvlager.com'],
  };

  const consultingService = {
    '@type': 'Service',
    '@id': SERVICE_ID,
    name: 'Autarkie-Analyse und Autarkie-Konzept',
    serviceType: 'Objektbezogene Energieautonomie-Beratung',
    provider: { '@id': ORG_ID },
    areaServed: AREA_SERVED,
    url: `${SITE_URL}/analyse`,
    description:
      'Objektbezogene konzeptionelle Vorplanung für Verbrauch, Erzeugung, Speicher, Wärme und Mobilität — mit transparenten Annahmen und Prüfbedarfen.',
    // No `offers` here on purpose: the fee is agreed per project, never published
    // as a universal price. An Offer without a price would be a false claim.
  };

  const zolaPod = {
    '@type': 'Product',
    '@id': POD_ID,
    name: 'Zola Pod',
    brand: { '@type': 'Brand', name: COMPANY.brand },
    category: 'Solar-Carport-Tragwerk',
    material: 'EN AW-6063 T6 eloxiertes Struktur-Aluminium',
    url: `${SITE_URL}/atelier`,
    description:
      'Solar-Carport-Tragwerk aus 100 × 100 mm Struktur-Aluminium mit innenliegender Rinnenführung und bifazialen Doppelglas-Modulen. Auslegung, Preis und Verfügbarkeit werden objektbezogen durch die zuständigen Fachbetriebe bestätigt.',
    // No `offers` on purpose. This site publishes no hardware price, stock or
    // reservation (see /proof and /atelier). Adding one would invent a price.
  };

  const freeSkill = {
    '@type': 'Product',
    '@id': SKILL_ID,
    name: 'Aurevia Estate Architect Skill',
    brand: { '@type': 'Brand', name: COMPANY.brand },
    category: 'AI Skill / Agent Instruction',
    url: `${SITE_URL}/shop`,
    description:
      'Markdown-Skill für AI-Assistenten zur geometriebasierten Erstabschätzung von Solar-Carport- und Dach-PV-Vorplanung, mit erzwungenem Annahmen-Block und ohne Bestands-, Preis- oder Statikzusagen.',
    offers: {
      '@type': 'Offer',
      price: '0.00',
      priceCurrency: 'EUR',
      availability: 'https://schema.org/InStock',
      url: `${SITE_URL}/shop`,
      seller: { '@id': ORG_ID },
    },
  };

  return {
    '@context': 'https://schema.org',
    '@graph': [organisation, consultingService, zolaPod, freeSkill],
  };
}
