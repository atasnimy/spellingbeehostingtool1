-- SpellMaster Bee Supabase schema
-- Run this in the Supabase SQL Editor after project provisioning.

create type public.app_role as enum ('admin','judge','teacher','parent','student');
create type public.participant_status as enum ('Active','Eliminated','Winner');
create type public.competition_status as enum ('Draft','Upcoming','Active','Paused','Completed');
create type public.difficulty_level as enum ('Easy','Medium','Hard');

create table public.profiles (
  id uuid primary key references auth.users(id) on delete cascade,
  name text not null,
  email text not null,
  role public.app_role not null,
  linked_participant_id text,
  created_at timestamptz not null default now()
);

create table public.participants (
  participant_id text primary key,
  display_name text not null,
  grade text not null,
  status public.participant_status not null default 'Active',
  user_id uuid references auth.users(id)
);

create table public.words (
  word_id text primary key,
  spelling text not null unique,
  grade_level text not null,
  difficulty public.difficulty_level not null,
  definition text,
  example_sentence text,
  pronunciation_metadata text,
  is_practice_word boolean not null default true,
  is_competition_word boolean not null default true,
  is_active boolean not null default true
);

create table public.competitions (
  competition_id text primary key,
  name text not null,
  grade_level text not null,
  description text,
  status public.competition_status not null default 'Draft',
  rules text,
  elimination_policy text,
  max_incorrect_answers integer not null default 1,
  championship_rule text not null,
  current_round integer not null default 1,
  current_participant_index integer not null default 0,
  current_word_id text references public.words(word_id),
  used_word_ids text[] not null default '{}',
  winner_id text references public.participants(participant_id),
  judge_id uuid references auth.users(id),
  competition_date date,
  created_at timestamptz not null default now()
);

create table public.competition_entries (
  competition_id text references public.competitions(competition_id) on delete cascade,
  participant_id text references public.participants(participant_id) on delete cascade,
  status public.participant_status not null default 'Active',
  correct_count integer not null default 0,
  incorrect_count integer not null default 0,
  registration_order integer not null,
  primary key (competition_id, participant_id)
);

create table public.attempts (
  attempt_id text primary key,
  competition_id text references public.competitions(competition_id) on delete cascade,
  round integer not null,
  participant_id text references public.participants(participant_id),
  word_id text references public.words(word_id),
  correct boolean not null,
  sequence integer not null,
  judge_id uuid references auth.users(id),
  timestamp timestamptz not null default now(),
  unique (competition_id, round, participant_id, sequence)
);

create table public.practice_sessions (
  session_id text primary key,
  participant_id text references public.participants(participant_id) on delete cascade,
  date timestamptz not null default now(),
  score integer not null,
  total_words integer not null,
  correct_answers integer not null,
  incorrect_answers integer not null,
  attempted_words jsonb not null default '[]'
);

create table public.learned_missed_words (
  participant_id text references public.participants(participant_id) on delete cascade,
  word_id text references public.words(word_id) on delete cascade,
  learned_at timestamptz not null default now(),
  primary key (participant_id, word_id)
);

create table public.parent_student_links (
  parent_user_id uuid references auth.users(id) on delete cascade,
  participant_id text references public.participants(participant_id) on delete cascade,
  primary key (parent_user_id, participant_id)
);

create table public.teacher_student_links (
  teacher_user_id uuid references auth.users(id) on delete cascade,
  participant_id text references public.participants(participant_id) on delete cascade,
  primary key (teacher_user_id, participant_id)
);

create table public.audit_events (
  event_id text primary key,
  action text not null,
  entity_type text not null,
  entity_id text not null,
  user_id uuid references auth.users(id),
  previous_value jsonb,
  new_value jsonb,
  timestamp timestamptz not null default now()
);

alter table public.profiles enable row level security;
alter table public.participants enable row level security;
alter table public.words enable row level security;
alter table public.competitions enable row level security;
alter table public.competition_entries enable row level security;
alter table public.attempts enable row level security;
alter table public.practice_sessions enable row level security;
alter table public.learned_missed_words enable row level security;
alter table public.parent_student_links enable row level security;
alter table public.teacher_student_links enable row level security;
alter table public.audit_events enable row level security;

create or replace function public.current_role()
returns text language sql stable security definer set search_path=public as $$
  select role::text from public.profiles where id=auth.uid()
$$;

create policy "profiles read own" on public.profiles for select using (id=auth.uid());
create policy "profiles read admin" on public.profiles for select using (public.current_role()='admin');
create policy "profiles update own" on public.profiles for update using (id=auth.uid());
create policy "profiles update admin" on public.profiles
  for update
  using (public.current_role()='admin')
  with check (public.current_role()='admin');

create policy "words read authenticated" on public.words for select to authenticated using (is_active=true);
create policy "word admin manage" on public.words for all to authenticated using (public.current_role()='admin') with check (public.current_role()='admin');

create policy "participants read authorized" on public.participants for select to authenticated using (
  public.current_role()='admin'
  or user_id=auth.uid()
  or exists(select 1 from public.teacher_student_links l where l.teacher_user_id=auth.uid() and l.participant_id=participants.participant_id)
  or exists(select 1 from public.parent_student_links l where l.parent_user_id=auth.uid() and l.participant_id=participants.participant_id)
);

create policy "participants admin manage" on public.participants for all to authenticated using (public.current_role()='admin') with check (public.current_role()='admin');

create policy "competitions read" on public.competitions for select to authenticated using (
  public.current_role() in ('admin','judge')
  or exists(select 1 from public.competition_entries e where e.competition_id=competitions.competition_id and e.participant_id=(select linked_participant_id from public.profiles where id=auth.uid()))
);
create policy "competitions admin manage" on public.competitions for all to authenticated using (public.current_role()='admin') with check (public.current_role()='admin');
create policy "competitions judge update" on public.competitions for update to authenticated using (public.current_role()='judge' and judge_id=auth.uid()) with check (public.current_role()='judge' and judge_id=auth.uid());

create policy "practice own" on public.practice_sessions for all to authenticated using (
  participant_id=(select linked_participant_id from public.profiles where id=auth.uid())
  or exists(select 1 from public.teacher_student_links l where l.teacher_user_id=auth.uid() and l.participant_id=practice_sessions.participant_id)
  or exists(select 1 from public.parent_student_links l where l.parent_user_id=auth.uid() and l.participant_id=practice_sessions.participant_id)
) with check (participant_id=(select linked_participant_id from public.profiles where id=auth.uid()));

create policy "learned own" on public.learned_missed_words for all to authenticated using (participant_id=(select linked_participant_id from public.profiles where id=auth.uid())) with check (participant_id=(select linked_participant_id from public.profiles where id=auth.uid()));

create or replace function public.handle_new_user()
returns trigger language plpgsql security definer set search_path=public as $$
declare
  requested_role text := coalesce(new.raw_user_meta_data->>'role','student');
begin
  if requested_role not in ('admin','judge','teacher','parent','student') then
    requested_role := 'student';
  end if;
  insert into public.profiles(id,name,email,role)
  values(
    new.id,
    coalesce(new.raw_user_meta_data->>'name','New User'),
    coalesce(new.email,''),
    requested_role::public.app_role
  )
  on conflict(id) do update
    set name=excluded.name,
        email=excluded.email,
        role=excluded.role;
  return new;
end;
$$;

drop trigger if exists on_auth_user_created on auth.users;
create trigger on_auth_user_created after insert on auth.users for each row execute function public.handle_new_user();
