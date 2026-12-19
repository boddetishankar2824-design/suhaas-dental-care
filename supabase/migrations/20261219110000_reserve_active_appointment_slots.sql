-- Migration: Reserve appointment slots immediately upon booking while status
-- is pending or confirmed (releasing slots when cancelled, completed, or rescheduled).
-- Pre-migration inspection confirmed 0 existing records in public.appointments.

CREATE UNIQUE INDEX IF NOT EXISTS idx_appointments_active_slot_unique
  ON public.appointments (preferred_date, preferred_time)
  WHERE (status IN ('pending', 'confirmed'));

-- Reversible Rollback Reference:
-- DROP INDEX IF EXISTS public.idx_appointments_active_slot_unique;
