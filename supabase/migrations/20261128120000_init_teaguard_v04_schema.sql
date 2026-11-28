-- TeaGuard v0.4 Initial Schema & RLS Migration
-- Project: lxmomkjpyscfyzzintey (ap-southeast-1)

create extension if not exists vector with schema extensions;
create schema if not exists private;

create type public.user_role as enum ('farmer', 'expert', 'chief_reviewer', 'admin');
create type public.media_bucket_scope as enum ('private_user', 'public_edu');
create type public.media_kind as enum ('image', 'video', 'audio');
create type public.ticket_status as enum ('pending', 'replied', 'closed');
create type public.candidate_type as enum ('vision_hard_case', 'new_rag_qa');
create type public.candidate_review_status as enum ('pending_review', 'published', 'archived');

create table public.users (
  id uuid primary key references auth.users(id) on delete cascade,
  phone varchar(20) unique,
  wechat_openid varchar(64) unique,
  nickname varchar(50) not null,
  role public.user_role not null default 'farmer',
  expert_title varchar(80),
  default_region_code varchar(20) default 'sanjiang',
  created_at timestamptz not null default now()
);

create table public.tea_plots (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  name varchar(80) not null,
  region_code varchar(20) not null,
  lat numeric(9,6),
  lng numeric(9,6),
  altitude_m int,
  area_mu varchar(30),
  terrain_note text,
  is_organic_certified boolean not null default false,
  is_default boolean not null default false,
  created_at timestamptz not null default now()
);
create index tea_plots_user_id_idx on public.tea_plots (user_id);

create table public.pest_catalog (
  id varchar(40) primary key,
  name varchar(60) not null,
  aliases text[] not null default '{}',
  category varchar(20) not null check (category in ('pest', 'disease')),
  seasons text[] not null default '{}',
  early_spring_high boolean not null default false,
  peak_months varchar(60) not null,
  distribution varchar(120),
  harm_parts varchar(120),
  one_line_feature text not null,
  accent_color varchar(20) not null default '#2D5A27',
  image_url text,
  symptoms jsonb not null default '[]'::jsonb,
  control_plan jsonb not null default '{}'::jsonb,
  version int not null default 1,
  updated_at timestamptz not null default now()
);

create table public.pest_relations (
  id uuid primary key default gen_random_uuid(),
  source_pest_id varchar(40) not null references public.pest_catalog(id) on delete cascade,
  relation_type varchar(20) not null check (relation_type in ('易混淆', '易诱发', '常伴发')),
  target_pest_id varchar(40) references public.pest_catalog(id) on delete set null,
  target_name varchar(60) not null,
  explanation text not null
);
create index pest_relations_source_pest_id_idx on public.pest_relations (source_pest_id);
create index pest_relations_target_pest_id_idx on public.pest_relations (target_pest_id);

create table public.video_tutorials (
  id varchar(40) primary key,
  pest_id varchar(40) references public.pest_catalog(id) on delete set null,
  category varchar(20) not null check (category in ('identify', 'control', 'safety', 'guide')),
  category_label varchar(30) not null,
  title varchar(120) not null,
  poster_url text not null,
  video_url text,
  duration_str varchar(16) not null,
  speaker varchar(80) not null,
  summary text not null,
  captions jsonb not null default '[]'::jsonb,
  narration_script text not null,
  created_at timestamptz not null default now()
);
create index video_tutorials_pest_id_idx on public.video_tutorials (pest_id);

create table public.rag_knowledge_chunks (
  id uuid primary key default gen_random_uuid(),
  source_type varchar(30) not null check (source_type in ('pest_graph', 'policy_rule', 'video_caption', 'approved_expert_qa')),
  ref_id varchar(60),
  title varchar(140) not null,
  content_text text not null,
  related_pest_id varchar(40) references public.pest_catalog(id) on delete set null,
  recommended_video_id varchar(40) references public.video_tutorials(id) on delete set null,
  embedding extensions.vector(768),
  is_active boolean not null default true,
  created_at timestamptz not null default now()
);
create index rag_chunks_related_pest_id_idx on public.rag_knowledge_chunks (related_pest_id);
create index rag_chunks_recommended_video_id_idx on public.rag_knowledge_chunks (recommended_video_id);
create index rag_chunks_active_idx on public.rag_knowledge_chunks (is_active) where is_active = true;

create table public.media_assets (
  id uuid primary key default gen_random_uuid(),
  uploader_id uuid not null references public.users(id) on delete cascade,
  bucket_scope public.media_bucket_scope not null default 'private_user',
  media_type public.media_kind not null,
  storage_key text not null,
  public_url text,
  duration_sec int,
  exif_meta jsonb,
  created_at timestamptz not null default now()
);
create index media_assets_uploader_id_idx on public.media_assets (uploader_id);

