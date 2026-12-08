import { buildStructuredData } from '@/lib/structured-data.mjs';

/**
 * Renders the site-wide JSON-LD graph. The data lives in `lib/structured-data.mjs`
 * so the prebuild invariant test can assert its contents without rendering React.
 */
export default function JsonLd() {
  const data = buildStructuredData();

  return (
    <script
      type="application/ld+json"
      // JSON.stringify output only; no user input reaches this string.
      dangerouslySetInnerHTML={{ __html: JSON.stringify(data) }}
    />
  );
}
