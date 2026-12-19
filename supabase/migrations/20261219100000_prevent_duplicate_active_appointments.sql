-- Migration: Prevent duplicate active (pending or confirmed) appointments for the
-- same normalized phone number, preferred_date, and preferred_time.
-- Pre-migration check confirmed 0 conflicting active rows in public.appointments.

CREATE UNIQUE INDEX IF NOT EXISTS idx_appointments_active_phone_slot_unique
  ON public.appointments (
    right(regexp_replace(phone, '[^0-9]', '', 'g'), 10),
    preferred_date,
    preferred_time
  )
  WHERE (status IN ('pending', 'confirmed'));

-- Reversible Rollback Reference:
-- DROP INDEX IF EXISTS public.idx_appointments_active_phone_slot_unique;