create table public.diagnosis_sessions (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  plot_id uuid references public.tea_plots(id) on delete set null,
  plot_name varchar(80),
  media_ids uuid[] not null default '{}',
  primary_image_url text,
  asr_transcript text,
  env_snapshot jsonb not null,
  ai_vision_output jsonb not null,
  harvest_window varchar(20),
  harvest_label varchar(40),
  confirmed_pest_id varchar(40) references public.pest_catalog(id) on delete set null,
  confirmed_name varchar(80) not null,
  phi_guardrail_hit boolean not null default false,
  rain_guardrail_hit boolean not null default false,
  guardrail_tags jsonb not null default '[]'::jsonb,
  report_snapshot jsonb not null,
  is_adopted boolean not null default false,
  created_at timestamptz not null default now()
);
create index diagnosis_sessions_user_created_idx on public.diagnosis_sessions (user_id, created_at desc);
create index diagnosis_sessions_plot_id_idx on public.diagnosis_sessions (plot_id);
create index diagnosis_sessions_confirmed_pest_id_idx on public.diagnosis_sessions (confirmed_pest_id);

create table public.consult_conversations (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references public.users(id) on delete cascade,
  source_session_id uuid references public.diagnosis_sessions(id) on delete set null,
  source_label varchar(80),
  created_at timestamptz not null default now()
);
create index consult_conversations_user_id_idx on public.consult_conversations (user_id, created_at desc);
create index consult_conversations_source_session_id_idx on public.consult_conversations (source_session_id);

create table public.consult_messages (
  id uuid primary key default gen_random_uuid(),
  conversation_id uuid not null references public.consult_conversations(id) on delete cascade,
  user_id uuid not null references public.users(id) on delete cascade,
  sender_role varchar(20) not null check (sender_role in ('farmer', 'rag', 'expert', 'system')),
  sender_name varchar(60) not null,
  content_text text not null,
  media_url text,
  rag_trace jsonb,
  created_at timestamptz not null default now()
);
create index consult_messages_conversation_id_idx on public.consult_messages (conversation_id, created_at asc);
create index consult_messages_user_id_idx on public.consult_messages (user_id);

create table public.expert_tickets (
  id uuid primary key default gen_random_uuid(),
  ticket_no varchar(32) not null unique,
  farmer_id uuid not null references public.users(id) on delete cascade,
  session_id uuid references public.diagnosis_sessions(id) on delete set null,
  conversation_id uuid references public.consult_conversations(id) on delete set null,
  region_label varchar(60) not null,
  plot_name varchar(80) not null,
  is_organic_plot boolean not null default false,
  harvest_label varchar(40),
  weather_note text not null,
  question_text text not null,
  media_image_url text,
  media_video_url text,
  ai_top1_pest_id varchar(40),
  ai_visual_tags text[] not null default '{}',
  status public.ticket_status not null default 'pending',
  expert_id uuid references public.users(id) on delete set null,
  expert_name varchar(60),
  expert_title varchar(80),
  expert_pest_id varchar(40) references public.pest_catalog(id) on delete set null,
  diagnosis_conclusion varchar(140),
  is_ai_overridden boolean not null default false,
  reply_text text,
  reply_audio_id uuid references public.media_assets(id) on delete set null,
  attached_video_id varchar(40) references public.video_tutorials(id) on delete set null,
  speech_script text,
  created_at timestamptz not null default now(),
  replied_at timestamptz
);
create index expert_tickets_farmer_created_idx on public.expert_tickets (farmer_id, created_at desc);
create index expert_tickets_status_created_idx on public.expert_tickets (status, created_at desc);
create index expert_tickets_session_id_idx on public.expert_tickets (session_id);
create index expert_tickets_conversation_id_idx on public.expert_tickets (conversation_id);
create index expert_tickets_expert_id_idx on public.expert_tickets (expert_id);
create index expert_tickets_expert_pest_id_idx on public.expert_tickets (expert_pest_id);
create index expert_tickets_reply_audio_id_idx on public.expert_tickets (reply_audio_id);
create index expert_tickets_attached_video_id_idx on public.expert_tickets (attached_video_id);

