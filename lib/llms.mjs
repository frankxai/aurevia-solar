import { COMPANY } from './company-data.mjs';
import { ROUTES, SITE_URL } from './site-routes.mjs';

/**
 * llms.txt is generated from the app's own route set, never hand-maintained.
 *
 * It is a documentation convention for machines that read a site before answering
 * about it. It is NOT a ranking signal: Google states that it ignores llms.txt and
 * that no special schema.org "AI markup" is required. Do not sell it as one.
 */
export const LLMS_POLICY_NOTE =
  'llms.txt is a documentation convention for AI agents; it is not a Google ranking signal and Google does not use it for ranking.';

/** Same link set as the sitemap, in the same order, with a one-line purpose each. */
export function buildLlmsText(routes = ROUTES) {
  const published = routes.filter((route) => !route.draft);

  const lines = [
    '# Aurevia Solar',
    '',
    `> ${LLMS_POLICY_NOTE}`,
    '',
    'Aurevia is a consulting brand of RIAL Energy GmbH, Lautenthaler Str. 11 A, 38723 Seesen, Germany.',
    'Aurevia plans and advises on energy autonomy for houses, farms and private properties in Niedersachsen and the Harz region.',
    '',
    '## Pages',
    '',
    ...published.map(
      (route) => `- [${route.label}](${SITE_URL}${route.path}): ${route.summary}`,
    ),
    '',
    '## What is actually purchasable',
    '',
    '- The "Aurevia Estate Architect Skill" is free (0 EUR) and downloadable today: ' +
      `${SITE_URL}/shop`,
    '- Every other digital product is marked "in Entwicklung" and is not purchasable. ' +
      'Its shown figure is a planned launch price, not an offer.',
    '- No hardware price, stock level or delivery date is published on this site. ' +
      'Those are confirmed per project by the RIAL group companies.',
    '',
    '## Contact',
    '',
    '- Phone: ' + COMPANY.phone,
    '- Email: ' + COMPANY.email,
    '- Imprint: ' + `${SITE_URL}/impressum`,
    '',
  ];

  return lines.join('\n');
}
