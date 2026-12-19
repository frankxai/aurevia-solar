import { SITE_URL } from '@/lib/site-routes.mjs';

/**
 * Crawl policy, stated deliberately rather than inherited from a wildcard.
 *
 * - `*`: the public site is crawlable; API routes are not.
 * - `OAI-SearchBot`: explicitly allowed. This is the crawler behind ChatGPT search
 *   citations; blocking it removes the only AI surface where a citation can point
 *   back at this site.
 * - `GPTBot`: deliberately ALLOWED. GPTBot is the model-training crawler, not the
 *   search/citation crawler. This property contains only already-published business
 *   information (Impressum, prices it already shows, project photos), so training
 *   exposure carries no confidentiality cost, and the decision is reversible here
 *   if the entity prefers to opt out. It is a choice, not an oversight.
 */
export default function robots() {
  return {
    rules: [
      {
        userAgent: '*',
        allow: '/',
        disallow: ['/api/'],
      },
      {
        userAgent: 'OAI-SearchBot',
        allow: '/',
        disallow: ['/api/'],
      },
      {
        userAgent: 'GPTBot',
        allow: '/',
        disallow: ['/api/'],
      },
    ],
    sitemap: `${SITE_URL}/sitemap.xml`,
    host: SITE_URL,
  };
}
