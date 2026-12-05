/**
 * Single source of truth for the public route set.
 *
 * `app/sitemap.ts`, `app/llms.txt/route.ts` and the prebuild invariant test
 * (`tests/public-invariants.test.mjs`) all read this file. A route that is not listed
 * here is not advertised; a route listed here must exist on disk, or the test fails.
 *
 * `draft: true` keeps a route out of the sitemap and out of llms.txt without deleting it.
 * No route is a draft today - the test asserts that, so publishing one is a deliberate act.
 */
export const SITE_URL = 'https://aurevia-solar.vercel.app';

/**
 * Hand-reviewed date of this route set. Replaces `lastModified: new Date()`, which
 * claimed every page changed on every request.
 */
export const CONTENT_REVIEWED_AT = '2026-12-05';

export const ROUTES = [
  {
    path: '/',
    label: 'Startseite',
    summary:
      'Aurevia - Beratungsmarke der RIAL Energy GmbH, Seesen. Zola Pod Hardware und digitale Planungswerkzeuge.',
    priority: 1,
    changeFrequency: 'monthly',
    draft: false,
  },
  {
    path: '/atelier',
    label: 'Hardware Atelier',
    summary:
      'Interaktive Zerlegung der Zola-Pod-Konstruktion: Tragwerk, Module und Speicher.',
    priority: 0.8,
    changeFrequency: 'monthly',
    draft: false,
  },
  {
    path: '/shop',
    label: 'Digital Shop',
    summary:
      'Digitale Produkte: ein frei verfügbarer Planungs-Skill sowie Prompt-Packs und Software, die sich noch in Entwicklung befinden.',
    priority: 0.8,
    changeFrequency: 'monthly',
    draft: false,
  },
  {
    path: '/proof',
    label: 'Proof & Verifications',
    summary:
      'Belege zu Tests, Ergebnissen und Grenzen der eigenen Werkzeuge. Produkte bleiben in Entwicklung, bis hier ein Beleg steht.',
    priority: 0.7,
    changeFrequency: 'monthly',
    draft: false,
  },
  {
    path: '/autarkie',
    label: 'Autarkie',
    summary:
      'Warum Autarkie eine Auslegungsfrage ist und keine Ausstattungsliste.',
    priority: 0.7,
    changeFrequency: 'monthly',
    draft: false,
  },
  {
    path: '/konzept',
    label: 'Autarkie-Konzept',
    summary:
      'Stufe 2: Das Konzept konkretisiert die Annahmen der Analyse am Objekt und trennt Varianten von Freigaben.',
    priority: 0.7,
    changeFrequency: 'monthly',
    draft: false,
  },
  {
    path: '/realisierung',
    label: 'Realisierung',
    summary:
      'Stufe 3: Beschaffung, Ausführung, Fachnachweise, Netzanmeldung und Inbetriebnahme im individuellen Werkvertrag.',
    priority: 0.7,
    changeFrequency: 'monthly',
    draft: false,
  },
  {
    path: '/referenzen',
    label: 'Referenzen',
    summary:
      'Reale Aufnahmen aus dem RIAL-Medienbestand. Sie belegen das sichtbare Motiv, keine Leistungsdaten.',
    priority: 0.6,
    changeFrequency: 'monthly',
    draft: false,
  },
  {
    path: '/herkunft',
    label: 'Herkunft',
    summary: 'Aurevia als Beratungsmarke der RIAL Energy GmbH mit Sitz in Seesen.',
    priority: 0.6,
    changeFrequency: 'yearly',
    draft: false,
  },
  {
    path: '/analyse',
    label: 'Autarkie-Analyse',
    summary:
      'Stufe 1: objektbezogene konzeptionelle Vorplanung mit transparenten Annahmen und Prüfbedarfen.',
    priority: 0.9,
    changeFrequency: 'monthly',
    draft: false,
  },
  {
    path: '/impressum',
    label: 'Impressum',
    summary: 'Angaben gemäß § 5 DDG für die RIAL Energy GmbH, Seesen.',
    priority: 0.3,
    changeFrequency: 'yearly',
    draft: false,
  },
  {
    path: '/datenschutz',
    label: 'Datenschutz',
    summary: 'Informationen zur Verarbeitung personenbezogener Daten nach Art. 13 DSGVO.',
    priority: 0.3,
    changeFrequency: 'yearly',
    draft: false,
  },
  {
    path: '/agb',
    label: 'AGB',
    summary: 'Allgemeine Geschäftsbedingungen für Planungsleistungen und Realisierung.',
    priority: 0.3,
    changeFrequency: 'yearly',
    draft: false,
  },
  {
    path: '/widerruf',
    label: 'Widerruf',
    summary: 'Widerrufsrecht für Verbraucher und Muster-Widerrufsformular.',
    priority: 0.3,
    changeFrequency: 'yearly',
    draft: false,
  },
];

/**
 * Sitemap entries for every non-draft route.
 * Accepts an explicit route list so the test can prove that a `draft: true` route
 * is actually excluded rather than merely absent from today's data.
 */
export function sitemapRoutes(routes = ROUTES) {
  return routes
    .filter((route) => !route.draft)
    .map((route) => ({
      url: `${SITE_URL}${route.path}`,
      lastModified: CONTENT_REVIEWED_AT,
      changeFrequency: route.changeFrequency,
      priority: route.priority,
    }));
}
