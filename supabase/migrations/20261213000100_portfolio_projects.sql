begin;

create schema if not exists portfolio_private;
revoke all on schema portfolio_private from public, anon, authenticated;

create table portfolio_private.admins (
  user_id uuid primary key references auth.users(id) on delete cascade
);

create function public.is_portfolio_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from portfolio_private.admins
    where user_id = (select auth.uid())
  );
$$;

revoke all on function public.is_portfolio_admin() from public, anon;
grant execute on function public.is_portfolio_admin() to authenticated;

create table public.projects (
  id uuid primary key default gen_random_uuid(),
  title text not null check (char_length(btrim(title)) between 1 and 120),
  slug text not null unique check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$'),
  category text not null check (char_length(btrim(category)) between 1 and 60),
  description text not null check (char_length(btrim(description)) between 1 and 2000),
  technologies text[] not null default '{}',
  image_url text check (image_url ~* '^https?://'),
  image_path text unique check (image_path ~ '^[a-f0-9-]+\.(jpg|png|webp)$'),
  image_alt text not null default '' check (char_length(image_alt) <= 180),
  repository_url text check (repository_url ~* '^https?://'),
  live_url text check (live_url ~* '^https?://'),
  is_featured boolean not null default false,
  is_published boolean not null default false,
  display_order integer not null default 1 check (display_order >= 0),
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  check (image_url is null or image_path is null)
);

create index projects_order_idx on public.projects (display_order, created_at, id);
alter table public.projects enable row level security;
revoke all on public.projects from public, anon, authenticated;
grant select on public.projects to anon;
grant select, insert, update, delete on public.projects to authenticated;

create policy "Read published projects"
on public.projects for select to anon, authenticated
using (is_published);

create policy "Portfolio admins manage projects"
on public.projects for all to authenticated
using ((select public.is_portfolio_admin()))
with check ((select public.is_portfolio_admin()));

create function portfolio_private.touch_project()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

create trigger projects_touch before update on public.projects
for each row execute function portfolio_private.touch_project();

create function public.move_portfolio_project(project_id uuid, direction integer)
returns void
language plpgsql
set search_path = ''
as $$
declare
  project_ids uuid[];
  source_index integer;
  target_index integer;
  neighbor_id uuid;
begin
  if not public.is_portfolio_admin() then
    raise exception 'Portfolio admin access required' using errcode = '42501';
  end if;

  if direction is null or direction not in (-1, 1) then
    raise exception 'Invalid direction';
  end if;

  lock table public.projects in share row exclusive mode;
  select array_agg(id order by display_order, created_at, id) into project_ids from public.projects;
  source_index := array_position(project_ids, project_id);
  target_index := source_index + direction;

  if source_index is null or target_index < 1 or target_index > cardinality(project_ids) then
    return;
  end if;

  neighbor_id := project_ids[target_index];
  project_ids[target_index] := project_id;
  project_ids[source_index] := neighbor_id;

  update public.projects as project
  set display_order = ordered.position::integer
  from unnest(project_ids) with ordinality as ordered(id, position)
  where project.id = ordered.id and project.display_order <> ordered.position;
end;
$$;

revoke all on function public.move_portfolio_project(uuid, integer) from public, anon;
grant execute on function public.move_portfolio_project(uuid, integer) to authenticated;

insert into storage.buckets (id, name, public, file_size_limit, allowed_mime_types)
values ('project-images', 'project-images', false, 5242880, array['image/jpeg', 'image/png', 'image/webp']);

create policy "Read published project images"
on storage.objects for select to anon, authenticated
using (
  bucket_id = 'project-images' and exists (
    select 1 from public.projects as project
    where project.image_path = storage.objects.name and project.is_published
  )
);

create policy "Portfolio admins read project images"
on storage.objects for select to authenticated
using (bucket_id = 'project-images' and (select public.is_portfolio_admin()));

create policy "Portfolio admins upload project images"
on storage.objects for insert to authenticated
with check (bucket_id = 'project-images' and (select public.is_portfolio_admin()));

create policy "Portfolio admins remove unreferenced project images"
on storage.objects for delete to authenticated
using (
  bucket_id = 'project-images' and (select public.is_portfolio_admin()) and not exists (
    select 1 from public.projects as project where project.image_path = storage.objects.name
  )
);

commit;
