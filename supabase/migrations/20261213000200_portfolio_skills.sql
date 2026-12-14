begin;

create table public.skill_sections (
  id uuid primary key default gen_random_uuid(),
  name text not null check (char_length(name) <= 100 and name ~ '[^[:space:]]'),
  display_order integer not null default 0 check (display_order >= 0)
);

create table public.skills (
  id uuid primary key default gen_random_uuid(),
  section_id uuid not null references public.skill_sections(id) on delete cascade,
  name text not null check (char_length(name) <= 100 and name ~ '[^[:space:]]'),
  icon text check (icon ~ '^[a-z0-9]{1,40}$'),
  display_order integer not null default 0 check (display_order >= 0)
);

create unique index skills_name_per_section_idx
  on public.skills (section_id, lower(regexp_replace(name, '[[:space:]]+', '', 'g')));
create index skill_sections_display_idx on public.skill_sections (display_order, id);
create index skills_display_idx on public.skills (section_id, display_order, id);

alter table public.skill_sections enable row level security;
alter table public.skills enable row level security;
revoke all on public.skill_sections, public.skills from public, anon, authenticated;
grant select on public.skill_sections, public.skills to anon;
grant select, insert, update, delete on public.skill_sections, public.skills to authenticated;

create policy "Read skill sections" on public.skill_sections for select to anon, authenticated using (true);
create policy "Read skills" on public.skills for select to anon, authenticated using (true);

create policy "Portfolio admins manage skill sections" on public.skill_sections for all to authenticated
using ((select public.is_portfolio_admin())) with check ((select public.is_portfolio_admin()));

create policy "Portfolio admins manage skills" on public.skills for all to authenticated
using ((select public.is_portfolio_admin())) with check ((select public.is_portfolio_admin()));

create function public.delete_skill_section(target_section_id uuid, expected_skill_count integer)
returns void
language plpgsql
set search_path = ''
as $$
declare
  actual_skill_count integer;
begin
  if not public.is_portfolio_admin() then
    raise exception 'Portfolio admin access required' using errcode = '42501';
  end if;

  perform 1 from public.skill_sections where id = target_section_id for update;
  if not found then
    raise exception 'Section no longer exists' using errcode = 'P0002';
  end if;

  select count(*) into actual_skill_count from (
    select id from public.skills where section_id = target_section_id order by id for update
  ) as locked_skills;

  if actual_skill_count is distinct from expected_skill_count then
    raise exception 'The number of skills in this section has changed' using errcode = 'P0001';
  end if;

  delete from public.skill_sections where id = target_section_id;
end;
$$;

revoke all on function public.delete_skill_section(uuid, integer) from public, anon;
grant execute on function public.delete_skill_section(uuid, integer) to authenticated;

with sections as (
  insert into public.skill_sections (name, display_order) values
    ('Backend Engineering', 1),
    ('Frontend Development', 2),
    ('AI & LLM Applications', 3),
    ('Databases & Storage', 4),
    ('Testing & API Validation', 5),
    ('Tools & Cloud', 6)
  returning id, display_order
)
insert into public.skills (section_id, name, icon, display_order)
select sections.id, seed.name, seed.icon, seed.skill_order
from (values
  (1, 'FastAPI', 'fastapi', 1),
  (1, 'Node.js', 'nodedotjs', 2),
  (1, 'Express.js', 'express', 3),
  (1, 'Python', 'python', 4),
  (1, 'REST APIs', null, 5),
  (1, 'Pydantic', 'pydantic', 6),
  (2, 'React', 'react', 1),
  (2, 'Tailwind CSS', 'tailwindcss', 2),
  (3, 'RAG', null, 1),
  (3, 'LangChain', 'langchain', 2),
  (3, 'LlamaIndex', 'llamaindex', 3),
  (3, 'Gemini API', 'googlegemini', 4),
  (3, 'Prompt Engineering', null, 5),
  (3, 'Semantic Search', null, 6),
  (4, 'PostgreSQL', 'postgresql', 1),
  (4, 'SQL', null, 2),
  (4, 'SQLAlchemy', 'sqlalchemy', 3),
  (4, 'Alembic', null, 4),
  (4, 'ChromaDB', 'chromadb', 5),
  (5, 'Playwright', 'playwright', 1),
  (5, 'Postman', 'postman', 2),
  (6, 'Git', 'git', 1),
  (6, 'GitHub', 'github', 2),
  (6, 'Docker', 'docker', 3)
) as seed (section_order, name, icon, skill_order)
join sections on sections.display_order = seed.section_order;

commit;
