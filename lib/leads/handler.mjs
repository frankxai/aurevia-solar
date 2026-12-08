/**
 * Request logic for POST /api/leads, kept free of `next/server` so the prebuild
 * test can exercise it with the Web-standard Request/Response already in Node.
 *
 * Failure policy: fail closed. 201 only after the adapter confirms a write or a
 * delivery. 400 for invalid input. 503 when the store is missing or broken - never
 * a fake success, never a silent drop. No request body is logged.
 */
import { COMPANY } from '../company-data.mjs';
import { resolveStore } from './store.mjs';
import { validateLead } from './validate.mjs';

const json = (status, body, headers = {}) =>
  new Response(JSON.stringify(body), {
    status,
    headers: { 'Content-Type': 'application/json; charset=utf-8', ...headers },
  });

const fallbackContact = () => ({
  phone: COMPANY.phone,
  phoneHref: COMPANY.phoneHref,
  email: COMPANY.email,
});

const UNCONFIGURED_MESSAGE =
  'Lead capture is not provisioned. Set DATABASE_URL (with the pg driver and db/leads.sql applied) or RESEND_API_KEY plus LEADS_FROM_EMAIL, then redeploy. Until then this endpoint fails closed instead of dropping the request.';

export async function handleLeadRequest(request, options = {}) {
  const env = options.env ?? process.env;
  const store = 'store' in options ? options.store : resolveStore(env);

  let payload;
  try {
    payload = await request.json();
  } catch {
    return json(400, { ok: false, error: 'invalid_json' });
  }

  const validation = validateLead(payload);
  if (!validation.ok) {
    return json(400, { ok: false, error: 'invalid_input', errors: validation.errors });
  }

  if (!store) {
    return json(503, {
      ok: false,
      error: 'lead_store_unconfigured',
      message: UNCONFIGURED_MESSAGE,
      fallback: fallbackContact(),
    });
  }

  try {
    const result = await store.persist({ ...validation.value, source: 'analyse-form' });
    return json(201, { ok: true, id: result?.id ?? null, store: result?.store ?? null });
  } catch (error) {
    const code = error?.code ?? 'lead_store_failed';
    const message =
      typeof error?.message === 'string'
        ? error.message
        : 'The lead store failed. The request was not saved.';
    return json(503, { ok: false, error: code, message, fallback: fallbackContact() });
  }
}
