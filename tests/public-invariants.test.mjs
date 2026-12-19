/**
 * Prebuild invariants for the public surface.
 *
 * Dependency-free on purpose: this file imports only `node:*` and the repo's plain
 * ESM data modules, so it runs on a CI runner (and in `prebuild`) with no install.
 * Every assertion below fails when the thing it guards is broken; each was verified
 * by deliberately breaking it once.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { existsSync, readFileSync, readdirSync, statSync } from 'node:fs';
import { join } from 'node:path';
import { fileURLToPath } from 'node:url';

const root = fileURLToPath(new URL('..', import.meta.url));
const read = (relativePath) => readFileSync(join(root, relativePath), 'utf8');

const { ROUTES, SITE_URL, CONTENT_REVIEWED_AT, sitemapRoutes } = await import(
  '../lib/site-routes.mjs'
);
const { buildLlmsText, LLMS_POLICY_NOTE } = await import('../lib/llms.mjs');
const { buildStructuredData } = await import('../lib/structured-data.mjs');
const { COMPANY } = await import('../lib/company-data.mjs');

/** Every App Router page on disk, route-group segments removed. */
function pageFiles(dir = 'app') {
  const pages = [];
  for (const entry of readdirSync(join(root, dir))) {
    const relativePath = `${dir}/${entry}`;
    const stats = statSync(join(root, relativePath));
    if (stats.isDirectory()) {
      pages.push(...pageFiles(relativePath));
    } else if (entry === 'page.tsx') {
      const segments = relativePath
        .split('/')
        .slice(1, -1)
        .filter((segment) => !segment.startsWith('('));
      pages.push({ route: `/${segments.join('/')}`, file: relativePath });
    }
  }
  return pages;
}

/** The page file plus every layout that wraps it, root first. */
function metadataSources(pageFile) {
  const parts = pageFile.split('/');
  const sources = [];
  for (let i = 1; i < parts.length; i += 1) {
    const dir = parts.slice(0, i).join('/');
    for (const candidate of [`${dir}/layout.tsx`, `${dir}/page.tsx`]) {
      if (existsSync(join(root, candidate))) sources.push(candidate);
    }
  }
  return sources;
}

function walk(node, visit) {
  if (!node || typeof node !== 'object') return;
  visit(node);
  for (const value of Object.values(node)) {
    if (Array.isArray(value)) value.forEach((item) => walk(item, visit));
    else walk(value, visit);
  }
}

const pages = pageFiles();
const filesystemRoutes = pages.map((page) => page.route).sort();

test('the route registry matches the pages that exist on disk', () => {
  assert.deepEqual(
    ROUTES.map((route) => route.path).sort(),
    filesystemRoutes,
    'lib/site-routes.mjs and app/**/page.tsx disagree; add or remove the route in both',
  );
  assert.equal(
    new Set(ROUTES.map((route) => route.path)).size,
    ROUTES.length,
    'duplicate route path in lib/site-routes.mjs',
  );
});

test('sitemap excludes draft routes and stops claiming pages change on every request', () => {
  assert.equal(
    ROUTES.some((route) => route.draft),
    false,
    'a route is marked draft; confirm that is intended before publishing',
  );

  const withDraft = [
    ...ROUTES,
    { path: '/entwurf', label: 'Entwurf', summary: 'draft fixture', draft: true },
  ];
  const urls = sitemapRoutes(withDraft).map((entry) => new URL(entry.url).pathname);
  assert.equal(urls.includes('/entwurf'), false, 'a draft route leaked into the sitemap');

  assert.deepEqual(
    urls,
    ROUTES.filter((route) => !route.draft).map((route) => route.path),
    'sitemap entries must be exactly the published routes, in order',
  );

  for (const entry of sitemapRoutes()) {
    assert.equal(new URL(entry.url).origin, SITE_URL, `wrong origin for ${entry.url}`);
    assert.equal(entry.lastModified, CONTENT_REVIEWED_AT, 'lastModified must be reviewed');
  }

  const sitemapSource = read('app/sitemap.ts');
  assert.match(sitemapSource, /sitemapRoutes/, 'app/sitemap.ts must use the shared registry');
  assert.doesNotMatch(
    sitemapSource,
    /lastModified:\s*new Date/,
    'app/sitemap.ts must not stamp lastModified with the current time',
  );
});

test('every public route declares its own canonical URL', () => {
  for (const { route, file } of pages) {
    const sources = metadataSources(file).map(read).join('\n');
    const declares = [`canonical: '${route}'`, `canonical: "${route}"`].some((needle) =>
      sources.includes(needle),
    );
    assert.ok(declares, `${route}: no alternates.canonical found in its page or layouts`);
  }
});

