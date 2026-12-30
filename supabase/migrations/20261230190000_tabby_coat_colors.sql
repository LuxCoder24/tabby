begin;

-- Each person's cat colors, stored as color names. Null means "not chosen yet".
alter table public.ot_users
  add column tabby_face text check (tabby_face ~ '^[a-z]{1,20}$'),
  add column tabby_ears text check (tabby_ears ~ '^[a-z]{1,20}$');

-- The Worker may change these two columns only. Names and emails stay read-only.
grant update (tabby_face, tabby_ears) on public.ot_users to tabby_app;
create policy tabby_worker_coat on public.ot_users
  for update to tabby_app using (true) with check (true);

commit;
