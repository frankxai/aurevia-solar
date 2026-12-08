-- Lead capture table for /api/leads (Postgres adapter, DATABASE_URL).
-- Apply once before enabling capture: psql "$DATABASE_URL" -f db/leads.sql
--
-- Personal data. Retention, deletion and the controller are governance Q1-Q3;
-- this table is deliberately minimal and carries no marketing or tracking fields.

create extension if not exists pgcrypto;

create table if not exists public.leads (
  id uuid primary key default gen_random_uuid(),
  created_at timestamptz not null default now(),
  name text not null check (char_length(name) between 2 and 120),
  email text not null check (email ~ '^[^@[:space:]]+@[^@[:space:]]+\.[^@[:space:]]+$'),
  phone text,
  postal_code varchar(5) not null check (postal_code ~ '^[0-9]{5}$'),
  project_type text not null check (project_type in ('anwesen', 'hof', 'gewerbe', 'carport')),
  budget text check (budget is null or budget in ('unter-30', '30-60', '60-120', 'ueber-120', 'offen')),
  notes text check (notes is null or char_length(notes) <= 1200),
  source text not null default 'analyse-form'
);

comment on table public.leads is
  'Autarkie-Analyse requests. No retention policy may be added before governance Q3 is answered.';

-- The server connects with the database role in DATABASE_URL. Keep it least-privilege:
-- insert + select only, no schema ownership.
-- grant insert, select on public.leads to aurevia_leads;
