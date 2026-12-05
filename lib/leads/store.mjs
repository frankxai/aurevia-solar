/**
 * Lead persistence adapters.
 *
 * The contract is one method: `persist(lead) -> { id, store }`, or a thrown
 * `LeadStoreError`. The handler never falls back to "pretend it worked": if no
 * adapter is configured, or the configured adapter fails, the request is a 503.
 *
 *   DATABASE_URL      -> Postgres (driver `pg`, table `public.leads`, see db/leads.sql)
 *   RESEND_API_KEY    -> Resend email delivery (needs LEADS_FROM_EMAIL)
 *   neither           -> no store, 503 with the provisioning instructions
 */
import { COMPANY } from '../company-data.mjs';

export class LeadStoreError extends Error {
  constructor(code, message) {
    super(message);
    this.name = 'LeadStoreError';
    this.code = code;
  }
}

export function resolveStore(env = process.env) {
  if (env.DATABASE_URL) return createPostgresStore(env);
  if (env.RESEND_API_KEY) return createResendStore(env);
  return null;
}

export function createPostgresStore(env) {
  return {
    kind: 'postgres',
    async persist(lead) {
      let pg;
      try {
        // The driver is optional: it is not a dependency of this repo because capture
        // is gated behind DATABASE_URL. `webpackIgnore` keeps the Next build from
        // failing when `pg` is absent; the specifier is only resolved at runtime.
        pg = await import(/* webpackIgnore: true */ 'pg');
      } catch {
        throw new LeadStoreError(
          'lead_store_driver_missing',
          'DATABASE_URL is set but the Postgres driver `pg` is not installed. Run `pnpm add pg`, apply db/leads.sql, and redeploy.',
        );
      }

      const Client = pg.Client ?? pg.default?.Client;
      if (!Client) {
        throw new LeadStoreError(
          'lead_store_driver_missing',
          'The `pg` module loaded but exposed no Client. Reinstall `pg` before enabling capture.',
        );
      }

      const client = new Client({ connectionString: env.DATABASE_URL });
      try {
        await client.connect();
        const { rows } = await client.query(
          `insert into public.leads
             (name, email, phone, postal_code, project_type, budget, notes, source)
           values ($1, $2, $3, $4, $5, $6, $7, $8)
           returning id`,
          [
            lead.name,
            lead.email,
            lead.phone || null,
            lead.postalCode,
            lead.projectType,
            lead.budgetRange || null,
            lead.notes || null,
            lead.source,
          ],
        );
        return { id: rows[0]?.id ?? null, store: 'postgres' };
      } catch {
        throw new LeadStoreError(
          'lead_store_failed',
          'The lead store rejected the write. The request was not saved; apply db/leads.sql and check DATABASE_URL.',
        );
      } finally {
        await client.end().catch(() => {});
      }
    },
  };
}

export function createResendStore(env) {
  return {
    kind: 'resend',
    async persist(lead) {
      const from = env.LEADS_FROM_EMAIL;
      if (!from) {
        throw new LeadStoreError(
          'lead_store_misconfigured',
          'RESEND_API_KEY is set but LEADS_FROM_EMAIL is not. Set LEADS_FROM_EMAIL to an address on a Resend-verified domain.',
        );
      }

      const lines = [
        'Neue Anfrage Autarkie-Analyse',
        '',
        `Name: ${lead.name}`,
        `E-Mail: ${lead.email}`,
        `Telefon: ${lead.phone || 'Keine Angabe'}`,
        `Postleitzahl: ${lead.postalCode}`,
        `Objektart: ${lead.projectType}`,
        `Investitionsrahmen: ${lead.budgetRange || 'Keine Angabe'}`,
        `Hinweise: ${lead.notes || 'Keine Angabe'}`,
        `Quelle: ${lead.source}`,
      ];

      const response = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${env.RESEND_API_KEY}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from,
          to: [env.LEADS_NOTIFY_EMAIL || COMPANY.email],
          reply_to: lead.email,
          subject: `Anfrage Autarkie-Analyse · ${lead.postalCode}`,
          text: lines.join('\n'),
        }),
      });

      if (!response.ok) {
        throw new LeadStoreError(
          'lead_store_failed',
          `Resend rejected the delivery (HTTP ${response.status}). The request was not delivered; check RESEND_API_KEY and the verified sending domain.`,
        );
      }

      const data = await response.json().catch(() => ({}));
      return { id: data.id ?? null, store: 'resend' };
    },
  };
}
