# Lead capture — provisioning and gate

`POST /api/leads` is implemented, mock-tested, and **not enabled**. This file records
exactly what is missing, so the box can move from BLOCKED to MET without anyone guessing.

Status: **HOLD: DPA/Q1**. Do not merge or deploy the lead-capture PR until every item in
the gate below is true.

## Gate (all required)

1. **Governance Q1/Q2 answered in writing** — which entity is the controller for this
   data, and is anyone a processor (`C:\Users\frank\.starlight\queen\reports\governance-answers-<date>.md`).
2. **A DPA / AV-Vertrag exists** for every processor in the path (Vercel, the Postgres
   host, Resend).
3. **`app/(beratung)/datenschutz/page.tsx` §4 rewritten.** It currently states, correctly
   for today's build, that the form data is *never transmitted or stored by the website*.
   That sentence becomes false the moment this route is live. Legal text is the entity's
   call, not the agent's.
4. **Retention rule named** (governance Q3) and reflected in the DPA and the privacy notice.

## Provisioning — pick one adapter

The route fails closed: with neither variable set it returns **503**, and the form shows
the published phone number instead of a success message. It never silently drops a lead.

### A. Postgres (durable; preferred)

| Variable | Required | Meaning |
|---|---|---|
| `DATABASE_URL` | yes | Connection string for the lead database |
| `pg` package | yes | Driver, deliberately **not** a dependency of this repo yet |

Steps:

1. Provision a Postgres database (any host; EU region preferred for Q2).
2. `psql "$DATABASE_URL" -f db/leads.sql`
3. `pnpm add pg` — **someone with install permission must run this**; it updates
   `pnpm-lock.yaml`, which is authoritative. The agent cannot (no install, RAM gate).
4. Set `DATABASE_URL` in Vercel → Project → Settings → Environment Variables (Production).
5. Redeploy.
6. Verify: valid POST → `201`; invalid PLZ → `400`; `select count(*) from public.leads;`
   increments by exactly one.

If `DATABASE_URL` is set without `pg`, the route returns `503 lead_store_driver_missing`
with that instruction rather than pretending to save.

### B. Resend (delivery, not persistence)

| Variable | Required | Meaning |
|---|---|---|
| `RESEND_API_KEY` | yes | API key from a Resend account |
| `LEADS_FROM_EMAIL` | yes | Sender on a Resend-verified domain |
| `LEADS_NOTIFY_EMAIL` | no | Recipient; defaults to `info@solarcarport.tech` |

Steps:

1. Verify the sending domain in Resend.
2. Create an API key, set both variables in Vercel, redeploy.
3. Verify: valid POST → `201` and one email arrives; Resend error → `503`, never `201`.

Resend keeps the lead only as an email in the shared inbox. It is acceptable as a
stopgap; Postgres is the durable record and the better choice once Q3 defines retention.

## Contract

- `POST /api/leads` — JSON body: `name`, `email`, `phone` (optional), `postalCode`
  (5 digits), `projectType` (`anwesen|hof|gewerbe|carport`), `budgetRange`
  (`""|unter-30|30-60|60-120|ueber-120|offen`), `notes` (optional).
- `201 { ok: true, id, store }` — only after the adapter confirms.
- `400 { ok: false, error: "invalid_input", errors: { field: message } }`.
- `503 { ok: false, error, message, fallback: { phone, phoneHref, email } }`.
- Unknown fields are dropped server-side; the request body is never logged.

Tests: `node --test tests/leads.test.mjs` (mock adapter, no network, no database).