create table public.knowledge_candidates (
  id uuid primary key default gen_random_uuid(),
  source_ticket_id uuid not null references public.expert_tickets(id) on delete cascade,
  candidate_type public.candidate_type not null,
  draft_question text not null,
  draft_answer text not null,
  proposed_pest_id varchar(40) references public.pest_catalog(id) on delete set null,
  recommended_video_id varchar(40) references public.video_tutorials(id) on delete set null,
  draft_payload jsonb not null default '{}'::jsonb,
  phi_compliance_warn boolean not null default false,
  review_status public.candidate_review_status not null default 'pending_review',
  reviewer_id uuid references public.users(id) on delete set null,
  review_note text,
  published_chunk_id uuid references public.rag_knowledge_chunks(id) on delete set null,
  created_at timestamptz not null default now(),
  reviewed_at timestamptz
);
create index knowledge_candidates_status_idx on public.knowledge_candidates (review_status, created_at desc);
create index knowledge_candidates_source_ticket_id_idx on public.knowledge_candidates (source_ticket_id);
create index knowledge_candidates_proposed_pest_id_idx on public.knowledge_candidates (proposed_pest_id);
create index knowledge_candidates_recommended_video_id_idx on public.knowledge_candidates (recommended_video_id);
create index knowledge_candidates_reviewer_id_idx on public.knowledge_candidates (reviewer_id);
create index knowledge_candidates_published_chunk_id_idx on public.knowledge_candidates (published_chunk_id);

-- 7. Private Security Helpers & Auth Sync Triggers
create or replace function private.current_user_role()
returns public.user_role
language sql
stable
security definer
set search_path = ''
as $$
  select role from public.users where id = (select auth.uid());
$$;

revoke all on schema private from public, anon;
grant usage on schema private to authenticated;
revoke all on function private.current_user_role() from public, anon;
grant execute on function private.current_user_role() to authenticated;

create or replace function private.handle_before_auth_user_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email like '%@auth.teaguard.internal' and new.email_confirmed_at is null then
    new.email_confirmed_at := now();
  end if;
  return new;
end;
$$;
revoke all on function private.handle_before_auth_user_insert() from public, anon, authenticated;

create trigger on_auth_user_before_insert
  before insert on auth.users
  for each row execute function private.handle_before_auth_user_insert();

create or replace function private.handle_after_auth_user_insert()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v_phone varchar(20);
  v_role public.user_role := 'farmer';
  v_nick varchar(50);
  v_title varchar(80) := null;
begin
  v_phone := coalesce(
    new.phone,
    new.raw_user_meta_data->>'phone_number',
    case
      when new.email like 'p_%@auth.teaguard.internal'
      then replace(split_part(new.email, '@', 1), 'p_', '')
      else null
    end
  );

  if v_phone = '13900000001' then
    v_role := 'expert';
    v_nick := '韦高级农艺师';
    v_title := '三江县农技站 · 高级农艺师';
  elsif v_phone = '13900000002' then
    v_role := 'chief_reviewer';
    v_nick := '陆首席植保专家';
    v_title := '省级茶叶植保主审专家';
  else
    v_role := 'farmer';
    v_nick := coalesce(
      nullif(new.raw_user_meta_data->>'nickname', ''),
      '茶农_' || coalesce(right(v_phone, 4), left(new.id::text, 4))
    );
  end if;

  insert into public.users (id, phone, nickname, role, expert_title)
  values (new.id, v_phone, v_nick, v_role, v_title)
  on conflict (id) do nothing;

  return new;
end;
$$;
revoke all on function private.handle_after_auth_user_insert() from public, anon, authenticated;

create trigger on_auth_user_after_insert
  after insert on auth.users
  for each row execute function private.handle_after_auth_user_insert();

-- 8. Row Level Security & Grants
grant usage on schema public to anon, authenticated;
grant select on public.pest_catalog, public.pest_relations, public.video_tutorials, public.rag_knowledge_chunks to anon, authenticated;
grant select, insert, update, delete on public.users, public.tea_plots, public.media_assets, public.diagnosis_sessions, public.consult_conversations, public.consult_messages, public.expert_tickets, public.knowledge_candidates to authenticated;
grant insert, update on public.rag_knowledge_chunks to authenticated;

alter table public.users enable row level security;
alter table public.tea_plots enable row level security;
alter table public.media_assets enable row level security;
alter table public.pest_catalog enable row level security;
alter table public.pest_relations enable row level security;
alter table public.video_tutorials enable row level security;
alter table public.rag_knowledge_chunks enable row level security;
alter table public.diagnosis_sessions enable row level security;
alter table public.consult_conversations enable row level security;
alter table public.consult_messages enable row level security;
alter table public.expert_tickets enable row level security;
alter table public.knowledge_candidates enable row level security;

create policy "pest_catalog_public_read" on public.pest_catalog for select to anon, authenticated using (true);
create policy "pest_relations_public_read" on public.pest_relations for select to anon, authenticated using (true);
create policy "video_tutorials_public_read" on public.video_tutorials for select to anon, authenticated using (true);
create policy "rag_chunks_public_read" on public.rag_knowledge_chunks for select to anon, authenticated using (is_active = true or (select private.current_user_role()) in ('chief_reviewer', 'admin'));
create policy "rag_chunks_reviewer_insert" on public.rag_knowledge_chunks for insert to authenticated with check ((select private.current_user_role()) in ('chief_reviewer', 'admin'));
create policy "rag_chunks_reviewer_update" on public.rag_knowledge_chunks for update to authenticated using ((select private.current_user_role()) in ('chief_reviewer', 'admin')) with check ((select private.current_user_role()) in ('chief_reviewer', 'admin'));

