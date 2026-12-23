create schema if not exists tabby_private;
revoke all on schema tabby_private from public, anon, authenticated;
grant usage on schema tabby_private to authenticated;

create table tabby_private.legacy_receipt_readers (
  email text primary key
);
alter table tabby_private.legacy_receipt_readers enable row level security;
revoke all on tabby_private.legacy_receipt_readers from public, anon, authenticated;

create function tabby_private.receipt_access(object_name text, upload boolean)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  with viewer as (
    select lower(coalesce((select auth.jwt()) ->> 'email', '')) as email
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
revoke all on function tabby_private.receipt_access(text, boolean) from public, anon, authenticated;
grant execute on function tabby_private.receipt_access(text, boolean) to authenticated;

create policy tabby_receipt_upload on storage.objects
  for insert to authenticated
  with check (bucket_id = 'tabby-receipts' and tabby_private.receipt_access(name, true));
create policy tabby_receipt_read on storage.objects
  for select to authenticated
  using (bucket_id = 'tabby-receipts' and (
    owner_id = (select auth.uid())::text or tabby_private.receipt_access(name, false)
  ));
create policy tabby_receipt_delete on storage.objects
  for delete to authenticated
  using (bucket_id = 'tabby-receipts' and
    owner_id = (select auth.uid())::text);
