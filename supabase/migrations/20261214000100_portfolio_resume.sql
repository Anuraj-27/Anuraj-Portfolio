begin;

create table public.resume_settings (
  id smallint primary key check (id = 1),
  file_path text unique check (file_path ~ '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}\.pdf$'),
  updated_at timestamptz
);

insert into public.resume_settings (id) values (1);

alter table public.resume_settings enable row level security;
revoke all on public.resume_settings from public, anon, authenticated;
grant select on public.resume_settings to anon, authenticated;
grant update (file_path) on public.resume_settings to authenticated;

create policy "Read the published resume" on public.resume_settings
for select to anon, authenticated using (true);

create policy "Portfolio admins publish the resume" on public.resume_settings
for update to authenticated
using ((select public.is_portfolio_admin()))
with check ((select public.is_portfolio_admin()));

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('resume-files', 'resume-files', false, 5242880, array['application/pdf']);

create function portfolio_private.check_resume_upload()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.file_path is not null and not exists (
    select 1 from storage.objects where bucket_id = 'resume-files' and name = new.file_path
  ) then
    raise exception 'Upload the resume before publishing it' using errcode = '23503';
  end if;

  new.updated_at = now();
  return new;
end;
$$;

create trigger resume_upload_check before update of file_path on public.resume_settings
for each row execute function portfolio_private.check_resume_upload();

create policy "Read the currently published resume file" on storage.objects for select to anon, authenticated
using (
  bucket_id = 'resume-files' and exists (
    select 1 from public.resume_settings where file_path = storage.objects.name
  )
);

create policy "Portfolio admins read resume uploads" on storage.objects for select to authenticated
using (bucket_id = 'resume-files' and (select public.is_portfolio_admin()));

create policy "Portfolio admins upload resume files" on storage.objects for insert to authenticated
with check (
  bucket_id = 'resume-files'
  and name ~ '^[a-f0-9]{8}(-[a-f0-9]{4}){3}-[a-f0-9]{12}\.pdf$'
  and (select public.is_portfolio_admin())
);

create policy "Portfolio admins remove inactive resume files" on storage.objects for delete to authenticated
using (
  bucket_id = 'resume-files'
  and (select public.is_portfolio_admin())
  and not exists (select 1 from public.resume_settings where file_path = storage.objects.name)
);

commit;
