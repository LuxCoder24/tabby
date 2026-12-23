begin;

create table public.ledger_entries (
  id text primary key,
  type text not null check (type in ('expense', 'settlement')),
  description text not null,
  amount_cents integer not null check (amount_cents > 0),
  paid_by text not null check (paid_by in ('nathan', 'josh')),
  nathan_paid_cents integer not null default 0,
  josh_paid_cents integer not null default 0,
  nathan_share_cents integer not null default 0,
  josh_share_cents integer not null default 0,
  balance_delta_cents integer not null,
  category text not null default 'other',
  note text,
  expense_date text not null,
  receipt_key text,
  receipt_name text,
  receipt_type text,
  created_by_user_id text not null,
  created_by_email text not null,
  created_at text not null
);
create index ledger_entries_date on public.ledger_entries (expense_date desc, created_at desc);

create table public.ot_users (
  email text primary key,
  name text not null
);
create table public.ot_friends (
  a text not null,
  b text not null,
  primary key (a, b)
);
create table public.ot_invites (
  token text primary key,
  owner text not null,
  created_at bigint not null,
  used_by text
);
create table public.ot_transactions (
  id text primary key,
  kind text not null check (kind in ('expense', 'settlement')),
  description text not null,
  cents integer not null check (cents > 0),
  payer text not null,
  receiver text,
  participants text not null,
  shares text not null,
  date text not null,
  creator text not null,
  created_at text not null
);
create index ot_transactions_date on public.ot_transactions (date desc, created_at desc);

create table public.ot_extra (
  id text primary key references public.ot_transactions (id) on delete cascade,
  paid text,
  note text,
  receipt_key text,
  receipt_name text,
  receipt_type text
);

-- Tabby applies participant authorization on the server. Browser credentials
-- may authenticate a user but have no direct access to any tab or receipt.
alter table public.ledger_entries enable row level security;
alter table public.ot_users enable row level security;
alter table public.ot_friends enable row level security;
alter table public.ot_invites enable row level security;
alter table public.ot_transactions enable row level security;
alter table public.ot_extra enable row level security;

revoke all on public.ledger_entries, public.ot_users, public.ot_friends,
  public.ot_invites, public.ot_transactions, public.ot_extra from public, anon, authenticated;
grant select, insert, update, delete on public.ledger_entries, public.ot_users,
  public.ot_friends, public.ot_invites, public.ot_transactions, public.ot_extra to service_role;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('tabby-receipts', 'tabby-receipts', false, 8388608,
  array['image/jpeg', 'image/png', 'image/webp', 'application/pdf'])
on conflict (id) do nothing;

commit;
