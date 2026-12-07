-- TeaGuard v0.5: SAG (Structured-Augmented Generation) Rule Tables + LLM Wiki Articles

create table public.pesticide_registry (
  agent_id varchar(50) primary key,
  standard_name varchar(80) not null,
  aliases text[] not null default '{}',
  agent_category varchar(24) not null check (agent_category in ('microbial', 'botanical', 'mineral', 'chemical', 'banned')),
  is_banned_on_tea boolean not null default false,
  ban_reason text,
  phi_days int,
  max_uses_per_season int,
  dilution_ratio varchar(60),
  bucket_15l_ml varchar(60),
  sunlight_sensitive boolean not null default false,
  target_pests text[] not null default '{}',
  application_note text not null,
  standard_ref varchar(120) not null default 'GB 2763 & 农业农村部禁限用农药名录',
  updated_at timestamptz not null default now()
);
create index pesticide_registry_category_idx on public.pesticide_registry (agent_category);
create index pesticide_registry_banned_idx on public.pesticide_registry (is_banned_on_tea);

create table public.agent_incompatibility (
  id uuid primary key default gen_random_uuid(),
  agent_a_id varchar(50) not null references public.pesticide_registry(agent_id) on delete cascade,
  incompatible_target varchar(80) not null,
  risk_level varchar(24) not null check (risk_level in ('strictly_forbidden', 'interval_required')),
  min_interval_days int not null default 0,
  reason text not null
);
create index agent_incompatibility_agent_a_idx on public.agent_incompatibility (agent_a_id);

create table public.wiki_articles (
  slug varchar(60) primary key,
  article_type varchar(24) not null check (article_type in ('pest_wiki', 'disorder_wiki', 'expert_playbook')),
  title varchar(120) not null,
  pest_id varchar(40) references public.pest_catalog(id) on delete set null,
  colloquial_aliases text[] not null default '{}',
  backlinks text[] not null default '{}',
  standard_citation varchar(140) not null,
  expert_source varchar(140) not null,
  recommended_video_id varchar(40) references public.video_tutorials(id) on delete set null,
  summary_tldr text not null,
  standard_section text not null,
  expert_section text not null,
  pitfall_warning text not null,
  version int not null default 1,
  is_active boolean not null default true,
  updated_at timestamptz not null default now()
);
create index wiki_articles_pest_id_idx on public.wiki_articles (pest_id);
create index wiki_articles_recommended_video_id_idx on public.wiki_articles (recommended_video_id);
create index wiki_articles_type_active_idx on public.wiki_articles (article_type, is_active);

grant select on public.pesticide_registry, public.agent_incompatibility, public.wiki_articles to anon, authenticated;
grant insert, update on public.pesticide_registry, public.agent_incompatibility, public.wiki_articles to authenticated;

alter table public.pesticide_registry enable row level security;
alter table public.agent_incompatibility enable row level security;
alter table public.wiki_articles enable row level security;

create policy "pesticide_registry_public_read" on public.pesticide_registry
  for select to anon, authenticated using (true);

create policy "pesticide_registry_reviewer_write" on public.pesticide_registry
  for all to authenticated
  using ((select private.current_user_role()) in ('chief_reviewer', 'admin'))
  with check ((select private.current_user_role()) in ('chief_reviewer', 'admin'));

create policy "agent_incompatibility_public_read" on public.agent_incompatibility
  for select to anon, authenticated using (true);

create policy "agent_incompatibility_reviewer_write" on public.agent_incompatibility
  for all to authenticated
  using ((select private.current_user_role()) in ('chief_reviewer', 'admin'))
  with check ((select private.current_user_role()) in ('chief_reviewer', 'admin'));

create policy "wiki_articles_public_read" on public.wiki_articles
  for select to anon, authenticated
  using (is_active = true or (select private.current_user_role()) in ('chief_reviewer', 'admin'));

create policy "wiki_articles_reviewer_insert" on public.wiki_articles
  for insert to authenticated
  with check ((select private.current_user_role()) in ('chief_reviewer', 'admin'));

create policy "wiki_articles_reviewer_update" on public.wiki_articles
  for update to authenticated
  using ((select private.current_user_role()) in ('chief_reviewer', 'admin'))
  with check ((select private.current_user_role()) in ('chief_reviewer', 'admin'));