test('llms.txt is generated and lists exactly the real route set', () => {
  const text = buildLlmsText();

  for (const route of ROUTES.filter((r) => !r.draft)) {
    assert.ok(
      text.includes(`](${SITE_URL}${route.path})`),
      `llms.txt is missing the link for ${route.path}`,
    );
  }

  const linked = [...text.matchAll(new RegExp(`\\]\\(${SITE_URL}(/[^)]*)\\)`, 'g'))].map(
    (match) => match[1],
  );
  assert.deepEqual(
    [...new Set(linked)].sort(),
    ROUTES.filter((r) => !r.draft)
      .map((r) => r.path)
      .sort(),
    'llms.txt links must equal the published route set',
  );

  assert.ok(text.includes(LLMS_POLICY_NOTE), 'llms.txt must state what it is not');
  assert.match(text, /not a Google ranking signal/i);
  assert.doesNotMatch(text, /rank(ing)? (higher|better)|boost (your )?ranking/i);

  const routeSource = read('app/llms.txt/route.ts');
  assert.match(routeSource, /buildLlmsText/, 'llms.txt must stay a generated route');
  assert.ok(
    !routeSource.includes('- [Home]'),
    'llms.txt must not fall back to a hardcoded link list',
  );
});

test('JSON-LD carries the Impressum NAP and invents nothing', () => {
  const data = buildStructuredData();
  const graph = data['@graph'];
  const org = graph.find((node) => node['@type'] === 'LocalBusiness');

  assert.ok(org, 'a LocalBusiness node is required');
  assert.equal(org.name, COMPANY.legalName);
  assert.equal(org.address.streetAddress, COMPANY.street);
  assert.equal(org.address.postalCode, COMPANY.postalCode.replace(/^D-/, ''));
  assert.equal(org.address.addressLocality, COMPANY.city);
  assert.equal(org.address.addressCountry, 'DE');
  assert.equal(org.telephone, COMPANY.phone);
  assert.equal(org.email, COMPANY.email);
  assert.equal(org.vatID, COMPANY.vatId);
  assert.ok(org.identifier.value.includes('HRB 212636'));

  for (const forbidden of ['openingHours', 'openingHoursSpecification', 'geo', 'priceRange']) {
    assert.equal(org[forbidden], undefined, `invented field on LocalBusiness: ${forbidden}`);
  }
  walk(data, (node) => {
    assert.equal(node.aggregateRating, undefined, 'no review system exists');
    assert.equal(node.review, undefined, 'no review system exists');
  });

  const types = new Set();
  walk(data, (node) => {
    if (typeof node['@type'] === 'string') types.add(node['@type']);
  });
  for (const required of ['LocalBusiness', 'Service', 'Product', 'Offer']) {
    assert.ok(types.has(required), `missing required @type: ${required}`);
  }
});

test('no retired entity name survives in a generated surface', () => {
  // Regression guard for the brand migration: the previous legal entity is retired and
  // must not be reintroduced into anything a crawler or an agent reads.
  const surfaces = {
    'JSON-LD': JSON.stringify(buildStructuredData()),
    'llms.txt': buildLlmsText(),
  };
  for (const [surface, text] of Object.entries(surfaces)) {
    assert.equal(text.includes('RIAL'), false, `${surface} still names the retired entity`);
  }
});

test('no Offer exists without a price, and nothing unpurchasable carries one', () => {
  const data = buildStructuredData();
  const offers = [];
  walk(data, (node) => {
    if (node['@type'] === 'Offer') offers.push(node);
  });

  assert.equal(offers.length, 1, 'exactly one live offer is expected on this property');
  for (const offer of offers) {
    assert.ok(offer.price !== undefined, 'Offer without a price');
    assert.match(String(offer.price), /^\d+(\.\d+)?$/, 'Offer price must be numeric');
    assert.equal(offer.priceCurrency, 'EUR');
  }
  assert.equal(Number(offers[0].price), 0, 'the only live offer is the free skill');

  const catalogue = read('lib/digital-products.ts');
  const products = [
    ...catalogue.matchAll(
      /id:\s*'([^']+)'[\s\S]*?slug:\s*'([^']+)'[\s\S]*?title:\s*'([^']+)'[\s\S]*?status:\s*'([^']+)'[\s\S]*?plannedPriceEur:\s*(\d+|null)/g,
    ),
  ].map((match) => ({
    id: match[1],
    slug: match[2],
    title: match[3],
    status: match[4],
    plannedPriceEur: match[5] === 'null' ? null : Number(match[5]),
  }));

  const inDevelopment = products.filter((product) => product.status !== 'available');
  assert.equal(inDevelopment.length, 4, 'expected four in-development products');

  const serialised = JSON.stringify(data);
  const graph = data['@graph'];
  for (const product of inDevelopment) {
    assert.ok(
      !graph.some((node) => node.name === product.title),
      `${product.title} is not purchasable and must not be described as a product`,
    );
    assert.ok(
      !serialised.includes(product.slug),
      `${product.title} appears in the JSON-LD although it is not purchasable`,
    );
    assert.ok(
      offers.every((offer) => Number(offer.price) !== product.plannedPriceEur),
      `${product.title}: planned price ${product.plannedPriceEur} EUR leaked into an Offer`,
    );
  }

  const pod = graph.find((node) => node.name === 'Zola Pod');
  assert.ok(pod, 'the Zola Pod product node is required');
  assert.equal(pod.offers, undefined, 'no hardware price is published, so no Offer may exist');
});
