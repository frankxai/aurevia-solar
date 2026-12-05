/**
 * Lead-capture contract tests. No server, no database, no network: the adapter is
 * injected. This is the proof that the route validates, persists and fails closed.
 * The live 201 is BLOCKED on provisioning (DATABASE_URL or RESEND_API_KEY) and on
 * governance Q1 + DPA; see docs/LEAD-CAPTURE.md.
 */
import { test } from 'node:test';
import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';

const { handleLeadRequest } = await import('../lib/leads/handler.mjs');
const { validateLead, PROJECT_TYPES, BUDGET_RANGES } = await import('../lib/leads/validate.mjs');
const { resolveStore, LeadStoreError } = await import('../lib/leads/store.mjs');

const VALID = {
  name: 'Alex Beispiel',
  email: 'alex@example.de',
  phone: '',
  postalCode: '38723',
  projectType: 'anwesen',
  budgetRange: '30-60',
  notes: 'Dachfläche nach Süden.',
};

const post = (body) =>
  new Request('https://aurevia-solar.vercel.app/api/leads', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: typeof body === 'string' ? body : JSON.stringify(body),
  });

test('valid input persists through the adapter and returns 201', async () => {
  let received = null;
  const store = {
    kind: 'mock',
    async persist(lead) {
      received = lead;
      return { id: 'lead-1', store: 'mock' };
    },
  };

  const response = await handleLeadRequest(post(VALID), { store });
  assert.equal(response.status, 201);
  const body = await response.json();
  assert.deepEqual(body, { ok: true, id: 'lead-1', store: 'mock' });
  assert.equal(received.postalCode, '38723');
  assert.equal(received.source, 'analyse-form');
  assert.equal(received.email, 'alex@example.de');
});

test('invalid input returns 400, names the fields, and never touches the store', async () => {
  let called = false;
  const store = {
    kind: 'mock',
    async persist() {
      called = true;
      return { id: 'x', store: 'mock' };
    },
  };

  const response = await handleLeadRequest(
    post({ ...VALID, postalCode: '3872', email: 'kein-at-zeichen' }),
    { store },
  );
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.equal(body.error, 'invalid_input');
  assert.ok(body.errors.postalCode);
  assert.ok(body.errors.email);
  assert.equal(called, false);
});

test('missing projectType and unknown budget are rejected', async () => {
  const response = await handleLeadRequest(
    post({ ...VALID, projectType: 'schloss', budgetRange: 'eine-million' }),
    { store: { persist: async () => ({ id: 'x' }) } },
  );
  assert.equal(response.status, 400);
  const body = await response.json();
  assert.ok(body.errors.projectType);
  assert.ok(body.errors.budgetRange);
});

test('malformed JSON returns 400', async () => {
  const response = await handleLeadRequest(post('{nope'), { store: null });
  assert.equal(response.status, 400);
  assert.equal((await response.json()).error, 'invalid_json');
});

test('no adapter configured returns 503 with the provisioning steps and the phone', async () => {
  const response = await handleLeadRequest(post(VALID), { store: null });
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.error, 'lead_store_unconfigured');
  assert.match(body.message, /DATABASE_URL/);
  assert.match(body.message, /RESEND_API_KEY/);
  assert.equal(body.fallback.phone, '+49 1590 6261350');
  assert.equal(body.fallback.phoneHref, '+4915906261350');
});

test('a failing adapter returns 503, not a fake success', async () => {
  const store = {
    kind: 'mock',
    async persist() {
      throw new LeadStoreError('lead_store_failed', 'The lead store rejected the write.');
    },
  };
  const response = await handleLeadRequest(post(VALID), { store });
  assert.equal(response.status, 503);
  const body = await response.json();
  assert.equal(body.ok, false);
  assert.equal(body.error, 'lead_store_failed');
  assert.ok(body.fallback.phone);
});

test('adapter selection follows the environment, and never invents one', () => {
  assert.equal(resolveStore({}), null);
  assert.equal(resolveStore({ DATABASE_URL: 'postgres://example' }).kind, 'postgres');
  assert.equal(resolveStore({ RESEND_API_KEY: 're_test' }).kind, 'resend');
  // DATABASE_URL wins when both exist: the durable store is the preferred record.
  assert.equal(
    resolveStore({ DATABASE_URL: 'postgres://example', RESEND_API_KEY: 're_test' }).kind,
    'postgres',
  );
});

test('validation strips unknown fields instead of storing them', () => {
  const result = validateLead({ ...VALID, isAdmin: true, ipAddress: '1.2.3.4' });
  assert.equal(result.ok, true);
  assert.equal('isAdmin' in result.value, false);
  assert.equal('ipAddress' in result.value, false);
  assert.deepEqual(Object.keys(result.value).sort(), [
    'budgetRange',
    'email',
    'name',
    'notes',
    'phone',
    'postalCode',
    'projectType',
  ]);
});

test('the form options and the server enum cannot drift', () => {
  const form = readFormSource();
  for (const value of PROJECT_TYPES) {
    assert.ok(form.includes(`value: '${value}'`), `form is missing project type ${value}`);
  }
  for (const value of BUDGET_RANGES.filter(Boolean)) {
    assert.ok(form.includes(`value: '${value}'`), `form is missing budget range ${value}`);
  }
});

function readFormSource() {
  const root = fileURLToPath(new URL('..', import.meta.url));
  return readFileSync(`${root}components/AnalyseForm.tsx`, 'utf8');
}

