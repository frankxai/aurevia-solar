import { handleLeadRequest } from '@/lib/leads/handler.mjs';

/**
 * Server-side lead capture. Validation and persistence live in `lib/leads/*` so the
 * same contract is tested by `node --test` without a Next runtime.
 *
 * HOLD: DPA/Q1 — do not enable in production before governance Q1/Q2 are answered,
 * a DPA is in place, and Datenschutz §4 no longer promises that form data is never
 * transmitted or stored.
 */
export const runtime = 'nodejs';
export const dynamic = 'force-dynamic';

export async function POST(request: Request) {
  return handleLeadRequest(request);
}

export function GET() {
  return new Response(
    JSON.stringify({ ok: false, error: 'method_not_allowed', allow: 'POST' }),
    {
      status: 405,
      headers: { 'Content-Type': 'application/json; charset=utf-8', Allow: 'POST' },
    },
  );
}
