-- Migration: Prevent duplicate active (pending or confirmed) appointments for the
-- same normalized email address while allowing rebooking after cancellation or completion.
-- Pre-migration inspection confirmed 0 duplicate active emails in public.appointments.

CREATE UNIQUE INDEX IF NOT EXISTS idx_appointments_active_email_unique
  ON public.appointments (lower(btrim(email)))
  WHERE (email IS NOT NULL AND btrim(email) <> '' AND status IN ('pending', 'confirmed'));

-- Reversible Rollback Reference:
-- DROP INDEX IF EXISTS public.idx_appointments_active_email_unique;
