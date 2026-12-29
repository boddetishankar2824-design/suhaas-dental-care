-- Step 3: Automated Appointment Email Notifications
-- Adds concurrency-safe lease (claimed_at) and provider-acceptance (sent_at)
-- timestamps to public.appointments so concurrent runs never double-send and
-- crashed/expired in-flight claims recover safely on retry.

alter table public.appointments
  add column if not exists booking_received_email_claimed_at timestamptz null,
  add column if not exists booking_received_email_sent_at timestamptz null,
  add column if not exists confirmation_email_claimed_at timestamptz null,
  add column if not exists confirmation_email_sent_at timestamptz null,
  add column if not exists reminder_24h_email_claimed_at timestamptz null,
  add column if not exists reminder_24h_email_sent_at timestamptz null,
  add column if not exists cancellation_email_claimed_at timestamptz null,
  add column if not exists cancellation_email_sent_at timestamptz null;

-- Fast partial index for hourly 24-hour reminder eligibility scans.
create index if not exists idx_appointments_confirmed_reminder_pending
  on public.appointments (preferred_date, preferred_time)
  where status = 'confirmed'
    and reminder_24h_email_sent_at is null
    and email is not null;

-- Fast partial index for hourly pending booking-received retry scans (oldest first).
create index if not exists idx_appointments_pending_booking_email
  on public.appointments (created_at)
  where status = 'pending'
    and booking_received_email_sent_at is null
    and email is not null;
