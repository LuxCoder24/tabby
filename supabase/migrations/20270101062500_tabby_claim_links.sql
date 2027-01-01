begin;

-- A claim link is an invite that hands an existing person's history to whoever
-- accepts it. `claims` is the email that history is stored under, and `used_by`
-- is the email the person signs in with. No ledger row is rewritten.
-- The app never sets `claims`; a claim link is made by the database owner.
alter table public.ot_invites
  add column claims text check (claims = lower(btrim(claims)) and claims <> '');

-- Same receipt rules as before, applied to the person the login stands for.
create or replace function tabby_private.receipt_access(object_name text, upload boolean)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  with viewer as (
    select coalesce(
      (select i.claims from public.ot_invites i where i.claims is not null and i.used_by = login.email limit 1),
      login.email
    ) as email
    from (select lower(coalesce((select auth.jwt()) ->> 'email', '')) as email) login
    where (select auth.uid()) is not null and cardinality(string_to_array(object_name, '/')) = 3
  )
  select exists (
    select 1 from viewer
    where viewer.email <> '' and (
      (
        upload and split_part(object_name, '/', 1) in ('shared', 'receipts') and (
          exists (select 1 from public.ot_users where email = viewer.email)
          or exists (select 1 from tabby_private.legacy_receipt_readers where email = viewer.email)
        )
      )
      or (
        not upload and (
          exists (
            select 1
            from public.ot_extra e
            join public.ot_transactions t on t.id = e.id
            where e.receipt_key = object_name
              and t.participants::jsonb ? viewer.email
          )
          or (
            exists (select 1 from tabby_private.legacy_receipt_readers where email = viewer.email)
            and exists (select 1 from public.ledger_entries where receipt_key = object_name)
          )
        )
      )
    )
  )
$$;

commit;
