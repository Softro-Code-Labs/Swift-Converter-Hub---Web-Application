-- Run once in the Supabase SQL editor. Only the server secret can access bookings.
create table if not exists public.sponsor_bookings (
  id text primary key,
  booking jsonb not null check (booking->>'id' = id),
  created_at timestamptz not null default now()
);
alter table public.sponsor_bookings enable row level security;
revoke all on public.sponsor_bookings from public, anon, authenticated;
grant select,insert,update,delete on public.sponsor_bookings to service_role;

insert into storage.buckets (id,name,public,file_size_limit,allowed_mime_types)
values ('sponsor-art','sponsor-art',true,2097152,array['image/jpeg','image/png','image/webp'])
on conflict (id) do nothing;
