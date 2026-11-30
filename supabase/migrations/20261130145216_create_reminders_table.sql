/*
# Create reminders table for MEDORA

## Purpose
MEDORA is a multilingual voice-first healthcare coordination assistant.
It stores appointment reminders (title, appointment date/time, reminder
date/time, lead time, status) so patients and caregivers can view, edit,
and delete them. The app has no sign-in screen, so this is a single-tenant
schema: all rows are intentionally public/shared and accessible by the
anon-key frontend.

## New Tables
- `reminders`
  - `id` (uuid, primary key, auto-generated)
  - `title` (text, not null) — human-readable label, e.g. "Hospital appointment"
  - `appointment_at` (timestamptz, not null) — when the appointment takes place
  - `reminder_at` (timestamptz, not null) — when the reminder should fire
  - `lead_minutes` (integer, not null, default 60) — minutes before the appointment
  - `notes` (text, nullable) — optional free-text notes
  - `status` (text, not null, default 'pending') — one of: pending, done, snoozed
  - `is_demo` (boolean, not null, default false) — flags seeded demo rows
  - `created_at` (timestamptz, default now()) — creation timestamp

## Indexes
- `reminders_appointment_at_idx` on `appointment_at` — dashboard sorts/filters by date
- `reminders_status_idx` on `status` — upcoming/past filtering

## Security
- Row Level Security ENABLED on `reminders`.
- GRANT SELECT, INSERT, UPDATE, DELETE to `anon` and `authenticated` so the
  Data API can reach the table from the no-auth frontend.
- Four separate policies (SELECT/INSERT/UPDATE/DELETE), all `TO anon, authenticated`
  with `USING (true)` / `WITH CHECK (true)` because the data is intentionally
  shared/public in this single-tenant app (documented here per policy guidance).

## Notes
1. No `user_id` column or `auth.users` foreign key — the app has no sign-in.
2. `status` is constrained via CHECK to the three allowed values.
3. The migration is idempotent: uses IF NOT EXISTS and drops policies before
   recreating them, so a timeout-and-retry is safe.
*/

CREATE TABLE IF NOT EXISTS reminders (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  title text NOT NULL,
  appointment_at timestamptz NOT NULL,
  reminder_at timestamptz NOT NULL,
  lead_minutes integer NOT NULL DEFAULT 60 CHECK (lead_minutes > 0),
  notes text,
  status text NOT NULL DEFAULT 'pending' CHECK (status IN ('pending', 'done', 'snoozed')),
  is_demo boolean NOT NULL DEFAULT false,
  created_at timestamptz NOT NULL DEFAULT now()
);

CREATE INDEX IF NOT EXISTS reminders_appointment_at_idx ON reminders (appointment_at);
CREATE INDEX IF NOT EXISTS reminders_status_idx ON reminders (status);

ALTER TABLE reminders ENABLE ROW LEVEL SECURITY;

GRANT SELECT, INSERT, UPDATE, DELETE ON reminders TO anon, authenticated;

DROP POLICY IF EXISTS "anon_select_reminders" ON reminders;
CREATE POLICY "anon_select_reminders"
  ON reminders FOR SELECT
  TO anon, authenticated
  USING (true);

DROP POLICY IF EXISTS "anon_insert_reminders" ON reminders;
CREATE POLICY "anon_insert_reminders"
  ON reminders FOR INSERT
  TO anon, authenticated
  WITH CHECK (true);

DROP POLICY IF EXISTS "anon_update_reminders" ON reminders;
CREATE POLICY "anon_update_reminders"
  ON reminders FOR UPDATE
  TO anon, authenticated
  USING (true) WITH CHECK (true);

DROP POLICY IF EXISTS "anon_delete_reminders" ON reminders;
CREATE POLICY "anon_delete_reminders"
  ON reminders FOR DELETE
  TO anon, authenticated
  USING (true);
