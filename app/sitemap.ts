import type { MetadataRoute } from 'next';
import { sitemapRoutes } from '@/lib/site-routes.mjs';

/**
 * Built from the shared route registry (lib/site-routes.mjs). Draft routes are
 * filtered out there, and `lastModified` is a reviewed date instead of `new Date()`,
 * which previously claimed every URL changed on every request.
 */
export default function sitemap(): MetadataRoute.Sitemap {
  return sitemapRoutes() as MetadataRoute.Sitemap;
}