create policy "users_select_own_or_staff" on public.users for select to authenticated using (id = (select auth.uid()) or (select private.current_user_role()) in ('expert', 'chief_reviewer', 'admin'));
create policy "users_update_own_safe_fields" on public.users for update to authenticated using (id = (select auth.uid())) with check (id = (select auth.uid()) and role = (select private.current_user_role()));

create policy "tea_plots_select" on public.tea_plots for select to authenticated using (user_id = (select auth.uid()) or (select private.current_user_role()) in ('expert', 'chief_reviewer', 'admin'));
create policy "tea_plots_insert" on public.tea_plots for insert to authenticated with check (user_id = (select auth.uid()));
create policy "tea_plots_update" on public.tea_plots for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
create policy "tea_plots_delete" on public.tea_plots for delete to authenticated using (user_id = (select auth.uid()));

create policy "media_assets_select" on public.media_assets for select to authenticated using (uploader_id = (select auth.uid()) or (select private.current_user_role()) in ('expert', 'chief_reviewer', 'admin'));
create policy "media_assets_insert" on public.media_assets for insert to authenticated with check (uploader_id = (select auth.uid()));

create policy "diagnosis_sessions_select" on public.diagnosis_sessions for select to authenticated using (user_id = (select auth.uid()) or (select private.current_user_role()) in ('expert', 'chief_reviewer', 'admin'));
create policy "diagnosis_sessions_insert" on public.diagnosis_sessions for insert to authenticated with check (user_id = (select auth.uid()));
create policy "diagnosis_sessions_update" on public.diagnosis_sessions for update to authenticated using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

create policy "consult_conversations_select" on public.consult_conversations for select to authenticated using (user_id = (select auth.uid()) or (select private.current_user_role()) in ('expert', 'chief_reviewer', 'admin'));
create policy "consult_conversations_insert" on public.consult_conversations for insert to authenticated with check (user_id = (select auth.uid()));
create policy "consult_messages_select" on public.consult_messages for select to authenticated using (user_id = (select auth.uid()) or (select private.current_user_role()) in ('expert', 'chief_reviewer', 'admin'));
create policy "consult_messages_insert" on public.consult_messages for insert to authenticated with check (user_id = (select auth.uid()) or (select private.current_user_role()) in ('expert', 'chief_reviewer', 'admin'));

create policy "expert_tickets_select" on public.expert_tickets for select to authenticated using (farmer_id = (select auth.uid()) or (select private.current_user_role()) in ('expert', 'chief_reviewer', 'admin'));
create policy "expert_tickets_farmer_insert" on public.expert_tickets for insert to authenticated with check (farmer_id = (select auth.uid()));
create policy "expert_tickets_staff_update" on public.expert_tickets for update to authenticated using ((select private.current_user_role()) in ('expert', 'chief_reviewer', 'admin')) with check ((select private.current_user_role()) in ('expert', 'chief_reviewer', 'admin'));

create policy "knowledge_candidates_staff_select" on public.knowledge_candidates for select to authenticated using ((select private.current_user_role()) in ('expert', 'chief_reviewer', 'admin'));
create policy "knowledge_candidates_staff_insert" on public.knowledge_candidates for insert to authenticated with check ((select private.current_user_role()) in ('expert', 'chief_reviewer', 'admin'));
create policy "knowledge_candidates_reviewer_update" on public.knowledge_candidates for update to authenticated using ((select private.current_user_role()) in ('chief_reviewer', 'admin')) with check ((select private.current_user_role()) in ('chief_reviewer', 'admin'));

-- 9. Storage Buckets & Object Policies
insert into storage.buckets (id, name, public, file_size_limit)
values
  ('public-edu', 'public-edu', true, 52428800),
  ('private-user', 'private-user', false, 26214400)
on conflict (id) do nothing;

create policy "private_user_upload_own_folder" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'private-user' and (storage.foldername(name))[1] = (select auth.uid()::text));

create policy "private_user_select_own_or_staff" on storage.objects
  for select to authenticated
  using (
    bucket_id = 'private-user'
    and (
      (storage.foldername(name))[1] = (select auth.uid()::text)
      or (select private.current_user_role()) in ('expert', 'chief_reviewer', 'admin')
    )
  );

create policy "private_user_update_own_folder" on storage.objects
  for update to authenticated
  using (bucket_id = 'private-user' and (storage.foldername(name))[1] = (select auth.uid()::text))
  with check (bucket_id = 'private-user' and (storage.foldername(name))[1] = (select auth.uid()::text));
