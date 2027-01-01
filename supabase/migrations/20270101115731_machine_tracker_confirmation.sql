alter table public.machine_tracker_interest
  add column confirmation_status text not null default 'pending' check (confirmation_status in ('pending','sending','accepted','failed','unknown')),
  add column confirmation_attempts integer not null default 0,
  add column confirmation_message_id text,
  add column confirmation_updated_at timestamptz,
  add column confirmation_error text;