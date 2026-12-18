-- Migration: Create public.patients and public.appointments tables with
-- constraints, indexes, updated_at triggers, and strict Row Level Security.
-- Target: Suhaas Dental Care (PostgreSQL / Supabase)

-- ============================================================================
-- 1. Reusable updated_at trigger function (SECURITY INVOKER, locked search_path)
-- ============================================================================
CREATE OR REPLACE FUNCTION public.set_updated_at()
RETURNS trigger
LANGUAGE plpgsql
SECURITY INVOKER
SET search_path = ''
AS $$
BEGIN
  NEW.updated_at = now();
  RETURN NEW;
END;
$$;

-- ============================================================================
-- 2. Patients table (authenticated patient profiles linked 1:1 to auth.users)
-- ============================================================================
CREATE TABLE public.patients (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  user_id uuid NOT NULL UNIQUE REFERENCES auth.users(id) ON DELETE CASCADE,
  full_name text NOT NULL CHECK (char_length(btrim(full_name)) >= 2),
  phone text CHECK (
    phone IS NULL
    OR char_length(regexp_replace(phone, '[^0-9]', '', 'g')) BETWEEN 10 AND 13
  ),
  email text,
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

-- Note: UNIQUE on public.patients(user_id) creates unique btree index
-- patients_user_id_key automatically, so no duplicate index is needed.

CREATE TRIGGER set_patients_updated_at
  BEFORE UPDATE ON public.patients
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 3. Appointments table (supports both guest requests and signed-in patients)
-- ============================================================================
CREATE TABLE public.appointments (
  id uuid PRIMARY KEY DEFAULT gen_random_uuid(),
  patient_id uuid REFERENCES public.patients(id) ON DELETE SET NULL,
  user_id uuid REFERENCES auth.users(id) ON DELETE SET NULL,
  full_name text NOT NULL CHECK (char_length(btrim(full_name)) >= 2),
  phone text NOT NULL CHECK (
    char_length(regexp_replace(phone, '[^0-9]', '', 'g')) BETWEEN 10 AND 13
  ),
  email text,
  treatment text NOT NULL CHECK (
    treatment IN (
      'General Dentistry',
      'Cosmetic Dentistry',
      'Dental Implants',
      'Teeth Whitening',
      'Orthodontics',
      'Root Canal Treatment',
      'Painless Dentistry',
      'Other'
    )
  ),
  preferred_date date NOT NULL CHECK (EXTRACT(DOW FROM preferred_date) <> 0),
  preferred_time text NOT NULL CHECK (
    preferred_time IN (
      '10:00 AM',
      '10:30 AM',
      '11:00 AM',
      '11:30 AM',
      '12:00 PM',
      '12:30 PM',
      '1:00 PM',
      '1:30 PM',
      '5:00 PM',
      '5:30 PM',
      '6:00 PM',
      '6:30 PM',
      '7:00 PM',
      '7:30 PM'
    )
  ),
  notes text,
  doctor_name text NOT NULL DEFAULT 'Dr. Sarika Adari',
  status text NOT NULL DEFAULT 'pending' CHECK (
    status IN (
      'pending',
      'confirmed',
      'rescheduled',
      'cancelled',
      'completed'
    )
  ),
  created_at timestamptz NOT NULL DEFAULT now(),
  updated_at timestamptz NOT NULL DEFAULT now()
);

CREATE TRIGGER set_appointments_updated_at
  BEFORE UPDATE ON public.appointments
  FOR EACH ROW
  EXECUTE FUNCTION public.set_updated_at();

-- ============================================================================
-- 4. Indexes & Confirmed-Slot Uniqueness
-- ============================================================================
CREATE INDEX idx_appointments_user_id
  ON public.appointments USING btree (user_id);

CREATE INDEX idx_appointments_preferred_date_time
  ON public.appointments USING btree (preferred_date, preferred_time);

CREATE INDEX idx_appointments_status
  ON public.appointments USING btree (status);

-- Allow multiple pending requests for a slot, but at most ONE confirmed booking
CREATE UNIQUE INDEX idx_appointments_confirmed_slot_unique
  ON public.appointments (preferred_date, preferred_time)
  WHERE (status = 'confirmed');

-- ============================================================================
-- 5. Row Level Security & Column-Level Data API Privileges
-- ============================================================================
ALTER TABLE public.patients ENABLE ROW LEVEL SECURITY;
ALTER TABLE public.appointments ENABLE ROW LEVEL SECURITY;

-- Block all anonymous and PUBLIC table access at both privilege and RLS layers
REVOKE ALL ON TABLE public.patients FROM anon, PUBLIC;
REVOKE ALL ON TABLE public.appointments FROM anon, PUBLIC;

GRANT ALL ON TABLE public.patients TO service_role;
GRANT ALL ON TABLE public.appointments TO service_role;

-- Patients: authenticated users can read, create, and update only their own profile fields
REVOKE ALL ON TABLE public.patients FROM authenticated;
GRANT SELECT, INSERT ON TABLE public.patients TO authenticated;
GRANT UPDATE (full_name, phone, email) ON TABLE public.patients TO authenticated;

CREATE POLICY "patients_select_own"
  ON public.patients
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "patients_insert_own"
  ON public.patients
  FOR INSERT
  TO authenticated
  WITH CHECK ((select auth.uid()) = user_id);

CREATE POLICY "patients_update_own"
  ON public.patients
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id)
  WITH CHECK ((select auth.uid()) = user_id);

-- Appointments: authenticated users can view only their own appointments and
-- cancel only their own pending appointments; column-level GRANT restricts
-- updates strictly to status (blocking edits to user_id, treatment, date, time, etc.)
REVOKE ALL ON TABLE public.appointments FROM authenticated;
GRANT SELECT ON TABLE public.appointments TO authenticated;
GRANT UPDATE (status) ON TABLE public.appointments TO authenticated;

CREATE POLICY "appointments_select_own"
  ON public.appointments
  FOR SELECT
  TO authenticated
  USING ((select auth.uid()) = user_id);

CREATE POLICY "appointments_cancel_own_pending"
  ON public.appointments
  FOR UPDATE
  TO authenticated
  USING ((select auth.uid()) = user_id AND status = 'pending')
  WITH CHECK ((select auth.uid()) = user_id AND status = 'cancelled');

-- Note: New appointment submissions are inserted strictly by the server API
-- route using the server-only service_role / SUPABASE_SECRET_KEY (which bypasses RLS).

-- ============================================================================
-- Reversible Rollback Reference (do not execute during forward migration):
-- DROP TRIGGER IF EXISTS set_appointments_updated_at ON public.appointments;
-- DROP TABLE IF EXISTS public.appointments;
-- DROP TRIGGER IF EXISTS set_patients_updated_at ON public.patients;
-- DROP TABLE IF EXISTS public.patients;
-- DROP FUNCTION IF EXISTS public.set_updated_at();
-- ============================================================================
